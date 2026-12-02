'use strict';
/* ==========================================================
   Ruajtja e të dhënave (IndexedDB, me rezervë localStorage)
   dhe gjeneruesi i komplekseve + të dhënat demo
   ========================================================== */

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-5);
const pad2 = n => String(n).padStart(2, '0');
const isoDate = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
const todayISO = () => isoDate(new Date());
const addMonths = (iso, m) => {
  const [y, mo, d] = iso.split('-').map(Number);
  const dt = new Date(y, mo - 1 + m, 1);
  const last = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate();
  dt.setDate(Math.min(d, last));
  return isoDate(dt);
};

/* ---------- Gjeneruesi i strukturës së kompleksit ---------- */
const Gen = {
  ORIENT: ['Veri-Lindje', 'Lindje', 'Jug-Lindje', 'Jug', 'Jug-Perëndim', 'Perëndim', 'Veri-Perëndim', 'Veri'],
  AREAS: {
    1: [78], 2: [72, 94], 3: [64, 98, 76], 4: [66, 92, 104, 72],
    5: [58, 84, 112, 88, 62], 6: [52, 68, 86, 104, 74, 58],
    7: [48, 66, 84, 108, 86, 70, 54], 8: [46, 62, 78, 96, 112, 84, 68, 50]
  },
  areasFor(n, i) {
    const list = this.AREAS[n] || this.AREAS[8];
    return list[i % list.length];
  },
  templateForArea(a) {
    if (a < 50) return 'garsoniere';
    if (a < 70) return '1+1';
    if (a < 100) return '2+1';
    return '3+1';
  },
  unitNumber(kind, floorNo, i, perFloor) {
    const idx = perFloor > 9 ? pad2(i) : String(i);
    return kind === 'dyqan' ? 'D' + floorNo + idx : String(floorNo) + idx;
  },
  makeUnit(complexId, floor, i, perFloor, opts) {
    const isShop = floor.kind === 'dyqan';
    const area = isShop ? [86, 64, 120, 72, 98, 58][(i - 1) % 6] : this.areasFor(perFloor, i - 1);
    const base = isShop ? opts.shopPrice : opts.aptPrice;
    const price = isShop ? base + (floor.number === 0 ? 300 : 0) : base + (floor.number - 1) * 15;
    return {
      id: uid(), complexId, floorId: floor.id,
      kind: isShop ? 'dyqan' : 'banese',
      number: this.unitNumber(floor.kind, floor.number, i, perFloor),
      area, rooms: isShop ? 'dyqan' : this.templateForArea(area),
      orientation: this.ORIENT[(i - 1) % this.ORIENT.length],
      pricePerM2: Math.round(price),
      status: 'lire',
      plan: { type: 'auto', mirror: i > perFloor / 2 },
      note: '', negotiation: null, sale: null
    };
  },
  /* Krijon kompleksin, katet dhe njësitë */
  complex(o) {
    const c = {
      id: uid(), name: o.name, address: o.address || '', description: o.description || '',
      color: o.color || '#2F5D8A', image: null, deliveryYear: o.deliveryYear || '', createdAt: new Date().toISOString()
    };
    const floors = [], units = [];
    let order = 0;
    for (let f = 0; f < o.shopFloors; f++) {
      const fl = { id: uid(), complexId: c.id, kind: 'dyqan', number: f, order: order++ };
      floors.push(fl);
      for (let i = 1; i <= o.shopsPerFloor; i++) units.push(this.makeUnit(c.id, fl, i, o.shopsPerFloor, o));
    }
    for (let f = 1; f <= o.resFloors; f++) {
      const fl = { id: uid(), complexId: c.id, kind: 'banim', number: f, order: order++ };
      floors.push(fl);
      for (let i = 1; i <= o.unitsPerFloor; i++) units.push(this.makeUnit(c.id, fl, i, o.unitsPerFloor, o));
    }
    return { complex: c, floors, units };
  }
};

