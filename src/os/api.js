// GrowthApex OS: the sales team's app at growthapex.ai/os
// Login is Cloudflare Access (email code). This file checks the Access token,
// maps the email to a person, and reads/writes the Notion CRM.
import { Notion, toLead, put } from './notion.js';
import { madrid, today, addDays, daysBetween, workday, at, inMinutes, salesMonths, currentMonth } from './time.js';

export const DS = {
  crm: 'fa09052c-ff11-4865-8123-63a8ead349e8',
  dnc: '3badeccd-8c21-48f9-be29-2fb0637949b8',
  score: 'e66e8c43-f18e-47d5-af87-d579a4f58d84',
  inbox: '43a97ccd-675b-81b8-b2e6-000bba316961',
};

const PROSPECT = ['New', 'Needs Verification', 'Ready To Dial', 'Called — No Answer'];
const ACTIVE = ['Conversation', 'Preview Booked', 'Preview Built', 'Preview Held', 'Offer Made'];
const CLIENT = ['Agreement Sent', 'Deposit Paid', 'In Build', 'Client Review', 'Won — Paid'];
const CALL_OUTCOMES = ['no_answer', 'voicemail', 'gatekeeper', 'demo_sent', 'demo_seen', 'demo_booked', 'offer', 'callback', 'yes', 'no', 'dnc', 'bad'];
const CONNECT = ['gatekeeper', 'demo_sent', 'demo_seen', 'demo_booked', 'offer', 'callback', 'yes', 'no', 'dnc', 'bad'];
const OWNER = ['demo_sent', 'demo_seen', 'demo_booked', 'offer', 'callback', 'yes', 'no'];
export const NO_REASONS = ['Precio', 'Ya tiene web', 'No tiene tiempo', 'Mal momento', 'No le ve sentido', 'Otro'];
const QUEUE_TARGET = 20;
const CLAIM_BATCH = 15;

// ---------------- config ----------------
export function config(env) {
  const users = {};
  for (const item of String(env.OS_USERS || '').split(',')) {
    const [email, name, role] = item.split(':').map(s => (s || '').trim());
    if (email && name) users[email.toLowerCase()] = { email: email.toLowerCase(), name, role: role || 'rep' };
  }
  const goals = String(env.OS_GOALS || '5000,10000,15000').split(',').map(Number);
  const start = env.OS_START || '2026-12-18';
  const reps = Object.values(users).filter(u => u.role === 'rep').map(u => u.name);
  const markets = String(env.OS_MARKETS || 'Spain').split(',').map(s => s.trim()).filter(Boolean);
  return { users, goals, start, reps, markets, commission: Number(env.OS_COMMISSION || 0.2) };
}

// ---------------- auth (Cloudflare Access) ----------------
let certCache = { at: 0, keys: [] };
const b64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
const json64 = s => JSON.parse(new TextDecoder().decode(b64u(s)));

async function verifyAccess(token, env) {
  const team = env.ACCESS_TEAM_DOMAIN, aud = env.ACCESS_AUD;
  if (!team || !aud || !token) return null;
  const [h, p, sig] = token.split('.');
  if (!sig) return null;
  const header = json64(h), payload = json64(p);
  if (Date.now() - certCache.at > 3600_000 || !certCache.keys.some(k => k.kid === header.kid)) {
    const r = await fetch(`https://${team}/cdn-cgi/access/certs`);
    if (!r.ok) return null;
    certCache = { at: Date.now(), keys: (await r.json()).keys || [] };
  }
  const jwk = certCache.keys.find(k => k.kid === header.kid);
  if (!jwk) return null;
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64u(sig), new TextEncoder().encode(`${h}.${p}`));
  if (!ok) return null;
  const auds = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!auds.includes(aud)) return null;
  if (payload.iss !== `https://${team}`) return null;
  if (!payload.exp || payload.exp * 1000 < Date.now()) return null;
  return payload.email ? String(payload.email).toLowerCase() : null;
}

export async function identify(req, env) {
  const url = new URL(req.url);
  const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
  let email = null;
  if (local && env.OS_DEV_USER) {
    email = (req.headers.get('x-dev-user') || env.OS_DEV_USER).toLowerCase();
  } else {
    const cookie = (req.headers.get('Cookie') || '').match(/CF_Authorization=([^;]+)/);
    const token = req.headers.get('Cf-Access-Jwt-Assertion') || (cookie && cookie[1]);
    email = await verifyAccess(token, env);
  }
  if (!email) return { error: 401 };
  const user = config(env).users[email];
  if (!user) return { error: 403, email };
  return { user };
}

// ---------------- helpers ----------------
const out = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' },
});
const fail = (status, message) => out({ error: message }, status);
const clean = (v, max = 400) => (v === undefined || v === null ? '' : String(v).trim().slice(0, max));
const store = env => env.OSDB.get(env.OSDB.idFromName('main'));
const notion = env => new Notion(env.NOTION_TOKEN, env.NOTION_API_BASE);

const f = {
  repIs: name => ({ property: 'Rep', select: { equals: name } }),
  repEmpty: () => ({ property: 'Rep', select: { is_empty: true } }),
  pipe: name => ({ property: 'Pipeline', select: { equals: name } }),
  notPipe: name => ({ property: 'Pipeline', select: { does_not_equal: name } }),
  anyPipe: names => ({ or: names.map(n => ({ property: 'Pipeline', select: { equals: n } })) }),
  noDnc: () => ({ property: 'Do Not Contact', checkbox: { equals: false } }),
  check: (prop, v = true) => ({ property: prop, checkbox: { equals: v } }),
  dateBefore: (prop, iso) => ({ property: prop, date: { before: iso } }),
  dateOnOrAfter: (prop, iso) => ({ property: prop, date: { on_or_after: iso } }),
  dateOnOrBefore: (prop, iso) => ({ property: prop, date: { on_or_before: iso } }),
  dateEmpty: prop => ({ property: prop, date: { is_empty: true } }),
};

function canTouch(user, lead) {
  return user.role === 'admin' || !lead.rep || lead.rep === user.name;
}

function noteLine(user, text) {
  const m = madrid();
  return `${m.date.slice(8, 10)}/${m.date.slice(5, 7)} ${String(m.hour).padStart(2, '0')}:${String(m.minute).padStart(2, '0')} ${user.name}: ${text}`;
}
const withNote = (old, line) => put.text((line + (old ? '\n' + old : '')).slice(0, 1990));

// Ticket size first; trades go first in the afternoon, on Mondays and over Christmas (manual, section 4).
const CAT = {
  'Clinics / Dental / Aesthetics / Veterinary': 1, 'Legal / Accounting / Real Estate': 2,
  'Premium Local Service': 3, 'Home Services / Trades': 4, 'Academy / Training': 5, 'Other': 6,
};
function rank(leads, now) {
  const tradesFirst = now.hour >= 16 || now.weekday === 1 || now.date < '2027-01-07';
  const band = b => (b || '').startsWith('A') ? 0 : (b || '').startsWith('B') ? 1 : (b || '').startsWith('C') ? 2 : 3;
  const cat = l => (tradesFirst && l.category === 'Home Services / Trades') ? 0 : (CAT[l.category] ?? 6);
  return leads.sort((a, b) => cat(a) - cat(b) || band(a.band) - band(b.band) || (b.score || 0) - (a.score || 0));
}

function banner(now) {
  const t = now.hour * 60 + now.minute;
  if (now.weekday === 0) return { kind: 'stop', text: 'Domingo: hoy no se llama.' };
  if (t < 9 * 60 || t >= 21 * 60) return { kind: 'stop', text: 'Fuera de horario: nunca antes de las 9:00 ni después de las 21:00.' };
  if (t >= 14 * 60 && t < 16 * 60 + 30) return { kind: 'warn', text: 'De 14:00 a 16:30 los dueños están comiendo. Toca gestión: onboardings, CRM y formación.' };
  if (t >= 16 * 60 + 30) return { kind: 'info', text: 'Bloque 2: oficios y quien te dijo "llámame por la tarde".' };
  if (t >= 12 * 60 + 30 && t < 13 * 60 + 30) return { kind: 'info', text: 'Seguimientos: contesta WhatsApps, llama a quien respondió y manda contratos.' };
  if (t < 10 * 60) return { kind: 'info', text: 'Calentamiento: 5 llamadas fáciles para empezar.' };
  return { kind: 'info', text: 'Bloque 1: leads A primero. Pon el móvil en No Molestar.' };
}

// "No, gracias" cycle (manual, section 4): day 2 WhatsApp, days 7/14/30 email, day 30 call, day 90 last call.
function noSteps(waOk, emailOk) {
  const s = [];
  if (waOk) s.push({ day: 2, label: 'Día 2: WhatsApp de seguimiento' });
  if (emailOk) s.push({ day: 7, label: 'Día 7: correo "La web sigue aquí"' }, { day: 14, label: 'Día 14: correo "Lo que ve un cliente nuevo"' });
  s.push({ day: 30, label: 'Día 30: llamar con algo nuevo' + (emailOk ? ' (y correo "¿La dejamos lista?")' : '') });
  s.push({ day: 90, label: 'Día 90: última llamada' });
  return s;
}

// Alternate morning/afternoon between attempts.
function nextAttempt(now, days) {
  const d = workday(addDays(now.date, days));
  return now.hour < 14 ? at(d, 17, 0) : at(d, 10, 30);
}

async function inboxRequest(env, { type, title, rep, leadId, details, amount }) {
  const props = {
    'Request': put.title(title),
    'Type': put.select(type),
    'Status': put.select('Pendiente'),
    'Rep': put.select(rep),
    'Details': put.text(details),
  };
  if (leadId) props['Lead'] = put.relation([leadId]);
  if (amount !== undefined && amount !== null) props['Amount'] = put.num(amount);
  return notion(env).createPage(DS.inbox, props);
}

