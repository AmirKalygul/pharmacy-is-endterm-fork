'use strict';
/*
  MedLife Pharmacy: local server and SQLite database.
  No packages to install. The zip includes its own copy of Node.js (folder 'runtime').
  Data is stored online (Turso) if .env is set, otherwise in data/medlife.db. See db.js.
*/
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { exec } = require('child_process');

const [NMAJ, NMIN] = process.versions.node.split('.').map(Number);
if (NMAJ < 22 || (NMAJ === 22 && NMIN < 13)) {
  console.log(`This app needs Node.js 22.13 or newer (you have ${process.versions.node}).\nUse the start.bat / start.sh files from the zip: they run the Node.js copy that is included in the runtime folder.`);
  process.exit(1);
}
const store = require('./db');
const { all, get, run, tx } = store;

const PORT = +process.env.PORT || 3000;
const HOST = process.env.HOST || '127.0.0.1'; // local PC only. Set HOST=0.0.0.0 to share on your network.
const PAGE = path.join(__dirname, 'public', 'index.html');
const CATS = ['Pain relief', 'Cold & flu', 'Vitamins', 'Digestive', 'Medical equipment', 'Prescription'];
const DEFAULT_PASSWORD = 'medlife12345';

/* ---------- helpers ---------- */
const ymd = d => d.toLocaleDateString('sv-SE');
const dayOff = n => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return ymd(d); };
const hashPw = (pw, salt) => crypto.scryptSync(pw, salt, 32).toString('hex');
const newAccount = (email, name, role, pw) => { const salt = crypto.randomBytes(16).toString('hex'); return { email, name, role, salt, hash: hashPw(pw, salt) }; };
const fail = (status, msg) => { throw { status, msg }; };
const norm = e => String(e || '').trim().toLowerCase();

/* ---------- database (see db.js) ---------- */
const SCHEMA = `
  CREATE TABLE IF NOT EXISTS accounts (
    email TEXT PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS meds (
    id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, cat TEXT NOT NULL,
    price REAL NOT NULL CHECK (price >= 0), qty INTEGER NOT NULL CHECK (qty >= 0),
    min_qty INTEGER NOT NULL CHECK (min_qty >= 0), exp TEXT NOT NULL, rx INTEGER NOT NULL DEFAULT 0);
  CREATE TABLE IF NOT EXISTS carts (
    email TEXT NOT NULL REFERENCES accounts(email) ON DELETE CASCADE,
    med_id INTEGER NOT NULL REFERENCES meds(id) ON DELETE CASCADE,
    qty INTEGER NOT NULL CHECK (qty > 0), PRIMARY KEY (email, med_id));
  CREATE TABLE IF NOT EXISTS sales (
    no INTEGER PRIMARY KEY, date TEXT NOT NULL, total REAL NOT NULL, by_user TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS sale_lines (
    sale_no INTEGER NOT NULL REFERENCES sales(no) ON DELETE CASCADE,
    med_id INTEGER, name TEXT NOT NULL, price REAL NOT NULL, qty INTEGER NOT NULL);
  CREATE INDEX IF NOT EXISTS idx_sales_date ON sales(date);
  CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT);
`;
const q = {
  medCols: 'id, name, cat, price, qty, min_qty AS "min", exp, rx',
};
const toMed = r => r && { ...r, rx: !!r.rx };
const getMed = async id => toMed(await get(`SELECT ${q.medCols} FROM meds WHERE id = ?`, id));
const insAccount = a => run('INSERT INTO accounts (email, name, role, salt, hash) VALUES (?,?,?,?,?)', a.email, a.name, a.role, a.salt, a.hash);
const insMed = async m => Number((await run('INSERT INTO meds (name, cat, price, qty, min_qty, exp, rx) VALUES (?,?,?,?,?,?,?)', m.name, m.cat, m.price, m.qty, m.min, m.exp, m.rx ? 1 : 0)).lastInsertRowid);

