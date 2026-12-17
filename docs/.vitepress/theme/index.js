import DefaultTheme from 'vitepress/theme'
import { h } from 'vue'
import { useData, withBase } from 'vitepress'
import './custom.css'

const LanguageLink = {
  setup() {
    const { page, localeIndex, hash } = useData()
    return () => {
      const zh = localeIndex.value === 'zh'
      const path = page.value.relativePath.replace(/^zh\//, '')
        .replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '.html')
      return h('a', {
        class: 'language-link',
        lang: zh ? 'en' : 'zh-CN',
        href: withBase((zh ? '/' : '/zh/') + path) + hash.value,
        'aria-label': zh ? 'Switch to English' : '切换到简体中文'
      }, zh ? 'EN' : '中文')
    }
  }
}

export default {
  extends: DefaultTheme,
  Layout: () => h(DefaultTheme.Layout, null, { 'nav-bar-content-after': () => h(LanguageLink) })
}
