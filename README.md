# Docker Hands-on Tutorial

This workspace contains runnable projects for the Docker and Docker Compose exercises. Run each command from the project directory named in its section. Docker Engine (or Docker Desktop) and the Docker Compose plugin are required.

## Project folders

| Folder | What it demonstrates |
| --- | --- |
| `employee-k8s-project/` | Full React, FastAPI, MySQL, Docker, Kubernetes, and AWS deployment lab |
| `python-docker-demo/` | Build and run a small Python script in a custom image |
| `fastapi-docker/` | Build and run a FastAPI image with Docker CLI commands |
| `kubernetes-basics/` | Learn Kubernetes clusters, Pods, ReplicaSets, Deployments, labels, and selectors |
| `docker-compose-demo/` | Run one Nginx service with Compose |
| `compose-multiple/` | Run multiple containers from the same image |
| `compose-mysql/` | Configure MySQL with environment variables |
| `compose-volume-demo/` | Persist MySQL data in a named volume |
| `compose-network-demo/` | Connect containers on a Compose network |
| `mysql-phpmyadmin/` | Run MySQL and phpMyAdmin together |
| `fastapi-compose/` | Build and run FastAPI with Compose |

## First Docker container

```sh
docker run hello-world
docker images
docker ps -a
```

`docker run` checks for the image locally and downloads it if needed, creates a container, then starts the image's configured command. The `hello-world` program prints its message and exits; the stopped container remains visible in `docker ps -a`.

Useful image commands:

```sh
docker pull python:3.12-slim
docker pull mysql:8.4
docker pull nginx:alpine
docker pull ubuntu:24.04
docker images
docker image inspect python:3.12-slim
docker rmi nginx:alpine
```

An image tag such as `3.12-slim` identifies a published variant, but tags can be moved by publishers. An image is a template; a container is an instance created from it.

## Container lifecycle and ports

Try an interactive Ubuntu container:

```sh
docker run -it --name ubuntu-demo ubuntu:24.04 bash
```

Inside it, run `pwd`, `ls`, `cat /etc/os-release`, then create a file with `mkdir training && cd training && echo "Welcome to Docker" > demo.txt && cat demo.txt`. Type `exit`, then run `docker ps -a` and `docker start -ai ubuntu-demo`. The container's writable filesystem remains when it stops; removing the container is a separate operation (`docker rm ubuntu-demo`).

Other lifecycle commands include `docker create`, `docker start`, `docker stop`, `docker restart`, `docker pause`, `docker unpause`, `docker kill`, `docker rm`, `docker logs`, `docker inspect`, `docker stats`, and `docker exec`.

Run Nginx with a host port mapped to its container port:

```sh
docker run -d --name web-server -p 8080:80 nginx:alpine
```

Open <http://localhost:8080/>. The mapping is `HOST_PORT:CONTAINER_PORT`; multiple containers can each listen on port 80 internally if they use different host ports. Clean up with `docker rm -f web-server`.

## Build a Python image

```sh
cd python-docker-demo
docker build -t python-demo:1.0 .
docker run --name python-container python-demo:1.0
```

The Dockerfile copies `app.py` into the image and sets Python as the default command. `RUN` runs during image building and creates an image layer; `CMD` sets the default process when a container starts.

## Build and run FastAPI with Docker

```sh
cd fastapi-docker
docker build -t fastapi-employee:1.0 .
docker run -d --name fastapi-app -p 8000:8000 fastapi-employee:1.0
```

Visit <http://localhost:8000/docs>. The API also serves `/`, `/employees`, `/employees/101`, and `/health`. Useful commands: `docker logs fastapi-app`, `docker logs -f fastapi-app`, and `docker exec -it fastapi-app sh`. Stop and remove it with `docker rm -f fastapi-app`.

`EXPOSE` documents the container port; it does not publish it. `-p 8000:8000` publishes the port. Uvicorn listens on `0.0.0.0` inside the container so published-port traffic can reach it.

## Docker Compose projects

Compose reads `compose.yaml` in the current directory. Start a project in the foreground with `docker compose up`, or in the background with `docker compose up -d`. Inspect it with `docker compose ps` and stop/remove its containers and default network with `docker compose down`.

### Single Nginx service

```sh
cd docker-compose-demo
docker compose up -d
```

Open <http://localhost:8080/>. Then run `docker compose down`.

### Multiple Nginx services

```sh
cd compose-multiple
docker compose up -d
```

Open <http://localhost:8081/> and <http://localhost:8082/>. Try `docker compose stop web1`, `docker compose start web1`, or `docker compose restart web2`; finish with `docker compose down`.

### MySQL environment variables

For projects with an `.env.example`, copy it to `.env` before starting Compose:

```sh
cp .env.example .env
```

The included credentials are for local training only. Do not use them in a real deployment. `.env` files are ignored by Git.

```sh
cd compose-mysql
cp .env.example .env
docker compose up -d
docker compose logs -f mysql
```

Connect in another terminal with `docker compose exec mysql mysql -u root -p`, then enter the root password from `.env`. For a database that persists after container removal, use the separate `compose-volume-demo` project below. Finish with `docker compose down`.

### Named volume persistence

```sh
cd compose-volume-demo
cp .env.example .env
docker compose up -d
```

After MySQL is ready, connect with `docker compose exec db mysql -u root -p`, create data, and exit. `docker compose down` removes the container but keeps the named volume. `docker compose up -d` recreates the container with the same data. To delete the database volume as well, use `docker compose down -v` (this permanently deletes the stored data).

### Compose networking

```sh
cd compose-network-demo
docker compose up -d
docker compose exec container1 ping -c 4 container2
```

Compose creates a network and resolves service names for containers on that network. Finish with `docker compose down`.

### MySQL and phpMyAdmin

```sh
cd mysql-phpmyadmin
cp .env.example .env
docker compose up -d
```

Open <http://localhost:8085/> and sign in with the app credentials from `.env`. phpMyAdmin connects to the `db` service by its Compose service name, not `localhost`. MySQL initialization can take a short time on first start. Finish with `docker compose down`.

### FastAPI built by Compose

```sh
cd fastapi-compose
docker compose up -d --build
```

Open <http://localhost:8000/docs>. After changing `main.py`, run `docker compose up -d --build` again. Finish with `docker compose down`.

Compose defines how services, images, ports, networks, volumes, and environment variables fit together. A Dockerfile describes how to build one image; Compose describes how to run and connect one or more services. `build` builds a custom image from a Dockerfile, while `image` selects a published or already-built image (or names the result of a build).

## Kubernetes basics

See [`kubernetes-basics/README.md`](kubernetes-basics/README.md) for the cluster, node, Pod, ReplicaSet, Deployment, label, and selector exercises. It includes declarative YAML manifests and `kubectl` commands for creating, inspecting, scaling, and cleaning up resources.