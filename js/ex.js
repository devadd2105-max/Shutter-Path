// Exercise builders shared by the course and the curriculum lessons. Types: info (teaching card), mc, tf, match, order, sim, tap, pick.
export const info = (title, text) => ({ t: 'info', title, text });
export const mc = (q, a, wrong, why) => ({ t: 'mc', q, a, wrong, why });
export const tf = (q, a, why) => ({ t: 'tf', q, a, why });
export const match = (q, pairs) => ({ t: 'match', q, pairs });
export const order = (q, items, why) => ({ t: 'order', q, items, why });
export const sim = (q, goal, why, start) => ({ t: 'sim', q, goal, why, start });
export const tap = (q, why) => ({ t: 'tap', q, why });
export const pick = (q, a, wrong, why) => ({ t: 'pick', q, a, wrong, why });
export const L = (id, title, ex) => ({ id, title, ex });
