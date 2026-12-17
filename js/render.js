import { state } from './state.js';
import { CONFIG, I, highlights } from './config.js';

export const t = key => I[state.lang][key];
export const local = value => value?.[state.lang] ?? value?.fr ?? value?.en ?? value ?? '';
const esc = value => String(value ?? '').replace(/[&<>"]/g, c =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'}[c]));
const text = value => esc(local(value)).replace(/ (?=[:!?;])/g,'\u00a0');
const array = v => Array.isArray(v) ? v : v ? [v] : [];
const paragraphs = v => array(local(v)).map(p => `<p>${text(p)}</p>`).join('');
const bullets = v => array(local(v)).length
  ? `<ul>${array(local(v)).map(p => `<li>${text(p)}</li>`).join('')}</ul>` : '';
const external = (url, label) =>
  `<a class="out" target="_blank" rel="noopener" href="${esc(url)}">${text(label)} <span aria-hidden="true">↗</span></a>`;
const href = p => '#project=' + encodeURIComponent(p.id);
const image = p => highlights[p.id]?.image || p.images.cover;
const pitch = p => text(highlights[p.id] || p.summary);
const linkedCase = p => state.cases.find(c => c.projects.includes(p.id));

function preview(p, lead) {
  return `<a class="project ${lead ? 'featured' : ''}" href="${href(p)}" id="card-${esc(p.id)}">
    <div class="art"><img src="${esc(image(p))}" alt="" ${lead ? 'fetchpriority="high"' : 'loading="lazy"'}></div>
    <div class="copy">
      <span class="eyebrow">${text(p.role)}${lead ? ' · ' + text(p.projectInfo.engine) : ''}</span>
      <h3>${text(p.title)}</h3>
      <p>${pitch(p)}</p>
      <span class="link">${lead && linkedCase(p) ? t('featured') : t('view')} <span>→</span></span>
    </div>
  </a>`;
}

function timeline() {
  const events = [
    ['pyla','pyla'], ['bretagne','distant-shore-bretagne'],
    ['ltag','ltag-ltdc'], ['uma','dordogne'], ['education']
  ];
  return `<ol class="timeline">${events.map(([key,id]) => {
    const p = state.projects.find(x => x.id === id);
    const label = t('timeline_' + key + '_title');
    return `<li><span>${t('timeline_' + key + '_time')}</span>
      <div><strong>${p ? `<a href="${href(p)}">${label} ↗</a>` : label}</strong>
      <p>${t('timeline_' + key + '_text')}</p></div></li>`;
  }).join('')}</ol>`;
}

function skill(item) {
  const links = state.projects.filter(p => item.related?.projects?.includes(p.id));
  const studies = state.cases.filter(c => item.related?.cases?.includes(c.id));
  return `<details id="skill-${esc(item.id)}"><summary>${text(item.name)}</summary>
    <div class="answer">${paragraphs(item.summary)}${bullets(item.bullets)}
      <div class="links">
        ${links.map(p => `<a href="${href(p)}">${text(p.title)} →</a>`).join('')}
        ${studies.map(c => `<a href="#case=${esc(c.id)}">${t('toStudy')} →</a>`).join('')}
      </div>
    </div>
  </details>`;
}

export function home() {
  const skills = state.skills[state.lang] || [];
  return `<section id="projects" class="section" tabindex="-1">
    <h2>${t('projects')}</h2>
    <div class="projects">${state.projects.map((p,i) => preview(p,i === 0)).join('')}</div>
  </section>
  <section id="about" class="section" tabindex="-1">
    <h2>${t('about')}</h2>
    <div class="profile"><div class="bio">
      <p>${t('bio')}</p>
      <div class="links">${external(CONFIG.SOCIAL.linkedin,'LinkedIn')} ${external(CONFIG.SOCIAL.mobygames,'MobyGames')}</div>
      <div id="skills">
        <h3>${t('skills')}</h3>
        ${skills.map((group,i) => `<details id="group-${i}"><summary>${text(group.cat)}</summary>
          <div class="group">${group.items.map(skill).join('')}</div>
        </details>`).join('')}
      </div>
    </div>${timeline()}</div>
  </section>
  <section id="contact" class="section contact" tabindex="-1">
    <div><h2>${t('contact')}</h2><p>${t('contactNote')}</p></div>
    <div>
      <div class="address"><a href="mailto:${CONFIG.EMAIL}">${CONFIG.EMAIL}</a>
        <button class="button" data-copy="email" aria-live="polite">${t('copy')}</button>
      </div>
      <div class="links">${external(CONFIG.SOCIAL.linkedin,'LinkedIn')}
        <a download href="${CONFIG.CV}">${t('download')} ↓</a>
      </div>
    </div>
  </section>`;
}

export function footer() {
  return `<span>© ${new Date().getFullYear()} Nathan Tandille</span>
    <details id="legal"><summary>${t('legal')}</summary>
      <p>${t('notice')} <a href="mailto:${CONFIG.EMAIL}">${CONFIG.EMAIL}</a></p>
    </details><a href="#top">${t('top')} ↑</a>`;
}

function photos(items, title, caption = '') {
  const images = array(items);
  if (!images.length) return '';
  return `<figure data-gallery>
    <div class="photos ${images.length > 3 ? 'strip' : ''}">
    ${images.map((img,i) => `<button type="button" data-zoom aria-label="${t('image')} · ${text(title)} · ${i+1}">
      <img src="${esc(img.src || img)}" alt="${text(img.alt || title)} · ${i+1}" loading="lazy" decoding="async">
    </button>`).join('')}
    </div>
    ${caption ? `<figcaption>${text(caption)}</figcaption>` : ''}
  </figure>`;
}

function sheet(p) {
  const keys = ['developer','publisher','platforms','languages','releaseDate','engine','genres'];
  return `<details id="game"><summary>${t('details')}</summary>
    <div class="answer">
      ${paragraphs(p.overview)}
      <dl class="facts">${keys.filter(k=>p.projectInfo?.[k]).map(k =>
        `<div><dt>${t(k === 'developer' ? 'development' : k)}</dt><dd>${array(local(p.projectInfo[k])).map(text).join(', ')}</dd></div>`
      ).join('')}</dl>
    </div>
  </details>`;
}

function chapter(s, index, c) {
  const m = s.media;
  return `<details class="chapter" id="chapter-${index+1}">
    <summary><span>${String(index+1).padStart(2,'0')}</span>${text(s.heading)}</summary>
    <div class="answer">
      ${m ? photos(m.images || m.src, s.heading, m.caption) : ''}
      ${paragraphs(s.paragraphs)}${bullets(s.bullets)}
      ${s.callout ? callout(s.callout) : ''}
      <a class="out" href="#case=${esc(c.id)}">↑ ${t('backStudy')}</a>
    </div>
  </details>`;
}

function callout(item) {
  return `<aside><strong>${text(item.title)}</strong>${paragraphs(item.text)}</aside>`;
}

function study(c) {
  const a = local(c.article);
  const items = [{heading:t('intro'), paragraphs:a.intro}, ...a.sections];
  return `<section id="study" class="study" tabindex="-1">
    <span class="eyebrow">${t('study')}</span>
    <h2>${text(c.title)}</h2>
    <dl class="metrics">${c.metrics.map(row => `<div><dt>${text(row.value)}</dt><dd>${text(row.label)}</dd></div>`).join('')}</dl>
    <div class="reader">
      <div class="reader-head"><h3>${t('summary')}</h3><button class="button" data-expand>${t('expand')}</button></div>
      ${items.map((s,i) => chapter(s,i,c)).join('')}
      <details class="chapter" id="chapter-${items.length+1}">
        <summary><span>${String(items.length+1).padStart(2,'0')}</span>${t('conclusion')}</summary>
        <div class="answer">${array(a.blocks).map(callout).join('')}${paragraphs(a.closing)}</div>
      </details>
    </div>
  </section>`;
}

export function project(p) {
  const c = linkedCase(p);
  const highlight = highlights[p.id];
  const shortcuts = c && highlight?.topics ? highlight.topics.map(([n,fr,en]) =>
    `<a href="#case=${esc(c.id)}&amp;chapter=${n}">${state.lang === 'fr' ? fr : en} ↓</a>`
  ).join('') : '';
  const next = state.projects[(state.projects.indexOf(p) + 1) % state.projects.length];
  const gallery = [...new Set([image(p), ...p.images.gallery, ...array(c?.media.images)])];
  const studyLink = c ? `<a class="button primary" href="#case=${esc(c.id)}">${t('read')} ↓</a>` : '';
  return `<article class="page">
    <div class="crumbs">
      <a href="#projects" data-return>← ${t('all')}</a>
      <button class="button" data-copy="url" aria-live="polite">${t('share')}</button>
    </div>
    <div class="lead">
      <div>
        <p class="eyebrow">${text(p.role)}${p.caseStudy ? ' · '+ text(p.projectInfo.engine) : ''}</p>
        <h1>${text(p.title)}</h1>
        <p>${text(highlight?.lead || p.summary)}</p>
        <div class="links">${studyLink}${p.trailer ? external(p.trailer,t('trailer')) : ''}</div>
      </div>
      ${photos([image(p)],p.title)}
    </div>
    <div class="project-body">
      <section>
        <h2>${t('work')}</h2>
        ${bullets(p.contribution)}
        ${shortcuts ? `<div class="links shortcuts">${shortcuts}</div>` : ''}
        ${sheet(p)}
      </section>
      <section class="media">
        <h2>${t('gallery')}</h2>
        ${photos(gallery,p.title)}
        <div class="links">${p.links.map(l => external(l.url,l.label)).join('')}</div>
      </section>
    </div>
    ${c ? study(c) : ''}
    <div class="end">
      <a data-return href="#projects">← ${t('all')}</a>
      ${next !== p ? `<a href="${href(next)}"><small>${t('nextProject')}</small>${text(next.title)} →</a>` : ''}
    </div>
  </article>`;
}
