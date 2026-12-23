// First thing on the page: the menu's cards and Boo already trying to get out. The game loads behind it.
import { ORDER } from './levels/order.js';
import { RULES } from './rules.js';
import { showPad, opening } from './pad.js';
document.querySelectorAll('.chapters').forEach(c => c.innerHTML = ORDER.map((k, i) => `<button class="chap" type="button" data-i="${i}" disabled><img src="chapters/${k}.jpg" alt="" width="640" height="360"><b>${RULES[i].name}</b><span>Loading</span></button>`).join(''));
showPad(); if (!matchMedia('(prefers-reduced-motion: reduce)').matches && new URLSearchParams(location.search).get('intro') !== '0') opening.play();
requestAnimationFrame(() => setTimeout(() => import('./main.js'), 0));
