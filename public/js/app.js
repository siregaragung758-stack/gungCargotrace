'use strict';

/* =====================================================================
   CargoTrace SPA — vanilla JS + Fetch, Leaflet, Chart.js
   ===================================================================== */

const API = '/api';
const LS_TOKEN = 'ct_token';
const LS_USER = 'ct_user';

const STATUS_ORDER = ['CREATED', 'BOOKED', 'PICKED_UP', 'IN_TRANSIT', 'DELIVERED'];
const STATUS_LABELS = {
  CREATED: 'Created', BOOKED: 'Booked', PICKED_UP: 'Picked Up',
  IN_TRANSIT: 'In Transit', DELIVERED: 'Delivered',
};
const STATUS_COLORS = {
  CREATED: '#8ba0bf', BOOKED: '#5aa9ff', PICKED_UP: '#9b8cff',
  IN_TRANSIT: '#28b2be', DELIVERED: '#39d98a',
};
const SEV_COLORS = { ON_TIME: '#39d98a', LOW: '#f6c453', MEDIUM: '#ffb066', HIGH: '#ff6b6b', CRITICAL: '#ff2d55' };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DARK_TILES = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}';
const TILE_ATTR = 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ';

let META = null;
let LOOKUPS = null;
let viewEl = null;
let CHARTS = [];
let MAPS = [];

const ICONS = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  map: '<polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21 3 6"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/>',
  package: '<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><line x1="12" y1="13" x2="12" y2="21"/>',
  alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  truck: '<rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>',
  pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
  search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
  trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
  chevronR: '<polyline points="9 18 15 12 9 6"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  wind: '<path d="M9.59 4.59A2 2 0 1 1 11 8H2"/><path d="M12.59 19.41A2 2 0 1 0 14 16H2"/><path d="M17.73 7.73A2.5 2.5 0 1 1 19.5 12H2"/>',
  globe: '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
  send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
  building: '<rect x="4" y="2" width="16" height="20" rx="2"/><line x1="9" y1="22" x2="9" y2="22"/><line x1="15" y1="22" x2="15" y2="22"/><path d="M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01"/>',
  activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
  info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
};

function icon(name, size) {
  const s = size ? ` style="width:${size}px;height:${size}px"` : '';
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"${s}>${ICONS[name] || ''}</svg>`;
}

/* ------------------------------ utils ------------------------------ */

const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => Array.from(el.querySelectorAll(sel));

