<script setup>
import { withBase } from 'vitepress'
</script>

# From Python Code to a Running Service

Suppose you have a function, `retrieve("night sky", 2)`, that finds two books in a library catalog. You want another program to search the same catalog now and again in five minutes, without starting Python twice.

First, look at what you would see in two terminals. You can try the commands later in the lab.

**Terminal A** starts the service, prints one line and appears to pause.

```text
$ python3 app.py
PID 12345 listening at http://127.0.0.1:8000
```

**Terminal B** uses a command-line tool called `curl` to contact the address in that line, adding a search at the end.

```sh
curl 'http://127.0.0.1:8000/search?q=night+sky'
```

Terminal B receives two book records and is ready for another command. Terminal A still has no prompt. Run the search again and it answers again.

## One program, two lifetimes {#one-program-two-lifetimes}

The file `app.py` is a **program** saved on disk. When you run it, the operating system gives that execution memory and an identifying number. One running instance is a **process**. Here its process ID (PID) is `12345`.

A script that calls `retrieve` once can print the titles and exit. The catalog server wraps the same function in a loop.

```text
Wait for a request → Read query → Call retrieve → Send books
        ↑                                            │
        └────────────────────────────────────────────┘
```

In this exchange, `curl` plays the **client** by asking for a search. The Python process running `app.py` plays the **server** by waiting for requests and answering them. Both programs run on the same computer.

### Why does terminal A appear to pause? {#what-happens-after-pressing-return}

At startup, Python loads three catalog entries and calls `main()`. Inside it, `serve_forever()` keeps the program in the loop above. While there is no work, the operating system can let the program sleep and wake it when a connection arrives. Waiting takes very little CPU time.

**The function returns two books. The process stays alive for the next reader.** The search capability that remains available is the service.

## Reading the search address {#what-a-listening-port-does}

How does the command in terminal B find the program in terminal A? Start with the address.

```text
http://127.0.0.1:8000/search?q=night+sky
       └───┬───┘ └─┬┘└────────┬────────┘
         where    port     what to do
```

### Step 1. Where should curl connect? {#address}

The **IP address** in this command is `127.0.0.1`. It tells `curl` where to direct the connection. This particular address has a special meaning. It is a **loopback address**, so traffic sent there stays on the computer that initiated the connection.

That explains why the lab works without an internet connection. But many programs run on the same computer. Which one should receive this connection?

### Step 2. Why include 8000? {#port}

The prefix `http://` tells the two programs to exchange HTTP requests and responses. In this lab, `curl` first opens a **TCP connection** to carry those messages. Think of it as a channel over which the two programs can send and receive bytes in order.

When connecting, `curl` specifies both the IP address and the number after the colon, `8000`. This number is the **destination TCP port**. If another service were waiting on port `8010` at the same address, changing just that number would connect to the other service.

Why does the operating system make this choice? Both programs use the same computer's networking facilities. The operating system manages connections and keeps track of which programs have asked to wait at each address and port. It can direct a new connection to the right program. The client never needs to know Python's PID.

The words `listening at` in terminal A mean that Python has asked the operating system to wait for new connections at `127.0.0.1:8000`. This is **listening**. No one has searched yet.

::: details Where does a socket fit in?
A socket is a communication endpoint that the operating system makes available to a program. A port is a number. A socket is an object a program can use.

Here Python's `HTTPServer` creates a socket, associates it with `127.0.0.1:8000` (bind) and prepares to receive connections (listen).

When `curl` connects, the server accepts the connection and gets a separate socket for communicating with this client. The listening socket remains available for the next connection. The example handles requests one at a time.
:::

### Step 3. What should the server do? {#path}

Compare the two commands below. Both start with exactly the same address and port.

```sh
curl 'http://127.0.0.1:8000/health'
curl 'http://127.0.0.1:8000/search?q=night+sky'
```

Both connections reach the same Python server. Python now reads the **path** in the HTTP request to choose which code to run.

