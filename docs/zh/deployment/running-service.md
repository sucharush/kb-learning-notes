<script setup>
import { withBase } from 'vitepress'
</script>

# 从 Python 代码到运行中的服务 {#from-python-code-to-a-running-service}

假设你已经写好了一个函数 `retrieve("night sky", 2)`，能从图书馆目录里找出两本书。现在你想让另一个程序也能搜书，而且五分钟后再搜一次时，不必重新启动 Python。

先看运行目录服务后，两个终端里分别会出现什么。暂时不用执行命令。

**终端 A** 启动服务，打印一行信息后停在那里。

```text
$ python3 app.py
PID 12345 listening at http://127.0.0.1:8000
```

**终端 B** 用命令行工具 `curl` 访问这个地址，在末尾补上要执行的搜索。

```sh
curl 'http://127.0.0.1:8000/search?q=night+sky'
```

终端 B 收到了两本书的记录，已经可以输入下一条命令。终端 A 仍然没有回到命令提示符。如果再执行一次搜索，它还会回应。

## 同一个函数，谁在等下一次搜索？ {#one-program-two-lifetimes}

`app.py` 是保存在磁盘上的**程序**。执行它时，操作系统会为这次运行分配内存和一个编号。这次运行叫作**进程**，示例里的 `12345` 就是进程编号（PID）。

如果脚本只调用一次 `retrieve`，打印完书名就可以退出。目录服务多做了一件事。它在检索函数外面放了一个循环。

```text
等待请求 → 读出搜索词 → 调用 retrieve → 发回书目
   ↑                                      │
   └──────────────────────────────────────┘
```

本例中，`curl` 主动发出请求，扮演**客户端**。运行 `app.py` 的 Python 进程等待并处理请求，扮演**服务端**。它们在同一台电脑上，也能分工合作。

### 为什么终端 A 看上去停住了？ {#what-happens-after-pressing-return}

启动时，Python 加载三条书目，随后执行 `main()`。其中的 `serve_forever()` 使程序留在上面的循环里。没有请求时，操作系统可以让它休眠，等有连接到来再唤醒它。因此，等待期间几乎不占用 CPU 也很正常。

**这次检索返回两本书，服务端进程则留下来等待下一位读者。** 这个持续可用的搜索能力就是这里说的服务。

## 读懂搜索地址 {#what-a-listening-port-does}

终端 B 里只有一条命令。它怎么知道应该去找终端 A 里的程序？先把地址拆开。

```text
http://127.0.0.1:8000/search?q=night+sky
       └───┬───┘ └─┬┘└────────┬────────┘
        到哪里     端口      想做什么
```

### 第一步，去哪里找服务？ {#address}

`127.0.0.1` 是这条命令里的 **IP 地址**。在这个例子里，它告诉 `curl` 把连接发往哪里。这个地址有一个特殊含义，叫作**回环地址**。发往它的通信会回到发起连接的这台电脑，不用经过外部网络。

这就解释了两个终端为什么可以在没有互联网的情况下完成实验。但同一台电脑上还运行着许多程序，接下来该把连接交给谁？

### 第二步，为什么需要 8000？ {#port}

本例里的 `http://` 表示双方用 HTTP 交换请求和响应。为了传递这些消息，`curl` 会先建立一条 **TCP 连接**。可以先把它理解为双方按顺序收发数据的通道。

建立连接时，`curl` 除了指定 IP 地址，还指定了冒号后面的数字 `8000`。这个数字就是**目标 TCP 端口**。假设本机还有另一个服务在 `8010` 等待，那么只改一个数字，连接就会去找另一个服务。

为什么由操作系统来做这个选择？两个程序都在使用同一台电脑的网络功能。操作系统负责管理这些连接，知道哪些程序已经申请在哪个地址和端口等待。它可以据此找到接收新连接的程序。`curl` 无需知道 Python 的 PID。

启动信息中的 `listening at` 就表示 Python 已经请操作系统在 `127.0.0.1:8000` 等待新连接。这叫作**监听**。此时还没有人搜书。

::: details 这里的套接字（Socket）是什么？
程序通过操作系统提供的通信端点来收发数据。这个端点叫作套接字。端口是一个数字，套接字则是程序可以实际操作的对象。

本例中，Python 的 `HTTPServer` 创建一个套接字，把它与 `127.0.0.1:8000` 关联起来（bind），再让它等待新连接（listen）。

当 `curl` 连上来时，服务端接受连接（accept），得到一个专门和这次客户端通信的套接字。原来的监听套接字仍然可以等下一次连接。示例程序依次处理请求。
:::

### 第三步，连上之后要做什么？ {#path}

现在换两条命令。注意前半段完全相同。

```sh
curl 'http://127.0.0.1:8000/health'
curl 'http://127.0.0.1:8000/search?q=night+sky'
```

