# Kubernetes Labs: Clusters, Pods, and Workloads

These labs cover Kubernetes clusters, nodes, Pods, ReplicaSets, Deployments, labels, and selectors using Nginx. Run the commands from this directory. You need `kubectl` configured to communicate with a Kubernetes cluster; the node description command below uses Minikube's default node name.

## 7. What is a cluster?

A Kubernetes cluster is a collection of machines that work together to run and manage containerized applications. A cluster contains a control plane and one or more nodes. The control plane manages the cluster, while nodes provide resources for workloads.

## 8. What is a node?

A node is a physical or virtual machine in a Kubernetes cluster that can run workloads.

```sh
kubectl get nodes
kubectl describe node minikube
kubectl get nodes -o wide
```

If your cluster is not Minikube, use a node name shown by `kubectl get nodes` in the `describe` command.

## 9. What is a Pod?

A Pod is the smallest deployable unit in Kubernetes. It contains one or more containers that share networking and can share storage. The most common application pattern is one main application container in a Pod. Closely related containers, such as an application and a log agent, may share a Pod when they need shared networking or volumes. Containers in the same Pod can communicate using `localhost`; different Pods generally have different IP addresses.

### Hands-on 1: Create your first Pod

Create an Nginx Pod imperatively:

```sh
kubectl run nginx-pod --image=nginx:alpine
```

`kubectl` is the Kubernetes CLI, `run` creates the Pod, `nginx-pod` is its name, and `--image=nginx:alpine` selects the container image.

Check its status and details:

```sh
kubectl get pods
kubectl describe pod nginx-pod
kubectl get pods -o wide
kubectl logs nginx-pod
```

When ready, the Pod should show `1/1` in the READY column and `Running` in STATUS. The wide output includes its IP address and node.

Open a shell in the container:

```sh
kubectl exec -it nginx-pod -- sh
```

Inside the container, try `ls` and `hostname`, then run `exit`. This is similar to `docker exec -it container-name sh`.

Forward a local port to Nginx:

```sh
kubectl port-forward pod/nginx-pod 8080:80
```

While the command is running, open <http://localhost:8080/>. You should see the Nginx welcome page. Press `Ctrl+C` to stop port forwarding, then delete the Pod:

```sh
kubectl delete pod nginx-pod
```

## 10. Imperative and declarative approaches

| Imperative | Declarative |
| --- | --- |
| Directly execute commands | Define the desired state in YAML |
| Convenient for quick testing | Repeatable and maintainable, including in Git |
| Can be difficult to maintain at scale | Changes can be reviewed and applied consistently |
| Example: `kubectl run` | Example: `kubectl apply` |

The `kubectl run` command above is imperative. To create a Pod declaratively, apply [`pod.yaml`](pod.yaml):

```sh
kubectl apply -f pod.yaml
kubectl get pods
```

The manifest describes the desired Pod. Its main fields are:

| Field | Meaning |
| --- | --- |
| `apiVersion` | Kubernetes API version used by the resource |
| `kind` | Type of Kubernetes resource |
| `metadata` | Resource name, labels, and other metadata |
| `spec` | Desired configuration for the resource |
| `containers` | Containers that run inside the Pod |
| `image` | Container image to use |
| `containerPort` | Port used by the application inside the container |

YAML is indentation-sensitive; use spaces, not tabs. `containerPort` documents the container's port but does not expose the application outside the Pod.

Delete the declarative Pod when finished:

```sh
kubectl delete -f pod.yaml
```

## 11. What is a ReplicaSet?

A ReplicaSet ensures that a specified number of Pods matching its selector are running. If one Pod is deleted, Kubernetes creates a replacement. In most applications, a Deployment manages the ReplicaSet for you.

### Hands-on 2: Create a ReplicaSet

Apply [`replicaset.yaml`](replicaset.yaml), which requests three Nginx Pods:

```sh
kubectl apply -f replicaset.yaml
kubectl get rs
kubectl get pods
```

To observe self-healing, copy one actual Pod name from the output and delete it:

```sh
kubectl delete pod <actual-pod-name>
kubectl get pods
```

The ReplicaSet creates a replacement Pod. Clean up the ReplicaSet and its Pods:

```sh
kubectl delete -f replicaset.yaml
```

## 12. What is a Deployment?

A Deployment manages stateless applications by controlling ReplicaSets and Pods. It supports scaling, rolling updates, and rollbacks. In real projects, Deployments are generally used instead of creating standalone Pods or ReplicaSets directly.

### Hands-on 3: Create a Deployment

Apply [`deployment.yaml`](deployment.yaml), then inspect the Deployment, ReplicaSet, and Pods:

```sh
kubectl apply -f deployment.yaml
kubectl get deployments
kubectl get rs
kubectl get pods
kubectl get all
```

### Hands-on 4: Scale the application

The Deployment starts with three replicas. Scale it up to five, then down to two:

```sh
kubectl scale deployment nginx-deployment --replicas=5
kubectl get pods
kubectl scale deployment nginx-deployment --replicas=2
kubectl get pods
```

Observe that Kubernetes creates or removes Pods to match the requested replica count. Delete the Deployment and its managed resources when finished:

```sh
kubectl delete -f deployment.yaml
```

## 13. What are labels and selectors?

Labels are key-value pairs attached to Kubernetes resources for identification and grouping. For example:

```yaml
labels:
  app: employee
  environment: development
  tier: backend
```

Selectors find resources based on their labels. The ReplicaSet and Deployment manifests use `matchLabels` to select Pods that have the corresponding label in their Pod template.

```sh
kubectl get pods --show-labels
kubectl get pods -l app=nginx
```

Labels and selectors are especially important when connecting Services to the Pods that should receive traffic.