function esc(value) {
  return String(value === null || value === undefined ? '' : value).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function pad(n) { return String(n).padStart(2, '0'); }

function fmtDate(v) {
  if (!v) return '—';
  const d = new Date(v);
  if (isNaN(d.getTime())) return '—';
  return `${pad(d.getDate())} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

function fmtDateTime(v) {
  if (!v) return '—';
  const d = new Date(v);
  if (isNaN(d.getTime())) return '—';
  return `${pad(d.getDate())} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function rel(v) {
  if (!v) return '';
  const d = new Date(v);
  if (isNaN(d.getTime())) return '';
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return fmtDate(v);
}

function num(v, dec = 0) {
  if (v === null || v === undefined || v === '') return '—';
  return new Intl.NumberFormat('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }).format(v);
}

function fmtHours(h) {
  if (h === null || h === undefined) return '—';
  return `${Math.round(h * 10) / 10}h`;
}

function toLocalInput(v) {
  if (!v) return '';
  const d = new Date(v);
  if (isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function human(s) {
  return String(s || '').toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function statusLabel(s) { return STATUS_LABELS[s] || human(s); }

function statusBadge(s) {
  if (!s) return '<span class="badge badge-muted">—</span>';
  return `<span class="badge badge-${String(s).toLowerCase()}"><span class="bdot"></span>${esc(statusLabel(s))}</span>`;
}

function severityBadge(sev) {
  let cls = String(sev || '').toLowerCase();
  if (cls === 'on_time') cls = 'ontime';
  return `<span class="badge badge-${cls}"><span class="bdot"></span>${esc(human(sev))}</span>`;
}

function exceptionStatusBadge(st) {
  const cls = String(st || '').toLowerCase();
  return `<span class="badge badge-${cls}">${esc(human(st))}</span>`;
}

function delayBadge(s) {
  if (!s) return '<span class="badge badge-muted">—</span>';
  if (!s.is_delayed) return '<span class="badge badge-ontime"><span class="bdot"></span>On time</span>';
  const sev = String(s.delay_severity || 'LOW').toLowerCase();
  const label = s.delay_hours !== null && s.delay_hours !== undefined ? `+${fmtHours(s.delay_hours)}` : 'Delayed';
  return `<span class="badge badge-${sev}"><span class="bdot"></span>${label}</span>`;
}

function exTypeLabel(t) {
  return (META && META.exception_types && META.exception_types[t]) || human(t);
}

function errMsg(e) {
  if (e && e.data) {
    if (e.data.errors) {
      const k = Object.keys(e.data.errors)[0];
      return e.data.errors[k][0];
    }
    if (e.data.message) return e.data.message;
  }
  return (e && e.message) || 'Something went wrong.';
}

function toHash(path, query) {
  const qs = new URLSearchParams();
  Object.entries(query || {}).forEach(([k, v]) => {
    if (v !== '' && v !== null && v !== undefined) qs.append(k, v);
  });
  const s = qs.toString();
  return `#${path}${s ? '?' + s : ''}`;
}

function parseHash() {
  const raw = (location.hash || '').replace(/^#/, '');
  if (!raw) return { path: '/dashboard', params: new URLSearchParams() };
  const idx = raw.indexOf('?');
  const path = idx === -1 ? raw : raw.slice(0, idx);
  const qs = idx === -1 ? '' : raw.slice(idx + 1);
  return { path: path || '/dashboard', params: new URLSearchParams(qs) };
}

/* --------------------------- auth + api --------------------------- */

function getToken() { return localStorage.getItem(LS_TOKEN); }

function getUser() {
  try { return JSON.parse(localStorage.getItem(LS_USER)); } catch (e) { return null; }
}

function setAuth(token, user) {
  localStorage.setItem(LS_TOKEN, token);
  localStorage.setItem(LS_USER, JSON.stringify(user));
}

function clearAuth() {
  localStorage.removeItem(LS_TOKEN);
  localStorage.removeItem(LS_USER);
}

function isAdmin() { const u = getUser(); return !!u && u.role === 'admin'; }
function isStaff() { const u = getUser(); return !!u && (u.role === 'admin' || u.role === 'operator'); }

async function api(path, opts = {}) {
  const method = opts.method || 'GET';
  let url = API + path;
  if (opts.query) {
    const qs = new URLSearchParams();
    Object.entries(opts.query).forEach(([k, v]) => {
      if (v !== '' && v !== null && v !== undefined) qs.append(k, v);
    });
    const s = qs.toString();
    if (s) url += '?' + s;
  }
  const headers = { Accept: 'application/json' };
  if (opts.body !== undefined && opts.body !== null) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (token) headers.Authorization = 'Bearer ' + token;

  let res;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: opts.body !== undefined && opts.body !== null ? JSON.stringify(opts.body) : undefined,
    });
  } catch (e) {
    throw { status: 0, data: { message: 'Network error. Could not reach the server.' } };
  }

  if (res.status === 401) {
    clearAuth();
    if (parseHash().path !== '/login') location.hash = '#/login';
    throw { status: 401, data: { message: 'Session expired. Please sign in again.' } };
  }

  let data = null;
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) {
    try { data = await res.json(); } catch (e) { data = null; }
  }
  if (!res.ok) {
    if (res.status === 403 && data && data.message) toast(data.message, 'error');
    throw { status: res.status, data: data || { message: `Request failed (HTTP ${res.status}).` } };
  }
  return data;
}

async function ensureMeta(force) {
  if (!META || force) META = await api('/meta');
  return META;
}

async function ensureLookups(force) {
  if (!LOOKUPS || force) LOOKUPS = await api('/lookups');
  return LOOKUPS;
}

/* -------------------------- toast + modal -------------------------- */

function toast(message, type, timeout) {
  const wrap = document.getElementById('toast-wrap');
  if (!wrap) return;
  const el = document.createElement('div');
  el.className = 'toast ' + (type || 'info');
  el.innerHTML = `<span style="flex:none">${icon(type === 'error' ? 'alert' : type === 'success' ? 'check' : 'info', 18)}</span><div>${esc(message)}</div>`;
  wrap.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateX(20px)'; el.style.transition = 'all .25s'; }, timeout || 4200);
  setTimeout(() => el.remove(), (timeout || 4200) + 300);
}

function openModal(opts) {
  const root = document.getElementById('modal-root');
  root.innerHTML = `<div class="modal-backdrop"><div class="modal"${opts.wide ? ' style="max-width:780px"' : ''}>
    <header><h3>${esc(opts.title || '')}</h3><button class="icon-btn" data-close type="button">${icon('x')}</button></header>
    <div class="modal-body">${opts.body || ''}</div>
    <footer class="modal-footer">
      <button class="btn btn-ghost" data-close type="button">${esc(opts.cancelLabel || 'Cancel')}</button>
      <button class="btn ${opts.danger ? 'btn-danger' : 'btn-primary'}" data-ok type="button">${esc(opts.okLabel || 'Save')}</button>
    </footer>
  </div></div>`;

  const backdrop = root.querySelector('.modal-backdrop');
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  function close() {
    root.innerHTML = '';
    document.removeEventListener('keydown', onKey);
  }
  document.addEventListener('keydown', onKey);
  backdrop.addEventListener('mousedown', (e) => {
    if (e.target === backdrop) close();
  });
  $$('[data-close]', backdrop).forEach((b) => b.addEventListener('click', close));

  const okBtn = backdrop.querySelector('[data-ok]');
  okBtn.addEventListener('click', async () => {
    if (!opts.onOk) { close(); return; }
    okBtn.disabled = true;
    try {
      await opts.onOk(backdrop);
      close();
    } catch (e) {
      toast(errMsg(e), 'error');
    } finally {
      okBtn.disabled = false;
    }
  });

  const first = backdrop.querySelector('input,select,textarea');
  if (first) setTimeout(() => first.focus(), 30);
  return { close };
}

function confirmAction(title, message, onConfirm, opts) {
  opts = opts || {};
  openModal({
    title,
    body: `<p style="margin:0;color:var(--muted)">${esc(message)}</p>`,
    okLabel: opts.okLabel || 'Confirm',
    danger: opts.danger !== false,
    onOk: onConfirm,
  });
}

/* ------------------------- charts + maps ------------------------- */

function cleanupPlugins() {
  CHARTS.forEach((c) => { try { c.destroy(); } catch (e) { /* noop */ } });
  CHARTS = [];
  MAPS.forEach((m) => { try { m.remove(); } catch (e) { /* noop */ } });
  MAPS = [];
}

function mkChart(canvas, config) {
  if (!window.Chart || !canvas) return null;
  const chart = new Chart(canvas, config);
  CHARTS.push(chart);
  return chart;
}

function makeMap(el, center, zoom) {
  const map = L.map(el, { zoomControl: true, worldCopyJump: true, minZoom: 2, maxZoom: 12, attributionControl: true })
    .setView(center || [12, 60], zoom || 2);
  L.tileLayer(DARK_TILES, { attribution: TILE_ATTR, maxZoom: 16 }).addTo(map);
  MAPS.push(map);
  return map;
}

function dotIcon(color, size) {
  const s = size || 12;
  return L.divIcon({
    className: '',
    html: `<div class="dot-marker" style="width:${s}px;height:${s}px;background:${color}"></div>`,
    iconSize: [s, s],
    iconAnchor: [s / 2, s / 2],
  });
}

function pulseIcon(color) {
  return L.divIcon({
    className: '',
    html: `<div class="pulse-marker" style="background:${color || '#28b2be'}"></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

function greatCircleSegments(a, b, steps) {
  const n = steps || 48;
  const rad = (x) => x * Math.PI / 180;
  const deg = (x) => x * 180 / Math.PI;
  const p1 = rad(a.lat), l1 = rad(a.lng), p2 = rad(b.lat), l2 = rad(b.lng);
  const d = 2 * Math.asin(Math.sqrt(
    Math.pow(Math.sin((p2 - p1) / 2), 2) + Math.cos(p1) * Math.cos(p2) * Math.pow(Math.sin((l2 - l1) / 2), 2)
  ));
  if (!d || isNaN(d)) return [[[a.lat, a.lng], [b.lat, b.lng]]];

  const raw = [];
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    const A = Math.sin((1 - f) * d) / Math.sin(d);
    const B = Math.sin(f * d) / Math.sin(d);
    const x = A * Math.cos(p1) * Math.cos(l1) + B * Math.cos(p2) * Math.cos(l2);
    const y = A * Math.cos(p1) * Math.sin(l1) + B * Math.cos(p2) * Math.sin(l2);
    const z = A * Math.sin(p1) + B * Math.sin(p2);
    raw.push([deg(Math.atan2(z, Math.sqrt(x * x + y * y))), deg(Math.atan2(y, x))]);
  }

  const cont = [];
  let prev = raw[0][1];
  raw.forEach((p) => {
    let lng = p[1];
    while (lng - prev > 180) lng -= 360;
    while (lng - prev < -180) lng += 360;
    cont.push([p[0], lng]);
    prev = lng;
  });

  const disp = cont.map((p) => {
    let lng = p[1];
    while (lng > 180) lng -= 360;
    while (lng < -180) lng += 360;
    return [p[0], lng];
  });

  const segs = [];
  let cur = [disp[0]];
  for (let i = 1; i < disp.length; i++) {
    if (Math.abs(disp[i][1] - disp[i - 1][1]) > 180) {
      if (cur.length > 1) segs.push(cur);
      cur = [];
    }
    cur.push(disp[i]);
  }
  if (cur.length > 1) segs.push(cur);
  return segs.length ? segs : [[[a.lat, a.lng], [b.lat, b.lng]]];
}

/* --------------------------- shell + router --------------------------- */

function setPage(title, sub) {
  const t = document.getElementById('pageTitle');
  const s = document.getElementById('pageSub');
  if (t) t.textContent = title;
  if (s) s.textContent = sub || '';
  document.title = `${title} · CargoTrace`;
}

function loadingHtml() {
  return '<div class="loading-block"><div class="spinner"></div></div>';
}

function errorCard(message, sub) {
  return `<div class="card"><div class="empty">${icon('alert')}<div style="color:#fff;font-weight:700;margin-bottom:4px">${esc(message)}</div><div class="small">${esc(sub || '')}</div></div></div>`;
}

function stepperHtml(current) {
  const idx = STATUS_ORDER.indexOf(current);
  let out = '';
  STATUS_ORDER.forEach((s, i) => {
    const done = i < idx;
    const active = i === idx;
    out += `<div class="step ${done ? 'done' : ''} ${active ? 'current' : ''}"><span class="sdot">${done ? '✓' : i + 1}</span>${esc(statusLabel(s))}</div>`;
    if (i < STATUS_ORDER.length - 1) out += `<div class="step-line ${i < idx ? 'done' : ''}"></div>`;
  });
  return `<div class="status-stepper">${out}</div>`;
}

function setNotifBadge(count) {
  const dot = document.getElementById('notifDot');
  if (!dot) return;
  const n = Number(count) || 0;
  if (n > 0) {
    dot.classList.remove('hidden');
    dot.textContent = n > 99 ? '99+' : String(n);
  } else {
    dot.classList.add('hidden');
  }
}

async function refreshNotifBadge() {
  try {
    const res = await api('/notifications?unread=1');
    setNotifBadge(res.unread);
  } catch (e) { /* noop */ }
}

function navLink(href, ic, label, active, badge) {
  return `<a class="nav-link ${active ? 'active' : ''}" href="${href}">
    ${icon(ic)}<span>${esc(label)}</span>${badge ? `<span class="nav-badge">${esc(badge)}</span>` : ''}
  </a>`;
}

function initials(name) {
  return String(name || '?').split(/\s+/).slice(0, 2).map((p) => p.charAt(0).toUpperCase()).join('');
}

function renderShell(path) {
  const user = getUser();
  const section = path.split('/')[1] || 'dashboard';
  const root = document.getElementById('root');
  const roleClass = user.role === 'admin' ? 'admin' : user.role === 'operator' ? 'operator' : '';

  root.innerHTML = `<div class="app">
    <aside class="sidebar">
      <div class="brand">
        <div class="brand-logo">${icon('activity')}</div>
        <div><div class="brand-name">CargoTrace</div><div class="brand-sub">Global Visibility</div></div>
      </div>
      <nav class="nav">
        <div class="nav-label">Operations</div>
        ${navLink('#/dashboard', 'dashboard', 'Dashboard', section === 'dashboard')}
        ${navLink('#/map', 'map', 'World Map', section === 'map')}
        ${navLink('#/shipments', 'package', 'Shipments', section === 'shipments')}
        ${navLink('#/exceptions', 'alert', 'Exceptions', section === 'exceptions')}
        <div class="nav-label">Network</div>
        ${navLink('#/carriers', 'truck', 'Carriers', section === 'carriers')}
        ${navLink('#/locations', 'pin', 'Locations', section === 'locations')}
        <div class="nav-label">Account</div>
        ${navLink('#/notifications', 'bell', 'Notifications', section === 'notifications')}
        ${user.role === 'admin' ? navLink('#/users', 'users', 'Users', section === 'users') : ''}
        ${user.role === 'admin' ? navLink('#/audit', 'shield', 'Audit Logs', section === 'audit') : ''}
        ${navLink('#/api', 'code', 'API Reference', section === 'api')}
      </nav>
      <div class="sidebar-footer">
        <div class="user-card">
          <div class="avatar">${esc(initials(user.name))}</div>
          <div class="user-meta">
            <div class="u-name">${esc(user.name)}</div>
            <div class="u-role">${esc(user.role)}</div>
          </div>
        </div>
        <button class="btn btn-ghost btn-block mt-2" id="logoutBtn">${icon('logout')} <span class="logout-label">Log out</span></button>
      </div>
    </aside>
    <div class="main">
      <header class="topbar">
        <div>
          <div class="page-title" id="pageTitle">Dashboard</div>
          <div class="page-sub" id="pageSub"></div>
        </div>
        <div class="topbar-spacer"></div>
        <div class="global-search">${icon('search')}<input id="globalSearch" placeholder="Search shipments or references…" autocomplete="off"></div>
        <button class="icon-btn" id="bellBtn" title="Notifications">${icon('bell')}<span class="dot hidden" id="notifDot">0</span></button>
        <span class="role-chip ${roleClass}">${esc(user.role)}</span>
      </header>
      <main class="content" id="view">${loadingHtml()}</main>
    </div>
  </div>`;

  viewEl = document.getElementById('view');

  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      try { await api('/logout', { method: 'POST' }); } catch (e) { /* noop */ }
      clearAuth();
      location.hash = '#/login';
    });
  }

  const bell = document.getElementById('bellBtn');
  if (bell) bell.addEventListener('click', (e) => { e.stopPropagation(); toggleNotifPanel(); });

  const search = document.getElementById('globalSearch');
  if (search) {
    search.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const q = search.value.trim();
        location.hash = toHash('/shipments', q ? { q } : {});
      }
    });
  }
}

async function toggleNotifPanel() {
  const old = document.querySelector('.notif-panel');
  if (old) { old.remove(); return; }
  const panel = document.createElement('div');
  panel.className = 'notif-panel';
  panel.innerHTML = `<header><span style="font-weight:700;color:#fff">Notifications</span>
      <button class="btn btn-sm btn-ghost" id="markAllNotif" type="button">Mark all read</button></header>
    <div class="notif-list">${loadingHtml()}</div>`;
  const topbar = document.querySelector('.topbar');
  if (!topbar) return;
  topbar.appendChild(panel);

  const outside = (e) => {
    if (panel.contains(e.target) || (e.target.closest && e.target.closest('#bellBtn'))) return;
    panel.remove();
    document.removeEventListener('mousedown', outside);
  };
  setTimeout(() => document.addEventListener('mousedown', outside), 0);

  let res;
  try { res = await api('/notifications'); } catch (e) {
    panel.querySelector('.notif-list').innerHTML = `<div class="empty small">${esc(errMsg(e))}</div>`;
    return;
  }
  const list = panel.querySelector('.notif-list');
  const items = res.data || [];
  list.innerHTML = items.length ? items.map((n) => {
    const nav = n.shipment_id ? `#/shipments/${n.shipment_id}` : '';
    return `<div class="notif-item ${n.is_read ? 'read' : 'unread'}" data-nid="${n.id}" data-nav="${nav}">
      <span class="n-dot"></span>
      <div style="min-width:0">
        <div class="n-title">${esc(n.title)}</div>
        <div class="n-msg">${esc(n.message || '')}</div>
        <div class="n-time">${rel(n.created_at)}${n.shipment && n.shipment.shipment_number ? ' · ' + esc(n.shipment.shipment_number) : ''}</div>
      </div>
    </div>`;
  }).join('') : '<div class="empty small" style="padding:26px">No notifications yet.</div>';

  $$('.notif-item', list).forEach((el) => {
    el.addEventListener('click', async (e) => {
      const nav = el.getAttribute('data-nav');
      if (nav) e.stopPropagation();
      if (el.classList.contains('unread')) {
        try {
          const r = await api('/notifications/' + el.getAttribute('data-nid') + '/read', { method: 'PATCH' });
          setNotifBadge(r.unread);
          el.classList.remove('unread');
          el.classList.add('read');
        } catch (err) { /* noop */ }
      }
      if (nav) location.hash = nav;
    });
  });

  const markAll = panel.querySelector('#markAllNotif');
  if (markAll) {
    markAll.addEventListener('click', async (e) => {
      e.stopPropagation();
      try {
        const r = await api('/notifications/read-all', { method: 'PATCH' });
        setNotifBadge(r.unread);
        $$('.notif-item', list).forEach((x) => { x.classList.add('read'); x.classList.remove('unread'); });
        toast('All notifications marked as read.', 'success');
      } catch (err) { toast(errMsg(err), 'error'); }
    });
  }
}

async function router() {
  const { path, params } = parseHash();
  const token = getToken();
  const user = getUser();

  if (!token || !user) {
    if (path !== '/login') { location.hash = '#/login'; return; }
    renderLogin();
    return;
  }
  if (path === '/login') { location.hash = '#/dashboard'; return; }

  if ((path === '/users' || path === '/audit') && user.role !== 'admin') {
    toast('Administrator access required.', 'error');
    location.hash = '#/dashboard';
    return;
  }
  if ((path === '/shipments/new' || /^\/shipments\/\d+\/edit$/.test(path)) && user.role === 'customer') {
    toast('Only staff can manage shipments.', 'error');
    location.hash = '#/shipments';
    return;
  }

  cleanupPlugins();
  const root = document.getElementById('root');
  if (!document.getElementById('view')) renderShell(path);
  else {
    const section = path.split('/')[1] || 'dashboard';
    $$('.nav-link').forEach((a) => {
      const href = a.getAttribute('href') || '';
      a.classList.toggle('active', href.split('?')[0] === '#/' + section);
    });
    viewEl = document.getElementById('view');
  }
  refreshNotifBadge();

  try {
    if (path === '/dashboard') await viewDashboard();
    else if (path === '/map') await viewMap();
    else if (path === '/shipments') await viewShipments(params);
    else if (path === '/shipments/new') await viewShipmentForm();
    else if (/^\/shipments\/\d+\/edit$/.test(path)) await viewShipmentForm(Number(path.split('/')[2]));
    else if (/^\/shipments\/\d+$/.test(path)) await viewShipmentDetail(Number(path.split('/')[2]));
    else if (path === '/exceptions') await viewExceptions(params);
    else if (path === '/carriers') await viewCarriers();
    else if (path === '/locations') await viewLocations();
    else if (path === '/users') await viewUsers(params);
    else if (path === '/notifications') await viewNotifications();
    else if (path === '/audit') await viewAudit(params);
    else if (path === '/api') await viewApi();
    else {
      setPage('Not found', '');
      viewEl.innerHTML = errorCard('Page not found', 'The page you requested does not exist.');
    }
  } catch (e) {
    if (viewEl) viewEl.innerHTML = errorCard('Could not load this page', errMsg(e));
  }
}

/* ------------------------------ login ------------------------------ */

function renderLogin() {
  cleanupPlugins();
  const root = document.getElementById('root');
  document.title = 'Sign in · CargoTrace';
  root.innerHTML = `
  <div class="login-wrap">
    <div class="login-hero">
      <div>
        <div class="hero-brand">
          <div class="brand-logo">${icon('activity')}</div>
          <div><div class="brand-name">CargoTrace</div><div class="brand-sub">Global Visibility</div></div>
        </div>
        <h1>One world.<br>Every shipment.<br>Real&nbsp;time.</h1>
        <p class="lead">A single control tower for global cargo — cross-continent lanes, every carrier and every exception on one unified map.</p>
        <div class="hero-feats">
          <div class="hero-feat">${icon('globe')} Unified world map — Southeast Asia, Europe, North America &amp; Australia</div>
          <div class="hero-feat">${icon('activity')} Backend-validated lifecycle: Created → Booked → Picked Up → In Transit → Delivered</div>
          <div class="hero-feat">${icon('clock')} Deterministic ETA &amp; delay severity with configurable thresholds</div>
          <div class="hero-feat">${icon('shield')} Role-based access, audit trail and exception resolution</div>
        </div>
      </div>
      <div class="hero-stats">
        <div class="hs"><div class="num">3</div><div class="lbl">Continents connected</div></div>
        <div class="hs"><div class="num">12</div><div class="lbl">Ports &amp; hubs</div></div>
        <div class="hs"><div class="num">6</div><div class="lbl">Carrier partners</div></div>
      </div>
      <div class="hero-globe"></div>
    </div>

    <div class="login-panel">
      <div class="login-card">
        <h2>Welcome back</h2>
        <div class="sub">Sign in to the CargoTrace control tower.</div>
        <form id="loginForm">
          <div class="field">
            <label for="loginEmail">Email address</label>
            <input class="input" id="loginEmail" type="email" value="admin@cargotrace.test" autocomplete="username" required>
          </div>
          <div class="field">
            <label for="loginPassword">Password</label>
            <input class="input" id="loginPassword" type="password" value="password" autocomplete="current-password" required>
          </div>
          <div id="loginError" class="error-text"></div>
          <button class="btn btn-primary btn-block mt-2" type="submit" id="loginBtn">${icon('logout')} Sign in</button>
        </form>
        <div class="divider">Quick demo access</div>
        <div class="quick-logins">
          <button type="button" data-quick="admin@cargotrace.test">${icon('shield')} Admin</button>
          <button type="button" data-quick="operator@cargotrace.test">${icon('truck')} Operator</button>
          <button type="button" data-quick="customer@cargotrace.test">${icon('user')} Customer</button>
        </div>
        <p class="hint">Every demo account uses the password <strong style="color:var(--text)">password</strong>.</p>
      </div>
    </div>
  </div>`;

  const form = document.getElementById('loginForm');
  const errorEl = document.getElementById('loginError');
  const emailEl = document.getElementById('loginEmail');
  const passEl = document.getElementById('loginPassword');
  const btn = document.getElementById('loginBtn');

  async function submit() {
    errorEl.textContent = '';
    btn.disabled = true;
    try {
      const res = await api('/login', {
        method: 'POST',
        body: { email: emailEl.value.trim(), password: passEl.value },
      });
      setAuth(res.token, res.user);
      const { path } = parseHash();
      location.hash = path && path !== '/login' ? '#' + path : '#/dashboard';
    } catch (e) {
      errorEl.textContent = errMsg(e);
      btn.disabled = false;
    }
  }

  form.addEventListener('submit', (e) => { e.preventDefault(); submit(); });
  $$('[data-quick]').forEach((b) => {
    b.addEventListener('click', () => {
      emailEl.value = b.getAttribute('data-quick');
      passEl.value = 'password';
      submit();
    });
  });
}

/* ---------------------------- dashboard ---------------------------- */

function kpiCard(label, value, sub, cls, ic) {
  return `<div class="kpi ${cls || ''}">
    <div class="k-label">${icon(ic)}${esc(label)}</div>
    <div class="k-value">${esc(value)}</div>
    <div class="k-sub">${esc(sub)}</div>
  </div>`;
}

async function viewDashboard() {
  setPage('Control Tower', 'Unified visibility across every lane and region');
  viewEl.innerHTML = loadingHtml();
  const s = await api('/dashboard/stats');
  const k = s.kpis || {};
  const statuses = s.by_status || {};
  const severity = s.delay_severity || {};
  const carriers = s.by_carrier || [];
  const lanes = s.lanes || [];
  const recent = s.recent_shipments || [];
  const active = s.active_exceptions || [];
  const onTime = (k.on_time_rate === null || k.on_time_rate === undefined) ? '—' : `${k.on_time_rate}%`;

  const lanesHtml = lanes.length ? lanes.map((l) => {
    const total = Number(l.total) || 0;
    const delayed = Number(l.delayed_count) || 0;
    const pct = total ? Math.max(3, Math.round((delayed / total) * 100)) : 0;
    return `<div style="margin-bottom:15px">
      <div class="flex between items-center">
        <div style="font-weight:700;color:#fff;font-size:13px">${esc(l.lane_region || 'Unassigned')}</div>
        <div class="small text-muted">${total} shipments</div>
      </div>
      <div class="progress-track"><div class="progress-fill" style="width:${pct}%;background:linear-gradient(90deg,#ff8f5e,#ff6b6b)"></div></div>
      <div class="small text-muted" style="margin-top:4px">${delayed} delayed · ${total - delayed} on track</div>
    </div>`;
  }).join('') : '<div class="small text-muted">No lane data yet.</div>';

  const recentHtml = recent.length ? `<div class="table-wrap"><table class="table">
    <thead><tr><th>Shipment</th><th>Route</th><th>Status</th><th>Delay</th><th>Exceptions</th><th></th></tr></thead>
    <tbody>${recent.map((r) => `<tr data-nav="#/shipments/${r.id}">
      <td class="mono">${esc(r.shipment_number)}</td>
      <td class="route">${esc(r.route || '—')}</td>
      <td>${statusBadge(r.current_status)}</td>
      <td>${delayBadge(r)}</td>
      <td>${r.open_exceptions ? `<span class="badge badge-high">${r.open_exceptions}</span>` : '<span class="text-muted">—</span>'}</td>
      <td style="text-align:right;opacity:.45">${icon('chevronR')}</td>
    </tr>`).join('')}</tbody>
  </table></div>` : '<div class="empty small">No shipments yet.</div>';

  const excHtml = active.length ? `<div class="card-pad" style="padding:6px 20px">
    ${active.map((e) => `<div class="flex between items-center" style="padding:11px 0;border-bottom:1px solid rgba(29,47,79,.6)">
      <div style="min-width:0">
        <div style="font-weight:700;color:#fff;font-size:13px">${esc(exTypeLabel(e.type))}</div>
        <div class="small text-muted">${esc(e.shipment_number || '—')}${e.route ? ' · ' + esc(e.route) : ''}</div>
      </div>
      <div class="flex items-center gap-1">${severityBadge(e.severity)}${exceptionStatusBadge(e.status)}</div>
    </div>`).join('')}
  </div>` : '<div class="empty small">No active exceptions.</div>';

  viewEl.innerHTML = `
    <div class="kpi-grid">
      ${kpiCard('Total shipments', k.total_shipments || 0, 'Across all lanes', 'teal', 'package')}
      ${kpiCard('In transit', k.in_transit || 0, 'Moving right now', 'teal', 'truck')}
      ${kpiCard('Delivered', k.delivered || 0, 'Completed journeys', 'green', 'check')}
      ${kpiCard('Delayed', k.delayed || 0, `Avg ${fmtHours(k.avg_delay_hours)} late`, 'red', 'clock')}
      ${kpiCard('Open exceptions', k.open_exceptions || 0, `${k.exception_rate || 0}% of shipments affected`, 'amber', 'alert')}
      ${kpiCard('On-time delivery', onTime, 'Of delivered shipments', 'green', 'activity')}
    </div>

    <div class="dash-grid">
      <div class="card">
        <div class="card-head"><h3>Shipment status</h3><span class="sub">All lanes</span></div>
        <div class="chart-wrap"><canvas id="chStatus"></canvas></div>
      </div>
      <div class="card">
        <div class="card-head"><h3>Delay severity</h3><span class="sub">Currently delayed</span></div>
        <div class="chart-wrap"><canvas id="chSeverity"></canvas></div>
      </div>
      <div class="card">
        <div class="card-head"><h3>Carrier volume</h3><span class="sub">Shipments per carrier</span></div>
        <div class="chart-wrap"><canvas id="chCarrier"></canvas></div>
      </div>
      <div class="card">
        <div class="card-head"><h3>Lane performance</h3><span class="sub">One unified world</span></div>
        <div class="card-pad" style="padding-top:16px">${lanesHtml}</div>
      </div>
    </div>

    <div class="grid-2 mt-3">
      <div class="card">
        <div class="card-head"><h3>Recent shipments</h3><a class="small" href="#/shipments">View all</a></div>
        ${recentHtml}
      </div>
      <div class="card">
        <div class="card-head"><h3>Active exceptions</h3><a class="small" href="#/exceptions">View all</a></div>
        ${excHtml}
      </div>
    </div>`;

  try {
    mkChart(document.getElementById('chStatus'), {
      type: 'doughnut',
      data: {
        labels: STATUS_ORDER.map(statusLabel),
        datasets: [{
          data: STATUS_ORDER.map((st) => Number(statuses[st]) || 0),
          backgroundColor: STATUS_ORDER.map((st) => STATUS_COLORS[st]),
          borderColor: '#0e1830',
          borderWidth: 2,
          hoverOffset: 6,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '64%',
        plugins: { legend: { position: 'bottom', labels: { boxWidth: 9, boxHeight: 9, usePointStyle: true, padding: 14, color: '#8ba0bf' } } },
      },
    });

    const sevKeys = ['LOW', 'MEDIUM', 'HIGH'];
    mkChart(document.getElementById('chSeverity'), {
      type: 'bar',
      data: {
        labels: sevKeys.map(human),
        datasets: [{
          data: sevKeys.map((x) => Number(severity[x]) || 0),
          backgroundColor: sevKeys.map((x) => SEV_COLORS[x]),
          borderRadius: 7,
          maxBarThickness: 56,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#8ba0bf' }, border: { display: false } },
          y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,.06)' }, ticks: { color: '#8ba0bf', precision: 0 }, border: { display: false } },
        },
      },
    });

    mkChart(document.getElementById('chCarrier'), {
      type: 'bar',
      data: {
        labels: carriers.map((c) => c.carrier),
        datasets: [{
          data: carriers.map((c) => Number(c.total) || 0),
          backgroundColor: 'rgba(40,178,190,.62)',
          hoverBackgroundColor: '#28b2be',
          borderRadius: 6,
          maxBarThickness: 22,
        }],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { beginAtZero: true, grid: { color: 'rgba(255,255,255,.06)' }, ticks: { color: '#8ba0bf', precision: 0 }, border: { display: false } },
          y: { grid: { display: false }, ticks: { color: '#8ba0bf' }, border: { display: false } },
        },
      },
    });
  } catch (e) { /* charts are progressive enhancement */ }
}

/* ---------------------------- world map ---------------------------- */

function mapPopupHtml(s) {
  return `<div>
    <div class="pp-title">${esc(s.shipment_number)}</div>
    <div style="color:#8ba0bf;margin-bottom:6px">${esc(s.origin ? s.origin.code : '?')} → ${esc(s.destination ? s.destination.code : '?')}</div>
    <div style="margin-bottom:6px">${statusBadge(s.current_status)} ${delayBadge(s)}</div>
    <div style="color:#8ba0bf;font-size:12px">${esc(s.carrier || '—')}${s.lane_region ? ' · ' + esc(s.lane_region) : ''}</div>
    ${s.current && s.current.name ? `<div style="color:#8ba0bf;font-size:12px;margin-top:4px">Last seen: ${esc(s.current.name)}</div>` : ''}
    <div style="margin-top:8px"><a href="#/shipments/${s.id}">Open shipment →</a></div>
  </div>`;
}

async function viewMap() {
  setPage('World Map', 'One unified map — every lane, every region');
  viewEl.innerHTML = loadingHtml();
  const lookups = await ensureLookups();
  const lanes = lookups.lanes || [];

  viewEl.innerHTML = `<div class="card" style="overflow:visible">
    <div class="card-head">
      <h3>Global shipment map</h3>
      <span class="sub" id="mapCount">Loading…</span>
    </div>
    <div class="map-shell full">
      <div id="worldMap"></div>
      <div class="map-overlay map-filters">
        <button type="button" class="chip active" data-mapfilter="all">All shipments</button>
        <button type="button" class="chip" data-mapfilter="delayed">Delayed</button>
        <button type="button" class="chip" data-mapfilter="ontime">On time</button>
        <select class="select" id="mapLane">
          <option value="">All lanes</option>
          ${lanes.map((l) => `<option value="${esc(l)}">${esc(l)}</option>`).join('')}
        </select>
        <select class="select" id="mapStatus">
          <option value="">All statuses</option>
          ${STATUS_ORDER.map((st) => `<option value="${st}">${statusLabel(st)}</option>`).join('')}
        </select>
      </div>
      <div class="map-overlay map-legend">
        ${STATUS_ORDER.map((st) => `<div class="lg-row"><span class="swatch" style="background:${STATUS_COLORS[st]}"></span>${statusLabel(st)}</div>`).join('')}
        <div class="lg-row" style="margin-top:8px"><span class="swatch" style="background:linear-gradient(90deg,#f6c453,#ff6b6b)"></span>Delayed lane</div>
      </div>
      <div class="map-side">
        <header id="mapSideHead">Shipments</header>
        <div class="ms-list" id="mapSideList">${loadingHtml()}</div>
      </div>
    </div>
  </div>`;

  const map = makeMap(document.getElementById('worldMap'), [18, 50], 2);
  const layer = L.layerGroup().addTo(map);
  const markers = {};
  const state = { delayed: '', lane: '', status: '' };

  function renderSide(data) {
    const list = document.getElementById('mapSideList');
    if (!list) return;
    if (!data.length) {
      list.innerHTML = '<div class="empty small" style="padding:26px">No shipments match these filters.</div>';
      return;
    }
    list.innerHTML = data.map((s) => `<div class="ms-item" data-id="${s.id}">
      <div class="ms-num">${esc(s.shipment_number)}</div>
      <div class="ms-route">${esc(s.origin ? s.origin.code : '?')} → ${esc(s.destination ? s.destination.code : '?')}${s.carrier ? ' · ' + esc(s.carrier) : ''}</div>
      <div class="ms-badges">${statusBadge(s.current_status)}${delayBadge(s)}</div>
    </div>`).join('');

    $$('.ms-item', list).forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.getAttribute('data-id');
        const marker = markers[id];
        if (marker && marker.getLatLng) {
          map.flyTo(marker.getLatLng(), 5, { duration: 0.8 });
          if (marker.openPopup) marker.openPopup();
        }
      });
    });
  }

  async function refresh() {
    layer.clearLayers();
    Object.keys(markers).forEach((k) => delete markers[k]);
    const res = await api('/map', { query: state });
    let data = res.data || [];
    if (state.delayed === '0') data = data.filter((x) => !x.is_delayed);

    const countEl = document.getElementById('mapCount');
    const headEl = document.getElementById('mapSideHead');
    const label = `${data.length} shipment${data.length === 1 ? '' : 's'}`;
    if (countEl) countEl.textContent = label + ' on the unified map';
    if (headEl) headEl.textContent = label;

    const bounds = [];
    data.forEach((s) => {
      const color = s.is_delayed
        ? (SEV_COLORS[s.delay_severity] || '#f6c453')
        : (STATUS_COLORS[s.current_status] || '#28b2be');
      const o = s.origin;
      const d = s.destination;

      if (o && d && o.lat != null && d.lat != null) {
        greatCircleSegments(o, d).forEach((seg) => {
          L.polyline(seg, {
            color,
            weight: s.is_delayed ? 2 : 1.6,
            opacity: 0.62,
            dashArray: '5 7',
          }).addTo(layer);
        });
        bounds.push([o.lat, o.lng], [d.lat, d.lng]);
        L.marker([o.lat, o.lng], { icon: dotIcon('#8296b3', 8) })
          .addTo(layer).bindPopup(mapPopupHtml(s));
        L.marker([d.lat, d.lng], { icon: dotIcon(color, 11) })
          .addTo(layer).bindPopup(mapPopupHtml(s));
      }

      if (s.current && s.current.lat != null && s.current.lng != null) {
        const marker = L.marker([s.current.lat, s.current.lng], { icon: pulseIcon(color) })
          .addTo(layer).bindPopup(mapPopupHtml(s));
        markers[String(s.id)] = marker;
        bounds.push([s.current.lat, s.current.lng]);
      }
    });

    if (bounds.length) map.fitBounds(bounds, { padding: [50, 50], maxZoom: 5 });
    renderSide(data);
  }

  $$('[data-mapfilter]').forEach((b) => {
    b.addEventListener('click', () => {
      $$('[data-mapfilter]').forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      const f = b.getAttribute('data-mapfilter');
      state.delayed = f === 'delayed' ? '1' : f === 'ontime' ? '0' : '';
      refresh();
    });
  });
  const laneSel = document.getElementById('mapLane');
  if (laneSel) laneSel.addEventListener('change', (e) => { state.lane = e.target.value; refresh(); });
  const statusSel = document.getElementById('mapStatus');
  if (statusSel) statusSel.addEventListener('change', (e) => { state.status = e.target.value; refresh(); });

  await refresh();
  setTimeout(() => map.invalidateSize(), 120);
}

