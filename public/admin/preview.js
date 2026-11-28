/* A prévia é editorial. Confira a composição final no site local antes de publicar. */
window.startSalDaTerraCMS = (extraConfig) => {
  CMS.init(extraConfig);
  CMS.registerPreviewStyle('/admin/preview.css');
  const h = window.h;
  const Preview = ({ entry, widgetFor, getAsset }) => {
    const d = entry.get('data').toJS();
    const image = d.image || d.logo || d.socialImage;
    return h(
      'article',
      { className: 'preview' },
      h('small', {}, 'SAL DA TERRA LUZ DO MUNDO · PRÉVIA EDITORIAL'),
      h('h1', {}, d.title || d.name || d.caption || 'Prévia do conteúdo'),
      d.published === false ? h('p', { className: 'notice' }, 'Rascunho — não aparece no site público') : null,
      image ? h('img', { src: String(getAsset(image)), alt: d.imageAlt || d.alt || '' }) : null,
      ...['intro', 'summary', 'description', 'history', 'presentation', 'aboutTitle', 'about', 'helpTitle', 'helpText', 'phone', 'whatsapp', 'email', 'address', 'cnpj', 'caption']
        .filter((key) => d[key])
        .map((key) => h('p', { key }, d[key])),
      d.status ? h('p', { className: 'notice' }, d.status) : null,
      d.authorized === false ? h('p', { className: 'notice' }, 'Sem autorização: não aparece na galeria') : null,
      d.body ? h('div', {}, widgetFor('body')) : null
    );
  };
  ['pages', 'projects', 'news', 'gallery'].forEach((name) => CMS.registerPreviewTemplate(name, Preview));
  ['settings', 'home', 'about'].forEach((name) => CMS.registerPreviewTemplate(name, Preview));
};
