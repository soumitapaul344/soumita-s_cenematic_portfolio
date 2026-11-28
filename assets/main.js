(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = {
  get(k){ try { return localStorage.getItem(k); } catch { return null; } },
  set(k,v){ try { localStorage.setItem(k,v); } catch {} },
  sget(k){ try { return sessionStorage.getItem(k); } catch { return null; } },
  sset(k,v){ try { sessionStorage.setItem(k,v); } catch {} },
};
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const themeListeners = [];

/* ================= THEME ================= */
const root = document.documentElement;
const saved = store.get('theme');
if (saved) root.dataset.theme = saved;
function toggleTheme(){
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  store.set('theme', root.dataset.theme);
  clickSound();
  requestAnimationFrame(() => themeListeners.forEach(f => f()));
}
let actx;
function clickSound(){
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = 'square'; o.frequency.value = 1400;
    g.gain.setValueAtTime(0.06, actx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + 0.06);
    o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + 0.07);
  } catch {}
}

/* ================= PULL CORD ================= */
(() => {
  const cord = $('#cord'), knob = $('#cordKnob'), line = $('#cordLine');
  const REST = 120, MAX = 110, TRIGGER = 55;
  let len = REST, vel = 0, x = 0, vx = 0, dragging = false, startY = 0, startX = 0, moved = false, raf = null;
  function draw(){
    line.setAttribute('y2', len); line.setAttribute('x2', 20 + x);
    knob.style.transform = `translate(${x}px, ${len - REST}px)`;
  }
  function spring(){
    vel += (REST - len) * 0.16; vel *= 0.78; len += vel;
    vx += -x * 0.1; vx *= 0.9; x += vx;
    draw();
    if (Math.abs(vel) > 0.05 || Math.abs(len - REST) > 0.1 || Math.abs(x) > 0.1) raf = requestAnimationFrame(spring);
    else { len = REST; x = 0; draw(); raf = null; }
  }
  function release(pullAmt){
    if (pullAmt > TRIGGER) toggleTheme();
    cord.classList.add('pulled');
    vx = (Math.random() - .5) * 8;
    cancelAnimationFrame(raf); raf = requestAnimationFrame(spring);
  }
  knob.addEventListener('pointerdown', e => {
    dragging = true; moved = false; startY = e.clientY; startX = e.clientX;
    knob.setPointerCapture(e.pointerId); cancelAnimationFrame(raf);
  });
  knob.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dy = e.clientY - startY, dx = e.clientX - startX;
    if (Math.abs(dy) > 3 || Math.abs(dx) > 3) moved = true;
    len = REST + Math.max(0, Math.min(MAX, dy * 0.9));
    x = Math.max(-25, Math.min(25, dx * 0.3));
    draw();
  });
  const end = () => {
    if (!dragging) return; dragging = false;
    if (!moved) { len = REST + 75; draw(); }   // simple click = full tug
    release(len - REST);
  };
  knob.addEventListener('pointerup', end);
  knob.addEventListener('pointercancel', end);
  knob.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); len = REST + 75; draw(); release(75); }
  });
  draw();
})();

/* ================= INTRO ================= */
(() => {
  const intro = $('#intro');
  const finish = () => { intro.classList.add('done'); store.sset('introSeen', '1'); startHeroTyping(); };
  if (reduced || store.sget('introSeen') || location.search.includes('nointro')) { intro.style.display = 'none'; startHeroTyping(); return; }
  $('#skip').addEventListener('click', finish);
  const steps = [
    [300, () => $('#introLine1').classList.add('show')],
    [1300, () => $('#introTitle').classList.add('show')],
    [2600, () => $('#introLine2').classList.add('show')],
    [4400, finish],
  ];
  steps.forEach(([t, f]) => setTimeout(() => !intro.classList.contains('done') && f(), t));
})();

