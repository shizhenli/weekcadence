import { readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const siteConfig = JSON.parse(
  readFileSync(new URL('./src/config/site.config.json', import.meta.url), 'utf8')
);

const base = siteConfig.basePath && siteConfig.basePath !== '/'
  ? siteConfig.basePath.replace(/\/+$/, '')
  : '/';

function rehypePrefixBase() {
  return (tree) => {
    if (!base || base === '/') return;
    const walk = (node) => {
      if (node && node.type === 'element' && node.tagName === 'a' && typeof node.properties?.href === 'string') {
        const href = node.properties.href;
        if (href.startsWith('/') && !href.startsWith('//') && !href.startsWith(base + '/') && href !== base) {
          node.properties.href = `${base}${href}`;
        }
      }
      if (node && node.type === 'raw' && typeof node.value === 'string') {
        node.value = node.value.replace(new RegExp(`(href|src)="(/(?!/|${base.slice(1)}/)[^"]+)"`, 'g'), `$1="${base}$2"`);
      }
      if (Array.isArray(node?.children)) node.children.forEach(walk);
    };
    walk(tree);
  };
}

export default defineConfig({
  site: siteConfig.siteUrl,
  base,
  trailingSlash: 'always',
  markdown: {
    rehypePlugins: [rehypePrefixBase],
  },
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/404/') && !page.endsWith('/404'),
    }),
  ],
});
