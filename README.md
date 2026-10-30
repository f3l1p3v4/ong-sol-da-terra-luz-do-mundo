# ONG Sal da Terra Luz do Mundo

Site institucional estático em Astro 7 + TypeScript e Decap CMS 3, em português. Conteúdo versionado, sem banco de dados, formulário, rastreadores ou pagamentos. Não foi publicado e a autenticação de produção ainda precisa ser configurada e verificada.

## Instalar e executar

Use Node **22.23.4 ou superior** (ver `.nvmrc`).

```sh
nvm install
nvm use
npm ci
cp .env.example .env
npm run dev
```

Abra o endereço mostrado pelo Astro (normalmente `http://127.0.0.1:4321`).

```sh
npm run check
npm run build
npm run preview
```

O resultado está em `dist`. Não edite `dist`, pois ele é recriado. O arquivo `package-lock.json` fixa as dependências. O site público não usa React; o Decap utiliza React internamente somente em `/admin/`.

## Estrutura e conteúdo

- `src/data/settings.json`: fonte única de contatos, redes, logo, descrição, imagem social e dados opcionais de doação.
- `src/data/home.json`: destaque, apresentação e chamadas para ajudar.
- `src/data/about.json`: história e apresentação da página sobre.
- `src/content/projetos/*.md`: iniciativas, situação e destaque na inicial.
- `src/content/noticias/*.md`: publicações e rascunhos.
- `src/content/galeria/*.json`: fotos, legendas, descrição e confirmação de autorização.
- `src/content.config.ts` e `src/lib/site.ts`: validação de conteúdo e configuração. Erros impedem o build, incluindo imagem sem descrição e slugs inválidos/duplicados.
- `src/components`, `src/layouts`, `src/styles`: componentes e identidade visual.
- `cms.config.json`: fonte da configuração do painel, com os mesmos nomes de campos do conteúdo. `public/admin/config.yml` e o bundle do CMS são gerados em `predev`/`prebuild`; não edite esses arquivos gerados.

As páginas funcionam sem JavaScript; o menu compacto é uma melhoria progressiva. Notícias sem publicação ou com data futura não geram páginas. Sem notícias, a seção inicial fica oculta e a listagem apresenta estado vazio. Datas usam UTC. A data futura **não agenda build**: é necessário novo deploy após a data. Sem fotos autorizadas, a galeria fica oculta. Sem Facebook configurado, o botão não aparece. O ano do rodapé é atualizado em cada build.

## Editar pelo CMS local

Em um segundo terminal, na raiz do projeto:

```sh
npm run cms
```

