// Old #project=, #case= and combined links must still resolve on a fresh visit.
export function route(hash, projects, cases, posts = []) {
  const key = hash.slice(1);
  const params = new URLSearchParams(key);
  if (params.has('post')) {
    const post = posts.find(p => p.id === params.get('post'));
    return post ? {post, anchor:'top'} : {missing:true, anchor:'main'};
  }
  const caseId = params.get('case') || params.get('kase');
  const study = cases.find(c => c.id === caseId);
  const id = study?.projects[0] || params.get('project');
  const project = projects.find(p => p.id === id);
  if (project) {
    const n = Number(params.get('chapter'));
    const chapter = study && Number.isInteger(n) && n > 0 && n <= study.article.fr.sections.length + 2;
    return {project, anchor: chapter ? 'chapter-' + n : study ? 'study' : 'top'};
  }
  if (caseId || id) return {missing:true, anchor:'main'};
  const alias = {cases:'projects', main:'projects', home:'top'};
  return {anchor: Object.hasOwn(alias,key) ? alias[key] : key || 'top'};
}

export function startRouter(render) {
  history.scrollRestoration = 'manual';
  let lastHash;
  let timer;
  function save() {
    if (lastHash !== location.hash) return;
    const opened = [...document.querySelectorAll('main details[open]')].map(d => d.id);
    history.replaceState({...history.state, y:scrollY, opened}, '');
  }
  function visit(restore, clicked = false) {
    clearTimeout(timer);
    lastHash = location.hash;
    render(lastHash, restore, clicked);
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.defaultPrevented || event.button || event.metaKey ||
        event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (link.hash === '#main') {
      const main = document.getElementById('main');
      main.scrollIntoView();
      main.focus({preventScroll:true});
      return;
    }
    save();
    const hash = link.hash;
    const card = link.closest('.project, .entry');
    const from = document.getElementById('hero-banner').hidden ? history.state?.from :
      (card ? {y:scrollY, card:card.id, list:card.closest('section').id} : null);
    const back = link.hasAttribute('data-return') && hash === '#' + from?.list;
    const state = back ? {y:from.y, card:from.card} : {from};
    if (hash !== lastHash) history.pushState(state, '', hash);
    else history.replaceState(state, '');
    visit(back ? state : null, true);
  });
  addEventListener('popstate', () => visit(history.state));
  addEventListener('hashchange', () => {
    if (location.hash !== lastHash) visit(null);
  });
  addEventListener('scroll', () => {
    clearTimeout(timer);
    timer = setTimeout(save, 180);
  }, {passive:true});
  addEventListener('pagehide', save);
  document.addEventListener('toggle', e => { if (e.target.closest('main details')) save(); }, true);
  visit(history.state);
  return () => { save(); visit(history.state); };
}
