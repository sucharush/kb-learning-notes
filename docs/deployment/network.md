# Cloud networking and proxies {#request-paths-and-access}

Suppose the library moves search to a new machine overnight. You open the same bookmark the next morning and the catalog still works. How can the destination change while the address you saved stays the same?

## Finding the library from a URL {#network}

Look at the address the page used to search for the atlas.

```text
https://catalog.example/search?q=night+sky
```

The browser starts with the domain name `catalog.example`. To make a connection it needs a network destination, identified by an **IP address**. It usually looks up an address for this name through **DNS**. The library can update the address associated with the name while keeping the same bookmark.

One machine can run several services. A **port** number tells it which service the browser is trying to reach. The browser uses the default port 443 for HTTPS here, so the number can be left out of the URL.

There is another way to move search. Keep the public entry point at the same IP address and change where it forwards search requests.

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
