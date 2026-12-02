'use strict';
/* ==========================================================
   Gjeneruesi i planeve të banesave (SVG) dhe ilustrimi
   i ndërtesës për kartelat e komplekseve.
   Njësia e koordinatave: metër.
   ========================================================== */

const Plans = (() => {
  // r: [x, y, gjerësia, gjatësia]; doors: w = muri (n/s/e/w), at = pozita 0..1
  const T = {
    'garsoniere': {
      label: 'Garsonierë', rooms: [
        { t: 'ballkon', n: 'Ballkoni', r: [0, 0, 6.4, 1.4] },
        { t: 'ndenje', n: 'Dhoma e ditës', r: [0, 1.4, 6.4, 4.2] },
        { t: 'kuzhina', n: 'Kuzhina', r: [0, 5.6, 2.6, 2.6], d: [{ w: 'n', at: .5, open: 1, len: 1.6 }] },
        { t: 'hyrja', n: 'Hyrja', r: [2.6, 5.6, 1.6, 2.6], d: [{ w: 'n', at: .5, open: 1, len: 1.2 }, { w: 's', at: .5, entry: 1 }] },
        { t: 'banjo', n: 'Banjo', r: [4.2, 5.6, 2.2, 2.6], d: [{ w: 'w', at: .32 }] }
      ]
    },
    '1+1': {
      label: '1+1', rooms: [
        { t: 'ballkon', n: 'Ballkoni', r: [0, 0, 5, 1.4] },
        { t: 'ndenje', n: 'Dhoma e ndenjes', r: [0, 1.4, 5, 4.4], d: [{ w: 's', at: .7, open: 1, len: 1.4 }] },
        { t: 'gjumi', n: 'Dhoma e gjumit', r: [5, 1.4, 3.4, 4.4], d: [{ w: 's', at: .3 }] },
        { t: 'kuzhina', n: 'Kuzhina', r: [0, 5.8, 2.6, 3.7], d: [{ w: 'e', at: .17 }] },
        { t: 'korridor', n: 'Korridori', r: [2.6, 5.8, 5.8, 1.2] },
        { t: 'hyrja', n: '', r: [2.6, 7, 1.6, 2.5], d: [{ w: 'n', at: .5, open: 1, len: 1.2 }, { w: 's', at: .5, entry: 1 }] },
        { t: 'banjo', n: 'Banjo', r: [4.2, 7, 2.4, 2.5], d: [{ w: 'n', at: .5 }] },
        { t: 'depo', n: 'Depo', r: [6.6, 7, 1.8, 2.5], d: [{ w: 'n', at: .5, len: .7 }] }
      ]
    },
    '2+1': {
      label: '2+1', rooms: [
        { t: 'ballkon', n: 'Ballkoni', r: [0, 0, 6.2, 1.5] },
        { t: 'ndenje', n: 'Dhoma e ndenjes', r: [0, 1.5, 6.2, 4.2], d: [{ w: 's', at: .72, open: 1, len: 1.5 }] },
        { t: 'gjumi', n: 'Dhoma e gjumit 1', r: [6.2, 1.5, 4.6, 4.2], d: [{ w: 's', at: .25 }] },
        { t: 'kuzhina', n: 'Kuzhina', r: [0, 5.7, 2.8, 4.4], d: [{ w: 'e', at: .15 }] },
        { t: 'korridor', n: 'Korridori', r: [2.8, 5.7, 8, 1.3] },
        { t: 'hyrja', n: '', r: [2.8, 7, 1.6, 3.1], d: [{ w: 'n', at: .5, open: 1, len: 1.2 }, { w: 's', at: .5, entry: 1 }] },
        { t: 'banjo', n: 'Banjo', r: [4.4, 7, 2.4, 3.1], d: [{ w: 'n', at: .5 }] },
        { t: 'gjumi', n: 'Dhoma e gjumit 2', r: [6.8, 7, 4, 3.1], d: [{ w: 'n', at: .25 }] }
      ]
    },
    '3+1': {
      label: '3+1', rooms: [
        { t: 'ballkon', n: 'Ballkoni', r: [0, 0, 9.5, 1.4] },
        { t: 'ndenje', n: 'Dhoma e ndenjes', r: [0, 1.4, 6.4, 4.5], d: [{ w: 's', at: .72, open: 1, len: 1.5 }] },
        { t: 'gjumi', n: 'Dhoma e gjumit 1', r: [6.4, 1.4, 3.1, 4.5], d: [{ w: 's', at: .5 }] },
        { t: 'gjumi', n: 'Dhoma e gjumit 2', r: [9.5, 1.4, 3.1, 4.5], d: [{ w: 's', at: .5 }] },
        { t: 'kuzhina', n: 'Kuzhina', r: [0, 5.9, 2.8, 4.6], d: [{ w: 'e', at: .14 }] },
        { t: 'korridor', n: 'Korridori', r: [2.8, 5.9, 9.8, 1.3] },
        { t: 'hyrja', n: '', r: [2.8, 7.2, 1.6, 3.3], d: [{ w: 'n', at: .5, open: 1, len: 1.2 }, { w: 's', at: .5, entry: 1 }] },
        { t: 'banjo', n: 'Banjo', r: [4.4, 7.2, 2.4, 3.3], d: [{ w: 'n', at: .5 }] },
        { t: 'wc', n: 'WC', r: [6.8, 7.2, 1.4, 3.3], d: [{ w: 'n', at: .5, len: .7 }] },
        { t: 'gjumi', n: 'Dhoma e gjumit 3', r: [8.2, 7.2, 4.4, 3.3], d: [{ w: 'n', at: .25 }] }
      ]
    },
    'dyqan': {
      label: 'Dyqan', rooms: [
        { t: 'shitja', n: 'Hapësira e shitjes', r: [0, 0, 10, 6.4], d: [{ w: 'n', at: .5, entry: 1, len: 1.8, double: 1 }] },
        { t: 'depo', n: 'Depo', r: [0, 6.4, 4, 2], d: [{ w: 'n', at: .75 }] },
        { t: 'wc', n: 'WC', r: [4, 6.4, 2, 2], d: [{ w: 'n', at: .5, len: .7 }] },
        { t: 'zyra', n: 'Zyra', r: [6, 6.4, 4, 2], d: [{ w: 'n', at: .25 }] }
      ]
    }
  };

  const THEMES = {
    light: {
      id: 'l', bg: '#FFFFFF', wall: '#2A3038', text: '#1F2933', sub: '#4A5563', dim: '#6B7480', ffill: '#FFFFFF', fstroke: '#7C8590',
      glass: '#5B8DB8', wingap: '#FFFFFF', accent: '#C0392B', halo: 'rgba(255,255,255,.75)', tb: '#FFFFFF', plant: '#B9C9A8',
      solid: { ndenje: '#EFE5D3', gjumi: '#EFE5D3', zyra: '#EFE5D3', kuzhina: '#DFE8EC', banjo: '#DFE8EC', wc: '#DFE8EC', korridor: '#ECEAE5', hyrja: '#ECEAE5', depo: '#E6E4DF', ballkon: '#E3E7DD', shitja: '#EEF1F3' },
      pat: { wood: ['#EFE5D3', '#E2D5BE'], tile: ['#DFE8EC', '#C9D6DC'], deck: ['#E3E7DD', '#D0D6C8'] }
    },
    dark: {
      id: 'd', bg: '#0E1726', wall: '#D3DEEB', text: '#EEF3F9', sub: '#93A3B8', dim: '#6E8099', ffill: '#1A2436', fstroke: '#56698A',
      glass: '#7FB6E6', wingap: '#0E1726', accent: '#E2C08D', halo: 'rgba(14,23,38,.85)', tb: '#121D30', plant: '#3E6B57',
      solid: { ndenje: '#1E2432', gjumi: '#1E2432', zyra: '#1E2432', kuzhina: '#14243A', banjo: '#14243A', wc: '#14243A', korridor: '#172030', hyrja: '#172030', depo: '#161F2E', ballkon: '#15262A', shitja: '#162133' },
      pat: { wood: ['#1E2432', '#252C3B'], tile: ['#14243A', '#1A2D45'], deck: ['#15262A', '#1C3134'] }
    }
  };
  let th = THEMES.light;
  const WOOD = new Set(['ndenje', 'gjumi', 'zyra']), TILE = new Set(['kuzhina', 'banjo', 'wc']);
  const fillOf = t => WOOD.has(t) ? `url(#pl-wood-${th.id})` : TILE.has(t) ? `url(#pl-tile-${th.id})` : t === 'ballkon' ? `url(#pl-deck-${th.id})` : th.solid[t] || th.bg;
  const NO_WINDOW = new Set(['banjo', 'wc', 'korridor', 'hyrja', 'depo', 'ballkon']);
  const IN = 0.12, EX = 0.3;
  const f2 = n => Math.round(n * 1000) / 1000;

  const TEMPLATES = Object.keys(T).map(k => ({ key: k, label: T[k].label }));

  function layout(key, area, mirror) {
    const tpl = T[key] || T['2+1'];
    const base = tpl.rooms.reduce((s, r) => s + r.r[2] * r.r[3], 0);
    const k = Math.sqrt((area || base) / base);
    const W = Math.max(...tpl.rooms.map(r => r.r[0] + r.r[2])) * k;
    const rooms = tpl.rooms.map(r => {
      let [x, y, w, h] = r.r.map(v => v * k);
      if (mirror) x = W - x - w;
      const doors = (r.d || []).map(d => {
        let wall = d.w, at = d.at;
        if (mirror) {
          if (wall === 'e') wall = 'w'; else if (wall === 'w') wall = 'e';
          else at = 1 - at;
        }
        return { ...d, w: wall, at };
      });
      return { t: r.t, n: r.n, x, y, w, h, doors };
    });
    const body = rooms.filter(r => r.t !== 'ballkon');
    const top = Math.min(...body.map(r => r.y));
    const bottom = Math.max(...body.map(r => r.y + r.h));
    return { rooms, W, top, bottom, H: bottom, k };
  }

  // segmenti i murit + normalja nga brenda
  function wallSeg(r, w) {
    if (w === 'n') return { a: [r.x, r.y], b: [r.x + r.w, r.y], nrm: [0, 1], L: r.w };
    if (w === 's') return { a: [r.x, r.y + r.h], b: [r.x + r.w, r.y + r.h], nrm: [0, -1], L: r.w };
    if (w === 'w') return { a: [r.x, r.y], b: [r.x, r.y + r.h], nrm: [1, 0], L: r.h };
    return { a: [r.x + r.w, r.y], b: [r.x + r.w, r.y + r.h], nrm: [-1, 0], L: r.h };
  }
  const lerp = (s, t) => [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t];

  function gapRect(p0, p1, thick, fill) {
    const x = Math.min(p0[0], p1[0]), y = Math.min(p0[1], p1[1]);
    const horiz = Math.abs(p0[1] - p1[1]) < 1e-6;
    const w = horiz ? Math.abs(p1[0] - p0[0]) : thick, h = horiz ? thick : Math.abs(p1[1] - p0[1]);
    return `<rect x="${f2(horiz ? x : x - thick / 2)}" y="${f2(horiz ? y - thick / 2 : y)}" width="${f2(w)}" height="${f2(h)}" fill="${fill}"/>`;
  }

  function doorSvg(r, d) {
    const s = wallSeg(r, d.w);
    const len = Math.min(d.len || 0.85, s.L - 0.2);
    const c = d.at, half = len / s.L / 2;
    const p0 = lerp(s, c - half), p1 = lerp(s, c + half);
    let out = gapRect(p0, p1, EX + 0.08, th.solid[r.t] || th.bg);
    if (d.open) return out;
    const leaf = (hinge, end, L2) => {
      const le = [hinge[0] + s.nrm[0] * L2, hinge[1] + s.nrm[1] * L2];
      const ax = le[0] - hinge[0], ay = le[1] - hinge[1], bx = end[0] - hinge[0], by = end[1] - hinge[1];
      const sweep = (ax * by - ay * bx) > 0 ? 1 : 0;
      return `<line x1="${f2(hinge[0])}" y1="${f2(hinge[1])}" x2="${f2(le[0])}" y2="${f2(le[1])}" stroke="${th.wall}" stroke-width="${d.entry ? .07 : .045}"/>` +
        `<path d="M${f2(le[0])} ${f2(le[1])} A${f2(L2)} ${f2(L2)} 0 0 ${sweep} ${f2(end[0])} ${f2(end[1])}" fill="none" stroke="${th.wall}" stroke-width=".025" stroke-dasharray=".08 .05"/>`;
    };
    if (d.double) {
      const mid = lerp(s, c);
      out += leaf(p0, mid, len / 2) + leaf(p1, mid, len / 2);
    } else out += leaf(p0, p1, len);
    return out;
  }

  function windowSvg(p0, p1) {
    const horiz = Math.abs(p0[1] - p1[1]) < 1e-6;
    let out = gapRect(p0, p1, EX + 0.02, th.wingap);
    const o = [-0.1, 0, 0.1];
    o.forEach((off, i) => {
      const a = horiz ? [p0[0], p0[1] + off] : [p0[0] + off, p0[1]];
      const b = horiz ? [p1[0], p1[1] + off] : [p1[0] + off, p1[1]];
      out += `<line x1="${f2(a[0])}" y1="${f2(a[1])}" x2="${f2(b[0])}" y2="${f2(b[1])}" stroke="${i === 1 ? th.glass : th.wall}" stroke-width="${i === 1 ? .03 : .025}"/>`;
    });
    return out;
  }

  function windowsFor(r, L) {
    if (NO_WINDOW.has(r.t)) return '';
    const eps = 1e-4; let out = '';
    const walls = [];
    if (Math.abs(r.y - L.top) < eps) walls.push('n');
    if (Math.abs(r.x) < eps) walls.push('w');
    if (Math.abs(r.x + r.w - L.W) < eps) walls.push('e');
    walls.forEach(w => {
      const s = wallSeg(r, w);
      // intervalet e lira (pa dyer)
      const blocked = r.doors.filter(d => d.w === w).map(d => { const h = (d.len || .85) / s.L / 2; return [d.at - h - .03, d.at + h + .03]; });
      let free = [[0.06, 0.94]];
      blocked.forEach(([b0, b1]) => {
        free = free.flatMap(([f0, f1]) => {
          if (b1 <= f0 || b0 >= f1) return [[f0, f1]];
          const res = []; if (b0 > f0) res.push([f0, b0]); if (b1 < f1) res.push([b1, f1]); return res;
        });
      });
      free.forEach(([f0, f1]) => {
        const segL = (f1 - f0) * s.L;
        if (segL < 1.1) return;
        const wl = r.t === 'shitja' ? segL * 0.86 : Math.min(segL * 0.6, w === 'n' && r.t === 'ndenje' ? 3.2 : 1.8);
        const c = (f0 + f1) / 2, h = wl / s.L / 2;
        out += windowSvg(lerp(s, c - h), lerp(s, c + h));
      });
    });
    return out;
  }

  /* ---- mobilieri i thjeshtë ---- */
  function furniture(r) {
    const st = `fill="${th.ffill}" stroke="${th.fstroke}" stroke-width=".025"`;
    const R = (x, y, w, h, extra = '') => `<rect x="${f2(x)}" y="${f2(y)}" width="${f2(w)}" height="${f2(h)}" rx=".06" ${st} ${extra}/>`;
    const C = (cx, cy, rr) => `<circle cx="${f2(cx)}" cy="${f2(cy)}" r="${f2(rr)}" ${st}/>`;
    const { x, y, w, h } = r;
    const doorWall = (r.doors.find(d => !d.open && !d.entry) || r.doors[0] || {}).w;
    let o = '';
    switch (r.t) {
      case 'ndenje': {
        if (w < 3.5) break;
        // divani në formë L afër murit majtas
        const sx = x + 0.25, sy = y + h * 0.28;
        o += R(sx, sy, 0.85, Math.min(2.4, h * 0.5)) + R(sx, sy + Math.min(2.4, h * 0.5) - 0.85, 1.9, 0.85);
        o += R(sx + 1.25, sy + 0.25, 0.9, 0.6);
        // tavolina e ngrënies
        const cx = x + w * 0.74, cy = y + h * 0.7;
        o += R(cx - 0.75, cy - 0.45, 1.5, 0.9);
        [[-0.45, -0.75], [0.25, -0.75], [-0.45, 0.48], [0.25, 0.48]].forEach(([dx, dy]) => o += R(cx + dx, cy + dy, 0.42, 0.28));
        break;
      }
      case 'gjumi': {
        const bw = Math.min(1.6, w - 1.3), bl = 2.0;
        if (bw < 0.9) break;
        const headTop = doorWall !== 'n';
        const bx = x + (w - bw) / 2;
        const by = headTop ? y + 0.2 : y + h - 0.2 - bl;
        o += R(bx, by, bw, bl);
        const py = headTop ? by + 0.12 : by + bl - 0.42;
        o += R(bx + 0.1, py, bw / 2 - 0.15, 0.3) + R(bx + bw / 2 + 0.05, py, bw / 2 - 0.15, 0.3);
        o += `<line x1="${f2(bx)}" y1="${f2(headTop ? by + 0.6 : by + bl - 0.6)}" x2="${f2(bx + bw)}" y2="${f2(headTop ? by + 0.6 : by + bl - 0.6)}" stroke="${th.fstroke}" stroke-width=".02"/>`;
        const ny = headTop ? by : by + bl - 0.45;
        if (w > bw + 1.2) o += R(bx - 0.5, ny, 0.42, 0.42) + R(bx + bw + 0.08, ny, 0.42, 0.42);
        if (h > 3.6) {
          const wy = headTop ? y + h - 0.65 : y + 0.05;
          o += R(x + 0.15, wy, Math.min(2.2, w - 1.4), 0.6, 'stroke-dasharray=".06 .04"');
        }
        break;
      }
      case 'kuzhina': {
        const cl = Math.min(h - 0.6, 3.4);
        o += R(x + 0.06, y + 0.3, 0.62, cl);
        o += C(x + 0.37, y + 0.8, 0.18);
        [[0, 0], [0.26, 0], [0, 0.26], [0.26, 0.26]].forEach(([dx, dy]) => o += C(x + 0.24 + dx, y + 0.3 + cl - 0.75 + dy, 0.09));
        break;
      }
      case 'banjo': {
        o += R(x + 0.08, y + h - 1.78, 0.75, 1.7);
        o += `<ellipse cx="${f2(x + w - 0.45)}" cy="${f2(y + h - 0.45)}" rx=".2" ry=".28" fill="${th.ffill}" stroke="${th.fstroke}" stroke-width=".025"/>`;
        o += R(x + w - 0.6, y + h * 0.35, 0.5, 0.45);
        break;
      }
      case 'wc': {
        o += `<ellipse cx="${f2(x + w / 2)}" cy="${f2(y + h - 0.45)}" rx=".2" ry=".28" fill="${th.ffill}" stroke="${th.fstroke}" stroke-width=".025"/>`;
        o += R(x + w / 2 - 0.22, y + h * 0.4, 0.44, 0.34);
        break;
      }
      case 'shitja': {
        for (let i = 0; i < 3; i++) o += R(x + 0.12, y + 1 + i * 1.4, 0.5, 1.1);
        for (let i = 0; i < 3; i++) o += R(x + w - 0.62, y + 1 + i * 1.4, 0.5, 1.1);
        o += R(x + w * 0.35, y + h * 0.45, w * 0.3, 0.6) + R(x + w * 0.35, y + h * 0.45 + 1.1, w * 0.3, 0.6);
        break;
      }
      case 'depo': {
        o += R(x + 0.1, y + h - 0.55, w - 0.2, 0.45) ;
        break;
      }
      case 'zyra': {
        o += R(x + w - 1.6, y + h - 0.85, 1.4, 0.7) + C(x + w - 0.9, y + h - 1.15, 0.22);
        break;
      }
      case 'ballkon': {
        o += C(x + w - 1.0, y + h / 2, 0.32) + C(x + w - 1.6, y + h / 2, 0.18) + C(x + w - 0.4, y + h / 2, 0.18);
        o += `<circle cx="${f2(x + 0.5)}" cy="${f2(y + h / 2)}" r=".22" fill="${th.plant}" stroke="${th.fstroke}" stroke-width=".02"/>`;
        break;
      }
    }
    return o;
  }

  const defs = () => { const p = th.pat, i = th.id; return `<defs>
    <pattern id="pl-wood-${i}" width=".9" height=".18" patternUnits="userSpaceOnUse"><rect width=".9" height=".18" fill="${p.wood[0]}"/><path d="M0 .18H.9M.45 0V.18" stroke="${p.wood[1]}" stroke-width=".012"/></pattern>
    <pattern id="pl-tile-${i}" width=".3" height=".3" patternUnits="userSpaceOnUse"><rect width=".3" height=".3" fill="${p.tile[0]}"/><path d="M.3 0V.3H0" fill="none" stroke="${p.tile[1]}" stroke-width=".012"/></pattern>
    <pattern id="pl-deck-${i}" width=".14" height="1" patternUnits="userSpaceOnUse"><rect width=".14" height="1" fill="${p.deck[0]}"/><path d="M.14 0V1" stroke="${p.deck[1]}" stroke-width=".012"/></pattern>
    <marker id="pl-arrow-${i}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="${th.accent}"/></marker>
  </defs>`; };

  /* ---- Plani i plotë ---- */
  function svg(unit, ctx = {}, theme = 'light') {
    th = THEMES[theme] || THEMES.light;
    const key = unit.kind === 'dyqan' ? 'dyqan' : (T[unit.rooms] ? unit.rooms : Gen.templateForArea(unit.area));
    const L = layout(key, unit.area, unit.plan && unit.plan.mirror);
    const padL = 1.3, padT = 1.55, padR = 0.6, padB = 3.1;
    const vbW = L.W + padL + padR, vbH = L.H + padT + padB;
    let g = '';
    // dyshemetë
    L.rooms.forEach(r => g += `<rect x="${f2(r.x)}" y="${f2(r.y)}" width="${f2(r.w)}" height="${f2(r.h)}" fill="${fillOf(r.t)}"/>`);
    L.rooms.forEach(r => g += furniture(r));
    // muret e brendshme
    L.rooms.filter(r => r.t !== 'ballkon').forEach(r => g += `<rect x="${f2(r.x)}" y="${f2(r.y)}" width="${f2(r.w)}" height="${f2(r.h)}" fill="none" stroke="${th.wall}" stroke-width="${IN}"/>`);
    // muri i jashtëm
    g += `<rect x="0" y="${f2(L.top)}" width="${f2(L.W)}" height="${f2(L.bottom - L.top)}" fill="none" stroke="${th.wall}" stroke-width="${EX}"/>`;
    // ballkoni me parmak
    L.rooms.filter(r => r.t === 'ballkon').forEach(r => {
      g += `<path d="M${f2(r.x)} ${f2(r.y + r.h)}V${f2(r.y)}H${f2(r.x + r.w)}V${f2(r.y + r.h)}" fill="none" stroke="${th.wall}" stroke-width=".05"/>`;
      g += `<path d="M${f2(r.x + .1)} ${f2(r.y + r.h)}V${f2(r.y + .1)}H${f2(r.x + r.w - .1)}V${f2(r.y + r.h)}" fill="none" stroke="${th.wall}" stroke-width=".02"/>`;
    });
    // dritaret dhe dyert
    L.rooms.forEach(r => g += windowsFor(r, L));
    L.rooms.forEach(r => r.doors.forEach(d => g += doorSvg(r, d)));
    // emërtimet
    L.rooms.forEach(r => {
      if (!r.n) return;
      const a = (r.w * r.h).toFixed(1).replace('.', ',');
      const fs = Math.max(0.2, Math.min(0.36, Math.min(r.w, r.h) * 0.13, r.w / (r.n.length * 0.62)));
      let cx = r.x + r.w / 2, cy = r.y + r.h / 2;
      if (r.t === 'ndenje' && r.w >= 3.5) { cx = r.x + r.w * 0.6; cy = r.y + r.h * 0.3; }
      if (r.t === 'gjumi') { const dw = (r.doors.find(d => !d.open && !d.entry) || {}).w; cy = dw !== 'n' ? r.y + r.h * 0.7 : r.y + r.h * 0.3; }
      if (r.t === 'shitja') cy = r.y + r.h * 0.3;
      g += `<text x="${f2(cx)}" y="${f2(cy)}" font-size="${f2(fs)}" font-weight="600" text-anchor="middle" fill="${th.text}" paint-order="stroke" stroke="${th.halo}" stroke-width="${f2(fs * .25)}">${r.n}</text>`;
      g += `<text x="${f2(cx)}" y="${f2(cy + fs * 1.15)}" font-size="${f2(fs * .85)}" text-anchor="middle" fill="${th.sub}" paint-order="stroke" stroke="${th.halo}" stroke-width="${f2(fs * .2)}">${a} m²</text>`;
    });
    // hyrja
    const ent = L.rooms.find(r => r.doors.some(d => d.entry));
    if (ent) {
      const d = ent.doors.find(dd => dd.entry);
      const s = wallSeg(ent, d.w); const p = lerp(s, d.at);
      const out = d.w === 'n' ? -1 : 1;
      const ty = p[1] + out * 0.85;
      g += `<path d="M${f2(p[0])} ${f2(ty)}L${f2(p[0])} ${f2(p[1] + out * 0.25)}" stroke="${th.accent}" stroke-width=".05" marker-end="url(#pl-arrow-${th.id})"/>`;
      g += `<text x="${f2(p[0] + .18)}" y="${f2(ty + .02 - out * .12)}" font-size=".26" fill="${th.accent}" font-weight="600">Hyrja</text>`;
    }
    // kuotat (dimensionet)
    const dim = (x1, y1, x2, y2, label, vertical) => {
      let o = `<line x1="${f2(x1)}" y1="${f2(y1)}" x2="${f2(x2)}" y2="${f2(y2)}" stroke="${th.dim}" stroke-width=".02"/>`;
      const tick = (x, y) => `<line x1="${f2(x - .1)}" y1="${f2(y + .1)}" x2="${f2(x + .1)}" y2="${f2(y - .1)}" stroke="${th.dim}" stroke-width=".03"/>`;
      o += tick(x1, y1) + tick(x2, y2);
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      o += vertical
        ? `<text x="${f2(mx - .14)}" y="${f2(my)}" font-size=".24" fill="${th.sub}" text-anchor="middle" transform="rotate(-90 ${f2(mx - .14)} ${f2(my)})">${label}</text>`
        : `<text x="${f2(mx)}" y="${f2(my - .12)}" font-size=".24" fill="${th.sub}" text-anchor="middle">${label}</text>`;
      return o;
    };
    const bTop = L.rooms.some(r => r.t === 'ballkon') ? 0 : L.top;
    const entN = ent && ent.doors.some(d => d.entry && d.w === 'n');
    g += dim(0, bTop - (entN ? 1.15 : 0.7), L.W, bTop - (entN ? 1.15 : 0.7), L.W.toFixed(2).replace('.', ',') + ' m');
    g += dim(-0.7, L.top, -0.7, L.bottom, (L.bottom - L.top).toFixed(2).replace('.', ',') + ' m', true);

    // blloku i titullit
    const tbW = Math.min(L.W - 1.1, 7.2), tbX = L.W - tbW, tbY = L.H + 1.25;
    const title = (unit.kind === 'dyqan' ? 'Dyqani ' : 'Banesa ') + esc(unit.number);
    const sub = [ctx.complex, ctx.floor].filter(Boolean).map(esc).join(', ');
    const struct = unit.kind === 'dyqan' ? 'Lokal afarist' : (T[key].label === 'Garsonierë' ? 'Garsonierë' : 'Struktura ' + T[key].label);
    g += `<rect x="${f2(tbX)}" y="${f2(tbY)}" width="${f2(tbW)}" height="1.55" fill="${th.tb}" stroke="${th.wall}" stroke-width=".03"/>`;
    g += `<line x1="${f2(tbX + tbW * .62)}" y1="${f2(tbY)}" x2="${f2(tbX + tbW * .62)}" y2="${f2(tbY + 1.55)}" stroke="${th.wall}" stroke-width=".02"/>`;
    g += `<text x="${f2(tbX + .2)}" y="${f2(tbY + .55)}" font-size=".42" font-weight="700" fill="${th.text}">${title}</text>`;
    g += `<text x="${f2(tbX + .2)}" y="${f2(tbY + .95)}" font-size=".22" fill="${th.sub}">${sub}</text>`;
    g += `<text x="${f2(tbX + .2)}" y="${f2(tbY + 1.3)}" font-size=".22" fill="${th.sub}">${struct}</text>`;
    g += `<text x="${f2(tbX + tbW * .62 + .2)}" y="${f2(tbY + .6)}" font-size=".38" font-weight="700" fill="${th.text}">${String(unit.area).replace('.', ',')} m²</text>`;
    g += `<text x="${f2(tbX + tbW * .62 + .2)}" y="${f2(tbY + 1.0)}" font-size=".2" fill="${th.sub}">Sipërfaqe bruto</text>`;
    g += `<text x="${f2(tbX + tbW * .62 + .2)}" y="${f2(tbY + 1.3)}" font-size=".2" fill="${th.sub}">Shkalla 1:100</text>`;
    // shigjeta e veriut
    const nx = 0.4, ny = L.H + 1.9;
    g += `<g transform="translate(${nx} ${f2(ny)})"><circle r=".42" fill="none" stroke="${th.dim}" stroke-width=".02"/><path d="M0 -.38 L.14 .12 L0 .02 L-.14 .12Z" fill="${th.text}"/><text y=".75" font-size=".22" text-anchor="middle" fill="${th.sub}">V</text></g>`;

    return `<svg class="plan-svg" xmlns="http://www.w3.org/2000/svg" viewBox="${f2(-padL)} ${f2(-padT)} ${f2(vbW)} ${f2(vbH)}" font-family="Instrument Sans, Segoe UI, Arial, sans-serif" role="img" aria-label="Plani i ${title}">
      ${defs()}
      <rect x="${f2(-padL)}" y="${f2(-padT)}" width="${f2(vbW)}" height="${f2(vbH)}" fill="${th.bg}"/>
      ${g}</svg>`;
  }


  /* ==========================================================
     NDËRTESA IZOMETRIKE 3D (natën, dritaret e ndriçuara sipas statusit)
     ========================================================== */
  const curTheme = () => (typeof window !== 'undefined' && window.APP_THEME === 'light') ? 'light' : 'dark';
  const SF = { dark: { lire: '#1FB57D', bisedime: '#EC8E2C', shitur: '#E5505E' }, light: { lire: '#16A36B', bisedime: '#E5841F', shitur: '#DC4453' } };
  const STATUS_FILL = new Proxy({}, { get: (_, k) => SF[curTheme()][k] });
  const ISOC = {
    dark: { fl1: '#22304A', fl2: '#1A263B', fr1: '#151F31', fr2: '#101827', rf1: '#2C3B55', rf2: '#233149', pool1: '#E2C08D', poolO: '.22', pool2: '#5C7FB0', glow: '0.85',
      shopL: '#141C2B', shopR: '#0F1623', slabL: '#34445F', slabR: '#27354C', awn: '#E2C08D', mull: '#0E1726', rail: '#C9D6E6', sep: '#2E3D57', stair: '#8FB3DA', stairO: '.18',
      top: '#1B2638', topS: '#3B4D6B', cor: '#141D2C', core: '#2A3850', cellT: '#0E1726', lblL: '#3B4D6B', lblT: '#8A9AB2', par1: '#3A4B68', par2: '#2B3A53', rfS: '#4A5D7E',
      el1: '#2E3D57', el2: '#223047', grid: '#5C7FB0', gridO: '.22', shd: '#000', shdO: '.28', trunk: '#5A4A3A', leaf1: '#2F6B55', leaf2: '#4E9474', skyT: '#EEF3F9', skyS: '#93A3B8',
      pBody: '#111A29', pLine: '#3B4D6B', pCor: '#0D1522', pCore: '#1B2638', pTxt3: '#6E8099', pWin: '#8FB3DA', pNum: '#EEF3F9', pSub: '#B7C4D6', pArr: '#E2C08D', pFill: '.16' },
    light: { fl1: '#FBFCFD', fl2: '#EDF1F5', fr1: '#D3DBE5', fr2: '#C4CEDA', rf1: '#E7ECF2', rf2: '#D6DEE7', pool1: '#F2C27A', poolO: '.28', pool2: '#7FA6CF', glow: '0.35',
      shopL: '#3A4658', shopR: '#2C3646', slabL: '#FFFFFF', slabR: '#DCE3EB', awn: '#C9974F', mull: '#FFFFFF', rail: '#FFFFFF', sep: '#D3DAE3', stair: '#7FA6CF', stairO: '.4',
      top: '#FFFFFF', topS: '#C2CCD8', cor: '#EEF2F6', core: '#D6DDE6', cellT: '#FFFFFF', lblL: '#B5C0CE', lblT: '#5C6B80', par1: '#F4F7FA', par2: '#D9E0E8', rfS: '#C2CCD8',
      el1: '#E2E8EF', el2: '#C9D2DD', grid: '#7D96B8', gridO: '.25', shd: '#1C2A40', shdO: '.14', trunk: '#8A7460', leaf1: '#5FA37E', leaf2: '#8CC6A3', skyT: '#13233D', skyS: '#5C6B80',
      pBody: '#FFFFFF', pLine: '#C9D2DD', pCor: '#F1F4F8', pCore: '#E6EBF1', pTxt3: '#7A889C', pWin: '#7FA6CF', pNum: '#13233D', pSub: '#4F5D72', pArr: '#B8894A', pFill: '.14' }
  };
  const C30 = Math.cos(Math.PI / 6), S30 = 0.5;
  const P = (x, y, z) => [(x - y) * C30, (x + y) * S30 - z];
  const pts = arr => arr.map(p => P(p[0], p[1], p[2]).map(v => f2(v)).join(',')).join(' ');
  const byNum = (a, b) => String(a.number).localeCompare(String(b.number), undefined, { numeric: true });
  const ISO = { cellW: 9, cellD: 7.5, cor: 3.2, hRes: 4.4, hShop: 6.4, slab: 0.55 };

  function isoDefs(id) {
    const K = ISOC[curTheme()];
    return `<defs>
      <linearGradient id="${id}-fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${K.fl1}"/><stop offset="1" stop-color="${K.fl2}"/></linearGradient>
      <linearGradient id="${id}-fr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${K.fr1}"/><stop offset="1" stop-color="${K.fr2}"/></linearGradient>
      <linearGradient id="${id}-roof" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${K.rf1}"/><stop offset="1" stop-color="${K.rf2}"/></linearGradient>
      <radialGradient id="${id}-pool" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${K.pool1}" stop-opacity="${K.poolO}"/><stop offset=".55" stop-color="${K.pool2}" stop-opacity=".08"/><stop offset="1" stop-color="${K.pool2}" stop-opacity="0"/></radialGradient>
      <filter id="${id}-glow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="${K.glow}" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs>`;
  }

  /* Gjeometria e një ndërtese; kthen përmbajtjen SVG dhe kufijtë në ekran */
  function isoModel(complex, floors, units, o = {}) {
    const K = ISOC[curTheme()];
    const id = o.id || 'iso';
    const fl = floors.slice().sort((a, b) => a.order - b.order);
    const per = fl.map(f => units.filter(u => u.floorId === f.id).sort(byNum));
    const cols = Math.max(1, ...per.map(us => Math.ceil(us.length / 2)));
    const { cellD, cor, slab } = ISO;
    const X = cols * ISO.cellW, Y = cellD * 2 + cor;
    const pull = Y + 5;
    let z = 0;
    const bounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
    const grow = (x, y, zz, dx = 0, dy = 0) => { const p = P(x, y, zz); bounds.minX = Math.min(bounds.minX, p[0] + dx); bounds.maxX = Math.max(bounds.maxX, p[0] + dx); bounds.minY = Math.min(bounds.minY, p[1] + dy); bounds.maxY = Math.max(bounds.maxY, p[1] + dy); };
    const glass = (u, poly, extra = '') => `<polygon class="gl" points="${pts(poly)}" fill="${STATUS_FILL[u.status]}" ${extra}/>`;
    let floorsSvg = '';
    const accent = complex.color || '#2F5D8A';

    fl.forEach((f, idx) => {
      const us = per[idx];
      const shop = f.kind === 'dyqan';
      const h = shop ? ISO.hShop : ISO.hRes;
      const nf = Math.ceil(us.length / 2);
      let front = us.slice(0, nf), back = us.slice(nf);
      if (o.flip) { const fr = back.slice().reverse(), bk = front.slice().reverse(); front = fr; back = bk; }
      const z0 = z, z1 = z + h, zt = z1 - slab;
      let g = '';
      // muret
      g += `<polygon points="${pts([[0, Y, z0], [X, Y, z0], [X, Y, z1], [0, Y, z1]])}" fill="${shop ? K.shopL : `url(#${id}-fl)`}"/>`;
      g += `<polygon points="${pts([[X, Y, z0], [X, 0, z0], [X, 0, z1], [X, Y, z1]])}" fill="${shop ? K.shopR : `url(#${id}-fr)`}"/>`;
      // pllaka midis kateve
      g += `<polygon points="${pts([[0, Y, zt], [X, Y, zt], [X, Y, z1], [0, Y, z1]])}" fill="${K.slabL}"/>`;
      g += `<polygon points="${pts([[X, Y, zt], [X, 0, zt], [X, 0, z1], [X, Y, z1]])}" fill="${K.slabR}"/>`;
      // dritaret e rreshtit të përparmë (muri majtas)
      const fw = front.length ? X / front.length : X;
      front.forEach((u, i) => {
        const a = i * fw, b = a + fw;
        let w = '';
        if (shop) {
          w += glass(u, [[a + .5, Y, z0 + .25], [b - .5, Y, z0 + .25], [b - .5, Y, zt - 1.2], [a + .5, Y, zt - 1.2]], `filter="url(#${id}-glow)"`);
          w += `<polygon points="${pts([[a + .3, Y, zt - 1.15], [b - .3, Y, zt - 1.15], [b - .3, Y, zt - .35], [a + .3, Y, zt - .35]])}" fill="${K.awn}" opacity=".9"/>`;
          w += `<polyline points="${pts([[(a + b) / 2, Y, z0 + .25], [(a + b) / 2, Y, zt - 1.2]])}" stroke="${K.mull}" stroke-width=".25" opacity=".6"/>`;
        } else {
          const wa = a + 1.1, wb = b - 1.1;
          w += glass(u, [[wa, Y, z0 + .7], [wb, Y, z0 + .7], [wb, Y, zt - .55], [wa, Y, zt - .55]], `filter="url(#${id}-glow)"`);
          const mid = wa + (wb - wa) * .62;
          w += `<polyline points="${pts([[mid, Y, z0 + .7], [mid, Y, zt - .55]])}" stroke="${K.mull}" stroke-width=".22" opacity=".65"/>`;
          w += `<polyline points="${pts([[wa, Y, z0 + 1.55], [wb, Y, z0 + 1.55]])}" stroke="${K.rail}" stroke-width=".16" opacity=".6"/>`;
          if (i < front.length - 1) g += `<polyline points="${pts([[b, Y, z0], [b, Y, zt]])}" stroke="${K.sep}" stroke-width=".18"/>`;
        }
        g += `<g class="iso-u" data-unit="${u.id}">${w}</g>`;
      });
      // dritaret e murit djathtas: njësia e fundit e rreshtit të pasmë dhe të përparmë
      const side = [[back[back.length - 1], 0, cellD], [front[front.length - 1], Y - cellD, Y]].filter(s => s[0]);
      side.forEach(([u, a, b]) => {
        const w = shop
          ? glass(u, [[X, a + .5, z0 + .25], [X, b - .5, z0 + .25], [X, b - .5, zt - 1.2], [X, a + .5, zt - 1.2]], `opacity=".72" filter="url(#${id}-glow)"`)
          : glass(u, [[X, a + 1, z0 + .7], [X, b - 1, z0 + .7], [X, b - 1, zt - .55], [X, a + 1, zt - .55]], `opacity=".72" filter="url(#${id}-glow)"`);
        g += `<g class="iso-u" data-unit="${u.id}">${w}</g>`;
      });
      // shkallët (dritare e ngushtë në korridor)
      g += `<polygon points="${pts([[X, cellD + .9, z0 + .9], [X, cellD + cor - .9, z0 + .9], [X, cellD + cor - .9, zt - .6], [X, cellD + .9, zt - .6]])}" fill="${K.stair}" opacity="${K.stairO}"/>`;

      // pjesa e sipërme (shfaqet kur kati nxirret jashtë)
      let top = `<polygon points="${pts([[0, 0, z1], [X, 0, z1], [X, Y, z1], [0, Y, z1]])}" fill="${K.top}" stroke="${K.topS}" stroke-width=".2"/>`;
      top += `<polygon points="${pts([[0, cellD, z1], [X, cellD, z1], [X, cellD + cor, z1], [0, cellD + cor, z1]])}" fill="${K.cor}"/>`;
      top += `<polygon points="${pts([[X / 2 - 2.2, cellD + .3, z1], [X / 2 + 2.2, cellD + .3, z1], [X / 2 + 2.2, cellD + cor - .3, z1], [X / 2 - 2.2, cellD + cor - .3, z1]])}" fill="${K.core}"/>`;
      const cell = (u, a, b, y0, y1) => {
        const pad = .35;
        const poly = [[a + pad, y0 + pad, z1], [b - pad, y0 + pad, z1], [b - pad, y1 - pad, z1], [a + pad, y1 - pad, z1]];
        const cx = (a + b) / 2, cy = (y0 + y1) / 2;
        const fs = Math.min(2.6, (b - a) * .3);
        return `<g class="iso-u iso-cell" data-unit="${u.id}"><polygon points="${pts(poly)}" fill="${STATUS_FILL[u.status]}" fill-opacity=".9"/>
          <text transform="matrix(${f2(C30)} ${S30} ${f2(-C30)} ${S30} 0 ${f2(-z1)})" x="${f2(cx)}" y="${f2(cy + fs * .35)}" font-size="${f2(fs)}" text-anchor="middle" fill="${K.cellT}" font-family="Unbounded, sans-serif" font-weight="600">${esc(u.number)}</text></g>`;
      };
      front.forEach((u, i) => top += cell(u, i * fw, (i + 1) * fw, Y - cellD, Y));
      const bw = back.length ? X / back.length : X;
      back.forEach((u, i) => top += cell(u, i * bw, (i + 1) * bw, 0, cellD));

      // etiketa e katit
      let label = '';
      if (o.labels) {
        const p = P(0, Y, z0 + h / 2);
        label = `<g class="iso-label"><line x1="${f2(p[0] - 1.5)}" y1="${f2(p[1])}" x2="${f2(p[0] - 6)}" y2="${f2(p[1])}" stroke="${K.lblL}" stroke-width=".18"/><text x="${f2(p[0] - 7)}" y="${f2(p[1] + 1)}" text-anchor="end" font-size="2.6" fill="${K.lblT}" font-family="Unbounded, sans-serif">${shop ? 'D' : ''}${f.number}</text></g>`;
      }
      floorsSvg += `<g class="iso-floor${shop ? ' is-shop' : ''}" data-floor="${f.id}" style="--i:${idx}"><g class="iso-in"><g class="iso-top">${top}</g>${g}</g>${label}</g>`;
      // kufijtë, përfshirë katin e nxjerrë jashtë
      [[0, 0], [X, 0], [X, Y], [0, Y]].forEach(([x, y]) => { grow(x, y, z0); grow(x, y, z1); if (o.interactive) { grow(x, y, z1, -C30 * pull, S30 * pull); } });
      z = z1;
    });

    // çatia
    const zr = z;
    let roof = `<polygon points="${pts([[0, 0, zr], [X, 0, zr], [X, Y, zr], [0, Y, zr]])}" fill="url(#${id}-roof)"/>`;
    roof += `<polygon points="${pts([[0, Y, zr], [X, Y, zr], [X, Y, zr + .9], [0, Y, zr + .9]])}" fill="${K.par1}"/>`;
    roof += `<polygon points="${pts([[X, Y, zr], [X, 0, zr], [X, 0, zr + .9], [X, Y, zr + .9]])}" fill="${K.par2}"/>`;
    roof += `<polygon points="${pts([[0, 0, zr + .9], [X, 0, zr + .9], [X, Y, zr + .9], [0, Y, zr + .9]])}" fill="none" stroke="${K.rfS}" stroke-width=".25"/>`;
    // dhoma e ashensorit
    const ex0 = X * .56, ex1 = Math.min(X - 2, ex0 + 7), ey0 = cellD - 1, ey1 = cellD + cor + 1, eh = 2.6;
    roof += `<polygon points="${pts([[ex0, ey1, zr], [ex1, ey1, zr], [ex1, ey1, zr + eh], [ex0, ey1, zr + eh]])}" fill="${K.el1}"/>`;
    roof += `<polygon points="${pts([[ex1, ey1, zr], [ex1, ey0, zr], [ex1, ey0, zr + eh], [ex1, ey1, zr + eh]])}" fill="${K.el2}"/>`;
    roof += `<polygon points="${pts([[ex0, ey0, zr + eh], [ex1, ey0, zr + eh], [ex1, ey1, zr + eh], [ex0, ey1, zr + eh]])}" fill="${K.par1}"/>`;
    // shiriti me ngjyrën e kompleksit
    roof += `<polygon points="${pts([[0, Y, zr + .9], [X * .32, Y, zr + .9], [X * .32, Y, zr + 1.35], [0, Y, zr + 1.35]])}" fill="${accent}"/>`;
    [[0, 0], [X, 0], [X, Y], [0, Y]].forEach(([x, y]) => grow(x, y, zr + eh + 1));

    // toka, hija, drita
    const m = o.ground === false ? 0 : 10;
    let ground = '';
    if (o.ground !== false) {
      const c = P(X / 2, Y / 2, 0);
      ground += `<ellipse cx="${f2(c[0])}" cy="${f2(c[1])}" rx="${f2((X + Y) * 1.05)}" ry="${f2((X + Y) * .52)}" fill="url(#${id}-pool)"/>`;
      let lines = '';
      for (let gx = -m; gx <= X + m + .01; gx += 4) lines += `<polyline points="${pts([[gx, -m, 0], [gx, Y + m, 0]])}"/>`;
      for (let gy = -m; gy <= Y + m + .01; gy += 4) lines += `<polyline points="${pts([[-m, gy, 0], [X + m, gy, 0]])}"/>`;
      ground += `<g stroke="${K.grid}" stroke-width=".12" opacity="${K.gridO}" fill="none">${lines}</g>`;
      [[-m, -m], [X + m, -m], [X + m, Y + m], [-m, Y + m]].forEach(([x, y]) => grow(x, y, 0));
    }
    const shadow = `<polygon points="${pts([[0, Y, 0], [X, Y, 0], [X + 6, Y + 6, 0], [6, Y + 6, 0]])}" fill="${K.shd}" opacity="${K.shdO}"/>`;
    // pemë të vogla
    let trees = '';
    if (o.trees !== false) {
      [[X + 3, Y + 4], [X + 5, Y - 2], [-3, -4]].forEach(([tx, ty], k) => {
        const b0 = P(tx, ty, 0), t0 = P(tx, ty, 3.6 + k * .4);
        trees += `<line x1="${f2(b0[0])}" y1="${f2(b0[1])}" x2="${f2(b0[0])}" y2="${f2(b0[1] - 1.4)}" stroke="${K.trunk}" stroke-width=".5"/><ellipse cx="${f2(t0[0])}" cy="${f2(t0[1] + 1)}" rx="1.9" ry="2.3" fill="${K.leaf1}" opacity=".9"/><ellipse cx="${f2(t0[0] - .5)}" cy="${f2(t0[1] + .4)}" rx=".8" ry="1" fill="${K.leaf2}" opacity=".7"/>`;
      });
    }
    return { content: ground + shadow + trees + floorsSvg + `<g class="iso-roof">${roof}</g>`, bounds, pull, X, Y, height: zr };
  }

  function iso(complex, floors, units, o = {}) {
    const id = o.id || ('iso' + Math.random().toString(36).slice(2, 7));
    const mdl = isoModel(complex, floors, units, { ...o, id });
    const b = mdl.bounds, pad = o.pad == null ? 4 : o.pad;
    const vb = [b.minX - pad - (o.labels ? 10 : 0), b.minY - pad, b.maxX - b.minX + pad * 2 + (o.labels ? 10 : 0), b.maxY - b.minY + pad * 2].map(f2).join(' ');
    return `<svg class="iso ${o.cls || ''}" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" style="--pull-x:${f2(-C30 * mdl.pull)}px;--pull-y:${f2(S30 * mdl.pull)}px" role="img" aria-label="Ndërtesa ${esc(complex.name)} në 3D">${isoDefs(id)}${mdl.content}</svg>`;
  }

  /* Panorama e të gjitha komplekseve (skyline) */
  function skyline(list, o = {}) {
    const K = ISOC[curTheme()];
    const id = o.id || 'sky';
    const parts = list.map(({ complex, floors, units }) => ({ complex, units, m: isoModel(complex, floors, units, { id, ground: false, trees: false }) }));
    if (!parts.length) return '';
    const gap = 14;
    let x = 0, out = '', labels = '';
    const baseY = 0;
    parts.forEach(p => {
      const b = p.m.bounds;
      const dx = x - b.minX;
      // vendose bazën (këndi më i afërt i tokës) në vijën e përbashkët
      const base = P(p.m.X, p.m.Y, 0)[1];
      const dy = baseY - base;
      p.dx = dx; p.dy = dy; p.w = b.maxX - b.minX; p.top = b.minY + dy;
      const sold = p.units.filter(u => u.status === 'shitur').length;
      const pct = p.units.length ? Math.round(sold / p.units.length * 100) : 0;
      out += `<g class="sky-b" data-complex="${p.complex.id}" transform="translate(${f2(dx)} ${f2(dy)})" tabindex="0" role="link" aria-label="${esc(p.complex.name)}, ${pct}% e shitur"><rect class="sky-hit" x="${f2(b.minX)}" y="${f2(b.minY)}" width="${f2(p.w)}" height="${f2(b.maxY - b.minY)}" fill="transparent"/>${p.m.content}</g>`;
      const cx = x + p.w / 2;
      labels += `<g class="sky-l" data-complex="${p.complex.id}"><text x="${f2(cx)}" y="${f2(p.top - 9)}" text-anchor="middle" font-size="3.4" fill="${K.skyT}" font-family="Unbounded, sans-serif" font-weight="500">${esc(p.complex.name)}</text><text x="${f2(cx)}" y="${f2(p.top - 4.5)}" text-anchor="middle" font-size="2.5" fill="${K.skyS}" font-family="Instrument Sans, sans-serif">${pct}% e shitur, ${p.units.length - sold} njësi në shitje</text></g>`;
      x += p.w + gap;
    });
    const minTop = Math.min(...parts.map(p => p.top)) - 16;
    const maxBottom = Math.max(...parts.map(p => p.m.bounds.maxY + p.dy)) + 6;
    const W = x - gap;
    // toka e përbashkët
    let grid = '';
    for (let gx = -20; gx <= W + 20; gx += 6) grid += `<line x1="${f2(gx)}" y1="${f2(baseY - 4)}" x2="${f2(gx - 14)}" y2="${f2(maxBottom + 2)}"/>`;
    const ground = `<rect x="-30" y="${f2(baseY - 6)}" width="${f2(W + 60)}" height="${f2(maxBottom - baseY + 12)}" fill="url(#${id}-floor)"/><g stroke="${K.grid}" stroke-width=".12" opacity=".18">${grid}</g>`;
    const defs = isoDefs(id).replace('</defs>', `<linearGradient id="${id}-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${K.grid}" stop-opacity=".10"/><stop offset="1" stop-color="${K.pool2}" stop-opacity="0"/></linearGradient></defs>`);
    return `<svg class="iso skyline" viewBox="${f2(-14)} ${f2(minTop)} ${f2(W + 28)} ${f2(maxBottom - minTop)}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Panorama e komplekseve">${defs}${ground}${out}${labels}</svg>`;
  }

  /* ==========================================================
     PLANI I KATIT NGA LART (të gjitha njësitë e një kati)
     ========================================================== */
  function floorPlate(floor, units, o = {}) {
    const K = ISOC[curTheme()];
    const us = units.slice().sort(byNum);
    const shop = floor.kind === 'dyqan';
    const nf = Math.ceil(us.length / 2);
    let front = us.slice(0, nf), back = us.slice(nf);
    if (o.flip) { const fr = back.slice().reverse(), bk = front.slice().reverse(); front = fr; back = bk; }
    const W = 120, rowH = shop ? 34 : 30, cor = 11, m = 6, bal = shop ? 0 : 3.2;
    const H = m * 2 + rowH * 2 + cor + bal * 2;
    const yBack = m + bal, yCor = yBack + rowH, yFront = yCor + cor;
    let g = '';
    // trupi
    g += `<rect x="${m}" y="${yBack}" width="${W - m * 2}" height="${rowH * 2 + cor}" rx="1.5" fill="${K.pBody}" stroke="${K.pLine}" stroke-width=".5"/>`;
    // korridori dhe bërthama (shkallët + ashensori)
    g += `<rect x="${m}" y="${yCor}" width="${W - m * 2}" height="${cor}" fill="${K.pCor}"/>`;
    const cx = W / 2;
    g += `<g class="core"><rect x="${cx - 10}" y="${yCor + 1.5}" width="13" height="${cor - 3}" rx=".6" fill="${K.pCore}" stroke="${K.pLine}" stroke-width=".35"/>`;
    for (let k = 1; k < 7; k++) g += `<line x1="${f2(cx - 10 + k * 13 / 7)}" y1="${yCor + 1.5}" x2="${f2(cx - 10 + k * 13 / 7)}" y2="${yCor + cor - 1.5}" stroke="${K.pLine}" stroke-width=".3"/>`;
    g += `<rect x="${cx + 4.5}" y="${yCor + 1.5}" width="6" height="${cor - 3}" rx=".6" fill="${K.pCore}" stroke="${K.pLine}" stroke-width=".35"/><path d="M${cx + 5.6} ${yCor + 2.6}L${cx + 9.4} ${yCor + cor - 2.6}M${cx + 9.4} ${yCor + 2.6}L${cx + 5.6} ${yCor + cor - 2.6}" stroke="${K.pLine}" stroke-width=".3"/></g>`;
    g += `<text x="${m + 3}" y="${yCor + cor / 2 + 1.1}" font-size="2.8" fill="${K.pTxt3}">Korridori</text>`;
    const row = (list, y, isFront) => {
      const total = list.reduce((s, u) => s + Math.max(20, Number(u.area) || 50), 0) || 1;
      let x = m;
      const usable = W - m * 2;
      list.forEach(u => {
        const w = usable * Math.max(20, Number(u.area) || 50) / total;
        const col = STATUS_FILL[u.status];
        const pad = .8;
        const rx = x + pad, ry = y + pad, rw = w - pad * 2, rh = rowH - pad * 2;
        let s = `<rect class="pl-bg" x="${f2(rx)}" y="${f2(ry)}" width="${f2(rw)}" height="${f2(rh)}" rx="1.4" fill="${col}" fill-opacity="${K.pFill}" stroke="${col}" stroke-width=".55"/>`;
        // dritaret në anën e jashtme
        const wy = isFront ? y + rowH - .2 : y + .2;
        s += `<line x1="${f2(rx + rw * .15)}" y1="${f2(wy)}" x2="${f2(rx + rw * .85)}" y2="${f2(wy)}" stroke="${K.pWin}" stroke-width="${shop ? 1.1 : .8}" stroke-linecap="round" opacity=".75"/>`;
        // ballkoni
        if (bal) { const by = isFront ? y + rowH : y - bal; s += `<rect x="${f2(rx + rw * .2)}" y="${f2(by + .4)}" width="${f2(rw * .6)}" height="${f2(bal - .8)}" rx=".5" fill="none" stroke="${K.pLine}" stroke-width=".4"/>`; }
        // dera nga korridori
        const dy = isFront ? y + pad : y + rowH - pad;
        s += `<line x1="${f2(rx + rw / 2 - 1.8)}" y1="${f2(dy)}" x2="${f2(rx + rw / 2 + 1.8)}" y2="${f2(dy)}" stroke="${K.pCor}" stroke-width="1.2"/>`;
        const fsN = Math.min(7, rw * .26);
        const tx = rx + rw / 2, ty = ry + rh / 2;
        s += `<text x="${f2(tx)}" y="${f2(ty - .4)}" text-anchor="middle" font-family="Unbounded, sans-serif" font-weight="600" font-size="${f2(fsN)}" fill="${K.pNum}">${esc(u.number)}</text>`;
        s += `<text x="${f2(tx)}" y="${f2(ty + fsN * .62)}" text-anchor="middle" font-size="${f2(Math.min(3, rw * .12))}" fill="${K.pSub}">${String(u.area).replace('.', ',')} m², ${u.kind === 'dyqan' ? 'lokal' : esc(label(u.rooms))}</text>`;
        s += `<circle cx="${f2(rx + 3)}" cy="${f2(ry + 3)}" r="1.1" fill="${col}"/>`;
        g += `<g class="pl-u" data-unit="${u.id}" tabindex="0" role="button" aria-label="${u.kind === 'dyqan' ? 'Dyqani' : 'Banesa'} ${esc(u.number)}">${s}</g>`;
        x += w;
      });
    };
    row(back, yBack, false);
    row(front, yFront, true);
    // shigjeta e hyrjes së ndërtesës
    g += `<path d="M${W - m + 4.5} ${yCor + cor / 2}h-6" stroke="${K.pArr}" stroke-width=".6" marker-end="url(#fp-ar)"/>`;
    return `<svg class="plate" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="Instrument Sans, sans-serif" role="img" aria-label="Plani i katit ${floor.number}"><defs><marker id="fp-ar" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="${K.pArr}"/></marker></defs>${g}</svg>`;
  }

  function label(k) { return T[k] ? T[k].label : k; }

  return { svg, iso, skyline, floorPlate, TEMPLATES, STATUS_FILL, label };
})();
