const http = require('http');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const crypto = require('crypto');

const PORT = parseInt(process.env.PORT, 10) || 4174;
const HOST = process.env.HOST || '0.0.0.0';
const PUBLIC_DIR = path.resolve(__dirname);
// Store sensitive customer PII outside the public web root
const DATA_DIR = path.resolve(PUBLIC_DIR, '..', 'sai-chhaya-data');
const INQUIRIES_FILE = path.join(DATA_DIR, 'inquiries.json');
const EVENTS_FILE = path.join(DATA_DIR, 'events.json');

const BLOCKED_ROOT_FILES = new Set(['server.js', 'package.json', 'package-lock.json', 'vercel.json', 'readme.md']);
const ALLOWED_EXTS = new Set(['.html', '.css', '.js', '.svg', '.jpg', '.jpeg', '.png', '.webp', '.ico', '.woff', '.woff2', '.xml', '.webmanifest']);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
};

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()'
};

// Serialized async write queue to eliminate concurrent read/write races
let writeQueue = Promise.resolve();
function enqueueWrite(taskFn) {
  const next = writeQueue.then(taskFn, taskFn);
  writeQueue = next.catch(() => {});
  return next;
}

// Simple sliding-window IP rate limiter (15 inquiry posts / minute)
const rateMap = new Map();
function isRateLimited(ip, limit = 15, windowMs = 60000) {
  const now = Date.now();
  const list = (rateMap.get(ip) || []).filter((ts) => now - ts < windowMs);
  if (list.length >= limit) {
    rateMap.set(ip, list);
    return true;
  }
  list.push(now);
  rateMap.set(ip, list);
  return false;
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    ...SECURITY_HEADERS,
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req, maxBytes = 16 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        req.destroy();
        reject(Object.assign(new Error('Payload too large.'), { statusCode: 413 }));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(JSON.parse(text || '{}'));
      } catch {
        reject(Object.assign(new Error('Invalid JSON payload.'), { statusCode: 400 }));
      }
    });
    req.on('error', () => reject(Object.assign(new Error('Request stream error.'), { statusCode: 400 })));
  });
}

