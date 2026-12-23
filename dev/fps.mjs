// Frame rate in the last stretch of every chapter, where there is most to draw. Run it alone. node dev/fps.mjs [start second] [--phone]
import { open } from './browser.mjs'; import { ORDER } from '../src/levels/order.js';
const phone = process.argv.includes('--phone'), from = +process.argv.find(a => /^\d+$/.test(a)) || 42;
for (const k of ORDER) { const p = await open({ w: phone ? 390 : 1440, h: phone ? 844 : 860, dpr: phone ? 3 : 2, touch: phone, url: `http://127.0.0.1:8951/?intro=0&hit=.1&drain=.1&chapter=${k}` }), i = ORDER.indexOf(k);
  await p.until('window.GhostDash', 60); await p.until(`document.querySelector('.chap[data-i="${i}"]').disabled===false`, 40); await p.click(`.chap[data-i="${i}"]`); await p.until("GhostDash.state==='play'", 20);
  await p.ev(`(()=>{const s=GhostDash.run;while(s.t<${from}){s.safe=9;s.energy=100;s.y=6;s.vy=0;s.step(1/60);s.events.length=0}s.safe=0;window.__f=[];let l=0;(function f(n){if(l)__f.push(n-l);l=n;requestAnimationFrame(f)})();setInterval(()=>{const o=s.things.find(o=>o.x+o.w/2>s.x-.5);if(GhostDash.state==='play'&&s.wants(o?o.y:6))s.tap()},16)})()`); await p.sleep(8);
  const f = (await p.ev('__f')).slice(20).sort((a, b) => a - b); console.log(k.padEnd(13), 'fps', Math.round(1000 * f.length / f.reduce((a, b) => a + b)), '| 99% of frames under', f[Math.floor(f.length * .99)].toFixed(0), 'ms | resolution', await p.ev('GhostDash.dpr'), p.errors.slice(0, 2).join()); await p.close(); }
process.exit(0);