async function logEvent(env, user, lead, outcome, extra = {}) {
  const m = madrid();
  await store(env).log({
    ts: Date.now(), day: m.date, hour: m.hour, rep: user.name, lead_id: lead?.id, company: lead?.company,
    outcome, kind: extra.kind, objection: extra.objection, amount: extra.amount, note: extra.note,
  });
}

// ---------------- today ----------------
async function todayData(env, user) {
  const n = notion(env), now = madrid(), cfg = config(env);
  const tomorrow0 = at(addDays(now.date, 1), 0, 0);
  const [dueP, freshP] = await Promise.all([
    n.query(DS.crm, {
      filter: { and: [f.repIs(user.name), f.noDnc(), f.dateBefore('Next Follow-Up', tomorrow0), f.notPipe('Do Not Contact'),
        ...['Deposit Paid', 'In Build', 'Client Review', 'Won — Paid'].map(f.notPipe)] },
      sorts: [{ property: 'Next Follow-Up', direction: 'ascending' }], max: 200,
    }),
    n.query(DS.crm, {
      filter: { and: [f.repIs(user.name), f.noDnc(), f.pipe('Ready To Dial'), f.dateEmpty('Next Follow-Up')] }, max: 200,
    }),
  ]);
  let fresh = freshP.map(toLead);
  let claimed = 0;
  if (fresh.length < QUEUE_TARGET) {
    const marketFilter = cfg.markets.length ? { or: [...cfg.markets.map(c => ({ property: 'Country', select: { equals: c } })), { property: 'Country', select: { is_empty: true } }] } : null;
    const cand = rank((await n.query(DS.crm, {
      filter: { and: [f.repEmpty(), f.noDnc(), f.pipe('Ready To Dial'), ...(marketFilter ? [marketFilter] : [])] },
      sorts: [{ property: 'Score', direction: 'descending' }], max: 100,
    })).map(toLead), now);
    const want = cand.slice(0, Math.min(CLAIM_BATCH, QUEUE_TARGET - fresh.length));
    const won = new Set(await store(env).claim(user.name, want.map(l => l.id)));
    const mine = want.filter(l => won.has(l.id));
    for (let i = 0; i < mine.length; i += 3) {
      await Promise.all(mine.slice(i, i + 3).map(l => n.updatePage(l.id, { 'Rep': put.select(user.name) }).catch(() => null)));
    }
    mine.forEach(l => { l.rep = user.name; });
    fresh = fresh.concat(mine);
    claimed = mine.length;
  }
  const due = dueP.map(toLead);
  const stats = await dayStats(env, user.name, now.date);
  const month = currentMonth(cfg.start, now.date);
  return {
    now, banner: banner(now), due, fresh: rank(fresh, now), claimed, stats, board: await board(env),
    target: { calls: month.n === 1 ? 80 : 120 },
  };
}

async function dayStats(env, rep, day) {
  const rows = await store(env).q(
    `SELECT outcome, kind, COUNT(*) c, COUNT(DISTINCT lead_id) l, SUM(amount) a FROM events WHERE day = ? AND rep = ? GROUP BY outcome, kind`, [day, rep]);
  return summarize(rows);
}

function summarize(rows) {
  const s = { dials: 0, followups: 0, connects: 0, owner: 0, demosSent: 0, demosSeen: 0, offers: 0, yes: 0, signed: 0, deposits: 0, cash: 0, dnc: 0 };
  for (const r of rows) {
    if (CALL_OUTCOMES.includes(r.outcome)) {
      if (r.kind === 'new') s.dials += r.c; else s.followups += r.c;
    }
    if (CONNECT.includes(r.outcome)) s.connects += r.c;
    if (OWNER.includes(r.outcome)) s.owner += r.c;
    if (r.outcome === 'demo_sent') s.demosSent += r.c;
    if (r.outcome === 'demo_seen') s.demosSeen += r.c;
    if (r.outcome === 'offer' || r.outcome === 'yes') s.offers += r.c;
    if (r.outcome === 'yes') { s.yes += r.c; s.signed += r.a || 0; }
    if (r.outcome === 'deposit') { s.deposits += r.c; s.cash += r.a || 0; }
    if (r.outcome === 'balance') s.cash += r.a || 0;
    if (r.outcome === 'dnc') s.dnc += r.c;
  }
  return s;
}

// ---------------- outcomes ----------------
async function getLead(env, id) {
  if (!/^[0-9a-f-]{32,36}$/i.test(id || '')) return null;
  try { return toLead(await notion(env).getPage(id)); } catch (e) { if (e.status === 404 || e.status === 400) return null; throw e; }
}

async function outcome(env, user, body) {
  const o = clean(body.outcome, 20);
  if (!CALL_OUTCOMES.includes(o) && o !== 'msg_sent') return fail(400, 'Resultado desconocido');
  if (o === 'yes') return fail(400, 'Usa el cierre para un sí');
  const lead = await getLead(env, body.id);
  if (!lead) return fail(404, 'Lead no encontrado');
  if (!canTouch(user, lead)) return fail(403, `Este lead es de ${lead.rep}`);
  if (lead.dnc) return fail(409, 'Este negocio pidió no ser contactado. No se llama ni se escribe.');

  const now = madrid(), st = await store(env).state(lead.id);
  const n = notion(env);
  const props = {};
  const prospect = !lead.pipeline || PROSPECT.includes(lead.pipeline) || lead.pipeline === 'Lost';
  const kind = o === 'msg_sent' ? 'task' : (PROSPECT.includes(lead.pipeline) || !lead.pipeline ? 'new' : 'followup');
  let pipeline = null, follow, action = '', label = '';
  const userFollow = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(body.followUp || '') ? body.followUp : null;
  const owner = clean(body.ownerName, 120), gk = clean(body.gatekeeper, 120), note = clean(body.note, 600);
  const objection = clean(body.objection, 200);
  const waNum = clean(body.whatsappNumber, 30);
  if (owner) props['Decision Maker'] = put.text(owner);
  if (gk) props['Gatekeeper'] = put.text(gk);
  if (waNum) props['WhatsApp Number'] = put.phone(waNum);
  if (body.emailOk === true) { props['Email OK'] = put.check(true); if (clean(body.email, 200)) props['Email'] = put.email(clean(body.email, 200)); }
  if (body.whatsappOk === true) props['WhatsApp OK'] = put.check(true);
  if (o !== 'msg_sent') props['Calls'] = put.num((lead.calls || 0) + 1);
  if (objection) props['Primary Objection'] = put.text(objection);
  const sendsDemo = (o === 'demo_sent' || (o === 'gatekeeper' && body.whatsappOk === true));
  if (sendsDemo && !lead.demoSent) props['Demo Sent'] = put.date(now.date);

  switch (o) {
    case 'no_answer': {
      label = 'No contesta';
      const tries = (lead.calls || 0) + 1;
      if (prospect && lead.pipeline !== 'Lost') pipeline = 'Called — No Answer';
      if (tries >= 8 && prospect) { pipeline = 'Lost'; props['Loss Reason'] = put.text('Sin respuesta tras 8 intentos'); follow = null; action = ''; }
      else { follow = nextAttempt(now, tries < 3 ? 1 : 7); action = `Intento ${tries + 1}`; }
      break;
    }
    case 'voicemail': {
      label = 'Buzón de voz';
      if (prospect && lead.pipeline !== 'Lost') pipeline = 'Called — No Answer';
      await store(env).setState(lead.id, { voicemail: 1 });
      follow = nextAttempt(now, 2);
      action = 'Abrir con: "Os dejé un mensaje sobre la web que os hemos preparado. ¿Te la paso por WhatsApp?"';
      break;
    }
    case 'gatekeeper':
      label = `Recepción${gk ? ' (' + gk + ')' : ''}`;
      if (prospect) pipeline = 'Conversation';
      follow = userFollow || nextAttempt(now, 1);
      action = `Saludar a ${gk || 'recepción'} por su nombre y preguntar por ${owner || 'el dueño'}`;
      break;
    case 'demo_sent':
      label = 'Demo enviada por WhatsApp';
      if (prospect || lead.pipeline === 'Conversation') pipeline = 'Conversation';
      props['WhatsApp OK'] = put.check(true);
      follow = userFollow || inMinutes(10);
      action = 'Llamar: "¿Le has podido echar un vistazo?"';
      break;
    case 'demo_seen':
      label = 'Ha visto la demo';
      pipeline = 'Preview Held';
      follow = userFollow || nextAttempt(now, 1);
      action = 'Decir el precio y pedir la decisión';
      break;
    case 'demo_booked': {
      if (!userFollow) return fail(400, 'Pon el día y la hora de la llamada de demo');
      label = 'Demo agendada';
      pipeline = 'Preview Booked';
      follow = userFollow;
      action = 'Llamada de demo agendada: enseñarle la web y pedir la decisión';
      break;
    }
    case 'offer':
      label = 'Precio dicho, lo piensa';
      pipeline = 'Offer Made';
      follow = userFollow || at(workday(addDays(now.date, 2)), 10, 30);
      action = objection ? `Resolver la duda: ${objection}` : 'Pedir la decisión';
      break;
    case 'callback':
      label = 'Llamar más tarde';
      if (prospect) pipeline = 'Conversation';
      follow = userFollow || inMinutes(60);
      action = 'Llamar a la hora acordada';
      break;
    case 'no': {
      label = 'No, gracias';
      pipeline = 'Lost';
      props['Loss Reason'] = put.text(clean(body.reason, 200) || objection || 'Sin motivo');
      const start = st.no_start || now.date;
      await store(env).setState(lead.id, { no_start: start });
      const waOk = body.whatsappOk === true || lead.whatsappOk, emailOk = body.emailOk === true || lead.emailOk;
      const step = noSteps(waOk, emailOk).find(s => s.day > daysBetween(start, now.date));
      follow = step ? at(workday(addDays(start, step.day)), 10, 30) : null;
      action = step ? step.label : 'Ciclo terminado: no volver a contactar salvo que escriban ellos';
      break;
    }
    case 'msg_sent': {
      label = clean(body.label, 80) || 'Mensaje de seguimiento enviado';
      if (st.no_start) {
        const step = noSteps(lead.whatsappOk, lead.emailOk).find(s => s.day > daysBetween(st.no_start, now.date));
        follow = step ? at(workday(addDays(st.no_start, step.day)), 10, 30) : null;
        action = step ? step.label : 'Ciclo terminado';
      } else {
        follow = userFollow || nextAttempt(now, 1);
        action = 'Llamar';
      }
      break;
    }
    case 'dnc': {
      label = 'NO CONTACTAR';
      pipeline = 'Do Not Contact';
      props['Do Not Contact'] = put.check(true);
      props['WhatsApp OK'] = put.check(false);
      props['Email OK'] = put.check(false);
      follow = null; action = '';
      await n.createPage(DS.dnc, {
        'Company / Contact': put.title(lead.company),
        'Company': put.text(lead.company),
        'Contact Name': put.text(owner || lead.owner || ''),
        'Phone': put.phone(lead.phone),
        'Email': put.email(lead.email),
        'Active': put.check(true),
        'Suppress Channels': put.multi(['All Outreach']),
        'Reason': put.select('Requested Opt-Out'),
        'Region': put.select({ Spain: 'Spain', 'United Kingdom': 'UK', 'United States': 'US' }[lead.country] || 'Other'),
        'Offer': put.multi(['All Offers']),
        'Date Added': put.date(now.date),
        'Source': put.text(`GrowthApex OS · ${user.name}`),
        'Notes / Evidence': put.text(`Pidió no ser contactado en una llamada (${now.date}). ${note}`.trim()),
        'Prospect CRM Record': put.relation([lead.id]),
      });
      if (lead.demo) {
        await inboxRequest(env, { type: 'Retirar demo', title: `Retirar demo — ${lead.company}`, rep: user.name, leadId: lead.id, details: `Pidió no ser contactado. Retirar: ${lead.demo}` });
        await store(env).setState(lead.id, { takedown: 1 });
      }
      break;
    }
    case 'bad':
      label = 'Número malo o negocio cerrado';
      pipeline = 'Lost';
      props['Loss Reason'] = put.text(clean(body.reason, 200) || 'Número erróneo o cerrado');
      follow = null; action = '';
      break;
  }
  if (pipeline) props['Pipeline'] = put.select(pipeline);
  if (!lead.rep) props['Rep'] = put.select(user.name);
  props['Next Follow-Up'] = put.date(follow || null);
  props['Next Action'] = put.text(action);
  props['Notes'] = withNote(lead.notes, noteLine(user, label + (objection ? ` · objeción: ${objection}` : '') + (note ? ` · ${note}` : '')));

  const page = await n.updatePage(lead.id, props);
  await logEvent(env, user, lead, o, { kind, objection, note: o === 'no' ? clean(body.reason, 80) : undefined });
  return out({ ok: true, lead: toLead(page), followUp: follow, action });
}