async function appendJsonArrayRecord(filePath, record, maxKeep = 2000) {
  await fsp.mkdir(DATA_DIR, { recursive: true });
  let list = [];
  try {
    const raw = await fsp.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw || '[]');
    if (Array.isArray(parsed)) list = parsed;
  } catch {
    list = [];
  }
  list.push(record);
  if (list.length > maxKeep) list = list.slice(-maxKeep);

  const tmpPath = `${filePath}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  await fsp.writeFile(tmpPath, JSON.stringify(list, null, 2), 'utf8');
  await fsp.rename(tmpPath, filePath);
}

async function handleInquirePost(req, res) {
  const ip = req.socket.remoteAddress || 'unknown';
  if (isRateLimited(ip, 15, 60000)) {
    return sendJson(res, 429, { ok: false, error: 'Too many requests. Please wait a minute or call +91 92732 32425.' });
  }

  let data;
  try {
    data = await readJsonBody(req, 16 * 1024);
  } catch (err) {
    return sendJson(res, err.statusCode || 400, { ok: false, error: err.message });
  }

  const coupleName = String(data.coupleName || '').trim().slice(0, 120);
  const phone = String(data.phone || '').trim().slice(0, 40);
  const weddingDate = String(data.weddingDate || '').trim().slice(0, 20);
  const destination = String(data.destination || '').trim().slice(0, 140);
  const shootType = String(data.shootType || data.guestCount || 'Wedding Shoot').trim().slice(0, 80);
  const collectionTier = String(data.collectionTier || '').trim().slice(0, 80);
  const story = String(data.story || '').trim().slice(0, 1500);
  const packageEstimate = String(data.packageEstimate || '').trim().slice(0, 180);

  const phoneDigits = phone.replace(/\D/g, '');
  if (coupleName.length < 2) {
    return sendJson(res, 400, { ok: false, error: 'Please enter your name or couple names (at least 2 characters).' });
  }
  if (phoneDigits.length < 10) {
    return sendJson(res, 400, { ok: false, error: 'Please enter a valid 10-digit phone or WhatsApp number.' });
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(weddingDate)) {
    return sendJson(res, 400, { ok: false, error: 'Please choose a valid event date.' });
  }
  if (destination.length < 2) {
    return sendJson(res, 400, { ok: false, error: 'Please specify your event venue or city.' });
  }

  const refCode = 'SCP-' + crypto.randomBytes(3).toString('hex').toUpperCase();
  const record = {
    refCode,
    coupleName,
    phone,
    weddingDate,
    destination,
    shootType,
    collectionTier,
    story,
    packageEstimate,
    createdAt: new Date().toISOString()
  };

  try {
    await enqueueWrite(() => appendJsonArrayRecord(INQUIRIES_FILE, record));
    return sendJson(res, 201, { ok: true, refCode, coupleName });
  } catch {
    return sendJson(res, 500, { ok: false, error: 'Unable to save inquiry. Please reach us on +91 92732 32425.' });
  }
}

async function handleEventPost(req, res) {
  const ip = req.socket.remoteAddress || 'unknown';
  if (isRateLimited(`ev:${ip}`, 120, 60000)) {
    return sendJson(res, 429, { ok: false });
  }
  try {
    const data = await readJsonBody(req, 4 * 1024);
    const eventName = String(data.event || '').trim().slice(0, 64);
    if (!eventName) return sendJson(res, 400, { ok: false });
    const detail = data.detail && typeof data.detail === 'object' ? data.detail : {};
    await enqueueWrite(() =>
      appendJsonArrayRecord(EVENTS_FILE, {
        event: eventName,
        detail,
        at: new Date().toISOString()
      }, 5000)
    );
    return sendJson(res, 202, { ok: true });
  } catch {
    return sendJson(res, 400, { ok: false });
  }
}

const server = http.createServer((req, res) => {
  const reqUrl = (req.url || '/').split('?')[0];

  if (req.method === 'GET' && reqUrl === '/api/health') {
    return sendJson(res, 200, { ok: true, service: 'sai-chhaya-circle-experience', port: PORT });
  }
  if (req.method === 'POST' && reqUrl === '/api/inquire') {
    return handleInquirePost(req, res);
  }
  if (req.method === 'POST' && reqUrl === '/api/event') {
    return handleEventPost(req, res);
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('405 Method Not Allowed');
  }

  let decodedPath;
  try {
    decodedPath = decodeURIComponent(reqUrl);
  } catch {
    res.writeHead(400, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('400 Bad Request');
  }

  const relPath = decodedPath === '/' || decodedPath === ''
    ? 'index.html'
    : decodedPath.replace(/^\/+/, '');
  const resolvedPath = path.resolve(PUBLIC_DIR, relPath);

  // Case-insensitive boundary & sensitive-path check for Windows/Unix safety
  const normPublic = process.platform === 'win32' ? PUBLIC_DIR.toLowerCase() : PUBLIC_DIR;
  const normResolved = process.platform === 'win32' ? resolvedPath.toLowerCase() : resolvedPath;
  const normRel = relPath.replace(/\\/g, '/').toLowerCase();

  if (
    !normResolved.startsWith(normPublic + path.sep) ||
    normRel.startsWith('data/') ||
    normRel.startsWith('.') ||
    normRel.includes('/.') ||
    BLOCKED_ROOT_FILES.has(normRel)
  ) {
    res.writeHead(403, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('403 Forbidden');
  }

  const ext = path.extname(resolvedPath).toLowerCase();
  const isRobotsTxt = normRel === 'robots.txt';
  if (!ALLOWED_EXTS.has(ext) && !isRobotsTxt) {
    res.writeHead(403, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('403 Forbidden');
  }

  fs.stat(resolvedPath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('404 Not Found');
    }

    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const isMedia = ext === '.jpg' || ext === '.jpeg' || ext === '.png' || ext === '.webp' || ext === '.svg';
    const cacheControl = isMedia ? 'public, max-age=86400' : 'no-cache';

    const stream = fs.createReadStream(resolvedPath);
    let headersSent = false;

    stream.on('open', () => {
      headersSent = true;
      res.writeHead(200, {
        ...SECURITY_HEADERS,
        'Content-Type': contentType,
        'Cache-Control': cacheControl
      });
      if (req.method === 'HEAD') {
        stream.destroy();
        res.end();
      } else {
        stream.pipe(res);
      }
    });

    stream.on('error', () => {
      if (!headersSent) {
        res.writeHead(500, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('500 Internal Server Error');
      } else {
        res.destroy();
      }
    });
  });
});

server.requestTimeout = 15000;
server.headersTimeout = 10000;

server.on('error', (err) => {
  console.error(`Server failed on port ${PORT}:`, err.message);
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  console.log(`Sai Chhaya 3D Experience running at http://localhost:${PORT} (host ${HOST})`);
});
