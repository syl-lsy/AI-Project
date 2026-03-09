import { Plugin } from 'vite';
export default function vitePluginHtmlTitle({ title = '' }): Plugin {
  return {
    name: 'vite-plugin-html-title',
    transformIndexHtml(html) {
      return html.replace(/<title>(.*?)<\/title>/, `<title>${title}</title>`);
    },
  };
}
