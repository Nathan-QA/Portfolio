// Run from the repository root with Node 22.12+.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { route } from '../js/router.js';
import { home, project, footer } from '../js/render.js';
import { state } from '../js/state.js';
import { highlights } from '../js/config.js';

const read = file => JSON.parse(readFileSync('content/' + file, 'utf8'));
const manifest = read('content_manifest.json');
state.projects = manifest.projects.map(read);
state.cases = manifest.cases.map(read);
state.skills = read('skills.json');
const parse = hash => route(hash, state.projects, state.cases);
assert.equal(parse('#cases').anchor,'projects');
assert.equal(parse('#contact').anchor,'contact');
assert.ok(parse('#project=unknown').missing);
for (const lang of ['fr','en']) {
  state.lang = lang;
  const index = home();
  const views = [index, footer()];
  for (const p of state.projects) {
    const hash = '#project=' + p.id;
    assert.ok(index.includes(hash));
    assert.equal(parse(hash).project,p);
    const html = project(p);
    views.push(html);
    assert.ok(html.includes(p.images.gallery[0]));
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
  console.log(lang, state.projects.length, 'projects,', state.cases.length, 'case studies, all local assets present');
}
