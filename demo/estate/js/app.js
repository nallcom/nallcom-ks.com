'use strict';
/* ==========================================================
   Menaxhimi i Banesave — ndërfaqja
   ========================================================== */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const D = () => Store.data;
const nf0 = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });
const nf2 = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const eur = n => nf0.format(Math.round(Number(n) || 0)) + ' €';
const eur2 = n => nf2.format(Number(n) || 0) + ' €';
const eurK = n => { n = Number(n) || 0; return n >= 1e6 ? nf2.format(Math.round(n / 1e4) / 100) + ' mln €' : n >= 1e3 ? nf0.format(Math.round(n / 1e3)) + 'K €' : nf0.format(n) + ' €'; };
const m2 = n => nf2.format(Number(n) || 0) + ' m²';
const fmtDate = iso => iso ? iso.slice(0, 10).split('-').reverse().join('.') : '—';
const fmtDT = iso => { if (!iso) return '—'; const d = new Date(iso); return fmtDate(isoDate(d)) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()); };
const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : 0; };
const byNumber = (a, b) => String(a.number).localeCompare(String(b.number), undefined, { numeric: true });
const THEME = window.APP_THEME === 'light' ? 'light' : 'dark';
const reduceMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const MONTHS = ['janar', 'shkurt', 'mars', 'prill', 'maj', 'qershor', 'korrik', 'gusht', 'shtator', 'tetor', 'nëntor', 'dhjetor'];
const MON_S = ['Jan', 'Shk', 'Mar', 'Pri', 'Maj', 'Qer', 'Kor', 'Gus', 'Sht', 'Tet', 'Nën', 'Dhj'];
const DAYS = ['e diel', 'e hënë', 'e martë', 'e mërkurë', 'e enjte', 'e premte', 'e shtunë'];

const STATUS_F = { lire: 'E lirë', bisedime: 'Në bisedime', shitur: 'E shitur' };
const STATUS_M = { lire: 'I lirë', bisedime: 'Në bisedime', shitur: 'I shitur' };
const statusLabel = u => (u.kind === 'dyqan' ? STATUS_M : STATUS_F)[u.status];
const ROLE = { admin: 'Administrator', shefi: 'Shefi i kompanisë', puntor: 'Puntor zyre' };
const PAY = { plote: 'Pagesë e plotë', keste: 'Me këste', kredi: 'Kredi bankare', kombinuar: 'E kombinuar (avans + këste + kredi)' };
const TERM_PRESETS = [
  'Avansi paguhet në ditën e nënshkrimit të kontratës.',
  'Këstet paguhen deri më datën 10 të çdo muaji.',
  'Çmimi përfshin TVSH-në.',
  'Çelësat dorëzohen pas pagesës së plotë të çmimit.',
  'Vonesa mbi 30 ditë në pagesë sjell kamatë 0.5% në muaj.',
  'Vendi i parkingut në garazh përfshihet në çmim.',
  'Shpenzimet e noterit i paguan blerësi.'
];

const App = {
  user: null, route: {}, _last: '',
  filters: { status: 'all', kind: 'all', rooms: 'all', q: '' },
  salesFilter: { complex: 'all', q: '' },
  sel: {}, flip: {}, mode: '3d', intro: {}
};

/* ---------- Pyetjet mbi të dhënat ---------- */
const Q = {
  complex: id => D().complexes.find(c => c.id === id),
  floors: cid => D().floors.filter(f => f.complexId === cid).sort((a, b) => b.order - a.order),
  floor: id => D().floors.find(f => f.id === id),
  units: cid => D().units.filter(u => u.complexId === cid),
  floorUnits: fid => D().units.filter(u => u.floorId === fid).sort(byNumber),
  unit: id => D().units.find(u => u.id === id)
};
const floorName = f => f ? `Kati ${f.number}${f.kind === 'dyqan' ? ' (dyqane)' : ''}` : '';
const unitName = u => (u.kind === 'dyqan' ? 'Dyqani ' : 'Banesa ') + u.number;
const clientName = s => s ? `${s.client.firstName} ${s.client.lastName}`.trim() : '';
const initials = n => String(n || '').split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0].toUpperCase()).join('');

function saleTotals(sale) {
  if (!sale) return { total: 0, paid: 0, remaining: 0, pct: 0 };
  const total = num(sale.total);
  const instPaid = (sale.installments || []).filter(i => i.paid).reduce((s, i) => s + num(i.amount), 0);
  const paid = Math.min(total, num(sale.downPayment) + instPaid);
  return { total, paid, remaining: Math.max(0, total - paid), pct: total ? paid / total : 0 };
}
function stats(units) {
  const s = { total: units.length, lire: 0, bisedime: 0, shitur: 0, soldValue: 0, paid: 0, remaining: 0, freeValue: 0, soldArea: 0 };
  units.forEach(u => {
    s[u.status]++;
    if (u.status === 'shitur' && u.sale) {
      const t = saleTotals(u.sale); s.soldValue += t.total; s.paid += t.paid; s.remaining += t.remaining; s.soldArea += num(u.area);
    } else s.freeValue += num(u.area) * num(u.pricePerM2);
  });
  return s;
}
function allInstallments() {
  const out = [];
  D().units.forEach(u => {
    if (u.status !== 'shitur' || !u.sale) return;
    (u.sale.installments || []).forEach(i => out.push({ i, u, c: Q.complex(u.complexId) }));
  });
  return out.sort((a, b) => a.i.due.localeCompare(b.i.due));
}
const can = {
  manage: () => App.user && App.user.role === 'admin',
  sell: () => App.user && (App.user.role === 'admin' || App.user.role === 'puntor')
};
async function commit(msg) {
  const ok = await Store.save();
  if (!ok) toast('Ndryshimi nuk u ruajt. Provo përsëri ose bëj kopje rezervë.', 'error');
  else if (msg) toast(msg);
  return ok;
}
function addLog(text, unit) {
  D().log.unshift({ id: uid(), at: new Date().toISOString(), user: App.user.name, complexId: unit ? unit.complexId : null, unitId: unit ? unit.id : null, text });
  if (D().log.length > 500) D().log.length = 500;
}

