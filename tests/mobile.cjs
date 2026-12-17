// Optional browser regression tests. Start the static site first (see README).
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');

const portrait = {width:390, height:844};
const landscape = {width:844, height:390};
async function checkTree(browser, url) {
  const page = await browser.newPage({viewport:{width:1366,height:800},reducedMotion:'no-preference'});
  page.setDefaultTimeout(7500);
  await page.goto(url,{waitUntil:'domcontentloaded'});
  const tree = page.locator('#curtain .right');
  const leaves = page.locator('#leafLayer i');
  await leaves.first().waitFor({state:'attached'});
  const initial = await tree.boundingBox();
  await page.evaluate(() => scrollTo(0,200));
  await page.waitForFunction(left => document.querySelector('.right').getBoundingClientRect().x > left+10, initial.x);
  assert.ok((await tree.boundingBox()).y > initial.y);
  await page.evaluate(() => scrollTo(0,innerHeight));
  await page.waitForFunction(() => document.querySelector('.right').getBoundingClientRect().left >= innerWidth);
  await page.evaluate(() => scrollTo(0,0));
  await page.setViewportSize(portrait);
  await tree.waitFor({state:'hidden'});
  await page.waitForFunction(() => !document.querySelector('#header #curtain, #leafLayer i'));
  await page.setViewportSize({width:1366,height:800});
  await leaves.first().waitFor({state:'attached'});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.locator('#hero-banner #curtain').waitFor();
  assert.equal(await leaves.count(),0);
  await page.close();
}

