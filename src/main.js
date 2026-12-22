// Ghost Dash: the game loop, input and the cards. Rules and tuning knobs: sim.js. Drawing: stage.js. Levels: levels/.
import { TUNING, createRun, createSteps, clamp, lerp } from './sim.js';
import { ORDER } from './levels/order.js';
import { createStage } from './stage.js';
import { flat } from './boo.js';

const q = new URLSearchParams(location.search), T = { ...TUNING }; for (const k in T) { const v = parseFloat(q.get(k)); if (v > 0) T[k] = v; }
const $ = id => document.getElementById(id), box = $('stage'), cv = $('game'), mq = matchMedia('(prefers-reduced-motion: reduce)');
const files = import.meta.glob(['./levels/*.js', '!./levels/order.js']), keys = q.get('level') ? q.get('level').split(',') : ORDER;   // ?level=mumbai plays one level
const phone = matchMedia('(pointer: coarse)').matches, quality = q.get('quality') || (phone ? 'low' : 'high');
let from = Math.max(0, keys.length < ORDER.length ? ORDER.indexOf(keys[0]) : 0), of = Math.max(ORDER.length, from + keys.length), still = mq.matches, movingAnyway = false, G, R = [], ready = 0, run = null, state = 'ready', clock = 0, last = 0, acc = 0, idleX = 20, mood = 'idle', moodLeft = 0, pop = null, banner = 0, veil = 0, veilTo = 0, overAt = 0, raf = 0, dpr = Math.min(devicePixelRatio || 1, phone ? 1.6 : 1.5), slow = 0, fast = 0;
const calm = () => still && !movingAnyway, name = i => R[i].name, list = () => R.map(r => r.name);

$('startboo').innerHTML = flat('idle');
boot().catch(e => { console.error(e); $('start').hidden = true; $('nogl').hidden = !/webgl/i.test(String(e)); if (!/webgl/i.test(String(e))) { $('start').hidden = false; $('play').textContent = 'Something broke'; } window.GhostDash = { error: String(e && e.stack || e) }; });
async function boot() {
  const fonts = document.fonts ? Promise.race([Promise.all(['400', '500', '600', '700'].map(w => document.fonts.load(w + ' 16px Outfit'))), new Promise(r => setTimeout(r, 2500))]).catch(() => 0) : 0;
  R = await Promise.all(keys.map(k => files[`./levels/${k}.rules.js`]().then(m => m.default))); await fonts;
  $('trip').textContent = list().join(' to '); $('segs').innerHTML = R.map(() => '<b><i></i></b>').join('');
  G = createStage(cv, quality); motion(); const pause = () => new Promise(r => setTimeout(r, 40));
  for (let i = 0; i < keys.length; i++) { $('play').textContent = keys.length > 1 ? `Loading ${i + 1} of ${keys.length}` : 'Loading'; await pause(); await level(i); await pause(); if (!i) { G.show(0); fit(); } G.warm(i); if (ready) paint(0); }
  ready = keys.length; $('play').textContent = 'Play'; $('play').disabled = false; window.GhostDash = api; last = performance.now(); wake();
}
const loading = []; function level(i) { return loading[i] = loading[i] || files[`./levels/${keys[i]}.js`]().then(m => { G.prepare(i, m.default, R[i]); ready = Math.max(ready, i + 1); }); }

