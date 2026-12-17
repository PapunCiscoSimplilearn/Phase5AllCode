# Employee Kubernetes Project

A React employee-management interface backed by two FastAPI services and MySQL. Docker packages the services; Kubernetes manifests deploy them behind an NGINX Ingress. The manifests target Minikube on an Ubuntu 24.04 EC2 instance, as in the project brief.

## Project layout

```text
employee-k8s-project/
├── api-service/
│   ├── Dockerfile
│   ├── main.py
│   └── requirements.txt
├── employee-service/
│   ├── Dockerfile
│   ├── main.py
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── styles.css
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.js
└── k8s/
   ├── api.yaml
   ├── configmap.yaml
   ├── employee.yaml
   ├── frontend.yaml
   ├── ingress.yaml
   ├── mysql.yaml
   ├── namespace.yaml
   └── secret.example.yaml
```

## Run locally

Prerequisites: Python 3.12+, Node.js 22+, npm, and Docker Engine for MySQL. From the workspace root, run `cd employee-k8s-project`. Run each section in its own terminal, starting each terminal in this project directory.

### 1. Start MySQL

Choose two local-only passwords and use the same employee password in step 2. The named volume preserves database files when the container is stopped.

```sh
export DB_USERNAME=employee
export DB_PASSWORD='choose-a-local-password'
export MYSQL_ROOT_PASSWORD='choose-a-different-root-password'
docker volume create employee-db-data
docker run --name employee-db \
   -e MYSQL_DATABASE=employee_db \
   -e MYSQL_USER="$DB_USERNAME" \
   -e MYSQL_PASSWORD="$DB_PASSWORD" \
   -e MYSQL_ROOT_PASSWORD="$MYSQL_ROOT_PASSWORD" \
   -v employee-db-data:/var/lib/mysql \
   -p 3306:3306 -d mysql:8.4
docker logs -f employee-db
```

Wait for the `ready for connections` message. Press Ctrl+C to stop following the logs; the MySQL container keeps running. Do not reuse these training credentials outside your machine.

### 2. Start the employee service

```sh
cd employee-service
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
export DB_HOST=127.0.0.1 DB_PORT=3306 DB_NAME=employee_db
export DB_USERNAME=employee DB_PASSWORD='choose-a-local-password'
uvicorn main:app --reload --port 8080
```

Use the same value for `DB_PASSWORD` that you used in step 1. The service waits for MySQL and creates its table during startup.

For a local API smoke test without Docker/MySQL, use this export instead of the `DB_*` exports above:

```sh
export DATABASE_URL=sqlite:////tmp/employee-k8s-smoke.sqlite3
```

This temporary SQLite database is only for local testing. MySQL remains the default and is used by the Kubernetes deployment.

### 3. Start the general API

```sh
cd api-service
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### 4. Start the frontend

```sh
cd frontend
npm ci
npm run dev
```

Open the Vite URL printed in the terminal (usually `http://localhost:5173`). Vite forwards `/api` to the general API on port 8000 and `/employees` to the employee service on port 8080. The `/employees` service also requires MySQL on port 3306. API documentation: `http://localhost:8000/docs` and `http://localhost:8080/employees/docs`.

If the page says a service is unavailable, confirm all four processes are running and check their terminal output. Restart Vite after changing `vite.config.js`.

## Build images

Run these commands from this directory:

```sh
docker build -t general-api:1.0 ./api-service
docker build -t employee-service:1.0 ./employee-service
docker build -t employee-frontend:1.0 ./frontend
docker images
```

To push the locally built images, create public repositories named `general-api`, `employee-service`, and `employee-frontend` under your Docker Hub account. Then authenticate and tag/push from the project root:

