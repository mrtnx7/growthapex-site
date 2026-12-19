// GrowthApex OS: la app del equipo comercial. Notion es la fuente de verdad; esto es la cabina.
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = n => (n === null || n === undefined || isNaN(n)) ? '—' : new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 }).format(Math.round(n)) + ' €';
const pct = n => (n === null || n === undefined) ? '—' : Math.round(n * 100) + ' %';
const app = $('#app');

const S = { me: null, view: 'hoy', today: null, currentId: null, scope: 'mine', numTab: 'today', guionQ: '', guionLead: true, busy: false };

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
  'Deposit Paid': '1er pago', 'In Build': 'En construcción', 'Client Review': 'En revisión', 'Won — Paid': 'Publicada', 'Lost': 'Perdido', 'Do Not Contact': 'No contactar',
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
const LABEL = { hoy: 'Hoy', clientes: 'Clientes', numeros: 'Números', equipo: 'Equipo', guion: 'Guion', empresa: 'Empresa' };
function renderTabs() {
  const views = ['hoy', 'clientes', 'numeros', 'equipo', 'guion'].concat(S.me.user.role === 'admin' ? ['empresa'] : []);
  $('#tabs').innerHTML = views.map(v => `<button data-v="${v}" class="${S.view === v ? 'on' : ''}"><svg viewBox="0 0 24 24">${ICONS[v]}</svg>${LABEL[v]}</button>`).join('');
}
$('#tabs').addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (b) go(b.dataset.v); });
function go(v) {
  S.view = v; renderTabs(); window.scrollTo(0, 0);
  app.className = v === 'empresa' ? 'wide' : '';
  ({ hoy: viewHoy, clientes: viewClientes, numeros: viewNumeros, equipo: viewEquipo, guion: viewGuion, empresa: viewEmpresa, ayuda: viewAyuda })[v]();
  try { localStorage.setItem('os.view', v); } catch {}
}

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

