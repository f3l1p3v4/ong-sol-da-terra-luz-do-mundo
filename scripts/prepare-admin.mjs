import { readFile, writeFile, copyFile, mkdir } from 'node:fs/promises';
import { stringify } from 'yaml';
import { loadEnvFile } from 'node:process';
try { loadEnvFile(); } catch (e) { if (e.code !== 'ENOENT') throw e; }
const config=JSON.parse(await readFile(new URL('../cms.config.json',import.meta.url),'utf8'));
const repo=process.env.CMS_GITHUB_REPO;
if(repo && !/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(repo)) throw new Error('CMS_GITHUB_REPO deve ser organizacao/repositorio.');
if(repo) config.backend.repo=repo;
config.backend.branch=process.env.CMS_GITHUB_BRANCH || 'main';
if(process.env.PUBLIC_SITE_URL){config.site_url=process.env.PUBLIC_SITE_URL;config.display_url=config.site_url;config.backend.api_root=`${config.site_url.replace(/\/$/,'')}/api/cms-git`;}
if(!repo) console.warn('CMS: repositório de produção não configurado. Edição local disponível com npm run cms.');
await mkdir('public/admin',{recursive:true});
await writeFile('public/admin/config.yml',stringify(config));
await copyFile('node_modules/decap-cms/dist/decap-cms.js','public/admin/decap-cms.js');