async function seed() {
  const M = [['Paracetamol 500 mg', 0, 320, 140, 30, 400, 0], ['Ibuprofen 200 mg', 0, 540, 12, 30, 200, 0], ['Citramon tablets', 0, 280, 60, 20, 300, 0],
    ['Strepsils lozenges', 1, 1450, 45, 15, 500, 0], ['Nasal spray Otrivin', 1, 1890, 8, 10, 45, 0], ['Ascorbic acid 1000 mg', 2, 2300, 70, 20, 600, 0],
    ['Vitamin D3 2000 IU', 2, 3200, 6, 15, 700, 0], ['Omega-3 capsules', 2, 5400, 28, 10, 60, 0], ['Activated charcoal', 3, 250, 90, 25, 800, 0],
    ['Probiotic Linex', 3, 3900, 20, 10, 25, 0], ['Digital thermometer', 4, 4200, 18, 5, 900, 0], ['Blood pressure monitor', 4, 21500, 4, 5, 1500, 0],
    ['Amoxicillin 500 mg', 5, 1850, 35, 15, 350, 1], ['Omeprazole 20 mg', 5, 1200, 22, 15, 15, 1]];
  await tx(async () => {
    for (const [e, n, r] of [['manager@kbtu.kz', 'Manager', 'Manager'], ['staff1@kbtu.kz', 'Aigerim', 'Pharmacist'], ['staff2@kbtu.kz', 'Daniyar', 'Pharmacist'],
     ['staff3@kbtu.kz', 'Madina', 'Pharmacist'], ['staff4@kbtu.kz', 'Timur', 'Pharmacist']]) await insAccount(newAccount(e, n, r, DEFAULT_PASSWORD));
    for (const a of M) await insMed({ name: a[0], cat: CATS[a[1]], price: a[2], qty: a[3], min: a[4], exp: dayOff(a[5]), rx: !!a[6] });
    for (let i = 29; i >= 1; i--) {
      const date = dayOff(-i), dow = new Date(date + 'T00:00:00').getDay();
      await run('INSERT INTO sales (no, date, total, by_user) VALUES (?,?,?,?)', 1000 + (30 - i), date, 180000 + ((i * 7919) % 9) * 21000 + (dow % 6 === 0 ? -40000 : 0), 'history');
    }
  });
}
async function init() {
  for (const sql of SCHEMA.split(';').map(x => x.trim()).filter(Boolean)) await store.exec(sql);
  if (!await get('SELECT 1 AS x FROM accounts LIMIT 1')) {
    if (await store.copyLocal()) console.log('Copied the data from data/medlife.db to the online database.');
    else { await seed(); console.log('Created a new database: ' + store.where); }
  }
}

/* ---------- sales history for the dashboard and the AI forecast ----------
   On the first start the file medlife_pharmacy_powerbi.csv (240 sales, 429 items) is loaded into the
   tables sales and sale_lines. Dates are shifted so that the history ends yesterday, which keeps
   "last 30 days" and the forecast meaningful on any day. It runs once (flag in table meta).
   The old random daily totals (by_user = 'history') are removed: they have no items. */
const HISTORY_CSV = path.join(__dirname, 'medlife_pharmacy_powerbi.csv');
const STAFF_BY_NAME = { Aigerim: 'staff1@kbtu.kz', Daniyar: 'staff2@kbtu.kz', Madina: 'staff3@kbtu.kz', Timur: 'staff4@kbtu.kz' };
const dayDiff = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5);
const addDays = (s, n) => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return ymd(d); };
function parseCsv(text) {
  const rows = []; let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += c; }
    else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); cell = ''; if (row.length > 1) rows.push(row); row = []; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); if (row.length > 1) rows.push(row); }
  const head = rows.shift().map(h => h.replace(/^﻿/, ''));
  return rows.map(r => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}