/* ---------- Ndihmës për UI ---------- */
function toast(text, kind = 'ok') {
  const el = document.createElement('div');
  el.className = 'toast ' + kind; el.setAttribute('role', 'status');
  el.innerHTML = `<i></i><span>${esc(text)}</span>`;
  $('#toast-root').appendChild(el);
  setTimeout(() => el.classList.add('out'), 2800);
  setTimeout(() => el.remove(), 3200);
}
const field = (label, input, cls = '') => `<label class="f ${cls}"><span>${label}</span>${input}</label>`;
const inp = (name, value = '', attrs = '') => `<input name="${name}" value="${esc(value)}" ${attrs}>`;
const sel = (name, opts, value, attrs = '') => `<select name="${name}" ${attrs}>${opts.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(value) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
const pill = u => `<span class="pill s-${u.status}"><i></i>${statusLabel(u)}</span>`;

function modal({ title, body, size = '', submit = 'Ruaj', onSubmit, onMount, danger = false, cancel = 'Anulo', noFooter = false }) {
  const back = document.createElement('div');
  back.className = 'modal-back';
  back.innerHTML = `<form class="modal ${size}" novalidate role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <header class="modal-head"><h2>${esc(title)}</h2><button type="button" class="icon-btn" data-close aria-label="Mbyll">${ICON.x}</button></header>
    <div class="modal-body">${body}</div>
    ${noFooter ? '' : `<footer class="modal-foot"><button type="button" class="btn ghost" data-close>${cancel}</button>${onSubmit ? `<button type="submit" class="btn ${danger ? 'danger' : 'primary'}">${submit}</button>` : ''}</footer>`}
  </form>`;
  const form = back.querySelector('form');
  const prevFocus = document.activeElement;
  const close = () => { back.remove(); document.removeEventListener('keydown', onKey, true); if (prevFocus && prevFocus.focus) prevFocus.focus({ preventScroll: true }); };
  const onKey = e => { if (e.key === 'Escape' && $('#modal-root').lastElementChild === back) { e.stopPropagation(); close(); } };
  document.addEventListener('keydown', onKey, true);
  back.addEventListener('mousedown', e => { if (e.target === back) close(); });
  $$('[data-close]', back).forEach(b => b.addEventListener('click', close));
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!onSubmit) return close();
    const btn = form.querySelector('[type=submit]'); if (btn) btn.disabled = true;
    try { const r = await onSubmit(form); if (r !== false) close(); }
    catch (err) { console.error(err); toast('Gabim: ' + err.message, 'error'); }
    if (btn) btn.disabled = false;
  });
  $('#modal-root').appendChild(back);
  if (onMount) onMount(form, close);
  const first = form.querySelector('.modal-body input:not([type=hidden]):not([disabled]):not([type=file]), .modal-body select, .modal-body textarea');
  (first || form.querySelector('[data-close]')).focus();
  return { form, close };
}
function confirmBox(text, { ok = 'Po, vazhdo', danger = true, title = 'Konfirmo' } = {}) {
  return new Promise(res => {
    let answered = false;
    const m = modal({ title, body: `<p class="confirm-text">${text}</p>`, submit: ok, danger, onSubmit: () => { answered = true; res(true); } });
    const obs = new MutationObserver(() => { if (!document.body.contains(m.form)) { obs.disconnect(); if (!answered) res(false); } });
    obs.observe($('#modal-root'), { childList: true });
  });
}
function readImage(file, max = 1600) {
  return new Promise((res, rej) => {
    if (!file || !file.type.startsWith('image/')) return rej(new Error('Zgjidh një fotografi (JPG, PNG).'));
    const fr = new FileReader();
    fr.onload = () => {
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        res(c.toDataURL('image/jpeg', 0.86));
      };
      img.onerror = () => rej(new Error('Fotografia nuk mund të lexohet.'));
      img.src = fr.result;
    };
    fr.onerror = () => rej(fr.error);
    fr.readAsDataURL(file);
  });
}
function downloadFile(name, content, mime) {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
}
function planHtml(u, theme = THEME) {
  if (u.plan && u.plan.type === 'image' && u.plan.data) return `<img class="plan-img" src="${u.plan.data}" alt="Plani i ${esc(unitName(u))}">`;
  const c = Q.complex(u.complexId), f = Q.floor(u.floorId);
  return Plans.svg(u, { complex: c ? c.name : '', floor: f ? floorName(f) : '' }, theme);
}
function countUp(root = document) {
  $$('[data-count]', root).forEach(el => {
    const target = Number(el.dataset.count) || 0, fmt = el.dataset.fmt;
    const show = v => el.textContent = fmt === 'eur' ? eur(v) : nf0.format(Math.round(v));
    if (reduceMotion()) return show(target);
    const t0 = performance.now(), dur = 1100;
    const step = t => { const k = Math.min(1, (t - t0) / dur); show(target * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}
function greeting() {
  const h = new Date().getHours();
  return h < 11 ? 'Mirëmëngjes' : h < 18 ? 'Mirëdita' : 'Mirëmbrëma';
}
function longDate(d = new Date()) { return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; }

const ICON = {
  x: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  plus: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  edit: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  trash: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  back: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  print: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  zoom: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="11" cy="11" r="6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M16 16l4 4M11 8v6M8 11h6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  search: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M16 16l4.5 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  rotate: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.4-5.7M20 4v5h-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  logout: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  cube: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3zm0 0v18M4 7.5l8 4.5 8-4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  grid: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
  logo: '<svg class="" viewBox="0 0 241.2 200.0" height="30" width="36" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><path d="M108.70,66.08 L131.24,88.63 L131.90,89.20 L132.63,89.69 L133.42,90.08 L134.25,90.36 L135.11,90.53 L135.98,90.59 L136.86,90.53 L137.72,90.36 L138.55,90.08 L139.34,89.69 L140.06,89.20 L140.72,88.63 L165.10,64.25 L165.68,63.59 L166.17,62.86 L166.55,62.07 L166.84,61.24 L167.01,60.38 L167.06,59.51 L167.01,58.63 L166.84,57.77 L166.55,56.94 L166.17,56.16 L165.68,55.43 L165.10,54.77 L112.28,1.95 L111.57,1.33 L110.78,0.82 L109.92,0.42 L109.01,0.15 L108.08,0.01 L107.13,0.00 L102.20,0.30 L101.27,0.43 L100.36,0.68 L99.49,1.06 L98.69,1.56 L97.96,2.16 L97.33,2.87 L1.42,125.62 L0.93,126.35 L0.53,127.13 L0.24,127.96 L0.06,128.82 L0.00,129.69 L0.05,130.57 L0.21,131.43 L0.49,132.26 L0.87,133.05 L1.35,133.79 L1.92,134.45 L2.58,135.03 L29.74,156.26 L30.47,156.75 L31.25,157.15 L32.08,157.44 L32.94,157.61 L33.81,157.68 L34.69,157.63 L35.55,157.47 L36.38,157.19 L37.17,156.81 L37.90,156.33 L38.57,155.76 L39.15,155.10 L108.70,66.08Z M132.52,133.92 L109.98,111.37 L109.32,110.80 L108.59,110.31 L107.80,109.92 L106.97,109.64 L106.11,109.47 L105.24,109.41 L104.36,109.47 L103.50,109.64 L102.67,109.92 L101.89,110.31 L101.16,110.80 L100.50,111.37 L76.12,135.75 L75.54,136.41 L75.06,137.14 L74.67,137.93 L74.39,138.76 L74.22,139.62 L74.16,140.49 L74.22,141.37 L74.39,142.23 L74.67,143.06 L75.06,143.84 L75.54,144.57 L76.12,145.23 L128.94,198.05 L129.65,198.67 L130.45,199.18 L131.31,199.58 L132.21,199.85 L133.14,199.99 L134.09,200.00 L139.02,199.70 L139.96,199.57 L140.87,199.32 L141.73,198.94 L142.53,198.44 L143.26,197.84 L143.89,197.13 L239.80,74.38 L240.30,73.65 L240.69,72.87 L240.98,72.04 L241.16,71.18 L241.22,70.31 L241.17,69.43 L241.01,68.57 L240.74,67.74 L240.35,66.95 L239.87,66.21 L239.30,65.55 L238.65,64.97 L211.48,43.74 L210.76,43.25 L209.97,42.85 L209.15,42.56 L208.29,42.39 L207.41,42.32 L206.54,42.37 L205.68,42.53 L204.84,42.81 L204.05,43.19 L203.32,43.67 L202.66,44.24 L202.07,44.90 L132.52,133.92Z" fill="currentColor"/><circle cx="192.98" cy="181.00" r="19.00" fill="#39FF14"/></svg>'
};

/* ==========================================================
   Hyrja (login)
   ========================================================== */
function skylineData() {
  return D().complexes.map(c => ({ complex: c, floors: Q.floors(c.id), units: Q.units(c.id) }));
}
function renderLogin(error = '') {
  document.body.className = 'is-login';
  const firstTime = !App.intro.login;
  App.intro.login = true;
  const s = stats(D().units);
  $('#app').innerHTML = `
  <main class="login">
    <div class="login-sky ${firstTime && !error ? 'intro' : ''}" aria-hidden="true">${Plans.skyline(skylineData(), { id: 'lsky' })}</div>
    <div class="login-brand">${ICON.logo}<span>${esc(D().company.name)}</span></div>
    <div class="login-claim">
      <p class="claim-big">Çdo banesë, çdo kontratë dhe çdo pagesë, në një vend.</p>
      <p class="claim-small"><b>${D().complexes.length}</b> komplekse, <b>${s.total}</b> njësi, <b>${s.shitur}</b> të shitura</p>
    </div>
    <form class="login-card" id="login-form" autocomplete="on">
      <h1>Mirë se erdhe</h1>
      <p class="muted">Kyçu për të vazhduar te platforma.</p>
      ${error ? `<p class="form-error" role="alert">${esc(error)}</p>` : ''}
      ${field('Përdoruesi', inp('username', '', 'autocomplete="username" required autofocus'))}
      ${field('Fjalëkalimi', inp('password', '', 'type="password" autocomplete="current-password" required'))}
      <button class="btn primary wide" type="submit">Kyçu</button>
      <div class="demo-accounts">
        <p>Llogaritë për provë</p>
        <div class="demo-row">
          <button type="button" class="demo" data-fill="admin:Nallcom2026"><b>Admin</b><span>admin · Nallcom2026</span></button>
        </div>
      </div>
    </form>
  </main>`;
  const f = $('#login-form');
  $$('[data-fill]', f).forEach(b => b.addEventListener('click', () => {
    const [u, p] = b.dataset.fill.split(':'); f.username.value = u; f.password.value = p; f.requestSubmit();
  }));
  f.addEventListener('submit', e => {
    e.preventDefault();
    const u = D().users.find(x => x.username.toLowerCase() === f.username.value.trim().toLowerCase() && x.password === f.password.value);
    if (!u) return renderLogin('Përdoruesi ose fjalëkalimi është gabim.');
    App.user = u;
    try { sessionStorage.setItem('mb_user', u.id); } catch (e2) { /* */ }
    if (!location.hash || location.hash === '#') location.hash = '#/komplekset';
    renderShell();
  });
}
function logout() {
  App.user = null;
  try { sessionStorage.removeItem('mb_user'); } catch (e) { /* */ }
  history.replaceState(null, '', location.pathname);
  closeDrawer(true);
  renderLogin();
}

/* ==========================================================
   Korniza
   ========================================================== */
function renderShell() {
  document.body.className = 'is-app role-' + App.user.role;
  const nav = [
    ['komplekset', 'Paneli', true],
    ['shitjet', 'Shitjet', true],
    ['kestet', 'Këstet', true],
    ['perdoruesit', 'Përdoruesit', can.manage()],
    ['cilesimet', 'Cilësimet', can.manage()]
  ].filter(n => n[2]);
  $('#app').innerHTML = `
  <div class="shell">
    <header class="topbar">
      <a class="brand" href="#/komplekset">${ICON.logo}<span>${esc(D().company.name)}</span></a>
      <nav class="nav" aria-label="Menyja kryesore">${nav.map(([k, l]) => `<a href="#/${k}" data-nav="${k}">${l}</a>`).join('')}</nav>
      <button class="search-btn" data-act="palette">${ICON.search}<span>Kërko banesë, klient, kontratë</span><kbd>Ctrl K</kbd></button>
      <div class="me">
        <span class="avatar" aria-hidden="true">${esc(initials(App.user.name))}</span>
        <div class="me-txt"><b>${esc(App.user.name)}</b><span>${ROLE[App.user.role]}</span></div>
        <button class="icon-btn" data-act="logout" title="Dil" aria-label="Dil nga llogaria">${ICON.logout}</button>
      </div>
    </header>
    <main class="main" id="view" tabindex="-1"></main>
  </div>`;
  App._last = '';
  route(true);
}
function parseRoute() {
  const p = location.hash.replace(/^#\/?/, '').split('/');
  if (p[0] === 'k' && p[1]) return { page: 'complex', id: p[1], unit: p[2] === 'u' ? p[3] : null };
  if (['shitjet', 'kestet', 'perdoruesit', 'cilesimet'].includes(p[0])) return { page: p[0] };
  return { page: 'komplekset' };
}
function route(force) {
  if (!App.user) return renderLogin();
  const r = parseRoute();
  if ((r.page === 'perdoruesit' || r.page === 'cilesimet') && !can.manage()) { location.hash = '#/komplekset'; return; }
  App.route = r;
  const key = r.page + (r.id || '');
  const v = $('#view');
  if (force || App._last !== key) {
    const navKey = r.page === 'complex' ? 'komplekset' : r.page;
    $$('[data-nav]').forEach(a => a.classList.toggle('active', a.dataset.nav === navKey));
    const se = document.scrollingElement || document.documentElement;
    const keepScroll = App._last === key ? se.scrollTop : 0;
    const views = { komplekset: viewDashboard, complex: viewComplex, shitjet: viewSales, kestet: viewInstallments, perdoruesit: viewUsers, cilesimet: viewSettings };
    v.innerHTML = views[r.page](r);
    se.scrollTop = keepScroll;
    if (App._last !== key) countUp(v); else $$('[data-count]', v).forEach(el => el.textContent = el.dataset.fmt === 'eur' ? eur(el.dataset.count) : nf0.format(el.dataset.count));
    App._last = key;
    if (r.page === 'complex') afterComplexRender(r);
  }
  if (r.page === 'complex' && r.unit) {
    const u = Q.unit(r.unit);
    if (u && App.mode === '3d' && App.sel[r.id] !== u.floorId) selectFloor(u.floorId);
    renderDrawer(r.unit);
  } else closeDrawer(true);
}
const rerender = () => route(true);

/* ==========================================================
   Paneli kryesor
   ========================================================== */
function monthlySales() {
  const now = new Date();
  const months = [];
  for (let k = 11; k >= 0; k--) { const d = new Date(now.getFullYear(), now.getMonth() - k, 1); months.push({ key: d.getFullYear() + '-' + pad2(d.getMonth() + 1), m: d.getMonth(), y: d.getFullYear(), v: 0, n: 0 }); }
  const idx = Object.fromEntries(months.map((m, i) => [m.key, i]));
  D().units.forEach(u => { if (u.status === 'shitur' && u.sale && u.sale.contractDate) { const i = idx[u.sale.contractDate.slice(0, 7)]; if (i != null) { months[i].v += num(u.sale.total); months[i].n++; } } });
  return months;
}
function barChart(months) {
  const W = 680, H = 250, pl = 48, pr = 8, pt = 22, pb = 30;
  const max = Math.max(1, ...months.map(m => m.v));
  const step = [50e3, 100e3, 200e3, 250e3, 500e3, 1e6, 2e6].find(s => max / s <= 4) || 5e6;
  const top = Math.ceil(max / step) * step;
  const y = v => pt + (H - pt - pb) * (1 - v / top);
  const bw = (W - pl - pr) / months.length, barW = Math.min(24, bw * .55);
  let g = '';
  for (let t = 0; t <= top + 1; t += step) g += `<line x1="${pl}" x2="${W - pr}" y1="${y(t)}" y2="${y(t)}" class="grid"/><text x="${pl - 8}" y="${y(t) + 4}" text-anchor="end" class="tick">${eurK(t).replace(' €', '')}</text>`;
  const maxI = months.reduce((bi, m, i, a) => m.v > a[bi].v ? i : bi, 0);
  months.forEach((m, i) => {
    const cx = pl + bw * i + bw / 2, h = Math.max(0, y(0) - y(m.v));
    const r = Math.min(4, h);
    const x0 = cx - barW / 2, y0 = y(m.v);
    const path = h > 0 ? `M${x0} ${y(0)}V${y0 + r}Q${x0} ${y0} ${x0 + r} ${y0}H${x0 + barW - r}Q${x0 + barW} ${y0} ${x0 + barW} ${y0 + r}V${y(0)}Z` : '';
    g += `<g class="bar${i === months.length - 1 ? ' now' : ''}" data-tip="<b>${MONTHS[m.m]} ${m.y}</b><br>${eur(m.v)}<br>${m.n} kontrata"><rect x="${cx - bw / 2}" y="${pt}" width="${bw}" height="${H - pt - pb}" fill="transparent"/>${path ? `<path d="${path}"/>` : ''}</g>`;
    g += `<text x="${cx}" y="${H - 10}" text-anchor="middle" class="tick">${MON_S[m.m]}</text>`;
    if (i === maxI && m.v > 0) g += `<text x="${cx}" y="${y0 - 7}" text-anchor="middle" class="val">${eurK(m.v)}</text>`;
  });
  g += `<line x1="${pl}" x2="${W - pr}" y1="${y(0)}" y2="${y(0)}" class="axis"/>`;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Shitjet sipas muajve">${g}</svg>`;
}
function donut(s, size = 168) {
  const r = 62, c = 2 * Math.PI * r, t = s.total || 1;
  let off = 0, g = '';
  [['lire', s.lire], ['bisedime', s.bisedime], ['shitur', s.shitur]].forEach(([k, v]) => {
    if (!v) return;
    const len = c * v / t, dash = Math.max(0, len - 3);
    g += `<circle r="${r}" cx="80" cy="80" fill="none" stroke="${Plans.STATUS_FILL[k]}" stroke-width="16" stroke-dasharray="${dash} ${c - dash}" stroke-dashoffset="${-off}" transform="rotate(-90 80 80)" data-tip="<b>${{ lire: 'Të lira', bisedime: 'Në bisedime', shitur: 'Të shitura' }[k]}</b><br>${v} njësi, ${Math.round(v / t * 100)}%"/>`;
    off += len;
  });
  const pct = Math.round(s.shitur / t * 100);
  return `<svg class="donut" viewBox="0 0 160 160" width="${size}" height="${size}" role="img" aria-label="${pct}% të shitura"><circle r="${r}" cx="80" cy="80" fill="none" stroke="currentColor" stroke-opacity=".07" stroke-width="16"/>${g}<text x="80" y="80" text-anchor="middle" class="d-big">${pct}%</text><text x="80" y="100" text-anchor="middle" class="d-small">të shitura</text></svg>`;
}
const legend = s => `<ul class="legend">
  <li><i class="sw s-lire"></i><span>Të lira</span><b>${s.lire}</b></li>
  <li><i class="sw s-bisedime"></i><span>Në bisedime</span><b>${s.bisedime}</b></li>
  <li><i class="sw s-shitur"></i><span>Të shitura</span><b>${s.shitur}</b></li></ul>`;
function segBar(s) {
  const t = s.total || 1;
  return `<div class="seg" role="img" aria-label="${s.lire} të lira, ${s.bisedime} në bisedime, ${s.shitur} të shitura"><i class="s-lire" style="flex:${s.lire / t}"></i><i class="s-bisedime" style="flex:${s.bisedime / t}"></i><i class="s-shitur" style="flex:${s.shitur / t}"></i></div>`;
}

function viewDashboard() {
  const cs = D().complexes;
  const s = stats(D().units);
  const today = todayISO();
  const overdue = allInstallments().filter(x => !x.i.paid && x.i.due < today);
  const overdueSum = overdue.reduce((a, x) => a + num(x.i.amount), 0);
  const months = monthlySales();
  const thisMonth = months[months.length - 1];
  const firstName = App.user.name.split(' ')[0];
  const intro = !App.intro.dash; App.intro.dash = true;
  return `
  <section class="hero">
    <div class="hero-text">
      <p class="hero-date">${longDate()}</p>
      <h1>${greeting()}, ${esc(firstName)}.</h1>
      <p class="lead">${s.lire} njësi janë në shitje në ${cs.length} komplekse.${thisMonth.n === 1 ? ` Këtë muaj është nënshkruar 1 kontratë me vlerë ${eur(thisMonth.v)}.` : thisMonth.n ? ` Këtë muaj janë nënshkruar ${thisMonth.n} kontrata me vlerë ${eur(thisMonth.v)}.` : ''}${s.bisedime === 1 ? ' 1 klient është në bisedime.' : s.bisedime ? ` ${s.bisedime} klientë janë në bisedime.` : ''}</p>
    </div>
    <div class="hero-sky ${intro ? 'intro' : ''}">${cs.length ? Plans.skyline(skylineData(), { id: 'dsky' }) : ''}</div>
  </section>

  <section class="kpis">
    <div class="kpi kpi-main"><span>Vlera e kontratave</span><b data-count="${Math.round(s.soldValue)}" data-fmt="eur">${eur(s.soldValue)}</b><small>${s.shitur} kontrata, ${nf0.format(s.soldArea)} m² të shitura</small></div>
    <div class="kpi"><span>Paguar deri tani</span><b data-count="${Math.round(s.paid)}" data-fmt="eur">${eur(s.paid)}</b><div class="kbar"><i style="width:${s.soldValue ? (s.paid / s.soldValue * 100).toFixed(1) : 0}%"></i></div><small>${s.soldValue ? Math.round(s.paid / s.soldValue * 100) : 0}% e vlerës së kontratave</small></div>
    <div class="kpi"><span>Mbetet për t'u arkëtuar</span><b data-count="${Math.round(s.remaining)}" data-fmt="eur">${eur(s.remaining)}</b><small>Njësitë e pashitura vlejnë ${eurK(s.freeValue)}</small></div>
    <a class="kpi ${overdue.length ? 'warn' : 'ok'}" href="#/kestet"><span>Këste të vonuara</span><b data-count="${overdue.length}">${overdue.length}</b><small>${overdue.length ? eur(overdueSum) + ' pa u paguar' : 'Të gjitha pagesat janë në rregull'}</small></a>
  </section>

  <section class="grid-2">
    <div class="card">
      <header class="card-head"><div><h2>Shitjet sipas muajve</h2><p class="muted">Vlera e kontratave të nënshkruara, 12 muajt e fundit</p></div></header>
      ${barChart(months)}
    </div>
    <div class="card ring-card">
      <header class="card-head"><div><h2>Gjendja e njësive</h2><p class="muted">${s.total} njësi në të gjitha komplekset</p></div></header>
      <div class="ring-wrap">${donut(s)}${legend(s)}</div>
    </div>
  </section>

  <section class="card">
    <header class="card-head"><div><h2>Komplekset</h2><p class="muted">Kliko një kompleks për ta parë në 3D</p></div>
      ${can.manage() ? `<button class="btn primary" data-act="add-complex">${ICON.plus} Shto kompleks</button>` : ''}</header>
    ${cs.length ? `<div class="cx-list">${cs.map(c => {
      const fl = Q.floors(c.id), us = Q.units(c.id), st = stats(us);
      const shopF = fl.filter(f => f.kind === 'dyqan').length, resF = fl.length - shopF;
      return `<a class="cx-row" href="#/k/${c.id}" style="--cx:${esc(c.color)}">
        <div class="cx-thumb">${Plans.iso(c, fl, us, { ground: false, trees: false, pad: 1, id: 'th' + c.id })}</div>
        <div class="cx-name"><h3>${esc(c.name)}</h3><p class="muted">${esc(c.address || '')}</p><p class="muted small">${shopF ? shopF + ' kate dyqane, ' : ''}${resF} kate banimi${c.deliveryYear ? ', dorëzimi ' + esc(c.deliveryYear) : ''}</p></div>
        <div class="cx-prog">${segBar(st)}<p><b class="t-lire">${st.lire}</b> të lira <b class="t-bisedime">${st.bisedime}</b> në bisedime <b class="t-shitur">${st.shitur}</b> të shitura</p></div>
        <div class="cx-val"><span class="muted small">Kontratat</span><b>${eur(st.soldValue)}</b></div>
        <span class="cx-go">${ICON.arrow}</span>
      </a>`;
    }).join('')}</div>` : `<div class="empty"><p>Nuk ka ende asnjë kompleks.</p>${can.manage() ? `<button class="btn primary" data-act="add-complex">${ICON.plus} Shto kompleksin e parë</button>` : '<p class="muted">Administratori duhet të shtojë komplekset.</p>'}</div>`}
  </section>

  <section class="card">
    <header class="card-head"><h2>Aktiviteti i fundit</h2></header>
    ${activityList(D().log.slice(0, 8))}
  </section>`;
}
function activityList(list, tight) {
  if (!list.length) return '<p class="muted">Ende nuk ka aktivitet.</p>';
  return `<ul class="activity ${tight ? 'tight' : ''}">${list.map(l => {
    const u = l.unitId ? Q.unit(l.unitId) : null, c = l.complexId ? Q.complex(l.complexId) : null;
    return `<li><span class="avatar sm" aria-hidden="true">${esc(initials(l.user))}</span><div><p><b>${esc(l.user)}</b> ${esc(l.text)}${c && !tight ? `, <a href="#/k/${c.id}${u ? '/u/' + u.id : ''}">${esc(c.name)}</a>` : ''}</p><time>${fmtDT(l.at)}</time></div></li>`;
  }).join('')}</ul>`;
}

