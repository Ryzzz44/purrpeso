{
  const REPO = 'Ryzzz44/purrpeso';
  // The survey: the address of the Google Form, and the entry number of its star question.
  // While it is empty, the section and its link stay hidden on the real page.
  const SURVEY = { form: '', stars: '' };
  const all = (q) => document.querySelectorAll(q);
  const $ = (id) => document.getElementById(id);
  const put = (key, text) => all(`[data-${key}]`).forEach((e) => { e.textContent = text; });

  // The newest version. The HTML already holds version 1.0, so the button also works
  // when GitHub doesn't answer. An older app then offers the update by itself.
  let newestFile = document.querySelector('[data-sha]').textContent;
  const show = (r) => {
    const apk = (r.assets || []).find((a) => a.name.endsWith('.apk'));
    if (!apk || !apk.browser_download_url.startsWith(`https://github.com/${REPO}/releases/download/`)) return;
    all('[data-download]').forEach((a) => { a.href = apk.browser_download_url; });
    newestFile = /^sha256:[0-9a-f]{64}$/.test(apk.digest || '') ? apk.digest.slice(7) : '';
    $('check').hidden = !newestFile;
    put('sha', newestFile);
    put('version', r.tag_name.replace(/^v/i, ''));
    put('size', `${Math.round(apk.size / 1048576)}\u00a0MB`);
    put('date', new Date(r.published_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }));
    const news = (r.body || '').split('\n').map((l) => l.trim()).filter((l) => /^[-*] /.test(l)).map((l) => l.slice(2));
    if (news.length) $('news').replaceChildren(...news.map((t) => Object.assign(document.createElement('li'), { textContent: t })));
  };
  // GitHub allows 60 questions an hour for each internet address, so an answer is kept for 10 minutes.
  const KEY = 'purrpeso-newest-2';
  const kept = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
  const newest = async () => {
    const old = kept();
    if (old) show(old.release);
    if (old && Date.now() - old.at < 600000) return;
    const answer = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`);
    if (!answer.ok) return;
    const { tag_name, published_at, body, assets } = await answer.json();
    const release = { tag_name, published_at, body, assets: assets.map(({ name, size, digest, browser_download_url }) => ({ name, size, digest, browser_download_url })) };
    show(release);
    try { localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), release })); } catch { /* private mode */ }
  };
  newest().catch(() => {});

  // What kind of device is this?
  const ua = navigator.userAgent;
  const isAndroid = /Android/i.test(ua);
  const isApple = /iPhone|iPad|iPod/i.test(ua);
  const note = document.querySelector('.hero [data-note]');
  if (isApple) note.textContent = 'PurrPeso is only for Android phones. It can\'t be installed on an iPhone or iPad.';
  // Facebook, Messenger, Instagram and TikTok open links in a small browser of their own, which often can't download.
  if (isAndroid && /FBAN|FBAV|FB_IAB|Instagram|TikTok|musical_ly|BytedanceWebview|Line\//i.test(ua)) {
    $('inapp').hidden = false;
    $('inapp-open').href = `intent://${location.host}${location.pathname}#Intent;scheme=https;package=com.android.chrome;end`;
  }
  all('[data-download]').forEach((a) => a.addEventListener('click', () => {
    if (isApple) return;
    note.textContent = isAndroid ? 'Downloading. When it\'s done, open the file and follow the steps under "How to install".' : 'Downloading. This file is for an Android phone, so send it there or scan the code on this page.';
    if (isAndroid) setTimeout(() => $('install').scrollIntoView(), 900);
  }));

  // Is the downloaded file the published one? The browser works out the fingerprint by itself, so nothing is sent.
  if (window.crypto && crypto.subtle) {
    $('pick').hidden = false;
    const verdict = $('verdict');
    const say = (kind, text) => { verdict.className = `verdict ${kind}`; verdict.textContent = text; };
    $('file').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      say('', 'Checking the file...');
      try {
        const bits = new Uint8Array(await crypto.subtle.digest('SHA-256', await file.arrayBuffer()));
        const print = [...bits].map((n) => n.toString(16).padStart(2, '0')).join('');
        const version = document.querySelector('[data-version]').textContent;
        if (print === newestFile) say('good', `Yes. This is the real PurrPeso ${version}, exactly as Ryzzz44 published it.`);
        else say('bad', `This is not PurrPeso ${version}. It may be an older version, an unfinished download or a changed file. Don't install it. Delete it and download PurrPeso from this page.`);
      } catch { say('bad', 'The browser couldn\'t read this file. Download it again, then try once more.'); }
      e.target.value = '';
    });
  }
  if (navigator.clipboard) {
    const copy = $('copy');
    copy.hidden = false;
    copy.addEventListener('click', () => navigator.clipboard.writeText(newestFile).then(() => { copy.textContent = 'Copied'; }, () => { copy.textContent = 'Select the text and copy it'; }));
  }

  // The survey opens with the tapped stars already filled in.
  const isPreview = !location.hostname.endsWith('.github.io');
  if (SURVEY.form || isPreview) {
    all('[data-feedback]').forEach((e) => { e.hidden = false; });
    const links = [1, 2, 3, 4, 5].map((n) => {
      const a = document.createElement('a');
      a.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.800 2.800 5.900 6.400.8-4.700 4.500 1.200 6.400L12 17.300l-5.700 3.100 1.200-6.400-4.700-4.500 6.400-.8z"/></svg>';
      a.setAttribute('aria-label', n === 1 ? '1 star' : `${n} stars`);
      a.rel = 'noopener noreferrer';
      if (SURVEY.form) { a.target = '_blank'; a.href = `${SURVEY.form}?usp=pp_url&${SURVEY.stars}=${n}`; } else a.href = '#feedback';
      return a;
    });
    $('stars').append(...links);
    let rated = 0;
    const light = (n) => links.forEach((a, i) => a.classList.toggle('lit', i < n));
    links.forEach((a, i) => {
      a.addEventListener('pointerenter', () => light(i + 1));
      a.addEventListener('focus', () => light(i + 1));
      a.addEventListener('click', (e) => {
        rated = i + 1;
        light(rated);
        if (SURVEY.form) $('feedback-note').textContent = 'Thank you! The survey opened in a new tab.';
        else { e.preventDefault(); $('feedback-note').textContent = 'This is a preview. The survey opens here once its form is connected.'; }
      });
    });
    $('stars').addEventListener('pointerleave', () => light(rated));
    $('stars').addEventListener('focusout', () => light(rated));
  }

  // What Lumi does: one at a time, picked with his pictures
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)');
  const dos = [...all('.do')], tabs = [...all('[role=tab]')];
  const pick = (n, moves = true) => {
    dos.forEach((d, i) => d.classList.toggle('on', i === n));
    tabs.forEach((t, i) => { t.setAttribute('aria-selected', i === n); t.tabIndex = i === n ? 0 : -1; });
    if (!moves || !window.gsap || isCalm.matches) return;
    const d = dos[n];
    gsap.fromTo(d.querySelector('.cat'), { scaleY: 0.88, scaleX: 1.07, transformOrigin: '50% 96%' }, { scaleY: 1, scaleX: 1, duration: 0.7, ease: 'elastic.out(1, 0.45)', overwrite: true });
    gsap.fromTo(d.querySelector('.phone'), { y: 60 }, { y: 0, duration: 0.45, ease: 'back.out(1.6)', overwrite: true });
  };
  dos.forEach((d, i) => { d.setAttribute('role', 'tabpanel'); d.setAttribute('aria-labelledby', tabs[i].id); });
  $('dos').classList.add('picked');
  $('tabs').hidden = false;
  tabs.forEach((t, i) => t.addEventListener('click', () => pick(i)));
  $('tabs').addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const n = (tabs.indexOf(document.activeElement) + step + tabs.length) % tabs.length;
    pick(n);
    tabs[n].focus();
  });
  pick(0, false);

  // Trailer
  const video = $('video');
  $('watch').addEventListener('click', () => { video.play().catch(() => {}); });

  // Large backgrounds load when their scene comes close. The trailer stops when it is out of sight.
  const close = new IntersectionObserver((list) => list.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('near'); close.unobserve(e.target); } }), { rootMargin: '900px' });
  all('.trailer,.helps,.night').forEach((e) => close.observe(e));
  new IntersectionObserver(([e]) => { if (!e.isIntersecting) video.pause(); }).observe(video);

  // The bar at the bottom is there while no other Download button is
  const visible = new Set(), dock = $('dock');
  const buttons = new IntersectionObserver((list) => {
    list.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
    dock.classList.toggle('up', !visible.size); dock.inert = visible.size > 0;
  });
  all('main .download').forEach((b) => buttons.observe(b));

  // Lumi walks: 24 pictures for one step of all four paws. The grass goes back exactly as fast as his paws.
  const hero = $('top'), lumi = $('lumi'), pause = $('pause');
  const [still, canvas] = lumi.children;
  const sheet = new Image();
  let isPaused = isCalm.matches, isSeen = true, frame = 0, before = 0, turn = 0;
  const walks = () => !isPaused && isSeen && !document.hidden && sheet.complete && sheet.naturalWidth > 0;
  const paper = canvas.getContext('2d');
  const step = (now) => {
    if (!walks()) { turn = 0; return; }
    const next = (frame + (before ? Math.min(now - before, 100) : 0) * 0.024) % 24;
    before = now;
    if (Math.floor(next) !== Math.floor(frame) || canvas.hidden) {
      const n = Math.floor(next);
      paper.clearRect(0, 0, 480, 384);
      paper.drawImage(sheet, (n % 6) * 480, Math.floor(n / 6) * 384, 480, 384, 0, 0, 480, 384);
      if (canvas.hidden) { canvas.hidden = false; still.hidden = true; }
    }
    frame = next;
    turn = requestAnimationFrame(step);
  };
  const go = () => {
    hero.classList.toggle('still', !walks());
    pause.textContent = isPaused ? 'Play' : 'Pause';
    pause.setAttribute('aria-label', isPaused ? 'Let Lumi walk' : 'Let Lumi stop');
    if (walks() && !turn) { before = 0; turn = requestAnimationFrame(step); }
  };
  const pace = () => {
    const grass = hero.querySelector('.grass');
    grass.style.setProperty('--time', `${(grass.offsetHeight * 9.697) / (lumi.offsetWidth * 0.304)}s`);
  };
  if (!isCalm.matches) {
    pause.hidden = false;
    pause.addEventListener('click', () => { isPaused = !isPaused; go(); });
    new IntersectionObserver(([e]) => { isSeen = e.isIntersecting; go(); }).observe(hero);
    document.addEventListener('visibilitychange', go);
    addEventListener('resize', pace);
    pace();
    sheet.addEventListener('load', go);
    sheet.src = 'img/lumi-walk.webp';
  }

  // A tap makes him jump and meow.
  let mew;
  lumi.addEventListener('click', () => {
    mew = mew || new Audio('media/mew.mp3');
    mew.volume = 0.6;
    mew.currentTime = 0;
    mew.play().catch(() => {});
    if (!window.gsap || isCalm.matches || gsap.isTweening(canvas)) return;
    gsap.set(canvas, { transformOrigin: '50% 100%' });
    gsap.timeline()
      .to(canvas, { scaleY: 0.92, scaleX: 1.05, duration: 0.12 })
      .to(canvas, { y: -80, scaleY: 1.04, scaleX: 0.98, duration: 0.28, ease: 'power2.out' })
      .to(canvas, { y: 0, duration: 0.26, ease: 'power2.in' })
      .to(canvas, { scaleY: 0.94, scaleX: 1.04, duration: 0.08 })
      .to(canvas, { scaleY: 1, scaleX: 1, duration: 0.5, ease: 'elastic.out(1, 0.45)' });
  });

  // The trailer's screen opens like a circle, the way its own scenes change.
  if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo('.screen', { clipPath: 'circle(18% at 72% 55%)' }, { clipPath: 'circle(100% at 72% 55%)', ease: 'none', scrollTrigger: { trigger: '.trailer', start: 'top 75%', end: 'top 15%', scrub: true } });
      gsap.to('.night .land', { y: 28, ease: 'none', scrollTrigger: { trigger: '.night', start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  }
}