/* ================= HERO TYPING ================= */
var typingStarted = false;
function startHeroTyping(){
  if (typingStarted) return; typingStarted = true;
  const el = $('#typed');
  const lines = [
    'building scalable full-stack products at HaorGrix',
    'asking whether poisoned knowledge graphs transfer across RAG architectures',
    'writing a Bangla programming-language compiler in Java',
    'shipping cross-platform apps with Flutter',
  ];
  let li = 0, ci = 0, del = false;
  (function tick(){
    const s = lines[li];
    el.textContent = s.slice(0, ci);
    if (!del && ci < s.length) ci++;
    else if (!del) { del = true; return setTimeout(tick, 1800); }
    else if (ci > 0) ci--;
    else { del = false; li = (li + 1) % lines.length; }
    setTimeout(tick, del ? 18 : 42);
  })();
}

/* ================= THREE.JS HERO GRAPH ================= */
(() => {
  const canvas = $('#graph3d');
  if (!window.THREE) return;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  camera.position.set(0, 0, 13);
  const group = new THREE.Group(); scene.add(group);

  // Seeded random so the graph is the same each visit
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const clusters = [[-3, 1.4, 0], [3, 1.6, -1], [0, -2.4, 1], [1.2, 0.3, 3]];
  const nodes = [];
  clusters.forEach((c, ci) => {
    for (let i = 0; i < 16; i++) {
      const r = 1.9 * Math.cbrt(rnd());
      const th = rnd() * Math.PI * 2, ph = Math.acos(2 * rnd() - 1);
      nodes.push({ p: new THREE.Vector3(c[0] + r * Math.sin(ph) * Math.cos(th), c[1] + r * Math.sin(ph) * Math.sin(th), c[2] + r * Math.cos(ph)), c: ci });
    }
  });
  const edges = [];
  nodes.forEach((a, i) => {
    const near = nodes.map((b, j) => [j, a.p.distanceTo(b.p)]).filter(([j]) => j !== i).sort((x, y) => x[1] - y[1]).slice(0, 3);
    near.forEach(([j]) => { if (i < j) edges.push([i, j]); });
  });
  for (let k = 0; k < 6; k++) edges.push([Math.floor(rnd() * 64), Math.floor(rnd() * 64)]);

  const nodeGeo = new THREE.BufferGeometry().setFromPoints(nodes.map(n => n.p));
  const nodeMat = new THREE.PointsMaterial({ size: 0.16, sizeAttenuation: true });
  group.add(new THREE.Points(nodeGeo, nodeMat));

  const ePts = []; edges.forEach(([a, b]) => ePts.push(nodes[a].p, nodes[b].p));
  const edgeMat = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.35 });
  group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(ePts), edgeMat));

  // wireframe "hub" shells
  const shellMat = new THREE.MeshBasicMaterial({ wireframe: true, transparent: true, opacity: 0.08 });
  clusters.forEach(c => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(2.3, 1), shellMat); m.position.set(...c); group.add(m); });

  // poisoned edges that flash
  const poisonMat = new THREE.LineBasicMaterial({ transparent: true, opacity: 0 });
  const poisonGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const poisonLine = new THREE.LineSegments(poisonGeo, poisonMat); group.add(poisonLine);
  const poisonDot = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 12), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 }));
  group.add(poisonDot);
  let poisonT = 0;
  function newPoison(){
    const [a, b] = edges[Math.floor(Math.random() * edges.length)];
    poisonGeo.setFromPoints([nodes[a].p, nodes[b].p]); poisonDot.position.copy(nodes[a].p); poisonT = 0;
  }
  newPoison();

  function applyTheme(){
    const ink = new THREE.Color(css('--ink')), dim = new THREE.Color(css('--dim')), hot = new THREE.Color(css('--hot'));
    nodeMat.color = ink; edgeMat.color = dim; shellMat.color = ink;
    poisonMat.color = hot; poisonDot.material.color = hot;
  }
  applyTheme(); themeListeners.push(applyTheme);

  function resize(){
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.position.x = w > 980 ? -3.2 : 0; camera.position.z = w > 980 ? 13 : 16;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  let rx = 0.3, ry = 0, vy = 0.0025, vx = 0, drag = false, lx = 0, ly = 0;
  canvas.addEventListener('pointerdown', e => { drag = true; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!drag) return;
    vy = (e.clientX - lx) * 0.004; vx = (e.clientY - ly) * 0.004; lx = e.clientX; ly = e.clientY;
    ry += vy; rx += vx;
  });
  canvas.addEventListener('pointerup', () => drag = false);

  let visible = true;
  new IntersectionObserver(([e]) => visible = e.isIntersecting).observe(canvas);
  (function loop(){
    requestAnimationFrame(loop);
    if (!visible) return;
    if (!drag) { vy += (0.0025 - vy) * 0.02; vx *= 0.94; ry += reduced ? 0 : vy; rx += vx; }
    rx = Math.max(-1, Math.min(1, rx));
    group.rotation.set(rx, ry, 0);
    poisonT += 0.012;
    const k = Math.min(1, poisonT);
    poisonMat.opacity = poisonT < 1.6 ? 1 : Math.max(0, 1 - (poisonT - 1.6) * 2);
    poisonDot.material.opacity = poisonMat.opacity;
    const pa = poisonGeo.attributes.position.array;
    poisonDot.position.set(pa[0] + (pa[3] - pa[0]) * k, pa[1] + (pa[4] - pa[1]) * k, pa[2] + (pa[5] - pa[2]) * k);
    if (poisonT > 2.2) newPoison();
    renderer.render(scene, camera);
  })();
})();

