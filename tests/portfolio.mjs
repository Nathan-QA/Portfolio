// Run from the repository root with Node 22.12+.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { route } from '../js/router.js';
import { home, project, post, footer } from '../js/render.js';
import { state } from '../js/state.js';
import { videoSource } from '../js/ui.js';
import { loadContent } from '../js/data.js';
import { highlights } from '../js/config.js';

const read = file => JSON.parse(readFileSync('content/' + file, 'utf8'));
const manifest = read('content_manifest.json');
state.projects = manifest.projects.map(read);
state.cases = manifest.cases.map(read);
state.skills = read('skills.json');
state.posts = read(manifest.posts);
const parse = hash => route(hash, state.projects, state.cases, state.posts);
assert.equal(state.projects[0].id, 'pyla');
for (const p of state.projects) {
  assert.equal(p.projectInfo.engine, p.id === 'pyla' ? 'Unreal Engine 5' : 'Unity');
}
const pyla = state.projects[0];
assert.equal(pyla.role.fr, 'Producer puis Associate Producer');
assert.equal(pyla.role.en, 'Producer, then Associate Producer');
const qa = state.skills.find(s => s.id === 'qa');
assert.ok(qa.tools.includes('ClickUp'));
assert.ok(!qa.tools.includes('Jira'));
assert.doesNotMatch(JSON.stringify(state), /freelance/i);
assert.equal(parse('#journal').anchor,'journal');
assert.equal(parse('#skills').anchor,'skills');
assert.ok(parse('#post=unknown').missing);
assert.equal(videoSource('https://unrelated.example/path',true),null);
assert.equal(videoSource('clip.webm',true).type,'video');
assert.equal(videoSource('https://www.youtube.com/watch?v=DqwgDLScVDE',false).src.includes('autoplay=0'),true);

const originalFetch = globalThis.fetch;
try {
  globalThis.fetch = async path => ({ok:true, json:() => JSON.parse(readFileSync(path,'utf8'))});
  const loaded = await loadContent();
  assert.equal(loaded.incomplete,false);
  for (const key of ['projects','cases','skills','posts']) assert.deepEqual(loaded[key],state[key]);
  globalThis.fetch = async path => ({ok:!path.endsWith(manifest.posts), json:() => JSON.parse(readFileSync(path,'utf8'))});
  const partial = await loadContent();
  assert.equal(partial.incomplete,true);
  assert.deepEqual(partial.posts,[]);
  assert.deepEqual(partial.cases,state.cases);
} finally {
  globalThis.fetch = originalFetch;
}
assert.equal(parse('#cases').anchor,'projects');
assert.equal(parse('#contact').anchor,'contact');
assert.ok(parse('#project=unknown').missing);
for (const lang of ['fr','en']) {
  state.lang = lang;
  const index = home();
  const views = [index, footer()];
  assert.match(index,/Associate Producer/);
  assert.match(index,/id="recommendations"[\s\S]+Rémi Conejero[\s\S]+Philippe Renouil/);
  assert.match(index, /href="#recommendations"/);
  assert.doesNotMatch(index,/freelance/i);
  assert.match(index,lang==='fr' ? /Depuis septembre 2026/ : /Since September 2026/);
  assert.doesNotMatch(index,/Voir mes choix de design|Explore my design decisions/);
  for (const skill of state.skills) {
    assert.ok(index.includes('aria-controls="panel-' + skill.id + '"'));
    const p = state.projects.find(p => p.id === skill.project);
    for (const [n] of skill.points) {
      assert.equal(parse('#case=' + p.caseStudy + '&chapter=' + n).anchor, 'chapter-' + n);
    }
  }
  for (const note of state.posts) {
    const hash = '#post=' + note.id;
    assert.equal(parse(hash).post,note);
    assert.ok(index.includes(hash));
    const page = post(note);
    assert.ok(page.includes('id="post"'));
    const p = state.projects.find(p => p.id === note.project);
    assert.ok(project(p).includes(hash));
    assert.ok(page.includes('#project=' + p.id));
    assert.ok(page.includes('#case=' + p.caseStudy + '&amp;chapter=' + note.chapter));
    assert.ok(note[lang].sections.every(s => s.paragraphs.length));
    const sections = note[lang].sections;
    assert.ok(sections.flatMap(s=>s.paragraphs).join(' ').split(/\s+/).length > 1200);
    assert.ok(page.includes('id="reading"') && page.includes('class="example"'));
    for (const [i,s] of sections.entries()) {
      const part = i + 1;
      assert.equal(s.paragraphs.length,note.fr.sections[i].paragraphs.length);
      assert.equal(parse(hash + '&part=' + part).anchor, 'part-' + part);
      assert.ok(page.includes(hash + '&amp;part=' + part));
      assert.ok(page.includes('id="part-' + part + '"'));
    }
    assert.equal(parse(hash + '&part=999').anchor,'top');
    views.push(page);
  }
  for (const p of state.projects) {
    const hash = '#project=' + p.id;
    assert.ok(index.includes(hash));
    assert.equal(parse(hash).project,p);
    const html = project(p);
    views.push(html);
    assert.ok(html.includes(p.projectInfo.engine));
    if (p.id === 'dordogne') assert.ok(html.includes('ClickUp'));
    assert.ok(html.includes(p.images.gallery[0]));
    if (p.trailer) {
      const url = new URL(videoSource(p.trailer,true).src);
      for (const key of ['autoplay','mute','playsinline']) assert.equal(url.searchParams.get(key),'1');
      assert.ok(index.includes('data-preview="' + p.trailer + '"'));
      assert.ok(html.includes('data-trailer="' + p.trailer + '"'));
    } else assert.ok(!html.includes('data-trailer='));
    if (!p.caseStudy) continue;
    const c = state.cases.find(item => item.id === p.caseStudy);
    assert.equal(parse('#case=' + c.id).project,p);
    assert.equal(parse('#projects=&project=' + p.id + '&case=' + c.id).anchor,'study');
    assert.equal(parse('#kase=' + c.id).anchor,'study');
    assert.equal((html.match(/class="chapter"/g)||[]).length, c.article[lang].sections.length+2);
    for (const [n] of highlights[p.id].topics) {
      assert.equal(parse('#case=' + c.id + '&chapter=' + n).anchor, 'chapter-' + n);
      assert.ok(html.includes('id="chapter-' + n + '"'));
    }
  }
  for(const view of views) {
    assert.doesNotMatch(view,/undefined|\[object Object\]|NaN/);
    const ids = [...view.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]);
    assert.equal(new Set(ids).size, ids.length);
    for (const [,file] of view.matchAll(/(?:src|href)="(assets\/[^"]+)"/g)) {
      assert.ok(existsSync(file),file);
    }
  }
  console.log(lang, state.projects.length, 'projects,', state.cases.length, 'case studies,',state.posts.length,'posts,',state.skills.length,'skill panels, all local assets present');
}
