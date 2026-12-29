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

In the lab, terminal A printed a line for each request. Those lines are an access log. With a reverse proxy in front of the remote service, the proxy can return an error before Python sees a request.

Suppose the reader sees a 404. Find the matching time and path in the entry point's log, then check the application log. If both recorded the request, inspect the path that reached Python. If only the entry point has a record, confirm that the application logs are complete and check where the entry point forwarded the request. A [request ID](../sessions/index.md#request-context) helps distinguish attempts close together in time.

If the process exited at startup, inspect the error it printed. The example exits on an invalid port value and may fail to listen if the port is already occupied. No reader requests will appear in its log yet.

## Why can health succeed while search fails? {#health}

The example's `/health` simply returns `ok`. If we later move the index to a separate machine, the search process can keep answering health checks even when it loses contact with the index.

Try a query known to have matches, such as `night sky`. Check whether it reaches the index service. If it returns records in an unexpected order, compare the running software version, the index revision and the books visible to this reader.

The same reasoning applies to a chat assistant. Listing tools verifies discovery. Next check whether search ran, what it returned and which results reached the model's context.
