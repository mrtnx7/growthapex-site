// growthapex.ai: serves the static site from ./public, plus what AI agents look for:
//  - Markdown versions of pages (Accept: text/markdown, or /page.md)
//  - discovery files under /.well-known/ (stored in public/well-known/)
//  - a small read-only MCP server at /mcp (services, FAQ, contact)

import { identify, handleApi, nightly } from './os/api.js';
import { madrid } from './os/time.js';
export { OsStore } from './os/store.js';

const SITE = 'https://growthapex.ai';
const LINKS = [
  '</.well-known/api-catalog>; rel="api-catalog"',
  '</llms.txt>; rel="describedby"; type="text/markdown"',
  '</.well-known/mcp/server-card.json>; rel="mcp-server-card"; type="application/json"',
  '</.well-known/agent-skills/index.json>; rel="agent-skills"; type="application/json"',
  '</sitemap.xml>; rel="sitemap"; type="application/xml"',
];
const WELL_KNOWN_TYPES = {
  'api-catalog': 'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"',
  'ai-catalog.json': 'application/json',
  'mcp/server-card.json': 'application/json',
  'mcp.json': 'application/json',
  'poppy.json': 'application/json',
  'agent-skills/index.json': 'application/json',
  'agent-skills/growthapex-contact/SKILL.md': 'text/markdown; charset=utf-8',
};
const CORS = { 'Access-Control-Allow-Origin': '*' };

const asset = (env, req, path) => env.ASSETS.fetch(new Request(new URL(path, req.url), { headers: req.headers }));

// "/" -> "index", "/en/" -> "en/index", "/webs" -> "webs", "/en/webs.md" -> "en/webs"
function pageKey(pathname) {
  let p = pathname.replace(/^\/+/, '').replace(/\.(md|html)$/, '');
  if (p === '' || p.endsWith('/')) p += 'index';
  return /^[a-z0-9\-\/]+$/.test(p) ? p : null;
}

async function markdown(env, req, key) {
  const r = await asset(env, req, `/md/${key}.md`);
  if (!r.ok) return null;
  const text = await r.text();
  return new Response(text, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'x-markdown-tokens': String(Math.ceil(text.length / 4)),
      'Vary': 'Accept',
      'Link': LINKS.join(', '),
      ...CORS,
    },
  });
}

// ---------- MCP (Streamable HTTP, stateless, JSON responses) ----------
async function mcp(env, req) {
  const base = { ...CORS, 'Access-Control-Allow-Headers': 'content-type, mcp-protocol-version, mcp-session-id, accept', 'Access-Control-Allow-Methods': 'POST, GET, OPTIONS' };
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: base });
  if (req.method !== 'POST') return new Response('This MCP endpoint accepts JSON-RPC over POST (Streamable HTTP). See ' + SITE + '/.well-known/mcp/server-card.json', { status: 405, headers: { ...base, Allow: 'POST, OPTIONS' } });
  let body;
  try { body = await req.json(); } catch { return rpcOut({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }, base); }
  const msgs = Array.isArray(body) ? body : [body];
  const out = [];
  for (const m of msgs) { const r = await rpc(env, req, m); if (r) out.push(r); }
  if (!out.length) return new Response(null, { status: 202, headers: base });
  return rpcOut(Array.isArray(body) ? out : out[0], base);
}
const rpcOut = (obj, h) => new Response(JSON.stringify(obj), { headers: { ...h, 'Content-Type': 'application/json' } });

