<script setup>
import { onMounted } from 'vue'
import { redirectDeploymentBookmark } from '../.vitepress/theme/deployment-bookmarks.js'
onMounted(redirectDeploymentBookmark)
</script>

# Deployment and agent infrastructure {#overview}

A reader enters `night sky` and finds two books. Follow that search from a program on one computer to a website and then a chat assistant.

## From a function to a website {#service}

1. [From code to a running service](./running-service.md) — Why does one terminal wait while the other finds books?
2. [Deployment and runtimes](./runtime.md) — How can readers search while your laptop is off?
3. [Cloud networking and proxies](./network.md) — How does a browser reach the machine running search when it knows only a domain name?

## A different reader and a different interface {#access}

4. [Identity and authorization](./identity.md) — Why can two readers find the same book but only one open it?
5. [MCP and agent runtimes](./agents.md) — When a chat assistant replaces the search box, who calls the original function?

## Updating and checking the service {#operations}

6. [Environment isolation and releases](./delivery.md) — How can we try a new ranking rule without affecting readers?
7. [Diagnosing failures](./diagnosis.md) — Where do we look first if the page loads but search fails?

The first three sections work as a short introduction. You can run the lab in section 1 or follow the expected results as you read.
