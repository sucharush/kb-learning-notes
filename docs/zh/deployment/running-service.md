<script setup>
import { withBase } from 'vitepress'
</script>

# 从 Python 代码到运行中的服务

读者在图书馆目录搜索 **night sky**（夜空）。运行一次脚本可以得到两个匹配。五分钟后另一位读者也想搜索，什么需要一直运行？

检索函数可能几毫秒就返回。**服务端进程**在两次请求之间保持监听套接字开启。这两个生命周期的区别解释了为什么服务空闲时仍然能接收新请求。

## 一个程序，两种生命周期 {#one-program-two-lifetimes}

**程序**是一组指令。**进程**是程序的一次执行，拥有进程编号（PID）、内存和打开的文件等资源。**服务**是提供给调用者的能力。示例由一个进程提供目录服务，大型服务则可能替换多个进程而保持对外地址不变。

| 事件 | 一次性搜索 | 目录服务 |
| --- | --- | --- |
| 启动 | 加载目录 | 加载目录并开启监听 |
| 输入 | 脚本参数 | 客户端请求 |
| 函数返回后 | 打印结果并退出 | 发送结果并继续等待 |
| 下次搜索 | 启动新进程 | 复用当前进程 |

### 按下回车后发生什么 {#what-happens-after-pressing-return}

执行 `python3 app.py` 时，Shell 通常按 `PATH` 查找命令。操作系统启动选中的解释器进程。Python 把文件作为主模块执行，导入依赖、构建目录、定义函数和处理器。最后由 `if __name__ == "__main__"` 调用 `main()`。其他脚本导入此文件时会跳过最后一步。

**Runtime** 包括 Python 解释器及执行机制。**Runtime environment** 还包括解释器版本、可导入的包、工作目录、继承的环境变量和可访问文件。**宿主机**提供操作系统和资源。同一份源码换一个解释器后，可能因导入失败而根本没有机会打开套接字。

Shell 会把初始环境传给进程。执行 `PORT=8010 python3 app.py` 时，它为这条命令提供一个字符串。程序在启动时将其转换成整数。在另一个终端修改变量不会移动已有监听器。

## 监听端口的含义 {#what-a-listening-port-does}

客户端发起通信，服务端接受请求。这里由同一台计算机上的 curl 和 Python 分别扮演两个角色。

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

IP 地址标识网络目的地。TCP 端口帮助操作系统把连接交给对应套接字。在 `http://127.0.0.1:8000/search?q=night+sky` 中，地址和端口将客户端引向服务端。建立连接后，HTTP 路径和查询参数才告诉处理器做什么。健康检查和搜索共用 8000 端口。

构造 `HTTPServer` 时，程序请求操作系统把套接字绑定（bind）到本地地址和端口，然后监听（listen）。接受连接（accept）会得到另一个已连接套接字，原监听套接字继续可用。示例依次处理请求，即使端口仍在监听，慢客户端也可能拖慢下一个请求。

操作系统可以挂起等待中的线程，直到活动或超时将它唤醒。空闲服务因此只需少量 CPU。`serve_forever()` 使主执行路径留在循环里。

## 实验：从两个终端观察服务 {#lab-·-observe-a-service-from-two-terminals}

使用 Python 3.9 或更新版本，准备两个能运行 curl、lsof 和 ps 的终端。<a :href="withBase('/labs/catalog/app.py')" download="app.py">下载 app.py</a>，也可以复制下方源码。将文件保存到空目录，在两个终端进入该目录。示例只使用标准库和三条虚构书目，HTTP 服务仅用于本地实验。

::: details 完整 Python 源码
<<< ../../public/labs/catalog/app.py
:::

### 1. 确认直接调用的结果 {#_1-establish-the-direct-result}

```sh
python3 -c 'from app import retrieve; print(retrieve("night sky", 2))'
```

预期顺序是 **B1**（Night sky atlas，2 分）、**B2**（Sky photography，1 分）。得分是不同共有单词的数量。Garden birds 没有匹配项。命令导入函数，调用后结束，因此立即返回提示符。

### 2. 在终端 A 启动服务 {#_2-start-the-service-in-terminal-a}

