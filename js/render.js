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
const trailer = p => p.trailer || linkedCase(p)?.media?.trailer;
const linkedCase = p => state.cases.find(c => c.projects.includes(p.id));

function preview(p, lead) {
  return `<a class="project ${lead ? 'featured' : ''}" href="${href(p)}" id="card-${esc(p.id)}">
    <div class="art" ${trailer(p) ? `data-preview="${esc(trailer(p))}"` : ''}><img src="${esc(image(p))}" alt="" ${lead ? 'fetchpriority="high"' : 'loading="lazy"'}></div>
    <div class="copy">
      <span class="eyebrow">${text(p.role)}${lead ? ' · ' + text(p.projectInfo.engine) : ''}</span>
      <h3>${text(p.title)}</h3>
      <p>${text(p.summary)}</p>
      <span class="link">${t('view')} <span>→</span></span>
    </div>
  </a>`;
}

function timeline() {
  const events = [
    ['now','pyla'], ['pyla','pyla'], ['bretagne','distant-shore-bretagne'],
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


function skillPanel(s, selected) {
  const p = state.projects.find(item => item.id === s.project);
  const c = p && linkedCase(p);
  return `<div class="skill-panel" id="panel-${s.id}" ${selected ? '' : 'hidden'}>
    <div>
      <h3>${text(s.title)}</h3>
      <p>${text(s.description)}</p>
      <ul class="toolkit">${s.tools.map(tool => `<li>${text(tool)}</li>`).join('')}</ul>
    </div>
    ${c ? `<div class="examples"><p class="eyebrow">${t('examples')} ${text(p.title)}</p>
      ${s.points.map(([n,fr,en]) => `<a href="#case=${esc(c.id)}&amp;chapter=${n}">
        ${text({fr,en})} <span aria-hidden="true">→</span>
      </a>`).join('')}
    </div>` : ''}
  </div>`;
}

function skills() {
  if (!state.skills.length) return '';
  const selected = state.skills.find(s => s.id === state.skill) || state.skills[0];
  return `<section class="section" id="skills" tabindex="-1">
    <h2>${t('expertise')}</h2>
    <div class="disciplines" role="group" aria-label="${t('skills')}">
      ${state.skills.map(s => `<button type="button" data-skill="${s.id}" aria-controls="panel-${s.id}"
          aria-pressed="${s === selected}">
        <img src="${esc(s.image)}" alt="" loading="lazy">
        <span>${text(s.name)}</span>
      </button>`).join('')}
    </div>
    ${state.skills.map(s => skillPanel(s, s === selected)).join('')}
  </section>`;
}

const postHref = item => '#post=' + encodeURIComponent(item.id);
function readTime(a) {
  const body = a.sections.flatMap(s => s.paragraphs).join(' ');
  return Math.ceil(body.split(/\s+/).length / 200) + ' ' + t('readTime');
}
function entry(item) {
  const a = local(item);
  return `<a class="entry" id="entry-${esc(item.id)}" href="${postHref(item)}">
    <div class="art"><img src="${esc(item.image)}" loading="lazy" alt=""></div>
    <div>
      <span class="eyebrow">${text(a.category)} · ${readTime(a)}</span>
      <h3>${text(a.title)}</h3>
      <p>${text(a.excerpt)}</p>
    </div>
    <span aria-hidden="true">→</span>
  </a>`;
}

export function post(item) {
  const a = local(item);
  const p = state.projects.find(p => p.id === item.project);
  const c = p && linkedCase(p);
  const next = state.posts[(state.posts.indexOf(item)+1) % state.posts.length];
  const chapter = c && local(c.article).sections[item.chapter - 2];
  return `<article id="post">
    <div class="crumbs">
      <a href="#journal" data-return>← ${t('morePosts')}</a>
      <button class="button" data-copy="url" aria-live="polite">${t('share')}</button>
    </div>
    <div class="story">
      <p class="eyebrow">${text(a.category)} · ${readTime(a)}</p>
      <h1>${text(a.title)}</h1>
      <p class="byline">${t('by')}${p ? ' · ' + text(p.title) : ''}</p>
      <div class="illustration">${photos([{src:item.image,alt:a.alt}],a.title)}</div>
      ${a.sections.map(s=>`${s.heading ? `<h2>${text(s.heading)}</h2>` : ''}${paragraphs(s.paragraphs)}`).join('')}
      <div class="links">
        ${p ? `<a class="button primary" href="${href(p)}">${text(p.title)} →</a>` : ''}
        ${chapter ? `<a href="#case=${esc(c.id)}&amp;chapter=${item.chapter}">${text(chapter.heading)} →</a>` : ''}
      </div>
    </div>
    <div class="end">
      <a href="#journal" data-return>← ${t('morePosts')}</a>
      ${next !== item ? `<a href="${postHref(next)}"><small>${t('nextPost')}</small>${text(local(next).title)} →</a>` : ''}
    </div>
  </article>`;
}

export function home() {
  return `<section id="projects" class="section" tabindex="-1">
    <div class="project-intro"><h2>${t('projects')}</h2><p>${t('roleIntro')}</p></div>
    <div class="projects">${state.projects.map((p,i) => preview(p,i === 0)).join('')}</div>
  </section>
  ${state.posts.length ? `<section id="journal" class="section" tabindex="-1">
    <h2>${t('notes')}</h2>
    ${state.posts.map(entry).join('')}
  </section>` : ''}
  ${skills()}
  <section id="about" class="section" tabindex="-1">
    <h2>${t('about')}</h2>
    <div class="profile"><div class="bio">
      <p>${t('bio')}</p>
      <p>${t('bio2')}</p>
      <div class="links">${external(CONFIG.SOCIAL.linkedin,'LinkedIn')} ${external(CONFIG.SOCIAL.mobygames,'MobyGames')}</div>
      <small>${t('language')}</small>
      <blockquote>“${t('quote')}”<cite>${t('quoteAuthor')}</cite></blockquote>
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
  const note = state.posts.find(item => item.project === p.id);
  const video = trailer(p);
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
        <p>${text(p.lead || p.summary)}</p>
        <div class="links">${studyLink}${video ? external(video,t('outside')) : ''}</div>
      </div>
      ${video ? `<div class="movie" data-trailer="${esc(video)}" data-title="${t('trailer')} · ${text(p.title)}">
        <img src="${esc(image(p))}" alt="${text(p.title)}">
      </div>` : photos([image(p)],p.title)}
    </div>
    <div class="project-body">
      <section>
        <h2>${p.id === 'pyla' ? t('firstMission') : t('work')}</h2>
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
    ${note ? `<a class="note-link" href="${postHref(note)}"><span class="eyebrow">${t('fromJournal')}</span>
      <strong>${text(local(note).title)} →</strong></a>` : ''}
    ${c ? study(c) : ''}
    <div class="end">
      <a data-return href="#projects">← ${t('all')}</a>
      ${next !== p ? `<a href="${href(next)}"><small>${t('nextProject')}</small>${text(next.title)} →</a>` : ''}
    </div>
  </article>`;
}