/* ==========================================================
   Kompleksi: 3D dhe plani i katit
   ========================================================== */
function viewComplex(r) {
  const c = Q.complex(r.id);
  if (!c) return `<div class="empty"><p>Ky kompleks nuk ekziston më.</p><a class="btn" href="#/komplekset">Kthehu te paneli</a></div>`;
  const fl = Q.floors(c.id), us = Q.units(c.id), s = stats(us);
  if (!App.sel[c.id] || !Q.floor(App.sel[c.id])) {
    const withFree = fl.find(f => f.kind === 'banim' && Q.floorUnits(f.id).some(u => u.status === 'lire'));
    App.sel[c.id] = (withFree || fl[0] || {}).id;
  }
  const roomsInUse = [...new Set(us.filter(u => u.kind === 'banese').map(u => u.rooms))].sort();
  const f = App.filters;
  const intro = !App.intro[c.id]; App.intro[c.id] = true;
  const is3d = App.mode === '3d';
  return `
  <header class="page-head">
    <div>
      <a class="back" href="#/komplekset">${ICON.back} Paneli</a>
      <h1>${esc(c.name)}</h1>
      <p class="muted">${[esc(c.address), c.deliveryYear ? 'dorëzimi ' + esc(c.deliveryYear) : ''].filter(Boolean).join(', ')}</p>
    </div>
    <div class="head-actions">
      <div class="seg-toggle" role="group" aria-label="Pamja">
        <button class="${is3d ? 'on' : ''}" data-act="mode" data-v="3d" aria-pressed="${is3d}">${ICON.cube} 3D</button>
        <button class="${!is3d ? 'on' : ''}" data-act="mode" data-v="tabela" aria-pressed="${!is3d}">${ICON.grid} Të gjitha katet</button>
      </div>
      ${can.manage() ? `<button class="btn" data-act="edit-complex" data-id="${c.id}">${ICON.edit} Ndrysho</button>
      <button class="btn" data-act="add-floor" data-id="${c.id}">${ICON.plus} Shto kat</button>
      <button class="icon-btn danger-text" data-act="delete-complex" data-id="${c.id}" title="Fshi kompleksin" aria-label="Fshi kompleksin">${ICON.trash}</button>` : ''}
    </div>
  </header>

  <div class="cx-layout ${is3d ? 'm-3d' : 'm-tab'}" style="--cx:${esc(c.color)}">
    ${is3d ? `
    <section class="stage" aria-label="Ndërtesa në 3D">
      <div class="stage-iso ${intro ? 'intro' : ''}">${fl.length ? Plans.iso(c, fl, us, { labels: true, interactive: true, flip: !!App.flip[c.id], id: 'cx' }) : '<div class="empty"><p>Ky kompleks nuk ka ende kate.</p></div>'}</div>
      <div class="stage-legend"><span><i class="sw s-lire"></i>E lirë</span><span><i class="sw s-bisedime"></i>Në bisedime</span><span><i class="sw s-shitur"></i>E shitur</span></div>
      <button class="stage-rot btn glass sm" data-act="flip" data-id="${c.id}">${ICON.rotate} Rrotullo</button>
      <p class="stage-hint">Kliko një kat për ta nxjerrë, ose një dritare për të hapur banesën. Shigjetat lart e poshtë ndërrojnë katin.</p>
      <nav class="rail" aria-label="Katet">${fl.map(fr => {
        const st = stats(Q.floorUnits(fr.id));
        return `<button class="rail-b${fr.kind === 'dyqan' ? ' shop' : ''}" data-act="floor" data-id="${fr.id}" data-tip-floor="${fr.id}" aria-label="${esc(floorName(fr))}"><span>${fr.kind === 'dyqan' ? 'D' : ''}${fr.number}</span>${segBar(st)}</button>`;
      }).join('')}</nav>
    </section>` : `
    <section class="matrix" aria-label="Të gjitha katet">${fl.map(fr => floorRow(fr, r.unit)).join('') || '<div class="empty"><p>Ky kompleks nuk ka ende kate.</p></div>'}</section>`}

    <aside class="side">
      ${is3d ? `<div class="card floor-card" id="floor-card"></div>` : ''}
      <div class="card">
        <header class="card-head"><h2>Gjendja e kompleksit</h2></header>
        <div class="ring-wrap sm">${donut(s, 128)}${legend(s)}</div>
        <dl class="kv">
          <div><dt>Vlera e kontratave</dt><dd>${eur(s.soldValue)}</dd></div>
          <div><dt>Paguar</dt><dd>${eur(s.paid)}</dd></div>
          <div><dt>Mbetet</dt><dd>${eur(s.remaining)}</dd></div>
          <div><dt>Vlera e njësive të pashitura</dt><dd>${eur(s.freeValue)}</dd></div>
        </dl>
      </div>
      <div class="card filters" id="filters">
        <header class="card-head"><h2>Filtro</h2></header>
        <div class="chips" role="group" aria-label="Statusi">
          ${[['all', 'Të gjitha'], ['lire', 'Të lira'], ['bisedime', 'Në bisedime'], ['shitur', 'Të shitura']].map(([k, l]) => `<button class="chip ${f.status === k ? 'on' : ''} ${k !== 'all' ? 'c-' + k : ''}" data-act="filter-status" data-v="${k}" aria-pressed="${f.status === k}">${k !== 'all' ? `<i class="sw s-${k}"></i>` : ''}${l}</button>`).join('')}
        </div>
        <div class="fgrid two">
          ${field('Lloji', sel('f-kind', [['all', 'Të gjitha'], ['banese', 'Banesa'], ['dyqan', 'Dyqane']], f.kind, 'data-filter="kind"'))}
          ${field('Struktura', sel('f-rooms', [['all', 'Të gjitha'], ...roomsInUse.map(k => [k, Plans.label(k)])], f.rooms, 'data-filter="rooms"'))}
        </div>
        ${field('Kërko numrin ose klientin', inp('f-q', f.q, 'type="search" data-filter="q" placeholder="p.sh. 63 ose Gashi"'))}
      </div>
      ${c.image ? `<figure class="card photo"><img src="${c.image}" alt="Fotografia e ${esc(c.name)}"></figure>` : ''}
      ${c.description ? `<div class="card"><header class="card-head"><h2>Përshkrimi</h2></header><p class="desc">${esc(c.description)}</p></div>` : ''}
    </aside>
  </div>`;
}
function afterComplexRender(r) {
  if (App.mode === '3d') {
    const fid = App.sel[r.id];
    if (fid) selectFloor(fid, true);
  }
  applyFilters();
}
function floorCard(fr) {
  const us = Q.floorUnits(fr.id), st = stats(us);
  return `<header class="card-head">
      <div><h2>${esc(floorName(fr))}</h2><p class="muted">${us.length} ${fr.kind === 'dyqan' ? 'dyqane' : 'njësi'}: ${st.lire} të lira, ${st.bisedime} në bisedime, ${st.shitur} të shitura</p></div>
      ${can.manage() ? `<div class="tools">
        <button class="icon-btn" data-act="add-unit" data-id="${fr.id}" title="Shto njësi" aria-label="Shto njësi në këtë kat">${ICON.plus}</button>
        <button class="icon-btn" data-act="edit-floor" data-id="${fr.id}" title="Ndrysho katin" aria-label="Ndrysho katin">${ICON.edit}</button>
        <button class="icon-btn" data-act="delete-floor" data-id="${fr.id}" title="Fshi katin" aria-label="Fshi katin">${ICON.trash}</button></div>` : ''}
    </header>
    ${us.length ? Plans.floorPlate(fr, us, { flip: !!App.flip[fr.complexId] }) : '<div class="empty small"><p>Ky kat nuk ka njësi.</p></div>'}
    <p class="muted small plate-hint">Kliko një banesë për të parë planin dhe kontratën.</p>`;
}
function selectFloor(fid, instant) {
  const fr = Q.floor(fid); if (!fr) return;
  App.sel[fr.complexId] = fid;
  const svg = $('.stage-iso svg');
  if (svg) {
    const prev = svg.querySelector('.iso-floor.sel');
    const g = svg.querySelector(`.iso-floor[data-floor="${fid}"]`);
    if (prev && prev !== g) prev.classList.remove('sel');
    if (g && !g.classList.contains('sel')) {
      g.parentNode.appendChild(g);
      if (instant) g.classList.add('sel', 'no-tr');
      else { g.getBoundingClientRect(); g.classList.add('sel'); }
      if (instant) requestAnimationFrame(() => requestAnimationFrame(() => g.classList.remove('no-tr')));
    }
  }
  $$('.rail-b').forEach(b => b.classList.toggle('on', b.dataset.id === fid));
  const card = $('#floor-card');
  if (card) { card.innerHTML = floorCard(fr); applyFilters(); }
}
function floorRow(fr, openUnit) {
  const us = Q.floorUnits(fr.id);
  const free = us.filter(u => u.status === 'lire').length;
  const shop = fr.kind === 'dyqan';
  return `<div class="floor ${shop ? 'shop' : ''}" data-floor="${fr.id}">
    <div class="fl-label"><b>${shop ? 'D' : ''}${fr.number}</b><span>${shop ? 'Dyqane' : (free ? free + ' të lira' : 'Asnjë e lirë')}</span></div>
    <div class="fl-units">
      ${us.map(u => `<button class="unit s-${u.status}${u.id === openUnit ? ' open' : ''}" data-unit="${u.id}" aria-label="${esc(unitName(u))}, ${statusLabel(u)}, ${u.area} m²">
        <span class="u-no">${esc(u.number)}</span><span class="u-meta">${nf2.format(u.area)} m², ${u.kind === 'dyqan' ? 'lokal' : esc(Plans.label(u.rooms))}</span>
      </button>`).join('') || '<span class="fl-empty">Pa njësi</span>'}
    </div>
    ${can.manage() ? `<div class="fl-tools">
      <button class="icon-btn" data-act="add-unit" data-id="${fr.id}" title="Shto njësi" aria-label="Shto njësi në katin ${fr.number}">${ICON.plus}</button>
      <button class="icon-btn" data-act="edit-floor" data-id="${fr.id}" title="Ndrysho katin" aria-label="Ndrysho katin ${fr.number}">${ICON.edit}</button>
      <button class="icon-btn" data-act="delete-floor" data-id="${fr.id}" title="Fshi katin" aria-label="Fshi katin ${fr.number}">${ICON.trash}</button>
    </div>` : ''}
  </div>`;
}
function applyFilters() {
  const f = App.filters, q = f.q.trim().toLowerCase();
  $$('#view [data-unit]').forEach(b => {
    const u = Q.unit(b.dataset.unit); if (!u) return;
    let ok = (f.status === 'all' || u.status === f.status) && (f.kind === 'all' || u.kind === f.kind) && (f.rooms === 'all' || u.rooms === f.rooms);
    if (ok && q) ok = [u.number, u.sale ? clientName(u.sale) : '', u.negotiation ? u.negotiation.clientName : ''].join(' ').toLowerCase().includes(q);
    b.classList.toggle('dim', !ok);
  });
}

/* ==========================================================
   Paneli i njësisë
   ========================================================== */