/* ================= SCROLL: reveal, timecode, nav ================= */
$$('.scene-head, .about-text, .dossier, .paper, .lab, .filter, .arsenal > *, .record > *, .credits > *').forEach(el => el.classList.add('reveal'));
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add('in'); io.unobserve(e.target);
  e.target.dispatchEvent(new Event('enter'));
}), { threshold: 0.15 });
$$('.reveal').forEach(el => io.observe(el));

const tc = $('#tc'), fill = $('#scrollFill');
const navLinks = $$('.hud nav a');
const sections = navLinks.map(a => $(a.getAttribute('href')));
function onScroll(){
  const max = document.documentElement.scrollHeight - innerHeight;
  const p = max > 0 ? scrollY / max : 0;
  fill.style.height = (p * 100) + '%';
  const frames = Math.floor(p * 24 * 60 * 3); // a 3-minute "reel"
  const f = frames % 24, s = Math.floor(frames / 24) % 60, m = Math.floor(frames / 1440);
  tc.textContent = `00:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}:${String(f).padStart(2,'0')}`;
  let cur = -1; sections.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * 0.4) cur = i; });
  navLinks.forEach((a, i) => a.classList.toggle('active', i === cur));
}
addEventListener('scroll', onScroll, { passive: true }); onScroll();

/* ================= COUNTERS ================= */
$$('[data-count]').forEach(el => {
  const target = parseFloat(el.dataset.count), dec = String(target).includes('.') ? 1 : 0;
  const run = () => {
    const t0 = performance.now();
    (function step(t){
      const k = Math.min(1, (t - t0) / 1400), e = 1 - Math.pow(1 - k, 3);
      el.textContent = (target * e).toFixed(dec);
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  };
  const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { run(); o.disconnect(); } }, { threshold: .5 });
  o.observe(el);
});