/* ---------- Të dhënat demo ---------- */
const Seed = {
  create() {
    let s = 20261123;
    const rnd = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const pick = a => a[Math.floor(rnd() * a.length)];
    const FIRST = ['Arben', 'Blerim', 'Driton', 'Fatmir', 'Gëzim', 'Ilir', 'Kushtrim', 'Labinot', 'Mentor', 'Valon', 'Agron', 'Besnik', 'Albana', 'Blerta', 'Drita', 'Fjolla', 'Gentiana', 'Lirije', 'Mimoza', 'Teuta', 'Vjosa', 'Arta', 'Edona', 'Rinor', 'Shpend', 'Ardian', 'Liridona', 'Erza'];
    const LAST = ['Krasniqi', 'Berisha', 'Gashi', 'Morina', 'Hoxha', 'Shala', 'Kelmendi', 'Bytyqi', 'Hasani', 'Rexhepi', 'Mustafa', 'Ahmeti', 'Thaçi', 'Sylejmani', 'Zeqiri', 'Kastrati', 'Osmani', 'Jashari', 'Halili', 'Dauti'];
    const CITY = ['Prishtinë', 'Prizren', 'Pejë', 'Gjakovë', 'Ferizaj', 'Mitrovicë', 'Gjilan', 'Podujevë'];
    const TERMS = [
      'Avansi paguhet në ditën e nënshkrimit të kontratës.',
      'Këstet paguhen deri më datën 10 të çdo muaji.',
      'Çmimi përfshin TVSH-në dhe tatimin në pronë për vitin e parë.',
      'Çelësat dorëzohen pas pagesës së plotë të çmimit.',
      'Vonesa mbi 30 ditë në pagesë sjell kamatë 0.5% në muaj.',
      'Vendi i parkingut në garazh përfshihet në çmim.',
      'Ndryshimet e brendshme bëhen vetëm me pëlqimin e inxhinierit mbikëqyrës.'
    ];

    const users = [
      { id: uid(), username: 'admin', password: 'Nallcom2026', name: 'Administratori', role: 'admin' }
    ];
    const sellers = ['Arta Krasniqi', 'Arta Krasniqi', 'Administratori'];

    const defs = [
      { name: 'Kompleksi Aurora', address: 'Lagjja Arbëria, Prishtinë', description: 'Kompleks banimi me 8 kate banimi mbi dy kate me dyqane, garazh nëntokësor me 2 nivele dhe hapësirë të gjelbër në oborr.', color: '#2F5D8A', deliveryYear: '2027', shopFloors: 2, shopsPerFloor: 4, resFloors: 8, unitsPerFloor: 6, aptPrice: 1180, shopPrice: 1950, sold: .5, neg: .12 },
      { name: 'Rezidenca Iliria', address: 'Rruga e Shadërvanit, Prizren', description: 'Ndërtesë rezidenciale me pamje nga kalaja, 6 kate banimi dhe dyqane përdhese.', color: '#8A5A3B', deliveryYear: '2026', shopFloors: 2, shopsPerFloor: 3, resFloors: 6, unitsPerFloor: 4, aptPrice: 1050, shopPrice: 1700, sold: .72, neg: .1 }
    ];

    const data = { version: 1, company: { name: 'Nallcom Estate' }, users, complexes: [], floors: [], units: [], log: [] };
    let contractNo = 101, soldLeft = 2, negLeft = 1;
    const today = todayISO();

    defs.forEach(d => {
      const g = Gen.complex(d);
      data.complexes.push(g.complex); data.floors.push(...g.floors);
      g.units.forEach(u => {
        const r = rnd();
        const okUnit = u.kind !== 'dyqan';
        if (okUnit && soldLeft > 0 && r < d.sold && soldLeft--) {
          const ppm = Math.round(u.pricePerM2 * (0.95 + rnd() * 0.06));
          const total = Math.round(u.area * ppm);
          const cDate = isoDate(new Date(2025, Math.floor(rnd() * 22), 1 + Math.floor(rnd() * 27)));
          const type = pick(['plote', 'keste', 'keste', 'keste', 'kredi', 'kombinuar']);
          let down = total, inst = [];
          if (type !== 'plote') {
            down = Math.round(total * pick([0.2, 0.3, 0.3, 0.4, 0.5]) / 100) * 100;
            const n = type === 'kredi' ? 1 : pick([6, 12, 12, 18, 24]);
            const step = type === 'kredi' ? 1 : 1;
            const rest = total - down;
            const each = Math.floor(rest / n);
            for (let k = 0; k < n; k++) {
              const due = addMonths(cDate, (k + 1) * step);
              const amount = k === n - 1 ? rest - each * (n - 1) : each;
              const overdueChance = rnd();
              const paid = due < today && overdueChance > 0.025;
              inst.push({ id: uid(), due, amount, paid, paidDate: paid ? due : null, note: type === 'kredi' ? 'Pagesa nga banka' : '' });
            }
          }
          const first = pick(FIRST), last = pick(LAST);
          u.status = 'shitur';
          u.sale = {
            contractNo: 'K-' + new Date(cDate).getFullYear() + '-' + (contractNo++),
            client: {
              firstName: first, lastName: last,
              personalNo: String(1000000000 + Math.floor(rnd() * 8999999999)),
              phone: '+383 4' + pick(['4', '5', '9']) + ' ' + (100 + Math.floor(rnd() * 899)) + ' ' + (100 + Math.floor(rnd() * 899)),
              email: (first + '.' + last).toLowerCase().replace(/ë/g, 'e').replace(/ç/g, 'c') + '@email.com',
              address: 'Rr. ' + pick(['Nëna Terezë', 'Ilir Konushevci', 'Bill Clinton', 'Adem Jashari', 'Skënderbeu', 'Dëshmorët']) + ' ' + (1 + Math.floor(rnd() * 80)),
              city: pick(CITY)
            },
            pricePerM2: ppm, area: u.area, discount: 0, total,
            contractDate: cDate,
            deliveryDate: d.deliveryYear + '-' + pick(['03', '06', '09', '12']) + '-30',
            paymentType: type, bank: type === 'kredi' ? pick(['ProCredit Bank', 'Raiffeisen Bank', 'TEB', 'NLB Banka']) : '',
            downPayment: down, installments: inst,
            terms: TERMS.filter(() => rnd() > 0.45).join('\n') || TERMS[0],
            notes: '', soldBy: pick(sellers), soldAt: cDate + 'T10:00:00'
          };
          data.log.push({ id: uid(), at: cDate + 'T10:00:00', user: u.sale.soldBy, complexId: u.complexId, unitId: u.id, text: 'Shiti ' + (u.kind === 'dyqan' ? 'dyqanin ' : 'banesën ') + u.number + ' te ' + first + ' ' + last });
        } else if (okUnit && negLeft > 0 && r < d.sold + d.neg && negLeft--) {
          const first = pick(FIRST), last = pick(LAST);
          const nd = isoDate(new Date(2026, 9 + Math.floor(rnd() * 2), 1 + Math.floor(rnd() * 22)));
          u.status = 'bisedime';
          u.negotiation = {
            clientName: first + ' ' + last,
            phone: '+383 4' + pick(['4', '5', '9']) + ' ' + (100 + Math.floor(rnd() * 899)) + ' ' + (100 + Math.floor(rnd() * 899)),
            offeredPrice: Math.round(u.pricePerM2 * 0.94), date: nd,
            note: pick(['Klienti kërkon zbritje për pagesë të plotë.', 'Pret aprovimin e kredisë nga banka.', 'Do të vijë me familjen për ta parë banesën.', 'Interesohet edhe për parking.']),
            by: 'Arta Krasniqi'
          };
          data.log.push({ id: uid(), at: nd + 'T12:00:00', user: 'Arta Krasniqi', complexId: u.complexId, unitId: u.id, text: 'Hapi bisedime për ' + (u.kind === 'dyqan' ? 'dyqanin ' : 'banesën ') + u.number + ' me ' + first + ' ' + last });
        }
      });
      data.units.push(...g.units);
    });
    data.log.sort((a, b) => b.at.localeCompare(a.at));
    data.log = data.log.slice(0, 200);
    return data;
  }
};