function ringGauge(pct) {
  const r = 26, c = 2 * Math.PI * r;
  return `<svg class="gauge" viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><circle cx="32" cy="32" r="${r}" fill="none" stroke="currentColor" stroke-opacity=".1" stroke-width="6"/><circle cx="32" cy="32" r="${r}" fill="none" stroke="${Plans.STATUS_FILL.lire}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${c * pct} ${c}" transform="rotate(-90 32 32)"/><text x="32" y="36" text-anchor="middle">${Math.round(pct * 100)}%</text></svg>`;
}
function renderDrawer(unitId) {
  const u = Q.unit(unitId);
  if (!u) return closeDrawer(true);
  const c = Q.complex(u.complexId), f = Q.floor(u.floorId);
  const root = $('#drawer-root');
  const body0 = root.querySelector('.drawer-body');
  const prevScroll = body0 && root.dataset.focused === unitId ? body0.scrollTop : 0;
  const listTotal = num(u.area) * num(u.pricePerM2);
  const sale = u.sale, t = saleTotals(sale);
  const history = D().log.filter(l => l.unitId === u.id).slice(0, 6);
  const today = todayISO();
  $$('#view [data-unit]').forEach(el => el.classList.toggle('open', el.dataset.unit === unitId));

  let actions = '';
  if (can.sell()) {
    if (u.status === 'lire') actions += `<button class="btn primary" data-act="sell" data-id="${u.id}">Regjistro shitjen</button><button class="btn" data-act="negotiate" data-id="${u.id}">Shëno në bisedime</button>`;
    if (u.status === 'bisedime') actions += `<button class="btn primary" data-act="sell" data-id="${u.id}">Përfundo shitjen</button><button class="btn" data-act="negotiate" data-id="${u.id}">Ndrysho bisedimet</button><button class="btn ghost" data-act="release" data-id="${u.id}">Liroje</button>`;
    if (u.status === 'shitur') actions += `<button class="btn" data-act="edit-sale" data-id="${u.id}">${ICON.edit} Ndrysho kontratën</button>`;
  }
  if (u.status === 'shitur') actions += `<button class="btn ghost" data-act="print-sale" data-id="${u.id}">${ICON.print} Printo</button>`;
  if (can.manage()) {
    actions += `<button class="btn ghost" data-act="edit-unit" data-id="${u.id}">${ICON.edit} Të dhënat dhe plani</button>`;
    if (u.status === 'shitur') actions += `<button class="btn ghost danger-text" data-act="cancel-sale" data-id="${u.id}">Anulo shitjen</button>`;
  }

  const priceBlock = u.status === 'shitur' && sale ? `
    <div class="price-block">
      <div><span class="muted">Shitur për</span><b class="price">${eur(sale.total)}</b><span class="muted small">${eur2(sale.pricePerM2)} për m², kontrata ${esc(sale.contractNo || '')}</span></div>
      <div class="gauge-wrap">${ringGauge(t.pct)}<span class="muted small">paguar</span></div>
    </div>` : `
    <div class="price-block">
      <div><span class="muted">Çmimi në listë</span><b class="price">${eur(listTotal)}</b><span class="muted small">${eur2(u.pricePerM2)} për m²</span></div>
      ${u.status === 'bisedime' && u.negotiation && u.negotiation.offeredPrice ? `<div class="offer"><span class="muted small">Oferta e klientit</span><b>${eur(num(u.negotiation.offeredPrice) * num(u.area))}</b><span class="muted small">${eur2(u.negotiation.offeredPrice)} për m²</span></div>` : ''}
    </div>`;

  root.innerHTML = `
  <div class="drawer-back" data-act="close-drawer"></div>
  <aside class="drawer s-${u.status}" role="dialog" aria-modal="true" aria-label="${esc(unitName(u))}">
    <header class="drawer-head">
      <div>
        <p class="dh-sub">${esc(c ? c.name : '')}, ${esc(floorName(f))}</p>
        <h2>${esc(unitName(u))}</h2>
      </div>
      ${pill(u)}
      <button class="icon-btn" data-act="close-drawer" aria-label="Mbyll">${ICON.x}</button>
    </header>
    <div class="drawer-body">
      <figure class="plan-box"><button class="plan-btn" data-act="plan-zoom" data-id="${u.id}" aria-label="Zmadho planin">${planHtml(u)}<span class="zoom-hint">${ICON.zoom} Zmadho planin</span></button></figure>
      ${priceBlock}
      <ul class="facts-chips">
        <li><span>Sipërfaqja</span><b>${m2(u.area)}</b></li>
        <li><span>Struktura</span><b>${u.kind === 'dyqan' ? 'Lokal' : esc(Plans.label(u.rooms))}</b></li>
        <li><span>Kati</span><b>${f ? (f.kind === 'dyqan' ? 'D' : '') + f.number : '—'}</b></li>
        <li><span>Orientimi</span><b>${esc(u.orientation || '—')}</b></li>
      </ul>
      ${u.note ? `<p class="note">${esc(u.note)}</p>` : ''}
      ${actions ? `<div class="actions">${actions}</div>` : ''}

      ${u.status === 'bisedime' && u.negotiation ? `
      <section class="sect">
        <h3>Bisedimet</h3>
        <div class="person"><span class="avatar">${esc(initials(u.negotiation.clientName))}</span><div><b>${esc(u.negotiation.clientName)}</b><span class="muted small">${esc(u.negotiation.phone || 'Pa telefon')}</span></div><span class="muted small">${fmtDate(u.negotiation.date)}</span></div>
        ${u.negotiation.note ? `<p class="note">${esc(u.negotiation.note)}</p>` : ''}
        <p class="muted small">Regjistruar nga ${esc(u.negotiation.by || '—')}</p>
      </section>` : ''}

      ${u.status === 'shitur' && sale ? `
      <section class="sect">
        <h3>Blerësi</h3>
        <div class="person"><span class="avatar">${esc(initials(clientName(sale)))}</span><div><b>${esc(clientName(sale))}</b><span class="muted small">${esc(sale.client.phone || '')}${sale.client.email ? ', ' + esc(sale.client.email) : ''}</span></div></div>
        <dl class="facts">
          <div><dt>Nr. personal</dt><dd>${esc(sale.client.personalNo || '—')}</dd></div>
          <div><dt>Adresa</dt><dd>${esc([sale.client.address, sale.client.city].filter(Boolean).join(', ') || '—')}</dd></div>
        </dl>
      </section>
      <section class="sect">
        <h3>Kontrata dhe pagesa</h3>
        <dl class="facts">
          <div><dt>Data e kontratës</dt><dd>${fmtDate(sale.contractDate)}</dd></div>
          <div><dt>Data e dorëzimit</dt><dd>${fmtDate(sale.deliveryDate)}</dd></div>
          <div><dt>Mënyra e pagesës</dt><dd>${esc(PAY[sale.paymentType] || '')}${sale.bank ? ', ' + esc(sale.bank) : ''}</dd></div>
          <div><dt>Avansi</dt><dd>${eur(sale.downPayment)}</dd></div>
          <div><dt>Paguar</dt><dd class="t-lire">${eur(t.paid)}</dd></div>
          <div><dt>Mbetet</dt><dd>${eur(t.remaining)}</dd></div>
        </dl>
        ${num(sale.discount) ? `<p class="muted small">Zbritje e dhënë: ${eur(sale.discount)}</p>` : ''}
        ${(sale.installments || []).length ? `
        <div class="timeline">${sale.installments.map((i, k) => {
          const late = !i.paid && i.due < today;
          const cls = i.paid ? 'paid' : late ? 'late' : 'open';
          const lbl = i.paid ? 'Paguar ' + fmtDate(i.paidDate) : late ? 'Vonuar' : 'Pa paguar';
          return `<div class="tl ${cls}"><i></i><span class="tl-n">${k + 1}</span><span class="tl-d">${fmtDate(i.due)}</span><b class="tl-a">${eur(i.amount)}</b>
            ${can.sell() ? `<button class="tag ${cls}" data-act="toggle-inst" data-id="${u.id}" data-i="${i.id}" title="Kliko për ta ndryshuar">${lbl}</button>` : `<span class="tag ${cls}">${lbl}</span>`}</div>`;
        }).join('')}</div>` : ''}
        ${sale.terms ? `<h4>Pikat e kontratës</h4><ol class="terms">${sale.terms.split('\n').filter(x => x.trim()).map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}
        ${sale.notes ? `<h4>Shënime</h4><p class="note">${esc(sale.notes)}</p>` : ''}
        <p class="muted small">Shitur nga ${esc(sale.soldBy || '—')}</p>
      </section>` : ''}

      ${history.length ? `<section class="sect"><h3>Historiku</h3>${activityList(history, true)}</section>` : ''}
    </div>
  </aside>`;
  document.body.classList.add('drawer-open');
  const body = root.querySelector('.drawer-body');
  if (body) body.scrollTop = prevScroll;
  if (root.dataset.focused !== unitId) { root.dataset.focused = unitId; const cb = root.querySelector('.drawer-head .icon-btn'); if (cb) cb.focus({ preventScroll: true }); }
}
function closeDrawer(silent) {
  const root = $('#drawer-root');
  if (!root.children.length) return;
  root.innerHTML = ''; delete root.dataset.focused;
  document.body.classList.remove('drawer-open');
  $$('#view [data-unit].open').forEach(el => el.classList.remove('open'));
  if (!silent && App.route && App.route.page === 'complex') location.hash = '#/k/' + App.route.id;
}

/* ==========================================================
   Kërkimi i shpejtë (Ctrl+K)
   ========================================================== */
function openPalette() {
  if ($('.palette-back')) return;
  const back = document.createElement('div');
  back.className = 'palette-back';
  back.innerHTML = `<div class="palette" role="dialog" aria-modal="true" aria-label="Kërko">
    <div class="pal-in">${ICON.search}<input type="text" placeholder="Shkruaj numrin e banesës, emrin e klientit ose kontratën…" aria-label="Kërko" autocomplete="off"><kbd>Esc</kbd></div>
    <div class="pal-list" role="listbox"></div>
  </div>`;
  document.body.appendChild(back);
  const input = back.querySelector('input'), list = back.querySelector('.pal-list');
  let items = [], active = 0;
  const close = () => back.remove();
  const go = it => { close(); location.hash = it.href; };
  const build = q => {
    q = q.trim().toLowerCase();
    const res = [];
    const pages = [['#/komplekset', 'Paneli'], ['#/shitjet', 'Shitjet dhe kontratat'], ['#/kestet', 'Këstet'], ...(can.manage() ? [['#/perdoruesit', 'Përdoruesit'], ['#/cilesimet', 'Cilësimet']] : [])];
    D().complexes.filter(c => !q || c.name.toLowerCase().includes(q)).forEach(c => res.push({ g: 'Komplekset', href: '#/k/' + c.id, t: c.name, s: c.address || '', dot: null }));
    if (q) {
      D().units.forEach(u => {
        const cn = u.sale ? clientName(u.sale) : u.negotiation ? u.negotiation.clientName : '';
        const hay = [u.number.toLowerCase(), cn.toLowerCase(), u.sale ? (u.sale.contractNo || '').toLowerCase() : ''];
        const hit = hay[0] === q || hay[0].startsWith(q) || hay[1].includes(q) || hay[2].includes(q);
        if (!hit) return;
        const c = Q.complex(u.complexId), f = Q.floor(u.floorId);
        res.push({ g: 'Banesat dhe klientët', href: `#/k/${u.complexId}/u/${u.id}`, t: unitName(u) + (cn ? ', ' + cn : ''), s: `${c ? c.name : ''}, ${floorName(f)}, ${m2(u.area)}`, dot: u.status });
      });
    }
    pages.filter(([, l]) => !q || l.toLowerCase().includes(q)).forEach(([h, l]) => res.push({ g: 'Faqet', href: h, t: l, s: '', dot: null }));
    items = res.slice(0, 14); active = 0;
    let lastG = '';
    list.innerHTML = items.map((it, i) => { const head = it.g !== lastG ? `<p class="pal-g">${it.g}</p>` : ''; lastG = it.g; return `${head}<button class="pal-it${i === 0 ? ' on' : ''}" data-i="${i}" role="option">${it.dot ? `<i class="sw s-${it.dot}"></i>` : '<i class="sw none"></i>'}<span><b>${esc(it.t)}</b>${it.s ? `<small>${esc(it.s)}</small>` : ''}</span></button>`; }).join('') || '<p class="pal-empty">Asgjë nuk u gjet.</p>';
  };
  const mark = () => $$('.pal-it', list).forEach((b, i) => { b.classList.toggle('on', i === active); if (i === active) b.scrollIntoView({ block: 'nearest' }); });
  input.addEventListener('input', () => build(input.value));
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); active = Math.min(items.length - 1, active + 1); mark(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); active = Math.max(0, active - 1); mark(); }
    else if (e.key === 'Enter' && items[active]) go(items[active]);
    else if (e.key === 'Escape') { e.stopPropagation(); close(); }
  });
  list.addEventListener('click', e => { const b = e.target.closest('.pal-it'); if (b) go(items[+b.dataset.i]); });
  back.addEventListener('mousedown', e => { if (e.target === back) close(); });
  build('');
  input.focus();
}

/* ---------- Tooltip ---------- */
function unitTip(u) {
  const f = Q.floor(u.floorId);
  let extra = '';
  if (u.status === 'shitur' && u.sale) extra = `Shitur te ${esc(clientName(u.sale))}<br>${eur(u.sale.total)}, ${eur2(u.sale.pricePerM2)}/m²`;
  else if (u.status === 'bisedime' && u.negotiation) extra = `Në bisedime me ${esc(u.negotiation.clientName)}<br>Çmimi në listë ${eur(num(u.area) * num(u.pricePerM2))}`;
  else extra = `${eur(num(u.area) * num(u.pricePerM2))}, ${eur2(u.pricePerM2)}/m²`;
  return `<div class="tip-h"><b>${esc(unitName(u))}</b><span class="pill s-${u.status} xs"><i></i>${statusLabel(u)}</span></div><p>${m2(u.area)}, ${u.kind === 'dyqan' ? 'lokal' : esc(Plans.label(u.rooms))}, ${esc(floorName(f))}</p><p>${extra}</p>`;
}
function floorTip(fr) {
  const st = stats(Q.floorUnits(fr.id));
  return `<div class="tip-h"><b>${esc(floorName(fr))}</b></div><p><span class="t-lire">${st.lire} të lira</span>, <span class="t-bisedime">${st.bisedime} në bisedime</span>, <span class="t-shitur">${st.shitur} të shitura</span></p>`;
}
const Tip = {
  el: null,
  show(html, e) {
    if (!this.el) { this.el = document.createElement('div'); this.el.className = 'tip'; this.el.setAttribute('role', 'tooltip'); document.body.appendChild(this.el); }
    this.el.innerHTML = html; this.el.classList.add('on'); this.move(e);
  },
  move(e) {
    if (!this.el) return;
    const w = this.el.offsetWidth, h = this.el.offsetHeight;
    let x = e.clientX + 16, y = e.clientY + 16;
    if (x + w > innerWidth - 8) x = e.clientX - w - 16;
    if (y + h > innerHeight - 8) y = e.clientY - h - 16;
    this.el.style.transform = `translate(${x}px, ${y}px)`;
  },
  hide() { if (this.el) this.el.classList.remove('on'); }
};
document.addEventListener('mouseover', e => {
  if (!App.user) return;
  const t = e.target;
  const un = t.closest && t.closest('#view [data-unit]');
  if (un) { const u = Q.unit(un.dataset.unit); if (u) return Tip.show(unitTip(u), e); }
  const fl = t.closest && (t.closest('#view .iso-floor') || t.closest('[data-tip-floor]'));
  if (fl) { const fr = Q.floor(fl.dataset.floor || fl.dataset.tipFloor); if (fr) return Tip.show(floorTip(fr), e); }
  const dt = t.closest && t.closest('[data-tip]');
  if (dt) return Tip.show(dt.dataset.tip, e);
  const sk = t.closest && t.closest('.sky-b');
  if (sk) { const c = Q.complex(sk.dataset.complex); if (c) { const st = stats(Q.units(c.id)); return Tip.show(`<div class="tip-h"><b>${esc(c.name)}</b></div><p><span class="t-lire">${st.lire} të lira</span>, <span class="t-bisedime">${st.bisedime} në bisedime</span>, <span class="t-shitur">${st.shitur} të shitura</span></p><p class="muted">Kliko për ta hapur në 3D</p>`, e); } }
  Tip.hide();
});
document.addEventListener('mousemove', e => { if (Tip.el && Tip.el.classList.contains('on')) Tip.move(e); });
document.addEventListener('scroll', () => Tip.hide(), true);

