// GrowthApex OS: la app del equipo comercial. Notion es la fuente de verdad; esto es la cabina.
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = n => (n === null || n === undefined || isNaN(n)) ? '—' : new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0, useGrouping: 'always' }).format(Math.round(n)) + ' €';
const pct = n => (n === null || n === undefined) ? '—' : Math.round(n * 100) + ' %';
const app = $('#app');

const S = { me: null, view: 'hoy', today: null, currentId: null, scope: 'mine', numTab: 'today', numRep: '', pipeRep: '', pipeLane: '', pipeMkt: '', pipeQ: '', guionQ: '', guionLead: true, busy: false };

// ---------------- api ----------------
async function api(path, body) {
  const opt = body ? { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-OS': '1' }, body: JSON.stringify(body) } : {};
  let res;
  try { res = await fetch('/os/api/' + path, { credentials: 'same-origin', ...opt }); }
  catch { throw new Error('Sin conexión. Revisa internet y prueba otra vez.'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Algo ha fallado');
  return data;
}

function toast(text, err) {
  const t = $('#toast');
  t.textContent = text; t.className = 'toast' + (err ? ' err' : ''); t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, err ? 4500 : 2200);
}

// ---------------- formatting helpers ----------------
const CAT = {
  'Clinics / Dental / Aesthetics / Veterinary': 'Clínica', 'Home Services / Trades': 'Oficio', 'Legal / Accounting / Real Estate': 'Despacho / Inmobiliaria',
  'Academy / Training': 'Academia', 'Premium Local Service': 'Servicio local', 'Other': 'Otro',
};
const STAGE = {
  'Ready To Dial': 'Por llamar', 'Called — No Answer': 'No contestó', 'Conversation': 'En conversación', 'Preview Booked': 'Demo agendada',
  'Preview Built': 'Demo hecha', 'Preview Held': 'Vio la demo', 'Offer Made': 'Oferta hecha', 'Agreement Sent': 'Acuerdo enviado',
  'Deposit Paid': 'Pagado', 'In Build': 'Ajustes', 'Client Review': 'En revisión', 'Won — Paid': 'Publicada', 'Lost': 'Perdido', 'Do Not Contact': 'No contactar',
};
function when(iso) {
  if (!iso) return '';
  const d = new Date(iso.length === 10 ? iso + 'T09:00:00' : iso);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  const t = iso.length === 10 ? '' : d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  if (sameDay) return t ? 'hoy ' + t : 'hoy';
  const tm = new Date(now); tm.setDate(tm.getDate() + 1);
  if (d.toDateString() === tm.toDateString()) return 'mañana ' + t;
  return d.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }) + (t ? ' ' + t : '');
}
function rating(hook) { const m = String(hook || '').match(/(\d)[,.](\d)/); return m ? `${m[1]},${m[2]}` : '[nota]'; }
function firstName(s) { return String(s || '').trim().split(/\s+/)[0] || ''; }
function isMobileEs(p) { const d = String(p || '').replace(/\D/g, '').replace(/^34(?=\d{9}$)/, ''); return /^[67]\d{8}$/.test(d); }
function waNumber(p) {
  let d = String(p || '').replace(/\D/g, '');
  if (/^[67]\d{8}$/.test(d)) d = '34' + d;
  if (/^0044/.test(d)) d = d.slice(2);
  return d;
}
function waLink(phone, text) { return `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(text)}`; }
function telLink(p) { return 'tel:' + String(p || '').replace(/[^\d+]/g, ''); }
function fill(text, lead) {
  const me = S.me?.user?.name || '';
  const l = lead || {};
  return String(text)
    .replace(/\[Negocio\]/g, l.company || '[Negocio]')
    .replace(/\[Nombre del dueño\]/g, firstName(l.owner) || '[Nombre del dueño]')
    .replace(/\[nombre\]/g, firstName(l.owner) || '[nombre]')
    .replace(/\[tu nombre\]/g, me || '[tu nombre]')
    .replace(/\[reseñas\]/g, l.reviews ?? '[reseñas]')
    .replace(/\[nota\]/g, rating(l.hook))
    .replace(/\[ciudad\]/g, l.location || '[ciudad]')
    .replace(/\[enlace\]/g, l.demo || '[enlace]');
}
function bar(v, max, cls = '') { const w = max ? Math.min(100, Math.round(v / max * 100)) : 0; return `<div class="bar ${cls}"><i style="width:${w}%"></i></div>`; }
async function copy(text) { try { await navigator.clipboard.writeText(text); toast('Copiado'); } catch { toast('No se pudo copiar', true); } }

// ---------------- nav ----------------
const ICONS = {
  hoy: '<path d="M4 6h16M4 12h10M4 18h7" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/><circle cx="18" cy="16" r="3" fill="none" stroke="currentColor" stroke-width="2"/>',
  clientes: '<path d="M4 20c0-4 4-6 8-6s8 2 8 6" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/>',
  numeros: '<path d="M5 20V11M12 20V5M19 20v-6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  equipo: '<circle cx="8" cy="9" r="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17" cy="9" r="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M2 20c0-3 3-5 6-5s6 2 6 5M14 15c3 0 8 1 8 5" fill="none" stroke="currentColor" stroke-width="2"/>',
  guion: '<path d="M6 3h9l4 4v14H6z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 11h7M9 15h7" stroke="currentColor" stroke-width="2"/>',
  empresa: '<path d="M3 21V8l9-5 9 5v13" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 21v-6h6v6" fill="none" stroke="currentColor" stroke-width="2"/>',
};
ICONS.pipeline = '<rect x="3" y="4" width="5" height="16" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/><rect x="10" y="4" width="5" height="11" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/><rect x="17" y="4" width="4" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/>';
ICONS.coach = '<path d="M12 3a4 4 0 0 1 4 4v4a4 4 0 0 1-8 0V7a4 4 0 0 1 4-4z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>';
const LABEL = { hoy: 'Hoy', pipeline: 'Pipeline', clientes: 'Clientes', numeros: 'Números', equipo: 'Equipo', guion: 'Guion', empresa: 'Empresa', coach: 'Coach' };
const isAdmin = () => S.me?.user?.role === 'admin';
function views() {
  return isAdmin() ? ['equipo', 'empresa', 'pipeline', 'clientes', 'numeros', 'coach', 'hoy', 'guion'] : ['hoy', 'pipeline', 'clientes', 'numeros', 'coach', 'equipo', 'guion'];
}
function renderTabs() {
  const html = views().map(v => `<button data-v="${v}" class="${S.view === v ? 'on' : ''}"><svg viewBox="0 0 24 24">${ICONS[v]}</svg>${isAdmin() && v === 'equipo' ? 'Inicio' : LABEL[v]}</button>`).join('');
  $('#tabs').innerHTML = html; $('#sideTabs').innerHTML = html;
}
['#tabs', '#sideTabs'].forEach(id => $(id).addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (b) go(b.dataset.v); }));
function go(v) {
  S.view = v; renderTabs(); window.scrollTo(0, 0);
  ({ hoy: viewHoy, coach: viewCoach, pipeline: viewPipeline, clientes: viewClientes, numeros: viewNumeros, equipo: viewEquipo, guion: viewGuion, empresa: viewEmpresa, ayuda: viewAyuda })[v]();
  try { localStorage.setItem('os.view', v); } catch {}
}

