// The survey. Its answers go to a Google Form, so the page needs no server of its own.
{
  // The form's address without /viewform, and the number of each question in it.
  // While the address is empty, the section stays hidden on the real page.
  const FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSdqB8e98Snli7KIXpEoWVa6jGaJYxTWaZZjR9xr-1WxtqMy2g';
  const ENTRY = {
    stars: 'entry.860068839',
    used: 'entry.1490657078',
    install: 'entry.1460260588',
    parts: 'entry.50658611',
    like: 'entry.2095346934',
    wrong: 'entry.1818736883',
    broken: 'entry.370366725',
    ideas: 'entry.930273948',
    next: 'entry.1058661705',
    friend: 'entry.1981265054',
    phone: 'entry.1887248428',
    android: 'entry.96397227',
    version: 'entry.961501629',
    more: 'entry.1191426642',
  };
  const PAGES = '0,1,2,3,4';

  const $ = (id) => document.getElementById(id);
  const isPreview = !location.hostname.endsWith('.github.io');
  const survey = $('survey'), sheets = [...survey.querySelectorAll('.sheet')], paws = [...$('paws').children];
  const lumi = $('survey-lumi'), next = $('next'), back = $('back'), oops = $('oops');
  if (FORM || isPreview) document.querySelectorAll('[data-feedback]').forEach((e) => { e.hidden = false; });

  let page = 0, isSending = false;
  const pose = (name) => {
    const [src, w, h] = name === 'listen' ? ['img/lumi-listen.webp', 668, 696] : [`img/do-${name}.webp`, 826, 630];
    lumi.classList.toggle('wide', name !== 'listen');
    lumi.width = w; lumi.height = h; lumi.src = src;
    if (window.gsap && !matchMedia('(prefers-reduced-motion: reduce)').matches) gsap.fromTo(lumi, { scaleY: 0.9, scaleX: 1.06, transformOrigin: '50% 96%' }, { scaleY: 1, scaleX: 1, duration: 0.7, ease: 'elastic.out(1, 0.45)', overwrite: true });
  };
  const turn = (to, moves = true) => {
    page = to;
    sheets.forEach((s, i) => { s.hidden = i !== page; });
    paws.forEach((p, i) => p.classList.toggle('done', i <= page));
    $('count').textContent = `Page ${page + 1} of ${sheets.length}`;
    back.hidden = page === 0;
    next.textContent = page === sheets.length - 1 ? 'Send' : 'Next';
    oops.textContent = '';
    if (!moves) return;
    pose(sheets[page].dataset.lumi);
    $('count').focus({ preventScroll: true });
    if (survey.getBoundingClientRect().top < 60) survey.scrollIntoView();
  };

  const stars = [...$('stars').children];
  const light = (n) => stars.forEach((s, i) => s.classList.toggle('lit', i < n));
  const rated = () => Number(new FormData(survey).get('stars') || 0);
  stars.forEach((s, i) => s.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') light(i + 1); }));
  $('stars').addEventListener('pointerleave', () => light(rated()));
  survey.addEventListener('change', (e) => {
    if (e.target.name === 'stars') { light(rated()); oops.textContent = ''; }
    if (e.target.value === '__other_option__') {
      const line = survey.elements[`${e.target.name}.other`];
      line.hidden = !e.target.checked;
      if (e.target.checked) line.focus();
    }
  });

  const answers = () => {
    const out = new URLSearchParams();
    for (const [key, value] of new FormData(survey)) {
      const text = value.trim();
      const [name, other] = key.split('.');
      if (!text || !ENTRY[name]) continue;
      if (!other) out.append(ENTRY[name], text);
      else if (!survey.elements[key].hidden) out.append(`${ENTRY[name]}.other_option_response`, text);
    }
    out.append('fvv', '1');
    out.append('pageHistory', PAGES);
    return out;
  };
  const send = async () => {
    isSending = true;
    next.disabled = true;
    next.textContent = 'Sending...';
    try {
      // Google doesn't let other pages read its answer, so this only fails when it can't be reached.
      if (FORM) await fetch(`${FORM}/formResponse`, { method: 'POST', mode: 'no-cors', credentials: 'omit', body: answers() });
      survey.hidden = true;
      $('thanks').hidden = false;
      if (!FORM) $('thanks').lastElementChild.textContent = 'This is a preview, so nothing was sent.';
      $('thanks').focus({ preventScroll: true });
      $('feedback').scrollIntoView();
      pose('cheer');
    } catch {
      oops.textContent = 'Your answers couldn\'t be sent. They are still here, so check your internet and press Send again.';
      next.textContent = 'Send';
    }
    next.disabled = false;
    isSending = false;
  };
  survey.addEventListener('submit', (e) => {
    e.preventDefault();
    if (isSending) return;
    if (page === 0 && !rated()) { oops.textContent = 'Tap a star first. The other questions are up to you.'; return; }
    if (page < sheets.length - 1) turn(page + 1); else send();
  });
  back.addEventListener('click', () => turn(page - 1));
  turn(0, false);
}