/* --------------------------- shipments list --------------------------- */

function shipmentsQueryFromParams(params) {
  const o = {};
  ['q', 'status', 'carrier_id', 'lane_region', 'delayed', 'date_from', 'date_to', 'sort', 'dir', 'page', 'per_page']
    .forEach((k) => { const v = params.get(k); if (v) o[k] = v; });
  if (!o.sort) { o.sort = 'created_at'; o.dir = 'desc'; }
  if (!o.per_page) o.per_page = '10';
  return o;
}

function shipmentRows(rows) {
  return rows.map((s) => `<tr data-nav="#/shipments/${s.id}">
    <td><div class="mono">${esc(s.shipment_number)}</div><div class="small text-muted">${esc(s.reference || '—')}</div></td>
    <td><div class="route">${esc(s.origin ? s.origin.code : '?')} → ${esc(s.destination ? s.destination.code : '?')}</div><div class="small text-muted">${esc(s.lane_region || '—')}</div></td>
    <td>${esc(s.customer ? s.customer.name : '—')}</td>
    <td>${esc(s.carrier ? s.carrier.name : '—')}</td>
    <td>${statusBadge(s.current_status)}</td>
    <td>${delayBadge(s)}</td>
    <td><div class="small">${fmtDate(s.expected_arrival)}</div><div class="small text-muted">${s.open_exceptions_count ? s.open_exceptions_count + ' open' : '—'}</div></td>
    <td style="text-align:right;opacity:.45">${icon('chevronR')}</td>
  </tr>`).join('');
}

