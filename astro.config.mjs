import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { loadEnvFile } from 'node:process';
try { loadEnvFile(); } catch (error) { if (error.code !== 'ENOENT') throw error; }
const raw = process.env.PUBLIC_SITE_URL;
if (raw && (!/^https?:\/\//.test(raw) || new URL(raw).pathname !== '/')) throw new Error('PUBLIC_SITE_URL deve conter somente a origem pública HTTPS.');
export default defineConfig({ site: raw || undefined, output: 'static', devToolbar: { enabled: false }, trailingSlash: 'always', integrations: raw ? [sitemap({filter: url => !url.endsWith('/404/') && !url.includes('/admin/')})] : [] });
