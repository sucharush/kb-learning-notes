# Diagnosing failures {#diagnosing-failures}

A reader says, “The page opens, but I can't find any books.” Recall the two actions of [opening the page and clicking Search](./runtime.md#frontend). We know the first succeeded. What happened during the second?

## How far did the request get? {#response}

Open the Network panel in the browser's developer tools. Click Search again and look for a request containing `/search`. Select it to inspect the address, response status and returned data.

| Observation | What to check next |
| --- | --- |
| No search request appears | Did the input and button trigger the code that sends the request? |
| A request went out but no HTTP response arrived | Is the address correct? Is a service listening at that address and port? |
| The response is 400 with `Supply q` | The example service received the request. Is the `q` parameter missing? |
| The response is 200 and contains both books | The backend returned results. Did the page read and display them correctly? |

Find the last step you know succeeded, then inspect the one immediately after it. If both books are already in the response, start with how the page displays them. Changing the ranking algorithm can wait.

## Who returned the error? {#logs}

A service can record the time, path and status of each request in an access log. Since a reverse proxy receives requests first, it can also log a request and reply before the catalog ever sees it.

Suppose the reader sees a 404. Find the matching time and path in the entry point's log, then check the application log. If both recorded the request, inspect the path that reached Python. If only the entry point has a record, confirm that the application logs are complete and check where the entry point forwarded the request. A [request ID](../sessions/index.md#request-context) helps distinguish attempts close together in time.

If the process exited at startup, inspect the error it printed. The example exits on an invalid port value and may fail to listen if the port is already occupied. No reader requests will appear in its log yet.

## Why can health succeed while search fails? {#health}

Suppose the library monitors its website by asking it to respond at `/health` every minute. The program simply replies `ok` without searching. If the index is on another machine and the connection to it fails, this check can still pass.

Try a query known to have matches, such as `night sky`. Check whether it reaches the index service. If it returns records in an unexpected order, compare the running software version, the index revision and the books visible to this reader.

The same reasoning applies to a chat assistant. Listing tools verifies discovery. Next check whether search ran, what it returned and which results reached the model's context.