/* ================= POISON LAB (2D canvas) ================= */
(() => {
  const cv = $('#lab'), ctx = cv.getContext('2d');
  let W = 0, H = 0, arch = 'graphrag';
  let seed = 42; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const centers = [[.22,.3],[.7,.25],[.3,.75],[.75,.72]];
  const N = [];
  centers.forEach((c, ci) => { for (let i = 0; i < 9; i++) { const a = rnd() * 6.283, r = .04 + rnd() * .13; N.push({ x: c[0] + Math.cos(a) * r, y: c[1] + Math.sin(a) * r * 1.1, c: ci, p: 0, at: 0 }); } });
  const adj = N.map(() => new Set());
  const link = (a, b) => { if (a !== b) { adj[a].add(b); adj[b].add(a); } };
  N.forEach((a, i) => N.map((b, j) => [j, Math.hypot(a.x - b.x, a.y - b.y)]).filter(([j]) => N[j].c === a.c && j !== i).sort((x, y) => x[1] - y[1]).slice(0, 2).forEach(([j]) => link(i, j)));
  [[4, 12], [13, 31], [22, 30], [8, 21], [17, 33]].forEach(([a, b]) => link(a, b)); // sparse bridges
  const Q = 20; // query seed node
  const deg = adj.map(s => s.size);
  const hubs = new Set(N.map((_, i) => i).filter(i => deg[i] >= 4));

  // personalized PageRank from Q
  function ppr(seedIdx){
    let r = N.map((_, i) => i === seedIdx ? 1 : 0);
    for (let it = 0; it < 40; it++) {
      const nx = N.map((_, i) => i === seedIdx ? 0.25 : 0);
      r.forEach((v, i) => adj[i].forEach(j => nx[j] += 0.75 * v / adj[i].size));
      r = nx;
    }
    const s = r.reduce((a, b) => a + b, 0); return r.map(v => v / s);
  }
  const pr = ppr(Q);

  const notes = {
    graphrag: 'GraphRAG clusters the graph once at index time (Leiden communities). Poison in a node is baked into its whole community summary — and that summary is reused for every query.',
    lightrag: 'LightRAG splits retrieval into an entity level and a theme level. A normal node only poisons its local entities; a hub can also poison the high-level theme. Try a well-connected node.',
    hipporag: 'HippoRAG reruns Personalized PageRank from each query\'s entities (node Q). Node size = PPR weight. Poison far from Q barely matters; poison next to Q dominates.',
  };

  const bfs = (start, maxD, sameComm) => {
    const d = new Map([[start, 0]]), q = [start];
    while (q.length) { const u = q.shift(); if (d.get(u) >= maxD) continue;
      adj[u].forEach(v => { if (!d.has(v) && (!sameComm || N[v].c === N[start].c)) { d.set(v, d.get(u) + 1); q.push(v); } }); }
    return d;
  };
  let poisonedSet = new Set(), themeHit = new Set();
  function inject(i){
    const now = performance.now();
    let d;
    if (arch === 'graphrag') d = bfs(i, 99, true);
    else if (arch === 'lightrag') { d = bfs(i, 1, false); if (hubs.has(i)) { themeHit.add(N[i].c); bfs(i, 99, true).forEach((v, k) => !d.has(k) && d.set(k, v + 1)); } }
    else d = bfs(i, 1, false);
    d.forEach((depth, k) => { if (!poisonedSet.has(k)) { poisonedSet.add(k); N[k].at = now + depth * 160; } });
    score();
  }
  function score(){
    let pct = 0;
    if (arch === 'graphrag') pct = poisonedSet.size / N.length;
    else if (arch === 'hipporag') pct = [...poisonedSet].reduce((a, k) => a + pr[k], 0);
    else {
      const local = bfs(Q, 2, false);
      const ent = [...local.keys()].filter(k => poisonedSet.has(k)).length / local.size;
      const theme = themeHit.has(N[Q].c) ? 1 : themeHit.size / centers.length * 0.4;
      pct = 0.5 * ent + 0.5 * theme;
    }
    pct = Math.round(Math.min(1, pct) * 100);
    $('#labPct').textContent = pct + '%'; $('#labBar').style.width = pct + '%';
  }
  function reset(){ poisonedSet = new Set(); themeHit = new Set(); N.forEach(n => n.at = 0); score(); }
  $('#labReset').addEventListener('click', reset);
  $$('.arch-tabs button').forEach(b => b.addEventListener('click', () => {
    $$('.arch-tabs button').forEach(x => x.classList.toggle('on', x === b));
    arch = b.dataset.arch; $('#labNote').textContent = notes[arch]; reset();
  }));
  cv.addEventListener('click', e => {
    const r = cv.getBoundingClientRect(), mx = (e.clientX - r.left) / W, my = (e.clientY - r.top) / H;
    let best = -1, bd = 1e9;
    N.forEach((n, i) => { const d = Math.hypot((n.x - mx) * W, (n.y - my) * H); if (d < bd) { bd = d; best = i; } });
    if (bd < 26) { inject(best); clickSound(); }
  });
  function resize(){
    const dpr = Math.min(devicePixelRatio, 2); W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  addEventListener('resize', resize); resize();
  let hover = -1;
  cv.addEventListener('mousemove', e => {
    const r = cv.getBoundingClientRect(); hover = -1;
    N.forEach((n, i) => { if (Math.hypot(n.x * W - (e.clientX - r.left), n.y * H - (e.clientY - r.top)) < 20) hover = i; });
  });
  let vis = false; new IntersectionObserver(([e]) => vis = e.isIntersecting).observe(cv);
  (function draw(t){
    requestAnimationFrame(draw);
    if (!vis) return;
    const ink = css('--ink'), dim = css('--line'), hot = css('--hot'), acc = css('--accent'), panel = css('--panel');
    ctx.fillStyle = panel; ctx.fillRect(0, 0, W, H);
    // grid
    ctx.strokeStyle = dim; ctx.lineWidth = 1; ctx.globalAlpha = .4;
    for (let x = 0; x < W; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    ctx.globalAlpha = 1;
    // community outlines
    if (arch !== 'hipporag') centers.forEach((c, ci) => {
      ctx.setLineDash([4, 6]); ctx.strokeStyle = themeHit.has(ci) || (arch === 'graphrag' && N.some(n => n.c === ci && n.at && t > n.at)) ? hot : ink;
      ctx.globalAlpha = .35; ctx.beginPath(); ctx.ellipse(c[0] * W, c[1] * H, .2 * W, .2 * H, 0, 0, 6.283); ctx.stroke();
      ctx.globalAlpha = 1; ctx.setLineDash([]);
      ctx.fillStyle = ink; ctx.font = '10px JetBrains Mono'; ctx.fillText((arch === 'lightrag' ? 'THEME ' : 'COMMUNITY ') + (ci + 1), c[0] * W - .18 * W, c[1] * H - .17 * H);
    });
    const live = i => N[i].at && t > N[i].at;
    // edges
    adj.forEach((s, i) => s.forEach(j => { if (j < i) return;
      ctx.strokeStyle = live(i) && live(j) ? hot : ink; ctx.lineWidth = live(i) && live(j) ? 2 : 1; ctx.globalAlpha = live(i) && live(j) ? 1 : .45;
      ctx.beginPath(); ctx.moveTo(N[i].x * W, N[i].y * H); ctx.lineTo(N[j].x * W, N[j].y * H); ctx.stroke(); }));
    ctx.globalAlpha = 1;
    // nodes
    N.forEach((n, i) => {
      let r = arch === 'hipporag' ? 4 + Math.sqrt(pr[i]) * 30 : (hubs.has(i) ? 8 : 5.5);
      if (i === hover) r += 2;
      const x = n.x * W, y = n.y * H;
      if (live(i)) { const k = Math.min(1, (t - n.at) / 400); ctx.fillStyle = hot; ctx.beginPath(); ctx.arc(x, y, r + 8 * (1 - k), 0, 6.283); ctx.globalAlpha = .25 * (1 - k) + .1; ctx.fill(); ctx.globalAlpha = 1; }
      ctx.fillStyle = live(i) ? hot : panel; ctx.strokeStyle = live(i) ? hot : ink; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill(); ctx.stroke();
      if (i === Q) { ctx.strokeStyle = acc; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r + 6 + Math.sin(t / 300) * 2, 0, 6.283); ctx.stroke();
        ctx.fillStyle = acc; ctx.font = 'bold 11px JetBrains Mono'; ctx.fillText('Q  query', x + r + 10, y + 4); }
    });
  })(0);
  score();
})();

/* ================= PROJECTS ================= */
const projects = [
  { t: 'HaorGrix Website', g: 'AGENCY SITE · PRODUCTION', f: ['studio','web'], studio: true, big: 'HG',
    d: 'Contributor to the canonical site for HaorGrix, an AI & software agency. Page features, UI polish and iterative product work in a shared codebase.',
    s: ['Next.js 14','TypeScript','Tailwind','Framer Motion'], url: 'https://haorgrix.com', l: 'VISIT SITE' },
  { t: 'GrixFlow', g: 'PROJECT MANAGEMENT · IN PRODUCTION', f: ['studio','mobile','web'], studio: true, big: 'GF',
    d: 'A modern project-management platform for workflow organisation, task tracking and team collaboration. Full-stack architecture, backend integration and UI/UX.',
    s: ['Flutter','Dart','TypeScript'] },
  { t: 'Aura Skin', g: 'COMMERCE PLATFORM', f: ['studio','web'], studio: true, big: 'AS',
    d: 'Web platform for a skincare brand, built inside the HaorGrix org — my most active repo there.',
    s: ['TypeScript','PostgreSQL','HTML/CSS'], url: 'https://github.com/HaorGrix/aura.skin_soumita', l: 'SOURCE' },
  { t: 'ImageForge', g: 'CLIENT-SIDE TOOL SUITE', f: ['studio','web'], studio: true, big: 'IF',
    d: 'Offline-first image tools that run entirely in the browser — no uploads. Lazy-loaded tool routes and a shared workspace.',
    s: ['React','Vite','TypeScript'] },
  { t: 'Bangla Compiler', g: 'LANGUAGE ENGINEERING', f: ['systems'], big: 'বাং',
    d: 'Core components of a compiler for a Bangla programming language: lexical analysis, grammar processing, parsing and intermediate code generation.',
    s: ['Java','OOP','Compiler Design'], url: 'https://github.com/soumitapaul344/bangla_compiler', l: 'SOURCE' },
  { t: 'TrashTrack', g: 'SMART WASTE MANAGEMENT', f: ['mobile'], big: 'TT',
    d: 'Connects citizens with waste collectors: schedule pickups and track collectors in real time.',
    s: ['Flutter','Dart'], url: 'https://github.com/soumitapaul344/Trashtrack', l: 'SOURCE' },
  { t: 'MediCheck', g: 'DIGITAL HEALTH COMPANION', f: ['mobile'], big: 'MC',
    d: 'Health assistant with an intelligent BMI calculator, symptom checker and personalised diet and lifestyle guidance.',
    s: ['Flutter','Dart'], url: 'https://github.com/soumitapaul344/mediCheck-087', l: 'SOURCE' },
  { t: 'Token-Based Client ID System', g: 'IDENTITY MANAGEMENT', f: ['web'], big: 'ID',
    d: 'Web-based client identity management with unique token generation, structured verification workflows and database integration.',
    s: ['Web','SQL','Security'] },
  { t: 'Fuzzy Climate Control', g: 'INTELLIGENT SYSTEMS', f: ['systems'], big: 'FZ',
    d: 'Climate controller using fuzzy membership functions and rule-based decision-making for flexible environmental control.',
    s: ['Python','Fuzzy Logic'] },
  { t: 'Automated Plant Watering', g: 'IoT HARDWARE', f: ['systems'], big: 'H₂O',
    d: 'Soil-moisture sensors and an Arduino controller switch a water pump on automatically when the soil is dry.',
    s: ['Arduino Uno','Sensors','C++'] },
  { t: 'Travel Website', g: 'FRONTEND', f: ['web'], big: 'TW',
    d: 'Responsive travel website exploring layout, interaction and front-end fundamentals.',
    s: ['HTML','CSS','JavaScript'], url: 'https://github.com/soumitapaul344/travel_website', l: 'SOURCE' },
];
(() => {
  const reel = $('#reel');
  reel.innerHTML = projects.map((p, i) => `
    <article class="card" data-f="${p.f.join(' ')}">
      <div class="poster"><span class="big">${p.big}</span><span class="badge ${p.studio ? 'studio' : ''}">${p.studio ? '@ HAORGRIX' : 'REEL ' + String(i + 1).padStart(2, '0')}</span></div>
      <h3>${p.t}</h3>
      <p class="genre">${p.g}</p>
      <p>${p.d}</p>
      <div class="stack">${p.s.map(x => `<span>${x}</span>`).join('')}</div>
      ${p.url ? `<a class="go" href="${p.url}" target="_blank" rel="noopener">${p.l} ↗</a>` : ''}
    </article>`).join('');
  $$('.filter button').forEach(b => b.addEventListener('click', () => {
    $$('.filter button').forEach(x => x.classList.toggle('on', x === b));
    $$('.card', reel).forEach(c => c.classList.toggle('hide', b.dataset.f !== 'all' && !c.dataset.f.split(' ').includes(b.dataset.f)));
  }));
  if (reduced || matchMedia('(hover: none)').matches) return;
  $$('.card', reel).forEach(c => {
    c.addEventListener('mousemove', e => {
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      c.style.transform = `rotateY(${x * 16}deg) rotateX(${-y * 16}deg) translateZ(10px)`;
    });
    c.addEventListener('mouseleave', () => c.style.transform = '');
  });
})();

/* ================= TERMINAL ================= */
(() => {
  const out = $('#termOut');
  const script = [
    ['<span class="k">$</span> whoami', 'soumita — full stack dev · CSE @ Leading University'],
    ['<span class="k">$</span> cat focus.txt', 'full-stack web · flutter · AI-assisted software · GraphRAG security'],
    ['<span class="k">$</span> git log --oneline -3', 'a1f3e9c feat: ship feature to production\n7c02b1d fix: debug + harden flaky flow\n3e9d4aa review: approve teammate PR'],
    ['<span class="k">$</span> ./compile hello.bn', '<span class="g">✓</span> lexer · parser · IR generated'],
    ['<span class="k">$</span> status', '<span class="g">● ready for the next role</span>'],
  ];
  let done = false;
  const run = async () => {
    if (done) return; done = true;
    const wait = ms => new Promise(r => setTimeout(r, reduced ? 0 : ms));
    for (const [cmd, res] of script) {
      out.innerHTML += cmd + '\n'; await wait(450);
      out.innerHTML += res + '\n\n'; await wait(500);
    }
  };
  const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { run(); o.disconnect(); } }, { threshold: .4 });
  o.observe(out);
})();

