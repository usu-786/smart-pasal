import { createServer } from 'node:http';
import { readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { createSupabaseStore } from './lib/store-supabase.mjs';
import { createMemoryStore } from './lib/store-memory.mjs';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const PORT = Number(process.env.PORT) || 8091;
const HOST = process.env.HOST || '0.0.0.0';
const COOKIE = 'smartpasal_session';
const SESSION_DAYS = 30;
const MAX_BODY = 8 * 1024 * 1024;
const recentErrors = [];

function recordError(req, url, error) {
  recentErrors.unshift({
    time: new Date().toISOString(),
    method: req.method || '',
    path: url ? url.pathname : '',
    message: String(error?.message || 'error').slice(0, 200)
  });
  if (recentErrors.length > 20) recentErrors.pop();
}

async function loadEnv() {
  try {
    const text = await readFile(path.join(ROOT, '.env'), 'utf8');
    for (const line of text.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
      if (!match || process.env[match[1]] !== undefined) continue;
      process.env[match[1]] = match[2].replace(/^["']|["']$/g, '');
    }
  } catch {}
}
await loadEnv();

const useMemory = process.env.SMARTPASAL_STORE === 'memory' || !process.env.SUPABASE_SECRET_KEY;
const store = useMemory
  ? createMemoryStore()
  : createSupabaseStore({ url: process.env.SUPABASE_URL, key: process.env.SUPABASE_SECRET_KEY });
if (useMemory && process.env.SMARTPASAL_STORE !== 'memory') {
  console.warn('No SUPABASE_SECRET_KEY set — using the in-memory store. Accounts and shop data will reset when the server stops.');
}

const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');
const newUid = () => crypto.randomUUID();
const clamp = (value, max) => String(value ?? '').trim().slice(0, max);
const emailOk = (value) => /^\S+@\S+\.\S+$/.test(String(value || ''));
const nowISO = () => new Date().toISOString();

const SCRYPT = { N: 16384, r: 8, p: 1, len: 64 };

function hashPassword(password) {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16);
    crypto.scrypt(String(password), salt, SCRYPT.len, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p, maxmem: 128 * 1024 * 1024 }, (error, key) => {
      if (error) reject(error);
      else resolve(`scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString('hex')}$${key.toString('hex')}`);
    });
  });
}

function verifyPassword(password, stored) {
  return new Promise((resolve) => {
    try {
      const [scheme, n, r, p, saltHex, hashHex] = String(stored || '').split('$');
      if (scheme !== 'scrypt') return resolve(false);
      const expected = Buffer.from(hashHex, 'hex');
      crypto.scrypt(String(password), Buffer.from(saltHex, 'hex'), expected.length, {
        N: Number(n), r: Number(r), p: Number(p), maxmem: 128 * 1024 * 1024
      }, (error, key) => {
        if (error) resolve(false);
        else resolve(key.length === expected.length && crypto.timingSafeEqual(key, expected));
      });
    } catch { resolve(false); }
  });
}

function emptyShop(shopName, owner, category, address) {
  return {
    shopName, owner, address: address || '', category: category || 'Grocery',
    phone: '', setupDone: false, alertSnooze: {},
    payment: { bankName: '', accName: '', accNo: '', branch: '', qrEsewa: '', qrKhalti: '', qrFonepay: '', qrBank: '' },
    allowNegative: false, lowAlertDefault: 10, lang: 'en',
    industry: '', modules: [], staffCount: '', branches: 1,
    products: [], suppliers: [], customers: [], employees: [], sales: [], purchases: [],
    payments: [], supPayments: [], attendance: {}, expenses: [], images: [],
    kits: [], adjustments: [], repacks: [], shipments: [],
    activities: [{ text: 'activity_welcome', time: nowISO() }], invoiceCounter: 1000
  };
}

class ApiError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code || '';
  }
}

const attempts = new Map();
function rateLimit(key, max = 30, windowMs = 15 * 60 * 1000) {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.reset < now) {
    attempts.set(key, { count: 1, reset: now + windowMs });
    return;
  }
  entry.count += 1;
  if (entry.count > max) throw new ApiError(429, 'Too many attempts. Try again later.', 'rate');
}

function readCookie(req, name) {
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    if (part.slice(0, index).trim() === name) return decodeURIComponent(part.slice(index + 1).trim());
  }
  return '';
}

function cookieHeader(req, token, maxAge) {
  const secure = String(req.headers['x-forwarded-proto'] || '').includes('https') || req.socket.encrypted;
  return `${COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', chunk => {
      size += chunk.length;
      if (size > MAX_BODY) { reject(new ApiError(413, 'Request too large')); req.destroy(); return; }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch { reject(new ApiError(400, 'Invalid JSON')); }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, payload, extraHeaders = {}) {
  const body = status === 204 ? '' : JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body),
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders
  });
  res.end(body);
}

function sendText(res, status, text, extraHeaders = {}) {
  const body = Buffer.from(text);
  res.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Length': body.length,
    ...extraHeaders
  });
  res.end(body);
}

function sanitizeUser(user) {
  return {
    uid: user.uid, name: user.name, shop: user.shop, email: user.email, mobile: user.mobile || '',
    category: user.category || '', address: user.address || '', photo: user.photo || '', role: user.role, status: user.status,
    createdAt: user.createdAt
  };
}

async function currentAuth(req) {
  const token = readCookie(req, COOKIE);
  if (!token) return null;
  const tokenHash = sha256(token);
  const row = await store.getSessionByHash(tokenHash);
  if (!row) return null;
  const user = await store.findUserById(row.userId);
  if (!user) return null;
  if (user.role === 'owner' && user.status !== 'active') {
    await store.deleteSession(tokenHash);
    return null;
  }
  return { tokenHash, row, user };
}

function requireAuth(ctx) {
  if (!ctx) throw new ApiError(401, 'Please sign in again.', 'auth');
  return ctx;
}

function requireAdmin(ctx) {
  requireAuth(ctx);
  if (ctx.user.role !== 'superadmin') throw new ApiError(403, 'Admin access only.', 'admin');
  return ctx;
}

function requireCsrf(req, ctx) {
  requireAuth(ctx);
  const sent = String(req.headers['x-csrf-token'] || '');
  if (!sent || sent !== ctx.row.csrf) throw new ApiError(403, 'Session expired. Refresh and try again.', 'csrf');
}

async function sessionPayload(ctx) {
  let target = ctx.user;
  if (ctx.row.viewAs) {
    const viewUser = await store.findUserById(ctx.row.viewAs);
    if (viewUser && viewUser.role === 'owner' && viewUser.status === 'active') target = viewUser;
    else await store.updateSession(ctx.tokenHash, { viewAs: null });
  }
  const payload = {
    storage: store.kind,
    user: {
      ...sanitizeUser(target),
      ...(target.uid !== ctx.user.uid ? { viewingAs: true, adminName: ctx.user.name } : {})
    },
    csrfToken: ctx.row.csrf
  };
  if (target.role === 'owner') {
    const shop = await store.getShop(target.uid);
    payload.data = shop ? shop.data : emptyShop(target.shop, target.name, target.category, target.address);
    payload.revision = shop ? shop.revision : 1;
  }
  return payload;
}

async function audit(ctx, action, target = {}, detail = '') {
  const actor = ctx?.user || target;
  try {
    await store.addActivity({
      action,
      actorName: actor?.name || '', actorShop: actor?.shop || '', actorEmail: actor?.email || '',
      targetName: target?.name || '', targetShop: target?.shop || '', detail
    });
  } catch (error) { console.error('audit failed:', error.message); }
}

/* ---------------- External agent API (v1, MCP) ---------------- */

const API_KEYS_SQL = `create table if not exists public.api_keys (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  key_hash text not null unique,
  prefix text not null default '',
  scope text not null default 'read' check (scope in ('read', 'write')),
  owner_id uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);
create index if not exists api_keys_owner_idx on public.api_keys (owner_id);
alter table public.api_keys enable row level security;
revoke all on public.api_keys from anon, authenticated;
grant all on public.api_keys to service_role;`;

function supabaseSqlEditorUrl() {
  const host = String(process.env.SUPABASE_URL || '').replace(/^https?:\/\//, '').split('/')[0];
  const ref = host.split('.')[0];
  return /^[a-z0-9]{10,}$/i.test(ref) ? `https://supabase.com/dashboard/project/${ref}/sql/new` : '';
}

