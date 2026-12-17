// Old #project=, #case= and combined links must still resolve on a fresh visit.
export function route(hash, projects, cases, posts = []) {
  const key = hash.slice(1);
  const params = new URLSearchParams(key);
  if (params.has('post')) {
    const post = posts.find(p => p.id === params.get('post'));
    if (!post) return {missing:true, anchor:'main'};
    const part = Number(params.get('part'));
    const valid = Number.isInteger(part) && part > 0 && part <= post.fr.sections.length;
    return {post, anchor:valid ? 'part-' + part : 'top'};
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

// Only visits that originate on the home page use a dialog. A shared
// link is a complete page, with the same chapter and language controls.
export function startRouter(render) {
  history.scrollRestoration = 'manual';
  const dialog = document.getElementById('detail');
  const pane = document.getElementById('detail-body');
  let lastHash, timer;
  function save(opener) {
    if (lastHash !== location.hash) return;
    const host = dialog.open ? pane : document.getElementById('main');
    const opened = [...host.querySelectorAll('details[open]')].map(d => d.id);
    const y = dialog.open ? pane.scrollTop : scrollY;
    const info = {...history.state, y, opened};
    if (opener) info.card = opener.id;
    history.replaceState(info, '');
  }
  function visit(restore, clicked = false) {
    clearTimeout(timer);
    lastHash = location.hash;
    render(lastHash, restore, clicked);
  }
  function dismiss() {
    // All the entries skipped here were pushed while this dialog was open.
    const depth = history.state?.depth;
    if (!dialog.open || !depth) return;
    save();
    history.go(-depth);
  }
  dialog.addEventListener('cancel', event => { event.preventDefault(); dismiss(); });
  dialog.addEventListener('click', event => {
    if (event.target === dialog || event.target.closest('[data-dismiss]')) dismiss();
    if (event.target.closest('[data-previous]')) { save(); history.back(); }
  });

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
    const hash = link.hash;
    const detail = /^#(project|case|kase|post)=/.test(hash);
    const open = detail && !dialog.open && !document.getElementById('hero-banner').hidden;
    if (dialog.open && link.hasAttribute('data-return') && hash === history.state?.origin) {
      dismiss();
      return;
    }
    save(open ? link : null);
    const next = {};
    if (open || (dialog.open && detail)) {
      next.depth = (history.state?.depth || 0) + Number(hash !== lastHash);
      next.origin = open ? '#' + link.closest('section')?.id : history.state.origin;
    }
    if (hash !== lastHash) history.pushState(next, '', hash);
    else history.replaceState(next, '');
    visit(null, true);
  });
  addEventListener('popstate', () => visit(history.state));
  addEventListener('hashchange', () => {
    if (location.hash !== lastHash) visit(null);
  });
  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(save, 120);
  };
  pane.addEventListener('scroll', schedule, {passive:true});
  addEventListener('scroll', schedule, {passive:true});
  addEventListener('pagehide', () => save());
  document.addEventListener('toggle', e => {
    if (e.target.closest('main details, #detail-body details')) save();
  }, true);
  visit(history.state);
  return () => { save(); visit(history.state); };
}