```sh
PORT=8000 python3 app.py
```

启动行显示 PID 和监听网址。保持此终端运行。套接字成功绑定后才会显示这行。若端口已占用，可选空闲端口，例如 8010，并替换后续命令中的端口。

### 3. 在终端 B 检查监听状态 {#_3-inspect-the-listener-in-terminal-b}

```sh
lsof -nP -iTCP:8000 -sTCP:LISTEN
```

找到 `127.0.0.1:8000 (LISTEN)`，核对 PID 是否与终端 A 相同。用实际 PID 替换下方的 12345。

```sh
ps -p 12345 -o pid,ppid,etime,command
```

第一条命令找出套接字所属进程。第二条显示进程、父进程、已运行时间和启动命令。进程可以在绑定端口之前就存在，这两项观察回答不同的问题。

### 4. 发送三次请求 {#_4-make-three-requests}

```sh
curl -i 'http://127.0.0.1:8000/health'
curl -i 'http://127.0.0.1:8000/search?q=night+sky'
curl -i 'http://127.0.0.1:8000/search'
```

| 请求 | 预期结果 | 说明 |
| --- | --- | --- |
| 健康检查 | 200 与 `{"status": "ok"}` | 处理器能响应 |
| 带关键词搜索 | 200，顺序仍为 B1、B2 | 检索已运行，JSON 编码保留了结果 |
| 缺少查询词 | 400 与 `{"error": "Supply q"}` | 服务可达，但拒绝了输入 |

观察终端 A 的访问日志，再次检查监听状态。每个 curl 进程收到结果后就退出，服务端 PID 保持不变。健康检查没有调用检索，不能单凭它判断搜索是否正常。

### 5. 停止进程，检查通信边界 {#_5-stop-the-process-and-test-the-boundary}

在终端 A 按 **Ctrl+C**。前台进程收到中断，Python 抛出 `KeyboardInterrupt`。`main()` 捕获异常后退出上下文，服务关闭套接字。在终端 B 重复检查。

```sh
lsof -nP -iTCP:8000 -sTCP:LISTEN
curl -i --connect-timeout 2 'http://127.0.0.1:8000/health'
```

如果没有新监听器，第一条命令应找不到匹配行，第二条通常显示连接被拒绝。这次失败发生在 HTTP 响应之前。之前的 400 则说明服务端已经收到并处理了请求。

**变式**　用 `PORT=8010 python3 app.py` 重启，预测两个端口各自的结果，再发送请求。实验后用 Ctrl+C 停止服务。

## 换到远端机器后会怎样 {#what-changes-on-another-machine}

假设 Python 移到远端，curl 留在本地。`localhost` 指调用方自己的网络环境，通常解析为 IPv4 回环地址 `127.0.0.1` 或 IPv6 回环地址 `::1`。示例只绑定 IPv4 回环，因此命令中显式使用该地址。

| 客户端 | 目标 | 仅远端运行示例时 |
| --- | --- | --- |
| 远端终端 | 远端回环地址 | 可以连接 |
| 本地终端 | 本地回环地址 | 在本机寻找监听器 |
| 本地终端 | 远端网络 IP | 只绑定回环的监听器无法接收 |

远程部署需要可达的服务地址、允许访问的路由和接收流量的监听器或代理。远端还需要自己的 runtime environment、配置和数据，检索函数则可以保持不变。

## 判断连接故障 {#interpreting-connection-failures}

一个客户端收到 404，另一个连接被拒绝。哪一个到达了 HTTP 服务？又如何确认回答请求的是目标 Python 进程？对照监听器 PID 和访问日志，再解释状态码。

参见[进程与 HTTP](./index.md#http)。

## 延伸阅读 {#further-reading}

- [Python 命令行执行](https://docs.python.org/3/using/cmdline.html)与[进程环境](https://docs.python.org/3/library/os.html#os.environ)
- [套接字编程指南](https://docs.python.org/3/howto/sockets.html)
- [HTTPServer 和请求处理器](https://docs.python.org/3/library/http.server.html)与[服务循环](https://docs.python.org/3/library/socketserver.html#socketserver.BaseServer.serve_forever)