/* ---------- a frame ---------- */
function paint(dt, extra) {
  const x = run ? run.x : idleX, y = run ? run.y : 6.2 + (calm() ? 0 : Math.sin(clock * 1.4) * .5);
  G.frame(run, { t: calm() ? 1 : clock, dt, mood, x, y, still: calm(), blink: run && !run.steps && run.safe > 0 && state === 'play', ...extra });
  $('veil').style.opacity = veil.toFixed(3); const p = $('pop');
  if (pop && run) { const [a, b] = G.project(x, y + 1.7, 0), r = box.getBoundingClientRect(), w = p.offsetWidth; p.style.opacity = clamp(pop.left * 3, 0, 1); p.style.transform = `translate(${clamp(a * r.width - w / 2, 8, r.width - w - 8)}px,${Math.max(80, b * r.height - 16)}px)`; } else p.style.opacity = 0;
}
function frame(now) {
  raf = 0; const raw = (now - last) / 1000 || 0, dt = clamp(raw, 0, .05); last = now; clock += dt; pace(raw);
  if (state === 'play') {
    if (!(ready > run.stage)) { veil = 1; paint(dt); return wake(); }
    acc += dt; while (acc >= 1 / 120) { acc -= 1 / 120; run.step(1 / 120); if (run.over) break; } events();
    const left = T.stageSeconds - run.lt, more = run.stage < R.length - 1; veil = Math.max(more ? clamp(1 - left / .7, 0, 1) : 0, run.stage ? clamp(1 - run.lt / .9, 0, 1) : 0);   // into a cloud, and out in the next place
    if ((moodLeft -= dt) <= 0 && state === 'play') mood = 'idle'; if (pop && (pop.left -= dt) <= 0) pop = null; if (banner > 0 && (banner -= dt) <= 0) $('banner').style.opacity = 0;
  } else if (state === 'ready') { idleX += dt * 1.6; if (idleX > 110) idleX = 20; }
  else if (state === 'over') { if (run.won) { run.x += dt * 9.5; run.y += (5.5 - run.y) * dt * 2; } else run.y = Math.max(.9, run.y - dt * 3); if (clock - overAt > (run.won ? 2.3 : 1.1)) finish(); }
  paint(dt); showHud(); wake();
}
/* drops the resolution a little when a device can't keep up, and brings it back when it can */
function pace(dt) { if (!dt || dt > .2 || state !== 'play') return; if (dt > .0185) { slow++; fast = Math.max(0, fast - 2); } else { fast++; slow = Math.max(0, slow - .5); } if (slow > 45 && dpr > .75) { dpr = Math.max(.75, dpr * .84); slow = fast = 0; fit(); } }
function wake() { if (raf || document.hidden || !G || (state === 'play' && run.steps) || state === 'paused' || state === 'done' || (state === 'ready' && still)) return; raf = requestAnimationFrame(frame); }

/* ---------- score, coffee and progress ---------- */
const hud = {}, put = (id, k, v) => { if (hud[id + k] === v) return; hud[id + k] = v; if (k === 'text') $(id).textContent = v; else $(id).style[k] = v; };
function showHud() { if (!run) return; put('score', 'text', run.score.toLocaleString('en-US')); put('fuel', 'transform', `scaleX(${Math.round(run.energy) / 100})`); put('fuel', 'background', run.energy < 25 ? '#C8412F' : ''); put('place', 'text', name(run.stage)); const p = run.steps ? run.col / run.per : run.t / T.stageSeconds; document.querySelectorAll('#segs i').forEach((e, i) => { const v = `scaleX(${Math.round(clamp(p - i, 0, 1) * 100) / 100})`; if (e._v !== v) e.style.transform = e._v = v; }); }
const cap = s => s[0].toUpperCase() + s.slice(1), bare = s => cap(s.replace(/^(an?|the) /, ''));
function say(s, left) { pop = { left }; $('pop').textContent = s; }
function title() { $('banner').textContent = name(run.stage); $('banner').style.opacity = 1; banner = 2.2; }
function events() {
  run.events.splice(0).forEach(e => {
    if (e === 'hit') { mood = 'oops'; moodLeft = .8; say(bare(run.stats.lastHit), 1.1); G.shake = .5; if (!run.steps) G.splash(run.x, run.y, '#8a5a30', 16); if (!run.steps && navigator.vibrate) navigator.vibrate(25); }
    if (e === 'coffee') { mood = 'done'; moodLeft = .5; say('+ coffee', .7); if (!run.steps) G.splash(run.x, run.y, '#ffe2a8', 9); }
    if (e === 'stage') { G.show(run.stage); title(); }
    if (e === 'over') { state = 'over'; overAt = clock; pop = null; mood = run.won ? 'done' : 'sleep'; if (run.steps) finish(); }
  });
}