function apiKeysSetupError(error) {
  if (String(error?.message || '').includes('(404)')) {
    return new ApiError(503, 'API keys are not enabled yet. Run the api_keys SQL from supabase/schema.sql in Supabase, then try again.', 'setup');
  }
  return error;
}

async function apiAuth(req) {
  const header = String(req.headers.authorization || '');
  if (!header.toLowerCase().startsWith('bearer ')) return null;
  const token = header.slice(7).trim();
  if (!token || token.length > 200) return null;
  const keyHash = sha256(token);
  rateLimit(`apikey:${keyHash.slice(0, 16)}`, 240, 60 * 1000);
  let key;
  try {
    key = await store.findApiKeyByHash(keyHash);
  } catch (error) {
    throw apiKeysSetupError(error);
  }
  if (!key) return null;
  const owner = await store.findUserById(key.ownerId);
  if (!owner || owner.role !== 'owner' || owner.status !== 'active') return null;
  Promise.resolve(store.touchApiKey(key.id)).catch(() => {});
  return { key, owner };
}

async function mutateShop(owner, mutate) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const shop = await store.getShop(owner.uid);
    if (!shop) throw new ApiError(404, 'Shop not found.', 'shop');
    const data = JSON.parse(JSON.stringify(shop.data));
    const result = mutate(data);
    try {
      const saved = await store.putShop(owner.uid, data, shop.revision);
      return { revision: saved ? saved.revision : shop.revision + 1, result };
    } catch (error) {
      if (error.code === 'stale') continue;
      throw error;
    }
  }
  throw new ApiError(409, 'Shop data changed at the same time. Try again.', 'stale');
}

const PRODUCT_NUMERIC = ['buy', 'sell', 'qty', 'minAlert'];
function productPatch(body, partial) {
  const out = {};
  if (body.name !== undefined) {
    out.name = clamp(body.name, 120);
    if (!out.name) throw new ApiError(400, 'Product name cannot be empty.', 'name');
  }
  ['sku', 'barcode', 'category', 'supplier', 'desc'].forEach(field => {
    if (body[field] !== undefined) out[field] = clamp(body[field], field === 'desc' ? 400 : 80);
  });
  if (body.image !== undefined) {
    const image = String(body.image || '');
    if (image.length > 400000) throw new ApiError(400, 'Image is too large.', 'image');
    out.image = image;
  }
  PRODUCT_NUMERIC.forEach(field => {
    if (body[field] === undefined) return;
    const value = Number(body[field]);
    if (!Number.isFinite(value) || value < 0) throw new ApiError(400, `${field} must be zero or more.`, field);
    out[field] = value;
  });
  if (!partial) {
    if (!out.name) throw new ApiError(400, 'name is required.', 'required');
    if (out.sell === undefined) throw new ApiError(400, 'sell (selling price) is required.', 'required');
  }
  return out;
}

function newProductId() {
  return `p${Date.now().toString(36)}${crypto.randomBytes(3).toString('hex')}`;
}

function productIndex(data, id) {
  const list = Array.isArray(data.products) ? data.products : [];
  return list.findIndex(product => product.id === id);
}

function salesSummary(data, limit) {
  const sales = Array.isArray(data.sales) ? data.sales : [];
  const today = nowISO().slice(0, 10);
  let todayTotal = 0;
  let todayCount = 0;
  let total = 0;
  for (const sale of sales) {
    const amount = Number(sale.total) || 0;
    total += amount;
    if (String(sale.date || '').slice(0, 10) === today) { todayTotal += amount; todayCount += 1; }
  }
  return {
    count: sales.length,
    totalSales: total,
    today: { date: today, count: todayCount, total: todayTotal },
    recent: sales.slice(0, limit).map(sale => ({
      id: sale.id, invoiceNo: sale.invoiceNo || '', date: sale.date || '',
      total: Number(sale.total) || 0, paid: Number(sale.paid) || 0, method: sale.method || '',
      lines: Array.isArray(sale.lines) ? sale.lines.length : 0
    }))
  };
}

async function apiShopData(owner) {
  const shop = await store.getShop(owner.uid);
  return { data: shop ? shop.data : {}, revision: shop ? shop.revision : 0, exists: Boolean(shop) };
}

async function handleV1(req, res, url) {
  const method = req.method || 'GET';
  const auth = await apiAuth(req);
  if (!auth) {
    return sendJson(res, 401, { error: 'Send a valid API key in the Authorization header.', code: 'auth' }, { 'WWW-Authenticate': 'Bearer' });
  }
  const { key, owner } = auth;
  if (key.scope !== 'write' && !['GET', 'HEAD'].includes(method)) {
    throw new ApiError(403, 'This API key is read-only.', 'scope');
  }
  const body = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) ? await readBody(req) : {};
  const { pathname } = url;
  const keyLabel = `"${key.name}"`;

  if ((pathname === '/api/v1' || pathname === '/api/v1/') && method === 'GET') {
    return sendJson(res, 200, {
      name: 'SajiloBiz API', version: 1, scope: key.scope,
      shop: { name: owner.shop, category: owner.category, address: owner.address },
      endpoints: ['/api/v1/me', '/api/v1/system', '/api/v1/shop', '/api/v1/products', '/api/v1/products/{id}', '/api/v1/sales']
    });
  }

  if (pathname === '/api/v1/system' && method === 'GET') {
    const shop = await apiShopData(owner);
    const data = shop.data;
    return sendJson(res, 200, {
      app: {
        name: 'SajiloBiz',
        node: process.version,
        uptimeSeconds: Math.round(process.uptime()),
        store: store.kind || 'unknown',
        revision: shop.revision
      },
      memoryMb: Math.round(process.memoryUsage().rss / 1048576),
      shop: {
        name: owner.shop,
        products: Array.isArray(data.products) ? data.products.length : 0,
        sales: Array.isArray(data.sales) ? data.sales.length : 0,
        customers: Array.isArray(data.customers) ? data.customers.length : 0
      },
      recentErrors: recentErrors.slice(0, 5)
    });
  }

  if (pathname === '/api/v1/me' && method === 'GET') {
    return sendJson(res, 200, {
      user: {
        name: owner.name, shop: owner.shop, category: owner.category,
        address: owner.address, email: owner.email
      },
      scope: key.scope, keyName: key.name
    });
  }

  if (pathname === '/api/v1/shop') {
    if (method === 'GET') {
      const shop = await apiShopData(owner);
      const data = shop.data;
      return sendJson(res, 200, {
        shop: { name: owner.shop, category: owner.category, address: owner.address, owner: owner.name },
        revision: shop.revision,
        counts: {
          products: Array.isArray(data.products) ? data.products.length : 0,
          sales: Array.isArray(data.sales) ? data.sales.length : 0,
          customers: Array.isArray(data.customers) ? data.customers.length : 0,
          suppliers: Array.isArray(data.suppliers) ? data.suppliers.length : 0
        }
      });
    }
    if (method === 'PATCH') {
      const patch = {};
      if (body.name !== undefined) {
        const name = clamp(body.name, 160);
        if (!name) throw new ApiError(400, 'Shop name cannot be empty.', 'name');
        patch.shop = name;
      }
      if (body.category !== undefined) patch.category = clamp(body.category, 40) || 'Grocery';
      if (body.address !== undefined) patch.address = clamp(body.address, 240);
      if (!Object.keys(patch).length) throw new ApiError(400, 'Nothing to update.', 'empty');
      const updated = await store.updateUser(owner.uid, patch);
      await audit({ user: owner }, 'admin.apikey', updated || owner, `API by ${keyLabel}: updated shop profile`);
      return sendJson(res, 200, { shop: { name: updated.shop, category: updated.category, address: updated.address } });
    }
    throw new ApiError(405, 'Method not allowed');
  }

  if (pathname === '/api/v1/products' && method === 'GET') {
    const shop = await apiShopData(owner);
    const list = Array.isArray(shop.data.products) ? shop.data.products : [];
    const q = String(url.searchParams.get('q') || '').trim().toLowerCase();
    const limit = Math.min(Math.max(Number(url.searchParams.get('limit')) || 100, 1), 500);
    const filtered = q
      ? list.filter(product => [product.name, product.sku, product.barcode, product.category]
          .some(value => String(value || '').toLowerCase().includes(q)))
      : list;
    return sendJson(res, 200, { count: filtered.length, products: filtered.slice(0, limit) });
  }

  if (pathname === '/api/v1/products' && method === 'POST') {
    const input = productPatch(body, false);
    const product = {
      id: newProductId(), sku: '', barcode: '', category: 'Grocery', buy: 0, qty: 0,
      minAlert: 10, supplier: '', desc: '', image: '', ...input
    };
    const { revision } = await mutateShop(owner, data => {
      if (!Array.isArray(data.products)) data.products = [];
      data.products.push(product);
      return product;
    });
    await audit({ user: owner }, 'admin.apikey', owner, `API by ${keyLabel}: added product "${product.name}"`);
    return sendJson(res, 201, { product, revision });
  }

  const productMatch = pathname.match(/^\/api\/v1\/products\/([^/]+)$/);
  if (productMatch) {
    const id = decodeURIComponent(productMatch[1]);
    if (method === 'GET') {
      const shop = await apiShopData(owner);
      const index = productIndex(shop.data, id);
      if (index < 0) throw new ApiError(404, 'Product not found.', 'missing');
      return sendJson(res, 200, { product: shop.data.products[index], revision: shop.revision });
    }
    if (method === 'PATCH') {
      const patch = productPatch(body, true);
      if (!Object.keys(patch).length) throw new ApiError(400, 'Nothing to update.', 'empty');
      const { revision, result } = await mutateShop(owner, data => {
        const index = productIndex(data, id);
        if (index < 0) throw new ApiError(404, 'Product not found.', 'missing');
        Object.assign(data.products[index], patch);
        return data.products[index];
      });
      await audit({ user: owner }, 'admin.apikey', owner, `API by ${keyLabel}: updated product "${result.name}"`);
      return sendJson(res, 200, { product: result, revision });
    }
    if (method === 'DELETE') {
      const { revision, result } = await mutateShop(owner, data => {
        const index = productIndex(data, id);
        if (index < 0) throw new ApiError(404, 'Product not found.', 'missing');
        return data.products.splice(index, 1)[0];
      });
      await audit({ user: owner }, 'admin.apikey', owner, `API by ${keyLabel}: deleted product "${result.name}"`);
      return sendJson(res, 200, { deleted: id, name: result.name, revision });
    }
    throw new ApiError(405, 'Method not allowed');
  }

  if (pathname === '/api/v1/sales' && method === 'GET') {
    const shop = await apiShopData(owner);
    const limit = Math.min(Math.max(Number(url.searchParams.get('limit')) || 20, 1), 100);
    return sendJson(res, 200, salesSummary(shop.data, limit));
  }

  throw new ApiError(404, 'Not found');
}