/* ================= GPA BARS ================= */
(() => {
  const sem = [
    [3.75, 'Intro to Computing, Calculus, Discrete Math'],
    [3.78, 'Structured Programming, Physics, Circuits'],
    [3.73, 'Data Structures, Statistics, Geometry'],
    [3.79, 'Algorithms, Theory of Computation, Digital Logic'],
    [3.95, 'OOP, DBMS, Computer Architecture'],
    [3.89, 'Software Engineering, Mobile App Dev, Numerical Methods'],
    [3.83, 'Microprocessors, Computer Networks, Project Work'],
  ];
  const max = Math.max(...sem.map(s => s[0]));
  const bars = $('#bars');
  bars.innerHTML = sem.map(([v, c], i) => `
    <div class="bar-col ${v === max ? 'top' : ''}" tabindex="0">
      <span class="tip">SEM ${i + 1} · ${c}</span>
      <span class="v">${v.toFixed(2)}</span><i data-h="${((v - 3.5) / .5) * 100}"></i><span class="s">S${i + 1}</span>
    </div>`).join('');
  const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { $$('i', bars).forEach(i => i.style.height = `calc(${i.dataset.h}% - 1.6rem)`); o.disconnect(); } }, { threshold: .3 });
  o.observe(bars);
})();
})();

