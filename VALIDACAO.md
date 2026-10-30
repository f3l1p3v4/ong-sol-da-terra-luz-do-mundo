# Validação da entrega

Verificação local em 29/10/2026. Nenhum deploy foi realizado.

- Node 22.23.4, Astro 7.4.4, TypeScript e Decap CMS 3.17.3, com versões resolvidas no lockfile.
- `npm run check`: sem erros, avisos ou sugestões de tipos.
- `npm run build`: geração estática das páginas públicas, 404, painel e robots.
- Navegador Chromium: início, sobre, projetos, detalhe da iniciativa, notícias, como ajudar, contato, privacidade e 404 nas larguras 360, 390, 768 e 1440 px. Sem rolagem horizontal.
- Menu mobile: abrir, estado `aria-expanded`, fechar com Escape e retorno do foco. Conteúdo e navegação continuam disponíveis com JavaScript desativado.
- Painel `/admin/`: carregamento, login pelo proxy **local**, leitura das coleções, edição, prévia editorial e salvamento de uma alteração em arquivo. O conteúdo original foi restaurado. Nenhum OAuth de produção foi testado.
- Arquivo de imagem técnico temporário: importação de upload, geração de WebP em duas larguras e preservação das dimensões/proporção no build.
- Fixtures temporárias: notícia publicada gera detalhe; rascunho não gera; somente foto autorizada entra na galeria; dados institucionais de doação aparecem quando habilitados e preenchidos. Fixtures removidas após o teste.
- Build de teste com URL de loopback: canonical, Open Graph, sitemap e robots gerados; painel excluído do sitemap. Build final sem URL definida não inclui domínio fictício nem sitemap.
- Auditoria automática axe de regras WCAG A/AA na inicial, sobre, detalhe de projeto, como ajudar, contato e notícias. Os contrastes apontados foram ajustados. Verificação automática não substitui avaliação humana de acessibilidade.
- Referência externa indisponível (HTTP 502). Nenhum print, logo ou fotografia foi encontrado entre os arquivos anexados; os grafismos são vetoriais próprios.

## Dependências e limites

`npm audit --omit=dev` não apontou vulnerabilidades. A árvore de desenvolvimento do Decap/servidor local apresenta 37 alertas transitivos (2 baixos, 25 moderados e 10 altos), incluindo avisos de negação de serviço em parsers e validadores. `npm audit fix` sem mudanças incompatíveis não os resolveu. O bundle do Decap é fornecido pelo pacote oficial e servido apenas no painel; a classificação como dependência de desenvolvimento não significa que esse bundle esteja isento dos avisos. Não foram forçadas versões incompatíveis ou uma migração não testada. O responsável técnico deve acompanhar as correções upstream e reavaliar o painel antes da abertura em produção.

A edição de produção e a atualização por commit/deploy precisam de repositório GitHub, permissões por convite, configuração OAuth e acesso à Netlify, conforme o README. Também precisam ser aprovados pela ONG: dados de contato, texto institucional, disponibilidade das atividades, imagem social, logo e qualquer foto ou informação de doação a cadastrar.
