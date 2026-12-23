// Ghost Dash: the game loop, input and the cards. Rules and tuning knobs: sim.js. Drawing: stage.js. Levels: levels/.
import { TUNING, createRun, createSteps, clamp, lerp } from './sim.js';
import { ORDER } from './levels/order.js';
import { RULES } from './rules.js';
import { BURST, ARRIVE, opening } from './pad.js';
import { createStage } from './stage.js';
import { createIntro, LENGTH } from './intro.js';

const q = new URLSearchParams(location.search), T = { ...TUNING }; for (const k in T) { const v = parseFloat(q.get(k)); if (v > 0) T[k] = v; }
const $ = id => document.getElementById(id), box = $('stage'), cv = $('game'), mq = matchMedia('(prefers-reduced-motion: reduce)'), files = import.meta.glob(['./levels/*.js', '!./levels/order.js', '!./levels/*.rules.js']);
const phone = matchMedia('(pointer: coarse)').matches, quality = q.get('quality') || (phone ? 'low' : 'high'), later = ms => new Promise(r => setTimeout(r, ms));
let still = mq.matches, movingAnyway = false, G, R = [], cur = Math.max(0, ORDER.indexOf(q.get('chapter'))), run = null, state = 'loading', clock = 0, last = 0, acc = 0, idleX = 14, mood = 'idle', moodLeft = 0, pop = null, banner = 0, close = 1, overAt = 0, raf = 0, intro = null, introT = 0, skipped = false, dpr = Math.min(devicePixelRatio || 1, phone ? 1.6 : 1.5), slow = 0, fast = 0;   // ?chapter=mumbai opens on that one
const calm = () => still && !movingAnyway, name = i => R[i].name, bestKey = i => 'ghost-dash-' + ORDER[i] + (calm() ? '-steps' : ''), best = i => { try { return +localStorage.getItem(bestKey(i)) || 0; } catch (e) { return 0; } };

boot().catch(broke); function broke(e) { console.error(e); opening.stop(); $('intro').hidden = true; $('start').hidden = false; $('start').inert = false; if (intro) intro.end(); intro = null; const gl = /webgl/i.test(String(e)); if (gl) { $('start').hidden = true; $('nogl').hidden = false; } else document.querySelectorAll('.chap span').forEach(s => s.textContent = 'Something broke'); window.GhostDash = { error: String(e && e.stack || e) }; }
async function boot() {
  const fonts = document.fonts ? Promise.race([Promise.all(['400', '500', '600', '700'].map(w => document.fonts.load(w + ' 16px Outfit'))), later(2500)]).catch(() => 0) : 0;
  R = RULES; await fonts;
  G = createStage(cv, quality); motion(); await later(30); await load(cur); G.show(cur); if (q.get('slowload')) await later(q.get('slowload') * 1000); await introduce(); window.GhostDash = api;
}
/* The opening. Boo struggles while everything loads (pad.js). Loaded in time, it breaks out in 3D (intro.js); if not, a flat Boo goes on to the menu and waits there. A tap or a key skips ahead */
const introOn = () => !$('intro').hidden && !$('intro').classList.contains('gone'), nextFrame = () => new Promise(r => setTimeout(r, 16));
async function introduce() {
  if (!opening.on || skipped) { while (opening.on && opening.time() < ARRIVE - .02) await nextFrame(); return menuIn(); }
  if (opening.time() > BURST - .1) { while (opening.time() < ARRIVE - .02) await nextFrame(); return menuIn(); }
  opening.drop(); $('start').hidden = true; $('start').inert = false; fit(); intro = createIntro(G, idleX, opening.rect()); close = 1; introT = BURST; paint(0); introT = opening.time(); state = 'intro'; paint(0); $('intro').classList.add('world'); last = performance.now();
  if (q.has('introstep')) { window.introSeek = t => { if (t < BURST) { opening.seek(t); introT = t; paint(1 / 60); } else { $('pad').style.visibility = 'hidden'; introT = Math.max(introT, BURST); while (introT < t) { introT += 1 / 60; clock += 1 / 60; paint(1 / 60); } } }; return new Promise(() => 0); }   // for dev/intro.mjs
  wake(); await new Promise(r => opened = r);
}
let opened = null; function menuIn() {
  const flat = !intro && opening.on, wait = opening.on; if (intro) intro.end(); intro = null; state = 'ready'; close = 1; fit(); tiles(); $('start').hidden = false; $('start').inert = false; last = performance.now();
  if (flat) { paint(0); G.splash(idleX, 6, '#d9d4ec', 16); $('intro').classList.add('gone'); setTimeout(() => { $('intro').hidden = true; opening.stop(); }, 380); } else { $('intro').hidden = true; opening.stop(); if (wait) $('start').classList.add('in'); }
  if (wait) { $('start').classList.add('wait'); setTimeout(() => $('start').classList.remove('wait'), 350); } wake(); if (opened) { opened(); opened = null; }   // the wait stops a tap on Skip from also picking a chapter
}
function skip() { if (state === 'intro') menuIn(); else if (state === 'loading' && introOn()) { skipped = true; opening.jump(); } }
/* chapters are built the first time they're picked, so the page opens quickly and a phone only holds what gets played */
const loading = []; function load(i) { return loading[i] = loading[i] || files[`./levels/${ORDER[i]}.js`]().then(async m => { G.prepare(i, m.default, R[i]); await later(20); G.warm(i); }); }
function tiles(busy = -1) { document.querySelectorAll('.chap').forEach(b => { const i = +b.dataset.i; b.disabled = busy >= 0; b.lastChild.textContent = busy === i ? 'Loading' : `Chapter ${i + 1}` + (best(i) ? `, best ${best(i).toLocaleString('en-US')}` : ''); }); }

