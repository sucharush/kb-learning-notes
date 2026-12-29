<script setup>
import { onMounted } from 'vue'
import { redirectDeploymentBookmark } from '../.vitepress/theme/deployment-bookmarks.js'
onMounted(redirectDeploymentBookmark)
</script>

# Deployment and agent infrastructure {#overview}

You're planning a night of stargazing. Before leaving home, you check the library website for a star atlas. What needs to happen at the library for a title to appear on your phone?

## How an online catalog works {#service}

1. [From search box to book list](./running-service.md) — Who looks up the books, and how do the results get back to you?
2. [Deployment and runtimes](./runtime.md) — How can readers search after the developer goes home?
3. [Cloud networking and proxies](./network.md) — How does a browser reach the machine running search when it knows only a domain name?

## A different reader and a different interface {#access}

4. [Identity and authorization](./identity.md) — Why can two readers find the same book but only one open it?
5. [MCP and agent runtimes](./agents.md) — How can a chat assistant look up the same books?

## Updating and checking the service {#operations}

6. [Environment isolation and releases](./delivery.md) — How can we try a new ranking rule without affecting readers?
7. [Diagnosing failures](./diagnosis.md) — Where do we look first if the page loads but search fails?

The first three sections follow a search through the website. The optional lab at the end of section 1 uses Python to reproduce the exchange. You can skip it and continue straight to section 2.
