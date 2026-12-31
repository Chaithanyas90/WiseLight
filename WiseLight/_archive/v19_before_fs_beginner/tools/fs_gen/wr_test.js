// WiseLight browser test harness (headless Chromium, offline).
// Serves the WiseLight folder at http://wl.test/<path>, TypeScript from local node_modules,
// and recorded fixtures for JSONPlaceholder + Open-Meteo (the sandbox has no internet).
// Needs NODE_PATH with puppeteer-core, @sparticuz/chromium, typescript (see tools/fs_gen/README in handoff).
const fs = require('fs'), path = require('path');
const puppeteer = require('puppeteer-core');
const chromium = require('@sparticuz/chromium');
const ROOT = process.env.WL_ROOT || '/Workspace/Users/chaithanya.s@aon.com/Shared/POC/WiseLight';
const TSLIB = process.env.TSLIB || '/tmp/wlt/node_modules/typescript/lib/';
const MIME = { html: 'text/html', js: 'application/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', ts: 'text/plain', png: 'image/png' };
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS' };

// ---------- JSONPlaceholder fixture (users exact; posts/todos/comments shaped like the real API)
const U = [['Leanne Graham','Bret','Sincere@april.biz','Gwenborough','Romaguera-Crona'],['Ervin Howell','Antonette','Shanna@melissa.tv','Wisokyburgh','Deckow-Crist'],
 ['Clementine Bauch','Samantha','Nathan@yesenia.net','McKenziehaven','Romaguera-Jacobson'],['Patricia Lebsack','Karianne','Julianne.OConner@kory.org','South Elvis','Robel-Corkery'],
 ['Chelsey Dietrich','Kamren','Lucio_Hettinger@annie.ca','Roscoeview','Keebler LLC'],['Mrs. Dennis Schulist','Leopoldo_Corkery','Karley_Dach@jasper.info','South Christy','Considine-Lockman'],
 ['Kurtis Weissnat','Elwyn.Skiles','Telly.Hoeger@billy.biz','Howemouth','Johns Group'],['Nicholas Runolfsdottir V','Maxime_Nienow','Sherwood@rosamond.me','Aliyaview','Abernathy Group'],
 ['Glenna Reichert','Delphine','Chaim_McDermott@dana.io','Bartholomebury','Yost and Sons'],['Clementina DuBuque','Moriah.Stanton','Rey.Padberg@karina.biz','Lebsackbury','Hoeger LLC']];