/* ---------- a frame ---------- */
function paint(dt, extra) {
  if (intro) { const y = 6 + Math.sin(clock * 1.3) * .28, s = intro.at(introT, y); G.frame(null, { t: clock, dt, mood: s.act.mood || 'idle', x: s.x, y, close: 1, act: s.act }); return; }
  const ahead = run && state === 'play' && !run.steps ? acc : 0, x = run ? run.x + (ahead && ahead * run.speed) : idleX, y = run ? run.y + (ahead && ahead * run.vy) : 6 + (calm() ? 0 : Math.sin(clock * 1.3) * .28);
  G.frame(run, { t: calm() ? 1 : clock, dt, mood, x, y, close, still: calm(), blink: run && !run.steps && run.sore > 0 && state === 'play', ...extra });
  const p = $('pop'); if (pop && run) { const [a, b] = G.project(x, y + 1.9, 0), r = box.getBoundingClientRect(), w = p.offsetWidth; p.style.opacity = clamp(pop.left * 3, 0, 1); p.style.transform = `translate(${clamp(a * r.width - w / 2, 8, r.width - w - 8)}px,${Math.max(80, b * r.height - 16)}px)`; } else p.style.opacity = 0;
}
function frame(now) {
  raf = 0; const raw = (now - last) / 1000 || 0, dt = clamp(raw, 0, .05); last = now; clock += dt; pace(raw); const want = state === 'play' ? 0 : 1; close = want ? Math.min(1, close + dt * 1.1) : Math.max(0, close - dt * 1.1);
  if (state === 'play') {
    acc += dt; while (acc >= 1 / 120) { acc -= 1 / 120; run.step(1 / 120); if (run.over) break; } events();
    if ((moodLeft -= dt) <= 0 && state === 'play') mood = 'idle'; if (pop && (pop.left -= dt) <= 0) pop = null; if (banner > 0 && (banner -= dt) <= 0) $('banner').style.opacity = 0;
  } else if (state === 'intro') { if (introT < BURST) { introT = opening.time(); if (introT >= BURST) { introT = BURST + dt; $('pad').style.visibility = 'hidden'; } } else introT += dt; if (introT >= LENGTH) menuIn(); }
  else if (state === 'ready') idleX += dt * .25;
  else if (state === 'over' || state === 'done') { run.x += dt * lerp(.25, run.speed, Math.exp(-2.2 * (clock - overAt))); run.y += (6 + Math.sin(clock * 1.3) * .28 - run.y) * dt * 2.5; if (state === 'over' && clock - overAt > 1.2) finish(); }
  paint(dt); showHud(); wake();
}
/* drops the resolution a little when a device can't keep up, and brings it back when it can */
function pace(dt) { if (!dt || dt > .2 || state !== 'play') return; if (dt > .0185) { slow++; fast = Math.max(0, fast - 2); } else { fast++; slow = Math.max(0, slow - .5); } if (slow > 45 && dpr > .75) { dpr = Math.max(.75, dpr * .84); slow = fast = 0; fit(); } }
function wake() { if (raf || document.hidden || !G || state === 'loading' || state === 'paused' || calm()) return; raf = requestAnimationFrame(frame); }