// ---------------- close ("¡Sí!") ----------------
async function close(env, user, body) {
  const lead = await getLead(env, body.id);
  if (!lead) return fail(404, 'Lead no encontrado');
  if (!canTouch(user, lead)) return fail(403, `Este lead es de ${lead.rep}`);
  if (lead.dnc) return fail(409, 'Este negocio pidió no ser contactado.');
  const now = madrid();
  const price = Number(body.price);
  if (!price || price < 100 || price > 20000) return fail(400, 'Pon el importe del alta');
  const multi = body.pages === 'multi';
  const plan = { monthly: 'Monthly', '6': '6 months', '12': '12 months' }[body.plan] || 'Monthly';
  const sameDay = plan === 'Monthly' && body.sameDay === true;
  const upgradeGift = plan === '12 months' && !multi && body.upgradeGift === true;
  const fee = Number(body.monthlyFee) || 69;
  const d = {
    owner: clean(body.ownerName, 120), legal: clean(body.legalName, 200), tax: clean(body.taxId, 40),
    address: clean(body.address, 300), invoiceEmail: clean(body.invoiceEmail, 200), contact: clean(body.contactPhone, 60),
    domain: clean(body.domain, 120), changes: clean(body.changes, 800),
  };
  const fields = [['Razón social o nombre', d.legal], ['NIF, CIF o DNI', d.tax], ['Dirección fiscal', d.address],
    ['Correo para facturas', d.invoiceEmail], ['Teléfono y persona de contacto', d.contact], ['Dominio', d.domain]];
  const missing = fields.filter(([, v]) => !v).map(([k]) => k);
  const planText = { Monthly: 'mensual', '6 months': '6 meses por adelantado (paga 6, disfruta 7)', '12 months': '12 meses por adelantado (paga 12, disfruta 15)' }[plan];
  const details = [
    `Negocio: ${lead.company}${lead.location ? ' (' + lead.location + ')' : ''}`,
    `Quién decide: ${d.owner || lead.owner || '—'}`,
    ...fields.map(([k, v]) => `${k}: ${v || 'FALTA'}`),
    `Contratado: ${multi ? 'varias páginas' : upgradeGift ? 'varias páginas DE REGALO (plan de 12 meses)' : 'una página'}, alta ${price} € + IVA (todo al firmar)`,
    `Cuota: ${fee} € + IVA, plan ${planText}${sameDay ? ', primer mes de regalo (firmó el mismo día)' : ''}`,
    d.changes ? `Cambios pedidos: ${d.changes}` : '',
    lead.demo ? `Demo: ${lead.demo}` : '',
    missing.length ? `Faltan: ${missing.join(', ')}` : 'Datos completos',
  ].filter(Boolean).join('\n');

  const props = {
    'Pipeline': put.select('Agreement Sent'),
    'Quoted Price': put.num(price),
    'Upgraded': put.check(multi),
    'Plan': put.select(plan),
    'Same-Day Gift': put.check(sameDay),
    'Monthly Fee': put.num(fee),
    'Next Follow-Up': put.date(inMinutes(120)),
    'Next Action': put.text('Confirmar firma y pago (comprobar con Martin que ha entrado) y hacer la llamada de ajustes'),
    'Notes': withNote(lead.notes, noteLine(user, `¡SÍ! ${multi ? 'Varias páginas' : upgradeGift ? 'Varias páginas (regalo 12 meses)' : 'Una página'} ${price} € + ${fee} €/mes (${planText})${d.changes ? ' · cambios: ' + d.changes : ''}`)),
    'Calls': put.num((lead.calls || 0) + 1),
  };
  if (d.owner) props['Decision Maker'] = put.text(d.owner);
  if (d.invoiceEmail) props['Email'] = put.email(d.invoiceEmail);
  if (body.emailOk === true) props['Email OK'] = put.check(true);
  if (!lead.rep) props['Rep'] = put.select(user.name);
  const page = await notion(env).updatePage(lead.id, props);
  // Datos de alta en formato máquina: alta.py (portátil) los lee para el contrato y las facturas.
  const alta = {
    razon_social: d.legal, nombre_comercial: lead.company, nif: d.tax, direccion_fiscal: d.address,
    contacto: d.owner || lead.owner || '', telefono: d.contact, email: d.invoiceEmail, dominio: d.domain,
    paginas: multi || upgradeGift ? 'varias' : 'una', mejora_regalo: upgradeGift, precio_alta: price, cuota: fee,
    plan: { Monthly: 'mensual', '6 months': '6', '12 months': '12' }[plan], mes_regalo: sameDay,
    pais: lead.country || 'Spain', comercial: user.name, fecha: now.date,
  };
  try { await notion(env).appendCode(lead.id, JSON.stringify(alta, null, 1)); } catch (e) { /* el aviso a Martin sigue llevando los datos */ }
  await inboxRequest(env, { type: 'Contrato y factura', title: `Contrato y factura — ${lead.company}`, rep: user.name, leadId: lead.id, details, amount: price });
  const kind = PROSPECT.includes(lead.pipeline) || !lead.pipeline ? 'new' : 'followup';
  await logEvent(env, user, lead, 'yes', { kind, amount: price });
  return out({ ok: true, lead: toLead(page), missing });
}

