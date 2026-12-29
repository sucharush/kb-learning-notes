<script setup>
import { onMounted } from 'vue'
import { redirectDeploymentBookmark } from '../../.vitepress/theme/deployment-bookmarks.js'
onMounted(redirectDeploymentBookmark)
</script>

# 部署与 Agent 基础设施 {#overview}

读者输入 `night sky`，图书馆返回两本书。全章跟着这一次搜索走，先在自己的电脑上看它如何发生，再把它放进网页和聊天助手。

## 从一个函数到一个网页 {#service}

1. [从代码到运行中的服务](./running-service.md)　为什么一个终端在等，另一个终端却能搜到书？
2. [部署与运行环境](./runtime.md)　关掉自己的电脑，怎样让读者还能搜索？
3. [云网络与代理](./network.md)　浏览器只知道一个域名，搜索请求怎样找到运行代码的机器？

## 换一个读者，换一种入口 {#access}

4. [身份与授权](./identity.md)　两个人搜到同一本书，为什么只有一人能打开全文？
5. [MCP 与 Agent Runtime](./agents.md)　把搜索框换成聊天助手，谁来调用原来的函数？

## 更新服务，验证结果 {#operations}

6. [环境隔离与发布](./delivery.md)　怎样试验新的排序规则，又不影响正在搜书的读者？
7. [故障诊断](./diagnosis.md)　页面能打开却搜不到书，先看哪里？

第一次阅读可以只走完前 3 节。第 1 节的实验可以跟做，也可以直接对照文中的预期结果阅读。