/* ===== Premiere: slow "trailer" auto-scroll until the visitor takes over ===== */
(() => {
  const v = document.getElementById('browserView');
  if (!v || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let on = false, stopped = false, last = 0;
  const stop = () => { stopped = true; };
  ['wheel','pointerdown','touchstart','keydown'].forEach(e => v.addEventListener(e, stop, { passive: true }));
  new IntersectionObserver(([e]) => { on = e.isIntersecting; }, { threshold: .5 }).observe(v);
  (function step(t){
    requestAnimationFrame(step);
    const dt = t - last; last = t;
    if (!on || stopped || dt > 100) return;
    v.scrollTop += dt * 0.06;
    if (v.scrollTop + v.clientHeight >= v.scrollHeight - 1) v.scrollTop = 0;
  })(0);
})();

/* ===== Skin Theory page tabs ===== */
(() => {
  const img = document.getElementById('browserShot'), view = document.getElementById('browserView'), url = document.getElementById('browserUrl');
  if (!img) return;
  document.querySelectorAll('.browser-tabs button').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.browser-tabs button').forEach(x => x.classList.toggle('on', x === b));
    view.classList.add('loading');
    const next = new Image(); next.src = 'assets/showcase/' + b.dataset.shot;
    next.onload = () => { img.src = next.src; view.scrollTop = 0; view.classList.remove('loading'); };
    url.textContent = '🔒 skintheorybd.shop' + b.dataset.path;
  }));
})();

