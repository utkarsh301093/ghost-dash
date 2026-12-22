// Makes the picture shown when the link is shared (public/og.jpg). The dev server must be running.
import { open } from './browser.mjs'; import fs from 'node:fs';
const p = await open({ w: 1200, h: 630, url: 'http://127.0.0.1:8951/?level=evanston' }); await p.until('window.GhostDash', 40); await p.ev(`document.head.insertAdjacentHTML('beforeend','<style>.nav,#hud,#pop,#banner{display:none!important}main{padding:0!important}#stage{border-radius:0!important;position:fixed!important;inset:0;height:630px!important}</style>')`); await p.sleep(.5); await p.ev('GhostDash.peek(0,2.4,1)');
fs.writeFileSync('public/og.jpg', Buffer.from((await p.send('Page.captureScreenshot', { format: 'jpeg', quality: 86 })).data, 'base64')); await p.close(); process.exit(0);
