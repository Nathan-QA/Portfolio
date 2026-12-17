// The canopy stays in viewport space while the painting scrolls away.
// Keep the original spring, sideways drift and gravity, with a smaller
// particle budget on phones. No animation loop runs on a project page.
import { byId } from './utils.js';
import { CONFIG } from './config.js';

export function initScene() {
  const banner = byId('hero-banner');
  const curtain = byId('curtain');
  const tree = curtain.querySelector('.right');
  const layer = byId('leafLayer');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const { followHz, wobbleGain, wobbleDecay, wobbleFreq, scaleDelta, darkDelta } = CONFIG.CURTAIN;
  const leaves = [];
  let samples = [];
  let size, height, range, small;
  let frame = 0, last = 0, lastY = 0, nextSpawn = 0, budget = 0;
  let progress = 0, target = 0, wobble = 0, wind = -30, gust = -30;
  let active = false;
  const clamp = x => Math.min(1, Math.max(0, x));

  // Sample a small alpha mask so each leaf detaches from the painted tree.
  // The day and night watercolours have the same silhouette.
  function sampleTree() {
    const source = new Image();
    source.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 144;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(source, 0, 0, 144, 144);
      const data = ctx.getImageData(0, 0, 144, 144).data;
      for (let y = 0; y < 130; y += 2) {
        for (let x = 0; x < 144; x += 2) {
          if (data[(y * 144 + x) * 4 + 3] > 170) samples.push([x / 144, y / 144]);
        }
      }
    };
    source.src = document.documentElement.dataset.theme === 'dark'
      ? 'assets/leaf_rightN.webp' : 'assets/leaf_right.webp';
  }

  function spawn(rect) {
    if (!samples.length || leaves.length >= (small ? 20 : 70)) return;
    const [u, v] = samples[Math.floor(Math.random() * samples.length)];
    const x = rect.left + rect.width * u;
    if (x > innerWidth) return;
    const el = document.createElement('i');
    const sprite = Math.floor(Math.random() * 9);
    el.style.backgroundPosition = `${(sprite % 3) * 50}% ${Math.floor(sprite / 3) * 50}%`;
    el.style.width = (16 + Math.random() * 26) * (small ? 0.6 : 1) + 'px';
    layer.append(el);
    leaves.push({
      el, x, y: rect.top + v * rect.height + scrollY,
      vx: -40 - Math.random() * 60, vy: 30 + Math.random() * 70,
      rotation: Math.random() * 60 - 30,
      spin: (80 + Math.random() * 220) * (Math.random() < .5 ? -1 : 1),
      amplitude: 8 + Math.random() * 18, frequency: .6 + Math.random() * .9
    });
  }

  function drawTree(t) {
    const x = (size + Math.max(64, innerWidth * .1)) * t;
    const y = innerHeight * .11 * t;
    tree.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${1 - t * scaleDelta})`;
    tree.style.setProperty('--brightness', 1 - t * darkDelta);
  }
  function tick(now) {
    frame = 0;
    const dt = Math.min(.033, (now - last) / 1000);
    last = now;
    progress += (target - progress) * (1 - Math.exp(-dt * followHz));
    wobble *= Math.exp(-dt * wobbleDecay);
    if (Math.abs(progress - target) < .0005 && wobble < .0005) progress = target;
    drawTree(clamp(progress + wobble * Math.sin(now / 1000 * wobbleFreq * 2 * Math.PI)));
    if (now >= nextSpawn) {
      nextSpawn = now + (small ? 550 : 350);
      if (Math.random() < .9) budget++;
    }
    if (budget >= 1 && progress < .92) {
      const rect = tree.getBoundingClientRect();
      while (budget >= 1) { spawn(rect); budget--; }
    } else if (progress >= .92) budget = 0;

    gust = Math.max(-120, Math.min(40, gust + (Math.random() * 20 - 10) * dt));
    wind += (gust - wind) * dt * 1.8;
    for (let i = leaves.length - 1; i >= 0; --i) {
      const leaf = leaves[i];
      leaf.vy += (small ? 160 : 240) * dt;
      leaf.vx += (wind - leaf.vx) * dt * .8;
      leaf.x += (leaf.vx + leaf.amplitude * Math.sin(now / 1000 * leaf.frequency * 2 * Math.PI)) * dt;
      leaf.y += leaf.vy * dt;
      leaf.rotation += leaf.spin * dt;
      const y = leaf.y - scrollY;
      const fade = clamp((height + 48 - leaf.y) / 125);
      if (!fade || y > innerHeight || leaf.x < -48) {
        leaf.el.remove();
        leaves.splice(i, 1);
      } else {
        leaf.el.style.opacity = fade;
        leaf.el.style.transform = `translate3d(${leaf.x}px,${y}px,0) rotate(${leaf.rotation}deg) scale(${fade})`;
      }
    }
    if (progress < 1 || leaves.length) frame = requestAnimationFrame(tick);
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = budget = wobble = leaves.length = 0;
    layer.replaceChildren();
  }
  function update(reset = false) {
    if (!active || document.hidden) { stop(); return; }
    if (reset) {
      size = tree.offsetWidth;
      small = innerWidth < 760;
      height = banner.offsetHeight;
      range = Math.max(1, height * 1.08);
    }
    const y = Math.max(0, scrollY);
    if (!reset && (motion.matches || (y >= range && progress === 1 && target === 1))) return;
    const t = motion.matches ? 0 : clamp(y / range);
    const next = t * t * t * (t * (t * 6 - 15) + 10);
    if (reset || motion.matches || y > range * 1.6) {
      stop();
      progress = next;
      drawTree(progress);
    } else {
      wobble = Math.min(.035, wobble + Math.abs(target - next) * wobbleGain * (1 - next));
      if (y < range) budget = Math.min(small ? 5 : 20, budget + Math.abs(y - lastY) * (small ? .025 : .1));
    }
    target = next;
    lastY = y;
    if (!motion.matches && !frame && (next < 1 || progress !== target || leaves.length)) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  let sampled = false;
  function refresh() {
    // Layer the moving tree between the bar's background and its controls.
    // In reduced motion mode it stays anchored to the painting.
    const host = motion.matches || !active ? banner : byId('header');
    if (curtain.parentNode !== host) host.prepend(curtain);
    if (active && !motion.matches && !sampled) { sampled = true; sampleTree(); }
    update(true);
  }
  addEventListener('scroll', () => { if (active) update(); }, {passive: true});
  addEventListener('resize', refresh, {passive: true});
  document.addEventListener('visibilitychange', refresh);
  motion.addEventListener('change', refresh);
  return show => {
    banner.hidden = !show;
    active = show;
    refresh();
  };
}

export function initGallery(t) {
  const dialog = byId('gallery');
  const frame = byId('frame');
  let images, index, start;
  function show(step) {
    index = (index + step + images.length) % images.length;
    const img = images[index];
    frame.src = img.src;
    frame.alt = img.alt;
    byId('counter').textContent = `${index + 1} / ${images.length}`;
  }
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-zoom]');
    if (!button) return;
    const group = button.closest('.lead') ? button.closest('article').querySelector('.media [data-gallery]') : button.closest('[data-gallery]');
    images = [...group.querySelectorAll('[data-zoom] img')];
    index = Math.max(0, images.indexOf(button.querySelector('img')));
    for (const id of ['prev', 'next']) byId(id).hidden = images.length < 2;
    byId('close').textContent = t('close') + ' ×';
    byId('prev').textContent = '← ' + t('previous');
    byId('next').textContent = t('next') + ' →';
    dialog.setAttribute('aria-label', t('gallery'));
    show(0);
    dialog.showModal();
  });
  byId('prev').onclick = () => show(-1);
  byId('next').onclick = () => show(1);
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') show(-1);
    if (e.key === 'ArrowRight') show(1);
  });
  frame.addEventListener('touchstart', e => { start = e.touches[0].clientX; }, {passive:true});
  frame.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - start;
    if (Math.abs(dx) > 48) show(dx < 0 ? 1 : -1);
  });
  dialog.addEventListener('close', () => { frame.removeAttribute('src'); images = []; });
}

// Resolve the same formats as the original portfolio, including local trailers.
export function videoSource(value, autoplay) {
  if (/\.(mp4|webm|mov)(?:\?|$)/i.test(value)) return {type:'video',src:value};
  let id = value;
  if (value.includes('/')) {
    const url = new URL(value, 'https://www.youtube.com/');
    if (url.hostname === 'youtu.be') id = url.pathname.slice(1);
    else if (/(^|\.)youtube(-nocookie)?\.com$/i.test(url.hostname)) {
      id = url.searchParams.get('v') || url.pathname.split('/').pop();
    } else return null;
  }
  if (!/^[\w-]{11}$/.test(id)) return null;
  const query = new URLSearchParams({rel:0, playsinline:1, autoplay:+autoplay, mute:+autoplay});
  return {type:'iframe',src:`https://www.youtube-nocookie.com/embed/${id}?${query}`};
}

