<script setup>
import { onMounted } from 'vue'
import { redirectDeploymentBookmark } from '../../.vitepress/theme/deployment-bookmarks.js'
onMounted(redirectDeploymentBookmark)
</script>

# 部署与 Agent 基础设施 {#overview}

周末想去看星星，出门前先上图书馆网站查查有没有星图集。你在手机上点了一下「搜索」，图书馆那边要做些什么，书名才会出现在屏幕上？

## 网上搜书是怎么实现的？ {#service}

1. [从点击搜索到看到书名](./running-service.md)　谁在查目录？查到的书目怎样回到手机上？
2. [部署与运行环境](./runtime.md)　开发者下班关机后，读者怎么还能搜索？
3. [云网络与代理](./network.md)　浏览器只知道一个域名，搜索请求怎样找到运行代码的机器？

## 换一个读者，换一种入口 {#access}

4. [身份与授权](./identity.md)　两个人搜到同一本书，为什么只有一人能打开全文？
5. [MCP 与 Agent Runtime](./agents.md)　换成聊天助手，它怎么知道馆里有哪些书？

## 更新服务，验证结果 {#operations}

6. [环境隔离与发布](./delivery.md)　怎样试验新的排序规则，又不影响正在搜书的读者？
7. [故障诊断](./diagnosis.md)　页面能打开却搜不到书，先看哪里？

前 3 节连起来讲一次网页搜索。第 1 节末尾有一个可选的 Python 实验，想直接了解网站怎样上线，可以跳过实验，接着读第 2 节。