/* ---------- Ruajtja ---------- */
const Store = (() => {
  const DB_NAME = 'nallcom_estate', STORE = 'kv', KEY = 'db';
  let idb = null, mode = 'idb';

  const openIDB = () => new Promise((res, rej) => {
    if (!window.indexedDB) return rej(new Error('IndexedDB mungon'));
    const r = indexedDB.open(DB_NAME, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  const idbGet = () => new Promise((res, rej) => {
    const q = idb.transaction(STORE, 'readonly').objectStore(STORE).get(KEY);
    q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error);
  });
  const idbPut = v => new Promise((res, rej) => {
    const tx = idb.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(v, KEY);
    tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error);
  });

  const api = {
    data: null,
    get mode() { return mode; },
    async init() {
      try {
        idb = await openIDB();
        api.data = (await idbGet()) || null;
      } catch (e) {
        mode = 'local';
        try { const s = localStorage.getItem(DB_NAME); api.data = s ? JSON.parse(s) : null; }
        catch (e2) { mode = 'memory'; }
      }
      if (!api.data) { api.data = Seed.create(); await api.save(); }
    },
    async save() {
      try {
        if (mode === 'idb') await idbPut(api.data);
        else if (mode === 'local') localStorage.setItem(DB_NAME, JSON.stringify(api.data));
        return true;
      } catch (e) {
        console.error(e);
        return false;
      }
    },
    async replace(data) { api.data = data; return api.save(); },
    async reset() { api.data = Seed.create(); return api.save(); }
  };
  return api;
})();