/* ==========================================================
   Formularët: shitja, bisedimet
   ========================================================== */
function nextContractNo() {
  const y = new Date().getFullYear();
  let max = 100;
  D().units.forEach(u => { if (u.sale && u.sale.contractNo) { const m = /(\d+)$/.exec(u.sale.contractNo); if (m) max = Math.max(max, +m[1]); } });
  return `K-${y}-${max + 1}`;
}

function saleForm(u) {
  const editing = !!u.sale;
  const neg = u.negotiation;
  const s = editing ? JSON.parse(JSON.stringify(u.sale)) : {
    contractNo: nextContractNo(),
    client: { firstName: neg ? neg.clientName.split(' ')[0] : '', lastName: neg ? neg.clientName.split(' ').slice(1).join(' ') : '', personalNo: '', phone: neg ? neg.phone : '', email: '', address: '', city: '' },
    pricePerM2: neg && neg.offeredPrice ? neg.offeredPrice : u.pricePerM2, area: u.area, discount: 0, total: 0,
    contractDate: todayISO(), deliveryDate: '', paymentType: 'keste', bank: '', downPayment: 0, installments: [], terms: TERM_PRESETS.slice(0, 2).join('\n'), notes: ''
  };
  let inst = (s.installments || []).map(i => ({ ...i }));
  const c = Q.complex(u.complexId), f = Q.floor(u.floorId);

  const body = `
  <div class="sale-head">
    <div><b>${esc(unitName(u))}</b><span>${esc(c.name)}, ${esc(floorName(f))}, ${m2(u.area)}</span></div>
    <span class="muted small">Çmimi në listë ${eur2(u.pricePerM2)} / m²</span>
  </div>
  <fieldset class="fs"><legend>Të dhënat e klientit</legend>
    <div class="fgrid">
      ${field('Emri *', inp('firstName', s.client.firstName, 'required'))}
      ${field('Mbiemri *', inp('lastName', s.client.lastName, 'required'))}
      ${field('Numri personal', inp('personalNo', s.client.personalNo, 'inputmode="numeric"'))}
      ${field('Telefoni *', inp('phone', s.client.phone, 'type="tel" required'))}
      ${field('Email', inp('email', s.client.email, 'type="email"'))}
      ${field('Qyteti', inp('city', s.client.city))}
      ${field('Adresa', inp('address', s.client.address), 'span2')}
    </div>
  </fieldset>
  <fieldset class="fs"><legend>Çmimi</legend>
    <div class="fgrid three">
      ${field('Sipërfaqja (m²)', inp('area', s.area, 'inputmode="decimal" data-calc'))}
      ${field('Çmimi për m² që paguan klienti (€) *', inp('pricePerM2', s.pricePerM2, 'inputmode="decimal" required data-calc'))}
      ${field('Zbritje (€)', inp('discount', s.discount || 0, 'inputmode="decimal" data-calc'))}
    </div>
    <p class="total-line">Çmimi total: <b data-total>0 €</b></p>
  </fieldset>
  <fieldset class="fs"><legend>Kontrata</legend>
    <div class="fgrid three">
      ${field('Nr. i kontratës', inp('contractNo', s.contractNo))}
      ${field('Data e kontratës *', inp('contractDate', s.contractDate, 'type="date" required'))}
      ${field('Data e dorëzimit të banesës', inp('deliveryDate', s.deliveryDate, 'type="date"'))}
    </div>
  </fieldset>
  <fieldset class="fs"><legend>Si janë marrë vesh për pagesë</legend>
    <div class="fgrid three">
      ${field('Mënyra e pagesës', sel('paymentType', Object.entries(PAY), s.paymentType))}
      ${field('Avansi (€)', inp('downPayment', s.downPayment, 'inputmode="decimal" data-calc'), 'js-down')}
      ${field('Banka', inp('bank', s.bank, 'placeholder="p.sh. ProCredit Bank"'), 'js-bank')}
    </div>
    <div class="js-inst">
      <div class="inst-gen">
        ${field('Numri i kësteve', inp('genN', inst.length || 12, 'type="number" min="1" max="240"'))}
        ${field('Çdo', sel('genStep', [['1', '1 muaj'], ['2', '2 muaj'], ['3', '3 muaj'], ['6', '6 muaj'], ['12', '12 muaj']], '1'))}
        ${field('Kësti i parë më', inp('genStart', inst[0] ? inst[0].due : addMonths(s.contractDate, 1), 'type="date"'))}
        <button type="button" class="btn" data-gen>Ndaje mbetjen në këste</button>
      </div>
      <div class="tbl-wrap"><table class="tbl compact inst-tbl">
        <thead><tr><th>Nr.</th><th>Afati</th><th>Shuma (€)</th><th>Paguar</th><th>Shënim</th><th></th></tr></thead>
        <tbody></tbody>
      </table></div>
      <button type="button" class="btn ghost sm" data-add-inst>${ICON.plus} Shto këst</button>
    </div>
    <p class="sumcheck" data-sumcheck></p>
  </fieldset>
  <fieldset class="fs"><legend>Pikat e kontratës</legend>
    <p class="muted small">Një pikë për rresht. Kliko një nga propozimet për ta shtuar.</p>
    <div class="chips wrap">${TERM_PRESETS.map((t, i) => `<button type="button" class="chip sm" data-term="${i}">${esc(t.length > 38 ? t.slice(0, 36) + '…' : t)}</button>`).join('')}</div>
    <textarea name="terms" rows="5">${esc(s.terms || '')}</textarea>
    ${field('Shënime të tjera', `<textarea name="notes" rows="2">${esc(s.notes || '')}</textarea>`)}
  </fieldset>`;

  modal({
    title: editing ? 'Ndrysho kontratën' : 'Regjistro shitjen', size: 'wide', body, submit: editing ? 'Ruaj ndryshimet' : 'Regjistro shitjen',
    onMount(form) {
      const tb = form.querySelector('.inst-tbl tbody');
      const total = () => Math.max(0, Math.round((num(form.area.value) * num(form.pricePerM2.value) - num(form.discount.value)) * 100) / 100);
      const drawRows = () => {
        tb.innerHTML = inst.map((i, k) => `<tr data-k="${k}">
          <td>${k + 1}</td>
          <td><input type="date" data-f="due" value="${esc(i.due)}" aria-label="Afati i këstit ${k + 1}"></td>
          <td><input data-f="amount" inputmode="decimal" value="${esc(i.amount)}" aria-label="Shuma e këstit ${k + 1}"></td>
          <td><input type="checkbox" data-f="paid" ${i.paid ? 'checked' : ''} aria-label="Kësti ${k + 1} paguar"></td>
          <td><input data-f="note" value="${esc(i.note || '')}" aria-label="Shënim për këstin ${k + 1}"></td>
          <td><button type="button" class="icon-btn" data-del="${k}" aria-label="Fshi këstin ${k + 1}">${ICON.trash}</button></td></tr>`).join('') || `<tr><td colspan="6" class="muted">Nuk ka këste. Përdor butonin më sipër për t'i gjeneruar.</td></tr>`;
        recalc();
      };
      const recalc = () => {
        const T = total();
        form.querySelector('[data-total]').textContent = eur2(T);
        const type = form.paymentType.value;
        form.querySelector('.js-inst').hidden = type === 'plote';
        form.querySelector('.js-bank').hidden = !(type === 'kredi' || type === 'kombinuar');
        const down = form.downPayment;
        down.disabled = type === 'plote';
        if (type === 'plote') down.value = T;
        const sum = num(down.value) + (type === 'plote' ? 0 : inst.reduce((a, i) => a + num(i.amount), 0));
        const diff = Math.round((T - sum) * 100) / 100;
        const sc = form.querySelector('[data-sumcheck]');
        sc.className = 'sumcheck ' + (Math.abs(diff) < 0.01 ? 'ok' : 'bad');
        sc.textContent = Math.abs(diff) < 0.01 ? `Avansi dhe këstet mbulojnë plotësisht çmimin (${eur2(T)}).` : diff > 0 ? `Mungojnë ${eur2(diff)} që avansi dhe këstet të barazohen me çmimin total.` : `Avansi dhe këstet e kalojnë çmimin total për ${eur2(-diff)}.`;
      };
      form.addEventListener('input', e => {
        const t = e.target;
        if (t.dataset.f) {
          const k = +t.closest('tr').dataset.k;
          if (t.dataset.f === 'paid') { inst[k].paid = t.checked; inst[k].paidDate = t.checked ? (inst[k].paidDate || todayISO()) : null; }
          else inst[k][t.dataset.f] = t.dataset.f === 'amount' ? num(t.value) : t.value;
        }
        recalc();
      });
      form.paymentType.addEventListener('change', recalc);
      form.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.hasAttribute('data-gen')) {
          const n = Math.max(1, Math.min(240, parseInt(form.genN.value, 10) || 1));
          const step = parseInt(form.genStep.value, 10) || 1;
          const start = form.genStart.value || addMonths(form.contractDate.value || todayISO(), 1);
          const rest = Math.max(0, total() - num(form.downPayment.value));
          const each = Math.floor(rest / n * 100) / 100;
          inst = Array.from({ length: n }, (_, k) => ({ id: uid(), due: addMonths(start, k * step), amount: k === n - 1 ? Math.round((rest - each * (n - 1)) * 100) / 100 : each, paid: false, paidDate: null, note: '' }));
          drawRows();
        } else if (b.hasAttribute('data-add-inst')) {
          const last = inst[inst.length - 1];
          inst.push({ id: uid(), due: last ? addMonths(last.due, 1) : addMonths(form.contractDate.value || todayISO(), 1), amount: 0, paid: false, paidDate: null, note: '' });
          drawRows();
        } else if (b.dataset.del !== undefined) {
          inst.splice(+b.dataset.del, 1); drawRows();
        } else if (b.dataset.term !== undefined) {
          const ta = form.terms, t = TERM_PRESETS[+b.dataset.term];
          if (!ta.value.includes(t)) ta.value = (ta.value.trim() ? ta.value.trim() + '\n' : '') + t;
        }
      });
      drawRows();
    },
    async onSubmit(form) {
      const g = n => form[n].value.trim();
      if (!g('firstName') || !g('lastName')) { toast('Shkruaj emrin dhe mbiemrin e klientit.', 'error'); form.firstName.focus(); return false; }
      if (!g('phone')) { toast('Shkruaj numrin e telefonit të klientit.', 'error'); form.phone.focus(); return false; }
      if (num(g('pricePerM2')) <= 0) { toast('Shkruaj çmimin për m².', 'error'); form.pricePerM2.focus(); return false; }
      if (!g('contractDate')) { toast('Zgjidh datën e kontratës.', 'error'); form.contractDate.focus(); return false; }
      const type = form.paymentType.value;
      const total = Math.max(0, Math.round((num(g('area')) * num(g('pricePerM2')) - num(g('discount'))) * 100) / 100);
      const sale = {
        contractNo: g('contractNo'),
        client: { firstName: g('firstName'), lastName: g('lastName'), personalNo: g('personalNo'), phone: g('phone'), email: g('email'), address: g('address'), city: g('city') },
        pricePerM2: num(g('pricePerM2')), area: num(g('area')), discount: num(g('discount')), total,
        contractDate: g('contractDate'), deliveryDate: g('deliveryDate'),
        paymentType: type, bank: (type === 'kredi' || type === 'kombinuar') ? g('bank') : '',
        downPayment: type === 'plote' ? total : num(form.downPayment.value),
        installments: type === 'plote' ? [] : inst.filter(i => i.due && num(i.amount) > 0).sort((a, b) => a.due.localeCompare(b.due)),
        terms: form.terms.value.trim(), notes: form.notes.value.trim(),
        soldBy: editing ? u.sale.soldBy : App.user.name, soldAt: editing ? u.sale.soldAt : new Date().toISOString()
      };
      u.sale = sale; u.status = 'shitur'; u.negotiation = null;
      addLog(editing ? `Ndryshoi kontratën ${sale.contractNo} për ${unitName(u).toLowerCase()}` : `Shiti ${unitName(u).toLowerCase()} te ${sale.client.firstName} ${sale.client.lastName} për ${eur(total)}`, u);
      await commit(editing ? 'Kontrata u ruajt.' : `${unitName(u)} u shënua e shitur.`);
      rerender();
    }
  });
}

function negotiationForm(u) {
  const n = u.negotiation || { clientName: '', phone: '', offeredPrice: u.pricePerM2, date: todayISO(), note: '' };
  modal({
    title: 'Bisedime për ' + unitName(u).toLowerCase(),
    body: `<div class="fgrid">
      ${field('Emri i klientit *', inp('clientName', n.clientName, 'required'))}
      ${field('Telefoni', inp('phone', n.phone, 'type="tel"'))}
      ${field('Çmimi i ofruar për m² (€)', inp('offeredPrice', n.offeredPrice, 'inputmode="decimal"'))}
      ${field('Data', inp('date', n.date, 'type="date"'))}
      ${field('Shënim', `<textarea name="note" rows="3">${esc(n.note)}</textarea>`, 'span2')}
    </div>`,
    submit: 'Ruaj bisedimet',
    async onSubmit(form) {
      if (!form.clientName.value.trim()) { toast('Shkruaj emrin e klientit.', 'error'); return false; }
      const wasNew = u.status !== 'bisedime';
      u.negotiation = { clientName: form.clientName.value.trim(), phone: form.phone.value.trim(), offeredPrice: num(form.offeredPrice.value), date: form.date.value, note: form.note.value.trim(), by: App.user.name };
      u.status = 'bisedime';
      addLog(wasNew ? `Hapi bisedime për ${unitName(u).toLowerCase()} me ${u.negotiation.clientName}` : `Përditësoi bisedimet për ${unitName(u).toLowerCase()}`, u);
      await commit(`${unitName(u)} u shënua në bisedime.`);
      rerender();
    }
  });
}

