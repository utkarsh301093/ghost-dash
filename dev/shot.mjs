// Pictures of a level, for checking it. The dev server must be running (npm run dev).
//   node dev/shot.mjs <level> <seconds,seconds,...> [--phone] [--seed 3] [--tag name] [--free "x,y,z:tx,ty,tz:fov"] [--hide]
//   node dev/shot.mjs <level> --play            a bot plays the level for real, prints the frame rate and saves four pictures
// --free puts the camera anywhere, to look closely at something. Pictures go in shots/<level>-<tag>-<n>.png
import { open } from './browser.mjs'; import fs from 'node:fs';
const a = process.argv.slice(2), key = a[0], flag = n => a.includes('--' + n), val = (n, d) => flag(n) ? a[a.indexOf('--' + n) + 1] : d, times = (a[1] && !a[1].startsWith('--') ? a[1] : '3,9,15,21,27').split(',').map(Number), phone = flag('phone'), tag = val('tag', phone ? 'phone' : 'wide'); fs.mkdirSync('shots', { recursive: true });
const p = await open({ w: phone ? 390 : 1280, h: phone ? 844 : 760, dpr: phone ? 2 : 1, touch: phone, url: `http://127.0.0.1:8951/?chapter=${key}` + (flag('play') ? '&hit=1&drain=.5' : '') });
try {
  await p.until('window.GhostDash', 90); const err = await p.ev('GhostDash.error'); if (err) throw new Error(err); console.log('gpu:', await p.ev(`(()=>{const g=GhostDash.stage.R.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'?'})()`));
  if (flag('play')) {
    await p.click(`.chap[data-i="${await p.ev('GhostDash.rules.findIndex(r=>r.key===GhostDash.chapter)')}"]`); await p.ev(`(()=>{window.__n=0;(function f(){__n++;requestAnimationFrame(f)})();window.__t=performance.now();window.__b=setInterval(()=>{const s=GhostDash.run;if(GhostDash.state!=='play')return;const o=s.things.find(o=>o.x+o.w/2>s.x-.5),c=s.cups.find(c=>c.x>s.x-.3);const y=c&&(!o||c.x<o.x-o.w/2-1.5)?c.y:o?o.y:6;if(s.y<y-.35&&s.vy<2)s.tap()},16)})()`);
    for (let i = 0; i < 4; i++) { await p.sleep(7); await p.shot(`shots/${key}-play-${i}.png`); } console.log('fps', await p.ev('Math.round(__n/((performance.now()-__t)/1000))'), 'resolution', await p.ev('GhostDash.dpr'), JSON.stringify(await p.ev('({t:GhostDash.run.t,hits:GhostDash.run.stats.hits,dodged:GhostDash.run.stats.dodged})')));
  } else for (let i = 0; i < times.length; i++) { const f = val('free'), fr = f ? JSON.stringify(f.split(':').map((s, k) => k === 2 ? +s : s.split(',').map(Number))) : 'undefined'; console.log(times[i] + 's', JSON.stringify(await p.ev(`GhostDash.peek(${times[i]},{seed:${val('seed', 1)},free:${fr},hide:${flag('hide')},close:${flag('close') ? 1 : 0},mood:'${val('mood', 'idle')}'})`))); const n = `shots/${key}-${tag}-${i}.png`; await p.shot(n); console.log('  ' + n); }
} catch (e) { console.log('ERROR', e.message); }
if (p.errors.length) console.log('page errors:', [...new Set(p.errors)].slice(0, 6).join('\n')); await p.close(); process.exit(0);
