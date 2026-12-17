import { CONFIG, LANG_KEY, THEME_KEY } from './config.js';
import { byId, safeGet, safeSet } from './utils.js';
import { state } from './state.js';
import { loadContent } from './data.js';
import { initHeader } from './header.js';
import { initScene, initGallery, initTrailers } from './ui.js';
import { t, local, home, footer, project, post } from './render.js';
import { route, startRouter } from './router.js';

const root = document.documentElement;
state.lang = root.lang;
const main = byId('main');
const updateHeader = initHeader();
const scene = initScene();
const dialog = byId('detail');
const pane = byId('detail-body');
const trailers = initTrailers(document);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let current, refresh;
let language;

function setTheme(theme) {
  root.dataset.theme = theme;
  document.querySelector('meta[name=theme-color]').content = theme === 'dark' ? '#1e1a17' : '#fff4e5';
  updateHeader();
}
setTheme(root.dataset.theme);
byId('theme').onclick = () => {
  const mode = root.dataset.theme === 'dark' ? 'light' : 'dark';
  safeSet(THEME_KEY,mode);
  setTheme(mode);
};
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', event => {
  if (!safeGet(THEME_KEY)) setTheme(event.matches ? 'dark' : 'light');
});
// Paragraphs and figures are paired across translations. A pixel offset alone
// drifts over the length of an article, especially on narrow screens.
function readingAnchor() {
  const blocks = () => [...document.querySelectorAll('.story section > *')];
  const top = () => dialog.open ? pane.getBoundingClientRect().top : byId('header').offsetHeight;
  const before = blocks();
  const edge = top();
  const index = before.findIndex(el => el.getBoundingClientRect().bottom > edge);
  if (index < 0) return;
  const offset = before[index].getBoundingClientRect().top - edge;
  if (offset > 90) return;
  return () => {
    const item = blocks()[index];
    if (item) (dialog.open ? pane : window).scrollBy(0,item.getBoundingClientRect().top - top() - offset);
  };
}
byId('lang').onclick = () => {
  const resumeReading = readingAnchor();
  state.lang = root.lang = state.lang === 'fr' ? 'en' : 'fr';
  safeSet(LANG_KEY,state.lang);
  updateHeader();
  refresh?.();
  resumeReading?.();
};

function warning() {
  return `<p role="alert">${t('error')} <button class="button" data-retry>${t('retry')}</button></p>`;
}

function updateProgress() {
  const meter = byId('reading');
  if (!meter) return;
  const scroll = dialog.open ? pane : document.scrollingElement;
  meter.value = scroll.scrollTop / Math.max(1,scroll.scrollHeight - scroll.clientHeight);
}
pane.addEventListener('scroll',updateProgress,{passive:true});
addEventListener('scroll',updateProgress,{passive:true});
addEventListener('resize',updateProgress);

function render(hash, restore, clicked) {
  const r = route(hash,state.projects,state.cases,state.posts);
  const view = r.post?.id || r.project?.id || (r.missing ? 'missing' : 'home');
  const overlay = !!history.state?.depth;
  const host = overlay ? pane : main;
  const changed = current !== view || overlay !== dialog.open;
  const translated = language !== state.lang;
  const underlying = overlay ? 'home' : view;
  if (byId('gallery').open) byId('gallery').close();
  if (!overlay && dialog.open) {
    dialog.close();
    pane.replaceChildren();
  }
  if (changed || translated) {
    const title = r.post ? local(r.post).title : r.project ? local(r.project.title) : '';
    const content = () => r.missing
      ? `<section class="section"><h1>${t('notFound')}</h1><a href="#projects">← ${t('all')}</a></section>`
      : r.post ? post(r.post) : r.project ? project(r.project) : home();
    // Keep the home DOM, selected skill, scroll and opener while browsing a dialog.
    if (main.dataset.view !== underlying || translated) {
      main.dataset.view = underlying;
      main.innerHTML = (state.incomplete ? warning() : '') + (overlay ? home() : content());
      byId('footer').innerHTML = footer();
      delete root.dataset.detail;
      scene(underlying === 'home');
    }
    if (overlay) {
      pane.innerHTML = content();
      byId('detail-title').textContent = title;
      dialog.setAttribute('aria-label', title || t('notFound'));
      dialog.querySelector('[data-copy]').textContent = t('share');
      if (!dialog.open) dialog.showModal();
    }
    current = view;
    language = state.lang;
    document.title = (title ? title + ' · ' : '') + 'Nathan Tandille · Associate Producer | Game Design & QA';
    document.querySelector('meta[name=description]').content = r.post ? local(r.post).excerpt :
      r.project ? local(r.project.summary) : t('roleIntro');
    trailers();
  }
  if (overlay) dialog.querySelector('[data-previous]').hidden = history.state.depth <= 1;
  if (restore?.opened) {
    for (const el of host.querySelectorAll('details')) el.open = restore.opened.includes(el.id);
  }
  const target = byId(r.anchor);
  if (target?.classList.contains('chapter') && !restore?.opened) target.open = true;
  const surface = overlay ? pane : window;
  if (restore && Number.isFinite(restore.y)) {
    surface.scrollTo(0,restore.y);
    if (restore.card && !overlay) byId(restore.card)?.focus({preventScroll:true});
  } else {
    const behavior = clicked && !changed && !reduced.matches ? 'smooth' : 'instant';
    if (r.anchor === 'top' || !target) surface.scrollTo({top:0,behavior});
    else if (overlay) {
      const top = pane.scrollTop + target.getBoundingClientRect().top - pane.getBoundingClientRect().top;
      pane.scrollTo({top:top - 22,behavior});
    } else target.scrollIntoView({block:'start',behavior});
    if (clicked) (target?.querySelector(':scope > summary') || target ||
      (view === 'home' ? byId('hero-banner') : host)).focus({preventScroll:true});
  }
  if (changed && view === 'home' && scrollY > 0) scene(true);
  updateHeader();
  updateProgress();
  expansionLabel();
}
function expansionLabel() {
  const button = document.querySelector('[data-expand]');
  if (button) button.textContent = t(document.querySelector('.chapter:not([open])') ? 'expand' : 'collapse');
}
async function copy(button) {
  const email = button.dataset.copy === 'email';
  const value = email ? CONFIG.EMAIL : location.href;
  try {
    await navigator.clipboard.writeText(value);
    button.textContent = t('copied');
    setTimeout(() => button.textContent = t(email ? 'copy' : 'share'), 1800);
  } catch {
    window.prompt(t(email ? 'copy' : 'share'),value);
  }
}
document.addEventListener('toggle', expansionLabel, true);
document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.skill) {
    state.skill = button.dataset.skill;
    for (const control of main.querySelectorAll('[data-skill]')) {
      control.setAttribute('aria-pressed',control === button);
      byId(control.getAttribute('aria-controls')).hidden = control !== button;
    }
  }
  if (button.hasAttribute('data-expand')) {
    const expand = !!document.querySelector('.chapter:not([open])');
    document.querySelectorAll('.chapter').forEach(node => node.open = expand);
  }
  if (button.dataset.copy) copy(button);
  if (button.hasAttribute('data-retry')) location.reload();
});

initGallery(t);
async function boot() {
  try {
    Object.assign(state, await loadContent());
  } catch (error) {
    console.error(error);
    state.incomplete = true;
  }
  refresh = startRouter(render);
}
boot();