/* ==========================================================
   Formularët e administratorit
   ========================================================== */
function complexForm(c) {
  const editing = !!c;
  const v = c || { name: '', address: '', description: '', color: '#2F5D8A', deliveryYear: String(new Date().getFullYear() + 2) };
  let image = c ? c.image : null;
  const body = `
  <div class="cxf">
    <div class="fgrid">
      ${field('Emri i kompleksit *', inp('name', v.name, 'required placeholder="p.sh. Kompleksi Aurora"'), 'span2')}
      ${field('Adresa', inp('address', v.address, 'placeholder="Lagjja, qyteti"'), 'span2')}
      ${field('Viti i dorëzimit', inp('deliveryYear', v.deliveryYear, 'inputmode="numeric"'))}
      ${field('Ngjyra e kompleksit', inp('color', v.color, 'type="color"'))}
      ${field('Përshkrimi', `<textarea name="description" rows="3">${esc(v.description)}</textarea>`, 'span2')}
      ${editing ? '' : `
      <p class="span2 form-note">Struktura e ndërtesës. Dyqanet zënë katet e para (Kati 0, Kati 1), pastaj katet e banimit numërohen përsëri nga Kati 1. Numrat e banesave krijohen vetë (p.sh. kati 6, banesa 3 = 63).</p>
      ${field('Kate me dyqane', inp('shopFloors', 2, 'type="number" min="0" max="4" data-prev'))}
      ${field('Dyqane për kat', inp('shopsPerFloor', 4, 'type="number" min="1" max="20" data-prev'))}
      ${field('Kate banimi', inp('resFloors', 8, 'type="number" min="1" max="40" data-prev'))}
      ${field('Banesa për kat', inp('unitsPerFloor', 6, 'type="number" min="1" max="20" data-prev'))}
      ${field('Çmimi bazë i banesave (€/m²)', inp('aptPrice', 1150, 'inputmode="decimal"'))}
      ${field('Çmimi bazë i dyqaneve (€/m²)', inp('shopPrice', 1900, 'inputmode="decimal"'))}`}
      ${editing ? `<div class="span2 upload">
        <span class="f-label">Fotografia e kompleksit (opsionale)</span>
        <div class="upload-row"><div class="thumb" data-thumb>${image ? `<img src="${image}" alt="">` : '<span class="muted small">Pa fotografi</span>'}</div>
        <label class="btn sm">Zgjidh fotografinë<input type="file" accept="image/*" data-img hidden></label>
        <button type="button" class="btn ghost sm" data-noimg ${image ? '' : 'hidden'}>Hiqe</button></div>
      </div>` : ''}
    </div>
    ${editing ? '' : `<div class="cxf-prev"><span class="f-label">Pamja paraprake</span><div data-preview></div></div>`}
  </div>`;
  modal({
    title: editing ? 'Ndrysho kompleksin' : 'Kompleks i ri', size: editing ? '' : 'wide', body, submit: editing ? 'Ruaj' : 'Krijo kompleksin',
    onMount(form) {
      const prev = () => {
        const box = form.querySelector('[data-preview]'); if (!box) return;
        const o = { name: form.name.value || 'Kompleksi', color: form.color.value, shopFloors: Math.min(4, +form.shopFloors.value || 0), shopsPerFloor: Math.min(20, +form.shopsPerFloor.value || 1), resFloors: Math.min(40, +form.resFloors.value || 1), unitsPerFloor: Math.min(20, +form.unitsPerFloor.value || 1), aptPrice: 1, shopPrice: 1 };
        const g = Gen.complex(o);
        box.innerHTML = Plans.iso(g.complex, g.floors, g.units, { trees: false, pad: 2 }) + `<p class="muted small">${g.units.filter(u => u.kind === 'banese').length} banesa dhe ${g.units.filter(u => u.kind === 'dyqan').length} dyqane</p>`;
      };
      form.addEventListener('input', e => { if (e.target.hasAttribute('data-prev') || e.target.name === 'color') prev(); });
      prev();
      const fi = form.querySelector('[data-img]');
      if (fi) fi.addEventListener('change', async () => {
        try { image = await readImage(fi.files[0], 1400); form.querySelector('[data-thumb]').innerHTML = `<img src="${image}" alt="">`; form.querySelector('[data-noimg]').hidden = false; }
        catch (err) { toast(err.message, 'error'); }
      });
      const ni = form.querySelector('[data-noimg]');
      if (ni) ni.addEventListener('click', () => { image = null; form.querySelector('[data-thumb]').innerHTML = '<span class="muted small">Pa fotografi</span>'; ni.hidden = true; });
    },
    async onSubmit(form) {
      const name = form.name.value.trim();
      if (!name) { toast('Shkruaj emrin e kompleksit.', 'error'); form.name.focus(); return false; }
      if (editing) {
        Object.assign(c, { name, address: form.address.value.trim(), description: form.description.value.trim(), deliveryYear: form.deliveryYear.value.trim(), color: form.color.value, image });
        addLog(`Ndryshoi të dhënat e kompleksit ${name}`, null);
        await commit('Kompleksi u ruajt.');
        rerender();
      } else {
        const g = Gen.complex({
          name, address: form.address.value.trim(), description: form.description.value.trim(), color: form.color.value, deliveryYear: form.deliveryYear.value.trim(),
          shopFloors: Math.max(0, Math.min(4, parseInt(form.shopFloors.value, 10) || 0)), shopsPerFloor: Math.max(1, Math.min(20, parseInt(form.shopsPerFloor.value, 10) || 1)),
          resFloors: Math.max(1, Math.min(40, parseInt(form.resFloors.value, 10) || 1)), unitsPerFloor: Math.max(1, Math.min(20, parseInt(form.unitsPerFloor.value, 10) || 1)),
          aptPrice: num(form.aptPrice.value) || 1000, shopPrice: num(form.shopPrice.value) || 1500
        });
        D().complexes.push(g.complex); D().floors.push(...g.floors); D().units.push(...g.units);
        D().log.unshift({ id: uid(), at: new Date().toISOString(), user: App.user.name, complexId: g.complex.id, unitId: null, text: `Krijoi kompleksin me ${g.floors.length} kate dhe ${g.units.length} njësi` });
        await commit('Kompleksi u krijua.');
        location.hash = '#/k/' + g.complex.id;
      }
    }
  });
}

function floorForm(complexId, fl) {
  const editing = !!fl;
  const floors = Q.floors(complexId);
  const resNums = floors.filter(f => f.kind === 'banim').map(f => f.number);
  const units = Q.units(complexId);
  const avg = kind => { const l = units.filter(u => u.kind === kind); return l.length ? Math.round(l.reduce((a, u) => a + num(u.pricePerM2), 0) / l.length) : (kind === 'dyqan' ? 1900 : 1150); };
  const v = fl || { kind: 'banim', number: resNums.length ? Math.max(...resNums) + 1 : 1 };
  modal({
    title: editing ? `Ndrysho katin ${fl.number}` : 'Shto kat',
    body: `<div class="fgrid">
      ${field('Lloji i katit', sel('kind', [['banim', 'Kat banimi'], ['dyqan', 'Kat me dyqane']], v.kind))}
      ${field('Numri i katit', inp('number', v.number, 'type="number" min="-3" max="80"'))}
      ${editing ? '' : `
      ${field('Pozita', sel('pos', [['top', 'Sipër, në krye të ndërtesës'], ['bottom', 'Poshtë, në fund të ndërtesës']], 'top'))}
      ${field('Numri i njësive në kat', inp('count', 6, 'type="number" min="0" max="20"'))}
      ${field('Çmimi për m² (€)', inp('price', avg('banese'), 'inputmode="decimal"'))}`}
    </div>
    ${editing ? '<p class="muted small">Numrat e njësive në këtë kat nuk ndryshohen automatikisht. Mund t’i ndryshosh një nga një.</p>' : ''}`,
    submit: editing ? 'Ruaj' : 'Shto katin',
    onMount(form) {
      if (editing) return;
      form.kind.addEventListener('change', () => {
        const isShop = form.kind.value === 'dyqan';
        const nums = floors.filter(f => f.kind === (isShop ? 'dyqan' : 'banim')).map(f => f.number);
        form.number.value = isShop ? (nums.length ? Math.max(...nums) + 1 : 0) : (nums.length ? Math.max(...nums) + 1 : 1);
        form.pos.value = isShop ? 'bottom' : 'top';
        form.count.value = isShop ? 4 : 6;
        form.price.value = avg(isShop ? 'dyqan' : 'banese');
      });
    },
    async onSubmit(form) {
      const kind = form.kind.value, number = parseInt(form.number.value, 10) || 0;
      if (editing) {
        fl.kind = kind; fl.number = number;
        Q.floorUnits(fl.id).forEach(u => { u.kind = kind === 'dyqan' ? 'dyqan' : 'banese'; if (u.kind === 'dyqan') u.rooms = 'dyqan'; else if (u.rooms === 'dyqan') u.rooms = Gen.templateForArea(u.area); });
        addLog(`Ndryshoi katin ${number} te ${Q.complex(complexId).name}`, null);
      } else {
        const all = D().floors.filter(f => f.complexId === complexId);
        let order;
        if (form.pos.value === 'bottom') { all.forEach(f => f.order++); order = 0; }
        else order = all.length ? Math.max(...all.map(f => f.order)) + 1 : 0;
        const nf = { id: uid(), complexId, kind, number, order };
        D().floors.push(nf);
        const n = Math.max(0, Math.min(20, parseInt(form.count.value, 10) || 0));
        const price = num(form.price.value);
        for (let i = 1; i <= n; i++) D().units.push(Gen.makeUnit(complexId, nf, i, n, { aptPrice: price, shopPrice: price }));
        if (kind === 'banim') D().units.filter(u => u.floorId === nf.id).forEach(u => u.pricePerM2 = price);
        else D().units.filter(u => u.floorId === nf.id).forEach(u => u.pricePerM2 = price);
        addLog(`Shtoi katin ${number}${kind === 'dyqan' ? ' (dyqane)' : ''} me ${n} njësi te ${Q.complex(complexId).name}`, null);
      }
      await commit(editing ? 'Kati u ruajt.' : 'Kati u shtua.');
      rerender();
    }
  });
}

function unitForm(floorId, u) {
  const editing = !!u;
  const fl = Q.floor(floorId);
  const existing = Q.floorUnits(floorId);
  const isShopFloor = fl.kind === 'dyqan';
  const perFloor = existing.length + 1;
  const draft = u ? JSON.parse(JSON.stringify(u)) : Gen.makeUnit(fl.complexId, fl, perFloor, Math.max(perFloor, 9), {
    aptPrice: existing.length ? Math.round(existing.reduce((a, x) => a + num(x.pricePerM2), 0) / existing.length) : 1150,
    shopPrice: existing.length ? Math.round(existing.reduce((a, x) => a + num(x.pricePerM2), 0) / existing.length) : 1900
  });
  if (!editing) {
    // numri i lirë i radhës në kat
    let i = perFloor; while (existing.some(x => x.number === Gen.unitNumber(fl.kind, fl.number, i, 9))) i++;
    draft.number = Gen.unitNumber(fl.kind, fl.number, i, 9);
    if (!isShopFloor) draft.pricePerM2 = existing.length ? Math.round(existing.reduce((a, x) => a + num(x.pricePerM2), 0) / existing.length) : draft.pricePerM2;
  }
  let planImg = draft.plan && draft.plan.type === 'image' ? draft.plan.data : null;
  const body = `
  <div class="unitf">
    <div class="fgrid">
      ${field('Numri *', inp('number', draft.number, 'required'))}
      ${field('Lloji', sel('kind', [['banese', 'Banesë'], ['dyqan', 'Dyqan / lokal']], draft.kind))}
      ${field('Sipërfaqja (m²) *', inp('area', draft.area, 'inputmode="decimal" required'))}
      ${field('Struktura', sel('rooms', Plans.TEMPLATES.filter(t => t.key !== 'dyqan').map(t => [t.key, t.label]), draft.rooms === 'dyqan' ? Gen.templateForArea(draft.area) : draft.rooms), 'js-rooms')}
      ${field('Orientimi', sel('orientation', Gen.ORIENT.map(o => [o, o]), draft.orientation))}
      ${field('Çmimi në listë për m² (€)', inp('pricePerM2', draft.pricePerM2, 'inputmode="decimal"'))}
      ${field('Shënim (p.sh. parking, depo)', inp('note', draft.note || ''), 'span2')}
      <div class="span2">
        <span class="f-label">Plani i banesës</span>
        <div class="seg-ctrl" role="radiogroup" aria-label="Burimi i planit">
          <label><input type="radio" name="planType" value="auto" ${!planImg ? 'checked' : ''}> Plan i gjeneruar</label>
          <label><input type="radio" name="planType" value="image" ${planImg ? 'checked' : ''}> Fotografi e ngarkuar</label>
        </div>
        <div class="js-auto"><label class="check"><input type="checkbox" name="mirror" ${draft.plan && draft.plan.mirror ? 'checked' : ''}> Pasqyro planin (majtas-djathtas)</label></div>
        <div class="js-image"><label class="btn sm">Ngarko planin (JPG, PNG)<input type="file" accept="image/*" data-plan hidden></label></div>
      </div>
    </div>
    <div class="unitf-prev" data-prev aria-live="polite"></div>
  </div>`;
  const um = modal({
    title: editing ? 'Ndrysho ' + unitName(u).toLowerCase() : 'Njësi e re në katin ' + fl.number, size: 'wide', body, submit: editing ? 'Ruaj' : 'Shto njësinë',
    onMount(form) {
      const prev = () => {
        const kind = form.kind.value;
        form.querySelector('.js-rooms').hidden = kind === 'dyqan';
        const type = form.planType.value;
        form.querySelector('.js-auto').hidden = type !== 'auto';
        form.querySelector('.js-image').hidden = type !== 'image';
        const tmp = { ...draft, number: form.number.value || '?', kind, area: num(form.area.value) || 50, rooms: kind === 'dyqan' ? 'dyqan' : form.rooms.value, plan: type === 'image' && planImg ? { type: 'image', data: planImg } : { type: 'auto', mirror: form.mirror.checked } };
        form.querySelector('[data-prev]').innerHTML = (type === 'image' && !planImg) ? '<div class="empty small"><p>Ngarko një fotografi të planit.</p></div>' : planHtml(tmp);
      };
      form.addEventListener('input', prev);
      form.addEventListener('change', prev);
      form.area.addEventListener('change', () => { if (!editing) form.rooms.value = Gen.templateForArea(num(form.area.value)); prev(); });
      form.querySelector('[data-plan]').addEventListener('change', async e => {
        try { planImg = await readImage(e.target.files[0], 1800); prev(); } catch (err) { toast(err.message, 'error'); }
      });
      prev();
    },
    async onSubmit(form) {
      const number = form.number.value.trim();
      if (!number) { toast('Shkruaj numrin e njësisë.', 'error'); return false; }
      const dup = D().units.find(x => x.complexId === fl.complexId && x.number === number && (!u || x.id !== u.id));
      if (dup) { toast(`Numri ${number} ekziston tashmë në këtë kompleks.`, 'error'); form.number.focus(); return false; }
      if (num(form.area.value) <= 0) { toast('Shkruaj sipërfaqen.', 'error'); form.area.focus(); return false; }
      const type = form.planType.value;
      if (type === 'image' && !planImg) { toast('Ngarko fotografinë e planit ose zgjidh planin e gjeneruar.', 'error'); return false; }
      const kind = form.kind.value;
      const target = u || draft;
      Object.assign(target, {
        number, kind, area: num(form.area.value), rooms: kind === 'dyqan' ? 'dyqan' : form.rooms.value,
        orientation: form.orientation.value, pricePerM2: num(form.pricePerM2.value), note: form.note.value.trim(),
        plan: type === 'image' ? { type: 'image', data: planImg } : { type: 'auto', mirror: form.mirror.checked }
      });
      if (!editing) D().units.push(target);
      addLog(editing ? `Ndryshoi të dhënat e ${unitName(target).toLowerCase()}` : `Shtoi ${unitName(target).toLowerCase()} në katin ${fl.number}`, target);
      await commit(editing ? 'Të dhënat u ruajtën.' : 'Njësia u shtua.');
      rerender();
    }
  });
  if (editing) {
    const foot = um.form.querySelector('.modal-foot');
    const del = document.createElement('button');
    del.type = 'button'; del.className = 'btn ghost danger-text push-left'; del.innerHTML = ICON.trash + ' Fshi njësinë';
    del.addEventListener('click', async () => {
      if (u.status === 'shitur') return toast('Kjo njësi është e shitur. Anulo shitjen para se ta fshish.', 'error');
      if (!await confirmBox(`Ta fshij ${esc(unitName(u).toLowerCase())}? Ky veprim nuk kthehet.`, { ok: 'Fshije' })) return;
      D().units = D().units.filter(x => x.id !== u.id);
      addLog(`Fshiu ${unitName(u).toLowerCase()}`, null);
      um.close();
      await commit('Njësia u fshi.');
      location.hash = '#/k/' + u.complexId;
    });
    foot.prepend(del);
  }
}

