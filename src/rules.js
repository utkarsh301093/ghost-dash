// Every chapter's rules, in menu order. Small, so the menu can be drawn before the game itself has arrived.
import { ORDER } from './levels/order.js';
const all = import.meta.glob('./levels/*.rules.js', { eager: true, import: 'default' });
export const RULES = ORDER.map(k => all[`./levels/${k}.rules.js`]);