async function insertMany(table, cols, rows) { // few big requests instead of hundreds of small ones (matters for the online database)
  for (let i = 0; i < rows.length; i += 100) {
    const part = rows.slice(i, i + 100);
    await run(`INSERT INTO ${table} (${cols.join(',')}) VALUES ${part.map(() => '(' + cols.map(() => '?').join(',') + ')').join(',')}`, ...part.flat());
  }
}
async function importHistory() {
  if (await get("SELECT 1 AS x FROM meta WHERE k = 'history_v1'") || !fs.existsSync(HISTORY_CSV)) return;
  const rows = parseCsv(fs.readFileSync(HISTORY_CSV, 'utf8'));
  if (!rows.length) return;
  const shift = dayDiff(rows.reduce((m, r) => r.order_date > m ? r.order_date : m, ''), dayOff(-1));
  const medId = Object.fromEntries((await all('SELECT id, name FROM meds')).map(m => [m.name, m.id]));
  const bySale = new Map();
  for (const r of rows) { if (!bySale.has(r.sale_id)) bySale.set(r.sale_id, []); bySale.get(r.sale_id).push(r); }
  await tx(async () => {
    await run("DELETE FROM sales WHERE by_user = 'history'");
    const base = (await get('SELECT MAX(COALESCE(MAX(no), 0), 1040) AS n FROM sales')).n;
    const sales = [], lines = [];
    for (const [saleId, items] of [...bySale].sort((a, b) => a[0] - b[0])) {
      const f = items[0], ok = items.filter(l => medId[l.medicine_name]);
      if (!ok.length) continue;
      const no = base + Number(saleId);
      sales.push([no, addDays(f.order_date, shift), ok.reduce((t, l) => t + Number(l.line_revenue), 0), STAFF_BY_NAME[f.employee_name] || 'staff1@kbtu.kz']);
      ok.forEach(l => lines.push([no, medId[l.medicine_name], l.medicine_name, Number(l.unit_price), Number(l.quantity)]));
    }
    await insertMany('sales', ['no', 'date', 'total', 'by_user'], sales);
    await insertMany('sale_lines', ['sale_no', 'med_id', 'name', 'price', 'qty'], lines);
    await run("INSERT INTO meta (k, v) VALUES ('history_v1', ?)", new Date().toISOString());
    console.log(`Loaded sales history: ${sales.length} sales, ${lines.length} items (dates shifted by ${shift} days).`);
  });
}

/* ---------- AI: demand forecast ----------
   Method: simple exponential smoothing of weekly units sold per medicine (last 26 weeks, alpha 0.1).
   From the forecast we get days of stock left and a reorder suggestion. The model is checked against
   the data it has not seen (rolling backtest) and compared with a naive "same as the last 2 weeks" guess. */
const FC = { WEEKS: 26, ALPHA: 0.1, LEAD_DAYS: 7, HORIZON_DAYS: 14 };
const sum = a => a.reduce((x, y) => x + y, 0);
async function weeklyUnits() {
  const start = dayOff(-(FC.WEEKS * 7 - 1)), out = {};
  for (const r of await all(`SELECT sl.med_id AS id, s.date AS date, SUM(sl.qty) AS n FROM sale_lines sl JOIN sales s ON s.no = sl.sale_no
                             WHERE sl.med_id IS NOT NULL AND s.date >= ? GROUP BY sl.med_id, s.date`, start)) {
    const w = Math.floor(dayDiff(start, r.date) / 7);
    if (w >= 0 && w < FC.WEEKS) (out[r.id] = out[r.id] || Array(FC.WEEKS).fill(0))[w] += r.n;
  }
  return out;
}
function smooth(series) { // expected units per week
  let level = sum(series.slice(0, 3)) / 3;
  for (const x of series) level = FC.ALPHA * x + (1 - FC.ALPHA) * level;
  return level;
}
function backtest(history) { // train on the first k weeks, predict the next 2 weeks, compare with what happened
  let err = 0, errNaive = 0, actual = 0, errTotal = 0, cases = 0;
  for (const k of [14, 18, 22]) {
    let predAll = 0, realAll = 0;
    for (const s of Object.values(history)) {
      const real = sum(s.slice(k, k + 2)), pred = smooth(s.slice(0, k)) * 2;
      err += Math.abs(pred - real); errNaive += Math.abs(sum(s.slice(k - 2, k)) - real);
      actual += real; predAll += pred; realAll += real; cases++;
    }
    errTotal += Math.abs(predAll - realAll);
  }
  const r = x => actual ? Math.round(x / actual * 100) : null;
  return { itemError: r(err), naiveItemError: r(errNaive), totalError: r(errTotal), cases, weeks: 2 }; // errors in % (WAPE)
}
async function forecast() {
  const hist = await weeklyUnits(), items = [];
  for (const m of (await all(`SELECT ${q.medCols} FROM meds ORDER BY id`)).map(toMed)) {
    const h = hist[m.id] || Array(FC.WEEKS).fill(0), perWeek = smooth(h), perDay = perWeek / 7;
    const cover = perDay > 0 ? m.qty / perDay : null;
    const action = m.qty <= m.min || (cover !== null && cover <= FC.LEAD_DAYS) ? 'Reorder now' : cover !== null && cover <= 14 ? 'Reorder soon' : 'OK';
    const order = Math.max(0, Math.ceil(perDay * (FC.LEAD_DAYS + FC.HORIZON_DAYS) + m.min - m.qty));
    items.push({ id: m.id, name: m.name, cat: m.cat, qty: m.qty, min: m.min, history: h, perWeek: +perWeek.toFixed(2),
      perDay: +perDay.toFixed(2), next14: +(perDay * FC.HORIZON_DAYS).toFixed(1), coverDays: cover === null ? null : Math.round(cover),
      action, order: action === 'OK' ? 0 : order });
  }
  const rank = { 'Reorder now': 0, 'Reorder soon': 1, OK: 2 };
  items.sort((a, b) => rank[a.action] - rank[b.action] || (a.coverDays ?? 1e9) - (b.coverDays ?? 1e9));
  return { items, accuracy: backtest(hist), model: { method: 'Exponential smoothing of weekly sales', alpha: FC.ALPHA, weeks: FC.WEEKS, leadDays: FC.LEAD_DAYS, horizonDays: FC.HORIZON_DAYS } };
}