function userForm(user) {
  const editing = !!user;
  const v = user || { username: '', name: '', role: 'puntor', password: '' };
  modal({
    title: editing ? 'Ndrysho përdoruesin' : 'Përdorues i ri',
    body: `<div class="fgrid">
      ${field('Emri dhe mbiemri *', inp('name', v.name, 'required'), 'span2')}
      ${field('Përdoruesi *', inp('username', v.username, 'required autocomplete="off"'))}
      ${field('Roli', sel('role', Object.entries(ROLE), v.role))}
      ${field(editing ? 'Fjalëkalimi i ri (lëre bosh për ta mbajtur)' : 'Fjalëkalimi *', inp('password', '', 'type="text" autocomplete="new-password"'), 'span2')}
    </div>
    <p class="muted small">Shefi i sheh të gjitha të dhënat por nuk ndryshon asgjë. Puntori i zyrës regjistron shitjet dhe bisedimet. Administratori menaxhon komplekset, katet, banesat, planet dhe përdoruesit.</p>`,
    submit: editing ? 'Ruaj' : 'Shto përdoruesin',
    async onSubmit(form) {
      const name = form.name.value.trim(), username = form.username.value.trim(), pw = form.password.value;
      if (!name || !username) { toast('Plotëso emrin dhe përdoruesin.', 'error'); return false; }
      if (D().users.some(x => x.username.toLowerCase() === username.toLowerCase() && x !== user)) { toast('Ky përdorues ekziston.', 'error'); return false; }
      if (!editing && pw.length < 4) { toast('Fjalëkalimi duhet të ketë të paktën 4 shenja.', 'error'); return false; }
      if (editing && user.id === App.user.id && form.role.value !== 'admin') { toast('Nuk mund ta heqësh rolin e administratorit nga vetja.', 'error'); return false; }
      if (editing) { Object.assign(user, { name, username, role: form.role.value }); if (pw) user.password = pw; }
      else D().users.push({ id: uid(), name, username, role: form.role.value, password: pw });
      await commit(editing ? 'Përdoruesi u ruajt.' : 'Përdoruesi u shtua.');
      rerender();
    }
  });
}

/* ==========================================================
   Shitjet, këstet, përdoruesit, cilësimet
   ========================================================== */
