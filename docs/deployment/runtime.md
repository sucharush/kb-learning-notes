# Deployment and runtimes {#packaging-and-storage}

At ten in the evening, you remember that you also need a guide to the Moon. The library closed hours ago and the developer who built the site has shut down their laptop. Yet the catalog still answers your search.

[The last section](./running-service.md) followed a search from your phone to a program at the library. The library needs to keep that program running somewhere readers can reach independently of the developer's laptop. Preparing it for use there and putting it into operation is **deployment**.

## Why can the page open even when search is down? {#frontend}

Imagine that you left the library page open before dinner. When you come back, you can still type in the box. But if the library has stopped its search service for maintenance, clicking Search won't bring back any new titles.

The part already running in the browser is the **frontend**. It draws the search box and displays the list. The **backend** runs on the library's side and looks up the books when a request arrives.

Those parts can change on different schedules. The library can update the color of the button without touching the catalog service. It can also improve the ranking while your old page is open. This is what **deploying the frontend and backend separately** allows.

## How can an old page work with a new backend? {#http}

Both versions have to agree on how a search works. Suppose the page asks for `GET /search?q=night+sky` and expects each match to have a field named `text` containing the title. The backend can change the scoring rule freely. If it renames `text` to `title` without updating the page, the browser may receive both books yet display neither title.

The rules programs use to communicate form an **API**. One operation, such as `GET /search`, is an **endpoint**. Here is a simplified exchange with just one result shown.

```text
GET /search?q=night+sky

200 OK
Content-Type: application/json

[{"id": "B1", "text": "Night sky atlas", "score": 2}]
```

The first line is the request. In the response, `200` means the server processed the request successfully. The `Content-Type` **header** tells the page how to read the data. Here the **body** contains a list written in JSON, a text format that lets the page look up a value by name. Reading `text` gives it the title to display.

::: details Why are some interfaces called REST APIs?
HTTP defines how these messages express requests and responses. REST describes design constraints, including a uniform resource interface and requests that carry the information needed to understand them. Seeing a JSON response alone tells us little about whether the API follows those constraints.
:::

## What does the library's machine need? {#runtime}

Suppose the developer wrote the backend in Python and copied the files onto a new machine. Without a Python interpreter there, the machine has no way to execute the program. The interpreter provides the **Python runtime**. Its version, installed packages, settings and readable files are all part of the runtime environment.

Preparing every machine by hand gets harder as the list of dependencies grows. One option is to package the files, interpreter, dependencies and startup instructions in an **image**.

```text
Build    Application and dependencies → Image → Store in registry
Run      Remote host pulls image → Start container → Python waits
```

An **image registry** stores and distributes images. Readers' searches eventually need to reach the machine running Python. If it keeps running an older version after a new image is uploaded, readers will still see the old ranking.

A **container runtime** on the remote machine uses the image and startup settings to create and start a **container**. This gives the Python process an isolated environment in which to run. The service still needs a reachable entry point. The [next section](./network.md) follows that path.

::: details Does the host have to be a physical machine? Who maintains it?
The machine running the application is the **host**. It can be a virtual machine (VM), which runs its own operating system on virtual hardware. A VM can run several containers that typically share the host kernel.

With self-hosting, the operator may need to patch the system and restart failed processes, even on a rented cloud VM. A managed service can take on some of these duties. Ask who restarts the catalog if its process exits unexpectedly.
:::

## Should a software update replace the catalog? {#storage}

If every book were packaged inside the application image, the library would have to rebuild it every time it acquired a book.

One approach is to version the code and dependencies together in an image and keep the catalog and search index separately. Startup settings tell the service where to read the index. A replacement container can then read yesterday's records.

::: details Why does the location of a file matter?
Removing a container discards files stored only in its writable layer. A bind mount lets the container access a directory on the host. A separately retained volume can be attached to a replacement container. Another option is to keep a versioned index in object storage and download it at startup.
:::

The search box on the reader's screen confirms that the page files arrived. To find out whether the browser can reach Python, follow the request made when the reader clicks Search.