const MCP_TOOLS = [
  {
    name: 'system_status',
    description: 'Read server health: uptime, storage mode, record counts and recent server errors. Use this to help diagnose bugs.',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'list_products',
    description: 'List shop products (inventory). Optionally search by text and limit results.',
    inputSchema: {
      type: 'object',
      properties: {
        q: { type: 'string', description: 'Search text in name, SKU, barcode or category.' },
        limit: { type: 'integer', minimum: 1, maximum: 500, description: 'Maximum products to return (default 100).' }
      }
    }
  },
  {
    name: 'get_product',
    description: 'Get one product by its id.',
    inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] }
  },
  {
    name: 'create_product',
    description: 'Add a product to the shop inventory. sell is the selling price.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string' }, sell: { type: 'number' }, buy: { type: 'number' },
        qty: { type: 'number' }, sku: { type: 'string' }, barcode: { type: 'string' },
        category: { type: 'string' }, minAlert: { type: 'number' },
        supplier: { type: 'string' }, desc: { type: 'string' }, image: { type: 'string' }
      },
      required: ['name', 'sell']
    }
  },
  {
    name: 'update_product',
    description: 'Update fields of an existing product by id.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string' }, name: { type: 'string' }, sell: { type: 'number' },
        buy: { type: 'number' }, qty: { type: 'number' }, sku: { type: 'string' },
        barcode: { type: 'string' }, category: { type: 'string' }, minAlert: { type: 'number' },
        supplier: { type: 'string' }, desc: { type: 'string' }, image: { type: 'string' }
      },
      required: ['id']
    }
  },
  {
    name: 'delete_product',
    description: 'Delete a product by id.',
    inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] }
  },
  {
    name: 'get_shop',
    description: 'Read shop profile, data revision and record counts.',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'update_shop',
    description: 'Update the shop profile (name, category, address).',
    inputSchema: {
      type: 'object',
      properties: { name: { type: 'string' }, category: { type: 'string' }, address: { type: 'string' } }
    }
  },
  {
    name: 'sales_summary',
    description: 'Sales totals (all time and today) plus the most recent sales.',
    inputSchema: { type: 'object', properties: { limit: { type: 'integer', minimum: 1, maximum: 100 } } }
  }
];

async function runMcpTool(name, args, auth) {
  const { key, owner } = auth;
  const write = ['create_product', 'update_product', 'delete_product', 'update_shop'].includes(name);
  if (write && key.scope !== 'write') throw new ApiError(403, 'This API key is read-only.', 'scope');
  const keyLabel = `"${key.name}"`;

  if (name === 'system_status') {
    const shop = await apiShopData(owner);
    const data = shop.data;
    return {
      app: { name: 'SajiloBiz', node: process.version, uptimeSeconds: Math.round(process.uptime()), store: store.kind || 'unknown', revision: shop.revision },
      memoryMb: Math.round(process.memoryUsage().rss / 1048576),
      shop: {
        name: owner.shop,
        products: Array.isArray(data.products) ? data.products.length : 0,
        sales: Array.isArray(data.sales) ? data.sales.length : 0
      },
      recentErrors: recentErrors.slice(0, 5)
    };
  }
  if (name === 'list_products') {
    const shop = await apiShopData(owner);
    const list = Array.isArray(shop.data.products) ? shop.data.products : [];
    const q = String(args.q || '').trim().toLowerCase();
    const limit = Math.min(Math.max(Number(args.limit) || 100, 1), 500);
    const filtered = q
      ? list.filter(product => [product.name, product.sku, product.barcode, product.category]
          .some(value => String(value || '').toLowerCase().includes(q)))
      : list;
    return { count: filtered.length, products: filtered.slice(0, limit) };
  }
  if (name === 'get_product') {
    const shop = await apiShopData(owner);
    const index = productIndex(shop.data, String(args.id || ''));
    if (index < 0) throw new ApiError(404, 'Product not found.', 'missing');
    return { product: shop.data.products[index], revision: shop.revision };
  }
  if (name === 'create_product') {
    const input = productPatch(args, false);
    const product = {
      id: newProductId(), sku: '', barcode: '', category: 'Grocery', buy: 0, qty: 0,
      minAlert: 10, supplier: '', desc: '', image: '', ...input
    };
    const { revision } = await mutateShop(owner, data => {
      if (!Array.isArray(data.products)) data.products = [];
      data.products.push(product);
      return product;
    });
    await audit({ user: owner }, 'admin.apikey', owner, `API by ${keyLabel}: added product "${product.name}"`);
    return { product, revision };
  }
  if (name === 'update_product') {
    const id = String(args.id || '');
    const patch = productPatch(args, true);
    delete patch.id;
    if (!Object.keys(patch).length) throw new ApiError(400, 'Nothing to update.', 'empty');
    const { revision, result } = await mutateShop(owner, data => {
      const index = productIndex(data, id);
      if (index < 0) throw new ApiError(404, 'Product not found.', 'missing');
      Object.assign(data.products[index], patch);
      return data.products[index];
    });
    await audit({ user: owner }, 'admin.apikey', owner, `API by ${keyLabel}: updated product "${result.name}"`);
    return { product: result, revision };
  }
  if (name === 'delete_product') {
    const id = String(args.id || '');
    const { revision, result } = await mutateShop(owner, data => {
      const index = productIndex(data, id);
      if (index < 0) throw new ApiError(404, 'Product not found.', 'missing');
      return data.products.splice(index, 1)[0];
    });
    await audit({ user: owner }, 'admin.apikey', owner, `API by ${keyLabel}: deleted product "${result.name}"`);
    return { deleted: id, name: result.name, revision };
  }
  if (name === 'get_shop') {
    const shop = await apiShopData(owner);
    return {
      shop: { name: owner.shop, category: owner.category, address: owner.address, owner: owner.name },
      revision: shop.revision,
      counts: {
        products: Array.isArray(shop.data.products) ? shop.data.products.length : 0,
        sales: Array.isArray(shop.data.sales) ? shop.data.sales.length : 0
      }
    };
  }
  if (name === 'update_shop') {
    const patch = {};
    if (args.name !== undefined) {
      const shopName = clamp(args.name, 160);
      if (!shopName) throw new ApiError(400, 'Shop name cannot be empty.', 'name');
      patch.shop = shopName;
    }
    if (args.category !== undefined) patch.category = clamp(args.category, 40) || 'Grocery';
    if (args.address !== undefined) patch.address = clamp(args.address, 240);
    if (!Object.keys(patch).length) throw new ApiError(400, 'Nothing to update.', 'empty');
    const updated = await store.updateUser(owner.uid, patch);
    await audit({ user: owner }, 'admin.apikey', updated || owner, `API by ${keyLabel}: updated shop profile`);
    return { shop: { name: updated.shop, category: updated.category, address: updated.address } };
  }
  if (name === 'sales_summary') {
    const shop = await apiShopData(owner);
    const limit = Math.min(Math.max(Number(args.limit) || 20, 1), 100);
    return salesSummary(shop.data, limit);
  }
  throw new ApiError(404, `Unknown tool: ${name}`, 'tool');
}