function paginationHtml(meta) {
  if (!meta || !meta.total) return '';
  const cur = Number(meta.current_page) || 1;
  const last = Number(meta.last_page) || 1;
  let pages = '';
  if (last > 1) {
    const start = Math.max(1, cur - 2);
    const end = Math.min(last, start + 4);
    for (let i = Math.max(1, end - 4); i <= end; i++) {
      pages += `<button type="button" class="page-btn ${i === cur ? 'active' : ''}" data-page="${i}">${i}</button>`;
    }
  }
  return `<div class="pagination">
    <div class="small text-muted">Showing ${meta.from || 0}–${meta.to || 0} of ${meta.total}</div>
    <div class="pages">
      <button type="button" class="page-btn" data-page="${cur - 1}" ${cur <= 1 ? 'disabled' : ''}>‹</button>
      ${pages}
      <button type="button" class="page-btn" data-page="${cur + 1}" ${cur >= last ? 'disabled' : ''}>›</button>
    </div>
  </div>`;
}

async function viewShipments(params) {
  setPage('Shipments', 'Search, filter and track every shipment');
  viewEl.innerHTML = loadingHtml();
  const lookups = await ensureLookups();
  const o = shipmentsQueryFromParams(params);
  const res = await api('/shipments', { query: o });
  const rows = res.data || [];
  const meta = res.meta || {};

  const sortValue = `${o.sort}:${o.dir}`;
  const sortOpts = [
    ['created_at', 'desc', 'Newest created'],
    ['expected_departure', 'desc', 'Departure ↓'],
    ['expected_departure', 'asc', 'Departure ↑'],
    ['expected_arrival', 'asc', 'ETA soonest'],
    ['shipment_number', 'asc', 'Shipment number'],
    ['current_status', 'asc', 'Status'],
  ].map(([sv, d, label]) => `<option value="${sv}:${d}"${sortValue === sv + ':' + d ? ' selected' : ''}>${label}</option>`).join('');

  const scope = getUser() && getUser().role === 'customer' ? 'Your shipments only' : 'All lanes';

  viewEl.innerHTML = `
    <div class="card card-pad mb-2">
      <form id="shipFilters" class="filters">
        <div class="field" style="flex:1;min-width:200px"><label>Search</label>
          <input class="input" id="fq" placeholder="Number, reference or cargo" value="${esc(o.q || '')}"></div>
        <div class="field"><label>Status</label>
          <select class="select" id="fstatus"><option value="">All</option>${STATUS_ORDER.map((st) => `<option value="${st}"${o.status === st ? ' selected' : ''}>${statusLabel(st)}</option>`).join('')}</select></div>
        <div class="field"><label>Carrier</label>
          <select class="select" id="fcarrier"><option value="">All</option>${(lookups.carriers || []).map((c) => `<option value="${c.id}"${String(o.carrier_id) === String(c.id) ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
        <div class="field"><label>Lane</label>
          <select class="select" id="flane"><option value="">All lanes</option>${(lookups.lanes || []).map((l) => `<option value="${esc(l)}"${o.lane_region === l ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></div>
        <div class="field"><label>Delay</label>
          <select class="select" id="fdelayed"><option value="">Any</option><option value="1"${o.delayed === '1' ? ' selected' : ''}>Delayed</option><option value="0"${o.delayed === '0' ? ' selected' : ''}>On time</option></select></div>
        <div class="field"><label>From</label><input type="date" class="input" id="ffrom" value="${esc(o.date_from || '')}"></div>
        <div class="field"><label>To</label><input type="date" class="input" id="fto" value="${esc(o.date_to || '')}"></div>
        <div class="field"><label>Sort</label><select class="select" id="fsort">${sortOpts}</select></div>
        <div class="field"><label>Per page</label><select class="select" id="fper">${[10, 20, 50].map((n) => `<option value="${n}"${String(o.per_page) === String(n) ? ' selected' : ''}>${n}</option>`).join('')}</select></div>
        <button class="btn btn-primary" type="submit">${icon('search')} Apply</button>
        <button class="btn btn-ghost" type="button" id="resetFilters">${icon('refresh')} Reset</button>
      </form>
    </div>

    <div class="card">
      <div class="card-head">
        <div><h3>Shipments</h3><div class="sub">${scope}</div></div>
        <div class="flex items-center gap-2">
          <span class="sub">${meta.total || 0} result${meta.total === 1 ? '' : 's'}</span>
          ${isStaff() ? `<a class="btn btn-primary btn-sm" href="#/shipments/new">${icon('plus')} New shipment</a>` : ''}
        </div>
      </div>
      <div class="table-wrap">
        ${rows.length ? `<table class="table">
          <thead><tr><th>Shipment</th><th>Route</th><th>Customer</th><th>Carrier</th><th>Status</th><th>Delay</th><th>ETA</th><th></th></tr></thead>
          <tbody>${shipmentRows(rows)}</tbody>
        </table>` : `<div class="empty">${icon('package')}<div style="color:#fff;font-weight:700;margin-bottom:4px">No shipments found</div><div class="small">Try clearing filters or widening the date range.</div></div>`}
      </div>
      ${paginationHtml(meta)}
    </div>`;

  const form = document.getElementById('shipFilters');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = {
      q: document.getElementById('fq').value.trim(),
      status: document.getElementById('fstatus').value,
      carrier_id: document.getElementById('fcarrier').value,
      lane_region: document.getElementById('flane').value,
      delayed: document.getElementById('fdelayed').value,
      date_from: document.getElementById('ffrom').value,
      date_to: document.getElementById('fto').value,
      per_page: document.getElementById('fper').value,
      page: 1,
    };
    const parts = document.getElementById('fsort').value.split(':');
    q.sort = parts[0];
    q.dir = parts[1];
    const target = toHash('/shipments', q);
    if (location.hash === target) router(); else location.hash = target;
  });

  const reset = document.getElementById('resetFilters');
  if (reset) reset.addEventListener('click', () => { location.hash = '#/shipments'; });

  $$('[data-page]').forEach((b) => {
    b.addEventListener('click', () => {
      if (b.disabled) return;
      const page = b.getAttribute('data-page');
      if (!page) return;
      const target = toHash('/shipments', Object.assign({}, o, { page }));
      if (location.hash === target) router(); else location.hash = target;
    });
  });
}

/* -------------------------- shipment detail -------------------------- */

function timelineItem(e) {
  const title = e.status ? statusLabel(e.status) : (e.is_exception ? 'Exception event' : 'Tracking update');
  return `<div class="tl-item ${e.is_exception ? 'exception' : ''}">
    <div class="tl-dot"></div>
    <div class="tl-time">${fmtDateTime(e.event_time)}${e.created_by ? ' · ' + esc(e.created_by) : ''}</div>
    <div class="tl-title">${esc(title)}${e.is_exception ? ' <span class="badge badge-high">Exception</span>' : ''}</div>
    ${e.description ? `<div class="tl-desc">${esc(e.description)}</div>` : ''}
    ${e.location_name ? `<div class="tl-loc">${esc(e.location_name)}</div>` : ''}
  </div>`;
}

function etaHtml(eta) {
  const sevRaw = String(eta.severity || 'ON_TIME');
  const cls = sevRaw === 'ON_TIME' ? 'ontime' : sevRaw.toLowerCase();
  const big = eta.is_delayed ? `+${fmtHours(eta.delay_hours)}` : 'On time';
  return `<div class="eta-banner ${cls}">
      <div style="flex:1">
        <div class="big">${esc(big)}</div>
        <div class="small text-muted">${eta.is_delayed ? 'Estimated vs planned arrival' : 'Arriving as planned'}</div>
      </div>
      <div>${severityBadge(sevRaw)}</div>
    </div>
    <div class="info-list mt-2">
      <div class="info-row"><span class="label">Expected arrival</span><span class="value">${fmtDateTime(eta.expected_arrival)}</span></div>
      <div class="info-row"><span class="label">Estimated arrival</span><span class="value">${fmtDateTime(eta.estimated_arrival)}</span></div>
      <div class="info-row"><span class="label">Delay threshold</span><span class="value">${eta.threshold_hours != null ? eta.threshold_hours + 'h' : '—'}</span></div>
      <div class="info-row"><span class="label">Threshold breached</span><span class="value">${eta.threshold_breached ? '<span class="badge badge-high">Yes</span>' : '<span class="badge badge-ontime">No</span>'}</span></div>
    </div>`;
}

function infoRows(s) {
  const rows = [
    ['Reference', esc(s.reference || '—')],
    ['Customer', esc(s.customer ? s.customer.name : '—')],
    ['Carrier', esc(s.carrier ? s.carrier.name : '—')],
    ['Cargo type', esc(s.cargo_type || '—')],
    ['Weight', s.weight_kg != null ? esc(num(s.weight_kg, 1)) + ' kg' : '—'],
    ['Volume', s.volume_m3 != null ? esc(num(s.volume_m3, 1)) + ' m³' : '—'],
    ['Lane', esc(s.lane_region || '—')],
    ['Created', fmtDateTime(s.created_at)],
  ];
  return rows.map(([l, v]) => `<div class="info-row"><span class="label">${esc(l)}</span><span class="value">${v}</span></div>`).join('');
}

function exceptionsCardHtml(s, staff) {
  const list = s.exceptions || [];
  if (!list.length) return '<div class="small text-muted">No exceptions logged.</div>';
  return list.map((e) => `<div style="padding:10px 0;border-bottom:1px solid rgba(29,47,79,.6)">
    <div class="flex between items-center gap-1">
      <div class="flex items-center gap-1 wrap">${severityBadge(e.severity)}${exceptionStatusBadge(e.status)}</div>
      ${staff ? `<button type="button" class="btn btn-sm btn-ghost" data-exc-edit="${e.id}">${icon('edit')}</button>` : ''}
    </div>
    <div style="font-weight:700;color:#fff;margin-top:6px;font-size:13px">${esc(exTypeLabel(e.type))}</div>
    ${e.description ? `<div class="small text-muted">${esc(e.description)}</div>` : ''}
    <div class="small text-muted" style="margin-top:3px">Detected ${fmtDateTime(e.detected_at)}${e.resolved_at ? ' · resolved ' + fmtDateTime(e.resolved_at) : ''}</div>
  </div>`).join('');
}

function renderDetailMap(s) {
  const el = document.getElementById('detailMap');
  if (!el || !window.L) return;
  const o = s.origin, d = s.destination, cur = s.latest_tracking;
  const map = makeMap(el, [10, 60], 2);
  const color = STATUS_COLORS[s.current_status] || '#28b2be';
  const pts = [];

  if (o && d && o.lat != null && d.lat != null) {
    const segColor = s.is_delayed ? (SEV_COLORS[s.delay_severity] || '#f6c453') : color;
    greatCircleSegments(o, d).forEach((seg) => {
      L.polyline(seg, { color: segColor, weight: 2.4, opacity: 0.8, dashArray: '6 8' }).addTo(map);
    });
    L.marker([o.lat, o.lng], { icon: dotIcon('#8296b3', 10) }).addTo(map)
      .bindPopup(`<div class="pp-title">Origin</div>${esc(o.name)}`);
    L.marker([d.lat, d.lng], { icon: dotIcon(color, 12) }).addTo(map)
      .bindPopup(`<div class="pp-title">Destination</div>${esc(d.name)}`);
    pts.push([o.lat, o.lng], [d.lat, d.lng]);
  }
  if (cur && cur.lat != null && cur.lng != null) {
    L.marker([cur.lat, cur.lng], { icon: pulseIcon(color) }).addTo(map)
      .bindPopup(`<div class="pp-title">Last known position</div>${esc(cur.location_name || '')}`);
    pts.push([cur.lat, cur.lng]);
  }
  if (pts.length) map.fitBounds(pts, { padding: [40, 40], maxZoom: 4 });
  setTimeout(() => map.invalidateSize(), 120);
}

async function loadWeather(s) {
  const box = document.getElementById('weatherBox');
  if (!box) return;
  const cur = s.latest_tracking;
  const pt = cur && cur.lat != null
    ? { lat: cur.lat, lng: cur.lng, name: cur.location_name || 'current position' }
    : (s.destination && s.destination.lat != null
      ? { lat: s.destination.lat, lng: s.destination.lng, name: s.destination.name }
      : null);

  if (!pt) {
    box.innerHTML = '<div class="small text-muted">No coordinates available for this shipment yet.</div>';
    return;
  }
  try {
    const w = await api('/weather', { query: { lat: pt.lat, lng: pt.lng } });
    if (!w || !w.available) {
      box.innerHTML = `<div class="small text-muted">Weather unavailable right now${w && w.error ? ' (' + esc(w.error) + ')' : ''}. Tracking is unaffected.</div>`;
      return;
    }
    box.innerHTML = `<div class="weather-widget">
      <div class="w-temp">${w.temperature_c != null ? esc(w.temperature_c) + '°C' : '—'}</div>
      <div class="w-meta">
        <div style="font-weight:700;color:#fff">${esc(w.condition || '—')}</div>
        <div class="flex items-center gap-1">${icon('wind', 14)} ${w.wind_kph != null ? esc(w.wind_kph) + ' km/h' : '—'}</div>
        <div>${esc(pt.name)}${w.observed_at ? ' · ' + esc(w.observed_at) : ''}</div>
      </div>
    </div>`;
  } catch (e) {
    box.innerHTML = `<div class="small text-muted">Weather unavailable (${esc(errMsg(e))}). Tracking is unaffected.</div>`;
  }
}

async function openTrackingModal(s) {
  const lookups = await ensureLookups();
  const statusOpts = (s.next_statuses || []).map((st) => `<option value="${st}">${statusLabel(st)}</option>`).join('');
  openModal({
    title: 'Add tracking event',
    okLabel: 'Record event',
    body: `
      <div class="field"><label>Status change (optional)</label>
        <select class="select" id="trkStatus"><option value="">— No status change —</option>${statusOpts}</select>
        <div class="hint">Only valid forward transitions are accepted by the server.</div>
      </div>
      <div class="field"><label>Event time</label>
        <input type="datetime-local" class="input" id="trkTime">
        <div class="hint">Leave empty to use now. Must be after the previous event and not in the future.</div>
      </div>
      <div class="field"><label>Location</label>
        <select class="select" id="trkLoc"><option value="">— Custom / none —</option>
          ${(lookups.locations || []).map((l) => `<option value="${l.id}">${esc(l.name)} (${esc(l.code)})</option>`).join('')}
        </select>
      </div>
      <div class="field"><label>Description</label>
        <textarea class="textarea" id="trkDesc" placeholder="e.g. Departed Singapore anchorage"></textarea>
      </div>
      <label class="flex items-center gap-1 small" style="cursor:pointer"><input type="checkbox" id="trkExc"> Flag this event as an exception</label>`,
    onOk: async () => {
      const payload = { is_exception: document.getElementById('trkExc').checked };
      const st = document.getElementById('trkStatus').value;
      if (st) payload.status = st;
      const t = document.getElementById('trkTime').value;
      if (t) payload.event_time = t;
      const loc = document.getElementById('trkLoc').value;
      if (loc) payload.location_id = Number(loc);
      const d = document.getElementById('trkDesc').value.trim();
      if (d) payload.description = d;
      await api('/shipments/' + s.id + '/tracking', { method: 'POST', body: payload });
      toast('Tracking event recorded.', 'success');
      await viewShipmentDetail(s.id);
      refreshNotifBadge();
    },
  });
}

async function openExceptionModal(shipmentId, onDone) {
  const meta = await ensureMeta();
  const types = Object.entries(meta.exception_types || {});
  openModal({
    title: 'Log exception',
    okLabel: 'Log exception',
    body: `
      <div class="form-grid">
        <div class="field"><label>Type</label>
          <select class="select" id="excType">${types.map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}</select>
        </div>
        <div class="field"><label>Severity</label>
          <select class="select" id="excSev">${(meta.exception_severities || []).map((v) => `<option value="${v}">${human(v)}</option>`).join('')}</select>
        </div>
      </div>
      <div class="field"><label>Detected at</label><input type="datetime-local" class="input" id="excTime"><div class="hint">Optional — defaults to now.</div></div>
      <div class="field"><label>Description</label><textarea class="textarea" id="excDesc" placeholder="What happened?"></textarea></div>`,
    onOk: async () => {
      const payload = {
        type: document.getElementById('excType').value,
        severity: document.getElementById('excSev').value,
      };
      const t = document.getElementById('excTime').value;
      if (t) payload.detected_at = t;
      const d = document.getElementById('excDesc').value.trim();
      if (d) payload.description = d;
      await api('/shipments/' + shipmentId + '/exceptions', { method: 'POST', body: payload });
      toast('Exception logged.', 'success');
      if (onDone) await onDone();
    },
  });
}

function editExceptionModal(e, reload) {
  const meta = META || { exception_severities: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'], exception_statuses: ['OPEN', 'INVESTIGATING', 'RESOLVED'] };
  openModal({
    title: 'Update exception',
    body: `<div class="form-grid">
        <div class="field"><label>Status</label>
          <select class="select" id="uExcStatus">${(meta.exception_statuses || []).map((v) => `<option value="${v}"${v === e.status ? ' selected' : ''}>${human(v)}</option>`).join('')}</select>
        </div>
        <div class="field"><label>Severity</label>
          <select class="select" id="uExcSev">${(meta.exception_severities || []).map((v) => `<option value="${v}"${v === e.severity ? ' selected' : ''}>${human(v)}</option>`).join('')}</select>
        </div>
      </div>
      <div class="field"><label>Description</label><textarea class="textarea" id="uExcDesc">${esc(e.description || '')}</textarea></div>`,
    onOk: async () => {
      await api('/exceptions/' + e.id, {
        method: 'PATCH',
        body: {
          status: document.getElementById('uExcStatus').value,
          severity: document.getElementById('uExcSev').value,
          description: document.getElementById('uExcDesc').value.trim(),
        },
      });
      toast('Exception updated.', 'success');
      if (reload) await reload();
    },
  });
}

async function viewShipmentDetail(id) {
  setPage('Shipment', 'Loading…');
  viewEl.innerHTML = loadingHtml();
  try { await ensureMeta(); } catch (e) { /* labels fall back */ }

  let res;
  try {
    res = await api('/shipments/' + id);
  } catch (e) {
    if (e.status === 404 || e.status === 403) {
      setPage('Shipment', '');
      viewEl.innerHTML = errorCard(e.status === 403 ? 'Access denied' : 'Shipment not found', errMsg(e));
      return;
    }
    throw e;
  }

  const s = res.shipment || {};
  const tracking = res.tracking || [];
  const eta = res.eta || {};
  const staff = isStaff();
  setPage(s.shipment_number, `${s.origin ? s.origin.name : '?'} → ${s.destination ? s.destination.name : '?'}`);

  const advance = staff && (s.next_statuses || []).length
    ? s.next_statuses.map((st) => `<button type="button" class="btn btn-primary btn-sm" data-advance="${st}">${icon('check')} Mark ${esc(statusLabel(st))}</button>`).join('')
    : '';

  viewEl.innerHTML = `
    <div class="flex between items-center wrap" style="margin-bottom:14px;gap:10px">
      <a href="#/shipments" class="btn btn-ghost btn-sm">‹ Back to shipments</a>
      <div class="detail-actions">
        ${advance}
        ${staff ? `<button type="button" class="btn btn-sm" id="btnAddTracking">${icon('plus')} Tracking</button>
          <button type="button" class="btn btn-sm" id="btnLogException">${icon('alert')} Exception</button>
          <button type="button" class="btn btn-sm" id="btnEditShip">${icon('edit')} Edit</button>
          <button type="button" class="btn btn-sm btn-danger" id="btnDeleteShip" title="Delete shipment">${icon('trash')}</button>` : ''}
      </div>
    </div>

    <div class="card card-pad mb-2">
      <div class="detail-head">
        <div class="dh-main">
          <div class="flex items-center gap-2 wrap">
            <h1>${esc(s.shipment_number)}</h1>
            ${statusBadge(s.current_status)}
            ${delayBadge(s)}
            ${s.open_exceptions_count ? `<span class="badge badge-high">${s.open_exceptions_count} open exception${s.open_exceptions_count === 1 ? '' : 's'}</span>` : ''}
          </div>
          <div class="route-line">
            <strong>${esc(s.origin ? s.origin.name : '?')}</strong> <span class="text-muted">(${esc(s.origin ? s.origin.code : '?')})</span>
            &nbsp;→&nbsp;
            <strong>${esc(s.destination ? s.destination.name : '?')}</strong> <span class="text-muted">(${esc(s.destination ? s.destination.code : '?')})</span>
          </div>
          <div class="small text-muted mt-1">${esc(s.lane_region || 'Unassigned lane')} · ${esc(s.carrier ? s.carrier.name : 'No carrier')} · Customer: ${esc(s.customer ? s.customer.name : '—')}</div>
        </div>
      </div>
      ${stepperHtml(s.current_status)}
    </div>

    <div class="detail-grid">
      <div>
        <div class="card mb-2">
          <div class="card-head"><h3>Live route</h3><span class="sub">${esc(s.latest_tracking ? (s.latest_tracking.location_name || 'In transit') : 'Awaiting first scan')}</span></div>
          <div style="padding:14px"><div id="detailMap" style="height:320px;border-radius:12px"></div></div>
        </div>

        <div class="card mb-2">
          <div class="card-head"><h3>Tracking timeline</h3><span class="sub">${tracking.length} event${tracking.length === 1 ? '' : 's'} · newest first</span></div>
          <div class="card-pad">
            ${tracking.length ? `<div class="timeline">${tracking.slice().reverse().map(timelineItem).join('')}</div>` : '<div class="small text-muted">No tracking events yet.</div>'}
          </div>
        </div>

        <div class="card">
          <div class="card-head"><h3>Cargo items</h3><span class="sub">${(s.items || []).length} line item${(s.items || []).length === 1 ? '' : 's'}</span></div>
          ${(s.items || []).length ? `<div class="table-wrap"><table class="table">
            <thead><tr><th>Description</th><th>Qty</th><th>Weight</th><th>HS code</th></tr></thead>
            <tbody>${s.items.map((i) => `<tr class="no-hover">
              <td>${esc(i.description)}</td>
              <td>${esc(i.quantity || '—')}</td>
              <td>${i.weight_kg != null ? esc(num(i.weight_kg, 1)) + ' kg' : '—'}</td>
              <td class="mono">${esc(i.hs_code || '—')}</td>
            </tr>`).join('')}</tbody>
          </table></div>` : '<div class="empty small">No items recorded.</div>'}
        </div>
      </div>

      <div>
        <div class="card mb-2">
          <div class="card-head"><h3>ETA intelligence</h3><span class="sub">Deterministic rules</span></div>
          <div class="card-pad">${etaHtml(eta)}</div>
        </div>
        <div class="card mb-2">
          <div class="card-head"><h3>Shipment details</h3></div>
          <div class="card-pad info-list">${infoRows(s)}</div>
        </div>
        <div class="card mb-2">
          <div class="card-head"><h3>Exceptions</h3>${staff ? `<button type="button" class="btn btn-sm" id="btnExc2">${icon('plus')} Log</button>` : ''}</div>
          <div class="card-pad">${exceptionsCardHtml(s, staff)}</div>
        </div>
        <div class="card">
          <div class="card-head"><h3>Weather at current position</h3><span class="sub">Open-Meteo</span></div>
          <div class="card-pad" id="weatherBox"><div class="small text-muted">Loading weather…</div></div>
        </div>
      </div>
    </div>`;

  if (staff) {
    const addTrk = document.getElementById('btnAddTracking');
    if (addTrk) addTrk.addEventListener('click', () => openTrackingModal(s).catch((e) => toast(errMsg(e), 'error')));

    const logExc = document.getElementById('btnLogException');
    if (logExc) logExc.addEventListener('click', () => openExceptionModal(s.id, () => viewShipmentDetail(s.id)).catch((e) => toast(errMsg(e), 'error')));
    const logExc2 = document.getElementById('btnExc2');
    if (logExc2) logExc2.addEventListener('click', () => openExceptionModal(s.id, () => viewShipmentDetail(s.id)).catch((e) => toast(errMsg(e), 'error')));

    const editBtn = document.getElementById('btnEditShip');
    if (editBtn) editBtn.addEventListener('click', () => { location.hash = '#/shipments/' + s.id + '/edit'; });

    const delBtn = document.getElementById('btnDeleteShip');
    if (delBtn) delBtn.addEventListener('click', () => {
      confirmAction('Delete shipment', `Permanently delete ${s.shipment_number}? This cannot be undone.`, async () => {
        await api('/shipments/' + s.id, { method: 'DELETE' });
        toast('Shipment deleted.', 'success');
        location.hash = '#/shipments';
      }, { okLabel: 'Delete' });
    });

    $$('[data-exc-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const eid = Number(btn.getAttribute('data-exc-edit'));
        const ex = (s.exceptions || []).find((x) => x.id === eid);
        if (ex) editExceptionModal(ex, () => viewShipmentDetail(s.id));
      });
    });

    $$('[data-advance]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const st = btn.getAttribute('data-advance');
        confirmAction('Update status', `Move ${s.shipment_number} to “${statusLabel(st)}”? The transition is validated by the server.`, async () => {
          await api('/shipments/' + s.id + '/tracking', { method: 'POST', body: { status: st } });
          toast(`Shipment moved to ${statusLabel(st)}.`, 'success');
          await viewShipmentDetail(s.id);
          refreshNotifBadge();
        }, { okLabel: 'Mark ' + statusLabel(st), danger: false });
      });
    });
  }

  renderDetailMap(s);
  loadWeather(s);
}