/* ---------- score, coffee and progress ---------- */
const hud = {}, put = (id, k, v) => { if (hud[id + k] === v) return; hud[id + k] = v; if (k === 'text') $(id).textContent = v; else $(id).style[k] = v; };
function showHud() { if (!run) return; put('score', 'text', run.score.toLocaleString('en-US')); put('fuel', 'transform', `scaleX(${Math.round(run.energy) / 100})`); put('fuel', 'background', run.energy < 25 ? '#C8412F' : ''); put('place', 'text', name(cur)); put('way', 'transform', `scaleX(${Math.round(clamp(run.steps ? run.col / run.total : run.t / run.total, 0, 1) * 200) / 200})`); }
const cap = s => s[0].toUpperCase() + s.slice(1), bare = s => cap(s.replace(/^(an?|the) /, ''));
function say(s, left, lost) { const p = $('pop'); pop = { left }; p.className = lost ? 'bad' : 'tag'; p.innerHTML = '<span><b></b><i></i></span>'; p.querySelector('b').textContent = s; p.querySelector('i').textContent = lost || ''; }
function flash() { ['ouch', 'meter'].forEach(id => { const e = $(id); e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); }); }
function title() { $('banner').textContent = name(cur); $('banner').style.opacity = 1; banner = 2.2; }
function events() {
  run.events.splice(0).forEach(e => {
    if (e === 'hit') { mood = 'oops'; moodLeft = .8; say(bare(run.stats.lastHit), 1.7, `−${T.hit} coffee`); flash(); if (!run.steps) { G.shake = .16; G.splash(run.x, run.y, '#8a5a30', 18); } if (!run.steps && navigator.vibrate) navigator.vibrate(25); }
    if (e === 'dash') { mood = 'done'; moodLeft = T.dashSeconds; say('Dash!', .9); G.splash(run.x, run.y, '#ffc65a', 16); }
    if (e === 'smash') { G.smash(run.smash, run.x, run.y); say('Smashed it!', 1); }
    if (e === 'zone') { $('banner').innerHTML = '<b></b><i></i>'; $('banner').firstChild.textContent = run.told.name; $('banner').lastChild.textContent = run.told.say; $('banner').style.opacity = 1; banner = 3.4; }
    if (e === 'coffee') { mood = 'done'; moodLeft = .5; say('+ coffee', .7); if (!run.steps) G.splash(run.x, run.y, '#ffe2a8', 9); }
    if (e === 'over') { state = 'over'; overAt = clock; pop = null; mood = run.won ? 'done' : 'sleep'; if (run.steps) { close = 1; finish(); } else { run.things.length = run.cups.length = 0; G.splash(run.x, run.y, run.won ? '#ffe2a8' : '#d9d4ec', 26); } }
  });
}

