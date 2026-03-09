import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import vitePluginHtmlTitle from './plugins/vite-plugin-html-title';
// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), vitePluginHtmlTitle({ title: 'AI-Project' })],
  server: {
    port: 8008,
    open: true,
    proxy: {
      '/api': {
        target: 'http://localhost:7001',
        changeOrigin: true,
        rewrite: path => path.replace(/^\/api/, ''),
      },
    },
  },
});