/* ------------------------- shipment create/edit ------------------------- */

function addItemRow(item) {
  const wrap = document.getElementById('itemsList');
  if (!wrap) return;
  const row = document.createElement('div');
  row.className = 'item-row';
  row.style.cssText = 'display:grid;grid-template-columns:2.2fr .7fr 1fr 1fr auto;gap:8px;margin-bottom:8px;align-items:end';
  row.innerHTML = `
    <input class="input item-desc" placeholder="Description" value="${esc(item && item.description || '')}">
    <input class="input item-qty" type="number" min="1" placeholder="Qty" value="${esc(item && item.quantity != null ? item.quantity : 1)}">
    <input class="input item-weight" type="number" step="0.01" min="0" placeholder="Weight kg" value="${esc(item && item.weight_kg != null ? item.weight_kg : '')}">
    <input class="input item-hs" placeholder="HS code" value="${esc(item && item.hs_code || '')}">
    <button type="button" class="btn btn-danger btn-sm item-del" title="Remove">${icon('trash')}</button>`;
  row.querySelector('.item-del').addEventListener('click', () => row.remove());
  wrap.appendChild(row);
}

async function viewShipmentForm(id) {
  const editing = !!id;
  setPage(editing ? 'Edit shipment' : 'New shipment', editing ? 'Update shipment details' : 'Create a shipment on any lane');
  viewEl.innerHTML = loadingHtml();
  const lookups = await ensureLookups();

  let s = {};
  if (editing) {
    const res = await api('/shipments/' + id);
    s = res.shipment || {};
  }

  const customers = lookups.customers || [];
  const carriers = lookups.carriers || [];
  const locations = lookups.locations || [];
  const lanes = lookups.lanes || [];
  const now = Date.now();
  const iso = (days) => toLocalInput(new Date(now + days * 86400000));

  const v = {
    customer: s.customer && s.customer.id ? s.customer.id : (customers[0] ? customers[0].id : ''),
    carrier: s.carrier && s.carrier.id ? s.carrier.id : (carriers[0] ? carriers[0].id : ''),
    origin: s.origin ? s.origin.id : '',
    dest: s.destination ? s.destination.id : '',
    cargo: s.cargo_type || '',
    weight: s.weight_kg != null ? s.weight_kg : '',
    volume: s.volume_m3 != null ? s.volume_m3 : '',
    dep: s.expected_departure ? toLocalInput(s.expected_departure) : iso(0),
    arr: s.expected_arrival ? toLocalInput(s.expected_arrival) : iso(3),
    eta: s.estimated_arrival ? toLocalInput(s.estimated_arrival) : '',
    threshold: s.delay_threshold_hours != null ? s.delay_threshold_hours : 24,
    lane: s.lane_region || '',
    ref: s.reference || '',
    notes: s.notes || '',
  };

  const locOptions = locations.map((l) => `<option value="${l.id}">${esc(l.name)} (${esc(l.code)}) — ${esc(l.country)}</option>`).join('');

  viewEl.innerHTML = `
    <div style="margin-bottom:14px">
      <a class="btn btn-ghost btn-sm" href="${editing ? '#/shipments/' + id : '#/shipments'}">‹ ${editing ? 'Back to shipment' : 'Back to shipments'}</a>
    </div>
    <div class="card card-pad">
      <form id="shipForm">
        <div id="formError" class="error-text mb-2"></div>
        <div class="form-grid">
          <div class="field"><label>Customer *</label>
            <select class="select" id="fCustomer" required>
              ${customers.map((c) => `<option value="${c.id}"${String(v.customer) === String(c.id) ? ' selected' : ''}>${esc(c.name)}${c.company ? ' — ' + esc(c.company) : ''}</option>`).join('')}
            </select>
          </div>
          <div class="field"><label>Carrier</label>
            <select class="select" id="fCarrier">
              <option value="">— None —</option>
              ${carriers.map((c) => `<option value="${c.id}"${String(v.carrier) === String(c.id) ? ' selected' : ''}>${esc(c.name)} (${esc(c.mode)})</option>`).join('')}
            </select>
          </div>
          <div class="field"><label>Origin *</label>
            <select class="select" id="fOrigin" required>
              <option value="">Select origin</option>
              ${locations.map((l) => `<option value="${l.id}"${String(v.origin) === String(l.id) ? ' selected' : ''}>${esc(l.name)} (${esc(l.code)}) — ${esc(l.country)}</option>`).join('')}
            </select>
          </div>
          <div class="field"><label>Destination *</label>
            <select class="select" id="fDest" required>
              <option value="">Select destination</option>
              ${locOptions}
            </select>
          </div>
          <div class="field"><label>Cargo type *</label>
            <input class="input" id="fCargo" value="${esc(v.cargo)}" placeholder="e.g. Consumer Electronics" required>
          </div>
          <div class="field"><label>Reference</label>
            <input class="input" id="fRef" value="${esc(v.ref)}" placeholder="e.g. PO-2026-001">
          </div>
          <div class="field"><label>Weight (kg)</label>
            <input class="input" type="number" step="0.01" min="0" id="fWeight" value="${esc(v.weight)}">
          </div>
          <div class="field"><label>Volume (m³)</label>
            <input class="input" type="number" step="0.01" min="0" id="fVolume" value="${esc(v.volume)}">
          </div>
          <div class="field"><label>Expected departure *</label>
            <input class="input" type="datetime-local" id="fDep" value="${esc(v.dep)}" required>
          </div>
          <div class="field"><label>Expected arrival *</label>
            <input class="input" type="datetime-local" id="fArr" value="${esc(v.arr)}" required>
          </div>
          <div class="field"><label>Estimated arrival</label>
            <input class="input" type="datetime-local" id="fEta" value="${esc(v.eta)}">
            <div class="hint">Later than expected arrival ⇒ delayed shipment.</div>
          </div>
          <div class="field"><label>Delay threshold (hours)</label>
            <input class="input" type="number" min="1" max="720" id="fThreshold" value="${esc(v.threshold)}">
          </div>
          <div class="field"><label>Lane region</label>
            <input class="input" id="fLane" list="laneList" value="${esc(v.lane)}" placeholder="e.g. Southeast Asia → Europe">
            <datalist id="laneList">${lanes.map((l) => `<option value="${esc(l)}"></option>`).join('')}</datalist>
          </div>
          <div class="field full"><label>Notes</label>
            <textarea class="textarea" id="fNotes" placeholder="Optional operational notes">${esc(v.notes)}</textarea>
          </div>
        </div>

        <div class="flex between items-center" style="margin:8px 0 10px">
          <div style="font-weight:700;color:#fff">Cargo items</div>
          <button type="button" class="btn btn-sm" id="addItemBtn">${icon('plus')} Add item</button>
        </div>
        <div class="small text-muted" style="display:grid;grid-template-columns:2.2fr .7fr 1fr 1fr auto;gap:8px;margin-bottom:6px">
          <span>Description</span><span>Qty</span><span>Weight</span><span>HS code</span><span></span>
        </div>
        <div id="itemsList"></div>

        <div class="flex gap-2 mt-3">
          <button class="btn btn-primary" type="submit">${icon('check')} ${editing ? 'Save changes' : 'Create shipment'}</button>
          <a class="btn btn-ghost" href="${editing ? '#/shipments/' + id : '#/shipments'}">Cancel</a>
        </div>
      </form>
    </div>`;

  if (s.items && s.items.length) s.items.forEach(addItemRow);
  else addItemRow();

  const addBtn = document.getElementById('addItemBtn');
  if (addBtn) addBtn.addEventListener('click', () => addItemRow());

  const form = document.getElementById('shipForm');
  const formError = document.getElementById('formError');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    formError.textContent = '';
    const items = $$('.item-row').map((row) => {
      const desc = row.querySelector('.item-desc').value.trim();
      if (!desc) return null;
      const qty = row.querySelector('.item-qty').value;
      const wt = row.querySelector('.item-weight').value;
      const hs = row.querySelector('.item-hs').value.trim();
      return {
        description: desc,
        quantity: qty ? Number(qty) : 1,
        weight_kg: wt ? Number(wt) : null,
        hs_code: hs || null,
      };
    }).filter(Boolean);

    const worker = document.getElementById('fCarrier').value;
    const payload = {
      customer_id: Number(document.getElementById('fCustomer').value),
      carrier_id: worker ? Number(worker) : null,
      origin_location_id: Number(document.getElementById('fOrigin').value),
      destination_location_id: Number(document.getElementById('fDest').value),
      cargo_type: document.getElementById('fCargo').value.trim(),
      weight_kg: document.getElementById('fWeight').value ? Number(document.getElementById('fWeight').value) : null,
      volume_m3: document.getElementById('fVolume').value ? Number(document.getElementById('fVolume').value) : null,
      expected_departure: document.getElementById('fDep').value,
      expected_arrival: document.getElementById('fArr').value,
      estimated_arrival: document.getElementById('fEta').value || null,
      delay_threshold_hours: document.getElementById('fThreshold').value ? Number(document.getElementById('fThreshold').value) : null,
      lane_region: document.getElementById('fLane').value.trim() || null,
      reference: document.getElementById('fRef').value.trim() || null,
      notes: document.getElementById('fNotes').value.trim() || null,
      items,
    };

    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
      const res = editing
        ? await api('/shipments/' + id, { method: 'PATCH', body: payload })
        : await api('/shipments', { method: 'POST', body: payload });
      toast(editing ? 'Shipment updated.' : 'Shipment created.', 'success');
      const newId = res && res.data ? res.data.id : (res && res.id ? res.id : id);
      location.hash = newId ? '#/shipments/' + newId : '#/shipments';
    } catch (err) {
      formError.textContent = errMsg(err);
      btn.disabled = false;
    }
  });
}

