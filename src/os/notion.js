// Minimal Notion API client for the GrowthApex OS (API version 2025-09-03, data sources).
const API = 'https://api.notion.com/v1';
const VERSION = '2025-09-03';

export class Notion {
  constructor(token, base) {
    if (!token) throw new Error('NOTION_TOKEN is not set');
    this.token = token;
    this.base = base || API;
  }

  async call(method, path, body, attempt = 0) {
    const res = await fetch(this.base + path, {
      method,
      headers: {
        Authorization: `Bearer ${this.token}`,
        'Notion-Version': VERSION,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.status === 429 && attempt < 3) {
      const wait = Number(res.headers.get('Retry-After') || 1) * 1000;
      await new Promise(r => setTimeout(r, Math.min(wait, 3000)));
      return this.call(method, path, body, attempt + 1);
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(`Notion ${res.status}: ${data.message || res.statusText}`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  // Query a data source; follows pagination up to `max` results.
  async query(dataSourceId, { filter, sorts, max = 100 } = {}) {
    const out = [];
    let cursor;
    do {
      const body = { page_size: Math.min(100, max - out.length) };
      if (filter) body.filter = filter;
      if (sorts) body.sorts = sorts;
      if (cursor) body.start_cursor = cursor;
      const r = await this.call('POST', `/data_sources/${dataSourceId}/query`, body);
      out.push(...r.results);
      cursor = r.has_more ? r.next_cursor : null;
    } while (cursor && out.length < max);
    return out;
  }

  getPage(id) { return this.call('GET', `/pages/${id}`); }
  updatePage(id, properties) { return this.call('PATCH', `/pages/${id}`, { properties }); }
  appendCode(id, text, language = 'json') {
    const chunks = (text.match(/[\s\S]{1,1900}/g) || ['']).map(c => ({ type: 'text', text: { content: c } }));
    return this.call('PATCH', `/blocks/${id}/children`, { children: [{ object: 'block', type: 'code', code: { language, rich_text: chunks } }] });
  }
  createPage(dataSourceId, properties) {
    return this.call('POST', '/pages', { parent: { type: 'data_source_id', data_source_id: dataSourceId }, properties });
  }
}

// ---------- property readers ----------
const txt = p => (p?.rich_text || p?.title || []).map(t => t.plain_text).join('');
export const read = {
  text: p => txt(p),
  title: p => txt(p),
  select: p => p?.select?.name || null,
  num: p => (typeof p?.number === 'number' ? p.number : null),
  check: p => !!p?.checkbox,
  date: p => p?.date?.start || null,
  url: p => p?.url || null,
  phone: p => p?.phone_number || null,
  email: p => p?.email || null,
};

// ---------- property writers ----------
export const put = {
  text: s => ({ rich_text: s ? [{ type: 'text', text: { content: String(s).slice(0, 1990) } }] : [] }),
  title: s => ({ title: [{ type: 'text', text: { content: String(s || '').slice(0, 1990) } }] }),
  select: s => ({ select: s ? { name: s } : null }),
  num: n => ({ number: n === null || n === undefined || n === '' ? null : Number(n) }),
  check: b => ({ checkbox: !!b }),
  date: d => ({ date: d ? { start: d } : null }),
  email: e => ({ email: e || null }),
  phone: p => ({ phone_number: p || null }),
  relation: ids => ({ relation: ids.map(id => ({ id })) }),
  multi: names => ({ multi_select: names.map(name => ({ name })) }),
};

// A CRM page in the shape the app uses.
export function toLead(page) {
  const p = page.properties || {};
  return {
    id: page.id,
    company: read.title(p['Company']),
    category: read.select(p['Category']),
    band: read.select(p['Band']),
    score: read.num(p['Score']),
    reviews: read.num(p['Review Count']),
    location: read.text(p['Location']),
    phone: read.phone(p['Phone']),
    whatsapp: read.phone(p['WhatsApp Number']),
    email: read.email(p['Email']),
    country: read.select(p['Country']) || 'Spain',
    pipeline: read.select(p['Pipeline']),
    rep: read.select(p['Rep']),
    owner: read.text(p['Decision Maker']),
    gatekeeper: read.text(p['Gatekeeper']),
    hook: read.text(p['Personalization Hook']),
    demo: read.url(p['Preview URL']),
    website: read.url(p['Current Website']),
    websiteStatus: read.select(p['Website Status']),
    notes: read.text(p['Notes']),
    nextFollowUp: read.date(p['Next Follow-Up']),
    nextAction: read.text(p['Next Action']),
    objection: read.text(p['Primary Objection']),
    calls: read.num(p['Calls']) || 0,
    whatsappOk: read.check(p['WhatsApp OK']),
    emailOk: read.check(p['Email OK']),
    dnc: read.check(p['Do Not Contact']),
    price: read.num(p['Quoted Price']),
    plan: read.select(p['Plan']),
    upgraded: read.check(p['Upgraded']),
    sameDay: read.check(p['Same-Day Gift']),
    demoSent: read.date(p['Demo Sent']),
    depositPaid: read.check(p['Deposit Paid']),
    depositAmount: read.num(p['Deposit Amount']),
    balancePaid: read.check(p['Balance Paid']),
    depositDate: read.date(p['Deposit Date']),
    liveDate: read.date(p['Live Date']),
    monthlyFee: read.num(p['Monthly Fee']),
    cancelled: read.check(p['Monthly Cancelled']),
    finalWebsite: read.url(p['Final Website']),
    lossReason: read.text(p['Loss Reason']),
    lastEdited: page.last_edited_time || null,
  };
}