// ---------------- clients (after the yes) ----------------
async function clientAction(env, user, body) {
  const a = clean(body.action, 20);
  const lead = await getLead(env, body.id);
  if (!lead) return fail(404, 'Lead no encontrado');
  if (!canTouch(user, lead)) return fail(403, `Este cliente es de ${lead.rep}`);
  const now = madrid(), props = {};
  let label = '', evt = null, amount = null;
  switch (a) {
    case 'deposit': {
      amount = Number(body.amount) || (lead.price || 0);
      const full = amount >= (lead.price || 0);
      Object.assign(props, {
        'Deposit Paid': put.check(true), 'Deposit Amount': put.num(amount), 'Deposit Date': put.date(now.date),
        'Pipeline': put.select('Deposit Paid'), 'Next Follow-Up': put.date(inMinutes(5)),
        'Next Action': put.text('Llamada de ajustes hoy: cambios y dominio, y publicar'),
      });
      if (full) props['Balance Paid'] = put.check(true);
      label = `Pago recibido (${amount} €)`; evt = 'deposit';
      break;
    }
    case 'onboarding':
      Object.assign(props, { 'Pipeline': put.select('In Build'), 'Next Follow-Up': put.date(inMinutes(120)), 'Next Action': put.text('Aplicar los cambios, conectar el dominio y publicar hoy') });
      label = 'Llamada de ajustes hecha';
      break;
    case 'live': {
      if (!lead.depositPaid) return fail(409, 'Primero marca el pago');
      const dep = lead.depositAmount ?? Math.round((lead.price || 0) / 2);
      amount = Math.max(0, (lead.price || 0) - dep);
      const url = clean(body.url, 300);
      Object.assign(props, {
        'Balance Paid': put.check(true), 'Live Date': put.date(now.date), 'Pipeline': put.select('Won — Paid'),
        'Next Follow-Up': put.date(at(workday(addDays(now.date, 7)), 11, 0)), 'Next Action': put.text('Día 7: cómo van las llamadas, reseña y referidos'),
      });
      if (url) props['Final Website'] = { url };
      label = `Web publicada${url ? ' (' + url + ')' : ''}${amount ? ` · resto cobrado ${amount} €` : ''}`; evt = amount ? 'balance' : 'live';
      if (!amount) amount = null;
      break;
    }
    case 'day7':
      await store(env).setState(lead.id, { day7: 1 });
      Object.assign(props, { 'Next Follow-Up': put.date(at(workday(addDays(lead.liveDate || now.date, 30)), 11, 0)), 'Next Action': put.text('Día 30: llamada de éxito') });
      label = 'Seguimiento del día 7 hecho';
      break;
    case 'day30':
      await store(env).setState(lead.id, { day30: 1 });
      Object.assign(props, { 'Next Follow-Up': put.date(null), 'Next Action': put.text('') });
      label = 'Llamada del día 30 hecha';
      break;
    case 'cancel':
      if (user.role !== 'admin') return fail(403, 'Solo Martin');
      props['Monthly Cancelled'] = put.check(true);
      label = 'Canceló la cuota'; evt = 'cancel';
      break;
    default:
      return fail(400, 'Acción desconocida');
  }
  const note = clean(body.note, 400);
  props['Notes'] = withNote(lead.notes, noteLine(user, label + (note ? ' · ' + note : '')));
  // the deposit is in the event amount; the lead's depositAmount is needed for the balance later
  const page = await notion(env).updatePage(lead.id, props);
  await logEvent(env, user, lead, evt || 'client_' + a, { kind: 'client', amount });
  return out({ ok: true, lead: toLead(page) });
}

async function clients(env, user, q) {
  const n = notion(env);
  const mine = user.role !== 'admin' || q.get('scope') !== 'all';
  const repF = mine ? [f.repIs(user.name)] : [];
  const today0 = today();
  const [cl, demos] = await Promise.all([
    n.query(DS.crm, { filter: { and: [...repF, f.anyPipe(CLIENT)] }, max: 300 }),
    n.query(DS.crm, {
      filter: { and: [...repF, f.noDnc(), f.dateOnOrAfter('Demo Sent', addDays(today0, -7)), ...CLIENT.map(f.notPipe)] }, max: 200,
    }),
  ]);
  const s = store(env);
  const list = [];
  for (const p of cl) {
    const l = toLead(p);
    l.state = await s.state(l.id);
    list.push(l);
  }
  const countdown = demos.map(toLead).map(l => ({ ...l, daysLeft: 7 - daysBetween(l.demoSent, today0) })).sort((a, b) => a.daysLeft - b.daysLeft);
  return out({ clients: list, countdown });
}

// ---------------- numbers ----------------
// Since 21 Dec 2026 the set-up fee is paid in full at signing. Older deals may be 50/50.
// Commission is earned the day the set-up is fully paid.
const paidInFull = d => d.depositPaid && (d.balancePaid || (d.depositAmount ?? 0) >= (d.price || 0));
const fullDate = d => (d.depositAmount ?? 0) >= (d.price || 0) ? d.depositDate : (d.liveDate || d.depositDate);
const inRange = (day, r) => day && day >= r.start && day <= r.end;
function revenueFrom(deals, range, rate) {
  let cash = 0, commission = 0, sales = 0;
  for (const d of deals) {
    const dep = d.depositAmount ?? Math.round((d.price || 0) / 2);
    if (d.depositPaid && inRange(d.depositDate, range)) cash += Math.min(dep, d.price || dep);
    if (d.balancePaid && dep < (d.price || 0) && inRange(d.liveDate, range)) cash += (d.price || 0) - dep;
    if (paidInFull(d) && inRange(fullDate(d), range)) { commission += (d.price || 0) * rate; sales++; }
  }
  return { cash, commission, live: sales };
}

// Only the sales team's website deals count for goals and team numbers (Martin's own deals stay out).
const teamOnly = (deals, cfg) => deals.filter(d => d.rep && cfg.reps.includes(d.rep));

async function paidDeals(env, rep) {
  const filter = { and: [f.check('Deposit Paid'), ...(rep ? [f.repIs(rep)] : [])] };
  return (await notion(env).query(DS.crm, { filter, max: 1000 })).map(toLead);
}

async function rangeStats(env, rep, from, to, reps) {
  const who = rep ? [rep] : (reps || []);
  const rows = await store(env).q(
    `SELECT outcome, kind, COUNT(*) c, COUNT(DISTINCT lead_id) l, SUM(amount) a FROM events WHERE day >= ? AND day <= ? AND rep IN (${who.map(() => '?').join(',') || "''"}) GROUP BY outcome, kind`,
    [from, to, ...who]);
  return summarize(rows);
}

async function unpaidAgreements(env, reps) {
  const r = await notion(env).query(DS.crm, { filter: { and: [f.pipe('Agreement Sent'), { or: reps.map(f.repIs) }] }, max: 300 });
  return r.map(toLead).map(l => ({ id: l.id, company: l.company, rep: l.rep, price: l.price, since: l.lastEdited }));
}

async function numbers(env, user, q) {
  const cfg = config(env);
  // A rep only ever sees their own numbers. Martin sees the team, or one rep.
  const asked = q.get('rep');
  const rep = user.role === 'admin' ? (cfg.reps.includes(asked) ? asked : null) : user.name;
  if (user.role !== 'admin' && !cfg.reps.includes(user.name)) return fail(403, 'Sin números');
  const reps = rep ? [rep] : cfg.reps;
  const now = madrid(), month = currentMonth(cfg.start, now.date);
  const weekStart = addDays(now.date, -((now.weekday + 6) % 7));
  const deals = teamOnly(await paidDeals(env, rep), cfg);
  const mult = rep ? 1 : Math.max(1, cfg.reps.length);
  const months = salesMonths(cfg.start).map(m => ({ ...m, goal: (cfg.goals[m.n - 1] || 0) * mult, ...revenueFrom(deals, m, cfg.commission) }));
  const [day, week, mon] = await Promise.all([
    rangeStats(env, null, now.date, now.date, reps), rangeStats(env, null, weekStart, now.date, reps), rangeStats(env, null, month.start, now.date, reps),
  ]);
  const daily = await store(env).q(
    `SELECT day, SUM(CASE WHEN kind = 'new' AND outcome IN (${CALL_OUTCOMES.map(() => '?').join(',')}) THEN 1 ELSE 0 END) dials,
            SUM(CASE WHEN outcome IN (${OWNER.map(() => '?').join(',')}) THEN 1 ELSE 0 END) owner,
            SUM(CASE WHEN outcome = 'demo_seen' THEN 1 ELSE 0 END) seen,
            SUM(CASE WHEN outcome = 'yes' THEN 1 ELSE 0 END) yes
     FROM events WHERE rep IN (${reps.map(() => '?').join(',')}) AND day >= ? GROUP BY day ORDER BY day`,
    [...CALL_OUTCOMES, ...OWNER, ...reps, addDays(now.date, -13)]);
  const payouts = (await store(env).q(`SELECT SUM(amount) s FROM payouts WHERE rep IN (${reps.map(() => '?').join(',')})`, reps))[0]?.s || 0;
  const earned = deals.filter(paidInFull).reduce((s, d) => s + (d.price || 0) * cfg.commission, 0);
  const owed = Math.max(0, earned - payouts);
  const thisMonth = months[month.n - 1]?.commission || 0;
  const unpaid = await unpaidAgreements(env, reps);
  return out({
    rep: rep || 'Equipo', team: !rep, reps: cfg.reps, month: month.n, months, today: day, week, monthStats: mon, daily,
    commission: { thisMonth, older: Math.max(0, owed - thisMonth), owed, rate: cfg.commission },
    unpaid: { count: unpaid.length, amount: unpaid.reduce((a, l) => a + (l.price || 0), 0), list: unpaid },
    target: { calls: (month.n === 1 ? 80 : 120) * reps.length },
  });
}

async function team(env, user) {
  const cfg = config(env), now = madrid(), month = currentMonth(cfg.start, now.date);
  const deals = teamOnly(await paidDeals(env, null), cfg);
  const ms = salesMonths(cfg.start);
  const all = { start: ms[0].start, end: ms[2].end };
  const reps = [];
  for (const r of cfg.reps) {
    const mine = deals.filter(d => d.rep === r);
    const [t, m] = await Promise.all([rangeStats(env, r, now.date, now.date), rangeStats(env, r, month.start, now.date)]);
    reps.push({
      name: r, today: t, month: m,
      cash: revenueFrom(mine, month, cfg.commission).cash, total: revenueFrom(mine, all, cfg.commission).cash,
      goal: cfg.goals[month.n - 1] || 0,
    });
  }
  const total = revenueFrom(deals, all, cfg.commission).cash;
  const per = cfg.goals.reduce((acc, g, i) => (acc.push((acc[i - 1] || 0) + g * Math.max(1, cfg.reps.length)), acc), []);
  const unpaid = user.role === 'admin' ? await unpaidAgreements(env, cfg.reps) : [];
  return out({
    month: month.n, monthRange: month, reps, total, unpaid,
    teamGoal: (cfg.goals[month.n - 1] || 0) * Math.max(1, cfg.reps.length),
    teamMonth: revenueFrom(deals, month, cfg.commission).cash,
    milestones: ms.map((m, i) => ({ by: m.end, amount: per[i] })),
  });
}

