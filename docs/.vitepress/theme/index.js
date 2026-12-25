import DefaultTheme from 'vitepress/theme'
import { h } from 'vue'
import { useData, withBase } from 'vitepress'
import './custom.css'

// The Chinese deployment guide has more subsections than the English overview.
const deploymentSections = new Map([
  ['#overview', ''],
  ...['runtime', 'storage', 'delivery', 'environments', 'release']
    .map(id => ['#' + id, '#packaging-and-storage']),
  ...['network', 'proxies', 'egress', 'identity', 'credentials', 'oauth', 'secrets']
    .map(id => ['#' + id, '#request-paths-and-access']),
  ['#registration', '#tools-and-agent-runtimes']
])

const LanguageLink = {
  setup() {
    const { page, localeIndex, hash } = useData()
    return () => {
      const zh = localeIndex.value === 'zh'
      const path = page.value.relativePath.replace(/^zh\//, '')
        .replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '.html')
      const targetHash = zh && path === 'deployment/'
        ? deploymentSections.get(hash.value) ?? hash.value
        : hash.value
      return h('a', {
        class: 'language-link',
        lang: zh ? 'en' : 'zh-CN',
        href: withBase((zh ? '/' : '/zh/') + path) + targetHash,
        'aria-label': zh ? 'Switch to English' : '切换到简体中文'
      }, zh ? 'EN' : '中文')
    }
  }
}

export default {
  extends: DefaultTheme,
  Layout: () => h(DefaultTheme.Layout, null, { 'nav-bar-content-after': () => h(LanguageLink) })
}