/* ----------------------------- exceptions ----------------------------- */

async function viewExceptions(params) {
  setPage('Exceptions', 'Detect, investigate and resolve shipment exceptions');
  viewEl.innerHTML = loadingHtml();
  const meta = await ensureMeta();

  const o = {};
  ['status', 'severity', 'type', 'page', 'per_page'].forEach((k) => {
    const v = params.get(k);
    if (v) o[k] = v;
  });
  if (!o.per_page) o.per_page = '15';

  const res = await api('/exceptions', { query: o });
  const rows = res.data || [];
  const pg = res.meta || res;
  const staff = isStaff();

  const statusOpts = (meta.exception_statuses || []).map((v) => `<option value="${v}"${o.status === v ? ' selected' : ''}>${human(v)}</option>`).join('');
  const sevOpts = (meta.exception_severities || []).map((v) => `<option value="${v}"${o.severity === v ? ' selected' : ''}>${human(v)}</option>`).join('');
  const typeOpts = Object.entries(meta.exception_types || {}).map(([k, v]) => `<option value="${k}"${o.type === k ? ' selected' : ''}>${esc(v)}</option>`).join('');

  viewEl.innerHTML = `
    <div class="card card-pad mb-2">
      <form id="excFilters" class="filters">
        <div class="field"><label>Status</label><select class="select" id="eStatus"><option value="">All statuses</option>${statusOpts}</select></div>
        <div class="field"><label>Severity</label><select class="select" id="eSev"><option value="">All severities</option>${sevOpts}</select></div>
        <div class="field"><label>Type</label><select class="select" id="eType"><option value="">All types</option>${typeOpts}</select></div>
        <div class="field"><label>Per page</label><select class="select" id="ePer">${[15, 30, 50].map((n) => `<option value="${n}"${String(o.per_page) === String(n) ? ' selected' : ''}>${n}</option>`).join('')}</select></div>
        <button class="btn btn-primary" type="submit">${icon('search')} Apply</button>
        <button class="btn btn-ghost" type="button" id="resetExc">${icon('refresh')} Reset</button>
      </form>
    </div>

    <div class="card">
      <div class="card-head">
        <div><h3>Shipment exceptions</h3><div class="sub">${pg.total || 0} exception${pg.total === 1 ? '' : 's'} recorded</div></div>
        ${staff ? `<span class="sub">Click a shipment to log or update exceptions</span>` : '<span class="sub">Read-only</span>'}
      </div>
      <div class="table-wrap">
        ${rows.length ? `<table class="table">
          <thead><tr><th>Shipment</th><th>Type</th><th>Severity</th><th>Status</th><th>Detected</th><th>Resolution</th><th>By</th><th></th></tr></thead>
          <tbody>${rows.map((e) => `<tr class="no-hover">
            <td><a href="#/shipments/${e.shipment_id}" class="mono">${esc(e.shipment_number || '—')}</a><div class="small text-muted">${esc(e.route || '')}</div></td>
            <td>${esc(exTypeLabel(e.type))}</td>
            <td>${severityBadge(e.severity)}</td>
            <td>${exceptionStatusBadge(e.status)}</td>
            <td class="small">${fmtDateTime(e.detected_at)}</td>
            <td class="small">${e.resolution_hours != null ? esc(e.resolution_hours) + 'h' : '<span class="text-muted">—</span>'}</td>
            <td class="small">${esc(e.created_by || '—')}</td>
            <td style="text-align:right">${staff ? `<button type="button" class="btn btn-sm btn-ghost" data-exc-update="${e.id}">${icon('edit')} Update</button>` : ''}</td>
          </tr>`).join('')}</tbody>
        </table>` : `<div class="empty">${icon('alert')}<div style="color:#fff;font-weight:700;margin-bottom:4px">No exceptions match</div><div class="small">Adjust the filters to see more.</div></div>`}
      </div>
      ${paginationHtml(pg)}
    </div>`;

  const form = document.getElementById('excFilters');
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const q = {
      status: document.getElementById('eStatus').value,
      severity: document.getElementById('eSev').value,
      type: document.getElementById('eType').value,
      per_page: document.getElementById('ePer').value,
      page: 1,
    };
    const target = toHash('/exceptions', q);
    if (location.hash === target) router(); else location.hash = target;
  });
  const reset = document.getElementById('resetExc');
  if (reset) reset.addEventListener('click', () => { location.hash = '#/exceptions'; });

  $$('[data-page]').forEach((b) => {
    b.addEventListener('click', () => {
      if (b.disabled) return;
      const page = b.getAttribute('data-page');
      if (!page) return;
      const target = toHash('/exceptions', Object.assign({}, o, { page }));
      if (location.hash === target) router(); else location.hash = target;
    });
  });

  if (staff) {
    $$('[data-exc-update]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const eid = Number(btn.getAttribute('data-exc-update'));
        const ex = rows.find((x) => x.id === eid);
        if (ex) editExceptionModal(ex, () => viewExceptions(new URLSearchParams(location.hash.split('?')[1] || '')));
      });
    });
  }
}

/* ------------------------------ carriers ------------------------------ */

