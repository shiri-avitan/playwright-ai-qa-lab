// QA Lab Shop — a tiny, zero-dependency app under test.
// Serves a static web shop (login, inventory, cart, checkout, AI assistant)
// and a JSON REST API. State lives in memory and resets on restart.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { answer } = require('./assistant');
const seed = require('./data/products.json');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

const USERS = {
  standard_user: { password: 'secret_sauce', locked: false },
  locked_user: { password: 'secret_sauce', locked: true },
};

let products = structuredClone(seed);
let nextId = Math.max(...products.map((p) => p.id)) + 1;
const tokens = new Map(); // token -> username

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
};

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(body === undefined ? '' : JSON.stringify(body));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1e5) reject(new Error('too large'));
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      let body;
      try {
        body = JSON.parse(raw);
      } catch {
        return reject(new Error('invalid json'));
      }
      if (body === null || typeof body !== 'object' || Array.isArray(body))
        return reject(new Error('request body must be a JSON object'));
      resolve(body);
    });
  });
}

function currentUser(req) {
  const match = /^Bearer (.+)$/.exec(req.headers.authorization || '');
  return match ? tokens.get(match[1]) : undefined;
}

function validateProduct(body, partial = false) {
  const errors = [];
  const has = (k) => body[k] !== undefined;
  if (!partial || has('name')) {
    if (typeof body.name !== 'string' || !body.name.trim()) errors.push('name is required');
    else if (body.name.length > 80) errors.push('name must be at most 80 characters');
  }
  if (!partial || has('price')) {
    if (typeof body.price !== 'number' || !Number.isFinite(body.price) || body.price <= 0)
      errors.push('price must be a positive number');
  }
  if (has('category') && typeof body.category !== 'string') errors.push('category must be a string');
  if (has('description') && typeof body.description !== 'string') errors.push('description must be a string');
  return errors;
}

async function api(req, res, url) {
  const parts = url.pathname.split('/').filter(Boolean); // ['api', ...]
  const method = req.method;

  if (parts[1] === 'health' && method === 'GET') return send(res, 200, { status: 'ok' });

  if (parts[1] === 'auth' && parts[2] === 'login' && method === 'POST') {
    const { username, password } = await readJson(req);
    const user = USERS[username];
    if (!user || user.password !== password)
      return send(res, 401, { error: 'Username and password do not match any user in this service' });
    if (user.locked) return send(res, 423, { error: 'Sorry, this user has been locked out.' });
    const token = crypto.randomUUID();
    tokens.set(token, username);
    return send(res, 200, { token, username });
  }

  if (parts[1] === 'products') {
    const id = parts[2] !== undefined ? Number(parts[2]) : undefined;
    if (parts[2] !== undefined && !Number.isInteger(id)) return send(res, 400, { error: 'id must be an integer' });

    if (method === 'GET' && id === undefined) {
      const q = (url.searchParams.get('q') || '').toLowerCase();
      const category = url.searchParams.get('category');
      let list = products;
      if (q) list = list.filter((p) => `${p.name} ${p.description}`.toLowerCase().includes(q));
      if (category) list = list.filter((p) => p.category === category);
      return send(res, 200, list);
    }
    if (method === 'GET') {
      const p = products.find((x) => x.id === id);
      return p ? send(res, 200, p) : send(res, 404, { error: 'Product not found' });
    }

    if (!['POST', 'PUT', 'DELETE'].includes(method)) return send(res, 405, { error: 'Method not allowed' });
    if (!currentUser(req)) return send(res, 401, { error: 'Authentication required' });

    if (method === 'POST' && id === undefined) {
      const body = await readJson(req);
      const errors = validateProduct(body);
      if (errors.length) return send(res, 400, { errors });
      const product = {
        id: nextId++,
        name: body.name.trim(),
        price: Math.round(body.price * 100) / 100,
        category: body.category || 'general',
        description: body.description || '',
      };
      products.push(product);
      return send(res, 201, product);
    }
    const index = products.findIndex((x) => x.id === id);
    if (id === undefined) return send(res, 405, { error: 'Method not allowed' });
    if (index === -1) return send(res, 404, { error: 'Product not found' });
    if (method === 'PUT') {
      const body = await readJson(req);
      const errors = validateProduct(body, true);
      if (errors.length) return send(res, 400, { errors });
      const { id: _ignored, ...changes } = body;
      products[index] = { ...products[index], ...changes };
      return send(res, 200, products[index]);
    }
    products.splice(index, 1);
    return send(res, 204);
  }

  if (parts[1] === 'assistant' && method === 'POST') {
    const { message } = await readJson(req);
    if (typeof message !== 'string' || !message.trim())
      return send(res, 400, { error: 'message is required' });
    if (message.length > 500) return send(res, 413, { error: 'message must be at most 500 characters' });
    return send(res, 200, answer(message, products));
  }

  return send(res, 404, { error: 'Not found' });
}

function serveStatic(res, url) {
  const file = url.pathname === '/' ? '/index.html' : url.pathname;
  const full = path.normalize(path.join(PUBLIC_DIR, file));
  if (!full.startsWith(PUBLIC_DIR)) return send(res, 403, { error: 'Forbidden' });
  fs.readFile(full, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      return res.end('Not found');
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(full)] || 'application/octet-stream' });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    return serveStatic(res, url);
  } catch (err) {
    return send(res, 400, { error: err.message });
  }
});

server.listen(PORT, () => console.log(`QA Lab Shop running at http://localhost:${PORT}`));