/* ---------- playing ---------- */
function show(id) { ['start', 'pause', 'end'].forEach(k => $(k).hidden = k !== id); $('hud').hidden = id === 'start' || id === 'end'; }
async function pick(i) { if (state === 'loading') return; state = 'loading'; tiles(i); await later(30); try { await load(i); } catch (e) { return broke(e); } cur = i; tiles(); begin(); }
function begin() {
  if (document.activeElement) document.activeElement.blur(); const steps = calm(); G.show(cur); G.clearGrid(); run = steps ? createSteps(T, R[cur]) : createRun(T, R[cur]); run.rules = R[cur]; state = 'play'; mood = 'idle'; pop = null; acc = moodLeft = 0; G.shake = 0; if (steps) close = 0; $('moves').hidden = !steps; show(''); title(); fit(); last = performance.now(); showHud(); wake();
  if (steps) $('straight').focus({ preventScroll: true }); else run.tap();
}
function menu() { run = null; state = 'ready'; mood = 'idle'; pop = null; idleX = 14; close = 1; $('moves').hidden = true; $('banner').style.opacity = 0; G.clearGrid(); tiles(); show('start'); fit(); last = performance.now(); wake(); document.querySelector(`#start .chap[data-i="${cur}"]`).focus({ preventScroll: true }); }
function move(d) { if (state !== 'play' || !run.steps) return; mood = 'idle'; pop = null; $('banner').style.opacity = 0; run.move(d); events(); paint(0); showHud(); }
function pause() { if (state !== 'play' || run.steps) return; state = 'paused'; show('pause'); }
function resume() { state = 'play'; show(''); last = performance.now(); acc = 0; run.tap(); wake(); }
function finish() {
  state = 'done'; const s = run.stats, was = best(cur); try { if (run.score > was) localStorage.setItem(bestKey(cur), run.score); } catch (e) {}
  $('endline').textContent = run.won ? `Boo made it through ${name(cur)}.` : `Boo ran out of coffee ${R[cur].at} ${name(cur)}.`; $('final').textContent = run.score.toLocaleString('en-US');
  $('best').textContent = run.score > was ? (was ? `That’s your best yet. It was ${was.toLocaleString('en-US')}.` : 'That’s your first score here.') : `Your best here is ${was.toLocaleString('en-US')}.`;
  $('cups').textContent = s.coffee; $('dodged').textContent = s.dodged; $('timeName').textContent = run.steps ? 'Moves' : 'Time'; $('time').textContent = run.steps ? run.col : Math.floor(run.t / 60) + ':' + String(Math.floor(run.t % 60)).padStart(2, '0');
  const worst = Object.entries(s.hits).sort((a, b) => b[1] - a[1])[0]; $('worst').textContent = worst ? `${cap(worst[0])} spilled the most coffee.` : 'You didn’t spill a drop.'; $('share').textContent = 'Share score'; $('moves').hidden = true; tiles();
  $('banner').style.opacity = 0; show('end'); fit(); const c = $('end'); c.classList.add('wait'); setTimeout(() => c.classList.remove('wait'), 450); $('endline').focus({ preventScroll: true });   // the wait stops a late tap hitting a button
}
function share() {
  const url = location.origin + location.pathname + '?chapter=' + ORDER[cur], b = $('share'), msg = `I scored ${run.score.toLocaleString('en-US')} in Ghost Dash, playing ${name(cur)}. Can you beat it?`, said = ok => { b.textContent = ok ? 'Copied' : 'Couldn’t copy'; setTimeout(() => b.textContent = 'Share score', 1800); };
  const old = () => { const t = document.createElement('textarea'); t.value = msg + ' ' + url; t.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px'; document.body.appendChild(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} t.remove(); b.focus({ preventScroll: true }); said(ok); }, copy = () => navigator.clipboard ? navigator.clipboard.writeText(msg + ' ' + url).then(() => said(true), old) : old();
  if (navigator.share && phone) navigator.share({ title: 'Ghost Dash', text: msg, url }).catch(e => { if (e.name !== 'AbortError') copy(); }); else copy();
}

/* ---------- input ---------- */
const press = () => { if (state === 'intro' || state === 'loading') return skip(); if (state === 'play') { if (!run.steps) run.tap(); } else if (state === 'paused') resume(); };
box.addEventListener('pointerdown', e => { if (e.button || e.target.closest('button,a')) return; if (state === 'play' || state === 'paused' || introOn()) { e.preventDefault(); press(); } });
box.addEventListener('contextmenu', e => { if (state === 'play') e.preventDefault(); }); document.addEventListener('touchmove', e => { if (state === 'play' && box.contains(e.target)) e.preventDefault(); }, { passive: false });
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const space = e.code === 'Space' || e.key === ' ', on = e.target.closest && e.target.closest('button,a');
  if (introOn()) { if ((space || e.key === 'Enter' || e.key === 'Escape') && !on) { e.preventDefault(); skip(); } return; }
  if (state === 'play' && run.steps) { const d = { ArrowUp: 1, ArrowRight: 0, ArrowDown: -1 }[e.key]; if (d !== undefined) { e.preventDefault(); move(d); } else if (space && !on) { e.preventDefault(); move(1); } return; }
  if ((e.key === 'Escape' || e.key === 'p') && (state === 'play' || state === 'paused')) return state === 'play' ? pause() : resume();
  if ((!space && e.key !== 'ArrowUp') || on) return; e.preventDefault(); if (e.repeat) return; if (state === 'ready') pick(cur); else if ((state === 'done' && !$('end').classList.contains('wait'))) begin(); else press();
});
document.querySelectorAll('.chapters').forEach(c => c.addEventListener('click', e => { const b = e.target.closest('.chap'); if (b) pick(+b.dataset.i); })); $('moving').addEventListener('click', () => { movingAnyway = !movingAnyway; $('moving').textContent = movingAnyway ? 'Use the still version' : 'Use the moving version'; $('calm').hidden = movingAnyway; $('how').hidden = !movingAnyway; tiles(); last = performance.now(); paint(0); wake(); });
$('stop').addEventListener('click', () => state === 'paused' ? resume() : run && run.steps ? menu() : pause()); document.querySelectorAll('[data-menu]').forEach(b => b.addEventListener('click', menu)); $('share').addEventListener('click', share); $('skip').addEventListener('click', skip);
[['up', 1], ['straight', 0], ['down', -1]].forEach(([id, d]) => $(id).addEventListener('click', () => move(d)));
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); else { last = performance.now(); wake(); } }); addEventListener('blur', pause);
function fit() { if (!G) return; const r = box.getBoundingClientRect(); if (!r.width || !r.height) return; G.resize(Math.round(r.width), Math.round(r.height), dpr); if (state !== 'loading') paint(0); }
function motion() { still = mq.matches; if (still && introOn()) skip(); $('calm').hidden = $('moving').hidden = !still; $('how').hidden = still; if (state === 'play' && still && !run.steps && !movingAnyway) pause(); if (state !== 'loading') paint(0); wake(); }
new ResizeObserver(fit).observe(box); mq.addEventListener('change', motion); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); pause(); }); cv.addEventListener('webglcontextrestored', () => location.reload());