function openCarrierModal(c) {
  const editing = !!c;
  openModal({
    title: editing ? 'Edit carrier' : 'Add carrier',
    okLabel: editing ? 'Save changes' : 'Create carrier',
    body: `
      <div class="form-grid">
        <div class="field"><label>Name *</label><input class="input" id="cName" value="${esc(c && c.name || '')}" placeholder="Maersk Line"></div>
        <div class="field"><label>Code *</label><input class="input" id="cCode" value="${esc(c && c.code || '')}" placeholder="MAEU"></div>
        <div class="field"><label>Mode *</label>
          <select class="select" id="cMode">${['sea', 'air', 'land'].map((m) => `<option value="${m}"${c && c.mode === m ? ' selected' : ''}>${human(m)}</option>`).join('')}</select>
        </div>
        <div class="field"><label>Contact email</label><input class="input" type="email" id="cEmail" value="${esc(c && c.contact_email || '')}"></div>
      </div>
      <div class="field"><label>Tracking URL</label><input class="input" id="cUrl" value="${esc(c && c.tracking_url || '')}" placeholder="https://…"></div>`,
    onOk: async () => {
      const body = {
        name: document.getElementById('cName').value.trim(),
        code: document.getElementById('cCode').value.trim(),
        mode: document.getElementById('cMode').value,
        contact_email: document.getElementById('cEmail').value.trim() || null,
        tracking_url: document.getElementById('cUrl').value.trim() || null,
      };
      await api(editing ? '/carriers/' + c.id : '/carriers', { method: editing ? 'PATCH' : 'POST', body });
      toast(editing ? 'Carrier updated.' : 'Carrier created.', 'success');
      await viewCarriers();
    },
  });
}

async function viewCarriers() {
  setPage('Carriers', 'Shipping lines and freight partners in your network');
  viewEl.innerHTML = loadingHtml();
  const res = await api('/carriers');
  const rows = res.data || [];
  const admin = isAdmin();

  viewEl.innerHTML = `
    <div class="card">
      <div class="card-head">
        <div><h3>Carrier partners</h3><div class="sub">${rows.length} carrier${rows.length === 1 ? '' : 's'}</div></div>
        ${admin ? `<button type="button" class="btn btn-primary btn-sm" id="addCarrier">${icon('plus')} Add carrier</button>` : '<span class="sub">Read-only</span>'}
      </div>
      <div class="table-wrap">
        ${rows.length ? `<table class="table">
          <thead><tr><th>Code</th><th>Name</th><th>Mode</th><th>Contact</th><th>Shipments</th><th>Tracking</th>${admin ? '<th></th>' : ''}</tr></thead>
          <tbody>${rows.map((c) => `<tr class="no-hover">
            <td class="mono">${esc(c.code)}</td>
            <td><div style="font-weight:600;color:#fff">${esc(c.name)}</div></td>
            <td><span class="badge badge-muted">${esc(human(c.mode))}</span></td>
            <td class="small">${esc(c.contact_email || '—')}</td>
            <td>${esc(c.shipments_count != null ? c.shipments_count : 0)}</td>
            <td class="small">${c.tracking_url ? `<a href="${esc(c.tracking_url)}" target="_blank" rel="noopener">Open ↗</a>` : '—'}</td>
            ${admin ? `<td><div class="row-actions">
              <button type="button" class="btn btn-sm btn-ghost" data-carrier-edit="${c.id}">${icon('edit')}</button>
              <button type="button" class="btn btn-sm btn-danger" data-carrier-del="${c.id}">${icon('trash')}</button>
            </div></td>` : ''}
          </tr>`).join('')}</tbody>
        </table>` : '<div class="empty">No carriers yet.</div>'}
      </div>
    </div>`;

  const add = document.getElementById('addCarrier');
  if (add) add.addEventListener('click', () => openCarrierModal(null));

  if (admin) {
    $$('[data-carrier-edit]').forEach((b) => b.addEventListener('click', () => {
      const id = Number(b.getAttribute('data-carrier-edit'));
      const c = rows.find((x) => x.id === id);
      if (c) openCarrierModal(c);
    }));
    $$('[data-carrier-del]').forEach((b) => b.addEventListener('click', () => {
      const id = Number(b.getAttribute('data-carrier-del'));
      const c = rows.find((x) => x.id === id);
      if (!c) return;
      confirmAction('Delete carrier', `Delete ${c.name}? Existing shipments keep their history.`, async () => {
        await api('/carriers/' + id, { method: 'DELETE' });
        toast('Carrier deleted.', 'success');
        await viewCarriers();
      }, { okLabel: 'Delete' });
    }));
  }
}

/* ------------------------------ locations ------------------------------ */

function openLocationModal(l) {
  const editing = !!l;
  const types = ['port', 'airport', 'warehouse', 'hub', 'city'];
  openModal({
    title: editing ? 'Edit location' : 'Add location',
    okLabel: editing ? 'Save changes' : 'Create location',
    body: `
      <div class="form-grid">
        <div class="field"><label>Name *</label><input class="input" id="lName" value="${esc(l && l.name || '')}" placeholder="Port of Rotterdam"></div>
        <div class="field"><label>Code *</label><input class="input" id="lCode" value="${esc(l && l.code || '')}" placeholder="RTM"></div>
        <div class="field"><label>City</label><input class="input" id="lCity" value="${esc(l && l.city || '')}"></div>
        <div class="field"><label>Country *</label><input class="input" id="lCountry" value="${esc(l && l.country || '')}"></div>
        <div class="field"><label>Type *</label>
          <select class="select" id="lType">${types.map((t) => `<option value="${t}"${l && l.type === t ? ' selected' : ''}>${human(t)}</option>`).join('')}</select>
        </div>
        <div class="field"><label>Latitude *</label><input class="input" type="number" step="0.0001" min="-90" max="90" id="lLat" value="${esc(l && l.lat != null ? l.lat : '')}"></div>
        <div class="field"><label>Longitude *</label><input class="input" type="number" step="0.0001" min="-180" max="180" id="lLng" value="${esc(l && l.lng != null ? l.lng : '')}"></div>
      </div>`,
    onOk: async () => {
      const body = {
        name: document.getElementById('lName').value.trim(),
        code: document.getElementById('lCode').value.trim(),
        city: document.getElementById('lCity').value.trim() || null,
        country: document.getElementById('lCountry').value.trim(),
        type: document.getElementById('lType').value,
        lat: Number(document.getElementById('lLat').value),
        lng: Number(document.getElementById('lLng').value),
      };
      await api(editing ? '/locations/' + l.id : '/locations', { method: editing ? 'PATCH' : 'POST', body });
      toast(editing ? 'Location updated.' : 'Location created.', 'success');
      await viewLocations();
    },
  });
}

async function viewLocations() {
  setPage('Locations', 'Ports, airports and hubs connected on the map');
  viewEl.innerHTML = loadingHtml();
  const res = await api('/locations');
  const rows = res.data || [];
  const admin = isAdmin();

  viewEl.innerHTML = `
    <div class="card">
      <div class="card-head">
        <div><h3>Network locations</h3><div class="sub">${rows.length} node${rows.length === 1 ? '' : 's'} across the world</div></div>
        ${admin ? `<button type="button" class="btn btn-primary btn-sm" id="addLocation">${icon('plus')} Add location</button>` : '<span class="sub">Read-only</span>'}
      </div>
      <div class="table-wrap">
        ${rows.length ? `<table class="table">
          <thead><tr><th>Code</th><th>Name</th><th>City</th><th>Country</th><th>Type</th><th>Coordinates</th>${admin ? '<th></th>' : ''}</tr></thead>
          <tbody>${rows.map((l) => `<tr class="no-hover">
            <td class="mono">${esc(l.code)}</td>
            <td style="color:#fff;font-weight:600">${esc(l.name)}</td>
            <td>${esc(l.city || '—')}</td>
            <td>${esc(l.country)}</td>
            <td><span class="badge badge-muted">${esc(human(l.type))}</span></td>
            <td class="mono small">${esc(Number(l.lat).toFixed(3))}, ${esc(Number(l.lng).toFixed(3))}</td>
            ${admin ? `<td><div class="row-actions">
              <button type="button" class="btn btn-sm btn-ghost" data-loc-edit="${l.id}">${icon('edit')}</button>
              <button type="button" class="btn btn-sm btn-danger" data-loc-del="${l.id}">${icon('trash')}</button>
            </div></td>` : ''}
          </tr>`).join('')}</tbody>
        </table>` : '<div class="empty">No locations yet.</div>'}
      </div>
    </div>`;

  const add = document.getElementById('addLocation');
  if (add) add.addEventListener('click', () => openLocationModal(null));

  if (admin) {
    $$('[data-loc-edit]').forEach((b) => b.addEventListener('click', () => {
      const id = Number(b.getAttribute('data-loc-edit'));
      const l = rows.find((x) => x.id === id);
      if (l) openLocationModal(l);
    }));
    $$('[data-loc-del]').forEach((b) => b.addEventListener('click', () => {
      const id = Number(b.getAttribute('data-loc-del'));
      const l = rows.find((x) => x.id === id);
      if (!l) return;
      confirmAction('Delete location', `Delete ${l.name}? Locations used by shipments cannot be removed.`, async () => {
        await api('/locations/' + id, { method: 'DELETE' });
        toast('Location deleted.', 'success');
        await viewLocations();
      }, { okLabel: 'Delete' });
    }));
  }
}

/* -------------------------------- users -------------------------------- */

function roleBadge(role) {
  const map = { admin: 'badge-picked_up', operator: 'badge-booked', customer: 'badge-in_transit' };
  return `<span class="badge ${map[role] || 'badge-muted'}">${esc(human(role))}</span>`;
}

function openUserModal(u) {
  const editing = !!u;
  openModal({
    title: editing ? 'Edit user' : 'Add user',
    okLabel: editing ? 'Save changes' : 'Create user',
    body: `
      <div class="form-grid">
        <div class="field"><label>Name *</label><input class="input" id="uName" value="${esc(u && u.name || '')}"></div>
        <div class="field"><label>Email *</label><input class="input" type="email" id="uEmail" value="${esc(u && u.email || '')}"></div>
        <div class="field"><label>Password ${editing ? '(leave blank to keep)' : '*'}</label><input class="input" type="password" id="uPass" placeholder="${editing ? '••••••••' : 'min. 8 characters'}"></div>
        <div class="field"><label>Role *</label>
          <select class="select" id="uRole">${['admin', 'operator', 'customer'].map((r) => `<option value="${r}"${u && u.role === r ? ' selected' : ''}>${human(r)}</option>`).join('')}</select>
        </div>
        <div class="field"><label>Company</label><input class="input" id="uCompany" value="${esc(u && u.company || '')}"></div>
        <div class="field"><label>Phone</label><input class="input" id="uPhone" value="${esc(u && u.phone || '')}"></div>
      </div>`,
    onOk: async () => {
      const body = {
        name: document.getElementById('uName').value.trim(),
        email: document.getElementById('uEmail').value.trim(),
        role: document.getElementById('uRole').value,
        company: document.getElementById('uCompany').value.trim() || null,
        phone: document.getElementById('uPhone').value.trim() || null,
      };
      const pass = document.getElementById('uPass').value;
      if (pass) body.password = pass;
      await api(editing ? '/users/' + u.id : '/users', { method: editing ? 'PATCH' : 'POST', body });
      toast(editing ? 'User updated.' : 'User created.', 'success');
      await viewUsers(new URLSearchParams(location.hash.split('?')[1] || ''));
    },
  });
}

async function viewUsers(params) {
  setPage('Users', 'Manage platform access and roles');
  viewEl.innerHTML = loadingHtml();
  const role = params.get('role') || '';
  const q = params.get('q') || '';
  const res = await api('/users', { query: { role, q } });
  const rows = res.data || [];

  viewEl.innerHTML = `
    <div class="card card-pad mb-2">
      <form id="userFilters" class="filters">
        <div class="field" style="flex:1;min-width:200px"><label>Search</label><input class="input" id="uQ" value="${esc(q)}" placeholder="Name or email"></div>
        <div class="field"><label>Role</label><select class="select" id="uRoleFilter">
          <option value="">All roles</option>
          ${['admin', 'operator', 'customer'].map((r) => `<option value="${r}"${role === r ? ' selected' : ''}>${human(r)}</option>`).join('')}
        </select></div>
        <button class="btn btn-primary" type="submit">${icon('search')} Apply</button>
        <button class="btn btn-ghost" type="button" id="resetUsers">${icon('refresh')} Reset</button>
      </form>
    </div>

    <div class="card">
      <div class="card-head">
        <div><h3>Platform users</h3><div class="sub">${rows.length} account${rows.length === 1 ? '' : 's'}</div></div>
        <button type="button" class="btn btn-primary btn-sm" id="addUser">${icon('plus')} Add user</button>
      </div>
      <div class="table-wrap">
        ${rows.length ? `<table class="table">
          <thead><tr><th>Name</th><th>Role</th><th>Company</th><th>Phone</th><th>Shipments</th><th></th></tr></thead>
          <tbody>${rows.map((u) => `<tr class="no-hover">
            <td><div style="color:#fff;font-weight:600">${esc(u.name)}</div><div class="small text-muted">${esc(u.email)}</div></td>
            <td>${roleBadge(u.role)}</td>
            <td>${esc(u.company || '—')}</td>
            <td class="small">${esc(u.phone || '—')}</td>
            <td>${esc(u.shipments_count != null ? u.shipments_count : 0)}</td>
            <td><div class="row-actions">
              <button type="button" class="btn btn-sm btn-ghost" data-user-edit="${u.id}">${icon('edit')}</button>
              <button type="button" class="btn btn-sm btn-danger" data-user-del="${u.id}">${icon('trash')}</button>
            </div></td>
          </tr>`).join('')}</tbody>
        </table>` : '<div class="empty">No users match.</div>'}
      </div>
    </div>`;

  const form = document.getElementById('userFilters');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const target = toHash('/users', {
      q: document.getElementById('uQ').value.trim(),
      role: document.getElementById('uRoleFilter').value,
    });
    if (location.hash === target) router(); else location.hash = target;
  });
  const reset = document.getElementById('resetUsers');
  if (reset) reset.addEventListener('click', () => { location.hash = '#/users'; });

  document.getElementById('addUser').addEventListener('click', () => openUserModal(null));

  $$('[data-user-edit]').forEach((b) => b.addEventListener('click', () => {
    const id = Number(b.getAttribute('data-user-edit'));
    const u = rows.find((x) => x.id === id);
    if (u) openUserModal(u);
  }));
  $$('[data-user-del]').forEach((b) => b.addEventListener('click', () => {
    const id = Number(b.getAttribute('data-user-del'));
    const u = rows.find((x) => x.id === id);
    if (!u) return;
    confirmAction('Delete user', `Delete ${u.name} (${u.email})? Their shipments remain but become unassigned.`, async () => {
      await api('/users/' + id, { method: 'DELETE' });
      toast('User deleted.', 'success');
      await viewUsers(new URLSearchParams(location.hash.split('?')[1] || ''));
    }, { okLabel: 'Delete' });
  }));
}

