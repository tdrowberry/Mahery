// A sheet of figures to look at while drawing them: FILM=figs WHO=mahery-wolf[:pose],... node render.cjs; one name without a pose shows all its drawings.
import { drawn, namesOf } from './all.js';
export const LENGTH = 1;
export const paint = (c, t) => {
  const { width: W, height: H } = c.canvas; c.fillStyle = '#a9bd8c'; c.fillRect(0, 0, W, H); let L = (window.WHO || 'mahery-wolf').split(','); L = L.flatMap((s) => s.includes(':') ? [s] : namesOf(s).map((n) => `${s}:${n}`));
  const four = !/mahery|enemy|Chief/.test(L[0]), rows = L.length > 20 ? (four ? 4 : 5) : L.length > 5 ? Math.ceil(L.length / (four ? 4 : 9)) : 1, n = Math.ceil(L.length / rows), k = Math.min(H / rows / (four ? 1100 : 1230), W / n / (four ? 1250 : 680));
  L.forEach((s, i) => { const [w, p] = s.split(':'); c.save(); c.translate(W * ((i % n) + .47) / n, H * (Math.floor(i / n) + 1) / rows - 12); c.scale(k, k); drawn(c, w, p, t); c.restore(); });
};