Com `npm run dev` ativo, visite `http://127.0.0.1:4321/admin/`. `local_backend: true` usa o proxy local do Decap na porta 8081, sem OAuth. A edição local grava **arquivos reais**, não cria uma autenticação simulada de produção. Não exponha o proxy à internet; execute apenas na máquina de desenvolvimento. Se o proxy não estiver disponível, não confunda o login remoto exibido com o modo local. Consulte [Decap Proxy](https://decapcms.org/docs/decap-proxy/).

O painel tem prévia editorial de textos e imagens. Para ver o layout completo, abra a página correspondente no site local; o Astro acompanha as alterações. A prévia editorial não replica integralmente a página pública. Para testar uploads, envie um arquivo autorizado e verifique a renderização no site. O servidor local não substitui um teste de autenticação e commit em produção.

## Hospedar na Netlify

1. Crie um repositório Git controlado pela ONG, preferencialmente privado. Envie o projeto e seu lockfile. Não envie `.env`, tokens ou segredos.
2. Na Netlify, importe o repositório e selecione o branch de produção (padrão `main`). Use build `npm run build`, publicação `dist`. `netlify.toml` configura esses valores e Node 22.23.4.
3. Configure `PUBLIC_SITE_URL` com a origem pública definitiva (HTTPS, sem caminho), `CMS_GITHUB_REPO` com `organizacao/repositorio` e `CMS_GITHUB_BRANCH` com o branch real. Não coloque credenciais nessas variáveis.
4. Faça um deploy quando autorizado pela ONG. O domínio `.netlify.app` real pode ser usado antes de um domínio próprio; ao mudar a origem, atualize a variável e gere novo build.
5. Sem `PUBLIC_SITE_URL`, o build local omite canonical, URL absoluta de Open Graph e sitemap. Assim não publica domínio fictício. Com a variável, são gerados canonical por página, sitemap e referência no `robots.txt`. Configure também uma imagem social autorizada no CMS para completar `og:image`.
6. Configure a autenticação abaixo e teste o ciclo completo de edição.

Não há publicação automática executada por este projeto fora dos deploys do repositório configurados por você.

## Autenticação de produção: GitHub + OAuth da Netlify

A documentação da Netlify consultada em 29/10/2026 marca **Git Gateway como descontinuado**. Por isso este projeto não depende de Netlify Identity/Git Gateway. Usa o [backend GitHub documentado pelo Decap](https://decapcms.org/docs/github-backend/) com o [provedor OAuth da Netlify](https://docs.netlify.com/manage/security/secure-access-to-sites/oauth-provider-tokens/).

1. Confirme que `CMS_GITHUB_REPO` e `CMS_GITHUB_BRANCH` correspondem ao repositório e branch usados pelo site. Sem a variável, o painel usa um marcador explícito `CONFIGURAR/REPOSITORIO`; login e salvamento de produção não funcionarão até a configuração.
2. No GitHub, abra **Settings → Developer settings → OAuth Apps → New OAuth App**. Use o endereço público real do site e callback **`https://api.netlify.com/auth/done`**.
3. Na Netlify, abra **Project configuration → Security → OAuth → Authentication providers → Install provider → GitHub**. Cadastre Client ID e Client Secret do aplicativo. O secret permanece no painel da Netlify, nunca no Git, CMS, variáveis públicas ou frontend.
4. Convide somente os editores aprovados pela ONG, com contas GitHub, como colaboradores do repositório com permissão de escrita (**Settings → Collaborators / Manage access**). Eles precisam aceitar o convite e autorizar o aplicativo OAuth. Em organizações, pode ser necessária autorização do aplicativo pelo administrador. Não habilite open authoring.
5. O acesso depende das permissões do repositório. A presença da página `/admin/` não concede permissão de edição; não existe cadastro público de editor neste fluxo. Remova o colaborador no GitHub para revogar acesso. Proteção de branch que impeça commits diretos exige fluxo editorial/revisão separado; a configuração atual usa publicação simples no branch informado.
6. Faça novo build e abra `/admin/` no domínio Netlify real. Entre com uma conta convidada, salve uma alteração pequena e aprovada, confira o commit no branch e aguarde o deploy da Netlify. Verifique a alteração no site. Teste também que um usuário sem permissão não consegue salvar. Só então considere a integração validada.

Se o provedor OAuth não estiver disponível na conta Netlify, a alternativa documentada é um servidor OAuth próprio compatível com o backend GitHub (definindo `backend.base_url` e `auth_endpoint` em `cms.config.json`) ou [Decap Turbo](https://decapcms.org/docs/choosing-a-backend/) após avaliar condições e acesso. Essas opções exigem configuração externa; não são ativadas aqui. Não migre automaticamente para Git Gateway descontinuado. Não armazene tokens manualmente no código.

## Rotina de edição para a ONG

1. Entre em `/admin/` com a conta autorizada.
2. **Páginas e configurações → Configurações gerais** altera todos os contatos em um só lugar. O link do Maps deriva do endereço; telefone e WhatsApp viram links automaticamente. Preserve a grafia do e-mail até confirmação da ONG. Facebook vazio oculta o botão. Logo opcional substitui a marca tipográfica no cabeçalho.
3. **Página inicial / Quem somos** altera os textos e imagens opcionais. Esses campos alimentam diretamente o Astro.
4. **Projetos e ações → Novo** cria título, slug, resumo, imagem, descrição, conteúdo, destaque e situação. Use destaque para aparecer na inicial. Consulte disponibilidade quando não houver confirmação de atividade vigente.
5. **Notícias e atividades → Novo** cria publicação; mantenha “Publicar no site” desativado enquanto prepara o texto. Ao ativar e salvar, ela entra no próximo build se a data não for futura. Para retirar uma notícia, desative a opção e salve.
6. **Galeria autorizada → Nova foto** inclui foto, legenda e texto alternativo. A foto só aparece ao marcar a confirmação de autorização. Cadastre apenas arquivos cuja autorização foi confirmada pela ONG. Evite nomes e dados de beneficiários nas legendas.
7. Imagens são enviadas a `public/uploads`. Prefira WebP/JPEG, até 1600 px e arquivos pequenos. O componente `Media` usa `astro:assets` para gerar WebP responsivo, dimensões e carregamento tardio (o destaque é prioritário). O site funciona sem qualquer foto. O logo mantém proporções. As fontes são locais e têm licença em `public/fonts/OFL.txt`.
8. **Doações institucionais** começa desativado e vazio. A seção só aparece com confirmação ativada, beneficiário preenchido e pelo menos Pix ou dados bancários. O QR Code é opcional e nunca aparece sozinho. Confirme titularidade institucional e correspondência do QR antes de ativar. Não use CPF ou dados de campanhas individuais.
9. Revise na prévia editorial e salve. No ambiente de produção, o Decap grava um commit no GitHub. O webhook da Netlify inicia o build; se ele passar, a atualização substitui o site. Se falhar, o site anterior permanece e será preciso corrigir o conteúdo. O painel não faz deploy por conta própria. O histórico Git permite restaurar conteúdo com apoio do mantenedor.

## Confirmações antes da publicação

- Validar telefone, WhatsApp, endereço, CEP, CNPJ e grafia do e-mail: há versões antigas divergentes. Os valores iniciais são exatamente os fornecidos no pedido.
- A origem em 2013 está atribuída à descrição do Facebook; não constitui uma declaração de missão oficial. Revisar e aprovar os textos editoriais com a ONG.
- Confirmar se o Projeto Crianças do Futuro continua disponível, faixas etárias e atividades atuais. Não há horários antigos publicados.
- Confirmar endereço oficial do Facebook antes de preencher o campo.
- Substituir o tratamento tipográfico pelo logo oficial, se disponível, e enviar imagem social autorizada.
- Confirmar autorização de cada fotografia, especialmente de crianças/adolescentes. Nenhuma captura de rede social ou foto de beneficiário foi adicionada.
- Confirmar dados institucionais de doação antes de ativar. Nenhuma chave Pix, QR Code ou informação bancária de terceiros foi incluída.
- Definir responsáveis por manutenção, convites, revisão de conteúdo, privacidade e guarda das autorizações.
- Configurar domínio, variáveis, OAuth, permissões GitHub e verificar login → edição → commit → build → site. Esse ciclo não foi testado em produção por não haver acesso às contas.

## Referências técnicas

- [Astro: instalação e requisitos](https://docs.astro.build/en/install-and-setup/) e [coleções de conteúdo](https://docs.astro.build/en/guides/content-collections/).
- [Decap: backend GitHub](https://decapcms.org/docs/github-backend/), [proxy local](https://decapcms.org/docs/decap-proxy/) e [configuração](https://decapcms.org/docs/configuration-options/).
- [Netlify: OAuth](https://docs.netlify.com/manage/security/secure-access-to-sites/oauth-provider-tokens/) e [Git Gateway descontinuado](https://docs.netlify.com/manage/security/secure-access-to-sites/git-gateway/).

O site de referência `https://ongmaoamiga.org/` retornou erro 502 durante a implementação. Os prints mencionados não estavam entre os arquivos disponíveis. A composição foi criada a partir da direção visual escrita, sem copiar marca, textos ou imagens de terceiros.

O registro dos testes realizados e dos alertas de dependências está em [VALIDACAO.md](./VALIDACAO.md).
# ong-sol-da-terra-luz-do-mundo