两次连接都找到了同一个 Python 服务。接下来，Python 读取 HTTP 请求里的**路径**，决定运行哪段代码。

- 看到 `/health`，它直接回答 `{"status": "ok"}`。这条请求只检查服务能否回应。
- 看到 `/search`，它读取问号后面名为 `q` 的参数。示例把 `night+sky` 解码为 `night sky`，交给 `retrieve`，再用 JSON 文本返回书目。

所以健康检查成功时，我们知道程序能回答 `/health`。至于它能不能找到那两本书，还要实际搜一次。

## 实验：从两个终端观察服务 {#lab-·-observe-a-service-from-two-terminals}

准备 Python 3.9 或更新版本和 `curl`。<a :href="withBase('/labs/catalog/app.py')" download="app.py">下载 app.py</a>，放进一个空目录，打开两个终端并进入这个目录。示例只用 Python 标准库，供本机实验使用。

::: details 查看完整源码
<<< ../../public/labs/catalog/app.py
:::

### 1. 直接调用函数 {#_1-establish-the-direct-result}

```sh
python3 -c 'from app import retrieve; print(retrieve("night sky", 2))'
```

结果里，*Night sky atlas*（B1）匹配两个词，*Sky photography*（B2）匹配一个词。这条命令只导入函数并调用一次，运行完就退出了。

### 2. 在终端 A 启动服务 {#_2-start-the-service-in-terminal-a}

```sh
PORT=8000 python3 app.py
```

`PORT` 是启动时传给程序的一个设置，叫作**环境变量**。程序会读取它来决定监听哪个端口。省略这个设置时，示例也默认使用 8000。

确认出现 `listening at`。记下实际的 PID，让终端 A 保持运行。如果 8000 已被占用，可以换成空闲的 8010，并同步修改下面的命令。

### 3. 看看谁在监听（可选） {#_3-inspect-the-listener-in-terminal-b}

在提供 `lsof` 和 `ps` 的系统上，可以在终端 B 执行以下命令。也可以直接跳到下一步。

```sh
lsof -nP -iTCP:8000 -sTCP:LISTEN
```

找到含有 `127.0.0.1:8000 (LISTEN)` 的一行。它的 PID 应当和终端 A 一致。想查看这个进程已运行多久，可以把下面的 `12345` 换成实际 PID。

```sh
ps -p 12345 -o pid,etime,command
```

### 4. 在终端 B 改变请求内容 {#_4-make-three-requests}

`curl` 加上 `-i` 会同时显示服务端返回的状态码等信息。

```sh
curl -i 'http://127.0.0.1:8000/health'
curl -i 'http://127.0.0.1:8000/search?q=night+sky'
curl -i 'http://127.0.0.1:8000/search'
```

| 请求 | 预期结果 |
| --- | --- |
| 健康检查 | 200，服务能回应 |
| 带关键词搜索 | 200，仍然是 B1、B2 |
| 省略关键词 | 400，正文为 `{"error": "Supply q"}` |

观察终端 A。三次请求各留下一条访问记录，包括最后一次。虽然搜索失败，Python 仍然收到了请求，并告诉我们少了参数。

### 5. 停止服务，再试一次 {#_5-stop-the-process-and-test-the-boundary}

在终端 A 按 **Ctrl+C**，再在终端 B 执行下面的命令。

```sh
curl -i --connect-timeout 2 'http://127.0.0.1:8000/health'
```

若没有其他程序接手这个端口，通常会看到连接被拒绝。这一次连 HTTP 状态码都没有，因为已经没有服务在这里接收连接。

## 换到另一台机器会怎样？ {#what-changes-on-another-machine}

假设你把 `app.py` 复制到远端机器上并启动，电脑上只留下 `curl`。原命令里的 `127.0.0.1` 仍然指向你的电脑。常见的主机名 `localhost` 也指向调用方自己的网络环境。

即使知道远端机器的网络 IP，直接替换地址也还不够。示例程序只在远端机器自己的回环地址上等待，只有那台机器上的程序能直接连到它。要让读者从浏览器访问，我们需要一个读者能到达的服务入口。

## 判断连接故障 {#interpreting-connection-failures}

现在试着预测一下。如果只把 `/search` 拼错，本例会返回 404。如果只把 `8000` 改成没人监听的端口，终端 A 还会出现访问记录吗？

::: details 对照答案
拼错路径时请求已经到达 Python，它会记录这次请求并返回 404。端口上没有监听者时，连接就没有建立，原来的 Python 服务也看不到这次请求。
:::

## 延伸阅读 {#further-reading}

- [Python 套接字编程指南](https://docs.python.org/3/howto/sockets.html)
- [HTTPServer 和请求处理器](https://docs.python.org/3/library/http.server.html)与[服务循环](https://docs.python.org/3/library/socketserver.html#socketserver.BaseServer.serve_forever)
