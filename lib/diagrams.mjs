// Hand-drawn engineering line diagrams (SVG) that "draw themselves" when shown.
// Every shape uses pathLength="1" so CSS can animate stroke-dashoffset from 1 to 0.
const d = (i, el) => el.replace('<', `<`).replace(/\/?>$/, m => ` pathLength="1" class="dr" style="--i:${i}"${m}`);
const L = (i, x1, y1, x2, y2) => d(i, `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`);
const R = (i, x, y, w, h, rx = 0) => d(i, `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/>`);
const C = (i, cx, cy, r) => d(i, `<circle cx="${cx}" cy="${cy}" r="${r}"/>`);
const P = (i, path) => d(i, `<path d="${path}"/>`);
const hatch = (x1, x2, y, up = true) => { let s = ''; for (let x = x1; x < x2; x += 18) s += `<line class="ht" x1="${x}" y1="${y}" x2="${x + 12}" y2="${up ? y - 12 : y + 12}"/>`; return s; };
// label: point (px,py) → text at (tx,ty); href to product
const lab = (n, px, py, tx, ty, text, href) => `<a href="${href}" rel="noopener" class="lb" style="--n:${n}"><line x1="${px}" y1="${py}" x2="${tx}" y2="${ty}"/><circle cx="${px}" cy="${py}" r="4"/><text x="${tx + (tx >= px ? 6 : -6)}" y="${ty + 4}" text-anchor="${tx >= px ? 'start' : 'end'}">${text}</text></a>`;