async function company(env, user) {
  if (user.role !== 'admin') return fail(403, 'Solo Martin');
  const cfg = config(env), n = notion(env), now = madrid(), month = currentMonth(cfg.start, now.date);
  const [deals, closed, ready, unclaimed, verify, inbox] = await Promise.all([
    paidDeals(env, null),
    n.query(DS.crm, { filter: f.anyPipe(CLIENT), max: 1000 }).then(r => r.map(toLead)),
    n.query(DS.crm, { filter: { and: [f.pipe('Ready To Dial'), f.noDnc()] }, max: 2000 }).then(r => r.map(toLead)),
    n.query(DS.crm, { filter: { and: [f.pipe('Ready To Dial'), f.noDnc(), f.repEmpty()] }, max: 2000 }).then(r => r.length),
    n.query(DS.crm, { filter: f.pipe('Needs Verification'), max: 2000 }).then(r => r.length),
    n.query(DS.inbox, { filter: { property: 'Status', select: { equals: 'Pendiente' } }, sorts: [{ timestamp: 'created_time', direction: 'descending' }], max: 100 }),
  ]);
  const s = store(env);
  const live = deals.filter(d => d.liveDate || d.pipeline === 'Won — Paid');
  const active = live.filter(d => !d.cancelled);
  const mrr = active.reduce((a, d) => a + (d.monthlyFee || 69), 0);
  const team = teamOnly(deals, cfg);
  const commissions = [];
  for (const r of cfg.reps) {
    const earned = team.filter(d => d.rep === r && paidInFull(d)).reduce((a, d) => a + (d.price || 0) * cfg.commission, 0);
    const paid = (await s.q('SELECT SUM(amount) s FROM payouts WHERE rep = ?', [r]))[0]?.s || 0;
    commissions.push({ rep: r, earned, paid, owed: Math.max(0, earned - paid) });
  }
  const offerLeads = (await s.q(`SELECT COUNT(DISTINCT lead_id) c FROM events WHERE outcome IN ('offer','yes')`))[0]?.c || 0;
  const yesLeads = (await s.q(`SELECT COUNT(DISTINCT lead_id) c FROM events WHERE outcome = 'yes'`))[0]?.c || 0;
  const pct = (a, b) => (b ? a / b : null);
  const offer = {
    closes: closed.length,
    upgradeRate: pct(closed.filter(d => d.upgraded).length, closed.length),
    sameDayRate: pct(closed.filter(d => d.sameDay).length, closed.length),
    annualRate: pct(closed.filter(d => d.plan === '12 months').length, closed.length),
    closeRate: pct(yesLeads, offerLeads),
    avgTicket: closed.length ? closed.reduce((a, d) => a + (d.price || 0), 0) / closed.length : null,
  };
  const since = addDays(now.date, -30);
  const pace = (await s.q(`SELECT day, COUNT(*) c FROM events WHERE kind = 'new' AND day >= ? AND day < ? GROUP BY day ORDER BY day DESC LIMIT 5`, [addDays(now.date, -14), now.date]));
  const avgDials = pace.length ? pace.reduce((a, r) => a + r.c, 0) / pace.length : 80 * Math.max(1, cfg.reps.length);
  const objections = await s.q(`SELECT objection, COUNT(*) c FROM events WHERE objection IS NOT NULL AND objection != '' AND day >= ? GROUP BY lower(objection) ORDER BY c DESC LIMIT 6`, [since]);
  const hours = await s.q(
    `SELECT hour, SUM(CASE WHEN kind = 'new' THEN 1 ELSE 0 END) dials, SUM(CASE WHEN outcome IN (${OWNER.map(() => '?').join(',')}) THEN 1 ELSE 0 END) owner
     FROM events WHERE day >= ? AND outcome IN (${CALL_OUTCOMES.map(() => '?').join(',')}) GROUP BY hour ORDER BY hour`,
    [...OWNER, since, ...CALL_OUTCOMES]);
  const ms = salesMonths(cfg.start);
  const helpQs = await s.q('SELECT ts, rep, q, ok FROM help_log ORDER BY id DESC LIMIT 12');
  const noReasons = await s.q(`SELECT note reason, COUNT(*) c FROM events WHERE outcome = 'no' AND note IS NOT NULL AND note != '' AND day >= ? GROUP BY note ORDER BY c DESC`, [addDays(now.date, -60)]);
  // LTV: set-up paid + monthly fees for the months they have been live (gift month and prepaid plans counted).
  const monthsLive = d => d.liveDate ? Math.max(1, Math.ceil(daysBetween(d.liveDate, d.cancelled && d.lastEdited ? d.lastEdited.slice(0, 10) : now.date) / 30.4)) : 0;
  const ltvOf = d => {
    const setup = d.depositPaid ? ((d.balancePaid ? d.price : d.depositAmount) || 0) : 0;
    const fee = d.monthlyFee || 69, m = monthsLive(d);
    const billed = d.plan === '12 months' ? Math.ceil(m / 15) * 12 : d.plan === '6 months' ? Math.ceil(m / 7) * 6 : Math.max(0, m - (d.sameDay ? 1 : 0));
    return setup + billed * fee;
  };
  const ltv = deals.map(d => ({ id: d.id, company: d.company, rep: d.rep, ltv: ltvOf(d), months: monthsLive(d), cancelled: d.cancelled })).sort((a, b) => b.ltv - a.ltv);
  const dues = await feeDues(env, active, now);
  const unpaid = await unpaidAgreements(env, [...cfg.reps, 'Martin']);
  return out({
    month: month.n, helpQs,
    revenue: {
      total: revenueFrom(team, { start: ms[0].start, end: ms[2].end }, cfg.commission).cash,
      thisMonth: revenueFrom(team, month, cfg.commission).cash,
      goalThisMonth: (cfg.goals[month.n - 1] || 0) * Math.max(1, cfg.reps.length),
    },
    mrr: { mrr, active: active.length, cancelled: live.length - active.length, live: live.length },
    commissions, offer,
    leads: { readyUnclaimed: unclaimed, readyTotal: ready.length, needsVerification: verify, avgDials: Math.round(avgDials), daysLeft: avgDials ? Math.floor(unclaimed / avgDials * 10) / 10 : null },
    objections, hours, noReasons, dues, unpaid,
    ltv: { list: ltv.slice(0, 50), avg: ltv.length ? ltv.reduce((a, x) => a + x.ltv, 0) / ltv.length : null, total: ltv.reduce((a, x) => a + x.ltv, 0) },
    inbox: inbox.map(p => ({
      id: p.id, title: (p.properties.Request?.title || []).map(t => t.plain_text).join(''),
      type: p.properties.Type?.select?.name, rep: p.properties.Rep?.select?.name,
      details: (p.properties.Details?.rich_text || []).map(t => t.plain_text).join(''),
      amount: p.properties.Amount?.number ?? null, created: p.created_time,
    })),
  });
}

// Monthly fees: due on the go-live date each month (or every 6/12 months for prepaid plans). Martin marks them as collected.
function addMonths(day, n) { const d = new Date(day + 'T12:00:00Z'); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 10); }
async function feeDues(env, active, now) {
  const s = store(env), horizon = addDays(now.date, 14), outList = [];
  const paid = new Set((await s.q(`SELECT key FROM meta WHERE key LIKE 'fee:%'`)).map(r => r.key));
  for (const d of active) {
    if (!d.liveDate) continue;
    // Prepaid plans: pay 12 and get 15 months, pay 6 and get 7. The next charge comes when the covered months run out.
    const step = d.plan === '12 months' ? 15 : d.plan === '6 months' ? 7 : 1;
    const amount = (d.monthlyFee || 69) * (step === 15 ? 12 : step === 7 ? 6 : 1);
    for (let k = (step === 1 && d.sameDay) ? 1 : 0; k < 60; k++) {
      const due = addMonths(d.liveDate, k * step);
      if (due > horizon) break;
      const key = `fee:${d.id}:${due}`;
      if (!paid.has(key)) outList.push({ key, id: d.id, company: d.company, rep: d.rep, due, amount, overdue: due < now.date });
    }
  }
  return outList.sort((a, b) => a.due.localeCompare(b.due));
}

// Pipeline: every lead someone is working, by stage.
const PIPE_STAGES = ['Ready To Dial', 'Called — No Answer', 'Conversation', 'Preview Booked', 'Preview Held', 'Offer Made', 'Agreement Sent', 'Deposit Paid', 'In Build', 'Client Review', 'Won — Paid', 'Lost', 'Do Not Contact'];
async function pipeline(env, user, q) {
  const cfg = config(env);
  const asked = q.get('rep');
  const rep = user.role === 'admin' ? (asked && asked !== 'all' ? asked : null) : user.name;
  const repF = rep ? [f.repIs(rep)] : [{ property: 'Rep', select: { is_not_empty: true } }];
  const pages = await notion(env).query(DS.crm, { filter: { and: [...repF, f.anyPipe(PIPE_STAGES)] }, max: 2000 });
  const now = Date.now();
  const leads = pages.map(toLead).map(l => ({
    id: l.id, company: l.company, rep: l.rep, stage: l.pipeline, country: l.country, location: l.location, phone: l.phone, demo: l.demo,
    last: String(l.notes || '').split('\n')[0].replace(/^\d\d\/\d\d \d\d:\d\d \S+: /, '').slice(0, 120),
    lastAt: (String(l.notes || '').match(/^(\d\d\/\d\d \d\d:\d\d)/) || [])[1] || '',
    next: l.nextFollowUp, action: l.nextAction, price: l.price, lossReason: l.lossReason,
    overdue: !!l.nextFollowUp && Date.parse(l.nextFollowUp.length === 10 ? l.nextFollowUp + 'T23:59:00' : l.nextFollowUp) < now,
  }));
  return out({ leads, reps: cfg.reps, stages: PIPE_STAGES });
}

