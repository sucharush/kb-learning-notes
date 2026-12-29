# Cloud networking and proxies {#request-paths-and-access}

The reader clicks Search. We know the browser needs to reach Python. How does the request travel from one computer to another?

## Finding the library from a URL {#network}

The lab used `127.0.0.1:8000` directly. Now suppose the page requests this example URL.

```text
https://catalog.example/search?q=night+sky
```

The domain name is `catalog.example`. The browser typically uses **DNS** to look up IP addresses for that name. With no explicit port, it uses the default HTTPS port, 443.

One detail has changed. The IP address can belong to the library's public entry point. The Python program can run on a different machine.

```text
Browser → Library entry point ┬─ Page request → Static file service
                              └─ /search → Python search service
```

Suppose the entry point forwards requests according to the path. Readers need only one domain name. The library can replace the search service behind it. An intermediary that receives and forwards requests on behalf of the site is a **reverse proxy**.

## How can the backend use only a private IP? {#private-network}

Suppose only the entry point needs to accept connections directly from internet users. It has a public IP address routable over the internet. The search service only needs to be reachable by the entry point. It can use a private address on an internal network. Knowing that private address gives a reader no direct route to it over the public internet.

In a cloud environment, a logically isolated network like this is often called a **virtual private cloud (VPC)**. A **subnet** covers part of its address space. Place the search service in a private subnet and suppose it now needs to contact a separate index service.

```text
Entry point ──①──→ Search service ──②──→ Index service
```

For the search service, connection ① comes in (**ingress**) and connection ② goes out (**egress**). From the index service's perspective, connection ② is ingress.

Suppose ① succeeds but ② times out. Ask two questions.

1. **Where does traffic go?** A **route table** uses the destination IP range to select the next hop. Replies also need a return path.
2. **Is the connection allowed?** A **security group** can limit connections to and from a resource. For example, the index may allow only the search service to connect on a particular port. An explicit set of permitted sources is an **allowlist**.

## When would we use a forward proxy? {#proxies}

Suppose the search service consults an external bibliography. For this request it becomes a client. It can give the target site's name to an intermediary and ask it to connect on its behalf. That intermediary is acting as a **forward proxy**.

```text
Search service → Forward proxy → External site's reverse proxy → Bibliography
```

Every arrow points right. The distinction is whose interests each proxy serves. The one on the left connects to a destination chosen by the client. The one on the right represents the destination site and selects a backend. [HTTP definitions of intermediaries](https://www.rfc-editor.org/rfc/rfc9110.html#section-3.7)

### Why call an entry point a gateway? {#gateway}

If every library API needs credential checks and rate limits, the library can put those shared duties at the entry point. Such an **API gateway** can also act as a reverse proxy.

When the application calls a model, it might need to select a provider by model or limit token usage over time. An **AI gateway** can apply those rules to model requests. These names describe responsibilities. They need not add two more machines to the request path.

### What distinguishes a NAT gateway from an egress proxy? {#egress}

::: details Follow a request to an external bibliography
A forward proxy managing outbound access is often called an egress proxy. It can apply rules based on visible destination information, for example allowing connections only to selected bibliographies.

A NAT gateway performs network address translation. A typical internet gateway of this kind replaces private source addresses with a public address, often translating ports too. It keeps mappings to send replies back to the right connections.

Both can participate. The proxy decides whether the connection is allowed, then the connection passes through NAT. The external site might see only a shared public IP, which tells it little about the individual reader.
:::

Now the request can reach the catalog. Next we need to [decide which books this reader may open](./identity.md).
