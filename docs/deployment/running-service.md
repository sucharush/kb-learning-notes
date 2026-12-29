<script setup>
import { withBase } from 'vitepress'
</script>

# From search box to book list {#from-python-code-to-a-running-service}

You're going stargazing this weekend and want to borrow a book to help you recognize constellations. Before leaving home, you open the city library's website on your phone and search for **night sky**.

Two books appear. The first is *Night sky atlas*, a collection of star charts. The second is *Sky photography*.

You typed two words into your phone. The library keeps the catalog on its own computer. **How did those two titles get from the catalog to your screen?**

## Who searches the catalog? {#one-program-two-lifetimes}

One option is to download the whole catalog and search it on the phone. That would work even when the phone temporarily loses its connection. To find a book added this morning, though, the phone would need an update.

To make new books searchable as soon as they arrive, the library runs each search against its current catalog. The phone sends the search terms and receives just the matching records.

That gives us two roles. The browser on your phone initiates the search on your behalf. It is the **client**. A program at the library receives queries, looks up books and sends back results. It is the **server**.

## What happens when you click Search? {#search}

1. **The browser sends the question.** The website developer has given the form a destination for catalog queries. When you click the button, the page sends the operation you want and the words you typed. This is a **request**.
2. **The server looks up the books.** It extracts *night sky* from the request and passes those words to the code that searches the catalog and ranks the matches.
3. **The browser displays the results.** The server sends the two records back in a **response**. The page reads each title and displays two rows below the search box.

```text
Phone browser ── Search for night sky ──→ Catalog service
                                                │
                                       Search the catalog
                                                │
Phone browser ←── Two book records ─────────────┘
```

The lookup in the middle can be simple. Suppose each distinct search term in a title earns one point. The atlas matches both *night* and *sky*, earning two points. The photography book matches only *sky*, earning one. That explains the order on screen.

A **retrieval function** implementing this rule takes search terms, consults the catalog and returns ranked records. The scoring rule works the same way whether the reader uses a phone or a laptop.

How do the words typed on a phone become the input to that function?

## What do the page and server agree on? {#what-a-listening-port-does}

A reader can search the catalog and renew a loan on the same website. How does the program at the library know which action to take and which words to search for?

The page and server agree that searches go to `/search` and that a field called `q` carries the search terms. Here is the full example URL. The reader types only the two words. The page supplies the rest.

```text
https://catalog.example/search?q=night+sky
```

### Who receives the message? {#address}

The domain name `catalog.example` stands for the library catalog website. The browser uses the name to find the site's network address. The browser and website follow HTTP rules for exchanging requests and responses. The `https` prefix indicates that encryption protects the exchange.

### What should the server do with it? {#path}

The same site can handle many operations. The path `/search` selects the code that handles catalog searches. After the question mark, `q=night+sky` supplies the search terms. In the form encoding used here, `+` represents a space.

The server recovers the original words *night sky* and calls the retrieval function. When the function returns, both records are still at the library. The server needs to put them into a format the page understands and send them back in the response before your phone can show the titles.

## What happens when another reader searches? {#what-happens-after-pressing-return}

You choose a book and close the page. Five minutes later, another reader searches for *garden birds* on a laptop. Nobody at the library needs to start the program again.

Two activities have different lifetimes. **One search** ends when it returns the ranked books. **The catalog service** stays available for the next request. A simple program can repeat the following steps.

```text
Wait for a request → Read terms → Search → Send results → Wait again
```

The saved instructions form a program. The operating system manages each running instance as a **process**. One server process can call the retrieval function many times. While nobody is searching, the operating system can let the process sleep and wake it when another request arrives.

What if the second reader clicks Search before the first gets a reply? This simple program handles one request at a time, so the second search has to wait. A website can handle multiple requests concurrently to reduce waiting without changing how it scores a title.

You can close the page and other readers can still search. [How does the library keep the service available after the developer goes home?](./runtime.md)

## Optional lab · Run both sides on one computer {#lab-·-observe-a-service-from-two-terminals}

To see the difference between computing a result and delivering it to a reader, **search once with a direct function call, then submit the same search through the service**. You should find the same books both times.

Use two terminal windows on one computer so you can see what happens on both sides.

- **Terminal A plays the library.** Start the Python catalog service here. Leave it running to see each incoming request logged.
- **Terminal B plays the reader.** The command-line tool `curl` sends requests in place of a browser. It shows the returned data directly, so we can skip building a web page.

Use Python 3.9 or newer and `curl`. <a :href="withBase('/labs/catalog/app.py')" download="app.py">Download app.py</a> into an empty directory. Open both terminals in that directory. The example uses only the standard library and is intended for local use.

