# Deployment and runtimes {#packaging-and-storage}

In the [local lab](./running-service.md), stopping Python in terminal A ended the search service. Now imagine readers searching in their own browsers while your laptop is off.

We need a machine that stays available, the files and software to run search there, and a way for browsers to reach it. Putting the service into use in that environment is a **deployment**.

## What runs when a reader opens the page? {#frontend}

Imagine a page with a search box and a list of results. A reader opens the page, pauses, then enters `night sky`. Two things happen at different times.

1. **Open the page.** The browser downloads files and scripts that draw the search box. This code running in the browser is the **frontend**.
2. **Click Search.** The frontend sends the terms to the remote Python service. This **backend** queries the catalog and returns records. The frontend displays them as a list.

```text
Open page    Browser ←── page and scripts ── Static file service
Search       Browser ── search terms ──────→ Python service
             Browser ←── two records ────────┘
```

Changing the color of the search box only requires updating frontend files. Changing how books are scored can be a backend update. **Separate deployments** let the two parts change independently. An older page can still work if both sides agree on how to send search terms and read results.

## How does the browser request a search? {#http}

The browser takes over the job of `curl`. The rules for calling the service form its **API**. An **endpoint** is a specific entry point into that API. For example, `GET /search` requests data from the search path.

Here is a simplified exchange. The response follows the format that `curl -i` displayed in the lab.

```text
Browser    GET /search?q=night+sky

Server     200 OK
           Content-Type: application/json

           JSON data for two records goes here
```

The **request** carries the terms in `q`. In the **response**, `200` indicates success. The `Content-Type` **header** tells the browser how to interpret the data. The **body** after the blank line contains the book records.

::: details Why are some interfaces called REST APIs?
HTTP defines how these messages express requests and responses. REST describes design constraints, including a uniform resource interface and requests that carry the information needed to understand them. Seeing a JSON response alone tells us little about whether the API follows those constraints.
:::

## Can a new machine run app.py on its own? {#runtime}

Imagine a machine with no Python installation. Copying `app.py` there leaves it without a way to execute the code. The interpreter supplies the **Python runtime**. Its version, available packages, readable files and settings such as `PORT` are all part of the runtime environment.

Python and the example file are enough to run the local demonstration on that machine. A larger application may depend on particular versions of many packages. To avoid repeating the setup on every machine, we can package the files, interpreter, dependencies and startup instructions in an **image**.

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

The lab keeps three records in the code so that one download reproduces the experiment. If the library adds books daily, rebuilding the software for every new book becomes inconvenient.

One approach is to version the code and dependencies together in an image and keep the catalog and search index separately. Startup settings tell the service where to read the index. A replacement container can then read yesterday's records.

::: details Why does the location of a file matter?
Removing a container discards files stored only in its writable layer. A bind mount lets the container access a directory on the host. A separately retained volume can be attached to a replacement container. Another option is to keep a versioned index in object storage and download it at startup.
:::

The search box on the reader's screen confirms that the page files arrived. To find out whether the browser can reach Python, follow the request made when the reader clicks Search.