// Live leaderboard (events only, so it is cheap): today and this month, reps only.
async function board(env) {
  const cfg = config(env), now = madrid(), month = currentMonth(cfg.start, now.date);
  const rows = await store(env).q(
    `SELECT rep, SUM(CASE WHEN day = ? AND kind = 'new' AND outcome IN (${CALL_OUTCOMES.map(() => '?').join(',')}) THEN 1 ELSE 0 END) calls,
            SUM(CASE WHEN day = ? AND outcome = 'demo_seen' THEN 1 ELSE 0 END) seen,
            SUM(CASE WHEN day = ? AND outcome = 'yes' THEN 1 ELSE 0 END) yes,
            SUM(CASE WHEN outcome = 'yes' THEN 1 ELSE 0 END) monthYes,
            SUM(CASE WHEN outcome = 'yes' THEN amount ELSE 0 END) monthSigned
     FROM events WHERE day >= ? GROUP BY rep`,
    [now.date, ...CALL_OUTCOMES, now.date, now.date, month.start]);
  return cfg.reps.map(r => ({ name: r, calls: 0, seen: 0, yes: 0, monthYes: 0, monthSigned: 0, ...(rows.find(x => x.rep === r) || {}), rep: undefined }))
    .sort((a, b) => b.monthSigned - a.monthSigned || b.calls - a.calls);
}

async function search(env, user, q) {
  const term = clean(q.get('q'), 60);
  if (term.length < 2) return out({ results: [] });
  const digits = term.replace(/\D/g, '');
  const or = [{ property: 'Company', title: { contains: term } }];
  if (digits.length >= 4) or.push({ property: 'Phone', phone_number: { contains: digits.slice(-6) } }, { property: 'WhatsApp Number', phone_number: { contains: digits.slice(-6) } });
  const r = (await notion(env).query(DS.crm, { filter: { or }, max: 20 })).map(toLead);
  return out({ results: r.filter(l => canTouch(user, l)), hidden: r.filter(l => !canTouch(user, l)).map(l => ({ company: l.company, rep: l.rep })) });
}


// ---------------- help: "Pregúntale a Ava" (Workers AI) ----------------
const HELP_MODELS = ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/meta/llama-4-scout-17b-16e-instruct', '@cf/meta/llama-3.1-8b-instruct'];
let helpCache = null;
async function helpKnowledge(env) {
  if (helpCache) return helpCache;
  const get = async p => { const r = await env.ASSETS.fetch(new Request('https://growthapex.ai' + p)); return r.ok ? r.text() : ''; };
  const [ayuda, guion] = await Promise.all([get('/os/ayuda.json'), get('/os/guion.js')]);
  let faq = '';
  try { faq = JSON.parse(ayuda).faq.map(x => `P: ${x.q}\nR: ${x.a}`).join('\n\n'); } catch {}
  helpCache = { faq, guion: guion.replace(/^\/\/.*$/gm, '').slice(0, 30000) };
  return helpCache;
}

function helpSystem(user, k, cfg) {
  return `Eres Ava, la ayudante del equipo comercial de GrowthApex (agencia española, con sede en Alicante, que vende webs a negocios locales). Ayudas a ${user.name} a usar la app GrowthApex OS y el manual de ventas.

Cómo responder:
- En español de España, tuteando, cercano y claro. Respuestas cortas: 2 a 6 frases, o pasos numerados si es un "cómo se hace". Sin rodeos.
- Usa solo la información de abajo. Si no está o no estás segura, dilo y recomienda pulsar "Avisar a Martin" en el lead. Nunca te inventes precios, condiciones, descuentos ni normas.
- Para frases que decir al cliente, cita el guion tal cual.
- No hablas con clientes ni mandas mensajes: solo ayudas al comercial.

LA APP (growthapex.ai/os)
- Pestañas: Hoy (lista de llamadas, resultado de cada llamada y clasificación del equipo), Pipeline (todos tus leads por etapa, con el siguiente paso y los atrasados primero), Clientes (ventas tras el sí, paso a paso, y demos en cuenta atrás de 7 días), Números (cobrado vs objetivo, comisión, embudo), Equipo (progreso del equipo), Coach (ensayos con clientes simulados y revisión de llamadas reales grabadas, con nota y qué mejorar), Guion (manual buscable). Botón lupa: buscar negocio por nombre o teléfono. Botón ?: ayuda y tutorial. Tú (Ava) estás en la burbuja 🤖 de abajo a la derecha.
- Resultados en Hoy: No contesta, Buzón de voz, Recepción, Llamar más tarde, Le mando la demo, Ha visto la demo, Demo agendada (interesado pero sin tiempo: se pone día y hora), Precio dicho: lo piensa, ¡Sí! Cerrar venta, No gracias, Número malo/cerrado, No me llaméis más. También "Solo he mandado un mensaje", "Avisar a Martin" y "Saltar".
- La app actualiza el CRM de Notion, programa el siguiente seguimiento y pasa al siguiente lead.
- Objetivos: ${cfg.goals.map((g, i) => `mes ${i + 1}: ${g} €`).join(', ')} cobrados sin IVA por comercial; meses desde el ${cfg.start}. El alta se paga entera al firmar; después se hace la llamada de ajustes y la web se publica ese mismo día (48 h como mucho). La cuota incluye hasta 5 cambios al mes en lo que ya tiene la web. Comisión ${Math.round(cfg.commission * 100)} % del alta en cuanto el cliente ha pagado. Responder a cualquier lead que conteste en menos de 1 minuto. Llamadas al día: 80 el primer mes, 120 a 150 después.

PREGUNTAS FRECUENTES
${k.faq}

MANUAL: GUIONES, OBJECIONES, MENSAJES Y CHULETA (datos de la app)
${k.guion}`;
}

async function help(env, user, body) {
  const cfg = config(env), s = store(env), m = madrid();
  const msgs = (Array.isArray(body.messages) ? body.messages : []).slice(-8)
    .filter(x => x && (x.role === 'user' || x.role === 'assistant'))
    .map(x => ({ role: x.role, content: clean(x.content, 1200) })).filter(x => x.content);
  if (!msgs.length || msgs[msgs.length - 1].role !== 'user') return fail(400, 'Escribe tu pregunta');
  const key = `help:${m.date}:${user.name}`;
  const used = Number((await s.q('SELECT value FROM meta WHERE key = ?', [key]))[0]?.value || 0);
  if (used >= 80) return out({ answer: 'Por hoy ya me has hecho muchas preguntas 😅 Mira las preguntas frecuentes de abajo o pulsa “Avisar a Martin”.', fallback: true });
  await s.q('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)', [key, String(used + 1)]);
  const q = msgs[msgs.length - 1].content;
  if (!env.AI) return out({ answer: null, fallback: true });
  const k = await helpKnowledge(env);
  const messages = [{ role: 'system', content: helpSystem(user, k, cfg) }, ...msgs];
  for (const model of [env.OS_HELP_MODEL, ...HELP_MODELS].filter(Boolean)) {
    try {
      const r = await env.AI.run(model, { messages, max_tokens: 600, temperature: 0.2 });
      const answer = String(r?.response ?? r?.result?.response ?? '').trim();
      if (answer) {
        await s.q('INSERT INTO help_log (ts, rep, q, ok) VALUES (?, ?, ?, 1)', [Date.now(), user.name, q.slice(0, 300)]);
        return out({ answer });
      }
    } catch (e) { console.error('help model', model, e.message); }
  }
  await s.q('INSERT INTO help_log (ts, rep, q, ok) VALUES (?, ?, ?, 0)', [Date.now(), user.name, q.slice(0, 300)]);
  return out({ answer: null, fallback: true });
}