/* ---------- playing ---------- */
function show(id) { ['start', 'pause', 'end'].forEach(k => $(k).hidden = k !== id); $('hud').hidden = id === 'start' || id === 'end'; }
function begin() {
  if (!G || $('play').disabled) return; if (document.activeElement) document.activeElement.blur(); const steps = calm(); if (steps && ready < R.length) return;
  G.clearGrid(); run = steps ? createSteps(T, R) : createRun(T, R, Math.random, from, of); G.show(0); state = 'play'; mood = 'idle'; pop = null; acc = veil = moodLeft = 0; $('moves').hidden = !steps; show(''); title(); fit(); last = performance.now(); showHud(); wake();
  if (steps) $('straight').focus({ preventScroll: true }); else run.tap();
}
function move(d) { if (state !== 'play' || !run.steps) return; mood = 'idle'; pop = null; $('banner').style.opacity = 0; run.move(d); events(); paint(0); showHud(); }
function pause() { if (state !== 'play' || run.steps) return; state = 'paused'; show('pause'); }
function resume() { state = 'play'; show(''); last = performance.now(); acc = 0; run.tap(); wake(); }
function finish() {
  state = 'done'; const s = run.stats, key = run.steps ? 'ghost-dash-3d-best-steps' : 'ghost-dash-3d-best'; let best = 0; try { best = +localStorage.getItem(key) || 0; if (run.score > best) localStorage.setItem(key, run.score); } catch (e) {}
  $('endline').textContent = run.won ? `Boo made it to ${name(R.length - 1)}.` : `Boo ran out of coffee ${R[run.stage].at} ${name(run.stage)}.`; $('final').textContent = run.score.toLocaleString('en-US');
  $('best').textContent = run.score > best ? (best ? `That’s your best yet. It was ${best.toLocaleString('en-US')}.` : 'That’s your first score on the board.') : `Your best is ${best.toLocaleString('en-US')}.`;
  $('cups').textContent = s.coffee; $('dodged').textContent = s.dodged; $('timeName').textContent = run.steps ? 'Moves' : 'Time'; $('time').textContent = run.steps ? run.col : Math.floor(run.t / 60) + ':' + String(Math.floor(run.t % 60)).padStart(2, '0');
  const worst = Object.entries(s.hits).sort((a, b) => b[1] - a[1])[0]; $('worst').textContent = worst ? `${cap(worst[0])} spilled the most coffee.` : 'You didn’t spill a drop.'; $('share').textContent = 'Share score'; $('moves').hidden = true; $('endboo').innerHTML = flat(run.won ? 'done' : 'sleep');
  show('end'); fit(); const c = $('end'); c.classList.add('wait'); setTimeout(() => c.classList.remove('wait'), 450); $('endline').focus({ preventScroll: true });   // the wait stops a late tap hitting a button
}
function share() {
  const url = location.origin + location.pathname, b = $('share'), msg = `I scored ${run.score.toLocaleString('en-US')} in Ghost Dash. ${run.won ? `Boo made it all the way to ${name(R.length - 1)}.` : `Boo got as far as ${name(run.stage)}.`} Can you beat it?`, said = ok => { b.textContent = ok ? 'Copied' : 'Couldn’t copy'; setTimeout(() => b.textContent = 'Share score', 1800); };
  const old = () => { const t = document.createElement('textarea'); t.value = msg + ' ' + url; t.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px'; document.body.appendChild(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} t.remove(); b.focus({ preventScroll: true }); said(ok); }, copy = () => navigator.clipboard ? navigator.clipboard.writeText(msg + ' ' + url).then(() => said(true), old) : old();
  if (navigator.share && phone) navigator.share({ title: 'Ghost Dash', text: msg, url }).catch(e => { if (e.name !== 'AbortError') copy(); }); else copy();
}

/* ---------- input ---------- */
const press = () => { if (state === 'play') { if (!run.steps) run.tap(); } else if (state === 'paused') resume(); };
box.addEventListener('pointerdown', e => { if (e.button || e.target.closest('button,a')) return; if (state === 'play' || state === 'paused') { e.preventDefault(); press(); } });
box.addEventListener('contextmenu', e => { if (state === 'play') e.preventDefault(); }); document.addEventListener('touchmove', e => { if (state === 'play' && box.contains(e.target)) e.preventDefault(); }, { passive: false });
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const space = e.code === 'Space' || e.key === ' ', on = e.target.closest && e.target.closest('button,a');
  if (state === 'play' && run.steps) { const d = { ArrowUp: 1, ArrowRight: 0, ArrowDown: -1 }[e.key]; if (d !== undefined) { e.preventDefault(); move(d); } else if (space && !on) { e.preventDefault(); move(1); } return; }
  if ((e.key === 'Escape' || e.key === 'p') && (state === 'play' || state === 'paused')) return state === 'play' ? pause() : resume();
  if ((!space && e.key !== 'ArrowUp') || on) return; e.preventDefault(); if (e.repeat) return; if (state === 'ready' || (state === 'done' && !$('end').classList.contains('wait'))) begin(); else press();
});
$('play').addEventListener('click', () => { movingAnyway = false; begin(); }); $('moving').addEventListener('click', () => { movingAnyway = true; begin(); }); $('again').addEventListener('click', begin); $('share').addEventListener('click', share);
[['up', 1], ['straight', 0], ['down', -1]].forEach(([id, d]) => $(id).addEventListener('click', () => move(d)));
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); else { last = performance.now(); wake(); } }); addEventListener('blur', pause);
function fit() { if (!G) return; const r = box.getBoundingClientRect(); if (!r.width || !r.height) return; G.resize(Math.round(r.width), Math.round(r.height), dpr); if (ready) paint(0); }
function motion() { still = mq.matches; $('calm').hidden = $('moving').hidden = !still; $('how').hidden = still; if (state === 'play' && still && !run.steps && !movingAnyway) pause(); if (ready) paint(0); wake(); }
new ResizeObserver(fit).observe(box); mq.addEventListener('change', motion); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); pause(); }); cv.addEventListener('webglcontextrestored', () => location.reload());

