import { byId } from './utils.js';
import { t } from './render.js';

export function initHeader() {
  const bar = byId('header');
  const nav = byId('nav');
  const theme = byId('theme');
  const lang = byId('lang');
  const items = [...nav.querySelectorAll('a')];
  let selected;
  function activeSection() {
    const current = ['contact','about','skills','journal','projects'].find(id => {
      const section = byId(id);
      if (!section) return false;
      if (id === 'contact' && scrollY + innerHeight >= document.documentElement.scrollHeight - 3) return true;
      return section.getBoundingClientRect().top <= bar.offsetHeight + innerHeight * .2;
    }) || (byId('post') ? 'journal' : byId('hero-banner').hidden ? 'projects' : '');
    if (selected === current) return;
    selected = current;
    for (const link of items) {
      if (link.hash === '#' + current) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
  }
  const measure = () => {
    document.documentElement.style.setProperty('--header', bar.offsetHeight + 'px');
    activeSection();
  };
  new ResizeObserver(measure).observe(bar);
  addEventListener('scroll', activeSection, {passive:true});
  return () => {
    document.querySelectorAll('[data-text]').forEach(node => node.textContent = t(node.dataset.text));
    nav.setAttribute('aria-label', t('primary'));
    byId('cv').setAttribute('aria-label', t('cv'));
    theme.setAttribute('aria-label', t(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));
    const fr = document.documentElement.lang === 'fr';
    lang.textContent = fr ? 'EN' : 'FR';
    lang.setAttribute('aria-label', fr ? 'Switch to English' : 'Passer en français');
    byId('detail').querySelector('[data-previous]').setAttribute('aria-label',t('back'));
    for (const control of [theme,lang]) {
      const proxy = byId('detail-' + control.id);
      proxy.innerHTML = control.innerHTML;
      proxy.setAttribute('aria-label',control.getAttribute('aria-label'));
      proxy.onclick = () => control.click();
    }
    measure();
  };
}
