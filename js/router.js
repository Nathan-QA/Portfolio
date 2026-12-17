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

// Use the same paragraph or control after a reflow. A pixel offset alone
// can move a reader several sections ahead when a phone rotates.
const blocks = '.story section > *, .lead, .project-body > section, .note-link, .chapter, .end';
const edge = host => host.id === 'main'
  ? document.getElementById('header').offsetHeight : host.getBoundingClientRect().top;

function bookmark(host, opener) {
  const top = edge(host);
  const items = host.querySelectorAll(blocks);
  const index = opener ? -1 : [...items].findIndex(el => el.getBoundingClientRect().bottom > top);
  const el = opener || items[index];
  if (!el) return;
  const rect = el.getBoundingClientRect();
  const gap = rect.top - top;
  if (!opener && gap > 90) return;
  return {index, gap, fraction: Math.min(0, gap) / Math.max(1,rect.height)};
}

export function restorePosition(info, host) {
  const surface = host.id === 'main' ? window : host;
  const card = info.card && document.getElementById(info.card);
  const anchor = info.anchor;
  let y = info.y;
  if (anchor && (info.width !== innerWidth || info.lang !== document.documentElement.lang)) {
    const el = card || host.querySelectorAll(blocks)[anchor.index];
    if (el) {
      const rect = el.getBoundingClientRect();
      const gap = anchor.gap < 0 ? anchor.fraction * rect.height : Math.min(anchor.gap, innerHeight * .42);
      y = (surface === window ? scrollY : host.scrollTop) + rect.top - edge(host) - gap;
    }
  }
  surface.scrollTo(0, y);
  if (card && surface === window) card.focus({preventScroll:true});
}

// Only visits that originate on the home page use a dialog. A shared
// link is a complete page, with the same chapter and language controls.
export function startRouter(render, showPhoto) {
  history.scrollRestoration = 'manual';
  const dialog = document.getElementById('detail');
  const pane = document.getElementById('detail-body');
  const gallery = document.getElementById('gallery');
  let lastHash, renderedLang, timer, closing = false;
  function save(opener) {
    if (lastHash !== location.hash) return;
    const host = dialog.open ? pane : document.getElementById('main');
    const opened = [...host.querySelectorAll('details[open]')].map(d => d.id);
    const y = dialog.open ? pane.scrollTop : scrollY;
    const info = {...history.state, y, opened, width:innerWidth, lang:renderedLang,
      card:opener?.id, anchor:bookmark(host,opener)};
    history.replaceState(info, '');
  }
  function visit(restore, clicked = false) {
    clearTimeout(timer);
    closing = false;
    const photo = restore?.photo;
    const photoOnly = lastHash === location.hash && (gallery.open || Number.isInteger(photo));
    lastHash = location.hash;
    if (gallery.open) gallery.close();
    if (!photoOnly) render(lastHash, restore, clicked);
    renderedLang = document.documentElement.lang;
    if (Number.isInteger(photo)) showPhoto(document.querySelectorAll('[data-zoom]')[photo]);
  }
  function dismiss() {
    // All the entries skipped here were pushed while this dialog was open.
    const depth = history.state?.depth;
    if (!dialog.open || !depth || closing) return;
    closing = true;
    save();
    history.go(-depth);
  }
  dialog.addEventListener('cancel', event => { event.preventDefault(); dismiss(); });
  dialog.addEventListener('click', event => {
    if (event.target === dialog || event.target.closest('[data-dismiss]')) dismiss();
    if (!closing && event.target.closest('[data-previous]')) {
      closing = true;
      save();
      history.back();
    }
  });

  // One history entry for the whole gallery, including a direct visit
  // to a project page. Swiping through pictures doesn't stack new entries.
  function closePhoto(event) {
    event.preventDefault();
    if (closing) return;
    closing = true;
    history.back();
  }
  gallery.addEventListener('cancel', closePhoto);
  gallery.addEventListener('submit', closePhoto);
  gallery.addEventListener('click', event => {
    if (event.target === gallery) closePhoto(event);
  });

  document.addEventListener('click', event => {
    const zoom = event.target.closest('[data-zoom]');
    if (zoom && !gallery.open) {
      clearTimeout(timer);
      save();
      const photo = [...document.querySelectorAll('[data-zoom]')].indexOf(zoom);
      history.pushState({...history.state, photo}, '');
      showPhoto(zoom);
      return;
    }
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
  addEventListener('resize', () => {
    const info = history.state;
    if (!info?.anchor || info.width === innerWidth || lastHash !== location.hash) return;
    restorePosition(info, dialog.open ? pane : document.getElementById('main'));
    schedule();
  });
  addEventListener('pagehide', () => save());
  document.addEventListener('toggle', e => {
    if (e.target.closest('main details, #detail-body details')) schedule();
  }, true);
  visit(history.state);
  return () => { save(); visit(history.state); schedule(); };
}