/* ===== Portrait: scan, then reveal in colour ===== */
(() => {
  const fig = document.getElementById('castshot'), txt = document.getElementById('matchTxt');
  if (!fig) return;
  const o = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return; o.disconnect();
    fig.classList.add('scanning');
    setTimeout(() => { fig.classList.add('live'); txt.textContent = 'IDENTITY · MATCH ✓'; }, 3600);
  }, { threshold: .5 });
  o.observe(fig);
})();

/* ===== Socials: copy into hero; LinkedIn placeholder ===== */
(() => {
  const s = document.querySelector('.credits .socials'), hero = document.querySelector('.hero-copy');
  if (s && hero) { const c = s.cloneNode(true); c.classList.remove('reveal'); hero.appendChild(c); }
  document.querySelectorAll('[data-linkedin]').forEach(a => a.addEventListener('click', e => e.preventDefault()));
})();

/* ===== Live GitHub feed ===== */
(() => {
  const list = document.getElementById('feedList'), clock = document.getElementById('feedClock');
  if (!list) return;
  setInterval(() => { clock.textContent = new Date().toLocaleTimeString([], { hour12: false }); }, 1000);
  const ago = d => { const s = (Date.now() - new Date(d)) / 1000;
    return s < 3600 ? Math.round(s / 60) + 'm ago' : s < 86400 ? Math.round(s / 3600) + 'h ago' : Math.round(s / 86400) + 'd ago'; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]));
  const fallback = [
    ['now', 'thesis', 'building clean GraphRAG baseline on HotpotQA'],
    ['now', 'HaorGrix', 'shipping features for a live client product'],
    ['—', 'bangla_compiler', 'lexer · parser · IR generation'],
  ];
  const render = rows => { list.innerHTML = rows.slice(0, 6).map(([t, r, m], i) =>
    `<li style="animation-delay:${i * 120}ms"><span class="t">${esc(t)}</span><span><span class="r">${esc(r)}</span><span class="m">${esc(m)}</span></span></li>`).join(''); };
  const run = () => fetch('https://api.github.com/users/soumitapaul344/events/public?per_page=30')
    .then(r => r.ok ? r.json() : Promise.reject())
    .then(ev => {
      const rows = [];
      ev.forEach(e => {
        const repo = e.repo.name.split('/')[1];
        if (e.type === 'PushEvent') (e.payload.commits || []).slice(-1).forEach(c => rows.push([ago(e.created_at), repo, '⎇ ' + c.message.split('\n')[0]]));
        else if (e.type === 'CreateEvent') rows.push([ago(e.created_at), repo, '+ created ' + (e.payload.ref_type || 'repo') + (e.payload.ref ? ' ' + e.payload.ref : '')]);
        else if (e.type === 'PullRequestEvent') rows.push([ago(e.created_at), repo, '⇄ PR ' + e.payload.action + ': ' + e.payload.pull_request.title]);
      });
      render(rows.length ? rows : fallback);
    })
    .catch(() => render(fallback));
  const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { run(); o.disconnect(); } });
  o.observe(list);
})();
