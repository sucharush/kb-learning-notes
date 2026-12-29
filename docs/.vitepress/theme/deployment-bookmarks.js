// The original guide kept all sections on /deployment/ and /zh/deployment/.
const sections = {
  runtime: ['http', 'packaging-and-storage', 'runtime', 'storage'],
  network: ['request-paths-and-access', 'network', 'proxies', 'egress'],
  identity: ['identity', 'credentials', 'oauth', 'secrets'],
  agents: ['tools-and-agent-runtimes', 'registration'],
  delivery: ['delivery', 'environments', 'release'],
  diagnosis: ['diagnosing-failures']
}

export function redirectDeploymentBookmark() {
  const id = window.location.hash.slice(1)
  for (const [page, ids] of Object.entries(sections)) {
    if (ids.includes(id)) {
      const url = new URL(window.location.href)
      url.pathname = url.pathname.replace(/\/(?:index\.html)?$/, '/' + page + '.html')
      if (url.href !== window.location.href) window.location.replace(url.href)
      return
    }
  }
}