const users = U.map((u, i) => ({ id: i + 1, name: u[0], username: u[1], email: u[2], address: { street: 'Main St', suite: 'Apt. ' + (100 + i), city: u[3], zipcode: '00000', geo: { lat: '0', lng: '0' } }, phone: '1-770-736-8031', website: 'example.org', company: { name: u[4], catchPhrase: 'Multi-layered client-server neural-net', bs: 'harness real-time e-markets' } }));
const posts = Array.from({ length: 100 }, (_, i) => ({ userId: Math.floor(i / 10) + 1, id: i + 1, title: i === 0 ? 'sunt aut facere repellat provident occaecati excepturi optio reprehenderit' : 'post title ' + (i + 1), body: 'quia et suscipit\nsuscipit recusandae consequuntur expedita et cum' }));
const todos = Array.from({ length: 200 }, (_, i) => ({ userId: Math.floor(i / 20) + 1, id: i + 1, title: i === 0 ? 'delectus aut autem' : 'todo ' + (i + 1), completed: i === 0 ? false : (i * 7) % 3 === 0 }));
const comments = Array.from({ length: 500 }, (_, i) => ({ postId: Math.floor(i / 5) + 1, id: i + 1, name: 'comment ' + (i + 1), email: 'Eliseo@gardner.biz', body: 'laudantium enim quasi est quidem magnam voluptate' }));
const DATA = { users, posts, todos, comments };
function jp(method, u, body) {
  const parts = u.pathname.split('/').filter(Boolean);
  const [col, id, sub] = parts;
  if (!DATA[col]) return [404, {}];
  let list = DATA[col];
  if (method === 'POST' && !id) { let b = {}; try { b = JSON.parse(body || '{}'); } catch (e) {} return [201, Object.assign({}, b, { id: list.length + 1 })]; }
  if (id) {
    const item = list.find(x => x.id === Number(id));
    if (!item) return [404, {}];
    if (sub) { const fk = col.slice(0, -1) + 'Id'; return DATA[sub] ? [200, DATA[sub].filter(x => x[fk] === item.id)] : [404, {}]; }
    if (method === 'DELETE') return [200, {}];
    if (method === 'PUT' || method === 'PATCH') { let b = {}; try { b = JSON.parse(body || '{}'); } catch (e) {} return [200, Object.assign(method === 'PATCH' ? Object.assign({}, item) : {}, b, { id: item.id })]; }
    return [200, item];
  }
  for (const [k, v] of u.searchParams) if (!k.startsWith('_')) list = list.filter(x => String(x[k]) === v);
  const lim = u.searchParams.get('_limit'); if (lim) list = list.slice(0, Number(lim));
  return [200, list];
}
// ---------- Open-Meteo fixture
const CITIES = { london: ['London', 51.50853, -0.12574, 'United Kingdom'], paris: ['Paris', 48.85341, 2.3488, 'France'], tokyo: ['Tokyo', 35.6895, 139.69171, 'Japan'], berlin: ['Berlin', 52.52437, 13.41053, 'Germany'], 'new york': ['New York', 40.71427, -74.00597, 'United States'], mumbai: ['Mumbai', 19.07283, 72.88261, 'India'], bengaluru: ['Bengaluru', 12.97194, 77.59369, 'India'], sydney: ['Sydney', -33.86785, 151.20732, 'Australia'] };
const UNITS = { temperature_2m: '\u00b0C', apparent_temperature: '\u00b0C', temperature_2m_max: '\u00b0C', temperature_2m_min: '\u00b0C', wind_speed_10m: 'km/h', wind_speed_10m_max: 'km/h', relative_humidity_2m: '%', precipitation: 'mm', precipitation_sum: 'mm', precipitation_probability_max: '%', weather_code: 'wmo code', is_day: '' };
function meteo(u) {
  if (u.hostname.startsWith('geocoding')) {
    const c = CITIES[(u.searchParams.get('name') || '').toLowerCase().trim()];
    return [200, c ? { results: [{ id: 1, name: c[0], latitude: c[1], longitude: c[2], country: c[3], timezone: 'UTC' }], generationtime_ms: 0.4 } : { generationtime_ms: 0.4 }];
  }
  const lat = Number(u.searchParams.get('latitude')), lon = Number(u.searchParams.get('longitude'));
  if (!u.searchParams.has('latitude') || isNaN(lat) || Math.abs(lat) > 90) return [400, { error: true, reason: 'Latitude must be in range of -90 to 90\u00b0. Given: ' + u.searchParams.get('latitude') + '.' }];
  if (isNaN(lon) || Math.abs(lon) > 180) return [400, { error: true, reason: 'Longitude must be in range of -180 to 180\u00b0. Given: ' + u.searchParams.get('longitude') + '.' }];
  const out = { latitude: lat, longitude: lon, generationtime_ms: 0.05, utc_offset_seconds: 0, timezone: 'GMT', timezone_abbreviation: 'GMT', elevation: 23 };
  const val = (k, i) => k.includes('temperature') ? 7.3 + (i % 5) : k.includes('wind') ? 12.4 + (i % 3) : k.includes('humidity') ? 81 : k.includes('code') ? 3 : k === 'is_day' ? 1 : 0.2;
  for (const g of ['current', 'hourly', 'daily']) {
    const vars = (u.searchParams.get(g) || '').split(',').filter(Boolean); if (!vars.length) continue;
    const n = g === 'current' ? 1 : g === 'hourly' ? 24 : Number(u.searchParams.get('forecast_days') || 7);
    const units = { time: 'iso8601' }; vars.forEach(v => units[v] = UNITS[v] || '');
    const times = Array.from({ length: n }, (_, i) => g === 'daily' ? `2026-12-${String(29 + i > 31 ? 29 + i - 31 : 29 + i).padStart(2, '0')}` : `2026-12-29T${String(i).padStart(2, '0')}:00`);
    if (g === 'current') { const o = { time: '2026-12-29T10:00', interval: 900 }; vars.forEach(v => o[v] = val(v, 0)); out.current_units = Object.assign({ interval: 'seconds' }, units); out.current = o; }
    else { const o = { time: times }; vars.forEach(v => o[v] = times.map((_, i) => val(v, i))); out[g + '_units'] = units; out[g] = o; }
  }
  return [200, out];
}

async function launch() {
  return puppeteer.launch({ executablePath: await chromium.executablePath(), args: chromium.args.concat(['--no-sandbox']), headless: true });
}
async function page(browser, opts = {}) {
  const p = await browser.newPage();
  p.errors = []; p.consoleMsgs = [];
  p.on('pageerror', e => p.errors.push(String(e && e.message || e)));
  p.on('console', m => { if (m.type() === 'error') p.consoleMsgs.push(m.text()); });
  await p.setRequestInterception(true);
  p.on('request', async req => {
    const url = req.url(), method = req.method();
    try {
      const u = new URL(url);
      if (method === 'OPTIONS') return req.respond({ status: 204, headers: CORS, body: '' });
      if (u.hostname === 'wl.test') {
        let rel = decodeURIComponent(u.pathname).replace(/^\/+/, '');
        const f = path.join(ROOT, rel);
        if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return req.respond({ status: 404, body: 'nf' });
        let body = fs.readFileSync(f);
        if (opts.csp && rel.endsWith('.html')) body = Buffer.from(body.toString().replace('<head>', `<head><meta http-equiv="Content-Security-Policy" content="script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; worker-src 'self' blob:">`));
        return req.respond({ status: 200, headers: { 'Content-Type': MIME[rel.split('.').pop()] || 'application/octet-stream' }, body });
      }
      if (/typescript/.test(url) && /\.(js|d\.ts)$/.test(u.pathname)) {
        const f = path.join(TSLIB, path.basename(u.pathname));
        if (fs.existsSync(f)) return req.respond({ status: 200, headers: Object.assign({ 'Content-Type': 'application/javascript' }, CORS), body: fs.readFileSync(f) });
      }
      if (u.hostname === 'jsonplaceholder.typicode.com' || u.hostname.endsWith('open-meteo.com')) {
        const [st, js] = u.hostname.endsWith('open-meteo.com') ? meteo(u) : jp(method, u, req.postData());
        return req.respond({ status: st, headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, CORS), body: JSON.stringify(js) });
      }
      if (/\.css(\?|$)/.test(url)) return req.respond({ status: 200, headers: Object.assign({ 'Content-Type': 'text/css' }, CORS), body: '' });
      return req.abort('internetdisconnected');
    } catch (e) { try { req.abort(); } catch (e2) {} }
  });
  return p;
}
module.exports = { launch, page, ROOT };