async function rpc(env, req, m) {
  if (!m || m.jsonrpc !== '2.0' || typeof m.method !== 'string') return { jsonrpc: '2.0', id: m?.id ?? null, error: { code: -32600, message: 'Invalid Request' } };
  if (m.id === undefined) return null; // notification
  const ok = result => ({ jsonrpc: '2.0', id: m.id, result });
  switch (m.method) {
    case 'initialize':
      return ok({
        protocolVersion: ['2025-06-18', '2025-03-26', '2024-11-05'].includes(m.params?.protocolVersion) ? m.params.protocolVersion : '2025-06-18',
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'growthapex', title: 'GrowthApex', version: '1.0.0' },
        instructions: 'Read-only information about GrowthApex, an AI agency in Spain. Never quote prices: there are none published; starting costs 0 € and the exact price is given on a call.',
      });
    case 'ping': return ok({});
    case 'tools/list': {
      const tools = await (await asset(env, req, '/well-known/mcp/tools.json')).json();
      return ok({ tools });
    }
    case 'tools/call': {
      const k = await (await asset(env, req, '/well-known/knowledge.json')).json();
      const pick = (...names) => names.map(n => k[n] ? `## ${n}\n${k[n]}` : '').filter(Boolean).join('\n\n');
      const texts = {
        get_services: pick('Qué es GrowthApex', 'Servicios', 'Para quién', 'Cómo cobramos', 'Plazos'),
        get_faq: pick('Preguntas frecuentes (de la web)'),
        get_contact: pick('Contacto'),
      };
      const t = texts[m.params?.name];
      if (t === undefined) return { jsonrpc: '2.0', id: m.id, error: { code: -32602, message: 'Unknown tool: ' + m.params?.name } };
      return ok({ content: [{ type: 'text', text: t }], isError: false });
    }
    default:
      return { jsonrpc: '2.0', id: m.id, error: { code: -32601, message: 'Method not found' } };
  }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname;

    if (path === '/os' || path.startsWith('/os/')) return os(req, env, path);

    if (path === '/mcp' || path === '/mcp/') return mcp(env, req);
    if (path === '/mcp/health') return new Response('{"status":"ok"}', { headers: { 'Content-Type': 'application/json', ...CORS } });

    if (path.startsWith('/.well-known/')) {
      const rest = path.slice('/.well-known/'.length);
      if (rest === 'mcp.json') return asset(env, req, '/well-known/mcp/server-card.json').then(r => withHeaders(r, { 'Content-Type': 'application/json', ...CORS }));
      const type = WELL_KNOWN_TYPES[rest];
      if (type) return asset(env, req, '/well-known/' + rest).then(r => withHeaders(r, { 'Content-Type': type, ...CORS }));
    }

    const accept = req.headers.get('Accept') || '';
    const key = pageKey(path);
    if (key && (path.endsWith('.md') || (/text\/markdown/i.test(accept) && !/text\/html/i.test(accept.split(',')[0])))) {
      const md = await markdown(env, req, key);
      if (md) return md;
    }

    const res = await env.ASSETS.fetch(req);
    if ((res.headers.get('Content-Type') || '').includes('text/html')) {
      const extra = { Vary: 'Accept', Link: LINKS.concat(key ? [`</${key === 'index' ? 'index' : key}.md>; rel="alternate"; type="text/markdown"`] : []).join(', ') };
      return withHeaders(res, extra);
    }
    return res;
  },

  // 19:25 Madrid: write each rep's day to the Notion scoreboard and request demo takedowns.
  // Two UTC slots so it fires at 19:25 in both winter and summer time.
  async scheduled(event, env, ctx) {
    if (madrid(new Date(event.scheduledTime)).hour !== 19 && !env.OS_DEV_USER) return;
    ctx.waitUntil(nightly(env));
  },
};

// ---------- GrowthApex OS (sales team app, behind Cloudflare Access) ----------
const OS_HEADERS = { 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY' };

async function os(req, env, path) {
  const who = await identify(req, env);
  if (who.error) {
    const msg = who.error === 401
      ? 'Inicia sesión en growthapex.ai/os con tu correo.'
      : `El correo ${String(who.email).replace(/[<>&"]/g, '')} no tiene acceso. Pídeselo a Martin.`;
    if (path.startsWith('/os/api/')) return new Response(JSON.stringify({ error: msg }), { status: who.error, headers: { 'Content-Type': 'application/json', ...OS_HEADERS } });
    return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>GrowthApex OS</title><body style="font:16px system-ui;background:#05080d;color:#e6edf3;display:grid;place-items:center;height:100vh;margin:0;padding:24px;text-align:center"><p>${msg}</p>`,
      { status: who.error, headers: { 'Content-Type': 'text/html; charset=utf-8', ...OS_HEADERS } });
  }
  if (path.startsWith('/os/api/')) {
    try {
      const res = await handleApi(req, env, who.user, path.slice('/os/api/'.length));
      return withHeaders(res, OS_HEADERS);
    } catch (e) {
      console.error('os api', e);
      const notionDown = /Notion/.test(e.message || '');
      return new Response(JSON.stringify({ error: notionDown ? 'No se pudo hablar con Notion. Prueba otra vez en un momento.' : 'Algo ha fallado. Prueba otra vez.' }), { status: 502, headers: { 'Content-Type': 'application/json', ...OS_HEADERS } });
    }
  }
  // Martin-only files (launch plan)
  if (path.startsWith('/os/private/') && who.user.role !== 'admin') {
    return new Response('Solo Martin', { status: 403, headers: { 'Content-Type': 'text/plain; charset=utf-8', ...OS_HEADERS } });
  }
  const file = path === '/os' ? '/os/' : path;
  const res = await env.ASSETS.fetch(new Request(new URL(file, req.url), { headers: req.headers }));
  if (path.endsWith('.pdf')) {
    // the browser's PDF viewer runs in a frame: no X-Frame-Options here, open inline with a readable name
    const { 'X-Frame-Options': _xfo, ...pdfHeaders } = OS_HEADERS;
    return withHeaders(res, { ...pdfHeaders, 'Content-Disposition': `inline; filename="${path.split('/').pop()}"` });
  }
  return withHeaders(res, OS_HEADERS);
}

function withHeaders(res, h) {
  const r = new Response(res.body, res);
  for (const [k, v] of Object.entries(h)) r.headers.set(k, v);
  return r;
}
