import { defineConfig } from 'vitepress'

function navigation(zh) {
  const t = (en, cn) => zh ? cn : en
  const base = zh ? '/zh' : ''
  return {
    nav: [
      { text: t('Contents', '目录'), link: base + '/' },
      { text: t('Retrieval', '检索'), link: base + '/#information-retrieval' },
      { text: t('Deployment', '部署'), link: base + '/deployment/' },
      { text: t('Sessions', '会话'), link: base + '/sessions/' },
      { text: t('References', '参考资料'), link: base + '/references' }
    ],
    sidebar: [
      { text: t('Contents', '目录'), items: [{ text: t('Overview', '概览'), link: base + '/' }] },
      {
        text: t('Information Retrieval', '信息检索'),
        items: [
          {
            text: t('1. Embedding models & dense retrieval', '1. Embedding 模型与 Dense Retrieval'),
            link: base + '/embeddings/',
            collapsed: true,
            items: [
              { text: t('Representations & encoding', '表示与编码'), link: base + '/embeddings/representations' },
              { text: t('Training objectives', '训练目标'), link: base + '/embeddings/training-objectives' },
              { text: t('Contrastive learning', '对比学习'), link: base + '/embeddings/contrastive-learning' },
              { text: t('Similarity & retrieval', '相似度与检索'), link: base + '/embeddings/similarity-and-retrieval' }
            ]
          },
          { text: t('2. Lexical retrieval & BM25', '2. 词项检索与 BM25'), link: base + '/retrieval/bm25' },
          { text: t('3. Documents, chunks & indexes', '3. 文档、Chunking 与索引'), link: base + '/retrieval/indexes' },
          { text: t('4. Hybrid search & reranking', '4. Hybrid Search 与 Reranking'), link: base + '/retrieval/hybrid' },
          { text: t('5. Retrieval evaluation', '5. 检索评价'), link: base + '/retrieval/evaluation' },
          { text: t('6. Retrieval-augmented generation', '6. RAG'), link: base + '/retrieval/rag' }
        ]
      },
      {
        text: t('Deployment & Agent Infrastructure', '部署与 Agent 基础设施'),
        items: [
          { text: t('Overview', '概览'), link: base + '/deployment/#overview' },
          { text: t('1. From code to a running service', '1. 从代码到运行中的服务'), link: base + '/deployment/running-service' },
          { text: t('2. Deployment and runtimes', '2. 部署与运行环境'), link: base + '/deployment/#http' },
          { text: t('3. Cloud networking and proxies', '3. 云网络与代理'), link: base + '/deployment/#request-paths-and-access' },
          { text: t('4. Identity and authorization', '4. 身份与授权'), link: base + '/deployment/#identity' },
          { text: t('5. MCP and agent runtimes', '5. MCP 与 Agent Runtime'), link: base + '/deployment/#tools-and-agent-runtimes' },
          { text: t('6. Environment isolation and releases', '6. 环境隔离与发布'), link: base + '/deployment/#delivery' },
          { text: t('7. Diagnosing failures', '7. 故障诊断'), link: base + '/deployment/#diagnosing-failures' }
        ]
      },
      {
        text: t('Session, State & Request Management', '会话、状态与请求管理'),
        items: [
          { text: t('Overview', '概览'), link: base + '/sessions/#overview' },
          { text: t('1. Request and response', '1. 请求与响应'), link: base + '/sessions/#requests' },
          { text: t('2. Session management', '2. 会话管理'), link: base + '/sessions/#sessions' },
          { text: t('3. State management', '3. 状态管理'), link: base + '/sessions/#state' },
          { text: t('4. Task and request lifecycle', '4. 任务与请求生命周期'), link: base + '/sessions/#tasks' },
          { text: t('5. LLM conversation management', '5. 大模型对话管理'), link: base + '/sessions/#conversation' }
        ]
      },
      { text: t('Sources', '资料来源'), items: [{ text: t('Papers & documentation', '论文与技术文档'), link: base + '/references' }] }
    ],
    outline: { level: [2, 3], label: t('On this page', '本页目录') }
  }
}

export default defineConfig({
  title: 'Retrieval & Representation',
  description: 'Text representation, retrieval algorithms and service infrastructure',
  base: (process.env.PAGES_BASE || '').replace(/\/$/, '') + '/',
  cleanUrls: false,
  markdown: { math: true },
  locales: {
    root: { label: 'English', lang: 'en-US', themeConfig: navigation(false) },
    zh: {
      label: '简体中文', lang: 'zh-CN', title: '检索与表示',
      description: '文本表示、信息检索算法、服务部署与 Agent 基础设施',
      themeConfig: {
        ...navigation(true),
        docFooter: { prev: '上一篇', next: '下一篇' },
        sidebarMenuLabel: '章节目录', returnToTopLabel: '返回顶部',
        darkModeSwitchLabel: '切换主题', langMenuLabel: '语言',
        lightModeSwitchTitle: '切换到浅色模式', darkModeSwitchTitle: '切换到深色模式'
      }
    }
  },
  themeConfig: {
    search: {
      provider: 'local',
      options: {
        // Index complete phrases and individual Chinese words.
        miniSearch: { options: {
          tokenize(text) {
            const terms = text.split(/[\n\r\p{Z}\p{P}]+/u)
            if (/\p{Script=Han}/u.test(text)) {
              const segmenter = new Intl.Segmenter('zh', { granularity: 'word' })
              for (const term of segmenter.segment(text)) {
                if (term.isWordLike && /\p{Script=Han}/u.test(term.segment)) terms.push(term.segment)
              }
            }
            return terms
          }
        } },
        locales: { zh: { translations: {
          button: { buttonText: '搜索', buttonAriaLabel: '搜索文档' },
          modal: {
            noResultsText: '没有找到相关内容', resetButtonTitle: '清空搜索',
            displayDetails: '显示详细结果', backButtonTitle: '返回',
            footer: { selectText: '选择', navigateText: '切换', closeText: '关闭' }
          }
        } } }
      }
    }
  }
})
