// Puts Boo's QuickPad on screen straight away, then fetches the game.
import { showPad } from './pad.js';
window.introFrom = performance.now(); showPad(); requestAnimationFrame(() => setTimeout(() => import('./main.js'), 0));
