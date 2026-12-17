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
const trailers = initTrailers(main);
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
byId('lang').onclick = () => {
  state.lang = root.lang = state.lang === 'fr' ? 'en' : 'fr';
  safeSet(LANG_KEY,state.lang);
  updateHeader();
  refresh?.();
};

function warning() {
  return `<p role="alert">${t('error')} <button class="button" data-retry>${t('retry')}</button></p>`;
}
function render(hash, restore, clicked) {
  const r = route(hash,state.projects,state.cases,state.posts);
  const view = r.post?.id || r.project?.id || (r.missing ? 'missing' : 'home');
  const changed = current !== view;
  if (byId('gallery').open) byId('gallery').close();
  if (changed || language !== state.lang) {
    current = view;
    language = state.lang;
    const content = r.missing
      ? `<section class="section"><h1>${t('notFound')}</h1><a href="#projects">← ${t('all')}</a></section>`
      : r.post ? post(r.post) : r.project ? project(r.project) : home();
    main.innerHTML = (state.incomplete ? warning() : '') + content;
    byId('footer').innerHTML = footer();
    delete root.dataset.detail;
    scene(view === 'home');
    const title = r.post ? local(r.post).title : r.project ? local(r.project.title) : '';
    document.title = (title ? title + ' · ' : '') + 'Nathan Tandille · Associate Producer | Game Design & QA';
    document.querySelector('meta[name=description]').content = r.post ? local(r.post).excerpt :
      r.project ? local(r.project.summary) : t('roleIntro');
    trailers();
  }
  if (restore?.opened) {
    for (const el of main.querySelectorAll('details')) el.open = restore.opened.includes(el.id);
  }
  const target = byId(r.anchor);
  if (target?.classList.contains('chapter') && !restore?.opened) target.open = true;
  if (restore && Number.isFinite(restore.y)) {
    window.scrollTo(0,restore.y);
    if (restore.card) byId(restore.card)?.focus({preventScroll:true});
  } else {
    const behavior = clicked && !changed && !reduced.matches ? 'smooth' : 'instant';
    if (r.anchor === 'top' || !target) window.scrollTo({top:0,behavior});
    else target.scrollIntoView({block:'start',behavior});
    if (clicked) (target?.querySelector(':scope > summary') || target ||
      (view === 'home' ? byId('hero-banner') : main)).focus({preventScroll:true});
  }
  if (changed && view === 'home' && scrollY > 0) scene(true);
  updateHeader();
  expansionLabel();
}

function expansionLabel() {
  const button = main.querySelector('[data-expand]');
  if (button) button.textContent = t(main.querySelector('.chapter:not([open])') ? 'expand' : 'collapse');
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
main.addEventListener('toggle', expansionLabel, true);
main.addEventListener('click', event => {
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
    const expand = !!main.querySelector('.chapter:not([open])');
    main.querySelectorAll('.chapter').forEach(node => node.open = expand);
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