export function initTrailers(main) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const hover = matchMedia('(hover: hover) and (pointer: fine)');
  let upcoming, active, timer, observer;

  function mount(box, value, preview) {
    const source = videoSource(value, !reduced.matches);
    if (!source || (location.protocol === 'file:' && source.type === 'iframe')) return;
    const player = document.createElement(source.type);
    if (source.type === 'iframe') {
      player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      player.referrerPolicy = 'strict-origin-when-cross-origin';
      player.allowFullscreen = true;
      player.title = box.dataset.title || '';
    } else {
      player.playsInline = true;
      player.autoplay = player.muted = !reduced.matches;
      player.controls = !preview;
      player.loop = preview;
    }
    if (preview) {
      player.tabIndex = -1;
      player.setAttribute('aria-hidden','true');
    }
    player.src = source.src;
    box.append(player);
    return player;
  }

  function cancel() {
    clearTimeout(timer);
    active?.remove();
    active = upcoming = null;
  }
  main.addEventListener('pointerover', event => {
    if (!hover.matches || reduced.matches || event.pointerType === 'touch') return;
    const box = event.target.closest('.project')?.querySelector('[data-preview]');
    if (!box || box === upcoming) return;
    cancel();
    upcoming = box;
    timer = setTimeout(() => { active = mount(box, box.dataset.preview, true); }, 240);
  });
  main.addEventListener('pointerout', event => {
    const link = event.target.closest('.project');
    if (link && !link.contains(event.relatedTarget)) cancel();
  });
  reduced.addEventListener('change',cancel);
  document.addEventListener('visibilitychange',cancel);

  // A deep link into a chapter must not start a hidden video.
  return () => {
    cancel();
    observer?.disconnect();
    const box = main.querySelector('[data-trailer]');
    if (!box) return;
    observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || !box.isConnected) return;
      observer.disconnect();
      mount(box,box.dataset.trailer,false);
    }, {threshold:0.15});
    observer.observe(box);
  };
}