async function mcpReply(message, auth) {
  const id = message && Object.prototype.hasOwnProperty.call(message, 'id') ? message.id : null;
  const method = message?.method;
  if (!message || message.jsonrpc !== '2.0' || typeof method !== 'string') {
    return { jsonrpc: '2.0', id, error: { code: -32600, message: 'Invalid request' } };
  }
  if (method.startsWith('notifications/')) return null;
  if (method === 'initialize') {
    return {
      jsonrpc: '2.0', id,
      result: {
        protocolVersion: '2025-06-18',
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'smartpasal', version: '1.0.0', title: 'SajiloBiz shop tools' },
        instructions: `Tools for the shop "${auth.owner.shop}". This key is ${auth.key.scope}. Prices are in NPR.`
      }
    };
  }
  if (method === 'ping') return { jsonrpc: '2.0', id, result: {} };
  if (method === 'tools/list') return { jsonrpc: '2.0', id, result: { tools: MCP_TOOLS } };
  if (method === 'tools/call') {
    const name = String(message.params?.name || '');
    const args = message.params?.arguments && typeof message.params.arguments === 'object' ? message.params.arguments : {};
    try {
      const result = await runMcpTool(name, args, auth);
      return {
        jsonrpc: '2.0', id,
        result: { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] }
      };
    } catch (error) {
      const text = error instanceof ApiError ? error.message : 'The tool failed. Try again.';
      return { jsonrpc: '2.0', id, result: { content: [{ type: 'text', text }], isError: true } };
    }
  }
  return { jsonrpc: '2.0', id, error: { code: -32601, message: 'Method not found' } };
}

async function handleMcp(req, res) {
  if (req.method !== 'POST') {
    sendText(res, 405, 'Use POST for MCP', { Allow: 'POST' });
    return;
  }
  const auth = await apiAuth(req);
  if (!auth) {
    return sendJson(res, 401, { jsonrpc: '2.0', id: null, error: { code: -32001, message: 'Invalid API key' } }, {
      'WWW-Authenticate': `Bearer resource_metadata="${originOf(req)}/.well-known/oauth-protected-resource"`
    });
  }
  const body = await readBody(req);
  const messages = Array.isArray(body) ? body : [body];
  const replies = [];
  for (const message of messages) {
    const reply = await mcpReply(message, auth);
    if (reply) replies.push(reply);
  }
  const sessionId = String(req.headers['mcp-session-id'] || crypto.randomUUID());
  if (!replies.length) {
    res.writeHead(202, { 'Mcp-Session-Id': sessionId, 'Content-Length': 0 });
    res.end();
    return;
  }
  return sendJson(res, 200, Array.isArray(body) ? replies : replies[0], { 'Mcp-Session-Id': sessionId });
}

