import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = import.meta.dirname;
const pages = ['', 'ai', 'visual', 'website', 'portofolio', 'kontak', 'en', '404'];

// Inject shared partials: <!-- @include nav.id --> → src/partials/nav.id.html
const partials = () => ({
  name: 'vivid-partials',
  transformIndexHtml(html) {
    return html.replace(/<!--\s*@include\s+([\w.-]+)\s*-->/g, (_, name) =>
      readFileSync(resolve(root, 'src/partials', `${name}.html`), 'utf8'));
  },
});

export default defineConfig({
  plugins: [partials()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      input: Object.fromEntries(pages.map((p) => [
        p || 'home',
        resolve(root, p === '404' ? '404.html' : p ? `${p}/index.html` : 'index.html'),
      ])),
    },
  },
});
