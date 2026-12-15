import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { nodePolyfills } from 'vite-plugin-node-polyfills'

function preloadGeistPlugin(): Plugin {
  return {
    name: 'ovron-preload-geist',
    enforce: 'post',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (!ctx.bundle) {
          return html
        }
        const geistFile = Object.keys(ctx.bundle).find((key) =>
          /geist-latin-wght-normal.*\.woff2$/.test(key),
        )
        if (!geistFile) {
          return html
        }
        const href = geistFile.startsWith('/') ? geistFile : `/${geistFile}`
        return {
          html,
          tags: [
            {
              tag: 'link',
              attrs: {
                rel: 'preload',
                as: 'font',
                type: 'font/woff2',
                crossorigin: '',
                href,
              },
              injectTo: 'head',
            },
          ],
        }
      },
    },
  }
}

export default defineConfig({
  plugins: [
    react(),
    nodePolyfills({
      include: ['buffer', 'process'],
      globals: {
        Buffer: true,
        process: true,
      },
      protocolImports: true,
    }),
    preloadGeistPlugin(),
  ],
})