// ---------------- Coach: practice calls and reviews of real calls ----------------
export const SCENARIOS = {
  peluqueria: { t: 'Peluquera ocupada', lvl: 'Fácil', lang: 'es', who: 'Rocío, dueña de "Peluquería Rocío" en Elche (4,8 en Google, 160 reseñas, sin web, usa Instagram y WhatsApp). Estás con una clienta con el tinte puesto; contestas con prisa.', obj: 'Al principio tienes prisa. Si te tratan bien y te piden ver la demo por WhatsApp, aceptas. Si la ves y te gusta, preguntas el precio. Te parece algo caro pero se puede convencer si te explican bien qué incluye.' },
  barberia: { t: 'Barbero: “con Instagram me basta”', lvl: 'Medio', lang: 'es', who: 'Javi, dueño de "Barber Javi" en Alicante (4,9, 210 reseñas, sin web, reservas por Instagram y Booksy).', obj: 'Tu objeción principal: "con Instagram y Booksy me basta". Solo cambias de idea si te explican bien lo de los clientes nuevos que buscan en Google. Si te convencen, ves la demo. Ante el precio dices "me lo pienso".' },
  fontanero: { t: 'Fontanero desconfiado', lvl: 'Medio', lang: 'es', who: 'Paco, fontanero autónomo en San Vicente del Raspeig (4,7, 85 reseñas, sin web). Estás en una obra, con ruido.', obj: 'Desconfías: preguntas "¿de dónde habéis sacado mi número?" y "¿esto qué me va a costar?". Si te responden claro y sin rodeos, aceptas ver la demo. Dices que tu sobrino "sabe de ordenadores".' },
  estetica: { t: 'Estética: “es caro / lo hablo con mi socia”', lvl: 'Difícil', lang: 'es', who: 'Laura, dueña de un centro de estética en Alicante con una socia (4,9, 300 reseñas, web antigua que no funciona en móvil).', obj: 'Te interesa, pero dices que es caro y que lo tienes que hablar con tu socia. Solo cierras si el comercial pregunta qué te frena, maneja el precio sin descuentos y propone hablar los tres con día y hora.' },
  recepcion: { t: 'Recepcionista (gatekeeper)', lvl: 'Medio', lang: 'es', who: 'Marta, recepcionista de "Clínica Dental Sonrisa" en Alicante. El dueño es el Dr. Ruiz y está con un paciente.', obj: 'Proteges a tu jefe. No pasas la llamada. Si el comercial es amable, te pregunta tu nombre, explica en una frase por qué llama y te pide la mejor hora, le das la hora y el móvil del dueño para mandarle el enlace.' },
  uk: { t: 'UK plumber (English, email first)', lvl: 'Medio', lang: 'en', who: 'Jack, owner of "Jack Hale Plumbing" in Leeds (4.8 stars, 120 reviews, no website). You got an email from GrowthApex yesterday but did not open it. You are in your van.', obj: 'You answer "Who\'s this?". If the rep opens with your name and mentions the email calmly, you listen. You ask how much it is. You say you need to think; you agree only if the rep handles it well. Speak British English.' },
};
const COACH_MODEL = ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/meta/llama-4-scout-17b-16e-instruct'];
async function aiText(env, messages, opts = {}) {
  if (!env.AI) return null;
  for (const model of COACH_MODEL) {
    try {
      const r = await env.AI.run(model, { messages, max_tokens: opts.max || 400, temperature: opts.temp ?? 0.7, ...(opts.json ? { response_format: { type: 'json_object' } } : {}) });
      const raw = r?.response ?? r?.result?.response ?? '';
      const t = (typeof raw === 'string' ? raw : JSON.stringify(raw)).trim();
      if (opts.debug) opts.debug.push(model + ': ' + t.slice(0, 300));
      if (t) return t;
    } catch (e) { console.error('coach model', model, e.message); if (opts.debug) opts.debug.push(model + ' error: ' + e.message); }
  }
  return null;
}
async function coachLimit(env, user, kind, max) {
  const s = store(env), key = `coach:${kind}:${madrid().date}:${user.name}`;
  const used = Number((await s.q('SELECT value FROM meta WHERE key = ?', [key]))[0]?.value || 0);
  if (used >= max) return false;
  await s.q('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)', [key, String(used + 1)]);
  return true;
}
const coachMsgs = body => (Array.isArray(body.messages) ? body.messages : []).slice(-40)
  .filter(x => x && (x.role === 'user' || x.role === 'assistant')).map(x => ({ role: x.role, content: clean(x.content, 800) })).filter(x => x.content);

async function coachPractice(env, user, body) {
  const sc = SCENARIOS[body.scenario];
  if (!sc) return fail(400, 'Elige un caso');
  if (!(await coachLimit(env, user, 'turn', 400))) return out({ reply: null, limit: true });
  const msgs = coachMsgs(body);
  const es = sc.lang === 'es';
  const system = `${es ? 'Haces de cliente en un ensayo de llamada en frío para formar a un comercial.' : 'You play a prospect in a cold-call practice session to train a sales rep.'}
${es ? 'Quién eres' : 'Who you are'}: ${sc.who}
${es ? 'Cómo te comportas' : 'How you behave'}: ${sc.obj}
${es ? 'Contexto: el comercial es de GrowthApex, una agencia española que ya ha hecho una web de muestra para tu negocio y quiere enseñártela. Precio real: 500 € + IVA de alta (todo al firmar, publicada el mismo día) y 69 € + IVA al mes, sin permanencia.' : 'Context: the rep is from GrowthApex, a Spanish agency that already built a demo website for your business. Price: a one-off setup fee plus a monthly fee, cancel anytime.'}
${es ? `Reglas:
- Hablas como por teléfono: frases cortas (1 a 3), naturales, en español de España coloquial. Nada de listas ni de explicar que eres una IA.
- Reacciona a lo que dice el comercial. Si es pesado, suena a vendedor o no responde a lo que preguntas, te enfrías y puedes colgar ("Mira, no me interesa, adiós").
- No se lo pongas fácil, pero sé justo: si lo hace bien, avanza.
- Si el comercial pide la decisión y te ha convencido, di que sí. Si no, da tu objeción.
- Escribe solo lo que dices tú, sin acotaciones largas (como mucho una muy corta entre paréntesis, por ejemplo "(ruido de secador)").` : `Rules:
- Talk like on the phone: short (1 to 3 sentences), natural British English. No lists, never say you are an AI.
- React to what the rep says. If they sound pushy or salesy, you cool down and may hang up.
- Don't make it easy, but be fair: if they do it well, move forward.
- Write only what you say.`}`;
  const first = msgs.length === 0;
  const messages = [{ role: 'system', content: system }, ...(first ? [{ role: 'user', content: es ? '(Suena el teléfono. Descuelgas.)' : '(The phone rings. You pick up.)' }] : msgs)];
  const reply = await aiText(env, messages, { max: 160, temp: 0.8 });
  if (!reply) return out({ reply: null });
  return out({ reply: reply.replace(/^["“]|["”]$/g, '') });
}

