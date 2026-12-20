// Noéminek – az oldal működése
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const SAVE_KEY = 'noeminek-pozicio';
  const WPM = 170; // nyugodt olvasási tempó (szó/perc)

  // ---------- Csillagos ég ----------
  const sky = $('#sky');
  const ctx = sky.getContext('2d');
  let stars = [];
  let shooting = null;
  function resize() {
    sky.width = innerWidth * devicePixelRatio;
    sky.height = innerHeight * devicePixelRatio;
    const n = Math.round((innerWidth * innerHeight) / 5200);
    stars = Array.from({ length: n }, () => ({
      x: Math.random() * sky.width,
      y: Math.random() * sky.height,
      r: (Math.random() * 1.2 + 0.3) * devicePixelRatio,
      p: Math.random() * Math.PI * 2,
      s: 0.4 + Math.random() * 1.2,
      warm: Math.random() < 0.25,
    }));
  }
  function drawSky(t) {
    ctx.clearRect(0, 0, sky.width, sky.height);
    for (const s of stars) {
      const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t / 1000 * s.s + s.p));
      ctx.fillStyle = s.warm ? `rgba(255,226,190,${a})` : `rgba(235,230,255,${a})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
    if (!shooting && Math.random() < 0.0025) {
      shooting = { x: Math.random() * sky.width * 0.7, y: Math.random() * sky.height * 0.4, l: 0 };
    }
    if (shooting) {
      shooting.l += 18 * devicePixelRatio;
      const { x, y, l } = shooting;
      const g = ctx.createLinearGradient(x + l, y + l * 0.45, x + l - 160, y + l * 0.45 - 72);
      g.addColorStop(0, 'rgba(255,240,220,.9)'); g.addColorStop(1, 'rgba(255,240,220,0)');
      ctx.strokeStyle = g; ctx.lineWidth = 2 * devicePixelRatio;
      ctx.beginPath(); ctx.moveTo(x + l, y + l * 0.45); ctx.lineTo(x + l - 160, y + l * 0.45 - 72); ctx.stroke();
      if (l > sky.width * 0.5) shooting = null;
    }
    requestAnimationFrame(drawSky);
  }
  addEventListener('resize', resize);
  resize();
  requestAnimationFrame(drawSky);

  // ---------- Olvasási idő ----------
  // A borítékos levelek <template>-ben vannak, ezeket külön is beszámoljuk.
  function count(text) { return (text || '').trim().split(/\s+/).filter(Boolean).length; }
  function words(el) {
    let n = count(el.textContent);
    $$('template', el).forEach((t) => { n += count(t.content.textContent); });
    return n;
  }
  let totalMin = 0;
  const toc = $('#toc-list');
  $$('.chapter').forEach((ch) => {
    const min = Math.max(1, Math.round(words(ch) / WPM));
    totalMin += min;
    const rt = $('.rt', ch);
    if (rt) rt.textContent = `kb. ${min} perc olvasás`;
    const a = document.createElement('a');
    a.href = '#' + ch.id;
    a.dataset.id = ch.id;
    a.innerHTML = `<span></span><small>${min} perc</small>`;
    a.firstChild.textContent = ch.dataset.title || ch.id;
    a.addEventListener('click', () => $('#toc').classList.remove('open'));
    toc.appendChild(a);
  });
  const h = Math.floor(totalMin / 60), m = totalMin % 60;
  const dur = (h ? h + ' óra' : '') + (h && m ? ' ' : '') + (m || !h ? m + ' perc' : '');
  $('#toc-total').textContent = `Összesen kb. ${dur}. Nem kell egyszerre elolvasnod: az oldal megjegyzi, hol tartasz.`;
  const gateTime = $('#gate-time');
  if (gateTime) gateTime.textContent = dur;

  // ---------- Nyitás ----------
  const saved = Number(localStorage.getItem(SAVE_KEY) || 0);
  document.body.classList.add('locked');
  $('#open').addEventListener('click', () => {
    $('#gate').classList.add('gone');
    document.body.classList.remove('locked');
    if (saved > innerHeight * 1.5) setTimeout(() => $('#resume').classList.add('show'), 1600);
  });
  $('#resume-yes').addEventListener('click', () => {
    scrollTo({ top: saved, behavior: 'smooth' });
    $('#resume').classList.remove('show');
  });
  $('#resume-no').addEventListener('click', () => $('#resume').classList.remove('show'));

  // ---------- Menü ----------
  $('#menu-btn').addEventListener('click', () => $('#toc').classList.toggle('open'));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { $('#toc').classList.remove('open'); closeLetter(); }
  });

  // ---------- Haladás és pozíció mentése ----------
  let saveT = 0;
  function onScroll() {
    const max = document.documentElement.scrollHeight - innerHeight;
    $('#progress').style.width = (max > 0 ? (scrollY / max) * 100 : 0) + '%';
    const now = Date.now();
    if (now - saveT > 1500) { saveT = now; localStorage.setItem(SAVE_KEY, String(Math.round(scrollY))); }
    let cur = null;
    for (const ch of $$('.chapter')) if (ch.getBoundingClientRect().top < innerHeight * 0.4) cur = ch.id;
    $$('#toc a').forEach((a) => a.classList.toggle('active', a.dataset.id === cur));
  }
  addEventListener('scroll', onScroll, { passive: true });

  // ---------- Megjelenés görgetésre ----------
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -8% 0px' });
  $$('.prose > *, .chapter-head, .tl-item, .poem, .reason, .stat, .envelope, .chat, blockquote, .dict > *').forEach((el) => {
    el.classList.add('reveal');
    io.observe(el);
  });

  // ---------- Levelek ("Nyisd meg, ha...") ----------
  const modal = $('#letter-modal');
  $$('.envelope').forEach((env) => {
    env.addEventListener('click', () => {
      const tpl = $('template', env);
      const paper = $('.letter-paper', modal);
      paper.innerHTML = '';
      const h4 = document.createElement('h4');
      h4.textContent = $('h4', env).textContent;
      paper.appendChild(h4);
      paper.appendChild(tpl.content.cloneNode(true));
      const close = document.createElement('button');
      close.className = 'btn close';
      close.textContent = 'Összehajtom ♡';
      close.addEventListener('click', closeLetter);
      paper.appendChild(close);
      paper.scrollTop = 0;
      modal.classList.add('open');
      document.body.classList.add('locked');
      $('.seal', env).textContent = '💌';
    });
  });
  function closeLetter() { modal.classList.remove('open'); document.body.classList.remove('locked'); }
  modal.addEventListener('click', (e) => { if (e.target === modal) closeLetter(); });

  // ---------- A kérdés ----------
  const fx = $('#fx');
  const fctx = fx.getContext('2d');
  let parts = [];
  let fxOn = false;
  function fxResize() { fx.width = innerWidth * devicePixelRatio; fx.height = innerHeight * devicePixelRatio; }
  addEventListener('resize', fxResize);
  fxResize();

  function firework(x, y) {
    const colors = ['#f1d39b', '#f3a6c2', '#ffffff', '#e0779f', '#c9b6ff'];
    const n = 70;
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n;
      const sp = (2 + Math.random() * 4) * devicePixelRatio;
      parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, c: colors[i % colors.length], heart: false });
    }
  }
  function heartRain() {
    // ritkább eső, hogy a válasz szövege olvasható maradjon
    const n = Math.random() < 0.5 ? 1 : 0;
    for (let i = 0; i < n; i++) {
      parts.push({
        x: Math.random() * fx.width, y: -20, vx: (Math.random() - 0.5) * devicePixelRatio,
        vy: (1 + Math.random() * 2) * devicePixelRatio, life: 1.8, c: Math.random() < 0.5 ? '#f3a6c2' : '#e0779f', heart: true,
        s: (10 + Math.random() * 16) * devicePixelRatio,
      });
    }
  }
  function drawHeart(x, y, s, c) {
    fctx.fillStyle = c;
    fctx.beginPath();
    fctx.moveTo(x, y + s * 0.3);
    fctx.bezierCurveTo(x, y, x - s * 0.5, y, x - s * 0.5, y + s * 0.3);
    fctx.bezierCurveTo(x - s * 0.5, y + s * 0.6, x, y + s * 0.8, x, y + s);
    fctx.bezierCurveTo(x, y + s * 0.8, x + s * 0.5, y + s * 0.6, x + s * 0.5, y + s * 0.3);
    fctx.bezierCurveTo(x + s * 0.5, y, x, y, x, y + s * 0.3);
    fctx.fill();
  }
  let fxStart = 0;
  function fxLoop(t) {
    if (!fxStart) fxStart = t;
    fctx.clearRect(0, 0, fx.width, fx.height);
    const elapsed = t - fxStart;
    if (elapsed < 9000 && Math.random() < 0.06) firework(Math.random() * fx.width, Math.random() * fx.height * 0.6);
    if (elapsed < 20000) heartRain();
    parts = parts.filter((p) => p.life > 0 && p.y < fx.height + 40);
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy;
      if (p.heart) { p.life -= 0.003; fctx.globalAlpha = Math.min(0.8, p.life); drawHeart(p.x, p.y, p.s, p.c); }
      else {
        p.vy += 0.05 * devicePixelRatio; p.vx *= 0.985; p.vy *= 0.985; p.life -= 0.012;
        fctx.globalAlpha = Math.max(0, p.life);
        fctx.fillStyle = p.c; fctx.beginPath(); fctx.arc(p.x, p.y, 2.2 * devicePixelRatio, 0, Math.PI * 2); fctx.fill();
      }
    }
    fctx.globalAlpha = 1;
    if (parts.length || elapsed < 20000) requestAnimationFrame(fxLoop); else fxOn = false;
  }

  function celebrate() {
    if (!fxOn) { fxOn = true; fxStart = 0; requestAnimationFrame(fxLoop); }
    for (let i = 0; i < 5; i++) setTimeout(() => firework(fx.width * (0.2 + Math.random() * 0.6), fx.height * (0.2 + Math.random() * 0.3)), i * 350);
  }

  // ---------- Lumi letöltés (a válasz után jelenik meg) ----------
  let lumiShown = false;
  function showLumi(delay) {
    if (lumiShown) return;
    lumiShown = true;
    setTimeout(() => $('#lumi-offer').classList.add('show'), delay);
  }

  // ---------- A válasz: elmentjük, és megmarad frissítés után is ----------
  // A döntés a Lumi Supabase-szerverén is eltárolódik, így bármelyik gépről megnyitva látszik.
  // Ha a szerver épp nem érhető el, a böngésző saját tárolója is megőrzi.
  const ANSWER_API = 'https://qdxulgccddnnerlpfcib.supabase.co/rest/v1/noemi_valasz';
  const ANSWER_KEY = 'sb_publishable_bs-P80-B5JqdldGbJq154g_b3Ozeky0';
  const LOCAL_ANSWER = 'noeminek-dontes';
  const qButtons = $('#question .q-buttons');

  function readLocal() {
    try { return JSON.parse(localStorage.getItem(LOCAL_ANSWER) || 'null'); } catch { return null; }
  }
  async function fetchRemote() {
    const r = await fetch(`${ANSWER_API}?select=valasz,created_at&order=created_at.desc&limit=1`, {
      headers: { apikey: ANSWER_KEY }, cache: 'no-store',
    });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const rows = await r.json();
    return rows[0] ? { valasz: rows[0].valasz, at: rows[0].created_at } : null;
  }
  async function sendRemote(valasz) {
    for (let i = 0; i < 5; i++) {
      try {
        const r = await fetch(ANSWER_API, {
          method: 'POST',
          headers: { apikey: ANSWER_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
          body: JSON.stringify({ valasz }),
        });
        if (r.ok) return true;
      } catch { /* újrapróbáljuk */ }
      await new Promise((res) => setTimeout(res, 2000 * (i + 1)));
    }
    return false;
  }

  function fmtWhen(iso) {
    try {
      return new Date(iso).toLocaleString('hu-HU', { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch { return ''; }
  }
  function showGateAnswer(d) {
    const el = $('#gate-answer');
    if (!el) return;
    $('.ga-text', el).textContent = d.valasz === 'igen' ? 'Noémi válasza: Igen ♡' : 'Noémi válasza: Még gondolkodom';
    $('.ga-when', el).textContent = d.at ? fmtWhen(d.at) : '';
    el.classList.add('show');
  }
  function showDecision(d, animate) {
    qButtons.style.display = 'none';
    if (d.valasz === 'igen') {
      $('#wait').classList.remove('show');
      $('#answer').classList.add('show');
      showLumi(animate ? 4500 : 0);
      if (animate) celebrate();
    } else {
      $('#answer').classList.remove('show');
      $('#wait').classList.add('show');
      showLumi(animate ? 1800 : 0);
    }
    showGateAnswer(d);
  }
  function decide(valasz) {
    const d = { valasz, at: new Date().toISOString() };
    localStorage.setItem(LOCAL_ANSWER, JSON.stringify(d));
    showDecision(d, true);
    sendRemote(valasz);
  }

  $('#yes').addEventListener('click', () => decide('igen'));
  $('#think').addEventListener('click', () => decide('gondolkodom'));
  // „Még gondolkodom” után később is lehet válaszolni.
  $('#ready').addEventListener('click', () => {
    $('#wait').classList.remove('show');
    qButtons.style.display = '';
  });
  $('#gate-jump').addEventListener('click', () => {
    $('#open').click();
    setTimeout(() => $('#question').scrollIntoView({ behavior: 'smooth', block: 'center' }), 200);
  });

  // Betöltéskor a mentett döntés visszaállítása (a szerveré az elsőbbség).
  (async () => {
    const local = readLocal();
    let d = null;
    try {
      d = await fetchRemote();
      // Ha nálad megvan, de a szerverre valamiért nem jutott el, most elküldjük.
      if (!d && local) { d = local; sendRemote(local.valasz); }
    } catch {
      d = local;
    }
    if (d) showDecision(d, false);
  })();

  $('#lumi-download').addEventListener('click', () => {
    $('#lumi-buttons').style.display = 'none';
    $('#lumi-yes-msg').classList.add('show');
  });
  $('#lumi-no').addEventListener('click', () => {
    $('#lumi-buttons').style.display = 'none';
    $('#lumi-no-msg').classList.add('show');
  });
})();