function salesRows() {
  const f = App.salesFilter, q = f.q.trim().toLowerCase();
  return D().units.filter(u => u.status === 'shitur' && u.sale)
    .filter(u => f.complex === 'all' || u.complexId === f.complex)
    .filter(u => !q || [clientName(u.sale), u.number, u.sale.contractNo, u.sale.client.phone].join(' ').toLowerCase().includes(q))
    .sort((a, b) => (b.sale.contractDate || '').localeCompare(a.sale.contractDate || ''));
}
function viewSales() {
  const rows = salesRows();
  const tot = rows.reduce((a, u) => { const t = saleTotals(u.sale); a.total += t.total; a.paid += t.paid; a.rem += t.remaining; a.area += num(u.area); return a; }, { total: 0, paid: 0, rem: 0, area: 0 });
  return `
  <header class="page-head">
    <div><h1>Shitjet dhe kontratat</h1><p class="muted">${rows.length} kontrata${App.salesFilter.complex !== 'all' || App.salesFilter.q ? ' sipas filtrit' : ''}</p></div>
    <button class="btn" data-act="export-csv">Shkarko për Excel (CSV)</button>
  </header>
  <div class="toolbar">
    ${field('Kompleksi', sel('s-complex', [['all', 'Të gjitha'], ...D().complexes.map(c => [c.id, c.name])], App.salesFilter.complex, 'data-sfilter="complex"'))}
    ${field('Kërko', inp('s-q', App.salesFilter.q, 'type="search" data-sfilter="q" placeholder="Klienti, numri, kontrata, telefoni"'), 'grow')}
  </div>
  <div class="tbl-wrap panel flush">
    <table class="tbl">
      <thead><tr><th>Kontrata</th><th>Data</th><th>Klienti</th><th>Kompleksi</th><th>Njësia</th><th class="r">m²</th><th class="r">€/m²</th><th class="r">Totali</th><th class="r">Paguar</th><th class="r">Mbetet</th><th>Pagesa</th></tr></thead>
      <tbody>${rows.map(u => {
        const t = saleTotals(u.sale), c = Q.complex(u.complexId);
        return `<tr class="click" data-href="#/k/${u.complexId}/u/${u.id}" tabindex="0">
          <td>${esc(u.sale.contractNo)}</td><td>${fmtDate(u.sale.contractDate)}</td><td><b>${esc(clientName(u.sale))}</b><br><span class="muted small">${esc(u.sale.client.phone)}</span></td>
          <td>${esc(c ? c.name : '')}</td><td>${esc(unitName(u))}</td><td class="r">${nf2.format(u.area)}</td><td class="r">${nf2.format(u.sale.pricePerM2)}</td>
          <td class="r">${eur(t.total)}</td><td class="r">${eur(t.paid)}</td><td class="r ${t.remaining > 0 ? '' : 'muted'}">${eur(t.remaining)}</td>
          <td><div class="mini-progress" title="${Math.round(t.pct * 100)}% paguar"><i style="width:${(t.pct * 100).toFixed(0)}%"></i></div><span class="muted small">${esc(PAY[u.sale.paymentType] ? PAY[u.sale.paymentType].split(' (')[0] : '')}</span></td></tr>`;
      }).join('') || `<tr><td colspan="11" class="empty-cell">Nuk u gjet asnjë kontratë.</td></tr>`}</tbody>
      ${rows.length ? `<tfoot><tr><td colspan="5">Gjithsej</td><td class="r">${nf2.format(tot.area)}</td><td class="r">${tot.area ? nf2.format(Math.round(tot.total / tot.area)) : ''}</td><td class="r">${eur(tot.total)}</td><td class="r">${eur(tot.paid)}</td><td class="r">${eur(tot.rem)}</td><td></td></tr></tfoot>` : ''}
    </table>
  </div>`;
}
function exportCSV() {
  const rows = salesRows();
  const head = ['Kontrata', 'Data e kontratës', 'Data e dorëzimit', 'Emri', 'Mbiemri', 'Nr. personal', 'Telefoni', 'Email', 'Adresa', 'Qyteti', 'Kompleksi', 'Kati', 'Njësia', 'm²', '€/m²', 'Zbritje', 'Totali', 'Avansi', 'Paguar', 'Mbetet', 'Mënyra e pagesës', 'Banka', 'Shitur nga'];
  const q = v => { const s = String(v ?? ''); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const dec = n => String(Math.round(num(n) * 100) / 100).replace('.', ',');
  const lines = rows.map(u => {
    const s = u.sale, t = saleTotals(s), c = Q.complex(u.complexId), f = Q.floor(u.floorId);
    return [s.contractNo, fmtDate(s.contractDate), fmtDate(s.deliveryDate), s.client.firstName, s.client.lastName, s.client.personalNo, s.client.phone, s.client.email, s.client.address, s.client.city, c ? c.name : '', floorName(f), u.number, dec(u.area), dec(s.pricePerM2), dec(s.discount), dec(t.total), dec(s.downPayment), dec(t.paid), dec(t.remaining), PAY[s.paymentType], s.bank, s.soldBy].map(q).join(';');
  });
  downloadFile(`shitjet-${todayISO()}.csv`, '﻿' + [head.join(';'), ...lines].join('\r\n'), 'text/csv;charset=utf-8');
  toast('Skedari CSV u shkarkua.');
}

function viewInstallments() {
  const today = todayISO(), limit = addMonths(today, 2);
  const all = allInstallments().filter(x => !x.i.paid);
  const late = all.filter(x => x.i.due < today);
  const soon = all.filter(x => x.i.due >= today && x.i.due <= limit);
  const sum = l => l.reduce((a, x) => a + num(x.i.amount), 0);
  const table = (list, kind) => `<div class="tbl-wrap panel flush"><table class="tbl">
    <thead><tr><th>Afati</th><th>Klienti</th><th>Telefoni</th><th>Kompleksi</th><th>Njësia</th><th class="r">Shuma</th><th>${kind === 'late' ? 'Vonesa' : 'Pas'}</th>${can.sell() ? '<th></th>' : ''}</tr></thead>
    <tbody>${list.map(({ i, u, c }) => {
      const days = Math.round((new Date(i.due) - new Date(today)) / 864e5);
      return `<tr class="${kind === 'late' ? 'late' : ''}"><td>${fmtDate(i.due)}</td><td><a href="#/k/${u.complexId}/u/${u.id}">${esc(clientName(u.sale))}</a></td><td>${esc(u.sale.client.phone)}</td><td>${esc(c ? c.name : '')}</td><td>${esc(unitName(u))}</td><td class="r">${eur(i.amount)}</td>
      <td>${kind === 'late' ? Math.abs(days) + ' ditë' : (days === 0 ? 'Sot' : days + ' ditë')}</td>
      ${can.sell() ? `<td><button class="btn sm" data-act="toggle-inst" data-id="${u.id}" data-i="${i.id}">Shëno të paguar</button></td>` : ''}</tr>`;
    }).join('') || `<tr><td colspan="8" class="empty-cell">${kind === 'late' ? 'Asnjë këst i vonuar.' : 'Asnjë këst në dy muajt e ardhshëm.'}</td></tr>`}</tbody></table></div>`;
  return `
  <header class="page-head"><div><h1>Këstet</h1><p class="muted">Pagesat e klientëve sipas afatit</p></div></header>
  <section class="sect-page">
    <h2 class="h3 ${late.length ? 't-shitur' : ''}">Të vonuara: ${late.length} këste, ${eur(sum(late))}</h2>
    ${table(late, 'late')}
  </section>
  <section class="sect-page">
    <h2 class="h3">Në dy muajt e ardhshëm: ${soon.length} këste, ${eur(sum(soon))}</h2>
    ${table(soon, 'soon')}
  </section>`;
}

function viewUsers() {
  return `
  <header class="page-head"><div><h1>Përdoruesit</h1><p class="muted">Kush mund të kyçet në aplikacion</p></div>
    <button class="btn primary" data-act="add-user">${ICON.plus} Shto përdorues</button></header>
  <div class="tbl-wrap panel flush"><table class="tbl">
    <thead><tr><th>Emri</th><th>Përdoruesi</th><th>Roli</th><th></th></tr></thead>
    <tbody>${D().users.map(u => `<tr><td><b>${esc(u.name)}</b>${u.id === App.user.id ? ' <span class="muted small">(ti)</span>' : ''}</td><td>${esc(u.username)}</td><td><span class="role r-${u.role}">${ROLE[u.role]}</span></td>
      <td class="r"><button class="btn sm ghost" data-act="edit-user" data-id="${u.id}">${ICON.edit} Ndrysho</button>${u.id !== App.user.id ? ` <button class="btn sm ghost danger-text" data-act="delete-user" data-id="${u.id}">${ICON.trash} Fshi</button>` : ''}</td></tr>`).join('')}</tbody>
  </table></div>`;
}

function viewSettings() {
  const size = new Blob([JSON.stringify(D())]).size;
  const modeTxt = { idb: 'në shfletues (IndexedDB)', local: 'në shfletues (localStorage)', memory: 'vetëm në memorie, të dhënat humbin kur mbyllet dritarja' }[Store.mode];
  return `
  <header class="page-head"><div><h1>Cilësimet</h1></div></header>
  <section class="panel narrow">
    <h2 class="h3">Kompania</h2>
    <form id="company-form" class="row-form">${field('Emri i kompanisë', inp('company', D().company.name))}<button class="btn primary" type="submit">Ruaj</button></form>
  </section>
  <section class="panel narrow">
    <h2 class="h3">Kopja rezervë</h2>
    <p>Të dhënat ruhen ${modeTxt} në këtë kompjuter (${(size / 1024 / 1024).toFixed(2).replace('.', ',')} MB). Bëj kopje rezervë rregullisht dhe ruaje skedarin diku të sigurt.</p>
    <div class="btn-row">
      <button class="btn primary" data-act="export-backup">Shkarko kopjen rezervë</button>
      <label class="btn">Rikthe nga kopja rezervë<input type="file" accept=".json,application/json" data-act-change="import-backup" hidden></label>
    </div>
  </section>
  <section class="panel narrow">
    <h2 class="h3">Të dhënat demo</h2>
    <p>Fshin gjithçka dhe rikthen komplekset, shitjet dhe përdoruesit e provës.</p>
    <button class="btn danger" data-act="reset-demo">Rikthe të dhënat demo</button>
  </section>`;
}


/* ---------- Printimi i kontratës ---------- */
function printSale(u) {
  const s = u.sale, t = saleTotals(s), c = Q.complex(u.complexId), f = Q.floor(u.floorId);
  $('#print-root').innerHTML = `
  <article class="print-doc">
    <header><div><h1>${esc(D().company.name)}</h1><p>Përmbledhje e kontratës ${esc(s.contractNo)}</p></div><p>Printuar më ${fmtDate(todayISO())}</p></header>
    <h2>${esc(unitName(u))}, ${esc(c.name)}</h2>
    <table>
      <tr><th>Kompleksi</th><td>${esc(c.name)}, ${esc(c.address)}</td><th>Kati</th><td>${esc(floorName(f))}</td></tr>
      <tr><th>Sipërfaqja</th><td>${m2(u.area)}</td><th>Struktura</th><td>${u.kind === 'dyqan' ? 'Lokal afarist' : esc(Plans.label(u.rooms))}</td></tr>
      <tr><th>Blerësi</th><td>${esc(clientName(s))}</td><th>Nr. personal</th><td>${esc(s.client.personalNo)}</td></tr>
      <tr><th>Telefoni</th><td>${esc(s.client.phone)}</td><th>Email</th><td>${esc(s.client.email)}</td></tr>
      <tr><th>Adresa</th><td colspan="3">${esc([s.client.address, s.client.city].filter(Boolean).join(', '))}</td></tr>
      <tr><th>Data e kontratës</th><td>${fmtDate(s.contractDate)}</td><th>Data e dorëzimit</th><td>${fmtDate(s.deliveryDate)}</td></tr>
      <tr><th>Çmimi për m²</th><td>${eur2(s.pricePerM2)}</td><th>Çmimi total</th><td><b>${eur(s.total)}</b></td></tr>
      <tr><th>Mënyra e pagesës</th><td>${esc(PAY[s.paymentType])}${s.bank ? ', ' + esc(s.bank) : ''}</td><th>Avansi</th><td>${eur(s.downPayment)}</td></tr>
      <tr><th>Paguar</th><td>${eur(t.paid)}</td><th>Mbetet</th><td>${eur(t.remaining)}</td></tr>
    </table>
    ${(s.installments || []).length ? `<h3>Plani i pagesave</h3><table class="lines"><tr><th>Nr.</th><th>Afati</th><th>Shuma</th><th>Statusi</th></tr>${s.installments.map((i, k) => `<tr><td>${k + 1}</td><td>${fmtDate(i.due)}</td><td>${eur(i.amount)}</td><td>${i.paid ? 'Paguar ' + fmtDate(i.paidDate) : 'Pa paguar'}</td></tr>`).join('')}</table>` : ''}
    ${s.terms ? `<h3>Pikat e kontratës</h3><ol>${s.terms.split('\n').filter(x => x.trim()).map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}
    <div class="print-plan">${planHtml(u, 'light')}</div>
    <footer><div>Shitësi<br><br>_______________________</div><div>Blerësi<br><br>_______________________</div></footer>
  </article>`;
  window.print();
}



/* ==========================================================
   Ngjarjet globale
   ========================================================== */
document.addEventListener('click', async e => {
  const unitEl = e.target.closest('#view [data-unit]');
  if (unitEl) { const u = Q.unit(unitEl.dataset.unit); if (u) { Tip.hide(); location.hash = `#/k/${u.complexId}/u/${u.id}`; } return; }
  const sky = e.target.closest('.sky-b');
  if (sky && App.user) { Tip.hide(); location.hash = '#/k/' + sky.dataset.complex; return; }
  const isoF = e.target.closest('#view .iso-floor');
  if (isoF) { selectFloor(isoF.dataset.floor); return; }
  const row = e.target.closest('tr.click[data-href]');
  if (row && !e.target.closest('a,button')) { location.hash = row.dataset.href; return; }
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const act = b.dataset.act, id = b.dataset.id;
  switch (act) {
    case 'logout': return logout();
    case 'palette': return openPalette();
    case 'close-drawer': return closeDrawer();
    case 'floor': return selectFloor(id);
    case 'flip': App.flip[id] = !App.flip[id]; App.intro[id] = true; return rerender();
    case 'mode': App.mode = b.dataset.v; return rerender();
    case 'add-complex': return complexForm();
    case 'edit-complex': return complexForm(Q.complex(id));
    case 'delete-complex': {
      const c = Q.complex(id), us = Q.units(id), sold = us.filter(u => u.status === 'shitur').length;
      if (!await confirmBox(`Ta fshij <b>${esc(c.name)}</b> me ${us.length} njësi${sold ? `, nga të cilat <b>${sold} të shitura</b>` : ''}? Ky veprim nuk kthehet. Bëj kopje rezervë para se ta fshish.`, { ok: 'Fshije kompleksin' })) return;
      D().complexes = D().complexes.filter(x => x.id !== id);
      D().floors = D().floors.filter(x => x.complexId !== id);
      D().units = D().units.filter(x => x.complexId !== id);
      addLog(`Fshiu kompleksin ${c.name}`, null);
      await commit('Kompleksi u fshi.');
      location.hash = '#/komplekset'; return;
    }
    case 'add-floor': return floorForm(id);
    case 'edit-floor': { const f = Q.floor(id); return floorForm(f.complexId, f); }
    case 'delete-floor': {
      const f = Q.floor(id), us = Q.floorUnits(id);
      if (us.some(u => u.status === 'shitur')) return toast('Ky kat ka njësi të shitura. Anulo shitjet para se ta fshish katin.', 'error');
      if (!await confirmBox(`Ta fshij katin ${f.number}${f.kind === 'dyqan' ? ' (dyqane)' : ''} me ${us.length} njësi?`, { ok: 'Fshije katin' })) return;
      D().floors = D().floors.filter(x => x.id !== id);
      D().units = D().units.filter(x => x.floorId !== id);
      delete App.sel[f.complexId];
      addLog(`Fshiu katin ${f.number} te ${Q.complex(f.complexId).name}`, null);
      await commit('Kati u fshi.'); return rerender();
    }
    case 'add-unit': return unitForm(id);
    case 'edit-unit': { const u = Q.unit(id); return unitForm(u.floorId, u); }
    case 'sell': case 'edit-sale': return saleForm(Q.unit(id));
    case 'negotiate': return negotiationForm(Q.unit(id));
    case 'release': {
      const u = Q.unit(id);
      if (!await confirmBox(`Ta liroj ${esc(unitName(u).toLowerCase())}? Bisedimet me ${esc(u.negotiation ? u.negotiation.clientName : 'klientin')} do të mbyllen.`, { ok: 'Liroje', danger: false })) return;
      addLog(`Liroi ${unitName(u).toLowerCase()} (u mbyllën bisedimet me ${u.negotiation ? u.negotiation.clientName : '—'})`, u);
      u.status = 'lire'; u.negotiation = null;
      await commit(`${unitName(u)} është përsëri e lirë.`); return rerender();
    }
    case 'cancel-sale': {
      const u = Q.unit(id);
      if (!await confirmBox(`Ta anuloj shitjen e ${esc(unitName(u).toLowerCase())} te ${esc(clientName(u.sale))}? Të dhënat e kontratës do të fshihen dhe njësia bëhet e lirë.`, { ok: 'Anulo shitjen' })) return;
      addLog(`Anuloi shitjen e ${unitName(u).toLowerCase()} (kontrata ${u.sale.contractNo}, ${clientName(u.sale)})`, u);
      u.status = 'lire'; u.sale = null;
      await commit('Shitja u anulua.'); return rerender();
    }
    case 'toggle-inst': {
      if (!can.sell()) return;
      const u = Q.unit(id), i = u.sale.installments.find(x => x.id === b.dataset.i);
      i.paid = !i.paid; i.paidDate = i.paid ? todayISO() : null;
      addLog(`${i.paid ? 'Shënoi të paguar' : 'Shënoi të papaguar'} këstin prej ${eur(i.amount)} (afati ${fmtDate(i.due)}) për ${unitName(u).toLowerCase()}`, u);
      await commit(i.paid ? 'Kësti u shënua i paguar.' : 'Kësti u shënua i papaguar.'); return rerender();
    }
    case 'print-sale': return printSale(Q.unit(id));
    case 'plan-zoom': {
      const u = Q.unit(id);
      const m = modal({ title: 'Plani: ' + unitName(u), size: 'xl', body: `<div class="plan-zoom">${planHtml(u)}</div>`, noFooter: true });
      const head = m.form.querySelector('.modal-head');
      const dl = document.createElement('button'); dl.type = 'button'; dl.className = 'btn sm'; dl.textContent = 'Shkarko planin';
      dl.addEventListener('click', () => {
        if (u.plan && u.plan.type === 'image') { const a = document.createElement('a'); a.href = u.plan.data; a.download = `plani-${u.number}.jpg`; a.click(); }
        else downloadFile(`plani-${u.number}.svg`, planHtml(u, 'light'), 'image/svg+xml');
      });
      head.insertBefore(dl, head.lastElementChild);
      return;
    }
    case 'filter-status': App.filters.status = b.dataset.v; $$('#filters [data-act=filter-status]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); return applyFilters();
    case 'export-csv': return exportCSV();
    case 'add-user': return userForm();
    case 'edit-user': return userForm(D().users.find(u => u.id === id));
    case 'delete-user': {
      const u = D().users.find(x => x.id === id);
      if (!await confirmBox(`Ta fshij përdoruesin ${esc(u.name)}?`, { ok: 'Fshije' })) return;
      D().users = D().users.filter(x => x.id !== id);
      await commit('Përdoruesi u fshi.'); return rerender();
    }
    case 'export-backup':
      downloadFile(`kopje-rezerve-banesat-${todayISO()}.json`, JSON.stringify(D(), null, 1), 'application/json');
      return toast('Kopja rezervë u shkarkua.');
    case 'reset-demo':
      if (!await confirmBox('Të fshihen të gjitha të dhënat dhe të rikthehen të dhënat demo? Bëj kopje rezervë para kësaj nëse ke të dhëna të vërteta.', { ok: 'Rikthe të dhënat demo' })) return;
      await Store.reset(); App.user = D().users.find(u => u.role === 'admin'); App.sel = {};
      try { sessionStorage.setItem('mb_user', App.user.id); } catch (e2) { /* */ }
      toast('Të dhënat demo u rikthyen.'); location.hash = '#/komplekset'; return renderShell();
  }
});

document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.filter) { App.filters[t.dataset.filter] = t.value; applyFilters(); }
  if (t.dataset.sfilter) {
    App.salesFilter[t.dataset.sfilter] = t.value;
    const pos = t.selectionStart, name = t.name;
    rerender();
    const n = document.querySelector(`[name="${name}"]`); if (n) { n.focus(); if (pos != null && n.setSelectionRange && n.type === 'search') n.setSelectionRange(pos, pos); }
  }
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.dataset.actChange === 'import-backup') {
    const file = t.files[0]; if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!data || !Array.isArray(data.complexes) || !Array.isArray(data.units) || !Array.isArray(data.users)) throw new Error('Skedari nuk është kopje rezervë e këtij aplikacioni.');
      if (!await confirmBox(`Të zëvendësohen të dhënat aktuale me kopjen rezervë (${data.complexes.length} komplekse, ${data.units.length} njësi)?`, { ok: 'Rikthe kopjen' })) { t.value = ''; return; }
      data.log = data.log || []; data.floors = data.floors || []; data.company = data.company || { name: 'Kompania' };
      await Store.replace(data);
      App.user = D().users.find(u => u.username === App.user.username) || D().users.find(u => u.role === 'admin');
      App.sel = {};
      toast('Kopja rezervë u rikthye.'); renderShell();
    } catch (err) { toast(err.message, 'error'); }
    t.value = '';
  }
});
document.addEventListener('submit', async e => {
  if (e.target.id === 'company-form') {
    e.preventDefault();
    const name = e.target.company.value.trim(); if (!name) return;
    D().company.name = name; await commit('Emri i kompanisë u ruajt.'); renderShell();
  }
});
document.addEventListener('keydown', e => {
  if (!App.user) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); return openPalette(); }
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  if (e.key === '/' && !typing && !$('#modal-root').children.length) { e.preventDefault(); return openPalette(); }
  if (e.key === 'Escape' && !$('#modal-root').children.length && !$('.palette-back') && $('#drawer-root').children.length) return closeDrawer();
  if (e.key === 'Enter' && e.target.matches && e.target.matches('tr.click[data-href], .pl-u, .sky-b')) {
    if (e.target.dataset.href) location.hash = e.target.dataset.href; else e.target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  }
  if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && !typing && App.route.page === 'complex' && App.mode === '3d' && !$('#modal-root').children.length && !$('#drawer-root').children.length && !$('.palette-back')) {
    const fl = Q.floors(App.route.id); const i = fl.findIndex(f => f.id === App.sel[App.route.id]);
    const ni = e.key === 'ArrowUp' ? Math.max(0, i - 1) : Math.min(fl.length - 1, i + 1);
    if (fl[ni]) { e.preventDefault(); selectFloor(fl[ni].id); }
  }
});
window.addEventListener('hashchange', () => { if (App.user) route(false); });
window.addEventListener('afterprint', () => { $('#print-root').innerHTML = ''; });

/* ---------- Nisja ---------- */
(async function start() {
  try { await Store.init(); }
  catch (err) { $('#app').innerHTML = `<div class="empty"><p>Të dhënat nuk u ngarkuan: ${esc(err.message)}</p></div>`; return; }
  let id = null;
  try { id = sessionStorage.getItem('mb_user'); } catch (e) { /* */ }
  const u = id && D().users.find(x => x.id === id);
  if (u) { App.user = u; renderShell(); } else renderLogin();
  if (Store.mode === 'memory') toast('Shfletuesi nuk lejon ruajtjen e të dhënave. Hape aplikacionin me Edge ose Chrome.', 'error');
})();