/* ---------- BI: manager dashboard (all numbers come from the live database) ---------- */
async function dashboard() {
  const revenue = async (a, b) => (await get('SELECT COALESCE(SUM(total), 0) AS v FROM sales WHERE date BETWEEN ? AND ?', a, b)).v;
  const rev30 = await revenue(dayOff(-29), dayOff(0)), revPrev = await revenue(dayOff(-59), dayOff(-30));
  const fc = await forecast(), now = fc.items.filter(i => i.action === 'Reorder now').length, soon = fc.items.filter(i => i.action === 'Reorder soon').length;
  const risky = (await all(`SELECT ${q.medCols} FROM meds WHERE exp <= ? ORDER BY exp`, dayOff(90))).map(toMed);
  const today = await get('SELECT COUNT(*) AS n, COALESCE(SUM(total), 0) AS v FROM sales WHERE date = ?', dayOff(0));
  const before = await get('SELECT COUNT(*) AS n FROM sales WHERE date BETWEEN ? AND ?', dayOff(-29), dayOff(-1));
  const byDay = Object.fromEntries((await all('SELECT date, SUM(total) AS total FROM sales WHERE date >= ? GROUP BY date', dayOff(-29))).map(r => [r.date, r.total]));
  return {
    revenue: { last30: rev30, prev30: revPrev, changePct: revPrev ? Math.round((rev30 - revPrev) / revPrev * 100) : null },
    reorder: { now, soon, names: fc.items.filter(i => i.action === 'Reorder now').slice(0, 4).map(i => i.name) },
    expiring: { count: risky.length, value: Math.round(sum(risky.map(m => m.price * m.qty))), expired: risky.filter(m => m.exp <= dayOff(0)).length, names: risky.slice(0, 3).map(m => m.name) },
    today: { sales: today.n, revenue: today.v, typicalSales: +(before.n / 29).toFixed(1) },
    daily: Array.from({ length: 30 }, (_, i) => { const d = dayOff(i - 29); return { date: d, total: byDay[d] || 0 }; }),
    top: await all(`SELECT sl.name, SUM(sl.qty) AS units, SUM(sl.qty * sl.price) AS revenue FROM sale_lines sl JOIN sales s ON s.no = sl.sale_no
                    WHERE s.date >= ? GROUP BY sl.name ORDER BY revenue DESC LIMIT 5`, dayOff(-29)),
    asOf: new Date().toISOString()
  };
}

/* ---------- command line: node server.js setpw <email> <new password> ---------- */
async function setpw(email, pw) {
  const a = await get('SELECT * FROM accounts WHERE email = ?', norm(email));
  if (!a || !pw) { console.log('Usage: node server.js setpw <email> <new password>'); process.exit(1); }
  const n = newAccount(a.email, a.name, a.role, pw);
  await run('UPDATE accounts SET salt = ?, hash = ? WHERE email = ?', n.salt, n.hash, a.email);
  console.log('Password updated for ' + a.email);
}

/* ---------- sessions and login protection ---------- */
const sessions = new Map(), tries = new Map(), SESSION_MS = 8 * 3600e3;
async function auth(req, need) {
  const t = (req.headers.authorization || '').replace(/^Bearer /, ''), s = sessions.get(t);
  if (!s || s.exp < Date.now()) fail(401, 'Your session has expired. Log in again.');
  const u = await get('SELECT * FROM accounts WHERE email = ?', s.email);
  if (!u) fail(401, 'Account not found.');
  if (need === 'staff' && !['Manager', 'Pharmacist'].includes(u.role)) fail(403, 'Staff access only.');
  if (need === 'Manager' && u.role !== 'Manager') fail(403, 'Only managers can do this.');
  return u;
}
const pub = u => ({ email: u.email, name: u.name, role: u.role });