::: details View the complete source
<<< ../public/labs/catalog/app.py
:::

### 1. Call the function directly in terminal A {#_1-establish-the-direct-result}

```sh
python3 -c 'from app import retrieve; print(retrieve("night sky", 2))'
```

*Night sky atlas* (B1) matches two words and *Sky photography* (B2) matches one. The command imports the function, calls it once and exits.

### 2. Start the service in terminal A {#_2-start-the-service-in-terminal-a}

```sh
PORT=8000 python3 app.py
```

The program prints a line like this and waits for a reader.

```text
PID 12345 listening at http://127.0.0.1:8000
```

The operating system assigns the running process a number, its **process ID (PID)**. Your number will likely differ. The rest of the line tells us where the service is waiting.

### Why is the address different from the library website? {#port}

Both sides of this experiment run on one computer. The IP address `127.0.0.1` means “connect back to this computer.” This is called the **loopback address**. It lets us run the experiment offline.

Our computer may be running other services too. For this example, `curl` will open a TCP connection, a channel that carries the HTTP messages. The number `8000` identifies the destination **port** for that connection.

The operating system manages networking for all programs on the computer. When Python starts, it asks the operating system to accept new connections at `127.0.0.1:8000`. This is **listening**. The operating system can now direct a connection to the waiting program even though `curl` has no idea what Python's PID is.

The command sets the port with an **environment variable**, `PORT`. If 8000 is busy, choose a free port such as 8010 and change the commands below to match. Leave terminal A running.

::: details Where does a socket fit in?
A socket is a communication endpoint that the operating system makes available to a program. A port is a number. A socket is an object a program can use.

Here Python's `HTTPServer` creates a socket, associates it with `127.0.0.1:8000` (bind) and prepares to receive connections (listen).

When `curl` connects, the server accepts the connection and gets a separate socket for communicating with this client. The listening socket remains available for the next connection. The example handles requests one at a time.
:::

### 3. Search for the same words in terminal B {#_4-make-three-requests}

Use `curl` to send the search request from the website example. The `-i` option also shows the response status.

```sh
curl -i 'http://127.0.0.1:8000/search?q=night+sky'
```

The response still contains B1 and B2. Look at terminal A for a new log entry. Try another search term. In terminal B each command ends after one response. In terminal A the same process waits for the next search.

### Check who is listening (optional) {#_3-inspect-the-listener-in-terminal-b}

::: details Check the process ID
On systems with `lsof` and `ps`, try the following in terminal B. You can also skip ahead to the requests.

```sh
lsof -nP -iTCP:8000 -sTCP:LISTEN
```

Find the row containing `127.0.0.1:8000 (LISTEN)`. Its PID should match terminal A. To see how long that process has been running, replace `12345` below with the actual PID.

```sh
ps -p 12345 -o pid,etime,command
```
:::

### 4. Try two other requests {#check-response}

In terminal B, check whether the service can respond, then deliberately omit the search terms.

```sh
curl -i 'http://127.0.0.1:8000/health'
curl -i 'http://127.0.0.1:8000/search'
```

The first returns 200 and `{"status": "ok"}` without searching. The second returns 400 and `{"error": "Supply q"}`. Python received the request and told us which parameter was missing.

### 5. Stop the server and try again {#_5-stop-the-process-and-test-the-boundary}

Press **Ctrl+C** in terminal A, then run this command in terminal B.

```sh
curl -i --connect-timeout 2 'http://127.0.0.1:8000/health'
```

If nothing else has taken over the port, expect a connection refusal. This time there is no HTTP status code because no service is there to accept the connection.

### Why can’t another reader use this local address? {#what-changes-on-another-machine}

If a friend opens `http://127.0.0.1:8000` on their phone, the phone looks for a service on the phone itself. The name `localhost` has the same local meaning. Even if you restart the example, it accepts only connections from your computer. That is why the library needs an address its readers can reach.

### Check your understanding {#interpreting-connection-failures}

Suppose the service is running again. Would Python see a typo in `/search`? What if the request went to an unused port instead?

::: details Check your prediction
With a misspelled path, Python receives the request, logs it and returns 404. With no listener on the chosen port, the connection fails and the original Python service never sees the request.
:::

## Further reading {#further-reading}

- [Python socket programming guide](https://docs.python.org/3/howto/sockets.html)
- [HTTPServer and request handlers](https://docs.python.org/3/library/http.server.html) and [the server loop](https://docs.python.org/3/library/socketserver.html#socketserver.BaseServer.serve_forever)