/* for the dev/ scripts: peek(seconds, {seed, free, hide, close, mood}) plays this chapter to that moment with Boo on autopilot and draws one frame */
const api = {
  tuning: T, get run() { return run; }, get state() { return state; }, get rules() { return R; }, get stage() { return G; }, get dpr() { return dpr; }, get chapter() { return ORDER[cur]; },
  peek(at, o = {}) {
    state = 'paused'; cancelAnimationFrame(raf); raf = 0; show(''); $('banner').style.opacity = 0; let s = (o.seed || 1) * 7919 % 2147483647; run = createRun(T, R[cur], () => (s = s * 16807 % 2147483647) / 2147483647); G.show(cur); let y = 6; close = o.close || 0; mood = o.mood || 'idle';
    while (run.t < at && !run.over) { run.energy = 100; run.safe = 9; run.step(1 / 120); const t = run.things.find(o => o.x + o.w / 2 > run.x - .5); y = lerp(y, t ? t.y : 6, .02); run.y = y; run.vy = 0; run.events.length = 0; if (run.t > at - 1.3 && Math.round(run.t * 120) % 2 === 0) { clock = 100 + run.t; paint(1 / 60, { blink: false, ...o }); } }
    clock = 100 + at; if (o.dash) run.dash = run.safe = 1; paint(1 / 60, { blink: false, ...o }); showHud(); const inf = G.R.info.render; return { x: +run.x.toFixed(1), y: +run.y.toFixed(1), things: run.things.map(o => o.id + '@' + o.x.toFixed(0)), calls: inf.calls, tris: inf.triangles, built: G.levels[cur].root.userData.tris, buildMs: G.levels[cur].ms };
  }
};