function coachRubric(k, lang) {
  return `Eres el coach de ventas de GrowthApex. Evalúas llamadas en frío de comerciales que venden webs (alta 500 € + IVA, todo al firmar, publicada el mismo día; 69 € + IVA al mes; sin permanencia; nunca descuentos). Sé directo, concreto y útil, como un buen jefe de ventas: reconoce lo bueno y di exactamente qué cambiar, con la frase mejor.

La estructura que deben seguir (del guion oficial):
${lang === 'en' ? 'Reino Unido/EE. UU.: abrir solo con el nombre ("Hey [Name]."), mencionar el correo de ayer o anteayer y callar, "I hate calling out of the blue…", el detalle de que no tienen web en Google, que abran la demo, reacción, precio claro, pedir la decisión.' : 'España: 1 apertura por el nombre del dueño; 2 quién eres + "¿me das 20 segundos?" (o la apertura B de prueba: "¿quieres la buena noticia o la mala?"; si se queja: es libre de colgar, pero son 20 segundos y ya tiene una web hecha gratis para ver); 3 el detalle concreto (reseñas, sin web) y pausa; 4 puente: repetir su motivo con sus palabras y nombrar el dolor (quien busca en Google y no ve web se va al de al lado) con un "¿tiene sentido?"; 5 el regalo y pedir permiso para mandarla por WhatsApp; 6 que la abra mientras habláis; 7 su reacción y qué cambiaría; 8 el precio dicho claro, con el aviso "no somos lo más barato" y el ancla de una web a medida (más de 2.000 €); 9 pedir la decisión con el primer mes de regalo si cierra hoy, reforzar el sí ("buena decisión"), y ante un "lo tengo que pensar" preguntar "¿qué te hace dudar más: que funcione o el precio?" y resolverlo en la llamada, sin dejarle ir a pensarlo; 10 despedida con siguiente paso y fecha.'}
Reglas clave: frases cortas, pausas, tono tranquilo, siempre un siguiente paso con fecha, objeciones con los 4 movimientos (darle la razón, preguntar, responder corto, volver a pedir), nunca descuentos ni prometer resultados.

Extracto del guion (para citar frases buenas):
${k.guion.slice(0, 9000)}

Responde SOLO con un JSON válido, sin texto alrededor, con esta forma:
{"score": número 0-100, "resumen": "1-2 frases", "bien": ["2-3 cosas concretas que hizo bien"], "mejorar": [{"momento": "qué paso del guion", "dijo": "lo que dijo (cita corta o resumen)", "mejor": "la frase exacta que debería decir"}], "ejercicio": "un ejercicio concreto de 5 minutos para mañana"}
Pon 2 a 4 elementos en "mejorar", los que más ventas le están costando primero. En "mejor" escribe la frase exacta que tendría que decir, entre comillas, y si el guion o la biblioteca de objeciones tienen una frase para ese momento, úsala tal cual. En "dijo" cita sus palabras de verdad, no describas lo que faltó. Todo en español de España.`;
}
function parseJSON(t) {
  if (!t) return null;
  const m = t.match(/\{[\s\S]*\}/);
  try { return JSON.parse(m ? m[0] : t); } catch { return null; }
}
async function coachEvaluate(env, user, kind, scenario, transcript, lang) {
  const k = await helpKnowledge(env);
  const debug = [];
  const msgs = [{ role: 'system', content: coachRubric(k, lang) }, { role: 'user', content: `${kind === 'practice' ? 'Ensayo con cliente simulado' : 'Llamada real'}${scenario ? ' (' + scenario + ')' : ''}. Transcripción:\n\n${transcript}` }];
  let r = parseJSON(await aiText(env, msgs, { max: 1200, temp: 0.2, json: true, debug }));
  if (!r) r = parseJSON(await aiText(env, msgs, { max: 1200, temp: 0.2, debug }));
  if (!r) { console.error('coach eval failed', debug.join(' | ')); if (user.role === 'admin') coachEvaluate.lastDebug = debug.join(' | '); return null; }
  r.score = Math.max(0, Math.min(100, Math.round(Number(r.score) || 0)));
  await store(env).q('INSERT INTO coach (ts, rep, kind, scenario, score, result, transcript) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [Date.now(), user.name, kind, scenario || '', r.score, JSON.stringify(r), transcript.slice(0, 20000)]);
  return r;
}
async function coachScore(env, user, body) {
  const sc = SCENARIOS[body.scenario];
  const msgs = coachMsgs(body);
  if (msgs.filter(m => m.role === 'user').length < 2) return fail(400, 'Habla un poco más antes de pedir la nota');
  if (!(await coachLimit(env, user, 'eval', 40))) return fail(429, 'Por hoy ya has pedido muchas notas');
  const transcript = msgs.map(m => `${m.role === 'user' ? 'COMERCIAL' : 'CLIENTE'}: ${m.content}`).join('\n');
  const r = await coachEvaluate(env, user, 'practice', sc?.t, transcript, sc?.lang);
  return r ? out({ result: r }) : fail(503, 'El coach no está disponible ahora mismo. Prueba en un minuto.' + (user.role === 'admin' && coachEvaluate.lastDebug ? ' [' + coachEvaluate.lastDebug.slice(0, 600) + ']' : ''));
}
async function coachReview(env, user, body) {
  if (!(await coachLimit(env, user, 'eval', 40))) return fail(429, 'Por hoy ya has pedido muchas revisiones');
  let transcript = clean(body.transcript, 20000);
  if (!transcript && body.audio) {
    if (!env.AI) return fail(503, 'No se puede transcribir ahora mismo');
    const b64 = String(body.audio).replace(/^data:[^,]+,/, '');
    if (b64.length > 34_000_000) return fail(413, 'El audio es demasiado grande (máximo unos 25 MB)');
    try {
      const r = await env.AI.run('@cf/openai/whisper-large-v3-turbo', { audio: b64, ...(body.lang === 'en' ? { language: 'en' } : { language: 'es' }) });
      transcript = String(r?.text || '').trim();
    } catch (e) { console.error('whisper', e.message); return fail(502, 'No he podido transcribir ese audio. Prueba con otro formato (m4a, mp3 o wav) o pega la transcripción.'); }
  }
  if (transcript.length < 80) return fail(400, 'Sube la grabación o pega la transcripción de la llamada');
  const r = await coachEvaluate(env, user, 'review', clean(body.company, 80), transcript, body.lang === 'en' ? 'en' : 'es');
  return r ? out({ result: r, transcript }) : fail(503, 'El coach no está disponible ahora mismo. Prueba en un minuto.');
}
async function coachList(env, user) {
  const rows = user.role === 'admin'
    ? await store(env).q('SELECT id, ts, rep, kind, scenario, score, result FROM coach ORDER BY id DESC LIMIT 40')
    : await store(env).q('SELECT id, ts, rep, kind, scenario, score, result FROM coach WHERE rep = ? ORDER BY id DESC LIMIT 20', [user.name]);
  return out({ items: rows.map(r => ({ ...r, result: parseJSON(r.result) })), scenarios: Object.entries(SCENARIOS).map(([k, v]) => ({ k, t: v.t, lvl: v.lvl, lang: v.lang })) });
}

// ---------------- release: the automatic part of the Spain compliance gate ----------------
// Martin's decision (19 Dec 2026): public business phone from the Google listing + not in the Do Not Contact
// register or marked Do Not Contact = Ready To Dial. No Lista Robinson check.
async function release(env, user) {
  if (user.role !== 'admin') return fail(403, 'Solo Martin');
  const n = notion(env), now = madrid();
  const digits = p => String(p || '').replace(/\D/g, '').slice(-9);
  const dnc = new Set((await n.query(DS.dnc, { filter: f.check('Active'), max: 5000 })).map(p => digits(p.properties?.Phone?.phone_number)).filter(Boolean));
  const cand = await n.query(DS.crm, {
    filter: { and: [f.pipe('Needs Verification'), f.noDnc(), { property: 'Country', select: { equals: 'Spain' } },
      { property: 'Phone', phone_number: { is_not_empty: true } }, { property: 'Source Link', url: { is_not_empty: true } }] },
    max: 1000,
  });
  let released = 0, skipped = 0;
  for (const p of cand) {
    const l = toLead(p);
    if (dnc.has(digits(l.phone))) { skipped++; continue; }
    await n.updatePage(l.id, {
      'Pipeline': put.select('Ready To Dial'),
      'Next Action': put.text('Llamar'),
      'Notes': withNote(l.notes, noteLine(user, `Verificación automática ${now.date}: teléfono público de su ficha de Google, contacto profesional, no está en el registro No Contactar. Sin consulta a Lista Robinson.`)),
    });
    released++;
  }
  return out({ ok: true, released, skipped });
}

// ---------------- router ----------------
export async function handleApi(req, env, user, path) {
  const url = new URL(req.url);
  const q = url.searchParams;
  if (req.method === 'POST') {
    if (req.headers.get('X-OS') !== '1') return fail(400, 'Bad request');
  }
  const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
  const cfg = config(env);
  switch (`${req.method} ${path}`) {
    case 'GET me': return out({ user, reps: cfg.reps, start: cfg.start, goals: cfg.goals, months: salesMonths(cfg.start) });
    case 'GET today': return out(await todayData(env, user));
    case 'GET lead': {
      const l = await getLead(env, q.get('id'));
      if (!l) return fail(404, 'Lead no encontrado');
      if (!canTouch(user, l)) return fail(403, `Este lead es de ${l.rep}`);
      l.state = await store(env).state(l.id);
      return out({ lead: l });
    }
    case 'GET search': return search(env, user, q);
    case 'POST outcome': return outcome(env, user, body);
    case 'POST close': return close(env, user, body);
    case 'POST client': return clientAction(env, user, body);
    case 'GET clients': return clients(env, user, q);
    case 'GET numbers': return numbers(env, user, q);
    case 'GET team': return team(env, user);
    case 'GET company': return company(env, user);
    case 'GET pipeline': return pipeline(env, user, q);
    case 'GET coach': return coachList(env, user);
    case 'POST coach-practice': return coachPractice(env, user, body);
    case 'POST coach-score': return coachScore(env, user, body);
    case 'POST coach-review': return coachReview(env, user, body);
    case 'GET board': return out({ board: await board(env) });
    case 'POST fee-paid': {
      if (user.role !== 'admin') return fail(403, 'Solo Martin');
      const key = clean(body.key, 120);
      if (!/^fee:[0-9a-f-]{32,36}:\d{4}-\d{2}-\d{2}$/.test(key)) return fail(400, 'Datos no válidos');
      await store(env).q('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)', [key, String(Date.now())]);
      return out({ ok: true });
    }
    case 'POST inbox-done': {
      if (user.role !== 'admin') return fail(403, 'Solo Martin');
      await notion(env).updatePage(clean(body.id, 40), { 'Status': put.select('Hecho') });
      return out({ ok: true });
    }
    case 'POST payout': {
      if (user.role !== 'admin') return fail(403, 'Solo Martin');
      const amount = Number(body.amount);
      if (!cfg.reps.includes(body.rep) || !(amount > 0)) return fail(400, 'Datos no válidos');
      await store(env).q('INSERT INTO payouts (rep, amount, ts, note) VALUES (?, ?, ?, ?)', [body.rep, amount, Date.now(), clean(body.note, 200)]);
      return out({ ok: true });
    }
    case 'POST help': return help(env, user, body);
    case 'POST release': return release(env, user);
    case 'POST escalate': {
      const lead = body.id ? await getLead(env, body.id) : null;
      if (lead && !canTouch(user, lead)) return fail(403, 'No es tu lead');
      const text = clean(body.text, 800);
      if (!text) return fail(400, 'Escribe qué necesitas');
      await inboxRequest(env, { type: 'Escalado', title: `${user.name}: ${lead ? lead.company : 'consulta'}`, rep: user.name, leadId: lead?.id, details: text });
      return out({ ok: true });
    }
    default: return fail(404, 'No existe');
  }
}

// ---------------- nightly: scoreboard rows + demo takedowns ----------------
export async function nightly(env) {
  const cfg = config(env), now = madrid(), n = notion(env), s = store(env);
  for (const rep of cfg.reps) {
    const key = `score:${now.date}:${rep}`;
    if ((await s.q('SELECT value FROM meta WHERE key = ?', [key])).length) continue;
    const st = await dayStats(env, rep, now.date);
    if (!st.dials && !st.followups && !st.cash) continue;
    const top = (await s.q(`SELECT objection, COUNT(*) c FROM events WHERE day = ? AND rep = ? AND objection IS NOT NULL AND objection != '' GROUP BY lower(objection) ORDER BY c DESC LIMIT 1`, [now.date, rep]))[0];
    await n.createPage(DS.score, {
      'Session': put.title(`${now.date} · ${rep}`),
      'Date': put.date(now.date),
      'Market': put.select('Spain'),
      'Dials': put.num(st.dials),
      'Connects': put.num(st.connects),
      'Decision-Maker Conversations': put.num(st.owner),
      'Previews Booked': put.num(st.demosSent),
      'Previews Held': put.num(st.demosSeen),
      'Offers Made': put.num(st.offers),
      'Agreements Sent': put.num(st.yes),
      'Deposits Collected': put.num(st.deposits),
      'Contracted Revenue': put.num(st.signed),
      'Cash Collected': put.num(st.cash),
      'Top Objection': put.text(top ? top.objection : ''),
    });
    await s.q('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)', [key, '1']);
  }
  // Demos sent 7+ days ago and not sold: ask Martin to take them down (manual, section 10).
  const old = (await n.query(DS.crm, {
    filter: { and: [f.dateOnOrBefore('Demo Sent', addDays(now.date, -7)), ...CLIENT.map(f.notPipe), f.notPipe('Do Not Contact')] }, max: 300,
  })).map(toLead);
  for (const l of old) {
    const st = await s.state(l.id);
    if (st.takedown) continue;
    await inboxRequest(env, { type: 'Retirar demo', title: `Retirar demo — ${l.company}`, rep: l.rep || 'Martin', leadId: l.id, details: `Demo enviada el ${l.demoSent}; han pasado 7 días sin firmar. Retirar: ${l.demo || '(sin enlace)'}` });
    await s.setState(l.id, { takedown: 1 });
  }
}
