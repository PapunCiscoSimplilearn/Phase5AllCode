# Kubernetes Basics

These exercises cover Kubernetes clusters, nodes, Pods, ReplicaSets, Deployments, labels, and selectors. They use Minikube as an example Kubernetes cluster and Nginx as the sample workload.

## 7. What is a cluster?

A Kubernetes cluster is a collection of machines that run and manage containerized applications. It has a control plane and one or more worker nodes. The control plane manages the cluster; nodes provide the compute resources for workloads.

## 8. What is a node?

A node is a physical or virtual machine in the cluster that can run workloads.

```sh
kubectl get nodes
kubectl describe node minikube
kubectl get nodes -o wide
```

The node name in `kubectl describe node` should match a node shown by `kubectl get nodes` if your cluster is not Minikube.

## 9. What is a Pod?

A Pod is Kubernetes' smallest deployable unit. It contains one or more containers that share a network namespace and can share storage. A common pattern is one main application container per Pod; tightly coupled helper containers can share a Pod when they need to communicate over `localhost` or share volumes. Containers in different Pods generally have different IP addresses.

### Hands-on 1: Create a Pod imperatively

```sh
kubectl run nginx-pod --image=nginx:alpine
kubectl get pods
kubectl describe pod nginx-pod
kubectl get pods -o wide
kubectl logs nginx-pod
```

`kubectl run` creates a Pod named `nginx-pod` using the `nginx:alpine` image. The Pod should become `Running` and show `1/1` ready. Startup can take a short time while the image is pulled.

Open a shell in the container and inspect it:

```sh
kubectl exec -it nginx-pod -- sh
```

Inside the shell, run `ls`, then `exit`. This is similar to `docker exec -it container-name sh`.

Forward a local port to Nginx:

```sh
kubectl port-forward pod/nginx-pod 8080:80
```

While port forwarding is active, open <http://localhost:8080/>. Press `Ctrl+C` in the terminal to stop forwarding, then remove the Pod:

```sh
kubectl delete pod nginx-pod
```

## 10. Imperative and declarative approaches

Imperative commands directly change a resource, which is convenient for quick experiments. Declarative configuration describes the desired state in YAML and is easier to review, repeat, and keep in version control. `kubectl run` is an imperative example; `kubectl apply -f` is a declarative one.

### Create a Pod declaratively

Apply the manifest in [`pod.yaml`](pod.yaml):

```sh
kubectl apply -f pod.yaml
kubectl get pods
```

The manifest declares the API version, resource kind, metadata, and desired Pod specification. `containerPort` documents the port used by the container; it does not expose the Pod outside the cluster.

```sh
kubectl delete -f pod.yaml
```

YAML indentation is significant; use spaces, not tabs.

## 11. What is a ReplicaSet?

A ReplicaSet ensures that a specified number of Pods matching its selector are running. If one is removed, the ReplicaSet creates a replacement. In most applications, a Deployment manages the ReplicaSet for you.

### Hands-on 2: Create a ReplicaSet

```sh
kubectl apply -f replicaset.yaml
kubectl get rs
kubectl get pods
```

The manifest requests three replicas. To see self-healing, copy one actual Pod name from `kubectl get pods` and delete it:

```sh
kubectl delete pod <actual-pod-name>
kubectl get pods
```

The ReplicaSet creates a replacement. Remove the ReplicaSet and its Pods when finished:

```sh
kubectl delete -f replicaset.yaml
```

## 12. What is a Deployment?

A Deployment manages stateless applications by controlling ReplicaSets and Pods. It supports scaling and rolling updates, and can roll back to an earlier revision. In real projects, Deployments are generally used instead of creating standalone Pods or ReplicaSets directly.

### Hands-on 3: Create a Deployment

```sh
kubectl apply -f deployment.yaml
kubectl get deployments
kubectl get rs
kubectl get pods
kubectl get all
```

### Hands-on 4: Scale the application

Scale the Deployment from three replicas to five, then down to two:

```sh
kubectl scale deployment nginx-deployment --replicas=5
kubectl get pods
kubectl scale deployment nginx-deployment --replicas=2
kubectl get pods
```

Remove the Deployment and the Pods it manages:

```sh
kubectl delete -f deployment.yaml
```

## 13. Labels and selectors

Labels are key-value pairs attached to Kubernetes resources to identify and group them. For example, a Pod could have labels such as `app: employee`, `environment: development`, and `tier: backend`.

Selectors find resources by their labels. The ReplicaSet and Deployment manifests use `matchLabels` to select Pods that carry the matching label in their Pod template.

```sh
kubectl get pods --show-labels
kubectl get pods -l app=nginx
```

Labels and selectors are also how Services target the Pods that should receive traffic.

## Ignore rules

The repository root `.gitignore` excludes `.env` files, Python bytecode and caches, and virtual environments. Kubernetes manifests and this lesson's documentation are intentionally tracked; do not commit kubeconfig files or credentials.