```sh
export DOCKER_USER=your-registry-username
docker login --username "$DOCKER_USER"
docker tag general-api:1.0 "$DOCKER_USER/general-api:1.0"
docker tag employee-service:1.0 "$DOCKER_USER/employee-service:1.0"
docker tag employee-frontend:1.0 "$DOCKER_USER/employee-frontend:1.0"
docker push "$DOCKER_USER/general-api:1.0"
docker push "$DOCKER_USER/employee-service:1.0"
docker push "$DOCKER_USER/employee-frontend:1.0"
```

When Docker prompts for a password, enter a Docker Hub access token with write permission. Never put tokens in a command, shell history, image, or repository. For multi-platform builds, use `docker buildx build --platform linux/amd64,linux/arm64 -t "$DOCKER_USER/general-api:1.0" --push ./api-service` and repeat for the other two images.

## Deploy to Kubernetes

1. Set each `YOUR_DOCKER_USER` image in `k8s/api.yaml`, `k8s/employee.yaml`, and `k8s/frontend.yaml` to your registry namespace.
2. Create a local Secret manifest from the example, replace every sample value, and keep the resulting file out of version control:

   ```sh
   cp k8s/secret.example.yaml k8s/secret.yaml
   # Edit k8s/secret.yaml with unique training credentials.
   ```

3. Apply the resources from the project root in dependency order:

   ```sh
   kubectl apply -f k8s/namespace.yaml
   kubectl apply -f k8s/configmap.yaml -f k8s/secret.yaml
   kubectl apply -f k8s/mysql.yaml
   kubectl -n employee-system rollout status statefulset/mysql --timeout=300s
   kubectl apply -f k8s/api.yaml -f k8s/employee.yaml -f k8s/frontend.yaml
   kubectl -n employee-system rollout status deployment/api-deployment --timeout=300s
   kubectl -n employee-system rollout status deployment/employee-deployment --timeout=300s
   kubectl -n employee-system rollout status deployment/frontend-deployment --timeout=300s
   kubectl apply -f k8s/ingress.yaml
   kubectl -n employee-system get all,ingress,pvc
   ```

`k8s/secret.yaml` contains database passwords and is ignored by Git. Kubernetes Secrets are base64-encoded, not encrypted by default; enable encryption at rest and restrict access for real workloads.

## AWS and Minikube lab

The cloud steps require your own AWS account and incur charges. They are intentionally not run automatically. In the AWS console, create an EC2 instance with Ubuntu Server 24.04 LTS, x86 architecture, recommended `t3.large` (2 vCPU and 8 GiB RAM), 30 GiB gp3 storage, a public IPv4 address, and a key pair. Create a security group that allows SSH (TCP 22) from your IP and temporary demo traffic (TCP 8080) from your IP only. Do not expose ports 3000, 8000, 3306, or 8443 publicly. Review current pricing before launch; these resources may not be free-tier eligible.

From your local machine, protect the key and connect:

```sh
chmod 400 employee-key.pem
ssh -i employee-key.pem ubuntu@YOUR_EC2_PUBLIC_IP
```

Inside the Ubuntu instance, install Docker and its prerequisites. Docker group membership grants powerful host access, so use only a trusted account:

```sh
sudo apt update
sudo apt install -y curl git ca-certificates docker.io
sudo systemctl enable --now docker
sudo usermod -aG docker "$USER"
newgrp docker
docker --version
docker run --rm hello-world
```

Install `kubectl` for the machine architecture and verify it:

```sh
ARCH=$(dpkg --print-architecture)
K8S_VERSION=$(curl -fsSL https://dl.k8s.io/release/stable.txt)
curl -LO "https://dl.k8s.io/release/${K8S_VERSION}/bin/linux/${ARCH}/kubectl"
sudo install -o root -g root -m 0755 kubectl /usr/local/bin/kubectl
kubectl version --client
```

Install Minikube, start a Docker-backed cluster, and enable Ingress:

