<script setup>
import { withBase } from 'vitepress'
</script>

# From Python Code to a Running Service

A reader searches a library catalog for **night sky**. Running a Python script once gives the reader two matches. What has to stay alive so a second reader can search five minutes later?

The retrieval function can finish in milliseconds. The **server process** keeps a listening socket open between requests. This difference in lifetimes explains why a program can be idle, responsive and still running.

## One program, two lifetimes

A **program** is a set of instructions. A **process** is one execution of those instructions, with a process ID (PID), memory and resources such as open files. A **service** is a capability made available to callers. Here one process provides the catalog service. A larger service could use several processes and replace them while keeping its public address.

| Event | One-off search | Catalog server |
| --- | --- | --- |
| Startup | Load the catalog | Load the catalog and open a listener |
| Input | An argument in the script | A request from a client |
| After the function returns | Print matches and exit | Send matches and wait again |
| Next search | Start another process | Reuse the running process |

### What happens after pressing Return?

When you run `python3 app.py`, the shell resolves the command, usually through `PATH`. The operating system starts the selected interpreter in a process. Python executes the file as the main module, imports its dependencies, constructs the catalog and defines the function and handler. The guard `if __name__ == "__main__"` then calls `main()`. Importing the same file from another script skips that last call.

The **runtime** here is the Python interpreter and its execution machinery. The **runtime environment** includes the interpreter version, importable packages, working directory, inherited environment variables and accessible files. The **host** supplies the operating system and resources. Identical source can fail before opening a socket if a different interpreter cannot import a dependency.

The shell passes a process its starting environment. In `PORT=8010 python3 app.py`, the shell supplies a string for that command. The program converts it to an integer once at startup. Changing a variable in another terminal leaves the running listener where it was.

## What a listening port does

A client initiates communication. A server accepts incoming requests. Here curl and Python play those roles on the same computer.

```text
curl process                           Python process
temporary client port                  listener on 127.0.0.1:8000
        |                                      |
        |---------- TCP connection ----------->| accept
        |---------- GET /search?q=night+sky -->| retrieve(...)
        |<--------- HTTP 200 + JSON -----------| return matches
        |                                      |
      exits                           waits for another client
```

An IP address identifies a network destination. A TCP port helps the operating system direct an incoming connection to the appropriate socket. In `http://127.0.0.1:8000/search?q=night+sky`, the address and port get the client to the server. The HTTP path and query tell the handler what to do **after** the connection is established. Both search and health checks use port 8000.

In this example, constructing `HTTPServer` asks the OS to **bind** a socket to the local address and port and **listen** for connections. The server loop waits for activity. Accepting a connection yields a separate connected socket. The listening socket remains available for future connections. The example handles requests sequentially, so one slow client can delay the next even while the port is listening.

The OS can suspend the waiting thread until activity or a timeout wakes it. An idle server can therefore consume little CPU. The call to `serve_forever()` keeps the main execution path inside that loop.

## Lab · Observe a service from two terminals

Use Python 3.9 or newer and two terminal sessions with curl, lsof and ps. <a :href="withBase('/labs/catalog/app.py')" download="app.py">Download app.py</a> or use the source below. Save it in an empty folder and open both terminals there. The example uses only the Python standard library and a fictional three-book catalog. Its HTTP server is intended for a local experiment.

::: details Complete Python source
<<< ../public/labs/catalog/app.py
:::

### 1. Establish the direct result

```sh
python3 -c 'from app import retrieve; print(retrieve("night sky", 2))'
```

Expect **B1** (Night sky atlas, score 2) followed by **B2** (Sky photography, score 1). The score counts distinct shared words. Garden birds shares none. The prompt returns immediately because the command imports the function, calls it and finishes.

### 2. Start the service in terminal A

```sh
PORT=8000 python3 app.py
```

The startup line reports a PID and the listening URL. Leave this terminal running. The line appears only after the socket has been bound successfully. If port 8000 is occupied, choose a free port such as 8010 and substitute it throughout the lab.

### 3. Inspect the listener in terminal B

```sh
lsof -nP -iTCP:8000 -sTCP:LISTEN
```

Find the row with `127.0.0.1:8000 (LISTEN)`. Compare its PID with terminal A. Replace 12345 below with that PID.

```sh
ps -p 12345 -o pid,ppid,etime,command
```

The first command links a socket to its owner. The second shows the process, its parent, elapsed time and launch command. A process can exist before it binds a port, so these observations answer different questions.

### 4. Make three requests

```sh
curl -i 'http://127.0.0.1:8000/health'
curl -i 'http://127.0.0.1:8000/search?q=night+sky'
curl -i 'http://127.0.0.1:8000/search'
```

| Request | Expected observation | What it establishes |
| --- | --- | --- |
| Health | 200 and `{"status": "ok"}` | The handler can respond |
| Search with terms | 200 and the same B1, B2 ranking | The request reached retrieval and the result survived JSON encoding |
| Search without terms | 400 and `{"error": "Supply q"}` | A reachable server rejected the input |

Watch the access log in terminal A. Repeat the listener inspection. Each curl process exits after receiving its response, while the same server PID remains. The health handler never calls retrieval, so a successful health response alone gives limited evidence about search.

### 5. Stop the process and test the boundary

Press **Ctrl+C** in terminal A. The foreground process receives an interrupt. Python raises `KeyboardInterrupt`, the handler in `main()` returns control to the context manager, and the server closes its socket. In terminal B, repeat the checks.

```sh
lsof -nP -iTCP:8000 -sTCP:LISTEN
curl -i --connect-timeout 2 'http://127.0.0.1:8000/health'
```

With no replacement listener, expect no matching row and typically a refused connection. Compare this with the earlier 400. A refusal happens before HTTP can carry a response. A 400 means a server processed enough of the request to reject it.

**Try one variation.** Restart with `PORT=8010 python3 app.py` and compare the two ports. Predict the results before sending either request. Stop the second run with Ctrl+C.

## What changes on another machine?

Suppose the Python process moves to a remote host while curl stays on the laptop. The name `localhost` refers to the caller’s own network environment. It commonly resolves to IPv4 loopback `127.0.0.1` or IPv6 loopback `::1`. This lab binds only IPv4 loopback, which is why the commands use an explicit address.

| Client | Destination | Result with only the remote lab server running |
| --- | --- | --- |
| Remote shell | Remote machine’s loopback | Can reach the lab server |
| Laptop | Laptop’s loopback | Looks for a local listener |
| Laptop | Remote host’s network IP | The loopback-only listener does not accept traffic there |

A remote deployment needs a reachable service address, an allowed network route and a listener or proxy accepting traffic at the destination. The remote process also needs its own runtime, configuration and data. The ranking function can stay identical throughout.

## Interpreting connection failures

If one client receives a 404 and another gets a connection refusal, which client reached an HTTP server? What observation would establish that the intended Python process answered? Compare the listener PID and the request log before drawing a conclusion from the status alone.

See [Processes and HTTP](./index.md#http) for the relationship between the handler and its interface.

## Further reading

- [Python command-line execution](https://docs.python.org/3/using/cmdline.html) and [process environment](https://docs.python.org/3/library/os.html#os.environ)
- [Python socket programming guide](https://docs.python.org/3/howto/sockets.html) on listening and connected sockets
- [HTTPServer and request handlers](https://docs.python.org/3/library/http.server.html) and [the server loop](https://docs.python.org/3/library/socketserver.html#socketserver.BaseServer.serve_forever)