/* for dev/shot.mjs: peek(level, seconds, seed) plays to that moment with Boo on autopilot and draws one still frame */
const api = {
  tuning: T, get run() { return run; }, get state() { return state; }, rules: R, get stage() { return G; }, get dpr() { return dpr; },
  peek(i, lt, seed = 1, free, hide) {
    state = 'done'; cancelAnimationFrame(raf); raf = 0; show(''); $('banner').style.opacity = 0; veil = 0; let s = seed * 7919 % 2147483647 || 1; run = createRun(T, R, () => (s = s * 16807 % 2147483647) / 2147483647, from, of); run.skipTo(i); G.show(i); let y = 6;
    while (run.lt < lt && !run.over) { run.energy = 100; run.safe = 9; run.step(1 / 120); const o = run.things.find(o => o.x + o.w / 2 > run.x - .5); y = lerp(y, o ? o.y : 6, .02); run.y = y; run.vy = 0; run.events.length = 0; if (run.stage !== i) break; }
    clock = 100 + lt; mood = 'idle'; for (let k = 0; k < 2; k++) paint(1 / 60, { blink: false, free, hide }); showHud(); const inf = G.R.info.render; return { x: +run.x.toFixed(1), y: +run.y.toFixed(1), things: run.things.map(o => o.id + '@' + o.x.toFixed(0)), calls: inf.calls, tris: inf.triangles, built: G.levels[i].root.userData.tris, buildMs: G.levels[i].ms };
  }
};
