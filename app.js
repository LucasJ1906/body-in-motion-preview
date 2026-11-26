// app.js — step router + See→Do→Feel loop. Requires i18n.js, chains.js, muscles.js, exercises.js, rig.js, rig3d.js
(function () {
  const $ = id => document.getElementById(id);
  const h = (tag, attrs, ...kids) => {
    const e = document.createElement(tag);
    for (const k in (attrs || {})) {
      if (k === 'class') e.className = attrs[k];
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), attrs[k]);
      else e.setAttribute(k, attrs[k]);
    }
    kids.flat().forEach(x => x != null && e.append(x.nodeType ? x : document.createTextNode(x)));
    return e;
  };
  const S = {
    step: 'home', exercise: null, felt: new Set(), actCache: null,
    profile: JSON.parse(localStorage.getItem('bd.profile') || '{"goal":"explore","level":"beginner"}'),
    sessions: JSON.parse(localStorage.getItem('bd.sessions') || '[]'),
    doState: null, chainView: true,
  };
  const save = () => { localStorage.setItem('bd.profile', JSON.stringify(S.profile)); localStorage.setItem('bd.sessions', JSON.stringify(S.sessions)); };
  const ex = () => S.exercise;
  const exName = e => (window.LANG === 'fr' ? e.fr.name : e.en.name);
  const muscleName = m => window.LANG === 'fr' && m.fr ? (m.side ? (m.side === 'left' ? 'Gauche · ' : 'Droite · ') + m.fr : m.fr) : m.n;

  // ---------- router ----------
  function go(step) {
    S.step = step;
    location.hash = step;
    document.querySelectorAll('#panel > section').forEach(s => { s.hidden = s.dataset.step !== step; });
    document.querySelectorAll('[data-nav]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.nav === step)));
    const r = { home: renderHome, explore: renderExplore, watch: renderWatch, do: renderDo, feel: renderFeel, progress: renderProgress, routines: renderRoutines }[step];
    if (r) r();
    window.scrollTo({ top: 0 });
  }

  // ---------- shared 3D stage ----------
  let sceneReady = false;
  function ensureScene() {
    if (sceneReady) { window.SCENE3D.size(); return true; }
    const ok = window.SCENE3D.init($('stage3d'));
    if (ok) {
      sceneReady = true;
      window.SCENE3D.setLayers(new Set(['skin', 'muscle', 'bone']));
      window.SCENE3D.onPick = i => onPickBody(i);
    }
    return ok;
  }
  function onPickBody(i) {
    const meta = window.SCENE3D.meta(i);
    window.SCENE3D.select(i);
    if (S.step === 'feel' && meta.layer === 'muscle') {
      S.felt.has(i) ? S.felt.delete(i) : S.felt.add(i);
      window.SCENE3D.markFelt(S.felt);
      renderFeelOverlay();
      return;
    }
    if (S.step === 'explore') showMuscleCard(i, meta);
  }
  function showMuscleCard(i, meta) {
    const card = $('infoCard');
    card.replaceChildren();
    if (!meta.muscle) { card.append(h('p', { class: 'note' }, window.SCENE3D.meshName(i))); return; }
    const m = meta.muscle, ch = meta.chain;
    card.append(h('div', { class: 'selname' }, muscleName(m)),
      ch ? h('span', { class: 'tag', style: 'color:' + ch.color + ';border-color:' + ch.color }, (window.LANG === 'fr' ? ch.fr : ch.en)) : '',
      h('p', { class: 'note' }, (window.LANG === 'fr' ? 'Région : ' : 'Region: ') + regionName(m.r)));
    if (ch) card.append(h('button', { class: 'chip sm', onclick: () => { window.SCENE3D.highlightChain(ch.id); go('explore'); } }, t('allChains') + ' → ' + (window.LANG === 'fr' ? ch.fr : ch.en)));
  }
  const REG = { head: 'Tête', face: 'Visage', neck: 'Cou', shoulder: 'Épaule', upper_arm: 'Bras', elbow: 'Coude', forearm: 'Avant-bras', wrist: 'Poignet', hand: 'Main', chest: 'Thorax', upper_back: 'Haut du dos', abdomen_upper: 'Abdomen sup.', abdomen_lower: 'Abdomen inf.', lower_back: 'Lombaires', pelvis_groin: 'Bassin / aine', hip: 'Hanche', buttock: 'Fesse', thigh: 'Cuisse', knee: 'Genou', lower_leg: 'Jambe', ankle: 'Cheville', foot: 'Pied' };
  const regionName = r => window.LANG === 'fr' ? (REG[r] || r) : r;

  // ---------- home ----------
  function renderHome() {
    const p = $('panel');
    p.querySelector('[data-step="home"]').replaceChildren(
      h('h2', {}, t('appName')),
      h('p', { class: 'note' }, t('tagline')),
      h('div', { class: 'chips' }, Object.entries(t('goals')).map(([k, l]) =>
        h('button', { class: 'chip big' + (S.profile.goal === k ? ' on' : ''), onclick: () => { S.profile.goal = k; save(); renderHome(); } }, l))),
      h('label', { class: 'f' }, t('level')),
      h('div', { class: 'seg' }, Object.entries(t('levels')).map(([k, l]) =>
        h('button', { type: 'button', 'aria-pressed': String(S.profile.level === k), onclick: () => { S.profile.level = k; save(); renderHome(); } }, l))),
      h('div', { class: 'row' },
        h('button', { class: 'btn primary', onclick: () => go('explore') }, t('startExplore')),
        h('button', { class: 'btn', onclick: () => go('routines') }, t('routines')),
        h('button', { class: 'btn', onclick: () => go('progress') }, t('progress'))),
      h('p', { class: 'note' }, t('disclaimer')));
  }

  // ---------- explore ----------
  function renderExplore() {
    const ok = ensureScene();
    $('noGL').hidden = ok;
    const list = $('chainList');
    list.replaceChildren(
      ...window.CHAINS.map(c => h('button', { class: 'lay', onclick: () => { window.SCENE3D.highlightChain(c.id); list.querySelectorAll('.lay').forEach(x => x.setAttribute('aria-pressed', 'false')); } },
        h('span', { class: 'sw', style: 'background:' + c.color }), (window.LANG === 'fr' ? c.fr : c.en))),
      h('button', { class: 'lay', onclick: () => window.SCENE3D.clearHeat() }, t('allChains')));
    if (ok) window.SCENE3D.setView('three4');
  }

  // ---------- watch ----------
  function renderWatch() {
    const e = ex(); if (!e) return go('routines');
    ensureScene();
    window.SCENE3D.clearHeat(); window.SCENE3D.select(-1);
    window.SCENE3D.setLayers(new Set(['skin', 'muscle', 'bone']));
    window.SCENE3D.setView(e.view || 'three4');
    const key = e.clip.replace(/^clips\//, '');
    if (window.CLIPS && window.CLIPS[key]) { window.SCENE3D.loadClip(window.CLIPS[key]); window.SCENE3D.play(); }
    else fetch(e.clip).then(r => r.json()).then(clip => { window.SCENE3D.loadClip(clip); window.SCENE3D.play(); });
    // precompute pattern -> muscle mesh indices
    S.actCache = Object.entries(e.activation).map(([pat, curve]) => {
      const re = new RegExp(pat, 'i');
      const idxs = window.SCENE3D.muscles().filter(i => re.test(window.SCENE3D.meshName(i)));
      return { curve, idxs };
    });
    window.SCENE3D.onFrame = ph => {
      if (!S.actCache || S.step !== 'watch') return;
      const map = new Map();
      for (const { curve, idxs } of S.actCache) {
        let k = 0; while (k < curve.length - 2 && curve[k + 1][0] < ph) k++;
        const [t0, a0] = curve[k], [t1, a1] = curve[k + 1] || [1, a0];
        const a = t1 > t0 ? a0 + (a1 - a0) * Math.min(1, Math.max(0, (ph - t0) / (t1 - t0))) : a0;
        for (const i of idxs) map.set(i, Math.max(map.get(i) || 0, a));
      }
      window.SCENE3D.setHeat(map);
    };
    const p = $('panel').querySelector('[data-step="watch"]');
    const L = window.LANG === 'fr' ? e.fr : e.en;
    p.replaceChildren(
      h('h2', {}, L.name),
      h('div', { class: 'chips' }, e.chains.map(cid => { const c = window.CHAINS.find(x => x.id === cid); return c ? h('span', { class: 'tag', style: 'color:' + c.color + ';border-color:' + c.color }, window.LANG === 'fr' ? c.fr : c.en) : null; })),
      h('p', { class: 'note' }, (e.dose.reps ? e.dose.reps + ' ' + t('reps') : t('hold') + ' ' + e.dose.hold) + ' × ' + e.dose.sets + ' ' + t('sets') + ' · ' + t('levels')[e.level]),
      h('ul', { class: 'cues' }, L.cues.map(c => h('li', {}, c))),
      h('div', { class: 'row' },
        h('button', { class: 'btn', onclick: () => { window.SCENE3D.playing ? window.SCENE3D.pause() : window.SCENE3D.play(); } }, t('play') + '/' + t('pause')),
        h('button', { class: 'btn', onclick: () => window.SCENE3D.setSpeed(0.5) }, t('slowmo')),
        h('button', { class: 'btn', onclick: () => window.SCENE3D.setView('front') }, '⬆'),
        h('button', { class: 'btn', onclick: () => window.SCENE3D.setView('side') }, '↔'),
        h('button', { class: 'btn', onclick: () => window.SCENE3D.setView('three4') }, '⤢')),
      h('div', { class: 'legend' }, h('span', {}, t('legendRest')), h('i', { class: 'grad' }), h('span', {}, t('legendMax'))),
      h('button', { class: 'btn primary big', onclick: () => go('do') }, '▶ ' + t('nowYouTry')),
      h('p', { class: 'note' }, t('activationNote') + ' ' + e.sources.join(' ; ')));
  }

  // ---------- do ----------
  const POSE_LINES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 28]];
  function renderDo() {
    const e = ex(); if (!e) return go('routines');
    ensureScene(); window.SCENE3D.onFrame = null;
    if (e.view) window.SCENE3D.setView(e.view);
    window.SCENE3D.play();
    const p = $('panel').querySelector('[data-step="do"]');
    const L = window.LANG === 'fr' ? e.fr : e.en;
    const d = S.doState = { rep: 0, total: e.dose.reps || 0, set: 1, sets: e.dose.sets, phase: 'start', cam: false, video: null, canvas: null, stream: null };
    const counter = h('div', { class: 'repcount' }, d.total ? '0 / ' + d.total : '—');
    const status = h('p', { class: 'note' }, d.total ? t('rep') + ' 0/' + d.total + ' · ' + t('sets') + ' 1/' + d.sets : t('hold') + ' ' + e.dose.hold);
    const cue = h('p', { class: 'insight' }, L.cues[0] || '');
    const camWrap = h('div', { class: 'camwrap', hidden: true },
      d.video = h('video', { playsinline: true, muted: true, autoplay: true }),
      d.canvas = h('canvas', { class: 'skel' }));
    const camBtn = h('button', { class: 'btn', onclick: () => toggleCam(e, d, camBtn, camWrap, counter, status, cue) }, t('cameraOff'));
    const repBtn = h('button', { class: 'btn primary', id: 'repBtn', onclick: () => countRep(e, d, counter, status, cue) }, '+1 ' + t('rep'));
    if (!d.total) repBtn.hidden = true;
    p.replaceChildren(
      h('h2', {}, L.name),
      h('p', { class: 'note' }, (e.cameraHint === 'side' ? (window.LANG === 'fr' ? 'Place le téléphone de côté, de profil.' : 'Place the phone to the side, in profile.') : (window.LANG === 'fr' ? 'Face la caméra.' : 'Face the camera.'))),
      camWrap, counter, status, cue,
      h('div', { class: 'row' }, camBtn, repBtn, h('button', { class: 'btn', onclick: () => { stopCam(d); go('watch'); } }, t('back'))));
  }
  function countRep(e, d, counter, status, cue) {
    d.rep++;
    counter.textContent = d.rep + ' / ' + d.total;
    if (d.rep >= d.total) {
      d.set++; d.rep = 0; counter.textContent = '0 / ' + d.total;
      if (d.set > d.sets) { status.textContent = t('done'); setTimeout(() => { stopCam(d); go('feel'); }, 600); return; }
    }
    status.textContent = t('rep') + ' ' + d.rep + '/' + d.total + ' · ' + t('sets') + ' ' + d.set + '/' + d.sets;
  }
  async function toggleCam(e, d, camBtn, camWrap, counter, status, cue) {
    if (d.cam) { stopCam(d); camBtn.textContent = t('cameraOff'); return; }
    try {
      d.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640 }, audio: false });
      d.video.srcObject = d.stream;
      await d.video.play();
      const ok = await window.POSE.start(d.video, (lm, ang, rigA) => onPose(e, d, lm, ang, rigA, counter, status, cue));
      if (!ok) throw new Error('no landmarker');
      d.cam = true; camWrap.hidden = false;
      camBtn.textContent = t('cameraOn');
      window.SCENE3D.pause(); window.SCENE3D.setLive(null);
    } catch (err) {
      console.warn('camera unavailable, manual mode', err);
      d.cam = false; camWrap.hidden = true;
      if (d.stream) { d.stream.getTracks().forEach(x => x.stop()); d.stream = null; }
      status.textContent = t('cameraOff');
    }
  }
  function stopCam(d) {
    if (d.stream) { d.stream.getTracks().forEach(x => x.stop()); d.stream = null; }
    window.POSE.stop(); d.cam = false;
    window.SCENE3D.setLive(null); window.SCENE3D.play();
  }
  function onPose(e, d, lm, ang, rigA, counter, status, cue) {
    if (rigA) window.SCENE3D.setLive(rigA);
    if (!lm || !ang) return;
    // draw skeleton overlay
    const cv = d.canvas, vid = d.video;
    if (cv.width !== vid.videoWidth) { cv.width = vid.videoWidth; cv.height = vid.videoHeight; }
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.save(); ctx.translate(cv.width, 0); ctx.scale(-1, 1); // mirror
    ctx.strokeStyle = '#4fc3d1'; ctx.lineWidth = 3; ctx.fillStyle = '#ff8278';
    ctx.beginPath();
    for (const [a, b] of POSE_LINES) { ctx.moveTo(lm[a].x * cv.width, lm[a].y * cv.height); ctx.lineTo(lm[b].x * cv.width, lm[b].y * cv.height); }
    ctx.stroke();
    for (const i of [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]) { ctx.beginPath(); ctx.arc(lm[i].x * cv.width, lm[i].y * cv.height, 5, 0, 7); ctx.fill(); }
    ctx.restore();
    // rep counting
    const rules = e.rules;
    if (!rules || !d.total) return;
    let v;
    if (rules.joint === 'knee') v = (ang.kneeL + ang.kneeR) / 2;
    else if (rules.joint === 'hip') v = (ang.hipL + ang.hipR) / 2;
    else if (rules.joint === 'shoulderFlex') v = (window.POSE && lm) ? (ang2(lm[23], lm[11], lm[13]) + ang2(lm[24], lm[12], lm[14])) / 2 : 0;
    else if (rules.joint === 'lean') { const hm = mid(lm[23], lm[24]), sm = mid(lm[11], lm[12]); v = Math.abs(Math.atan2(sm.x - hm.x, sm.y - hm.y)) * 180 / Math.PI; }
    if (v == null || !isFinite(v)) return;
    status.textContent = t('rep') + ' ' + d.rep + '/' + d.total + ' · ' + t('sets') + ' ' + d.set + '/' + d.sets + ' · ∠' + Math.round(v);
    if (rules.dir === 'min') {
      if (v < rules.below) d.phase = 'down';
      else if (d.phase === 'down' && v > rules.above) { d.phase = 'up'; countRep(e, d, counter, status, cue); }
      cue.textContent = d.phase === 'down' ? (window.LANG === 'fr' ? 'Bien — reviens en haut' : 'Good — now come back up') : (L => L)(window.LANG === 'fr' ? e.fr.cues[2] || e.fr.cues[0] : e.en.cues[2] || e.en.cues[0]);
    } else {
      if (v > rules.above) d.phase = 'up';
      else if (d.phase === 'up' && v < rules.below) { d.phase = 'down'; countRep(e, d, counter, status, cue); }
      cue.textContent = d.phase === 'up' ? (window.LANG === 'fr' ? 'Bien — redescends' : 'Good — now lower') : (window.LANG === 'fr' ? e.fr.cues[1] || e.fr.cues[0] : e.en.cues[1] || e.en.cues[0]);
    }
  }
  function ang2(a, b, c) { const v1 = [a.x - b.x, a.y - b.y], v2 = [c.x - b.x, c.y - b.y]; const d = Math.hypot(...v1) * Math.hypot(...v2) || 1; return Math.acos(Math.max(-1, Math.min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / d))) * 180 / Math.PI; }
  function mid(a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }

  // ---------- feel ----------
  function predictedAvg(e) {
    const map = new Map();
    for (const [pat, curve] of Object.entries(e.activation)) {
      const re = new RegExp(pat, 'i');
      const avg = curve.reduce((s, [, a], i, arr) => s + a * ((arr[i + 1] ? arr[i + 1][0] : 1) - (arr[i][0] || 0)), 0);
      for (const i of window.SCENE3D.muscles()) if (re.test(window.SCENE3D.meshName(i))) map.set(i, Math.max(map.get(i) || 0, avg));
    }
    return map;
  }
  function renderFeel() {
    const e = ex(); if (!e) return go('routines');
    ensureScene();
    window.SCENE3D.pause(); window.SCENE3D.onFrame = null; window.SCENE3D.select(-1);
    S.felt.clear(); window.SCENE3D.markFelt(S.felt);
    const pred = predictedAvg(e);
    window.SCENE3D.setHeat(pred);
    const p = $('panel').querySelector('[data-step="feel"]');
    p.replaceChildren(
      h('h2', {}, t('feelTitle')),
      h('p', { class: 'note' }, t('feelHint') + ' — ' + t('feltVsPredicted')),
      h('div', { id: 'feelOverlay' }),
      h('div', { class: 'row' },
        h('button', { class: 'btn', onclick: () => go('do') }, t('again')),
        h('button', { class: 'btn', onclick: () => { const i = window.EXERCISES.indexOf(e); go('watch'); S.exercise = window.EXERCISES[(i + 1) % window.EXERCISES.length]; renderWatch(); } }, t('nextMovement')),
        h('button', { class: 'btn primary', onclick: () => { saveSession(); go('progress'); } }, t('finish'))));
    renderFeelOverlay();
  }
  function renderFeelOverlay() {
    const e = ex(); const box = $('feelOverlay'); if (!box) return;
    const pred = predictedAvg(e);
    const feltMuscles = [...S.felt].map(i => window.SCENE3D.meta(i).muscle).filter(Boolean);
    const matched = [...S.felt].filter(i => (pred.get(i) || 0) > 0.35).map(i => window.SCENE3D.meta(i).muscle);
    const missed = [...pred.entries()].filter(([i, a]) => a > 0.5 && !S.felt.has(i)).map(([i]) => window.SCENE3D.meta(i).muscle);
    const names = arr => arr.filter(Boolean).slice(0, 4).map(m => muscleName(m)).join(', ');
    let txt;
    if (S.felt.size && matched.length) txt = t('insightMatch').replace('{muscles}', names(matched));
    else if (S.felt.size) txt = t('insightNone');
    else txt = t('insightMissed').replace('{muscles}', names(missed));
    box.replaceChildren(h('p', { class: 'insight' }, txt));
  }
  function saveSession() {
    const e = ex();
    S.sessions.push({ ts: Date.now(), ex: e.id, felt: [...S.felt].map(i => window.SCENE3D.meshName(i)) });
    save();
  }

  // ---------- progress / routines ----------
  function renderProgress() {
    const p = $('panel').querySelector('[data-step="progress"]');
    const week = 7 * 864e5, now = Date.now();
    const mins = S.sessions.filter(s => now - s.ts < week).length * 3; // ~3 min per movement v1
    const chains = new Set(S.sessions.flatMap(s => (window.EXERCISES.find(e => e.id === s.ex) || { chains: [] }).chains));
    const scored = S.sessions.filter(s => s.felt.length);
    const awareness = scored.length ? Math.round(100 * scored.filter(s => s.felt.length > 0).length / S.sessions.length) : 0;
    p.replaceChildren(
      h('h2', {}, t('progress')),
      S.sessions.length === 0 ? h('p', { class: 'note' }, t('journalEmpty')) : h('div', { class: 'stats' },
        stat(t('minutes'), mins), stat(t('movementsDone'), S.sessions.length), stat(t('chainsExplored'), chains.size), stat(t('awareness'), awareness + ' %')));
  }
  const stat = (l, v) => h('div', { class: 'stat' }, h('b', {}, String(v)), h('span', { class: 'note' }, l));
  function renderRoutines() {
    const p = $('panel').querySelector('[data-step="routines"]');
    const sets = [
      { goal: 'mobility', exs: ['catcow', 'side_bend', 'hinge'] }, { goal: 'strength', exs: ['squat', 'hinge', 'arm_raise'] }, { goal: 'explore', exs: ['squat', 'catcow', 'hinge', 'arm_raise', 'side_bend'] },
    ];
    p.replaceChildren(h('h2', {}, t('routines')), ...sets.map(s =>
      h('div', { class: 'box' },
        h('b', {}, t('goals')[s.goal]),
        h('div', { class: 'chips' }, s.exs.map(id => { const e = window.EXERCISES.find(x => x.id === id); return h('button', { class: 'chip', onclick: () => { S.exercise = e; go('watch'); } }, exName(e)); })))));
  }

  // ---------- TV / remote navigation ----------
  function tvNav() {
    document.addEventListener('keydown', e => {
      if (!document.body.classList.contains('tv') && !matchMedia('(pointer:coarse)').matches) return;
      const els = [...document.querySelectorAll('#panel button:not([hidden]), #panel [data-step]:not([hidden]) button, #topbar button')].filter(el => el.offsetParent !== null);
      if (!els.length) return;
      const cur = document.activeElement;
      if (['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(e.key)) {
        e.preventDefault();
        const r = cur.getBoundingClientRect();
        const dx = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        const dy = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
        let best = null, bs = 1e9;
        for (const el of els) {
          if (el === cur) continue;
          const b = el.getBoundingClientRect();
          const cx = b.left + b.width / 2 - (r.left + r.width / 2), cy = b.top + b.height / 2 - (r.top + r.height / 2);
          if (dx && Math.sign(cx) !== dx) continue;
          if (dy && Math.sign(cy) !== dy) continue;
          const score = Math.abs(cx) + Math.abs(cy) + (dx && dy ? 0 : 0);
          if (score < bs) { bs = score; best = el; }
        }
        (best || els[0]).focus();
      }
    });
  }

  // ---------- boot ----------
  function boot() {
    document.documentElement.lang = window.LANG;
    $('appTitle').textContent = t('appName');
    document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
    $('langBtn').textContent = t('lang');
    $('langBtn').onclick = () => setLang(window.LANG === 'fr' ? 'en' : 'fr');
    $('tvBtn').onclick = () => { document.body.classList.toggle('tv'); };
    $('castBtn').onclick = async () => {
      if (navigator.presentation) {
        try { const pr = new PresentationRequest(location.href); const conn = await pr.start(); conn && (window._cast = conn); } catch (e) { alert(t('castHint')); }
      } else alert(t('castHint'));
    };
    document.querySelectorAll('[data-nav]').forEach(b => b.onclick = () => go(b.dataset.nav));
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
    tvNav();
    go(location.hash.slice(1) || 'home');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
