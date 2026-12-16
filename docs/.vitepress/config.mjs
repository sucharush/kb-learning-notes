import { defineConfig } from 'vitepress'

export default defineConfig({
  lang: 'en-US',
  title: 'Retrieval & Representation',
  description: 'Text representation, retrieval algorithms and service infrastructure',
  base: (process.env.PAGES_BASE || '').replace(/\/$/, '') + '/',
  cleanUrls: false,
  markdown: { math: true },
  themeConfig: {
    siteTitle: 'Retrieval & Representation',
    nav: [
      { text: 'Contents', link: '/' },
      { text: 'Retrieval', link: '/#information-retrieval' },
      { text: 'Deployment', link: '/deployment/' },
      { text: 'References', link: '/references' }
    ],
    sidebar: [
      { text: 'Contents', items: [{ text: 'Overview', link: '/' }] },
      {
        text: 'Information Retrieval',
        items: [
          {
            text: '1. Embedding models & dense retrieval',
            link: '/embeddings/',
            collapsed: true,
            items: [
              { text: 'Representations & encoding', link: '/embeddings/representations' },
              { text: 'Training objectives', link: '/embeddings/training-objectives' },
              { text: 'Contrastive learning', link: '/embeddings/contrastive-learning' },
              { text: 'Similarity & retrieval', link: '/embeddings/similarity-and-retrieval' }
            ]
          },
          { text: '2. Lexical retrieval & BM25', link: '/retrieval/bm25' },
          { text: '3. Documents, chunks & indexes', link: '/retrieval/indexes' },
          { text: '4. Hybrid search & reranking', link: '/retrieval/hybrid' },
          { text: '5. Retrieval evaluation', link: '/retrieval/evaluation' },
          { text: '6. Retrieval-augmented generation', link: '/retrieval/rag' }
        ]
      },
      {
        text: 'Deployment & Agent Infrastructure',
        items: [
          { text: 'Overview', link: '/deployment/' },
          { text: '1. From code to a running service', link: '/deployment/running-service' }
        ]
      },
      { text: 'Sources', items: [{ text: 'Papers & documentation', link: '/references' }] }
    ],
    outline: { level: [2, 3], label: 'On this page' },
    search: { provider: 'local' },

  }
})