/* ----------------------------- notifications ----------------------------- */

async function viewNotifications() {
  setPage('Notifications', 'Lifecycle updates for your shipments');
  viewEl.innerHTML = loadingHtml();
  const res = await api('/notifications');
  const items = res.data || [];

  viewEl.innerHTML = `
    <div class="card">
      <div class="card-head">
        <div><h3>Notifications</h3><div class="sub" id="notifSub">${res.unread || 0} unread · ${items.length} total</div></div>
        <button type="button" class="btn btn-sm" id="markAllPage">${icon('check')} Mark all read</button>
      </div>
      <div id="notifPageList">
        ${items.length ? items.map((n) => `<div class="notif-item ${n.is_read ? 'read' : 'unread'}" data-page-nid="${n.id}" style="padding:14px 20px">
          <span class="n-dot"></span>
          <div style="flex:1;min-width:0">
            <div class="flex between items-center wrap" style="gap:8px">
              <div class="n-title">${esc(n.title)}</div>
              <div class="flex items-center gap-1">
                <span class="tag">${esc(human(n.type || 'info'))}</span>
                ${n.shipment_id ? `<a class="btn btn-sm btn-ghost" href="#/shipments/${n.shipment_id}">Open</a>` : ''}
                <button type="button" class="btn btn-sm btn-ghost" data-notif-read="${n.id}" ${n.is_read ? 'disabled' : ''}>Mark read</button>
              </div>
            </div>
            <div class="n-msg">${esc(n.message || '')}</div>
            <div class="n-time">${fmtDateTime(n.created_at)}${n.shipment && n.shipment.shipment_number ? ' · ' + esc(n.shipment.shipment_number) : ''}</div>
          </div>
        </div>`).join('') : `<div class="empty">${icon('bell')}<div style="color:#fff;font-weight:700;margin-bottom:4px">No notifications</div><div class="small">Lifecycle updates will appear here.</div></div>`}
      </div>
    </div>`;

  function updateSub() {
    const unread = $$('.notif-item.unread').length;
    const sub = document.getElementById('notifSub');
    if (sub) sub.textContent = `${unread} unread · ${$$('.notif-item').length} total`;
    setNotifBadge(unread);
  }
  updateSub();

  $$('[data-notif-read]').forEach((b) => b.addEventListener('click', async () => {
    const id = b.getAttribute('data-notif-read');
    try {
      const r = await api('/notifications/' + id + '/read', { method: 'PATCH' });
      setNotifBadge(r.unread);
      const item = b.closest('.notif-item');
      if (item) { item.classList.remove('unread'); item.classList.add('read'); }
      b.disabled = true;
      updateSub();
    } catch (e) { toast(errMsg(e), 'error'); }
  }));

  const markAll = document.getElementById('markAllPage');
  if (markAll) markAll.addEventListener('click', async () => {
    try {
      await api('/notifications/read-all', { method: 'PATCH' });
      $$('.notif-item').forEach((x) => { x.classList.remove('unread'); x.classList.add('read'); });
      $$('[data-notif-read]').forEach((b) => { b.disabled = true; });
      setNotifBadge(0);
      updateSub();
      toast('All notifications marked as read.', 'success');
    } catch (e) { toast(errMsg(e), 'error'); }
  });
}

/* ------------------------------- audit ------------------------------- */

async function viewAudit(params) {
  setPage('Audit Logs', 'Immutable trail of every action on the platform');
  viewEl.innerHTML = loadingHtml();
  const o = {};
  ['q', 'action', 'entity_type', 'page', 'per_page'].forEach((k) => {
    const v = params.get(k);
    if (v) o[k] = v;
  });
  if (!o.per_page) o.per_page = '20';

  const res = await api('/audit-logs', { query: o });
  const rows = res.data || [];
  const pg = res.meta || res;

  viewEl.innerHTML = `
    <div class="card card-pad mb-2">
      <form id="auditFilters" class="filters">
        <div class="field" style="flex:1;min-width:200px"><label>Search</label><input class="input" id="aQ" value="${esc(o.q || '')}" placeholder="Actor, action or entity"></div>
        <div class="field"><label>Action</label><input class="input" id="aAction" value="${esc(o.action || '')}" placeholder="e.g. shipment.status_changed"></div>
        <div class="field"><label>Entity type</label><input class="input" id="aEntity" value="${esc(o.entity_type || '')}" placeholder="e.g. shipment"></div>
        <div class="field"><label>Per page</label><select class="select" id="aPer">${[20, 50, 100].map((n) => `<option value="${n}"${String(o.per_page) === String(n) ? ' selected' : ''}>${n}</option>`).join('')}</select></div>
        <button class="btn btn-primary" type="submit">${icon('search')} Apply</button>
        <button class="btn btn-ghost" type="button" id="resetAudit">${icon('refresh')} Reset</button>
      </form>
    </div>

    <div class="card">
      <div class="card-head"><div><h3>Audit trail</h3><div class="sub">${pg.total || 0} entries</div></div><span class="sub">Admin only</span></div>
      <div class="table-wrap">
        ${rows.length ? `<table class="table">
          <thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Entity</th><th>Details</th><th>IP</th></tr></thead>
          <tbody>${rows.map((a) => {
            let details = '';
            try { details = a.details ? JSON.stringify(a.details) : ''; } catch (e) { details = ''; }
            const preview = details.length > 70 ? details.slice(0, 70) + '…' : details;
            return `<tr class="no-hover">
              <td class="small">${fmtDateTime(a.created_at)}</td>
              <td><div style="color:#fff;font-weight:600">${esc(a.actor_name || (a.actor && a.actor.name) || 'System')}</div><div class="small text-muted">${esc((a.actor && a.actor.role) || '')}</div></td>
              <td><span class="tag mono">${esc(a.action)}</span></td>
              <td class="small">${esc(a.entity_type || '—')}${a.entity_id ? ' #' + esc(a.entity_id) : ''}</td>
              <td class="small mono" style="color:var(--muted);max-width:280px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${esc(details)}">${esc(preview || '—')}</td>
              <td class="small mono">${esc(a.ip_address || '—')}</td>
            </tr>`;
          }).join('')}</tbody>
        </table>` : '<div class="empty">No audit entries match.</div>'}
      </div>
      ${paginationHtml(pg)}
    </div>`;

  const form = document.getElementById('auditFilters');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = {
      q: document.getElementById('aQ').value.trim(),
      action: document.getElementById('aAction').value.trim(),
      entity_type: document.getElementById('aEntity').value.trim(),
      per_page: document.getElementById('aPer').value,
      page: 1,
    };
    const target = toHash('/audit', q);
    if (location.hash === target) router(); else location.hash = target;
  });
  const reset = document.getElementById('resetAudit');
  if (reset) reset.addEventListener('click', () => { location.hash = '#/audit'; });

  $$('[data-page]').forEach((b) => {
    b.addEventListener('click', () => {
      if (b.disabled) return;
      const page = b.getAttribute('data-page');
      if (!page) return;
      const target = toHash('/audit', Object.assign({}, o, { page }));
      if (location.hash === target) router(); else location.hash = target;
    });
  });
}

/* ----------------------------- api reference ----------------------------- */

async function viewApi() {
  setPage('API Reference', 'REST API powering this interface');
  const base = location.origin;
  const groups = [
    {
      name: 'Authentication',
      items: [
        ['POST', '/api/login', 'Obtain a Sanctum bearer token', false],
        ['POST', '/api/register', 'Register a customer account', false],
        ['GET', '/api/user', 'Current user with unread notification count', true],
        ['POST', '/api/logout', 'Revoke the current access token', true],
      ],
    },
    {
      name: 'Shipments',
      items: [
        ['GET', '/api/shipments', 'List with search, filters, sorting and pagination', true],
        ['POST', '/api/shipments', 'Create shipment (admin / operator)', true],
        ['GET', '/api/shipments/{id}', 'Detail + tracking + ETA + next transitions', true],
        ['PATCH', '/api/shipments/{id}', 'Update shipment (admin / operator)', true],
        ['DELETE', '/api/shipments/{id}', 'Delete shipment (admin / operator)', true],
        ['GET', '/api/shipments/{id}/tracking', 'Chronological tracking history', true],
        ['POST', '/api/shipments/{id}/tracking', 'Append event / advance status (validated)', true],
        ['GET', '/api/shipments/{id}/exceptions', 'Exceptions for one shipment', true],
        ['POST', '/api/shipments/{id}/exceptions', 'Log an exception', true],
      ],
    },
    {
      name: 'Operations',
      items: [
        ['GET', '/api/dashboard/stats', 'KPIs, status, carrier, severity and lane analytics', true],
        ['GET', '/api/map', 'Unified one-world map points and lanes', true],
        ['GET', '/api/exceptions', 'Paginated exceptions with filters', true],
        ['PATCH', '/api/exceptions/{id}', 'Update / resolve an exception', true],
        ['GET', '/api/carriers', 'Carriers with shipment counts', true],
        ['GET', '/api/locations', 'Network locations', true],
        ['GET', '/api/weather', 'Current weather via Open-Meteo', true],
        ['GET', '/api/meta', 'Statuses, transitions and rule config', true],
        ['GET', '/api/lookups', 'Form reference data', true],
      ],
    },
    {
      name: 'Administration',
      items: [
        ['GET', '/api/users', 'List users (admin)', true],
        ['POST', '/api/users', 'Create user (admin)', true],
        ['PATCH', '/api/users/{id}', 'Update user (admin)', true],
        ['DELETE', '/api/users/{id}', 'Delete user (admin)', true],
        ['GET', '/api/audit-logs', 'Audit trail (admin)', true],
        ['GET', '/api/notifications', 'Own notifications', true],
      ],
    },
  ];

  const groupHtml = groups.map((g) => `
    <div class="card mb-2">
      <div class="card-head"><h3>${esc(g.name)}</h3><span class="sub">${g.items.length} endpoints</span></div>
      <div class="table-wrap"><table class="table">
        <tbody>${g.items.map(([m, path, desc]) => `<tr class="no-hover">
          <td style="width:70px"><span class="method ${m.toLowerCase().split('/')[0]}">${esc(m)}</span></td>
          <td class="mono" style="color:#cfe6ff">${esc(path)}</td>
          <td class="small text-muted">${esc(desc)}</td>
        </tr>`).join('')}</tbody>
      </table></div>
    </div>`).join('');

  viewEl.innerHTML = `
    <div class="card card-pad mb-2">
      <div class="flex between items-center wrap" style="gap:10px">
        <div>
          <div style="font-size:18px;font-weight:800;color:#fff">CargoTrace REST API</div>
          <div class="small text-muted">All endpoints return JSON, use proper HTTP status codes and enforce authorization server-side.</div>
        </div>
        <span class="badge badge-in_transit">Bearer token · Sanctum</span>
      </div>
    </div>

    <div class="detail-grid">
      <div>
        ${groupHtml}
      </div>
      <div>
        <div class="card mb-2">
          <div class="card-head"><h3>Authentication</h3></div>
          <div class="card-pad">
            <p class="small text-muted" style="margin-top:0">Send the token from <span class="mono">/api/login</span> as a bearer header on every protected request.</p>
            <pre class="small mono" style="white-space:pre-wrap;background:rgba(6,11,20,.6);border:1px solid var(--border);border-radius:10px;padding:12px;color:#cfe6ff;overflow:auto">curl -X POST ${esc(base)}/api/login \\
  -H "Accept: application/json" \\
  -H "Content-Type: application/json" \\
  -d '{"email":"admin@cargotrace.test","password":"password"}'</pre>
            <pre class="small mono" style="white-space:pre-wrap;background:rgba(6,11,20,.6);border:1px solid var(--border);border-radius:10px;padding:12px;color:#cfe6ff;overflow:auto">curl ${esc(base)}/api/shipments \\
  -H "Accept: application/json" \\
  -H "Authorization: Bearer &lt;token&gt;"</pre>
          </div>
        </div>
        <div class="card mb-2">
          <div class="card-head"><h3>Status codes</h3></div>
          <div class="card-pad info-list">
            <div class="info-row"><span class="label">200 / 201</span><span class="value">OK / Created</span></div>
            <div class="info-row"><span class="label">401</span><span class="value">Unauthenticated</span></div>
            <div class="info-row"><span class="label">403</span><span class="value">Forbidden (role / ownership)</span></div>
            <div class="info-row"><span class="label">404</span><span class="value">Not found</span></div>
            <div class="info-row"><span class="label">422</span><span class="value">Validation failed</span></div>
          </div>
        </div>
        <div class="card">
          <div class="card-head"><h3>Security model</h3></div>
          <div class="card-pad small text-muted">
            <ul style="margin:0;padding-left:18px;line-height:1.8">
              <li>Sanctum bearer tokens; no secrets in the repository.</li>
              <li>Role middleware: admin, operator, customer.</li>
              <li>Customers only ever see their own shipments (server-side scope).</li>
              <li>Status transitions validated on the server; history is immutable.</li>
              <li>Mass-assignment protection via explicit <span class="mono">$fillable</span>.</li>
              <li>Validation errors return structured 422 payloads.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>`;
}

/* -------------------------------- boot -------------------------------- */

function boot() {
  if (window.Chart) {
    Chart.defaults.color = '#8ba0bf';
    Chart.defaults.font.family = 'Inter, system-ui, sans-serif';
    Chart.defaults.font.size = 11;
  }

  document.addEventListener('click', (e) => {
    const nav = e.target.closest('[data-nav]');
    if (!nav) return;
    const href = nav.getAttribute('data-nav');
    if (!href) return;
    e.preventDefault();
    location.hash = href;
  });

  window.addEventListener('hashchange', () => { router(); });
  router();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