/* ---------- validation ---------- */
function cleanMed(o) {
  const name = String(o.name || '').trim();
  if (!name || name.length > 100) fail(400, 'Enter a medicine name (up to 100 characters).');
  if (!CATS.includes(o.cat)) fail(400, 'Choose a category.');
  const price = Number(o.price), qty = Number(o.qty), min = Number(o.min);
  if (![price, qty, min].every(Number.isFinite) || price < 0 || qty < 0 || min < 0 || !Number.isInteger(qty) || !Number.isInteger(min))
    fail(400, 'Price, quantity and minimum stock must be whole, non-negative numbers.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(o.exp)) fail(400, 'Enter a valid expiry date.');
  return { name, cat: o.cat, price, qty, min, exp: o.exp, rx: !!o.rx };
}

/* ---------- API ---------- */
async function api(req, parts, b) {
  const m = req.method, r = parts[0];
  if (r === 'login' && m === 'POST') {
    const email = norm(b.email), t = tries.get(email) || { n: 0, until: 0 };
    if (t.until > Date.now()) fail(429, 'Too many attempts. Wait a minute and try again.');
    const a = await get('SELECT * FROM accounts WHERE email = ?', email);
    let ok = false;
    if (a && typeof b.password === 'string') {
      const h = Buffer.from(hashPw(b.password, a.salt), 'hex'), s = Buffer.from(a.hash, 'hex');
      ok = h.length === s.length && crypto.timingSafeEqual(h, s);
    }
    if (!ok) { t.n++; if (t.n >= 5) { t.until = Date.now() + 60e3; t.n = 0; } tries.set(email, t); fail(401, 'Email or password is incorrect. Check both and try again.'); }
    tries.delete(email);
    const token = crypto.randomBytes(24).toString('hex');
    sessions.set(token, { email, exp: Date.now() + SESSION_MS });
    return { token, user: pub(a) };
  }
  if (r === 'logout' && m === 'POST') { sessions.delete((req.headers.authorization || '').replace(/^Bearer /, '')); return { ok: true }; }
  if (r === 'me' && m === 'GET') return { user: pub(await auth(req)) };

  if (r === 'dashboard' && m === 'GET') { await auth(req, 'Manager'); return dashboard(); }
  if (r === 'forecast' && m === 'GET') { await auth(req, 'staff'); return forecast(); }

  if (r === 'meds') {
    if (m === 'GET' && parts.length === 1) return (await all(`SELECT ${q.medCols} FROM meds ORDER BY id`)).map(toMed);
    if (m === 'POST' && parts.length === 1) { await auth(req, 'staff'); return getMed(await insMed(cleanMed(b))); }
    const med = parts.length >= 2 ? await getMed(+parts[1]) : null;
    if (parts.length >= 2 && !med) fail(404, 'Medicine not found.');
    if (m === 'PUT' && parts.length === 2) {
      await auth(req, 'staff'); const o = cleanMed(b);
      await run('UPDATE meds SET name=?, cat=?, price=?, qty=?, min_qty=?, exp=?, rx=? WHERE id=?', o.name, o.cat, o.price, o.qty, o.min, o.exp, o.rx ? 1 : 0, med.id);
      return getMed(med.id);
    }
    if (m === 'DELETE' && parts.length === 2) { await auth(req, 'Manager'); await run('DELETE FROM meds WHERE id = ?', med.id); return { ok: true }; }
    if (m === 'POST' && parts[2] === 'restock') {
      await auth(req, 'staff'); const n = Number(b.amount);
      if (!Number.isInteger(n) || n < 1 || n > 10000) fail(400, 'Enter a delivery amount between 1 and 10000.');
      await run('UPDATE meds SET qty = qty + ? WHERE id = ?', n, med.id); return getMed(med.id);
    }
  }

  if (r === 'sales') {
    if (m === 'GET' && parts[1] === 'daily') {
      const u = await auth(req, 'staff');
      return u.role === 'Manager'
        ? all('SELECT date, SUM(total) AS total FROM sales GROUP BY date ORDER BY date')
        : all('SELECT date, SUM(total) AS total FROM sales WHERE date = ? GROUP BY date', dayOff(0));
    }
    if (m === 'POST' && parts.length === 1) {
      const u = await auth(req, 'staff'), lines = Array.isArray(b.lines) ? b.lines : [];
      if (!lines.length || lines.length > 50) fail(400, 'Add at least one item to the sale.');
      const need = {};
      for (const l of lines) {
        const id = +l.id, n = +l.n;
        if (!Number.isInteger(id) || !Number.isInteger(n) || n < 1 || n > 1000) fail(400, 'Invalid sale line.');
        need[id] = (need[id] || 0) + n;
      }
      // One transaction: stock is checked and reduced, and the sale is recorded, or nothing changes.
      return tx(async () => {
        let total = 0; const rl = [];
        for (const id of Object.keys(need)) {
          const med = await getMed(+id);
          if (!med) fail(404, 'A medicine in this sale no longer exists.');
          if (med.exp <= dayOff(0)) fail(409, med.name + ' is expired and cannot be sold.');
          if ((await run('UPDATE meds SET qty = qty - ? WHERE id = ? AND qty >= ?', need[id], med.id, need[id])).changes === 0)
            fail(409, 'Only ' + med.qty + ' units of ' + med.name + ' left.');
          total += med.price * need[id]; rl.push({ id: med.id, name: med.name, price: med.price, n: need[id] });
        }
        const no = (await get('SELECT MAX(COALESCE(MAX(no), 0), 1040) + 1 AS n FROM sales')).n, date = dayOff(0);
        await run('INSERT INTO sales (no, date, total, by_user) VALUES (?,?,?,?)', no, date, total, u.email);
        for (const l of rl) await run('INSERT INTO sale_lines VALUES (?,?,?,?,?)', no, l.id, l.name, l.price, l.n);
        return { no, date, total, by: u.name, lines: rl };
      });
    }
  }

  if (r === 'cart') {
    const u = await auth(req), read = async () => Object.fromEntries((await all('SELECT med_id, qty FROM carts WHERE email = ?', u.email)).map(x => [x.med_id, x.qty]));
    if (m === 'GET') return { items: await read() };
    if (m === 'PUT') {
      await tx(async () => {
        await run('DELETE FROM carts WHERE email = ?', u.email);
        for (const [k, v] of Object.entries(b.items || {})) {
          const n = Math.floor(Number(v));
          if (n >= 1 && await get('SELECT 1 AS x FROM meds WHERE id = ?', +k)) await run('INSERT INTO carts VALUES (?,?,?)', u.email, +k, Math.min(n, 99));
        }
      });
      return { items: await read() };
    }
  }
  fail(404, 'Not found.');
}

/* ---------- HTTP server ---------- */
function readBody(req) {
  return new Promise((res, rej) => {
    let s = '';
    req.on('data', c => { s += c; if (s.length > 1e5) { rej({ status: 413, msg: 'Request too large.' }); req.destroy(); } });
    req.on('end', () => { try { res(s ? JSON.parse(s) : {}); } catch (e) { rej({ status: 400, msg: 'Invalid JSON.' }); } });
  });
}
const send = (res, status, data, type) => {
  res.writeHead(status, { 'Content-Type': type || 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(type ? data : JSON.stringify(data));
};
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname.startsWith('/api/')) {
      const b = ['POST', 'PUT'].includes(req.method) ? await readBody(req) : {};
      return send(res, 200, await api(req, url.pathname.slice(5).split('/').filter(Boolean), b));
    }
    if (url.pathname === '/' || url.pathname === '/index.html') return send(res, 200, fs.readFileSync(PAGE), 'text/html; charset=utf-8');
    send(res, 404, { error: 'Not found.' });
  } catch (e) {
    if (e && e.status) send(res, e.status, { error: e.msg });
    else { console.error(e); send(res, 500, { error: 'Server error.' }); }
  }
}).on('error', e => {
  console.log(e.code === 'EADDRINUSE' ? `Port ${PORT} is already in use. Close the other program or start with a different port, for example: PORT=3001 node server.js` : e.message);
  process.exit(1);
});
const listen = () => server.listen(PORT, HOST, () => {
  const link = `http://localhost:${PORT}`;
  console.log(store.online ? 'Database: online (Turso) ' + store.where : 'Database: local file ' + store.where);
  console.log(`MedLife Pharmacy is running at ${link}\nPress Ctrl+C to stop.`);
  if (!process.env.NO_OPEN) exec((process.platform === 'win32' ? 'start ""' : process.platform === 'darwin' ? 'open' : 'xdg-open') + ' ' + link, () => {});
});

(async () => {
  await init();
  await importHistory();
  if (process.argv[2] === 'setpw') return setpw(process.argv[3], process.argv[4]);
  listen();
})().catch(e => { console.error('Could not open the database: ' + e.message); process.exit(1); });
