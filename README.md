# Retrieval & Representation
Swap space for knowledge overflow...

[Information retrieval](docs/index.md) covers text representations, lexical search, indexing, fusion, evaluation and generation. Examples use a fictional library catalog.

[Deployment and agent infrastructure](docs/deployment/index.md) describes service interfaces and execution environments. The [Python example](docs/public/labs/catalog/app.py) uses the standard library.

## Local preview

With Node.js 22 and npm installed, run

    npm ci
    npm run docs:dev

Open the URL printed by VitePress.

## Static build

    npm run docs:build
    npm run docs:preview

The build output is in `docs/.vitepress/dist`. The Pages workflow reads the deployment path from GitHub and rebuilds the site on pushes to `main`.