```sh
ARCH=$(dpkg --print-architecture)
curl -LO "https://storage.googleapis.com/minikube/releases/latest/minikube-linux-${ARCH}"
sudo install "minikube-linux-${ARCH}" /usr/local/bin/minikube
minikube version
minikube start --driver=docker --cpus=2 --memory=5120
minikube status
kubectl get nodes
kubectl config current-context
minikube addons enable ingress
kubectl rollout status deployment/ingress-nginx-controller -n ingress-nginx --timeout=300s
kubectl get ingressclass
kubectl get storageclass
```

Before transferring manifests, set the image names locally and create a Secret with unique values. Copy the `k8s/` directory to EC2 (never copy registry tokens or commit the Secret):

```sh
export DOCKER_USER=your-registry-username
sed -i "s/YOUR_DOCKER_USER/${DOCKER_USER}/g" k8s/api.yaml k8s/employee.yaml k8s/frontend.yaml
cp k8s/secret.example.yaml k8s/secret.yaml
# Edit k8s/secret.yaml and use unique database passwords before transferring.
scp -i employee-key.pem -r k8s ubuntu@YOUR_EC2_PUBLIC_IP:~/
```

On EC2, apply the manifests in order, then inspect the Pods, Services, PVC, and Ingress:

```sh
cd ~/k8s
kubectl apply -f namespace.yaml
kubectl config set-context --current --namespace=employee-system
kubectl apply -f configmap.yaml -f secret.yaml
kubectl apply -f mysql.yaml
kubectl rollout status statefulset/mysql --timeout=300s
kubectl logs mysql-0
kubectl apply -f api.yaml -f employee.yaml -f frontend.yaml
kubectl rollout status deployment/api-deployment --timeout=300s
kubectl rollout status deployment/employee-deployment --timeout=300s
kubectl rollout status deployment/frontend-deployment --timeout=300s
kubectl apply -f ingress.yaml
kubectl get all,configmap,secret,pvc,ingress
kubectl describe ingress employee-ingress
```

To temporarily reach the Ingress from outside the VM, run this on EC2 and keep it running:

```sh
kubectl port-forward --address=0.0.0.0 -n ingress-nginx service/ingress-nginx-controller 8080:80
```

Then browse to `http://YOUR_EC2_PUBLIC_IP:8080`. Port-forwarding is for a short training demo, not production exposure. Shut down or delete AWS resources when finished.

Test the general API and employee operations from your local machine. Use the ID returned by the create request for subsequent calls:

```sh
export BASE_URL=http://YOUR_EC2_PUBLIC_IP:8080
curl "$BASE_URL/api"
curl -X POST "$BASE_URL/employees" -H 'Content-Type: application/json' \
   -d '{"name":"Maya Chen","email":"maya@example.com","department":"Design","salary":75000}'
curl "$BASE_URL/employees"
curl "$BASE_URL/employees/1"
curl -X PUT "$BASE_URL/employees/1" -H 'Content-Type: application/json' \
   -d '{"name":"Maya Chen","email":"maya@example.com","department":"Product Design","salary":82000}'
curl -X DELETE "$BASE_URL/employees/1"
```

To inspect persisted rows, run `kubectl exec -it mysql-0 -- mysql -u employee -p employee_db`, enter the password from your Secret, then run `SELECT * FROM employees;` and `exit;`.

## API routes

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api` | General API information |
| GET | `/api/health` | General API health |
| GET | `/employees/health` | Employee service health |
| POST | `/employees` | Create an employee |
| GET | `/employees` | List employees |
| GET | `/employees/{id}` | Read an employee |
| PUT | `/employees/{id}` | Replace an employee |
| DELETE | `/employees/{id}` | Delete an employee |

The employee record fields are `name`, `email`, `department`, and `salary`.

## Request flow

The browser sends employee CRUD requests to `/employees`; Ingress routes them to the employee FastAPI service, which reads and writes MySQL. Requests to `/api` go to the separate general API. The frontend and APIs share one origin in Kubernetes, so no CORS setup or URL rewriting is required.