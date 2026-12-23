import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; manifest-src 'self'; worker-src 'self'; connect-src 'self'"

export default defineConfig({
  base: '/ewidencja-fizjo/', // nazwa repozytorium na GitHub Pages
  plugins: [
    react(),
    {
      name: 'csp', // tylko w buildzie: tryb deweloperski Reacta potrzebuje skryptów w HTML
      apply: 'build',
      transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' }],
    },
    VitePWA({
      registerType: 'prompt', // nową wersję włącza użytkownik, żeby nie przerwać mu wpisywania
      injectRegister: false,
      manifest: {
        name: 'Ewidencja godzin', short_name: 'Ewidencja', lang: 'pl', display: 'standalone',
        description: 'Ewidencja terapii i miesięczne rozliczenie w Excelu',
        background_color: '#f4f6f5', theme_color: '#0b6b50',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