- For `/health`, it replies `{"status": "ok"}` directly. This checks whether the service can respond.
- For `/search`, it reads the parameter named `q` after the question mark. The example decodes `night+sky` as `night sky`, calls `retrieve` and returns the records as JSON text.

A successful health check tells us the program can answer `/health`. To learn whether it can find the two books, we still need to search.

## Lab · Observe a service from two terminals {#lab-·-observe-a-service-from-two-terminals}

Use Python 3.9 or newer and `curl`. <a :href="withBase('/labs/catalog/app.py')" download="app.py">Download app.py</a> into an empty directory. Open two terminals in that directory. The example uses only the standard library and is intended for local use.

::: details View the complete source
<<< ../public/labs/catalog/app.py
:::

### 1. Call the function directly {#_1-establish-the-direct-result}

```sh
python3 -c 'from app import retrieve; print(retrieve("night sky", 2))'
```

*Night sky atlas* (B1) matches two words and *Sky photography* (B2) matches one. The command imports the function, calls it once and exits.

### 2. Start the service in terminal A {#_2-start-the-service-in-terminal-a}

```sh
PORT=8000 python3 app.py
```

`PORT` is a setting passed to the program at startup, called an **environment variable**. The program reads it to choose a listening port. If you leave it out, this example defaults to 8000.

Look for `listening at`, note the actual PID and leave the program running. If 8000 is busy, choose a free port such as 8010 and change the commands below to match.

### 3. Check who is listening (optional) {#_3-inspect-the-listener-in-terminal-b}

On systems with `lsof` and `ps`, try the following in terminal B. You can also skip ahead to the requests.

```sh
lsof -nP -iTCP:8000 -sTCP:LISTEN
```

Find the row containing `127.0.0.1:8000 (LISTEN)`. Its PID should match terminal A. To see how long that process has been running, replace `12345` below with the actual PID.

```sh
ps -p 12345 -o pid,etime,command
```

### 4. Change the request in terminal B {#_4-make-three-requests}

The `-i` option makes `curl` show the status code and response headers as well as the result.

```sh
curl -i 'http://127.0.0.1:8000/health'
curl -i 'http://127.0.0.1:8000/search?q=night+sky'
curl -i 'http://127.0.0.1:8000/search'
```

| Request | Expected result |
| --- | --- |
| Health check | 200, the service can respond |
| Search with terms | 200, the same B1 and B2 ranking |
| Search without terms | 400 with `{"error": "Supply q"}` |

Look at terminal A. All three requests left a log entry, including the last one. Python received the request and explained which parameter was missing.

### 5. Stop the server and try again {#_5-stop-the-process-and-test-the-boundary}

Press **Ctrl+C** in terminal A, then run this command in terminal B.

```sh
curl -i --connect-timeout 2 'http://127.0.0.1:8000/health'
```

If nothing else has taken over the port, expect a connection refusal. This time there is no HTTP status code because no service is there to accept the connection.

## What changes on another machine? {#what-changes-on-another-machine}

Suppose you move `app.py` to a remote machine, start it there and keep `curl` on your laptop. In the original command, `127.0.0.1` still points back to your laptop. The familiar hostname `localhost` also refers to the caller's own network environment.

Even substituting the remote machine's network IP would leave a problem. The example listens only on that machine's loopback address. Only programs there can connect directly. To let readers search from their browsers, we need an entry point they can reach.

## Interpreting connection failures {#interpreting-connection-failures}

Predict the difference. A typo in `/search` produces a 404 in this example. If you change only `8000` to an unused port, will a request appear in terminal A?

::: details Check your prediction
With a misspelled path, Python receives the request, logs it and returns 404. With no listener on the chosen port, the connection fails and the original Python service never sees the request.
:::

## Further reading {#further-reading}

- [Python socket programming guide](https://docs.python.org/3/howto/sockets.html)
- [HTTPServer and request handlers](https://docs.python.org/3/library/http.server.html) and [the server loop](https://docs.python.org/3/library/socketserver.html#socketserver.BaseServer.serve_forever)