async function check(browser, url) {
  const page = await browser.newPage({
    viewport:portrait, hasTouch:true, isMobile:true, locale:'fr-FR', colorScheme:'light'
  });
  const errors = [];
  const treeRequests = [];
  page.on('request', req => {
    if (new URL(req.url()).pathname.includes('/assets/leaf')) treeRequests.push(req.url());
  });
  page.on('pageerror', e => errors.push(e.message));
  // Check embed configuration without depending on YouTube or sending analytics.
  await page.route('https://www.youtube-nocookie.com/**', req => req.fulfill({contentType:'text/html',body:''}));
  page.setDefaultTimeout(7500);
  const el = s => page.locator(s);
  const close = async id => el(id).waitFor({state:'hidden'});
  const counter = () => el('#counter').textContent();
  const tap = s => el(s).first().tap();
  const fit = () => page.evaluate(() => [...document.querySelectorAll('html,#nav,dialog[open],.detail-tools,#detail-body')]
    .every(e => e.scrollWidth <= e.clientWidth+1));
  const read = () => page.evaluate(() => {
    const top = document.querySelector('#detail-body').getBoundingClientRect().top;
    return [...document.querySelectorAll('.story section > *')].findIndex(e => e.getBoundingClientRect().bottom > top);
  });
  const load = hash => page.goto(url + hash, {waitUntil:'domcontentloaded'});
  await load('');
  await el('#card-pyla').waitFor();
  const checkPainting = async () => {
    assert.ok(await el('.landscape').isVisible());
    assert.ok(await el('#curtain').isHidden());
    assert.ok(await el('#leafLayer').isHidden());
    assert.equal(await el('#leafLayer i, #header #curtain').count(),0);
    assert.deepEqual(treeRequests,[]);
  };
  await checkPainting();
  await tap('#theme');
  await el('html[data-theme=dark]').waitFor({state:'attached'});
  await page.evaluate(() => scrollTo(0,160));
  await checkPainting();
  await page.evaluate(() => scrollTo(0,0));
  for (const viewport of [{width:320,height:568},{width:568,height:320},landscape,{width:932,height:430},portrait]) {
    await page.setViewportSize(viewport);
    await page.waitForFunction(() => document.querySelector('#header').getBoundingClientRect().bottom <= innerHeight+1);
    await checkPainting();
    assert.ok(await fit());
  }
  await tap('.discover');
  await page.waitForFunction(() => document.querySelector('#header').getBoundingClientRect().top <= 1);
  await checkPainting();
  await tap('#card-pyla');
  const trailer = el('#detail iframe');
  await trailer.waitFor();
  const src = new URL(await trailer.getAttribute('src'));
  for (const key of ['autoplay','mute','playsinline']) assert.equal(src.searchParams.get(key),'1');
  assert.equal(await el('#leafLayer i').count(),0);
  const photo = '#detail .media [data-zoom]';
  await tap(photo);
  await el('#gallery[open]').waitFor();
  const index = await counter();
  // Exercise diagonal, two-finger and horizontal gestures with the same handler.
  const gesture = (dx,dy,pinch = false) => el('#frame').evaluate((frame,[dx,dy,pinch]) => {
    const finger = {identifier:1,clientX:160,clientY:100};
    const fire = (type,touches,changedTouches) => {
      const event = new Event(type,{bubbles:true});
      Object.assign(event,{touches,changedTouches});
      frame.dispatchEvent(event);
    };
    fire('touchstart',[finger],[finger]);
    if (pinch) fire('touchstart',[finger,{identifier:2}],[{identifier:2}]);
    fire('touchend',[],[{...finger,clientX:160+dx,clientY:100+dy}]);
  }, [dx,dy,pinch]);
  await gesture(-60,125);
  await gesture(-80,0,true);
  assert.equal(await counter(),index);
  await gesture(-90,5);
  const next = await counter();
  assert.notEqual(next,index);
  const offset = () => el('#detail-body').evaluate(e=>e.scrollTop);
  const before = await offset();
  await page.goBack();
  await close('#gallery');
  assert.ok(await el('#detail').isVisible());
  assert.equal(await offset(),before);
  await page.goForward();
  await el('#gallery[open]').waitFor();
  assert.equal(await counter(),next);
  await tap('#prev');
  assert.equal(await counter(),index);
  await tap('#close');
  await close('#gallery');
  await tap(photo);
  await page.keyboard.press('Escape');
  await close('#gallery');
  assert.ok(await el('#detail').isVisible());
  await tap('.note-link');
  await tap('#contents summary');
  await tap('#contents a[href$="part=5"]');
  await page.waitForFunction(() => Math.abs(document.querySelector('#part-5').getBoundingClientRect().top -
    document.querySelector('#detail-body').getBoundingClientRect().top - 22) < 3);
  await el('#detail-body').evaluate(e=>e.scrollBy(0,320));
  await page.waitForFunction(() => Math.abs(history.state.y - document.querySelector('#detail-body').scrollTop)<1);
  const block = await read();
  assert.ok(block>0);
  await page.setViewportSize(landscape);
  await page.waitForFunction(() => history.state.width === innerWidth);
  assert.equal(await read(),block);
  await tap('#detail-lang');
  await page.waitForFunction(() => history.state.lang === 'en');
  assert.equal(await read(),block);
  await page.setViewportSize({width:320,height:568});
  await page.waitForFunction(() => history.state.width === innerWidth);
  assert.ok(await fit());
  await tap('[data-previous]');
  await page.waitForURL('**/#post=pyla-clickup');
  await tap('[data-previous]');
  await el('.page').waitFor();
  await tap('[data-dismiss]');
  await close('#detail');
  assert.ok(await el('#card-pyla').evaluate(e=>e.getBoundingClientRect().bottom>0 && e.getBoundingClientRect().top<innerHeight));
  await page.emulateMedia({reducedMotion:'reduce'});
  await tap('#nav a[href="#skills"]');
  await tap('#example-production-6');
  await el('#chapter-6[open]').waitFor();
  assert.equal(await el('#detail iframe').count(),0);
  await tap('[data-dismiss]');
  await close('#detail');
  await tap('.brand');
  assert.equal(await el('#leafLayer i').count(),0);
  await checkPainting();
  await load('#project=pyla');
  await el('#main .media').waitFor();
  assert.ok(await el('#main .media img').evaluateAll(async images => {
    for (const img of images) img.loading = 'eager';
    await Promise.all(images.map(img => img.decode()));
    return images.every(img => img.naturalWidth > 0);
  }));
  await tap('#main .media [data-zoom]');
  await page.goBack();
  await close('#gallery');
  assert.equal(new URL(page.url()).hash,'#project=pyla');
  assert.deepEqual(errors,[]);
  await page.close();
}

async function run(url) {
  for (const engine of [chromium,webkit]) {
    const opts = engine === chromium && process.env.CHROME_CHANNEL ? {channel:process.env.CHROME_CHANNEL} : {};
    const browser = await engine.launch(opts);
    try {
      await check(browser,url);
      await checkTree(browser,url);
      console.log(engine.name(), 'phone landscape, desktop tree, navigation, gallery, rotation and trailers OK');
    } finally { await browser.close(); }
  }
}
run(process.argv[2] || 'http://127.0.0.1:8080/').catch(e => { console.error(e); process.exitCode = 1; });