// theme: light by default, switch in the header / sidebar
function paintTheme() {
  const dark = document.documentElement.dataset.theme === 'dark';
  $('#themeBtn').textContent = dark ? '☀️' : '🌙';
  $('#sideTheme').textContent = dark ? '☀️  Modo claro' : '🌙  Modo oscuro';
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = dark ? '#0a0c0d' : '#f5f6f7';
}
function toggleTheme() {
  const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem('os.theme', t); } catch {}
  paintTheme(); applyGlass();
  if (!$('#glassPanel').hidden) drawGlassPanel();
}
$('#themeBtn').onclick = toggleTheme; $('#sideTheme').onclick = toggleTheme;
// ---- glass appearance: presets, sliders and tint, saved per browser
const GLASS_PRESETS = { clear: { blur: 8, alpha: 22, sat: 150, edge: 75 }, frosted: { blur: 22, alpha: 50, sat: 130, edge: 60 }, solid: { blur: 0, alpha: 92, sat: 100, edge: 35 } };
let GLASS = {}; try { GLASS = JSON.parse(localStorage.getItem('os.glass') || '{}'); } catch {}
function applyGlass() {
  window.OSGlass && OSGlass.apply(GLASS);
  try { localStorage.setItem('os.glass', JSON.stringify(GLASS)); } catch {}
}
const themeNow = () => document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
function currentGlass() {
  const cs = getComputedStyle(document.documentElement);
  const num = k => parseFloat(cs.getPropertyValue(k));
  const tint = cs.getPropertyValue('--g-tint').trim().split(/\s+/).map(Number);
  return { blur: Math.round(num('--g-blur')), alpha: Math.round(num('--g-alpha') * 100), sat: Math.round(num('--g-sat') * 100), edge: Math.round(num('--g-edge') * 100),
    tint: (GLASS.tints || {})[themeNow()] || '#' + tint.map(x => (x | 0).toString(16).padStart(2, '0')).join('') };
}
function drawGlassPanel() {
  const p = $('#glassPanel'), c = currentGlass();
  const row = (k, label, min, max, unit) => `<div class="gp-row"><label for="gp-${k}">${label}<span id="gpv-${k}">${c[k]}${unit}</span></label><input type="range" id="gp-${k}" min="${min}" max="${max}" value="${c[k]}"></div>`;
  p.innerHTML = `<header><h3>🪟 Apariencia del cristal</h3><button class="icon" id="gpX" aria-label="Cerrar">✕</button></header>
    <div class="sub" style="margin-top:4px">Ajusta el material en toda la app. Se guarda en este navegador. El texto cambia solo de color para que siempre se lea bien.</div>
    <button class="btn ghost sm" id="gpReset2" style="margin-top:10px">↺ Restablecer por defecto</button>
    <div class="gp-preview"><span>Vista previa del cristal</span></div>
    <div class="gp-presets">${[['clear', 'Claro'], ['frosted', 'Esmerilado'], ['solid', 'Sólido']].map(([k, l]) => `<button data-gp="${k}" class="${GLASS.preset === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    ${row('blur', 'Desenfoque', 0, 40, ' px')}${row('alpha', 'Opacidad', 5, 100, ' %')}${row('sat', 'Saturación', 80, 200, ' %')}${row('edge', 'Brillo del borde', 0, 100, ' %')}
    <div class="gp-tint"><span>Tinte del cristal</span><input type="color" id="gp-tint" value="${c.tint}"></div>
    <div class="gp-lbl">Fondo</div>
    <div class="gp-bgs">
      <button data-bgv="" class="gp-bg aurora ${!GLASS.bg ? 'on' : ''}"><i></i><span>Aurora</span></button>
      <button data-bgv="plain" class="gp-bg plain ${GLASS.bg === 'plain' ? 'on' : ''}"><i></i><span>Liso</span></button>
      ${[['mar', 'Mar'], ['noche', 'Noche'], ['atardecer', 'Atardecer']].map(([k, l]) => `<button data-bgv="img:${k}" class="gp-bg ${GLASS.bg === 'img:' + k ? 'on' : ''}"><i style="background-image:url(/os/bg/${k}-t.jpg)"></i><span>${l}</span></button>`).join('')}
      <button data-bgv="img:own" class="gp-bg own ${GLASS.bg === 'img:own' ? 'on' : ''}"><i ${ownBg() ? `style="background-image:url(${ownBg()})"` : ''}>${ownBg() ? '' : '＋'}</i><span>Tu foto</span></button>
    </div>
    <input type="file" id="gpFile" accept="image/*" hidden>
    ${(GLASS.bg || '').startsWith('img:') ? `<div class="gp-row"><label for="gp-dim">Suavizar la foto<span id="gpv-dim">${GLASS.dim ?? (document.documentElement.dataset.theme === 'dark' ? 40 : 25)} %</span></label><input type="range" id="gp-dim" min="0" max="80" value="${GLASS.dim ?? (document.documentElement.dataset.theme === 'dark' ? 40 : 25)}"></div>
    ${GLASS.bg === 'img:own' ? '<button class="btn ghost sm" id="gpChange" style="margin-top:6px">Cambiar foto</button>' : ''}` : ''}
    <button class="btn ghost block" id="gpReset" style="margin-top:14px">↺ Restablecer por defecto</button>`;
  $('#gpX').onclick = () => { p.hidden = true; };
  $$('[data-gp]', p).forEach(b => b.onclick = () => { GLASS = { ...GLASS, ...GLASS_PRESETS[b.dataset.gp], preset: b.dataset.gp }; applyGlass(); drawGlassPanel(); });
  ['blur', 'alpha', 'sat', 'edge'].forEach(k => { const i = $('#gp-' + k); i.oninput = () => { GLASS[k] = +i.value; GLASS.preset = null; applyGlass(); $('#gpv-' + k).textContent = i.value + (k === 'blur' ? ' px' : ' %'); $$('[data-gp]', p).forEach(x => x.classList.remove('on')); }; });
  $('#gp-tint').oninput = e => { GLASS.tints = { ...(GLASS.tints || {}), [themeNow()]: e.target.value }; applyGlass(); };
  $$('[data-bgv]', p).forEach(b => b.onclick = () => {
    if (b.dataset.bgv === 'img:own' && !ownBg()) { $('#gpFile').click(); return; }
    GLASS.bg = b.dataset.bgv || null; applyGlass(); drawGlassPanel();
  });
  const dim = $('#gp-dim'); if (dim) dim.oninput = () => { GLASS.dim = +dim.value; applyGlass(); $('#gpv-dim').textContent = dim.value + ' %'; };
  const ch = $('#gpChange'); if (ch) ch.onclick = () => $('#gpFile').click();
  $('#gpFile').onchange = e => { const f = e.target.files[0]; if (f) loadOwnBg(f); };
  $('#gpReset').onclick = $('#gpReset2').onclick = () => { GLASS = {}; applyGlass(); drawGlassPanel(); toast('Apariencia restablecida'); };
}
function ownBg() { try { return localStorage.getItem('os.bgimg'); } catch { return null; } }
// shrink the photo in the browser so it fits in local storage (about 1920 px wide, JPEG)
function loadOwnBg(file) {
  const url = URL.createObjectURL(file), img = new Image();
  img.onload = () => {
    const k = Math.min(1, 1920 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
    let q = .82, data = c.toDataURL('image/jpeg', q);
    while (data.length > 1.6e6 && q > .4) { q -= .12; data = c.toDataURL('image/jpeg', q); }
    try { const t = document.createElement('canvas'); t.width = t.height = 1; const x = t.getContext('2d'); x.drawImage(c, 0, 0, 1, 1);
      localStorage.setItem('os.bgimgC', JSON.stringify([...x.getImageData(0, 0, 1, 1).data.slice(0, 3)])); } catch {}
    try { localStorage.setItem('os.bgimg', data); } catch { toast('Esa foto es demasiado grande. Prueba con otra.'); return; }
    GLASS.bg = 'img:own'; applyGlass(); drawGlassPanel();
  };
  img.onerror = () => { URL.revokeObjectURL(url); toast('No se ha podido abrir esa imagen.'); };
  img.src = url;
}
function toggleGlass() { const p = $('#glassPanel'); if (p.hidden) { drawGlassPanel(); p.hidden = false; } else p.hidden = true; }
$('#glassBtn').onclick = toggleGlass; $('#sideGlass').onclick = toggleGlass;

paintTheme();

// ---------------- Hoy ----------------
function queueList() {
  const t = S.today; if (!t) return [];
  const now = Date.now();
  const dueNow = t.due.filter(l => !l.nextFollowUp || Date.parse(l.nextFollowUp.length === 10 ? l.nextFollowUp + 'T00:00:00' : l.nextFollowUp) <= now + 5 * 60000);
  const later = t.due.filter(l => !dueNow.includes(l));
  return [...dueNow.map(l => ({ ...l, _due: true })), ...t.fresh, ...later.map(l => ({ ...l, _later: true }))];
}
function currentLead() {
  const list = queueList();
  return list.find(l => l.id === S.currentId) || S.extraLead && S.extraLead.id === S.currentId && S.extraLead || list[0] || null;
}

async function loadToday(silent) {
  try {
    S.today = await api('today');
    if (S.today.claimed && !silent) toast(`${S.today.claimed} leads nuevos asignados a ti`);
  } catch (e) { if (!silent) throw e; }
}

async function viewHoy() {
  if (!S.today) {
    app.innerHTML = '<div class="loading">Preparando tu lista de hoy…</div>';
    try { await loadToday(); } catch (e) { app.innerHTML = `<div class="empty">${esc(e.message)}<br><br><button class="btn" id="retry">Reintentar</button></div>`; $('#retry').onclick = viewHoy; return; }
  }
  if (S.view !== 'hoy') return;
  renderHoy();
}

function boardHtml(b) {
  if (!b || !b.length) return '';
  const me = S.me.user.name, medal = ['🥇', '🥈', '🥉'];
  return `<h2>Clasificación de hoy</h2><div class="card board">
    <div class="pl head"><span></span><span>Comercial</span><span class="n">Llam.</span><span class="n">Demos</span><span class="n">Ventas</span></div>
    ${b.map((r, i) => `<div class="pl ${r.name === me ? 'me' : ''}"><span class="pos">${r.monthSigned || r.calls ? medal[i] || '' : ''}</span>
      <span><b>${esc(r.name)}</b><div class="sub small">${r.monthYes} ${r.monthYes === 1 ? 'venta' : 'ventas'} · ${eur(r.monthSigned)} este mes</div></span>
      <span class="n">${r.calls}</span><span class="n">${r.seen}</span><span class="n">${r.yes}</span></div>`).join('')}
  </div>`;
}

function renderHoy() {
  const t = S.today, st = t.stats, lead = currentLead(), list = queueList();
  const target = t.target.calls;
  const head = `<div class="page-head"><div><div class="eyebrow">${new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}</div><h1>Hola, ${esc(S.me.user.name)} 👋</h1></div></div>`;
  const side = `<div>
    <div class="stats">
      <div class="stat ${st.dials >= target ? 'ok' : ''}"><b>${st.dials}</b><span>llamadas / ${target}</span></div>
      <div class="stat"><b>${st.owner}</b><span>con el dueño</span></div>
      <div class="stat"><b>${st.demosSent}</b><span>demos</span></div>
      <div class="stat ${st.yes ? 'ok' : ''}"><b>${st.yes}</b><span>ventas</span></div>
    </div>
    ${bar(st.dials, target, st.dials >= target ? 'g' : '')}
    ${t.banner ? `<div class="banner ${t.banner.kind}">${esc(t.banner.text)}</div>` : ''}
    ${boardHtml(t.board)}
    <h2>Tu lista <span class="sub">(${list.length})</span></h2>
    <div class="card queue">${list.slice(0, 40).map(l => `
      <div class="item ${lead && l.id === lead.id ? 'cur' : ''}" data-id="${l.id}">
        <div><div>${esc(l.company)}</div><div class="t">${esc(CAT[l.category] || '')}${l.location ? ' · ' + esc(l.location) : ''}${l.calls ? ' · ' + l.calls + ' llamadas' : ''}</div></div>
        <div class="t right">${l._due ? '🔁 ' + esc(when(l.nextFollowUp)) : l._later ? esc(when(l.nextFollowUp)) : 'nuevo'}</div>
      </div>`).join('') || '<div class="empty">Lista vacía</div>'}</div>
  </div>`;
  if (!lead) {
    app.innerHTML = head + `<div class="split"><div><div class="card empty">No te quedan llamadas para hoy 🎉<br><span class="small">Si es pronto, avisa a Martin para que verifique más leads.</span></div></div>${side}</div>`;
    return;
  }
  app.innerHTML = head + `<div class="split"><div>${leadCard(lead)}
    <div class="label">¿Cómo ha ido?</div>
    <div class="outcomes">
      <button class="btn" data-o="no_answer">📵 No contesta</button>
      <button class="btn" data-o="voicemail">📼 Buzón de voz</button>
      <button class="btn" data-o="gatekeeper">🧑‍💼 Recepción</button>
      <button class="btn" data-o="callback">⏰ Llamar más tarde</button>
      <button class="btn" data-o="demo_sent">📲 Le mando la demo</button>
      <button class="btn" data-o="demo_seen">👀 Ha visto la demo</button>
      <button class="btn" data-o="demo_booked">📅 Demo agendada</button>
      <button class="btn" data-o="offer">💬 Precio dicho: lo piensa</button>
      <button class="btn" data-o="no">🙅 No, gracias</button>
      <button class="btn green full" data-o="yes">🎉 ¡Sí! Cerrar venta</button>
      <button class="btn" data-o="bad">☎️ Número malo / cerrado</button>
      <button class="btn danger" data-o="dnc">⛔ No me llaméis más</button>
    </div>
    <div class="row wrap" style="gap:8px">
      <button class="btn ghost sm" data-o="msg_sent">✓ Solo he mandado un mensaje</button>
      <button class="btn ghost sm" id="escalate">🙋 Avisar a Martin</button>
      <button class="btn ghost sm" id="skip">Saltar →</button>
    </div></div>${side}</div>`;
  $$('.outcomes [data-o], [data-o="msg_sent"]').forEach(b => b.onclick = () => openOutcome(b.dataset.o, lead));
  $$('.queue .item').forEach(i => i.onclick = () => { S.currentId = i.dataset.id; renderHoy(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  $('#skip').onclick = () => { const i = list.findIndex(l => l.id === lead.id); S.currentId = (list[i + 1] || list[0]).id; renderHoy(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  $('#escalate').onclick = () => escalate(lead);
  bindLeadCard(lead);
}

function leadCard(l) {
  const band = (l.band || '').slice(0, 1);
  const waPhone = l.whatsapp || (isMobileEs(l.phone) ? l.phone : null);
  const lastNotes = String(l.notes || '').split('\n').slice(0, 4).join('\n');
  return `<div class="card hi">
    <div class="chips">
      ${band ? `<span class="chip ${band === 'A' ? 'a' : ''}">Banda ${esc(band)}</span>` : ''}
      ${l.category ? `<span class="chip">${esc(CAT[l.category] || l.category)}</span>` : ''}
      ${l.location ? `<span class="chip">${esc(l.location)}</span>` : ''}
      ${l.pipeline ? `<span class="chip c">${esc(STAGE[l.pipeline] || l.pipeline)}</span>` : ''}
      ${l.calls ? `<span class="chip">${l.calls} llamadas</span>` : ''}
      ${l.country && l.country !== 'Spain' ? `<span class="chip y">${esc(l.country)}</span>` : ''}
    </div>
    <div class="lead-name">${esc(l.company)}</div>
    ${l.nextAction || l.nextFollowUp ? `<div class="follow">🔁 <b>${esc(when(l.nextFollowUp))}</b>${l.nextAction ? ' · ' + esc(l.nextAction) : ''}</div>` : ''}
    ${l.hook ? `<div class="hook">El detalle: <b>${esc(l.hook)}</b></div>` : ''}
    <div class="people">Dueño: <b>${esc(l.owner || '¿?')}</b>${l.gatekeeper ? ` · Recepción: <b>${esc(l.gatekeeper)}</b>` : ''}${l.objection ? `<br>Última objeción: <b>${esc(l.objection)}</b>` : ''}</div>
    ${!l.demo ? `<div class="tip">Aún no tiene demo. No digas que está hecha: “Si te parece, te la preparamos hoy mismo y te la mandamos.”</div>` : ''}
    ${l.phone && !isMobileEs(l.phone) && !l.whatsapp ? `<div class="tip">Es un fijo: para la demo pide un móvil (“¿A qué móvil te la mando?”).</div>` : ''}
    <div class="actions">
      ${l.phone ? `<a class="btn accent full" href="${telLink(l.phone)}">📞 Llamar ${esc(l.phone)}</a>` : '<div class="full tip">Sin teléfono en el CRM.</div>'}
      ${l.demo ? `<a class="btn" href="${esc(l.demo)}" target="_blank" rel="noopener">Ver demo</a><button class="btn" id="copyDemo">Copiar enlace</button>` : ''}
      ${l.whatsappOk && waPhone && !l.dnc ? `<a class="btn wa full" href="${waLink(waPhone, waTemplate(l))}" target="_blank" rel="noopener">WhatsApp (tiene permiso)</a>` : ''}
    </div>
    ${lastNotes ? `<div class="notes">${esc(lastNotes)}</div>` : ''}
  </div>`;
}
function bindLeadCard(l) { const c = $('#copyDemo'); if (c) c.onclick = () => copy(l.demo); }

function waTemplate(l) {
  const g = window.GUION.find(s => s.id === 'whatsapp').items;
  const t = l.demoSent && l.demoSent < new Date().toISOString().slice(0, 10) ? g[1].t : g[0].t;
  return fill(t, l);
}

// ---------------- outcome sheets ----------------
function openSheet(html) { $('#sheet').innerHTML = '<div class="grab"></div>' + html; $('#sheetWrap').hidden = false; document.body.style.overflow = 'hidden'; }
function closeSheet() { $('#sheetWrap').hidden = true; document.body.style.overflow = ''; }
$('#sheetWrap').addEventListener('click', e => { if (e.target.id === 'sheetWrap') closeSheet(); });

function followPicker(defKey, required) {
  const d = new Date();
  const mk = (days, h, m) => { const x = new Date(d); x.setDate(x.getDate() + days); if (x.getDay() === 0) x.setDate(x.getDate() + 1); x.setHours(h, m, 0, 0); return x; };
  const opts = {
    m10: ['En 10 min', new Date(Date.now() + 10 * 60000)], h1: ['En 1 h', new Date(Date.now() + 60 * 60000)],
    t17: ['Hoy 17:00', mk(0, 17, 0)], m1030: ['Mañana 10:30', mk(1, 10, 30)], m17: ['Mañana 17:00', mk(1, 17, 0)], d2: ['En 2 días', mk(2, 10, 30)],
  };
  if (d.getHours() >= 17) delete opts.t17;
  return `<div class="field"><label>Siguiente paso${required ? '' : ' (opcional)'}</label>
    <div class="seg" id="fp">${Object.entries(opts).map(([k, [lab, date]]) => `<button type="button" data-t="${date.toISOString()}" class="${k === defKey ? 'on' : ''}">${lab}</button>`).join('')}<button type="button" data-t="custom">Elegir…</button></div>
    <input type="datetime-local" id="fpCustom" hidden style="margin-top:6px"></div>`;
}
function bindFollow() {
  const box = $('#fp'); if (!box) return;
  box.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('button', box).forEach(x => x.classList.remove('on')); b.classList.add('on');
    $('#fpCustom').hidden = b.dataset.t !== 'custom';
  };
}
function followValue() {
  const on = $('#fp button.on'); if (!on) return null;
  if (on.dataset.t === 'custom') { const v = $('#fpCustom').value; return v ? new Date(v).toISOString() : null; }
  return on.dataset.t;
}
const fv = id => ($('#' + id)?.value || '').trim();
const fc = id => !!$('#' + id)?.checked;
const objSelect = (id, cur) => `<select id="${id}"><option value="">—</option>${window.OBJECTIONS.map(o => `<option ${o === cur ? 'selected' : ''}>${esc(o)}</option>`).join('')}<option value="__otra">Otra…</option></select>`;

function openOutcome(o, lead) {
  if (o === 'yes') return openClose(lead);
  if (o === 'no_answer' || o === 'voicemail') return submitOutcome(lead, { outcome: o });
  const T = {
    gatekeeper: { h: 'Recepción o empleado', body: `
      <div class="field"><label>¿Cómo se llama quien ha cogido?</label><input id="gk" value="${esc(lead.gatekeeper)}" placeholder="Nombre"></div>
      <div class="field"><label>¿Cómo se llama el dueño?</label><input id="owner" value="${esc(lead.owner)}" placeholder="Nombre del dueño"></div>
      ${followPicker('m1030', true)}
      <label class="check"><input type="checkbox" id="wa"><span>Me deja el enlace por WhatsApp para el dueño<br><span class="small muted">Solo si te ha dicho que sí</span></span></label>
      <div class="field" id="waNumBox" hidden><label>Móvil para el WhatsApp</label><input id="waNum" inputmode="tel" value="${esc(lead.whatsapp || (isMobileEs(lead.phone) ? lead.phone : ''))}"></div>` },
    callback: { h: 'Llamar más tarde', body: `${followPicker('h1', true)}<div class="field"><label>Nota</label><input id="note" placeholder="Ej.: está con un cliente"></div>` },
    demo_sent: { h: 'Le mando la demo', body: `
      <div class="tip">Solo con su sí: “¿Te la paso por WhatsApp a este número?”. Mándala en menos de 2 minutos y pide que la abra mientras habláis.</div>
      <div class="field"><label>Nombre del dueño</label><input id="owner" value="${esc(lead.owner)}"></div>
      <div class="field"><label>Móvil para el WhatsApp</label><input id="waNum" inputmode="tel" value="${esc(lead.whatsapp || (isMobileEs(lead.phone) ? lead.phone : ''))}" placeholder="6XX XXX XXX"></div>
      <label class="check"><input type="checkbox" id="waYes"><span>Me ha dicho que sí a recibirla por WhatsApp</span></label>
      ${followPicker('m10', true)}` },
    demo_seen: { h: 'Ha visto la demo', body: `
      <div class="tip">Pregunta “¿Qué cambiarías para que sea 100 % vuestra?” y pasa al precio. Cada cambio es una señal de compra.</div>
      <div class="field"><label>Cambios que pide</label><textarea id="note" placeholder="Fotos nuevas, otro color, añadir precios…"></textarea></div>
      ${followPicker('m1030', false)}` },
    demo_booked: { h: '📅 Demo agendada', body: `
      <div class="tip">Interesado pero sin tiempo ahora: cerrad día y hora para enseñarle la web con calma. “¿Te va mejor el jueves a las 11 o a las 17?”</div>
      <div class="field"><label>Nombre del dueño</label><input id="owner" value="${esc(lead.owner)}"></div>
      <div class="field"><label>Día y hora de la llamada de demo</label><input type="datetime-local" id="when"></div>
      <div class="field"><label>Nota (opcional)</label><input id="note" placeholder="Ej.: quiere verla con su socia"></div>
      <div class="sub">Te saldrá en tu lista a esa hora. Confírmalo la tarde antes: “¿Te sigo guardando el hueco?”</div>` },
    offer: { h: 'Precio dicho: lo piensa', body: `
      <div class="tip">“Claro. ¿Qué es lo que te hace dudar: el diseño, el precio, lo que incluye o si os va a servir?” Y deja fecha y hora. Si encaja, la fecha límite: “Las demos las tenemos publicadas 7 días”.</div>
      <div class="field"><label>Su duda</label>${objSelect('obj', lead.objection)}<input id="objOther" hidden placeholder="Con sus palabras" style="margin-top:6px"></div>
      ${followPicker('d2', true)}
      <label class="check"><input type="checkbox" id="emailOk"><span>Acepta que le escribamos por correo de vez en cuando</span></label>
      <div class="field" id="emailBox" hidden><label>Correo</label><input id="email" type="email" value="${esc(lead.email)}"></div>` },
    no: { h: 'No, gracias', body: `
      <div class="tip">Antes de colgar: “¿Es por el momento, por la web en sí, o porque no es prioridad?” Luego: “¿Te parece si de vez en cuando te escribimos por correo con novedades?”</div>
      <div class="label">¿Por qué no? (un toque)</div>
      <div class="seg" id="reasons">${['Precio', 'Ya tiene web', 'No tiene tiempo', 'Mal momento', 'No le ve sentido', 'Otro'].map(r => `<button type="button" data-r="${r}">${r}</button>`).join('')}</div>
      <div class="field"><label>Con sus palabras (opcional)</label>${objSelect('obj', '')}<input id="objOther" hidden style="margin-top:6px"></div>
      <label class="check"><input type="checkbox" id="emailOk"><span>Acepta correos de vez en cuando</span></label>
      <div class="field" id="emailBox" hidden><label>Correo</label><input id="email" type="email" value="${esc(lead.email)}"></div>
      <div class="sub">La app programa el ciclo: WhatsApp día 2 (si dio permiso), correos días 7, 14 y 30 (si los aceptó), llamada día 30 y última el día 90.</div>` },
    bad: { h: 'Número malo o negocio cerrado', body: `<div class="field"><label>Qué pasa</label><select id="reason"><option>Número erróneo</option><option>Negocio cerrado</option><option>No es nuestro cliente</option></select></div>` },
    dnc: { h: '⛔ No me llaméis más', body: `
      <div class="tip">Di: “Perfecto, lo apunto ahora mismo. Disculpa la molestia y que vaya muy bien.” Y cuelga.</div>
      <div class="sub">Se marca No Contactar, se añade al registro y se pide a Martin que retire la demo. Nunca más se contacta por ningún canal.</div>
      <div class="field"><label>Nota (opcional)</label><input id="note"></div>` },
    msg_sent: { h: 'He mandado un mensaje', body: `
      <div class="sub">Usa esto cuando el paso de hoy era un WhatsApp o un correo (seguimiento de 48 h, ciclo de “no”).</div>
      <div class="field"><label>Qué has mandado</label><select id="label"><option>WhatsApp de seguimiento</option><option>Correo de seguimiento</option><option>Otro mensaje</option></select></div>
      ${followPicker('m1030', false)}` },
  }[o];
  openSheet(`<h3>${T.h}</h3><div class="sub">${esc(lead.company)}</div>${T.body}
    <div class="row" style="margin-top:14px;gap:8px"><button class="btn ghost" id="cancel">Cancelar</button><button class="btn ${o === 'dnc' ? 'danger' : 'primary'} grow" id="save">${o === 'dnc' ? 'Marcar No Contactar' : 'Guardar'}</button></div>`);
  bindFollow();
  const rs = $('#reasons'); if (rs) rs.onclick = e => { const b = e.target.closest('button'); if (!b) return; $$('button', rs).forEach(x => x.classList.remove('on')); b.classList.add('on'); };
  const obj = $('#obj'); if (obj) obj.onchange = () => { $('#objOther').hidden = obj.value !== '__otra'; };
  const em = $('#emailOk'); if (em) em.onchange = () => { $('#emailBox').hidden = !em.checked; };
  const wa = $('#wa'); if (wa) wa.onchange = () => { $('#waNumBox').hidden = !wa.checked; };
  $('#cancel').onclick = closeSheet;
  $('#save').onclick = async () => {
    const body = { outcome: o };
    const objection = obj ? (obj.value === '__otra' ? fv('objOther') : obj.value) : '';
    if (objection) body.objection = objection;
    if ($('#owner')) body.ownerName = fv('owner');
    if ($('#gk')) body.gatekeeper = fv('gk');
    if ($('#note')) body.note = fv('note');
    if ($('#reason')) body.reason = fv('reason');
    if (rs) { const on = $('#reasons .on'); if (!on) return toast('Elige el motivo (un toque)', true); body.reason = on.dataset.r; }
    if (o === 'demo_booked') { const v = fv('when'); if (!v) return toast('Pon el día y la hora', true); body.followUp = new Date(v).toISOString(); }
    if ($('#label')) body.label = fv('label');
    if ($('#fp')) body.followUp = followValue();
    if (em && em.checked) { body.emailOk = true; body.email = fv('email'); }
    if (o === 'demo_sent') {
      if (!fc('waYes')) return toast('Marca que te ha dicho que sí al WhatsApp (sin ese sí no se manda)', true);
      body.whatsappOk = true; body.whatsappNumber = fv('waNum');
      if (!isMobileEs(body.whatsappNumber) && !/^\+?\d{9,15}$/.test(body.whatsappNumber.replace(/\s/g, ''))) return toast('Pon el móvil al que mandarla', true);
    }
    if (o === 'gatekeeper' && wa && wa.checked) { body.whatsappOk = true; body.whatsappNumber = fv('waNum'); }
    if (['callback', 'offer', 'gatekeeper'].includes(o) && !body.followUp) return toast('Elige cuándo vuelves a llamar', true);
    const res = await submitOutcome(lead, body, true);
    if (res && body.whatsappOk && lead.demo) {
      const l = { ...lead, ...res.lead };
      const num = body.whatsappNumber || l.whatsapp || l.phone;
      const text = fill(window.GUION.find(s => s.id === 'whatsapp').items[0].t, l);
      openSheet(`<h3>Mándala ya 📲</h3><div class="sub">En menos de 2 minutos, mientras te tiene en la cabeza.</div>
        <div class="msg">${esc(text)}</div>
        <a class="btn wa block" href="${waLink(num, text)}" target="_blank" rel="noopener">Abrir WhatsApp con el mensaje</a>
        <button class="btn ghost block" style="margin-top:8px" id="done">Hecho</button>`);
      $('#done').onclick = closeSheet;
    }
  };
}

async function submitOutcome(lead, body, fromSheet) {
  if (S.busy) return; S.busy = true;
  const btn = $('#save'); if (btn) { btn.disabled = true; btn.textContent = 'Guardando…'; }
  try {
    const res = await api('outcome', { id: lead.id, ...body });
    if (fromSheet) closeSheet();
    toast(res.followUp ? `Guardado · siguiente: ${when(res.followUp)}` : 'Guardado');
    advance(lead, res);
    return res;
  } catch (e) {
    toast(e.message, true);
    if (btn) { btn.disabled = false; btn.textContent = 'Guardar'; }
  } finally { S.busy = false; }
}

// optimistic: drop the lead from today's list (or move it to "later"), go to the next one, refresh in the background
function advance(lead, res) {
  const t = S.today; if (!t) return;
  const list = queueList(); const i = list.findIndex(l => l.id === lead.id);
  t.fresh = t.fresh.filter(l => l.id !== lead.id);
  t.due = t.due.filter(l => l.id !== lead.id);
  const tomorrow = new Date(); tomorrow.setHours(24, 0, 0, 0);
  if (res.followUp && Date.parse(res.followUp) < tomorrow.getTime()) t.due.push({ ...res.lead });
  t.due.sort((a, b) => String(a.nextFollowUp).localeCompare(String(b.nextFollowUp)));
  const next = queueList().filter(l => l.id !== lead.id)[Math.max(0, i)] || queueList()[0];
  S.currentId = next ? next.id : null;
  if (S.view === 'hoy') { renderHoy(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  loadToday(true).then(() => { if (S.view === 'hoy' && $('#sheetWrap').hidden) renderHoy(); });
}

// ---------------- close kit ----------------
function slug(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '').slice(0, 30); }
function openClose(lead) {
  const isEs = !lead.country || lead.country === 'Spain';
  const cur = isEs ? '€' : lead.country === 'United Kingdom' ? '£' : '$';
  const one = isEs ? 500 : 1000, multi = isEs ? 1000 : 2000;
  openSheet(`<h3>🎉 ¡Sí! ${esc(lead.company)}</h3>
    <div class="tip"><b>Paso 9b:</b> después del sí a la de ${one} ${cur}, enséñale la completa (ejemplo: growthapex.ai). Una vez. Si dice que no, cierras la sencilla.</div>
    <div class="label">Lo que compra</div>
    <div class="seg" id="pages"><button type="button" data-v="one" data-p="${one}" class="on">Una página · ${one} ${cur}</button><button type="button" data-v="multi" data-p="${multi}">Varias páginas · ${multi} ${cur}</button></div>
    <div class="field"><label>Alta (${isEs ? 'sin IVA' : 'no VAT'})</label><input id="price" inputmode="numeric" value="${one}"></div>
    <div class="label">Cuota (69 ${cur}/mes)</div>
    <div class="seg" id="plan"><button type="button" data-v="monthly" class="on">Mensual</button><button type="button" data-v="6">6 meses</button><button type="button" data-v="12">12 meses</button></div>
    <div class="sub" id="planNote">Ofrece primero la mensual. Si quieren pagar por adelantado: 6 meses (414 € + IVA) y disfrutan 7, o 12 meses (828 € + IVA) y disfrutan 15. Nunca es un descuento: son meses de regalo.</div>
    <label class="check" id="upBox" hidden><input type="checkbox" id="upGift" checked><span>Regalo del plan de 12 meses: la web de varias páginas al precio de la de una<br><span class="small muted">Solo si dijeron que no a la versión completa (paso 9b). Si ya la pagan, no aplica.</span></span></label>
    <label class="check" id="giftBox"><input type="checkbox" id="gift" checked><span>Firma hoy: el primer mes es un regalo<br><span class="small muted">Solo plan mensual y solo hoy. Nunca lo llames descuento.</span></span></label>
    <div class="label">Datos para la factura</div>
    <div class="field"><label>Nombre completo de quien decide</label><input id="owner" value="${esc(lead.owner)}"></div>
    <div class="field"><label>Razón social (o nombre y apellidos si es autónomo)</label><input id="legal"></div>
    <div class="field"><label>NIF, CIF o DNI</label><input id="tax" autocapitalize="characters"></div>
    <div class="field"><label>Dirección fiscal completa</label><input id="address" placeholder="Calle, número, CP, ciudad"></div>
    <div class="field"><label>Correo para las facturas</label><input id="invEmail" type="email" value="${esc(lead.email)}"></div>
    <div class="field"><label>Teléfono y persona de contacto</label><input id="contact" value="${esc([lead.phone, firstName(lead.owner)].filter(Boolean).join(' · '))}"></div>
    <div class="field"><label>Dominio que quieren</label><input id="domain" value="${esc(slug(lead.company) + (isEs ? '.es' : '.com'))}"></div>
    <div class="field"><label>Cambios que piden (van a la llamada de ajustes)</label><textarea id="changes"></textarea></div>
    <label class="check"><input type="checkbox" id="emailOk" ${lead.emailOk ? 'checked' : ''}><span>Acepta correos de vez en cuando</span></label>
    <div class="sub">Si falta algún dato, envíalo igual: Martin verá qué falta y lo pides por WhatsApp.</div>
    <div class="row" style="margin-top:14px;gap:8px"><button class="btn ghost" id="cancel">Cancelar</button><button class="btn green grow" id="save">Enviar a Martin y marcar acuerdo enviado</button></div>`);
  const segs = id => { const box = $('#' + id); box.onclick = e => { const b = e.target.closest('button'); if (!b) return; $$('button', box).forEach(x => x.classList.remove('on')); b.classList.add('on'); onSeg(id, b); }; };
  const onSeg = (id, b) => {
    if (id === 'pages') $('#price').value = b.dataset.p;
    if (id === 'plan') { const m = b.dataset.v === 'monthly'; $('#giftBox').hidden = !m; if (!m) $('#gift').checked = false; }
    $('#upBox').hidden = !($('#plan .on').dataset.v === '12' && $('#pages .on').dataset.v === 'one');
  };
  segs('pages'); segs('plan');
  $('#cancel').onclick = closeSheet;
  $('#save').onclick = async () => {
    if (S.busy) return;
    const body = {
      id: lead.id, price: Number(fv('price')), pages: $('#pages .on').dataset.v, plan: $('#plan .on').dataset.v, sameDay: fc('gift'), upgradeGift: !$('#upBox').hidden && fc('upGift'), monthlyFee: 69,
      ownerName: fv('owner'), legalName: fv('legal'), taxId: fv('tax'), address: fv('address'), invoiceEmail: fv('invEmail'), contactPhone: fv('contact'),
      domain: fv('domain'), changes: fv('changes'), emailOk: fc('emailOk'),
    };
    S.busy = true; $('#save').disabled = true; $('#save').textContent = 'Enviando…';
    try {
      const res = await api('close', body);
      S.busy = false;
      advance(lead, { lead: res.lead, followUp: null });
      afterClose({ ...lead, ...res.lead }, body, res.missing, cur, isEs);
    } catch (e) { S.busy = false; toast(e.message, true); $('#save').disabled = false; $('#save').textContent = 'Enviar a Martin y marcar acuerdo enviado'; }
  };
}

function afterClose(l, b, missing, cur, isEs) {
  const scope = b.pages === 'multi' ? 'web de varias páginas' : (b.upgradeGift ? 'web de varias páginas (de regalo por el plan de 12 meses)' : 'web de una página');
  const iva = isEs ? ' + IVA' : '';
  const planTxt = b.plan === 'monthly' ? `69 ${cur}${iva} al mes con todo incluido (hasta 5 cambios al mes), sin permanencia${b.sameDay ? ' (el primer mes, de regalo por decidirlo hoy)' : ''}` : (b.plan === '12' ? `12 meses de cuota por adelantado (${69 * 12} ${cur}${iva}) y disfrutáis 15` : `6 meses de cuota por adelantado (${69 * 6} ${cur}${iva}) y disfrutáis 7`);
  const msg = `Genial, ${firstName(b.ownerName) || '[nombre]'}. Resumen: ${scope} para ${l.company}, ${b.price} ${cur}${iva} de alta en un solo pago y ${planTxt}. Os mandamos el acuerdo para firmar. En cuanto esté firmado y entre el pago, hacemos una llamada corta para dejarla a vuestro gusto y la publicamos ese mismo día.\n\nPago: ${b.price} ${cur}${iva}${isEs ? ` (${(b.price * 1.21).toFixed(2).replace('.', ',')} € con IVA)` : ''}\nTitular: Global Sport Brands, S.L. (GrowthApex)\nIBAN: ES78 0049 6761 5422 1008 3317\nConcepto: ${l.company} Web — Alta\n\nEquipo GrowthApex`;
  const num = l.whatsapp || l.phone;
  openSheet(`<h3>Venta enviada a Martin ✅</h3>
    <div class="sub">Está en la bandeja “Para Martin” con los datos para el contrato y la factura.</div>
    ${missing && missing.length ? `<div class="banner warn">Faltan: ${esc(missing.join(', '))}. Pídelos por WhatsApp y pásaselos a Martin.</div>` : ''}
    <div class="label">Resumen para el cliente</div>
    <div class="msg">${esc(msg)}</div>
    <div class="row" style="gap:8px">${num ? `<a class="btn wa grow" href="${waLink(num, msg)}" target="_blank" rel="noopener">Mandar por WhatsApp</a>` : ''}<button class="btn" id="cp">Copiar</button></div>
    <div class="tip">Cuando Martin confirme que el pago ha entrado, márcalo en Clientes y haced la llamada de ajustes. Se publica ese mismo día.</div>
    <button class="btn ghost block" id="done">Seguir llamando</button>`);
  $('#cp').onclick = () => copy(msg);
  $('#done').onclick = closeSheet;
}

async function escalate(lead) {
  openSheet(`<h3>🙋 Avisar a Martin</h3><div class="sub">${esc(lead.company)}</div>
    <div class="field"><label>¿Qué hace falta?</label><textarea id="esc" placeholder="Ej.: quieren tienda online / piden descuento / tema de contrato"></textarea></div>
    <div class="tip">Mientras tanto: “Lo consulto y te digo hoy mismo.”</div>
    <div class="row" style="gap:8px"><button class="btn ghost" id="cancel">Cancelar</button><button class="btn primary grow" id="save">Enviar</button></div>`);
  $('#cancel').onclick = closeSheet;
  $('#save').onclick = async () => {
    try { await api('escalate', { id: lead.id, text: fv('esc') }); closeSheet(); toast('Enviado a Martin'); } catch (e) { toast(e.message, true); }
  };
}

// ---------------- search ----------------
function openSearch() {
  openSheet(`<h3>Buscar un negocio</h3><div class="field"><input id="q" placeholder="Nombre o teléfono" autocomplete="off"></div><div id="res" class="queue"></div>`);
  const q = $('#q'); q.focus();
  let t;
  q.oninput = () => {
    clearTimeout(t);
    t = setTimeout(async () => {
      if (q.value.trim().length < 2) { $('#res').innerHTML = ''; return; }
      try {
        const r = await api('search?q=' + encodeURIComponent(q.value.trim()));
        $('#res').innerHTML = r.results.map(l => `<div class="item" data-id="${l.id}"><div>${esc(l.company)}<div class="t">${esc(STAGE[l.pipeline] || l.pipeline || '')}${l.location ? ' · ' + esc(l.location) : ''}</div></div><div class="t">${esc(l.rep || 'libre')}</div></div>`).join('')
          + r.hidden.map(h => `<div class="item"><div class="muted">${esc(h.company)}</div><div class="t">de ${esc(h.rep)}</div></div>`).join('')
          || '<div class="empty">Nada</div>';
        $$('#res .item[data-id]').forEach(i => i.onclick = async () => {
          const { lead } = await api('lead?id=' + i.dataset.id);
          S.extraLead = lead; S.currentId = lead.id; closeSheet(); go('hoy');
        });
      } catch (e) { $('#res').innerHTML = `<div class="empty">${esc(e.message)}</div>`; }
    }, 300);
  };
}
$('#searchBtn').onclick = openSearch; $('#sideSearch').onclick = openSearch;

// ---------------- Clientes ----------------
const STEPS = ['Acuerdo', 'Pagado', 'Ajustes', 'Publicada', 'Día 7', 'Día 30'];
function stepOf(l) {
  const base = { 'Agreement Sent': 0, 'Deposit Paid': 1, 'In Build': 2, 'Client Review': 2, 'Won — Paid': 3 }[l.pipeline] ?? 0;
  if (base === 3 && l.state?.day30) return 5;
  if (base === 3 && l.state?.day7) return 4;
  return base;
}
const NEXT = [
  { a: 'deposit', label: '💶 Pago recibido', msg: null, tip: 'Márcalo solo cuando Martin confirme que ha entrado. Justo después, la llamada de ajustes.' },
  { a: 'onboarding', label: '✅ Llamada de ajustes hecha', msg: 'Pago recibido' },
  { a: 'live', label: '🚀 Web publicada', msg: 'Web publicada', tip: 'Publícala hoy mismo (48 h como mucho) y manda el mensaje.' },
  { a: 'day7', label: '⭐ Seguimiento del día 7 hecho', msg: 'Día 7' },
  { a: 'day30', label: '📞 Llamada del día 30 hecha', msg: 'Día 30 (llamada)' },
];
async function viewClientes() {
  app.innerHTML = '<div class="loading">Cargando clientes…</div>';
  let d;
  try { d = await api('clients' + (S.scope === 'all' ? '?scope=all' : '')); } catch (e) { app.innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
  if (S.view !== 'clientes') return;
  const msgs = window.GUION.find(s => s.id === 'fulfillment').items;
  app.innerHTML = `<h1>Clientes</h1>
    ${S.me.user.role === 'admin' ? `<div class="seg-tabs"><button data-s="all" class="${S.scope === 'all' ? 'on' : ''}">Todo el equipo</button><button data-s="mine" class="${S.scope === 'mine' ? 'on' : ''}">Los que cierro yo</button></div>` : ''}
    ${d.countdown.length ? `<h2>Demos en cuenta atrás ⏳</h2><div class="card queue">${d.countdown.map(l => `<div class="item"><div>${esc(l.company)}<div class="t">${esc(STAGE[l.pipeline] || '')}${l.rep && S.scope === 'all' ? ' · ' + esc(l.rep) : ''}</div></div><div class="t ${l.daysLeft <= 2 ? '' : ''}">${l.daysLeft > 0 ? `quedan ${l.daysLeft} días` : 'se retira hoy'}</div></div>`).join('')}</div>
      <div class="sub">La demo se retira a los 7 días si no firman. Úsalo: “Te la dejo hasta el [día]”.</div>` : ''}
    <h2>En marcha</h2>
    ${d.clients.length ? d.clients.map(l => {
      const s = stepOf(l), nx = NEXT[s];
      const m = nx && nx.msg ? msgs.find(x => x.h === nx.msg) : null;
      return `<div class="card" data-id="${l.id}">
        <div class="row between"><div><b>${esc(l.company)}</b><div class="sub">${esc(l.location || '')}${S.scope === 'all' && l.rep ? ' · ' + esc(l.rep) : ''}</div></div><span class="chip ${s >= 3 ? 'g' : 'c'}">${esc(STEPS[s])}</span></div>
        <div class="stepper">${STEPS.map((_, i) => `<i class="${i < s ? 'done' : i === s ? 'now' : ''}"></i>`).join('')}</div>
        <div class="sub">${eur(l.price)} ${l.upgraded ? '· varias páginas' : '· una página'} · ${esc(l.plan || 'Monthly').replace('Monthly', 'mensual').replace('months', 'meses')}${l.sameDay ? ' · 1er mes regalo' : ''}${l.cancelled ? ' · <b style="color:var(--red)">cuota cancelada</b>' : ''}</div>
        ${l.nextAction ? `<div class="follow">${esc(when(l.nextFollowUp))} · ${esc(l.nextAction)}</div>` : ''}
        ${m && m.copy ? `<div class="msg small">${esc(fill(m.t, { ...l, demo: l.finalWebsite || l.demo }))}</div>` : ''}
        <div class="row wrap" style="gap:8px">
          ${nx ? `<button class="btn primary sm" data-a="${nx.a}">${nx.label}</button>` : '<span class="chip g">Completado</span>'}
          ${m && m.copy ? `<button class="btn sm" data-copy="${esc(fill(m.t, { ...l, demo: l.finalWebsite || l.demo }))}">Copiar mensaje</button>` : ''}
          ${l.phone ? `<a class="btn sm ghost" href="${telLink(l.phone)}">Llamar</a>` : ''}
          ${S.me.user.role === 'admin' && s >= 3 && !l.cancelled ? '<button class="btn sm danger" data-a="cancel">Canceló la cuota</button>' : ''}
        </div>
        ${nx && nx.tip ? `<div class="sub" style="margin-top:6px">${esc(nx.tip)}</div>` : ''}
      </div>`;
    }).join('') : '<div class="card empty">Aún no hay clientes. El primero está a una llamada 💪</div>'}`;
  $$('.seg-tabs [data-s]').forEach(b => b.onclick = () => { S.scope = b.dataset.s; viewClientes(); });
  $$('[data-copy]').forEach(b => b.onclick = () => copy(b.dataset.copy));
  $$('[data-a]').forEach(b => b.onclick = () => clientStep(b.closest('.card').dataset.id, b.dataset.a, d.clients.find(c => c.id === b.closest('.card').dataset.id)));
}
function clientStep(id, a, l) {
  const extra = a === 'deposit' ? `<div class="field"><label>Importe recibido (sin IVA)</label><input id="amt" inputmode="numeric" value="${Math.round(l.price || 0)}"></div><div class="tip">¿Martin te ha confirmado que ha entrado? Si no, espera.</div>`
    : a === 'live' ? `<div class="field"><label>Dirección de la web publicada</label><input id="url" placeholder="https://..." value="${esc(l.finalWebsite || '')}"></div><div class="tip">Comprueba que carga en su dominio antes de marcarla.${l.depositAmount && l.depositAmount < l.price ? ' Este cliente es de los de 50/50: al marcarla se cuenta el resto del alta.' : ''}</div>`
    : a === 'cancel' ? '<div class="tip">Marca que ha cancelado la cuota mensual. El alta no se devuelve.</div>' : '';
  openSheet(`<h3>${esc(l.company)}</h3>${extra}<div class="field"><label>Nota (opcional)</label><input id="note"></div>
    <div class="row" style="gap:8px"><button class="btn ghost" id="cancel">Cancelar</button><button class="btn primary grow" id="save">Confirmar</button></div>`);
  $('#cancel').onclick = closeSheet;
  $('#save').onclick = async () => {
    try {
      await api('client', { id, action: a, amount: $('#amt') ? Number(fv('amt')) : undefined, url: fv('url'), note: fv('note') });
      closeSheet(); toast(a === 'live' ? '¡Web publicada! 🚀' : 'Hecho'); viewClientes();
    } catch (e) { toast(e.message, true); }
  };
}

// ---------------- Números ----------------
function ring(x, isNow) {
  const goal = x.goal || 1, p = Math.max(0, Math.min(1, x.cash / goal));
  const R = 52, C = 2 * Math.PI * R;
  const started = Date.parse(x.start + 'T00:00:00') <= Date.now();
  const color = p >= 1 ? 'var(--green)' : `color-mix(in srgb, var(--green) ${Math.round(p * 70)}%, var(--accent))`;
  const left = Math.max(0, x.goal - x.cash);
  const d = s => new Date(s + 'T12:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  return `<div class="ring ${isNow ? 'now' : ''}">
    <svg viewBox="0 0 130 130"><circle class="trk" cx="65" cy="65" r="${R}" fill="none" stroke-width="11"/>
      <circle cx="65" cy="65" r="${R}" fill="none" stroke-width="11" stroke-linecap="round" style="stroke:${color};transition:stroke-dashoffset 1s ease" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - p)}" transform="rotate(-90 65 65)"/>
      <text class="val" x="65" y="64" text-anchor="middle">${esc(eur(x.cash))}</text><text class="of" x="65" y="80" text-anchor="middle">de ${esc(eur(x.goal))}</text></svg>
    <div class="rl">Mes ${x.n}${p >= 1 ? ' ✅' : ''}</div>
    <div class="rs">${d(x.start)} – ${d(x.end)}</div>
    <div class="rs">${!started ? 'Aún no ha empezado' : p >= 1 ? '¡Conseguido! 🔥' : `Faltan ${eur(left)} · ~${Math.ceil(left / 650)} webs`}</div>
  </div>`;
}
function fourteenDays(daily) {
  const map = Object.fromEntries((daily || []).map(x => [x.day, x]));
  const out = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    if (d.getDay() === 0) continue;
    const iso = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    out.push(map[iso] || { day: iso, dials: 0, owner: 0, seen: 0, yes: 0 });
  }
  return out;
}
function chartHtml(daily, target) {
  const days = fourteenDays(daily);
  const max = Math.max(target * 1.15, ...days.map(x => x.dials), 1);
  return `<div class="chart">
    <div class="goal" style="bottom:${target / max * 100}%"><span>${target}</span></div>
    ${days.map(x => `<div class="col ${x.dials >= target ? 'hit' : x.dials ? 'part' : ''}" title="${x.day.slice(8)}/${x.day.slice(5, 7)}: ${x.dials} llamadas · ${x.owner || 0} con el dueño · ${x.seen || 0} demos vistas · ${x.yes || 0} ventas">
      ${x.dials ? `<b>${x.dials}</b>` : ''}<i style="height:${Math.round(x.dials / max * 100)}%"></i></div>`).join('')}
  </div>
  <div class="chart-x">${days.map(x => `<span>${new Date(x.day + 'T12:00:00').toLocaleDateString('es-ES', { weekday: 'narrow' })}${x.day.slice(8)}</span>`).join('')}</div>`;
}
async function viewNumeros(rep) {
  if (rep === undefined) rep = S.numRep;
  app.innerHTML = '<div class="loading">Calculando…</div>';
  let d;
  try { d = await api('numbers' + (rep ? '?rep=' + encodeURIComponent(rep) : '')); } catch (e) { app.innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
  if (S.view !== 'numeros') return;
  S.numRep = d.team ? '' : d.rep;
  const admin = isAdmin();
  const m = d.months[d.month - 1];
  const f = { today: d.today, week: d.week, month: d.monthStats }[S.numTab];
  const steps = [
    ['Llamadas', f.dials, null, null, ''],
    ['Contestan', f.connects, f.dials, 1 / 3, 'Horarios, calidad de los leads, guion de recepción'],
    ['Con el dueño', f.owner, f.connects, 1 / 2, 'Guion de recepción y pedir la mejor hora para volver a llamar'],
    ['Demos enviadas', f.demosSent, f.owner, 1 / 3, 'La apertura, el detalle y la frase del regalo'],
    ['Ofertas', f.offers, f.demosSent, 1 / 2, 'Preguntar su reacción y pasar al precio'],
    ['Ventas', f.yes, f.offers, 1 / 3, 'Cómo dices el precio, objeciones y mandar el acuerdo el mismo día'],
  ];
  let weak = -1, worst = 9;
  steps.forEach((x, i) => { if (x[2] >= 5 && x[3]) { const r = (x[1] / x[2]) / x[3]; if (r < worst) { worst = r; weak = i; } } });
  const top = Math.max(1, steps[0][1]);
  const who = d.team ? 'del equipo' : admin ? 'de ' + d.rep : '';
  app.innerHTML = `<div class="page-head"><div><div class="eyebrow">Mes ${m.n} del plan · cobrado sin IVA</div><h1>${admin ? 'Números ' + esc(who) : 'Tus números'}</h1></div>
      ${admin ? `<div class="seg-tabs" id="repSel"><button data-r="" class="${d.team ? 'on' : ''}">Equipo</button>${d.reps.map(r => `<button data-r="${esc(r)}" class="${r === d.rep ? 'on' : ''}">${esc(r)}</button>`).join('')}</div>` : ''}</div>
    <div class="card"><h3>Objetivos de los tres meses</h3><div class="rings">${d.months.map(x => ring(x, x.n === d.month)).join('')}</div></div>
    <div class="grid4">
      <div class="kpi"><b>${eur(d.commission.thisMonth)}</b><span>comisión ganada este mes</span>${d.commission.older ? `<div class="small" style="margin-top:4px;color:var(--amber)">+ ${eur(d.commission.older)} de meses anteriores sin pagar</div>` : ''}</div>
      <div class="kpi"><b>${m.live}</b><span>webs vendidas este mes</span></div>
      <div class="kpi"><b>${eur(m.cash)}</b><span>cobrado este mes</span></div>
      ${d.unpaid.count ? `<div class="kpi warn"><b>${eur(d.unpaid.amount)}</b><span>${d.unpaid.count === 1 ? '1 venta' : d.unpaid.count + ' ventas'} con el sí, pero sin pagar</span></div>` : `<div class="kpi"><b>${Math.round(d.commission.rate * 100)} %</b><span>de comisión sobre el alta</span></div>`}
    </div>
    ${d.unpaid.count ? `<div class="banner warn">Hay ${d.unpaid.count === 1 ? 'una venta' : d.unpaid.count + ' ventas'} con el sí pero sin el pago: ${d.unpaid.list.map(x => esc(x.company)).join(', ')}. Lo normal es que se pague el mismo día.</div>` : ''}
    <div class="grid2" style="margin-top:12px">
      <div class="card"><div class="row between"><h3 style="margin:0">Dónde se escapan las ventas</h3>
        <div class="seg-tabs" style="margin:0">${[['today', 'Hoy'], ['week', 'Semana'], ['month', 'Mes']].map(([k, l]) => `<button data-n="${k}" class="${S.numTab === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>
        <div class="fun" style="margin-top:14px">${steps.map((x, i) => `<div class="st ${i === weak ? 'weak' : ''}"><span class="lbl">${x[0]}</span>
          <div class="track"><i style="width:${Math.max(x[1] ? 8 : 0, Math.round(x[1] / top * 100))}%">${x[1] || ''}</i></div>
          <span class="r">${x[2] ? Math.round(x[1] / x[2] * 100) + ' % · obj. ' + Math.round(x[3] * 100) + ' %' : ''}</span></div>`).join('')}</div>
        ${weak >= 0 ? `<div class="tip" style="margin-top:12px">Paso más flojo: <b>${steps[weak][0].toLowerCase()}</b>. Trabaja en: ${esc(steps[weak][4])}.</div>` : '<div class="sub" style="margin-top:10px">Con unas cuantas llamadas más verás dónde se rompe el embudo.</div>'}
      </div>
      <div class="card"><h3>Llamadas nuevas, últimos 14 días</h3>
        ${chartHtml(d.daily, d.target.calls)}
        <div class="sub" style="margin-top:8px">Objetivo: ${d.target.calls} al día. En verde, los días que se llegó. Pasa el dedo o el ratón por un día para ver el detalle.</div>
      </div>
    </div>`;
  $$('[data-n]').forEach(b => b.onclick = () => { S.numTab = b.dataset.n; viewNumeros(S.numRep); });
  $$('#repSel [data-r]').forEach(b => b.onclick = () => viewNumeros(b.dataset.r));
  $$('.chart .col').forEach(c => c.onclick = () => toast(c.title));
}

// ---------------- Equipo (y el inicio de Martin) ----------------
async function viewEquipo() {
  app.innerHTML = '<div class="loading">Cargando equipo…</div>';
  let d, b;
  try { [d, b] = await Promise.all([api('team'), api('board')]); } catch (e) { app.innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
  if (S.view !== 'equipo') return;
  const ms = d.milestones, target = d.month === 1 ? 80 : 120, admin = isAdmin();
  const tToday = d.reps.reduce((a, r) => ({ dials: a.dials + r.today.dials, owner: a.owner + r.today.owner, seen: a.seen + r.today.demosSeen, yes: a.yes + r.today.yes }), { dials: 0, owner: 0, seen: 0, yes: 0 });
  const teamRing = ring({ n: d.month, start: d.monthRange.start, end: d.monthRange.end, cash: d.teamMonth, goal: d.teamGoal }, true);
  app.innerHTML = `<div class="page-head"><div><div class="eyebrow">${new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
      <h1>${admin ? `Hola, ${esc(S.me.user.name)} 👋` : 'Equipo'}</h1>${admin ? '<div class="sub">Así va el equipo de ventas hoy.</div>' : ''}</div></div>
    <div class="grid4">
      <div class="kpi"><b>${tToday.dials}<span class="small muted"> / ${target * d.reps.length}</span></b><span>llamadas hoy</span></div>
      <div class="kpi"><b>${tToday.owner}</b><span>con el dueño hoy</span></div>
      <div class="kpi"><b>${tToday.seen}</b><span>demos vistas hoy</span></div>
      <div class="kpi"><b>${tToday.yes}</b><span>ventas hoy</span></div>
    </div>
    ${admin && d.unpaid.length ? `<div class="banner warn">${d.unpaid.length === 1 ? 'Una venta tiene' : d.unpaid.length + ' ventas tienen'} el sí pero no el pago: ${d.unpaid.map(x => `${esc(x.company)} (${esc(x.rep)})`).join(', ')}.</div>` : ''}
    <div class="split" style="margin-top:12px">
      <div>
        <div class="card"><div class="grid2" style="align-items:center">
          <div>${teamRing}</div>
          <div><div class="eyebrow">Cobrado por el equipo desde el ${new Date(S.me.start).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}</div>
            <div class="big">${eur(d.total)}</div>
            ${ms.slice(1).map(x => `<div style="margin-top:12px"><div class="row between small"><span>${eur(x.amount)} antes del ${new Date(x.by).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}</span><span>${Math.min(100, Math.round(d.total / x.amount * 100))} %</span></div>${bar(d.total, x.amount, d.total >= x.amount ? 'g' : '')}</div>`).join('')}
          </div></div></div>
        <h2>Cada comercial · mes ${d.month}</h2>
        ${d.reps.sort((a, b2) => b2.cash - a.cash).map((r, i) => `<div class="card">
          <div class="row between"><b style="font-size:16px">${i === 0 && r.cash > 0 ? '🥇 ' : ''}${esc(r.name)}</b><span class="sub">${eur(r.cash)} / ${eur(r.goal)}</span></div>
          <div style="margin:8px 0">${bar(r.cash, r.goal, r.cash >= r.goal ? 'g' : '')}</div>
          <div class="kpis k4">
            <div class="kpi"><b>${r.today.dials}<span class="small muted"> / ${target}</span></b><span>llamadas hoy</span></div>
            <div class="kpi"><b>${r.today.owner}</b><span>dueños hoy</span></div>
            <div class="kpi"><b>${r.month.yes}</b><span>ventas este mes</span></div>
            <div class="kpi"><b>${r.month.owner ? Math.round(r.month.yes / r.month.owner * 100) + ' %' : '—'}</b><span>dueño → venta</span></div>
          </div></div>`).join('')}
      </div>
      <div>${boardHtml(b.board)}
        ${admin ? `<div class="card"><h3>Atajos</h3><div class="row wrap" style="gap:8px"><button class="btn sm" data-go="empresa">🏢 Empresa y Para Martin</button><button class="btn sm" data-go="pipeline">🗂️ Pipeline</button><button class="btn sm" data-go="numeros">📊 Números</button></div></div>` : ''}
      </div>
    </div>`;
  $$('[data-go]').forEach(x => x.onclick = () => go(x.dataset.go));
}


// ---------------- Coach ----------------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
function coachResultHtml(r, meta) {
  const col = r.score >= 75 ? 'var(--green)' : r.score >= 50 ? 'var(--amber)' : 'var(--red)';
  return `<div class="row" style="gap:14px;align-items:center"><div class="coach-score" style="border-color:${col};color:${col}">${r.score}</div>
      <div><div class="eyebrow">${esc(meta || '')}</div><div style="font-weight:600">${esc(r.resumen || '')}</div></div></div>
    ${(r.bien || []).length ? `<div class="label">Lo que has hecho bien</div>${r.bien.map(x => `<div class="tip" style="border-left-color:var(--green)">✅ ${esc(x)}</div>`).join('')}` : ''}
    ${(r.mejorar || []).length ? `<div class="label">Qué cambiar</div>${r.mejorar.map(x => `<div class="card flat" style="margin:6px 0;padding:12px"><div class="eyebrow">${esc(x.momento || '')}</div>
      ${x.dijo ? `<div class="small muted" style="margin-top:4px">Dijiste: “${esc(x.dijo)}”</div>` : ''}<div style="margin-top:4px"><b>Mejor:</b> ${esc(x.mejor || '')}</div></div>`).join('')}` : ''}
    ${r.ejercicio ? `<div class="label">Ejercicio para mañana</div><div class="tip">🎯 ${esc(r.ejercicio)}</div>` : ''}`;
}
async function viewCoach() {
  app.innerHTML = '<div class="loading">Cargando el coach…</div>';
  let d;
  try { d = await api('coach'); } catch (e) { app.innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
  if (S.view !== 'coach') return;
  S.coachSc = d.scenarios;
  const when2 = ts => new Date(ts).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  app.innerHTML = `<div class="page-head"><div><div class="eyebrow">Entrenamiento</div><h1>Coach</h1><div class="sub">Practica con clientes simulados y sube tus llamadas reales para saber exactamente qué mejorar.</div></div></div>
    <div class="grid2">
      <div class="card"><h3>🎭 Practicar una llamada</h3><div class="sub">Elige un cliente. Te contesta como uno de verdad; al terminar te da la nota y qué cambiar.${SR ? ' Puedes hablar con el micro.' : ''}</div>
        <div style="margin-top:10px">${d.scenarios.map(x => `<button class="btn ghost block" style="justify-content:space-between;margin:6px 0" data-sc="${x.k}"><span>${esc(x.t)}</span><span class="chip ${x.lvl === 'Difícil' ? 'a' : x.lvl === 'Medio' ? 'y' : 'g'}">${esc(x.lvl)}</span></button>`).join('')}</div>
      </div>
      <div class="card"><h3>🎧 Revisar una llamada real</h3><div class="sub">Sube la grabación (m4a, mp3 o wav, hasta 25 MB) o pega la transcripción. Avisa siempre al cliente de que la llamada se graba (el iPhone lo hace solo) y úsala solo para formación.</div>
        <div class="field"><label>Negocio (opcional)</label><input id="cvCo" placeholder="Ej.: Barbería Lucas"></div>
        <div class="field"><label>Grabación</label><input type="file" id="cvFile" accept="audio/*,.m4a,.mp3,.wav,.ogg,.webm"></div>
        <div class="field"><label>…o pega la transcripción</label><textarea id="cvText" placeholder="Comercial: Hola, buenos días…"></textarea></div>
        <div class="row" style="gap:8px"><select class="inp" id="cvLang"><option value="es">Español</option><option value="en">English</option></select><button class="btn accent grow" id="cvGo">Analizar la llamada</button></div>
      </div>
    </div>
    <h2>${isAdmin() ? 'Últimos ensayos y revisiones del equipo' : 'Tu historial'}</h2>
    <div class="card">${d.items.length ? `<table class="t">${d.items.map(x => `<tr data-ci="${x.id}" style="cursor:pointer"><td><b>${x.kind === 'practice' ? '🎭 Ensayo' : '🎧 Llamada real'}</b><div class="sub">${esc(x.scenario || '')}</div></td>${isAdmin() ? `<td>${esc(x.rep)}</td>` : ''}<td class="sub">${when2(x.ts)}</td><td class="right"><span class="chip ${x.score >= 75 ? 'g' : x.score >= 50 ? 'y' : 'a'}">${x.score}</span></td></tr>`).join('')}</table>` : '<div class="empty">Aún no hay nada. Empieza con un ensayo: 5 minutos al día marcan la diferencia.</div>'}</div>`;
  $$('[data-sc]').forEach(b => b.onclick = () => startPractice(b.dataset.sc));
  $$('[data-ci]').forEach(r => r.onclick = () => { const x = d.items.find(i => String(i.id) === r.dataset.ci); if (x?.result) openSheet(`<h3>${x.kind === 'practice' ? 'Ensayo' : 'Llamada real'}${isAdmin() ? ' · ' + esc(x.rep) : ''}</h3>${coachResultHtml(x.result, x.scenario)}<button class="btn ghost block" style="margin-top:12px" id="ciClose">Cerrar</button>`); $('#ciClose') && ($('#ciClose').onclick = closeSheet); });
  $('#cvGo').onclick = async () => {
    const f = $('#cvFile').files[0], text = $('#cvText').value.trim(), b = $('#cvGo');
    if (!f && text.length < 80) return toast('Sube la grabación o pega la transcripción', true);
    if (f && f.size > 25 * 1024 * 1024) return toast('El audio pasa de 25 MB', true);
    b.disabled = true; b.textContent = f ? 'Transcribiendo y analizando…' : 'Analizando…';
    try {
      const body = { company: $('#cvCo').value, lang: $('#cvLang').value };
      if (f) body.audio = await new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = ko; r.readAsDataURL(f); });
      else body.transcript = text;
      const r = await api('coach-review', body);
      openSheet(`<h3>Revisión de la llamada</h3>${coachResultHtml(r.result, body.company)}<details class="acc" style="margin-top:10px"><summary>Transcripción</summary><div class="in"><div class="msg">${esc(r.transcript)}</div></div></details><button class="btn ghost block" style="margin-top:12px" id="cvClose">Cerrar</button>`);
      $('#cvClose').onclick = () => { closeSheet(); viewCoach(); };
    } catch (e) { toast(e.message, true); }
    b.disabled = false; b.textContent = 'Analizar la llamada';
  };
}
function startPractice(k) {
  const sc = S.coachSc.find(x => x.k === k);
  const P = { k, msgs: [], speak: !!window.speechSynthesis, busy: false };
  const lang = sc.lang === 'en' ? 'en-GB' : 'es-ES';
  app.innerHTML = `<div class="page-head"><div><div class="eyebrow">Ensayo · ${esc(sc.lvl)}</div><h1>${esc(sc.t)}</h1><div class="sub">Tú eres el comercial. Escribe${SR ? ' o pulsa el micro y habla' : ''} como en una llamada real.</div></div>
      <div class="row" style="gap:8px"><button class="btn sm ghost" id="pSpk">${P.speak ? '🔊 Voz activada' : '🔇 Sin voz'}</button><button class="btn sm accent" id="pEnd">Terminar y ver nota</button><button class="btn sm ghost" id="pOut">Salir</button></div></div>
    <div class="card coach-call"><div class="chat" id="pChat"></div>
      <form class="ask" id="pAsk">${SR ? '<button type="button" class="btn sm" id="pMic" title="Hablar">🎙️</button>' : ''}<input id="pIn" placeholder="${sc.lang === 'en' ? 'Hey [Name]…' : 'Hola, buenos días, ¿[nombre]?'}" autocomplete="off"><button class="btn accent sm" style="min-height:42px">Enviar</button></form></div>`;
  const draw = () => { $('#pChat').innerHTML = P.msgs.map(m => `<div class="bubble ${m.role === 'user' ? 'me' : 'ava'}${m.typing ? ' typing' : ''}">${esc(m.content)}</div>`).join('') || '<div class="bubble ava typing">Llamando…</div>'; $('#pChat').scrollTop = 1e6; };
  const say = t => { if (!P.speak || !window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t.replace(/\([^)]*\)/g, '')); u.lang = lang; u.rate = 1.05; speechSynthesis.speak(u); };
  const turn = async () => {
    P.busy = true; P.msgs.push({ role: 'assistant', content: '…', typing: true }); draw();
    let r; try { r = await api('coach-practice', { scenario: k, messages: P.msgs.filter(m => !m.typing).map(({ role, content }) => ({ role, content })) }); } catch (e) { r = {}; }
    P.msgs.pop();
    if (r.reply) { P.msgs.push({ role: 'assistant', content: r.reply }); say(r.reply); }
    else toast(r.limit ? 'Por hoy ya has practicado mucho 💪' : 'El cliente no contesta ahora mismo. Prueba otra vez.', true);
    P.busy = false; draw();
  };
  const send = t => { t = t.trim(); if (!t || P.busy) return; P.msgs.push({ role: 'user', content: t }); $('#pIn').value = ''; draw(); turn(); };
  $('#pAsk').onsubmit = e => { e.preventDefault(); send($('#pIn').value); };
  $('#pSpk').onclick = () => { P.speak = !P.speak; if (!P.speak) speechSynthesis?.cancel(); $('#pSpk').textContent = P.speak ? '🔊 Voz activada' : '🔇 Sin voz'; };
  $('#pOut').onclick = () => { speechSynthesis?.cancel(); viewCoach(); };
  if (SR) {
    $('#pMic').onclick = () => {
      const rec = new SR(); rec.lang = lang; rec.interimResults = false; rec.maxAlternatives = 1;
      $('#pMic').textContent = '⏺️'; speechSynthesis?.cancel();
      rec.onresult = e => send(e.results[0][0].transcript);
      rec.onend = () => { const m = $('#pMic'); if (m) m.textContent = '🎙️'; };
      rec.onerror = () => toast('No te he oído. Prueba otra vez o escribe.', true);
      rec.start();
    };
  }
  $('#pEnd').onclick = async () => {
    speechSynthesis?.cancel();
    if (P.msgs.filter(m => m.role === 'user').length < 2) return toast('Habla un poco más antes de pedir la nota', true);
    const b = $('#pEnd'); b.disabled = true; b.textContent = 'Corrigiendo…';
    try {
      const r = await api('coach-score', { scenario: k, messages: P.msgs.map(({ role, content }) => ({ role, content })) });
      openSheet(`<h3>Tu nota</h3>${coachResultHtml(r.result, sc.t)}<div class="row" style="gap:8px;margin-top:12px"><button class="btn accent grow" id="pAgain">Repetir</button><button class="btn ghost grow" id="pBack">Volver al Coach</button></div>`);
      $('#pAgain').onclick = () => { closeSheet(); startPractice(k); };
      $('#pBack').onclick = () => { closeSheet(); viewCoach(); };
    } catch (e) { toast(e.message, true); }
    b.disabled = false; b.textContent = 'Terminar y ver nota';
  };
  draw(); turn();
}