const SHAPES = {
  tray: (u) => `
    ${L(0, 20, 40, 620, 40)}${hatch(20, 620, 40)}
    ${R(1, 148, 40, 24, 16)}${R(1, 468, 40, 24, 16)}
    ${L(2, 160, 56, 160, 318)}${L(2, 480, 56, 480, 318)}
    ${R(3, 120, 296, 400, 20, 2)}${L(3, 140, 306, 500, 306)}
    ${R(4, 152, 316, 16, 8)}${R(4, 472, 316, 16, 8)}
    ${P(5, 'M190 230 V294 H450 V230')}${L(5, 190, 230, 200, 230)}${L(5, 440, 230, 450, 230)}
    ${C(6, 225, 278, 13)}${C(6, 255, 280, 11)}${C(6, 284, 278, 13)}${C(6, 314, 280, 11)}${C(6, 344, 278, 13)}${C(6, 374, 280, 11)}${C(6, 404, 278, 13)}
    ${lab(1, 172, 50, 250, 92, 'Beam clamp hanger', u['beam-clamp-hanger'])}
    ${lab(2, 480, 170, 560, 150, 'Threaded rod', u['threaded-rod'])}
    ${lab(3, 330, 316, 330, 380, 'Strut channel trapeze', u['uni-strut-channel'])}
    ${lab(4, 160, 320, 70, 360, 'Spring nut & bolt', u['spring-nuts-channel-nuts'])}
    ${lab(5, 450, 250, 545, 228, 'Ladder cable tray', u['ladder-tray'])}`,
  pipe: (u) => `
    ${L(0, 20, 40, 620, 40)}${hatch(20, 620, 40)}
    ${R(1, 178, 40, 24, 14)}${L(2, 190, 54, 190, 176)}
    ${C(3, 190, 230, 54)}${C(3, 190, 230, 46)}${R(3, 180, 170, 20, 12)}
    ${L(4, 360, 40, 360, 330)}${L(4, 600, 40, 600, 330)}
    ${R(5, 340, 330, 280, 20, 2)}
    ${C(6, 420, 300, 28)}${P(6, 'M386 330 V300 A34 34 0 0 1 454 300 V330')}
    ${C(7, 535, 296, 32)}${P(7, 'M497 330 V296 A38 38 0 0 1 573 296 V330')}
    ${lab(1, 202, 48, 270, 86, 'Channel beam clamp', u['channel-beam-clamp'])}
    ${lab(2, 190, 120, 105, 120, 'Threaded rod', u['threaded-rod'])}
    ${lab(3, 236, 230, 300, 230, 'Rubber-lined split clamp', u['split-clamp'])}
    ${lab(4, 480, 350, 480, 392, 'Strut channel trapeze', u['uni-strut-channel'])}
    ${lab(5, 570, 270, 600, 210, 'U-strap', u['u-strap'])}`,
  duct: (u) => `
    ${L(0, 20, 40, 620, 40)}${hatch(20, 620, 40)}
    ${R(1, 128, 40, 24, 14)}${R(1, 488, 40, 24, 14)}
    ${L(2, 140, 54, 140, 322)}${L(2, 500, 54, 500, 322)}
    ${R(3, 110, 304, 420, 20, 2)}${R(4, 132, 324, 16, 8)}${R(4, 492, 324, 16, 8)}
    ${R(5, 170, 160, 300, 142)}${L(5, 170, 160, 470, 302)}${L(5, 470, 160, 170, 302)}
    ${lab(1, 152, 48, 230, 90, 'Purlin / beam clamp', u['purlin-clamp'])}
    ${lab(2, 500, 110, 570, 110, 'Threaded rod', u['threaded-rod'])}
    ${lab(3, 320, 324, 320, 384, 'Strut channel trapeze', u['uni-strut-channel'])}
    ${lab(4, 500, 328, 580, 360, 'Nut & washer', u['fasteners'])}
    ${lab(5, 400, 200, 560, 200, 'Rectangular duct', u['l-cleat'])}`,
  sprinkler: (u) => `
    ${L(0, 20, 40, 620, 40)}${hatch(20, 620, 40)}
    ${R(1, 168, 40, 24, 14)}${R(1, 448, 40, 24, 14)}
    ${L(2, 180, 54, 180, 196)}${L(2, 460, 54, 460, 196)}
    ${R(3, 40, 210, 560, 34, 4)}
    ${P(4, 'M180 196 L160 214 A30 30 0 1 0 200 214 Z')}${P(4, 'M460 196 L440 214 A30 30 0 1 0 480 214 Z')}
    ${R(5, 312, 244, 16, 60)}${P(6, 'M300 312 H340 M320 304 V320 M296 326 Q320 316 344 326')}
    ${lab(1, 192, 48, 260, 92, 'Beam clamp hanger', u['beam-clamp-hanger'])}
    ${lab(2, 460, 120, 540, 110, 'Threaded rod', u['threaded-rod'])}
    ${lab(3, 200, 248, 140, 330, 'Sprinkler clamp', u['sprinkler-clamp'])}
    ${lab(4, 540, 227, 575, 290, 'Sprinkler line', u['riser-clamp'])}
    ${lab(5, 330, 318, 420, 360, 'Sprinkler head drop', u['split-clamp'])}`,
  riser: (u) => `
    ${L(0, 80, 20, 80, 400)}
    ${(() => { let s = ''; for (let y = 30; y < 400; y += 18) s += `<line class="ht" x1="80" y1="${y}" x2="68" y2="${y + 12}"/>`; return s; })()}
    ${R(1, 80, 206, 540, 22)}${(() => { let s = ''; for (let x = 96; x < 620; x += 18) s += `<line class="ht" x1="${x}" y1="228" x2="${x + 10}" y2="206"/>`; return s; })()}
    ${L(2, 250, 20, 250, 400)}${L(2, 274, 20, 274, 400)}${L(2, 380, 20, 380, 400)}${L(2, 410, 20, 410, 400)}
    ${P(3, 'M80 96 H460 V120 H80')}${P(3, 'M80 316 H460 V340 H80')}
    ${R(4, 230, 194, 64, 12, 3)}${R(4, 360, 194, 70, 12, 3)}
    ${P(5, 'M240 96 V80 A22 22 0 0 1 284 80 V96')}${P(5, 'M370 96 V78 A25 25 0 0 1 420 78 V96')}
    ${lab(1, 460, 108, 520, 70, 'Vertical wall bracket', u['vertical-wall-bracket'])}
    ${lab(2, 430, 200, 520, 170, 'Riser clamp', u['riser-clamp'])}
    ${lab(3, 284, 84, 330, 50, 'U-bolt', u['u-bolt'])}
    ${lab(4, 560, 217, 560, 262, 'Floor slab', u['base-plate-uni-strut'])}
    ${lab(5, 460, 328, 520, 380, 'Strut channel frame', u['uni-strut-channel'])}`,
  solar: (u) => `
    ${L(0, 20, 372, 620, 372)}${hatch(20, 620, 372, false)}
    ${R(1, 162, 362, 40, 10)}${R(1, 442, 362, 40, 10)}
    ${L(2, 182, 362, 182, 268)}${L(2, 462, 362, 462, 180)}
    ${L(3, 182, 330, 462, 232)}
    ${P(4, 'M120 286 L540 150 L548 164 L128 300 Z')}
    ${P(5, 'M128 276 L536 144 L546 120 L138 252 Z')}${L(5, 230, 244, 238, 220)}${L(5, 335, 210, 343, 186)}${L(5, 440, 176, 448, 152)}
    ${lab(1, 182, 366, 100, 330, 'Strut post base', u['base-plate-uni-strut'])}
    ${lab(2, 462, 260, 560, 280, 'Rear leg', u['solar-tilt-mount'])}
    ${lab(3, 330, 238, 300, 330, 'Bracing', u['uni-strut-channel'])}
    ${lab(4, 420, 190, 560, 210, 'Rail & tilt bracket', u['solar-ground-mount'])}
    ${lab(5, 340, 196, 300, 120, 'Mid & end clamps', u['solar-clamps'])}`
};

export function diagram(type, urls, title) {
  const id = 'wm-' + type;
  const wm = `<defs><pattern id="${id}" width="200" height="90" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)"><text x="0" y="50" class="wm-t">FIXOTECH</text></pattern></defs><rect class="wm-r" x="0" y="0" width="700" height="420" fill="url(#${id})"/><text class="wm-c" x="692" y="412" text-anchor="end">© Fixotech Engineering Systems</text>`;
  return `<svg class="dg" viewBox="0 0 700 420" role="img" aria-label="${title}">${wm}<g class="dg-lines">${SHAPES[type](new Proxy(urls, { get: (o, k) => o[k] || 'https://www.fixotechcabletrays.in/all-products/1' }))}</g></svg>`;
}
