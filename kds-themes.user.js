// ==UserScript==
// @name         Kerrydale Street themes
// @namespace    kds-themes
// @version      1.97
// @description  Themes, taskbar, filters and scoreboard for Kerrydale Street
// @match        https://kerrydalestreet.co.uk/*
// @match        https://www.kerrydalestreet.co.uk/*
// @match        *://web.archive.org/web/*kerrydalestreet.co.uk*
// @match        *://*.web.archive.org/web/*kerrydalestreet.co.uk*
// @grant        none
// @noframes
// @run-at       document-start
// @updateURL    https://raw.githubusercontent.com/arnoldtomkins69/Kds-Advanced/refs/heads/main/kds-themes.user.js
// @downloadURL  https://raw.githubusercontent.com/arnoldtomkins69/Kds-Advanced/refs/heads/main/kds-themes.user.js
// ==/UserScript==

(() => {
// never run inside other frames
if (window.top !== window.self) return;

// ---------- Save the page's code to a file, to help fix the script ----------
// Two copies: as the forum sent it, and as it looks after this script.
// Scripts and login tokens are taken out first.
async function savePageCode(note) {
  note.textContent = 'Saving...';
  let raw;
  try {
    // on web.archive.org, "id_" after the date gives the page exactly as archived,
    // without the archive's own toolbar and changed links
    const address = /(^|\.)web\.archive\.org$/.test(location.hostname)
      ? location.href.replace(/\/web\/(\d+)[a-z_]*\//, '/web/$1id_/') : location.href;
    raw = await (await fetch(address, { credentials: 'include' })).text();
  } catch (e) {
    raw = '(could not fetch: ' + e.message + ')';
  }
  const live = document.documentElement.outerHTML;
  const token = '(?:form_token|creation_time|sid|_token|csrf[\\w-]*|token)';
  const clean = t => t
    .replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/gi, '$1</script>')
    .replace(/([?&;]sid=)[0-9a-f]{16,}/gi, '$1x')
    .replace(new RegExp('(name=["\']' + token + '["\'][^>]*?value=["\'])[^"\']*', 'gi'), '$1x')
    .replace(new RegExp('(value=["\'])[^"\']*(["\'][^>]*?name=["\']' + token + '["\'])', 'gi'), '$1x$2');
  // the site's stylesheets, so the page can be shown with its real look
  const css = [];
  const grab = (sheet, depth) => {
    let rules;
    try { rules = sheet.cssRules; } catch (e) { css.push('/* not readable: ' + sheet.href + ' */'); return; }
    css.push('/* ===== ' + sheet.href + ' ===== */');
    for (const rule of rules) {
      if (rule.styleSheet && depth < 5) grab(rule.styleSheet, depth + 1);
      else css.push(rule.cssText);
    }
  };
  [...document.styleSheets].filter(sh => sh.href).forEach(sh => grab(sh, 0));
  const text = '<!-- KDS page code: ' + location.pathname + location.search + ' -->\n' +
    '<!-- ===== AS SENT BY THE FORUM ===== -->\n' + clean(raw) +
    '\n<!-- ===== AS SHOWN, AFTER THE SCRIPT ===== -->\n' + clean(live) +
    '\n<!-- ===== STYLESHEETS ===== -->\n<style>\n' + css.join('\n') + '\n</style>';
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
  a.download = 'kds-' + ((location.pathname + location.search).replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '') || 'home') + '.txt';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  note.textContent = 'Saved to Downloads as ' + a.download;
}

// old copies of the forum on web.archive.org: change nothing, just add a save button
if (/(^|\.)web\.archive\.org$/.test(location.hostname)) {
  const addButton = () => {
    const host = document.createElement('kds-archive-save');
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        .box { position:fixed; right:10px; bottom:10px; z-index:2147483647;
          font:14px sans-serif; text-align:right; }
        button { padding:10px 14px; border-radius:10px; border:2px solid #018749;
          background:#fff; color:#018749; font:bold 14px sans-serif; }
        .note { margin-top:4px; background:#fff; color:#000; padding:2px 6px; }
        .note:empty { display:none; }
      </style>
      <div class="box"><button>💾 Save page for Claude</button><div class="note"></div></div>`;
    root.querySelector('button').onclick = () => savePageCode(root.querySelector('.note'));
    document.body.appendChild(host);
  };
  if (document.body) addButton();
  else document.addEventListener('DOMContentLoaded', addButton);
  return;
}

// ---------- Night theme: a dark theme between two times, if switched on in Settings ----------
const readJson = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } };
const clockMins = t => { const m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return m ? m[1] * 60 + +m[2] : null; };
function nightTimes() {
  const s = readJson('kdsSettings');
  const from = clockMins(s.nightFrom || '22:00'), to = clockMins(s.nightTo || '07:00');
  return s.night && from !== null && to !== null && from !== to ? { theme: s.night, from, to } : null;
}
function isNight() {
  const n = nightTimes();
  if (!n) return false;
  const d = new Date(), now = d.getHours() * 60 + d.getMinutes();
  return n.from < n.to ? now >= n.from && now < n.to : now >= n.from || now < n.to;
}
// when tonight's dark spell ends (a theme picked during it lasts until then)
function nightEnds() {
  const n = nightTimes(), end = new Date();
  end.setHours(Math.floor(n.to / 60), n.to % 60, 0, 0);
  if (end <= new Date()) end.setDate(end.getDate() + 1);
  return end.getTime();
}
function nightTheme() {
  if (!isNight()) return '';
  const pick = readJson('kdsNightPick');
  return pick.until > Date.now() && pick.theme ? pick.theme : nightTimes().theme;
}

// ---------- Cover the page until it's ready, so changes aren't seen ----------
// same colours as the themes list below
const coverColours = { 'Green & White': '#f2f7f3', Midnight: '#121212',
                       Black: '#000', Sepia: '#f4ecd8' };
const cover = document.createElement('style');
cover.textContent = 'html { background:' +
  (coverColours[nightTheme() || localStorage.getItem('kdsTheme')] || '#fff') +
  ' !important; } body { opacity:0 !important; }';
if (document.documentElement) document.documentElement.appendChild(cover);
else new MutationObserver((changes, watcher) => {
  if (!document.documentElement) return;
  watcher.disconnect();
  document.documentElement.appendChild(cover);
}).observe(document, { childList: true });
const uncover = () => cover.remove();
setTimeout(uncover, 4000);   // never leave the page hidden

function main() {
// never run inside the reply box
if (document.designMode === 'on' || document.body.isContentEditable) return;

// Paste image links between the quotes if you want
const myLogo = '';
const lolhunsUrl = 'https://groups.tapatalk-cdn.com/smilies/58782/1536808141.8519-smiley.gif';

const themes = { // name: [background, panels, text, links]
  Original: null,
  'Green & White': ['repeating-linear-gradient(#018749 0 60px,#fff 60px 120px)',
                    '#ffffff','#10251a','#067a3c'],
  Midnight: ['#121212','#1c1c1c','#e8e8e8','#ffb347'],
  Black:    ['#000000','#111111','#d0d0d0','#4ade80'],
  Sepia:    ['#f4ecd8','#fbf5e6','#3b2f20','#8a4b08'],
  Retro:    ['#ffffff','#e6e6e6','#000000','#000000'],  // the old 2005-2014 look
  Classic:  ['#ffffff','#efefef','#000000','#000000']   // closer copy of the 2008 board
};
// themes that swap the title for the old banner and change the layout
const oldLook = () => current === 'Retro' || current === 'Classic';
// Classic on a wide screen (or desktop mode) sits in a bordered box like the old board
const wide = () => window.matchMedia('(min-width: 900px)').matches;

const retroBanner = 'https://raw.githubusercontent.com/arnoldtomkins69/Kds-Advanced/refs/heads/main/kerrydale-retro-banner-cropped.png';

const pages = [ // taskbar shortcuts
  ['🏠 Home', '/'],
  ['🍀 Celtic', '/celtic-football-club-discussion-forum-f5/'],
  ['💬 Latest', '/discussion/all'],
  ['✉️ Messages', '/messages/inbox'],
  ['🔔 Alerts', '/notifications/list']
];

const hoopLogo = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200">' +
  '<rect width="200" height="200" fill="#fff"/>' +
  '<path fill="#018749" d="M0 0h200v40H0zM0 80h200v40H0zM0 160h200v40H0z"/>' +
  '<rect x="30" y="70" width="140" height="60" rx="8" fill="#fff"/>' +
  '<text x="100" y="115" font-size="44" font-family="sans-serif" ' +
  'font-weight="bold" text-anchor="middle" fill="#018749">KDS</text></svg>'
);

// ---------- Saved settings ----------
const load = (k, d) => {
  try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; }
};
const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));

const cfg = Object.assign({
  swaps: 'Football = Footy\nRangers = Sevco\nVAR = the telly',
  highlights: 'Hogh, Engels',
  board: 'on',
  noSigs: false,
  noAvatars: false,
  tapMedia: false,
  banner: '',
  bannerShow: 'all',   // 'all', 'main' or 'never'
  noTapatalk: false,
  hideMarkRead: false,
  hideMarkForums: false,
  hideTopBar: true,     // hide the forum's top bar (logo, search, account); ☰ has an Account button
  oldReactions: true,   // the forum's own smilies in place of the reaction emojis
  reactionPicks: {},    // reaction -> smiley code you chose, e.g. { sad: ':cry:' }
  markMine: true,       // green edge on my own posts and the topics I started
  night: '',            // theme to use at night ('' = off)
  nightFrom: '22:00',
  nightTo: '07:00',
  lastRead: true,       // offer a way back to where I got to in a thread
  collapseLong: true,   // fold very long posts with a "Show more" button
  fixtures: true,       // midweek / weekend fixture lists as tidy day-by-day boxes
  koZone: 'uk',         // fixture kick-off times shown in: 'uk' (as posted), 'local' (the phone's) or a place
  koHideUk: false,      // with another zone picked: leave out the "(15:00 UK)" line
  quoteAlert: true,     // mark posts that quote me
  links: [],    // your own shortcuts
  hidden: []    // taskbar buttons you've switched off
}, load('kdsSettings', {}));

const swaps = cfg.swaps.split('\n')
  .map(l => l.split('=').map(s => s.trim()))
  .filter(p => p.length === 2 && p[0]);
const highlights = cfg.highlights.split(/[,\n]/).map(s => s.trim()).filter(Boolean);

const names = Object.keys(themes);
let current = nightTheme() || localStorage.getItem('kdsTheme');
if (!names.includes(current)) current = 'Original';

// Retro and Classic give text fixed sizes; written as rem instead, they follow the forum's own
// text size setting (it sets the page's base size: 12px, the smallest, 14, 16 or 18), so at 12px they
// look exactly as before and grow in step with the forum's choice
const oldSizes = () => current === 'Retro' || current === 'Classic';
const remSize = px => +(parseFloat(px) / 12).toFixed(4) + 'rem';
const scaleFonts = css => !oldSizes() ? css : css
  .replace(/(font-size:\s*)(\d+(?:\.\d+)?)px/g, (m, a, n) => a + remSize(n))
  .replace(/(\bfont:[^;{}]*?)(\d+(?:\.\d+)?)px/g, (m, a, n) => a + remSize(n));

const set = (el, rules) => Object.entries(rules)
  .forEach(([k, v]) => el.style.setProperty(k,
    k === 'font-size' && oldSizes() && /^\d+(\.\d+)?px$/.test(v) ? remSize(v) : v, 'important'));

const logos = [...document.querySelectorAll('img[src*="tapatalk-logos"][src*="2078080"]')];
logos.forEach(img => img.dataset.old = img.src);

// ---------- Title banner ----------
function findHeader() {
  const h = [...document.querySelectorAll('h1')]
    .find(h => /kerrydale street/i.test(h.textContent));
  if (!h) return null;
  let el = h.parentElement;
  while (el && el !== document.body && !el.querySelector('img[data-old]'))
    el = el.parentElement;
  const box = el && el !== document.body ? el : h.parentElement;
  return box === document.body ? null : box;   // never the whole page
}

const header = findHeader();
const banners = cfg.banner.split('\n').map(s => s.trim()).filter(Boolean);
const phonePic = load('kdsBannerPic', '');
if (phonePic) banners.push(phonePic);
const onMain = /^\/(index\.php)?$/.test(location.pathname);

// PICTURES FOR SPECIAL DATES: ['day-month', 'image link']
const datePics = [
  ['25-05', 'https://raw.githubusercontent.com/arnoldtomkins69/Kds-Advanced/refs/heads/main/0_GP5695249.jpg']
];
const pad = n => String(n).padStart(2, '0');
const now = new Date();
// the test button in Settings pretends it's another day, for one page load
const testDate = sessionStorage.getItem('kdsTest');
if (testDate && onMain) sessionStorage.removeItem('kdsTest');
const today = (onMain && testDate) || pad(now.getDate()) + '-' + pad(now.getMonth() + 1);
const special = datePics.find(([date]) => date === today);

const hideBanner = !(testDate && onMain) &&
  (cfg.bannerShow === 'never' || (cfg.bannerShow === 'main' && !onMain));
const bannerSrc = hideBanner ? ''
  : special ? special[1]
  : banners.length ? banners[Math.floor(Math.random() * banners.length)] : '';

// takes away the picture, big logo and title, but keeps the row of icons
function removeBanner() {
  const title = [...document.querySelectorAll('h1')]
    .find(h => /kerrydale street/i.test(h.textContent));
  const icons = [...document.querySelectorAll('a[href*="/messages/"]')]
    .find(a => !bar.contains(a));
  let row = icons && icons.parentElement;
  while (row && row !== document.body && !row.querySelector('a[href*="/notifications/"]'))
    row = row.parentElement;
  if (row === document.body) row = null;

  document.querySelectorAll('body *').forEach(el => {
    if (!getComputedStyle(el).backgroundImage.includes('url(')) return;
    const box = el.getBoundingClientRect();
    if (box.top + window.scrollY > 500 || box.height < 100 ||
        box.width < window.innerWidth * 0.6) return;
    set(el, { 'background-image': 'none', 'min-height': '0', height: 'auto' });
  });

  if (title) {
    for (let el = title.parentElement; el && el !== document.body; el = el.parentElement) {
      set(el, { 'background-image': 'none', 'min-height': '0' });
      el.classList.add('kds-nobanner');
    }
    const head = findHeader();
    const wholeHead = head && !(row && (head.contains(row) || row.contains(head))) &&
      !head.querySelector('a[href*="/messages/"]');
    if (wholeHead) set(head, { display: 'none' });
    else {
      set(title, { display: 'none' });
      if (title.nextElementSibling && !title.nextElementSibling.querySelector('a[href*="/messages/"]'))
        set(title.nextElementSibling, { display: 'none' });
      logos.filter(img => title.parentElement.contains(img) ||
        img.getBoundingClientRect().width > 60)
        .forEach(img => set(img, { display: 'none' }));
    }
  }

  const css = document.createElement('style');
  css.textContent = '.kds-nobanner::before, .kds-nobanner::after { background-image:none !important; }';
  document.head.appendChild(css);
  return row;
}
let iconRow;

function paintBanner() {
  const retro = oldLook();
  // the title area takes you home too (it's the way back once the top bar is hidden)
  if (header && !header.dataset.kdsHome && current !== 'Original') {
    header.dataset.kdsHome = '1';
    header.style.cursor = 'pointer';
    header.addEventListener('click', e => {
      if (!e.target.closest('a, button, input, select, textarea')) location.href = '/';
    });
  }
  if (hideBanner || retro) {
    if (iconRow === undefined) iconRow = removeBanner();
    // the icons need a green strip on these themes
    if (iconRow && (retro || current === 'Original'))
      set(iconRow, { 'background-color': current === 'Classic' ? '#74b367'
        : retro ? '#649a6a' : '#4b8540' });
    else if (iconRow) iconRow.style.removeProperty('background-color');
    // Classic: white writing on the strip, like the old Help / Search / Members bar
    if (iconRow && current === 'Classic') {
      set(iconRow, { border: '1px solid #000', 'background-image': 'none' });
      iconRow.querySelectorAll('*').forEach(el => {
        if (el.matches('input, textarea, select, option') || el.closest('input, textarea, select')) return;
        set(el, { color: '#fff', '-webkit-text-fill-color': '#fff', 'font-weight': 'bold',
                  'background-color': 'transparent' });
      });
    }
    if (retro && !hideBanner) addRetroBanner();
    return;
  }
  if (!header || !bannerSrc) return;
  const text = { color: '#fff', '-webkit-text-fill-color': '#fff',
                 'text-shadow': '0 1px 4px #000, 0 0 8px #000' };
  set(header, { 'background-image': 'url("' + bannerSrc.replace(/"/g, '%22') + '")',
    'background-size': 'cover', 'background-position': 'center',
    'padding-top': '24px', 'padding-bottom': '24px',
    // stretch across the whole page
    'width': '100%', 'max-width': 'none', 'align-self': 'stretch',
    'box-sizing': 'border-box', 'margin-left': '0', 'margin-right': '0',
    'min-height': '220px', ...text });
  header.querySelectorAll('*').forEach(el => {
    if (el.tagName === 'IMG') {
      set(el, { width: '80px', height: '80px' });
      return;
    }
    set(el, { 'background-color': 'transparent', 'background-image': 'none', ...text });
  });
}

// ---------- Retro theme ----------
function addRetroBanner() {
  if (document.querySelector('img[data-kds-retro]')) return;
  const img = document.createElement('img');
  img.dataset.kdsRetro = '1';
  img.src = special ? special[1] : retroBanner;
  img.alt = 'Kerrydale Street';
  img.style.cssText = 'display:block;width:100%;height:auto;margin:0 auto;';
  img.onerror = () => img.remove();
  // a tap on the banner goes home, like the forum's title in its top bar
  img.style.cursor = 'pointer';
  img.addEventListener('click', () => { location.href = '/'; });
  if (header && header.parentElement) header.before(img);
  else document.body.prepend(img);
  img.addEventListener('load', fitBanner);
  fitBanner();
}

// edge to edge, with nothing white around it
function fitBanner() {
  const img = document.querySelector('img[data-kds-retro]');
  if (!img) return;
  let atTop = true;
  for (let el = img; el && el !== document.body; el = el.parentElement) {
    for (let n = el.previousElementSibling; n; n = n.previousElementSibling)
      if (n.offsetHeight && getComputedStyle(n).position !== 'fixed' &&
          (n.innerText.trim() || n.querySelector('img, svg, input, button'))) atTop = false;
    if (atTop) set(el, { 'margin-top': '0' });
    if (el !== img) {
      set(el, { overflow: 'visible' });
      if (atTop) set(el, { 'padding-top': '0' });
    }
  }
  set(img, { 'margin-left': '0', 'margin-bottom': '0', 'max-width': 'none',
             'flex-shrink': '0', 'align-self': 'flex-start' });
  if (current === 'Classic' && wide()) {
    // inside the bordered box, from one edge of it to the other
    const body = document.body;
    set(img, { width: body.clientWidth + 'px' });
    set(img, { 'margin-left': -(img.getBoundingClientRect().left -
      body.getBoundingClientRect().left - body.clientLeft) + 'px' });
  } else {
    const width = document.documentElement.clientWidth;
    set(img, { width: width + 'px' });
    set(img, { 'margin-left': -(img.getBoundingClientRect().left + window.scrollX) + 'px' });
  }
  if (header) set(header, { 'margin-top': '0', 'margin-bottom': '0', 'padding-top': '0',
                            'padding-bottom': '0', 'min-height': '0' });
  // an emptied header box would still leave a blank strip under the picture
  const blank = el => el && el !== document.body && !el.contains(img) && !el.innerText.trim() &&
    ![...el.querySelectorAll('img, svg, input, button, iframe')].some(e => e.offsetHeight);
  let empty = header;
  if (blank(empty)) {
    while (blank(empty.parentElement)) empty = empty.parentElement;
    set(empty, { display: 'none' });
  }
}

// square boxes, grey and pale green cells, dark green title bars
const retroCss = `
  body *:not(kds-score):not(kds-pager) { border-radius:0 !important; box-shadow:none !important; }
  body, body :is(p, a, span, div, li, dt, dd, h1, h2, h3, td, th):not([class*="fa"]):not([class*="icon"])
    { font-family:Verdana, Tahoma, sans-serif !important; }
  body a:not(.button):not(#x) { text-decoration:underline !important; }
  body li.row, body li.row dl, body li.row dt, body li.row dt div
    { background-color:#e6e6e6 !important; border-color:#999 !important; }
  body li.row dd, body li.row dd div
    { background-color:#d3efd3 !important; }
  body { margin-top:0 !important; }
  body li.row { margin:0 !important; border-style:solid !important;
    border-width:0 0 1px 0 !important; }
  body li.row dl { margin:0 !important; border:0 !important; }
  body li.row dt, body li.row dd
    { margin-top:0 !important; margin-bottom:0 !important;
      border-top:0 !important; border-bottom:0 !important; }
  body ul:has(> li.row) { margin:0 !important; padding:0 !important; gap:0 !important; }
  body li.row::before, body li.row::after, body li.row *::before, body li.row *::after
    { border-color:transparent !important; border-radius:0 !important; box-shadow:none !important; }
  .kds-hdr::before, .kds-hdr::after
    { background:#aed8a8 !important; border-color:#aed8a8 !important; }
  body li.header, body li.header dl, body li.header dt, body li.header dd, body li.header div
    { background-color:#aed8a8 !important; }
`;

function retroDress() {
  if (!oldLook()) return;
  const classic = current === 'Classic';
  const c = classic
    ? { bar: '#629d68', line: '#1e3a1e', post: '#efefef', grey: '#e7e7e7', green: '#cfefcf', pale: '#ffffff' }
    : { bar: '#649a6a', line: '#000', post: '#e6e6e6', grey: '#e6e6e6', green: '#d3efd3', pale: '#aed8a8' };
  const bar = { 'background-color': c.bar, 'background-image': 'none' };
  const white = { color: '#fff', '-webkit-text-fill-color': '#fff' };
  // section and thread titles become green bars
  document.querySelectorAll('h2, h3').forEach(h => {
    set(h, { ...bar, ...white, padding: '6px 8px', border: '1px solid ' + c.line });
    if (classic) set(h, { 'font-weight': 'bold', 'letter-spacing': '1px' });
    h.querySelectorAll('*').forEach(el => set(el, { ...white, 'background-color': 'transparent' }));
  });
  // posts: a ruled box
  const all = postNumbers();
  all.forEach(label =>
    set(postBox(label, all), { border: '1px solid ' + c.line, 'background-color': c.post }));

  // topic and forum lists: the pale green runs the full height of the row
  document.querySelectorAll('li.row').forEach(row => {
    const cells = [...row.querySelectorAll('dd')].filter(c => c.offsetWidth);
    if (!cells.length) return;
    const x = Math.min(...cells.map(c => c.getBoundingClientRect().left)) -
      row.getBoundingClientRect().left;
    if (x < row.offsetWidth * 0.2) return;   // cells are stacked, not side by side
    set(row, { background: classic
      // grey title cell, a thin white line, then pale green, like the old tables
      ? `linear-gradient(to right, ${c.grey} ${x - 1}px, #fff ${x - 1}px ${x}px, ${c.green} ${x}px)`
      : `linear-gradient(to right, ${c.grey} ${x}px, ${c.green} ${x}px)` });
    row.querySelectorAll('dl, dt, dd, div, span').forEach(el =>
      set(el, { 'background-color': 'transparent' }));
  });

  // column heading bars: one solid colour, no dark green edges
  const pale = { 'background-color': c.pale, 'border-color': c.pale, 'box-shadow': 'none' };
  document.querySelectorAll('li.header').forEach(head => {
    const parts = [head, ...head.querySelectorAll('dl, dt, dd, div')];
    for (let el = head.parentElement;
         el && el !== document.body && el.offsetHeight <= head.offsetHeight + 24;
         el = el.parentElement) parts.push(el);
    parts.forEach(el => { set(el, pale); el.classList.add('kds-hdr'); });
  });

  // close any space left above a row
  const lines = [...document.querySelectorAll('li.header, li.row, li[data-kds-pinhead]')]
    .filter(e => e.offsetHeight);
  lines.forEach((row, i) => {
    if (!i || !row.matches('li.row')) return;
    const gap = row.getBoundingClientRect().top - lines[i - 1].getBoundingClientRect().bottom;
    if (gap > 1 && gap < 60)
      set(row, { 'margin-top': (parseFloat(getComputedStyle(row).marginTop) - gap) + 'px' });
  });
  if (classic) classicDress(all);
}

// ---------- Classic theme: the 2008 board ----------
const classicCss = `
  /* the New Poll arrow beside NEW TOPIC: the forum draws it white, unseen on the grey */
  .newtopic-button-container .caret::after, .specialbutton .caret::after
    { border-top-color:#003000 !important; }
  /* members list: lime avatar column, the lighter box full height, white line between members (across the column too),
     rank on its own line, flag top right, PM picture bottom right */
  ul.member-card-list li.member-row { display:flex !important; align-items:stretch !important; padding:0 !important;
    margin:0 !important; gap:0 !important; position:relative !important; background:#aed9a7 !important;
    border:0 !important; border-bottom:2px solid #fff !important; min-height:0 !important; }
  ul.member-card-list li.member-row:last-child { border-bottom:0 !important; }
  ul.member-card-list li.member-row > .avatar-box { flex:0 0 auto !important; align-self:center !important;
    margin:0 12px !important; background:transparent !important; }
  ul.member-card-list li.member-row > .username-box { flex:1 1 auto !important; align-self:stretch !important;
    background:#efefef !important; margin:0 !important; padding:8px 64px 8px 10px !important; min-width:0 !important;
    position:relative !important; min-height:62px !important; box-sizing:border-box !important; }
  ul.member-card-list .username-row { display:block !important; margin:0 0 2px !important; }
  ul.member-card-list .username-row .profile-rank-name { display:block !important; background:transparent !important;
    padding:0 !important; margin:1px 0 0 !important; max-width:none !important; white-space:normal !important;
    overflow:visible !important; font-weight:normal !important; border:0 !important; height:auto !important;
    line-height:1.4 !important; }
  ul.member-card-list .username-row .user-agent-icon { margin:0 0 0 5px !important; vertical-align:middle !important; }
  ul.member-card-list img.national-flag { position:absolute !important; top:8px !important; right:8px !important;
    height:14px !important; width:auto !important; margin:0 !important; }
  ul.member-card-list .ttg-content-row-meta { background:transparent !important; }
  ul.member-card-list .message-box { position:absolute !important; right:8px !important; bottom:8px !important; z-index:2 !important;
    margin:0 !important; padding:0 !important; width:auto !important; background:transparent !important; }
  body li.row { border-color:#fff !important; }
  body li.header, body li.header * { font-weight:bold !important; }
  .kds-hdr::before, .kds-hdr::after
    { background:#fff !important; border-color:#fff !important; }
  /* column headings: white with dark green bold writing, as on the 2008 board */
  body li.header, body li.header dl, body li.header dt, body li.header dd, body li.header div
    { background-color:#fff !important; }
  body li.header, body li.header *
    { color:#003000 !important; -webkit-text-fill-color:#003000 !important; }
  body th { background-color:#fff !important; color:#003000 !important;
    -webkit-text-fill-color:#003000 !important; }
  body td { border-color:#fff !important; }
  body blockquote { background:#e7e7e7 !important; border:1px solid #999 !important;
    padding:4px 6px !important; margin:6px auto !important; }
  body blockquote cite { font-weight:bold !important; font-style:normal !important; }
  /* the old layout: bold QUOTE (name @ time) on its own, the words in a grey box below */
  body blockquote:has(> div > [data-kds-qhead]) { background:transparent !important;
    border:0 !important; padding:0 !important; width:95% !important; }
  body [data-kds-qbody] { background:#e7e7e7 !important; border:1px solid #999 !important;
    padding:4px 6px !important; }
  body blockquote.blockquote-collapse:not(.click_readmore) {
    -webkit-mask-image:linear-gradient(#000 70%, rgba(0,0,0,.25));
    mask-image:linear-gradient(#000 70%, rgba(0,0,0,.25)); }
  body [data-kds-qhead] { display:block !important; margin:0 0 2px !important;
    font:bold 11px Verdana, sans-serif !important; color:#000 !important;
    -webkit-text-fill-color:#000 !important; }
  body [data-kds-qhead] a { text-decoration:none !important; }
  /* the old dashed line above each signature */
  body .signature { border-top:0 !important; margin-top:4px !important; padding-top:0 !important; }
  body .signature::before { content:"--------------------"; display:block; margin:6px 0 2px;
    color:#000; -webkit-text-fill-color:#000; font-size:12px; }
  /* signatures were small and faded */
  body .signature, body .signature :not(img)
    { font-size:10px !important; color:#aaa !important; -webkit-text-fill-color:#aaa !important; }
  body .forum_description, body .forum-description, body .forum_description *,
    body .forum-description * { font-size:10px !important; color:#444 !important;
    -webkit-text-fill-color:#444 !important; }
  body a:not(.button):not([data-kds-btn]):hover { color:#003000 !important;
    -webkit-text-fill-color:#003000 !important; }
  body h2::before, body h3::before { content:none !important; }
  /* the picture buttons: whatever the forum puts back in them stays hidden, at once */
  body [data-kds-pic] > :not(img[data-kds-old]) { display:none !important; }
  body h2 > a, body h3 > a { display:inline !important; }
  body .forum_description a:not(#x), body .forum-description a:not(#x)
    { text-decoration:none !important; }
  body h2 a:not(.button):not(#x), body h3 a:not(.button):not(#x) { text-decoration:none !important; }
  body h2, body h3, body h2 *, body h3 * { font-size:16px !important; }
  /* phones: as wide as the banner, no white strips down the sides */
  @media (max-width: 899px) {
    body { padding-left:0 !important; padding-right:0 !important; }
    #inner-wrap { margin-left:6px !important; margin-right:6px !important; width:auto !important;
      box-sizing:border-box !important; }
  }
  @media (min-width: 900px) {
    body { max-width:1180px !important; margin:10px auto !important;
      border:1px solid #1e3a1e !important; padding-left:6px !important;
      padding-right:6px !important; box-sizing:border-box !important; }
    body, body :is(p, a, span, div, li, dt, dd, td, th, blockquote):not([class*="fa"]):not([class*="icon"])
      { font-size:11px !important; }
    /* post writing was a little bigger, with roomy lines */
    body .postbody .content, body .postbody .content :is(p, a, span, div, li):not([class*="fa"]):not([class*="icon"])
      { font-size:12px !important; line-height:160% !important; }
    body .postbody .content blockquote, body .postbody .content blockquote :is(p, a, span, div, li)
      { font-size:11px !important; line-height:140% !important; }
    body .postbody .content [data-kds-qhead] { font-size:11px !important; }
    body h2, body h3, body h2 *, body h3 * { font-size:11px !important; }
    body h2, body h3 { padding:8px 5px !important; }
  }
  /* home page forum rows on wider screens: the name and description take the free room
     (the forum's float layout left them 124px), Topics / Replies / Last Post at set widths */
  @media (min-width: 700px) {
    ul.topiclist:is(.forums, .forumsheader) dl { display:flex !important; }
    ul.topiclist:is(.forums, .forumsheader) dl > dt { flex:1 1 auto !important; width:auto !important;
      min-width:0 !important; margin-right:0 !important; float:none !important; }
    ul.topiclist:is(.forums, .forumsheader) dl > dt .list-inner { margin-right:0 !important; padding-right:12px !important; }
    ul.topiclist:is(.forums, .forumsheader) dl > dd.topics,
    ul.topiclist:is(.forums, .forumsheader) dl > dd.posts { flex:0 0 80px !important; width:80px !important; float:none !important; }
    ul.topiclist:is(.forums, .forumsheader) dl > dd.lastpost { flex:0 0 260px !important; width:260px !important;
      float:none !important; box-sizing:border-box !important; padding-left:14px !important; }
  }
`;

// the 2008 board's own button pictures (saved from web.archive.org; copies in classic-buttons/)
const oldButtons = {
  // drawn in 2008 style for the thread's own buttons (classic-buttons/t_*.png)
  subscribe: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGMAAAAZCAYAAAAlgpAyAAACZUlEQVR42u1YPUsDQRB9J1clcBAlkIBY5i+ohRa2NnZpbNRGbC30J6SxlTRqEwuxsbG1MEX0H4ilRgxIEggkVeAs4q6bdT/vluOQfXDF3Xzs3LyZnb0DPHKDIIFNnNLewxEZcTwNf43DqSfEIRaYatdeLBEA8PRgbusv7UWrOr6Kb6SM7QV18EQQPD9OsbYFqOw91NgL6rONhjwYvPeFiscrR1IiAGB1M8TTwxRrQR1nb+c+sylAs9x7+UjtzIUPTwaAvqQzbODChx/gHvkn4/KgqZwX83Njpu/hO+N/zYykXfHnVLXVxP7FoVTvvnGHyXA896xQKmL7dGdOVigVAUB6L7LX+dfFoPOvik+nr4pHSwbzhe0MJLjR12jueVSOcN+4AwAqi8oRCqWi9F5mr/LPJkikY+LfNh6ZfNDtY3F5yYwMUXWz3UI+9lRdIAL/Mr3XT4y+RvTeFDJ7lX+eCHZNfm3b+HT6qrWMOkNEUBA2lYTZYDIc0yBtiGDtbf3zRKzvblD9Tqtt5T9JPPyaiclwQUClVqXVI6oa2w7j7W38k6Tw24XKv208oh1BtmbmpylSrZVaFZValQZqW4XEB29v47/TaguTwiYtbTy8XEVqmDUZfIWkbXtb/2znROUItyfX0n2c19V1h2m8nVZbeJrKvDPY6hENUp2cTbqtPdmWeJ0knSkqApN4yVqD7t9fR/QXetpZYHO8FYEkih+irFwmM7Une7UsBpcwiZdskT9/LoLMyQAgrAp2qKnkMpmpvS4GlzCNl5CR+cyQnSRM5TpblzpZvKv/N5VT0G3KpyI3XHjkAd+ZUBvAiAFJNwAAAABJRU5ErkJggg==',
  subscribed: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGsAAAAZCAYAAAA2VdDGAAACh0lEQVR42u1YPU/cQBB9jlzdSZYOdNKdFKW8vwAUoaClobsmDaRBaVOEn0BDi2hIGlJEaWhoKaCA/IMoZT4UpNNxkqW7ypIpYM16mfXs2I4Vo33S6mTPzuzbfTs7ewY8WoOghE9a0d+jIbHSNAkfncPEC9YgXmjZwjZdKAC4Pnf39a1yy7Ii/ZR+sSq6HYxhCqXw7SLB6gZQ5O9RDdvB+P4gUy9uf03Jju9fvbMKBQAr6yGuzxOsBmMc/Dz0K/sPkalw8/1P5WB1xPBwEGtqySwJ6ojhwV8wPNou1se3R4X1Kl+37vt7+Mzy0GtW2ax6civcOMLO8a6139n+KRazee5dp9fF5t5WztbpdQHA+kz5c/E5Dlz8In5cf5exTJ7OYmlfKGqDIh9P4tz7qB/hbP8UADJb1I/Q6XWtzzb/ovj6AlJ9XOJL+djslK/OUyQWlR16tqk/w0VZRMGc7M2Pv4gncfbsCpt/UXxTKH1Mc2wpP64/N1Y8iXM8KcFENWvneBdBmCAIywllYjGbI+pHGIyGIqF0f2l8U6i1N6+zJo1fhg8AcqzBaJjxW8zmuP09lR2DrhknwWA0zHYfteukGWr6S+KrRVt6uewcX8qHOlFacxvUd7u5myRQMUx/Sfyrk0tSqDKLauNj2m2iu8w/bFosyQ5zPVYk8fXMi/oRvn74TNYRqi+XXa58r04u2Vr+X2SWvvsogpxdn5zUXx17Zp8ymU0ttgtfaiwbzye384fftGotklzfKSiC1K5TdpvN1V/VJxuHOsHx5eahH88PX4aCxsUCQN50dIJFdpvN1Z/jUCc4vtw8TLEar1m225ernfOts08Tc/XfBp8psmPQL0VrtPJoA+4Ae3dDEUl6zBoAAAAASUVORK5CYII=',
  share: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEgAAAAZCAYAAACSP2gVAAAB+ElEQVR42u1Yv2vCQBR+V25KIJAWQaGzf0MzuHTo4uLm4tK6lO4FwVkQStfiUrt06ebi0rEdSv+D0rE/qCAqBHQKpEO94y7eJS9ajU3zQYh5L/e499333p0ByJAhwxpB5nc/o0LND2W/bvy7pSIck+pK47cVLC9O0Ph9tHQw36NASBUu365SJyFO0ODlU/nCxVELTxI9g/P7ZjoJGikU1K13wPdoPCXRFpxcn6aGoB2dIy45Ikndeif9BIl4fvCAUP0lt30vVQqiGHIODkGbtKiWtJGDIgh/YMCT02/3YDaZSjbDNqHcqEg+wzYBAKTncqOyEENnj4qv8q+FoGXIcYeuZLdyFvTbPQAA7rNyFhi2KT2PP0awu7+38J7KHhU/6BdjoHoQoT/lFYW4ZSUmli8WuE21slgFPt0+KpMOi8/8+WKBqxWtIGzSq/ac2WTKlaKapI40UQXu0OUKwI4X/YZtglMrrbcHxUG+WIDB65eUJCNJR4KoFF3SQRVh41s5CwBgobzQ2/xvg6mGyTuqBMLUI9pU48PA4uvKKzGC3KHLE8L2nbAEo9Qa1uPYHFQ9LDGCxEkHd6wkFoqRp+ph/HvQJg94bLsNwqmVtCu5CTi1Eu9D8wMwSaRJlxsV5WpF+f70STouVDsGxreVf1b/M7Jv0jh+MujwDb9cIzPnm66UAAAAAElFTkSuQmCC',
  searchButton: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABsAAAAZCAYAAADAHFVeAAACJElEQVR42u2WQU8TURSFv5nSaTsgCdpgJSJVYxSs0cDGhIXAQmO6MDYmGmMIdeGf4FewMMaVazcuVFxhSIXQYkkMkiCkrSlia6HT1tKSaaczjhtkYVJobe3CeDbvbc77ck/eu+/CfzVBwt5qtoLV9mv3zHz+1yh+4S4A+7DsZqauA3Zn0+R383TIHXSOuWry7MNSa4maDEPSJSJfI9we9OF0OgkrSywGQkiGlWJPpTZYpobKHp5/wMrOCpP3JxEEgShxPK7L9A9cZHrmFe2Kxqoaq+oX64luOjKNf8zPOjGClTBZLUtBKwBwbXiURCF5oL8u2PETLr7Z0uT1PFbTimw6sGOjzziJBQtHu4/VFmMtEm0WymhISNiQOIsbYe/1aJrGD8FsXmXJXAIdHQkr54QziKKIxWJB13WUYobt9FZzYCOlXjKvUyyuBKkIOrquYxgGqqoS/B7mY3QZSW1rPMaRUi/ltSlGu+wEpkSUcYX1HjeyJJPbyRGLR/m8GkFydjQGGy33UVh7yqNbF1iY36QcekEqNEGsM4JaUbGbdlz27kNBh8JGSqcofHrMuNfN7Nw2b95tcXrIy4ZTBQSskowBJFDq6yC/66rioJR8wr3rfQTmt5lZ2KTrio+458gf98iqFyTy4S1mSSO8uMXcUpL2gZsNgQ6EeYZ9LH+Refm+iKPfS3Kwu+HuXzXGgJyCOzcA2GjSVyPSQv27sJbOIC2drn4CjxHElPin6BQAAAAASUVORK5CYII=',
  tools: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABsAAAAZCAYAAADAHFVeAAAAqElEQVR42mNgGAVUAIxQ+j897GKBseb/X0kzWxIZwxkYGBgY4Ja9e/yW5l6DW/bixlP6WfaWDj5jomdqHLVs6FnGgk1wa8cGhm/vv8L5XILcDN4VASSLE2UZAwMDw6fXn+BsPlE+hndP3pIsLiQjPJLjjIGBgUFCTRIlDsgVx1rFJM3NQJGAxQUyEJIRJlmcgYGBYV7yDNQqBpdCSsVHS5Ch3Qaha+sKADoaQBC2+HZ9AAAAAElFTkSuQmCC',
  jumpTo: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFoAAAAZCAYAAACxZDnAAAACpElEQVR42u2Zv04bQRDGv42usiVLToQEUkrEE1BAQWOXNHRpaGKEBG/AI/gNQmNHkXARuSESlOfCFCSSq1QEpUDBia2AjWSJVJYuRbSnubvZP3dngxTvV3E7s3Pr334e7x2Ak9P/JGGRE8y5/kKB1sL0fT914Wq16ugSzp78633wMRJ5K95EriuVinXVTqeTGIvXXxRJjiHo8e2IBUOB7zUPlQUbtXdauPH6i6YQ9PDqp7E7czB1Gv+4B4QAEGB49cuBBoBRzHEB8zumczS3GYNvg3C3nKNVbry9t2oPkY4vRCSHq+FAW8jG0UKITKcUB1rhaCH4I3Iw9SA8d7SbqaODqaeBPbWue14/xZ+HRwBAoVwEgFTX20c72hpUMt+0Dt08Lk9XN5ejm3vH+sfJqQfhHaPWOLCqPbmbAABKSyUUysVU1/KDq3KoZL4KCjdHzhv3R7g8uYjcy7ZuLkd/6apdu1GBNeQ8mtxNUFoqKQFR8MPrQZg/7o/w8vWrRO7y2sq/4+71IDK3UC4mIHN1VbBzOXqDeVj83AE7Pm/YJqlaAtX20U7oWqrN3S0AwOXJRQKy3BzTJmZ2tHTr1w999LpnESdn6clZJd2sczUdp4A4cS5XjdMNmNupQ6r+u45e9wy+70deJJnaBueMrFpeW9HWoPcolIshoLySgG2+LV6WG1Bn9z59T8TT9mbTQk3xzd0to6vicFXOtdlU2iZsTWMEXWscoHXTRqvZZuPr+6tY319F66adCjBdMOc8UzyLssKlPfy8fqpdm+rb4uEZRBccP4vSvqeK0xgFHx/jctIYgZtrs3ZuQ8MX/09xFEu8T+mPtM7TxeMxbiyPo7n6adYee94Qz+Jo2w+ui3OxvK1hVmvj9MK9hXgaWf3P0GlmnJ3mrb8/UXsYw1XJrQAAAABJRU5ErkJggg==',
  quote: 'data:image/gif;base64,R0lGODlhQAAZANUuAGKdaAAAAP///729vQ0UDZ//qXS6e43ilhclGDVUOCM5Jo3ilTtePgUJBkFpRVCBVXS6fD1iQR4xIDJQNZrVoIeHh43hljBOMzFPNEdzTCg/Ki5KMU9SVyxGLnW6eyE2Iy1JMDpdPiU6JxEbEnS7eyY8KJOTk3S7fDJRNa+vry44RI3hlStFLjQ+TAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACH5BAEAAC4ALAAAAABAABkAAAb/QJdwSCwaj8ikcikMOJ/QKHNKVQYG2Kw2G6h6q9CBYEwuCwbRtHrNbjcLhasAQK8DyGi4fs/v+/9/XS4BFgdyZmZoBwsLFiuLCweSk5GTiwcWkYyWnJ0LggEGHnIAandoBgYQqqkQq6ker6mzrbW0J7OyJKmgdIdXWgFjaHbFxsfIyXa9pWKlFNDQAafTytbXycy/W8Jn1djg4NrOpt7h59fjiInfAAoE8AgR7gQIGO/y9PHz7/Dx/fEc+Griyxkyc3QUNCiDgAWBMRIeChChkOEGBIgkkmEwcFBBRClMVBjJoVpFARowChghMeIYBAtRqkSAAoTEEjYhfpjwoGM1tFJ2WqShI7FDhhASWyYdYxTpmAQAJEJNikCgz49mKgBzUkfiBaJjlIYd8zXqU7MCppbheLUZmToqrnCtM/NeTLErX9odw1EqWgki5rU9VEbr3DoRVBKI+UFxzJRhY/JEq1ZAwMFbsJRsh1hlWAQXy0zIkFh0TwAqOXrmO5hNMgcJLnieADtBAgana98+DQA27t62bf8uRRCdsdrDjVtjpry5cubOo4tr0qa69evYBX3Zzj1JEAA7',
  reply: 'data:image/gif;base64,R0lGODlhXQAZANUnAGKdaAAAAP///w0UDZ//qY3ilnS6e729vTVUOBclGP/8BDtePkFpRXS6fI3ilR4xICM5JgUJBhEbElCBVSU6Jz1iQStFLjJQNTFPNI3hlnW6e4zilkdzTHS7fDpdPig/KnS7eyY8KDBOMyxGLiE2Iy1JMI3hlQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACH5BAEAACcALAAAAABdABkAAAb/wJNwSCwaj8ikcslsKgPQqHTqrFqv1sBhy+1yA9iw2DmNHgTotFpwKLvf8Lh87hYGCPi8VgDo+wFpbXmDhIWGh4iJioRgJwEZBZEFGXtra20mBQ4OkpKcnZwZnJudpaafpZwbqJqskquSjQEGGgYGDQ17f7tsAQ22uLa0v8LFt8DGHcLEBiDIwsq3xMzHxs+yuwCVloEB2d/g4eLj5LvY5mfhveXs7e7i53/baVFobe/4+ezxfrryCt7W6RtIUJ6dbPPQBABoz9s3CAMSMAAAcUDEChQtXtxV0WICDB0jhvwIUWKfkiAjTuzDj2W6fwHvfRuARgQAmmkSWMCJJgFG/z880UgIKoDoUDQI+uB8gDMpy4PoFEoBKOVhhJ47hQrFKaHnyptomKJZSoLCUpxN+yQYe1XAgn5Q5aVbqKCu3boOdwUVK4DvWaRA2Y4dqxNt27QAKqxNc2ECXEcIzwiYQjVKNghtt4ZFuxmw0jV80ZhdM1qAUwAecI5w/DhvP8l8WFYGR7Roz8O30bz9LKBr76UUsgoIgWBBajQl/iBuHdnSQijh/toW0LZ028aB+3IuOuCo6eweJy5/ChmdlzbQwy3+sHgxmguK1WD3s779msW7AbjXrZ+/wfLywDEOA8VxQOACBCJQnGMJLrjLgQYW16CEDvYx4QIMVshcQRx26BtOSx6GKOKGI5Yooix0pKjiiiyqOMaLMMZIRBAAOw==',
  topic: 'data:image/gif;base64,R0lGODlhXQAZANUvAGKdaP///wAAAA0UDZ//qY3ilnS6e729vRclGDVUODtePnS6fCM5JkFpRY3ilVCBVQUJBj1iQR4xIDpdPixGLoeHhxEbEiU6Jyg/KjFPNEdzTI3hlnS7fE9SVyY8KHW6ezBOMzJQNYziljhbPCE2I5OTky1JMC44RDNTNzQ+THS7eytELStFLq+vr43hlQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACH5BAEAAC8ALAAAAABdABkAAAb/wJdwSCwaj8ikcslsKgXQqHTqrFqvVsFhy+1yBdiw2DmNHgLotDpwKLvf8Lh87hYKCPi8NgDo+wFpbXmDhIWGh4iJioRgLwIbBZEFG3tra20uBQ4OkpKcnZwbnJudpaafpZwiqJqskquSjQIGHwYGCwt7f7tsAgu2uLa0v8LFt8DGHMLEBirIwsq3xMzHxs+yuwCVloEC2d/g4eLj5LvY5mfhveXs7e7i53/b3Ovv9vfl8X664PX4/wD32ck2j1ubPwwGDECQkKFChQ4RZGg4cWEDPwkfLowAIOPGjholNuToEcFFbQPR8el30M+ANC8DxISJRkJMm2gS+EFgaQUD/whqELCYicZCzAs/1Sjoo4/pmTUtSlSY2sGbyzRAZdYkgYGnzKwDsi7t08BETA8okgboWvRmzJgIslJIoOAB05Ty0v1JUeYPUTRvEYyY8DcNBbt+cwKISUEDYcCAwUIOcNgc3n1P1VTQ0sbq1TVElxZWvCumzpgg+rxdc2F1gNSWHRHM7OeEFijZXGsNIOECR6+WxiYOoNOrSMkBPNB9HMACGgQTYnvGbGkz7txFacpcONgtmsqlFUfwGhZNa9KL0ZAgb/GubHReDlSd/scr2wDA0Sy171V4ff19jKdGCAIGIJxXBOY3VlPawBFOA3RpAKECECZgYV0ATCghXYjtMi9hhxVymKGIZIkYIoYovRfQiiy2w2CLMMboHn0y1siiLHTkqOOOPOo4xo9ABklEEAA7',
  // drawn in the same style for the buttons the old board didn't have
  replyPost: 'data:image/gif;base64,R0lGODlhSQAZAIMAAP/////8BJ//qY3ilr29vXW6e2KdaFCBVRclGP8A/w0UDQAAAAAAAAAAAAAAAAAAACH5BAEAAAkALAAAAABJABkAQAj/ABMIHEiwoMGDCBMqXIhwgYGHEBcQAACx4kMABBxa3Mixo8ePDxcI1FhRIsWQATQuCJCSIwIAABTAVIDgZcyaB2zSxKnzQMWePkMyHEq0qNGCCwQoXWqSI0yMSZdKnUq1qtWrU0UmIBlxooGVLMOG5QrR5tOdT2eaVdvzoc62X0eCnLvxgN27ePPirag36N6ICSUSGEy48GCtRxMTXVCgseOmHaE6nky5suXLmCtrJfvVK0qSUOmKHr1xc2mvYMWOdTlT5s3WCHK2VjszaM20NIOatijYMOEFwDkbeEsbN9zhaWP6PB53K+nn0KEjNhi8uvXgirMzvA58YvLkGbmLph9Pvnz1kQPSqzf5PW1G9fDjy59Pv7783SW9t4eZMbp/j/h1ldwC4An3n38BhqQfWNy5pMCDDyIwHIQRIkAhTRNi6FaFEQLmHG8TpaYaS8IR99pNNZlIU21uzaacUB/m9xSDwZHImnFrKSAbjiy69ZZdMHLG3owz2riRijpVWNtdSWrIXIJfmQecSylWaeWVQQ2HpZY4lSTXgWCCuZmUZJZppnkJBAQAOw==',
  like: 'data:image/gif;base64,R0lGODlhOwAZAIMAAP///729vZ//qY3ilnW6e2KdaFCBVRclGP8A/w0UDQAAAAAAAAAAAAAAAAAAAAAAACH5BAEAAAgALAAAAAA7ABkAQAj/ABEIHEiwoMGDCBMqLKiggMOHCgIoUACgosWLDR9q3Mixo0cFAjNqnNiQpEmPBQ5UTGDAoUoACV6uPJBy5oGWDkEu3Mmzp0IFAoIKHSqAIgCJRJMqXcp0qE6RECVeBGDUItSaMHG+jLkywcypLHOGREnWo4GzaNOqXatWbE+jOn3KTaiAgN27eKtKxMu3r9+/gJ9yjFi1YmGqZROXFbyR8NTCV7GGlSwT5s2tMc+6jay4Y2XLX0GLtjiZcefTqD/KnTi3NUKTsGEbjk27tu3bIQfo3s17gFGJvYMLH06ct2mIEwtAhp069fGcUh8zb376ufLoGKc/PJAg5vbuB7jHThQfvrt5mpsHY7eq3eVKraG9Wt4a/mb6xhIPU03OcSv80ZkZUNlkyo1FXX9djRefTQmiVyACnFFX34QUVmihfQ9GeOCGg4V024cghohbQAA7',
  dislike: 'data:image/gif;base64,R0lGODlhTwAZAIMAAP///5//qY3ilr29vXW6e2KdaFCBVRclGP8A/w0UDQAAAAAAAAAAAAAAAAAAAAAAACH5BAEAAAgALAAAAABPABkAQAj/ABEIHEiwoMGDCBMqXMhQoIICECMqGKAAgMWLCjJqjMixo8ePIEOKhKjA4UiSD0UesJggAcuVABIcaHkApkyWBiDahPmywM4DOUk2HEq0qFGDCgIoXTqx4kWLGjUunUq1qtWrWLMqLYkgZUinFFU+lenzpcuLMm0G3cny7M2xQbl6PXnSgN27EO/m1Gu3AN+/gAMLRdjU6VONRxMrdkigseOmT6FGVeC4suXLmDNr3txYrseNhgFMnku3tGmQnkc6Jd2RbUzXLdOq1flyLFCbMvsWSH0aJM/XBn7a/v26dvHjaOOa7M28uXOuBxGPhr64OtHpkA8fxs69u/fvox0KmxhPPjvGyArIq1/Pvr379/DH85ZIET165/jpzidJMXRk0fkF+NVyqF0UVkgzxXaATjT5FBtZCS7IYFo0RZigghIRWCAAB/rG0kuwwbaWcW7VBCJQg7H2GVRiHfdWWsPhRBtyuQUHV4ZdCThjibCV2BaMLoL4o4S7aZhfTUgCFRySSybZZJJQRiklikXmqOOVAcoF3pZcdullSQEBADs=',
  folderNew: 'data:image/gif;base64,R0lGODlhEAAQAIUAAP/8BNLmz87jyobKe4PKd4HJdX3JdYDIdH7Hcn3GcnzFcHvEb3jCbHXCcXfAa3S+aHG8ZW65Ymy3YGm1XXG0Z2+yZG2wYmqvYGWyWWOwV2CuVGWrWmOpWGCnVF2rUVqpTl+mU1ilTFahSVWkSVKgRlGdRk6dQluaTlOZSU+aRU2ZQ0eZPl6XT2WSU1yNT1uNTFeKSleHSVN7Qkt5OlB1QUx1PVZyS01xQUpvQUZzOkRzNUVtN/8A/wAAAAAAAAAAACH5BAEAADwALAAAAAAQABAAQAjBAHkIHDiQxgwePQbaOAHjwAEGDyBIwKDhA4mBOUysSLHBxQACBxT0AEAyIQ8aLCZq8BDCAggOAQjyuIHDQIMaNVagkDGyJI8cK1oUGIpggQMIESaYFCgjBsSkGTx8GEHChEwRGihw2CBAptcZNwTS2IECxUiTOA4YUFFCRQoYA3qSBNDjhoiOBIgqgHhW4I4SLoYmMCqR4sWBOl7sfZCU4tQSBHe8QDohaogRF0BYHSgjhOMKHTbE9MqDxAaupAcGBAA7',
  folderOld: 'data:image/gif;base64,R0lGODlhEAAQAIUAANLmz87jytXW1IbKe4PKd4HJdYDIdH3JdX7Hcn3GcnzFcHvEb3jCbHvBcHXCcXfAa3S+aHG8ZV7EX265Ymy3YGm1XXG0Z2+yZGWyWW2wYmqvYGWrWmOwV2CuVF2rUWOpWGCnVF+mU1qpTlilTFWkSVahSVKgRlGdRk6dQluaTlOZSU+aRU2ZQ0eZPl6XT2WSU1CYS1yNT1uNTFeKSleHSVN7Qkt5OlB1QUx1PVZyS01xQUpvQUZzOkRzNUVtN/8A/yH5BAEAAD8ALAAAAAAQABAAQAi/AH8IHDjwhg2CP3KkmGHAAAMIEShg6CDCxEAeKFqs2BBjAAEDChg0GEHwhguJHTyMyBDiAwCEOnYccIADRwsVNQRIWHGxxYsCQBEseBBhQoUSBGvQeGiUgwcRJEygQFiig4UPGwIg3GpDh8AbPlSogAFj4A4DB1icYLFihscBCaYK1FGCI4GgISFMIDHQx4kYQBMMjTjR4sAeMvIanQj1BEEfMopWcDqChIYQcgXWGMH4AogNL7f+MLEhq+iBAQEAOw==',
  locked: 'data:image/gif;base64,R0lGODlhUQAZAIMAAP/////8BMi+AJ//qY3ilnW6e2KdaFCBVRclGP8A/w0UDQAAAAAAAAAAAAAAAAAAACH5BAEAAAkALAAAAABRABkAQAj/ABMIHEiwoMGDCBMqXMiQ4AIDECMuCECxosUADyNq3Mixo8ePIDcuEJgxpEkDCAAAUHAAYsqVCBAoUKngZc2IL2kiQKkTwQGbM1e2NDCyodGjSJMeXDCgqdOmCwAwhSr1qdWrWLNq3cq1aEmJFyda/IqT5lCUQXW6TAuTZtCaKuPClbtTIsmTeA/o3TuUr16NfgMLHnyWKMOocaUqXcx4aYHHkB9HXQB5cuTLmDNr3sy5s1eOYiuGpkgWr+nTHj+LvMi6NE+hLnvanL03J8yfbn3ONgtRNeqOtoXGTFxT73C6OpMTt118qO/f0KOjLrpwgXXrjbNnv879ukrvUruLrR9Pvrz5891JEljPfv1k9u/by59Pv779+/ef90Yvvb9p/UQFIMCABBKIkX8IhgTgRAYyOOCBHMl0k0YSKjDhWhbWJGFMFnKYoYYf1mVXAqU5WGCDwPGGlnIgymZTTy7SpFZvd4nEX4Qq2mQci3+9dhtucgE5F0s0kpjgaxnGBJRsbmkoI0xAObmSTs7ViKCSWLaEZUw9bunll2D6dBaAR5b5m1fopanmmmySl0BAADs=',
  hot: 'data:image/gif;base64,R0lGODlhEAAQAIUAANLmz87jyv/8BIbKe4PKd4HJdYDIdH3JdX7Hcn3GcnzFcHvEb3jCbHXCcXfAa3S+aHG8ZW65Ymy3YGm1XXG0Z2+yZG2wYmWyWWOwV2qvYGWrWmCuVF2rUf+WFGOpWGCnVF+mU16XT2WSU1qpTlilTFuaTlyNT1uNTFeKSleHSVWkSVahSVKgRlGdRk6dQk+aRU2ZQ0eZPlCYS1N7Qkt5OlB1QUx1Pf8A/1ZyS01xQUpvQUZzOkRzNUVtN9YoFAAAACH5BAEAADcALAAAAAAQABAAQAjCAG8IHDiwxg+CN3CUQGHAAIMHECT8mEjxxg4XMV5oMDHghw8fHTp89HGwRggJFzZwIGEBhAcACHPoONDAho0YHkm+8PhjRwwRBYIi8NhBgFGRB2ekeBhhAgYOI1SwcIFwxQYKHjQEQMiVRg6BNXrwlHHjoA4DB2C0gPECRU6SH3/kWLGRQIGJIIuGJNmjhYmgCRY4+FH06MEbPE4oYDohZdQWZQX2OAGh6VMSKjKAoDpwBgnHFT5ogMn1BgsNWksPDAgAOw==',
  hotOld: 'data:image/gif;base64,R0lGODlhEAAQAIUAANLmz87jyszLhYbKe4PKd4HJdX3JdcyuioDIdH7Hcn3GcnzFcHvEb3jCbHXCcXfAa3S+aHG8ZW65Ymy3YHG0Z2+yZGm1XWWyWW2wYmqvYGWrWmOwV2CuVF2rUWOpWFqpTmCnVF+mU1uaTl6XT2WSU1yNT1uNTKt6dFilTFWkSVahSVKgRlGdRk6dQk+aRU2ZQ0eZPlCYS1eKSleHSVN7Qv8A/1ZyS1B1QUx1PUt5OkZzOkRzNU1xQUpvQUVtNwAAACH5BAEAADUALAAAAAAQABAAQAjCAGsIHDjwxg+CNWyIkIEAQQMIESb8mEixho4WMFxoKDHgx4kTBw58PHHwxogJFzh0QIEhhAcACHn0MOAABw4YHkm68PhDBwwSBYIm8HhAgFGRB2nMeCjBwoYOH1KsaIFQBQcKHjQEQMg1Bw+BN3zwjFHjYA8EBl6weOFCRk6SH3/wULGRQIGJIIuGJOmDRYmgChg8+FH06MEaO0wsYGohZVQWZQX6MBGh6VMUKTKEoDqQBgrHFUBogMm1xgoNWksPDAgAOw==',
  pinned: 'data:image/gif;base64,R0lGODlhDAAQAIIAAP++qqqqqtYoFP8A/wAAAAAAAAAAAAAAACH5BAEAAAMALAAAAAAMABAAAAhBAAcIHEigIIGBCAkIWCjgYEIBABg2fChxIsWFDgkqxJhxwMaKHQ2KREgwQEeSBEySLHkyocqVHl/CLAizps2VAQEAOw==',
  lastPost: 'data:image/gif;base64,R0lGODlhCwAJAIIAAP///3SzZ2KdaP8A/wAAAAAAAAAAAAAAACH5BAEAAAMALAAAAAALAAkAAAg1AAkIHEhggMEBBAAoVFjwYEIBEAEUbJhwoUSEEwFAJCgQ4UICAUKGFKhRAMeMFieq5IjQYEAAOw==',
  tri: 'data:image/gif;base64,R0lGODlhEAAQAIQAANvb27nshrXogrHkfq3geqzfeajbdaTXcaPWcKDTbZ/SbJzPaZvOaJjLZZfKZJXIYpTHYYW4UzNmAP8A/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACH5BAEAABMALAAAAAAQABAAQAhdACcIHEiwoEEJARQwaPAgggQABicgHEBAQkSCCB1CvCgQoUWOAxEaOJBgwceICB1A0MhRwkOQIU/CRChA5kWEBUbaLIgQgYIFDRzeDLCw4UuUAVYevQlhKciNEQMCADs=',
  pm: 'data:image/gif;base64,R0lGODlhNAAZAIMAAP///5//qY3ilr29vXW6e2KdaFCBVRclGP8A/w0UDQAAAAAAAAAAAAAAAAAAAAAAACH5BAEAAAgALAAAAAA0ABkAQAj/ABEIHEiwoMGDCBMiVFCgoUMFACJCHKBAwQAAECU63Mixo8cCCgQy/Eiy5IGICQ6oNHASQMqWCQw0DKmwps2bBxUE2MnTYsaIQIH65Em0qNGjAWiO3GhxgNOnUJ8uddgS6EuUBxKglAlSZMmvHw2I5dpwrEyzMxP+DMpWIs63CgjInZuRYluLEufq3cu3LwGlHSGuvYsRrOGuCKYeNolSq8uqQWOmTbzYMEyyly9PVly5c0maOSuKHk0a9NuapUW3vZu6tevRIgXInj1xsNCLCmbr3s27twDAHH9SzFjxokbPHoEzlQjUqdDjyIN7DW6bdcesCbKnLID9APfs3jcHMn5N+jrW8yitclUenSPkxzBdbhXf3rxLs5nnI+ZcX+VKqv6xFCB99RW4H3kIJpggAgEBADs=',
  up: 'data:image/gif;base64,R0lGODlhOgAZAIMAAP/////8BMi+AJ//qY3ilnW6e2KdaFCBVf8A/xclGA0UDQAAAAAAAAAAAAAAAAAAACH5BAEAAAgALAAAAAA6ABkAQAj/ABEIHEiwoMGDCBMqJLjAgMOHCyJGDEAxgMSIDzNq3Mixo4EFAht6HMkxAQAACg4YMIkyQQIFJxWwlOnygMqPC3Pq3KlwwYCfQIEuqFjRZ9CjSJMqRQoSgciOQwUIsOiR5cmYB15ebblyK1eHTZ+SHOvQps2MZs2WVauxac6hFnnKXbiggN27BeASJVoXr9+/gAPjDTsy6lSxZBNzJOzRMFWPWbFGbuky5kyYKG8yVjxy5s3KV2VOTrlxM+fTqN2+VT23NcOLsCcWjU27tm3bIQno3q1b794FvIMLH05cuGmwe5M/Rp34eNsAUpcz5+w8o2PEGV8q2L49gUPt3b9zRA8PMWRh6IergqaptaXlmZ7Bmm8Mm2R8z6OtWtY8f7rG+5e9J9lZ8jnl30Yu1fRQggnaxOBN1vV34ISlhXTbhRhmiFtAADs=',
  closed: 'data:image/gif;base64,R0lGODlhEAAQAIUAAP/////8BNLmz8ziyMXjwf/f3//IyL3fuLfdsbLXrJvRkobKe5HFiYHJdYDIdH3JdXzFcXnCbXXCcf+5uf+xsfWwq3a/anO8aHC7ZHCzZm24YWm1XWazWmWrWmWSU2KwVmCuVFyqUFikTFehSVOhR1uaTlCdRE2aRF6XT1OZSUeZPlyNTleJSVN7Qkt5OlB2QFZyS05xQUx1PUZzOkRzNf8lJUpvQUVtN/8cHP8JCf8A//8AAAAAAAAAAAAAAAAAACH5BAEAADoALAAAAAAQABAAQAjRAHUIHDjwhQsdPAbCKMHCgYMIFjAcqFGgQA0AAmeYUGGiw4oFDRxA4BGgZEIdL1Bo4AAiRAIcOwwY2IEDo44YNh5IkCFDRYoWJE3qmKHCQ4OjIhUQWHpSYAsWES5o2MCgwo6rOygQHAEiQ4cOAgBQqFGDgs2BLmIIfHEjRQqSJ204eHDCxIkTLBYELRmAR4wRHo+GhAARrsAbJlYcJWwBAYUcObQOpLGCMYYLB3KQzXH2xgqpGz683DFhAk2bLUSwDJGhKtasBEl8HUAQwFkdAQEAOw==',
  closedOld: 'data:image/gif;base64,R0lGODlhEAAQAIUAAP///9Lmz8Xjwf/f39XW1P/IyMziyL3fuLfdsbXWsLLXrJvRkpHFiYbKe4HJdYDIdH3JdXzFcXvBcHnCbXa/anXCcV7EX/+5uf+xsfWwq3O8aHC7ZHCzZm24YWm1XWazWmKwVmWrWmCuVFyqUFikTFehSVOhR1CdRFuaTl6XT1OZSVCYS02aREeZPmWSU1yNTleJSVN7QlB2QFZyS0x1PUt5OkZzOkRzNf8lJU5xQUpvQUVtN/8cHP8JCf8A//8AACH5BAEAAD4ALAAAAAAQABAAQAjRAH0IHDhQRg2CPmaggPHgwQQKGw7gGDAABwCBNk60OBHiRQMHDyJMkECCoIwUHT6IGKGAx48CBX7wuOgjhw4IFWjQaKEiBgELLAbaaOHCgdGQCwQoTUAwBowJGjp4YJDhh9UfGAiWEMEhRIgAADDgwIGB5sAaOQTK2KFCxYoVA3U8gMDiBAsWMD42iHBiYI4SHY2CFElBQ0mBO068MEoYAYYePbIOvPGC8AYNB3qM7WF2x4uoHkC0/HHhgkyaMUioHMGB6lWsBE14NUAQgFkfAQEAOw==',
  moved: 'data:image/gif;base64,R0lGODlhEAAQAIUAAP/////7+//09Oby5Nrs3Njp1djfyuHZyPPMxdfp2dTo18zk0cviytXW1MLfvaDOmpzIlYnIf4bJe4HJdYDIdIXCe33JdX/Hc3zFcHvCb3XCcV7EX3fBa329dHK9Zni8bna7a223YXW0amazWmWrWmCuVF+tU1aiSlCdRFuaTk2aRF6XT2WSU1KZSkeZPlyNTleJSVN7Qkt5OlB2QEx1PUZzOkRzNVZyS05xQUpvQUVtN/9ZWf89Pf8ODv8A//8AACH5BAEAAD4ALAAAAAAQABAAQAjMAH0IHDhwhgyCPm6kgEHhgoQIFUJ86PBgRwCBNVC4QEHihYQJFDBwyHCC4IwVIUAwIKDAgYEDCH7wECAQRw4LGmjQcNEiRoMNKgbWcMFigtELIj2EGFFyYAwYHCIQ2DHgh9WrPQAIPGFCBAkSDBCKlYFD4AwdLdK2GJiDggUVKFSogPFRAgYUA3Gc6Gh0AlIOSpv60IHixdEMgJd2gEDQxgsMEhYQIOASpkyag194qJCAR9WrVrP6iHFiRIkQFbwW8AGAx8WBe8GKJRgQADs=',
  options: 'data:image/gif;base64,R0lGODlhWQAZAIMAAP///5//qY3ilnW6e2KdaFCBVRclGP8A/w0UDQAAAAAAAAAAAAAAAAAAAAAAAAAAACH5BAEAAAcALAAAAABZABkAQAj/AA8IHEiwoMGDCBMqXMiQYQICECMmAECxokWKDyNq3Mixo8ePIEMSSCAwo0iRBigiMGAAgcqUAFayLFCAAEwENW/qbPlSZcWVCGSqrDmyodGjSJMiTRCgqdOJF6MydUq1qtWrWLNq3RqA5AGTEqNK7cjzpwGbF4WmvVmg7Eu0PmO6lSux5Mm7EGnqJbqXY18Cf/fSzCt4cOG6CKGKrehVqePHCRMMmExZ8WIAkilr3sy5s+fPoEMP8AoWouXFpfGqXi2SNGuPO3WqdBmTJtu2PeWyzG1x5WyZRF2/JgvzJe7aG9nCxbnb7HHfunsbCG53uPXr1hsbTMC9u3fvkMOLwC/5nTsAiJfLq1/Pvr379+C/CphPfyL6jpjp69/Pv7///wAGOJ9wGtlHwHkcYYbdgqwRGNZ9CabG4IQeOWgagghupCBZQQV1lk0deghiiDKJOKKJLXkoYoommlZdgfBxVBZ0atHIUmwv0WZjcTrKhlxRX014m4/OLZdTbjg9V5xZS65EXZAMNhfUS7cNZuRyUvZ4k1mzDeUilELeOFNbNxIVkZg5lWmTmNORyeZ0b1ppIYV0MkgafHjmqeee7h0QEAA7',
  fastReply: 'data:image/gif;base64,R0lGODlhbAAZAIMAAP/////8BJ//qY3ilnW6e2KdaFCBVRclGP8A/w0UDQAAAAAAAAAAAAAAAAAAAAAAACH5BAEAAAgALAAAAABsABkAQAj/ABEIHEiwoMGDCBMqXMiwoUOCCgpInChRgUUFATJqjEixo8ePIEOKHEmSpAKBHEuOPAAAQIIDMA2wbEnzZYKXMxMYKJBz58ScLXEGjZkT5gGZQX1K7Km04sOnUKNKnVpQgYCrWLNexbhRq9evYMOKHUu2rNaTCFJ2xKh2Jc2aO3vyTPBW6FuXPmfWhHn3ZV++eJcOTUoRbVuVIA0obrq48U7HSht3hEwZMkXKEiWvhco1I1qqoENLVUCgtOnTnT1fPM26tevXsGPLnj3bsMjOhxHr3s17t+3eHnPePIoUrnCcipnmDUrXpfCjwgcH5qnXedPfwCnKFex8aPWXcQn/7pTut+52nn3DTy+MMrv79/BVfn540aLo+/gZ1t/PX2MA/gAGKOCABBZoIIEoDaDgggwOkJoCDUYo4YQUVmjhhRhGiJ1Hqfn3X3wghshhe7f5l5uIKL634VqelXTATTC+tNRwP8V4wFwxyjijjTjCCFOON76oI44/DulUWh9ZtFtRRsnUnIxFecfkct1ViRNg5WVJ5U3iHXkib9Xh9aJ5gA2lnk7a/fVdcXudhyVx7CEZn3LFZRldYOehZ+VxWDbGJ3dobiYnfEYd9VOhTSIKZ6FNKeqooko5GleTIw6a4qWYgmTYgZx26umnoPKHQEAAOw==',
  stats: 'data:image/gif;base64,R0lGODlhFAALAIEAAHSzZ09/S/8A/wAAACH5BAEAAAIALAAAAAAUAAsAAAhHAAUIHEiw4ICDBRMmHABggEKDCAUwdPhw4ESBFxdGzJjRYEOMHyWGlIiQY8iOF01SRPlRJUiKEgM4HCATY82YKw/q3MmTZ0AAOw==',
  user: 'data:image/gif;base64,R0lGODlhDAANAIEAAPDIoHSzZ/8A/wAAACH5BAEAAAIALAAAAAAMAA0AAAhBAAUIFDCg4ICBCAcAWAjgYEKGDB0KVKiwYcOHEC8OrFhwocSJED9uNIhwosGTGwOoXKny4ACWMAMUjMnypM2TAQEAOw==',
  // the real 2008 icons, sent by you in Dec 2026 (blue parts turned green)
  navM: 'data:image/gif;base64,R0lGODlhDAAMAIMAAP////n6+WKdaFOFWD5kQv8A/zldPTlcPStFLhkoGgAAAAAAAAAAAAAAAAAAAAAAACH5BAEAAAUALAAAAAAMAAwAAAhHAAsQGEiQIAKBBAYoXKjQQIKEAwRInKjwAIEAADJqzBhgIMaNGjsmnEhSwICBEUtKPHkRZEiPLjmiTElSIUGGDAciLFiwQEAAOw==',
  stripOff: 'data:image/gif;base64,R0lGODlhHQAZAIIAAP///+3t7bKyskxzJv8A/wAAAAAAAAAAACH5BAEAAAQALAAAAAAdABkAQAiqAAkIHEiwoMGDAgsAWDigocOHEBsuBFAAYcKIEAsIsMixo0eFECeGrNixQIACDwuoRNlQo8mNJVfKnAnTIwGZAAZSXPlR4sSfQBkOIGlQ4UKjQScifclxaVKNNhMm/Qk1qtWrWC0iXRhAIFCiWoVifHgUIUifKr8adUixqMixEZUGqDlQYdqgS+3O5SiA5dCVKTfSDTv16OCmcFseJly4alQBkCNLjpy1ckAAOw==',
  stripOn: 'data:image/gif;base64,R0lGODlhHQAZAIQAAP///+3t7f/8BLKysobKe4DIdHzFcHjCbHfAa3S+aHG8ZW65Ymm1XVOZSVN7Qkt5OlB1QUxzJkVtN/8A/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACH5BAEAABMALAAAAAAdABkAQAjMACcIHEiwoMEJEB5MoECQAoCHESJKnEgx4kMADA8KpFCRIoUBGkOKHNkQAMWLJwsYoCCgZcaGAThKpEBTZoSPFAKAHFmzp8+PJAf2BDAQY80JDRywdNnQ4sWnUB8iULCAwUuhFx1GfaoVo06RXbty3RlU7FagQdOqVSuhQQOWV0s+DSAQKgUCS1sKuKq1Y0UABg4kgFtS4kOadvtajLsQpd+/h78WdIg4aljKkjUOsNlzIlCyYLeOVWvTL9qyorOCJjmgtevXrtfKJhgQADs=',
  // the old Twitter bird in its real blue (you asked for it as it was)
  twitter: 'data:image/gif;base64,R0lGODlhGQAZAPcAAJbl6Zbl6pfk6pfl6f///27R5v/+/4Tg9ZXm6pXk6XXY6/j9/5bm57ny+ZXm6bTw+v7//7jx+pXk6I7l+I3l+avt+Zjl65fl55fm6r7z+Zbk6JPm6pnk6f///ZPm9vX9/6bq7Zfk7Mn2/Pf8/5bk5qrs+Krv9oPf9KLq9qjp7a3t95bj6fb+/6Hr+Kjs9Z/r+NTz9pjm6vj+/pTl6Yvn9qrt9sL1+YTf9Jbq9ZTk6//9/5jn9JXm55zf79X4/LPv+qft9aXu9Zbm5aPr98n1+NP19pvq+eb6+8b29pno99D5++T4+fz++/b8/Jrl6Jnk58T1+qnt9pPk5fH6//f9/cP2+rvx+6nq7LPu9sfy+Zfm68Dy+dX095bn65fn6JXl5q/u9/79/3TZ7azs9tL09uX5+OD4+K/v+dr2+eP4+aju9q7u96/v+JHn9qvu95Pn6aru9/n9/8j1+pbo9pzq99H19cz1++/9/8rx9rfw+6Ho7Pb//Jvn59759PL9/5fl5bHt+Ibh9pzm6bLu+afo7P3//K/t+KXr9Y3m+Mjz+pLo9/f///7+/vT+/6rs+sP0+brw+pDn+Jbn6pTl5sn0+/X+/Yzl9/H7+qbq6cr3+qPo7YDf843k963t+bDv+Pr+/9f0+Jnk6nbX6r3v+v7+/6nu9XTX6p3p+afo7o3m9ND09Mzy9cry/Kvo65Tj57Hm7sz4+57q93XY7dz1+bLu9pTl6L/0+sv2/Zbj653p967u+AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACH5BAAAAAAALAAAAAAZABkAAAj/ABnwGECwoMGDBwMISCBBAICHECNKnKhQIYYLHLqsaiKDTAgAUhJMlKhQwgoHZVj4UOInzIYEA0ZGLPllA4FbmezAgiAopkyICh0gCEAAiQg5IphcUfjzIdOHBB5VsQFFBiZUhECkSKEphwALCIA6hJrBVoYMdxpRWfSBRaU9BkA4GAvgKQACDfI2iNAAkpW9ESLkMQCArl0CDxI/+DGIlidDZ9iAwQIBgSSxPjuoUFGhRIUKUWqU6DRGl6MODGaIhUhAjQsgLkyUCmLCTQ04a45cwuVqdUwCKFAMORTHQCECBAwwIgADwJMAYiX8ftGC+gc9AMLG1MIAwADVTh1izRhAKtepWHSmtLoQIqYDAEJCQV8NYBKEHTjmJAFkgIuqIjDUgQcfAnhhgVgYABCDDpF44EEbihixRSJZUMIKEQSAYpdCMSAwQB+jUEADIhSkMsEEnFhCwwQUGPDGTAIEsAIDfxiwSSAH5KjjASeccAMECcxXlwAOQWdGGqKIocCSTCpgiiyEcSAWdBck4MASHfRQwJZcbvnKJ0IOyYAGAtQSlhOzLKDmmiOMgAYDFkj5kAY+NSXTBnWRaedPCIgkAAkBBCrooIQWmgAJAQEAOw==',
  help: 'data:image/gif;base64,R0lGODlhEAAPAIYAAPz8/Pv7+/r6+vHw5fHv5Ozr4ejn3eDj4uLi4uHg19D00snxyb/twN/f37fmt6nrqbXftt7e3t7c09nZ2dfX19bVy9PT09LRx77Yvs7Ozs3OzcTExLLMsru7u6PpqKTjpKbdpp/loI7djobfiX7jhXjffHfifo/Wj4TQhIDPgH3TfXjReHnNeqfHp5fMl5/BnovKi47AjpG8kYq6ipC4kHvGe4PBg4a+hoO7gnHicWXiZV/nYF3hXXHed2zccWTdZGjZbGfYa1/YYVrbWlnZWXHUcWnWbmnSaWXSaWPVZlrRW1bTVlXOVV/NYlPLU1bIV1bFWFvEW3XCdHG8cHa4d2m4aVu4WVi/WFHFUU/BT1G4UE24TUW6RIuui2C1XVGgUE+mTk6xTU2tSkasRkWsREWeRUS1Q0GxQP8A/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACH5BAEAAGgALAAAAAAQAA8AAAi4ANEIHDgwBMGDBEcEARKkBMKBHnogQQEiChQjTRCS8PEkywoHAFRkGcOBoIkkTlIWERHgwxYqLDCgEeJjic0lCwQweKBkS4cyLaxcyYKFyBAFD34MGYIFR5cvaMS82FADi5McOnjwIBLlJw00XnBcqJABBRMmO3YwcTEDzEAyMTRISDDhhJIlRyyQkUGwChkbFAwUQAChAYwwD6ecqRFhAIEDZm48FCjFjJQGKbRMJiiFC5fNoAUGBAA7',
  search: 'data:image/gif;base64,R0lGODlhDwAPAIYAAP////7+/vz8/Pr6+vn5+fj4+N//497/4tv/39v93tj/3df+29T/2dT619n53NX52NH51dP41s/708760sv5z8n5zcj6zMb6yvf39/b29tL01c/00vPz8+fn59PT08zuz73mwbjivLLhtqjbrLLTs6HTpfy8PvS3PMTExKjAqJ3SoJK/lInBjIq+jZC5kZC4ke6yO6OWh6KVhqKVhZe2l6GTgJqJcYOvhIGwg4ymi4Okg4KhgYGggH+gfn6zgXiueXuje3mfeWubbH2ZfHGZcWaXZ3OWcnGScGWRZl2SXnGJcVyJXMKAIbt/KLl7JLV7JqZzHpttFppvHYJxW4FwV4FuVZZtIJZsHJlnF3xrUmdjY2ViYXVYLmpJIXhHDHFBCnFBCWtFGGA7Ef8A/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACH5BAEAAGMALAAAAAAPAA8AAAiXAMcIHChwh5EeBBOOSaHDQwcSQHgoHIOCRgAACA4kcJFDYZACCy5UgJBgAxGFLwxYoBDBwQANNxSuUDDhQQECAz7gUPiDQYMBAwRkCCEk4YwtKiRkwMABRIsjBGdEgaKFxQgRJXwsIRjDigkmYpQUSYJkCEEZV040+VJl4hgbUmA8ATPF7RguWJx4yWJ3TI0uYaj0HZwwIAA7',
  members: 'data:image/gif;base64,R0lGODlhEwAPAIYAAP////T09Nzc3LD/uKbTtOvOnZ76onfteoHlg4Tjf2/+aHDTb2bPaf+7VP+wSf+uR/OuRuK8etK4hYzIoHzFd3K0hGT/WFj4TU/1RFzzVFLuSlXrT2TpYl7lX1bqU0TkPFHVTTHOKmPHXWK/ZFPHU0bBRjSwMS6rK/+jOumqQ/iUKNyiPuacNtaqY8epb8eaTtKULsiYQf2RMfSPMPiKLe2GLdSIIr+NRu59JsaDKtNqI7uqh6mpqb2URquLQJubm4mJiXSZW7qGJqGGW5drGJGCZXl5eXJycnJvZ2CqZFOogEOWRECUTyqTLl2LWGSEZD2RdR6MHmtqajxwMCZxNRRxFP8A/7ZlGrdSGmdhW4JSImFhYZBEGZczD34rLmZCOHkjDF8bAV5aWlNTU0REREk1KywsLEwoTVcnERQUFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACH5BAEAAFYALAAAAAATAA8AAAjuAK0IHEhQoAsJLnYUtLJFihQxQAb2iFCgQIwiBMkc+cHDiJkjVnYIedGiRQwiA8mMGSPmSxcuZay8gLAiBQQIMJAINEOmzBUcMlBckdmgaFEWWXaa0UJjxowaWKzccED1wYMcUgSmScNFh1cdXKwMQUGWrJaIVraiwcIWCxiBNlTIvTKG4NYwXbqAKfMkSZAbOXxMWXjijBcvTk5ASTAhgIAKDJYQ3KDAAwIDBxRoUEIBAIERC0gMtgLCggIFHQYcyGCBiYjPDEiUiCIwBAbTGQ5wsICBiokmJUqYMFFF4IkQHy5Y+BAixMLn0KEHBAA7',
};

// show one of the old pictures on a button. The button's own insides are only hidden,
// not removed, so the forum's Like and Dislike still find what they need.
function oldPicture(button, src, alt) {
  const had = button.querySelector(':scope > img[data-kds-old]');
  // the forum refills Like after a Dislike (and the other way round): hide what it puts back
  if (had) { hideInsides(button); return had; }
  button.dataset.kdsPic = '1';
  hideInsides(button);
  const img = document.createElement('img');
  img.src = src;
  img.alt = alt;
  img.dataset.kdsOld = '1';
  set(img, { display: 'block', width: 'auto', height: '25px', 'max-width': 'none', border: '0',
             margin: '0', padding: '0', 'border-radius': '0' });
  button.appendChild(img);
  set(button, { 'background-color': 'transparent', 'background-image': 'none', border: '0',
                outline: '0', padding: '0', margin: '1px', 'min-height': '0', height: 'auto',
                width: 'auto', 'min-width': '0', display: 'inline-block', 'line-height': '0',
                'box-shadow': 'none' });
  return img;
}

function hideInsides(el, keep) {
  [...el.childNodes].forEach(n => {
    if (n === keep || (n.nodeType === 1 && (n.matches('img[data-kds-old]') || (keep && n.contains(keep))))) return;
    if (n.nodeType === 1) { if (n.style.getPropertyValue('display') !== 'none') set(n, { display: 'none' }); }
    else if (n.nodeType === 3 && n.nodeValue.trim()) {
      const wrap = document.createElement('span');
      n.replaceWith(wrap);
      wrap.appendChild(n);
      set(wrap, { display: 'none' });
    }
  });
}

// Like / Dislike already pressed: a gold edge round the picture
function markPressed(button, word) {
  const img = button.querySelector(':scope > img[data-kds-old]');
  if (!img) return;
  const icon = button.querySelector('i[class*="thumbs"]');
  const text = button.querySelector('.span_attitude');
  const pressed = (icon && !/thumbs-o-/.test(icon.className)) ||
    (text && text.textContent.trim() && text.textContent.trim().toLowerCase() !== word);
  set(img, { outline: pressed ? '2px solid #ffd966' : '0', 'outline-offset': '-1px' });
}

// after tapping Like or Dislike, show whether it's now pressed
document.addEventListener('click', e => {
  if (current !== 'Classic') return;
  const box = e.target.closest && e.target.closest('.postcontent_button_like, .postcontent_button_dislike');
  if (!box) return;
  const a = box.querySelector(':scope > a, :scope > span > a');
  const word = box.matches('.postcontent_button_like') ? 'like' : 'dislike';
  if (a) [300, 600, 1500, 3000].forEach(ms => setTimeout(() => {
    // the forum puts its own icon and word back in the other button too
    (box.closest('.postcontent_footer, [data-kds-actions]') || box.parentElement).querySelectorAll('[data-kds-pic]')
      .forEach(b => hideInsides(b));
    markPressed(a, word);
  }, ms));
  }, true);

// the thread's own buttons (Subscribe, Share, the "..." tools, Search, Jump to) as 2008-style picture buttons
// (or small bevelled ones when the word isn't known),
// at the top of threads and in the box under Fast Reply
function classicThreadButtons() {
  document.querySelectorAll('.action-bar.topic-action-bar').forEach(bar => {
    if (bar.closest('[data-kds-tail]')) return;
    set(bar, { display: 'flex', 'flex-wrap': 'wrap', 'align-items': 'center', gap: '6px 8px' });
    [...bar.children].forEach(el => {
      if (el.matches('.action-bar') && !el.children.length) return set(el, { display: 'none' });
      set(el, { float: 'none', margin: '0' });
    });
    bar.querySelectorAll(':scope > .dropdown-container > .dropdown-trigger').forEach(t => set(t, { margin: '0', display: 'block' }));
    const search = bar.querySelector(':scope > .search-box');
    if (search) set(search, { flex: '1 1 150px', 'min-width': '0', display: 'block' });
  });
  document.querySelectorAll('.action-bar.topic-action-bar, [data-kds-tail]').forEach(barEl => {
    barEl.querySelectorAll('a.watch-topic-link, .dropdown-container > span.button, button.button-search, ' +
        ':scope span.button.dropdown-trigger').forEach(b => {
      if (b.closest('kds-pager, .pagination, .dropdown, .dropdown-contents')) return;
      // a 2008-style picture where there is one for the button's word (the word stays, hidden)
      const words = b.textContent.trim();
      const pic = b.matches('a.watch-topic-link') ? (/subscribed|unsubscribe/i.test(words) ? 'subscribed' : 'subscribe')
        : b.matches('button.button-search') ? 'searchButton'
        : /^share$/i.test(words) ? 'share'
        : /^jump to/i.test(words) ? 'jumpTo'
        : b.closest('.dropdown-container') && (!words || /^topic tools$/i.test(words) ||
            b.querySelector('.fa-ellipsis-h, .fa-ellipsis-v')) ? 'tools' : '';
      // the "..." menu only holds Print view, which OPTIONS already has
      if (pic === 'tools') { set(b.closest('.dropdown-container') || b, { display: 'none' }); return; }
      if (pic) {
        // the search button's box: no white square behind the picture
        if (pic === 'searchButton') {
          [b.closest('.search-box'), b.closest('fieldset')].forEach(el => el && set(el, { 'background-color': 'transparent',
            'background-image': 'none', border: '0', 'box-shadow': 'none', 'max-width': '100%' }));
          const field = b.closest('fieldset');
          if (field) set(field, { display: 'flex', 'align-items': 'center', gap: '0' });
          const input = field && field.querySelector('input[type="search"]');
          if (input) set(input, { 'background-color': '#fff', border: '1px solid #999', 'border-radius': '0',
            height: '21px', margin: '0 -1px 0 0', 'box-sizing': 'border-box', 'font-family': 'Verdana, sans-serif', 'font-size': '11px',
            padding: '2px 4px', width: 'auto', 'min-width': '0', flex: '1 1 120px', 'box-shadow': 'none',
            color: '#000', '-webkit-text-fill-color': '#000' });
        }
        const img = oldPicture(b, oldButtons[pic], words || 'Topic tools');
        if (img.src !== oldButtons[pic]) img.src = oldButtons[pic];
        set(b, { margin: '0', 'vertical-align': 'middle' });
        return;
      }
      if (b.dataset.kdsPic) return;
      bevelButton(b);
      set(b, { display: 'inline-flex', 'align-items': 'center', 'justify-content': 'center', gap: '4px',
               width: 'auto', 'min-width': '0', height: 'auto', padding: '3px 8px', 'line-height': '16px',
               'text-decoration': 'none', 'vertical-align': 'middle' });
      b.querySelectorAll('svg, svg *').forEach(el => set(el, { fill: '#fff', stroke: 'currentColor' }));
      b.querySelectorAll('i, .icon, [class*="fa-"]').forEach(el => set(el, { color: '#fff',
        '-webkit-text-fill-color': '#fff' }));
      b.querySelectorAll('*').forEach(el => set(el, { 'text-decoration': 'none', margin: '0', padding: '0' }));
      // a little room between the icon and its word, when there is a word
      if (b.innerText.trim()) b.querySelectorAll('i, svg').forEach(el => set(el, { 'margin-right': '5px' }));
      b.dataset.kdsBevel = '1';
    });
  });
}

function classicDress(all) {
  classicThreadButtons();
  // the old pictures for New Topic, Post Reply and each post's Quote
  // (only on the links themselves: New Topic sits in a wrapper that also reads "New Topic")
  // the home page's New topic (a menu of forums, not a link): the same picture
  document.querySelectorAll('span.specialbutton.member_post_new_topic').forEach(b => {
    if (/^new topic$/i.test(b.textContent.trim()) || b.dataset.kdsPic) oldPicture(b, oldButtons.topic, 'New Topic');
  });
  // the members list's Message buttons: the PM picture from under the posts
  if (/memberlist\.php/.test(location.pathname) && !/mode=viewprofile/.test(location.search)) document.querySelectorAll('a, button').forEach(b => {
    if (b.closest('kds-settings, nav#menu')) return;
    if (/^message$/i.test(b.textContent.trim()) || (b.dataset.kdsPic && b.dataset.kdsMsg)) {
      b.dataset.kdsMsg = '1';
      oldPicture(b, oldButtons.pm, 'Message');
    }
  });
  // members list: the device icon straight after the name (the rank goes on its own line)
  document.querySelectorAll('li.member-row .username-row').forEach(row => {
    const icon = row.querySelector('.user-agent-icon'), name = row.querySelector('a.username');
    if (!icon || !name) return;
    const after = name.parentElement !== row && name.parentElement.parentElement === row ? name.parentElement : name;
    if (after.nextElementSibling !== icon) after.after(icon);
  });
  document.querySelectorAll('a.specialbutton').forEach(b => {
    const words = b.textContent.trim();
    if (/^new topic$/i.test(words)) oldPicture(b, oldButtons.topic, 'New Topic');
    else if (/^post reply$/i.test(words)) oldPicture(b, oldButtons.reply, 'Add Reply');
    else if (/^locked$/i.test(words)) oldPicture(b, oldButtons.locked, 'Locked');
    else return;
    // a wrapper round the link (with the New Poll arrow) loses its green box
    const wrap = b.parentElement.closest('.specialbutton');
    if (wrap) {
      set(wrap, { 'background-color': 'transparent', 'background-image': 'none', border: '0',
                  padding: '0', 'box-shadow': 'none', 'min-height': '0', height: 'auto',
                  display: 'inline-flex', 'align-items': 'center', color: '#003000',
                  '-webkit-text-fill-color': '#003000' });
      wrap.querySelectorAll('.caret').forEach(c => set(c, { color: '#003000',
        'border-top-color': '#003000', 'background-color': 'transparent' }));
    }
  });
  const under = [['quote', 'quote', 'Quote'], ['reply', 'replyPost', 'Reply'],
                 ['like', 'like', 'Like'], ['dislike', 'dislike', 'Dislike']];
  under.forEach(([kind, pic, alt]) =>
    document.querySelectorAll('.postcontent_button_' + kind).forEach(box => {
      const a = box.querySelector(':scope > a, :scope > span > a');
      if (!a) return;
      oldPicture(a, oldButtons[pic], alt);
      if (kind === 'like' || kind === 'dislike') markPressed(a, kind);
    }));
  // other big green buttons (Locked): white writing, as on the old board
  document.querySelectorAll('.specialbutton').forEach(b => {
    if (b.dataset.kdsPic || b.closest('[data-kds-pic]') || b.querySelector('[data-kds-pic]')) return;
    [b, ...b.querySelectorAll('*')].forEach(el => set(el, { color: '#fff',
      '-webkit-text-fill-color': '#fff', 'text-decoration': 'none', 'font-weight': 'bold',
      'background-color': '#629d68', 'border-color': '#1e3a1e' }));
    if (!b.parentElement.closest('.specialbutton')) set(b, { border: '1px solid #1e3a1e' });
  });
  // the row under each post: the old olive-green bar with small dark green buttons
  document.querySelectorAll('[data-kds-actions]').forEach(row => {
    set(row, { 'background-color': '#c6d9a8', 'border-top': '1px solid #fff',
               'border-bottom': '5px solid #aed9a7', padding: '3px 6px',
               // the same distance in from both sides of the post
               'margin-left': '0', 'margin-right': '0', width: 'auto', 'max-width': '100%',
               'box-sizing': 'border-box' });
    row.querySelectorAll('*').forEach(el => set(el, { 'background-color': 'transparent' }));
    row.querySelectorAll('[data-kds-btn]').forEach(b => {
      if (b.dataset.kdsPic) return;
      // the old picture buttons: raised dark green bevel, small white capitals
      set(b, { 'background-color': '#4f7f4b',
        'background-image': 'linear-gradient(#7fae72, #4f7f4b 55%, #3c5a3c)',
        color: '#fff', '-webkit-text-fill-color': '#fff',
        border: '1px solid', 'border-color': '#a9cf9f #23391f #23391f #a9cf9f',
        outline: '1px solid #23391f', 'outline-offset': '0',
        'text-transform': 'uppercase', 'font-weight': 'bold', 'font-family': 'Verdana, sans-serif',
        'text-decoration': 'none', 'letter-spacing': '1px', 'font-size': '10px',
        'line-height': '14px', padding: '1px 6px', margin: '1px', 'min-height': '0',
        height: 'auto' });
      b.querySelectorAll('*').forEach(el =>
        set(el, { color: '#fff', '-webkit-text-fill-color': '#fff', 'font-size': '10px',
                  'text-transform': 'uppercase', 'letter-spacing': '1px',
                  'text-decoration': 'none', 'background-color': 'transparent' }));
    });
  });
  // the strips inside each post's dark green edge, above and below the grey box: lime green
  document.querySelectorAll('div.post[id^="p_"]').forEach(post => {
    const kids = [...post.children].filter(k => k.offsetHeight && !/absolute|fixed/.test(getComputedStyle(k).position) &&
      getComputedStyle(k).float === 'none');
    if (!kids.length) return;
    const box = post.getBoundingClientRect(), css = getComputedStyle(post);
    const inTop = box.top + parseFloat(css.borderTopWidth);
    const inBottom = box.bottom - parseFloat(css.borderBottomWidth);
    const top = Math.round(Math.min(...kids.map(k => k.getBoundingClientRect().top)) - inTop);
    const bottom = Math.round(inBottom - Math.max(...kids.map(k => k.getBoundingClientRect().bottom)));
    const lime = '#aed9a7', grey = '#efefef';
    const t = Math.max(0, Math.min(top, 40)), b = Math.max(0, Math.min(bottom, 40));
    if (post.dataset.kdsLime === t + '/' + b) return;
    post.dataset.kdsLime = t + '/' + b;
    set(post, { 'background-image': `linear-gradient(${lime} 0 ${t}px, ${grey} ${t}px calc(100% - ${b}px), ${lime} calc(100% - ${b}px))` });
  });
  // poster names bold, as they were
  all.forEach(label => {
    const box = postBox(label, all);
    const name = box.querySelector('a[href*="viewprofile"], [class*="username"]');
    if (name) set(name, { 'font-weight': 'bold' });
    // dark green like the old names, unless the forum gives the name its own colour
    if (name && !name.querySelector('[style*="color"]') && !/color/.test(name.getAttribute('style') || '') &&
        !name.style.getPropertyValue('color'))
      set(name, { color: '#003000', '-webkit-text-fill-color': '#003000' });
  });
  // quotes as the old board wrote them: QUOTE (name @ time) above the box
  document.querySelectorAll('blockquote cite').forEach(cite => {
    if (cite.dataset.kdsDone) return;
    cite.dataset.kdsDone = '1';
    const name = [...cite.childNodes].filter(n => n.nodeType === 3)
      .map(n => n.nodeValue).join(' ').replace(/\s*wrote:?\s*$/i, '').trim();
    if (!name) return;
    const when = cite.querySelector('.responsive-hide');
    const head = document.createElement('div');
    head.dataset.kdsQhead = '1';
    head.textContent = 'QUOTE (' + name + (when && when.textContent.trim()
      ? ' @ ' + when.textContent.trim() : '') + ') ';
    const jump = cite.querySelector('a[href]');
    if (jump) head.appendChild(jump.cloneNode(true));
    cite.before(head);
    set(cite, { display: 'none' });
    // the quoted words go in their own grey box under the heading
    const body = document.createElement('div');
    body.dataset.kdsQbody = '1';
    while (cite.nextSibling) body.appendChild(cite.nextSibling);
    cite.after(body);
  });
  // quotes: grey box with dark green writing
  document.querySelectorAll('blockquote').forEach(q =>
    [q, ...q.querySelectorAll('*')].forEach(el => {
      if (el.matches('img, a, [data-kds-qhead]') || el.closest('[data-kds-qhead]')) return;
      set(el, { color: '#003000', '-webkit-text-fill-color': '#003000' });
    }));
  classicPostHeaders();
  classicPosterDetails();
  classicCompactPosts();
  classicStripFit();
  classicPinCorner();
  classicTopicRows();
  classicHeadings();
  classicLastPosts();
  classicSidebar();
  classicFolders();
  classicWelcome();
  classicPostLinks();
  classicCrumbs();
  classicToolbar();
  classicFooter();
  classicProfile();
  classicForms();
  classicActionBar();
  classicTwitter();
  classicBottom();
  classicTopicOptions();
  classicThreadBottom();
  classicThreadFoot();
  classicFastReply();
}

// under each post, as in 2008: PM the poster on the left, TOP on the right
function classicPostLinks() {
  document.querySelectorAll('[data-kds-actions]').forEach(row => {
    if (row.dataset.kdsLinks || row.querySelector('[data-kds-pm], [data-kds-up]')) return;
    row.dataset.kdsLinks = '1';
    const post = row.closest('.post') || row.closest('[id^="p"]');
    const profile = post && post.querySelector('dl.postprofile a[href*="viewprofile"], .postprofile a[href*="viewprofile"]');
    const id = profile && (profile.href.match(/[?&]u=(\d+)/) || [])[1];
    set(row, { 'flex-wrap': 'wrap' });
    const pic = (src, alt) => {
      const a = document.createElement('a');
      const img = document.createElement('img');
      img.src = src;
      img.alt = alt;
      set(img, { display: 'block', width: 'auto', height: '25px', 'max-width': 'none',
                 border: '0', margin: '0', padding: '0', 'border-radius': '0' });
      a.appendChild(img);
      set(a, { display: 'inline-block', 'line-height': '0', margin: '1px', padding: '0',
               'background-color': 'transparent', border: '0' });
      return a;
    };
    if (id) {
      const pm = pic(oldButtons.pm, 'PM');
      pm.dataset.kdsPm = id;
      pm.href = '/ucp.php?i=pm&mode=compose&u=' + id;
      pm.title = 'Send a private message';
      row.appendChild(pm);
    }
    const up = pic(oldButtons.up, 'Top');
    up.dataset.kdsUp = '1';
    up.href = '#';
    up.title = 'Back to the top';
    up.addEventListener('click', e => { e.preventDefault(); window.scrollTo(0, 0); });
    // TOP sits small at the right of the grey Posted strip, not in the button bar
    const strip = post && post.querySelector('.pb1 p.author');
    if (strip) {
      up.dataset.kdsUp = 'strip';
      set(up.querySelector('img'), { height: '18px' });
      // on the first line of the strip, beside the "..." button (the Posted line has no room on a phone)
      const posted = strip.querySelector('[data-kds-posted]');
      if (posted) posted.prepend(up);
      else strip.prepend(up);
    } else {
      set(up, { 'margin-left': 'auto' });
      row.appendChild(up);
    }
  });
  // Reply only opens the reply box without quoting anyone (Quote does that), so it goes
  document.querySelectorAll('.postcontent_button_reply').forEach(b => set(b, { display: 'none' }));
}

// the trail at the top: a small triangle, then bold names joined by "->"
function classicCrumbs() {
  document.querySelectorAll('.breadcrumbs').forEach(trail => {
    const crumbs = [...trail.querySelectorAll(':scope > span.crumb, :scope span.crumb')];
    if (!crumbs.length || trail.querySelector('[data-kds-tri]')) return;
    const tri = document.createElement('img');
    tri.dataset.kdsTri = '1';
    tri.src = oldButtons.tri;
    tri.alt = '';
    set(tri, { width: '6px', height: '11px', border: '0', 'border-radius': '0', 'max-width': 'none',
               display: 'inline', 'vertical-align': 'baseline', margin: '0 5px 0 0' });
    crumbs[0].before(tri);
    set(trail, { 'max-width': 'none', overflow: 'visible', 'white-space': 'normal', display: 'block',
                 'line-height': '1.5', height: 'auto' });
    crumbs.forEach((crumb, n) => {
      crumb.querySelectorAll('i, .icono-caretRight').forEach(i => set(i, { display: 'none' }));
      set(crumb, { 'font-weight': 'bold', 'font-size': '11px', 'background-color': 'transparent',
                   'background-image': 'none', padding: '0', margin: '0', border: '0' });
      // the forum shortens the names ("Kerry…"); the old trail showed them in full
      [crumb, ...crumb.querySelectorAll('a, span')].forEach(el => set(el, { 'font-weight': 'bold',
        'background-color': 'transparent', 'background-image': 'none', padding: '0', border: '0',
        'max-width': 'none', width: 'auto', overflow: 'visible', 'text-overflow': 'clip',
        'white-space': 'normal', display: 'inline', 'vertical-align': 'baseline',
        'line-height': '1.5', margin: '0', position: 'static' }));
      if (n < crumbs.length - 1 && !crumb.querySelector('[data-kds-arrow]')) {
        const arrow = document.createElement('span');
        arrow.dataset.kdsArrow = '1';
        arrow.textContent = '->';
        set(arrow, { 'font-weight': 'bold', margin: '0 1px', 'vertical-align': 'baseline',
                     'line-height': '1.5', display: 'inline', position: 'static' });
        crumb.appendChild(arrow);
      }
    });
  });
}

// the old strip of links under the logo: rules on the left, Help / Search / Members on the right
function classicToolbar() {
  if (document.querySelector('[data-kds-toolbar]') || !iconRow) return;
  const strip = document.createElement('div');
  strip.dataset.kdsToolbar = '1';
  const left = document.createElement('span');
  const right = document.createElement('span');
  const link = (href, words, icon, w, h) => {
    const a = document.createElement('a');
    a.href = href;
    if (icon) {
      const img = document.createElement('img');
      img.src = icon;
      img.alt = '';
      set(img, { width: w + 'px', height: h + 'px', border: '0', 'border-radius': '0', 'max-width': 'none',
                 display: 'inline', 'vertical-align': 'middle', margin: '0 4px 0 0' });
      a.appendChild(img);
    }
    a.append(words);
    set(a, { color: '#000', '-webkit-text-fill-color': '#000', 'font-weight': 'bold', 'font-size': '10px',
             'text-decoration': 'none', 'white-space': 'nowrap' });
    return a;
  };
  left.append('· ', link('/new-registrations-posting-rules-etc-etc-t140754.html', 'BOARD RULES & GUIDELINES'));
  right.append(link('/faq.php', 'Help', oldButtons.help, 16, 15), '    ',
               link('/search.php', 'Search', oldButtons.search, 15, 15), '    ',
               link('/memberlist.php', 'Members', oldButtons.members, 19, 15));
  strip.append(left, right);
  set(strip, { display: 'flex', 'justify-content': 'space-between', 'flex-wrap': 'wrap', gap: '4px 12px',
    'background-color': '#fff', border: '1px solid #000', 'border-top': '0', padding: '6px',
    'font-size': '10px', 'font-family': 'Verdana, sans-serif', color: '#000',
    '-webkit-text-fill-color': '#000', 'box-sizing': 'border-box', 'align-items': 'center' });
  const welcome = document.querySelector('[data-kds-welcome]');
  if (welcome) welcome.before(strip);
  else iconRow.after(strip);
}

// the green title bars have no icon at their start any more (the user found it looked bad)
function navIcon() {
  return document.createTextNode('');
}

// profile pages: boxes with green title bars, grey labels beside pale green values
function classicProfile() {
  const card = document.querySelector('.member-profile-card');
  if (!card) return;
  const box = { border: '1px solid #1e3a1e', 'border-radius': '0', 'box-shadow': 'none',
                'background-color': '#fff', padding: '0', margin: '0 0 10px' };
  if (!card.dataset.kdsDone) {
    card.dataset.kdsDone = '1';
    const name = (card.querySelector('.edit-username-span, .username') || {}).textContent || '';
    const head = document.createElement('div');
    head.append(navIcon(), 'Viewing Profile -- ' + name.trim());
    set(head, { 'background-color': '#629d68', color: '#fff', '-webkit-text-fill-color': '#fff',
                'font-weight': 'bold', 'letter-spacing': '1px', padding: '8px 5px', 'font-size': '11px',
                border: '1px solid #1e3a1e', 'border-bottom': '0', margin: '0', width: '100%',
                'box-sizing': 'border-box', 'text-align': 'left' });
    const top = card.querySelector('.profile-top');
    if (top) {
      set(top, { ...box, margin: '0 0 10px', padding: '8px', 'background-color': '#e7e7e7' });
      top.before(head);
      top.querySelectorAll('.posts_block').forEach(b => {
        set(b, { border: '0', 'border-radius': '0', 'background-color': '#cfefcf', 'box-shadow': 'none' });
        // the number and word had their own pale boxes behind them
        b.querySelectorAll('*').forEach(el => set(el, { 'background-color': 'transparent',
          'background-image': 'none', 'box-shadow': 'none', border: '0' }));
      });
      top.querySelectorAll('.ttg-profile-identity, .ttg-profile-identity *').forEach(el =>
        set(el, { 'background-color': 'transparent' }));
      top.querySelectorAll('.posts_container').forEach(c => set(c, { border: '1px solid #1e3a1e',
        'border-radius': '0', gap: '1px', 'background-color': '#fff' }));
      top.querySelectorAll('.profile-rank-name').forEach(r => set(r, { 'background-color': 'transparent',
        padding: '0', 'font-size': '10px' }));
    }
  }
  card.querySelectorAll('.profile-section').forEach(section => {
    if (!section.querySelector('h3')) return;
    set(section, box);
    set(section.querySelector('h3'), { margin: '0' });
    section.querySelectorAll(':scope > .cl-af, :scope > div > .cl-af').forEach(row => {
      if (!row.querySelector(':scope > .left')) return;
      set(row, { display: 'grid', 'grid-template-columns': 'minmax(90px, 30%) 1fr', gap: '1px',
                 'background-color': '#fff', border: '0', 'border-top': '1px solid #fff', padding: '0',
                 margin: '0' });
      const left = row.querySelector(':scope > .left'), right = row.querySelector(':scope > .right');
      set(left, { 'background-color': '#e7e7e7', padding: '5px 6px', float: 'none', width: 'auto',
                  'font-weight': 'bold', 'text-transform': 'capitalize', border: '0' });
      if (right) {
        set(left, { 'align-self': 'stretch' });
        set(right, { 'background-color': '#cfefcf', padding: '5px 6px', float: 'none',
                     width: 'auto', 'text-align': 'left', border: '0', margin: '0' });
        right.querySelectorAll('div, span, a').forEach(el => set(el, { 'background-color': 'transparent' }));
      }
    });
    section.querySelectorAll('.signature, .profile-viewers-upsell, .profile-action-list')
      .forEach(el => set(el, { padding: '6px', margin: '0' }));
  });
  const actions = card.querySelector('.profile-action-panel');
  if (actions) set(actions, box);
  // "Other actions" and "Recently uploaded" get the same green title bar as the other sections
  const bar = { 'background-color': '#629d68', color: '#fff', '-webkit-text-fill-color': '#fff', 'font-weight': 'bold',
                'letter-spacing': '1px', padding: '6px 8px', margin: '0', border: '0', 'border-bottom': '1px solid #1e3a1e',
                'border-radius': '0', 'font-size': '16px', 'font-family': 'Verdana, Tahoma, sans-serif', 'text-align': 'left' };
  document.querySelectorAll('.profile-action-panel-title, .profile-gallery-card .view_profile_title').forEach(t => {
    set(t, bar);
    t.querySelectorAll('*').forEach(el => set(el, { color: '#fff', '-webkit-text-fill-color': '#fff',
      'background-color': 'transparent', padding: '0', margin: '0', 'font-weight': 'bold' }));
  });
  document.querySelectorAll('.profile-gallery-card').forEach(g => set(g, box));
  if (actions) {
    set(actions, { 'background-color': '#e7e7e7' });
    actions.querySelectorAll('.profile-action-list').forEach(l => set(l, { padding: '6px', margin: '0',
      'background-color': 'transparent', width: 'auto' }));
  }
}

// writing a post, private messages and search pages, in the old grey boxes
// (their HTML hasn't been seen yet, so this goes by the usual phpBB names)
function classicForms() {
  if (!/^\/(posting|ucp|search)\.php/.test(location.pathname)) return;
  document.querySelectorAll('.panel, fieldset.fields1, fieldset.fields2, div.search.post, .post.pm')
    .forEach(p => {
      if (p.closest('#qr_postform')) return;
      set(p, { border: '1px solid #1e3a1e', 'border-radius': '0', 'box-shadow': 'none',
               'background-color': '#e7e7e7', 'background-image': 'none' });
    });
  document.querySelectorAll('textarea, input[type=text], input[type=search], input[type=email], select')
    .forEach(f => {
      if (f.closest('#qr_postform, kds-settings')) return;
      set(f, { 'background-color': '#fff', color: '#000', '-webkit-text-fill-color': '#000',
               border: '1px solid #999', 'border-radius': '0', 'box-shadow': 'none',
               'font-family': 'Verdana, sans-serif', 'font-size': f.matches('textarea') ? '12px' : '11px' });
    });
  document.querySelectorAll('input[type=submit], input.button1, input.button2, button.button1, ' +
      'button.button2, .submit-buttons button, fieldset.submit-buttons input')
    .forEach(b => { if (!b.closest('#qr_postform')) bevelButton(b); });
  // private messages / search: the heading ("Inbox 11", "Search results") as one green bar across the box,
  // its button (New message) on the right; the list under it no wider than the box (the forum pulls it 8px out)
  document.querySelectorAll('header.ttg-ui-head').forEach(h => {
    set(h, { display: 'flex', 'flex-direction': 'row', 'flex-wrap': 'nowrap', 'align-items': 'center',
             'justify-content': 'space-between', gap: '8px', 'text-align': 'left', 'min-height': '0', height: 'auto',
             'background-color': '#629d68', 'background-image': 'none', border: '1px solid #1e3a1e',
             padding: '0 6px 0 0', margin: '0', 'border-radius': '0' });
    h.querySelectorAll('.ttg-ui-title').forEach(t => {
      set(t, { 'background-color': 'transparent', border: '0', margin: '0', flex: '1 1 auto', width: 'auto',
               'justify-content': 'flex-start', 'text-align': 'left' });
      t.querySelectorAll('*').forEach(el => set(el, { 'background-color': 'transparent', color: '#fff',
        '-webkit-text-fill-color': '#fff', 'margin-left': '8px' }));
    });
    h.querySelectorAll('.ttg-ui-head-action').forEach(b => set(b, { margin: '0', 'flex': 'none' }));
  });
  document.querySelectorAll('.ttg-ui-card').forEach(c => set(c, { 'margin-left': '0', 'margin-right': '0',
    'border-radius': '0' }));
}
function bevelButton(b) {
  set(b, bevel);
  b.querySelectorAll('*').forEach(el => set(el, { color: '#fff', '-webkit-text-fill-color': '#fff',
    'background-color': 'transparent' }));
}

// X (Twitter) links and share buttons get the old Twitter bird
function classicTwitter() {
  document.querySelectorAll('a.outbound-link-icon[href*="twitter.com"], a.outbound-link-icon[href*="x.com"]')
    .forEach(a => {
      if (a.querySelector('[data-kds-bird]')) return;
      const old = a.querySelector(':scope > svg, :scope > i, :scope > img');
      const size = Math.round((old && old.getBoundingClientRect().width) || 0) || 32;
      a.querySelectorAll(':scope > svg, :scope > i, :scope > img').forEach(e => set(e, { display: 'none' }));
      const bird = document.createElement('img');
      bird.dataset.kdsBird = '1';
      bird.src = oldButtons.twitter;
      bird.alt = 'Twitter';
      set(bird, { width: size + 'px', height: size + 'px', border: '0', 'border-radius': '0',
                  'max-width': 'none', display: 'inline-block', 'vertical-align': 'middle',
                  outline: '0', 'image-rendering': 'auto' });
      a.appendChild(bird);
      set(a, { 'background-color': 'transparent', 'border-radius': '0' });
    });
  document.querySelectorAll('.sr-ic.tw, [class*="fa-x-twitter"], [class*="fa-twitter"]').forEach(i => set(i, {
    'background-image': `url("${oldButtons.twitter}")`, 'background-size': 'contain',
    'background-repeat': 'no-repeat', 'background-position': 'center', 'background-color': 'transparent',
    color: 'transparent', '-webkit-text-fill-color': 'transparent', 'min-width': '25px', 'min-height': '25px' }));
}

// the bottom of the old pages: theme chooser, the trail home, a bar of forum links and a radio bar
function classicBottom() {
  if (document.querySelector('[data-kds-bottom]')) return;
  const box = document.createElement('div');
  box.dataset.kdsBottom = '1';
  set(box, { margin: '12px 0', 'font-family': 'Verdana, sans-serif', clear: 'both' });

  // Choose a theme
  const chooser = document.createElement('div');
  const label = document.createElement('span');
  label.textContent = 'Choose a theme: ';
  const pick = document.createElement('select');
  names.forEach(n => {
    const o = document.createElement('option');
    o.value = n;
    o.textContent = 'KDS ' + n;
    o.selected = n === current;
    pick.appendChild(o);
  });
  pick.addEventListener('change', () => {
    if (isNight()) save('kdsNightPick', { theme: pick.value, until: nightEnds() });
    else localStorage.setItem('kdsTheme', pick.value);
    location.reload();
  });
  set(pick, { 'font-family': 'Verdana, sans-serif', 'font-size': '11px', 'background-color': '#fff',
    color: '#000', '-webkit-text-fill-color': '#000', border: '1px solid #999', 'border-radius': '0',
    padding: '1px 2px', height: 'auto', width: 'auto', 'max-width': '60%', margin: '0 0 0 6px' });
  chooser.append(label, pick);
  set(chooser, { border: '2px solid #ccc', 'background-color': '#f7f7f7', color: '#555',
    '-webkit-text-fill-color': '#555', 'font-size': '11px', padding: '5px 8px', margin: '0 0 14px',
    display: 'flex', 'align-items': 'center' });
  set(label, { color: '#555', '-webkit-text-fill-color': '#555', 'font-size': '11px' });

  // the trail home
  const trail = document.createElement('div');
  const tri = document.createElement('img');
  tri.src = oldButtons.tri;
  tri.alt = '';
  set(tri, { width: '16px', height: '16px', border: '0', 'border-radius': '0', 'max-width': 'none',
             display: 'inline', 'vertical-align': 'middle', margin: '0 4px 0 0' });
  const home = document.createElement('a');
  home.href = '/';
  home.textContent = 'Kerrydale Street - A Celtic Football Club forum';
  set(home, { color: '#000', '-webkit-text-fill-color': '#000', 'text-decoration': 'underline',
              'font-size': '12px' });
  trail.append(tri, home);
  set(trail, { margin: '0 0 10px', 'font-size': '12px' });

  // the green bars of links
  const bar = (items, lead) => {
    const strip = document.createElement('div');
    if (lead) {
      const b = document.createElement('strong');
      b.textContent = lead;
      set(b, { color: '#000', '-webkit-text-fill-color': '#000', 'font-size': '10px', padding: '0 4px 0 8px' });
      strip.appendChild(b);
    }
    items.forEach(([words, href], i) => {
      const a = document.createElement('a');
      a.textContent = words;
      a.href = href;
      if (/^https?:/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; }
      set(a, { color: '#fff', '-webkit-text-fill-color': '#fff', 'font-weight': 'bold', 'font-size': '10px',
        'text-decoration': 'none', padding: '0 5px', 'line-height': '18px', 'white-space': 'nowrap',
        'border-right': i < items.length - 1 ? '1px solid #fff' : '0', display: 'inline-block',
        // each line shared out evenly, no big gap at the end of the last one
        'flex-grow': '1', 'text-align': 'center' });
      a.addEventListener('pointerenter', () => set(a, { 'background-color': '#000' }));
      a.addEventListener('pointerleave', () => set(a, { 'background-color': 'transparent' }));
      strip.appendChild(a);
    });
    set(strip, { 'background-color': '#629d68', border: '1px solid #000', padding: '3px 2px',
                 margin: '0 0 10px', 'line-height': '18px', display: 'flex', 'flex-wrap': 'wrap',
                 'align-items': 'center' });
    strip.dataset.kdsLinkbar = '1';
    return strip;
  };
  const forums = bar([['All', '/'],
    ['Celtic', '/celtic-football-club-discussion-forum-f5/'],
    ['Tickets/Travel', '/cscs-tickets-and-travel-forum-f8/'],
    ['Wiki', '/celtic-wiki-f10/'],
    ['General', '/general-discussion-forum-f6/'],
    ['Sport', '/sport-f19/'],
    ['F&D', '/food-drink-f11/'],
    ['Entertainment', '/entertainment-forum-f13/'],
    ['Travel', '/travel-forum-f14/'],
    ['Tipsters', '/tipsters-competitions-f15/'],
    ['Tech', '/tech-and-games-f16/'],
    ['KDS', '/site-suggestions-announcements-help-and-feedback-f17/'],
    ['Repository', '/repository-for-exceptional-threads-f18/']]);
  const radio = bar([['Radio Scotland', 'https://www.bbc.co.uk/sounds/play/live:bbc_radio_scotland_fm'],
    ['Clyde 1', 'https://radioplayer.planetradio.co.uk/cl1'],
    ['talkSPORT', 'https://talksport.com/']], 'Radio:');

  box.append(chooser, trail, forums, radio);
  // when the links need more than one line, the lines get as near the same width as they can
  // (13 links: 7 and 6, not 8 and 5); worked out again when the screen turns
  const balance = () => box.querySelectorAll('[data-kds-linkbar]').forEach(strip => {
    strip.querySelectorAll('[data-kds-break]').forEach(b => b.remove());
    const links = [...strip.querySelectorAll(':scope > a')];
    if (!links.length || !strip.offsetWidth) return;
    links.forEach(a => set(a, { 'flex-grow': '0' }));
    const lead = strip.querySelector(':scope > strong');
    const cs = getComputedStyle(strip);
    const room = strip.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) -
      (lead ? lead.offsetWidth : 0) - 1;
    const widths = links.map(a => a.getBoundingClientRect().width);
    const total = widths.reduce((x, y) => x + y, 0);
    let rows = [links.length];
    for (let lines = Math.ceil(total / room); lines > 1 && lines <= links.length; lines++) {
      // break where the running width comes closest to each equal share
      const cum = widths.map((w, i) => widths.slice(0, i + 1).reduce((x, y) => x + y, 0));
      const cuts = [];
      for (let k = 1; k < lines; k++) {
        let best = -1;
        for (let j = (cuts[k - 2] || 0) + 1; j < links.length; j++)
          if (best < 0 || Math.abs(cum[j - 1] - total * k / lines) < Math.abs(cum[best - 1] - total * k / lines)) best = j;
        if (best > 0) cuts.push(best);
      }
      const edges = [0, ...cuts, links.length];
      const fits = edges.slice(1).every((end, r) =>
        widths.slice(edges[r], end).reduce((x, y) => x + y, 0) <= room);
      if (fits && cuts.length === lines - 1) { rows = cuts; break; }
    }
    links.forEach((a, i) => set(a, { 'flex-grow': '1',
      'border-right': i < links.length - 1 && !rows.includes(i + 1) ? '1px solid #fff' : '0' }));
    if (rows.length && rows[0] !== links.length) rows.forEach(at => {
      const br = document.createElement('div');
      br.dataset.kdsBreak = '1';
      br.style.cssText = 'flex-basis:100%;height:0;';
      links[at].before(br);
    });
  });
  requestAnimationFrame(balance);
  setTimeout(balance, 800);
  window.addEventListener('resize', () => { clearTimeout(balance.t); balance.t = setTimeout(balance, 200); });
  // after the page's own content (the wrapper round it lays its parts out in its own order)
  const body = document.querySelector('#page-body');
  const footer = document.querySelector('footer#footer, footer.site-footer');
  if (body) body.after(box);
  else if (footer) footer.before(box);
  else document.body.appendChild(box);
}

// the strip above the topic list (New Topic, Subscribe, search, topic count) tidied onto one neat line
function classicActionBar() {
  // only the topic lists' strips (threads have their own); the bottom one is laid out like the top,
  // its page numbers first, straight under the list
  document.querySelectorAll('.action-bar.bar-top, .action-bar.bar-bottom').forEach(barTop => {
    if (!barTop.querySelector('#forum-search, .newtopic-button-container')) return;
    if (barTop.matches('.bar-bottom') && threadId) return;
    if (barTop.matches('.bar-bottom')) barTop.dataset.kdsBottomline = '1';
    set(barTop, { display: 'flex', 'flex-wrap': 'wrap', 'align-items': 'center', gap: '6px 14px',
                  padding: '4px 0', margin: '6px 0', 'min-height': '0', height: 'auto' });
    [...barTop.children].forEach(el => set(el, { margin: '0', float: 'none', 'min-height': '0' }));
    barTop.querySelectorAll('.newtopic-button-container, .newtopic-button-container > .button')
      .forEach(el => set(el, { display: 'inline-flex', 'align-items': 'center', margin: '0', padding: '0',
                               'background-color': 'transparent', border: '0', 'box-shadow': 'none' }));
    barTop.querySelectorAll('.newtopic-button-container .caret').forEach(c => set(c, { 'margin-left': '2px',
      padding: '0 4px', 'background-color': 'transparent', border: '0' }));
    barTop.querySelectorAll('.watch-topic-link, .sr-b .button, .watch-topic-link .lb').forEach(el => set(el, {
      'font-size': '11px', padding: '0', margin: '0', 'background-color': 'transparent', border: '0',
      'box-shadow': 'none', height: 'auto', 'min-height': '0', width: 'auto' }));
    barTop.querySelectorAll('.watch-topic-link .lb').forEach(el => set(el, { display: 'inline',
      'font-family': 'Verdana, sans-serif', 'margin-left': '4px' }));
    const search = barTop.querySelector('.search-box');
    if (search) {
      set(search, { flex: '1 1 120px', 'max-width': '260px', 'margin-left': 'auto', padding: '0', border: '0',
                    'background-color': 'transparent', 'box-shadow': 'none', height: 'auto' });
      search.querySelectorAll('form, fieldset').forEach(f => set(f, { display: 'flex', margin: '0', padding: '0',
        border: '0', 'background-color': 'transparent', height: 'auto', 'align-items': 'stretch' }));
      const input = search.querySelector('input.search, input[type=search]');
      if (input) set(input, { 'font-family': 'Verdana, sans-serif', 'font-size': '11px', height: '24px',
        'min-height': '0', 'max-height': '24px', 'box-sizing': 'border-box', 'line-height': '18px',
        padding: '2px 4px', border: '1px solid #999', 'border-right': '0', 'border-radius': '0',
        'background-color': '#fff', color: '#000', '-webkit-text-fill-color': '#000', 'box-shadow': 'none',
        flex: '1 1 auto', 'min-width': '0', width: 'auto', margin: '0' });
      const go = search.querySelector('button');
      if (go) {
        set(go, { ...bevel, margin: '0', padding: '0 7px', height: '24px', 'min-height': '0', 'max-height': '24px',
                  'box-sizing': 'border-box', 'line-height': '1', 'min-width': '0', width: 'auto',
                  display: 'inline-flex', 'align-items': 'center', 'align-self': 'center' });
        // anything round the button sized to it, not taller or shorter
        for (let el = go.parentElement; el && el !== search && !el.matches('fieldset, form'); el = el.parentElement)
          set(el, { height: '24px', 'min-height': '0', margin: '0', padding: '0', display: 'flex', 'align-items': 'center' });
        if (input) set(input, { 'align-self': 'center' });
        go.querySelectorAll('i').forEach(i => set(i, { color: '#fff', '-webkit-text-fill-color': '#fff',
          'font-size': '11px', 'background-color': 'transparent' }));
      }
    }
    // the topic list's Jump to: small writing at the right, as in threads
    if (!threadId) [...document.querySelectorAll('span, a, div, button')].filter(el => !el.children.length &&
      /^\s*Jump to\s*$/i.test(el.textContent)).forEach(el => {
      const jump = el.closest('.dropdown-container') || el;
      set(jump, { 'font-size': '11px', 'font-family': 'Verdana, sans-serif', 'margin-left': 'auto' });
      jump.querySelectorAll('*').forEach(c => { if (!c.closest('.dropdown')) set(c, { 'font-size': '11px',
        'font-family': 'Verdana, sans-serif', padding: '2px 0', 'min-height': '0', height: 'auto' }); });
      // on the bottom strip's NEW TOPIC line, at the right; its old row hidden once empty
      const bottom = document.querySelector('.action-bar.bar-bottom[data-kds-bottomline]');
      const old = jump.parentElement;
      if (bottom && !bottom.contains(jump)) {
        bottom.appendChild(jump);
        if (old && old !== document.body && !showsSomething(old)) { set(old, { display: 'none' }); hideEmptyUp(old); }
        return;
      }
      if (old && old !== document.body && !bottom) set(old, { display: 'flex', 'justify-content': 'flex-end',
        'align-items': 'center', margin: '4px 0', padding: '0', 'min-height': '0' });
    });
    // "Mark topics read • 46974 topics" and the page numbers on one line underneath
    barTop.querySelectorAll('.pagination').forEach(p => {
      if (getComputedStyle(p).display === 'none') return;
      // overflow shown: the forum's strip hides what sticks out, which cut the Jump to page box in half
      set(p, { 'flex-basis': '100%', 'font-size': '11px', margin: '0', padding: '0', 'min-height': '0', overflow: 'visible',
               display: 'flex', 'flex-wrap': 'wrap', 'align-items': 'center', 'justify-content': 'flex-end',
               gap: '2px 6px', 'text-align': 'right' });
      // "Mark topics read • 46974 topics" on one line
      p.querySelectorAll(':scope > .viewforum-mark-actions, :scope > .viewforum-topic-count, ' +
                         ':scope > .viewforum-mark-actions > *').forEach(el => {
        // left alone if hidden (the "Hide Mark topics read" setting)
        if (getComputedStyle(el).display === 'none') return;
        set(el, { display: 'inline', 'font-size': '11px', margin: '0', padding: '0', float: 'none',
                  position: 'static', flex: '0 1 auto', width: 'auto', height: 'auto', 'min-height': '0',
                  'line-height': '1.4' });
      });
      if (barTop.matches('.bar-bottom')) set(p, { order: '-1', 'margin-bottom': '4px' });
      // the sort button small, as in threads
      barTop.querySelectorAll('form.topic-display-options-form').forEach(f => {
        set(f, { margin: '0', padding: '0', flex: 'none' });
        f.querySelectorAll('.sort-tools, .sort-tools > .button, .button').forEach(el => set(el, { margin: '0',
          'min-height': '0', height: 'auto', padding: '2px 4px', 'background-color': 'transparent', border: '0',
          'box-shadow': 'none' }));
      });
      const sep = p.querySelector('.viewforum-count-sep');
      const mark = p.querySelector('.viewforum-mark-actions a.mark, .viewforum-mark-actions a');
      if (sep && mark && !cfg.hideMarkRead && getComputedStyle(mark).display !== 'none' &&
          !p.querySelector('[data-kds-pgroup]'))
        set(sep, { display: 'inline', margin: '0 4px' });
      // the page numbers below, as small text links like the old board's
      p.querySelectorAll(':scope > ul').forEach(ul => {
        set(ul, { display: 'flex', 'flex-wrap': 'wrap', 'justify-content': 'flex-end', 'align-items': 'center',
                  gap: '0', margin: '0 0 0 auto', padding: '0' });
        ul.querySelectorAll(':scope > li').forEach(li => {
          set(li, { margin: '0', padding: '0', 'background-color': 'transparent', border: '0',
                    'min-width': '0', width: 'auto', height: 'auto' });
          li.querySelectorAll(':scope > a, :scope > span').forEach(a => set(a, { 'background-color': 'transparent',
            'background-image': 'none', border: '0', 'border-radius': '0', 'box-shadow': 'none',
            padding: '2px 4px', margin: '0', 'min-width': '0', width: 'auto', height: 'auto',
            'line-height': '1.4', 'font-family': 'Verdana, sans-serif', 'font-size': '12px', color: '#000',
            '-webkit-text-fill-color': '#000', 'text-decoration': li.matches('.active, .ellipsis') ||
              a.querySelector('i') ? 'none' : 'underline', 'font-weight': li.matches('.active') ? 'bold' : 'normal' }));
          const now = li.matches('.active') && li.querySelector(':scope > span');
          if (now && !/^\[/.test(now.textContent)) now.textContent = '[' + now.textContent.trim() + ']';
        });
      });
      // the topic count goes on the line with the page numbers; "Mark topics read" after them
      const count = p.querySelector(':scope > .viewforum-topic-count');
      const pages = p.querySelector(':scope > ul');
      if (count && pages && !p.querySelector('[data-kds-pgroup]')) {
        const group = document.createElement('span');
        group.dataset.kdsPgroup = '1';
        set(group, { display: 'flex', 'flex-wrap': 'wrap', 'align-items': 'center', 'justify-content': 'flex-end',
                     gap: '0 8px', 'margin-left': 'auto', flex: '0 1 auto' });
        p.prepend(group);
        group.append(count, pages);
        set(pages, { margin: '0' });
        if (sep) set(sep, { display: 'none' });
        // Mark topics read on the left (when shown), the count and pages always on the right
        const actions = p.querySelector(':scope > .viewforum-mark-actions');
        if (actions) { p.prepend(actions); set(actions, { 'margin-left': '0', 'margin-right': 'auto' }); }
        set(group, { 'margin-left': 'auto' });
        set(p, { 'justify-content': 'space-between' });
      }
    });
  });
}

// the old line at the very bottom
function classicFooter() {
  const footer = document.querySelector('footer#footer, footer.site-footer');
  if (!footer || footer.querySelector('[data-kds-powered]')) return;
  const line = document.createElement('div');
  line.dataset.kdsPowered = '1';
  line.innerHTML = 'Hosted for free by <u>InvisionFree</u> (<u>Terms of Use: Updated 7/7/05</u>) | ' +
    'Powered by <u>Invision Power Board</u> v1.3 Final &copy; 2003 <u>IPS, Inc.</u>';
  set(line, { 'background-color': '#e7e7e7', border: '1px solid #000', 'font-size': '10px',
    'line-height': '12px', padding: '4px 6px', margin: '8px auto', 'text-align': 'center',
    'font-family': 'Verdana, sans-serif', color: '#000', '-webkit-text-fill-color': '#000',
    'max-width': '760px', 'box-sizing': 'border-box', display: 'block', width: 'auto' });
  footer.prepend(line);
}

// the forum's "Read more posts (619 remaining)" button (the innermost element saying so)
function readMoreButton() {
  const found = [...document.querySelectorAll('a, button, [role="button"], div, span, p, h3, h4')]
    .filter(el => !el.closest('[data-kds-foot], div.post[id^="p_"]') && el.textContent.length < 80 &&
      /^read more posts\b/i.test(el.textContent.trim()));
  const inner = found.find(el => !found.some(o => o !== el && el.contains(o)));
  return inner ? inner.closest('a, button, [role="button"]') || inner : null;
}

// the bottom of a thread tidied like the top: First unread post on the left and the pages on the
// right straight under the last post; under that "More (619 remaining)" left and the post count right
function classicThreadBottom() {
  if (!threadId) return;
  const posts = [...document.querySelectorAll('div.post[id^="p_"]')];
  const lastPost = posts[posts.length - 1];
  if (!lastPost) return;
  const forumMore = readMoreButton();
  let wrap = document.querySelector('[data-kds-foot]');
  if (!wrap) {
    const pager = [...document.querySelectorAll('kds-pager:not([data-kds-top])')].pop();
    if (!pager || !(lastPost.compareDocumentPosition(pager) & Node.DOCUMENT_POSITION_FOLLOWING)) return;
    const shadow = pager.shadowRoot;
    wrap = document.createElement('div');
    wrap.dataset.kdsFoot = '1';
    const font = { 'font-size': '11px', 'font-family': 'Verdana, sans-serif', 'white-space': 'nowrap' };
    const upper = document.createElement('div');
    set(upper, { display: 'flex', 'flex-wrap': 'wrap', 'align-items': 'center', gap: '2px 10px',
                 width: '100%' });
    const first = shadow && shadow.querySelector('.info a');
    if (first && first.href) {
      const unread = document.createElement('a');
      unread.href = first.href;
      unread.textContent = '( ' + first.textContent.trim() + ' )';
      set(unread, font);
      upper.appendChild(unread);
    }
    pager.dataset.kdsBottom = '1';
    upper.appendChild(pager);
    set(pager, { flex: '0 1 auto', margin: '0 0 0 auto', width: 'auto', 'min-width': '0' });
    const lower = document.createElement('div');
    set(lower, { display: 'flex', 'align-items': 'center', gap: '8px', width: '100%', 'margin-top': '6px' });
    const more = document.createElement('a');
    more.href = '#';
    more.dataset.kdsMore = '1';
    more.addEventListener('click', e => {
      e.preventDefault();
      const button = readMoreButton();
      if (button) button.click();
    });
    set(more, { ...font, 'font-size': '12px', 'font-weight': 'bold' });
    const total = document.createElement('span');
    total.textContent = shadow ? shadow.querySelector('.total').textContent : '';
    set(total, { ...font, 'margin-left': 'auto' });
    lower.append(more, total);
    wrap.append(upper, lower);
    set(wrap, { display: 'block', width: '100%', margin: '6px 0 10px', padding: '0', 'box-sizing': 'border-box',
                'list-style': 'none' });
  }
  // "More (619 remaining)" while the forum still has its button; the forum's own one hidden
  const more = wrap.querySelector('[data-kds-more]');
  const live = forumMore && !forumMore.hidden && !forumMore.disabled && forumMore.style.display !== 'none' &&
    !/\b(hidden|d-none|disabled)\b/.test(forumMore.className);
  if (live) {
    const left = (forumMore.textContent.match(/\(([\d,]+)\s+remaining\)/i) || [])[1];
    more.textContent = left ? 'More (' + left + ' remaining)' : 'More';
    // hidden with the box round it, when that holds nothing else
    let box = forumMore;
    while (box.parentElement && box.parentElement !== document.body &&
           !/\w/.test(box.parentElement.textContent.replace(forumMore.textContent, '')) &&
           !box.parentElement.querySelector('div.post, [data-kds-foot], kds-pager, form')) box = box.parentElement;
    box.dataset.kdsMoreSrc = '1';
    if (!document.getElementById('kds-more-src')) {
      const css = document.createElement('style');
      css.id = 'kds-more-src';
      css.textContent = '[data-kds-more-src] { display:none !important; }';
      document.head.appendChild(css);
    }
  }
  set(more, { display: live ? 'inline' : 'none' });
  // straight under the last post, also after more posts have loaded below it
  const common = posts[0] === lastPost ? lastPost.parentElement
    : [...function* () { for (let e = posts[0].parentElement; e; e = e.parentElement) yield e; }()]
      .find(e => e.contains(lastPost));
  let child = lastPost;
  while (child.parentElement && child.parentElement !== common) child = child.parentElement;
  if (child.nextElementSibling !== wrap) child.after(wrap);
  // the boxes the forum's own pages and Read more sat in are empty now: no space left behind
  document.querySelectorAll('[data-kds-paged], [data-kds-more-src]').forEach(hideEmptyUp);
}

// something on show inside: writing, a picture, a box to type in, a button
function showsSomething(el) {
  return [...el.querySelectorAll('*')].some(c => c.offsetHeight && (
    c.matches('img, svg, input, textarea, select, button, iframe, video, kds-pager, kds-score') ||
    [...c.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim())));
}
// hides the biggest box round el that has nothing else on show
function hideEmptyUp(el) {
  let empty = null;
  for (let e = el.parentElement; e && e !== document.body && !e.matches('div.post, #page-body, form') &&
       !e.querySelector('div.post[id^="p_"], [data-kds-foot], form') && !showsSomething(e); e = e.parentElement)
    empty = e;
  if (empty) set(empty, { display: 'none' });
}

// the box under the reply box (Subscribe, Share, sort, Return to, Jump to, Next Unread Topic):
// one small grey 2008-style box, small Verdana writing, no rule across it, no second sort button
function classicThreadFoot() {
  if (!threadId) return;
  const back = [...document.querySelectorAll('a')].find(a => /^\s*Return to\b/i.test(a.textContent) &&
    !a.closest('[data-kds-foot], div.post[id^="p_"]'));
  if (!back) return;
  // the biggest box round it holding no posts, reply box, page numbers or title
  let box = back.parentElement;
  const tooMuch = el => el === document.body || el.matches('#page-body, .wrap, main') ||
    el.querySelector('div.post[id^="p_"], #qr_postform, [data-kds-foot], h1, h2, kds-pager');
  while (box.parentElement && !tooMuch(box.parentElement)) box = box.parentElement;
  if (box.dataset.kdsTail) return;
  box.dataset.kdsTail = '1';
  const inMenu = el => el.closest('.dropdown, .dropdown-contents, [class*="dropdown-menu"]') &&
    !el.matches('.dropdown-container, .dropdown-trigger');
  set(box, { border: '1px solid #1e3a1e', 'background-color': '#e7e7e7', padding: '4px 8px', margin: '8px 0',
             'border-radius': '0', 'box-shadow': 'none', 'box-sizing': 'border-box' });
  box.querySelectorAll('*').forEach(el => {
    if (inMenu(el)) return;
    // icons keep their own icon font (Verdana on them drew grey squares)
    const icon = el.matches('i, .icon, .fa, [class*="fa-"], .caret');
    set(el, { 'font-size': '11px', 'line-height': '1.5',
              'border-top-width': '0', 'border-bottom-width': '0', 'box-shadow': 'none',
              'background-color': 'transparent', 'background-image': 'none', 'min-height': '0' });
    if (!icon) set(el, { 'font-family': 'Verdana, sans-serif' });
    if (el.matches('hr')) set(el, { display: 'none' });
    if (el.matches('.button, a.button, button, .dropdown-trigger, .jumpbox-return, .action-bar, ' +
                   '.action-bar > *, .dropdown-container'))
      set(el, { padding: '2px 0', margin: '0 12px 0 0', height: 'auto', border: '0', width: 'auto' });
    if (el.matches('i, .icon')) set(el, { 'font-size': '12px', 'margin-right': '4px' });
  });
  // the rows: one line each where they fit, Jump to on the right of Return to
  box.querySelectorAll('.action-bar, .jumpbox, [class*="jump"]').forEach(row => {
    if (inMenu(row) || row.closest('[class*="jump"]') !== row && row.parentElement.closest('[class*="jump"]')) return;
    set(row, { display: 'flex', 'flex-wrap': 'wrap', 'align-items': 'center', gap: '2px 12px', margin: '2px 0',
               padding: '0', float: 'none' });
  });
  const jump = [...box.querySelectorAll('*')].find(el => !inMenu(el) && /^\s*Jump to\s*$/i.test(el.textContent) &&
    !el.children.length);
  const jumpBox = jump && (jump.closest('.dropdown-container') || jump.closest('.dropdown-trigger') || jump);
  if (jumpBox) set(jumpBox, { 'margin-left': 'auto', 'margin-right': '0' });
  // Jump to joins Subscribe and Share: one row of three equal parts, a button in the middle of each
  const bar = box.querySelector('.topic-action-bar');
  if (bar && jumpBox && jumpBox.matches('.dropdown-container') && !bar.contains(jumpBox)) bar.appendChild(jumpBox);
  if (bar) {
    bar.querySelectorAll(':scope > .action-bar').forEach(el => set(el, { display: 'none' }));
    set(bar, { display: 'grid', 'grid-template-columns': 'repeat(3, minmax(0, 1fr))', 'justify-items': 'center',
               'align-items': 'center', gap: '4px 0', margin: '4px 0', padding: '0' });
    [...bar.children].forEach(el => set(el, { margin: '0', float: 'none' }));
    bar.querySelectorAll('[data-kds-pic]').forEach(el => set(el, { margin: '0' }));
  }
  // the sort button is already at the top of the thread (its form has no class of its own on the real site)
  box.querySelectorAll('form.topic-display-options-form, .sort-tools').forEach(f =>
    set(f.closest('form') || f, { display: 'none' }));
}

// OPTIONS button beside the page numbers in a thread, opening Track / Email / Print this topic
function classicTopicOptions() {
  if (!threadId || document.querySelector('[data-kds-options]')) return;
  const pager = document.querySelector('kds-pager');
  if (!pager) return;
  const watch = document.querySelector('a[href*="watch=topic"]');
  const print = document.querySelector('a[href*="view=print"]');
  const wrap = document.createElement('div');
  wrap.dataset.kdsOptions = '1';
  const button = document.createElement('a');
  button.href = '#';
  button.title = 'Open Topic Options';
  const img = document.createElement('img');
  img.src = oldButtons.options;
  img.alt = 'Topic Options';
  set(img, { display: 'block', height: '25px', width: 'auto', 'max-width': 'none', border: '0',
             'border-radius': '0', margin: '0' });
  button.appendChild(img);
  set(button, { display: 'inline-block', 'line-height': '0', margin: '2px 0' });
  const box = document.createElement('div');
  const head = document.createElement('div');
  head.append(navIcon(), 'Topic Options');
  set(head, { 'background-color': '#629d68', color: '#fff', '-webkit-text-fill-color': '#fff',
              'font-weight': 'bold', 'letter-spacing': '1px', padding: '6px 5px' });
  box.appendChild(head);
  const option = (words, action) => {
    const a = document.createElement('a');
    a.textContent = words;
    a.href = typeof action === 'string' ? action : '#';
    if (typeof action === 'function') a.addEventListener('click', e => { e.preventDefault(); action(); });
    set(a, { display: 'block', padding: '6px', 'border-top': '1px solid #fff',
             'background-color': '#e7e7e7', color: '#000', '-webkit-text-fill-color': '#000',
             'text-decoration': 'underline' });
    box.appendChild(a);
  };
  if (watch) option(/unwatch/.test(watch.href) ? 'Stop tracking this topic' : 'Track this topic', watch.href);
  option('Email this topic', () => sharePost(location.href.split('#')[0]));
  option('Print this topic', print ? print.href : () => window.print());
  set(box, { display: 'none', border: '1px solid #1e3a1e', 'max-width': '260px', 'font-size': '11px',
             'font-family': 'Verdana, sans-serif', margin: '2px 0 6px' });
  button.addEventListener('click', e => {
    e.preventDefault();
    box.style.setProperty('display', box.style.display === 'none' ? 'block' : 'none', 'important');
  });
  // one line: OPTIONS and the sort button on the left, the post count and the pages on the right
  // (First unread post, when there is one, on a small line under it); the options open underneath
  const line = document.createElement('div');
  set(line, { display: 'flex', 'flex-wrap': 'wrap', 'align-items': 'center', gap: '4px 8px', width: '100%' });
  const lower = document.createElement('div');
  set(lower, { display: 'flex', 'align-items': 'center', width: '100%', 'margin-top': '2px' });
  pager.before(wrap);
  wrap.append(line, box, lower);
  pager.dataset.kdsTop = '1';
  const shadow = pager.shadowRoot;
  const total = document.createElement('span');
  total.textContent = shadow ? shadow.querySelector('.total').textContent : '';
  set(total, { 'margin-left': 'auto', 'font-size': '11px', 'font-family': 'Verdana, sans-serif',
               'white-space': 'nowrap' });
  line.append(button);
  const first = shadow && shadow.querySelector('.info a');
  if (first && first.href) {
    const unread = document.createElement('a');
    unread.href = first.href;
    unread.textContent = '( ' + first.textContent.trim() + ' )';
    set(unread, { 'font-size': '11px', 'font-family': 'Verdana, sans-serif', 'white-space': 'nowrap' });
    lower.appendChild(unread);
  } else set(lower, { display: 'none' });
  set(pager, { flex: '0 1 auto', margin: '0', width: 'auto', 'min-width': '0' });
  set(wrap, { width: '100%', margin: '4px 0', 'box-sizing': 'border-box' });
  // OPTIONS starts where ADD REPLY above it starts, and the pages end as far in from the right
  const inset = () => {
    const add = document.querySelector('.topic-action-bar a.specialbutton, .topic-action-bar [data-kds-pic]');
    if (!add || !wrap.isConnected) return;
    const pad = Math.round(add.getBoundingClientRect().left - wrap.getBoundingClientRect().left);
    if (pad < 0 || pad > 60) return;
    set(wrap, { 'padding-left': pad + 'px', 'padding-right': pad + 'px' });
    const foot = document.querySelector('[data-kds-foot]');
    if (foot) set(foot, { 'padding-left': pad + 'px', 'padding-right': pad + 'px', 'box-sizing': 'border-box' });
  };
  requestAnimationFrame(inset);
  setTimeout(inset, 800);
  setTimeout(inset, 2500);
  addEventListener('resize', inset);
  // the pages sit right above the first post
  const firstPost = document.querySelector('div.post');
  if (firstPost) set(firstPost, { 'margin-top': '6px' });
  // the sort button straight after OPTIONS, instead of sitting alone under the line
  const sort = document.querySelector('form.topic-display-options-form');
  if (sort) {
    line.appendChild(sort);
    set(sort, { margin: '0', flex: 'none', padding: '0' });
    sort.querySelectorAll('.sort-tools, .sort-tools > .button').forEach(el => set(el, { margin: '0',
      'min-height': '0', height: 'auto', padding: '2px 4px', 'background-color': 'transparent',
      border: '0', 'box-shadow': 'none' }));
  }
  // the post count and the pages stay together on the right (on a line of their own if they must)
  const right = document.createElement('div');
  set(right, { display: 'flex', 'align-items': 'center', gap: '8px', 'margin-left': 'auto', 'flex-wrap': 'nowrap' });
  set(total, { 'margin-left': '0' });
  right.append(total, pager);
  line.append(right);
  // the strip it came from: no space left over
  const lane = wrap.closest('.topic-pagination-bar');
  if (lane) [lane, ...lane.querySelectorAll('.topic-pagination-lane')].forEach(el =>
    set(el, { margin: '0', padding: '0', 'min-height': '0', height: 'auto', width: 'auto', 'max-width': 'none',
              float: 'none', flex: '1 1 auto' }));
  // (on desktop the forum keeps that bar narrower than the posts, so the pages stopped short of the right)
  for (let el = wrap.parentElement; el && el !== lane && lane && lane.contains(el); el = el.parentElement)
    set(el, { width: '100%', 'max-width': 'none' });
  // "Replies: 1067  Page 1 of 54  Subscribed" as one small line of text above
  document.querySelectorAll('.topic-overview-meta').forEach(meta => {
    set(meta, { display: 'block', margin: '4px 0', padding: '0', gap: '0', 'line-height': '1.6' });
    meta.querySelectorAll('.topic-overview-chip').forEach(chip => {
      if (/subscri/i.test(chip.textContent)) return set(chip, { display: 'none' });
      set(chip, { display: 'inline', 'background-color': 'transparent', 'background-image': 'none',
        border: '0', 'box-shadow': 'none', padding: '0', margin: '0 12px 0 0', 'min-height': '0',
        height: 'auto', 'font-size': '11px', 'font-family': 'Verdana, sans-serif',
        color: '#000', '-webkit-text-fill-color': '#000', 'white-space': 'normal' });
      chip.querySelectorAll('*').forEach(el => set(el, { 'font-size': '11px', 'background-color': 'transparent',
        color: '#000', '-webkit-text-fill-color': '#000', margin: '0', padding: '0', display: 'inline' }));
      chip.querySelectorAll('i').forEach(i => set(i, { 'margin-right': '4px' }));
    });
  });
  // no rule and gap between that line and the buttons under it
  document.querySelectorAll('.topic-action-bar').forEach(bar => set(bar, { 'margin-top': '4px',
    'padding-top': '0', 'border-top': '0' }));
  document.querySelectorAll('.topic-info-panel').forEach(panel => set(panel, { 'padding-top': '10px',
    'padding-bottom': '6px', 'margin-bottom': '6px' }));
}

// the quick reply box at the bottom of a thread, as the old Fast Reply, with a FAST REPLY
// button beside ADD REPLY that jumps to it
// the old raised green buttons
const bevel = {
  'background-color': '#4f7f4b', 'background-image': 'linear-gradient(#7fae72, #4f7f4b 55%, #3c5a3c)',
  color: '#fff', '-webkit-text-fill-color': '#fff', border: '1px solid',
  'border-color': '#a9cf9f #23391f #23391f #a9cf9f', 'border-radius': '0', 'font-weight': 'bold',
  'font-family': 'Verdana, sans-serif', 'font-size': '11px', padding: '3px 10px',
  'box-shadow': 'none', height: 'auto', 'min-height': '0', margin: '2px' };

function classicFastReply() {
  const form = document.getElementById('qr_postform');
  if (!form) return;
  if (!form.dataset.kdsFast) {
    form.dataset.kdsFast = '1';
    form.querySelectorAll('.postprofile.reply, i.arrow-before, i.arrow-after')
      .forEach(el => set(el, { display: 'none' }));
    const post = form.querySelector('.post');
    if (post) set(post, { padding: '0', margin: '8px 0', border: '0', 'background-color': 'transparent',
                          'box-shadow': 'none', display: 'block' });
    const body = form.querySelector('.postbody');
    if (body) set(body, { width: '100%', margin: '0', padding: '0', float: 'none', 'max-width': 'none' });
    const fields = form.querySelector('.fields1') || form;
    set(fields, { border: '1px solid #1e3a1e', 'border-radius': '0', padding: '0', margin: '0',
                  'background-color': '#e7e7e7', 'box-shadow': 'none' });
    const title = form.querySelector('.quick-reply-title');
    if (title) {
      title.textContent = 'Fast Reply';
      title.prepend(navIcon());
      set(title, { 'background-color': '#629d68', color: '#fff', '-webkit-text-fill-color': '#fff',
                   'font-weight': 'bold', 'letter-spacing': '1px', padding: '8px 5px', margin: '0',
                   'font-size': '11px', 'font-family': 'Verdana, sans-serif' });
    }
    const boxArea = form.querySelector('#message-box');
    if (boxArea) set(boxArea, { padding: '6px', 'background-color': '#e7e7e7', border: '0',
                                'border-radius': '0', margin: '0' });
    const text = form.querySelector('textarea');
    if (text) set(text, { 'font-family': 'Verdana, sans-serif', 'font-size': '12px', border: '1px solid #999',
                          'border-radius': '0', 'background-color': '#fff', color: '#000',
                          '-webkit-text-fill-color': '#000', 'box-shadow': 'none' });
    const buttons = form.querySelector('fieldset.submit-buttons');
    if (buttons) {
      set(buttons, { 'background-color': '#d5f1d5', padding: '6px', margin: '0', border: '0',
                     'border-top': '1px solid #fff', 'text-align': 'center' });
      buttons.querySelectorAll('button, input[type=submit]').forEach(bevelButton);
    }
  }
  // FAST REPLY picture beside each ADD REPLY
  document.querySelectorAll('a.specialbutton[data-kds-pic]').forEach(add => {
    if (!/add reply/i.test((add.querySelector('img') || {}).alt || '')) return;
    // at the bottom the reply box is right there, so neither button is needed
    if (add.closest('.topic-action-bar-bottom, .bar-bottom')) {
      set(add, { display: 'none' });
      return;
    }
    if (add.parentElement.querySelector('[data-kds-fast]')) return;
    const fast = document.createElement('a');
    fast.dataset.kdsFast = '1';
    fast.href = '#qr_postform';
    fast.title = 'Open Fast Reply Window';
    const img = document.createElement('img');
    img.src = oldButtons.fastReply;
    img.alt = 'Fast Reply';
    set(img, { display: 'block', height: '25px', width: 'auto', 'max-width': 'none', border: '0',
               'border-radius': '0', margin: '0' });
    fast.appendChild(img);
    set(fast, { display: 'inline-block', 'line-height': '0', margin: '1px 1px 1px 4px' });
    fast.addEventListener('click', e => {
      e.preventDefault();
      form.scrollIntoView({ block: 'center' });
      const text = form.querySelector('textarea');
      if (text) text.focus();
    });
    add.after(fast);
  });
}

// folder pictures in topic and forum lists: green with a star for new posts, grey for none
function classicFolders() {
  document.querySelectorAll('li.row dl.row-item').forEach(row => {
    const name = row.querySelector('dt.item-name');
    const item = row.closest('li.row');
    if (!name || !item || item.querySelector('[data-kds-folder]')) return;
    const fresh = /_unread/.test(row.className) || /^unread/i.test(name.title || '');
    const hot = /_hot/.test(row.className);
    const img = document.createElement('img');
    img.dataset.kdsFolder = '1';
    const locked = /_locked/.test(row.className), moved = /_moved/.test(row.className);
    const forum = /(^|\s)forum_/.test(row.className);
    img.src = forum ? (fresh ? oldButtons.stripOn : oldButtons.stripOff)
      : moved ? oldButtons.moved
      : locked ? (fresh ? oldButtons.closed : oldButtons.closedOld)
      : hot ? (fresh ? oldButtons.hot : oldButtons.hotOld)
      : fresh ? oldButtons.folderNew : oldButtons.folderOld;
    img.alt = forum ? (fresh ? 'unread posts' : 'no unread posts')
      : (moved ? 'moved topic' : locked ? 'locked topic, ' : hot ? 'hot topic, ' : '') +
      (moved ? '' : fresh ? 'new posts' : 'no new posts');
    img.title = img.alt;
    set(img, { width: forum ? '29px' : '16px', height: forum ? '25px' : '16px',
               border: '0', 'border-radius': '0', 'max-width': 'none' });
    // the picture in a cell of its own down the left of the row, centred both ways, as on the old
    // board (forums: the shirt in a 56px cell; topics: the folder, and the pin for stickies, in 40px)
    const width = forum ? 56 : 40;
    const inset = Math.max(0, Math.round(name.getBoundingClientRect().left -
                                         item.getBoundingClientRect().left)) || 16;
    const cell = document.createElement('span');
    cell.dataset.kdsShirt = '1';
    set(cell, { position: 'absolute', top: '0', bottom: '0', left: '0', width: width + 'px',
      display: 'flex', 'align-items': 'center', 'justify-content': 'center', gap: '2px',
      padding: '0', margin: '0', 'box-sizing': 'border-box', 'border-right': '1px solid #fff',
      'background-color': '#e7e7e7', 'pointer-events': 'none', 'z-index': '1' });
    set(img, { float: 'none', margin: '0', display: 'block' });
    cell.appendChild(img);
    set(item, { position: 'relative' });
    set(name, { 'padding-left': Math.max(0, width + 8 - inset) + 'px', 'box-sizing': 'border-box' });
    item.prepend(cell);
    // pinned topics: the old pin beside the folder, and "Sticky:" before the title
    if (/sticky|announce/.test(row.className)) {
      const pin = document.createElement('img');
      pin.dataset.kdsFolder = 'pin';
      pin.src = oldButtons.pinned;
      pin.alt = pin.title = 'Sticky';
      set(pin, { display: 'block', width: '12px', height: '16px', margin: '0',
                 border: '0', 'border-radius': '0', 'max-width': 'none' });
      img.before(pin);
      const title = name.querySelector('a.topictitle');
      name.querySelectorAll('.topic-status-chip--sticky').forEach(c => set(c, { display: 'none' }));
      if (title && !title.parentElement.querySelector('[data-kds-sticky]')) {
        const word = document.createElement('b');
        word.dataset.kdsSticky = '1';
        word.textContent = 'Sticky: ';
        title.before(word);
        set(title, { 'font-weight': 'bold' });
      }
    }
    // the forum's own unread markers aren't needed now
    item.querySelectorAll('.forum-unread-mark').forEach(m => set(m, { display: 'none' }));
    item.querySelectorAll('.unread-mark').forEach(m => set(m, { 'background-color': 'transparent',
      'background-image': 'none', 'border-color': 'transparent' }));
  });
}

// the old strip under the menu: "Logged in as: name ( Log Out )"
function classicWelcome() {
  if (document.querySelector('[data-kds-welcome]') || !iconRow) return;
  const strip = document.createElement('div');
  strip.dataset.kdsWelcome = '1';
  const left = document.createElement('span');
  const right = document.createElement('span');
  const link = (href, words) => {
    const a = document.createElement('a');
    a.href = href;
    a.textContent = words;
    return a;
  };
  const me = document.querySelector('.header-username .username');
  const profile = document.querySelector('.thread-user-card-header a[href*="viewprofile"]');
  const logout = document.querySelector('a[href*="mode=logout"]');
  if (me && me.textContent.trim()) {
    left.append('Logged in as: ', link(profile ? profile.href : '/ucp.php', me.textContent.trim()));
    if (logout) left.append(' ( ', link(logout.href, 'Log Out'), ' )');
    right.append(link('/search.php?search_id=newposts', 'View New Posts'), ' · ',
                 link('/ucp.php?i=pm&folder=inbox', 'My Messages'));
  } else {
    const login = document.querySelector('a[href*="mode=login"]');
    const register = document.querySelector('a[href*="mode=register"]');
    left.append('Welcome Guest ( ', link(login ? login.href : '/ucp.php?mode=login', 'Log In'),
                ' | ', link(register ? register.href : '/ucp.php?mode=register', 'Register'), ' )');
  }
  strip.append(left, right);
  set(strip, { display: 'flex', 'justify-content': 'space-between', 'flex-wrap': 'wrap', gap: '4px 12px',
    'background-color': '#d5f1d5', border: '1px solid #000', 'border-top': '0', padding: '6px',
    'font-size': '11px', 'font-family': 'Verdana, sans-serif', color: '#000',
    '-webkit-text-fill-color': '#000', 'box-sizing': 'border-box' });
  strip.querySelectorAll('a').forEach(a => set(a, { color: '#000', '-webkit-text-fill-color': '#000',
    'text-decoration': 'underline', 'font-size': '11px' }));
  iconRow.after(strip);
}

// "11:26 PM - Dec 06, 2026" (the forum's exact time) written the old way: "Dec 6 2026, 11:26 PM"
function oldDate(exact) {
  const m = (exact || '').match(/(\d{1,2}):(\d{2})\s*([AP]M)\s*-\s*([A-Z][a-z]{2})\w*\s+(\d{1,2}),\s*(\d{4})/);
  if (!m) return '';
  return m[4] + ' ' + Number(m[5]) + ' ' + m[6] + ', ' + m[1].padStart(2, '0') + ':' + m[2] + ' ' + m[3];
}

// a grey strip at the top of each post: "Posted: Dec 6 2026, 11:26 PM"
function classicPostHeaders() {
  document.querySelectorAll('div.post_content').forEach(box => {
    const strip = box.querySelector(':scope > .pb1');
    const author = strip && strip.querySelector('p.author');
    if (!author) return;
    if (!author.querySelector('[data-kds-posted]')) {
      const when = author.querySelector('.posttime');
      const span = when && when.querySelector('.timespan');
      const text = oldDate(span && span.title) || (when ? when.textContent.trim() : '');
      const posted = document.createElement('span');
      posted.dataset.kdsPosted = '1';
      const b = document.createElement('b');
      b.textContent = 'Posted: ';
      posted.append(b, text + '  ');
      // the poster's name leads the strip, as on the old board
      const post = box.closest('div.post');
      const name = post && post.querySelector(
        'dl.postprofile .thread-user-name a.username, dl.postprofile .thread-user-name a.username-coloured');
      if (name) {
        const copy = document.createElement('a');
        copy.href = name.href;
        copy.className = name.className;
        if (name.getAttribute('style')) copy.setAttribute('style', name.getAttribute('style'));
        copy.textContent = name.textContent.trim();
        const strong = document.createElement('b');
        strong.dataset.kdsName = '1';
        strong.appendChild(copy);
        set(strong, { 'font-size': '12px', 'margin-right': '14px' });
        if (!name.getAttribute('style'))
          set(copy, { color: '#003000', '-webkit-text-fill-color': '#003000' });
        posted.prepend(strong);
        set(name, { display: 'none' });   // already shown in the strip
      }
      if (when) {
        when.before(posted);
        set(when, { display: 'none' });   // kept for the bookmarks, which read it
      } else author.prepend(posted);
      author.querySelectorAll(':scope > i.fa-clock-o').forEach(i => set(i, { display: 'none' }));
    }
    // stretch the strip to the edges of the post
    const pad = getComputedStyle(box);
    set(strip, { 'background-color': '#e7e7e7', 'background-image': 'none',
      'margin-top': '-' + pad.paddingTop, 'margin-left': '-' + pad.paddingLeft,
      'margin-right': '-' + pad.paddingRight, 'margin-bottom': '8px',
      'padding-left': pad.paddingLeft, 'padding-right': pad.paddingRight,
      'padding-top': '4px', 'padding-bottom': '4px', 'border-bottom': '1px solid #fff' });
    // (not the "..." menu: it needs its own solid box, or the post shows through it)
    strip.querySelectorAll('*').forEach(el => { if (!el.closest('.dropdown')) set(el, { 'background-color': 'transparent' }); });
    strip.querySelectorAll('ul.post-buttons').forEach(ul => set(ul, { 'z-index': '30' }));
    strip.querySelectorAll('ul.post-buttons .dropdown').forEach(d => {
      set(d, { 'background-color': '#f2f2f2', border: '1px solid #1e3a1e', 'border-radius': '0', 'z-index': '30',
               'box-shadow': '0 2px 6px rgba(0,0,0,.3)' });
      d.querySelectorAll('*').forEach(el => set(el, { 'background-color': 'transparent' }));
    });
    set(author, { margin: '0', 'font-size': '10px', color: '#000', '-webkit-text-fill-color': '#000' });
  });
}

// under each name, as the old board had it: title, then Posts and Likes written out
function classicPosterDetails() {
  document.querySelectorAll('dl.postprofile').forEach(profile => {
    if (profile.querySelector('[data-kds-details]')) return;
    const stats = profile.querySelector('.user-statistics');
    const name = profile.querySelector('.thread-user-name');
    if (!stats || !name) return;
    const lines = [];
    const rank = profile.querySelector('.profile-rank .profile-rank-name');
    if (rank && rank.textContent.trim()) lines.push(rank.textContent.trim(), '');
    stats.querySelectorAll('[title]').forEach(stat => {
      const m = stat.title.match(/^([\d.,]+[KMkm]?)\s+(Posts|Likes)/i);
      if (m) lines.push(m[2].replace(/^./, c => c.toUpperCase()) + ': ' + m[1]);
    });
    if (!lines.length) return;
    const details = document.createElement('div');
    details.dataset.kdsDetails = '1';
    lines.forEach((line, i) => {
      if (i) details.appendChild(document.createElement('br'));
      details.append(line);
    });
    set(details, { 'font-size': '10px', 'line-height': '1.4', 'margin-top': '4px',
                   color: '#000', '-webkit-text-fill-color': '#000', 'font-family': 'Verdana, sans-serif' });
    stats.after(details);
    set(stats, { display: 'none' });
    profile.querySelectorAll('.profile-rank.rank-img').forEach(e => set(e, { display: 'none' }));
  });
}

// phones: the poster's picture, title and counts go into the grey Posted strip, instead of a
// block of their own above each post (wider screens keep the old column down the side)
function classicCompactPosts() {
  if (!document.getElementById('kds-compact')) {
    const css = document.createElement('style');
    css.id = 'kds-compact';
    css.textContent = `
      [data-kds-av], [data-kds-mini], [data-kds-br], [data-kds-spacer] { display:none !important; }
      /* TOP in the grey strip: on the right of the line on wide screens */
      a[data-kds-up="strip"] { float:right; margin:1px 0 0 6px; }
      @media (max-width: 699px) {
        div.post .post-profile-block { display:none !important; }
        /* the strip: picture centred down the left, three lines beside it, the "..." button top right
           with TOP level with it and the bookmark straight under it */

        [data-kds-av] { display:block !important; position:absolute !important; left:14px !important;
          top:50% !important; transform:translateY(-50%) !important; float:none !important; }
        [data-kds-mini] { display:inline !important; }
        [data-kds-br] { display:block !important; height:0; }
        p.author[data-kds-compact] { display:block !important; padding:4px 8px 0 50px !important;
          min-height:50px !important; box-sizing:border-box !important; }
        /* top right: the "..." button, then TOP at the very edge, level with each other; a spacer keeps
           the name line clear of them, the lines under it use the full width */
        /* follow-on posts: no picture, but tall enough for the number and bookmark to sit under TOP */
        p.author[data-kds-compact="follow"] { padding-left:0 !important; min-height:44px !important;
          padding-top:0 !important; padding-bottom:2px !important; }
        [data-kds-spacer] { display:block !important; float:right; width:92px; height:14px; }
        div.post .pb1[data-kds-compact] > ul.post-buttons { right:48px !important; top:0 !important;
          height:30px !important; }
        div.post .pb1[data-kds-compact] > ul.post-buttons a.post-action-trigger { height:30px !important;
          min-height:0 !important; }
        a[data-kds-up="strip"] { position:absolute !important; right:6px !important; top:5px !important;
          float:none !important; margin:0 !important; }
        /* the post number and bookmark in the strip's bottom right corner */
        div.post .pb1[data-kds-compact] { position:relative !important; }
        [data-kds-num] { position:absolute !important; right:8px !important; bottom:4px !important; }
      }
      /* the bookmark close beside the number, its bottom on the number's line */
      [data-kds-num] { display:inline-flex !important; align-items:baseline !important; gap:4px !important;
        white-space:nowrap !important; }
      [data-kds-num] [data-kds-mark] { margin:0 !important; padding:0 !important; line-height:0 !important;
        vertical-align:baseline !important; }
      [data-kds-num] [data-kds-mark] svg { display:block !important; }
`;
    document.head.appendChild(css);
  }
  document.querySelectorAll('div.post').forEach(post => {
    const author = post.querySelector('.pb1 p.author');
    const posted = author && author.querySelector('[data-kds-posted]');
    const profile = post.querySelector('dl.postprofile');
    if (!posted || author.dataset.kdsCompact) return;
    // a second post in a row by the same person has no profile of its own: same layout, no picture
    author.dataset.kdsCompact = profile ? '1' : 'follow';
    author.parentElement.dataset.kdsCompact = '1';
    const spacer = document.createElement('span');
    spacer.dataset.kdsSpacer = '1';
    author.prepend(spacer);
    author.querySelectorAll('.post-client-type').forEach(i => set(i, { display: 'none' }));
    if (!profile) return;
    // a small copy of the picture on the left
    const pic = profile.querySelector('a.avatar');
    if (pic) {
      const av = pic.cloneNode(true);
      av.dataset.kdsAv = '1';
      av.removeAttribute('id');
      set(av, { width: '40px', height: '40px', margin: '0', padding: '0', overflow: 'hidden',
                'box-sizing': 'border-box', border: '0', outline: '0',
                'box-shadow': 'none', 'border-radius': '0' });
      av.querySelectorAll('*').forEach(el => set(el, { display: 'block', width: '100%', height: '100%',
        'background-size': 'cover', 'background-position': 'center', position: 'static', margin: '0',
        padding: '0', 'border-radius': '0', border: '0', outline: '0', 'box-shadow': 'none' }));
      // the plain green trim, as on avatars everywhere else
      const face = [...av.querySelectorAll('*')].reverse().find(el => !el.children.length) || av;
      set(face, { outline: '2px solid #018749', 'outline-offset': '-2px' });
      author.prepend(av);
    }
    // "Older than dirt · 22K posts · 19,197 likes" beside the name
    const bits = [];
    const rank = profile.querySelector('.profile-rank-name');
    if (rank && rank.textContent.trim()) bits.push(rank.textContent.trim());
    profile.querySelectorAll('.user-statistics [title]').forEach(stat => {
      const m = stat.title.match(/^([\d.,]+[KMkm]?)\s+(Posts|Likes)/i);
      if (m) bits.push(m[1] + ' ' + m[2].toLowerCase());
    });
    const name = posted.querySelector('[data-kds-name]');
    const mini = document.createElement('span');
    mini.dataset.kdsMini = '1';
    bits.forEach((bit, i) => {
      const part = document.createElement('span');
      part.textContent = bit + (i < bits.length - 1 ? ' ·' : '');
      set(part, { 'white-space': 'nowrap' });
      mini.append(part, ' ');
    });
    set(mini, { 'font-size': '10px', color: '#555', '-webkit-text-fill-color': '#555',
                'font-weight': 'normal' });
    const br = document.createElement('span');
    br.dataset.kdsBr = '1';
    const br2 = document.createElement('span');
    br2.dataset.kdsBr = '1';
    // name / title and counts / Posted, beside the picture
    if (name) name.after(br2, mini, br);
    else posted.prepend(mini, br);
    author.querySelectorAll('.post-client-type').forEach(i => set(i, { display: 'none' }));
  });
}

// the phone post strip: number and bookmark together (bottom right), the picture as far from
// the post's left edge as from the writing beside it
function classicStripFit() {
  document.querySelectorAll('div.post[id^="p_"] p.author[data-kds-compact]').forEach(author => {
    let num = author.querySelector('[data-kds-num]');
    if (!num) {
      const label = author.querySelector('a.unread');
      if (!label) return;
      num = document.createElement('span');
      num.dataset.kdsNum = '1';
      label.before(num);
      num.appendChild(label);
    }
    const mark = author.querySelector('[data-kds-mark]');
    if (mark && !num.contains(mark)) num.appendChild(mark);
    const av = author.querySelector('[data-kds-av]');
    if (!av) return;
    // a letter picture: the letter in the middle, not underlined
    if (!av.dataset.kdsCentred) {
      av.dataset.kdsCentred = '1';
      [av, ...av.querySelectorAll('*')].forEach(el => {
        set(el, { 'text-decoration': 'none' });
        if (el !== av && !el.matches('img')) set(el, { display: 'flex', 'align-items': 'center',
          'justify-content': 'center', 'line-height': '1', 'text-align': 'center' });
      });
    }
    if (!av.offsetWidth || window.innerWidth >= 700) return;
    const strip = author.closest('.pb1') || author.parentElement;
    const edge = strip.getBoundingClientRect().left + parseFloat(getComputedStyle(strip).borderLeftWidth);
    const text = author.getBoundingClientRect().left + parseFloat(getComputedStyle(author).paddingLeft);
    const box = av.getBoundingClientRect();
    const left = box.left - edge, right = text - box.right;
    if (Math.abs(left - right) < 1.5 || left + right < 0) return;
    const now = parseFloat(getComputedStyle(av).left) || 0;
    av.style.setProperty('left', (now + (left + right) / 2 - left) + 'px', 'important');
  });
}

// my pin button in the top right corner of each topic's box, the title kept clear of it
function classicPinCorner() {
  document.querySelectorAll('ul.topiclist li.row [data-kds-pin]').forEach(pin => {
    const li = pin.closest('li.row');
    if (pin.dataset.kdsCorner) return;
    pin.dataset.kdsCorner = '1';
    li.appendChild(pin);
    if (getComputedStyle(li).position === 'static') set(li, { position: 'relative' });
    set(pin, { position: 'absolute', top: '6px', right: '6px', margin: '0', 'z-index': '3' });
    // only the title keeps clear of it; the lines under the title use the full width
    const title = li.querySelector('a.topictitle');
    if (title) set(title, { 'max-width': 'calc(100% - 30px)' });
    else set(li.querySelector('dt') || li, { 'padding-right': '30px', 'box-sizing': 'border-box' });
  });
}

// topic rows: replies and views small under the starter's picture, all three centred in that
// column (the title gets the width); no paper clip; one fewer number in the row's page list
function classicTopicRows() {
  document.querySelectorAll('ul.topiclist.topics > li.row dt.item-name').forEach(dt => {
    // the paper clip (topic has attachments) and the empty span round it
    dt.querySelectorAll('i.icon-attachment').forEach(i => {
      const holder = i.parentElement.matches('span') && !i.parentElement.textContent.trim() ? i.parentElement : i;
      set(holder, { display: 'none' });
    });
    // "1 … 154 155 156 157 158" becomes "1 … 155 156 157 158"
    dt.querySelectorAll('.pagination.tp-pg ul').forEach(ul => {
      if (ul.dataset.kdsShort || !ul.offsetHeight) return;
      // the numbers on show (the forum itself hides some on small screens)
      const gap = ul.querySelector(':scope > li.ellipsis');
      const numbers = [...ul.querySelectorAll(':scope > li')].filter(li => li.offsetWidth &&
        /^\d+$/.test(li.textContent.trim()));
      if (!gap || numbers.length < 5) return;
      ul.dataset.kdsShort = '1';
      const next = numbers.find(li => gap.compareDocumentPosition(li) & Node.DOCUMENT_POSITION_FOLLOWING);
      if (next) set(next, { display: 'none' });
    });
    const stats = dt.querySelector('.responsive_forumlist_row_stats');
    // the picture on show (the phone one, or the starter's on wider pages)
    const col = [...dt.querySelectorAll(':scope > .posteravatar')].find(c => getComputedStyle(c).display !== 'none' || c.contains(stats));
    if (!col) return;
    if (stats && !col.contains(stats)) col.appendChild(stats);
    // the column sits in the middle of the row's height, however tall the title makes it
    set(col, { display: 'flex', 'flex-direction': 'column', 'align-items': 'center', 'justify-content': 'center',
               float: 'none', flex: '0 0 52px', 'align-self': 'center',
               width: '52px', margin: '0 10px 0 0', padding: '0', 'box-sizing': 'border-box' });
    set(dt, { display: 'flex', 'align-items': 'center' });
    const inner = dt.querySelector(':scope > .list-inner');
    if (inner) set(inner, { flex: '1 1 auto', 'min-width': '0' });
    // the picture (a photo, or the forum's letter square) centred at the top of the column
    [...col.children].forEach(c => { if (c !== stats) set(c, { float: 'none', margin: '0' }); });
    if (stats) {
      set(stats, { display: 'flex', 'flex-direction': 'column', 'align-items': 'center', gap: '1px',
                   margin: '5px 0 0', padding: '0', 'font-size': '10px', 'line-height': '1.25', width: '100%' });
      // the forum makes every span in a picture box a 50px circle: not these
      stats.querySelectorAll('.topic-stat').forEach(st => set(st, { display: 'inline-flex', 'align-items': 'center',
        gap: '3px', margin: '0', 'font-size': '10px', 'white-space': 'nowrap', width: 'auto', height: 'auto',
        'min-height': '0', float: 'none', 'border-radius': '0', 'vertical-align': 'baseline' }));
      stats.querySelectorAll('.topic-stat *').forEach(el => set(el, { 'font-size': '10px' }));
      stats.querySelectorAll('.topic-stat .fa').forEach(el => set(el, { 'font-size': '9px' }));
    }
  });
}

// column headings worded as on the old board
function classicHeadings() {
  const names = { topics: 'Topic Title', forums: 'Forum', forum: 'Forum', replies: 'Replies',
                  posts: 'Replies', views: 'Views' };
  document.querySelectorAll('li.header dl').forEach(row => {
    if (row.dataset.kdsWords) return;
    row.dataset.kdsWords = '1';
    const topicList = /^topics$/i.test((row.querySelector('dt') || {}).textContent.trim());
    row.querySelectorAll('dt .list-inner, dt, dd').forEach(cell => {
      if (cell.children.length && !cell.matches('dt')) return;
      const target = cell.matches('dt') ? (cell.querySelector('.list-inner') || cell) : cell;
      if (target.children.length) return;
      const words = target.textContent.trim().toLowerCase();
      if (words === 'last post') target.textContent = topicList ? 'Last Action' : 'Last Post Info';
      else if (names[words]) target.textContent = names[words];
    });
    // the forum list's Topics column keeps its name
    const first = row.querySelector('dd.topics');
    if (first && first.textContent.trim() === 'Topic Title') first.textContent = 'Topics';
  });
}

// the Last Post column: "Dec 13 2026, 02:06 PM / In: topic / By: name" (forum list)
// or "Dec 13 2026, 10:09 AM / Last Post by: name" (topic list)
function classicLastPosts() {
  document.querySelectorAll('li.row dd.lastpost').forEach(cell => {
    if (cell.querySelector('[data-kds-last]')) return;
    const span = cell.querySelector('.lastposttime .timespan');
    const when = oldDate(span && span.title) || (span ? span.textContent.trim() : '');
    const subject = cell.querySelector('a.lastsubject');
    const who = cell.querySelector('a.username, a.username-coloured');
    const jump = cell.querySelector('a[title="Go to last post"], a[title="View the latest post"]');
    if (!who) return;
    const box = document.createElement('div');
    box.dataset.kdsLast = '1';
    const line = (...parts) => {
      const div = document.createElement('div');
      div.append(...parts);
      box.appendChild(div);
    };
    const copy = a => {
      const c = document.createElement('a');
      c.href = a.href;
      c.textContent = a.textContent.trim();
      if (a.getAttribute('style')) c.setAttribute('style', a.getAttribute('style'));
      return c;
    };
    // the old little arrow that jumps to the last post
    const arrow = () => {
      const a = document.createElement('a');
      a.href = jump ? jump.href : (subject || who).href;
      a.title = 'Go to the last post';
      const img = document.createElement('img');
      img.src = oldButtons.lastPost;
      img.alt = 'Last Post';
      set(img, { width: '11px', height: '9px', border: '0', 'border-radius': '0',
                 'max-width': 'none', 'vertical-align': 'middle', margin: '0 3px 0 0',
                 display: 'inline' });
      a.appendChild(img);
      return a;
    };
    if (when) line(when);
    if (subject) {
      line('In: ', arrow(), copy(subject));
      line('By: ', copy(who));
    } else {
      const by = document.createElement('a');
      by.href = jump ? jump.href : who.href;
      by.textContent = 'Last Post by:';
      const name = document.createElement('b');
      name.appendChild(copy(who));
      line(arrow(), by, ' ', name);
    }
    set(box, { 'font-size': '10px', 'line-height': '1.5', 'text-align': 'left' });
    [...cell.children].forEach(el => set(el, { display: 'none' }));
    cell.appendChild(box);
  });
}

// the right-hand boxes on the main page: green title bars, and the numbers written out
// as the old Board Statistics did
// a picture in its own pale green column, as in the 2008 statistics box
function sideIcon(src, w, h) {
  const cell = document.createElement('div');
  const img = document.createElement('img');
  img.src = src;
  img.alt = '';
  set(img, { width: w + 'px', height: h + 'px', border: '0', 'border-radius': '0', 'max-width': 'none',
             display: 'block' });
  cell.appendChild(img);
  set(cell, { 'background-color': '#cfefcf', padding: '6px', display: 'flex', 'align-items': 'center',
              'justify-content': 'center', 'align-self': 'stretch', 'min-width': '24px' });
  return cell;
}

// a green title bar: the words on the left, a number ("25,532 Members", "1,386 Visitors") on the right
function barLeftRight(title) {
  const isCount = e => /^\s*[\d,.]+\s*[kKmM]?\s*[A-Za-z]*\s*$/.test(e.textContent) && /\d/.test(e.textContent);
  const found = [...title.querySelectorAll('*')].filter(isCount);
  const count = found.find(e => !found.some(o => o !== e && e.contains(o))) || null;
  const flex = el => set(el, { display: 'flex', 'align-items': 'center', 'justify-content': 'flex-start',
    'text-align': 'left', gap: '6px', 'flex-wrap': 'nowrap' });
  flex(title);
  const tidy = parent => [...parent.children].forEach(c => {
    if (!c.textContent.trim() && !c.querySelector('img, svg, i')) return set(c, { display: 'none' });
    set(c, { flex: '0 1 auto', 'text-align': 'left', margin: '0', width: 'auto', position: 'static' });
  });
  tidy(title);
  if (!count) return;
  // every box from the bar down to the number lines up, and the number goes to the far right
  let child = count;
  while (child.parentElement && child.parentElement !== title) {
    const up = child.parentElement;
    flex(up);
    set(up, { flex: '1 1 auto', width: 'auto' });
    tidy(up);
    child = up;
  }
  set(count, { 'margin-left': 'auto', 'white-space': 'nowrap', 'text-align': 'right' });
  if (child !== count) set(child, { 'margin-left': '0' });
  // the box holding the number stretches, so the number lands at the right edge
  for (let e = count.parentElement; e && e !== title.parentElement; e = e.parentElement)
    if (e !== title) set(e, { flex: '1 1 auto' });
}

function classicSidebar() {
  document.querySelectorAll('.alt_block').forEach(block => {
    const title = block.querySelector('.alt-block-title');
    if (!title || block.dataset.kdsDone) return;
    block.dataset.kdsDone = '1';
    // who's online: the old little person beside the names
    if (/online/i.test(title.textContent)) {
      const inner = block.querySelector(':scope > .inner') || block;
      const list = [...inner.children].find(el => el !== title && el.offsetHeight);
      if (list) {
        const row = document.createElement('div');
        set(row, { display: 'flex', 'align-items': 'stretch', gap: '1px' });
        list.before(row);
        row.append(sideIcon(oldButtons.user, 12, 13), list);
        set(list, { flex: '1', 'min-width': '0' });
        row.dataset.kdsEdge = '1';
      }
    }
    // outbound links: the bird in its own pale green column down the left (nothing under it),
    // the links beside it on wrapped lines rather than a line each
    const icons = block.querySelector('.outbound-links-icons'), links = block.querySelector('.outbound-links-list');
    if (icons && links && !icons.dataset.kdsOut) {
      icons.dataset.kdsOut = '1';
      const birdCell = document.createElement('div');
      [...icons.children].forEach(c => birdCell.appendChild(c));
      set(birdCell, { 'background-color': '#cfefcf', padding: '6px', display: 'flex', 'align-items': 'center',
                      'justify-content': 'center', 'align-self': 'stretch', flex: '0 0 auto' });
      const right = document.createElement('div');
      links.querySelectorAll('p.other-outbound-links').forEach(p => {
        right.appendChild(p);
        set(p, { margin: '0', padding: '0', height: 'auto', 'min-height': '0', display: 'inline-flex',
                 'align-items': 'center', gap: '4px' });
      });
      set(right, { display: 'flex', 'flex-wrap': 'wrap', 'align-items': 'center', 'align-content': 'center',
                   gap: '6px 14px', padding: '6px', flex: '1 1 auto', 'min-width': '0' });
      icons.append(birdCell, right);
      set(icons, { display: 'flex', 'flex-wrap': 'nowrap', 'align-items': 'stretch', gap: '1px', margin: '0' });
      set(links, { display: 'none' });
      icons.dataset.kdsEdge = '1';
    }
    set(block, { border: '1px solid #1e3a1e', 'border-radius': '0', 'box-shadow': 'none',
                 padding: '0', 'background-color': '#fff' });
    // title bar right to the edges, the rest keeps a little room
    const inner = block.querySelector(':scope > .inner');
    if (inner) {
      set(inner, { padding: '0' });
      [...inner.children].forEach(el => { if (el !== title) set(el, { padding: '6px' }); });
    }
    // the lime icon columns (who's online, statistics) run from the bar to the bottom edge
    const edge = row => {
      for (let e = row; e && e !== block; e = e.parentElement)
        set(e, { padding: '0', margin: '0', 'align-items': 'stretch' });
    };
    block.querySelectorAll('[data-kds-edge]').forEach(row => {
      edge(row);
      [...row.children].slice(1).forEach(el => set(el, { padding: '6px' }));
    });
    set(title, { 'background-color': '#629d68', 'background-image': 'none', color: '#fff',
                 '-webkit-text-fill-color': '#fff', 'font-weight': 'bold', 'letter-spacing': '1px',
                 padding: '8px 5px', margin: '0', 'text-transform': 'capitalize' });
    title.querySelectorAll('*').forEach(el => set(el, { color: '#fff',
      '-webkit-text-fill-color': '#fff', 'background-color': 'transparent' }));
    barLeftRight(title);
    const stats = block.querySelector('.stat-block.statistics');
    if (!stats) return;
    const label = title.querySelector('.alt-block-title-font-bold') || title;
    label.textContent = 'Board Statistics';
    const number = word => {
      const box = [...stats.querySelectorAll('.stat-content')].find(c =>
        new RegExp('^' + word + '$', 'i').test(c.textContent.replace(/[\d.,kmKM\s]+/, '').trim()));
      const n = box && box.querySelector('[title]');
      return n ? Number(n.title).toLocaleString('en-GB') : '';
    };
    const members = [...document.querySelectorAll('a, span')].map(e =>
      (e.textContent.match(/^\s*([\d,]+)\s+Members\s*$/i) || [])[1]).find(Boolean);
    const text = document.createElement('div');
    text.dataset.kdsStats = '1';
    const lines = [
      number('Posts') && 'Our members have made a total of ' + number('Posts') + ' posts',
      number('Topics') && 'in ' + number('Topics') + ' topics, with ' + number('Likes') + ' likes',
      members && 'We have ' + members + ' registered members',
    ].filter(Boolean);
    lines.forEach((l, i) => {
      if (i) text.appendChild(document.createElement('br'));
      text.append(l);
    });
    set(text, { padding: '6px', 'font-size': '11px', 'line-height': '1.5',
                'background-color': '#e7e7e7', color: '#000', '-webkit-text-fill-color': '#000',
                flex: '1' });
    // the old little bar chart in a column on the left
    const row = document.createElement('div');
    row.dataset.kdsStatsRow = '1';
    row.appendChild(sideIcon(oldButtons.stats, 20, 11));
    row.appendChild(text);
    set(row, { display: 'flex', 'align-items': 'center', gap: '1px', 'background-color': '#fff' });
    stats.after(row);
    set(stats, { display: 'none' });
    edge(row);
  });
}

// ---------- Word filter and highlighter ----------
const escapeWord = w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const wordFinder = words => new RegExp(
  '(?<![\\p{L}\\p{N}])(' + words + ')(?![\\p{L}\\p{N}])', 'giu');

function swapText(text) {
  swaps.forEach(([from, to]) => {
    text = text.replace(wordFinder(escapeWord(from)), found => {
      const capital = found[0] !== found[0].toLowerCase();
      const first = capital ? to.charAt(0).toUpperCase() : to.charAt(0).toLowerCase();
      return first + to.slice(1);
    });
  });
  return text;
}

function textNodes() {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const list = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!node.parentElement.closest('script, style, textarea, [contenteditable]'))
      list.push(node);
  }
  return list;
}

function filterWords() {
  textNodes().forEach(node => {
    const text = swapText(node.nodeValue);
    if (text !== node.nodeValue) node.nodeValue = text;
  });
}

function highlightWords() {
  if (!highlights.length) return;
  const finder = wordFinder(highlights.map(escapeWord).join('|'));
  textNodes().forEach(node => {
    const parts = node.nodeValue.split(finder);
    if (parts.length < 2) return;
    node.replaceWith(...parts.map((part, i) => {
      if (i % 2 === 0) return document.createTextNode(part);
      const mark = document.createElement('mark');
      mark.textContent = part;
      set(mark, { background: '#ffe600', color: '#000',
                  '-webkit-text-fill-color': '#000', padding: '0 2px' });
      return mark;
    }));
  });
}

// ---------- Scoreboard ----------
const matchTitle = /^\s*(.*?)\s+v\s+(.*?)\s*[-–—]\s*(live|post)[ -]match thread(.*)$/i;
const tidy = text => text.replace(/\s+/g, ' ').trim();

// the biggest piece of text on the page that reads like a match title
function findMatchTitle() {
  const size = e => parseFloat(getComputedStyle(e).fontSize);
  // the forum's own title bar first (it's only about 17px on a phone)
  const bar = document.querySelector('h2.topic-title');
  if (bar && bar.offsetHeight && matchTitle.test(tidy(bar.textContent))) return bar;
  return [...document.querySelectorAll('h1, h2, h3, h4, a, div, span')]
    .filter(e => e.textContent.length < 300 && matchTitle.test(tidy(e.textContent)) &&
                 e.offsetHeight && size(e) >= 18)   // not the hidden copy inside post #1
    .sort((a, b) => size(b) - size(a) || a.textContent.length - b.textContent.length)[0];
}
const isRangers = team =>
  /\b(rangers|huns?|sevco|zombies?)\b/i.test(team) &&
  !/queen'?s park|qpr|cove|berwick/i.test(team);

// the forum's :carrot: smiley, always after Rangers / huns / sevco / zombies (posters add one; lists built from
// the post's writing lose it)
const carrotUrl = 'https://groups.tapatalk-cdn.com/smilies/58782/1536808142.0932-smiley.gif';
function teamNodes(raw) {
  const name = swapText(raw || '');
  if (!isRangers(raw || '')) return [name];
  const img = document.createElement('img');
  img.src = carrotUrl;
  img.alt = ':carrot:';
  img.dataset.kdsCarrot = '1';
  img.style.cssText = 'height:1.25em !important;width:auto !important;vertical-align:-0.3em !important;' +
    'margin:0 0 0 3px !important;border:0 !important;display:inline !important;max-width:none !important;';
  return [name, img];
}

function addEmote(box) {
  const show = src => {
    const img = document.createElement('img');
    img.src = src;
    img.alt = ':lolhuns:';
    box.appendChild(img);
  };
  const find = doc => doc.querySelector(
    'img[alt=":lolhuns:"], img[title=":lolhuns:"], img[src*="lolhuns"]');
  const onPage = find(document);
  const known = lolhunsUrl || (onPage && onPage.src) || load('kdsLolhuns', '');
  if (known) {
    save('kdsLolhuns', known);
    return show(known);
  }
  box.textContent = ':lolhuns:';
  fetch('/posting.php?mode=smilies&f=5')
    .then(r => r.text())
    .then(html => {
      const img = find(new DOMParser().parseFromString(html, 'text/html'));
      if (!img) return;
      const src = new URL(img.getAttribute('src'), location.origin + '/').href;
      save('kdsLolhuns', src);
      box.textContent = '';
      show(src);
    })
    .catch(() => {});
}

function scoreboard(fresh) {
  if (cfg.board === 'off' || !/-t\d+|viewtopic/.test(location.href)) return;
  const heading = findMatchTitle();
  if (!heading) return;
  // fresh: a newer title read in the background (live scores), which replaces the board
  const parts = (fresh || tidy(heading.textContent)).match(matchTitle);
  if (!parts) return;
  document.querySelectorAll('kds-score').forEach(old => old.remove());
  const [, home, away, kind, rest] = parts;

  const score = rest.replace(/\(.*\)/, '').match(/(\d+)\s*-\s*(\d+)/);
  const status = ((rest.match(/\b(FT|HT|AET)\b/i) || [])[1] ||
    (kind.toLowerCase() === 'post' ? 'FT' : '')).toUpperCase();
  const scorers = ((rest.match(/\((.*)\)/) || [])[1] || '')
    .split(',').map(s => s.trim()).filter(Boolean);
  const celticAway = /^celtic/i.test(away);

  if (cfg.board === 'windraw' || cfg.board === 'wins') {
    if (!score) return;
    let diff = Number(score[1]) - Number(score[2]);
    if (celticAway) diff = -diff;
    if (diff < 0 || (cfg.board === 'wins' && diff === 0)) return;
  }

  const host = document.createElement('kds-score');
  host.style.display = 'block';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `
    <style>
      .board { margin:10px 0; border-radius:14px; overflow:hidden;
        border:3px solid #018749; background:#0b0f0c; text-align:center;
        font-family:sans-serif; color:#fff;
        -webkit-text-fill-color:currentColor; text-shadow:none; }
      .hoops { height:10px; background:repeating-linear-gradient(90deg,
        #018749 0 24px, #fff 24px 48px); }
      .status { margin-top:8px; font-size:12px; font-weight:bold;
        letter-spacing:2px; color:#ffd966; }
      .row { display:grid; grid-template-columns:1fr auto 1fr;
        gap:8px; align-items:center; padding:8px 10px; }
      .team { font-size:16px; font-weight:bold; text-transform:uppercase; }
      .score { font:bold 34px monospace; background:#000; color:#ffd966;
        padding:4px 10px; border-radius:8px; white-space:nowrap; }
      .names { font-size:12px; line-height:1.6; color:#cfe8d8;
        align-items:start; padding-top:0; }
      .emote { display:flex; justify-content:center; padding:0 0 8px; }
      .emote:empty { display:none; }
      .clips { padding:0 0 8px; font-size:13px; }
      .clips:empty { display:none; }
      .clips a { color:#ffd966; -webkit-text-fill-color:#ffd966; font-weight:bold; }
      .board.flash { animation:flash 1s 3; }
      @keyframes flash { 50% { box-shadow:0 0 0 4px #ffd966, 0 0 18px #ffd966; } }
    </style>
    <div class="board">
      <div class="hoops"></div>
      <div class="status"></div>
      <div class="row">
        <div class="team" id="home"></div>
        <div class="score"></div>
        <div class="team" id="away"></div>
      </div>
      <div class="row names">
        <div id="homeNames"></div><div></div><div id="awayNames"></div>
      </div>
      <div class="emote"></div>
      <div class="clips"></div>
      <div class="hoops"></div>
    </div>`;

  const q = s => root.querySelector(s);
  q('#home').append(...teamNodes(home));
  q('#away').append(...teamNodes(away));
  q('.score').textContent = score ? score[1] + ' - ' + score[2] : 'v';
  q('.status').textContent =
    { FT: 'FULL TIME', HT: 'HALF TIME', AET: 'AFTER EXTRA TIME' }[status]
    || (score ? 'LIVE' : 'MATCH DAY');

  scorers.forEach(name => {
    const line = document.createElement('div');
    const one = scorerName(name);
    line.textContent = '⚽ ' + swapText(one.name) + (one.pen ? ' (pen)' : '') + (one.og ? ' (og)' : '');
    q(celticAway ? '#awayNames' : '#homeNames').appendChild(line);
  });

  if ((isRangers(home) || isRangers(away)) && (status === 'FT' || status === 'AET'))
    addEmote(q('.emote'));

  // once it's over: a Google search for the highlights (real team names, not swapped)
  if (status === 'FT' || status === 'AET') {
    const clip = document.createElement('a');
    clip.textContent = '▶ Highlights';
    const search = extra => 'https://www.google.com/search?q=' +
      encodeURIComponent(home + ' v ' + away + ' highlights' + (extra ? ' ' + extra : ''));
    clip.href = search();
    clip.target = '_blank';
    clip.rel = 'noopener';
    q('.clips').appendChild(clip);
    // add the date the thread was started (post #1), which is normally match day
    matchDay().then(day => { if (day) clip.href = search(day); });
  }

  (heading.closest('h1, h2, h3, h4') || heading).before(host);
}

// a scorer as written in a thread title ("Høgh! pen") -> { name: 'Høgh', pen: true }: stray marks go,
// "pen" / "og" become notes, letters (accents too), numbers and minutes stay
function scorerName(raw) {
  const pen = /\bpen(alty)?\b/i.test(raw), og = /\bo\.?g\.?\b|own goal/i.test(raw);
  const name = raw.replace(/\(?\b(pen(alty)?|o\.?g\.?|own goal)\b\)?/gi, ' ')
    .replace(/[^\p{L}\p{N}\s'’.\-]/gu, ' ').replace(/\s+/g, ' ').trim();
  return { name, pen, og };
}

// ---------- Real scores from ESPN ----------
// ESPN's public score feeds (no key; they allow other sites to read them). Unofficial, so everything
// falls back to the old behaviour (thread title, times) when they don't answer or a game isn't found.
const espnBase = 'https://site.api.espn.com/apis/site/v2/sports/soccer/';
// competition headings in fixture posts -> ESPN league codes (Scottish ones first)
const espnLeagueList = [
  [/scottish.*premiership|^premiership$|spfl premiership/i, 'sco.1'],
  [/scottish.*championship/i, 'sco.2'],
  [/scottish.*league one/i, 'sco.3'],
  [/scottish.*league two/i, 'sco.4'],
  [/scottish.*league cup|premier sports cup|viaplay cup/i, 'sco.cis'],
  [/scottish cup/i, 'sco.tennents'],
  [/champions league/i, 'uefa.champions'],
  [/conference league/i, 'uefa.europa.conf'],
  [/europa league/i, 'uefa.europa'],
  [/carabao|efl cup|league cup/i, 'eng.league_cup'],
  [/fa cup/i, 'eng.fa'],
  [/premier league/i, 'eng.1'],
  [/championship/i, 'eng.2'],
  [/league one/i, 'eng.3'],
  [/league two/i, 'eng.4'],
  [/serie a/i, 'ita.1'],
  [/coppa italia/i, 'ita.coppa_italia'],
  [/la ?liga/i, 'esp.1'],
  [/copa del rey/i, 'esp.copa_del_rey'],
  [/bundesliga/i, 'ger.1'],
  [/ligue 1/i, 'fra.1'],
  [/a-?league/i, 'aus.1'],
  [/eredivisie/i, 'ned.1'],
  [/intercontinental/i, 'fifa.intercontinental_cup'],
  [/club world cup/i, 'fifa.cwc']
];
const espnLeague = heading => (espnLeagueList.find(([re]) => re.test(heading || '')) || [])[1] || 'all';
// where Celtic play
const celticLeagues = ['sco.1', 'sco.cis', 'sco.tennents', 'uefa.champions', 'uefa.europa', 'uefa.europa.conf',
  'uefa.champions_qual', 'uefa.europa_qual', 'uefa.europa.conf_qual', 'club.friendly'];
const ymdOf = d => d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
// ESPN files games by American date: a game before 6am here sits on the day before
const espnDates = start => {
  const d = new Date(start);
  return d.getHours() < 6 ? [ymdOf(d), ymdOf(new Date(+d - 864e5))] : [ymdOf(d)];
};

const espnMem = {};
// one day's games from a feed, trimmed to what's needed (parse); finished days kept for the session
function scoreDay(key, url, parse) {
  const hit = espnMem[key];
  if (hit && (hit.done || Date.now() - hit.at < 50e3)) return hit.wait || Promise.resolve(hit.events);
  const kept = JSON.parse(sessionStorage.getItem('kdsEspn') || '{}')[key];
  if (kept) { espnMem[key] = { events: kept, done: true }; return Promise.resolve(kept); }
  const wait = fetch(url).then(r => r.ok ? r.json() : null).then(d => {
    const events = d ? parse(d) : [];
    const done = events.length > 0 && events.every(e => e.state === 'post');
    espnMem[key] = { events, at: Date.now(), done };
    if (done) try {
      const all = JSON.parse(sessionStorage.getItem('kdsEspn') || '{}');
      all[key] = events;
      sessionStorage.setItem('kdsEspn', JSON.stringify(all));
    } catch (e) { /* full: just not kept */ }
    return events;
  }).catch(() => { delete espnMem[key]; return hit ? hit.events : []; });
  espnMem[key] = { events: hit ? hit.events : [], at: Date.now(), wait };
  return wait;
}
// one league's games on one day from ESPN
function espnDay(league, ymd) {
  return scoreDay(league + '|' + ymd, espnBase + league + '/scoreboard?dates=' + ymd, d => (d.events || []).map(e => {
      const c = (e.competitions || [])[0] || {};
      const st = e.status || {};
      return {
        id: e.id, start: Date.parse(e.date), state: (st.type || {}).state, detail: (st.type || {}).shortDetail || '',
        clock: st.displayClock || '',
        teams: (c.competitors || []).map(x => ({ id: x.team.id, score: x.score,
          names: [x.team.displayName, x.team.shortDisplayName, x.team.abbreviation, x.team.location, x.team.name] })),
        goals: (c.details || []).filter(g => g.scoringPlay && !g.shootout).map(g => ({ team: (g.team || {}).id,
          min: (g.clock || {}).displayValue || '', og: g.ownGoal, pen: g.penaltyKick,
          who: ((g.athletesInvolved || [])[0] || {}).shortName || '' }))
      };
  }));
}
// every game on one (UK) day from the BBC's scores page data: Scottish League One/Two and the
// lower leagues too, so it is asked first and ESPN only for games it hasn't got
const bbcBase = 'https://web-cdn.api.bbci.co.uk/wc-poll-data/container/sport-data-scores-fixtures';
function bbcDay(ymd) {
  const iso = ymd.slice(0, 4) + '-' + ymd.slice(4, 6) + '-' + ymd.slice(6);
  const t = ymdOf(new Date());
  const url = bbcBase + '?selectedEndDate=' + iso + '&selectedStartDate=' + iso + '&todayDate=' +
    t.slice(0, 4) + '-' + t.slice(4, 6) + '-' + t.slice(6) +
    '&urn=urn%3Abbc%3Asportsdata%3Afootball%3Atournament-collection%3Acollated';
  return scoreDay('bbc2|' + ymd, url, d => (d.eventGroups || []).flatMap(g => (g.secondaryGroups || [])
    .flatMap(sg => sg.events || [])).map(e => {
      const label = ((e.periodLabel || {}).value || (e.statusComment || {}).value || '').trim();
      const off = /postpon|cancel|abandon|suspend/i.test(e.status + ' ' + label);
      const state = off || e.status === 'PostEvent' ? 'post' : e.status === 'PreEvent' ? 'pre' : 'in';
      const ht = state === 'in' && /^(HT|half.?time)$/i.test(label);
      const side = which => {
        const x = e[which] || {};
        const p = (e.participants || []).find(q => q.alignment === which) || {};
        return { id: x.id || p.id, score: x.score != null ? x.score : p.score,
          names: [x.fullName, x.shortName, ((p.name || {}).fullName), ((p.name || {}).shortName)].filter(Boolean),
          goals: (x.actions || []).filter(a => a.actionType === 'goal').flatMap(a => (a.actions || []).map(g => ({
            team: x.id || p.id, min: ((g.timeLabel || {}).value || ''), og: /own/i.test(g.type), pen: /pen/i.test(g.type),
            who: a.playerName || '' }))),
          // red cards (and second yellows), for the game's ▾ details
          cards: (x.actions || []).filter(a => a.actionType === 'card').flatMap(a => (a.actions || [])
            .filter(c => /red|two yellow/i.test(c.type || '')).map(c => ({
              team: x.id || p.id, min: ((c.timeLabel || {}).value || ''), who: a.playerName || '',
              two: /two yellow/i.test(c.type || '') }))),
          half: ((x.runningScores || {}).halftime != null ? x.runningScores.halftime : p.halftimeScore) };
      };
      const home = side('home'), away = side('away');
      const mins = m => parseInt(m) + (parseInt((String(m).split('+')[1]) || 0) / 100);
      return { id: e.id, start: Date.parse(e.startDateTime || (e.date || {}).iso), state,
        detail: ht ? 'HT' : off ? label.replace(/^match\s+/i, '') : label, clock: label,
        teams: [home, away].map(({ id, score, names }) => ({ id, score: score == null ? '' : String(score), names })),
        goals: [...home.goals, ...away.goals].sort((a, b) => mins(a.min) - mins(b.min)),
        cards: [...home.cards, ...away.cards].sort((a, b) => mins(a.min) - mins(b.min)),
        half: home.half != null && away.half != null && state !== 'pre' ? [home.half, away.half] : null,
        comp: ((e.tournament || {}).name || e.headToHeadDetailLabel || ''),
        link: e.onwardJourneyLink ? 'https://www.bbc.co.uk' + e.onwardJourneyLink : '' };
    }));
}
// a game from the BBC, else ESPN (league from the fixture heading, or Celtic's competitions)
async function findScore(home, away, start, days, leagues) {
  for (const ymd of days) {
    const found = espnFindGame(await bbcDay(ymd), home, away, start);
    if (found) return Object.assign(found, { from: 'bbc', ymd });
  }
  for (const league of leagues) {
    for (const ymd of days) {
      const found = espnFindGame(await espnDay(league, ymd), home, away, start);
      if (found) return Object.assign(found, { from: league, ymd });
    }
  }
  return null;
}
const dayOf = (from, ymd) => from === 'bbc' ? bbcDay(ymd) : espnDay(from, ymd);

// how alike two team names are, 0 to 1 ("Man City" / "Manchester City" 1, "Hull" / "Hull City" .5)
const teamAliases = { hibs: 'hibernian', sevco: 'rangers', huns: 'rangers', man: 'manchester', utd: 'united',
  spurs: 'tottenham', wolves: 'wolverhampton', sth: 'south', psg: 'paris saint germain', atletico: 'atletico',
  inter: 'internazionale', koln: 'cologne', ict: 'inverness', qots: 'queen south', lyonnais: 'lyon', olympique: '', monchengladbach: 'gladbach' };
const teamWords = name => (name || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, ' ').trim().split(' ').flatMap(w => (teamAliases[w] || w).split(' '))
  .filter(w => w && !/^(fc|afc|cf|the|of|club|sc|ac)$/.test(w));
function teamLike(mine, team) {
  const a = teamWords(mine);
  if (!a.length) return 0;
  return Math.max(0, ...team.names.map(n => {
    const b = teamWords(n);
    const same = a.filter(w => b.includes(w)).length;
    if (!b.length || !same) return 0;
    // one name wholly inside the other ("Deportivo" / "Deportivo La Coruna") is a good match too
    return Math.max(same / Math.max(a.length, b.length), same === Math.min(a.length, b.length) ? 0.75 : 0);
  }));
}
// the game in a list that is home v away (either way round), and which side is which
function espnFindGame(events, home, away, start) {
  let best = null;
  events.forEach(ev => {
    if (ev.teams.length !== 2) return;
    if (start && Math.abs(ev.start - start) > 3 * 36e5) return;
    [[0, 1], [1, 0]].forEach(([h, a]) => {
      const score = Math.min(teamLike(home, ev.teams[h]), teamLike(away, ev.teams[a]));
      if (score >= 0.5 && (!best || score > best.score)) best = { ev, h, a, score };
    });
  });
  return best;
}
// what to show for a found game: [words, 'live' / 'done' / ''], or null before kick-off
function espnWords(found) {
  const { ev, h, a } = found;
  // the score goes in the match-up ("Lazio 2 v 1 AS Roma"); the status is just the minute or FT
  const goals = [ev.teams[h].score, ev.teams[a].score];
  if (/postpon|cancel|abandon|suspend/i.test(ev.detail)) return [ev.detail, 'done'];
  if (ev.state === 'in') return [/^HT$/i.test(ev.detail) ? 'HT' : ev.clock, 'live', ...goals];
  if (ev.state === 'post') return [ev.detail, 'done', ...goals];
  return null;
}

// the match thread's scoreboard from ESPN: score, minute and both teams' scorers with minutes
let espnLastScore = '';
function espnBoard(found, home, away, titleNames) {
  const { ev, h, a } = found;
  // Celtic's scorers by the names the thread uses ("Yang", not ESPN's "Y. Hyun-Jun"), when the counts agree
  const celtic = [h, a].find(i => teamLike('Celtic', ev.teams[i]) >= 0.5);
  const ours = celtic == null ? [] : ev.goals.filter(g => g.team === ev.teams[celtic].id);
  const named = (titleNames || []).filter(n => n.name);
  const nameOf = g => {
    const i = ours.indexOf(g);
    if (i >= 0 && named.length === ours.length) return named[i].name;
    return g.who.replace(/^\p{L}\.\s+/u, '');   // "C. Durán" -> "Durán"
  };
  const hs = ev.teams[h].score, as = ev.teams[a].score;
  const ht = ev.state === 'in' && /^HT$/i.test(ev.detail);
  const tag = ev.state === 'post' ? (/AET|pen/i.test(ev.detail) ? 'AET: ' : 'FT: ') : ht ? 'HT: ' : '';
  scoreboard(home + ' v ' + away + ' - Live Match Thread || ' + tag + hs + '-' + as);
  const host = document.querySelector('kds-score');
  if (!host) return;
  const root = host.shadowRoot;
  if (ev.state === 'in' && !ht) root.querySelector('.status').textContent = 'LIVE · ' + ev.clock;
  [['#homeNames', ev.teams[h].id], ['#awayNames', ev.teams[a].id]].forEach(([spot, id]) => {
    const box = root.querySelector(spot);
    box.textContent = '';
    ev.goals.filter(g => g.team === id).forEach(g => {
      const line = document.createElement('div');
      line.textContent = '⚽ ' + swapText(nameOf(g)) + ' ' + g.min + (g.pen ? ' (pen)' : '') + (g.og ? ' (og)' : '');
      box.appendChild(line);
    });
  });
  const now = hs + '-' + as;
  if (espnLastScore && espnLastScore !== now) root.querySelector('.board').classList.add('flash');
  espnLastScore = now;
}

// ---------- Live scores ----------
// while a live match thread is open (title not yet FT), its own address is read in the background
// once a minute (not while the tab is hidden); a new title redraws the scoreboard, which flashes
function liveScore() {
  if (cfg.board === 'off' || !threadId) return;
  const heading = findMatchTitle();
  if (!heading) return;
  let last = tidy(heading.textContent);
  const over = text => {
    const m = text.match(matchTitle);
    return !m || /^post$/i.test(m[3]) || /\b(FT|AET)\b/i.test(m[4]);
  };
  const [, home, away] = last.match(matchTitle);
  const namesIn = text => ((text.match(matchTitle)[4].match(/\((.*)\)/) || [])[1] || '')
    .split(',').map(n => scorerName(n.trim()));
  if (over(last)) {
    // finished: the game is looked up once, on the day post #1 was written or the day after
    (async () => {
      const day = new Date(await matchDay());
      if (isNaN(day)) return;
      const days = [ymdOf(day), ymdOf(new Date(+day + 864e5))];
      const found = await findScore(home, away, 0, days, celticLeagues);
      if (found && found.ev.state === 'post') espnBoard(found, home, away, namesIn(last));
    })();
    return;
  }
  let busy = false, timer;
  // ESPN first: the game is looked for in Celtic's competitions today (and yesterday, for late kick-offs)
  let espn = null, searched = 0;
  const fromEspn = async () => {
    if (!espn && Date.now() - searched > 5 * 6e4) {
      searched = Date.now();
      const days = [ymdOf(new Date()), ymdOf(new Date(Date.now() - 864e5))];
      const found = await findScore(home, away, 0, days, celticLeagues);
      if (found && found.ev.state !== 'pre') espn = { from: found.from, ymd: found.ymd, id: found.ev.id };
    }
    if (!espn) return false;
    const found = espnFindGame((await dayOf(espn.from, espn.ymd)).filter(e => e.id === espn.id), home, away);
    if (!found) return false;
    espnBoard(found, home, away, namesIn(last));
    if (found.ev.state === 'post') clearInterval(timer);
    return true;
  };
  const check = async () => {
    if (document.hidden || busy) return;
    busy = true;
    try {
      if (await fromEspn()) return;
      const html = await (await fetch(location.href.split('#')[0],
        { credentials: 'include', cache: 'no-store' })).text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const bar = doc.querySelector('h2.topic-title');
      const text = tidy(bar ? bar.textContent : '');
      if (!matchTitle.test(text) || text === last) return;
      last = text;
      // the page's own title follows too
      const link = document.querySelector('h2.topic-title a');
      if (link) link.textContent = swapText(text);
      scoreboard(text);
      const board = document.querySelector('kds-score');
      if (board) board.shadowRoot.querySelector('.board').classList.add('flash');
      if (over(text)) clearInterval(timer);
    } catch (e) {
      // no connection: try again next minute
    } finally {
      busy = false;
    }
  };
  timer = setInterval(check, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  check();
}

// the date of post #1 in this thread, e.g. "6 December 2026" (fetches page 1 if needed)
async function matchDay() {
  const firstPost = doc => {
    const label = [...doc.querySelectorAll('a.unread span, a.unread')]
      .find(e => e.textContent.trim() === '#1');
    const post = label && label.closest('div.post');
    const time = post && post.querySelector('time[datetime]');
    if (!time) return '';
    const date = new Date(time.getAttribute('datetime'));
    return isNaN(date) ? '' : date.toLocaleDateString('en-GB',
      { day: 'numeric', month: 'long', year: 'numeric' });
  };
  const here = firstPost(document);
  if (here) return here;
  try {
    const page1 = location.href.split('#')[0]
      .replace(/-s\d+(?=\.html)/, '').replace(/([?&])start=\d+&?/, '$1');
    const html = await (await fetch(page1, { credentials: 'include' })).text();
    return firstPost(new DOMParser().parseFromString(html, 'text/html'));
  } catch (e) {
    return '';
  }
}

// ---------- Reactions shown with the forum's own smilies ----------
const reactionKinds = { '👍': 'like', '❤': 'love', '😄': 'haha', '🤗': 'hug',
                        '😮': 'wow', '😢': 'sad', '😡': 'angry', '👎': 'dislike' };
const reactionNames = { like: '👍 Like', love: '❤️ Love', haha: '😄 Haha', hug: '🤗 Hug',
                        wow: '😮 Wow', sad: '😢 Sad', angry: '😡 Angry', dislike: '👎 Dislike' };
// first smiley code that exists on the forum is used, unless you pick one in Settings
const reactionGuesses = {
  like: [':thumbsup:', ':thumbup:', ':up:'],
  love: [':heart:', ':love:', ':inlove:', ':wub:', ':kiss:', ':hearts:'],
  haha: [':lol:', ':laugh:', ':D', ':biggrin:', ':rofl:'],
  hug: [':hug:', ':hugs:', ':grouphug:', ':cuddle:'],
  wow: [':shock:', ':shocked:', ':eek:', ':o', ':ohmy:', ':wow:', ':surprised:'],
  sad: [':cry:', ':sad:', ':(', ':greet:', ':crying:', ':tears:'],
  angry: [':mad:', ':angry:', ':rant:', ':x', ':evil:', ':furious:'],
  dislike: [':thumbsdown:', ':thumbdown:', ':thumbsdn:', ':down:', ':no:', ':nono:', ':booo:', ':boo:'],
};
// smilies drawn small inside their picture, shown a size up
const bigSmilies = [':wub:', ':thumbsup:', ':there:'];

// the forum's smilies, { ':lol:': 'https://...gif' }, kept for a week
function smileyList() {
  const kept = load('kdsSmilies', null);
  return kept && kept.list && kept.v === 3 ? kept.list : smileyMem || {};
}
let smileyFetch, smileyMem;
function fetchSmilies(force) {
  const kept = load('kdsSmilies', null);
  if (!force && kept && kept.list && kept.v === 3 && Date.now() - kept.time < 7 * 864e5)
    return Promise.resolve(kept.list);
  if (smileyFetch) return smileyFetch;
  smileyFetch = fetch('/posting.php?mode=smilies&f=5', { credentials: 'include' })
    .then(r => r.text())
    .then(html => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const list = {};
      doc.querySelectorAll('img').forEach(img => {
        const code = (img.getAttribute('alt') || img.getAttribute('title') || '').trim();
        const src = ['data-src', 'data-original', 'src'].map(a => img.getAttribute(a))
          .find(u => u && !/^data:/.test(u));
        if (!src || !/^:\S+:?$|^[:;8][\S]{1,3}$/.test(code)) return;
        // the forum's smilies page puts its folder in front of the real address
        // (.../smilies/https://groups.tapatalk-cdn.com/...), so keep the last full address
        const full = new URL(src, location.origin + '/').href;
        list[code] = full.match(/https?:\/\/(?:(?!https?:\/\/).)*$/)[0].replace(/^http:/, 'https:');
      });
      // ones seen in posts on this page too
      document.querySelectorAll('img.smilies[alt^=":"]').forEach(img => {
        if (!list[img.alt] && /^https?:/.test(img.src)) list[img.alt] = img.src;
      });
      if (Object.keys(list).length) { smileyMem = list; save('kdsSmilies', { time: Date.now(), v: 3, list }); }
      return list;
    })
    .catch(() => smileyList());
  return smileyFetch;
}

function reactionCode(kind, list) {
  const picked = (cfg.reactionPicks || {})[kind];
  if (picked === 'emoji') return '';
  if (picked && list[picked]) return picked;
  return (reactionGuesses[kind] || []).find(c => list[c]) || '';
}
function reactionSmiley(kind, list) {
  const code = reactionCode(kind, list);
  return code ? list[code] : '';
}

// the boxes round the reaction counts taken away (every theme); the "x likes / dislikes this post"
// lines keep theirs
function reactionBoxes() {
  document.querySelectorAll('.reaction-summary, .reaction-summary-list > *').forEach(b => {
    if (b.dataset.kdsNobox) return;
    b.dataset.kdsNobox = '1';
    set(b, { border: '0', 'box-shadow': 'none', 'background-color': 'transparent', 'background-image': 'none',
             'border-radius': '0', 'padding-left': '0', 'padding-right': '6px' });
  });
  // the forum's own dislike thumb is blue: green until a smiley replaces it
  document.querySelectorAll('.award-icon.dislike').forEach(i => {
    if (!i.dataset.kdsSmiley) set(i, { filter: 'hue-rotate(-75deg)' });
  });
}

// The forum's own code fills these spans with the emoji (and refills them if they're
// emptied), so the emoji is left in place, made invisible, and the smiley drawn behind it.
function reactionSmilies() {
  reactionBoxes();
  if (!cfg.oldReactions) return;
  const list = smileyList();
  if (!Object.keys(list).length) {
    if (!smileyFetch) fetchSmilies().then(l => { if (Object.keys(l).length) reactionSmilies(); });
    return;
  }
  // the emoji spans, plus any element in the reaction counts / pop-up holding just an emoji
  document.querySelectorAll('span.reaction-emoji, .reaction-summary-list *, .reaction-popup-tabs *, .emotion-icons')
    .forEach(span => {
    if (span.children.length) return;
    const char = span.textContent.trim().replace(/\uFE0F/g, '');
    const kind = reactionKinds[char] || span.dataset.reactionEmoji;
    if (!reactionNames[kind]) return;
    drawSmiley(span, kind, list);
  });
  // the "x dislikes this post" line's thumb (a picture, not an emoji)
  document.querySelectorAll('.award-icon.dislike').forEach(i => drawSmiley(i, 'dislike', list));
}

function drawSmiley(span, kind, list) {
    const code = reactionCode(kind, list), src = code ? list[code] : '';
    if (!src || span.dataset.kdsSmiley === src) return;
    span.dataset.kdsSmiley = src;
    span.title = reactionNames[kind].replace(/^\S+\s/, '');
    // a real box, so it can't shrink to nothing once the emoji text is made size 0
    // (a size up for the smilies that are small inside their picture)
    const base = span.classList.contains('reaction-picker-emoji') ? 34 : 20;
    const px = Math.round(base * (bigSmilies.includes(code) ? 1.35 : 1)) + 'px';
    set(span, { display: 'inline-block', width: px, height: px, 'line-height': px,
                'vertical-align': 'middle', overflow: 'hidden', opacity: '1', visibility: 'visible',
                'flex': '0 0 ' + px });
    set(span, { 'background-image': 'url("' + src + '")', 'background-repeat': 'no-repeat',
                'background-position': 'center', 'background-size': 'contain',
                'background-color': 'transparent', 'font-size': '0', color: 'transparent',
                '-webkit-text-fill-color': 'transparent', 'text-shadow': 'none',
                'min-width': '20px', 'min-height': '20px', filter: 'none' });
}

// ---------- My pinned topics ----------
// Topics you pin yourself, shown in their own section under the forum's pinned
// topics and above the rest (first page of the topic list only). Kept in kdsPins.
const pinPath = 'M12 2l6 6-2 1-3 4 1 4-2 2-4-4-5 5-1-1 5-5-4-4 2-2 4 1 4-3z';
// the pin takes the theme's link colour (green on the light themes), or white on a green title bar
const pinColour = () => current === 'Original' || current === 'Classic' || current === 'Retro'
  ? '#018749' : themes[current][3];
function pinIcon(on, colour) {
  const c = colour || pinColour();
  return '<svg width="18" height="18" viewBox="0 0 22 22"><path d="' + pinPath +
    '" stroke="' + c + '" stroke-width="1.8" stroke-linejoin="round" fill="' +
    (on ? c : 'none') + '"/></svg>';
}
function pinButton(topic) {
  const b = document.createElement('button');
  b.type = 'button';
  b.dataset.kdsPin = topic.id;
  b.title = 'Pin to the top of this forum (just for you)';
  b.innerHTML = pinIcon(load('kdsPins', []).some(p => p.id === topic.id));
  b.style.cssText = 'position:relative;z-index:5;margin:0 0 0 6px;padding:2px 3px;' +
    'background:transparent;border:none;box-shadow:none;vertical-align:middle;cursor:pointer;line-height:0;';
  b.addEventListener('click', e => {
    e.preventDefault();
    e.stopPropagation();
    const pins = load('kdsPins', []);
    const was = pins.some(p => p.id === topic.id);
    save('kdsPins', was ? pins.filter(p => p.id !== topic.id) : [...pins, topic]);
    document.querySelectorAll('[data-kds-pin="' + topic.id + '"]')
      .forEach(x => { x.innerHTML = pinIcon(!was, x.dataset.kdsPinColour); });
    arrangePins();
  });
  return b;
}

function pinListRows() {
  const list = document.querySelector('ul.topiclist.topics');
  const forum = idFrom(location, 'f');
  if (!list || !forum || threadId) return;
  const pins = load('kdsPins', []);
  let changed = false, added = false;
  list.querySelectorAll(':scope > li.row').forEach((li, n) => {
    if (li.dataset.kdsPinrow) return;
    if (!li.dataset.kdsOrder) li.dataset.kdsOrder = n;
    const title = li.querySelector('a.topictitle[data-topic_id]');
    if (!title || li.querySelector('[data-kds-pin]')) return;
    const topic = { id: 't' + title.dataset.topic_id, forum,
      title: title.textContent.trim(), url: title.href.split(/[?#]/)[0] };
    // keep the saved title up to date (match scores change it)
    const kept = pins.find(p => p.id === topic.id);
    if (kept && kept.title !== topic.title) { kept.title = topic.title; changed = true; }
    // at the end of the "by name · time" line, so it doesn't take a line of its own
    const by = li.querySelector('.topic-poster');
    if (by) by.appendChild(pinButton(topic));
    else title.after(pinButton(topic));
    added = true;
  });
  if (changed) save('kdsPins', pins);
  // only when new rows turn up: moving rows is itself a change the page watcher sees
  if (added) arrangePins();
}

function pinHeading(words, kind) {
  const li = document.createElement('li');
  li.dataset.kdsPinhead = kind;
  li.textContent = words;
  const old = current === 'Classic';
  set(li, old
    ? { 'list-style': 'none', display: 'block', padding: '6px', 'font-family': 'Verdana, sans-serif',
        'font-size': '11px', 'font-weight': 'bold', 'background-color': '#aed9a7',
        'background-image': 'none', color: '#003000', '-webkit-text-fill-color': '#003000',
        'border-top': '1px solid #fff', 'border-bottom': '0', height: 'auto', 'min-height': '0' }
    : { 'list-style': 'none', display: 'block', padding: '8px 10px 6px', 'font-weight': 'bold',
        'border-bottom': '2px solid #018749', height: 'auto', 'min-height': '0' });
  return li;
}

function arrangePins() {
  const list = document.querySelector('ul.topiclist.topics');
  const forum = idFrom(location, 'f');
  if (!list || !forum || threadId) return;
  const firstPage = !hereOffset();
  const pins = load('kdsPins', []).filter(p => p.forum === forum);
  const ids = pins.map(p => p.id);
  list.querySelectorAll('[data-kds-pinhead], [data-kds-pinrow]').forEach(el => el.remove());
  const rows = [...list.querySelectorAll(':scope > li.row')];
  const idOf = li => { const a = li.querySelector('a.topictitle[data-topic_id]');
                       return a ? 't' + a.dataset.topic_id : ''; };
  const sticky = rows.filter(li => li.matches('.sticky, .announce, .global-announce'));
  const rest = rows.filter(li => !sticky.includes(li))
    .sort((a, b) => a.dataset.kdsOrder - b.dataset.kdsOrder);
  const mine = firstPage ? rest.filter(li => ids.includes(idOf(li))) : [];
  const others = rest.filter(li => !mine.includes(li));
  // pinned topics that aren't on this page: a plain row with the title
  const missing = firstPage ? pins.filter(p => !rows.some(li => idOf(li) === p.id)) : [];
  const extra = missing.map(p => {
    const li = document.createElement('li');
    li.className = 'row bg1';
    li.dataset.kdsPinrow = p.id;
    const dl = document.createElement('dl');
    dl.className = 'row-item topic_read';
    const dt = document.createElement('dt');
    dt.className = 'item-name';
    const inner = document.createElement('div');
    inner.className = 'list-inner';
    const a = document.createElement('a');
    a.className = 'topictitle';
    a.href = p.url + '?view=unread#unread';
    a.textContent = p.title;
    const note = document.createElement('div');
    note.textContent = 'Not on this page: tap to open at your first unread post';
    note.style.cssText = 'font-size:11px;opacity:.75;';
    inner.append(a, pinButton(p), note);
    dt.appendChild(inner);
    dl.appendChild(dt);
    li.appendChild(dl);
    li.style.cssText = 'list-style:none;padding:8px 10px;';
    return li;
  });
  // put everything in order, leaving anything else in the list (adverts) where it was
  const old = current === 'Classic' && firstPage;
  const seq = [];
  if (old && sticky.length) seq.push(pinHeading('Important Topics', 'sticky'), ...sticky);
  else seq.push(...sticky);
  if (mine.length || extra.length)
    seq.push(pinHeading(old ? 'My Pinned Topics' : '📌 My pinned topics', 'mine'), ...mine, ...extra);
  // a line where my pinned topics end (Classic has its "Forum Topics" heading there instead)
  if ((mine.length || extra.length) && !old && others.length) {
    const end = document.createElement('li');
    end.dataset.kdsPinhead = 'end';
    set(end, { 'list-style': 'none', display: 'block', height: '0', 'min-height': '0', padding: '0',
      margin: '2px 0 12px', border: '0', 'border-top': '2px solid #018749', background: 'none' });
    seq.push(end);
  }
  if (old && (sticky.length || mine.length || extra.length)) seq.push(pinHeading('Forum Topics', 'rest'));
  seq.push(...others);
  let at = null;
  seq.forEach(el => {
    if (at) at.after(el);
    else list.prepend(el);
    at = el;
  });
  if (current === 'Classic') classicFolders();
}

// a pin beside the thread title too, so a topic can be pinned while reading it
function pinThreadTitle() {
  const bar = document.querySelector('h2.topic-title');
  if (!bar || !threadId || bar.querySelector('[data-kds-pin]')) return;
  const crumbs = [...document.querySelectorAll('.crumb[data-forum-id]')];
  const last = crumbs[crumbs.length - 1];
  if (!last) return;
  const forum = 'f' + last.dataset.forumId;
  const link = bar.querySelector('a') || bar;
  const url = (link.href || location.href).split(/[?#]/)[0].replace(/-s\d+(?=\.html)/, '');
  const pin = pinButton({ id: threadId, forum, title: bar.textContent.trim(), url });
  // in the bottom right corner of the title box, in the title's own colour so it shows on any bar
  // white on the green title bars of Classic and Retro, the theme's link colour elsewhere
  const colour = oldLook() ? '#fff' : pinColour();
  pin.dataset.kdsPinColour = colour;
  pin.innerHTML = pinIcon(load('kdsPins', []).some(p => p.id === threadId), colour);
  pin.style.cssText += 'position:absolute;right:4px;bottom:4px;margin:0;';
  set(bar, { position: 'relative', 'padding-right': '32px' });
  bar.appendChild(pin);
}

// list of my pinned topics from anywhere (taskbar button)
function openPins() {
  const host = document.createElement('kds-pins');
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `
    <style>
      .back { position:fixed; inset:0; z-index:1000000; overflow:auto;
        background:#000c; padding:12px; }
      .panel { background:#fff; color:#000; -webkit-text-fill-color:#000;
        border:3px solid #018749; border-radius:14px; padding:14px;
        font:15px sans-serif; }
      .item { display:flex; gap:8px; margin-bottom:8px; }
      button { padding:10px; border-radius:10px; border:2px solid #018749;
        background:#fff; font-size:14px; }
      .open { flex:1; text-align:left; }
    </style>
    <div class="back"><div class="panel">
      <b>📌 My pinned topics</b><div id="list" style="margin-top:10px"></div><button id="close">Close</button>
    </div></div>`;
  const list = root.getElementById('list');
  const pins = load('kdsPins', []);
  if (!pins.length) list.textContent = 'No pinned topics yet. Tap the pin beside a topic in a forum list, or beside a thread title.';
  pins.forEach(p => {
    const item = document.createElement('div');
    item.className = 'item';
    const open = document.createElement('button');
    open.className = 'open';
    const heading = document.createElement('b');
    heading.textContent = p.title;
    const detail = document.createElement('div');
    detail.textContent = 'Opens at your first unread post';
    detail.style.fontSize = '12px';
    open.append(heading, detail);
    open.onclick = () => { location.href = p.url + '?view=unread#unread'; };
    const del = document.createElement('button');
    del.textContent = '🗑️';
    del.title = 'Unpin';
    del.onclick = () => {
      save('kdsPins', load('kdsPins', []).filter(x => x.id !== p.id));
      item.remove();
      document.querySelectorAll('[data-kds-pin="' + p.id + '"]').forEach(x => { x.innerHTML = pinIcon(false); });
      arrangePins();
    };
    item.append(open, del);
    list.appendChild(item);
  });
  root.getElementById('close').onclick = () => host.remove();
  document.body.appendChild(host);
}

// ---------- My own posts and topics ----------
// a green edge down the side of my posts, and of topics I started in the topic lists
function myName() {
  const me = document.querySelector('.header-username .username');
  return me ? me.textContent.trim() : '';
}
function markMine() {
  if (!cfg.markMine) return;
  const me = myName().toLowerCase();
  if (!me) return;
  const edge = { 'border-left': '4px solid #018749' };
  document.querySelectorAll('div.post').forEach(post => {
    if (post.dataset.kdsMine) { set(post, edge); return; }
    if (post.closest('#qr_postform')) return;
    // the name, not the avatar link (which comes first and has no words)
    const name = post.querySelector('dl.postprofile .username') ||
      [...post.querySelectorAll('dl.postprofile a[href*="viewprofile"]')].find(a => a.textContent.trim());
    if (!name || name.textContent.trim().toLowerCase() !== me) return;
    post.dataset.kdsMine = '1';
    set(post, edge);
    post.title = 'Your post';
  });
  document.querySelectorAll('li.row').forEach(row => {
    if (row.dataset.kdsMine) { set(row, edge); return; }
    const by = row.querySelector('.topic-poster a.username, .topic-poster .username');
    if (!by || by.textContent.trim().toLowerCase() !== me) return;
    row.dataset.kdsMine = '1';
    set(row, edge);
  });
}

// ---------- Posts that quote me ----------
// an amber line round any post quoting me, and a small note at the top of it
function quoteAlerts() {
  if (!cfg.quoteAlert || !threadId) return;
  const me = myName();
  if (!me) return;
  const who = new RegExp('^\\s*(QUOTE\\s*\\()?\\s*' + escapeWord(me) + '(\\s|$|@|\\))', 'i');
  document.querySelectorAll('div.post').forEach(post => {
    if (post.dataset.kdsQuoted || post.closest('#qr_postform')) return;
    const name = post.querySelector('dl.postprofile .username');
    if (name && name.textContent.trim().toLowerCase() === me.toLowerCase()) return;
    const heads = [...post.querySelectorAll('blockquote cite, blockquote [data-kds-qhead]')];
    if (!heads.some(h => who.test(h.textContent))) return;
    post.dataset.kdsQuoted = '1';
  });
  document.querySelectorAll('div.post[data-kds-quoted]').forEach(post => {
    set(post, { outline: '2px solid #d99a00', 'outline-offset': '-2px' });
    if (post.querySelector('[data-kds-quoteflag]')) return;
    const flag = document.createElement('div');
    flag.dataset.kdsQuoteflag = '1';
    flag.textContent = '💬 Quotes you';
    set(flag, { display: 'inline-block', 'background-color': '#d99a00', color: '#000',
      '-webkit-text-fill-color': '#000', 'font-weight': 'bold', 'font-size': '11px', 'line-height': '1.4',
      padding: '1px 8px', margin: '4px 0', 'border-radius': current === 'Classic' ? '0' : '8px' });
    (post.querySelector('.postbody') || post).prepend(flag);
  });
}

// ---------- Very long posts ----------
// folded to about a screen, with a fade and a "Show more" button
function collapseLong() {
  if (!cfg.collapseLong || !threadId) return;
  const limit = Math.max(450, Math.round(window.innerHeight * 0.8));
  document.querySelectorAll('div.post .content').forEach(box => {
    if (box.dataset.kdsLong || box.dataset.kdsFixtures === 'yes' || box.closest('#qr_postform, blockquote')) return;
    if (box.scrollHeight < limit * 1.5) return;
    box.dataset.kdsLong = 'shut';
    const more = document.createElement('button');
    more.type = 'button';
    more.dataset.kdsMore = '1';
    const fold = shut => {
      box.dataset.kdsLong = shut ? 'shut' : 'open';
      const fade = shut ? 'linear-gradient(#000 70%, transparent)' : 'none';
      set(box, { 'max-height': shut ? limit + 'px' : 'none', overflow: shut ? 'hidden' : 'visible',
                 '-webkit-mask-image': fade, 'mask-image': fade });
      more.textContent = shut ? 'Show more ▾' : 'Show less ▴';
    };
    more.addEventListener('click', e => {
      e.preventDefault();
      const shut = box.dataset.kdsLong === 'open';
      fold(shut);
      if (shut && box.getBoundingClientRect().top < 0) box.scrollIntoView({ block: 'start' });
    });
    const classic = current === 'Classic';
    const t = themes[current];
    set(more, classic ? { ...bevel, display: 'block', margin: '6px auto' } : {
      display: 'block', margin: '6px auto', padding: '5px 16px', 'border-radius': '14px',
      border: '1px solid ' + (t ? t[3] : '#018749'), 'background-color': t ? t[1] : '#fff',
      color: t ? t[3] : '#018749', '-webkit-text-fill-color': t ? t[3] : '#018749',
      'font-weight': 'bold', 'font-size': '13px', cursor: 'pointer' });
    fold(true);
    box.after(more);
  });
}

// ---------- Fixture lists (midweek / weekend threads) ----------
// a post listing the week's games ("Mon 14/12", "Premier League", "Hull v Tottenham 20:00" + channel
// logos) is shown as a tidy list: a bar per day (tap to fold; today open and marked, past days folded),
// a row per match with the kick-off on the right and live status, Celtic games picked out and a star
// to add a match to "My picks" at the top. Posters' channel logos are copied as they are.
// "Show as posted" brings the post back as it was written.
const fxDays = 'sun|mon|tue|wed|thu|fri|sat';
const fxMonths = 'jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec';
const fxDayLine = new RegExp('^(' + fxDays + ')[a-z]*\\.?,?\\s*(\\d{1,2})(?:st|nd|rd|th)?\\s*' +
  '(?:[/.\\-]\\s*(\\d{1,2})(?:[/.\\-]\\d{2,4})?|(' + fxMonths + ')[a-z]*(?:\\s+\\d{4})?)?\\s*[:\\-–]?$', 'i');
const fxMatchLine = /^[\s ]*(.+?)[\s ]+(?:v|vs\.?)[\s ]+(.+?)[\s ,\-–]+(\d{1,2})[:.](\d{2})(?!\d)/i;

function fxDate(m) {
  const day = Number(m[2]);
  const now = new Date();
  if (!m[3] && !m[4]) {
    // "Saturday 12th": the nearest 12th that is a Saturday (else just the nearest 12th)
    const weekday = fxDays.split('|').indexOf(m[1].slice(0, 3).toLowerCase());
    const near = [-2, -1, 0, 1, 2].map(k => new Date(now.getFullYear(), now.getMonth() + k, day))
      .filter(d => d.getDate() === day)
      .sort((a, b) => (a.getDay() !== weekday) - (b.getDay() !== weekday) || Math.abs(a - now) - Math.abs(b - now));
    return near[0] || null;
  }
  const month = m[3] ? Number(m[3]) - 1 : fxMonths.split('|').indexOf(m[4].slice(0, 3).toLowerCase());
  if (!(day >= 1 && day <= 31 && month >= 0 && month <= 11)) return null;
  // the year that puts the date nearest today (a list in late December can run into January)
  return [-1, 0, 1].map(y => new Date(now.getFullYear() + y, month, day))
    .sort((a, b) => Math.abs(a - now) - Math.abs(b - now))[0];
}

// the post's writing split into lines (at <br> and block edges), each with the bits it is made of
function fxLines(box) {
  const lines = [[]];
  const block = /^(DIV|P|LI|UL|OL|H[1-6]|TABLE|TR|DL|DD|DT|HR|CENTER)$/;
  const walk = node => {
    for (const n of node.childNodes) {
      if (n.nodeType === 3) { if (n.nodeValue.trim() || lines.at(-1).length) lines.at(-1).push(n); continue; }
      if (n.nodeType !== 1 || /^(SCRIPT|STYLE|H1|NOSCRIPT)$/.test(n.tagName)) continue;
      if (n.tagName === 'BR') { lines.push([]); continue; }
      if (n.tagName === 'IMG') { lines.at(-1).push(n); continue; }
      // the forum's [+] spoiler boxes (hidden until tapped) become a folded group of their own
      const dd = n.tagName === 'DL' && n.matches('.codebox') && n.querySelector(':scope > dd');
      if (dd) {
        const open = [], shut = [];
        const dt = n.querySelector(':scope > dt');
        open.group = tidy(dt ? dt.textContent : '').replace(/^\[[+-]\]\s*/, '') || 'More';
        shut.groupEnd = true;
        lines.push(open, []);
        walk(dd);
        lines.push(shut, []);
        continue;
      }
      if (getComputedStyle(n).display === 'none') continue;
      const edge = block.test(n.tagName);
      if (edge) lines.push([]);
      walk(n);
      if (edge) lines.push([]);
    }
  };
  walk(box);
  return lines.map(leaves => {
    if (leaves.group || leaves.groupEnd) return { leaves, group: leaves.group, groupEnd: leaves.groupEnd, raw: '', text: '' };
    const raw = leaves.map(l => l.nodeType === 3 ? l.nodeValue : '').join('');
    return { leaves, raw, text: tidy(raw) };
  }).filter(l => l.text || l.group || l.groupEnd || l.leaves.some(x => x.tagName === 'IMG'));
}

// a copy of part of a line, formatting and posters' colours kept, words swapped as on the page
function fxCopy(line, from) {
  const range = document.createRange();
  if (from) range.setStart(from[0], from[1]); else range.setStartBefore(line.leaves[0]);
  range.setEndAfter(line.leaves.at(-1));
  const part = range.cloneContents();
  part.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
  const walker = document.createTreeWalker(part, NodeFilter.SHOW_TEXT);
  let lead = true;   // spaces typed before the channels would indent the line
  for (let n; (n = walker.nextNode());) {
    n.nodeValue = swapText(n.nodeValue);
    if (lead) { n.nodeValue = n.nodeValue.replace(/^[\s\u00a0]+/, ''); lead = !n.nodeValue; }
  }
  return part;
}
// where in the line's bits a character position falls
function fxPoint(line, at) {
  let seen = 0;
  for (const l of line.leaves) {
    if (l.nodeType !== 3) continue;
    const len = l.nodeValue.length;
    if (at <= seen + len) return [l, at - seen];
    seen += len;
  }
  return null;
}

function fixtureLists() {
  if (!cfg.fixtures) return;
  document.querySelectorAll('div.post[id^="p_"] .content').forEach(box => {
    if (box.dataset.kdsFixtures || box.closest('#qr_postform') || box.querySelector('blockquote')) return;
    box.dataset.kdsFixtures = 'no';
    // quick look first: a list has several kick-off times
    if ((box.textContent.match(/\d{1,2}[:.]\d{2}(?!\d)/g) || []).length < 3) return;
    const lines = fxLines(box);
    const items = [];
    let days = 0, games = 0;
    lines.forEach(line => {
      if (line.group) { items.push({ kind: 'group', title: line.group }); return; }
      if (line.groupEnd) { items.push({ kind: 'groupEnd' }); return; }
      const d = line.text.length < 50 && line.text.match(fxDayLine);
      if (d && fxDate(d)) { days++; items.push({ kind: 'day', line, date: fxDate(d), label: line.text }); return; }
      const m = line.raw.match(fxMatchLine);
      if (m && Number(m[3]) < 24 && Number(m[4]) < 60 && m[1].length < 40 && m[2].length < 40) {
        games++;
        // posters pad a highlighted name with hidden dots (".Celtic."): those go
        const team = t => tidy(t).replace(/^[\s.·:\-]+|[\s.·:\-]+$/g, '');
        items.push({ kind: 'match', line, home: team(m[1]), away: team(m[2]),
          time: m[3].padStart(2, '0') + ':' + m[4], h: Number(m[3]), min: Number(m[4]),
          rest: fxPoint(line, m.index + m[0].length) });
        return;
      }
      items.push({ kind: line.text.length < 45 && !/[.!?]$/.test(line.text) && line.text ? 'comp' : 'note', line });
    });
    if (!days || games < 3) return;
    // a heading is only a heading if games follow it ("Enjoy :lol:" at the end stays as written)
    items.forEach((it, i) => {
      if (it.kind !== 'comp') return;
      const next = items.slice(i + 1).find(x => !/^(note|group|groupEnd)$/.test(x.kind));
      if (!next || next.kind !== 'match' || it.line.leaves.some(x => x.tagName === 'IMG')) it.kind = 'note';
    });
    box.dataset.kdsFixtures = 'yes';
    buildFixtures(box, items);
  });
}

// the fixture list's and picks' own colours: tint, edge and live pill in each theme's colour
// (amber on Midnight, brown on Sepia, green elsewhere)
function fxTheme() {
  if (current === 'Midnight') return { tint: 'rgba(255,179,71,.12)', edge: '#ffb347', live: '#ffb347', liveText: '#1c1c1c' };
  if (current === 'Sepia') return { tint: 'rgba(138,75,8,.10)', edge: '#8a4b08', live: '#8a4b08', liveText: '#fff' };
  if (current === 'Black') return { tint: 'rgba(74,222,128,.12)', edge: '#4ade80', live: '#1f8f4e', liveText: '#fff' };
  return { tint: 'rgba(1,135,73,.09)', edge: '#018749', live: '#1f8f4e', liveText: '#fff' };
}
function buildFixtures(box, items) {
  const t = themes[current];
  const dark = current === 'Midnight' || current === 'Black';
  const old = oldLook();
  const classic = current === 'Classic';
  const pal = {
    bg: t ? t[1] : '#fff', text: t ? t[2] : '#1d2a22',
    accent: !t || old || current === 'Green & White' ? '#018749' : t[3],
    bar: old ? '#629d68' : current === 'Sepia' ? '#8a4b08' : current === 'Midnight' ? '#2a2a2a'
      : current === 'Black' ? '#132a1c' : '#018749',
    barText: current === 'Midnight' ? '#ffb347' : current === 'Black' ? '#4ade80' : '#fff',
    rule: dark ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.12)',
    celtic: fxTheme().tint,
    edge: fxTheme().edge
  };
  const round = classic ? '0' : '10px';
  const picksKey = threadId || 'p' + (box.closest('div.post').id || '');
  const allPicks = load('kdsPicks', {});
  const picked = new Set((allPicks[picksKey] || {}).k || []);
  const bets = Object.assign({}, (allPicks[picksKey] || {}).b);   // pick key -> bet code (coupon)
  const savePicks = () => {
    const all = load('kdsPicks', {});
    // the kick-off and names go with each pick, so the reminder on other pages can show them
    const games = {};
    matches.filter(g => picked.has(g.key)).forEach(g => games[g.key] = [+g.start, g.label, g.league, g.home, g.away]);
    Object.keys(bets).forEach(k => { if (!picked.has(k)) delete bets[k]; });
    if (picked.size) all[picksKey] = { k: [...picked], time: Date.now(), g: games, b: bets,
      url: location.pathname + location.search };
    else delete all[picksKey];
    // only the newest 5 lists are kept
    Object.keys(all).sort((a, b) => all[b].time - all[a].time).slice(5).forEach(k => delete all[k]);
    save('kdsPicks', all);
  };

  let timer;
  const host = document.createElement('kds-fixtures');
  host.style.display = 'block';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>${scaleFonts(`
    :host { all:initial; display:block; font-family:inherit; }
    * { box-sizing:border-box; -webkit-text-fill-color:currentColor; }
    .fx { color:${pal.text}; font-family:inherit; font-size:13px; line-height:1.35; margin:4px 0 8px; }
    button { font:inherit; color:inherit; background:none; border:0; padding:0; margin:0; cursor:pointer; text-align:left; }
    .tools { display:flex; justify-content:flex-end; margin:10px 0 6px; line-height:1.6; }
    .tools button { font-size:11px; color:${pal.accent}; text-decoration:underline; }
    .box { border:1px solid ${classic ? '#1e3a1e' : pal.rule}; border-radius:${round}; overflow:hidden;
      background:${pal.bg}; margin:0 0 8px; }
    .dh { display:flex; align-items:center; gap:8px; width:100%; padding:7px 10px; background:${pal.bar};
      color:${pal.barText}; font-weight:bold; font-size:14px; ${classic ? 'letter-spacing:1px;' : ''} }
    .dh .tag { font-size:10px; padding:1px 7px; border-radius:${classic ? '0' : '9px'}; background:${pal.barText};
      color:${pal.bar}; letter-spacing:.5px; text-transform:uppercase; }
    .dh .cnt { margin-left:auto; font-weight:normal; font-size:11px; opacity:.9; }
    .dh .ar { font-size:11px; width:12px; text-align:center; }
    .shut > .db, .shut > .gb { display:none; }
    .gh { display:flex; align-items:center; gap:4px; width:100%; padding:7px 10px; font-size:12px; font-weight:bold;
      color:${pal.accent}; border-bottom:1px solid ${pal.rule}; background:${pal.celtic}; }
    .gh .cnt { margin-left:auto; font-weight:normal; font-size:11px; color:${pal.text}; opacity:.8; }
    .gh .ar { width:12px; }
    .gb { border-bottom:1px solid ${pal.rule}; }
    .grp:last-child .gb, .grp:last-child.shut .gh { border-bottom:0; }
    .comp { padding:6px 10px 3px; font-size:11px; font-weight:bold; text-transform:uppercase; letter-spacing:.6px;
      color:${pal.accent}; border-bottom:1px solid ${pal.rule}; ${classic ? 'background:#aed9a7; color:#003000;' : ''} }
    .m { display:grid; grid-template-columns:26px 1fr auto 18px; gap:0 6px; align-items:center; padding:6px 6px 6px 4px;
      border-bottom:1px solid ${pal.rule}; }
    /* the ▾ on each game: scorers, red cards, half-time, competition and the BBC's match page */
    .dd { width:18px; height:26px; display:flex; align-items:center; justify-content:center; font-size:11px; opacity:.7; }
    .dd.on { opacity:1; transform:rotate(180deg); }
    ${detailsCss(pal.accent, classic ? '0' : '6px')}
    .more { grid-column:1 / -1; margin:6px 0 2px 30px; }
    .m:last-child, .note:last-child { border-bottom:0; }
    .m.celtic { background:${pal.celtic}; box-shadow:inset 3px 0 0 ${pal.edge}; }
    .m.celtic .teams { font-weight:bold; }
    .m.done .teams, .m.done .ko b { opacity:.55; }
    /* a finished game's winner a little darker than the loser (draws as they are) */
    .m.done .teams:has(.win) { opacity:1; }
    .m.done .teams .win { opacity:.85; }
    .m.done .teams .lose, .m.done .teams .vs { opacity:.5; }
    .teams { font-size:13px; }
    .tv { margin-top:3px; font-size:11px; line-height:1.7; }
    .tv:empty { display:none; }
    .tv img { max-height:18px; vertical-align:middle; }
    .ko { text-align:right; white-space:nowrap; }
    .ko b { display:block; font-size:14px; }
    .ko .uk { display:block; font-size:11px; opacity:.65; }
    .st { display:block; font-size:10px; margin-top:2px; opacity:.8; }
    a.st { color:inherit; text-decoration:underline; text-underline-offset:2px; cursor:pointer; padding:2px 0; }
    a.st.live { text-decoration:none; }
    .st.live { opacity:1; display:inline-block; background:${fxTheme().live}; color:${fxTheme().liveText}; font-weight:bold;
      padding:1px 6px; border-radius:${classic ? '0' : '8px'}; }
    .star { width:26px; height:26px; display:flex; align-items:center; justify-content:center; }
    .star svg { width:16px; height:16px; fill:none; stroke:${pal.text}; stroke-width:1.6; opacity:.6; }
    .star.on svg { fill:${pal.accent}; stroke:${pal.accent}; opacity:1; }
    .note { padding:5px 10px; font-size:12px; border-bottom:1px solid ${pal.rule}; }
    .intro { padding:0 2px 6px; font-size:12px; }
    .picks.shut > :not(.dh):not(.cp) { display:none; }
    .pk { padding:6px 10px; border-bottom:1px solid ${pal.rule}; }
    .pk:last-child { border-bottom:0; }
    .pkgo { display:grid; grid-template-columns:1fr auto; gap:6px; width:100%; }
    .bt { display:flex; align-items:center; flex-wrap:wrap; gap:4px 6px; margin-top:4px; font-size:11px; }
    .bt .and { font-weight:bold; opacity:.7; }
    .bt .more { width:22px; height:22px; text-align:center; font-weight:bold; font-size:14px; line-height:20px;
      border:1px solid ${pal.rule}; border-radius:${classic ? '0' : '6px'}; color:${pal.accent}; }
    .bt select { font:inherit; font-size:11px; color:${pal.text}; background:${pal.bg}; border:1px solid ${pal.rule};
      border-radius:${classic ? '0' : '6px'}; padding:2px 4px; max-width:65%; }
    .bt .bm { font-weight:bold; }
    .cp { display:flex; gap:8px; align-items:center; padding:7px 10px; font-size:12px; background:${pal.celtic};
      border-bottom:1px solid ${pal.rule}; }
    .cp .acca { margin-left:auto; font-weight:bold; white-space:nowrap; }
    .cp[hidden] { display:none; }
    .pk .when { text-align:right; font-size:11px; white-space:nowrap; }
    .pk .when .st { display:inline-block; margin-left:4px; }
    .hit { animation:hit 1.6s; }
    @keyframes hit { from { background:${pal.celtic}; outline:2px solid ${pal.accent}; } to { outline:2px solid transparent; } }
    .raw .list { display:none; }
  `)}</style>
  <div class="fx"><div class="tools"><button type="button" class="flip">Show as posted</button></div><div class="list"></div></div>`;
  const q = s => root.querySelector(s);
  const list = q('.list');
  const make = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const starSvg = '<svg viewBox="0 0 24 24"><path d="M12 2.8l2.8 5.8 6.4.9-4.6 4.5 1.1 6.3L12 17.3l-5.7 3 1.1-6.3-4.6-4.5 6.4-.9z"/></svg>';

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const picksBox = make('div', 'box picks');
  picksBox.hidden = true;
  list.append(picksBox);
  const matches = [];
  let day = null, body = list, group = null, comp = '';
  const intro = make('div', 'intro');
  items.forEach(it => {
    if (it.kind === 'group') {
      if (!day) return;
      const box = make('div', 'grp');
      const head = make('button', 'gh');
      head.type = 'button';
      head.append(make('span', 'ar', '▸'), make('span', '', ' ' + swapText(it.title)), make('span', 'cnt'));
      const inner = make('div', 'gb');
      box.append(head, inner);
      day.body.append(box);
      group = { box, head, inner, fold: shut => { box.classList.toggle('shut', shut);
        head.querySelector('.ar').textContent = shut ? '▸' : '▾'; } };
      group.fold(true);   // folded, as the poster had it
      const g = group;
      head.addEventListener('click', () => {
        g.fold(!box.classList.contains('shut'));
        if (!box.classList.contains('shut')) setTimeout(() => espnScores(true), 0);
      });
      body = inner;
      return;
    }
    if (it.kind === 'groupEnd') { if (day) body = day.body; group = null; return; }
    if (it.kind === 'day') {
      group = null;
      const sec = make('section', 'box');
      const head = make('button', 'dh');
      head.type = 'button';
      const diff = Math.round((it.date - today) / 864e5);
      head.append(make('span', 'dn', swapText(it.label)));
      if (diff === 0) head.append(make('span', 'tag', 'Today'));
      if (diff === 1) head.append(make('span', 'tag', 'Tomorrow'));
      const cnt = make('span', 'cnt');
      head.append(cnt, make('span', 'ar'));
      body = make('div', 'db');
      sec.append(head, body);
      list.append(sec);
      day = { sec, head, cnt, body, date: it.date, games: 0 };
      const fold = shut => { sec.classList.toggle('shut', shut); head.querySelector('.ar').textContent = shut ? '▸' : '▾'; };
      fold(diff < 0);
      head.addEventListener('click', () => {
        fold(!sec.classList.contains('shut'));
        if (!sec.classList.contains('shut')) setTimeout(() => espnScores(true), 0);
      });
      day.fold = fold;
      return;
    }
    if (!day) {   // writing before the first day stays at the top as it was
      if (intro.childNodes.length) intro.append(document.createElement('br'));
      intro.append(fxCopy(it.line));
      return;
    }
    if (it.kind === 'comp') { comp = it.line.text; body.append(make('div', 'comp', swapText(it.line.text))); return; }
    if (it.kind === 'note') { const n = make('div', 'note'); n.append(fxCopy(it.line)); body.append(n); return; }
    day.games++;
    const row = make('div', 'm');
    const key = day.head.querySelector('.dn').textContent + '|' + it.home + ' v ' + it.away;
    if (/\bceltic\b/i.test(it.home + ' ' + it.away)) row.classList.add('celtic');
    const star = make('button', 'star');
    star.type = 'button';
    star.innerHTML = starSvg;
    star.setAttribute('aria-label', 'Add to my picks');
    const mid = make('div', 'mt');
    const teamsLine = make('div', 'teams');
    teamsLine.append(...teamNodes(it.home), ' v ', ...teamNodes(it.away));
    mid.append(teamsLine);
    const tv = make('div', 'tv');
    if (it.rest) tv.append(fxCopy(it.line, it.rest));
    if (!tv.textContent.trim() && !tv.querySelector('img')) tv.textContent = '';
    mid.append(tv);
    const ko = make('div', 'ko');
    // the status is a Google search: the fixture before kick-off, the score while it's on, highlights after
    const look = make('a', 'st');
    look.target = '_blank';
    look.rel = 'noopener';
    // the posters write UK times: read as UK time wherever the phone is, shown in the zone picked in Settings
    const start = new Date(ukMs(day.date, it.h, it.min));
    const shown = koTimes(+start, it.time);
    ko.append(make('b', '', shown[0]));
    if (shown[1]) ko.append(make('span', 'uk', shown[1]));
    ko.append(look);
    const dd = make('button', 'dd', '▾');
    dd.type = 'button';
    dd.setAttribute('aria-label', 'Scorers and details');
    const more = make('div', 'more');
    more.hidden = true;
    row.append(star, mid, ko, dd, more);
    body.append(row);
    const game = { row, star, key, start, day, group, label: swapText(it.home) + ' v ' + swapText(it.away), time: it.time,
      teams: it.home + ' v ' + it.away,   // real names for the searches, not swapped
      home: it.home, away: it.away, league: espnLeague(comp) };
    matches.push(game);
    game.more = more;
    game.dd = dd;
    dd.addEventListener('click', e => {
      e.preventDefault();
      e.stopPropagation();
      game.moreOpen = more.hidden;
      more.hidden = !game.moreOpen;
      dd.classList.toggle('on', game.moreOpen);
      if (game.moreOpen) openMore(game);
    });
    const show = () => { star.classList.toggle('on', picked.has(key)); };
    show();
    star.addEventListener('click', e => {
      e.preventDefault();
      if (picked.has(key)) { picked.delete(key); delete bets[key]; } else picked.add(key);
      show(); savePicks(); drawPicks(); tick();
    });
  });
  if (intro.childNodes.length) list.prepend(intro);
  list.querySelectorAll('.grp').forEach(grp => {
    const n = grp.querySelectorAll('.m').length;
    grp.querySelector('.gh .cnt').textContent = n + (n === 1 ? ' game' : ' games');
  });
  // a group holding a game I've starred or a Celtic game starts open
  matches.forEach(g => { if (g.group && (picked.has(g.key) || g.row.classList.contains('celtic'))) g.group.fold(false); });
  list.querySelectorAll('section.box').forEach(sec => {
    const n = sec.querySelectorAll('.m').length;
    sec.querySelector('.dh .cnt').textContent = n + (n === 1 ? ' game' : ' games');
  });

  const status = g => fxStatus(g.start);
  const jump = g => {
    g.day.fold(false);
    if (g.group) g.group.fold(false);
    g.row.scrollIntoView({ block: 'center', behavior: 'smooth' });
    g.row.classList.remove('hit'); void g.row.offsetWidth; g.row.classList.add('hit');
    // with its scorers and details open
    if (g.more && g.more.hidden) g.dd.click();
  };
  function drawPicks() {
    const mine = matches.filter(g => picked.has(g.key));
    picksBox.hidden = !mine.length;
    picksBox.textContent = '';
    if (!mine.length) return;
    const head = make('button', 'dh', 'My picks');
    head.type = 'button';
    head.append(make('span', 'cnt', mine.length + (mine.length === 1 ? ' game' : ' games')), make('span', 'ar'));
    picksBox.append(head);
    // folds like the days, and stays as I left it
    const fold = shut => { picksBox.classList.toggle('shut', shut); head.querySelector('.ar').textContent = shut ? '▸' : '▾'; };
    fold(pickFold('list'));
    head.addEventListener('click', () => fold(pickFold('list', !picksBox.classList.contains('shut'))));
    // the coupon: how the bets stand (filled in by showStatus)
    coupon = make('div', 'cp');
    coupon.append(make('span', 'ln'), make('span', 'acca'));
    picksBox.append(coupon);
    mine.forEach(g => {
      const pk = make('div', 'pk');
      const b = make('button', 'pkgo');
      b.type = 'button';
      g.pickTeams = make('span', 'teams');
      g.pickTeams.append(...teamNodes(g.home), ' v ', ...teamNodes(g.away));
      b.append(g.pickTeams);
      const shown = koTimes(+g.start, g.time);
      // the posted day, unless the time there already says its own (another day there)
      const postedDay = /^[A-Z][a-z]{2} /.test(shown[0]) ? '' : g.day.head.querySelector('.dn').textContent.replace(/\s.*$/, '') + ' ';
      const when = make('span', 'when', postedDay + shown[0] +
        (shown[1] ? ' ' + shown[1] : ''));
      when.append(make('span', 'st'));
      b.append(when);
      b.addEventListener('click', () => jump(g));
      g.pick = when.querySelector('.st');
      // my bets on this game: one chooser each, + adds another (all of them must come in)
      const bt = make('div', 'bt');
      g.betMark = make('span', 'bm');
      const home = swapText(g.home), away = swapText(g.away);
      const drawBets = () => {
        bt.textContent = '';
        bt.append(make('span', '', 'Bet:'));
        const mine = betList(bets[g.key]);
        const keep = () => {
          const codes = [...bt.querySelectorAll('select')].map(x => x.value).filter(Boolean);
          const unique = [...new Set(codes)];
          if (unique.length) bets[g.key] = unique.length === 1 ? unique[0] : unique; else delete bets[g.key];
          savePicks();
          drawBets();
          showStatus();
        };
        (mine.length ? mine : ['']).forEach((code, i) => {
          if (i) bt.append(make('span', 'and', '+'));
          const pickBet = make('select');
          pickBet.setAttribute('aria-label', i ? 'Another bet' : 'My bet');
          [['', i ? 'Remove' : 'No bet'], ...betCodes.map(c => [c, betLong(c, home, away)])].forEach(([v, w]) => {
            const o = make('option', '', w);
            o.value = v;
            pickBet.append(o);
          });
          pickBet.value = code;
          pickBet.addEventListener('change', keep);
          bt.append(pickBet);
        });
        if (mine.length && mine.length < betCodes.length) {
          const more = make('button', 'more', '+');
          more.type = 'button';
          more.title = 'Add another bet on this game';
          more.setAttribute('aria-label', 'Add another bet');
          more.addEventListener('click', () => {
            const free = betCodes.find(c => !mine.includes(c));
            bets[g.key] = [...mine, free];
            savePicks();
            drawBets();
            showStatus();
          });
          bt.append(more);
        }
        bt.append(g.betMark);
      };
      drawBets();
      pk.append(b, bt);
      picksBox.append(pk);
    });
  }
  let coupon = null;
  // real scores for games that have started (open days and picks only), every minute while any is on
  let asking = false, asked = 0;
  async function espnScores(force) {
    if (asking || (!force && Date.now() - asked < 55e3) || document.hidden) return;
    asking = true;
    asked = Date.now();
    try {
      const now = Date.now();
      const want = matches.filter(g => g.start <= now + 5 * 6e4 && g.start > now - 3 * 864e5 &&
          (picked.has(g.key) || !g.row.closest('.shut')) && !(g.live && g.live[1] === 'done'));
      // the BBC first (one list a day, every league); ESPN for whatever it hasn't got
      const ask = async (games, dates, day) => {
        const jobs = {};
        games.forEach(g => dates(g).forEach(d => (jobs[d] = jobs[d] || []).push(g)));
        const missing = new Set(games);
        await Promise.all(Object.entries(jobs).map(async ([job, list]) => {
          const events = await day(job);
          list.forEach(g => {
            const found = espnFindGame(events, g.home, g.away, +g.start);
            if (!found) return;
            missing.delete(g);
            g.found = found;
            if (g.moreOpen) drawMore(g);
            const words = espnWords(found);
            if (words) g.live = words;
          });
        }));
        return [...missing];
      };
      const left = await ask(want, g => [ymdOf(new Date(g.start))], ymd => bbcDay(ymd));
      await ask(left, g => espnDates(g.start).map(d => g.league + '|' + d), job => espnDay(...job.split('|')));
    } finally {
      asking = false;
    }
    showStatus();
  }
  // the ▾ details: looked up straight away if the game hasn't been found yet (any day, before kick-off too)
  async function openMore(g) {
    drawMore(g);
    if (g.found && (g.found.ev.state === 'post' || g.looked && Date.now() - g.looked < 55e3)) return;
    g.looked = Date.now();
    const found = await findScore(g.home, g.away, +g.start, [ymdOf(new Date(g.start))], []) ||
      (g.league ? await findScore(g.home, g.away, +g.start, espnDates(+g.start), [g.league]) : null);
    if (found) {
      g.found = found;
      const words = espnWords(found);
      if (words) g.live = words;
      showStatus();
    }
    g.lookedDone = true;
    drawMore(g);
  }
  function drawMore(g) {
    if (!g.more || g.more.hidden) return;
    gameDetails(g.more, g.found, g.lookedDone);
  }
  function tick() {
    if (timer && !host.isConnected) return clearInterval(timer);
    showStatus();
    espnScores();
  }
  function showStatus() {
    matches.forEach(g => {
      const [words, kind, hs, as] = g.live || status(g);
      if (hs != null && hs !== '') {
        const side = (nodes, mine, theirs) => {
          const e = make('span', kind === 'done' && mine !== theirs ? (+mine > +theirs ? 'win' : 'lose') : '');
          e.append(...nodes);
          return e;
        };
        const line = g.row.querySelector('.teams');
        line.textContent = '';
        line.append(side([...teamNodes(g.home), ' ' + hs], hs, as), make('span', 'vs', ' v '),
          side([as + ' ', ...teamNodes(g.away)], as, hs));
        if (g.pickTeams) {
          g.pickTeams.textContent = '';
          g.pickTeams.append(...teamNodes(g.home), ' ' + hs + ' v ' + as + ' ', ...teamNodes(g.away));
        }
      }
      const st = g.row.querySelector('.st');
      st.textContent = words + ' ›';
      st.className = 'st' + (kind === 'live' ? ' live' : '');
      const date = g.start.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
      const words2 = kind === 'live' ? g.teams + ' score' : kind === 'done' ? g.teams + ' highlights ' + date : g.teams + ' ' + date;
      st.href = 'https://www.google.com/search?q=' + encodeURIComponent(words2);
      st.title = kind === 'live' ? 'Check the score' : kind === 'done' ? 'Find highlights' : 'Fixture on Google';
      g.row.classList.toggle('done', kind === 'done');
      if (g.pick && g.pick.isConnected) { g.pick.textContent = words; g.pick.className = 'st' + (kind === 'live' ? ' live' : ''); }
    });
    // how each bet stands, and the coupon line
    const states = [];
    matches.filter(g => picked.has(g.key)).forEach(g => {
      const state = betsState(bets[g.key], g.live);
      if (betList(bets[g.key]).length) states.push(state);
      if (!g.betMark) return;
      g.betMark.textContent = betList(bets[g.key]).length ? betMark(state) + (state ? ' ' + state[0].toUpperCase() + state.slice(1) : '') : '';
      g.betMark.style.color = betColour(state, dark);
    });
    if (coupon) {
      const [line, acca] = couponLine(states);
      coupon.hidden = !states.length;
      const ln = coupon.querySelector('.ln');
      ln.textContent = '';
      ln.append(make('b', '', 'Coupon: '), line);
      const a = coupon.querySelector('.acca');
      a.textContent = acca;
      a.style.color = betColour(/won/.test(acca) ? 'won' : /lost|losing/.test(acca) ? 'lost' : '', dark);
    }
  }
  drawPicks();
  tick();
  timer = setInterval(tick, 30000);
  if (picked.size) savePicks();   // picks starred before 1.69 get their kick-off times saved

  // "Show as posted" / "Show as fixture list"
  const flip = q('.flip');
  flip.addEventListener('click', () => {
    const raw = !q('.fx').classList.contains('raw');
    q('.fx').classList.toggle('raw', raw);
    flip.textContent = raw ? 'Show as fixture list' : 'Show as posted';
    if (raw) box.style.removeProperty('display'); else set(box, { display: 'none' });
  });
  set(box, { display: 'none' });
  box.before(host);
  if (location.hash === '#kdsPicks') setTimeout(() => host.scrollIntoView({ block: 'start' }), 900);
}

// a game's ▾ details (fixture lists and the picks reminder): competition, HT score, minute, scorers and
// red cards under their team (home left, away right) and the BBC's match page
function gameDetails(box, found, looked) {
  const make = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  box.textContent = '';
  if (!found) {
    box.append(make('div', 'none', looked ? 'No details found for this game.' : 'Looking it up…'));
    return;
  }
  const { ev, h, a } = found;
  const head = [];
  if (ev.comp) head.push(ev.comp);
  if (ev.half) head.push('HT ' + ev.half[h] + '-' + ev.half[a]);
  if (ev.state === 'in' && ev.clock && !/^HT$/i.test(ev.clock)) head.push(ev.clock);
  if (head.length) box.append(make('div', 'mh', head.join(' · ')));
  // own goals are listed under the team they count for
  const lines = [[], []];
  const sideOf = id => id === ev.teams[h].id ? 0 : id === ev.teams[a].id ? 1 : -1;
  const surname = who => (who || '').replace(/^\p{L}\.\s+/u, '');
  (ev.goals || []).forEach(x => {
    const i = sideOf(x.team);
    if (i >= 0) lines[i].push('⚽ ' + surname(x.who) + ' ' + x.min + (x.pen ? ' (pen)' : x.og ? ' (og)' : ''));
  });
  (ev.cards || []).forEach(x => {
    const i = sideOf(x.team);
    if (i >= 0) lines[i].push('🟥 ' + surname(x.who) + ' ' + x.min + (x.two ? ' (2 yellows)' : ''));
  });
  if (lines[0].length || lines[1].length) {
    const gl = make('div', 'gl');
    lines.forEach((list, i) => {
      const c = make('div', i ? 'r' : 'l');
      list.forEach(t => c.append(make('div', '', t)));
      gl.append(c);
    });
    box.append(gl);
  } else {
    box.append(make('div', 'none', ev.state === 'pre' ? 'Not kicked off yet.' :
      /postpon|cancel|abandon/i.test(ev.detail) ? ev.detail : 'No goals yet.'));
  }
  if (ev.link) {
    const l = make('a', 'bbc', 'Match page on BBC Sport ›');
    l.href = ev.link;
    l.target = '_blank';
    l.rel = 'noopener';
    box.append(l);
  }
}
// the details' look, for a shadow DOM (edge and tint in the theme's colours)
const detailsCss = (accent, round) => `
    .more { padding:6px 8px; font-size:12px; line-height:1.5; border-left:2px solid ${fxTheme().edge};
      background:${fxTheme().tint}; border-radius:${round}; }
    .more[hidden] { display:none; }
    .more .mh { font-size:11px; opacity:.8; margin-bottom:3px; }
    .more .gl { display:grid; grid-template-columns:1fr 1fr; gap:0 10px; }
    .more .gl .r { text-align:right; }
    .more .none { opacity:.7; }
    .more a.bbc { color:${accent}; display:inline-block; margin-top:4px; font-size:11px; text-decoration:underline; }`;

// a UK wall-clock time (the day's date, hours, minutes) as a moment, British Summer Time included
function ukMs(date, h, min) {
  const want = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), h, min);
  const offset = ms => {
    try {
      const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hourCycle: 'h23',
        year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })
        .formatToParts(ms).map(x => [x.type, x.value]));
      return Date.UTC(+p.year, p.month - 1, +p.day, +p.hour, +p.minute) - ms;
    } catch (e) { return -new Date(ms).getTimezoneOffset() * 6e4; }
  };
  let ms = want - offset(want);
  ms = want - offset(ms);   // once more, for the hours around the clocks changing
  return ms;
}

// a kick-off in the zone picked in Settings: [shown time, "(20:00 UK)" or ''];
// the weekday is added when the game falls on another day there
function koTimes(ms, ukText) {
  const zone = cfg.koZone || 'uk';
  if (zone === 'uk') return [ukText, ''];
  const opts = z => Object.assign({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }, z === 'local' ? {} : { timeZone: z });
  let there, thereDay, ukDay;
  try {
    there = new Intl.DateTimeFormat('en-GB', opts(zone)).format(ms);
    const day = z => new Intl.DateTimeFormat('en-GB', Object.assign({ weekday: 'short' }, z ? { timeZone: z } : {})).format(ms);
    thereDay = day(zone === 'local' ? '' : zone);
    ukDay = day('Europe/London');
  } catch (e) { return [ukText, '']; }
  if (there === ukText && thereDay === ukDay) return [ukText, ''];
  return [(thereDay !== ukDay ? thereDay + ' ' : '') + there, cfg.koHideUk ? '' : '(' + ukText + ' UK)'];
}

// "in 2h 9m" / "Live now" / "Finished" for a kick-off time
function fxStatus(start) {
  const mins = Math.round((start - Date.now()) / 6e4);
  if (mins > 0) {
    if (mins < 60) return ['in ' + mins + 'm', ''];
    if (mins < 24 * 60) return ['in ' + Math.floor(mins / 60) + 'h ' + (mins % 60) + 'm', ''];
    return ['in ' + Math.round(mins / 1440) + 'd', ''];
  }
  if (mins > -115) return ['Live now', 'live'];
  return ['Finished', 'done'];
}

// ---------- Coupon: a bet on each starred game ----------
// H home win, D draw, A away win, O over 2.5 goals, U under 2.5, B both teams score, N not both
const betCodes = ['H', 'D', 'A', 'O', 'U', 'B', 'N'];
const betLong = (code, home, away) => ({ H: home + ' to win', D: 'Draw', A: away + ' to win', O: 'Over 2.5 goals',
  U: 'Under 2.5 goals', B: 'Both teams score', N: 'Not both to score' })[code] || '';
const betShort = (code, home, away) => ({ H: home, D: 'Draw', A: away, O: 'Over 2.5', U: 'Under 2.5',
  B: 'Both score', N: 'Not both' })[code] || '';
// how a bet stands from [words, kind, homeGoals, awayGoals]: 'won' / 'lost' (settled), 'winning' /
// 'losing' (still being played), 'void' (postponed), '' (not started or no score yet)
function betState(code, words) {
  if (!code || !words) return '';
  const [, kind, hs, as] = words;
  if (hs == null || hs === '') return kind === 'done' && /postpon|cancel|abandon|void/i.test(words[0]) ? 'void' : '';
  const h = +hs, a = +as, done = kind === 'done', both = h > 0 && a > 0, total = h + a;
  const now = ok => done ? (ok ? 'won' : 'lost') : (ok ? 'winning' : 'losing');
  if (code === 'H') return now(h > a);
  if (code === 'D') return now(h === a);
  if (code === 'A') return now(a > h);
  // goals can settle these before the end
  if (code === 'O') return total > 2 ? 'won' : now(false);
  if (code === 'U') return total > 2 ? 'lost' : now(true);
  if (code === 'B') return both ? 'won' : now(false);
  if (code === 'N') return both ? 'lost' : now(true);
  return '';
}
// a game's bets: one code, or several (all must come in)
const betList = v => Array.isArray(v) ? v.filter(Boolean) : v ? [v] : [];
function betsState(v, words) {
  const states = betList(v).map(c => betState(c, words));
  if (!states.length) return '';
  if (states.includes('lost')) return 'lost';
  if (states.includes('void')) return 'void';
  if (states.every(x => x === 'won')) return 'won';
  if (states.includes('')) return '';
  return states.includes('losing') ? 'losing' : 'winning';
}
const betsShort = (v, home, away) => betList(v).map(c => betShort(c, home, away)).join(' + ');
// whether My picks (in the fixture list) and the reminder strip are folded: kept until opened again
const pickFold = (which, shut) => {
  const all = load('kdsPickFold', {});
  if (shut === undefined) return !!all[which];
  all[which] = shut;
  save('kdsPickFold', all);
  return shut;
};
const betMark = s => ({ won: '✓', winning: '✓', lost: '✗', losing: '✗', void: '–' })[s] || '';
// "2 won · 1 winning · 3 to play" and, with 2 or more bets, how the accumulator stands
function couponLine(states) {
  if (!states.length) return ['', ''];
  const n = k => states.filter(s => s === k).length;
  const parts = [['won', 'won'], ['winning', 'winning'], ['losing', 'losing'], ['lost', 'lost'], ['void', 'void'], ['', 'to play']]
    .filter(([k]) => n(k)).map(([k, w]) => n(k) + ' ' + w);
  if (states.length < 2) return [parts.join(' · '), ''];
  const acca = n('lost') ? 'Acca lost' : states.every(s => s === 'won' || s === 'void') ? 'Acca won!'
    : n('losing') ? 'Acca losing' : n('') === states.length ? 'Acca to play' : 'Acca alive';
  return [parts.join(' · '), acca];
}
const betColour = (s, dark) => /won|winning/.test(s) ? (dark ? '#4ade80' : '#1f8f4e')
  : /lost|losing/.test(s) ? (dark ? '#f87171' : '#c0392b') : 'inherit';

// ---------- Picks reminder ----------
// on any page, a strip at the top for starred games starting within the hour or on now (games with a
// bet stay until 150 min after kick-off, so the result is seen), with the live score and how each bet
// stands; a coupon line per list with bets. Tap it to go to the fixture list, × to hide that game's note
let pickTest = 0;   // time a Settings test note ends
const noteScores = {};   // pick key -> [words, kind, hs, as] from the BBC / ESPN
const noteFound = {};    // pick key -> the game found (for the ▾ details)
const noteOpen = new Set();   // picks whose ▾ details are open (kept while the note redraws)
let noteAsked = 0, noteBusy = false;
async function noteFetch(games) {
  if (noteBusy || Date.now() - noteAsked < 50e3 || document.hidden) return;
  const now = Date.now();
  const want = games.filter(p => p.home && p.start <= now && p.start > now - 3 * 864e5 &&
    !(noteScores[p.key] && noteScores[p.key][1] === 'done'));
  if (!want.length) return;
  noteBusy = true;
  noteAsked = now;
  try {
    await Promise.all(want.map(async p => {
      const found = await findScore(p.home, p.away, p.start, espnDates(p.start),
        p.league && p.league !== 'all' ? [p.league] : []);
      const words = found && espnWords(found);
      if (words) noteScores[p.key] = words;
      if (found) noteFound[p.key] = found;
    }));
  } catch (e) { /* no connection: next time */ }
  noteBusy = false;
  picksReminder();
}
function picksReminder(test) {
  if (!cfg.fixtures && !test) return;
  let host = document.querySelector('kds-picknote');
  if (!test && Date.now() < pickTest) return;   // leave the test note up
  const gone = JSON.parse(sessionStorage.getItem('kdsPickGone') || '[]');
  const lists = [];   // [{ url, games: [all with bets or in view], shown: [in view] }]
  const everyGame = [];
  if (test) {
    // pretend games: one kicking off in 20 minutes, one on now with a bet that is winning, one won
    pickTest = Date.now() + 15000;
    setTimeout(() => { pickTest = 0; picksReminder(); }, 15100);
    const url = location.pathname + location.search;
    const games = [
      { key: 'test1', start: Date.now() + 20 * 6e4 - 2e4, label: 'Celtic v Hearts', home: 'Celtic', away: 'Hearts', bet: 'H' },
      { key: 'test2', start: Date.now() - 67 * 6e4, label: 'Hull v Tottenham', home: 'Hull', away: 'Tottenham', bet: 'B',
        words: ["67'", 'live', '1', '0'] },
      { key: 'test3', start: Date.now() - 100 * 6e4, label: 'Alloa v Ross County', home: 'Alloa', away: 'Ross County', bet: 'O',
        words: ['FT', 'done', '2', '4'] }];
    // pretend details for the ▾
    const fake = (comp, half, state, clock, goals, cards) => ({ h: 0, a: 1, ev: { comp, half, state, clock, detail: clock,
      teams: [{ id: 'h' }, { id: 'a' }], goals: goals.map(([team, who, min, pen]) => ({ team, who, min, pen })),
      cards: cards || [], link: 'https://www.bbc.co.uk/sport/football/scores-fixtures' } });
    games[0].found = fake('Scottish Premiership', null, 'pre', '', []);
    games[1].found = fake('Championship', [1, 0], 'in', "67'", [['h', 'O. McBurnie', "23'"]],
      [{ team: 'a', who: 'C. Romero', min: "55'", two: true }]);
    games[2].found = fake('Scottish League One', [1, 2], 'post', 'FT', [['h', 'Alloa scorer', "12'"],
      ['a', 'J. White', "30'"], ['a', 'K. Dhanda', "44'", true], ['h', 'Alloa scorer', "60'"], ['a', 'J. White', "71'"],
      ['a', 'N. Samuel', "88'"]]);
    lists.push({ url, games, shown: games });
  } else Object.entries(load('kdsPicks', {})).forEach(([thread, list]) => {
    if (thread === threadId || !list.url) return;   // the list itself is on this page
    const bets = list.b || {};
    const games = Object.entries(list.g || {}).map(([key, [start, label, league, home, away]]) => {
      const [h, a] = home ? [home, away] : (label || '').split(' v ');
      return { key, start, label, league, home: h, away: a, bet: bets[key] };
    });
    games.forEach(p => { p.words = noteScores[p.key]; });
    const shown = games.filter(p => {
      const mins = (p.start - Date.now()) / 6e4;
      return mins <= 60 && mins > -(p.bet ? 150 : 115) && !gone.includes(p.key);
    }).sort((a, b) => a.start - b.start);
    everyGame.push(...games.filter(p => p.bet || shown.includes(p)));
    if (shown.length) lists.push({ url: list.url, games: games.filter(p => p.bet), shown });
  });
  if (!test) noteFetch(everyGame);
  if (!lists.length) { if (host) host.remove(); return; }
  if (test && host) host.remove(), host = null;
  if (!host) {
    host = document.createElement('kds-picknote');
    host.style.display = 'block';
    host.attachShadow({ mode: 'open' });
    const spot = document.querySelector('#page-body') || document.body;
    spot.prepend(host);
  }
  const t = themes[current];
  const classic = current === 'Classic';
  const dark = current === 'Midnight' || current === 'Black';
  const bg = t ? t[1] : '#fff', text = t ? t[2] : '#1d2a22';
  const accent = !t || oldLook() || current === 'Green & White' ? '#018749' : t[3];
  const rule = dark ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.1)';
  const root = host.shadowRoot;
  root.innerHTML = `<style>${scaleFonts(`
    * { box-sizing:border-box; -webkit-text-fill-color:currentColor; }
    .note { margin:8px 0; border:1px solid ${classic ? '#1e3a1e' : accent}; border-left:4px solid ${accent};
      border-radius:${classic ? '0' : '10px'}; background:${bg}; color:${text}; font-size:13px; overflow:hidden;
      ${classic ? 'font-family:Verdana, sans-serif;' : ''} }
    .row { display:flex; align-items:center; gap:8px; padding:7px 4px 7px 10px; }
    .row + .row, .cp + .row, .row + .cp { border-top:1px solid ${rule}; }
    a { flex:1; display:flex; align-items:center; gap:8px; color:inherit; text-decoration:none; min-width:0; }
    .mid { flex:1; min-width:0; }
    .who { display:block; font-weight:bold; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .bet { display:block; font-size:11px; margin-top:1px; }
    .st { margin-left:auto; white-space:nowrap; font-size:11px; }
    .st.live { background:${fxTheme().live}; color:${fxTheme().liveText}; font-weight:bold; padding:1px 6px; border-radius:${classic ? '0' : '8px'}; }
    .cp { display:flex; gap:8px; align-items:center; padding:6px 10px; font-size:12px;
      background:${fxTheme().tint}; }
    .cp .acca { margin-left:auto; font-weight:bold; white-space:nowrap; }
    .nh { display:flex !important; align-items:center; gap:8px; width:100%; padding:6px 10px !important; opacity:1 !important;
      font-size:13px !important; font-weight:bold; text-align:left; }
    .nh .cnt { margin-left:auto; font-weight:normal; font-size:11px; opacity:.8; }
    .nh .ar { width:12px; font-size:11px; text-align:center; }
    .nb { border-top:1px solid ${rule}; }
    ${detailsCss(accent, classic ? '0' : '6px')}
    .more { margin:0 10px 8px 30px; }
    button.dd { font-size:11px; padding:4px 4px; }
    button.dd.on { opacity:1; transform:rotate(180deg); }
    .shut .nb { display:none; }
    button { font:inherit; font-size:15px; line-height:1; color:inherit; background:none; border:0; padding:4px 8px; opacity:.6; cursor:pointer; }
  `)}</style><div class="note"></div>`;
  const note = root.querySelector('.note');
  const make = (tag, cls, words) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (words != null) e.textContent = words;
    return e;
  };
  // a header that folds the strip; it stays folded on every page until opened again
  const head = make('button', 'nh');
  head.type = 'button';
  const count = lists.reduce((n, l) => n + l.shown.length, 0);
  head.append(make('span', '', '⭐ My picks'), make('span', 'cnt', count + (count === 1 ? ' game' : ' games')), make('span', 'ar'));
  const box = make('div', 'nb');
  note.append(head, box);
  const fold = shut => { note.classList.toggle('shut', shut); head.querySelector('.ar').textContent = shut ? '▸' : '▾'; };
  fold(pickFold('note'));
  head.addEventListener('click', () => fold(pickFold('note', !note.classList.contains('shut'))));
  lists.forEach(list => {
    // the coupon: every game in this list with a bet, not only the ones on now
    if (list.games.some(p => p.bet)) {
      const [line, acca] = couponLine(list.games.filter(p => p.bet).map(p => betsState(p.bet, p.words)));
      const cp = make('a', 'cp');
      cp.href = list.url + '#kdsPicks';
      const head = make('span', '');
      head.append(make('b', '', 'Coupon: '), line);
      cp.append(head);
      if (acca) {
        const s = make('span', 'acca', acca);
        s.style.color = betColour(/won/.test(acca) ? 'won' : /lost|losing/.test(acca) ? 'lost' : '', dark);
        cp.append(s);
      }
      box.append(cp);
    }
    list.shown.forEach(p => {
      const has = p.words && p.words[2] != null && p.words[2] !== '';
      const [words, kind] = p.words || fxStatus(p.start);
      const row = make('div', 'row');
      const go = make('a');
      go.href = list.url + '#kdsPicks';
      const mid = make('span', 'mid');
      const home = swapText(p.home || ''), away = swapText(p.away || '');
      const who = make('span', 'who');
      if (p.home && p.away) who.append(...teamNodes(p.home), has ? ' ' + p.words[2] + ' v ' + p.words[3] + ' ' : ' v ',
        ...teamNodes(p.away));
      else who.textContent = swapText(p.label || '');
      mid.append(who);
      if (p.bet) {
        const state = betsState(p.bet, p.words);
        const b = make('span', 'bet', 'Bet: ' + betsShort(p.bet, home, away) +
          (state ? ' · ' + (betMark(state) + ' ' + state[0].toUpperCase() + state.slice(1)).trim() : ''));
        b.style.color = betColour(state, dark);
        mid.append(b);
      }
      const st = make('span', 'st' + (kind === 'live' ? ' live' : ''), words);
      go.append(make('span', '', '⭐'), mid, st);
      const shut = make('button', '', '×');
      shut.type = 'button';
      shut.setAttribute('aria-label', 'Hide');
      shut.addEventListener('click', () => {
        if (test) { row.remove(); if (!box.querySelector('.row')) host.remove(); return; }
        sessionStorage.setItem('kdsPickGone', JSON.stringify([...gone, p.key]));
        picksReminder();
      });
      // ▾: scorers, red cards and the rest, under the row; stays open while the note redraws
      const dd = make('button', 'dd', '▾');
      dd.type = 'button';
      dd.setAttribute('aria-label', 'Scorers and details');
      const more = make('div', 'more');
      const draw = () => gameDetails(more, test ? p.found : noteFound[p.key], test || p.key in noteFound);
      const open = on => {
        more.hidden = !on;
        dd.classList.toggle('on', on);
        if (on) draw();
      };
      open(noteOpen.has(p.key));
      dd.addEventListener('click', async e => {
        e.preventDefault();
        const on = !noteOpen.has(p.key);
        if (on) noteOpen.add(p.key); else noteOpen.delete(p.key);
        open(on);
        // not looked up yet (not kicked off, or the minute check hasn't run): look now
        if (on && !test && !noteFound[p.key] && p.home) {
          const found = await findScore(p.home, p.away, p.start, espnDates(p.start),
            p.league && p.league !== 'all' ? [p.league] : []).catch(() => null);
          noteFound[p.key] = found || noteFound[p.key] || null;
          if (more.isConnected) draw();
        }
      });
      row.append(go, dd, shut);
      box.append(row, more);
    });
  });
}

// ---------- Where I got to in each thread ----------
// the furthest post I've had on screen, kept for the last 300 threads
function onScreenNumbers() {
  return postNumbers().filter(l => {
    const box = l.getBoundingClientRect();
    return box.height && box.top >= 0 && box.top < window.innerHeight;
  }).map(l => Number(l.textContent.trim().slice(1)));
}
function trackReading() {
  if (!cfg.lastRead || !threadId) return;
  let timer;
  const note = () => {
    const seen = onScreenNumbers();
    if (!seen.length) return;
    const n = Math.max(...seen);
    const spots = load('kdsLastRead', {});
    if (spots[threadId] && spots[threadId].n >= n) return;
    spots[threadId] = { n, url: location.pathname + location.search, time: Date.now() };
    const keys = Object.keys(spots);
    if (keys.length > 300) keys.sort((a, b) => spots[a].time - spots[b].time)
      .slice(0, keys.length - 300).forEach(k => delete spots[k]);
    save('kdsLastRead', spots);
  };
  window.addEventListener('scroll', () => { clearTimeout(timer); timer = setTimeout(note, 600); },
                          { passive: true });
  // a button to go back there, if it's further on than what's on screen now
  const spot = load('kdsLastRead', {})[threadId];
  if (!spot || /^#kds/.test(location.hash)) return;
  setTimeout(() => {
    const seen = onScreenNumbers();
    const furthest = postNumbers().map(l => Number(l.textContent.trim().slice(1)));
    if (!furthest.length || (seen.length && Math.max(...seen) >= spot.n)) return;
    const back = makeButton('↩ Back to #' + spot.n, () => {
      back.remove();
      if (furthest.includes(spot.n)) goToPost(spot.n);
      else location.href = spot.url + '#kdsPost=' + spot.n;
    });
    back.style.cssText += 'position:fixed;left:12px;bottom:15px;z-index:999999;font-size:14px !important;';
    back.dataset.kdsFloat = 'left';
    document.body.appendChild(back);
    keepOnScreen();
    const gone = () => {
      const now = onScreenNumbers();
      if (now.length && Math.max(...now) >= spot.n) { back.remove(); window.removeEventListener('scroll', gone); }
    };
    window.addEventListener('scroll', gone, { passive: true });
    setTimeout(() => back.remove(), 30000);
  }, 1200);
}

// ---------- Backup ----------
// all my settings, bookmarks, pins and pictures (everything kept under kds... except
// the smiley list, which is fetched again anyway) in one file, and back again
function backupSettings(note) {
  const data = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (/^kds/.test(k) && k !== 'kdsSmilies') data[k] = localStorage.getItem(k);
  }
  const file = JSON.stringify({ kdsBackup: 1, saved: new Date().toISOString(), data }, null, 1);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([file], { type: 'application/json' }));
  a.download = 'kds-backup-' + new Date().toISOString().slice(0, 10) + '.json';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  if (note) note.textContent = 'Backup saved to your downloads (' + Object.keys(data).length + ' items).';
}
function restoreSettings(file, note) {
  const reader = new FileReader();
  reader.onload = () => {
    let backup;
    try { backup = JSON.parse(reader.result); } catch (e) { backup = null; }
    if (!backup || !backup.kdsBackup || !backup.data) {
      note.textContent = "That isn't a Kerrydale Street themes backup file.";
      return;
    }
    const when = backup.saved ? new Date(backup.saved).toLocaleString('en-GB') : 'an unknown date';
    if (!confirm('Replace your settings, bookmarks and pins with the backup from ' + when + '?')) return;
    try {
      Object.entries(backup.data).forEach(([k, v]) => { if (/^kds/.test(k)) localStorage.setItem(k, v); });
    } catch (e) {
      note.textContent = 'Could not restore everything: the browser ran out of room.';
      return;
    }
    location.reload();
  };
  reader.readAsText(file);
}

// ---------- Signatures, avatars, media ----------
const videoSites = /\/\/([\w-]+\.)*(youtube(-nocookie)?\.com|youtu\.be|twitter\.com|x\.com|vimeo\.com|streamable\.com|s9e\.github\.io|instagram\.com|tiktok\.com|dailymotion\.com|streamja\.com|streamff\.com|imgur\.com|reddit(media)?\.com|twitch\.tv)\//i;
// some videos only get their address once they're scrolled into view
const isVideo = f => videoSites.test(f.getAttribute('src') || '') ||
  videoSites.test(f.dataset.s9eMediaembedSrc || '');

function hideExtras() {
  let css = '';
  if (cfg.noSigs) css += '.signature, [class*="signature"], [id^="sig"] { display:none !important; }';
  if (cfg.noAvatars) {
    css += '[class*="avatar"] { display:none !important; }';
    document.querySelectorAll('img, a, span, div').forEach(el => {
      const w = el.offsetWidth;
      if (w < 20 || w > 80 || Math.abs(w - el.offsetHeight) > 2) return;
      if (el.tagName !== 'IMG' && el.textContent.trim().length > 1) return;
      const radius = getComputedStyle(el).borderTopLeftRadius;
      if (radius.includes('%') ? parseFloat(radius) >= 40 : parseFloat(radius) >= w * 0.4)
        set(el, { display: 'none' });
    });
  }
  const s = document.createElement('style');
  s.textContent = css;
  document.head.appendChild(s);
}

function tapToLoad() {
  if (!cfg.tapMedia) return;
  document.querySelectorAll('img.postimage, .content img, iframe').forEach(el => {
    if (el.dataset.kdsTap) return;
    const frame = el.tagName === 'IFRAME';
    const lazy = frame && el.dataset.s9eMediaembedSrc;
    const src = lazy || el.getAttribute('src');
    if (!src) return;
    if (frame && !videoSites.test(src)) return;
    if (frame && !lazy && (el.offsetWidth < 100 || el.offsetHeight < 60)) return;
    if (!frame && /smil|emoji|avatar/i.test(el.className + src)) return;
    el.dataset.kdsTap = '1';
    const display = el.style.display;
    el.removeAttribute('src');
    // stop the site loading it anyway when it scrolls into view
    if (lazy) el.removeAttribute('data-s9e-mediaembed-src');
    el.style.display = 'none';
    const b = document.createElement('button');
    b.textContent = frame ? '▶️ Tap to load video' : '🖼️ Tap to load image';
    b.style.cssText = 'display:block;margin:6px 0;padding:10px;border:2px dashed #018749;border-radius:8px;background:#fff;color:#000';
    b.onclick = e => {
      e.preventDefault();
      e.stopPropagation();
      el.setAttribute('src', src);
      el.style.display = display;
      b.remove();
    };
    el.before(b);
  });
}

// the last "-t123" or "-f5" in the address, so a title like "Celtic v F91" can't fool it
const lastId = (path, kinds) =>
  [...path.matchAll(new RegExp('-([' + kinds + ']\\d+)(?=[-./]|$)', 'g'))].map(m => m[1]).pop() ||
  (path.match(new RegExp('-([' + kinds + ']\\d+)')) || [])[1];
// the thread / forum number from an address: in the name (-t123.html) or, for viewtopic.php?f=5&t=123
// links (first unread post, notifications), in the query
const idFrom = (url, kinds) => lastId(url.pathname, kinds) ||
  [...kinds].map(k => {
    const v = new URLSearchParams(url.search).get(k) || '';
    return /^\d+$/.test(v) ? k + v : '';
  }).find(Boolean);
// links straight to a post (viewtopic.php?p=123#p123) don't say which thread: the page does
function pageThreadId() {
  const data = document.querySelector('.topic_data_for_js[data-topic]');
  try {
    const id = data && JSON.parse(data.dataset.topic).TOPIC_ID;
    if (id) return 't' + id;
  } catch (e) { /* not readable: try the others */ }
  const field = document.querySelector('form#topic-search input[name="t"]');
  if (field && /^\d+$/.test(field.value)) return 't' + field.value;
  const title = document.querySelector('h2.topic-title a[href]');
  return title ? idFrom(new URL(title.href, location), 't') : undefined;
}
const threadId = idFrom(location, 't') || (/viewtopic\.php/.test(location.pathname) ? pageThreadId() : undefined);
// this page's own thread or forum, for matching its page links
const hereKey = () => threadId || key(location);
const key = url => idFrom(url, 'tf');
const offset = url => Number((url.href.match(/(?:-s|[?&]start=)(\d+)/) || [0, 0])[1]);
// where this page starts, also when the address doesn't say (viewtopic.php?...&view=unread)
function hereOffset() {
  if (/(?:-s|[?&]start=)\d+/.test(location.href)) return offset(location);
  const on = document.querySelector('.pagination li.active > span');
  const n = on && parseInt(on.textContent.replace(/\D/g, ''), 10);
  if (!n || n === 1) return 0;
  const sample = [...document.querySelectorAll('.pagination a[href]')].find(a =>
    /^\d+$/.test(a.textContent.trim()) && Number(a.textContent) > 1 && offset(new URL(a.href, location)) > 0);
  return sample ? (n - 1) * offset(new URL(sample.href, location)) / (Number(sample.textContent) - 1) : 0;
}

// ---------- Tapatalk adverts, mark read, spacing ----------
function removeTapatalk() {
  if (!cfg.noTapatalk) return;
  const whole = /\s*\bSent (?:from (?:my )?[^\n]{0,60}?)?\s*(?:(?:using|via|with) )?Tapatalk(?: Pro)?\s*$/i;
  const split = /\s*\bSent (?:from [^\n]{0,60}? )?(?:using|via|with)\s*$/i;
  const device = /^\s*Sent from my (iPhone|iPad|Galaxy[\w +-]*|Pixel[\w +-]*|SM-\w+)\s*$/i;
  textNodes().forEach(node => {
    const text = node.nodeValue;
    const next = node.nextSibling;
    if (device.test(text)) node.nodeValue = '';
    else if (whole.test(text)) node.nodeValue = text.replace(whole, '');
    else if (split.test(text) && next && /^\s*Tapatalk( Pro)?\s*$/i.test(next.textContent)) {
      node.nodeValue = text.replace(split, '');
      next.textContent = '';
    }
  });
}

function hideMarkRead() {
  if (!cfg.hideMarkRead && !cfg.hideMarkForums) return;
  document.querySelectorAll('a, button').forEach(el => {
    const words = el.textContent + ' ' + el.title, href = el.getAttribute('href') || '';
    const topics = /mark\s+(all\s+)?topics?\s+(as\s+)?read/i.test(words) || /[?&]mark=topics/.test(href);
    const forums = /mark\s+(all\s+)?forums?\s+(as\s+)?read/i.test(words) || /[?&]mark=forums/.test(href);
    if ((topics && cfg.hideMarkRead) || (forums && cfg.hideMarkForums)) {
      set(el, { display: 'none' });
      // the home page's button sits in its own box: that goes too
      const box = el.parentElement;
      if (box && box.matches('div.button') && box.children.length === 1) set(box, { display: 'none' });
    }
  });
  if (!cfg.hideMarkRead) return;
  // the " • " that sat between the button and the topic count goes with it
  document.querySelectorAll('.viewforum-count-sep').forEach(sep => set(sep, { display: 'none' }));
}

// the little "#14" labels on each post
const postNumbers = () => [...document.querySelectorAll('a, span, strong')]
  .filter(e => !e.children.length && /^#\d+$/.test(e.textContent.trim()));

// everything belonging to one post: author, text and buttons
function postBox(label, all) {
  // the forum wraps each post in <div class="post" id="p_123">
  const own = label.closest('div.post[id^="p_"]');
  if (own) return own;
  let post = label;
  while (post.parentElement && post.parentElement !== document.body) {
    const up = post.parentElement;
    if (up.querySelector('h1, h2') || all.filter(n => up.contains(n)).length > 1) break;
    post = up;
  }
  return post;
}

function spaceFirstPost() {
  if (!threadId) return;
  const all = postNumbers();
  if (all.length) set(postBox(all[0], all), { 'margin-top': '24px', clear: 'both' });
}

const media = 'img, video, input, textarea, svg, button, canvas, object, kds-pager, kds-fixtures, [class*="avatar"]';
const hasPicture = el => [el, ...el.querySelectorAll('*')]
  .some(e => getComputedStyle(e).backgroundImage !== 'none');

function trimPosts() {
  if (!threadId) return;
  const all = postNumbers();
  all.forEach(label => {
    const post = postBox(label, all);
    post.querySelectorAll('div, p, ins, aside, iframe').forEach(el => {
      // tall empty boxes (adverts) lose their height; not the script's own post strip
      if (parseFloat(getComputedStyle(el).minHeight) > 40 && !el.closest('[data-kds-compact]'))
        set(el, { 'min-height': '0' });
      if (el.offsetHeight < 60 || el.innerText.trim()) return;
      if (hasPicture(el)) return;
      const frames = el.tagName === 'IFRAME' ? [el] : [...el.querySelectorAll('iframe')];
      if (frames.some(isVideo)) return;
      if (el.matches(media) || el.querySelector(media)) return;
      set(el, { display: 'none' });
    });
    // blank lines left at the bottom of a message
    [...post.querySelectorAll('br')].reverse().forEach(br => {
      if (!br.parentElement.matches('div, p, blockquote')) return;
      let next = br.nextSibling;
      while (next) {
        if (next.nodeType === 3 && next.textContent.trim()) return;
        if (next.nodeType === 1 && next.tagName !== 'BR' && next.style.display !== 'none' &&
            (next.textContent.trim() || next.matches(media + ', iframe') ||
             next.querySelector(media + ', iframe'))) return;
        next = next.nextSibling;
      }
      set(br, { display: 'none' });
    });
  });
}

// ---------- Adverts and footer at the bottom ----------
function hideVip() {
  [...document.querySelectorAll('body *')]
    .filter(e => !e.children.length && !e.closest('script, style') &&
      /Join VIP|membership to VIP/i.test(e.textContent))
    .forEach(e => {
      // grow to the whole box: the wording plus the button
      let box = e;
      while (box.parentElement !== document.body &&
             !(/Join VIP/i.test(box.textContent) && /membership to VIP|Remove Ads/i.test(box.textContent)) &&
             !box.parentElement.querySelector('h1, h2, a[href*="/messages/"]') &&
             box.parentElement.textContent.length < 500)
        box = box.parentElement;
      // carry on out to the card: wrappers that add no more wording
      const words = el => el.textContent.replace(/\s+/g, '');
      while (box.parentElement !== document.body && words(box.parentElement) === words(box))
        box = box.parentElement;
      set(box, { display: 'none' });
    });
  // the "Get VIP+" button in the profile's "Viewed My Profile" box (the box stays)
  document.querySelectorAll('.vip-plus-btn-event, button.profile-upgrade')
    .forEach(b => set(b, { display: 'none' }));
  // with the advert gone the right-hand column is empty: let the posts use the width
  const side = document.getElementById('rightcolumn');
  const main = document.getElementById('contentcolumn');
  const showing = side && side.offsetHeight &&
    [...side.querySelectorAll('div, img, iframe, video')].some(e => e.offsetHeight > 20 &&
      (e.matches('img, iframe, video') || e.innerText.trim()));
  if (side && main && !showing) {
    set(side, { display: 'none' });
    set(main, { 'margin-right': '0', 'padding-right': '0' });
  }
}

function hideBottom() {
  const toTop = [...document.querySelectorAll('a, button')]
    .filter(e => /^Back to top$/i.test(e.textContent.trim())).pop();
  if (!toTop) return;
  // hide whatever follows it, leaving pop-ups and our own buttons alone
  for (let el = toTop; el && el !== document.body; el = el.parentElement) {
    for (let next = el.nextElementSibling; next; next = next.nextElementSibling) {
      if (next === bar || next === toggle || /^(SCRIPT|STYLE|KDS-)/.test(next.tagName)) continue;
      if (/modal|popup|popover|dialog|overlay|menu|dropdown/i.test(next.id + ' ' + next.getAttribute('class')) ||
          /^(menu|dialog|alertdialog|listbox)$/.test(next.getAttribute('role'))) continue;
      if (!next.offsetHeight || getComputedStyle(next).position === 'fixed') continue;
      set(next, { display: 'none' });
    }
  }
}

// ---------- Green trim on avatars ----------
// the forum's letter avatars (members without a photo) are drawn in two colours, some of them blue or
// violet: those are swapped for greens (every theme but Original)
const avatarGreens = ['#2f9e44', '#37b24d', '#099268', '#5c940d', '#2b8a3e', '#66a80f'];
function noBlueAvatars() {
  if (current === 'Original') return;
  const hue = hex => {
    const m = (hex || '').trim().match(/^#([0-9a-f]{6})$/i);
    if (!m) return null;
    const [r, g, b] = [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16) / 255);
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    if (d < 0.12) return null;   // greys
    const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return (h * 60 + 360) % 360;
  };
  document.querySelectorAll('.ttg-default-avatar:not([data-kds-noblue])').forEach(el => {
    el.dataset.kdsNoblue = '1';
    ['--ttg-default-avatar-start', '--ttg-default-avatar-end'].forEach((v, i) => {
      const c = el.style.getPropertyValue(v).trim();
      const h = hue(c);
      if (h !== null && h >= 185 && h <= 290)
        el.style.setProperty(v, avatarGreens[(parseInt(c.slice(1), 16) + i) % avatarGreens.length]);
    });
  });
}

function trimAvatars() {
  noBlueAvatars();
  if (current === 'Original') return;
  document.querySelectorAll('img, a, span, div, i, figure').forEach(el => {
    if (bar.contains(el) || el === toggle || el.dataset.old || el.dataset.kdsRetro) return;
    // the old board's pictures (Twitter bird, shirts, folders) aren't avatars
    if (el.closest('.outbound-link-icon, [data-kds-shirt], [data-kds-bird], [data-kds-folder], [data-kds-av]')) return;
    const w = el.offsetWidth, h = el.offsetHeight;
    if (w < 24 || w > 160 || Math.abs(w - h) > 3) return;
    // never page numbers, buttons or smilies
    if (el.closest('[class*="paginat"], [class*="pager"], [class*="reaction"], [class*="smil"], button, .button, kds-pager'))
      return;
    const src = el.getAttribute('src') || '';
    const cls = el.getAttribute('class') || '';
    const alt = el.getAttribute('alt') || '';
    const named = /avatar/i.test(cls + ' ' + src);
    if (/smil|emoji|emote|tapatalk-logos/i.test(src) || /^:|\p{Extended_Pictographic}/u.test(alt) ||
        (!named && /smil|emoji|emote|reaction|icon|fa-/i.test(cls))) return;
    const text = el.textContent.trim();
    const letter = !el.children.length && /^\p{L}$/u.test(text);
    const picture = el.tagName === 'IMG' ||
      (!text && getComputedStyle(el).backgroundImage.includes('url('));
    if (!named && !letter && !picture) return;
    if (el.tagName !== 'IMG' && el.querySelector('img, [class*="avatar"]')) return;
    // drawn just inside the edge, so the box around the picture can't cut it off
    set(el, { outline: '2px solid #018749', 'outline-offset': '-2px' });
    const up = el.parentElement;
    const round = getComputedStyle(up).borderTopLeftRadius;
    if (!oldLook() && round !== '0px' && Math.abs(up.offsetWidth - w) <= 6 &&
        getComputedStyle(el).borderTopLeftRadius === '0px')
      set(el, { 'border-radius': round });
  });
}

// ---------- No big gaps between posts ----------
function tightenPosts() {
  if (!threadId) return;
  const all = postNumbers();
  const boxes = all.map(label => postBox(label, all));
  const stuff = 'img, video, input, textarea, button, kds-pager, kds-score';
  for (let i = 1; i < boxes.length; i++) {
    const a = boxes[i - 1], b = boxes[i];
    // everything sitting between the two posts
    const between = [];
    let top = a;
    while (top.parentElement && !top.parentElement.contains(b)) {
      for (let n = top.nextElementSibling; n; n = n.nextElementSibling) between.push(n);
      top = top.parentElement;
    }
    for (let n = top.nextElementSibling; n && !n.contains(b); n = n.nextElementSibling)
      between.push(n);
    for (let el = b; el.parentElement && el.parentElement !== top.parentElement; el = el.parentElement)
      for (let n = el.previousElementSibling; n; n = n.previousElementSibling) between.push(n);
    const showing = between.filter(el => !/^(SCRIPT|STYLE)$/.test(el.tagName) &&
      el.offsetHeight && getComputedStyle(el).position !== 'fixed');
    const wanted = showing.some(el =>
      el.innerText.replace(/advertise?ments?/gi, '').trim() ||
      el.matches(stuff) || el.querySelector(stuff) ||
      [el, ...el.querySelectorAll('iframe')]
        .some(f => f.tagName === 'IFRAME' && isVideo(f)));
    if (wanted) continue;
    showing.forEach(el => set(el, { display: 'none' }));
    const gap = b.getBoundingClientRect().top - a.getBoundingClientRect().bottom;
    if (gap > 14)
      set(b, { 'margin-top': (parseFloat(getComputedStyle(b).marginTop) - gap + 10) + 'px' });
  }
}

// ---------- Share lives in the three dot menu ----------
let clickedPost;

async function sharePost(url) {
  try {
    if (navigator.share) await navigator.share({ url });
    else {
      await navigator.clipboard.writeText(url);
      alert('Link copied');
    }
  } catch (e) {
    if (e.name !== 'AbortError') prompt('Copy this link', url);
  }
}

// the address of one post, from its #number link
function postUrl(post) {
  const numberLink = post.label.closest('a[href]');
  const href = numberLink && numberLink.getAttribute('href');
  return href ? new URL(href, location.href).href : location.href;
}

function shareLink(post) {
  const link = document.createElement('a');
  link.textContent = 'Share post';
  link.dataset.kdsShare = postUrl(post);
  link.href = postUrl(post);
  link.style.cssText = 'display:block;padding:8px 16px;cursor:pointer;';
  return link;
}

// one listener for every Share post link, so it also works on copies the forum
// makes of the menu (its pop-up sheet copies the menu's items)
document.addEventListener('click', e => {
  const link = e.target.closest && e.target.closest('[data-kds-share]');
  if (!link) return;
  e.preventDefault();
  e.stopPropagation();
  sharePost(link.dataset.kdsShare);
}, true);

function moveShare() {
  if (!threadId) return;
  const all = postNumbers();
  const posts = all.map(label => ({ label, box: postBox(label, all) }));
  // the forum's own layout: put Share at the top of each post's "..." menu
  posts.forEach(post => {
    const menu = post.box.querySelector('ul.post-buttons ul.dropdown-contents');
    if (!menu) return;
    if (!menu.querySelector('[data-kds-share]')) {
      const row = document.createElement('li');
      row.appendChild(shareLink(post));
      menu.prepend(row);
    }
    post.box.querySelectorAll('.postcontent_action_share')
      .forEach(e => set(e, { display: 'none' }));
  });
  // other layouts: put it next to "Report this post"
  [...document.querySelectorAll('a, button')].forEach(report => {
    const words = report.textContent.trim() || report.title;
    if (!/^report( this)?( post)?$/i.test(words)) return;
    const post = posts.find(x => x.box.contains(report)) || clickedPost;
    const item = report.closest('li') || report;
    if (!post || item.parentElement.querySelector('[data-kds-share]')) return;
    if (item.closest('.post-action-sheet')) return;   // the forum's copy of the menu
    const row = document.createElement(item.tagName === 'LI' ? 'li' : 'div');
    row.appendChild(shareLink(post));
    item.after(row);
    // only take away the old button once the new one is in place
    [...post.box.querySelectorAll('a, button')]
      .filter(e => e.textContent.trim() === 'Share')
      .forEach(e => set(e, { display: 'none' }));
  });
}

// the "..." pop-up sheet sits at the bottom of the screen. In desktop mode on a phone
// that's below the part being looked at, so move it to the bottom of what's visible.
function placeSheet(sheet) {
  const vv = window.visualViewport;
  if (!vv || sheet.dataset.kdsWatched) return;
  sheet.dataset.kdsWatched = '1';
  const props = ['top', 'bottom', 'left', 'width', 'max-height', 'transform'];
  const fit = () => {
    if (!sheet.classList.contains('is-open')) {
      props.forEach(p => sheet.style.removeProperty(p));
      return;
    }
    const below = Math.max(0, window.innerHeight - (vv.offsetTop + vv.height));
    set(sheet, { top: 'auto', bottom: below + 'px',
      left: (vv.offsetLeft + vv.width / 2) + 'px',
      width: Math.min(vv.width, 620) + 'px',
      'max-height': Math.round(vv.height * 0.8) + 'px',
      transform: 'translate3d(-50%, 0, 0)' });
  };
  new MutationObserver(fit).observe(sheet, { attributes: true, attributeFilter: ['class'] });
  fit();
}
document.addEventListener('click', e => {
  if (!e.target.closest || !e.target.closest('.post-buttons, .post-action-trigger')) return;
  [50, 200, 500].forEach(ms => setTimeout(() =>
    document.querySelectorAll('.post-action-sheet').forEach(placeSheet), ms));
}, true);

// some menus are only built when the dots are tapped
document.addEventListener('click', e => {
  if (!threadId) return;
  const all = postNumbers();
  const label = all.find(n => postBox(n, all).contains(e.target));
  if (label) clickedPost = { label, box: postBox(label, all) };
  setTimeout(moveShare, 250);
}, true);

// ---------- Tidy page numbers ----------
function tidyPager() {
  if (!threadId) return;
  const leaf = [...document.querySelectorAll('body *')];
  const info = leaf.map(e => e.textContent.length < 60 &&
    e.textContent.match(/Page\s+(\d+)\s+of\s+(\d+)/i)).find(Boolean);
  if (!info) return;
  const page = Number(info[1]), last = Number(info[2]);

  // work out the address of any page from one of the site's own page links
  const sample = [...document.querySelectorAll('a[href]')].find(a =>
    /^\d+$/.test(a.textContent.trim()) && Number(a.textContent) > 1 &&
    key(new URL(a.href)) === hereKey() && offset(new URL(a.href)) > 0);
  if (!sample) return;
  const perPage = offset(new URL(sample.href)) / (Number(sample.textContent) - 1);
  const address = n => sample.href.split('#')[0]
    .replace(/(-s|[?&]start=)\d+/, (all, start) => start + (n - 1) * perPage);

  const unread = leaf.find(e => e.tagName === 'A' && /^first unread post$/i.test(e.textContent.trim()));
  const counts = leaf.filter(e => !e.children.length && /^\s*[\d,]+\s+posts\s*$/i.test(e.textContent));
  const offLimits = 'h1, h2, kds-score, kds-pager';
  const posts = postNumbers();

  const hasNumbers = el => [...el.querySelectorAll('a')].some(a =>
    /^\d+$/.test(a.textContent.trim()) && key(new URL(a.href, location)) === hereKey());
  const blocks = [];
  counts.forEach(count => {
    // the smallest block holding both the post count and the page numbers
    let block = count.parentElement;
    while (block && block !== document.body && !hasNumbers(block)) block = block.parentElement;
    if (block && block !== document.body)
      blocks.push({ block, total: count.textContent.trim() });
  });
  // the bottom bar: its post count is loose text, not an element of its own
  document.querySelectorAll('.pagination').forEach(block => {
    const total = (block.textContent.match(/[\d,]+\s+posts/i) || [])[0];
    if (total && hasNumbers(block) && !blocks.some(b => b.block.contains(block) || block.contains(b.block)))
      blocks.push({ block, total });
  });

  blocks.forEach(({ block, total }) => {
    if (block.dataset.kdsPaged || block.closest('[data-kds-paged]') ||
        block.querySelector(offLimits) || posts.some(n => block.contains(n))) return;
    block.dataset.kdsPaged = '1';

    const host = document.createElement('kds-pager');
    host.style.cssText = 'display:block;clear:both;width:100%;flex:1 1 100%;margin:12px 0;';
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = scaleFonts(`
      <style>
        .info { display:flex; justify-content:space-between; margin-bottom:6px;
          font:14px sans-serif; }
        .info a { color:inherit; -webkit-text-fill-color:currentColor; }
        .total { margin-left:auto; }
        .row { display:flex; gap:4px; }
        .row a, .row span { flex:1; min-width:0; text-align:center; padding:10px 0;
          border:1px solid #018749; border-radius:8px; background:#fff; color:#018749;
          -webkit-text-fill-color:#018749; font:13px sans-serif; text-decoration:none; }
        .row .on { background:#018749; color:#fff; -webkit-text-fill-color:#fff;
          font-weight:bold; }
        .row .off { opacity:.35; }
        ${current === 'Midnight' || current === 'Black' ? `
        /* dark themes: dark boxes, not white ones */
        .row a, .row span { background:${themes[current][1]}; color:${themes[current][3]};
          -webkit-text-fill-color:${themes[current][3]}; border-color:${themes[current][3]}88; }
        .row .on { background:#018749; color:#fff; -webkit-text-fill-color:#fff; border-color:#018749; }` : ''}
        ${current === 'Classic' ? `
        /* the 2008 board: a plain line of text links */
        .line { display:flex; flex-wrap:wrap; align-items:baseline; column-gap:10px; }
        :host([data-kds-top]) .info { display:none; }
        :host([data-kds-top]) .line { justify-content:flex-end; }
        :host([data-kds-top]) .row { text-align:right; white-space:nowrap; }
        /* bottom of a thread: no "Pages: (n)" lead, First unread and the count sit outside */
        :host([data-kds-bottom]) .info, :host([data-kds-bottom]) .lead { display:none; }
        :host([data-kds-bottom]) .line { justify-content:flex-end; }
        :host([data-kds-bottom]) .row { text-align:right; white-space:nowrap; }
        @media (max-width: 499px) {
          :host([data-kds-bottom]) .row a, :host([data-kds-bottom]) .row span { font-size:13px; padding:6px 5px; }
        }
        @media (max-width: 499px) {
          :host([data-kds-top]) .lead { display:none; }
          :host([data-kds-top]) .row a, :host([data-kds-top]) .row span { font-size:13px; padding:6px 5px; }
        }
        .info { font:11px Verdana, sans-serif; margin:0 0 0 auto; gap:8px; }
        .info a::before { content:"( "; } .info a::after { content:" )"; }
        .info a:empty { display:none; }
        .row { display:block; font:12px Verdana, sans-serif; line-height:2; }
        .row a, .row span { flex:none; display:inline; padding:6px 3px; border:0;
          border-radius:0; background:none; color:#000; -webkit-text-fill-color:#000;
          font:12px Verdana, sans-serif; text-decoration:underline; }
        :host([data-kds-top]) .row a, :host([data-kds-top]) .row span,
        :host([data-kds-bottom]) .row a, :host([data-kds-bottom]) .row span { font-size:13px; padding:6px 5px; }
        :host([data-kds-top]) .row .lead, :host([data-kds-bottom]) .row .lead { padding-left:0; }
        :host([data-kds-top]) .row > :last-child, :host([data-kds-bottom]) .row > :last-child { padding-right:0; }
        .row .on { background:none; font-weight:bold; text-decoration:none;
          color:#000; -webkit-text-fill-color:#000; }
        .row .lead { text-decoration:none; padding-left:0; }
        .row .gap { text-decoration:none; }
        @media (min-width: 900px) { .row, .row a, .row span { font-size:11px; }
          :host([data-kds-top]) .row a, :host([data-kds-top]) .row span,
          :host([data-kds-bottom]) .row a, :host([data-kds-bottom]) .row span { font-size:12px; } }` : ''}
      </style>
      ${current === 'Classic' ? '<div class="line"><div class="row"></div><div class="info"><a></a><span class="total"></span></div></div>'
        : '<div class="info"><a></a><span class="total"></span></div><div class="row"></div>'}`);

    const link = root.querySelector('.info a');
    if (unread) {
      link.textContent = unread.textContent.trim();
      link.href = unread.href;
    }
    root.querySelector('.total').textContent = total;

    const row = root.querySelector('.row');
    const button = (label, n) => {
      const usable = n >= 1 && n <= last && n !== page;
      const el = document.createElement(usable ? 'a' : 'span');
      el.textContent = label;
      if (usable) el.href = address(n);
      else el.className = n === page && label === String(n) ? 'on' : 'off';
      if (el.className === 'on' && current === 'Classic') el.textContent = '[' + label + ']';
      row.appendChild(el);
    };
    // Classic on a phone: three numbers either side of nothing, so the line fits beside First unread
    const reach = current === 'Classic' && window.innerWidth < 500 ? 1 : 2;
    const from = Math.max(1, Math.min(page - reach, last - reach * 2));
    const to = Math.min(last, from + reach * 2);
    if (current === 'Classic') {
      // Pages: (54) « First ... 3 4 [5] 6 7 ... Last »
      const text = (words, cls) => {
        const el = document.createElement('span');
        el.textContent = words;
        el.className = cls;
        row.appendChild(el);
      };
      text('Pages: (' + last + ')', 'lead');
      if (from > 1) { button('« First', 1); text('...', 'gap'); }
      for (let n = from; n <= to; n++) button(String(n), n);
      if (to < last) { text('...', 'gap'); button('Last »', last); }
    } else {
      button('«', 1);
      button('‹', page - 1);
      for (let n = from; n <= to; n++) button(String(n), n);
      button('›', page + 1);
      button('»', last);
    }

    block.before(host);
    set(block, { display: 'none' });
    if (unread) set(unread, { display: 'none' });
  });
}

// ---------- Bookmarks ----------
function goToPost(number) {
  const label = postNumbers().find(e => e.textContent.trim() === '#' + number);
  if (label) label.scrollIntoView({ block: 'center' });
}

function posterName(post) {
  const own = p => p && [...p.querySelectorAll('dl.postprofile a[href*="viewprofile"], ' +
    '[data-kds-name] a[href*="viewprofile"]')].find(a => a.textContent.trim());
  let link = own(post);
  // a second post in a row by the same person has no name of its own: the forum leaves it out,
  // so it's the name on the nearest post above that has one
  if (!link && post) {
    const box = post.closest('div.post') || post;
    for (let p = box.previousElementSibling; p && !link; p = p.previousElementSibling)
      if (p.matches('div.post')) link = own(p);
  }
  if (!link) link = post && [...post.querySelectorAll('a[href*="viewprofile"]')]
    .find(a => a.textContent.trim() && !a.closest('blockquote'));
  return link ? link.textContent.trim() : '';
}

// turns "2 days ago" into a real date, so it still makes sense later
function postTime(label) {
  let el = label.parentElement;
  for (let i = 0; el && i < 3; i++, el = el.parentElement) {
    const m = el.textContent.match(/(\d{1,2}:\d{2}\s*[AP]M)\s*-\s*(Today|Yesterday|\d+ \w+ ago|[A-Z][a-z]{2} \d{1,2}(, \d{4})?)/);
    if (!m) continue;
    const [, time, when] = m;
    const n = parseInt(when, 10) || 0;
    const date = new Date();
    if (when === 'Yesterday') date.setDate(date.getDate() - 1);
    else if (/day/.test(when)) date.setDate(date.getDate() - n);
    else if (/week/.test(when)) date.setDate(date.getDate() - 7 * n);
    else if (/month/.test(when)) date.setMonth(date.getMonth() - n);
    else if (/year/.test(when)) date.setFullYear(date.getFullYear() - n);
    else if (!/ago/.test(when)) return time + ', ' + when;
    return time + ', ' + date.toLocaleDateString('en-GB',
      { day: 'numeric', month: 'short', year: 'numeric' });
  }
  return '';
}

function addBookmarkButtons() {
  if (!threadId) return;
  const heading = findMatchTitle() || [...document.querySelectorAll('h1, h2, h3')]
    .find(h => !/kerrydale street/i.test(h.textContent));
  const title = tidy(heading ? heading.textContent : document.title);
  const all = postNumbers();
  all.forEach(label => {
    const number = label.textContent.trim().slice(1);
    const same = m => m.thread === threadId && m.number === number;
    const b = makeButton('', e => {
      e.preventDefault();
      e.stopPropagation();
      const marks = load('kdsMarks', []);
      const saved = marks.some(same);
      const rest = marks.filter(m => !same(m));
      if (!saved) rest.unshift({ thread: threadId, number, title,
        poster: posterName(postBox(label, all)), time: postTime(label),
        url: location.href.split('#')[0] });
      save('kdsMarks', rest);
      drawBookmarks();
    });
    b.type = 'button';
    b.dataset.kdsMark = number;
    b.title = 'Bookmark this post';
    b.innerHTML = '<svg width="14" height="16" viewBox="0 0 18 20">' +
      '<path d="M3 2h12v16l-6-4.5L3 18z" stroke="' + markColour() + '" stroke-width="2" ' +
      'stroke-linejoin="round" fill="none"/></svg>';
    b.style.cssText = 'margin-left:8px;padding:2px 4px;background:transparent;border:none;box-shadow:none;vertical-align:middle;';
    label.after(b);
  });
  drawBookmarks();
}

// filled in if the post is saved, outline if not
function drawBookmarks() {
  const marks = load('kdsMarks', []);
  document.querySelectorAll('[data-kds-mark]').forEach(b => {
    const saved = marks.some(m => m.thread === threadId && m.number === b.dataset.kdsMark);
    const path = b.querySelector('path');
    path.setAttribute('fill', saved ? '#018749' : 'none');
    path.setAttribute('stroke', saved ? '#018749' : markColour());
  });
}
// an unsaved bookmark is drawn in the theme's writing colour (green on Original)
function markColour() { return current === 'Original' ? '#018749' : themes[current][2]; }

function openBookmarks() {
  const host = document.createElement('kds-marks');
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `
    <style>
      .back { position:fixed; inset:0; z-index:1000000; overflow:auto;
        background:#000c; padding:12px; }
      .panel { background:#fff; color:#000; -webkit-text-fill-color:#000;
        border:3px solid #018749; border-radius:14px; padding:14px;
        font:15px sans-serif; }
      .item { display:flex; gap:8px; margin-bottom:8px; }
      button { padding:10px; border-radius:10px; border:2px solid #018749;
        background:#fff; font-size:14px; }
      .open { flex:1; text-align:left; }
    </style>
    <div class="back"><div class="panel">
      <div id="list"></div><button id="close">Close</button>
    </div></div>`;
  const list = root.getElementById('list');
  const marks = load('kdsMarks', []);
  if (!marks.length) list.textContent = 'No bookmarks yet. Tap the bookmark icon beside a post number.';
  marks.forEach(m => {
    const item = document.createElement('div');
    item.className = 'item';
    const open = document.createElement('button');
    open.className = 'open';
    const heading = document.createElement('b');
    heading.textContent = m.title;
    const detail = document.createElement('div');
    detail.textContent = [m.poster, m.time, '#' + m.number].filter(Boolean).join(' · ');
    open.append(heading, detail);
    open.onclick = () => {
      if (m.url === location.href.split('#')[0]) {
        host.remove();
        goToPost(m.number);
      } else location.href = m.url + '#kdsPost=' + m.number;
    };
    const del = document.createElement('button');
    del.textContent = '🗑️';
    del.onclick = () => {
      save('kdsMarks', load('kdsMarks', [])
        .filter(x => !(x.thread === m.thread && x.number === m.number)));
      item.remove();
      drawBookmarks();
    };
    item.append(open, del);
    list.appendChild(item);
  });
  root.getElementById('close').onclick = () => host.remove();
  document.body.appendChild(host);
}

// ---------- Settings panel ----------
function openSettings() {
  const host = document.createElement('kds-settings');
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `
    <style>
      .back { position:fixed; inset:0; z-index:1000000; overflow:auto;
        background:#000c; padding:12px; }
      .panel { background:#fff; color:#000; -webkit-text-fill-color:#000;
        border:3px solid #018749; border-radius:14px; padding:0 0 12px;
        font:15px sans-serif; accent-color:#018749; overflow:hidden; }
      .head { display:flex; justify-content:space-between; align-items:baseline; padding:12px 14px 8px;
        border-bottom:2px solid #018749; }
      .head b { font-size:18px; } .head span { font-size:12px; color:#555; -webkit-text-fill-color:#555; }
      details { border-bottom:1px solid #ddd; padding:0 14px; }
      summary { list-style:none; cursor:pointer; padding:12px 0; font-weight:bold; font-size:16px;
        display:flex; justify-content:space-between; align-items:center; }
      summary::-webkit-details-marker { display:none; }
      summary::after { content:"▸"; color:#018749; -webkit-text-fill-color:#018749; font-size:14px; }
      details[open] summary::after { content:"▾"; }
      details[open] { padding-bottom:10px; background:#f6faf6; }
      label { display:block; margin:10px 0 4px; font-weight:bold; font-size:14px; }
      .check { font-weight:normal; display:flex; gap:10px; align-items:flex-start; margin:8px 0; font-size:15px; }
      .check input { width:20px; height:20px; margin:1px 0 0; flex:none; accent-color:#018749; }
      .note { font-size:12px; color:#555; -webkit-text-fill-color:#555; }
      textarea, select, input[type=text], input[type=time] { width:100%; margin-bottom:6px; box-sizing:border-box; font-size:15px;
        background:#fff; color:#000; border:1px solid #999; border-radius:6px; padding:6px; }
      button { margin:8px 8px 0 0; padding:8px 14px; border-radius:10px;
        border:2px solid #018749; background:#fff; color:#000; -webkit-text-fill-color:#000; font-size:14px; }
      .foot { display:flex; gap:8px; padding:12px 14px 0; }
      .foot button { flex:1; margin:0; padding:10px; font-size:15px; }
      #save { background:#018749; color:#fff; -webkit-text-fill-color:#fff; }
    </style>
    <div class="back"><div class="panel">
      <div class="head"><b>Settings</b><span>Version 1.97</span></div>
      <details open><summary>Words</summary>
        <label>Word filter (one per line: word = new word)</label>
        <textarea id="swaps" rows="5"></textarea>
        <label>Highlight words (separate with commas)</label>
        <textarea id="highlights" rows="2"></textarea>
      </details>
      <details><summary>Posts and threads</summary>
        <label>Scoreboard</label>
        <select id="board">
          <option value="on">On</option>
          <option value="off">Off</option>
          <option value="windraw">Wins and draws only</option>
          <option value="wins">Just wins</option>
        </select>
        <label class="check"><input type="checkbox" id="noSigs"> Hide signatures</label>
        <label class="check"><input type="checkbox" id="noAvatars"> Hide avatars</label>
        <label class="check"><input type="checkbox" id="tapMedia"> Tap to load images and videos</label>
        <label class="check"><input type="checkbox" id="noTapatalk"> Remove "Sent from Tapatalk" text</label>
        <label class="check"><input type="checkbox" id="collapseLong"> Fold very long posts (tap "Show more")</label>
        <label class="check"><input type="checkbox" id="fixtures"> Tidy fixture lists in midweek / weekend threads (days, live status, my picks)</label>
        <label>Kick-off times in <select id="koZone"></select></label>
        <label class="check"><input type="checkbox" id="koHideUk"> Hide the UK time when showing another time zone</label>
        <button id="testPicks">Test picks reminder</button>
        <label class="check"><input type="checkbox" id="quoteAlert"> Mark posts that quote me</label>
        <label class="check"><input type="checkbox" id="markMine"> Green edge on my own posts and the topics I started</label>
        <label class="check"><input type="checkbox" id="lastRead"> Offer to take me back to where I got to in a thread</label>
      </details>
      <details><summary>Reactions</summary>
        <label class="check"><input type="checkbox" id="oldReactions"> Show reactions with the forum's own smilies</label>
        <div id="reactionPicks"></div>
      </details>
      <details><summary>Page</summary>
        <label class="check"><input type="checkbox" id="hideTopBar"> <span>Hide the forum's top bar (logo, search, account)
          <span class="note">&ndash; not on Original; ☰ has a 👤 Account button</span></span></label>
        <label class="check"><input type="checkbox" id="hideMarkRead"> Hide "Mark topics read" button</label>
        <label class="check"><input type="checkbox" id="hideMarkForums"> Hide "Mark forums read" button (home page)</label>
      </details>
      <details><summary>Night theme</summary>
        <label>Theme at night</label>
        <select id="night"></select>
        <div style="display:flex;gap:8px;align-items:center"><span>From</span>
          <input type="time" id="nightFrom" style="width:auto;margin:0"><span>to</span>
          <input type="time" id="nightTo" style="width:auto;margin:0"></div>
      </details>
      <details><summary>Banner</summary>
        <label>Show banner</label>
        <select id="bannerShow">
          <option value="all">On every page</option>
          <option value="main">Hide everywhere but the main page</option>
          <option value="never">Hide always</option>
        </select>
        <label>Banner picture from your phone</label>
        <input type="file" id="pic" accept="image/*">
        <div id="picNote" class="note"></div>
        <button id="removePic">Remove phone picture</button>
        <label>Banner image links (one per line)</label>
        <textarea id="banner" rows="3"></textarea>
        <button id="testDate">Test 25 May picture</button>
      </details>
      <details><summary>Taskbar</summary>
        <label>Buttons to show</label>
        <div id="shown"></div>
        <label>Add a shortcut</label>
        <input type="text" id="linkName" placeholder="Name, e.g. General">
        <input type="text" id="linkUrl" placeholder="Page address">
        <button id="addLink">Add shortcut</button>
        <div id="linkList"></div>
      </details>
      <details><summary>Backup and help</summary>
        <button id="backup">Save a backup file</button><button id="restore">Restore from a backup</button>
        <input type="file" id="restoreFile" accept=".json,application/json" style="display:none">
        <div id="backupNote" class="note"></div>
        <button id="pageCode">Save this page's code for Claude</button>
        <div id="codeNote" class="note"></div>
      </details>
      <div class="foot"><button id="save">Save</button><button id="cancel">Cancel</button></div>
    </div></div>`;

  const q = id => root.getElementById(id);
  const fields = ['swaps', 'highlights', 'board', 'banner', 'bannerShow', 'night', 'nightFrom', 'nightTo', 'koZone'];
  const ticks = ['noSigs', 'noAvatars', 'tapMedia',
    'noTapatalk', 'hideMarkRead', 'hideMarkForums', 'hideTopBar', 'oldReactions', 'markMine', 'quoteAlert', 'lastRead', 'collapseLong', 'fixtures', 'koHideUk'];
  [['', 'Off'], ...names.filter(n => n !== 'Original').map(n => [n, n])].forEach(([value, words]) => {
    const o = document.createElement('option');
    o.value = value;
    o.textContent = words;
    q('night').appendChild(o);
  });
  // kick-off time zones: UK, the phone's own, then every place the phone knows (Europe/Paris shown as "Europe: Paris")
  let zones = [];
  try { zones = Intl.supportedValuesOf('timeZone'); } catch (e) { zones = []; }
  if (!zones.length) zones = ['Europe/Dublin', 'Europe/Paris', 'Europe/Madrid', 'America/New_York', 'America/Chicago',
    'America/Los_Angeles', 'America/Toronto', 'Australia/Sydney', 'Australia/Perth', 'Asia/Dubai', 'Asia/Tokyo'];
  if (cfg.koZone && !['uk', 'local'].includes(cfg.koZone) && !zones.includes(cfg.koZone)) zones.unshift(cfg.koZone);
  [['uk', 'UK time (as posted)'], ['local', 'This phone\'s time zone'],
   ...zones.filter(z => z !== 'Europe/London').map(z => [z, z.replace('/', ': ').replace(/_/g, ' ').replace(/\//g, ' - ')])]
    .forEach(([value, words]) => {
      const o = document.createElement('option');
      o.value = value;
      o.textContent = words;
      q('koZone').appendChild(o);
    });
  fields.forEach(k => q(k).value = cfg[k]);
  ticks.forEach(k => q(k).checked = cfg[k]);

  let newPic = null;   // null = leave the picture as it is
  q('picNote').textContent = load('kdsBannerPic', '') ? 'A picture is saved.' : '';
  q('pic').onchange = () => {
    const file = q('pic').files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        // shrink so it fits in the browser's storage
        const scale = Math.min(1, 1000 / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        newPic = canvas.toDataURL('image/jpeg', 0.8);
        q('picNote').textContent = 'Picture ready. Tap Save.';
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };
  q('removePic').onclick = () => {
    newPic = '';
    q('picNote').textContent = 'Picture will be removed when you Save.';
  };

  // shortcuts: this page is filled in ready to add
  let links = [...cfg.links];
  const here = new URL(location.href);
  here.searchParams.delete('sid');
  here.hash = '';
  const heading = [...document.querySelectorAll('h2, h1')]
    .find(h => !/kerrydale street/i.test(h.textContent));
  q('linkName').value = heading ? heading.textContent.trim().slice(0, 20) : '';
  q('linkUrl').value = here.href;
  const listLinks = () => {
    q('linkList').textContent = '';
    links.forEach((link, i) => {
      const row = document.createElement('div');
      const del = document.createElement('button');
      del.textContent = '🗑️';
      del.onclick = () => { links.splice(i, 1); listLinks(); };
      row.append(del, ' 📌 ' + link.name);
      q('linkList').appendChild(row);
    });
  };
  listLinks();
  q('addLink').onclick = () => {
    const name = q('linkName').value.trim(), url = q('linkUrl').value.trim();
    if (!name || !/^(https?:\/\/|\/)/i.test(url)) return alert('Add a name and a page address.');
    links.push({ name, url });
    q('linkName').value = '';
    listLinks();
  };

  barButtons.forEach(([name]) => {
    const label = document.createElement('label');
    label.className = 'check';
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.value = name;
    box.checked = !cfg.hidden.includes(name);
    label.append(box, ' ' + name);
    q('shown').appendChild(label);
  });

  // which smiley each reaction shows
  const picks = Object.assign({}, cfg.reactionPicks);
  q('reactionPicks').textContent = 'Loading the forum\'s smilies...';
  fetchSmilies().then(list => {
    const box = q('reactionPicks');
    box.textContent = '';
    const codes = Object.keys(list).sort((a, b) => a.localeCompare(b));
    if (!codes.length) {
      box.textContent = 'Could not load the smilies. Try again on a forum page.';
      return;
    }
    Object.keys(reactionNames).forEach(kind => {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;align-items:center;justify-content:flex-start;gap:8px;margin:4px 0;';
      const name = document.createElement('span');
      name.textContent = reactionNames[kind];
      name.style.cssText = 'width:90px;flex:none;';
      const pick = document.createElement('select');
      pick.style.cssText = 'flex:none;width:auto;max-width:170px;margin:0;';
      const auto = (reactionGuesses[kind] || []).find(c => list[c]);
      [['', 'Automatic' + (auto ? ' (' + auto + ')' : ' (emoji)')], ['emoji', 'Modern emoji'],
       ...codes.map(c => [c, c])].forEach(([value, words]) => {
        const o = document.createElement('option');
        o.value = value;
        o.textContent = words;
        pick.appendChild(o);
      });
      pick.value = picks[kind] || '';
      const preview = document.createElement('img');
      preview.style.cssText = 'height:22px;min-width:22px;width:auto;flex:none;';
      const show = () => {
        picks[kind] = pick.value;
        const src = pick.value === 'emoji' ? '' : list[pick.value] || (auto ? list[auto] : '');
        preview.src = src || '';
        preview.style.visibility = src ? 'visible' : 'hidden';
      };
      pick.onchange = show;
      show();
      row.append(name, pick, preview);
      box.appendChild(row);
    });
  });

  q('pageCode').onclick = () => savePageCode(q('codeNote'));
  q('backup').onclick = () => backupSettings(q('backupNote'));
  q('restore').onclick = () => q('restoreFile').click();
  q('restoreFile').onchange = () => {
    const file = q('restoreFile').files[0];
    if (file) restoreSettings(file, q('backupNote'));
  };
  q('testPicks').onclick = () => {
    host.remove();
    picksReminder(true);
    const note = document.querySelector('kds-picknote');
    if (note) note.scrollIntoView({ block: 'center' });
  };
  q('testDate').onclick = () => {
    sessionStorage.setItem('kdsTest', '25-05');
    location.href = '/';
  };
  q('cancel').onclick = () => host.remove();
  q('save').onclick = () => {
    fields.forEach(k => cfg[k] = q(k).value);
    ticks.forEach(k => cfg[k] = q(k).checked);
    cfg.links = links;
    cfg.reactionPicks = Object.fromEntries(Object.entries(picks).filter(([, v]) => v));
    cfg.hidden = [...root.querySelectorAll('#shown input:not(:checked)')].map(b => b.value);
    localStorage.removeItem('kdsNightPick');
    try {
      save('kdsSettings', cfg);
      if (newPic !== null) save('kdsBannerPic', newPic);
    } catch (e) {
      return alert('Could not save. Try a smaller picture.');
    }
    location.reload();
  };
  document.body.appendChild(host);
}

// the forum's account panel (profile, messages, notifications, display mode, log out), which its
// top bar opens: still there with the bar hidden
function openAccount() {
  const close = () => { if (toggle.textContent === '✕') toggle.click(); };
  close();
  const button = document.querySelector('.topbar-drawer-toggle');
  const menu = document.getElementById('menu');
  if (button) button.click();
  setTimeout(() => {
    if (!menu || !menu.hidden) return;
    // the forum didn't open it: show it ourselves, with its close buttons and backdrop shutting it
    const scrim = document.querySelector('.account-drawer-scrim');
    menu.hidden = false;
    if (scrim) scrim.hidden = false;
    menu.classList.add('is-open', 'open');
    document.querySelectorAll('[data-drawer-close]').forEach(el => el.addEventListener('click', () => {
      menu.hidden = true;
      if (scrim) scrim.hidden = true;
    }, { once: true }));
  }, 400);
}

// ---------- Stand Shy (mini game, ☰ 🍫 Game) ----------
// A fairground shy: a few fans at a time slide along the rows of a stand (the seats stay put) and you tap
// where to throw a Mars bar, a pie or a cup of Bovril. Away fans score (back rows more), Celtic fans and
// stewards cost points, the ref is a bonus. 60 seconds a round, fans speed up as it goes.
// My own pictures can go on the away fans' faces (Faces, kept in localStorage kdsGameFaces as small
// square JPEGs). Best score in localStorage kdsGameBest.
function openGame() {
  if (document.querySelector('kds-game')) return;
  bar.style.display = 'none';
  toggle.textContent = '☰';
  const host = document.createElement('kds-game');
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `
    <style>
      .wrap { position:fixed; left:0; top:0; z-index:2147483000; overflow:hidden; background:#1b1d1b;
        touch-action:none; user-select:none; -webkit-user-select:none; font-family:sans-serif; color:#fff; }
      canvas { position:absolute; left:0; top:0; width:100%; height:100%; display:block; }
      button { font:inherit; cursor:pointer; -webkit-tap-highlight-color:transparent; }
      .x { position:absolute; top:.5em; right:.5em; width:2.2em; height:2.2em; border-radius:50%;
        border:2px solid #fff; background:#0006; color:#fff; font-size:1em; padding:0; }
      .items { position:absolute; left:0; right:0; bottom:.5em; display:flex; justify-content:center; gap:.5em; }
      .items button { padding:.45em .7em; border-radius:1em; border:2px solid #fff8; background:#0007;
        color:#fff; font-size:.85em; }
      .items button.on { border-color:#ffd54a; background:#018749; }
      .items small { display:block; font-size:.75em; opacity:.85; }
      .menu { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; background:#000a; }
      .menu[hidden] { display:none; }
      .card { width:min(20em, 86%); max-height:90%; overflow:auto; background:#fff; color:#111;
        border:3px solid #018749; border-radius:1em; padding:1em 1.1em; text-align:center; font-size:1em; }
      .card h2 { margin:0 0 .4em; font-size:1.5em; color:#018749; }
      .card p { margin:.4em 0; font-size:.9em; line-height:1.35; }
      .card .big { font-size:2.2em; font-weight:bold; margin:.1em 0; color:#111; }
      .key { text-align:left; display:inline-block; font-size:.85em; margin:.3em 0 .6em; }
      .key div { margin:.25em 0; display:flex; align-items:center; gap:.5em; }
      .dot { width:1em; height:1em; border-radius:50%; display:inline-block; flex:none; border:1px solid #0004; }
      .card button { display:block; width:100%; margin-top:.5em; padding:.6em; border-radius:.7em;
        border:2px solid #018749; background:#018749; color:#fff; font-size:1em; font-weight:bold; }
      .card button.plain { background:#fff; color:#018749; }
      .faces { display:flex; flex-wrap:wrap; gap:.5em; justify-content:center; margin:.6em 0; }
      .face { position:relative; width:3.6em; height:3.6em; }
      .face img { width:100%; height:100%; border-radius:50%; object-fit:cover; border:2px solid #018749; box-sizing:border-box; }
      .face img.cut { border-radius:.4em; object-fit:contain; border:0; background:#e7e7e7; }
      .card .face button { position:absolute; top:-.3em; right:-.3em; width:1.5em; height:1.5em; margin:0; padding:0;
        border-radius:50%; font-size:.8em; line-height:1; background:#c62828; border-color:#fff; }
      input[type=file] { display:none; }
      .pickon { display:flex; gap:.5em; } .card .pickon button { margin-top:0; font-size:.9em; padding:.45em; }
    </style>
    <div class="wrap">
      <canvas></canvas>
      <div class="items">
        <button data-item="bar" class="on">🍫 Mars bar<small>points ×1</small></button>
        <button data-item="pie">🥧 Pie<small>big · ×0.75</small></button>
        <button data-item="cup">☕ Bovril<small>small · ×1.5</small></button>
      </div>
      <button class="x" title="Close">✕</button>
      <div class="menu"><div class="card"></div></div>
      <input type="file" accept="image/*" multiple>
    </div>`;
  const wrap = root.querySelector('.wrap'), canvas = root.querySelector('canvas'),
        menu = root.querySelector('.menu'), card = root.querySelector('.card'),
        fileInput = root.querySelector('input[type=file]'), itemBar = root.querySelector('.items');
  const ctx = canvas.getContext('2d');
  document.body.appendChild(host);
  const oldOverflow = document.documentElement.style.overflow;
  document.documentElement.style.setProperty('overflow', 'hidden', 'important');

  const items = {
    bar: { time: 0.4, reach: 1, points: 1, splat: '#4a2a14' },
    pie: { time: 0.52, reach: 1.35, points: 0.75, splat: '#d9a441' },
    cup: { time: 0.32, reach: 0.8, points: 1.5, splat: '#5b3316' }
  };
  let item = 'bar';
  root.querySelectorAll('[data-item]').forEach(b => b.onclick = e => {
    e.stopPropagation();
    item = b.dataset.item;
    root.querySelectorAll('[data-item]').forEach(o => o.classList.toggle('on', o === b));
  });

  // ---- my pictures for faces ----
  let faceUrls = load('kdsGameFaces', []);
  // who my pictures go on: 'away' fans or the 'board'
  let facesOn = localStorage.getItem('kdsGameFacesOn') || 'away';
  let faceImgs = [];
  function loadFaces() {
    faceImgs = faceUrls.map(u => { const i = new Image(); i.src = u; i.cut = !u.startsWith('data:image/jpeg'); return i; });
  }
  loadFaces();
  // each picture cut to a centred square, 128px, so a dozen fit easily in localStorage
  // A cut-out head (a PNG with a see-through background, or one on plain white) keeps its own shape:
  // the background is cleared, stray bits (an app's watermark) dropped, and it is cropped to the head and
  // kept as a PNG. Any other picture is cut to its centred square and drawn in a circle (kept as a JPEG,
  // which is how the game tells the two apart).
  function cutout(img) {
    const k = Math.min(1, 400 / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k));
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0, w, h);
    const data = g.getImageData(0, 0, w, h), px = data.data;
    const edge = [];
    for (let x = 0; x < w; x++) edge.push(x, (h - 1) * w + x);
    for (let y = 0; y < h; y++) edge.push(y * w, y * w + w - 1);
    const clear = edge.filter(i => px[i * 4 + 3] < 40).length / edge.length;
    if (clear < 0.6) {
      // no see-through edge: is it on a plain light background?
      const near = i => px[i * 4] > 225 && px[i * 4 + 1] > 225 && px[i * 4 + 2] > 225;
      if (edge.filter(near).length / edge.length < 0.7) return null;
      // clear the background from the edges inwards (white inside the head, eyes and teeth, stays)
      const seen = new Uint8Array(w * h), todo = edge.filter(near);
      todo.forEach(i => seen[i] = 1);
      while (todo.length) {
        const i = todo.pop();
        px[i * 4 + 3] = 0;
        const x = i % w;
        for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w])
          if (j >= 0 && j < w * h && !seen[j] && near(j)) { seen[j] = 1; todo.push(j); }
      }
    }
    // keep only the biggest solid piece (the head)
    const label = new Int32Array(w * h);
    let bestId = 0, bestSize = 0, id = 0;
    for (let s0 = 0; s0 < w * h; s0++) {
      if (label[s0] || px[s0 * 4 + 3] < 128) continue;
      id++;
      let size = 0;
      const todo = [s0];
      label[s0] = id;
      while (todo.length) {
        const i = todo.pop();
        size++;
        const x = i % w;
        for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w])
          if (j >= 0 && j < w * h && !label[j] && px[j * 4 + 3] >= 128) { label[j] = id; todo.push(j); }
      }
      if (size > bestSize) { bestSize = size; bestId = id; }
    }
    if (bestSize < 200) return null;
    let x0 = w, y0 = h, x1 = 0, y1 = 0;
    for (let i = 0; i < w * h; i++) {
      if (label[i] === bestId) {
        const x = i % w, y = (i - x) / w;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      } else if (px[i * 4 + 3] < 128 || label[i]) px[i * 4 + 3] = 0;
    }
    g.putImageData(data, 0, 0);
    const cw = x1 - x0 + 1, ch = y1 - y0 + 1, f = Math.min(1, 160 / Math.max(cw, ch));
    const out = document.createElement('canvas');
    out.width = Math.max(1, Math.round(cw * f)); out.height = Math.max(1, Math.round(ch * f));
    out.getContext('2d').drawImage(c, x0, y0, cw, ch, 0, 0, out.width, out.height);
    return out.toDataURL('image/png');
  }
  function shrink(file) {
    return new Promise(done => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        let cut = null;
        try { cut = cutout(img); } catch (e) {}
        if (cut) return done(cut);
        const side = Math.min(img.width, img.height), c = document.createElement('canvas');
        c.width = c.height = 128;
        c.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 128, 128);
        done(c.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => { URL.revokeObjectURL(url); done(null); };
      img.src = url;
    });
  }
  fileInput.onchange = async () => {
    for (const f of fileInput.files) {
      const d = await shrink(f);
      if (d) faceUrls.push(d);
    }
    faceUrls = faceUrls.slice(-20);
    try { save('kdsGameFaces', faceUrls); }
    catch (e) { alert('Not enough room to keep that many pictures'); faceUrls = load('kdsGameFaces', []); }
    fileInput.value = '';
    loadFaces();
    showFaces();
  };
  function showFaces() {
    card.innerHTML = `<h2>😀 Faces</h2>
      <p>Pictures you add go on the away fans' faces. A cut-out head (on a see-through or plain white background) keeps its shape; any other picture is cut to its middle square and shown in a circle.</p>
      <div class="faces">${faceUrls.length ? '' : '<p>No pictures yet.</p>'}</div>
      <p>Put them on:</p>
      <div class="pickon"><button data-on="away">Away fans</button><button data-on="board">Board members</button></div>
      <button class="add">Add pictures</button><button class="plain back">Back</button>`;
    const box = card.querySelector('.faces');
    faceUrls.forEach((u, i) => {
      const f = document.createElement('div');
      f.className = 'face';
      const img = document.createElement('img');
      img.src = u;
      if (!u.startsWith('data:image/jpeg')) img.className = 'cut';
      const del = document.createElement('button');
      del.textContent = '✕';
      del.onclick = () => {
        faceUrls.splice(i, 1);
        save('kdsGameFaces', faceUrls);
        loadFaces();
        showFaces();
      };
      f.append(img, del);
      box.appendChild(f);
    });
    card.querySelectorAll('[data-on]').forEach(b => {
      b.classList.toggle('plain', b.dataset.on !== facesOn);
      b.onclick = () => { facesOn = b.dataset.on; localStorage.setItem('kdsGameFacesOn', facesOn); showFaces(); };
    });
    card.querySelector('.add').onclick = () => fileInput.click();
    card.querySelector('.back').onclick = () => showMenu(false);
  }

  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const skins = ['#f1c7a5', '#e0ac85', '#c68863', '#8d5a3b', '#f5d6bd', '#eab894'];
  const hairs = ['#2b1d12', '#5a3a1e', '#b5651d', '#d9b26a', '#777', '#111', null];
  const awayShirts = [['#e8731c', '#111'], ['#7d1f2b', '#e8c25a'], ['#c62828', '#fff']];
  const kinds = {
    away: { points: 10, say: ['Ya dancer!', 'Get in!', 'Splat!', 'Bullseye!'] },
    home: { points: -15, say: ['Oi! Wrong end!', 'Watch it!', 'One of ours!'] },
    steward: { points: -25, say: ['Oi! Out!', 'Right, you!'] },
    ref: { points: 50, say: ['Ref! 🟨', 'Booked!', 'Never a penalty!'] },
    board: { points: 20, say: ['Sack the board!', 'Resign!', 'Get out!', 'Invest!', 'Splat!', 'Spend the money!'] }
  };
  // the board: six made-up members, each with their own look; their hits this round (damage) show on
  // their faces: 1 red cheek, 2 black eye and messy hair, 3 two black eyes and a plaster, 4+ bandage and stars
  const board = [
    { title: 'The Chairman', skin: '#f1c7a5', hair: '#e2e2e2', style: 'sides', glasses: true, suit: '#2b2d2f' },
    { title: 'The Chief Executive', skin: '#eab894', hair: '#5a3a1e', style: 'slick', suit: '#3a3532', mood: true },
    { title: 'The Finance Director', skin: '#f5d6bd', hair: null, style: 'bald', tache: '#6b5a4a', suit: '#262626' },
    { title: 'Head of Recruitment', skin: '#e0ac85', hair: '#2b1d12', style: 'short', beard: true, suit: '#3d3d3d' },
    { title: 'The Club Secretary', skin: '#c68863', hair: '#777', style: 'curly', glasses: true, suit: '#2f2a26' },
    { title: 'The Non-Exec', skin: '#f1c7a5', hair: '#b5651d', style: 'combover', suit: '#33302c' }
  ];
  board.forEach((m, i) => m.id = i);
  // The Chief Executive's own faces (cut-outs sent by the user), least bothered to most: grin, taken aback,
  // eyebrow raised, sulking, raging. Each hit moves him one face along; stars count the hits.
  const moodImgs = [
    'data:image/webp;base64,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',
    'data:image/webp;base64,UklGRl4bAABXRUJQVlA4WAoAAAAQAAAAkQAAswAAQUxQSAkLAAAB36e2bRvG5f/HSzJHxDqAE5TumU9ggmECppFMFVFI9x/Y554JIvo/AdKi+lhwb8FGVbWBtSK6gVmYSeYKiDA5+uAsF/wP38h8gjjj5rzCeEZGvOGxI9+LWLDzldZwd7Mhc3IzK8qVXwDUvgMAkh2DQds2gmL+sO9vNz2CiJiATihN0StduWyal91+stpCC1lt047HKs3K2f/dDIZ8mWxj4Nva9rSRtm07DhmSSpq7b2aGpb8X4L4n73nm5i4Og+3Yks7jhuprdBw50xExAXZt21YdSdr7XHpwnx4/QXBEMbPV4KHFP9H974wRId1jRGVICTfsiJgAnC7xowoYMcbkZSnG5hAMgiAockvoj1jnQlWXRRg9Ghttt9xUXRtDGwAyK1SAdEWzGqe+iW1dhotpIad6Nl9W23o7u33YAyTzAZjYte2wWc52Q114K8aRJKw7VNV2v7n81/39/oBMEgDVz+9/fLXpuzZW3ghJEP8vKJoP3eYjD///72MCSCaOhIJ+/PDLj263nXdWLAEonggACAYh1KEuvfc8RIBkygAp2mm5+/LLbe2tIWAEx3tAcE0dfFlahSCkvVyub2+uLzdtsBQreI16SMk3XTNCjNFSRTIMt198fD5FB2XuQBxV6Lw/rB8/KvPYBSOTQ1KlOfvo45uhNIAQjjh6FIKfTCdjttt9AJgYAH5z++Hdzh1UICLop4KKvBwV3XazPQipde3lxx9cRiQVK6rob+YMjmG/WleWEAKsth9/ejvYA8RA8abnjpTVi60HmQQqELYffHy9KaEEQLzxFBzYzFe7JoBMABDG2y+/PItIiYZ4O8lo6KrdvmqF06dprr/87rMzURpC8fZmucVw2K2aeGIkbJyW9bQqJgVOnq4e564pBHybVM1qWdrCIuH0FQmuateXkwX4tijENfOmdURCCglAis3NLjqonghM3Q1z50UE70pSQjP0tTU4SQLVOK5iYb3gHeq8r/q2bQ3YP0qI0xytMBHvUipc3W6vlwnBvilDHBsrIN61Ir4ed+MFJPWLmtQ5ES94BztL6zN5sE8EskzMnJBoR0AY52B/BBEyId0ml48eT3OJ/RBB5yQh5cpH4+evpkIvCDjnytyRSUMxyp99fSqBxxMFQS6jkHoWJbtGPQDMfGAUki9EhGpVuuOx3TedxyAS8vX9I6ej+cXNsgM4BEC0cD9xBh7pIdngrCCPQnOdhYMdhQCqxiqYCcBvczX+OFLRdV4U+TyU3FfilyOCVY2nkYz4XLtddEeQKdbGEBlV6dptTX0x+KjgQGQ1I9ZbfTl5lZaKrAqO+yqCJyGEbDR1VjLDkuFQ40ub9bffTMhw8+knK4Kn8Vef34QchfPb2eCkRHF1tXI5krjduJNQUe/mwmcpLNviJFDpNisix9a02wjlCRCWXUSWhc1mcjhpc76t8gQ22019EhnOe5urctnUPIWfLmpjMmVLe3+acR0oeYII9TgCtmmNItNEwkltGQyYKVBP40MQZNpQJfEUriyzJQJzEoa6oGYKsPZwCoQY8kVLpZ6idFY0TyrG7YnjxTkjRK6dP5gT0Fgi23RBHcDnCeKD5EtdKQXxfAIsKwNlpmAKCccAKMZekG/rWeJoNktHMFd0pogCfRbhmq4iMl4UjeBY1iuPnLsyWoDPMzFazZkpaoNj7So65oyhPEZRDI1z0ExRIb44BgiraImMs4rF8wiEWBmA+ZJy6gV8BlTqriRyTtcPFs93w1Ai71KU5ojxpHWZU1o5Ii+CMGtMjw88QqZE5vcPCn2OM4jkLZkQIMJXELGYNiZvVsZdkQ76Crnxd8vFMW/u4oeff74Lr3DPfvFqs3iTNfiLX/z5L7/9uABBuVc/+261ioK8m+byu9/86ZdnFKHyG7/+xauCyD2ZP/vR93IPosOjb0zkkH+BRaEK0GbbGA0vQBKE7gCuqiDHc+D/xY8GmB8ong1O/y6R3cQMhjORWfz3CvmbFoXTmQDYZS/l39sA8jwgaIu1DXVFvCSXJRRV+YIgOE51KPwLAmA7NN4bfTkobL1qCi94SYqvY2H5olApa2NeEgTgS7w4xYRoZ0ZE08YzQoBa22+b6O1cIHzj42Y2C1HnAmCrNtu9f90I56Ou4qP2/Z/u2nNBgH+djXT/l79ufDgPaH77rwvH+p9/uGzsPAC62YfSId3fi7U8D9zuLocD9nuGoOeAGBbXLwGlqu1acw6wq+e7CQSCYZnD8IkIt4sL0kDAzuugwQPU3lRTOIFQmZfa29BRodlYhoel3wymoQNi22aEHuBqvRaGX50VxP8TCPPFhePgmXcOn6GON48ROWgiQqvyIQD3zdVjZ6ZBA9qdPQL0gKRm96QEHAfNH9Z5Dj5EZbgYOzdoxnbVjPEV9X//jLmD2YD5WN3wAtBnJP1r2zrJNEyCoq8+Lb9OCp/Xh8Xlnc9pyhIQN1fv9l93IL6ybS9vBk8OU3P16XY/CZieR5i4WUprGhgBbf3pX/MLT0BxrLKbtxPlvYaEsM279zbGSQVg3C6zOgiDKWsXi/myfZrBQfU4KCm+/v0fPuwiOBDYvnu9bEdTkBEn1/S73/z2deOGQvd/vkFJQDjq7V//8qHBQMawXpYAwKOQbBeLigWzoKaycUaT4bjkw7/uQ8wD6ypz6KFCHw51cxgEa5oxekmkVDU2fSJs46eg9QL7sm3MUgdEv/QTUD0AsLd13yWP6rbrIkM/CdV69ki8CH/VPgXUCwCHuG0tJg6ob92oP5LqXZM8xWozytFbWvbsxQWypEHVLly4Hilkz6ZS2rC5yTP2Bwjx0SSjWcKirWdP0CNSXT6e0MiENcv9BdUfUF07fk46ly5bLHK4PkHqps9cJktWF+fNGOgV0SF/lJuUJjM1N3AQ+qW9fauMMiVJFufrCdF3V7tvZAJMCTI2zJ/+jFDfKB+z0gCz9BxQ73bP0H/icPjms44ApMRQ7WpuyP4BsZpkRhFGpkSNqKkri1Mg6sUmFyBkacHDYzJGcZLSrGYHE0wJCdB//PW/B7wlQHf7qSgNhFk6uiKa/SPe3mz1sVIOEnCpUDNN0VHeHmfjn63cgyHEJYJWtMs6QqcDqpysEgSUAiFnEVYexCkBvpusJ1Hw9EjLSsQOJ06i64MlWSCFpqI9IIU2FuYg0unRFPyu4ulJYrcu9wLq5DKi2TZCEkPXNKTEU6PVm5VnCqjUaaO5CEqnRB3my1pJeDp+9RO7J/i45+lEv7v0j4lUEvNPvCTVBHR2IonN5foJkUyBuRyLJArCeBoO4f6yLBICwgyxwFNCPAVvFp/CFCmBAs1AUagE6ATgPm1fILnBjf4xKSj0P4mt7qcOtLRYmLUxIGAEEXtFE2JZlkguE+yqToYSQfN9kmSL6EcElBjA8HKcG80BFCOzvkgdipwikkwX7JUCSBCUHPsQAZkjki2/++aLSS4JmQwAjyUTQt1JABNFh+tX35rCZcwEUnDgEQQgdl1V10YIqTaDq5ri6VgyRxCm3H0xi5LCZr1qJaScQOz89aooH4+dzARHEnIZgGj8nCA6WXP373ltEFMGZJSf1ZhXmj5/VDia4QFC9hkBkHOq7j/OXBVBIfV0TvvXH1Y+z5gVk4KZAEHEwxRhoauW97N6nMFhOKWcdxdXH94tVWkFhJIAFDBY6Or17G43mRKwgSCRALBup2k8e//9XV8Hg6cp+Ga/XtzPd/mrMQBCAwGApCY8XZ1fbMehj8EyHR7b5hAtH00IgJRhYEkQmgATx7lvguj+/8EDOQBHSIaTBABWUDggLhAAALBRAJ0BKpIAtAA+YSiQRaQioZaKdfhABgSghwAYnyhrg9dClcIuENuAf2I9UH60/tj7tnpB9AD9YutC/bP2AP2K9Mv9mfgr/cD9sfgQ/lf9n/+2UO/qB8ael3iLvZufm9ruSEIdG3RVdYF/nf9l/2/9891r/S/9Xnv/Lv9J/5PcE/j39S/6n917SP7Z+w1+sKTYxmMfo3xmT8CPNL7SmrydmNAAsuM15JMlNT3Uv2VxQzvpZWAyPZ1kj/N2xrUv5kHQxC4gvM8yRAE+LKYd9Wt26pt08o/pmQwGb9cbwpP8Ul6ITXpFPnoh6YN5nr6nqfSErJWPo6OdtFYLXD9TNHxcPpbpFmODnq+WUMQeRbqQoBMRfs+k6uwcXKgoYobxjOL4OiZj2cOPgTwp9HdZZ5WVcXY0ySzc8El5fGaVmXiqA8612Yy+mE+zdrq0LxBADjjUIogYMXFGiTM3KGSr5XnXBJM+S+zy/dumZSKF6Kee1oopmcIwkXIa2GFHWfHwcO8E7B7UzSWOe5BLN/O7xe1mPCyl77F3CdAzEaouPN8xwD74+Mt4c0OuM/dYJ8zRaCw2/d59AraugrGrq9ox9ax44hC2Q6i0ZMmcug0S1I0/oT5Jti89w8u7PJMPbljxzcosXhTa6bWsZfL1OBY15OlLoNmUy47/rOMwqmloeljeYdpbDjMlwXQY6Dh1AJruXyqlQHXNVkuSklAvpXTtHXdyj2dHQbDQYX5mfdcuKaSQcblvvQD9sCa/dblBEZhnw7wJRYC+EmNMZmHiYsLuJojKnd39dQxBOyA7fcQpcmYVu6wffmLtPfy5yivJsqlTFUDyGIH51JHVQEdQLHEH3YAR3W5GozKMF5CYkqYNlYSXVzs+jMggAP7f6COzsvGoATsu3xmIFuBT0taj64S+NzV0psxZmOoY15SzVpDTQluhZPBnCTbdpXEpEvHT/LRbtPDPlt4SgXgnBLFy56kdtm4DU2voAvq8NMoJM8SFf1WRbiyurU5HfDMx/THklAWS47izAve3/wxEtOqfnGKSuJ0LWBe0Gt9zDPxy1HLQutIEHuMqP8oi8m9aRMyBGz/wwveMOzr6IC3hLH3XR1YiDKVzHJ5Pfsj4BQSTd1853IvG1sAJKVysP9cgd+2w8N2CGKfT0eGbaf9T1lT/wj7Kv7NkbEQaCi+U0x6Do+hHC+kQGWiWllzn6FG1F3SzAvI8lKVrpv8SOICfefSpngaWgmn8H1/KsxRo8yZdNaY+BzaQCUEC+lo1z9fmNYSV0Wxi++DQoeR102UhZCtIhUdP7KQ6A/PDZkoTDpUm9RUv8qefwvyFpcQsiNzTEwuRbxXmYilYEs1yS3vpkANv/ocn6DRfWm/T/31RmrOP4A7B1I3Uh02fR4ittqcFjwTnv3jsX4c8wvh4VRbX85ji789C6dndad2M55HmOpw7kpUP815w7HoI/Det1Xix5rn4k+eYa7IQZmxPJjjXbfe02mq8Xxi6OAA9bw4e5oJH83QUMjSGu5Go9kycYxdENLHOa/EXx4CK/XwGMLaqODKZgi8kza8g4o68MCKq+gLtAuzBS9o9lAbT8eqwPRW0VNKHjRItm1f00kHQ9WvXOlY9xYBLWzsV4F9vBmcInhkrw/EHWan5OxEAC3DbpN3uKOyoiHKcGbgRD3N/p7E/+GQ/gR/1j55dDfkkliuTJ1X6nGxZn8F6ksM8+3D9HSZotR4vlf7C6mUEVPpywBmRv6UJbeMyG5Kw8tM/JtoYvhrwY7b0G5yJ7+j8649+1yyiXLFTiUXx7dj+VpBJ/I3PJmr7QsV5unXHBRu0GtNcvmTpNegonw3f1FCi/uw4Sc7A40/d4+2KoeKhNETO30DAmDbvjpltG/aI0h4hbP7LrZ1B85Ox4yTuwQFUDXs8LX9wKRsKRMB+Z8ke+/v2HTRW9IiHlFPbEPxZqwDJJFJ8LZxZgqTamDjkGj0eAAQfX10tPoCyb836fsqE0SUNkORUYUwy2f5EBl/WBYDRX7gVwL+LuKVnYQRgThrkmaZ4HoX5wAN1hw62RMExazm+FV3kvV6dmblRTO1DAflDFMu0xeEb5ID0I97UIILOrBQ8F4tEds4AJyWhyi0Ijqu9g7lLZScab683nX35upfCcVtFwaG7SZ15cguMYS+FESxEDvrT7wY5ZCc5WrZuq4RfDH+bhGCCGe287KH/bVYxAieGg5srZPW+gGCM+UbdLWavAAehQL9X85DNBxGcA1bmimmKF67yBUmAf59+0CMao6ODOkAuwWtkoYH8uZfAk0opP5McGQPoC533K47fql+1w+Zo0OoKGBKz4tAJuK+5oJVrhPpz0Uh5yYpAJ8XRZyeO9PIWqaKMfSonJkKqCn00mlMEX5ZqrLZT4sre/tNuMvt1pz/86b0vQ1GYYkKN3Orw7+lQTJ1HD7vK98LezqCoOaRMH+SuXGoj2szdOIqaI5wPYdz16SCEgtX8e0oJT3vSlyLWMl9MGwPYyvGPE3Zc/vYoHQKbpVy7krI4zsaoZfu7S1koTyQX2aHaDYOacSAkG1AnJwMhqS3gDT7DKzfalG/8upPgY7bLp2nddyktTAvJyM+R6keotswuZKx1txcc7HSGorf/xL8CskkNAuBbgkEL8LbNr6Izcggp7M1T4Wo+6E3LPbHxMIohZjAX1xmQx3DNTkjhTZgX4n7K5fNgIVPo07pwgTytT/FZ+ebt/aJejTxxQFz6IcFgi39BHQbptXCQs0eyKg/hZR9wjSYDixDvov7BOPF4rYoG7aP1EehWlYftBCn3S0MiM4zBBLP96TK1JvvbHQ86xTI1O5rKMLRivpGbHtV/fvBYtXGitNkh+wGo6tEXxiKz2gqPiD/cBXFcMYFVS+oz0WsAdFBVzOEjJ4h3YL23uZP0c8O1Ahp1ataL9egxsJpXDl/bPcaFZseLEb6z8n53gTaJJVMxJhvrrIT3hapxou4AArFjKt4bZPvA+E2Kt8mix4c4Zsa1BxMUMO1mE+PfKrSFGp6jA2cgpGmxqDukVBxaazg16hqDYXXSnguNbk6eoyhBzbyMMNf3zxxo9ySU///xjgGMKOjBmDj8SBGzlkZe6azvussf/vU+MK2vdd1ZlMk6ksn63V1Ifb9b+y+/IEuBgS8NIrm9ALvYd/6stdHyg8K/S84l9jKy25LF1LlAq+klpjr3GIwRclEGWHuLq79wWojiu/B0Xdau9B2Cq5NRRqPzmZK2s2O8bOl3E/ajg7C5FoCCjo3J/RXYWJgeCRcHbYFRJXD8522gW1v1aauSWuDVeuXtsas8GXzl469ecj8Hz/ccfbZ+wQMz+wDfKygC3uzm8JTZF5hU687ft1jp1Jmn1XOiiGnQi+KMTq6/9Re8rIvTeT+oPVExjr/jNlyFpW760VrzfFuJyjdT7m20rVgpbcnfpAt6nYD950dDhlYO34J5OpDm3q931ybjUFUBhWiQ1urXJsf0z/HONwopieXO+KSVT5R6CYUk12cCUwM9oubZEGgUZtAytyGH4Ws6gG/vndB1n9ejzu183zQ2/+y7mXEmsXbF+hzXodphy/tVCgsKy5ctqA+fFD42b/eicHAkFoH6EZBP7op/TVbJIiv9LzJDufBPyDZwb00JVKsfWyQ5UW+Eb0vTTW5RCFCRNynFrXRT/nh1uwxbhHR59VheIZJhG6+dxigrH2EcI30028CcuscEKT9IdY1WZRe0erToWScrds5tiZ3Oflca2cGf5bRj4IDHeLttX/kG4NqCoRfx5piPIIvZihpQ7clE9OrnFqH34VMsKlLotU5W7TjIK7/HMH/z5lonsK4RmTp8l2M8i7/muA37IeemDmqEtVEa7DrMRyh48kZQGN05P0w2e0ydigs4xXAIdcDy2kXzqRMOwKQMNbEVy2pYn7wDqr1/gGLXssQ+ZYZkn8pxv96cSFerf4BCO5a3qS5NHBorfOG4mxkMeEIQj/0gLVxL/OfWjKzUeOKsW9VZLkgDjLYm0mJJtmyBAesdTyn5kA1DARG/negDD2+Sl0yDvZ0ineFREqrd+7c+/uezJBVIjeFQqRZC6nX2x89GDaq283Hmhv9nQN1mDy9h5MjurHJVlXwM9n5ASGRHBdWqsnfqiYd6KVrLKTProgtxYDfMS4H5p0e12Ne1tQZguZmYmCV+w+9Y16wdeiS87vsyBmcx5FedQ/XWqF5vtSofk1VbOXPHzXs2dqJIzf45bb+LDXc/iZKqCO9XUGR5dRkJSyde8rCL4giI9QwzNFUh+NUa1FFiYW/d4V9EdfdF1BkB+BazXF4cfpQqIVRgkEEuqHKyJJz2wsT2glgE1yERUxGZ2TkIpeJJbAP0e23uXL/eYo3B/+EtP//6fRngAudaXmin/IFz+87eqYMgypmRfXvbAz2T2S3z+siCKXeMI5+lwExU6BfcnBBEBMM9tFp9Bh6br/2h/rG37iT8Z3x1k0HiUpHMhH6DDotApzNNkqV+hUD7vFV3GR+DapicMy4wLcaH3O+m7jR5puhDeOoUKkezL4GWR2YC0KuOXptoZJ6ORFDHSA3NrVhWF4r/wb3bT26m6CL9Rnyljkcx2y/kgQ93Zuq6LqBQT3AJcaRHCnlRMS2W7Jfm87IBWxEtoHL8JumhlbDEGlzhcLVyx+NfVePzvAcmH08+pLFIGgnnQC6cH8XPpNwG8TDkiFjHNXeK1JR1EIaUmgxTw/vTUXUa9mzxSMq3MBIQNG/AYv/1Tnb76byf3z6R8UNJ8itDdf8KXgKMK0ei5lwAL6w/D14tVIYPijq5V9/9pH/oC4nlOzP0s01FM3GcNpODJTMXAsR5j4wdwXuTJc1OfgDnKnFbW3m2yONCoFbD/4f6Qb5NuWSxQ4sXVWOrmVELSt7DbifpFTEjRFqDRQRsdSgOiLQ4EfB45qF4TVkwCOXKXJ3RtQvmKj7fO0432hjJA2nYRsNjvdS6RQoi9CPnoxbGygcIZ6UnHLD16ddPioW9uhRcp1YuHTSicV+9T/BrtP0k0u0jGDBRsYSmSnsv/DymHJwrHkKbpf7DUMBMZoiXEnEFPMRHSvG7opYKin6lUQhtKMg3DvladDv3YKyA3929105vBW3zKDLVO7nK03cDX7SF5OvVGFeNJGn2kUncc018uAR24OJ2/svw+MK/D63zk+MrQSKQk4RK14IUbF/Gau0ZOBAolVr1qE8bYuu7KUwyAg888EAsz8A86UL/lhMVZe2hBiqyK8TXPhFS32Av3NZUtZ5XE1cimg++7Q67TBhQYj+x+FYsU55N8GEGlPtB0UxVKanmrnVX0n1aHoVludZzdqT/qtkGSPTnYDCwABR/xepha1h66ilk16VoID+FrNreHTx+Hp26Fr7gdrHkR1+cT6m8g0CxBTvZ+Evjyu3CP+Ke5Kn5jKrOSr/WtDO9rmeBJ+qZYFJKi2Uq7z+BPfzkqdacPlxXK1uQeWi4gqrdMuDyBAbe0KKqPIQcQzt/G3GY4bsPbzJn6dt//tiGJbtxZPRqz30NNyQfnqaOTT0AAAAA',
    'data:image/webp;base64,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',
    'data:image/webp;base64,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',
    'data:image/webp;base64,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'
  ].map(u => { const i = new Image(); i.src = u; i.cut = true; return i; });
  let boardHits = board.map(() => 0);

  // ---- sizes ----
  let W = 0, H = 0, U = 0, handY = 0, scale = 1, standTop = 0, standBottom = 0, rows = [];
  function fit() {
    const vv = window.visualViewport;
    const vw = vv ? vv.width : innerWidth, vh = vv ? vv.height : innerHeight;
    // the same size on a phone whatever the zoom (desktop mode draws the page small)
    const k = touchScreen && vv && screen.width ? Math.min(5, Math.max(0.2, vw / screen.width)) : 1;
    const box = { left: (vv ? vv.offsetLeft : 0) + 'px', top: (vv ? vv.offsetTop : 0) + 'px',
      width: vw + 'px', height: vh + 'px', fontSize: 16 * k + 'px' };
    for (const p in box) if (wrap.style[p] !== box[p]) wrap.style[p] = box[p];
    if (Math.abs(vw - W) < 1 && Math.abs(vh - H) < 1) return;
    // the address bar coming and going only changes the height a little: keep the fans where they are
    const keep = rows.length && Math.abs(vw - W) < 1;
    W = vw; H = vh;
    scale = Math.min(2, Math.max(1, (devicePixelRatio || 1) / k));
    canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale);
    U = Math.min(W / 22, H / 30);
    standTop = U * 3.2;
    // the thrower's hand sits just above the item buttons, the advertising board above it
    handY = H - itemBar.offsetHeight - 8 * k - U * 1.4;
    standBottom = handY - U * 4.4;
    layout(keep);
  }

  function newFan(row) {
    const r = Math.random(), t = (elapsed || 0) / 60;
    let kind = 'away';
    // board members not already on show
    const free = board.filter(m => !rows.some(w => w.fans && w.fans.some(f => f.kind === 'board' && f.m === m)));
    if (r < 0.05 + t * 0.04) kind = 'ref';
    else if (r < 0.27 && free.length) kind = 'board';
    else if (r < 0.5) kind = 'home';
    else if (r < 0.6 && row.i === row.n - 1) kind = 'steward';
    const fan = { kind, skin: pick(skins), hair: pick(hairs), hat: Math.random() < 0.25,
      phase: rnd(0, 6.3), duck: 0, ducking: false, nextDuck: rnd(1, 3), hit: 0, gone: false,
      splat: null, cheer: Math.random() < 0.2 };
    if (kind === 'away') {
      fan.colours = pick(awayShirts);
      if (faceImgs.length && facesOn === 'away') fan.face = pick(faceImgs);
    }
    if (kind === 'board') {
      fan.m = pick(free);
      fan.cheer = false;
      fan.colours = [fan.m.suit, '#fff'];
      if (fan.m.mood) fan.moods = moodImgs;
      else if (faceImgs.length && facesOn === 'board') fan.face = faceImgs[fan.m.id % faceImgs.length];
    }
    return fan;
  }
  // put a fan back in at the far end, behind the last one in its row
  function enter(row, fan, first) {
    const gap = row.r * 4.5, others = row.fans.filter(f => f !== fan && f.x !== undefined);
    let x;
    if (row.dir > 0) {
      x = first ? rnd(0, W) : -row.r * 2 - rnd(0, W * 0.25);
      others.forEach(o => { if (Math.abs(o.x - x) < gap) x = Math.min(x, o.x - gap); });
    } else {
      x = first ? rnd(0, W) : W + row.r * 2 + rnd(0, W * 0.25);
      others.forEach(o => { if (Math.abs(o.x - x) < gap) x = Math.max(x, o.x + gap); });
    }
    // a fresh fan: nothing (a picture face, colours) carried over from the one before
    for (const k of Object.keys(fan)) delete fan[k];
    Object.assign(fan, newFan(row), { x });
  }
  function layout(keep) {
    // three rows on a wide screen, four on a phone held upright
    const n = H > W * 1.2 ? 4 : 3;
    const sizes = [...Array(n)].map((_, i) => 0.7 + 0.3 * i / (n - 1));
    const sum = sizes.reduce((a, b) => a + b, 0);
    if (rows.length !== n) keep = false;
    let y = standTop;
    sizes.forEach((s, i) => {
      const h = (standBottom - standTop) * s / sum;
      const r = Math.min(h * 0.25, U * 1.7 * s);
      const row = keep ? rows[i] : { i, n, dir: i % 2 ? -1 : 1, speed: rnd(0.85, 1.15), fans: [] };
      Object.assign(row, { y, h, r, seat: r * 2.9 });
      if (!keep) {
        rows[i] = row;
        // a few fans a row: two on a phone, more on a wide screen
        const count = Math.max(2, Math.round(W / (r * 11)));
        for (let j = 0; j < count; j++) { const f = {}; row.fans.push(f); enter(row, f, true); }
      }
      y += h;
    });
    rows.length = n;
  }

  // ---- game state ----
  const best = () => +localStorage.getItem('kdsGameBest') || 0;
  let score = 0, elapsed = 0, playing = false, combo = 0, hits = 0, throws = 0, lastThrow = 0;
  let shots = [], pops = [], wallSplats = [];
  const roundTime = 60;

  function start() {
    score = 0; elapsed = 0; combo = 0; hits = 0; throws = 0;
    boardHits = board.map(() => 0);
    shots = []; pops = []; wallSplats = [];
    rows = [];
    layout(false);
    playing = true;
    menu.hidden = true;
  }

  function showMenu(end) {
    menu.hidden = false;
    const b = best();
    if (!end) {
      card.innerHTML = `<h2>🍫 Stand Shy</h2>
        <p>Tap where to throw, or swipe up with your finger: it flies the way you swipe, further the longer the swipe (the ring shows where). Hit the away fans before they duck behind the seats. The back rows are worth more.</p>
        <div class="key">
          <div><span class="dot" style="background:#e8731c"></span>Away fans: 10 to 30</div>
          <div><span class="dot" style="background:repeating-linear-gradient(#018749 0 3px,#fff 3px 6px)"></span>Celtic fans: −15</div>
          <div><span class="dot" style="background:#e6e01e"></span>Stewards: −25</div>
          <div><span class="dot" style="background:#111"></span>The ref: +50</div>
          <div><span class="dot" style="background:repeating-linear-gradient(45deg,#018749 0 3px,#c8c8c8 3px 6px)"></span>Board members: 20, then 5 more each time</div>
        </div>
        <p>${b ? 'Best: <b>' + b + '</b>' : '60 seconds. Go!'}</p>
        <button class="go">Start</button>
        <button class="plain faces-btn">😀 Faces${faceUrls.length ? ' (' + faceUrls.length + ')' : ''}</button>
        <button class="plain shut">Close</button>`;
      card.querySelector('.faces-btn').onclick = showFaces;
    } else {
      const isBest = score > b && score > 0;
      if (isBest) localStorage.setItem('kdsGameBest', score);
      card.innerHTML = `<h2>Full time!</h2><div class="big">${score}</div>
        <p>${hits} hits from ${throws} throws${throws ? ' (' + Math.round(hits / throws * 100) + '%)' : ''}</p>
        <p>${isBest ? '🏆 New best!' : 'Best: <b>' + b + '</b>'}</p>
        ${boardHits.some(n => n) ? '<p><b>The board</b><br>' + board.filter(m => boardHits[m.id])
          .map(m => m.title + ': ' + boardHits[m.id] + (boardHits[m.id] > 1 ? ' hits' : ' hit')).join('<br>') + '</p>' : ''}
        <button class="go">Play again</button><button class="plain shut">Close</button>`;
    }
    card.querySelector('.go').onclick = start;
    card.querySelector('.shut').onclick = close;
  }

  // ---- throwing ----
  // Tap where it should land, or swipe up from anywhere: it flies off in the swipe's direction from the
  // hand, and a longer swipe throws it further (half the screen's height reaches the back row).
  let swipe = null, trail = [];
  const at = e => {
    const box = canvas.getBoundingClientRect();
    return { x: (e.clientX - box.left) * W / box.width, y: (e.clientY - box.top) * H / box.height };
  };
  // how fast a row's fans go: across about a fifth of the screen a second to start with, quicker as the
  // round goes on (they used to go a third: too quick to hit)
  function rowV(row) {
    const t = Math.min(elapsed, roundTime) / roundTime;
    return Math.max(W, U * 22) * 0.2 * row.speed * (1 + t * 0.8) * row.dir * (playing ? 1 : 0.5);
  }
  // A little help aiming: a throw landing near an away fan, a board member or the ref (in any row) goes to
  // where they'll be when it lands. Never onto Celtic fans or stewards: those are only hit by a bad throw.
  function assist(tx, ty, kind) {
    const time = items[kind].time, now = performance.now() / 1000;
    let best = null, bestD = Infinity;
    for (const row of rows) for (const fan of row.fans) {
      if (fan.hit || fan.gone || fan.duck > 0.3 || fan.x === undefined) continue;
      if (fan.kind === 'home' || fan.kind === 'steward') continue;
      const g = fanGeom(row, fan, now), d = Math.hypot(g.hx - tx, (g.hy + g.r * 0.4 - ty) * 0.8);
      if (d < row.r * 1.4 && d < bestD) { bestD = d; best = { row, fan, g }; }
    }
    if (!best) return { tx, ty };
    return { tx: best.g.hx + rowV(best.row) * time, ty: best.g.hy + best.g.r * 0.3 };
  }
  function throwAt(tx, ty) {
    if (!playing || elapsed >= roundTime) return;
    const now = performance.now();
    if (now - lastThrow < 200 || shots.length >= 4) return;
    lastThrow = now;
    throws++;
    ({ tx, ty } = assist(tx, ty, item));
    const ox = W / 2 + (tx - W / 2) * 0.2, oy = handY - U * 0.5;
    shots.push({ ox, oy, tx, ty: Math.max(standTop, ty), t: 0, kind: item, spin: Math.random() < 0.5 ? 1 : -1 });
  }
  canvas.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (!playing) return;
    const p = at(e);
    swipe = { id: e.pointerId, x: p.x, y: p.y };
    trail = [{ x: p.x, y: p.y, t: performance.now() / 1000 }];
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
  });
  canvas.addEventListener('pointermove', e => {
    if (!swipe || e.pointerId !== swipe.id) return;
    const p = at(e);
    trail.push({ x: p.x, y: p.y, t: performance.now() / 1000 });
    if (trail.length > 40) trail.shift();
    aimRing = swipeAim(p);
  });
  // where a swipe would land: from the hand in the swipe's direction, further the longer the swipe
  // (two thirds of the screen's height reaches the back row; half the screen overshot it)
  function swipeAim(p) {
    const dx = p.x - swipe.x, dy = p.y - swipe.y, len = Math.hypot(dx, dy);
    if (len < 15 || dy > -len * 0.2) return null;
    const ox = W / 2, oy = handY - U * 0.5, dist = len * 1.5 * (standBottom - standTop + U * 4) / H;
    let tx = ox + dx / len * dist, ty = oy + dy / len * dist;
    // a throw past the back row hits the back row's wall top
    if (ty < standTop) { tx = ox + (tx - ox) * (oy - standTop) / (oy - ty); ty = standTop; }
    return { tx, ty };
  }
  let aimRing = null;
  const finish = e => {
    if (!swipe || e.pointerId !== swipe.id) return;
    const p = at(e), len = Math.hypot(p.x - swipe.x, p.y - swipe.y);
    const aim = swipeAim(p);
    swipe = null; aimRing = null;
    if (len < 15) {
      // a tap: straight there
      if (p.y <= standBottom + U) throwAt(p.x, p.y);
      return;
    }
    if (!aim) return;     // not upwards
    let { tx, ty } = aim;
    // a short one lands on the grass
    if (ty > standBottom) {
      throws++; combo = 0;
      wallSplats.push({ x: tx, y: Math.min(ty, H - U * 3), c: items[item].splat, t: performance.now() / 1000, r: U * 0.8, grass: true });
      return;
    }
    throwAt(tx, ty);
  };
  canvas.addEventListener('pointerup', finish);
  canvas.addEventListener('pointercancel', () => { swipe = null; aimRing = null; });

  function rowAt(y) { return rows.find(r => y >= r.y && y < r.y + r.h); }
  const wallTopOf = row => row.y + row.h * 0.74;
  // where a fan's head is on screen
  function fanGeom(row, fan, now) {
    const r = row.r, wallTop = wallTopOf(row);
    const bob = Math.sin(now * 5 + fan.phase) * r * 0.05;
    const drop = fan.duck * r * 2.7 + (fan.gone ? r * 4 : 0);
    return { r, wallTop, hx: fan.x, hy: wallTop - r * 1.9 + bob + drop };
  }

  function land(s, now) {
    const it = items[s.kind], row = rowAt(s.ty);
    if (!row) return miss();
    if (s.ty >= wallTopOf(row)) { wallSplats.push({ x: s.tx, y: s.ty, c: it.splat, t: now, r: row.r }); return miss(); }
    for (const fan of row.fans) {
      if (fan.gone || fan.hit || fan.duck > 0.55) continue;
      const g = fanGeom(row, fan, now);
      const inHead = Math.hypot(s.tx - g.hx, s.ty - g.hy) < g.r * 1.2 * it.reach;
      const inBody = Math.abs(s.tx - g.hx) < g.r * 1.15 * it.reach && s.ty > g.hy && s.ty < g.wallTop;
      if (!inHead && !inBody) continue;
      fan.hit = now; fan.splat = it.splat;
      const k = kinds[fan.kind];
      let pts = k.points;
      if (fan.kind === 'away') pts += Math.round((row.n - 1 - row.i) / (row.n - 1) * 4) * 5;
      if (fan.kind === 'board') pts += Math.min(6, boardHits[fan.m.id]++) * 5;
      if (pts > 0) {
        pts = Math.round(pts * it.points);
        combo++; hits++;
        if (combo >= 3) pts += (combo - 2) * 2;
      } else combo = 0;
      score = Math.max(0, score + pts);
      pops.push({ x: g.hx, y: g.hy - g.r * 1.6, t: now, c: pts > 0 ? '#ffd54a' : '#ff6b5e',
        text: (pts > 0 ? '+' : '') + pts + (Math.random() < 0.5 || pts < 0 || fan.kind === 'ref' || fan.kind === 'board' ? '  ' + pick(k.say) : '') });
      if (fan.kind === 'board') pops.push({ x: g.hx, y: g.hy - g.r * 2.6, t: now, c: '#fff', text: fan.m.title });
      if (combo >= 3 && pts > 0) pops.push({ x: g.hx, y: g.hy - g.r * 0.2, t: now, c: '#fff', text: 'Combo ×' + combo });
      return;
    }
    wallSplats.push({ x: s.tx, y: s.ty, c: it.splat, t: now, r: row.r * 0.7, behind: true });
    miss();
  }
  function miss() { combo = 0; }

  // ---- drawing ----
  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function drawItem(kind, x, y, size, angle) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    if (kind === 'bar') {
      ctx.fillStyle = '#1a1a1a'; rr(-size, -size * 0.32, size * 2, size * 0.64, size * 0.1); ctx.fill();
      ctx.fillStyle = '#c8102e'; ctx.fillRect(-size * 0.55, -size * 0.32, size * 1.1, size * 0.64);
      ctx.fillStyle = '#e8c25a'; ctx.fillRect(-size * 0.55, -size * 0.06, size * 1.1, size * 0.12);
    } else if (kind === 'pie') {
      ctx.fillStyle = '#b07a2a'; ctx.beginPath(); ctx.arc(0, 0, size * 0.8, 0, 7); ctx.fill();
      ctx.fillStyle = '#e0b061'; ctx.beginPath(); ctx.arc(0, 0, size * 0.62, 0, 7); ctx.fill();
      ctx.strokeStyle = '#9a6420'; ctx.lineWidth = size * 0.08;
      ctx.beginPath(); ctx.moveTo(-size * 0.3, -size * 0.2); ctx.lineTo(size * 0.3, size * 0.2);
      ctx.moveTo(-size * 0.3, size * 0.2); ctx.lineTo(size * 0.3, -size * 0.2); ctx.stroke();
    } else {
      ctx.fillStyle = '#f4f1ea';
      ctx.beginPath(); ctx.moveTo(-size * 0.5, -size * 0.6); ctx.lineTo(size * 0.5, -size * 0.6);
      ctx.lineTo(size * 0.38, size * 0.6); ctx.lineTo(-size * 0.38, size * 0.6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5b3316'; ctx.fillRect(-size * 0.47, -size * 0.6, size * 0.94, size * 0.2);
      ctx.fillStyle = '#018749'; ctx.fillRect(-size * 0.43, -size * 0.05, size * 0.84, size * 0.22);
    }
    ctx.restore();
  }

  // a board member's front: white shirt, lapels, and the green and silver diagonally striped tie
  // (squint once he's been hit twice)
  function suitFront(x, top, r, dmg) {
    ctx.fillStyle = '#f4f4f4';
    ctx.beginPath(); ctx.moveTo(x - r * 0.5, top); ctx.lineTo(x + r * 0.5, top); ctx.lineTo(x, top + r * 1.4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#0006'; ctx.lineWidth = Math.max(1, r * 0.08);
    ctx.beginPath(); ctx.moveTo(x - r * 0.6, top); ctx.lineTo(x - r * 0.05, top + r * 1.5);
    ctx.moveTo(x + r * 0.6, top); ctx.lineTo(x + r * 0.05, top + r * 1.5); ctx.stroke();
    ctx.save();
    ctx.translate(x, top + r * 0.1);
    if (dmg >= 2) ctx.rotate(0.35);
    ctx.beginPath();
    ctx.moveTo(-r * 0.15, 0); ctx.lineTo(r * 0.15, 0); ctx.lineTo(r * 0.1, r * 0.2);
    ctx.lineTo(r * 0.24, r * 1.45); ctx.lineTo(0, r * 1.75); ctx.lineTo(-r * 0.24, r * 1.45); ctx.lineTo(-r * 0.1, r * 0.2);
    ctx.closePath();
    ctx.fillStyle = '#018749'; ctx.fill();
    ctx.clip();
    ctx.strokeStyle = '#c8c8c8'; ctx.lineWidth = r * 0.12;
    for (let k = -4; k < 8; k++) { ctx.beginPath(); ctx.moveTo(-r, k * r * 0.28); ctx.lineTo(r, k * r * 0.28 - r * 0.9); ctx.stroke(); }
    ctx.restore();
  }
  const bruise = '#4d2630';
  function star(cx, cy, s) {
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + k * Math.PI / 5, d = k % 2 ? s * 0.45 : s;
      ctx.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d);
    }
    ctx.closePath(); ctx.fill();
  }
  // things that build up with damage, on a drawn face or a picture
  function damageMarks(x, y, r, dmg, now, eyeY, eyeX, topY) {
    if (dmg >= 1) {
      ctx.fillStyle = '#d9534f88';
      ctx.beginPath(); ctx.ellipse(x + eyeX * 1.1, eyeY + r * 0.45, r * 0.22, r * 0.15, 0, 0, 7); ctx.fill();
    }
    if (dmg >= 3) {
      // a plaster on the forehead
      ctx.save(); ctx.translate(x - eyeX * 0.6, topY + r * 0.45); ctx.rotate(-0.5);
      ctx.fillStyle = '#e8c99a'; rr(-r * 0.35, -r * 0.1, r * 0.7, r * 0.2, r * 0.06); ctx.fill();
      ctx.rotate(1); rr(-r * 0.35, -r * 0.1, r * 0.7, r * 0.2, r * 0.06); ctx.fill();
      ctx.restore();
    }
    if (dmg >= 4) {
      // bandage round the head and stars going round
      ctx.fillStyle = '#f7f7f2';
      rr(x - r * 1.05, topY + r * 0.05, r * 2.1, r * 0.32, r * 0.1); ctx.fill();
      ctx.fillStyle = '#c62828'; ctx.beginPath(); ctx.arc(x + eyeX * 0.9, topY + r * 0.21, r * 0.08, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffd54a';
      for (let k = 0; k < 3; k++) {
        const a = now * 3 + k * 2.1;
        star(x + Math.cos(a) * r * 1.1, topY - r * 0.15 + Math.sin(a) * r * 0.25, r * 0.2);
      }
    }
  }
  function boardHead(x, y, r, m, dmg, now) {
    ctx.fillStyle = m.skin; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    // hair (messy from two hits on)
    ctx.fillStyle = m.hair || m.skin;
    if (m.style === 'sides') {
      for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + sx * r * 0.82, y - r * 0.15, r * 0.24, r * 0.45, 0, 0, 7); ctx.fill(); }
    } else if (m.style === 'slick' || m.style === 'short') {
      ctx.beginPath(); ctx.arc(x, y - r * 0.1, r * (m.style === 'slick' ? 1.02 : 0.98), Math.PI * 1.08, Math.PI * 1.92); ctx.fill();
    } else if (m.style === 'curly') {
      for (let k = 0; k < 7; k++) { const a = Math.PI * (1.08 + k * 0.84 / 6); ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9, r * 0.24, 0, 7); ctx.fill(); }
    } else if (m.style === 'combover') {
      ctx.strokeStyle = m.hair; ctx.lineWidth = r * 0.12;
      for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(x + r * 0.5, y + r * 0.3, r * (1.05 + k * 0.08), Math.PI * 1.1, Math.PI * 1.55); ctx.stroke(); }
    }
    if (dmg >= 2) {
      ctx.fillStyle = m.hair || '#d98c7a';
      if (m.hair) for (let k = -2; k <= 2; k++) {
        ctx.beginPath(); ctx.moveTo(x + k * r * 0.3 - r * 0.12, y - r * 0.85); ctx.lineTo(x + k * r * 0.35, y - r * 1.35); ctx.lineTo(x + k * r * 0.3 + r * 0.12, y - r * 0.85); ctx.fill();
      } else { ctx.beginPath(); ctx.arc(x + r * 0.3, y - r * 0.85, r * 0.22, 0, 7); ctx.fill(); }   // a lump
    } else if (m.style === 'bald') {
      ctx.fillStyle = '#ffffff66'; ctx.beginPath(); ctx.ellipse(x - r * 0.35, y - r * 0.6, r * 0.25, r * 0.12, -0.5, 0, 7); ctx.fill();
    }
    if (m.beard) {
      // round the jaw, leaving the mouth clear
      ctx.fillStyle = m.hair; ctx.beginPath(); ctx.arc(x, y, r * 0.98, Math.PI * 0.02, Math.PI * 0.98); ctx.closePath();
      ctx.moveTo(x + r * 0.42, y + r * 0.48); ctx.ellipse(x, y + r * 0.48, r * 0.42, r * 0.2, 0, 0, 7); ctx.fill('evenodd');
    }
    const ey = y - r * 0.15, ex = r * 0.36;
    // black eyes
    if (dmg >= 2) { ctx.fillStyle = bruise; ctx.beginPath(); ctx.arc(x - ex, ey, r * 0.24, 0, 7); ctx.fill(); }
    if (dmg >= 3) { ctx.beginPath(); ctx.arc(x + ex, ey, r * 0.24, 0, 7); ctx.fill(); }
    ctx.strokeStyle = '#222'; ctx.fillStyle = '#222'; ctx.lineWidth = Math.max(1, r * 0.1); ctx.lineCap = 'round';
    for (const sx of [-1, 1]) {
      const cx = x + sx * ex;
      if (dmg >= 4) {          // dizzy spirals
        ctx.strokeStyle = '#fff';
        ctx.beginPath(); for (let a = 0; a < 12; a += 0.4) ctx.lineTo(cx + Math.cos(a + now * 6) * a * r * 0.012, ey + Math.sin(a + now * 6) * a * r * 0.012); ctx.stroke();
        ctx.strokeStyle = '#222';
      } else if (dmg === 1) {  // wide eyed
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, ey, r * 0.16, 0, 7); ctx.fill();
        ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(cx, ey, r * 0.07, 0, 7); ctx.fill();
      } else {
        ctx.fillStyle = dmg >= 2 && (sx < 0 || dmg >= 3) ? '#eee' : '#222';
        ctx.beginPath(); ctx.arc(cx, ey, r * 0.1, 0, 7); ctx.fill();
      }
      // eyebrows: smug (one up) when untouched, worried after
      ctx.strokeStyle = m.hair && m.hair !== '#e2e2e2' ? m.hair : '#555';
      ctx.beginPath();
      const lift = dmg === 0 ? (sx > 0 ? r * 0.12 : 0) : 0, tilt = dmg >= 1 ? sx * r * 0.1 : 0;
      ctx.moveTo(cx - r * 0.17, ey - r * 0.27 - lift + tilt); ctx.lineTo(cx + r * 0.17, ey - r * 0.27 - lift - tilt); ctx.stroke();
      ctx.strokeStyle = '#222';
    }
    // glasses, cracked from two hits, squint from three
    if (m.glasses) {
      ctx.save();
      if (dmg >= 3) { ctx.translate(x, ey); ctx.rotate(0.25); ctx.translate(-x, -ey); }
      ctx.strokeStyle = '#111'; ctx.lineWidth = Math.max(1, r * 0.07);
      for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(x + sx * ex, ey, r * 0.25, 0, 7); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(x - ex + r * 0.25, ey); ctx.lineTo(x + ex - r * 0.25, ey); ctx.stroke();
      if (dmg >= 2) {
        ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1, r * 0.04);
        ctx.beginPath(); ctx.moveTo(x + ex - r * 0.2, ey - r * 0.15); ctx.lineTo(x + ex, ey); ctx.lineTo(x + ex - r * 0.05, ey + r * 0.2);
        ctx.moveTo(x + ex, ey); ctx.lineTo(x + ex + r * 0.2, ey - r * 0.05); ctx.stroke();
      }
      ctx.restore();
    }
    if (m.tache) { ctx.fillStyle = m.tache; rr(x - r * 0.35, y + r * 0.18, r * 0.7, r * 0.16, r * 0.08); ctx.fill(); }
    // mouth: smirk, then shock, then wobbly, then a gap in the teeth, then dazed
    ctx.strokeStyle = '#222'; ctx.lineWidth = Math.max(1, r * 0.1);
    const my = y + r * 0.48;
    ctx.beginPath();
    if (dmg === 0) { ctx.moveTo(x - r * 0.25, my - r * 0.02); ctx.quadraticCurveTo(x + r * 0.1, my + r * 0.12, x + r * 0.3, my - r * 0.12); ctx.stroke(); }
    else if (dmg === 1 || dmg >= 4) { ctx.fillStyle = '#5a1e1e'; ctx.ellipse(x, my, r * 0.14, r * 0.18, 0, 0, 7); ctx.fill(); }
    else if (dmg === 2) { ctx.moveTo(x - r * 0.3, my); for (let k = 1; k <= 6; k++) ctx.lineTo(x - r * 0.3 + k * r * 0.1, my + (k % 2 ? -1 : 1) * r * 0.05); ctx.stroke(); }
    else {
      ctx.fillStyle = '#fff'; rr(x - r * 0.3, my - r * 0.1, r * 0.6, r * 0.2, r * 0.05); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#222'; ctx.fillRect(x - r * 0.02, my - r * 0.1, r * 0.13, r * 0.2);
    }
    damageMarks(x, y, r, dmg, now, ey, ex, y - r);
  }
  // damage on my picture: it turns redder with each hit (the picture's own shape filled red, see-through)
  // and a star per hit circles above the head, so it looks right whatever the face
  const redShapes = new Map();
  function redShape(img) {
    if (!redShapes.has(img)) {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = '#d0101a'; g.fillRect(0, 0, c.width, c.height);
      redShapes.set(img, c);
    }
    return redShapes.get(img);
  }
  function photoDamage(x, y, r, fan, dmg, now) {
    if (!dmg) return;
    const cut = fan.face.cut, fh = r * 2.5;
    ctx.save();
    ctx.globalAlpha = Math.min(0.6, 0.15 * dmg);
    if (fan.moods) { /* his face changes instead of turning red */ }
    else if (cut) {
      const fw = fh * fan.face.naturalWidth / fan.face.naturalHeight;
      ctx.drawImage(redShape(fan.face), x - fw / 2, y + r * 1.05 - fh, fw, fh);
    } else {
      ctx.fillStyle = '#d0101a'; ctx.beginPath(); ctx.arc(x, y, r * 1.1, 0, 7); ctx.fill();
    }
    ctx.restore();
    const topY = cut ? y + r * 1.05 - fh : y - r * 1.1, n = Math.min(5, dmg);
    ctx.fillStyle = '#ffd54a';
    for (let k = 0; k < n; k++) {
      const a = now * 2.5 + k * Math.PI * 2 / n;
      star(x + Math.cos(a) * r * 1.05, topY - r * 0.15 + Math.sin(a) * r * 0.22, r * 0.2);
    }
  }

  function drawFan(row, fan, now) {
    const g = fanGeom(row, fan, now), r = g.r, x = g.hx, y = g.hy;
    const hitAge = fan.hit ? now - fan.hit : 0;
    const shake = fan.hit && hitAge < 0.4 ? Math.sin(hitAge * 50) * r * 0.1 : 0;
    ctx.save(); ctx.translate(shake, 0);
    // body
    const top = y + r * 0.75, bw = r * 2.3;
    const shirt = fan.kind === 'home' ? '#018749' : fan.kind === 'steward' ? '#e6e01e'
      : fan.kind === 'ref' ? '#151515' : fan.colours[0];
    const dmg = fan.kind === 'board' ? boardHits[fan.m.id] : 0;
    // arms waving (a smooth swing, not jumping between two places)
    if (fan.cheer && !fan.hit) {
      const lift = (Math.sin(now * 3 + fan.phase) + 1) / 2;
      ctx.strokeStyle = shirt; ctx.lineWidth = r * 0.5; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - bw / 2 + r * 0.2, top + r * 0.3); ctx.lineTo(x - bw / 2 - r * 0.4, top - r * (0.5 + lift * 0.9));
      ctx.moveTo(x + bw / 2 - r * 0.2, top + r * 0.3); ctx.lineTo(x + bw / 2 + r * 0.4, top - r * (0.5 + lift * 0.9));
      ctx.stroke();
    }
    rr(x - bw / 2, top, bw, r * 3, r * 0.5);
    ctx.fillStyle = shirt; ctx.fill();
    ctx.save(); ctx.clip();
    if (fan.kind === 'home') {
      ctx.fillStyle = '#fff';
      for (let k = 0; k < 6; k++) ctx.fillRect(x - bw, top + r * (0.3 + k * 0.6), bw * 2, r * 0.3);
    } else if (fan.kind === 'steward') {
      ctx.fillStyle = '#b9bcb9';
      ctx.fillRect(x - bw, top + r * 0.7, bw * 2, r * 0.2); ctx.fillRect(x - bw, top + r * 1.2, bw * 2, r * 0.2);
    } else if (fan.kind === 'ref') {
      ctx.fillStyle = '#fff'; ctx.fillRect(x - r * 0.35, top, r * 0.7, r * 0.25);
    } else if (fan.kind === 'board') {
      suitFront(x, top, r, dmg);
    } else {
      ctx.fillStyle = fan.colours[1]; ctx.fillRect(x - r * 0.15, top, r * 0.3, r * 3);
    }
    ctx.restore();
    // scarf
    if (fan.kind === 'home' || fan.kind === 'away') {
      ctx.fillStyle = fan.kind === 'home' ? '#fff' : fan.colours[1];
      rr(x - r * 0.85, y + r * 0.6, r * 1.7, r * 0.35, r * 0.15); ctx.fill();
    }
    // head: my picture, or a drawn face (the Chief Executive: the face for his number of hits)
    if (fan.moods) fan.face = fan.moods[Math.min(dmg, fan.moods.length - 1)];
    const photo = fan.face && fan.face.complete && fan.face.naturalWidth;
    if (fan.kind === 'board' && !photo) boardHead(x, y, r, fan.m, dmg, now);
    else if (photo && fan.face.cut) {
      // a cut-out head, its chin where the drawn face's chin would be
      const fh = r * 2.5, fw = fh * fan.face.naturalWidth / fan.face.naturalHeight;
      ctx.drawImage(fan.face, x - fw / 2, y + r * 1.05 - fh, fw, fh);
    } else if (photo) {
      ctx.save();
      ctx.beginPath(); ctx.arc(x, y, r * 1.1, 0, 7); ctx.clip();
      ctx.drawImage(fan.face, x - r * 1.1, y - r * 1.1, r * 2.2, r * 2.2);
      ctx.restore();
      ctx.strokeStyle = fan.colours[0]; ctx.lineWidth = Math.max(1.5, r * 0.12);
      ctx.beginPath(); ctx.arc(x, y, r * 1.1, 0, 7); ctx.stroke();
    } else {
      ctx.fillStyle = fan.skin; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
      if (fan.kind === 'steward' || fan.kind === 'ref' || fan.hat) {
        ctx.fillStyle = fan.kind === 'steward' ? '#e6e01e' : fan.kind === 'ref' ? '#151515'
          : fan.kind === 'home' ? '#018749' : fan.colours[0];
        ctx.beginPath(); ctx.arc(x, y - r * 0.15, r * 1.02, Math.PI, 0); ctx.fill();
        if (fan.kind === 'home' || fan.kind === 'away') {
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y - r * 1.15, r * 0.25, 0, 7); ctx.fill();
        }
      } else if (fan.hair) {
        ctx.fillStyle = fan.hair; ctx.beginPath(); ctx.arc(x, y - r * 0.1, r * 1.0, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
      }
      ctx.strokeStyle = '#222'; ctx.fillStyle = '#222'; ctx.lineWidth = Math.max(1, r * 0.12); ctx.lineCap = 'round';
      if (fan.hit) {
        for (const sx of [-0.38, 0.38]) {
          ctx.beginPath();
          ctx.moveTo(x + r * (sx - 0.14), y - r * 0.3); ctx.lineTo(x + r * (sx + 0.14), y - r * 0.02);
          ctx.moveTo(x + r * (sx + 0.14), y - r * 0.3); ctx.lineTo(x + r * (sx - 0.14), y - r * 0.02);
          ctx.stroke();
        }
        ctx.beginPath(); ctx.arc(x, y + r * 0.42, r * 0.2, 0, 7); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.15, r * 0.11, 0, 7); ctx.arc(x + r * 0.35, y - r * 0.15, r * 0.11, 0, 7); ctx.fill();
        ctx.beginPath();
        if (fan.cheer) ctx.arc(x, y + r * 0.35, r * 0.22, 0, Math.PI);
        else if (fan.kind === 'ref') { ctx.moveTo(x - r * 0.25, y + r * 0.45); ctx.lineTo(x + r * 0.25, y + r * 0.45); }
        else ctx.arc(x, y + r * 0.2, r * 0.3, 0.2 * Math.PI, 0.8 * Math.PI);
        ctx.stroke();
      }
    }
    if (fan.kind === 'board' && photo) photoDamage(x, y, r, fan, dmg, now);
    // the splat
    if (fan.hit) {
      ctx.fillStyle = fan.splat;
      for (let k = 0; k < 6; k++) {
        const a = k * 1.05 + fan.phase;
        ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.35, r * (0.22 + (k % 3) * 0.06), 0, 7); ctx.fill();
      }
      ctx.fillRect(x - r * 0.1, y, r * 0.18, r * 0.5 + Math.min(1, hitAge) * r * 0.6);
    }
    ctx.restore();
  }

  function draw(now) {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    // roof and floodlights
    ctx.fillStyle = '#232523'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#2f322f'; ctx.fillRect(0, 0, W, standTop);
    for (let k = 1; k <= 3; k++) {
      const lx = W * k / 4, glow = ctx.createRadialGradient(lx, standTop * 0.55, 0, lx, standTop * 0.55, U * 3);
      glow.addColorStop(0, '#fff8d8'); glow.addColorStop(0.2, '#fff3b066'); glow.addColorStop(1, '#fff3b000');
      ctx.fillStyle = glow; ctx.fillRect(lx - U * 3, 0, U * 6, standTop + U * 2);
    }
    // rows, back to front: step, seats (they stay put), fans, then the wall in front of them
    for (const row of rows) {
      const wallTop = wallTopOf(row);
      ctx.fillStyle = row.i % 2 ? '#4f524f' : '#585b58'; ctx.fillRect(0, row.y, W, row.h);
      ctx.fillStyle = '#0f6b3a';
      for (let sx = (row.i % 2 ? row.seat / 2 : 0); sx < W + row.seat; sx += row.seat) {
        rr(sx - row.r * 1.1, wallTop - row.r * 1.6, row.r * 2.2, row.r * 1.7, row.r * 0.3); ctx.fill();
      }
      ctx.save(); ctx.beginPath(); ctx.rect(0, row.y - row.r * 3, W, wallTop - row.y + row.r * 3); ctx.clip();
      for (const fan of row.fans) if (fan.duck < 0.999 && !fan.gone) drawFan(row, fan, now);
      ctx.restore();
      for (const s of wallSplats) if (s.behind && rowAt(s.y) === row) splat(s, now);
      ctx.fillStyle = '#3a3d3a'; ctx.fillRect(0, wallTop, W, row.y + row.h - wallTop);
      ctx.fillStyle = '#6a6d6a'; ctx.fillRect(0, wallTop, W, Math.max(1, row.r * 0.12));
      for (const s of wallSplats) if (!s.behind && rowAt(s.y) === row) splat(s, now);
    }
    // advertising board (its words slide along) and grass
    ctx.fillStyle = '#018749'; ctx.fillRect(0, standBottom, W, U * 1.6);
    ctx.fillStyle = '#fff'; ctx.font = 'bold ' + U * 0.95 + 'px sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    const words = 'KERRYDALE STREET  ·  HAIL HAIL  ·  ', ww = ctx.measureText(words).width;
    for (let bx = -((now * U * 2) % ww); bx < W; bx += ww) ctx.fillText(words, bx, standBottom + U * 0.82);
    const grass = standBottom + U * 1.6;
    for (let k = 0; k < 8; k++) {
      ctx.fillStyle = k % 2 ? '#2f7d32' : '#358a38';
      ctx.fillRect(0, grass + (H - grass) * k / 8, W, (H - grass) / 8 + 1);
    }
    for (const s of wallSplats) if (s.grass) splat(s, now);
    // the finger's swipe
    const fresh = trail.filter(p => now - p.t < 0.35);
    if (fresh.length > 1) {
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (let k = 1; k < fresh.length; k++) {
        ctx.globalAlpha = Math.max(0, 1 - (now - fresh[k].t) / 0.35) * 0.7;
        ctx.strokeStyle = '#fff'; ctx.lineWidth = U * 0.35 * k / fresh.length + 1;
        ctx.beginPath(); ctx.moveTo(fresh[k - 1].x, fresh[k - 1].y); ctx.lineTo(fresh[k].x, fresh[k].y); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    // where the swipe would land
    if (aimRing) {
      ctx.strokeStyle = '#ffd54a'; ctx.lineWidth = Math.max(2, U * 0.15); ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.arc(aimRing.tx, aimRing.ty, U * 0.8, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(aimRing.tx - U * 1.2, aimRing.ty); ctx.lineTo(aimRing.tx + U * 1.2, aimRing.ty);
      ctx.moveTo(aimRing.tx, aimRing.ty - U * 1.2); ctx.lineTo(aimRing.tx, aimRing.ty + U * 1.2); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // the thrower's arm holding the next one
    const hx = W / 2, hy = handY, ready = playing && shots.length < 4;
    ctx.fillStyle = '#018749'; rr(hx - U * 1.1, hy + U * 0.6, U * 2.2, U * 4, U * 0.6); ctx.fill();
    ctx.fillStyle = '#fff'; for (let k = 0; k < 3; k++) ctx.fillRect(hx - U * 1.1, hy + U * (1.2 + k * 1.1), U * 2.2, U * 0.5);
    ctx.fillStyle = '#f1c7a5'; ctx.beginPath(); ctx.arc(hx, hy + U * 0.3, U * 0.95, 0, 7); ctx.fill();
    if (ready) drawItem(item, hx, hy - U * 0.5, U * 0.9, -0.4);
    // throws in the air
    for (const s of shots) {
      const t = Math.min(1, s.t), x = s.ox + (s.tx - s.ox) * t;
      const arc = (s.oy - s.ty) * 0.35 + U * 3;
      const y = s.oy + (s.ty - s.oy) * t - arc * 4 * t * (1 - t);
      const row = rowAt(s.ty), endSize = row ? row.r * 0.75 : U * 0.5;
      drawItem(s.kind, x, y, U * 0.9 + (endSize - U * 0.9) * t, s.spin * t * 9);
    }
    // score pop-ups
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold ' + U * 0.9 + 'px sans-serif'; ctx.lineWidth = U * 0.25; ctx.strokeStyle = '#000'; ctx.lineJoin = 'round';
    for (const p of pops) {
      const age = now - p.t, px = Math.min(W - U * 4, Math.max(U * 4, p.x)), py = p.y - age * U * 2;
      ctx.globalAlpha = Math.max(0, 1 - age / 1.1);
      ctx.strokeText(p.text, px, py);
      ctx.fillStyle = p.c; ctx.fillText(p.text, px, py);
    }
    ctx.globalAlpha = 1;
    // top line: score, time, best
    ctx.fillStyle = '#000a'; ctx.fillRect(0, 0, W, U * 2.4);
    ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.font = 'bold ' + U * 1.1 + 'px sans-serif';
    ctx.textAlign = 'left'; ctx.fillText('Score ' + score, U * 0.6, U * 1.2);
    const left = Math.max(0, Math.ceil(roundTime - elapsed));
    ctx.textAlign = 'center'; ctx.fillStyle = left <= 10 && playing ? '#ff6b5e' : '#ffd54a';
    ctx.fillText('0:' + String(left).padStart(2, '0'), W / 2, U * 1.2);
    ctx.fillStyle = '#ffffffaa'; ctx.font = U * 0.8 + 'px sans-serif'; ctx.textAlign = 'right';
    ctx.fillText('Best ' + best(), W - U * 3.6, U * 1.2);
    ctx.fillStyle = '#ffd54a'; ctx.fillRect(0, U * 2.4 - U * 0.18, W * left / roundTime, U * 0.18);
  }
  function splat(s, now) {
    const a = Math.max(0, 1 - (now - s.t) / 2.5);
    if (!a) return;
    ctx.globalAlpha = a; ctx.fillStyle = s.c;
    for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(s.x + Math.cos(k * 1.3) * s.r * 0.5, s.y + Math.sin(k * 1.3) * s.r * 0.3, s.r * (0.25 + (k % 2) * 0.15), 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
  }

  // ---- moving ----
  function step(dt, now) {
    if (playing) elapsed += dt;
    const t = Math.min(elapsed, roundTime) / roundTime;
    for (const row of rows) {
      const v = rowV(row);
      for (const fan of row.fans) {
        fan.x += v * dt;
        if (row.dir > 0 ? fan.x > W + row.r * 3 : fan.x < -row.r * 3) { enter(row, fan, false); continue; }
        // a hit fan sinks out of sight, then a new one comes on at the far end
        if (fan.hit && now - fan.hit > 1.1) { enter(row, fan, false); continue; }
        // away fans (and the ref) duck behind the seats now and then, more as the game goes on
        fan.nextDuck -= dt;
        if (fan.nextDuck <= 0 && (fan.kind === 'away' || fan.kind === 'ref') && !fan.hit) {
          fan.ducking = !fan.ducking;
          fan.nextDuck = fan.ducking ? rnd(0.5, 1.1) : rnd(1.2, 3.5) * (1 - t * 0.5);
        }
        fan.duck = Math.max(0, Math.min(1, fan.duck + (fan.ducking ? 6 : -6) * dt));
      }
    }
    for (const s of shots) {
      s.t += dt / items[s.kind].time;
      if (s.t >= 1) land(s, now);
    }
    shots = shots.filter(s => s.t < 1);
    pops = pops.filter(p => now - p.t < 1.1);
    wallSplats = wallSplats.filter(s => now - s.t < 2.5);
    if (playing && elapsed >= roundTime && !shots.length) { playing = false; showMenu(true); }
  }

  let last = performance.now(), frame = 0, open = true;
  function loop(ms) {
    if (!open) return;
    const dt = Math.min(0.05, (ms - last) / 1000);
    last = ms;
    fit();
    step(dt, ms / 1000);
    draw(ms / 1000);
    frame = requestAnimationFrame(loop);
  }
  function close() {
    open = false;
    cancelAnimationFrame(frame);
    host.remove();
    if (oldOverflow) document.documentElement.style.overflow = oldOverflow;
    else document.documentElement.style.removeProperty('overflow');
  }
  root.querySelector('.x').onclick = close;
  fit();
  showMenu(false);
  frame = requestAnimationFrame(loop);
}

// ---------- Taskbar ----------
const style = document.createElement('style');
const look = 'padding:8px 10px !important;border-radius:16px !important;background:#fff !important;color:#000 !important;border:2px solid #018749 !important;font-size:13px !important;';

function makeButton(label, action) {
  const b = document.createElement('button');
  b.textContent = label;
  b.style.cssText = look;
  b.onclick = action;
  return b;
}

function pageLinks() {
  const here = hereKey();
  if (!here) return [];
  return [...document.querySelectorAll('a[href]')]
    .map(a => { try { return new URL(a.href); } catch (e) { return null; } })
    .filter(u => u && u.host === location.host && key(u) === here)
    .sort((a, b) => offset(a) - offset(b));
}

function go(url) {
  url.hash = '';
  location.href = url.href;
}

function nextPage() {
  const u = pageLinks().find(u => offset(u) > hereOffset());
  if (u) go(u); else alert('No next page');
}

function prevPage() {
  const u = pageLinks().filter(u => offset(u) < hereOffset()).pop();
  if (u) go(u); else alert('No previous page');
}

function scrollToLast() {
  const replies = [...document.querySelectorAll('a, button')]
    .filter(e => e.textContent.trim() === 'Reply');
  if (replies.length)
    replies[replies.length - 1].scrollIntoView({ block: 'center' });
}

function latestPost() {
  if (!threadId) return alert('Open a thread first');
  const u = pageLinks().pop();
  if (u && offset(u) > hereOffset()) {
    u.hash = 'kdsEnd';
    location.href = u.href;
  } else scrollToLast();
}

const bar = document.createElement('div');
bar.style.cssText = 'position:fixed;left:8px;right:8px;bottom:65px;z-index:999999;display:none;flex-wrap:wrap;justify-content:center;gap:6px;padding:8px !important;border-radius:14px;background:#018749 !important;';

const themeBtn = makeButton('', () => {
  const before = current;
  current = names[(names.indexOf(current) + 1) % names.length];
  // at night the pick lasts until morning, and the daytime theme is left alone
  if (isNight()) save('kdsNightPick', { theme: current, until: nightEnds() });
  else localStorage.setItem('kdsTheme', current);
  // Retro and Classic change the layout, so they need a fresh page
  if (['Retro', 'Classic'].includes(before) || oldLook()) location.reload();
  else { apply(); trimAvatars(); }
});

// every button that can be switched on or off: [name, button]
const goTo = url => () => location.href = url;
const barButtons = [
  ['🎨 Theme', themeBtn],
  ['◀️ Prev', makeButton('◀️ Prev', prevPage)],
  ['Next ▶️', makeButton('Next ▶️', nextPage)],
  ['⏬ Latest post', makeButton('⏬ Latest post', latestPost)],
  ...pages.map(([label, url]) => [label, makeButton(label, goTo(url))]),
  ['🔖 Bookmarks', makeButton('🔖 Bookmarks', openBookmarks)],
  ['📍 Pinned', makeButton('📍 Pinned', openPins)],
  ['⬆️ Top', makeButton('⬆️ Top', () => window.scrollTo(0, 0))],
  ['🍫 Game', makeButton('🍫 Game', openGame)],
  ['👤 Account', makeButton('👤 Account', openAccount)]
];
bar.append(
  ...barButtons.filter(([name]) => !cfg.hidden.includes(name)).map(([, b]) => b),
  ...cfg.links.map(link => makeButton('📌 ' + link.name, goTo(link.url))),
  makeButton('⚙️ Settings', openSettings));
bar.style.maxHeight = '60vh';
bar.style.overflowY = 'auto';

const toggle = makeButton('☰', () => {
  const open = bar.style.display === 'none';
  bar.style.display = open ? 'flex' : 'none';
  toggle.textContent = open ? '✕' : '☰';
  keepOnScreen();
});
toggle.style.cssText = look + 'position:fixed;right:12px;bottom:15px;z-index:999999;font-size:18px !important;';
toggle.dataset.kdsFloat = 'right';
bar.dataset.kdsFloat = 'bar';

// ---------- Buttons that stay put ----------
// On a phone the ☰ button, its bar and the Back button keep the same size and the same corner of
// the screen whatever the zoom: desktop mode draws the page small and pinching blows it up, so they
// are scaled back by the same amount and placed by the part of the page actually on screen.
const touchScreen = matchMedia('(hover: none)').matches || navigator.maxTouchPoints > 0;
let floatQueued = false;
function keepOnScreen() {
  const vv = window.visualViewport;
  if (!touchScreen || !vv) return;
  // the screen's width at normal phone size (Android gives it for the way the phone is held)
  const across = screen.width;
  if (!across) return;
  const k = Math.min(5, Math.max(0.2, vv.width / across));
  const put = (el, props) => Object.entries(props).forEach(([p, v]) => el.style.setProperty(p, v, 'important'));
  document.querySelectorAll('[data-kds-float]').forEach(el => {
    if (el.style.display === 'none' || !el.isConnected) return;
    const kind = el.dataset.kdsFloat;
    put(el, { right: 'auto', bottom: 'auto', transform: 'scale(' + k + ')',
              'transform-origin': kind === 'right' ? 'right bottom' : 'left bottom' });
    if (kind === 'bar') put(el, { width: Math.max(100, vv.width / k - 16) + 'px', 'box-sizing': 'border-box',
                                  'max-height': Math.round(vv.height / k * 0.6) + 'px' });
    const w = el.offsetWidth, h = el.offsetHeight;
    const gap = kind === 'bar' ? 65 : 15;
    const left = kind === 'right' ? vv.offsetLeft + vv.width - 12 * k - w
      : vv.offsetLeft + (kind === 'bar' ? 8 : 12) * k;
    put(el, { left: left + 'px', top: (vv.offsetTop + vv.height - gap * k - h) + 'px' });
  });
}
function queueKeepOnScreen() {
  if (floatQueued) return;
  floatQueued = true;
  requestAnimationFrame(() => { floatQueued = false; keepOnScreen(); });
}
if (window.visualViewport) {
  visualViewport.addEventListener('resize', queueKeepOnScreen);
  visualViewport.addEventListener('scroll', queueKeepOnScreen);
}
window.addEventListener('scroll', queueKeepOnScreen, { passive: true });
window.addEventListener('resize', queueKeepOnScreen);

// ---------- Themes ----------
const pageElements = () => [...document.querySelectorAll('body *')]
  .filter(el => el !== toggle && el !== bar && !bar.contains(el));

function paint(t) {
  pageElements().forEach(el => {
    if (el.tagName === 'MARK' || el.closest('.active')) return;
    // writing a poster put on their own background colour keeps the poster's colours
    if (el.closest('.content [style*="background"]')) return;
    if (el.dataset.kds)
      ['color', '-webkit-text-fill-color', 'opacity', 'text-shadow']
        .forEach(p => el.style.removeProperty(p));
    if (el.dataset.kdsBg) {
      el.style.removeProperty('background-color');
      delete el.dataset.kdsBg;
    }
    if (!t) return;
    // white buttons (Facebook, Google etc) take the theme's panel colour
    // (not the forum's green buttons: their writing is white, so they keep their green)
    if (el.matches('a, button') && !(!oldLook() && el.closest('.specialbutton')) &&
        getComputedStyle(el).backgroundColor === 'rgb(255, 255, 255)') {
      set(el, { 'background-color': t[1] });
      el.dataset.kdsBg = '1';
    }
    if ((current === 'Midnight' || current === 'Black') && !el.closest('.specialbutton') &&
        !el.matches('img, svg, input, textarea, select, [class*="avatar"]')) {
      const bg = getComputedStyle(el).backgroundColor;
      // newer colours come as color(srgb 0.9 0.9 0.9), from 0 to 1
      const c = (bg.match(/[\d.]+/g) || []).map(Number)
        .map((v, i) => /^color\(srgb/.test(bg) && i < 3 ? v * 255 : v);
      if (c && !(c[3] < 0.5) && 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2] > 190) {
        set(el, { 'background-color': t[1] });
        el.dataset.kdsBg = '1';
      }
    }
    const link = el.closest('a');
    // buttons on the forum's own green (New message, Copy link...) keep white writing
    if (!oldLook() && el.matches('a, button, .button, [class*="theme-background"]') &&
        getComputedStyle(el).backgroundColor === 'rgb(53, 134, 57)') el.dataset.kdsOnGreen = '1';
    // the forum's green New Topic button keeps white writing
    const colour = el.closest('[data-kds-on-green]') ||
      !oldLook() && el.closest('.specialbutton') && !el.closest('.dropdown') ? '#fff' : link ? t[3] : t[2];
    set(el, { color: colour, '-webkit-text-fill-color': colour, 'text-shadow': 'none' });
    if (link) set(el, { opacity: '1' });
    el.dataset.kds = '1';
  });
}

function apply() {
  const t = themes[current];
  style.textContent = t ? `
    html, body { background:${t[0]} !important; }
    body { padding-left:14px !important; padding-right:14px !important; }
    div, ul, li, dl, dt, dd, table, tr, td, th, header, footer, nav, section, article, blockquote
      { background-color:${t[1]} !important; border-color:${t[3]}55 !important; }
    input, textarea, select
      { background:${t[1]} !important; }
    body div.post-action-sheet-backdrop:not(#x) { background-color:rgba(0,0,0,.45) !important; }
    body .pagination a:not(#x), body .button:not(#x)
      { background:${t[1]} !important; }
    /* the current page number keeps the forum's white on green (it took the dark writing of the box round it) */
    body .pagination li.active, body .pagination li.active * { -webkit-text-fill-color:currentColor !important; }
  ` + (current !== 'Classic' ? `
    /* the selected tab (Forums etc) kept the forum's white icon on the theme's pale tab */
    body .nav-item.active, body .nav-item.active * { color:${t[3]} !important;
      -webkit-text-fill-color:${t[3]} !important; }
    body .nav-item.active svg, body .nav-item.active svg * { stroke:${t[3]} !important; }
    body .nav-item.active { box-shadow:inset 0 -3px 0 ${t[3]} !important; }
  ` : '') + (!oldLook() ? `
    /* the forum's green buttons (New Topic, Post Reply...) stay green, arrow part included */
    body .specialbutton:not(#x):not(#y)
      { background:#358639 !important; border-color:#358639 !important; }
    body .specialbutton *:not(.dropdown):not(.dropdown *)
      { background-color:transparent !important; }
    /* the light grey edge on Share and ... (glaring on the dark themes) */
    body span.button:not(#x) { border-color:${t[3]}55 !important; }
  ` : '') + scaleFonts(current === 'Retro' ? retroCss : current === 'Classic' ? retroCss + classicCss : '') : '';
  paint(t);
  paintBanner();
  // the forum's own KDS logo stays on every theme (unless you put your own in myLogo)
  logos.forEach(img => img.src = t && myLogo ? myLogo : img.dataset.old);
  retroDress();
  themeBtn.textContent = '🎨 ' + current;
}

// ---------- Layout tidying ----------
function tidyButtons() {
  // the forum's own row under each post (Reply, Quote, Like, Dislike, Share)
  document.querySelectorAll('.postcontent_footer').forEach(row => {
    const buttons = [...row.querySelectorAll('.postcontent_button')]
      .map(box => box.querySelector(':scope > a, :scope > span > a'))
      .filter(Boolean);
    if (!buttons.length) return;
    row.dataset.kdsActions = '1';
    // Classic adds PM and TOP, which need room to drop onto a second line on phones
    set(row, { display: 'flex', 'flex-wrap': current === 'Classic' ? 'wrap' : 'nowrap',
               'justify-content': 'flex-start', 'align-items': 'center', gap: '6px' });
    buttons.forEach(b => {
      b.dataset.kdsBtn = '1';
      set(b, { 'white-space': 'nowrap' });
    });
  });
  if (document.querySelector('[data-kds-actions]')) return;
  // otherwise find the row from the button names
  const labels = ['Reply', 'Quote', 'Like', 'Dislike', 'Share'];
  const all = [...document.querySelectorAll('a, button')]
    .filter(e => labels.includes(e.textContent.trim()));
  all.filter(e => e.textContent.trim() === 'Reply').forEach(reply => {
    // the smallest box holding this Reply and another of the buttons
    // (Share isn't always there, e.g. when logged out)
    let row = reply.parentElement;
    while (row && !all.some(e => e !== reply && e.textContent.trim() !== 'Reply' && row.contains(e)))
      row = row.parentElement;
    if (!row || row === document.body) return;
    const mine = all.filter(e => row.contains(e));
    if (mine.length > 5 || mine.filter(e => e.textContent.trim() === 'Reply').length > 1) return;
    row.dataset.kdsActions = '1';
    mine.forEach(b => b.dataset.kdsBtn = '1');
    set(row, { display:'flex', 'flex-wrap': current === 'Classic' ? 'wrap' : 'nowrap',
               'justify-content':'flex-start', 'align-items':'center', gap:'6px' });
    mine.forEach(b => {
      for (let p = b.parentElement; p !== row; p = p.parentElement)
        set(p, { display:'contents' });
      set(b, { 'font-size':'12px', padding:'4px 2px', margin:'0', width:'auto',
               'min-width':'0', float:'none', 'white-space':'nowrap' });
    });
  });
}

function closeGaps() {
  document.querySelectorAll('body div, body aside, body ins, body li').forEach(el => {
    if (el.offsetHeight < 120 || el.innerText.trim()) return;
    if (el.querySelector('img, video, input, textarea, button, svg, kds-score, kds-pager, kds-fixtures')) return;
    // narrow strips (the unread marker), things laid on top (the tap-anywhere link)
    // and anything holding a link are there for a reason
    if (el.offsetWidth < 40 || /^(fixed|absolute)$/.test(getComputedStyle(el).position)) return;
    if (el.querySelector('a[href]')) return;
    if (el.matches('[class*="avatar"]') || el.querySelector('[class*="avatar"]') ||
        hasPicture(el)) return;
    if ([...el.querySelectorAll('iframe')].some(isVideo)) return;
    set(el, { display:'none' });
  });
}

// ---------- Start ----------
tidyButtons();
scoreboard();   // runs before the word filter so it reads real team names
liveScore();
fixtureLists(); // likewise: fixture lists read the post as written
picksReminder();
setInterval(() => picksReminder(), 30000);
removeTapatalk();
filterWords();
highlightWords();
tapToLoad();
hideExtras();
hideMarkRead();
hideBottom();
hideVip();
window.addEventListener('load', () => { hideBottom(); hideVip(); });
// the VIP box can arrive late, so keep an eye out for it
let vipTimer;
new MutationObserver(() => {
  clearTimeout(vipTimer);
  vipTimer = setTimeout(() => {
    hideVip(); hideBottom(); tightenPosts();
    // posts that load later ("Read more posts"): buttons, Share and Classic pictures
    tidyButtons(); moveShare(); retroDress(); reactionSmilies(); pinListRows(); markMine();
    quoteAlerts(); fixtureLists(); collapseLong(); noBlueAvatars();
  }, 300);
}).observe(document.body, { childList: true, subtree: true });
spaceFirstPost();
tidyPager();
reactionSmilies();
pinListRows();
pinThreadTitle();
markMine();
quoteAlerts();
trackReading();
addBookmarkButtons();
trimPosts();
moveShare();
document.head.appendChild(style);
// fixes for every theme, Original included: the forum's search box could stick out past the
// right edge (the whole page then slid sideways), and its writing was in a different font
const fixes = document.createElement('style');
fixes.textContent = `
  html, body { overflow-x:clip !important; }
  .search-box, .search-box form, .search-box fieldset { max-width:100% !important; min-width:0 !important;
    box-sizing:border-box !important; }
  .search-box fieldset { display:flex !important; }
  .search-box input.search { min-width:0 !important; flex:1 1 auto !important; width:auto !important;
    font-family:inherit !important; }
  .search-box input.search::placeholder { font-family:inherit !important; }
  /* the logo in the forum's top bar: no box round it and no switcher arrow (tapping it only reloaded) */
  #navbar_home .logo-pic-box, #navbar_home .logo-pic-box.showTTIDForums-bg { border:0 !important;
    box-shadow:none !important; background-color:transparent !important; }
  #navbar_home .logo-pic-box .topbar-switcher-chevron { display:none !important; }
`;
// the forum's top bar (logo, search, account picture) can go: the banner takes you home,
// the search is in each forum, and ☰ has an Account button for the forum's account panel
if (cfg.hideTopBar && current !== 'Original')
  fixes.textContent += '#navbar_home, #page-header > .nv-ph { display:none !important; }';
// ticks and radio buttons green, not the phone's blue (every theme but Original)
if (current !== 'Original') fixes.textContent += ' :root { accent-color:#018749; }';
document.head.appendChild(fixes);
document.body.append(bar, toggle);
keepOnScreen();
apply();
trimAvatars();
tightenPosts();
const settle = () => { fitBanner(); retroDress(); tightenPosts(); trimAvatars(); };
window.addEventListener('load', settle);
let lastWidth = window.innerWidth, settleTimer;
window.addEventListener('resize', () => {
  if (window.innerWidth === lastWidth) return;
  lastWidth = window.innerWidth;
  clearTimeout(settleTimer);
  settleTimer = setTimeout(settle, 250);
});
setTimeout(tapToLoad, 2000);
[500, 2000, 5000].forEach(ms => setTimeout(() => { tidyPager(); closeGaps(); trimPosts(); moveShare(); settle(); collapseLong(); }, ms));
if (location.hash === '#kdsEnd') setTimeout(scrollToLast, 2500);
const wanted = (location.hash.match(/^#kdsPost=(\d+)/) || [])[1];
if (wanted) [2500, 5500].forEach(ms => setTimeout(() => goToPost(wanted), ms));
}

// run as soon as the page and its styling have arrived
function start(tries = 0) {
  const loading = [...document.querySelectorAll('link[rel="stylesheet"]')]
    .some(l => !l.sheet && !l.disabled);
  if (loading && tries < 50) return setTimeout(() => start(tries + 1), 30);
  try {
    main();
  } finally {
    requestAnimationFrame(uncover);
  }
}
if (document.readyState === 'loading')
  document.addEventListener('DOMContentLoaded', () => start());
else start();
})();