// ---------------- Pipeline ----------------
const LANES = [
  { k: 'call', t: 'Por llamar', s: ['Ready To Dial', 'Called — No Answer'] },
  { k: 'conv', t: 'En conversación', s: ['Conversation'] },
  { k: 'booked', t: 'Demo agendada', s: ['Preview Booked'] },
  { k: 'seen', t: 'Vio la demo', s: ['Preview Held'] },
  { k: 'think', t: 'Lo piensa', s: ['Offer Made'] },
  { k: 'yes', t: 'Sí · sin pagar', s: ['Agreement Sent'] },
  { k: 'paid', t: 'Pagado · ajustes', s: ['Deposit Paid', 'In Build', 'Client Review'] },
  { k: 'live', t: 'Publicada', s: ['Won — Paid'] },
  { k: 'later', t: 'No, gracias', s: ['Lost'] },
  { k: 'dnc', t: 'No contactar', s: ['Do Not Contact'] },
];
async function viewPipeline() {
  app.innerHTML = '<div class="loading">Cargando el pipeline…</div>';
  let d;
  try { d = await api('pipeline' + (isAdmin() && S.pipeRep ? '?rep=' + encodeURIComponent(S.pipeRep) : '')); } catch (e) { app.innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
  if (S.view !== 'pipeline') return;
  const draw = () => {
    const q = S.pipeQ.toLowerCase();
    const leads = d.leads.filter(l => (!S.pipeMkt || (S.pipeMkt === 'es' ? (l.country || 'Spain') === 'Spain' : (l.country && l.country !== 'Spain')))
      && (!q || (l.company + ' ' + (l.location || '') + ' ' + (l.phone || '')).toLowerCase().includes(q)));
    const over = leads.filter(l => l.overdue && !['Won — Paid', 'Do Not Contact'].includes(l.stage)).length;
    const lanes = LANES.filter(x => !S.pipeLane || x.k === S.pipeLane);
    const sortL = arr => arr.sort((a, b) => (b.overdue - a.overdue) || String(a.next || '9').localeCompare(String(b.next || '9')));
    $('#pipeStats').innerHTML = `${leads.length} leads${over ? ` · <b style="color:var(--red)">${over} atrasados</b>` : ' · nada atrasado ✨'}`;
    $('#kanban').innerHTML = lanes.map(x => {
      const items = sortL(leads.filter(l => x.s.includes(l.stage)));
      return `<div class="kcol"><h4>${x.t}<span>${items.length}</span></h4>${items.slice(0, 120).map(l => `<div class="kcard ${l.overdue && !['Won — Paid', 'Do Not Contact'].includes(l.stage) ? 'over' : ''}" data-id="${l.id}">
        <b>${esc(l.company)}</b>
        <div class="m">${isAdmin() && l.rep ? esc(l.rep) + ' · ' : ''}${esc(l.location || '')}${l.country && l.country !== 'Spain' ? ' · ' + esc(l.country) : ''}${l.price ? ' · ' + eur(l.price) : ''}</div>
        ${l.last ? `<div class="m">${l.lastAt ? esc(l.lastAt) + ' · ' : ''}${esc(l.last)}</div>` : ''}
        ${l.next ? `<div class="nx">${l.overdue ? 'Atrasado · ' : '🔁 '}${esc(when(l.next))}${l.action ? ' · ' + esc(l.action) : ''}</div>` : l.stage === 'Lost' && l.lossReason ? `<div class="m">Motivo: ${esc(l.lossReason)}</div>` : ''}
      </div>`).join('') || '<div class="sub" style="padding:6px 4px">Nada aquí</div>'}</div>`;
    }).join('');
    $$('.kcard[data-id]').forEach(c => c.onclick = async () => {
      try { const { lead } = await api('lead?id=' + c.dataset.id); S.extraLead = lead; S.currentId = lead.id; go('hoy'); } catch (e) { toast(e.message, true); }
    });
  };
  app.innerHTML = `<div class="page-head"><div><div class="eyebrow">CRM</div><h1>Pipeline</h1><div class="sub" id="pipeStats"></div></div></div>
    <div class="pipe-filters">
      ${isAdmin() ? `<select class="inp" id="pRep"><option value="">Todos los comerciales</option>${[...d.reps, 'Martin'].map(r => `<option ${r === S.pipeRep ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select>` : ''}
      <select class="inp" id="pLane"><option value="">Todas las etapas</option>${LANES.map(x => `<option value="${x.k}" ${x.k === S.pipeLane ? 'selected' : ''}>${x.t}</option>`).join('')}</select>
      <select class="inp" id="pMkt"><option value="">Todos los mercados</option><option value="es" ${S.pipeMkt === 'es' ? 'selected' : ''}>España</option><option value="ukus" ${S.pipeMkt === 'ukus' ? 'selected' : ''}>Reino Unido y EE. UU.</option></select>
      <div class="field" style="margin:0;flex:1;min-width:180px"><input id="pQ" placeholder="Buscar negocio…" value="${esc(S.pipeQ)}"></div>
    </div>
    <div class="sub" style="margin-bottom:8px">España empieza con la llamada; Reino Unido y EE. UU., con el correo y luego la llamada. Toca un negocio para abrirlo.</div>
    <div class="kanban" id="kanban"></div>`;
  const pr = $('#pRep'); if (pr) pr.onchange = () => { S.pipeRep = pr.value; viewPipeline(); };
  $('#pLane').onchange = e => { S.pipeLane = e.target.value; draw(); };
  $('#pMkt').onchange = e => { S.pipeMkt = e.target.value; draw(); };
  $('#pQ').oninput = e => { S.pipeQ = e.target.value; draw(); };
  draw();
}

// ---------------- Guion ----------------
function viewGuion() {
  const lead = currentLead();
  app.innerHTML = `<div class="guion-wrap"><h1>Guion</h1>
    <div class="field"><input id="gq" placeholder="Buscar: caro, socio, buzón, IBAN…" value="${esc(S.guionQ)}"></div>
    ${lead ? `<label class="check"><input type="checkbox" id="gl" ${S.guionLead ? 'checked' : ''}><span>Rellenar con <b>${esc(lead.company)}</b></span></label>` : ''}
    <div id="gbody"></div>
    <div class="sub" style="margin-top:12px">Todo sale del Manual de ventas. Apréndetelo palabra por palabra y luego haz que suene a ti.</div></div>`;
  const draw = () => {
    const q = S.guionQ.toLowerCase();
    const l = S.guionLead ? lead : null;
    const hl = s => { const t = esc(l ? fill(s, l) : s); return q ? t.replace(new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), m => `<mark>${m}</mark>`) : t; };
    $('#gbody').innerHTML = window.GUION.map(sec => {
      const items = sec.items.filter(it => !q || (it.h + ' ' + it.t + ' ' + (it.tip || '')).toLowerCase().includes(q));
      if (!items.length) return '';
      return `<details class="acc" ${q || sec.id === 'frio' ? 'open' : ''}><summary>${esc(sec.title)}</summary><div class="in">${items.map(it => `
        <div class="gi"><h4>${hl(it.h)}</h4><p>${hl(it.t)}</p>${it.tip ? `<div class="tip">${hl(it.tip)}</div>` : ''}${it.copy ? `<button class="btn sm" style="margin-top:6px" data-c="${esc(l ? fill(it.t, l) : it.t)}">Copiar</button>` : ''}</div>`).join('')}</div></details>`;
    }).join('') || '<div class="empty">Nada con eso</div>';
    $$('#gbody [data-c]').forEach(b => b.onclick = () => copy(b.dataset.c));
  };
  $('#gq').oninput = e => { S.guionQ = e.target.value; draw(); };
  const gl = $('#gl'); if (gl) gl.onchange = () => { S.guionLead = gl.checked; draw(); };
  draw();
}

// ---------------- Empresa (Martin) ----------------
async function viewEmpresa() {
  app.innerHTML = '<div class="loading">Cargando la empresa…</div>';
  let d, t;
  try { [d, t] = await Promise.all([api('company'), api('team')]); } catch (e) { app.innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
  if (S.view !== 'empresa') return;
  const o = d.offer, L = d.leads;
  const hrs = Array.from({ length: 12 }, (_, i) => i + 9).map(h => d.hours.find(x => x.hour === h) || { hour: h, dials: 0, owner: 0 });
  const maxH = Math.max(1, ...hrs.map(h => h.dials));
  const dues = d.dues || [], overdueDues = dues.filter(x => x.overdue);
  app.innerHTML = `<div class="page-head"><div><div class="eyebrow">Mes ${d.month} del plan · todo sin IVA</div><h1>Empresa</h1></div><div>${docLinks(true)}</div></div>
  <div class="grid4" style="margin-top:12px">
    <div class="kpi"><b>${eur(d.revenue.thisMonth)}</b><span>cobrado este mes (equipo)</span></div>
    <div class="kpi"><b>${eur(d.mrr.mrr)}</b><span>MRR · ${d.mrr.active} activos</span></div>
    <div class="kpi"><b>${eur(d.ltv.avg)}</b><span>LTV medio por cliente</span></div>
    <div class="kpi ${overdueDues.length || d.unpaid.length ? 'bad' : ''}"><b>${overdueDues.length + d.unpaid.length}</b><span>pagos atrasados o pendientes</span></div>
  </div>
  <h2 style="margin-top:18px">Para Martin <span class="sub">(${d.inbox.length} pendientes)</span></h2>
  <div class="card">${d.inbox.length ? d.inbox.map(x => `<div class="inbox-item">
      <div class="row between"><b>${esc(x.title)}</b><span class="chip ${x.type === 'Contrato y factura' ? 'g' : x.type === 'Retirar demo' ? 'y' : 'a'}">${esc(x.type || '')}</span></div>
      <div class="sub">${esc(x.rep || '')} · ${new Date(x.created).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}${x.amount ? ' · ' + eur(x.amount) : ''}</div>
      <pre>${esc(x.details)}</pre>
      <div class="row" style="gap:8px"><button class="btn sm primary" data-done="${x.id}">Hecho</button><a class="btn sm ghost" href="https://www.notion.so/${x.id.replace(/-/g, '')}" target="_blank" rel="noopener">Abrir en Notion</a><button class="btn sm ghost" data-cp="${esc(x.details)}">Copiar</button></div>
    </div>`).join('') : '<div class="empty">Bandeja vacía ✨</div>'}</div>
  <div class="grid2" style="margin-top:10px">
    <div class="card hi"><h3>Facturación (altas cobradas)</h3>
      <div class="big">${eur(d.revenue.total)}</div><div class="sub">desde el inicio</div>
      <div style="margin-top:10px" class="row between small"><span>Este mes</span><span>${eur(d.revenue.thisMonth)} / ${eur(d.revenue.goalThisMonth)}</span></div>${bar(d.revenue.thisMonth, d.revenue.goalThisMonth)}
      ${t.milestones.slice(1).map(x => `<div style="margin-top:8px" class="row between small"><span>${eur(x.amount)} antes del ${new Date(x.by).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}</span><span>${Math.min(100, Math.round(t.total / x.amount * 100))} %</span></div>${bar(t.total, x.amount)}`).join('')}
    </div>
    <div class="card"><h3>Cada comercial</h3>
      <table class="t"><tr><th></th><th>Hoy</th><th>Dueños</th><th>Ventas mes</th><th class="right">Cobrado mes</th></tr>
      ${t.reps.map(r => `<tr><td><b>${esc(r.name)}</b></td><td>${r.today.dials}</td><td>${r.today.owner}</td><td>${r.month.yes}</td><td class="right">${eur(r.cash)}<div class="sub">${Math.round(r.cash / (r.goal || 1) * 100)} % de ${eur(r.goal)}</div></td></tr>`).join('')}</table>
    </div>
    <div class="card"><h3>Ingresos recurrentes</h3>
      <div class="kpis"><div class="kpi"><b>${eur(d.mrr.mrr)}</b><span>MRR (cuotas activas)</span></div><div class="kpi"><b>${d.mrr.active}</b><span>clientes activos</span></div>
      <div class="kpi"><b>${d.mrr.cancelled}</b><span>bajas</span></div><div class="kpi"><b>${d.mrr.live ? pct(d.mrr.cancelled / d.mrr.live) : '—'}</b><span>tasa de baja</span></div></div>
    </div>
    <div class="card"><h3>Pagos pendientes</h3>
      ${d.unpaid.length ? `<div class="label" style="margin-top:0">Sí, pero sin pagar (alta)</div><table class="t">${d.unpaid.map(x => {
        const days = x.since ? Math.floor((Date.now() - Date.parse(x.since)) / 86400000) : 0;
        return `<tr class="${days >= 1 ? 'over' : ''}"><td><b>${esc(x.company)}</b><div class="sub">${esc(x.rep || '')}</div></td><td>${eur(x.price)}</td><td class="right">${days >= 1 ? `hace ${days} d` : 'hoy'}</td></tr>`;
      }).join('')}</table>` : ''}
      <div class="label">Cuotas (próximos 14 días y atrasadas)</div>
      ${dues.length ? `<table class="t">${dues.map(x => `<tr class="${x.overdue ? 'over' : ''}"><td><b>${esc(x.company)}</b><div class="sub">${x.overdue ? 'Atrasada · ' : ''}${new Date(x.due + 'T12:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}</div></td><td>${eur(x.amount)}</td><td class="right"><button class="btn sm" data-fee="${esc(x.key)}">Cobrada</button></td></tr>`).join('')}</table>` : '<div class="sub">Nada pendiente ✨</div>'}
      <div class="sub" style="margin-top:6px">Las cuotas vencen el día del mes en que se publicó la web (los planes de 6 y 12 meses, cada 7 y 15 meses, que es lo que cubren). Marca “Cobrada” cuando entre.</div>
    </div>
    <div class="card"><h3>Valor de cada cliente (LTV)</h3>
      <div class="kpis"><div class="kpi"><b>${eur(d.ltv.avg)}</b><span>LTV medio</span></div><div class="kpi"><b>${eur(d.ltv.total)}</b><span>LTV total</span></div></div>
      ${d.ltv.list.length ? `<table class="t" style="margin-top:8px">${d.ltv.list.slice(0, 12).map(x => `<tr><td><b>${esc(x.company)}</b><div class="sub">${esc(x.rep || '')}${x.months ? ` · ${x.months} ${x.months === 1 ? 'mes' : 'meses'} publicada` : ''}${x.cancelled ? ' · baja' : ''}</div></td><td class="right"><b>${eur(x.ltv)}</b></td></tr>`).join('')}</table>` : '<div class="sub" style="margin-top:8px">Aún no hay clientes.</div>'}
      <div class="sub" style="margin-top:6px">Alta cobrada más las cuotas de los meses que lleva publicada (sin el mes de regalo).</div>
    </div>
    <div class="card"><h3>Comisiones</h3>
      <table class="t"><tr><th></th><th>Ganado</th><th>Pagado</th><th class="right">Debes</th><th></th></tr>
      ${d.commissions.map(c => `<tr><td><b>${esc(c.rep)}</b></td><td>${eur(c.earned)}</td><td>${eur(c.paid)}</td><td class="right"><b>${eur(c.owed)}</b></td><td class="right">${c.owed ? `<button class="btn sm" data-pay="${esc(c.rep)}" data-amt="${c.owed}">Pagada</button>` : ''}</td></tr>`).join('')}</table>
      <div class="sub">20 % del alta, en cuanto el cliente ha pagado.</div>
    </div>
    <div class="card"><h3>La oferta</h3>
      <div class="kpis">
        <div class="kpi"><b>${pct(o.upgradeRate)}</b><span>suben a varias páginas (obj. 30 %)</span></div>
        <div class="kpi"><b>${pct(o.sameDayRate)}</b><span>firman el mismo día</span></div>
        <div class="kpi"><b>${pct(o.annualRate)}</b><span>plan de 12 meses</span></div>
        <div class="kpi"><b>${pct(o.closeRate)}</b><span>ofertas que cierran</span></div>
        <div class="kpi"><b>${eur(o.avgTicket)}</b><span>ticket medio (obj. 650 €)</span></div>
        <div class="kpi"><b>${o.closes}</b><span>ventas totales</span></div>
      </div>
    </div>
    <div class="card"><h3>Leads</h3>
      <div class="kpis">
        <div class="kpi"><b>${L.readyUnclaimed}</b><span>listos sin asignar</span></div>
        <div class="kpi"><b style="color:${L.daysLeft !== null && L.daysLeft < 3 ? 'var(--red)' : 'inherit'}">${L.daysLeft ?? '—'}</b><span>días de llamadas que quedan</span></div>
        <div class="kpi"><b>${L.needsVerification}</b><span>por verificar</span></div>
        <div class="kpi"><b>${L.avgDials}</b><span>llamadas nuevas al día (equipo)</span></div>
      </div>
      ${L.daysLeft !== null && L.daysLeft < 3 ? '<div class="banner stop">Quedan menos de 3 días de leads: verifica más o arranca la máquina.</div>' : ''}
      ${L.needsVerification ? `<button class="btn sm" id="releaseBtn" style="margin-top:8px">Pasar a “Ready To Dial” los que superan la verificación automática</button><div class="sub" style="margin-top:4px">Teléfono público de Google y fuera del registro No Contactar. Sin Lista Robinson.</div>` : ''}
    </div>
    <div class="card"><h3>Objeciones que más salen (30 días)</h3>
      ${d.objections.length ? d.objections.map(x => `<div class="row between small" style="padding:5px 0;border-bottom:1px solid var(--line)"><span>${esc(x.objection)}</span><b>${x.c}</b></div>`).join('') : '<div class="sub">Sin datos todavía</div>'}
    </div>
    <div class="card"><h3>Por qué dicen que no (60 días)</h3>
      ${(d.noReasons || []).length ? (() => { const mx = Math.max(...d.noReasons.map(x => x.c)); return `<div class="fun">${d.noReasons.map(x => `<div class="st" style="grid-template-columns:130px 1fr 40px"><span class="lbl">${esc(x.reason)}</span><div class="track"><i style="width:${Math.max(8, Math.round(x.c / mx * 100))}%"></i></div><span class="r">${x.c}</span></div>`).join('')}</div>`; })() : '<div class="sub">Sin datos todavía. Cada “No, gracias” se apunta con un toque.</div>'}
      <div class="sub" style="margin-top:6px">La barra más larga es la objeción que hay que trabajar en el guion.</div>
    </div>
    <div class="card"><h3>Mejores horas para llamar (30 días)</h3>
      ${d.hours.length ? `<div class="bars">${hrs.map(h => `<div style="height:${Math.round(h.dials / maxH * 100)}%;opacity:${h.dials ? .35 + .65 * (h.owner / h.dials) : .2}" title="${h.hour}:00 · ${h.dials} llamadas · ${h.owner} dueños"></div>`).join('')}</div>
      <div class="bars-x">${hrs.map(h => `<span>${h.hour}</span>`).join('')}</div>
      <div class="sub">Altura: llamadas. Brillo: % que acaba hablando con el dueño.</div>` : '<div class="sub">Sin datos todavía</div>'}
    </div>
    <div class="card"><h3>Lo que le preguntan a Ava</h3>
      ${(d.helpQs || []).length ? d.helpQs.map(x => `<div class="small" style="padding:6px 0;border-bottom:1px solid var(--line)"><b>${esc(x.rep)}</b> · ${new Date(x.ts).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}${x.ok ? '' : ' · <span style="color:var(--amber)">sin respuesta</span>'}<br>${esc(x.q)}</div>`).join('') : '<div class="sub">Nadie ha preguntado nada todavía</div>'}
      <div class="sub" style="margin-top:6px">Si algo se repite, es una pista de qué explicar mejor en el manual.</div>
    </div>
  </div>
`;
  const rb = $('#releaseBtn');
  if (rb) rb.onclick = async () => {
    rb.disabled = true; rb.textContent = 'Verificando…';
    try { const r = await api('release', {}); toast(`${r.released} leads listos para llamar${r.skipped ? ` · ${r.skipped} en No Contactar` : ''}`); viewEmpresa(); }
    catch (e) { toast(e.message, true); rb.disabled = false; }
  };
  $$('[data-done]').forEach(b => b.onclick = async () => { b.disabled = true; try { await api('inbox-done', { id: b.dataset.done }); b.closest('.inbox-item').remove(); toast('Hecho'); } catch (e) { toast(e.message, true); b.disabled = false; } });
  $$('[data-cp]').forEach(b => b.onclick = () => copy(b.dataset.cp));
  $$('[data-fee]').forEach(b => b.onclick = async () => { b.disabled = true; try { await api('fee-paid', { key: b.dataset.fee }); b.closest('tr').remove(); toast('Cuota cobrada'); } catch (e) { toast(e.message, true); b.disabled = false; } });
  $$('[data-pay]').forEach(b => b.onclick = () => {
    openSheet(`<h3>Pagar comisión a ${esc(b.dataset.pay)}</h3><div class="field"><label>Importe pagado</label><input id="amt" inputmode="decimal" value="${Number(b.dataset.amt).toFixed(2)}"></div>
      <div class="row" style="gap:8px"><button class="btn ghost" id="cancel">Cancelar</button><button class="btn primary grow" id="save">Registrar pago</button></div>`);
    $('#cancel').onclick = closeSheet;
    $('#save').onclick = async () => { try { await api('payout', { rep: b.dataset.pay, amount: Number(fv('amt').replace(',', '.')) }); closeSheet(); toast('Registrado'); viewEmpresa(); } catch (e) { toast(e.message, true); } };
  });
}


// ---------------- Ayuda: tutorial, FAQ y Ava ----------------

const DOCS = {
  es: '/os/docs/manual-de-ventas.pdf',
  en: '/os/docs/sales-manual-english.pdf',
  plan: '/os/private/plan-de-lanzamiento.pdf',
  seo: '/os/private/posicionamiento-local.pdf',
};
const docLinks = admin => `<div class="row wrap" style="gap:8px">
  <a class="btn sm" href="${DOCS.es}" target="_blank" rel="noopener">📘 Manual de ventas (español)</a>
  <a class="btn sm ghost" href="${DOCS.en}" target="_blank" rel="noopener">📗 Sales manual (English)</a>
  ${admin ? `<a class="btn sm ghost" href="${DOCS.plan}" target="_blank" rel="noopener">🗂️ Plan de lanzamiento (solo Martin)</a><a class="btn sm ghost" href="${DOCS.seo}" target="_blank" rel="noopener">📍 Posicionamiento local: cómo lo entregamos</a>` : ''}</div>`;
let AYUDA = null;
async function ayuda() {
  if (AYUDA) return AYUDA;
  try { AYUDA = await (await fetch('/os/ayuda.json', { credentials: 'same-origin' })).json(); } catch { AYUDA = { tour: [], faq: [] }; }
  return AYUDA;
}
function firstDays() {
  let first = null;
  try { first = localStorage.getItem('os.first'); if (!first) { first = String(Date.now()); localStorage.setItem('os.first', first); } } catch { return true; }
  return Date.now() - Number(first) < 10 * 86400000;
}
$('#helpBtn').onclick = () => go('ayuda'); $('#sideHelp').onclick = () => go('ayuda');

// ---- Ava: the floating 🤖 bubble, on every screen
S.chat = [];
const AVA_SUGS = ['¿Qué hago si me piden descuento?', '¿Cuándo marco el pago?', 'Me dicen que no necesitan web', '¿Cómo se calcula mi comisión?'];
function drawChat() {
  const c = $('#chat'); if (!c) return;
  c.innerHTML = S.chat.map(m => `<div class="bubble ${m.role === 'user' ? 'me' : 'ava'}${m.typing ? ' typing' : ''}">${esc(m.content)}</div>`).join('')
    || '<div class="bubble ava">¡Hola! Soy Ava 🤖 Pregúntame lo que quieras sobre la app, el guion o qué hacer en un caso concreto.</div>';
  c.scrollTop = 1e6;
  $('#sugs').hidden = S.chat.length > 0;
}
async function askAva(text) {
  text = text.trim(); if (!text || S.asking) return;
  S.asking = true;
  S.chat.push({ role: 'user', content: text });
  S.chat.push({ role: 'assistant', content: 'Pensando…', typing: true });
  drawChat(); const inp = $('#askIn'); if (inp) inp.value = '';
  let answer;
  try {
    const r = await api('help', { messages: S.chat.filter(m => !m.typing).slice(-8).map(({ role, content }) => ({ role, content })) });
    answer = r.answer;
  } catch (e) { answer = null; }
  if (!answer) {
    const A = await ayuda();
    const words = text.toLowerCase().split(/\W+/).filter(w => w.length > 3);
    const best = A.faq.map(f => ({ f, n: words.filter(w => (f.q + ' ' + f.a).toLowerCase().includes(w)).length })).sort((a, b) => b.n - a.n)[0];
    answer = best && best.n ? `Ahora mismo no puedo pensar bien, pero esto te puede servir:\n\n${best.f.q}\n${best.f.a}` : 'Ahora mismo no puedo responder. Mira las preguntas frecuentes en Ayuda o pulsa “Avisar a Martin”.';
  }
  S.chat.pop(); S.chat.push({ role: 'assistant', content: answer });
  S.asking = false;
  drawChat();
}
function toggleAva(force) {
  const p = $('#avaPanel');
  const open = force !== undefined ? force : p.hidden;
  if (!open) { p.hidden = true; return; }
  p.innerHTML = `<div class="ava-head"><b><i>🤖</i>Ava <span class="sub" style="font-weight:500">· tu ayudante</span></b><button class="icon" id="avaX" aria-label="Cerrar">✕</button></div>
    <div class="chat" id="chat"></div>
    <div class="sugs" id="sugs">${AVA_SUGS.map(q => `<button>${esc(q)}</button>`).join('')}</div>
    <form class="ask" id="ask"><input id="askIn" placeholder="Escribe tu pregunta…" autocomplete="off"><button class="btn accent sm" style="min-height:42px">Enviar</button></form>`;
  p.hidden = false;
  drawChat();
  $('#avaX').onclick = () => toggleAva(false);
  $('#ask').onsubmit = e => { e.preventDefault(); askAva($('#askIn').value); };
  $$('#sugs button').forEach(b => b.onclick = () => askAva(b.textContent));
  setTimeout(() => $('#askIn')?.focus(), 50);
}
$('#avaBtn').onclick = () => toggleAva();

async function viewAyuda() {
  const A = await ayuda();
  if (S.view !== 'ayuda') return;
  const groups = [...new Set(A.faq.map(f => f.g))];
  app.innerHTML = `<div class="guion-wrap"><h1>Ayuda</h1>
    <div class="card hi">
      <div class="row between wrap"><div><h3 style="margin:0">¿Dudas? Pregúntale a Ava 🤖</h3><div class="sub">Está siempre en la burbuja de abajo a la derecha.</div></div>
      <div class="row" style="gap:8px"><button class="btn sm accent" id="openAva">Abrir el chat</button><button class="btn sm ghost" id="tourAgain">Ver el tutorial</button></div></div>
    </div>
    <h2>Manuales</h2>
    <div class="card">${docLinks(false)}<div class="sub" style="margin-top:8px">El manual completo: oferta, guiones, objeciones, cobro y todo el proceso. En la pestaña Guion tienes lo esencial a mano.</div></div>
    <h2>Preguntas frecuentes</h2>
    <div class="field"><input id="faqQ" placeholder="Buscar en las preguntas…"></div>
    <div class="faq" id="faq"></div></div>`;
  const drawFaq = q => {
    q = (q || '').toLowerCase();
    $('#faq').innerHTML = groups.map(g => {
      const items = A.faq.filter(f => f.g === g && (!q || (f.q + ' ' + f.a).toLowerCase().includes(q)));
      return items.length ? `<div class="faq-g">${esc(g)}</div>` + items.map(f => `<details ${q ? 'open' : ''}><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('') : '';
    }).join('') || '<div class="empty">Nada con eso. Pregúntale a Ava.</div>';
  };
  drawFaq('');
  $('#faqQ').oninput = e => drawFaq(e.target.value);
  $('#tourAgain').onclick = () => startTour();
  $('#openAva').onclick = () => toggleAva(true);
}

let TOUR = { i: 0 };
async function startTour() {
  const A = await ayuda();
  if (!A.tour.length) return;
  TOUR = { i: 0, steps: A.tour };
  $('#tour').hidden = false;
  showStep();
}
function endTour() {
  $('#tour').hidden = true;
  try { localStorage.setItem('os.tour', '1'); } catch {}
}
async function showStep() {
  const st = TOUR.steps[TOUR.i];
  if (st.view && S.view !== st.view) { go(st.view); await new Promise(r => setTimeout(r, st.view === 'hoy' && !S.today ? 2500 : 700)); }
  const pick = sel => [...document.querySelectorAll(sel)].find(e => { const r = e.getBoundingClientRect(); return r.width && r.height; });
  let el = st.sel ? pick(st.sel) : null;
  for (let k = 0; !el && st.sel && k < 10; k++) { await new Promise(r => setTimeout(r, 300)); el = pick(st.sel); }
  const hole = $('#tourHole'), card = $('#tourCard');
  if (el) {
    el.scrollIntoView({ block: 'center', behavior: 'instant' });
    await new Promise(r => setTimeout(r, 120));
    const r = el.getBoundingClientRect(), pad = 6;
    Object.assign(hole.style, { top: r.top - pad + 'px', left: r.left - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
    hole.className = 'tour-hole';
    card.className = 'tour-card' + (r.top + r.height / 2 > window.innerHeight * 0.55 ? ' top' : '');
  } else {
    hole.className = 'tour-hole none'; card.className = 'tour-card';
  }
  const last = TOUR.i === TOUR.steps.length - 1;
  card.innerHTML = `<div class="tour-dots">${TOUR.steps.map((_, k) => `<i class="${k <= TOUR.i ? 'on' : ''}"></i>`).join('')}</div>
    <h3>${esc(st.title)}</h3><p>${esc(st.text)}</p>
    <div class="row" style="gap:8px">${TOUR.i ? '<button class="btn ghost sm" id="tPrev">Atrás</button>' : '<button class="btn ghost sm" id="tSkip">Saltar</button>'}
    <button class="btn primary grow" id="tNext">${last ? '¡Empezar!' : 'Siguiente'}</button></div>`;
  $('#tNext').onclick = () => { if (last) { endTour(); go(isAdmin() ? 'equipo' : 'hoy'); } else { TOUR.i++; showStep(); } };
  const pv = $('#tPrev'); if (pv) pv.onclick = () => { TOUR.i--; showStep(); };
  const sk = $('#tSkip'); if (sk) sk.onclick = endTour;
}

// ---------------- boot ----------------
(async () => {
  try { S.me = await api('me'); }
  catch (e) { app.innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
  $('#sideWho').innerHTML = `Conectado como <b>${esc(S.me.user.name)}</b>`;
  $('#avaBtn').hidden = false;
  if (isAdmin()) S.scope = 'all';
  // Martin's home is the team view; reps start where they left off.
  let v = isAdmin() ? 'equipo' : 'hoy';
  if (!isAdmin()) { try { v = localStorage.getItem('os.view') || 'hoy'; } catch {} }
  if (!views().includes(v) && v !== 'ayuda') v = isAdmin() ? 'equipo' : 'hoy';
  let seen = null; try { seen = localStorage.getItem('os.tour'); } catch {}
  if (!seen) v = isAdmin() ? 'equipo' : 'hoy';
  go(v);
  if (!seen) setTimeout(() => startTour(), 900);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S.view === 'hoy' && $('#sheetWrap').hidden) loadToday(true).then(renderHoy); });
})();
})();