async function serveOpenApi(req, res) {
  try {
    const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').trim();
    const proto = String(req.headers['x-forwarded-proto'] || '').includes('https') ? 'https' : 'http';
    const spec = await readFile(path.join(ROOT, 'openapi.yaml'), 'utf8');
    const body = Buffer.from(spec.replace('__SMARTPASAL_SERVER__', `${proto}://${host || 'localhost'}`));
    res.writeHead(200, {
      'Content-Type': 'application/yaml; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Length': body.length,
      'X-Content-Type-Options': 'nosniff'
    });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch {
    sendText(res, 404, 'Not found');
  }
}

/* ---------------- OAuth 2.1 for MCP connectors (Claude, ChatGPT) ---------------- */

const oauthClients = new Map();
const OAUTH_CLIENTS_FILE = path.join(ROOT, '.oauth-clients.json');
try {
  const saved = JSON.parse(await readFile(OAUTH_CLIENTS_FILE, 'utf8'));
  for (const client of saved) if (client?.client_id) oauthClients.set(client.client_id, client);
} catch {}
function saveOauthClients() {
  writeFile(OAUTH_CLIENTS_FILE, JSON.stringify([...oauthClients.values()].slice(-50))).catch(() => {});
}
const oauthCodes = new Map();
const oauthRefresh = new Map();
const OAUTH_CODE_TTL = 5 * 60 * 1000;
const OAUTH_REFRESH_TTL = 30 * 86400 * 1000;
const escHtml = (value) => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function readText(req, limit = 64 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', chunk => {
      size += chunk.length;
      if (size > limit) { reject(new ApiError(413, 'Request too large')); req.destroy(); return; }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function isLocalHost(host) {
  const name = String(host).split(':')[0].replace(/^\[|\]$/g, '').toLowerCase();
  return name === 'localhost' || name === '127.0.0.1' || name === '::1'
    || /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(name) || name.endsWith('.local');
}

function originOf(req) {
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost').split(',')[0].trim();
  const forwarded = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  const proto = forwarded || (req.socket.encrypted ? 'https' : (isLocalHost(host) ? 'http' : 'https'));
  return `${proto}://${host}`;
}

function pruneOauth() {
  const now = Date.now();
  for (const [code, record] of oauthCodes) if (record.expires < now) oauthCodes.delete(code);
  for (const [token, record] of oauthRefresh) if (record.expires < now) oauthRefresh.delete(token);
}

function oauthConsentPage(res, status, message, params, clientName) {
  const hidden = ['response_type', 'client_id', 'redirect_uri', 'state', 'code_challenge', 'code_challenge_method', 'resource']
    .map(name => `<input type="hidden" name="${name}" value="${escHtml(params[name] || '')}">`).join('');
  let redirectOrigin = '';
  try {
    const parsed = new URL(String(params.redirect_uri || ''));
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') redirectOrigin = ` ${parsed.origin}`;
  } catch {}
  const page = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Connect SajiloBiz</title>
<style>
:root{color-scheme:light dark}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:#f4f6f9;font-family:Inter,system-ui,sans-serif;color:#111827}
.card{width:100%;max-width:420px;background:#fff;border:1px solid #e5e7eb;border-radius:18px;padding:28px;box-shadow:0 18px 50px rgba(15,23,42,.08)}
.logo{width:44px;height:44px;border-radius:12px;background:#0b6b53;color:#fff;display:grid;place-items:center;font-weight:800;font-size:20px;margin-bottom:14px}
h1{font-size:20px;margin:0 0 6px}
.sub{font-size:13.5px;color:#4b5563;margin:0 0 18px;line-height:1.5}
.err{background:#fdecec;color:#8f1d22;border:1px solid #f6c9cb;border-radius:10px;padding:10px 12px;font-size:13px;margin:0 0 14px}
label{display:block;font-size:12.5px;font-weight:600;color:#374151;margin-bottom:6px}
input[type=password]{width:100%;padding:11px 12px;border:1px solid #d1d5db;border-radius:10px;font-size:14px;font-family:ui-monospace,monospace}
.hint{font-size:12px;color:#6b7280;margin:10px 0 18px;line-height:1.5}
button{width:100%;padding:12px;border:0;border-radius:10px;background:#0b6b53;color:#fff;font-size:14px;font-weight:700;cursor:pointer}
button:hover{background:#085a45}
@media (prefers-color-scheme:dark){body{background:#0b1220;color:#e5e7eb}.card{background:#111a2c;border-color:#1f2a3d}.sub,.hint{color:#9aa6b8}label{color:#cbd5e1}input[type=password]{background:#0b1220;border-color:#263450;color:#e5e7eb}}
</style></head><body><main class="card">
<div class="logo">S</div>
<h1>Connect SajiloBiz</h1>
<p class="sub">Allow <strong>${escHtml(clientName || 'this app')}</strong> to access your shop with an API key. Write permission is limited by the key you paste.</p>
${message ? `<p class="err">${escHtml(message)}</p>` : ''}
<form method="post" action="/oauth/authorize">
${hidden}
<label for="key">SajiloBiz API key</label>
<input id="key" name="key" type="password" placeholder="sp_…" autocomplete="off" required>
<p class="hint">Create one in the SajiloBiz admin console under “API keys”. Use a read-only key if the app should not change your data.</p>
<button type="submit">Connect</button>
</form></main></body></html>`;
  const body = Buffer.from(page);
  res.writeHead(status, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': body.length,
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': `default-src 'none'; style-src 'unsafe-inline'; form-action 'self'${redirectOrigin}; base-uri 'none'`
  });
  res.end(body);
}

async function handleOauth(req, res, url) {
  const { pathname } = url;
  const method = req.method || 'GET';
  const origin = originOf(req);
  const ip = String(req.socket.remoteAddress || '');
  pruneOauth();

  if (pathname.startsWith('/.well-known/oauth-authorization-server')) {
    return sendJson(res, 200, {
      issuer: origin,
      authorization_endpoint: `${origin}/oauth/authorize`,
      token_endpoint: `${origin}/oauth/token`,
      registration_endpoint: `${origin}/oauth/register`,
      response_types_supported: ['code'],
      grant_types_supported: ['authorization_code', 'refresh_token'],
      code_challenge_methods_supported: ['S256'],
      token_endpoint_auth_methods_supported: ['none'],
      scopes_supported: ['read', 'write']
    }, { 'Access-Control-Allow-Origin': '*' });
  }

  if (pathname.startsWith('/.well-known/oauth-protected-resource')) {
    return sendJson(res, 200, {
      resource: `${origin}/mcp`,
      authorization_servers: [origin],
      bearer_methods_supported: ['header'],
      scopes_supported: ['read', 'write']
    }, { 'Access-Control-Allow-Origin': '*' });
  }

  if (pathname === '/oauth/register' && method === 'POST') {
    const body = await readBody(req);
    const redirectUris = (Array.isArray(body.redirect_uris) ? body.redirect_uris : [])
      .filter(uri => typeof uri === 'string' && /^https:\/\//i.test(uri)).slice(0, 5);
    if (!redirectUris.length) throw new ApiError(400, 'redirect_uris must contain at least one https URL.', 'redirect');
    const clientId = `mcp_${crypto.randomBytes(16).toString('base64url')}`;
    const clientName = clamp(body.client_name, 80) || 'MCP client';
    oauthClients.set(clientId, { client_id: clientId, name: clientName, redirectUris, createdAt: nowISO() });
    saveOauthClients();
    return sendJson(res, 201, {
      client_id: clientId,
      client_id_issued_at: Math.floor(Date.now() / 1000),
      client_name: clientName,
      redirect_uris: redirectUris,
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: 'none'
    }, { 'Access-Control-Allow-Origin': '*' });
  }

  if (pathname === '/oauth/authorize' && method === 'GET') {
    const params = Object.fromEntries(url.searchParams.entries());
    const client = oauthClients.get(params.client_id || '');
    if (!client) return oauthConsentPage(res, 400, 'This app is not registered. Remove the connector and add it again.', params, '');
    if (!client.redirectUris.includes(params.redirect_uri)) {
      return oauthConsentPage(res, 400, 'The redirect address does not match this app.', params, client.name);
    }
    if (params.response_type !== 'code') return oauthConsentPage(res, 400, 'Unsupported response type.', params, client.name);
    if (!params.code_challenge || params.code_challenge_method !== 'S256') {
      return oauthConsentPage(res, 400, 'This app must use PKCE (S256).', params, client.name);
    }
    return oauthConsentPage(res, 200, '', params, client.name);
  }

  if (pathname === '/oauth/authorize' && method === 'POST') {
    rateLimit(`oauth:${ip}`, 20, 60 * 1000);
    const form = new URLSearchParams(await readText(req));
    const params = Object.fromEntries(form.entries());
    const client = oauthClients.get(params.client_id || '');
    if (!client || !client.redirectUris.includes(params.redirect_uri)) {
      return oauthConsentPage(res, 400, 'The request is no longer valid. Start again from the app.', params, client ? client.name : '');
    }
    const rawKey = String(params.key || '').trim();
    let key = null;
    try {
      if (rawKey.startsWith('sp_')) key = await store.findApiKeyByHash(sha256(rawKey));
    } catch (error) {
      const mapped = apiKeysSetupError(error);
      return oauthConsentPage(res, mapped.status || 503, mapped.message, params, client.name);
    }
    if (!key) return oauthConsentPage(res, 400, 'That API key is not valid. Check it in SajiloBiz admin → API keys.', params, client.name);
    const owner = await store.findUserById(key.ownerId);
    if (!owner || owner.role !== 'owner' || owner.status !== 'active') {
      return oauthConsentPage(res, 400, 'The shop for this key is not active.', params, client.name);
    }
    const code = crypto.randomBytes(24).toString('base64url');
    oauthCodes.set(code, {
      rawKey, scope: key.scope, keyId: key.id, clientId: params.client_id,
      redirectUri: params.redirect_uri, challenge: params.code_challenge,
      expires: Date.now() + OAUTH_CODE_TTL
    });
    const redirect = new URL(params.redirect_uri);
    redirect.searchParams.set('code', code);
    if (params.state) redirect.searchParams.set('state', params.state);
    res.writeHead(302, { Location: redirect.toString(), 'Cache-Control': 'no-store' });
    res.end();
    return;
  }

  if (pathname === '/oauth/token' && method === 'POST') {
    rateLimit(`token:${ip}`, 60, 60 * 1000);
    const raw = await readText(req);
    const isJson = String(req.headers['content-type'] || '').includes('application/json');
    let params;
    if (isJson) {
      try { params = JSON.parse(raw || '{}'); } catch { throw new ApiError(400, 'Invalid JSON'); }
    } else {
      params = Object.fromEntries(new URLSearchParams(raw).entries());
    }
    const grant = String(params.grant_type || '');

    if (grant === 'authorization_code') {
      const record = oauthCodes.get(String(params.code || ''));
      if (!record || record.expires < Date.now()) throw new ApiError(400, 'Code expired. Connect again.', 'code');
      oauthCodes.delete(String(params.code));
      if (record.clientId !== params.client_id) throw new ApiError(400, 'Code was issued to another app.', 'client');
      if (record.redirectUri !== params.redirect_uri) throw new ApiError(400, 'Redirect mismatch.', 'redirect');
      const verifier = String(params.code_verifier || '');
      const computed = crypto.createHash('sha256').update(verifier).digest('base64url');
      if (!verifier || computed !== record.challenge) throw new ApiError(400, 'PKCE verification failed.', 'pkce');
      const refresh = crypto.randomBytes(32).toString('base64url');
      oauthRefresh.set(refresh, { rawKey: record.rawKey, scope: record.scope, clientId: record.clientId, expires: Date.now() + OAUTH_REFRESH_TTL });
      return sendJson(res, 200, {
        access_token: record.rawKey,
        token_type: 'Bearer',
        expires_in: 3600,
        refresh_token: refresh,
        scope: record.scope === 'write' ? 'read write' : 'read'
      }, { 'Cache-Control': 'no-store', Pragma: 'no-cache' });
    }

    if (grant === 'refresh_token') {
      const record = oauthRefresh.get(String(params.refresh_token || ''));
      if (!record || record.expires < Date.now() || record.clientId !== params.client_id) {
        throw new ApiError(400, 'Refresh token expired. Connect again.', 'refresh');
      }
      oauthRefresh.delete(String(params.refresh_token));
      const refresh = crypto.randomBytes(32).toString('base64url');
      oauthRefresh.set(refresh, { ...record, expires: record.expires });
      return sendJson(res, 200, {
        access_token: record.rawKey,
        token_type: 'Bearer',
        expires_in: 3600,
        refresh_token: refresh,
        scope: record.scope === 'write' ? 'read write' : 'read'
      }, { 'Cache-Control': 'no-store', Pragma: 'no-cache' });
    }

    throw new ApiError(400, 'Unsupported grant type.', 'grant');
  }

  if (pathname === '/oauth/revoke' && method === 'POST') {
    const raw = await readText(req);
    const params = Object.fromEntries(new URLSearchParams(raw).entries());
    if (params.token) oauthRefresh.delete(String(params.token));
    return sendJson(res, 200, { ok: true });
  }

  throw new ApiError(404, 'Not found');
}

async function handleApi(req, res, url) {
  const { pathname } = url;
  const method = req.method || 'GET';
  const ip = String(req.socket.remoteAddress || '');
  if (pathname === '/api/v1' || pathname.startsWith('/api/v1/')) {
    return handleV1(req, res, url);
  }
  let ctx = await currentAuth(req);

  const body = ['POST', 'PATCH', 'PUT', 'DELETE'].includes(method) ? await readBody(req) : {};
  const needsCsrf = !['/api/signup', '/api/login'].includes(pathname) && !['GET', 'HEAD'].includes(method);
  if (needsCsrf) requireCsrf(req, ctx);
  if (needsCsrf) ctx = await currentAuth(req);

  if (method === 'POST' && pathname === '/api/signup') {
    rateLimit(`signup:${ip}`, 15);
    const fullName = clamp(body.fullName, 100);
    const shopName = clamp(body.shopName, 160);
    const email = clamp(body.email, 254).toLowerCase();
    const mobile = clamp(body.mobile, 30);
    const password = String(body.password || '');
    const category = clamp(body.category, 40) || 'Grocery';
    if (!fullName || !shopName || !mobile) throw new ApiError(400, 'Please fill every required field.', 'required');
    if (!emailOk(email)) throw new ApiError(400, 'Enter a valid email address.', 'email');
    if (password.length < 6) throw new ApiError(400, 'Password must be at least 6 characters.', 'password');
    if (password !== String(body.confirm || password)) throw new ApiError(400, 'Passwords do not match.', 'confirm');
    if (body.terms === false) throw new ApiError(400, 'Please accept the terms.', 'terms');
    if (await store.findUserByEmail(email)) throw new ApiError(409, 'An account with this email already exists.', 'exists');
    if (await store.findUserByLogin(mobile)) throw new ApiError(409, 'An account with this mobile number already exists.', 'exists');
    const created = await store.createUser({
      name: fullName, shop: shopName, email, mobile, category, address: '',
      password: await hashPassword(password), role: 'owner', status: 'pending',
      shopData: emptyShop(shopName, fullName, category, '')
    });
    await audit(null, 'owner.signup', created);
    return sendJson(res, 200, { pending: true });
  }

  if (method === 'POST' && pathname === '/api/login') {
    const id = clamp(body.id, 254);
    rateLimit(`login:${ip}`, 30);
    if (!id || !body.password) throw new ApiError(400, 'Enter your email or mobile and password.', 'required');
    const user = await store.findUserByLogin(id);
    const valid = user ? await verifyPassword(body.password, user.password) : false;
    if (!user || !valid) throw new ApiError(401, 'Email/mobile or password is incorrect.', 'invalid');
    if (user.role === 'owner' && user.status !== 'active') {
      const code = ['pending', 'rejected', 'suspended'].includes(user.status) ? user.status : 'pending';
      throw new ApiError(403, 'This account cannot sign in right now.', code);
    }
    const token = crypto.randomBytes(32).toString('base64url');
    const csrf = crypto.randomBytes(24).toString('base64url');
    await store.createSession({ tokenHash: sha256(token), userId: user.uid, csrf });
    if (user.role === 'owner') await audit(null, 'owner.signin', user);
    ctx = { tokenHash: sha256(token), row: { csrf, viewAs: null, userId: user.uid }, user };
    sendJson(res, 200, await sessionPayload(ctx), { 'Set-Cookie': cookieHeader(req, token, SESSION_DAYS * 86400) });
    return;
  }

  if (method === 'GET' && pathname === '/api/session') {
    if (!ctx) return sendJson(res, 200, {});
    return sendJson(res, 200, await sessionPayload(ctx));
  }

  if (method === 'POST' && pathname === '/api/logout') {
    requireAuth(ctx);
    await store.deleteSession(ctx.tokenHash);
    return sendJson(res, 200, { ok: true }, { 'Set-Cookie': cookieHeader(req, '', 0) });
  }

  if (pathname === '/api/shop') {
    requireAuth(ctx);
    if (ctx.row.viewAs) throw new ApiError(403, 'This is a read-only admin view.', 'view');
    if (method === 'GET') {
      const shop = await store.getShop(ctx.user.uid);
      return sendJson(res, 200, shop || { data: null, revision: 0 });
    }
    if (method === 'PUT') {
      if (ctx.user.role !== 'owner') throw new ApiError(403, 'Only shop accounts can save shop data.', 'owner');
      if (!body.data || typeof body.data !== 'object') throw new ApiError(400, 'Missing shop data.', 'data');
      try {
        const result = await store.putShop(ctx.user.uid, body.data, body.revision);
        if (!result) throw new ApiError(404, 'Shop not found.', 'shop');
        return sendJson(res, 200, { revision: result.revision });
      } catch (error) {
        if (error.code === 'stale') throw new ApiError(409, 'Shop data changed elsewhere. Reload first.', 'stale');
        throw error;
      }
    }
    throw new ApiError(405, 'Method not allowed');
  }

  if (method === 'POST' && pathname === '/api/activity') {
    requireAuth(ctx);
    if (ctx.user.role !== 'owner' || ctx.row.viewAs) return sendJson(res, 204, {});
    const text = clamp(body.text, 300);
    if (text) await audit(ctx, 'shop.activity', ctx.user, text);
    return sendJson(res, 204, {});
  }

  if (pathname === '/api/admin/keys/status' && method === 'GET') {
    requireAdmin(ctx);
    let ready = store.kind === 'memory';
    if (!ready) {
      try { await store.listApiKeys(); ready = true; } catch {}
    }
    return sendJson(res, 200, { ready, sql: API_KEYS_SQL, sqlEditorUrl: supabaseSqlEditorUrl() });
  }

  if (pathname === '/api/admin/keys' && method === 'GET') {
    requireAdmin(ctx);
    let rows;
    try {
      rows = await store.listApiKeys();
    } catch (error) {
      throw apiKeysSetupError(error);
    }
    const keys = [];
    for (const row of rows) {
      const owner = row.ownerId ? await store.findUserById(row.ownerId) : null;
      keys.push({
        id: row.id, name: row.name, prefix: row.prefix, scope: row.scope,
        createdAt: row.createdAt, lastUsedAt: row.lastUsedAt,
        owner: owner ? {
          uid: owner.uid, name: owner.name, shop: owner.shop,
          email: owner.email, status: owner.status
        } : null
      });
    }
    return sendJson(res, 200, { keys });
  }

  if (pathname === '/api/admin/keys' && method === 'POST') {
    requireAdmin(ctx);
    const ownerUid = clamp(body.ownerUid, 64);
    const name = clamp(body.name, 80) || 'API key';
    const scope = body.scope === 'write' ? 'write' : 'read';
    const owner = ownerUid ? await store.findUserById(ownerUid) : null;
    if (!owner || owner.role !== 'owner') throw new ApiError(404, 'Choose a shop account first.', 'owner');
    const token = `sp_${crypto.randomBytes(24).toString('base64url')}`;
    let created;
    try {
      created = await store.createApiKey({
        name, keyHash: sha256(token), prefix: token.slice(0, 10), scope, ownerId: owner.uid
      });
    } catch (error) {
      throw apiKeysSetupError(error);
    }
    await audit(ctx, 'admin.apikey', owner, `Created ${scope} API key "${name}"`);
    return sendJson(res, 201, {
      key: token, id: created.id, name, prefix: created.prefix, scope,
      owner: { uid: owner.uid, name: owner.name, shop: owner.shop }
    });
  }

  const keyMatch = pathname.match(/^\/api\/admin\/keys\/([^/]+)$/);
  if (keyMatch && method === 'DELETE') {
    requireAdmin(ctx);
    let rows;
    try {
      rows = await store.listApiKeys();
    } catch (error) {
      throw apiKeysSetupError(error);
    }
    const target = rows.find(row => row.id === keyMatch[1]);
    if (!target) throw new ApiError(404, 'Key not found.', 'missing');
    await store.deleteApiKey(target.id);
    const owner = target.ownerId ? await store.findUserById(target.ownerId) : null;
    await audit(ctx, 'admin.apikey', owner || {}, `Revoked API key "${target.name}"`);
    return sendJson(res, 200, { ok: true });
  }

  if (pathname === '/api/admin/profile' && method === 'PATCH') {
    requireAdmin(ctx);
    const patch = {};
    if (body.name !== undefined) {
      const name = clamp(body.name, 120);
      if (!name) throw new ApiError(400, 'Name is required.', 'required');
      patch.name = name;
    }
    if (body.email !== undefined) {
      const email = clamp(body.email, 254).toLowerCase();
      if (!emailOk(email)) throw new ApiError(400, 'Enter a valid email address.', 'email');
      const taken = await store.findUserByEmail(email);
      if (taken && taken.uid !== ctx.user.uid) throw new ApiError(409, 'That email is already in use.', 'exists');
      patch.email = email;
    }
    if (body.mobile !== undefined) {
      const mobile = clamp(body.mobile, 30);
      if (mobile) {
        const taken = await store.findUserByLogin(mobile);
        if (taken && taken.uid !== ctx.user.uid) throw new ApiError(409, 'That mobile number is already in use.', 'exists');
      }
      patch.mobile = mobile;
    }
    if (body.address !== undefined) patch.address = clamp(body.address, 240);
    if (body.photo !== undefined) {
      const photo = String(body.photo || '');
      const valid = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(photo);
      if (photo && (!valid || photo.length > 400000)) throw new ApiError(400, 'That photo is too large. Choose a smaller image.', 'photo');
      patch.photo = photo;
    }
    if (!Object.keys(patch).length) throw new ApiError(400, 'Nothing to update.', 'empty');
    const updated = await store.updateUser(ctx.user.uid, patch);
    await audit(ctx, 'admin.profile', updated || ctx.user);
    return sendJson(res, 200, { user: sanitizeUser(updated || ctx.user) });
  }

  if (pathname === '/api/admin/profile/password' && method === 'POST') {
    requireAdmin(ctx);
    const current = String(body.current || '');
    const next = String(body.next || '');
    if (!(await verifyPassword(current, ctx.user.password))) throw new ApiError(400, 'Current password is incorrect.', 'current');
    if (next.length < 8) throw new ApiError(400, 'Use at least 8 characters.', 'short');
    if (next === current) throw new ApiError(400, 'Choose a different password.', 'same');
    await store.updateUser(ctx.user.uid, { password: await hashPassword(next) });
    await store.deleteOtherSessionsForUser(ctx.user.uid, ctx.tokenHash);
    await audit(ctx, 'admin.password', ctx.user);
    return sendJson(res, 200, { ok: true });
  }

  if (pathname === '/api/admin/users' && method === 'GET') {
    requireAdmin(ctx);
    const owners = await store.listOwners();
    const counts = await store.listShops();
    const users = owners.map(user => {
      const shop = counts[user.uid] || { productCount: 0, salesCount: 0 };
      return {
        uid: user.uid, name: user.name, shop: user.shop, email: user.email, mobile: user.mobile || '',
        category: user.category || '', status: user.status, pending: user.status === 'pending',
        role: 'owner', createdAt: user.createdAt,
        productCount: Number(shop.productCount) || 0, salesCount: Number(shop.salesCount) || 0
      };
    });
    const stats = {
      shops: users.length,
      active: users.filter(user => user.status === 'active').length,
      pending: users.filter(user => user.status === 'pending').length,
      suspended: users.filter(user => user.status === 'suspended').length,
      products: users.reduce((sum, user) => sum + user.productCount, 0),
      sales: users.reduce((sum, user) => sum + user.salesCount, 0)
    };
    const auditRows = await store.listActivity(30);
    return sendJson(res, 200, { users, stats, audit: auditRows });
  }

  if (pathname === '/api/admin/users' && method === 'POST') {
    requireAdmin(ctx);
    const fullName = clamp(body.fullName, 100);
    const shopName = clamp(body.shopName, 160);
    const email = clamp(body.email, 254).toLowerCase();
    const mobile = clamp(body.mobile, 30);
    const category = clamp(body.category, 40) || 'Grocery';
    const password = String(body.password || '');
    if (!fullName || !shopName || !emailOk(email) || !mobile) throw new ApiError(400, 'Fill every required field with a valid email.', 'required');
    if (password.length < 8) throw new ApiError(400, 'Password must be at least 8 characters.', 'password');
    if (await store.findUserByEmail(email)) throw new ApiError(409, 'An account with this email already exists.', 'exists');
    if (await store.findUserByLogin(mobile)) throw new ApiError(409, 'An account with this mobile number already exists.', 'exists');
    const created = await store.createUser({
      name: fullName, shop: shopName, email, mobile, category, address: '',
      password: await hashPassword(password), role: 'owner', status: 'active',
      shopData: emptyShop(shopName, fullName, category, '')
    });
    await audit(ctx, 'owner.create', created);
    return sendJson(res, 201, { user: sanitizeUser(created) });
  }

  const userMatch = pathname.match(/^\/api\/admin\/users\/([^/]+)(?:\/(password|signout))?$/);
  if (userMatch) {
    requireAdmin(ctx);
    const uid = decodeURIComponent(userMatch[1]);
    const suffix = userMatch[2] || '';
    const target = await store.findUserById(uid);
    if (!target || target.role !== 'owner') throw new ApiError(404, 'Tenant not found.', 'missing');

    if (suffix === 'password' && method === 'POST') {
      const password = String(body.password || '');
      if (password.length < 8) throw new ApiError(400, 'Password must be at least 8 characters.', 'password');
      await store.updateUser(uid, { password: await hashPassword(password) });
      await store.deleteSessionsForUser(uid);
      await audit(ctx, 'owner.password', target);
      return sendJson(res, 200, { ok: true });
    }

    if (suffix === 'signout' && method === 'POST') {
      await store.deleteSessionsForUser(uid);
      await audit(ctx, 'owner.signout', target);
      return sendJson(res, 200, { ok: true });
    }

    if (!suffix && method === 'PATCH') {
      const patch = {};
      let action = '';
      if (body.approved) { patch.status = 'active'; action = 'owner.approved'; }
      if (['active', 'suspended', 'pending', 'rejected'].includes(body.status)) {
        patch.status = body.status;
        action = body.status === 'active' ? 'owner.active' : body.status === 'suspended' ? 'owner.suspended' : 'owner.reject';
      }
      ['name', 'shop', 'category', 'mobile'].forEach(field => {
        if (typeof body[field] === 'string' && body[field].trim()) patch[field] = clamp(body[field], field === 'name' ? 120 : 160);
      });
      if (!Object.keys(patch).length) throw new ApiError(400, 'Nothing to update.', 'empty');
      const updated = await store.updateUser(uid, patch);
      if (patch.status && patch.status !== 'active') await store.deleteSessionsForUser(uid);
      if (!action) action = 'owner.update';
      await audit(ctx, action, updated || target);
      return sendJson(res, 200, { user: sanitizeUser(updated || target) });
    }

    if (!suffix && method === 'DELETE') {
      await store.deleteUser(uid);
      await audit(ctx, target.status === 'pending' ? 'owner.reject' : 'owner.delete', target);
      return sendJson(res, 200, { ok: true });
    }

    throw new ApiError(405, 'Method not allowed');
  }

  if (method === 'POST' && pathname === '/api/admin/view') {
    requireAdmin(ctx);
    const target = await store.findUserById(clamp(body.uid, 64));
    if (!target || target.role !== 'owner') throw new ApiError(404, 'Tenant not found.', 'missing');
    await store.updateSession(ctx.tokenHash, { viewAs: target.uid });
    await audit(ctx, 'owner.viewed', target);
    return sendJson(res, 200, { ok: true });
  }

  if (method === 'POST' && pathname === '/api/admin/view/exit') {
    requireAdmin(ctx);
    await store.updateSession(ctx.tokenHash, { viewAs: null });
    return sendJson(res, 200, { ok: true });
  }

  throw new ApiError(404, 'Not found');
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf'
};
const BLOCKED_FILES = new Set(['server.mjs', 'serve.mjs', 'start-smartpasal.cmd', 'schema.sql', 'README.md', 'package.json', 'package-lock.json', '.env', '.env.example', '.gitignore', 'render.yaml']);
const BLOCKED_DIRS = new Set(['lib', 'node_modules', '.git', '.github', 'supabase']);

async function serveStatic(req, res, url) {
  if (!['GET', 'HEAD'].includes(req.method)) {
    sendText(res, 405, 'Method not allowed', { Allow: 'GET, HEAD' });
    return;
  }
  let pathname;
  try { pathname = decodeURIComponent(url.pathname); }
  catch { sendText(res, 400, 'Bad request'); return; }
  if (pathname.includes('\0')) { sendText(res, 400, 'Bad request'); return; }
  if (pathname === '/admin' || pathname === '/admin/') {
    res.writeHead(302, { Location: '/admin.html' });
    res.end();
    return;
  }
  if (pathname.endsWith('/')) pathname += 'index.html';
  const segments = pathname.split('/').filter(Boolean);
  if (segments.some(segment => segment.startsWith('.') || BLOCKED_FILES.has(segment) || BLOCKED_DIRS.has(segment))) {
    sendText(res, 404, 'Not found'); return;
  }
  const ext = path.extname(pathname).toLowerCase();
  if (!MIME[ext]) { sendText(res, 404, 'Not found'); return; }
  const full = path.join(ROOT, ...segments);
  if (!full.startsWith(ROOT)) { sendText(res, 404, 'Not found'); return; }
  let info;
  try { info = await stat(full); } catch { sendText(res, 404, 'Not found'); return; }
  if (!info.isFile()) { sendText(res, 404, 'Not found'); return; }

  if (pathname === '/robots.txt' || pathname === '/sitemap.xml') {
    const origin = originOf(req);
    const text = (await readFile(full, 'utf8')).split('https://smartpasal.com.np').join(origin);
    return sendBuffer(req, res, {
      'Content-Type': pathname.endsWith('.xml') ? 'application/xml; charset=utf-8' : 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=300'
    }, Buffer.from(text), origin + pathname, info.mtimeMs);
  }

  const versioned = url.searchParams.has('v');
  const cacheControl = ext === '.html'
    ? 'no-store'
    : (versioned || segments[0] === 'assets')
      ? 'public, max-age=31536000, immutable'
      : 'public, max-age=0, must-revalidate';
  const etag = `"${info.mtimeMs.toString(16)}-${info.size.toString(16)}"`;
  const headers = {
    'Content-Type': MIME[ext],
    'Cache-Control': cacheControl,
    'ETag': etag,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'same-origin',
    'X-Frame-Options': 'DENY'
  };
  if (ext !== '.html' && req.headers['if-none-match'] === etag) {
    res.writeHead(304, { 'ETag': etag, 'Cache-Control': cacheControl });
    res.end();
    return;
  }
  if (ext === '.html') {
    let html = await readFile(full, 'utf8');
    if (!html.includes('name="smartpasal-api"')) {
      html = html.replace(/<head>/i, '<head>\n  <meta name="smartpasal-api" content="/api">');
    }
    const origin = originOf(req);
    if (origin !== 'https://smartpasal.com.np') {
      html = html.split('https://smartpasal.com.np').join(origin);
    }
    headers['Content-Type'] = 'text/html; charset=utf-8';
    return sendBuffer(req, res, headers, Buffer.from(html), origin + pathname, info.mtimeMs);
  }
  const buffer = await readFile(full);
  return sendBuffer(req, res, headers, buffer, full, info.mtimeMs);
}

const COMPRESSIBLE = new Set(['.html', '.css', '.js', '.json', '.svg', '.yaml', '.txt', '.xml', '.webmanifest', '.map']);
const gzipCache = new Map();

function clearGzipCache() {
  if (gzipCache.size > 80) gzipCache.clear();
}

function sendBuffer(req, res, headers, buffer, cacheKey = '', mtimeMs = 0) {
  if (COMPRESSIBLE.has(path.extname(cacheKey || '').toLowerCase()) && buffer.length > 700 && /\bgzip\b/.test(String(req.headers['accept-encoding'] || ''))) {
    const key = `${cacheKey}:${mtimeMs}`;
    let entry = gzipCache.get(key);
    if (!entry) {
      entry = zlib.gzipSync(buffer, { level: 6 });
      clearGzipCache();
      gzipCache.set(key, entry);
    }
    if (entry.length < buffer.length) {
      headers['Content-Encoding'] = 'gzip';
      headers['Vary'] = 'Accept-Encoding';
      buffer = entry;
    }
  }
  headers['Content-Length'] = buffer.length;
  res.writeHead(200, headers);
  res.end(req.method === 'HEAD' ? undefined : buffer);
}

const server = createServer(async (req, res) => {
  let url = null;
  try {
    url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (url.pathname === '/mcp') await handleMcp(req, res);
    else if (url.pathname === '/openapi.yaml') await serveOpenApi(req, res);
    else if (url.pathname.startsWith('/.well-known/') || url.pathname.startsWith('/oauth/')) await handleOauth(req, res, url);
    else if (url.pathname.startsWith('/api/')) await handleApi(req, res, url);
    else await serveStatic(req, res, url);
  } catch (error) {
    if (res.headersSent) { res.end(); return; }
    const status = error instanceof ApiError ? error.status : 500;
    if (!(error instanceof ApiError)) {
      console.error('Request failed:', error.message);
      recordError(req, url, error);
    }
    sendJson(res, status, { error: status === 500 ? 'Something went wrong on the server.' : error.message, code: error.code || '' });
  }
});

async function provisionSuperadmin() {
  const email = String(process.env.SUPERADMIN_EMAIL || '').trim().toLowerCase();
  const password = String(process.env.SUPERADMIN_PASSWORD || '');
  if (!email || !password) {
    console.warn('Superadmin env vars not set — admin login will be unavailable until SUPERADMIN_EMAIL and SUPERADMIN_PASSWORD are configured.');
    return;
  }
  try {
    const existing = await store.findUserByEmail(email);
    if (existing) {
      if (existing.role !== 'superadmin') {
        console.warn('SUPERADMIN_EMAIL belongs to a non-admin account; not changing it.');
        return;
      }
      if (process.env.SUPERADMIN_RESET === '1') {
        await store.updateUser(existing.uid, { password: await hashPassword(password) });
        await store.deleteSessionsForUser(existing.uid);
        console.log('Superadmin password reset from environment. Remove SUPERADMIN_RESET after this deploy.');
      }
      return;
    }
    const admins = await store.listSuperadmins();
    if (admins.length) {
      console.warn('A superadmin already exists; update its details from the Profile screen instead.');
      return;
    }
    await store.createUser({
      name: 'Superadmin', shop: 'SajiloBiz', email, mobile: '', category: '', address: '',
      password: await hashPassword(password), role: 'superadmin', status: 'active', shopData: null
    });
    await store.addActivity({ action: 'admin.provision', actorName: 'Superadmin', actorShop: 'SajiloBiz', actorEmail: email, targetName: 'Superadmin', targetShop: 'SajiloBiz' });
    console.log(`Superadmin provisioned for ${email}.`);
  } catch (error) {
    console.error('Could not provision superadmin:', error.message);
  }
}

if (!useMemory) {
  try {
    await store.listSuperadmins();
  } catch (error) {
    console.error('Supabase is not ready:', error.message);
    console.error('Run supabase/schema.sql in the Supabase SQL editor (and check the secret key), then start again.');
    process.exit(1);
  }
}

await provisionSuperadmin();
server.listen(PORT, HOST, () => {
  console.log(`SajiloBiz server (${store.kind} store) on http://${HOST}:${PORT}`);
});