function renderHoy() {
  const t = S.today, st = t.stats, lead = currentLead(), list = queueList();
  const target = t.target.calls;
  const hi = `
    <div class="row between"><div><h1>Hola, ${esc(S.me.user.name)} 👋</h1><div class="sub">${new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}</div></div></div>
    <div class="stats">
      <div class="stat ${st.dials >= target ? 'ok' : ''}"><b>${st.dials}</b><span>llamadas / ${target}</span></div>
      <div class="stat"><b>${st.owner}</b><span>con el dueño</span></div>
      <div class="stat"><b>${st.demosSent}</b><span>demos</span></div>
      <div class="stat ${st.yes ? 'ok' : ''}"><b>${st.yes}</b><span>ventas</span></div>
    </div>
    ${bar(st.dials, target)}
    ${t.banner ? `<div class="banner ${t.banner.kind}">${esc(t.banner.text)}</div>` : ''}
    ${firstDays() ? `<div class="banner" style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span>¿Alguna duda con la app o el guion? Pregúntale a Ava.</span><button class="btn sm" id="askAva">Preguntar</button></div>` : ''}`;
  if (!lead) {
    setTimeout(() => { const aa = $('#askAva'); if (aa) aa.onclick = () => go('ayuda'); });
    app.innerHTML = hi + `<div class="card empty">No te quedan llamadas para hoy 🎉<br><span class="small">Si es pronto, avisa a Martin para que verifique más leads.</span></div>`;
    return;
  }
  app.innerHTML = hi + leadCard(lead) + `
    <div class="label">¿Cómo ha ido?</div>
    <div class="outcomes">
      <button class="btn" data-o="no_answer">📵 No contesta</button>
      <button class="btn" data-o="voicemail">📼 Buzón de voz</button>
      <button class="btn" data-o="gatekeeper">🧑‍💼 Recepción</button>
      <button class="btn" data-o="callback">⏰ Llamar más tarde</button>
      <button class="btn" data-o="demo_sent">📲 Le mando la demo</button>
      <button class="btn" data-o="demo_seen">👀 Ha visto la demo</button>
      <button class="btn full" data-o="offer">💬 Precio dicho: lo piensa</button>
      <button class="btn green full" data-o="yes">🎉 ¡Sí! Cerrar venta</button>
      <button class="btn" data-o="no">🙅 No, gracias</button>
      <button class="btn" data-o="bad">☎️ Número malo / cerrado</button>
      <button class="btn danger full" data-o="dnc">⛔ No me llaméis más</button>
    </div>
    <div class="row wrap" style="gap:8px">
      <button class="btn ghost sm" data-o="msg_sent">✓ Solo he mandado un mensaje</button>
      <button class="btn ghost sm" id="escalate">🙋 Avisar a Martin</button>
      <button class="btn ghost sm" id="skip">Saltar →</button>
    </div>
    <h2>Tu lista <span class="sub">(${list.length})</span></h2>
    <div class="card queue">${list.slice(0, 40).map(l => `
      <div class="item ${l.id === lead.id ? 'cur' : ''}" data-id="${l.id}">
        <div><div>${esc(l.company)}</div><div class="t">${esc(CAT[l.category] || '')}${l.location ? ' · ' + esc(l.location) : ''}${l.calls ? ' · ' + l.calls + ' llamadas' : ''}</div></div>
        <div class="t right">${l._due ? '🔁 ' + esc(when(l.nextFollowUp)) : l._later ? esc(when(l.nextFollowUp)) : 'nuevo'}</div>
      </div>`).join('')}</div>`;
  $$('.outcomes [data-o], [data-o="msg_sent"]').forEach(b => b.onclick = () => openOutcome(b.dataset.o, lead));
  $$('.queue .item').forEach(i => i.onclick = () => { S.currentId = i.dataset.id; renderHoy(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  $('#skip').onclick = () => { const i = list.findIndex(l => l.id === lead.id); S.currentId = (list[i + 1] || list[0]).id; renderHoy(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  $('#escalate').onclick = () => escalate(lead);
  const aa = $('#askAva'); if (aa) aa.onclick = () => go('ayuda');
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
      ${l.phone ? `<a class="btn primary full" href="${telLink(l.phone)}">📞 Llamar ${esc(l.phone)}</a>` : '<div class="full tip">Sin teléfono en el CRM.</div>'}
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
    offer: { h: 'Precio dicho: lo piensa', body: `
      <div class="tip">“Claro. ¿Qué es lo que te hace dudar: el diseño, el precio, lo que incluye o si os va a servir?” Y deja fecha y hora. Si encaja, la fecha límite: “Las demos las tenemos publicadas 7 días”.</div>
      <div class="field"><label>Su duda</label>${objSelect('obj', lead.objection)}<input id="objOther" hidden placeholder="Con sus palabras" style="margin-top:6px"></div>
      ${followPicker('d2', true)}
      <label class="check"><input type="checkbox" id="emailOk"><span>Acepta que le escribamos por correo de vez en cuando</span></label>
      <div class="field" id="emailBox" hidden><label>Correo</label><input id="email" type="email" value="${esc(lead.email)}"></div>` },
    no: { h: 'No, gracias', body: `
      <div class="tip">Antes de colgar: “¿Es por el momento, por la web en sí, o porque no es prioridad?” Luego: “¿Te parece si de vez en cuando te escribimos por correo con novedades?”</div>
      <div class="field"><label>Motivo</label><select id="reason"><option>Ahora no es el momento</option><option>Ya tiene a alguien</option><option>Precio</option><option>No le ve sentido</option><option>Otro</option></select></div>
      <div class="field"><label>Con sus palabras (objeción)</label>${objSelect('obj', '')}<input id="objOther" hidden style="margin-top:6px"></div>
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
    <div class="sub" id="planNote">Ofrece primero la mensual. Los planes de 6 y 12 meses están pendientes de que Martin los confirme.</div>
    <label class="check" id="giftBox"><input type="checkbox" id="gift" checked><span>Firma hoy: el primer mes es un regalo<br><span class="small muted">Solo plan mensual y solo hoy. Nunca lo llames descuento.</span></span></label>
    <div class="label">Datos para la factura</div>
    <div class="field"><label>Nombre completo de quien decide</label><input id="owner" value="${esc(lead.owner)}"></div>
    <div class="field"><label>Razón social (o nombre y apellidos si es autónomo)</label><input id="legal"></div>
    <div class="field"><label>NIF, CIF o DNI</label><input id="tax" autocapitalize="characters"></div>
    <div class="field"><label>Dirección fiscal completa</label><input id="address" placeholder="Calle, número, CP, ciudad"></div>
    <div class="field"><label>Correo para las facturas</label><input id="invEmail" type="email" value="${esc(lead.email)}"></div>
    <div class="field"><label>Teléfono y persona de contacto</label><input id="contact" value="${esc([lead.phone, firstName(lead.owner)].filter(Boolean).join(' · '))}"></div>
    <div class="field"><label>Dominio que quieren</label><input id="domain" value="${esc(slug(lead.company) + (isEs ? '.es' : '.com'))}"></div>
    <div class="field"><label>Cambios que piden (van al onboarding)</label><textarea id="changes"></textarea></div>
    <label class="check"><input type="checkbox" id="emailOk" ${lead.emailOk ? 'checked' : ''}><span>Acepta correos de vez en cuando</span></label>
    <div class="sub">Si falta algún dato, envíalo igual: Martin verá qué falta y lo pides por WhatsApp.</div>
    <div class="row" style="margin-top:14px;gap:8px"><button class="btn ghost" id="cancel">Cancelar</button><button class="btn green grow" id="save">Enviar a Martin y marcar acuerdo enviado</button></div>`);
  const segs = id => { const box = $('#' + id); box.onclick = e => { const b = e.target.closest('button'); if (!b) return; $$('button', box).forEach(x => x.classList.remove('on')); b.classList.add('on'); onSeg(id, b); }; };
  const onSeg = (id, b) => {
    if (id === 'pages') $('#price').value = b.dataset.p;
    if (id === 'plan') { const m = b.dataset.v === 'monthly'; $('#giftBox').hidden = !m; if (!m) $('#gift').checked = false; }
  };
  segs('pages'); segs('plan');
  $('#cancel').onclick = closeSheet;
  $('#save').onclick = async () => {
    if (S.busy) return;
    const body = {
      id: lead.id, price: Number(fv('price')), pages: $('#pages .on').dataset.v, plan: $('#plan .on').dataset.v, sameDay: fc('gift'), monthlyFee: 69,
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
  const half = Math.round(b.price / 2);
  const scope = b.pages === 'multi' ? 'web de varias páginas' : 'web de una página';
  const iva = isEs ? ' + IVA' : '';
  const planTxt = b.plan === 'monthly' ? `69 ${cur}${iva} al mes con todo incluido, sin permanencia${b.sameDay ? ' (el primer mes, de regalo por decidirlo hoy)' : ''}` : `plan de ${b.plan} meses por adelantado`;
  const msg = `Genial, ${firstName(b.ownerName) || '[nombre]'}. Resumen: ${scope} para ${l.company}, publicada en 48 h desde que tengamos el formulario, ${b.price} ${cur}${iva} de alta (la mitad ahora y la mitad al aprobarla) y ${planTxt}. Os mandamos el acuerdo para firmar. En cuanto esté firmado y recibido el primer pago, os mandamos el formulario y empezamos.\n\nPrimer pago: ${half} ${cur}${iva}${isEs ? ` (${(half * 1.21).toFixed(2).replace('.', ',')} € con IVA)` : ''}\nTitular: Global Sport Brands, S.L. (GrowthApex)\nIBAN: ES15 3029 7250 5017 6000 0301\nConcepto: ${l.company} Web — Primer pago\n\nEquipo GrowthApex`;
  const num = l.whatsapp || l.phone;
  openSheet(`<h3>Venta enviada a Martin ✅</h3>
    <div class="sub">Está en la bandeja “Para Martin” con los datos para el contrato y la factura.</div>
    ${missing && missing.length ? `<div class="banner warn">Faltan: ${esc(missing.join(', '))}. Pídelos por WhatsApp y pásaselos a Martin.</div>` : ''}
    <div class="label">Resumen para el cliente</div>
    <div class="msg">${esc(msg)}</div>
    <div class="row" style="gap:8px">${num ? `<a class="btn wa grow" href="${waLink(num, msg)}" target="_blank" rel="noopener">Mandar por WhatsApp</a>` : ''}<button class="btn" id="cp">Copiar</button></div>
    <div class="tip">Comprueba con Martin que el primer pago ha entrado y márcalo en Clientes. Sin primer pago no se empieza; sin el segundo no se publica.</div>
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
$('#searchBtn').onclick = () => {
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
};

// ---------------- Clientes ----------------
const STEPS = ['Acuerdo', '1er pago', 'Onboarding', 'Revisión', 'Publicada', 'Día 7', 'Día 30'];
function stepOf(l) {
  const base = { 'Agreement Sent': 0, 'Deposit Paid': 1, 'In Build': 2, 'Client Review': 3, 'Won — Paid': 4 }[l.pipeline] ?? 0;
  if (base === 4 && l.state?.day30) return 6;
  if (base === 4 && l.state?.day7) return 5;
  return base;
}
const NEXT = [
  { a: 'deposit', label: '💶 Primer pago recibido', msg: null, tip: 'Márcalo solo cuando Martin confirme que ha entrado.' },
  { a: 'onboarding', label: '✅ Onboarding hecho', msg: 'Primer pago recibido' },
  { a: 'review', label: '👀 Revisión enviada', msg: 'Enlace de revisión' },
  { a: 'live', label: '🚀 2º pago recibido y web publicada', msg: 'Aprobación y segundo pago' },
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
    ${S.me.user.role === 'admin' ? `<div class="seg-tabs"><button data-s="mine" class="${S.scope === 'mine' ? 'on' : ''}">Míos</button><button data-s="all" class="${S.scope === 'all' ? 'on' : ''}">Todos</button></div>` : ''}
    ${d.countdown.length ? `<h2>Demos en cuenta atrás ⏳</h2><div class="card queue">${d.countdown.map(l => `<div class="item"><div>${esc(l.company)}<div class="t">${esc(STAGE[l.pipeline] || '')}${l.rep && S.scope === 'all' ? ' · ' + esc(l.rep) : ''}</div></div><div class="t ${l.daysLeft <= 2 ? '' : ''}">${l.daysLeft > 0 ? `quedan ${l.daysLeft} días` : 'se retira hoy'}</div></div>`).join('')}</div>
      <div class="sub">La demo se retira a los 7 días si no firman. Úsalo: “Te la dejo hasta el [día]”.</div>` : ''}
    <h2>En marcha</h2>
    ${d.clients.length ? d.clients.map(l => {
      const s = stepOf(l), nx = NEXT[s];
      const m = nx && nx.msg ? msgs.find(x => x.h === nx.msg) : null;
      return `<div class="card" data-id="${l.id}">
        <div class="row between"><div><b>${esc(l.company)}</b><div class="sub">${esc(l.location || '')}${S.scope === 'all' && l.rep ? ' · ' + esc(l.rep) : ''}</div></div><span class="chip ${s >= 4 ? 'g' : 'c'}">${esc(STEPS[s])}</span></div>
        <div class="stepper">${STEPS.map((_, i) => `<i class="${i < s ? 'done' : i === s ? 'now' : ''}"></i>`).join('')}</div>
        <div class="sub">${eur(l.price)} ${l.upgraded ? '· varias páginas' : '· una página'} · ${esc(l.plan || 'Monthly').replace('Monthly', 'mensual').replace('months', 'meses')}${l.sameDay ? ' · 1er mes regalo' : ''}${l.cancelled ? ' · <b style="color:var(--red)">cuota cancelada</b>' : ''}</div>
        ${l.nextAction ? `<div class="follow">${esc(when(l.nextFollowUp))} · ${esc(l.nextAction)}</div>` : ''}
        ${m && m.copy ? `<div class="msg small">${esc(fill(m.t, { ...l, demo: l.finalWebsite || l.demo }))}</div>` : ''}
        <div class="row wrap" style="gap:8px">
          ${nx ? `<button class="btn primary sm" data-a="${nx.a}">${nx.label}</button>` : '<span class="chip g">Completado</span>'}
          ${m && m.copy ? `<button class="btn sm" data-copy="${esc(fill(m.t, { ...l, demo: l.finalWebsite || l.demo }))}">Copiar mensaje</button>` : ''}
          ${l.phone ? `<a class="btn sm ghost" href="${telLink(l.phone)}">Llamar</a>` : ''}
          ${S.me.user.role === 'admin' && s >= 4 && !l.cancelled ? '<button class="btn sm danger" data-a="cancel">Canceló la cuota</button>' : ''}
        </div>
        ${nx && nx.tip ? `<div class="sub" style="margin-top:6px">${esc(nx.tip)}</div>` : ''}
      </div>`;
    }).join('') : '<div class="card empty">Aún no hay clientes. El primero está a una llamada 💪</div>'}`;
  $$('.seg-tabs [data-s]').forEach(b => b.onclick = () => { S.scope = b.dataset.s; viewClientes(); });
  $$('[data-copy]').forEach(b => b.onclick = () => copy(b.dataset.copy));
  $$('[data-a]').forEach(b => b.onclick = () => clientStep(b.closest('.card').dataset.id, b.dataset.a, d.clients.find(c => c.id === b.closest('.card').dataset.id)));
}
function clientStep(id, a, l) {
  const extra = a === 'deposit' ? `<div class="field"><label>Importe recibido (sin IVA)</label><input id="amt" inputmode="numeric" value="${Math.round((l.price || 0) / 2)}"></div><div class="tip">¿Martin te ha confirmado que ha entrado? Si no, espera.</div>`
    : a === 'live' ? `<div class="field"><label>Dirección de la web publicada</label><input id="url" placeholder="https://..." value="${esc(l.finalWebsite || '')}"></div><div class="tip">Solo con la aprobación por escrito y el segundo pago dentro.</div>`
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
async function viewNumeros(rep) {
  app.innerHTML = '<div class="loading">Calculando…</div>';
  let d;
  try { d = await api('numbers' + (rep ? '?rep=' + encodeURIComponent(rep) : '')); } catch (e) { app.innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
  if (S.view !== 'numeros') return;
  const m = d.months[d.month - 1];
  const endMs = Date.parse(m.end + 'T23:59:59');
  const daysLeft = Math.max(0, Math.ceil((endMs - Date.now()) / 86400000));
  const left = Math.max(0, m.goal - m.cash);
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
  steps.forEach((s, i) => { if (s[2] >= 5 && s[3]) { const r = (s[1] / s[2]) / s[3]; if (r < worst) { worst = r; weak = i; } } });
  const maxD = Math.max(d.target.calls, ...d.daily.map(x => x.dials));
  const isAdmin = S.me.user.role === 'admin';
  app.innerHTML = `<div class="row between"><h1>${isAdmin ? 'Números de ' + esc(d.rep) : 'Tus números'}</h1>
      ${isAdmin ? `<select id="repSel" class="btn sm">${S.me.reps.map(r => `<option ${r === d.rep ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select>` : ''}</div>
    <div class="card hi">
      <div class="sub">Mes ${m.n} · ${new Date(m.start).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })} – ${new Date(m.end).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })} · cobrado sin IVA</div>
      <div class="row between" style="align-items:baseline"><div class="big">${eur(m.cash)}</div><div class="muted">de ${eur(m.goal)}</div></div>
      ${bar(m.cash, m.goal, m.cash >= m.goal ? 'g' : '')}
      <div class="sub" style="margin-top:8px">${left ? `Te faltan ${eur(left)} en ${daysLeft} días: unas ${Math.ceil(left / 650)} webs (venta media de 650 €).` : '¡Objetivo del mes conseguido! 🔥'}</div>
    </div>
    <div class="kpis">
      <div class="kpi"><b>${eur(m.commission)}</b><span>comisión ganada este mes</span></div>
      <div class="kpi"><b>${eur(d.commission.pending)}</b><span>en camino (falta el 2º pago)</span></div>
      <div class="kpi"><b>${eur(d.commission.owed)}</b><span>pendiente de pagarte</span></div>
      <div class="kpi"><b>${m.live}</b><span>webs publicadas este mes</span></div>
    </div>
    <div class="sub" style="margin-top:6px">Tu comisión es el ${Math.round(d.commission.rate * 100)} % del alta, cuando el cliente ha pagado los dos pagos.</div>
    <h2>Dónde se escapan las ventas</h2>
    <div class="seg-tabs">${[['today', 'Hoy'], ['week', 'Semana'], ['month', 'Mes']].map(([k, l]) => `<button data-n="${k}" class="${S.numTab === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div class="card funnel">${steps.map((s, i) => `<div class="f ${i === weak ? 'weak' : ''}"><span>${s[0]}</span><b>${s[1]}</b><span class="r">${s[2] ? Math.round(s[1] / s[2] * 100) + ' % · obj. ' + Math.round(s[3] * 100) + ' %' : ''}</span></div>`).join('')}</div>
    ${weak >= 0 ? `<div class="tip">Tu paso más flojo: <b>${steps[weak][0].toLowerCase()}</b>. Trabaja en: ${esc(steps[weak][4])}.</div>` : '<div class="sub">Con unas cuantas llamadas más verás dónde se rompe tu embudo.</div>'}
    <h2>Llamadas nuevas, últimos 14 días</h2>
    <div class="card"><div class="bars">${d.daily.map(x => `<div style="height:${Math.round(x.dials / maxD * 100)}%" title="${x.day}: ${x.dials}"></div>`).join('') || '<span class="sub">Todavía sin datos</span>'}</div>
      <div class="bars-x">${d.daily.map(x => `<span>${x.day.slice(8)}</span>`).join('')}</div>
      <div class="sub">Objetivo: ${d.target.calls} al día.</div></div>
    <h2>Tus tres meses</h2>
    <div class="card">${d.months.map(x => `<div style="margin:8px 0"><div class="row between small"><span>Mes ${x.n}</span><span>${eur(x.cash)} / ${eur(x.goal)}</span></div>${bar(x.cash, x.goal, x.cash >= x.goal ? 'g' : '')}</div>`).join('')}</div>`;
  $$('[data-n]').forEach(b => b.onclick = () => { S.numTab = b.dataset.n; viewNumeros(d.rep); });
  const rs = $('#repSel'); if (rs) rs.onchange = () => viewNumeros(rs.value);
}

// ---------------- Equipo ----------------
async function viewEquipo() {
  app.innerHTML = '<div class="loading">Cargando equipo…</div>';
  let d;
  try { d = await api('team'); } catch (e) { app.innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
  if (S.view !== 'equipo') return;
  const ms = d.milestones;
  const target = d.month === 1 ? 80 : 120;
  app.innerHTML = `<h1>Equipo</h1>
    <div class="card hi"><div class="sub">Cobrado por el equipo desde el ${new Date(S.me.start).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}</div>
      <div class="big">${eur(d.total)}</div>
      ${ms.slice(1).map(x => `<div style="margin-top:10px"><div class="row between small"><span>${eur(x.amount)} antes del ${new Date(x.by).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}</span><span>${Math.min(100, Math.round(d.total / x.amount * 100))} %</span></div>${bar(d.total, x.amount, d.total >= x.amount ? 'g' : '')}</div>`).join('')}
    </div>
    <h2>Mes ${d.month}</h2>
    ${d.reps.sort((a, b) => b.cash - a.cash).map((r, i) => `<div class="card">
      <div class="row between"><b>${i === 0 && r.cash > 0 ? '🥇 ' : ''}${esc(r.name)}</b><span class="sub">${eur(r.cash)} / ${eur(r.goal)}</span></div>
      ${bar(r.cash, r.goal, r.cash >= r.goal ? 'g' : '')}
      <div class="kpis" style="margin-top:10px">
        <div class="kpi"><b>${r.today.dials}<span class="small muted"> / ${target}</span></b><span>llamadas hoy</span></div>
        <div class="kpi"><b>${r.today.owner}</b><span>dueños hoy</span></div>
        <div class="kpi"><b>${r.month.yes}</b><span>ventas este mes</span></div>
        <div class="kpi"><b>${r.month.owner ? Math.round(r.month.yes / r.month.owner * 100) + ' %' : '—'}</b><span>dueño → venta</span></div>
      </div></div>`).join('')}`;
}

// ---------------- Guion ----------------
function viewGuion() {
  const lead = currentLead();
  app.innerHTML = `<h1>Guion</h1>
    <div class="field"><input id="gq" placeholder="Buscar: caro, socio, buzón, IBAN…" value="${esc(S.guionQ)}"></div>
    ${lead ? `<label class="check"><input type="checkbox" id="gl" ${S.guionLead ? 'checked' : ''}><span>Rellenar con <b>${esc(lead.company)}</b></span></label>` : ''}
    <div id="gbody"></div>
    <div class="sub" style="margin-top:12px">Todo sale del Manual de ventas. Apréndetelo palabra por palabra y luego haz que suene a ti.</div>`;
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
  app.innerHTML = `<h1>Empresa</h1><div class="sub">Mes ${d.month} del plan · todo sin IVA</div>
  <div class="card" style="margin-top:10px">${docLinks(true)}</div>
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
    <div class="card"><h3>Comisiones</h3>
      <table class="t"><tr><th></th><th>Ganado</th><th>Pagado</th><th class="right">Debes</th><th></th></tr>
      ${d.commissions.map(c => `<tr><td><b>${esc(c.rep)}</b></td><td>${eur(c.earned)}</td><td>${eur(c.paid)}</td><td class="right"><b>${eur(c.owed)}</b></td><td class="right">${c.owed ? `<button class="btn sm" data-pay="${esc(c.rep)}" data-amt="${c.owed}">Pagada</button>` : ''}</td></tr>`).join('')}</table>
      <div class="sub">20 % del alta cuando el cliente ha pagado los dos pagos.</div>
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
  <h2>Para Martin <span class="sub">(${d.inbox.length} pendientes)</span></h2>
  <div class="card">${d.inbox.length ? d.inbox.map(x => `<div class="inbox-item">
      <div class="row between"><b>${esc(x.title)}</b><span class="chip ${x.type === 'Contrato y factura' ? 'g' : x.type === 'Retirar demo' ? 'y' : 'a'}">${esc(x.type || '')}</span></div>
      <div class="sub">${esc(x.rep || '')} · ${new Date(x.created).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}${x.amount ? ' · ' + eur(x.amount) : ''}</div>
      <pre>${esc(x.details)}</pre>
      <div class="row" style="gap:8px"><button class="btn sm primary" data-done="${x.id}">Hecho</button><a class="btn sm ghost" href="https://www.notion.so/${x.id.replace(/-/g, '')}" target="_blank" rel="noopener">Abrir en Notion</a><button class="btn sm ghost" data-cp="${esc(x.details)}">Copiar</button></div>
    </div>`).join('') : '<div class="empty">Bandeja vacía ✨</div>'}</div>`;
  const rb = $('#releaseBtn');
  if (rb) rb.onclick = async () => {
    rb.disabled = true; rb.textContent = 'Verificando…';
    try { const r = await api('release', {}); toast(`${r.released} leads listos para llamar${r.skipped ? ` · ${r.skipped} en No Contactar` : ''}`); viewEmpresa(); }
    catch (e) { toast(e.message, true); rb.disabled = false; }
  };
  $$('[data-done]').forEach(b => b.onclick = async () => { b.disabled = true; try { await api('inbox-done', { id: b.dataset.done }); b.closest('.inbox-item').remove(); toast('Hecho'); } catch (e) { toast(e.message, true); b.disabled = false; } });
  $$('[data-cp]').forEach(b => b.onclick = () => copy(b.dataset.cp));
  $$('[data-pay]').forEach(b => b.onclick = () => {
    openSheet(`<h3>Pagar comisión a ${esc(b.dataset.pay)}</h3><div class="field"><label>Importe pagado</label><input id="amt" inputmode="decimal" value="${Number(b.dataset.amt).toFixed(2)}"></div>
      <div class="row" style="gap:8px"><button class="btn ghost" id="cancel">Cancelar</button><button class="btn primary grow" id="save">Registrar pago</button></div>`);
    $('#cancel').onclick = closeSheet;
    $('#save').onclick = async () => { try { await api('payout', { rep: b.dataset.pay, amount: Number(fv('amt').replace(',', '.')) }); closeSheet(); toast('Registrado'); viewEmpresa(); } catch (e) { toast(e.message, true); } };
  });
}


// ---------------- Ayuda: tutorial, FAQ y Ava ----------------

const DOCS = {
  es: 'https://claude.ai/artifact/PD4ZAYSqxLx69cXp32N3Jq',
  en: 'https://claude.ai/artifact/T212tFUiNmFwvkgnZcv1UF',
  plan: 'https://claude.ai/artifact/ScebMN1wLTLgDdw1sLtW2b',
};
const docLinks = admin => `<div class="row wrap" style="gap:8px">
  <a class="btn sm" href="${DOCS.es}" target="_blank" rel="noopener">📘 Manual de ventas (español)</a>
  <a class="btn sm ghost" href="${DOCS.en}" target="_blank" rel="noopener">📗 Sales manual (English)</a>
  ${admin ? `<a class="btn sm ghost" href="${DOCS.plan}" target="_blank" rel="noopener">🗂️ Plan de lanzamiento (solo Martin)</a>` : ''}</div>`;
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
$('#helpBtn').onclick = () => go('ayuda');

S.chat = [];
async function viewAyuda() {
  const A = await ayuda();
  if (S.view !== 'ayuda') return;
  const groups = [...new Set(A.faq.map(f => f.g))];
  app.innerHTML = `<h1>Ayuda</h1>
    <div class="card hi">
      <div class="row between"><h3 style="margin:0">Pregúntale a Ava 💬</h3><button class="btn sm ghost" id="tourAgain">Ver el tutorial</button></div>
      <div class="sub">Sobre la app, el guion, las objeciones o qué hacer en un caso concreto. Para algo que tenga que decidir Martin, usa “Avisar a Martin” en el lead.</div>
      <div class="chat" id="chat"></div>
      <div class="sugs" id="sugs">${['¿Qué hago si me piden descuento?', '¿Cuándo marco el primer pago?', 'Me dicen que lo tienen que pensar', '¿Cómo se calcula mi comisión?'].map(q => `<button>${esc(q)}</button>`).join('')}</div>
      <form class="ask" id="ask"><input id="askIn" placeholder="Escribe tu pregunta…" autocomplete="off"><button class="btn primary" id="askBtn">Enviar</button></form>
    </div>
    <h2>Manuales</h2>
    <div class="card">${docLinks(false)}<div class="sub" style="margin-top:8px">El manual completo: oferta, guiones, objeciones, cobro y todo el proceso. En la pestaña Guion tienes lo esencial a mano.</div></div>
    <h2>Preguntas frecuentes</h2>
    <div class="field"><input id="faqQ" placeholder="Buscar en las preguntas…"></div>
    <div class="faq" id="faq"></div>`;
  const drawChat = () => {
    $('#chat').innerHTML = S.chat.map(m => `<div class="bubble ${m.role === 'user' ? 'me' : 'ava'}${m.typing ? ' typing' : ''}">${esc(m.content)}</div>`).join('')
      || '<div class="bubble ava">¡Hola! Soy Ava. Pregúntame lo que quieras sobre la app o el manual 🙂</div>';
    $('#chat').scrollTop = 1e6;
    $('#sugs').hidden = S.chat.length > 0;
  };
  const drawFaq = q => {
    q = (q || '').toLowerCase();
    $('#faq').innerHTML = groups.map(g => {
      const items = A.faq.filter(f => f.g === g && (!q || (f.q + ' ' + f.a).toLowerCase().includes(q)));
      return items.length ? `<div class="faq-g">${esc(g)}</div>` + items.map(f => `<details ${q ? 'open' : ''}><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('') : '';
    }).join('') || '<div class="empty">Nada con eso. Pregúntale a Ava arriba.</div>';
  };
  const ask = async text => {
    text = text.trim(); if (!text || S.busy) return;
    S.busy = true;
    S.chat.push({ role: 'user', content: text });
    S.chat.push({ role: 'assistant', content: 'Pensando…', typing: true });
    drawChat(); $('#askIn').value = '';
    let answer;
    try {
      const r = await api('help', { messages: S.chat.filter(m => !m.typing).slice(-8).map(({ role, content }) => ({ role, content })) });
      answer = r.answer;
    } catch (e) { answer = null; }
    if (!answer) {
      const words = text.toLowerCase().split(/\W+/).filter(w => w.length > 3);
      const best = A.faq.map(f => ({ f, n: words.filter(w => (f.q + ' ' + f.a).toLowerCase().includes(w)).length })).sort((a, b) => b.n - a.n)[0];
      answer = best && best.n ? `Ahora mismo no puedo pensar bien, pero esto te puede servir:\n\n${best.f.q}\n${best.f.a}` : 'Ahora mismo no puedo responder. Mira las preguntas frecuentes de abajo o pulsa “Avisar a Martin”.';
    }
    S.chat.pop(); S.chat.push({ role: 'assistant', content: answer });
    S.busy = false;
    if (S.view === 'ayuda') drawChat();
  };
  drawChat(); drawFaq('');
  $('#ask').onsubmit = e => { e.preventDefault(); ask($('#askIn').value); };
  $$('#sugs button').forEach(b => b.onclick = () => ask(b.textContent));
  $('#faqQ').oninput = e => drawFaq(e.target.value);
  $('#tourAgain').onclick = () => startTour();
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
  let el = st.sel ? document.querySelector(st.sel) : null;
  for (let k = 0; !el && st.sel && k < 10; k++) { await new Promise(r => setTimeout(r, 300)); el = document.querySelector(st.sel); }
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
  $('#tNext').onclick = () => { if (last) { endTour(); go('hoy'); } else { TOUR.i++; showStep(); } };
  const pv = $('#tPrev'); if (pv) pv.onclick = () => { TOUR.i--; showStep(); };
  const sk = $('#tSkip'); if (sk) sk.onclick = endTour;
}

// ---------------- boot ----------------
(async () => {
  try { S.me = await api('me'); }
  catch (e) { app.innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
  $('#who').textContent = S.me.user.name;
  let v = 'hoy'; try { v = localStorage.getItem('os.view') || 'hoy'; } catch {}
  if (v === 'empresa' && S.me.user.role !== 'admin') v = 'hoy';
  let seen = null; try { seen = localStorage.getItem('os.tour'); } catch {}
  if (!seen) v = 'hoy';
  go(v);
  if (!seen) setTimeout(() => startTour(), 900);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S.view === 'hoy' && $('#sheetWrap').hidden) loadToday(true).then(renderHoy); });
})();
})();
