// ==UserScript==
// @name         Kerrydale Street themes
// @namespace    kds-themes
// @version      2.29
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
  crests: true,         // club crests (ESPN) beside the teams in fixture lists and my picks
  koZone: 'uk',         // fixture kick-off times shown in: 'uk' (as posted), 'local' (the phone's) or a place
  koHideUk: false,      // with another zone picked: leave out the "(15:00 UK)" line
  sportPanels: true,    // the week's games (ESPN) at the top of the NFL thread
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
    c.matches('img, svg, input, textarea, select, button, iframe, video, kds-pager, kds-score, kds-sport') ||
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
    // (2.29) which box the forum shows depends on its stylesheet (added late by its own JS) and the width (turning the phone,
    // desktop mode). Two avatars once showed side by side: a box picked before the stylesheet was in (both on show, so the
    // first, the wide-screen one) was forced on and the phone one appeared beside it. Now the last pick is let go each time
    // so the forum decides again, and nothing is picked while it shows both boxes or none
    const boxes = [...dt.querySelectorAll(':scope > .posteravatar')];
    boxes.forEach(b => { if (b.dataset.kdsCol) b.style.removeProperty('display'); });
    const shown = boxes.filter(b => getComputedStyle(b).display !== 'none');
    const col = boxes.length === 1 ? boxes[0] : shown.length === 1 ? shown[0] : null;
    if (!col) return;
    boxes.forEach(b => { if (b !== col) delete b.dataset.kdsCol; });
    col.dataset.kdsCol = '1';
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
// (2.24) older titles put the score between the names: "Celtic 0-1 huns: Post-match shouting into the void".
// Those are rewritten into the usual form ("Celtic v huns - Post Match Thread || FT: 0-1"), '' if not a match title
const oldMatchTitle = /^(.*?\S)\s+(\d+)\s*[-–]\s*(\d+)\s+(.*?)\s*[:|–—-]+\s*(?:[^:|]*?\s)?(post|live)[ -]?match\b(.*)$/i;
function asMatch(text) {
  text = tidy(text || '');
  if (matchTitle.test(text)) return text;
  // (2.25) "Celtic vs huns: Match Thread || FT: 0-1", "Huns v Celtic - Post Match Atrocity || FT: 3-0":
  // vs, a colon, no Live / Post (taken as live), any word after Match. Not Pre-Match threads
  const loose = text.match(/^(.*?\S)\s+vs?\.?\s+(.*?)\s*[-–—:|]+\s*(?:(live|post)[ -]?)?match\b(?:\s+(?!\|)[^\s|]+)?(.*)$/i);
  if (loose && !/\bpre[ -]?match/i.test(text) && !/\b(midweek|weekend)\b/i.test(loose[1]))
    return loose[1] + ' v ' + loose[2] + ' - ' + (/^post$/i.test(loose[3] || '') ? 'Post' : 'Live') + ' Match Thread' + loose[4];
  const m = text.match(oldMatchTitle);
  if (!m || /\d/.test(m[1].slice(-1))) return '';
  const post = /^post$/i.test(m[5]);
  return m[1] + ' v ' + m[4] + ' - ' + (post ? 'Post' : 'Live') + ' Match Thread || ' +
    (post ? 'FT: ' : '') + m[2] + '-' + m[3];
}

// the biggest piece of text on the page that reads like a match title
function findMatchTitle() {
  const size = e => parseFloat(getComputedStyle(e).fontSize);
  // the forum's own title bar first (it's only about 17px on a phone)
  const bar = document.querySelector('h2.topic-title');
  if (bar && bar.offsetHeight && asMatch(bar.textContent)) return bar;
  return [...document.querySelectorAll('h1, h2, h3, h4, a, div, span')]
    .filter(e => e.textContent.length < 300 && asMatch(e.textContent) &&
                 e.offsetHeight && size(e) >= 18)   // not the hidden copy inside post #1
    .sort((a, b) => size(b) - size(a) || a.textContent.length - b.textContent.length)[0];
}
const isRangers = team =>
  /\b(rangers|huns?|sevco|zombies?)\b/i.test(team) &&
  !/queen'?s park|qpr|cove|berwick|brora|new york|\bny\b|texas/i.test(team);

// the forum's :carrot: smiley, always after Rangers / huns / sevco / zombies (posters add one; lists built from
// the post's writing lose it)
const carrotUrl = 'https://groups.tapatalk-cdn.com/smilies/58782/1536808142.0932-smiley.gif';
// (carrot: only the fixture lists in midweek / weekend threads and their My picks, the user's rule since 2.22)
function teamNodes(raw, carrot) {
  const name = swapText(raw || '');
  if (!carrot || !isRangers(raw || '')) return [name];
  const img = document.createElement('img');
  img.src = carrotUrl;
  img.alt = ':carrot:';
  img.dataset.kdsCarrot = '1';
  img.style.cssText = 'height:1.25em !important;width:auto !important;vertical-align:-0.3em !important;' +
    'margin:0 0 0 3px !important;border:0 !important;display:inline !important;max-width:none !important;';
  return [name, img];
}

// club crests (blue allowed, the user's choice): the user's own logos, else ESPN's team list for each league: one small reply per league
// (1-4KB), kept a week in localStorage kdsCrests; a team is looked for in its heading's league first, then these
const crestLeagues = ['sco.1', 'sco.2', 'sco.3', 'sco.4', 'sco.cis', 'sco.tennents', 'eng.1', 'eng.2', 'eng.3', 'eng.4',
  'eng.5', 'uefa.champions', 'uefa.europa', 'uefa.europa.conf', 'esp.1', 'ita.1', 'ger.1', 'fra.1', 'ned.1', 'por.1',
  'den.1', 'rsa.1'];
// names ESPN writes its own way, added to its team's names ("F.C. København" for FC Copenhagen)
const crestExtra = { 'F.C. København': 'FC Copenhagen|Copenhagen' };
// the user's own logos (2.19): every Scottish club down to the Highland / Lowland leagues, the A-League, and three
// Copa del Rey sides ESPN doesn't list. [country, names, picture: 40px WebP], looked at before ESPN's lists.
// Originals: Kds-Test-Pages crests/. Celtic has a fifth item: a 120px one for the match thread scoreboard.
// No Rangers crest, ever (the user's rule, 2.21): left out here, and crestFind never gives one from ESPN either.
const crestOwn = [
  ["sco", "Aberdeen|Dons", "data:image/webp;base64,UklGRmoFAABXRUJQVlA4WAoAAAAQAAAAHgAAJwAAQUxQSNIBAAABkGzbtmk78+wV26wlH5F8gM2ak9J7Kdks5aVo2/4BG0Xbtr33XmsWDt45fxARE4BMhx43ByeCtCSDbvWEQ8FEGss0HkAjcXDSCPs43TWWJC99QT80QXaT93YRBQV9Du0+6snjuw/Woubg7uOkP7r7YF9IqgHGMn8tVjN/PBqk4DDyhVfSf58lIjO/e6P5l6PgkC3oFTV4ToU4QS19UO0NQW4DmaxGcgPS60lSp0iDPIcT/Lnwir3o2Kl7p47P7erCnzwJl5fg6LnuqPkT3337+e1d/FuDbmePIcmDoM381yz6Zn4bCHITh9HPSSMtTRr5fAxckpE41JHBWNQCuQIuSQk2Mirrq5GbIAAEy+lZpmcdBIJhDFaKBQ6HuNavTFmu2uvWDvMYWHbgAjR/alqa2rMWI2ks3zh6m8UKom2/Qa1AefMrrQLjt8BqQ6wohor8F1olX69RK1De2Gyxgmhbh9EqMI5o9ti0NLXHzTCLobTA2XAtnpuWpPaipRMMZLBSLHAQBIIl9FaCeS6DAGiAlYxaL41cBQGARLCUDFpIA7kMkqSQCIY+Ii2qkTSNRj4eBpcgV9Bqzn0WvT+3FQRFBWg+cvO1Lz76r9c3j2wOCDIBVlA4IHIDAAAwEQCdASofACgAPlkgjUUjoiEapAA4BYS2AE6Zhxnb4jjyuHO6u9okvhAbYDzAfsV+s3CAf4DqgPQd8sz9qvgr/dH0iruJxBcpPnmN1UatU7sTADSNTp/9H4tfo79g/gE/VHrH/sZ7Mf6oE72+7jjDZrxI5mY2ccpTpfxviTq3GuNf0i6bEX58BoHDE52BpPrZQAD++7FV+JrB4OJZcvf1E4BSPyqQDLJ0nn8I2VcsortusaZMwLrFJhW9+9HE5esttGS2y1IkOSM+44Ixn5LmZ1TlJY5Ne/WQdRuKyKhD4trXw9nRHvOOrSp9hvtpYTYJbgfC94JgX4J04cVNhcDZ82smBmF5fwiRHpwuYFcLqV5JK3nH75rm1vkYa0VuGyBuSGaEq3HkPbwsc1qb7SbmJh0yLsRc8sBTc9+dfexqJgC13D53qSqSxDDWOZ18IvnVgv/k2efAHeCxycl8Z1CVAkhGK9jdkbMD+Gao1+PhdBPAgCQ2yS67MMcIqzqquVdaMy7hQxWFxWmB6rWDLuvIqsHDmXiYabEib+8fw9TofSU7ZA7p8kmrbW6PMCTIevlcu16CpMj2/reNuRcJ6X8yYz8KVTNP6P6IX/1T7y9Rso1oMSgZmFiFgYxyn3gAroh2haKitQ25h+RlaohqyoZUoVS7llTaY++avvlhLTnYNTyb78Z/kWH5lRVqQnr8cPkD+6SvIMOLynn0I4H02Ji+c32rj82+A7FYmOgXwsbGZRh7S7+oOLnObIEPwH+9k9SxXJssvoaDRAphb9ql4njhfFTeunepEvoO8tdvUpdbyrP3Zh/6ZETqZasfwOaX8e6C49OhipkuEuJnC6sITzG0WApx5iO0p1QV/XKv3M/QLS/rr+6p7rLttI3a1ZlED+WuLfsa6ygYY8mdm94zqwS9dLfhrRn0jn32A999sGlrIa96/0tzE/dO8ji1/nJHpj56HtfLNH3ClmsQIXY+o0T+Hpl0LXEl6HiQ6MGy+il/92TeRICbN+vSjDqZ/az10oPUSlVvrKkvMDk+Ha/wq2pgZ7lwB2khpZYX6V+LqFEIOX7ZpN+xOK/VksQVM/ngHwgc4eexTZ9ceI3D0fl2XfbVthUIFJwPTYNcR2LPp3JtWwuX37t/MdvvNRTBnvi05L20f+Z3d+SiePkjf/l1LzO6AAA="],
  ["sco", "Albion Rovers|Albion Rov", "data:image/webp;base64,UklGRsgEAABXRUJQVlA4WAoAAAAQAAAAIQAAJwAAQUxQSO8AAAABkGJbmyJJX0ZUMzOtpC1bVL0MsszguHsnzI6ZGeUwZeQfX3Nn2FERMQE/bSBOA/uF7oPA3R9x9/e/h39/XVl+e6R1dbFCcSOcGmDgJmBrEa0bSmHMsRUXYrcjaKJxYdgAL/+H2PDEfslEBD004Rk2QSuVemclLLEXCcqDRgVNWIbl0AAiGKEfjs8BRADA01GLNGEYTirtvYJC5h7N53xuJHsKbysU7NP/jM+NbCi8r5GzTCMfkYAz6VD4qELsBGnsW9aQg1FQ+LgCam9JEVKEvKoBFD7raWR0PvLNu+Y0aA8haiC/ccP4q3U5gMYHAQBWUDggsgMAADARAJ0BKiIAKAA+XSSQRSOiIZcVmDgFxLYAWI/JR3vK+4Btpeed9AHkq9Yx6AHlf+xL+5npd1iPmv8yPz+0lwP7oRjbdLeZ/v8vUc/tX+q9FvN39B/9P3Bv5F/Qv9z14PRe/XkaNQ6TwWjR27bSBNfdyRQPJEJELQ1JFqetdPWqUQBtz1FF1RpfjL/mST6WAEcAAP7m6YPY3ZA3K+dCPrbsrFdJVlIqdJjBsd/HLkU/9yl1MKVvDQEic1WRaYaYR2kHqWRZIV67a9qlPa4x7aJX4ZmnJO8+DTaWm8sVccgwSbZksQdRAN/D+WuF+lGNSIslZXwFI3j5PZ6rHbrDki//W/G9GOZjgEqYaPHKs6llYeslU3eKVp+1bDhSllX/XN5a+rK/EgK/cSMs0ARuukiQ+ttMrK6LmahX5H8J7uRSGZ+jA+/GIIHERsPI61u6/Ykwuufa4cyXtnwk7+eWsMxhGe7wpXNcg0RsKalzn/x8i1EtNSBH7q1b7B4g3HWtFokI+5Xxvmx/vr6DoMAaEeIStvrfwjoAOqaPi01j6CLsG5NhdezGzWqZUKgLKPlG10mC6HoALfS6I6gEcvzU1bO7eXIk+wwSWSKvOtSDaMQw/2sDjH6CphIcbvNz6HUrW7W7LnRhmEC9fjQ84vTigTg73gqeBNvK7k9/C4UwBXwTEtP8FEUrF6xPkAXTRY9fG3E0N+WdPjUNSGB4Ba8ewaRao8r8//h0zFCwflerOCPHrBAfdWP/IUKNQY4rptrFINseKOH6qRbBqAhRFOkwGawBjHVdH4x5q7dOLLvah7V2fLexiei41uFM78wIhQD3VwzKn9iqksY9G4Dp5XdDdnpxXIy3ymIFT/gRQtm62q8auv6PSl9Zm1Cc/DOTwe2nCZPLGUK9JzTiXqyi7vvTOHBD23uRoxjaPFoCf+G4c+cKj5lHSJSpg6Hs41NrVfE7+KP5a8/AUMvfbp5NkW+i/Oyl/UhVZFeZjn2jeeNpkj+VbJqqKJqLhROfqTPP9HLhgWlL3BEma3epy1vKjnbOSICUk4up0jXyGL9NtLj1bL5iUJvY853XsKNx6e/EDuS+JjyRvjOM7u/zD3/nn1508tB05bUGXPNo1rHkQ/459HqHYFAFQNIXpSxx6sQnQjQTkTacDacvIc0453Qpy7W9lZKswq/xg7X+pS0i97/xrgR2X62Nv4UD8dvyVW2ZH+4z7/Tz6h8C1Ihg5mOAcSGyF99r97ND6iEkxr/6qINCQAAAAAA="],
  ["sco", "Alloa Athletic|Alloa Ath|Alloa", "data:image/webp;base64,UklGRroFAABXRUJQVlA4WAoAAAAQAAAAJwAAIgAAQUxQSNwBAAABoIPtv2k7+i3EdlLZtkrbttE7lW3bTjrbtnrbyXjmrLX+v+Lcs+6+1bQRMQFIV8ZarQAorU9wlMqtFWAsACiF7CutNdRrvjcAlALy1W/fErEa5U+t61EpHwDkqfmN3NGxfB6g1ZZXJC+Vhspg0Irkf6/unT939+U/pJB/vbh9myS9sDZ0RGOf8oz1gekuUOiqRTWhUIL33gdhugTvSVIo1bOV8P+KGlGNcyJUj9Coy8SFqYpRVR0lsd/LQWVQKP1bDnwsFJXrOUNCgU8Rq3GFPiHPozARFuvpEnKcBxs1nD4hz+4wERqVU0xW+EdZ6AgodVd8Il7OQSNS57Ez6JLhRJvX6EwACnyjJBD43iKjttZUbD1+4cdEhJ8PLh7fpqKxVgNo/i9z+N8mAKoMWvaA3jlJSJxznveWDaryk6QwYWHWQvL7lFTKM108QzaE9JJGn/pvEnr6QErwJCkSxX9J+iBkcN2gu7n/nJB807nBZIaQQcJffYs17fSepLj/XCejHpPkz6fHxgGYQLosPN3PmbWBCcef/STJ+1D7bqwa0bQUAKMtun5hCAzMurgBUKrpyNW39iKzMQAsyh8hhdxVu++8haOMMhqZlbLWKIUsDdDrQbjZEZFKGWuVAlZQOCC4AwAAkBMAnQEqKAAjAD5hJo1FJCIhFxZkQAYEtgBdjsQBk9sBz5PoW3kneV/8vMyvwGy44I/53hB9sSeGtQ+Z/6PjA7iz/H+ST4enbn9y9NH+6+0D6Rf2z/t/4bzg/lX9s/3f9s+AP+Qfzv/W/27hPv2FF6IIDv0TfB5l6em0lfpJt+gXXzrS0oJ6plQb0ypRWDNXuij/v2nJmmzawTzlOS2XxST5qGpYAP7tvbtIFDa8NlhW0e0EsxxasKpyeRWIEkyFSPQ8+OETtM09VnSfXy6lHqO8tUjZ+uAKojzYk/+uHBWJpb/oTr+MgDPNKlUnNM+5vrB/5YQj11EB1DDoa0hC4uxztv2e+ZpzdmeBeV87vYVsRfG/B5kwYYx8txIp5ZPS2Fv2ey2aLGBZ9grPs2+yBf60TnZDZ9Q+CNTQyavin6jZqVfegzpYMS6c4m6scUrxJP8sDYF9LCgb5Rdf9GUeyJeesWZuF4SDzrUF1yt/cexdm7PufSN3nuj1ggW2sibJVAMmni/V0MryL+BJ2Hu08+w21zyYcupjYcCLPRdCxNT/5ynr8rvH5rHwCPdLBeoJtdBSxhIZeiRXpJ9czy/sdYfmcYffuOrF47t1/6wyHueDmeQ+vFv7jVMWDD7FrI1gs3Z01M6eQ6k2hlDDl1KqcML0DCP1bhDZisIdW3BCb5yNGThvZa/UMLLoVCbOjnhx5voqwPUeCbJwLrK9aG5HuRDkDG8eA7O5NalkBT2BxKftUqaV5KqNVgB22hetvpwED+U6E0AS+d5mVX2gYosmTPFDtJUq2yxsyB4P9988QJ37D6bykJV1RNnIQ8R9qp1dtVYp2OeGkinmajQtbK6k468LOOV0BOPZSpwFBeiGsoVqwgEtrIb9nprXRFKOwQYWbUURfwyUxrYtX/rf1pykXbInSINq7XCBP8U2RZTd/qc3o8N7agTk+mPXCaTOLPQLb7Q0s/Dpoz1Zq95HUKEJrKIMXM2rWU/rR104BzhXNB3N3jM+ItGp0MtzfHSY+itnqFsjjmMOiPmssRLdFho/nhW9KcyGeF3goVBo9w23c8dp54mNkn+eB/+hRRnXML1hR/cG3XvseW6d/jF/OOCsKR4/u5O/E23P+G28sBeTBdFmkMyBUGeQEQ/xk3J01KdjnDYHG7QnivyF7L7/Q05nI5wjGKq4R2V9nO/+yQBi168XiCOiBIOE7PkPZqhVChhO5v+71A4zhr/L4pYsBRhnP+SF5/q1gv/1ERdYVY4OkEZCf8pIAAAAAA=="],
  ["sco", "Annan Athletic|Annan Ath|Annan", "data:image/webp;base64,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"],
  ["sco", "Arbroath", "data:image/webp;base64,UklGRqIFAABXRUJQVlA4WAoAAAAQAAAAJQAAJwAAQUxQSHQBAAABkEPbtqk9+777Ytu21aXOSOektN2psm1VZu1UZmnbtnPuOTv49F5QR8QEAB6NHt0YUwOZG095/mZOc2SuMuzy63bwAJwvcYbk8wMLxgwat+zIe5L8eHzl+EGj5+55TPJiOeeAGFsppsyuRmV2tcDdiF2MCRSSFkSCSDCStCASRIKRFM5BEXRlMCZqwr5o9tyUCau+73SRysSNd78aU2jhDS0F/PwuHV/+RR+Zyq+f0vHtf+9DOr4+piVnfHuamoar6xiSC7arFzU55bByD6lJGV/XwDJKUsJNcI2/qSWk1gEeaynJCHfBR1HlJ6ZJmL6t6yJ4dKNY4ew7+8ED8JjK71aw71yCGL/HWEaxwphwA7zL4DwW0kIhVLkOkUNm5zH2O8XyMSEnI3LI0aPzWVIsFwvk1S7wDjnHKDHtPSmayYT8vKAcPPL1QOP1n0hVUpX8trkV4JG/80Cj2TeZ8d6iFoB3KGjkgbL9Dn7+emhIRcBHyBVWUDggCAQAALASAJ0BKiYAKAA+YSSNRSQiIRcVmEAGBLQAWo3QwIA/HltuXz0VknT5fmd8z+0WTZYLN35qB4t31T/GeADqBdQHoV+bP9p8G+Yj/af936KX+F/ivyA9nHzl/zv7L/d/kD/UL/Vf3P94/8JyIn7Rjaym8YaOywtI8uQ3d3ElYmGjn8xLxiCqs8u5yzWbLazTivuDRjU6m+dQk2923pdgAP70BiDeHTBcfPT/VAu1QgMdWcWkC78NuHzCD1drcuyQNfn8O+IiLIniGpuWb9WMzZiuOt2ONCWoZkn9aTaqS2a1trf7syh+xSc7Z0ndnF871/HtTXIs57xXwy5uUpWm9t+Ky+jQVzZvQg9X5rvSdnMa/rExh5uLXI+zVZviWvZK7wbsvxiVy737UeuAMNhaHu7rXcogkebXqzNNzbOyhjU3XJzRTh5yUeknaHP36ofqaatzV4sWKI9FF+J//kT7K6N7fkJKjnCQhm6LSyIVDvneU4O3V8JtsRSJ6T8BylkbfY7UqUHikDeh7FK1FrtNneG+3zb0AMSchLrmYAQ47H8L5+VL/OrtZHgvKXGr41p6G9BLQx2Z859pdw1yEn1aaOuxBlm/+EYE0icw5VT+5GFsnp37RLbANFNxiBr4QyI2wcr4N1D5vZzgLWejng/gt7/H9/lJUAp+pmWE5KHAdS0+PAGUerSXd0174eUI0D08juKuRt2qMUo/9nahvz+bEPi03aYG5s/yDXwWSF5y6EJblBtwH/OonjPWhKVMq2EQIjjzIIg97/vKU+Rq3p6FlJdnWXXsJ2L3FjFmc+lMJCX/gRJNMdhp+tCF6Wm/atPzVqO+sR3SktTIJjGIVnAQU7j3j9IZscyaAXsvVoOCCFigRbcCCvg26zdHK9XldLiHT+Z9P2AGnKSx9Lmbb5my/fdInXGC6jNlZOSpQnAmfZfkGAeoevU7vCOJf1TinQ4Owh60DL5OcYqAic/ZR2rCAxZJZxBhsjKszz7CHnuAWGgWM+sqf9nNqcNcX79/L/xuTOcvuhNGtp2Vtri/hIl7O5o53/wx5lZmxr1uvpy3cqZlVbmPbIi/l/zanE1hnL2luP67seCOu/xR99XerVvXP2Eyo5/9sjcyg54sJCKXSkS4uKKavD02Nhlw5JEykQ2+y/PdtV/zcDkfXA2fLDolJ40gHxpEHZatYTj7TUgflp8B5MgtkN33oBb7iqESgmcKiS+CoLldJEEJGcDP8u8OJA7EAqBdfwryoSnFOq+9c847msExnO6wqduXOC6RC4yto38TH7DEoAtvyN2o9gR3ydb5HkrIPB9BH8e7l2v7lRUZ6dX05QpGAf/PfMV+5J/2bP0tRv99+6fMUfx838ND/aP72RShaSAAAA=="],
  ["sco", "Ayr United|Ayr Utd|Ayr", "data:image/webp;base64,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"],
  ["sco", "Berwick Rangers|Berwick", "data:image/webp;base64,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"],
  ["sco", "Brechin City|Brechin", "data:image/webp;base64,UklGRsAFAABXRUJQVlA4WAoAAAAQAAAAJwAAJwAAQUxQSJkBAAABkGzbtmk7c6/9Ytu2bfsD/AdJ2SnbtlmynZrLSc22k8eNNR/vved8QURMAKoWC9SevOLSW4bA91dWT68HiCB7C/Td+IwZv9w+GLDZGEGX445kiFpBY1BST/eGmIwMsOA36SMzjp7MXwRIBoIax0mvzN6T5+pCqjCoc4demVN1fNgYUomR6rfpmHPHx3XFVMjDSTom6HgRFoDFfDom6rgUFmI6/IuajIaS3sZanGRgwp5XIegZoibFyOHAZnom7nkYdV4xJqf82mQKlSlUzlrFkIbA3ZfSEfngLTUNyvdMa35IS3F6mNb8d9Q0KD9cZUhD5ON16QjcN4Oahsh59d4yJqf80Rw76ZPzegroH2NykWNhcY4hqcC7EDHdi4Imo8EPhoXFQrpkHFfAArA4T5eE511rDQAjdR7R5c7zaRMjqCho/IhOc6OOT1pDULmg3gUy5CIobzWFRdUCLC+iBs1MQ6RfKRBkagT9L5HUELWCxhBJ3hwOY5ClBUYf/MiMvxyfCFhkLwI0nbnj3rv84uL89w/3zm0BGEHVAFZQOCAABAAAkBMAnQEqKAAoAD5hJI1FJCIhFxZkQAYEsgBhQ8A+9nxAempE9hL7VfcuEHa3/um9FYz/032n+e7qBd0fQT/Lf89x3nensAfyn+wf6b2Q/3f/a+TL5o/5v+K+AP+Q/0f/O/m3/evm79b3ojfrgNbifWWC1dU+bCP3uqg/4ZDpuTZOCB7sq4wxm8rkm3IaPWWhvSAvruX+hw3BgxdXz4v+sAYKrcyAAP75dEngqy//mHOWUUfmt8u/YmLncMo3mmxj+wqkbClB0T0Q5DGtVnkZES1u//hnX2bBF7JLme0Y2HfWppvk6zEYJyBUWFyMBWqHSZnqVCpx+cJmDL82mQQsoRE1oAgMryfOZaNvC6KNjDXBavD5HLghQo+zVlJFBmpR/eGjW5io+Kx+07pXDin66HUMg6Ox2zOdB7gOZq2xX7EoLmLXjILcga6BdGhswqWcUeO0p0k4p32CqTx5pvJ2N/P3xv+DWAoBDGblW3PTcF5G216Ytdd3gUwlDr6NPIjMKd0rDZwocMYH9Kd0gOfPhsvn38gTi1LH7JA9lpCGn1P5ZT3qVTU9zyHqr0c0Tw0ESoPnKfqc6p+YNx+ZnjWAyrR/yKveVu+6IHyIhNBxWgXvkuKl8WoXSpqM2/Q/syxlRg54Mmg9CFuQyYBrIFgL0BceMjI7T1AXlhBvYdmijEkCaPu5q3DqDPvLpSRUFIaZIXSfo21xP+fGEG6RVDn6iL8K1nPga5y2ZZ6KVPpI/9LjBmuUqgRJJ2Md+RsSUe7vfoBQj3nPBYrQIdXavemeJ4motHrbed3cesvSvu+aJ0AW621743+bpphRHZD3mP1xp7RRe/K2e8LdhvtiqCFXe9O+HCmkijuKCe8crg2ggscAUq32G3hF2IYb807zRhAqHiO1maRbMdX5Z3bEK6JnB9lAwbWasEt4Q6PFbVuhwXVeA/uQJqLj6UMLkuSHAi/lOimkMQCaFNjq16TM9qEhyo7Zav0J0xEe+bP0+QBuMuiGnEufli/eounXgmsr8cnzJ7oJbVQXDbmp/+x45wGHPb/ZfnCftsidxs8oHZf/G6znIaSgc1z+vsqtOvROUXdH4khyaXLaRGiaLqroqoPXzigx43ayBSfR3cdRc5J2YC9QyFYpyonqpx9HLKeP2DTaw11o4ziGxfBmMPw9j4ntJttimXWRza2307oyiSTk7TWqP96cWQ1ifXFNL+goRma92evfNFaGBcHD/JQIAr5jGAH1RvRnhav0htQMo5apJdhUDIW7JPJ+n1PiF9VYqQ+3ngdxFxaBWYRz1sHTXUWgDRiUaak+Epj5YN/j+KfbVySe+S/0l4nkTL45GZaMdCtAlSfbHuRHGCr7DPJ1SAAAAA=="],
  ["sco", "Brora Rangers|Brora", "data:image/webp;base64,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"],
  ["sco", "Buckie Thistle|Buckie", "data:image/webp;base64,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"],
  ["sco", "Civil Service Strollers|Civil Service", "data:image/webp;base64,UklGRp4FAABXRUJQVlA4WAoAAAAQAAAAJwAAIgAAQUxQSMgBAAABkGttmyFbX1Ud24gU2bbTk53Mtm0r9x3s6Ni2bds2uur/v8Pumn0FETEBSGkN0HD6zsc/vf/5ZO+cpgAcYjqgx/bvTPlzT0/AmWwWzfeTDKJ/qQSSRzsgu8XEhCEo04ZAXVLAmHQOS6mBmYNwnTUmwzYmjBjkehZrar6hZFP1reCQ3qLNZ9FMIv3hkNGh3cd8YVHrE5WZVbU9bIYCxxkYUXi7uDVpCqAXPaN6TkKBfxRwAIw5oSGO6P2ixgDWAQYFXS2vjCzs5grDAMN7wQG9GGJ5XQhY1G9DVkOvUcvpYwXmjZuLip/5Ttd255dtlFjCo085YAW/fyMTfXowJ1cCqf4zSX44louLz6hK/4Kq/HmKGkt58ctfH65QSD5Vxn8mpPLWBgbmQ+G2uf/QXCjJwIWdVZkftWOxOyq5E71eGMvpc+c5GabGjyBBciE+Ce/KGoelJCnxhCRnwBlbdNOboxcYYnnuWbR+irH4uwIq32ISJ+GFsvivMbCofoVes4nnmaoo6Nw/AAOL8htIL+nEk3mlYZHeAkMfkwyiSqpKIPloAGCR1RiUm3BOmFLPTSwLaxDRAa7t3G133n39+v7O9vntCwAOKQFWUDggsAMAAJARAJ0BKigAIwA+YSSPRSQiIRjszABABgS2AF2ZdikU9fAA2yHPEegDzmeoT3jv/Cf76hQcp/lU+w/KbkkmCuApBzKVjb9UL+F/5vkj/KP7r/3fcC/k/9T/5/YA/aP2cv1mNjbtFzcevNgmtS1MRoagWt02Lj7D0amRRYOEoZH4+vjYnQiKm7uRiCjWfiJ/ugJhdS8AAP79+WBmPLoaQLkP6UOxbHbiaz62UWYvi8wWgTTfmS98L54H5GqcQyhO14tthKzVLQuXnKCD/xWnHPtvNbpNxjNHQiWhwo9MfjZvRHrxc4XxoQ89Y9Nz1dPih8P/vWH+y+zCDW7C9OeSZR3hV45Wu9Cwemjpy9+3+eKF6H09ta0i/bqVdRr6xCu37JOcmGitE3NMKESlPRwe6z7Ny9rdfc1j+Lz+mP3ZRA9RCvcJxdewJlB9KR7X35PjXRXLQRIZ01O/KKme0dKw8J27T5guXA2gf0Q1iglOThM0TBxeMzgsU+H0CxMcHdK4i+wPdq1f4btNTEIPpkoKDOGz2GNYRMC1a+gQyjAiqpS//9XJh3InWm/MCsI37MHgXRftlqnV7sQnfsy9f/5uPwXa0fGeGv3CcRHILJLjsyAtb+YYBtIfwumX2M/e6g+x+AdWr5f/rIgF6AEGngOh7JW3L7l7vJEhMjI0xw7WhLMBBwONgP+klDHqA/vf9dtA+RsA5HFRuvQH68oUJ5V//oU7zgWhIScphes+tNRPcRliSCqo7D2XP6KOcI5JpsGYMki14g/2bsw4ogZX9nYMj1Ipsjs/wf8YWQVu7udXWu4DOwi/S7nVHY6A8NBl0F7xdqy+JPi1eoFdHLnosBrgORHwzosOJzqa2fxEiU7XqHNhGN0bexv5Cd9qemWC2yNvV/8J4GkyJH96xaAvVAXhP1UBjFCUrqSSvjMLyEyl/7jsr+b27xOHARuk6/vKHAt3RGtc/JBI52q3p+JmqKfaUt+CgEvVAJlxnirwzZlJ1b41KZyyv/lQAfG1khItMaVp7r/unfKoml2gfx5/hokZ7mnhqdt9q7+ReCI7pZ9HyhGAoZ0toInNlwlWj/IMuxgHprvxtszqxrEy1PrhLIij6PA3yNoZA0mNqVmEWlaLkjDk0HYISqelL/q0qdyLgYv8f5RLldtzhlI7JZuDWG0OT2+q1kWEXh1JzDHi6NkWVn+ZO4MFU388br0Z//09LnVPDVY5dyi46/XEpLOsVp/eXaeqemOubHR4Oj++eFcQAAAA"],
  ["sco", "Clyde", "data:image/webp;base64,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"],
  ["sco", "Cove Rangers|Cove", "data:image/webp;base64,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"],
  ["sco", "Cowdenbeath|Cowden", "data:image/webp;base64,UklGRiQFAABXRUJQVlA4WAoAAAAQAAAAHgAAJwAAQUxQSK4BAAABkGxtmyFJX2REj72zbXtmZ9u6hVnZtm1rZ9u2bdvVEX98g0LmHUTEBCBhoBQyzvvovqzMAaUCpKgUkJZhC/8/kjUNgEoOyJcXPRjzZIz9UbAQkg5Q5MS3DwsPiyMpcnnZp59nSyJIZDCDqc+HSaSxK/27+3Q7jue9D+5HbC90IhMsct/4ah09SeGO5/zulgcmkcY58ogwyeOelxGoOMpgmPOxAzGXQNw1KzIGRv1nMJKenrQ2jk0nSeF4GAVlMILWk57JepKWY2GUwWhaz1Atx8NgBK1nuN5yNCbReYbuOI3CKIXrKBEIN+d8QR+a56s8WEIbmuVKqIGRDFMYEMlQYFoks4HtdKE57kaGe5TQhI8yFfxKH5rn96KVHaOU6tUlEl+rzG/60DxtxZwvI3mTG7u9C835/UAv2tAs+0FlvE0XkuO9TEqjnvMSiog0goZGV08bgiV7QQMwaPma3qXgPN+1gcH/GgXXkOKScEKuKwyN+Bqov50UiSNC7mwIaCRWGmh8gHQkHXmoKaADJB0EQPurFApvdAQCjZR1gIwzaDknM5RGqAaY6ecABskCVlA4IFADAAAQEQCdASofACgAPl0mjkUjoiEarAQAOAXEtgBOmWXhZkCUV+uYp3AA2y3mA/XL9ZvaA/UD3AegB/kuoM/Y72APLM/aX4Lf3Q9HSsNcdPl4+yrwOIDSv48vO1zXvRHsCfyr+rf9DsLekN+xh5/eE54sJifHCl36v7ws+d13302aDqqcwwzbQIJfK2TmoYd6Tp8AAP79+esuiFZz2jTJ0prM//vZCPdYFCuYajTBNAyZ/eaRfi+iKJvp5BCd/obkNlqJkb3pY/1phcYIUdn+pH16ch77n2aQxxP/zwihYq7gt0Meflr/69apTrxyxGeLQ2yZIhoNP5rczeGUcwhWqcj6sbTfkoVC7XHEz7g3JtkepgwMT6/C4GGc+ve2HMkGkj/Xu9z0w9AOdyvrzx+jR+XtPVG2lUY6D0v215FMondqI8WU8o79rFbFfO997q/JwccYutW5l7S50pT3o9J56b9VaehMWlFA8njAFoWmXkVm8c/bnpGphKh6TBq3nR3btpaf8KEN2LmIexh5MVJFp3DpvVbhHsWnKBtikrcz/AKotIt/Bey6h28evvr9BguRVGhwPsul/4N54+1IN7pHsNNEN9dd3fMIglzXWefd3BfpvLHpanTv0AKy/1acJNQipi7HF2YJQpiM298QKN7T5yiLBBIprflDcYVJCsm8oAC24ZC9I/wSoN6rFXvd7ZkvD4YLT3wj0b36l6EnDsGOPFzfnGzvsfbzRUrGBN6r0riubUBfw0pjQM1wBVstRzYUcOIcxbqjYNGxzYvHSbQ/8+7kHQph7m2qishGy4hBedCpqz+CNNvqORgyPGHDVXBq3JFgjYsrYb3tri5YuVWHHKg0Mnwlu5HeaAVefH+iA9uOv2KFqsOWcEjT3rPekSUl6ZWJzL1gJ9zmQnV/5t+4+YBFuYzmzRLirL0a0FNecl39wEt7qbNHyRyHCPXo6vhBJvzcu3ms9hYKa49P4XwuvoajcZp/zQHQ/HKzMx/oDHF7N+MO8mg5GB/FTB/334l+2ggxAQ43BbXrY7P0zMlENCK46lJ0QESCYC01tMRoJx39lV3FOrTpm6cvk/xI51tSf7MOxuAznjRnsZg4xXO0PAIppVGqODjzkVQuykmH0fwAAA=="],
  ["sco", "Dumbarton|The Sons", "data:image/webp;base64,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"],
  ["sco", "Dundee", "data:image/webp;base64,UklGRs4FAABXRUJQVlA4WAoAAAAQAAAAIQAAJwAAQUxQSJ0BAAABkGvblmlbs3CfbWe2bStVZCuyI9u2ldt+L7dtG1W1ZnBwd/1BREwAtC73+unSLiWRWmbgzTtDyiK1RKfFj99WVBow2EuSby7tXrPrwjuSfH9x15pdF1+T5CEYGHSjF8+MQSQwoxfPPjA6z23xJMU757yQpHjnnBeSQe7n1RhNz4iOE1D4mYQYQV4Vm0TPqJ4z34rEEfn4Ld7PiQxxAqcXek6JIXxVBAvoYjgug2pKiRHYWiHfa4bkhO8KQOMCfXKeV6Es9tEl53gE1mJtnM0pq+NsTNkT5xCsxiX65DxvQKHge0pywk9FgJYMjBjYHphDF8NxLnCRPobndVXyAyWG8HPZeo6RQ5OWjN6+Rbx2Vf9Q4vyvle8RQ4zApwWwiS6G4w6gPp0kJ46NYbCc/5L7x7UwytijdD6Z4Hgqj1FQKt9eks55yUa8cyQPFlAKgAL6Xg0kGXw6H0hSrg8AFFKVBuqOWHP2DclACsm359aOqg9ohYxGAUCRrnvJEMgD3Ysi1SBrba0G0OEB+bgzAG2tRoLKWFS6ebcKrFHIFgBWUDggCgQAADATAJ0BKiIAKAA+YSSNRSQiIRcWZEAGBKALbpTbqvnvLkAmV7NJ7d+TGUu/LeBn4A+nfgAO1ty79jPBh/fPyA/gHOB3G/9g/KTm+5kf9A/0f26fSX/Df8ryofl/9z/4f+H+Ab+S/0H/Tf2391eNf/YcVbda4WyxaNJv9avPm7Qsua4dQaAC73gfHLsSw9Wk8pb4qu7WgJCnECjck2iBIkDaAAD++PdNMUpGQVjeyusoDn9Fkn2IDEusuUeVWQFWMf4A7wzeItkAyf11oEsW03b3aYnAhWp8HdDgtaRtyq//jcjtCMgn6GakvZqE4sJM8/tXoMBZj2SJFjdELG99qs1i7/1VGacSNRTx/nHLMPwCbHHDpDOzd90zgI2z5uQpYiD6H2AdkEUyeoeN8T7obN72iBnSe4MNX53WcE2kncUN/h/VTJGSiR2OMfP0Iqi7/8qCBTvEN/I3tP4Xa3+Gf4CS+SanESiE1bQ1Ay2pD/8GQjtSsdX9QlJ/XmXzDHOIrMOoKN89RdYU3gUvKv5oarpQgQvN3GxsDERiuAq4w2c1Y6k1s6+Db/TwXopVdyRc6FlY7AsWv2B/3mIiJFgMxBjwe4NA3y2VriJrIdWKjh6qzEJgLZM9eD/qhoOuAYO1ewsqs0vIj/P6EmWi+T+qf9ZokdL+qf9Zokjd9acUqD66axWl0qli9cIyR2KZvf1sVD4qtEnIh/+YqA2vuf3DHdNzDSLx6yYeW36LJehI/xq7etiqqLdLU0sa0pv9bJNAAPi+GIDXiK3iElPjX8ZN2TQQYwD+U0iiArxniHSyvAQxPe8V0is2xZ70GltjkNzAnFsRSj3QI/+hikqEeTs0jHRTP+REnY5kcf1fL4zqlE1ixnxLQAKQXNLBjFEj/QD7Du/WJiSfg7OOedaOYnQ5yftDZz3qH+lQfKzfq7A4f35hVOo7GLT8MvUV9vYJUMbnp7ip3qSxDe2/2gUu2jLYfSMRQmy3Qozdz4T4gzShFLXS17Vu1ULu6DECKPeRNBOngr7x+DDHhgI9Ynnl1OZiO7nYWYc7C00+AwDnbjoKzBxKM1/UuAEPh+xegV8VYu3hscOX9MPQ1IWf80HloB5QwM/k1xCJxSYfmmjmU6TdniKPldRdMJjh46lLcIlvPBOrR+2+c+nn/KaYfYvVH97o0seseAbLJynjhfJxLVQUcKNr529N/2HT+5v9N+c+Z/q5/cwXCI5j6qU1xXHxz7DHErK9Uh++frvGtr0z6DZn3YIq77UpqoYz42hfD/2QSGoDNDrQWPl6Qgn62Ouqok5fn2NBk9Mg/qwQ6qmdyeVdcX5lKY3/H/DKaeqLR0lMzwIpeulwsYsoL5XjQ5H5PZxGTsc5TcAN0TeQAAAA"],
  ["sco", "Dundee United|Dundee Utd|Arabs", "data:image/webp;base64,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"],
  ["sco", "Dunfermline Athletic|Dunfermline|Dunfermline Ath|The Pars", "data:image/webp;base64,UklGRkYEAABXRUJQVlA4WAoAAAAQAAAAJwAAIAAAQUxQSFEBAAABkCLbtmo765z9IcxMkh2DiuQ0IC71VTyDjYu6HYgjGxfFzMzMzPl0997LXDjntyAiJuBl799/Q/Bv76trHKJXlvab53P9uxAFNV/J3YiTv5rlUt7pkg5so2ZytdWQIHKdmkdZQADBmkzmr8bGAEBwhJpDuQkCADHM+WOeTnkMgsoO7KcmM/s+I8SqEIc/dUtVsgeCWsFmaiLlSUiog+AENYlr7wJENFo0YJ5CuReCxoKD1ATG210SmsU4/qNbK1dbDUHLDmyltipZoAOtJV6gtjB/PTaGBFjlbZSbIUgoOERtpDyGDqSMYcYP8wZu32fGmAQd2M6yQckeCNKG2P3ArUZ5EoLUgrXUKtfeBRkgOE6tKLkXgvQxzO01J2m80yUhAwQHqCTVVkOQM8TRb91YskAH8gq2UM1fj40hEwSnOcjNEORbPMjDEOQXFK+mh5gAAFZQOCDOAgAA0AwAnQEqKAAhAD5hKJBFpCKhlVVUQAYEoAzvgROsgc+x3yP7IgRzslNxAaUT3h51fNq+dPNZ8s/9r3BP5R/S/+D6vHmq+xX+zIiqzxmTC7l0QooFU+GUefQXQdxFCaAlhciyraWBSbSM9RDhiYkAAP7rrtTDeOU04Uqlv/xHgO1c3tHv9cTTARhM/99BaYqbp0clGJ2zysUYYgRQLzpq4LKk1LpTgV7pCrSwGtpYJtP5htfPrHj99rL6s3ubGHh2U2OK4lA++KWKCTZxgfsZs4amzl1qQpQwL4BXTa0UKQ/Qe+iJHnV8WXTebbP5c8Hq9dCX9lKJI+OOMqAhGCenNyVbrX37cGwopid7Z3dSvJ4c6brWcd87CynNR+1/IJPAKg6xzrTX0f2Qt7IhEOiDhQ6whb8kitweQJh1Wk8RoQja8miixusihRyDavC1eqefuC89ZJvdXvm10JqAOtTTY+vFw+PK9oQgdgT+3JtjXbDNm16X8l08BAsfW2dsEIW++NxPw9jPwPu6n9O/i5xBdvv5PMnsJXzAx9t/NjjTYcwX7vac/5f6IcfoWjlo7DhGueBsDCjbm+1mdvTtPS/UpdZgScMbaqovb1fWZPBWYfHwOPpka1fDE4f5AcGK4Dki17DnFIjpVKxuKvBXAuz/ybf5MwJS0ZVh/9yjFJYta6l+mjsitRMwh/7rs/z18TE3QNWtmhz+BqdObPIjClXuGjgO7F3BzDlQLWrPKnYqh+Q4d1Jy0r42G7PMxDt/CRGNCEK40KBE/6sbiBTp6qIv91BVb4KAThC3yr0NF6D9ueGdqj2lNH1oK1AfRRWDUKzZvMWvJn0/ds8CwEEyJTs+hpCU/wvQaSKTDdoppxnsJwyExC+z57H8Y3Rm8hjGtyOX7rNdv0/xL8RrzmjXkLej/3QTf//2ljaV7/0RVzyAYfbgeY0E/+OzFZInmAAAAA=="],
  ["sco", "East Fife", "data:image/webp;base64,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"],
  ["sco", "Elgin City|Elgin", "data:image/webp;base64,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"],
  ["sco", "Falkirk|The Bairns", "data:image/webp;base64,UklGRhAFAABXRUJQVlA4WAoAAAAQAAAAGAAAJwAAQUxQSDACAAABoHTbtmm9Vr/O3l9s27Ztm2XbtpOq7WeWbNu2HSefcXX2XuPhKiImQFJbmfVRZQkkizmyj1ZisnPGDxSbDSuPMVtyshHI+6zLSiDlf+FQlurn84jYLBjp7HhTTBasjIIfjASZlbNz4E5tazIxVmQ9LqwnYk06gRVpOuN1HEfG1xaxqYzIoEcLSX7jTAcJgiRGKp8B/ryJ58sCKN4uQSAiRup/CF/z4beEPHo78iE8mmMCMUHtr7gyrn4MBeK8K6vzeczYwAYvEB0kbX7yHnDuQgPZ7TgiVhbj+ekGacZ+y8UzSKr+oX/GIffrH1GIf/xbBG7e4SWZi37pP21XTZYRKrHqUms2f/xKosdT6n7lnDTp8ggOZV7bqlVLi3+HfVdwN7jye5SUvuj7WNlf8HwclweE+CQOB9Hr8I3H5XK661EN/6fqRw392d+CX0JcHhPkMElQuslL5MEPufhSDja5N4VncscvtUR56x31HiIRUhdCGFFO7cIlyI1qGloQ0bgysUWJj/FbbkkqLbpS6Mv0+wpynAQZ+xjzxdS6gkPTUkLeNNbKoCiO9EP+ahwYsTKhjISm4UP+6CBGjCkv/X8E9R5QBV5vLuVMIP8Pdl0j9edzJWnznj1bVuxRqcGhp95PxKO5b27p16pTs57tezX+Ga6/zC/HSy4NdLEwUVQAWkyct68AOKK8PAtPPqCgGhl+hcKEAkRuA3FSumNf6Lov/IN53im+sAwtcwWJ0N2mCFZQOCC6AgAAEA8AnQEqGQAoAD5hKpFGpCKhoSVsyIAMCWYAtRscfigeRslc4/QPw560Hw57AZOZ8nXA+AHiWfMv7DvGPKU8iv+zcgh/Iv9P6O3+j5RPnj/gf1X4BP5L/Nv9z/ZuFS/Ycx86VGIg/XIwC+2DWiww2B2k5b3pTaZBKIXqFSf62cOAAP7/VsH/t+Hki+xloS1Wu57H/+muvNWGblMgHfrcMEv8AAlx4ZTNkwGj//5Gzlj8cyMYgj+CiNVml/MwdUX/psTxyv4kxrv0NMULLD7fSkPiQnonqTOAENMbSNfv/XVtcv91HwZRzuWSDX5znkfhdzVBsD5loIBa3z83sxp32pKfm2DqdWRjA7+V8M97hLxe78FCFPzzu6/T4mPATfEOcf1b6HxMd+p35OiF40Jjo4E3N3i7yo0EvgxLDyaxhYfxF+FXfHVj6EfWVKrwV/SA13f/o00sT9ZLPrRne/+ejQYNNo5hqkB5hn4VEe8zcuCg1NfubSJ7nbgO4qngy1fo22qlyAxvLBnnuOZ+zQ/WDdhg3n8txb4rbL69VWOb/fABSGpucF/COpYdl8Ys8MeOekR1lSCz4VplS/SXBTTMLYR384Uan9t4Ql0rlHkORSFuAnHqHd0LyZ37qSW+vynNxeCtAT3psa5Rdj8yYJ7/zPk4f/fvBsThk9HIf+XGG6/79iMa3B43adwAZOls1slrO5KtDALpezZmnxw5IMBOyfTOvBFIaAry1fWkWe6EJ5KCAbplt7WN3YFf0p7ftAtT0hc//HHEuvToIFhPG+8PsT+07Yx+YTBn0Kv9X7iWQhRCWBvNUiR85zr3GqAFnlmv2jhkvbYhaIQa1phiaTGCyobtbGd5mFe6Fzsvnw6SXQGZ/jAZNN5yopHUM1z4v/KJuuv0/Ivpdjh0cHC+mmOFk5Ic6FNd++xUkAA="],
  ["sco", "Forfar Athletic|Forfar Ath|Forfar", "data:image/webp;base64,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"],
  ["sco", "Fraserburgh|The Broch", "data:image/webp;base64,UklGRoIEAABXRUJQVlA4WAoAAAAQAAAAIQAAJwAAQUxQSDIBAAABkGtr27E594eZvx6b3Uyn2LaT1qmdnABLJ6WTM2Cr0uhsJ2O/z/Pc4aeojYgJQPSCBWe6hy+vrkLUXO7KreM7V01paR41c+2+i6/4047rxzavnDl+zqpN+88/vOUY3YRUZfThDh1xoqSpODH+1MQ5URNxzumXLhpJGpM29v8iTcuAZEBTM/ZloDMDXX+Lzgz0MWVjl2ZA/rM0ve4Os5Ss4wglHeGJqi9qaZh21mIbXRqOWxHk3aAkJ7waBD6a+tSSUr6v8XwEWEGxZNQGJyEAEGILxZJQ06UI8WOIHTSN5zi0DCF+HmKdo4thju+nIMSvQ0x7StEoQl5vRIioIUrPkaI/E+XwrhABogfAkgekKU1JXmoFfMT1fOQ23uGPcnk+EHhIMADyV57v/nJqIuD7iAhWUDggKgMAADAQAJ0BKiIAKAA+YSqORaQioRccBZhABgS0gAnLnQZ+FvZjcrb/v8tts34q+gDfSateJl8o/wHGBpAvhXqOfzf/Y+i3nmfHP7j/wfcD/k/9O/0n5t9hn7Kv6gFGB08lgBeJC4/tTvfRfaJmXD9LX++SPwhznv3K23zZUgb7eb8tnmpXJjsaSoUAAAD+wLWaZobjZUOHj+w+1xC6SuGACbWN5GMqYc18kzRgP/z3kPv+Xxdp7QzouTngAR/BitNrdZY8TP/mlQ3SP70Ux22C///MElAPwQ7vArw8TPIC7TwTOiUYgraYW9lF2//CLq/7AvjAPVEu0CntiZbdOUd5lFroHlwCeSvlUcPAe6UikumUk65MxgV91XWlKv0zesWEM3Hj2Im6Ir+iu9b3GqghivyCmgVMw/tzJ6Q+HjA92GxI4e2yluwX+Fpuaue0Af/A/mqT3/XsDfo2Mmvzq9R1Z75cG4keJHjhHuqxOHqpuPD2UJF/bYP43hiN94rAqwGwOUMDbj7yUM1iUPFC9HXwvFbqDFv3brWcB5+fmn4/0PYHZ37jTHbsem8VBlCIgiI8aN2Ffx/rnRu7lywUmb/GL/kgPuex4dkbZ8PqXUESud9jSzI2jA09+yMZOTHQUFTbLqvYI3hvKq1a5XuYAiT/1NhydrwYa+tRlwTb3E45QUFXN4MynE/t3IQYxjdPWgNyW5+U0wkV/J+LwbofmKkjPf4dv3lghIFClBjcDsByux3HTdFcbU7moof9VgjUqpBuZmo+xDZOulyvUVywKpcBc/2v/S5dXsX2Qvhdc2SiAmyuvq4xHsWeiYxylv7ezFmG6GtMq0jhVvn+1JBzg6/avUdG2Npyt5LnnwRXsmxBFL7+ez3sdnaEZxosM5JLZkZBMAjr8jRFe4XOPsJHbCZXeoUgt8vQ04cinay4luRPTy7rvxqmhpav8IFeCSs1QXtb69OyK24pt0N+JjG4hjzR2kj9LTHin0SzRdRwArklg4NzVIQ3/e3ffcjqEz76xvL+d70jjeeWby4/DE7bNNlboPHON+GH7e9/YXME4tu94AEF39C4Vn/noIAAAA=="],
  ["sco", "Celtic|Glasgow Celtic", "data:image/webp;base64,UklGRrwFAABXRUJQVlA4WAoAAAAQAAAAJwAAJwAAQUxQSCcBAAABgBzJturmvPdlZjsFXnIg33molIvZXjNmIO1kBcJ7lt67R/jhlgOICAZuGylqpscMnT9gFmuBnfC6WO2Qnerf9eXO1LXEEwAXD2VGUnm8AII4GYujD5LivJCkeCckP49gTaQskGtSBsIopi6jmQNspBefSccEOPJlETbCq3n2hYmQPvOrM2XsQoF9JqbPwsL0Dhm8TpymXpGZOmt24nSVRQBrdttO0klce9fYAL8cMCUD/iDAMT1T4+UYeEo/Jgd8wlaDkl7CxlY4sUaFN+I05HhToteQZ6mmNVPrUoku/x16M3qb6B1I7/3qfS9635/e96z0f/AYev+bzv/b2TVWLQ/U8kUvr9TyTy1P1fJZI+8/jmBN+v5RfojuH7H96GqmHxVj+xEAAFZQOCBuBAAAUBUAnQEqKAAoAD5dJI1FI6IhFxcwOAXEtgBbfZurV2pf5X6kdsjzs3+Z/YD3Abzt6AHlq+xb5W9zG8I/Bn6U9hMnq954W9qb+1ZK/9L/2vgaagV5/4s3hCUAPzX6oH8F/z/J9+W/2n/me4L/I/6H/sPWS9fP6m+zN+1QzmVzCONcgfqkilL9ifN7dZivGtE+Uxesdsa1ra0IS6adR8Rruq8uhqhPp765D31YspuXv/F2vAAA/vi5DAvrothxm2J3GvN90i/wibv3DAvLtq2exqps7RAQ+H0cvyR4YwBSowNUMFZQ2/KDMHXcM1LaWcbJ3wPexDTYd/i4hZBjnzxSEcHjz6/KFuW/9ZrWdHc5jjFvbAdwNlLOFx9qPWQYiKwHznsyi6SZoLOoboKavVW/4B2PUQVrP9obCFBLH8B35qT4XwMJ1OLPvZ/ZgctvyFYXkSQMe0Qt+5JY45fJ1c09CTij5s9wXmjqcibkgF2013xpMTTDukP0OzM5iJb8NWAgP3lMZX5HT2qdwPhfIRQbiL161o0pQnjPsEvf9Xvfo8oHY78I+CjvcBXbwtmk7WE9Cuz6wdROa21pHsfF1DJZkMsQWMmEaB0VkLH/eBmngMQeOaVDeRxX6EC+Pd7Re91rGj9xgcDWWuVDRv7u7wneP7NeRr+2zq1x+dRmCwCGc/iSUwHi4/Cv9V8/75ZRyLUb15vnDmwX4Dy0jOsWsMdNMl4GMJhmVkxIYQ1LpHmPlrP8gV2Xa/pODk5/JSKrEJcJ9Dtth+02nx/zR9sJV9yYWJfj/Bqu4l/MAEGkh9Tcq9ebPbVtlTyKViCeyaeIS4uASUThL5zrPy2ME4/ablew2VA3+syAp+XDskRiWeeu5ls+JgrzTHaSLGvlVF2dxeV30qilD6Dk3fjhKr5x6P9EEs3Kxi0k2tw7yOCBwuUfOl9Ym9fQfxGVL1Uh1ded/JhIpWCBuxRmkTQ6c0gJAtKQzoThhkaETUAVCFR0LNe/xqb+Vxd9WB5JSXlP+eu2tsSm7bWxBZol6fJ/kD2lCXrfjptZyGr3wOzy5+VpwziQT9ptcCQ0ydfETbnB7XDCnrQaY6foj/IQunyw05tv1MPnmUAlTYx9VV4UMU2zWfZ3aWoF8z8w0Fjd+6Wtz//5783DUfGW7JC8yopTFtNq8YFLbgvPnfGm0D0w/fGncSHCdF667h4Yrh0vUcSm9uVeatxvQe8f+E+YGhwRh3/uGFDXC81AD+VzR4DEoOI8hPlDI6ic4j64Mn+kf918sBv6/sQ5bs356LdXneQ0sDpFJIHfwKegclQiBOvv3Cf5xT3x+rSHqSw/13qdKFdV6SpfEJnaHct4N2o0tzXQokeVPP8HmlynWvgjRg52AEZcpRndXXpOqFF+HDfz/QMWHR2cLTI5Gm4BPp/0fmNiVQlliStuAd8AxFKe6HPdfnU1zPuh1+m+dLRher0r/v18LcYy/VtIovvPKc7vZ93UctugSJjZ+KAKm/mbQMk/2QzDwAAA", "data:image/webp;base64,UklGRvQcAABXRUJQVlA4WAoAAAAQAAAAdwAAdwAAQUxQSBUEAAABoGtteyLJ+STVmhmXOZ25gmXKmCEytaONzPY4ZmZm9mUwMzPXMnOV9J1TVU0qfcdpRDCSJLUNiwyK5ZPi8gFEg3EZaoyf27n9zfe+yw+dDGQ4eSj/7r03b+8smIgamTNIDM4BsKNXPPXpHg6IvZ8+2xl1AFxKBabuf86qx75jA74svQ/dEnz9H2zghydXnVt3T8SxlWcWP/UXK5SFD4N+gi8KVvjn2WUOcDaBFg649NrPSfqedUNUeZJfXju+ckz73uy7d5Ch8IyCrh/cec/slp3Km37fQbL0jApfkocemA64FkvPGttLFoHREQpy761nwZq2Stf+2O214FQNflwLuFZKJ7/S22unwauT4w9pgTU5vWer8J75OsBGbnbKQ1UpW0dBPnRq1FYZZrzDMjAB+JLvzEAWMc3f3l2aQmE+P5pm2HqcJZNByeNbImmGbaRnQvDktiia4fqhxmhtDrkxgmYYa6TkdGxozXBDY45KTgvegGzYHo2Uog7ZIcPmHrUJVm4eQh3mHfdVSlT9ibkDz5gW03bSM1l47pgKO+DKd8r7LJkwSr5/ijODNXqEBZNGwYcHauOwqk6p66oB2lg7fkfwqYsPO8Zb29++0d0o7Tavw/VNK+ukoCv6qLFn/NYsS7/otzOs6W3HaqthxnoaayYd9EFDgj8wydhe9gEWFEHBB+B62OlHQmVFTDg8rds43FdbHXNvl7G4aE9tdcyei9AwGa6prZK5prk8mOwbeiXx/CYzjfpFddLShXC1PFfntbLPVmJwdq73yc+CcVhRJzVdDpfhiVCoSREeR2bG/aT4+bHqPBoC5RD8KHBVs7da5yuBZzXlGdjP6xq9is/M+L1ULOae8fMbnqAz7+o6r5jt3M5SUUre/paqvPmeaua97ynZMPD7XFXywxTFoZOqcjKoSuD/ruhmdJvoDqQ7X+nOz+/Lrke666/ufqMju7+aJ7uf1N0/289Uzwuy5yPh86Dq+XcEuud93fsN3fsczfur/86CgasH1RvV6d5Pyt7H6t4/a9+3w+FeFkr2Hjjd9xTZ9yPd9zLN98Fb4DTfQ389wxrZ91/Z9+4B3vd3ep9+2c7x1sryGWT5GwPyVd7T5KvAYuqO9Pk5knyk43PhNPlXm5DJ8s1k+XWyfEJZ/qQwXzSKbj6WIj82ks7Nk+IDz4tKRJ7+Nr3X4z8DDqc8mArf+8FT4GLz21cnwG8vma8FbAt8/pcV+fwAHLDmB7II7Xk/rAFcW/EaZ96yp814jTNhTYvxKdPuPdBSfMr90wDXcjzOrBbjcRKIP7rmM7n4IwCwrhFv9WeEeKuyGW+11ALOJhRfdvbKR6PEl61sxpclF083ctmTQ8TTffLslSNx4+nixw9eOueq/vGDb9x21fz48YMAAFZQOCC4GAAAEE4AnQEqeAB4AD5VIIxFI6IhGv6OADgFRLYAZViKvY9aD9t5rNf/wf4U5Dw3nalny9F3mAfqn0tf249QH68/tj7uH+g9e3oAf2P/Hf/XsPvQA/Y701P3b+Cn+yf8L9lvaA/+XsAf/X1AP//xC39G/CD9JfkP3i/evqw9Xfxn5f+9f2X9uP7l7TX8j4Xeev+F6F/x/7f/ov7r+6vrl/kfBH4e/0nqBfjf8p/zP5q/lv9HPv3ZzbP/ff9p6gXs384/1f3PeiT/Mf1z1C+s//G/unwAfzv+kf7P85PWw8Gj0j2Af5p/X/99/iPzA+l/+W/7H+I/LP2ofmf99/6/+U/0vyE/y7+p/7//A/5n/5fv/9Z3ss/cP2Z/2MdM3yX17M+ZpDvBf/2huNhyOQ6c/7WGM7z6pxkX782iYVzKw5ZZPoj/3EkjQ7XchIXzj2jwH1n3FW4dbRyMy3gv+pg2Bb0ZmqbD9mpxGxkJbNv/yytmSl1SReVkA7/YrOQAO9lgEwowaz26qDMMlb+ZNeAPqGz/O8qo4aAMta1inXNZs9tBzsNkbryErFxFLC1f+Itowlry2YsN7q4xtM9XUsgJwU3cZ1bkujU0YRqA77pgCQOLSl1o6/ZBSbd3SqAiTYRTamvE8G98X3I+ruGMU5k+JasbXNbq8mYpEckzKw5Rqh4JiO/6nwBs2D6IA8E5pQNC3YqFnvenfPbzET/C/YsNmAuYADtuf4wu9g9tu0ZQ8RsqVMYlrefoITCqFINZaDTgea6P57djj/DoECRnJ49pu27bWVY5QVG1rTAjNrAbgFHeNbjaz6J8tQTC7WzPEDXTTO+0Im9j0CO7HigAAP7+0B+Zge+wQAowK7MXXhxlc8ft00MNPj0qt/QFi6Ney/5caZUmXQhYYd5PMeMoM0GrsF8WiR8+9r5bligCc3rRR+8vajfsjF+odqRhnfObUuXzepABJaWuRP1Xqm6NjLlMFjYjc+m4GIoMAl+dXkUCHA/InrW2xA6h2FUjDLzfmC52bzb8geDfEuWgtrahW3jkWwYWCSHg/5V9nXkzmpKHBPFBTua7YvyFOWwBfRR+o611Le4OsLI/+li8SXL8pLTw60NO3vMkKNKgC2/PlX1DlIqjyLPQrDS613107+E4OX7ANtCVvrPPx1xgZ3GGX6VgKgf4QA7RmTDka7fTqjo1Ur72GAVx0NDo9LFQx7MA2RA2qEj1D6231xx2vB3ndyrKDZlQRh3i5if8vdkehpAlujTsB3kkybkTcxBb9cqI63CrV3CtvKo79pi0hFU7FFyN4DL/Kzb+CDvX0SsjYmIqs/fwh1kWFZcEWgRQdCLpriA2zt+pkJXaNgS/VVZ7e9K3QeYXQyYlwjhTznEL9DoCZpdsRmKNxMqsYXlAU6J533aM3jbJcfqz4sscXphXyzGpssy+EDZK3/7CGZ4ih3N/vmVPrB4VCQdfheUYUEPSkoyEOQEnPtJ0bLxk4V7ejAAMxhqUMUaK4bSyFiUUqeqd7wJE9QAfVoFb7acXycc51rkac/p+9vyG3siIHjeySNRE/hxHfsezgOVb3njdlT+QEr7vIVEBYT4scBdG/bdmMP7/0TvnhLT0+3XaIunfG5Hg3o7hJ3G17v0EbTQ7HmER8igq03ukwhZnWlm+pTjI8Rin5Hw9jnAJD8ySVAw+QZH7wkWoclHqwEHbX3EETRCueMklZe35w6n7G/LkFzfy6ILVP35PQVESozdg+Gdi8YjPvR07YkqhwWZxdYS4dLF9G7LWPmc4VPhioez+LV0mL+Fq1n7G6TUf3EYQDBIBmeLSDzGbgzT2x3+UFbE8laZiDs+eO9wFJ0zJyPBfA2hEGB9tvuqhZqBz8BAa+OAKaraM/C59jQMBgzd+E9Ff99WPUf81RnDZ9r3CaiqP9ZtCBxgNVfttKXkYZVEDfSKgHdVQUhlUFvAef/kr0u5+ezHguM4FTzH5SmoegxTQTaFsIwLcoOXhjKYn554Fv1yz1aLZTHP2JA/BiIVWJ+jKBNG/rWb3x44/D12Fr9eD5ivXejhTiiPQ+2SWkgvMD9msxlsKsVJYo8SJtXhk4tcnuIWAfaA31ikb6PNwRZF2erc1ofrJOL2AY3rkh4od8rHPHE2hRUqoAROkbs4gcy+Zc6/BZBwzkG9w6sxyZw8IzyrwD6wIi5slBcFDuKPUlqAQGtISB/xF5Hoq2evyYIvzcaz531crfSTwZPt0su+fKGKcp/euuli+ltYGxQyg4lPz1ZehVwxLQvBCN2i3tvo9M8+STji6KrZUQLl045hiL1VlqjY+vqiw2kU8gldn6cmun4VLHPQLtkD5T7rDp3jibjwSChDALFMMbtT6Nw8apByRaZwwHyLb0U7AZNphnsGUQ2L3QpgAFe1sb9EY1UyfvagtmGogwfKt1WswRe4Q/cNRt5FdE4nOrFost6Za2VOwgqLRa+Z2bubT8suIiPQythHlrnIx2oAHNXNbUAEPAUjyeJM1zQkUDaPpVYTHOT3lfgSkDnfuQ3anVar+oPlq2odHBDQoNtlvtp7jeMmIi0xY5rdPbpXpAUMoStAhxWAnzq7bl4ZwYydWTP25g/T57vPNy5lIBzhq3hnJvi1GvqHJ6sp73xwY7vZorSDaAMf0fO5ydSsZ89p3Ni/LosoBeUDOkJ5Z7SJu40fxGSlnd3aG4jFbxyprCt6Z3UCYoT+32SJLq4y9KqSUCrsu1Pp/yGL7JzBr+2OyxRUfMmSYAeyvDzYnuZpTj5LrEl3/Ct9eShwUb8UKLHskc563Do/GNpgnFlpWAO2J1wb0m3iTCZ2duR4lNAp6tPNECICTADj84+I53qniG8UrDmyzWvqcf4SGmqm/lwLCH92m1RfSi7/T6bYiLQ1qLe6bH2maqx7XvhQKd3fEA/bNTEdHnN5BC8XN+NvdXHCiysweZLG8YjxejUqn4opyjUc3+gexGyhp1Opma5bN5P2lVIdY22RM4nF7jhTwIAvS7l8Qcs9zS0/Zb4x0sQpWxqObSQcjdfe0W5u52yteyEg+379KYHj/RaRLO10G5VjnjJS0shmKXbdLTM4+KBvdp0BIGUIJp3upoiypI+QuS1r/O8Xt2BkbBOoarNqYg/AepyoqulOtTbGfdbqfFstG2eao8o4S0bviDasUCZU5LP0nKjZYptEJVN9p4IF1Q8hwQbVNO2ddnUDuNi6hYIy9Heqmhi28ZUGIM9BUDR4sQXMKDxT2aCqMeBi16KTcDZjDyU/qJxLDHNvuReOZsEufD+whDOTrDok931rMniMOKBrBw4aTp/TCtJDLuqNW+v3B7kR+M5vfw+uk6JTV0Pf4bgaxdDAekuWIl897mdXu7z50mFV/PaUAaMJFWnawTtMUAkbjS2enc9Kc3szQzlCPo7hvbKY3/DHkzNPhFFlg/jIamfCjfZ/XCLXH8z1ZU3t6/Qo2jbDtRVwTIurJmhXoSQwnCPBgy1bT/sFOUcEUhkJuD93eXAA/NkLGyMhMrWNZ4UlFbdiLwKy8Iruo8ziy431sLhMh2m8TLJ8hikDy3VX3xO0mtsCQvkpKFIV4/l3KI0J3s0UQGQmf07+7mb//bAAWLJd/b23QtTFgSKUFPtnRsbbKauKnI2UQSO9QW98VNbjY/D4Cx92Jqfmej3hdlKZXaHcIkWGD4j4JWtTVAUX7zoEWNaQ71XGp1onXVtSlh/GRKvxX/vm+SCjR/pU5qUZHG3Rj7s/amAIWBizZ1/k/nDtEvMlZzM2Gg8chF9OG7uPBIGoDl+mG35FzGnIiz3/Z7U6t/OvOuFY3C2LvqONyNEBq5IoNT1rHK572mPuOwMUFi/QUbEzdIORzjtbs42SYIsTnMbAr0ne1uVJSIBVlIctezu8YIg6lrxdx9ua6OB+qCxOBQ0YE4CSCSXlv8M3AfO5XBmQKMyrzrpLqTgbL0+7LuBvXv1ihXnFvvY3u0POgsM16KRw01Nqqn0umXNNXQ9pLkJGWGOY1lHh9tktzgTkHSBMe5JszQ++mWHWvxaCMPl4waK8f7Y4T69XHZ2TNtDp1OH+WXl1owajea2SNVrepiDgWDOo6pDJSPtg6JnF+mfHcUTrl+g5Lrc57tIwoVMdSTnfMn1P9v4gA+QXx72gERaLGFYYuBjwlC3gG9KcWpsczgJhkKyA9qd1ujTcVxRPZtDp81fOgJLgv4P8zbG5mVhMcnJGFoWJGBvU6ISozx71QiykbsFYPlC4e1zHbseWW61qfVFBFX508aBALUFvNbdV4vA0byatgeawo00xWNZF95Hg48eb0nDjh9iJ3z3dsOJ4wdl6Y4dKSzlNmvBqq6nWXsaB/el+SdCS2D04UGQq2pl+XlCqhG3/HMX2znMClwFcN0Ocbn0rXSmHeivRmeJz8aifZYV2xMokUQIDRc1CB5tD0PLY90Pl1fsCQs/3UfxMxOgq0MHvJEPWKtbsxPSinesubwpSi39mRVWSYAiDZ/fBL6J8XG9ESfG4sLo6Zob5vUBYYHAPD96AllAM6I8GPK621csI1nUO1oc4ooJG6mvlGAgLF9PMt0L8f/SWn823yKEI5BqUlsEYQwMPzNdeLeC6IhxSDYP82cCEvlrk9r8SNPEeZgOOo1dgEBmw0aL9UTB6LO20W75+YeVfW9pghjGo+EWDKny94PZBN2n2QoVD9gfEc5cFpS79ynXbdcou+A57QDlQeqrBSL2/raYObaM9zoE13F63Q5Hily7E0JZC1aCbb3i7cCs8g1Nt92Yf4yfvERj92/uU/kSw6esXjf9hEc+HXrjWldVPfNtBbq6QMUTZ25h1hE0nePdMM+zWhWF/G5HS+wF6okeO1acvGlVcgHg5DlHf/oFG2lE7U9I9wBF1zB6sfiGYZAlhwhhJ0FBIsK0ceeog+DAheFAKSlSU+pHj5fKxpYn22v+rkd62f89AZ/eKHVXihXKeeJjJc25FuDl1f+9oajYeLQtDl8rfU/jZ0ZS0TN28ZGl+XZnWoJUUN3Q19rj8//aKe1me7Zgm8QnV802cY78PCGwhfF5WrhxxHWSvkE6BXGe7jvf3TQPwSJZ4B35/jDt/phuttpFr+k91mtJCWlmOOHzvNwZp+iReMLjDM9w6bhIebReohQBrC8uF54YBx0Q4GWsbyhVXEQgvKNWx135LpmnFZRislYZNF6Qyv6Jj1c0mSkO7YGnIL/P0ONFDwXfY9+47Igc0JmKwrth5ag1myU+vaX2qC+wJa4qhfhLz01SmIxzsGPUiphWTX14uQ/ImL2Zs8mQbyUWfZfl7QYUzwNfxx6fC2i9DAZWn5dLtbI4jIGXUEfGpQAy3G3ETnSfl04OC1CKvUtMdsfULfDHPsD3i8b2vSEhoWNmGeCe3TJQs/8H+WaS+zBv+GozyjHwxXh+WHmgpQ0nx3m386Jh9rUGegz+VSd6U1Sg5Fxodf2gMVagZiCRpikpwso5dsfnlak6VpVSilyXl6jpUtZgQxsZm9hJSWRPbHH/jcvg2FJUHTsbc+Z0p4ckVc+9HISNL11I1l9CvyWT77pN51WvlTgrsd05JmRpOAK9UeH0Y0kgZgQFUGW1GttcGaMUxaP78F4XYh/EA3Av9+jy4ZbprfzOku6u+Mignn+ItQE94bB1bC/e3sdnixFuJKPOg4y1OW/V13qzNTte0Ll0ubhg5UrvPkqvVPzZ8RxsmKuwdrouUVctyN0G+klFSsiqIgbazzoSqIq0RdXFf5MU5ON5uVUsmeEN/DSTR63jM267rVFbg4t/aoBVBmHk37YR7RHGyXrf8arV6ekARuYL3AuojwkMjduWAA1DFspV5NpoSSIwXdJhCI+/ziFbXstY9tRL8r3raZq0d3QMpXnHSYAkUKSv+iEeKK/c6NV/cokrUU8pu7ClQt9I7SG0UAzPJblfA0nxV/vFVhXbWLVsOJRG+8Lwo2JFoky7eJSgsxFZIvZoQlnlui6qoLFt2ZZ6ADPcNWsUUFRATwUAKfubhjqdWTfJ0xFm4tXLj0n4c8oVDmbvcay3ix5lLSAxk7dVIhkCjOiUBP1TsTRuV0cnG6u2UUo+zKfM3xr/0c1/5on63ztmcD7rSJ7+bohL4UU8foaQVEZrxvcbn/2a9MuSs730zGHmhmB0zJd1sqAie3al8ol12q5tqqoOO7lpCkI3i/exf2sndZUh2IDeCOBVJnMRSFzJ1DpvDMatliv5m435Ptk/rB64ODRRTUpiYLnIUFLcGSmiJ+mfD/60/JWfbAvSxJeM8A567NfBb7pOIXqu4lTcopbXq8cdbee8m3psZIRNEbuqMigxv+e2b+p06iR+g8kLENWpeFjSxEDR8LrBmk2Is8tq4bkDIzjLmJ+/of0EZ+ZGZIchAHxbnAmGsrRqOleLgjNwHvcY6D/K6fe594LVTAztoeBDIvJapbI7Eii+560G6N1onOsQXPd3T8WzJKYZl/nozc4srE96S5bYDku29Mj4WM30CVussHKaQMzTRcdQ3zPjrmsxTqIwfC6+r5H2ZRZaw4cPjYCd66TqMm3W/1g8A7ealmpIjOocUqpkWx8vmz8c8DBdRiznpYUaH1zMTZvqinvzspu6l6wGKnPrO/4keolNnDoHXX8i7Y1TjpB9Y/oQ2wzck+sg55EkkF9WHIzs3CRXTYKL5EzovYIcmsPkvaB8jIkD2zeuHHY8abqffOOraC9NBSH3OM1AOWcBEXZBnZl5ovIRwRBdaK9+rOh0lLWRHxcZAvoGqCOdo3/a3+2w3ZODau3rtQD6u5Q6YUPcWjInI1O613DVh8kCSvdPsb4v7JlBglmBj/MnjdA7Wf9GrSscmZOW9KfUrGy+Sl8OyIJKSh8DFM2b8KlqmXLxNOIYA7rWVveZaZDW0EktpeBrAmhbkVH7uSw+f9mM6XkrZKFG++KjPqkZ4bhBIcP7rVc3h7c3YdtiYf6g5+w6xA2/6I6TeRZ81iaMuRob0GMBBArpV1QOi0xZC3+Al2OMh7OH/ZBir1YkBwUwnEumsdckEeLg+WPcNGNi/xgEZPNo8WsYxjxqDT41uh4ivqbFmXCZS0ywWyT7JTY6f6d/ETuUcw1nK6LMZEFP7vt+bjH92EsIxyzw5aSaYIyih7ZMeM+kFadFVD3ppf8c7H6fflY7fdwTaYLjXQK68a1avtmYMRJIwTFA4sHUaqmLRzt8mcRoNQsLolMeSQBe+Ta/NsRoPR5ReSZEft/znMyn40MKwQQrvv+p/ScM5FNzb9tUM9hmqC+UZpO7Ag0kl4dYY/2ncImf4AcymEKNkb2TejvrOGJLaZQvR9Jz9db511mIRxXV0gz+VBL0OLV0fR4hzMxHvBzUtqQCNFsPTVl4I4U8SZavJLoFf6wUNfj1cDl4My/fPxyZZI7DYUGnMHdYO6TME9/y4JBOK2Cq7NhQamNfL9RaEPh850Wx8+CKzzZylmWPdM7TUthC4pOKzbv2HC8ftbUALAkAcCTYaxo7fOFfj3wqUX5atGtVqZXUsePrkbwdE/REmiN0otN7QhTXcchLjkdR4hOgVXGLGnqlOAi0WxnJxD+nMEmDoaLwEHx94d/JeqSAmyQipR2ZUaNTx5+t/W2L/RaoNygPPWQx5jkeDmODQSxaFX6cVGgjM2weUnJ07XdPmLJfd3QMsCpOKMgK1DlzjnWQfKRTjznn2/kbjy0jA5Ti5IHIcyU6vg0REQAgI6twAaRml9zJKl4N+fFev2VFiEVZv996mULncsZS6rYT4m/gYmwSeLSrPryaR07GD5ho9wGblaI7n/uBtHt8EveP6Jboq7cKEIstnPxUvyfEeva94iUlBEkdgL36CY8k7kJ5HGRLvc96URGwfQFggLslfFNtLkRwBCuvdkK1/jYz6plCwN5oxtoZkm3ygQMUda5YxMtLKDcXx/tWpgW0p5b5nxTuRIbMnPZL8/m0XxXITR1ltfihrumQwy4h5BEZcVrFe1BMM3mH/zKJtYGvAx5JzaCqW2wpt7SMtWjAwrVaK8dM6LTYtPvsFTlhJowY9cTv3weu72bv22qlgRgMwOBHcRBMk+tYsw6luNioHjz4dR1CMgowLCtoJ+1pqtfbEH8fn/8B8AAkiaVsejs9a+oyLX1NfokhHjPGXgyvQiHS9HCMhpaBF8Px1YMEvNs41ZBp2+o+7qwsUq3s7VpNNkmsEmrfihJ6sfKDx40EIzKQcgMMQMXSQA7iTrMfukvwd0nSpfVkz6OSBS87Q8gBnXg5cZCkwJEJWkKR22OtQWEBkmmCPrR4RUKARxJvt21jwCoblYe2IWOr+Hvf2EW6vgDr+dvb9qcKOEG7F5CDBr40o81/IkbtML16sov0p6mHF1S5FKEA6TwTXoZMEwYMB9YwPqTEtriHntC0sBvCZEt7sI/gdHkt+j0biltj2ORZMZB07Z7zN9mqZilCoXo7WcF+uOLApjS1w6emiM51jzdHUc9/7wXB5C4AAAAA=="],
  ["sco", "Greenock Morton|Morton", "data:image/webp;base64,UklGRjIGAABXRUJQVlA4WAoAAAAQAAAAJgAAJwAAQUxQSNACAAABoLVtmyFJHtAbEdmztm3bNo7MI9u2bdu2bdu2vWOzMuL7noOq6sqOiAlQP5M03bY3fDEiW2vwe5dsVklJDYagOU/9if5+ddTMiqGnJB0yGLyYA24F+HNPKfUQNd8LkI3+WobH51DsV9Saf5Md8GKAFQes8MvKiv0Iae6xZIACTB7TAgpAzfDZUujWp00ogBv5gXNvvPWWix41zIHChurrUmnHkcVpv2/xbX8Fftl2qQdo9zJye1UdKu0DDm7/7qzVwd1hFe3yrzk47KVKUtK2mAE1zys+QQ3UPBr1IjVgxtZKimGRsW5AgdOTPnUDin+idCYUwHzMwiEmPU8BCr9tpqhPunykqM1/pwCZZ5W0CQUw3p9HU01VPUgGMvdVU02leT7EgMJG0tNewPh5FrXP/7877v/Nq/bZfsGg+BNaZCKOm68bljjljNPPPOlVDOOVk8487awjZg7rYY4zYeGDMcicJ51L7xtIF5DBOPAhCrhdfdLxb+ZWztk7eM65zneccNI15lD8/u9xBt74dmSHYbSyNVDquvUujjO8Boyt7qLQoBu7bUABpjjgrBBexBowjtZaOFDqYqXY6prmO7eeClcrrWGlOJML7dsHvUDpKXNo1Da0ty5+4s3HXv9oeYVXGzlWg9Z7863HfmtdtfijP5z4xV/PzapmjtC3//30zmr/DK4OgBHAWnqtoe8nMO5fnpPutR+s1Os0dJSq8wH7a4lZ3yJ7i530ekMz/TPi0cn4+utOZCz8vahea+QYbckVeiwPXmjqZVdZbK0t5pBeaeRIzbHrLGGOJRaM6pz0UhN+mIK6xhhTClEfeO5pCserrwoKMapr0pFQesgMWyNE9Rq1w2hyfzzz0WIK6j1puS/J3sWcO6ZRUpOVZngQsw4FO1qKajZJp0ABMoO3UApqOiRtM4pC4YNFVGkgKy35Mc5NUylpYCtN/+iYY6WoXgFWUDggPAMAADAPAJ0BKicAKAA+YSSORSQiIRjszgBABgS2AFt9sUC022MB4i3SA8wH63etf6AN4P9CvpMv3S9JmsU8xfr7MAi73wNJxMq8d31P7A/6xdYj0Vf2VE5vo2GhhY5Kh8Xy//u3q9YjFhu56scjgIpbzaqymUQW3rrUcY1qzDWOMQfEe1AA/vzXWObQXdCcOI9iQoGkRScTPItd9ixNdY0VQTuJ154hE/uqcdtlDFn0MTSMFMGz4/T0c9UIcP/C1bYWV0Z4eKy6pnllnxDzE2B592B7DLiyC3Bgcjx9GlV8pJxXAjEJlivTAK/SDOzLt3WGNF+CBeQnMafalZEGHm2yhyyspOQ4c9YNc9qhZbL+ziKyZwJRelfx29p6lb6gOZjHA9CKckUKC9T7lR4uA/2nvJ1v88drhzb15Ar7DBLe7jUj211MJSFQ2DF6qb7Heh37a9hVIaQz+ritqG64UiSKX+4Hg8F1JiCHIguJPuv5D0daDYY+vvswu1+MfJweN9Yi8Xv84bLefBzbdeOoEhXzmFeEwSpEj65vP1iv3dJc5/GQwu9Ulukap/3IFTzxVH3UcT28JwIU03v5/BOF916TaKPUiwF9Vqix/S6Pf2N9F3aC6jhmhw1GyLALWw6pBkHtX+MWb3xR50n0JT/xw55tuhPt/31PbiSJ6XncR9gU2do+5m5suMozbxwNHqpLzcz3+E0Wc2bV6FkxxdCZWi+McCoRuJ7E6wmCf/aPhx7VO5cia0EmhMNqWfPgwddgewn6THouqmtNdL+KOnx//Fx2/9P/HpqW0xb1v1Y8rSxciostdxFqv64OxG7wv+rkBLsEpiFxdG1V1tJI/rT/Itoqecvmg63tQqZGMCc76AJL/913pdz/t0Oe/TAASib7Dzs+HCSKCLPXd/J5oG6UppmV/msS/Hb/VnT7V/3m13AtBYqQoI31XRvOOx42qrHXTt3IRl+9cbS/vvXUAPCqztmpf+R2xsmy77n/X+VPYZg646f80zc40b7VR+II6GnK74IPQSMkqXu7m30dSSL0H8Dk48PoImCSxs8KyfDZ0x9B87T8dOxcH/0uYN1AVknjh/A+9dK3Z2f9wxz3cQAAAA=="],
  ["sco", "Hamilton Academical|Hamilton|Hamilton Accies|Accies", "data:image/webp;base64,UklGRqgFAABXRUJQVlA4WAoAAAAQAAAAJwAAJwAAQUxQSIgBAAABkJxtkyI3f1c5A7EUhZnZSYiioRyMJ85ALF3NmINYOu4+01X1izy73RFExATg/5KA0cnnn7c7Zp3tz8+nxoAk6F2Bx2/32Hrv3RNAe0kJN5ZIunmcCzcnuXwTKbUSyFymW7B1mDPPC6SFYmCZYeyjBVcGof8RjP1mE+xrNPwzDrlA0sBvZvY98+9AEgBJZY2ZBTM3VBOgmGPDog0XoFBcNosyYX4VKlinsbBxE4L7dBZ3PgTeRy6X4yNGDhnlgkejU3RW6Jx9SavB+PorvQbn911GDcG9DivtWi1WT6eW7i6jhuD+V3oNzh8vaTVYvJmm1+CcHTlilAsej+FD5HI5PgEP6OWcjyDYoJUybkEUV82iTJhfg0Ixz6ZMw0UokFTXmUtkbl7SBEDSwF/m/mX+G0yC84LxP2yiTw3/TUBwsWJwlWH9sODaEBT/F+iC0S3ahTltUSFomxJurZB08zgXbk5y5RZSQo8KPH2/z9YHH54BmtCzJGB85uW33a5Zd/fbq5kJIAn+D1ZQOCD6AwAA8BEAnQEqKAAoAD5hJo5FpCIhFx38zEAGBLYATpmHIwiOXO0Kt3oM7treeZ9AG8b/sB7Fflr+xd/jK+D+q+DPib+D6AUk6yYhV5h9IF8Z58f/Z8nfz9/1PcI/U//kfmh3n/109k79kRNX7h79M+hs3ZsJ26Xt/Qkb3Z+SO41xD1croeD0lZCk0kikETuCS34YRVIEorVY5TAA/vi0LBa2Iwl32T1Z5gfQQoETujhD5A3uvTa3ThbrJHGL4uW+MF9HOsL5NNnJRuTIMJcIbQXZefwnlyh9Yun2VpcobBmna4FRjP3USgrciKI53DFhW2BOVmlRvLSOEpRuqCLhq1omBpgF4nTH9cHvfo63PJzX8vipXkv40MJeR59Znk/3a35K36tc0JBwQP+GKddKOCnroAhFtglT8KtAuA36Pp93WLq1Tno7hZb1t9AE/e4jcqJVOZU+Y/8QCSRrfdHsV4FO405Uga7uOp8mNFAPf9l5M5v6VvJo001Lg3nolbOLugIJC35ZkgSZbt2YfxiuxLbGv6b6HFl6jIas1jSw+P+q3d9k5XT4RfugwqzmH9PMEEqvJigokTUtz8FXMTmUQToPH2pWClDOgAK/0/TNeK3a8KkN4wZBKJ5AmAedY1E++zuu8MzjygPEW8hDDvYL2fCpMEuGeWD0wUQjkNYATWM+CaeMXFPuNpL8Z4tJp54GIMwkYeokqz7ZuaT4I18a9Zxvr3wJwFHmPHkZ25Su+5HlsDChSaFCsURTuMiR+Lbt91bPXdpGBnYqS9qGodaNfa6jOj4o/7WlW1vO8JLTB5jyOg7U3wFHx7vY9gEhgFN1ukeq8p/Ux4zxIgunXCQPER4H0z0InCZQ43eUarf0x5E8SX+tKRQogz8/ieGYqt+ZB/zz2bBJ9L5uoJpZ6dd/jRuk+sjG3mhSpokcZeYDL65uzDaqfTUkBKtXuV25AMcAnFPvNG9C/yAsQs0RnMkazP9VDjomYueHLIfVVVbA3ql2Q1ttSwPbUWGpB/5wXHnTFaZ3+AbadbVBGUtr8eFuhMzKNz/8F8BcnU0n0pFySu5EdrwGO8gDr/ev7ytR4U8Qkg3dKgw76PmId83ABmSnGw5KcgQ5PJNitr8kxUxBD5zji3GYO5fBcUgzW0NRgWJquIJOA5PsS6ytRk9wm+H81z3zTkNN84Pp3MzBt/+x/vatEPMXq8vIjiZEzID8G4MzkuegsBK6vGKy8DRCPFEwS8fpcgxIgUAO9B01i/jaSR7gZ6JkPR9oHPrm/jwgs6ZfdBN9hyceaav49kaWazKpssej3+bzVW18yy5CZ6SzJM0/TmC8XvvsS/HQrano5lWvEBMbJRsE2kPAng2AAA=="],
  ["sco", "Heart of Midlothian|Hearts|Jambos", "data:image/webp;base64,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"],
  ["sco", "Hibernian", "data:image/webp;base64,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"],
  ["sco", "Inverness Caledonian Thistle|Inverness CT|Inverness|Inverness Caley|Caley Thistle|Caley Jags", "data:image/webp;base64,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"],
  ["sco", "Kilmarnock|Killie", "data:image/webp;base64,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"],
  ["sco", "Livingston|Livi", "data:image/webp;base64,UklGRpwFAABXRUJQVlA4WAoAAAAQAAAAIAAAJwAAQUxQSJEBAAABkLNtm2m7A3pn5gtK2+lTHVSxbdu2bbO2rS5XyqS0bdtO1uAN11kTERNgRMRopbQRAdDu0fF8ACLGaCMiCul1nQMkf+xqVBRpN+6c3imvRtnSVXK6rr1EMniSd3eMaZ5TM6/VmA2nTrwiyeTTx+8kGRzJ4DzTfp7kf7hAksFZz/96a11gcPaHO1T+HQNDCIHZOk7EQTpGDKyjhtJGCHxXFjkMETzPK5T4wJCd42FAXafPznINNI7RxRgPwQHaGH0gWBfDsRMEq2NYdodgbpwBEEyNMwqCkXEmQdA/zjwIutLFWAZB5zgr4q2BoFu8nrQxVkLQK85iCHrQxZgCQcc4fWFQjz47zzrQqPqTIavAL6UBpc97l5UNR2EgGMQko2BZCwbQ+jCTbBIuhQGgdJEjTDIICXfAKABQKLSPzhfEO26BVvinUlhE2nSWnAet8F+l0f4Znf+f93zcClohraDCbtKGv4Ijt5WFoIAGaHuZ9CF48kJLwKDAyqDIqDskeWd4YRiFLA1QbOqT17OLAwYpAQBWUDgg5AMAADAUAJ0BKiEAKAA+YSKNRSQhoRjuZQBABgS2FmBf1X8Aj/4kADEIjMx+RF/z9Ps1/4D1LcqB+wHu78wH6J/rp70P9m/YD3AeeP1JPoMeWB7GX+N85SsHcbvnOOLSB/leEGUEcc/pPEBxRf2Pw5joP8H/0/Kt+Yf5//r+4P+qP+/4ED9qhpIx2tCAZPaNTphopSu/SmVdN9wSx/Z4kfxxnlxIE7d3jKEqV/AAAP76vtFYcwA+VJKVrz5LmRetQ8M1b5Wd+++XZxH0N1D//gtWzfmqGwGR0/gvX+eGzz5SaGBekP9ovSI9J2sbkJxLAQk2agJ+cSHce7bdLBCl6MEP9qzBXCjUHrFYAYZ+rxOo+E5yFPwLjJnJW1v9nz/1mpfaqtqn8xU2+vivcp8ghhEtdHfQ8T0eWfyFO9IGLVEBxqEk//M2dFFWyeHuwd0Ngjhlr8Gv6VVre2AXM6KZsIGuEtNFZ36geUJ+JxCkT/CH3wIjVhGU7/w5VTGVuVbNbBJg+TtKHeEUtk0jjfwzqUIHvR2703RSbadWt/Hh8C0+JnQ0xsWdprrxPEH/tGWHSsByIkLOogYqGdl53gIsJvmjiHZVK44hXUwrmArv3zT3c9///86t/+ZMv/6xDylHDylkdFq3pbeC7I+l+t6VJlcGFf1Kv+XJ4DheVD949/lyeA4Xk96Eqv+gzkVH8DXm0HhOI6ahPrxvEZv0mt/+6sbbDLtnmxmGL6t0XeDiJPm8te8jJ4L2pw8VlKr/+AeO0TFS7YO3K6SkXd2UzJpPrWdfThBzOX8Wbmx4JUxJZioLbFDquvNw3G2MIqtxaMj9kwSiQhHmUmFe3xTVL5jsoFfVd2qa/c7t8zlHAufo3J5YisH/Km/uk1Iy5+GFssDlUO9JA9R5bxthcUOqA+xUH8iLHaBxHjoHBntv9hfWaYZTK7AHUOTa6/RuUL0Z5qsKTcoTwHqJ3+r9wzjCB8yRxLFA3KBVDPNQI9s4F9aNMvO1O+dV/woCxv19k2EiawgJNyhDhn///2uvCWpNTGHZqYw7NTGHZmuiX8xPhCbIp197wQ3fj/eCH+okSfa565E0pRgZEA4A6kp9ZrExF+6OUt9syUi75ZgmIfPzAdk9W/FGgQV/0b66HjmqfmqMN795bHhKVmwI6l9oqhY54Z+t2eF7ggR6AnxCJfGJzv4ATdv1Cr1HmBRos2l63gzrpXtYxRDyuw30lT0tsnXctADeV1T7RfIu3uF5+Y3uRa0nNc9Rx4dhsXvsLCAZNLjgBX+5SeOXb8fpul8r+JCm+NbP/eDaBRYkClRTNEUkD+fd//2a14rwAAAAAA=="],
  ["sco", "Montrose", "data:image/webp;base64,UklGRlgFAABXRUJQVlA4WAoAAAAQAAAAIgAAJwAAQUxQSIgBAAABkCzJtmlbY+11nm3/gG3baPn1rKZt235N27Zt27bPXnOO63vW+YKImAADAFlLthm4YOv1e7/pRMRp+PDOruWD2pTLDgAGRRuM2PHwL2MbfXxgXOti2PODydU5J5oGFXFOmfznflJCJ8rYqrhQyLkU+hWuMSfpvIjezoGmFC+OXWEyv6B4UH4vaCz2MvQgvAJEsMJLyI2wEQzxtD7ZoHhY4s9ijxfHCzAw1ygelO9yAAW+Uz2QWgaoTaVPx/ZAT4ZeQo4G5njbCByk8yK8Yuw1ihfl+4L531E9fSycLw4K5Y+Lt94+FwmuUjy9yoNt6rw4Hge600/IyUDxP6o+hJVhsYShh5A7YQNT4rtKzDT8X8ZYWHRjVGMV5WBYABFMZ1RjolGuhgUAY7GQ6mLgHFfCmmQwAQb8p3PpEEeOQWCQqkX1MyRDSUVDJS+3QGCQRgvT4QhJpyTVkbzYxcIi7QGAyrOfkkolPy2rZwCL9BprgOzdH1P4oW8hANYglkEEKHpPXpUDrDVII1ZQOCCqAwAAkBAAnQEqIwAoAD5hKo9FJCKhFxwFmEAGBLYAWo1zxw+5XIrefqP20XmA86j0RbwfvMU+X5nQqzgPn+hr2pQDz/VcZOkyxq/5z07v8vy0fln+V9gT+V/1f/o8EB+jpRZE/YrZenDsy6E85CGt6eYTwYUr3UUmt/aRCjkkj1e3MFGPdfBav03O1FI3UFTgAP78k0QSUGMCPZD3TuzWV29IXoHleJ/+c3wiWv6i1waIv7QkB8Ckjj6Hju8DCV1c8BKm8A7cYwpGhwM6lZlvOz64cM/wmBJzn7R36YAc0If72KEP6uMFh/Nro6iP7nAyLAflPm1GWbiUNBxr6oy+cLB+q9tO3/vywMu6+nGPDPN1017UBcv8cZIPM14xoKf5Smra+LKXuTO3QGQINL38QoBFA5FwJnsP0lp0jRcUsA58cIbOt8QY9P7zCcB9/q/1kFxSSIUkfQkCNRQ+ri8WZOZsjuDm5v5KI//FPopensxCldk9co2ew16RXVn6rMD2oKgPovxqFGlXCYgNnqKGpmj9CHvcHFfioLm3qN2suR7rCXqsrZkP4SC1zrFTkMNtyvhOLdgMZGfAPn8eK56XumUBCPV6IEWy/XT56TzIj4yGFjm1nwxf9biYARMX3C+iJx0yFxZr8jA/7dXU+UhL0xRZWNC0k/8EvOXnqOpGuJ2aP8Jg+GdA7YASMLb2TOhfIC4+OmIgrYFP/dmcgT+//zAXDgtBBiwczG8Kb6w75xF9yKC2HwdPaa86yXXiRaW1gCZ17SObyLLlLyb5IM246odJIQseTpV2+UPwsbJI4yOVyDZB+8t/25d5nttcWrRtIyytdYDEZN8yxyMar9qaAvPzsqMZGYpnIvmT2F3IGmTetUP+0n0E78S3+91wW+b9rfn2VfaxNviRfcHvw6rFBm2CHqsH78E8g11sMGIWBEgBq0PDt1aRycLl1uNKggIfptwfyooRYMTL+Ux+e4TbjOZJQ9ENuBMLUG+ZiH/0dx/kvC/xBdUIbw2Pvy/wM+Lxfw242dwi1llEb1sHkIxz/6zv1p+D8NaSssrj+44Ec7ENq2/M2v1GBuNgASa/CxB+m3dSKeASmtuYqO7vRUbf5FT0WN85P+IAPT9Px0PH1MHiBQ6WAzjDqIbPtf1CynZ706W08f/3Xi38ZIP/O/3NwykN//vOH+7Nv5iWDofytpdsBFW0ncWHojXwN3gYBptL1/IjIz4nKQdcY2axRrIABL9cTP/GBOGBiAAAAAA="],
  ["sco", "Motherwell", "data:image/webp;base64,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"],
  ["sco", "Partick Thistle|Partick|Partick Th|Jags", "data:image/webp;base64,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"],
  ["sco", "Peterhead|Blue Toon", "data:image/webp;base64,UklGRqYFAABXRUJQVlA4WAoAAAAQAAAAJwAAIwAAQUxQSMYBAAABkGxtmyFJX0TkeGZl23MF3b0a27Zt297Z1sq2jaVt24qI/xuU4g4iYgIAQGkTRVFkgGKdlp67c/fujb1TqmcBDGLqSAOAMYibtukNE7w2Li+U0iZSAIqUMgow5er1HD5yUP9fpHdeRMQ7ks/7IGap7nu+vATS516zjO2ECXpLbspRov7MM99J7mlykiS9tdY6YZLe8+4PkrS/35f8Rm+9MNVCOuvEciTm0zGkF5JebmY12W+IDxHTsS4MqtGFctwOgwhr6cKIfC+tNLTO84I+iONEGAAGbcIIvxRXGgAMTtAFoGNHRAAUst+kD2E5J06+T5QwK2NoFPsWxnE7DACFIl/DWG5AFCPv+1DL4kR36MNMjQGDvXQhHFvEijCcNoDwaxHo/zTKWwng5CA0YmocpAvAJohiGWQEcLxsNOIaLKNNkVhmwMRTOtc12tT85gxoJKhR7hltCuQ3V8EgYYPK92glGSdcpbRKDAaFDpLWSzxxnm4slEKyGuj/hKTEEJI8nAatkLxSyD3kwmfKf+S7zbUAg9QaQBVcTEeR9+l5AaWRahVp5Hog3nEYoA2CRqjH37ySOdIIbbCRUgUGwbUq9GAdDJIHVlA4ILoDAACwEgCdASooACQAPmEkj0UkIiEXFZhABgS2BlgAV2eVE/sjGNVCA2ze4A3g/0Jekz/xPnAViPjd8Yn3n4zhB2n90Jo13zu7dkO/NX+1+D73Nzm//D/gvN39Ff+D/BfAH/Mf6h6WHsR/Zn2ZP10F8vLyGuBEMtTbAMuuKk0Awl/djPXt80jxZGUfkd1z/Fafuvq6GC9QK9K4u5cpN1RngAD+6349g3y5TXo8pwYna9U4+v+BI3Nrhk/pOH3Rkcbw97lT81WMP5YTvF9jQ39SpfsFFDN1YnkHzl9xrChfIGPVbPDO79v/5sudBvtD92Xz4Aq/flQ/qegjdGkR/FjtlraUmg4QPp+KEPGVvdabYYf91/+l/OdGz9kd5KmzHAoofcAz+foYR/HDhdihmcMBUwsxOFMJvoWZaY/dYWW5vbduDiN2xOxM51/7L/+9I9B3pqoMqsC/xhtpKlgBfEvdqCGi83S/jq5hsQ35o8XXGfKpHC4h+lfpM91CicW3NEtfmsh/8kfHrJea4u6HQbhyAuUxhKIe6rTV34AQg13rjsEqDQABVg/tZjOkNJZKzHN62Nn84oFheoFQqKffgKpZ0bJ/80o/DWBXr44lJ3KnZIggIyTTmfdAs3lOCnFkFfn9RIIBmdIxA7uI0VBB77qcs0Z5o55VERxz9eMfEjTXwXgDiw3awv3PWxMLvInfiwvglFgfvsbBEg/0Ky6B2VswKh7A41f8xUiQa3ccj28L95o6lmoEeSTihUYJEYva5Gd2ziS4YM64bCNArXxT7+uKV9iv0tqrAhAMNb/ji0z4E2iCyEgX8PeBt7FbyfP3Zi2xKCTTk/ancGM8x/Syf/H/ATd7IS1uKo0JhfLz65k1AivrIiiEIjud8ZyynTjqdkICvAt25a0j+nOxY5dh26ph8qXwA/RJBeWEmm8a5d6xvwGT/YHdAR9G9oeTb/yBtC2CyRMKzRkOVk0o7h7SlZKPnn2ldN7ZjLhF9v5LXPvkNN9+RMqK7luw+NnpjxLGC8nniSGt3pChafJDISJGemZ7JZH/Ms8l1e+md55tO+lfgsstrk7H2eIAFm5KzCYdzF1Ku6dZsda0puMvNUMQC9f7/IGvrgX7v+xAtaUkXa/U2gFyB0QU3oFxYWmDevuNk2MZUYfa/8/XgYH+Fv//+jwSx3/om/8XPv2Aczl8SzY1YDYFhsms9+iOjym8BazPgdyz3sZRhB/HlcEfG/jflpYyMCZW2EjQP3CWecG1F+yJYW19xDY///iu4AAAAAA="],
  ["sco", "Queen of the South|Queen of South|Queen of Sth|Doonhamers", "data:image/webp;base64,UklGRoQFAABXRUJQVlA4WAoAAAAQAAAAJwAAJwAAQUxQSKMBAAABkGzbtmk7c+31Yqv0kvpDKfyElxSdqv7A+QDbtm3brtm2zbMxH8+9e39BREwAGhYFUDFs/sGrN65fOzR/eCUAFRSuQOmoi3+Y88+l0aWAFiKKjlO/kPTO1+s8ya/TOkEllwgGPSOtD8wZvCWfD4ZIDhGZSdrAgoMlZ4tIAyKNd9B5FtU77mwsUo+o2c2MRc+4R1XqKBYxY8SMS6AAFENoGdVyGBRGOn/1Pk7w37qIUaymZWTHdVCUWR9iBe/KgVm0jG45Fy2e0sfzfN6yioEJBvaZTJeC47Rj9Cl4nnjIkELgk4+pfPnJRH8n8+cTQwqBX5+k8uwUfQqeZ2fRpeA4ty9DCoH92r1hiBf4rj2W08azXAn0CD6eZy8o9tDFstwPo1L2z4U4wf2vEIViNLM4GcdBASh2MYuRcQ8UAMS0uMiseBmvtDJSBwZtL9CG4gTLi+1gUL9Bi22kLYYlt7eEQcMGGPGTtD6ft+SvUYBBXjEo2+xJOh/q9S6QYUs5jKBABbrOfcTcj+d1AxSFGwVaVY0/cPftp09v7x2Y0Ls1YAwaBgBWUDggugMAAFASAJ0BKigAKAA+YSiORSQioRcd/ZhABgSygFSKs2RPbJ8+Bpku8j/56Z7/esgj/R8IO0PVjvdXWTPEPOL/gPuV+L7OB+U/5X/uf4P4Av5X/T/9x/Zu1B+x3snfr0Xi3xOMkM0EOraA6ai4/PutgehBrpX8l8o8Lfx3pV65cR00jaZxj7SgFVnQtvpf2/doYE6K/8/Bxm3YStYAAP77MXu4vxusjxt9r+L4T8VGLC8pEitrbLnDB3+MgO9Jd8wU0Yd++VS/qzfwW/KwNKJs3c4zHVIkvtJmY5o6ng1+8aDv5udwb5mE6PS8mWXNXSCYCdL8KNeVZNZ2fAknOLQQu4NHNoAKDHLkvW5YuxlEKfqvQOfgdEiiN4tj9c5UvM5VKDGR+9qUCC+2eA2vF/JMImgYCkcUmi2WLQZdD7uDUcm7v2xJv6om+4qVbMdmqlL54noXFM9VzKjI1oA6vwlLcRIF9ZqLYbFv08mRbvv8V7bPMnKH4kqg2RUHWGdXBG/kxZuFQhgT94wUaFBMnIrUZ/+O2MEKz314xfkVobGz/kravJlsJ6ag1mE4V5Npz6aVSXo9847BwAcXORAr09im/wLYoZP+SMZt5diwbz8KBbrH7ESLKlD/neXuQEhdMOfCqOvKwLKfjk1m2SLrc8u51mXVc49+j/wn/7UIUN11lUJaunSYYLv5f3D57bfzEoUI9qp5lSeXGK0/737uXQLK78My+GH6vTzkSBR/jyRe9S6O4kYdyzzzaisi8d5V/RF8bNfdtNXV7hf7X8sAujvibTWSTgiTgEc8ymeMDPpfZRg3w8rmFLbR5bpxf/PJDVqGtHC5LnY/6/ifzyB7+2gQuTm+LXAwOIPyfgxeg/NJPvn6UTZHnjOBFLX6nE3NXrPhDGlVNK750yD/ZMMSd9+SVA1vhlzM1jhpU8DC/CMhf3xfTZx4eTjCHWSQAqdZ+kP+NFn0u3OhsKgykhLL2ho6C0xadv/chx9nfGLrbJngvVTA15H4xyyfldxwTvLi+Hh5KUHNclzDLkzWlgJrduOYy/Ca/xJjYMm96+Jj4zHf5pegYp6PlwG3MltGagMaHHZD62fY06xN7pYI65mylmdj/UUi++KhvW/N24XpvjSP+HiaiwU69zzyTOP2ZP9jaYKWbeUVMCD2ANHkr+lyiOPaUDDk0kuKBLUVe/+FJoGHQEfwX3IHD/IhT6uqxOs15AobPkMtjmceA/KmWXbQazVNWJW7n8LdQ4HWqoPfhodnAbSijI7bFyj97nAAAA=="],
  ["sco", "Queen's Park|Queens Park|The Spiders", "data:image/webp;base64,UklGRgQEAABXRUJQVlA4WAoAAAAQAAAAHwAAJwAAQUxQSCwBAAABkGJtmyo2350Js+KonDheQWyimBnrqriqO+ANMEomRZaZmblhmJn/C+f+p11AREyAQf2Vz3/+jo2NjY2vc2zs240+GGyj6i40ULysTqFQRCgUEQmeG6+Lp2IIbz9TNMjZL1oz37Rmv/73vmjNfFX7rvZN7avat39t9rvaN7WvWnNftGbfa03fZNAQfjtFrxF4e4eO54EaEY3AobTXDPEJx4uxny4+J2eBagnxeTbA4gx9XF7uWWOjMuclJsc6WFjs5Hw8jgdggchGl+jicLyfbiIAUZRzj259jp9KYLDcoOAB59czz09lsFjZIPcqQ1hL8HxQCovVDRJ3ky6sFBx5NAcWazVA7V1SAhkC+bITMFh7ZJG44S5XfLopEybCui2Q1Hp6YupKXzpgsTpWUDggsgIAAFANAJ0BKiAAKAA+YSSPRSQiIRqsBABABgSygGRwCAT6blz8jH9P4uuj8Oe8t/k+MDuKtOz50H+z5O/mz/se4N/If5//rPzQ4UA9g8j1NIAw6EXUFqKxoBDqKECzkdirR03oL2Ln6q03yHEmR+VBA4VCYyAA/u5r4yyP+X1A8n3T3mvUOYGwo9JYFgfXG8x79fDDn4/i3Z/546xN+wcW4II+LKJfE5fuhkrZ8K49cMCXjOWcKuy7bZAvmtd84MIddtBoPOhuoywkZCDhV3zxXN5JFIJ07XMd2rcMpO1TSHK/RDsL4iiV2oqQW0uH7yraPfhs9AxHKr/WB64m8PmhRS1ejI0yyXDVE8ovTdr8Ah8VCuHKbwT7S9kQX6+9Ov1kO3fvE3vtvnavXIf+TcADP3zWsU9PsXAT6GJraYZHx3yzqQlETnYOP8PEz2PFmeq9A38d6KumL1cp//5YqPjQ7/A7rej/uMU6CtF5Ivk7D0SX1syfhcwueCTWNr+gH87SfxCKyBIVf0DRZv7d3I4/vVMvvpZlvpOf14XrH7r9YPd1Tsbyse9EaFYbBP+4vxklXVPILK4VVg8CGHjvUkpSAyv5OtyMz1C4pSkIp6Uy2hyEu5flr8gB+YTCraPD8CXz7tXCsJz2DIE0YQ4l4DovICYgJb4KtPZJkHGBi2zdNzqjTCcPCFaIyf81jcdLopn8hlL34BtO9hZxxnSORmlGBqw74l/xy56wJBwBu8D2/lanx0THuQH/t4kem3Wg9ur44Wf/jMPYyrYDKo4//zWTv/3R7bdnS98W1Re+NHN6urnvZMDon9e/TinX6Hpn1I5gwBRUg1m/dFJrRR/HH9NcFGEOb6VZXWQVGpnjfFCf68YOW/rdwchJSbgjW64sODXkToJBc+uxKSnC79gVHa0DvgAAAA=="],
  ["sco", "Raith Rovers|Raith", "data:image/webp;base64,UklGRn4EAABXRUJQVlA4WAoAAAAQAAAAIAAAJwAAQUxQSEQBAAABkCrZtmo7c++1X8BHsQXFzOwYbaKZJMcxKVbM/AOpKGbPihnO2mvNhwdkXERMAEoGEcQ93470gEhASZEkMcYoCcC4OyTvTQOQJMYYJYmgZJh0jjQaeW1mQsmLZ9fOHNS3/7DFe5+QNJLm5MtDy0YM6DNw+spT50nSf/4mSc/OTrOT5J+fRpKFqpFkVmNZ00ySploYSXdnne5O0jo0+7/lX2P6it6I8+NNz40Y766hNZK5bcB3egPOv4NxmtpA5g1giGVvYjwEJ6m1Kc9DYuz13q0m8w+9Q4RgNtVrceUcCICETSxqKbgZCR0T9lC9khc8iIROg+AA1Su48jAkdIYg2E7mUpncCQnoOgiW/6Z6F678vQISUDph+GN67iSTj0cgoWpCz12ZbjRn3tUTCdUjMPI2O94aAQjqDAlY8FAfzAdSQElWUDggFAMAAPAOAJ0BKiEAKAA+YSqPRSQioRcd/ZhABgS2AF2ZuwmzItUDnkfQBvNfoAdKhXWf03ofsiGQI7DS14gPphrSRc35186f0H7BH6x9YD9jvSALzMiRTYH9zhnn/nji/9mBTJLkJ6+KvKIsQy52qo/PEt52ojcbcqf7yLnqJMZdljnQAP78QTy79sBaOytwdGhvG75vmj3VMv76kfoXA7dd+rGTDsWWInFzYTnENfPymqjF2awo+qVpkCXIsBvWXk8f26NsKq4PzlL0Nm3Y/8X6Ogf/rn3jRxj/I1RRW8f88ALgrn1vdJMZQxAvVcrhgJKFAkxtn2i6cLLYPrs/SasdzlWf54NBjA7gru00Ox1VvH0ssLUx/BXX/gkGsEp5tFVouyC47iVTskZD3+K5YtqNWcq3i589ZUpLHmbxcF3keghBgpzmz5EHSpHK4wHgVVU/nY3c0bmfVZV9O/kGeM/2sLRnpw7NBmqckHXbcFVqUPpEDtWiAd4+DRB8GgIOZ7h3/jDBsE8fNPIe5cD09aE90wo3tS+nVUjbQWc3fjyrbzNSdcwrU4P7wbM/lejr0c5dcgzFZT2vrCofyt4CqtaY4sp+WT6hUJFaP2PBh+LIQ45IG3GVLH2ryCPBOj5lCKNk07Pbif7xoQWfYYAl2ndOFK4zwH11cadsJrePX7P8DkBRm5+FT/51r31/S1xEmLXxCsGbgGe+0c62kUOnltAb/W2Nc0SnHUEu3T5kaE6uN05wIZRpQrSqWdRrFIwPfk7V7HnnRUyykEAp0hKjhcTcyz0YtlMO1zI2YXCw8KXTYOekVlRLdmP/S5rrYiGT5uf0/8Q9XEB4hDI0FMYKOPbSImSkLihOg+kOO9FJrwFCuEWhQvGlu+g8emjw7nFuiLNiRMNsD2Y6y+S7AcwVaL+eC3+kidYT8XgyaFBgDL/RMnAKlqW4KAQ9efxRnI/prMSwHJQj6uFWxaRTboSVtCmFqvWW9EcVcsamq3UF0mnqrjr4EpGma5gbftk0+gEjIiBgycTy4wpyfjkQB7KZsb/3L/AAAAAA"],
  ["sco", "Ross County|Ross Co|Staggies", "data:image/webp;base64,UklGRh4EAABXRUJQVlA4WAoAAAAQAAAAGwAAJwAAQUxQSLcAAAABgCRJkiMle2oesdyZX2C8QcNT1vaM1uJBGMe1fQTctNaiqjPR9Fw5RcQE3DCK8yarxexteLQR/xO8DX9p4/VMLEVd9JVLZQ3WFaVC2yOZpcjRqs8oExwYJlRKU6jSnqJEaD9VlobvMv/GfN/AYJiW8y90zcIA1OjK+Tu6eqgBINWYU+Tf5NAC6vQFMHQl53d0qQfDz4axIykoMaTjcRh+a+jsXOvbm90hGH5vQLNyEHG42gCG7wEAVlA4IEADAACQEACdASocACgAPmEoj0UkIqEYDVVUQAYEtgBYj0JFV9m4/t3Oqb6gNsB5gP2A9bf0Abw7yoHwk+UdS13x343ZOF8BnIP75kmvyn/P23fHH51n+F/XPOt85f8n3Af5P/PP9p0t3sx/rgJyw9nSVo+HrwWl8z6v9kqpI9/AQ2hmKLO3DlfQlERMkcNludAA/f38D9HCtAnJTHJdRU/ZrLaEB/IeuTTLt4rfXgv9BHP+lHInwlPTtPsx2hPBpnGWvOJQn9N/4FA+F1Lca04iiRAfUrg343rtgWrbr0FgQ/Xg/1Dpsr89yIKh+YYtecptv1j8Pr//EZOagPlSwpp00b4HAR+S0TBwDTYYP/yZD5ncvJDzawrvyiObMG90z/9mSBN1nQZS8dQk6q1Z5oBsj6pKdxfJSaiVdp+a8FRqS2hH4yTo2+9nV0TjcBO8X9YGg/Ep8/XDt4tJMyb2YYImUcDmG81pJKFLlus3MdZ+UGZDwCmeyICMoUlVoXZyKAPW1vQoZ/pczf5egpt0Ddu8TcX2k0wMosqfyygoCXm+yli9Tl/+6GXQWg5ImJE+Tga+iHh1Teu5nNcsSOpVDXf7f/xDebUPvvwLQLRghGDMRNSrKk8cmFgdK+gVkF00tMbt9Jb+Mpg6JYv261OBCJZSH2BvZoqJ/T8y8ou8cpiIYyL9S28QyttrMVnVF1Onfn38PCriNj/bClOtnVQLP5FZkp2/7pKFCPxt+mCKrWqCRuA2AYDoGdoe7Ndo/m7G2fuX3ZyZlOh/zsURK7LgGtvf0bOF+X3ij4tD6hvEcMEWf3zr5OgwlXlaFxNLAWlku+kl+KvPAtXyrTwXHwobFO/Q6snQ/laX3XwcMPUueQnMuMRYud0GB6R4YC5kG5yErj8/8LfuSSD90xv5vRR/+ps/Iuua0azfAYXkZIPhZbGfpt9uIMgG/MSMSygPlUOX+0SP5NP11v9DGHM5CTIoecr7+fbYlH6bktWo8H6qL8aC8uSof4xf/evDhjZozmpHVSPsGi6F5EYs2dyE1MaC0j98xcNXT1VXkEk4RrP8tykLJJZJM+Fh1dJ8gYBakCDc8fRkGjJjPJIcu/Jbvuz/QTY+DgAA"],
  ["sco", "St Johnstone|Saint Johnstone|St Johnstone FC", "data:image/webp;base64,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"],
  ["sco", "St Mirren|Saint Mirren|Buddies", "data:image/webp;base64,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"],
  ["sco", "Stenhousemuir|Stenhsmuir|Stenny", "data:image/webp;base64,UklGRlwFAABXRUJQVlA4WAoAAAAQAAAAJwAAJwAAQUxQSJMBAAABkGVtmyFJX/xRbY0WYNuzCGMR9jps255Lm7sw79rdgf9rZmXECiJiAjC6CDBh0/FPv3tVe399OLphPGAF1Vtg5ZlfLPzz1DLAVmMEc+6R1BB1mMagJG/PhJhCAuzrpnplYfXKzl2AFBA03CYDS/Tk9XrIKILWN3TKUtXzRRPMCEYa3tKxdMcXdWKGWdylY0LHG6gAsNhLx6SO22EhZkZf0DQaeqYYsXjMwMSed2GxlJHJoy4AztOn8zyFcf+p6ZS/2zYyMkPlmhMacgg89IUxh8h3f6k5KH/0MdMuzcXl05dL119qDsofnxlziHx7nCGHwIMbGHNQrhr7j5pO+asVZ+nTeR4HFmlMF+M8WDygT+V5G1bM1J6gaTR0TTQCi510aRw3wwKo4CZdCscrqACAkbqXdOU5Pq2xZhgMml7Qaznq+aTBGIwsqL9O+jI8ebkWgtEF2NlJ9VpMPdm+FcagqBHMuEVSQ9RhGoOSen0axKBKCyw58Y2Fvx5bBFhULxYYs+bA629dznV+fbV/dRtgBaMDAFZQOCCiAwAAkBAAnQEqKAAoAD5dJI5FI6IhFxcwOAXEtgBOmaE+AJ7cmPKniQwG2d54n/FepneAPQA6Tv/MzTj8zkF788rGx9xAaRrHT57Oc/6p9gb+W/17fUf2KGmvfUT4epdkmRoeBs4dWaWuacPQIihYuxceqbSQtPsigUkEFrINUu9PJnCNvc/vm6Di5rJz4mQAAP79LkJgOBsy1bGnjMzvJoOQ4xepdVCBSaZLa+/M+ju1cuj+ihlOR5lwT5ZYhH+4b5Pm+Dh1Zw28+kyN8F+IyCI3mjBnSFBV3dCQ5NXbD9sCd0zr1avFA36uw/IH13AXv69Rxblg09nCTjOuCCMH/gCm1cM6Bvm57G+1O5eaqg6eu8pguffOdLj1jX9z7ZOsupBRdrrQi6SLOKcyUV8Uvl9rsDvAXW5YKt4cCZCD+5x8lu1bTWSb9c31264dA+aEWqIwzZpoClqlqBUDEl+6kpp1asmIExL4XtVAWja3kx+L17nNgRpWCrC/vPJkiOAFV3dkvxy2XCRRYMaOf7F5VyvSonMkzzmF5gAs8s8Oab6hHu3HCNt3R9A3QeNtAbEF01vOnSljSN8uOF+Of1flmLwCKMj8ID71XodGP/8fswnnCrMBQ7i1G123N/+naXG3vXfPdH6cF9Kk4HeorFOCOvmcfxVKCCcJcdNXaVF2aWjdoLLr2K3yJV/yxsTRPLB/eWVcNsh9yK7Nu5DrUWruSmBDG27czzO/kbc6UEldqtg39H3RgPAWJu7eyWVk2hyCFI/TjHFFquO/2R6ekgFGpd6ffc/mIgIJaMRyfp1ttqkp3tLspZXAQjCExU5o/F4Rl7rKICSK167j/g8Uz1w6pmdf5Mgvb9DDozNzZD02b6CayENGMLPAcuif42f0E4YvoVV3YNQgKZXCn8/sIRxxaD1AtGekrtMGoRw9kXlVSz4GMH1elZK57GPdAMKpOfW2EykXDOe7GPLL4SQGtcwb/TQtC1eForPllNEP6v8//XF4nbeCFOOxS7NQQyG8xAVVGwPMYTyvVo03HKPxL1+n+/M8fbFnCE6fTHZ4gyccf8eSgdID7RjHd6ol+7Wkaje6YrmdPQjM+c2aNhMkyNRzKbuH+lDK7cfcyNT3XeIVn7WZkwh/bcRM7/nBWkj8wCKsIgFT1Ib1i1ZJDL+Fpj1MlvzPXAeMugbZY9sZ3n94qbde+dGof/YXwo6o+UZdeGrteZNZVXig1xFRn2dly/iXgd3wAAAA"],
  ["sco", "Stirling Albion|Stirling", "data:image/webp;base64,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"],
  ["sco", "Stranraer", "data:image/webp;base64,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"],
  ["sco", "The Spartans|Spartans", "data:image/webp;base64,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"],
  ["sco", "Lossiemouth|Lossie", "data:image/webp;base64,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"],
  ["sco", "Bonnyrigg Rose Athletic|Bonnyrigg Rose|Bonnyrigg", "data:image/webp;base64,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"],
  ["sco", "Broxburn Athletic|Broxburn", "data:image/webp;base64,UklGRgwGAABXRUJQVlA4WAoAAAAQAAAAJwAAJwAAQUxQSH0BAAABkFxbexpJn6RqhhCYOQcMhTsI3HFnwN1b3GESzJ0Bw8wIvoVROhNARDBw20hRO3DMl/0DkpYKqByaPbj5JX+vD2YGKwElkW0F9C4/MNX3S92AypKQaN40pDPWRXLWOFJvNEGKVElg8p3UNr1YTb6NAzI1S7dIzRzW5EYJZEpWn1E75rLTPK2ESOxRcs5/zO1/PC2WsShgJ0qf2EQhdtbxKP1iFApS1H8Z5ydnP2uFVNilpqc1t6DQaSxJ32bagdWo+7dlVLzQ+svyuXyQjgHs2DdHE0KGM0e0YbR/E2rm4peB/Mn/zsFmPq6DbXIY7EDB3u/0QLDvJdT391SO5TDf8yLQYawL8H+0QWE70P8mRd2n///7USMkFMb8eTAMFePLpi9f1lGI86r4zI9XJwleQaDyxId/x5UQKaAs2cjP07XiVPAKYPwtH59fRwGRxfum9agZa2PrrIn6WiOkyDF+dC3cpZe7+S5AIdtSARUD03sXn+THxd5Uf0X6eAQAVlA4IGgEAADwFACdASooACgAPl0kjUUjoiEXFzA4BcS2AE6ZtECEmVwDCkeLjAbZDzAftB6sv941CX0AP1V9LX2LP209JimDfc8gPfn9SHkq3e7HP+q4wO498+v6r4A3gHqN/2X/Y+mP/p+Sz8y/wf/Z9wH+R/1P/hdi30Wf2lGuFtMIpaz7jUQeKdHxwP+sz1FO7IWC+PZVsAP6Fo0rElmRQyw1yPi7Ikg00bHE/wSTMdn7/GAzwAD++6gh34yW26QyJSlrTYvgi6bHIc7upK2sFRsdFVhYxeZjue/1MvEIer5acOJQ/trGwBa2wawPqn/1isQFcMDuJ6s9LdtcovqwR+p+vPqLIdxiNIqHCII5YK0KJxecSFABrjxaTZEUuweh+7h8i8mljP9J92th09vLf/EIDEG/BCHkikVD9by3nzy/Ux64eEVvkMY/+G1IX64FH+0hRiOGVuA2d+5vprPvdelZagKV141BbvO4i3D0+RhUmu0w/VtzxS5VrhTAQNraFBBlzLo/WKXmf28XM+Kjka5T0t1T1dz96s/zfVtc2OukmBRW1K2MCh88RTyu/GVyv7TI/oWOvb23CngsUIFhU2tv4b7aWNhhXeLGSXvABtGkiHmnOexCLm5K4NJ0bHIy2sAt69x109xOpdLmoo0ttSo/7FX9KFbE/TxzlThccQ1d5PJEb82L3VDOXThKcwGHK578HtwAxRPGmmiX7kaOdOmZC5FEj+yzWsa6Xj2upjGcOXddx4C8C57kpsHbRj+M7yp4bmJn2IJZEdM/NWPV90mLq5obrCEYCIQUS2ByX1cYw3mrAjafXPB2ES1RbF/BOXzVkBY5FXUPlsd9Ye+/tSjYNg0ZkLkeXHmSwvh+QuVmeZSCqSP4vn2/PeR5R86zvLT9jkUVPNYw4/d54ezRGETWWbjhNxq2Ygn1zwrnjr+IzSv3NM/2DWjo5UkjuAe/MpnkeCBFheB5/UeFpLZ/imep+Abn2v97CxeyUQuYVeXIvd71H6wpitm/2zntHOBfbSKpsYpg1WMx1pOii3M+rcAK9em/ob2fMB4xNRaVffzd0NAWBzN4Xv2zz8fdi9/KPdBiWb7sIe7iO/Y4bTiHKBMr2d/3XAONhjmFjYgoqOh0nGN+UpQXaxuRUiPrj1Z0MsjC2/Rr0xjY/jdzLut0KxbpyPJqKtjW0bFo/5jEv/mQXIQVMIDy/60I71ul2e8E4qJCqRDpcuBtYWNudhl5khcY28vA0//N89tdTkPi2njCm2L+1Dk1LpRk8PqnsRMvgAepZdfq0t4kmShdb8dVfRfwNeIDmmN8BMkF3lfN9lhzPJuXkEPiUWbPDRlLaU4nLwsl+g8XjMjng76qqn+fUCMBWZLvRuYOt/G26NjWdzFsF/d3yTsasdp1BC8YXI7gP8Qhp90kAgvd1rJrpX9M55o4PaYkbzH2SYE59T/jGVgeZDuOYTv4297QDJFFPMhWDw+ENMbCsZ8rS0Xrx1G4VOX0sjPb+cSfE34AAAA="],
  ["sco", "Wick Academy|Wick", "data:image/webp;base64,UklGRh4FAABXRUJQVlA4WAoAAAAQAAAAJwAAJwAAQUxQSJ8BAAABkGVtm2E7X1UdxLZt2zankFw6A7BtXtm2nQzAtm0nXVX/F2xVjyAiJgDJtQaKD55/+sGHz5/f3zs+q29hwGikb4AOq54z5YdLmgEmHaXQ7ABJcV4SeiekbKkNrVLSUJN+U5wwZbHk1zGATsGg+FHSMYOW3JIXOolG2cuMhBkVy3OFoRNoVeIKLTMe8XwerQAoY87QMmDErcgCYDCTEYNGHA0Dg1beSRhxP6orrdV5OgZ23AaD7vQM7n1DYJfYcJZLUeEzJZznkwJD6RlDYe8N4uLgOPMKfRw8j36gxEF4yzKWwjcuLh/jY+Py5gMlHrcu08fB88g6cXFwnDGEPg7CXuU/UcJ5PsqPHWLDWS4ButCH864BNM7QhXLcDGPQ3DkJI/5rFaVhMJ1RmIjDYABl9AnaEBE3IgsAtCp2kTZzEU/laPUfNEpfYCSZEctTBaGQWKPoQdJlwpLrc6GRXANjf1GspOYt+Wk4oJCqUmi0h6Q4Lwm9I2nX14BWSNMArVc+Zsp35zcEDNLXGijSb+bRO28+fnx98+CUngUAo5EcAFZQOCBYAwAA0BAAnQEqKAAoAD5hJo5FJCIhFxQAQAYEtIAJBU0f/OZB2/Lck9jbUbSI+qHmSebX+K8FqgB+d/O4/3v715x/oP/s+4N/KP6P/v/7r+PHy7dSd+uItPc17qx0IZtQrDjT6AQsbd00hchBwlxm4sPYoOF+8muSY6+S+Oe6Xepoq6AuFCKC0mM+uBnVrUpuHgAA/vobextTTvwbfWKABnPl4upZlJflX3RAD1i8of2N08nu9hIGxitPt1IRhTYv/Y7rBmgG6rof1fhUTzCthKmFrVjfIco1VAQa5NBpF1RzstAB20u+slQcVq4Vmkbi+UXC2x1ws4C8TW6d+iM2dlHn0IiBc5DqbFUB/kcn0AbB1EBaancfr/gZXOZtO6Bhucef3C/AEVzAv6L3jMHyQYaaA4tAN9PWlDA4Ke0gbpfAvfnH8HAbxfJ4T0P7ZLGoV+IrmeYp14uD3yG79cPSMwJCmfSA43VdcTgXaBC6YIno3ZFvJX/X2Rqwj0GjoVadcoJn42NSOvhbluAsoBH/4anzFHgnv9Utk8CWdv0id/Tqo5lIMpEcQESJipKpwSEJ+Wx8ShqZPPmvr9GW12YBaOrUusG0urkaAnoJ/haJfVikfY6nw2c5NBoobvkiYYXXcfd+ItWohwxtr/cfdg5eynWnP9miheRn4Y37OJAhrCZsy+uVF6ql1fwCl7RbmiApptiqY5RJlcDjHaiYnui2FJu65f56Xvw518isykT30+pmrVpWMUq/siSUsim7mKLwlH9Lvr/q9ugRv/+KZcZp/F0TbHvQMTDcFM5PxGnvNXz8iR4hkvSz73c2YBQfdFXI4gAlaCMp3GvH/v3/TLp99J4HfUPdfs6QMVHdf9RvY5I/owL5sHz47eDfvbt3/25MP5XO+beO0o8RNo2H5MzvJdCYi2jcPaf87T5e77Qw//MkdE8f3SmKWUyqSE7bXerfW+PunJFxG4c/qQ869dG3D0fxpl3PlQmFhJ/cAihlm4jQI8rfzIe80Tlwv+kj/G2qDTOw1JoqZX/+JTl6SUFc0ApXPhsoEFM5EviXqUjySXD6tcTVJ7JWVBf7Nzu2Ie1Qwx6sESU5XfYwxckKf75HHbtdyThWxvIPolvwAR1jgZeB/RWkkbUyRAAAAA=="],
  ["sco", "Clachnacuddin|Clach", "data:image/webp;base64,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"],
  ["sco", "Deveronvale", "data:image/webp;base64,UklGRpIEAABXRUJQVlA4WAoAAAAQAAAAGwAAJwAAQUxQSHkBAAABkGvb1rE9+0HsdDaqdDZbVKqsKqmSW7Bto7RtO5Vtm+d5z47e9zv/HUTEBCDfR7R+8aIlyjsUdD5GH2IA+r8m73QCQgwhBu9QsNFSUjP+mtYABTsemDS4TdexWz9RlczIt+vHduk6ZMn+OsBE5ib+q4m5/YAF6buoSlLmqoiqfE/DgFkUmgrHASvtFgDHmazmAkfL5IjdPGARxWouMM9uDDDdbggw2krZFehDteH3pkDdz1SLjLfKw8XrzCyE2+AjVlJsJiDGMIDJQr+3Ct6h0mtqaYnnAOd67v2hNNSve3vgEsvwNDVZJeVm2nF1pywz0uxLc2xishHOg2vyOalFlj2u7QPG85eB/mJfBBfcTkppvzgbAXCu5g2mUoQ7fXAAPBrcpBQT7q7gHYAQK6DZA2ZFlIerlisfA/5f42imeZlsQu6IhXPmLpix6idzle8Xzpk/d87CEcAlml8CDskPEUnFkoj8kEPAUSaaJh4FjtsdB/ZQ1FS4BwBWUDgg8gIAADAMAJ0BKhwAKAA+XSSPRSOiIRgFVDgFxLYATpll25tqvOE5W9KjASyrz5Hsa+UZTALUw4pVBDG/FZ89/9/3A/1w613otDsvOlZzY662f8kY+ckkOLkxC/TUlYO/DILgtheNJkneKyjuMMAA/vq5vtwODmXaygkEq3jeLyWKw1LkUT8jw8LouTBzMtuXnTUB9sHU2XghOHBTPO6c1Js06ol8EXj8/Wdl1okK8zcCIiwkmEIf8Wfip6aX0UM9tR3iBet8ZlUDPQM/YTJzR3939hKKM2JwOa/5WbARuX8WHq72f/wcdf721HZ407k10sS+Gl3dPrvTPnm1w9/ykwpJOcMLqsT7tdr67O359EuRnOXyEC9v8b8N0nQErkof6lJ59denEulCzaB4ZBvqW+Z3BHTJHkh82uixTVYE7mfDaxe6//F9EaqNhq3/fiIuPqOHGVBSWHAEll1hn4kpA1TzX4b1s4ee0vc8gqCjpfxBAfdjC8+6Wf5qn9ovCREoy+a/ugpv8MAGm/zD1VoEglvd/p9PtOtYdvCa+Qe1au7loxBgRWInNJ5rfe/zTfat0qDmSQc+UixlQiOOUXXp6IGXGgAGYOm20tCO3IyjErPFmm9J4//+jZwXm1qqjUpjkyCbFSpcIbNaJ00f0dB8086U7kDxuG7zVxtK923WmPU20cJOfZbhMJpqBIE/f0MZGyOeIIYyawlXlR+IONa38zM9NqXw5Y9ItdrKUfy+uaN5+9xhUGPDaO7KPhQHKZMhM6D70tFojE6jcLKWg4+OnoOf8/rim3p12XK19m41yt4xl4GE2+TVUYziK+M9yvc/NqHZpu++T/udfstKjDBg8yYv8IDXS6trIvJ2SkBen4RmiWZ8fKZXYsUaJCMtsF0+y1bamNSsKJ3LcdsPbAJT8Z+LbHPpR9xjpKu61pzPABxm9sGDcctSPUKmPOlFfb5DewBleFjqesNhV/yO6Gtx0nq+GtqU1yud84lE+6X3kGuAReI7IAA="],
  ["sco", "Edinburgh City|FC Edinburgh", "data:image/webp;base64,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"],
  ["sco", "Formartine United|Formartine", "data:image/webp;base64,UklGRg4FAABXRUJQVlA4WAoAAAAQAAAAHQAAJwAAQUxQSHsBAAABkGPbtmlbc+39bL8C/CLYVhF+BRzZRmbFRmZmtm2bz/4bMzi4+37FETEBg9ed/9DR036hlygAEJ2To5WIiM7RwFtGHbeqfJ2To5BeyTprPPnLbUFsWb9JGw6cv3Xn1sUDy/sCS4wlabm997AJExcc+8TU+yu6mKk3xlrnnLXG8ezabV/pI947a6xnakvgo7eRkJ5NeTmLSB/I8QUEo796H8azCaLwkC4M2QVB7tNQ3n2HQD0JxhnZcHYhsuD5TUt2KpCdsv83PAjj+KEQgOAabZiHAkDjSBjLk9BADpbThDBcgxxAoTddCMeB0AAUztBmZnlFKQDQ6NPsfCbecAh0BAonaDPwv7gIGlFB6Wf6DMh1yEFCdWMG3rXNRnIINpy+vDhPJKEhg/gt0HHlTcY4n9712IeQCJQ6zMwtT0HFCEpXX3z5+cu3hp8NDT8bGhp+dtFwE3JiYvNKSssq4mtKprPb74JOkBxB6oK77OHeFAAkpZL6b94+6y8KAFZQOCBsAwAAMBAAnQEqHgAoAD5ZIoxFI6IhGqQAOAWEtgBOmUJAvkCVL+l7WiQLrL5gO0Btu/MB+wHpOeoDeI/2M9gD9a/TD/ZX4Lv2n/bz2u7YA8yfE0tisYDAu5+uSlyuwD20fVPsDfyr+076B+wBFcC2HQT7qd1yA0pQsMlJaqUuh/12q5rv22dH1Mdg+tocAP77zodrUOE3Jl4hV5/IO90gLMYF3aqh4KrBzBsFb6Nixatv0AmxwK1fv/9wpL2oMaWN9U8mXT/VjbXNcNk2dSJ1b79dGPFDprbbcyTk/vSWLvQf6kr/9fhL/Kt6CtU/vy/iPNy6JvllbLNmmqiXe/Srm/zNV/Dsozh0l7iKhBZzU3Myn/M/3/29Dcn+z8cOvf0/v4Zuc28Esx58YHtVJdWA6kzhfovBwZ5iEHDWKiXsndRYQ4is/79eLtxBP+XHyt1qYVngKByotM3VxKJHjjO4UTpKNfi58KvcalLHZaciZHcxvh7bHym33rHV7lbSAAlIfwSywJslcnRxo5STX0tX9Vx15LAeasborfnh2gvw3/4YXNQ2kAPfC7WIkQSOz2DsUo/PNX4j/1FOlr7AzvD+6Nw8NvKVUo99/usPPIVH9PcY1H6TtOy5rhf6zGAQrBx06Yr7CTE3J55qdYP768r8Lq26+v9deMnAOvvQVY/3S/IX9uv2T2lhmpACoF4zq+HzAfzyAqTciCaLgos9kT2DmdvzFhNKdbr/gKURMpnx0JLPy7wEmW7TF8PDixlftjIV9bK5ownBGPe5VscbHB8voRsBVWmAP7epWvmBsztyl+hGNpPpiLfOhsenzRluOW1+uiLwYvJDWPumuQpNYe2DImti9K8OG6TPAANBXA+mX/yLna/DKEUPwri/4XiU9R8/cU/r/E4nJDHa8xE3qH+2RavzqP/M6CnfRFD1IgOzJv0kWk0IDaGIq/CYnF5ze1vqzKvp5HbmbTHR11mox8iLu1/2emRLDWPp+AAdW3XPZSvbRN7K3GkvFbV2xGN/n1hfb4x2W/jw2MoG1qcHjVBYYjnkdp4rNl9Q38D+9WwrZzeG//jXGdMH1cPcYNW0socpo1+sq5eDfYKK4sio/G5qvafe5/nHlSmOoB6MneBSt6rl33uBeFrNvsfJZ8vwxnNR8S4WnI2dxXn0nsXQAAAA"],
  ["sco", "Forres Mechanics|Forres", "data:image/webp;base64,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"],
  ["sco", "Huntly", "data:image/webp;base64,UklGRh4FAABXRUJQVlA4WAoAAAAQAAAAHAAAJwAAQUxQSCsBAAABkGzbtmk78+q92LZZt1M79fAr8gG2jaJTfF8Q27ZZtLn3WiO42LeYWkRMwCWip45cuoeR2rh3py53/svcrcvta3W5v99jOj82l3SReT0/uCdy+zJcawiJAjuUb/cSS2L+qke+oEm4JTAjU0EFzXFiTdFtjgqSSprxieDVBeIslVR+1B2IVUTj/jT9m8t1HtNaWvITvIwDm6TWYzopl9dBHu+c3mrknleUf797VJts5xNOFfIaZQZ8ObFl+/UfjoeHO1ce+AwY46VdBAsR4KcB/AKwYMGb1O0NDngMRnkP0QH8+9BFRFJHNrwN6Sx8/AoWzGtyCwZfBi95COAxmpVxi9EBXq4bIjXLNp77QK0fru/IWkv5oiT1zRbtv3b3B449ut20IOuXl1TMAwBWUDggzAMAAHAUAJ0BKh0AKAA+XSSORSOiIRgFVDgFxLYATplCPh5AlYftOw4mGut+ijlgP2A3or/AeoDeGvQd8sL9lfg1/bT0t6w1x998vaP0UGZv7n/Hc2P+U/AFVJ/mfg1/vn5YcEB51XGw96eb7/H/aB8Sn+F5Mvn//ge4L/Hf5z/ovuO+bHzgPZN/ZIff8KuByFadznSVa2w6750Q9/+I3g/IayHTBcTd5MlQ70+z9sAA/vVbjdPkKSxG+3FpwaYuyTYxOiSYiaa/OR3u2B/yap7OknbtTUZ4X/+ZzySVJLT+YMvbYP94pleUkDH9UhpCpo+cWhstTunsbSN/35jtZcjvt1j3QlK8aOJcNy/85Sg2K0AnVfhew1XvkcOa8Gcz6aiYudf/Fx/6u7+Qvu7uDJi93wXebqa2DaO1XNN1tc4wJOOHLDmLX9RdXQseZRjg+EVq/0KNdJEPxLdY4UL/V9/wk1b3XwMJEnxw5JyGHBPBhVRHlg0vlRL6UiHvUJpljCh4MnpHfnk+7r/iTefhJEqWeSKEDNybcaO1eWfw17yBhM98coyHwCQJPVfmvyOw7qGPYWVP5vvfJUBU/1iZx/JHs7gi/rcc/h7taE2rHF/3yXSPUlqjb4Q3MpJRX773JlR8PW4/PCcYCxDgBmxnw3n5uCLqIkbq1e/cxSuUu10yn1dKm9CXVDun6iewn+tbBOS6OacazE5402hGgpQtqQooOJDOCKDNwRZko1xVFOzK9DLSx0C5j6MD4r0nKLfFF0n1Z54pHkmD7JSus3SEWZj2vyKjMEfd4BezCawDxfTUv/ZhUZOA+S/d9SZmfZhx+F2/L3atNiXLQ7usxIMNW2SfpOxBy6sg62LdI57v9/YEyCvL5nWpeaeU0HXXakGZ3zqx0+eSQoMCsYX12zGgOKyzah4bG3UwDNX3QX/zLEr8SDeKhY9jH/DdByQWS2TG9mdanDeT86v4Et9I/ov/cizNMX+d1vn7YH4nyxb/eotvkTowm/zXRD8RXRfRcTdzzCTKvHabXSpRwjL/4e+5XHvk2S/uk5IPZG5x1PDyXfJhGBClO7plxHnzfRrfaUPOL785+1feBPyJf+l6AlFuOO8qhhxf57fxmW9L2gBm+EoS1QhKAPDObA5pVmx7dpvflXfwW6/jF8tXpgiVTmyIyrv9Rn5fDzl8XQo/uV7zdEMrdawXiFMmTq0jBmUtbjMwpHUYuC9Szz4uzn3J+GT6f9i/gBnvg2CMNMkgTyid74+vfR//t0WvTdum6z7hQbn69gE+QSmlbZ8+bvaEIyLAAA=="],
  ["sco", "Inverurie Loco Works|Inverurie Locos|Inverurie", "data:image/webp;base64,UklGRv4DAABXRUJQVlA4WAoAAAAQAAAAHAAAJwAAQUxQSKoAAAABgFpt2/LmCZOLp004WSAypQG4MugKrlvQGrhATx1XdQD+vvd9CoHvdZERMQFv1PB8o62a6ILAqYWj7fE7NZieYY8ukOMROreqgYQ3a7QVNVCntNSFD22+THhOH8zzukWRQOLZxC4pbrKQVDdZyCFi6N5xulI5/WUVMUSRq2wNev1+f/xIz9fDXr/fG2y284gAiGF64V7uy5gew/9ILD4xjTW/jnR8YiwCAFZQOCAuAwAAMBEAnQEqHQAoAD5hJJFFJCIhmA1VVEAGBLYATplCQppAlTft+9Wl0hJ7ZPzAfsB6t/+K6EDrivQY6TX9yPSArE3Jv4xPzvys02/xHfnagXSTrxfdPnE89b/M8rn1J7BX6n/5X+tfuxxjv64CdWAMD0KoE978EyBjdaf3w8imnuj4FZI8U1feGEDuK7Nrx11tzwAA/usibf4xZfy9aQiyBH6mJiQ0vtEAw/YqQWXFH1GVIuaQVcGLC69UypOSB1Hunz6o7r3oNf3oNAI8uOOZuBnOrn+nyB1s+eWfiItZQD3BbYCT9jKOIgynYnAhZv4uM809hwezs83waH9ZOc5TVoXUQjd/npCNyvQKswYValzdWx7uz3Xfvl2L8rtSL+FS78+J0sAS+YOb8FRu687/nvL6R9k+aNgOEPX2nti+wVwSH0itpfaYj+mOTJnVZTzHr5Y4NkJ3r8j/PtoS7jlNxvvHI44mm4N8vnp3WxMl18obGg4rTriCNq3VPUP2pjDrm3lw6tAAQ8uG3MBg9IgEKZwxabO4tbpnBH/tpPe+T1vz8VR+126bSwoXlGTLQRZP/Ku4+5XShcn+QgpetOg7Fatn3Iw5WbDzuFWr4MnFTKdYXPMMzJhqW/L0av3raJk5jVLWzWacDEz0x41pRiPbhNQjaUimZSThJfjASbLCjH7EttU/ApMbW5aI+HIl86pR8NniH3OeLR/fwoHTP/xUm28ldsmm8wuvJIhMJrVSitDToNW/ZGn5Z3Z71Q2gbBc4IDnIMFPSiuYSn2BReEfrQJhZpKHifC52MPnWv2YjIrZ9fm9oAfdtV/eZgOsv1kXMrf5jEX/xvKmQMXRP9DIsqjEWvPJ+L5LQMkivluPj+rpnO1vOU/SHNQAA/cFi7/yjEqLuawxBe65Pev+tLPupD/B6KtHR2Bhnb42llhpNy39H8eY3vydxDEf/hXJP0zoIW9rty/+YEPeJgVFOYp0vUgCMCo9qEer6tg0Fe75rUHau/j/TcYBjIbwz+u3OAumfrGSdv97gAXwfBGvTZrnczTZqIpJhcqcxBTd25G9dw0J/+Y1AKcvjNHKjXEAAAA=="],
  ["sco", "Keith", "data:image/webp;base64,UklGRooFAABXRUJQVlA4WAoAAAAQAAAAIwAAJwAAQUxQSBQCAAABoLRtmyHJFv9GRozNvW1bSy9te5Za2V7Zto5t27Ztxhffe1ARGRMREwCYorDWVnWjv/v119+iv/725QBX1VpbFEhfT2GicD4Smzz8/MP33Hr14vlTL2tICfrUqfMXr912z8Mv3F234Te86R/WwkT+LSLe+0CqjyoZvPci8jfHwuEkhTdRuA+uwOGY8pujJ0+ePnXy5PEfqLE9KOxxBsZ+qIuKTX/VCAP34g7+6b1ICCGo53LUbl8f2EyvGkIQ8f5PXnqXqcLry17/+6Ntbc5RmfpS7eGLtp2648lX33vn1a8Y/fMb/vj2ex+/99Ljt5/cunBoTcSbrXxblRI0eFK/3NMDicY6VwCDD33LRFWSv10ZUxWwzlkDwFSf9xRJ0RhJFZJvrGpoDP5vMYBUUZZVCeQ8uEh/8cz7l58bKdCVuYUTElp5ap7AEbAVDJr8kEvZN6HKewxZlH81R1EBBg9TMn1eG6aSwyH6LMInYRBbmsnzEFzEoj8107wEgzpfUnNo6IQiAosr6jMEvumMiTlMp2Tw3A2HuEGTH6nlAvvBJsDiOH0p0ecLg7SeGspxJlwSCtxKKRH0vRrGlOkqommek+BQ0mIPfZLwAVOgrClqv01JCOGXViiHAj3/ChpRz4mwyGgxgaIV9G+ugUNWh/nUQFKF2+CQ2WG6UBjI1bAmFxyGvEXy63GwBvkdGh/+9rZWcCgJVlA4IFADAAAwDwCdASokACgAPmEojkUkIqEXHf2YQAYEtQBdjs8ugH+33wD0APLJ9jPyjrmr0OQF41A09kKH0TiA0gWML/e+yX/Nf9/ym/RP/T9wj9Vf+FvQAirtQzMQ9u/ESD09wd6kM5RTJBWw+Tw5PaepqoinKsLocP/uUXfChVhs0YyskIiAAP7ykrPNmmg0AX56kKb6muYub597zUHBFFkS2h4RIhDZY24Y/eJCFLOhGjw+oY9+kVTMxUuHsG5pru5/C9ISHCTMOX4JiNfIgopQtczRqw1nJ1DIVyE1WQWiqjieJR0bpR7euIKD/ZR3uW6LdmsHaNyAiUqFxvyia13ieWxmXjC+65D9czRYYPrh5kMTVP2Jfw1e1aOsVf6uaxagwGd3au0gFla3gDBIv/1uEPt3GuF6pjla1PHH7SCGegiA12OEfetH/N/SOI1hufdJfaH8FiDAz6V76RzN2NWu3qHjmr4enbjFrgpfymwdTlZLPyyFqNJH0pBi3+E/HGZIA8Uqn7VxFKX6HSSuj5119UyI2sdvJYv3f8TAThc7i/oAuP4Q/4HowP9Dkzob0kZe5MyUuVqKY/90Mlv+iW3+s9Ua3D7LXpzJXqdM1H3+vLGBLXweEDQwLIZ6ldYKkerFisagvu6QFHG8IOJOo3Q83zb/eiicYxV0O2nHLm2ulE2cANWcSAXqb/1bN75aDIzro7J/QSB7vzVWPtng5/mIP7ntn4L6h3kJBq9oR+Z5vvjNJuxmJ26dvCVY2accdOlf2guIVDEgzFVzK2JrisYCsMQ/CYfnGDvNWINKlZ8E80bZQlqyxvrr9+ew+01S4APU8BFp0LGH0v9qWx/h0xYK8mdkAHN+d2kpUZjuUGI/Dtk9r0EME5uINpQ4ykmsfsLqiyCabrDZM3y4dhVqr/odfqoiVBV5pbRZgYwJs9NklPsXNBv9crgbf+7Ohmemcqf0Un/xuX8Cel/QkOlUdnwX2SD/4lXlhjSXf6JdUajHDcgtpb3yKLCOQ3OH8Rfb8L9vt+Ien68rcrjX53/x5bwL9f0QwyGVcCnf0+xdbvf+S4QfxzKhW0ZxrK2Heab2xrfzerkjsOL0Vu56Qgi1rJ+fVGnBd54jw+m4/BepfMHBwAAAAA=="],
  ["sco", "Kelty Hearts|Kelty", "data:image/webp;base64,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"],
  ["sco", "Nairn County|Nairn", "data:image/webp;base64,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"],
  ["sco", "Rothes", "data:image/webp;base64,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"],
  ["sco", "Turriff United|Turriff", "data:image/webp;base64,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"],
  ["sco", "Airdrieonians|Airdrie|Airdrie Utd|Airdrie United", "data:image/webp;base64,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"],
  ["sco", "University of Stirling|Stirling University|Stirling Uni", "data:image/webp;base64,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"],
  ["sco", "East Kilbride|EK", "data:image/webp;base64,UklGRtoEAABXRUJQVlA4WAoAAAAQAAAAHgAAJwAAQUxQSKYBAAABkGxtmyFJX2REj23bNm7A9qy0NZa2tbRnaZs727btmYqI/xtkZUbfQURMAGKVUlsuTW1fMk+Up1LPTa8nKYPkCgXeknx599q9DySPIUphogbOOcaKk2/llYmLtNZGA2voSPHeC+m4EVDaGGMQW2UFPZN67m6H2CZtWncYu+ULhck9eX79wrkThjnGOqZ1jH8m3lsnDOitzdgHO+kY3nP/5FxxnN+dkgueg2p+p4Sja5Jzmz6Y54ui2EUXzPEkMJM2mOVSoD9dLgwGGgqDCxsDeR/RB/J8UQAaW2kDOR5GZDA+mOVcGI0WIoEce8Io5NyjDyL8VAoKGmvFBnE8hAgw6EcXxHIsDKBQ6hMlhPiGiABobBYbwPOGUQqAUf3oAljOgwEAhaJvKelEWkD/B41ltKmcnFcKWZp5SWU5HCYOEY6IS+HlWWGlsmh0ZhrLqTDIHuEgXSLv35ZRUaIGGSdJLMfAIKnBdGYSOJ7Jo1Uipc0pZrJ4+VwbEZJHqP6AGfnPkt2gkTZC1cukp3j+6guN9BpFZr8hyYMtoBEyAqqt+XZ3JKCREFZQOCAOAwAA0A4AnQEqHwAoAD5ZIIxFI6IhGqQAOAWEtgBOmUJA29G8wSt9s4KJCU2x/PKeh3eAN5Crn36h0QHlI/B3BVRtIDuLuJvjz9AbO99J/9T3B/5T/U/9vwFH6uj+7MQBMjAZExWjVeDVi1lvNBatW4EFekU8wrMla05+N7H/9vpc0AD++NFVmMh5PF4Ii4HnC+hRYCDsyDw2BXuiyTtjwWpayuJ9MIt346fqrwYt6jYx755rp9nAyDI/eT8rubooM3SPeuzgnh9jfkCtlKYU/PsQIZBP5DZJ1f92izAJuH8Mo6sM+r57H5mykOhFj+fIeiPMSrQ2o8UJAY/vJbdnQ4MLcfTD5q/4E2L0RFrccVOjL4ONT1Q+gBwfdKqdeczyJNpHaSuWuEfiPTRGWbTd3NPuQ2vi0o779U7lXrFQVU7z+on7ufjnqyuSrW1zSEAptFFQ7D4biP/9RzFb8BPwI/9ulT/mD/4KKwx/Cnk32H5T1W4v+EMEZri8ShlM1orgJsC3XI7bQ8ifwpg4BWzIDe5rafj83hvor4HlJ9R8H7/ed+zyyttIsZJhFGrFBd85g15Q354eKQDM8J/KTGFmlYO5mgQLzrzigt+R0BDjfC0bji0xQqBm41PC6NfiGqxn7YSgn4gtIGhfAEt7LPvjTeiG6kpjZeDqOqj5sxSG/0qHmM6vxf8/km+uROFYz71LfT8Vjzz0Bu0W5f7wFImZyQCFk2Dh4c1r/aaAwaSCG5/KPKI6CEhujeWYiZ3TsoiizHlLUqW0WOF3/IRDParK7gDdAePPVhQJHxfDz1BcLVJ1TjqOUJc8VQrMc8+NNrv/PIF1eaw6sotGmnP60ixkXmbYT+dIftloDVJ/HaFKL8+m195DKG/v4UO4+U+xRzrN/NElnE0ok8JQPqym6+U1orvxs6Wmz//HxDfYnY6Zj/90NkWCvN0jANLv90dnE/t/Ho/lFhgumfP/Zun/6/PPb9YY5qITfxcFNdhpH/iR2A8X5idJFIYrp4MAy/WgLaKA4BjVQ5K4ifZL1wwX5qOAAAA="],
  ["sco", "Gala Fairydean Rovers|Gala Fairydean|Gala", "data:image/webp;base64,UklGRqoFAABXRUJQVlA4WAoAAAAQAAAAJwAAJwAAQUxQSKEBAAABkKptmzI37zezoMrcKm4dc48hLioyuuwSm9gyM/MpMNlElZlrGWbm+95Q/92ZI4iICcD/nQMmd+y89+I7+f3F/Z0dkwHn0LoH1hz9wMofjq4BfCvisOQ6SUtqo0yTkby+BE4qOWDrD1o0VrZo/LEVcBUcmpfIyDZG8lIT7j+CcTcYjW21yBvjIGOIb9xkYNsDbza8jKrhDAMzBp5BDYBHNwOzBnbDw8mcb2p5TL/NEedxjJGZI4/BY+4ftVymf+YCfYzMHtmH+iNqPuWj+mplkbp6B1MJiTsulHLhIbUE5cMntBKMT16X8vpVKa8eU0tQPr5fyr3TTCUknt5UyqZlkUXGpX7QNJ/aoEcPY77IHmDOT7Vcpj/noIZdjLkid6Hm3NSvpnnUvk51Dh6dDHkCO+EB1LCHIUfgHtQAQLxcZ2hf4HXxMgri6leZtD2aeLXuBGOLYC8ZrTWL5F6I4P/i0PWZjFpNI/m5C05Q2WPWwV8kU1IzM02J5K+Ds+DRqgfm9z8yVrRH/fMBj9bFA82NvVcHXn369Grgau/GJuAF/wcAVlA4IOIDAADwEgCdASooACgAPmEojkUkIqEXHAcwQAYEsgBhRgj3lAVjjlV84e0HIhY7/oNxxyTf4Pwn66n9K71LUC7Yehv9r/NbvTIyf9n9wHwn/8Pky/KP6v/t/718Av8e/pP+7/uXZ49G/9ew2Err0AN3uyadskzvP/bsrj48FYNjkXeNOaK15zAEeaCdUFdTy4nW1Y2TVzCxVytXM6WSu1K5z3iAAP76GlfPTnVyxFK9tfVwn9OXeVRg5vuaKpsgoBRYKK0y7XtB42DWciZvw5QlfJ/JLhxFJPhBkl+t0LabQu6UeU2vnnPGz/17uX+ExzUa0/69xGkQizOz/VZ/3N2L33AXd1sQvaHGiA832fsCNRrOp8irfaRjoKNs+xI+8/Qyx//ji/f/Ef2j/jC0uUMdv7LXnzlVwdqMeK8LRf2z0JfGTe/aP5v8P4mSrKAxpoA9vfPH5n6w+n0sytCvTJCGPNRC22hr/10DMIiXxecqCirmNmyTx0YC57l2u6DzAhKl0PhbieWPcUU9TOq+6x/LNhGjjvtc/5hQy41kejPDYdztwh2NheqJL/v5N50/2iNiT3J068Fcsk3SijUbvSLvfrkPJqIfsclBwu+3lp9IiJptDeHyhXH3/f//+NJ6oVqNHaqZOk6qaCbuTA5Oh8MoqOD8SjmnoRkoU+wJ7UA3cUrujC5T4QJVZcd5/sfbeyfrCyEZprr5ap2j4T8S5dShOWuLvB+YKgMg/H92IYwTGJxk1wL78FZ9PnT3/hKMxMhjVTqT//MTwbGoHOuzuhmzuyS54KLCLyuuyeddhqW2RRSM5O+V6Jk+61lkYlouKsGTfq/3mQn3SMpQxzmCoLZwAIWOJh6OAuG8Ah9TSN3YQIcmvs7RL6be7MQEDbfoFYu9VEwQnfH+n9Duu2wXoXV7u4/OVBpomE+/8Xh72BzVZly9kpbHAJJq62zm3iV9XJem7YXyP/Gf/sLdaT1vDlz2fypwloiWhtc2P+cxmk3kfU5bxaqKmloeEaRl/pfhKf/t9NEnewy7JsJ3qq5/GHiIWEI/KqtoyhNjPGSovALWO83cTVcOfwL8qtSNVFYG5IxsIf4nC4nvQhj2kzkRCvjbCAgTARFv1J53DuAEjCRAhLutLObpD0iOgUcuV8npTxxqTX16cYb0pyakqgF0n/ofOQJtbb1apHw1e8sgX8lvifH/MCI2zC2HNLnzK39EFkTyO3Sgf5ZOCAs0bXkFrrNGB2sKYSpDukP8UEKbZi23z6qLTJcR0RFU+LB74iHz1ZY8lNBCz/bhydmPInSS9SvJl3IyZeUI7L8ASCTux5Dg90M4AAAA"],
  ["aus", "Adelaide United|Adelaide", "data:image/webp;base64,UklGRpYFAABXRUJQVlA4WAoAAAAQAAAAIQAAJwAAQUxQSKMBAAABkGzbtmk7cyPOB7xabCdFm1XbTsm2kz+wk6ptO2XbdnLf3Wuv+d4L7tl/EBETgL8bbwEU9V6w+8rjz8Wq+S+PL22b2q6Swd+tB1BryuH3LHgQ/B/WAVUHHM6RVJGo+odqlByX/mEdUGPJI5JBlAUGboKHA5qu/0aKKAsX7ocDmu7IkyEyU+FZWGwIpCgzFl6FASnKzIU3YJBXJhRegwGTCs/BIiY6CIdcksCt8PhITbISHg8TjYfHZcYEkZ3hsIeSnTJfDRaLU0TeKW+APozZCQ/AGdQvpmbG+HsFrCl/jzE7kpvgsIchgRZzDjAuCVXyTVBHNAWF2w1uUFKovvaYxZCCVIvqOdUkv+GwlyFB1Ktw6MCYQDgcsLhEySzwkgccumQX+LkOADgcpmSieX5qDQfAmno50cJiIG83hsOfDrMY/i9KiOSXJRXh8FfjzCmG/1GSvL+8GmDxT2uKXlD+ocrHx5d1rAg4g/90aPWd8pcYObk8AHiL/3fo+JOBZKCOBqx3BgV7tHlH0ch3PeANsvWodZ7k/mrwyNzBr3s4EnAoFABWUDggzAMAAPAUAJ0BKiIAKAA+XSSORSOiIRcWZDgFxLYATpmL4WSoROX39W7+gexvbAeYD9Vf8B/QPfK9Dv+w3wDn2P0d+FP9sPSKu4nE1xQ+u/ZHKK/o/6BnmsZl/n+M3uNuIGmO/1X/T/bl9Iv8l+t/m7/Lf69/wPcG/ln9E/3nYg/Y72Sf2zG9ZZ68lLPCzH0bdsp2UfDJpzbaFaIdpAYO3cBFzivT/5UkT+FTUhI3sgMuPd9AAP79igf4S7WbbV4bDDUaX+Hy9u6b0qhD1QAaOMjEq5x/rLw5HTPqWkMAF/WDMYSEufgRb2RnD+mZreVw5pX5CGG+UU2x3tUvnUENhHtmPI5EiaTCi8xaO0kvvMV2ee8QjfiKJmGyhOztyhHxJ/3ZmA+/FELthlWx1CAWcer4t8pbLn+22ksqaWO3+u6jM4+jZ5Ht5wXOvQ017uz8JNpZe5VJMc7ken+lDg7SQzytI2vO6HyGXKXDgdFrv2ieGgDjvxC4+qWLlS7xEyL4gcJlPdXVbXvwx/TVJmyyARKKhFOhY99oyot6oY1grArzgS+FE+TCHwlBds4mTKVP/autcbbuTrHobN/IsB3mjLdPqkBvoEsA1qCh+qiQVhr/vJNfAa/MQhjV3/mta/v5VroARZGbPgPJszYvuvVvcguQ8ymyV0w/QFlkLDs/fofPmiL0XZX2L9diusGC6dd3puhIcJEO+rfuTWd5mrLW6v/dQonyuWUOhUHLL3+S6o182r11cF0nL7ZEg8d1De/O4MnSfj/0Ua0ExAIHwPS841l6btVNaHFSagKD9HQpPOrJtBBzePd8faA33vhudsjhe8LFT+2Xb3L5bjzYeyVT8rghOpqTG2LtHO8BrAVp/Btkz72HE19WFojcl8r4CgUgDyJOdffxvZy5Vs1Pn/FayT7K5ODGR7XrNpIYTKnkBo5MG/jj2Zp13vtvFT3fsznCjmeeJitHF6gMX3yVgWqHs8RNaVJwRKvTtkXU7dRRFBA/HVzvgrvN4NmUaN6rCHjHwR3Gj1sroQTV3HiwrXt4wWtqpl7m6kM5XocMx0ySDbO2aLaAOO6Rj9rTJNrmldeyuMmUCpMxkxrLD7zyMovHJZeNV9PvgL/fd1tTISazrzUNhVPCx/s9qKo3Cs/xY1kl1KgNRDVLyynloaJT++hJHVw1MnZ+F82LVLElsyOwSqUAtB1o4Tz59znL1BbP/f48q9v1rBlrozW1InP4Q/grCGt4aUv3fyZs4EZFxnGDOjj3a8/P+BcBJNDR+TpKK3r3Kr633C+//3JyZEADsAAAAA=="],
  ["aus", "Auckland FC|Auckland", "data:image/webp;base64,UklGRsYDAABXRUJQVlA4WAoAAAAQAAAAGwAAJwAAQUxQSKwBAAABoKJt2/Ivur/v/aBLhGiVBN19CzoziTo+m9AtsAIaURNrGG24y+/9nusKP11CRExANm3DxYtDy45b7t/PrlpO6Im0XQxtb+7pvextw2bjNA1JrjjPXkkyTNO4ZkySfSe/+Z+q+v+bk/uSZFzRcuTWHw+fqgLq04d/3jqSlmTMqbeqtSjVWpTq21MZM45nP7joc+FKpOa+8MPZcWzTC7uAaxGw+2JquV0dUNaIAr1u51uLJdyQJcpvpcRtUSz8Iu4SxS8ou1AUZR0rVwE6r2KlslIR65OsFgRRVvvppSUoiAiiouXLvywU3Qyl/OuxM+wAmH18x74Tl+78aMddSPfHswJbgYBn9z+1ELYrn+7PXTroZgqdu8ktdwF0byUHXlOwXfH6QKb8akfZBKT7a6ZxOPSuilWukqp3B4cxLT+5AFwnsPCntGRoe57YkXVI98meNiQZc+xtzciSIFVvj2XMcstV5wJQkJq9mpbVU25aM8viXN7MlPVTrpVdFLt1LVM2nXLhmQuAhc/OZ8rmUw4/0Ln0weFM2bal/fxW3/3S0rL9OOT4o0fHM4xZD1ZQOCD0AQAAUAsAnQEqHAAoAD5ZIo1FI6IhHVs0ADgFhLYAWo2Jf4vdOEM5P7x4cjRcv7N6nPqAegB5YfsP/tT+1XtANEDSBTQ/JQVw8iHLOlKELULBktrOmogWRnrs+0hVD4OVGARQuAVgAP7+4k3gpOyUdSgHB8YEM28AS1mFdllCXwiTyBiF8WXFrrVnW6bj6w3/uy/1gsRfyLJX/nJgB0z7Ux0MWkrzNpu/50s8MN//2PD/S5Cxf/qnN2PUIhYc2xZvS7vvnrNi+o15gdFA4JmG+8vpfD+rKVlRqgvmWIZmStkKMsi3y1MleGUpnp+hqbpVP2fets8Fcc/nGVTSN4RF517wL2Qrz9KuuDyCugViUe1zoC53iLyam1pW4qEQGqCLG2VvIIEDvt3SYGiuYfvtAfhTjlAlNj6EF3PmUkVfD1Yd9qX61u8jR4GQ5L+xlGmO/HLOdrkxT8YoA6exE0x6NkpO4HOU8O6bpPq3eRDJ7YtnvOw3jI360CrNe44ey7Y+9zQKr/9Um+U9FE7VmRHnxdn8kjmHkqIvUyfp+dXK9n9/sonphsHDSW2HWrFMS+n43kvW+2wkooAUH03tlamJ2sl/kgfYTNvftdPjVt9ZFSeN3i5lRsWQ9SoWVxBbIkYioZMvgVbKVOvExixuIZHsIt1DZ8adgAA="],
  ["aus", "Brisbane Roar|Brisbane", "data:image/webp;base64,UklGRmAFAABXRUJQVlA4WAoAAAAQAAAAHAAAJwAAQUxQSHYBAAABkFtbmyI5r7pqxcxhsGRJCYwpJpvBZXI3A5G/lpgVAHMCzMxU9f+fYKAmg4iYAICQgAV7Lz3+Xr4/vrx3AZAC7RsYv/FKUedydeMEiG0SA9seSyrmktyKpMfbBkgQGhbelLKpW8vSrUU0Afa5sqtXz/J9MP6YzFTTTMcm3FdW7az7Kqpf9EZezfXmQV8e3JRVM908q1Kt6OzBvhzc0ZftS2XVTEtnm+rb7Emv5ZVcrydxTVbJdA2OKlfKOgrr+7AOZssruWbDiKeyKqanI4gMea6SfYiYWKtSpWgtqWHGV3kF19fpNEROea6Q/RQREotVKhQtJkEIIx+79WT+eGQIQGK3ck9Zu0kAIUz94N6D+4epIfxH4oByD1kHSLQNzfhnZl2ZPRvfhHZEVip3lbWSSOfIMeUuso4R6bJpJj9S6VD0aHLTdENk3ne3Nubf5xHpPtLKKpKKcotIr4nWVxUVfW2R6D0x87ak2zNJ1EyMGnw+OIpEl1ZQOCDEAwAAUBMAnQEqHQAoAD5ZIIxFI6IhGqQAOAWEtgBOmUI9r9r8wSmv2j7waoDyY+PucBtgPMB0GfQA/XTrK/Qr8sb9sPgi/br0daWL9ax+v834gf3TwBlBNHe87/kLZfjr/3Poe/5/9T81/zv/0PcG/kH8+/1X9k9o7zVfZE/ZcdhVlaCZdQSBonD0qexOsQJy2aH9ZlqxhO5LXEPtckTb34mU21Z2AAD+8zOA+zLDSdfK8wp7Q490E/ASm621ZXUEHqwFEsYVzxiIF5OBNxLRG65KuY4/+jxyhA4w1nEx/ntYJeg5LS+OAHtImf07Z4nPzH3ETUC2yxTdExcBQzXZ8HwlNxisyrYmhlWO1SnqxqxUGotr+MGr/8W9mV9SkC70My0C3uXoVZRhEEOw//luqc98a4ddfYslHJz/yofnqL2ht78fXyjo9LAJTlGZPNN6NxUEY1VSn7DT74h7gK/N7rpn0pSDLibHWQFlRfCRK2MQgHbyQ7xuWuYD8iACCHsyufad71r2Ha9SBjnCGeTIzjKOVsTuZ6P70IZGMWlilNRBzty017YTprHPu7JdN7GSaYFCDFG4zWQ35+Nwl1WTVOVTZOunTcY5fqfJ1G3XvyTnmRcF/Fm+D0ap39XBD71ckba9C+QssXNBkxocCf9AHdMqVQO97TPNj679pGKpx3uW5nKiO+EqHhmnH3r3y3f12SOAIrv1HKb5Hx/GrJx1V/LcPEK3M0OE/OKdvsfyZ1EK8Vdi7pOnjpC3wgAx0NtjCwXpl5ZaZuxY/ivdHDSFR8oV26uDuiNELU1ZZUkznuBIouAEvOuPvpgpDDJoR+Q0dnfqjbaDYDA4yahf/QNO+R1M0NfB7YVfO6dKO/om/j0i0v7camgvXH+Xz2mF0TBKLMfREf5f5sTTj+H+v8uW1ht/lrNzMy1rKdYC+kS9zKo+DiHMk9BF5qDB9NIBJr2V+FOgUglMKVDi4gXB9IwY9n4tfdyFX3jcXVt0ISCvi0x2fSsTksLm7eO4Kh+f5c62U/MW49JFN9wVaVCYF6WKtD/KLBr3RU9Euxsqdb/cDT6Jd6tcAmVaGU4ESv4l8bogh91tiRzoes8QlygIgBlcJtp2TuDNKfXAs9ELvcgnyUDCypBTRoLUBuK/JEElHrUwe5LjUYP7ZQseQ4LhNcXZkCftC4fuf/p/2M2fd6Ur/BCYLotWCbzsPLu8NR+VcGBdYGkDrGseR/Z7ldrrBwzpxNdiwD//vNa1s95DF/eA4ZNf0y/Z22KuyMH9jcSJSMVAz+TbuwAAAA=="],
  ["aus", "Central Coast Mariners|Central Coast|Mariners", "data:image/webp;base64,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"],
  ["aus", "Macarthur FC|Macarthur", "data:image/webp;base64,UklGRkwEAABXRUJQVlA4WAoAAAAQAAAAHwAAJwAAQUxQSPYAAAABkGNr27FX94eos+1U5hiMCaSzncwjKTUDs1KV9Gp1bOt93+eO871HdURMQPzKx2+/lDZ3yp3mXv3ry2L8Ci2v0YgVQ0PLRmyJNdqzL/878ueZf57+04y9X7a0svaeYkP4el+MDS3bQ7Ri2B7zUkxwRp5GYooqOMVhuBGn1EFpHoW7Hsq+iwnGyLciePDQKjRBaJpmeAB8NH2lfpzi51r4uO2j5inVYxTPKuDjbh+Zh1TyENHcS4aP+z1ELJD6Pk3O+PDwUBfo/k4lt0TxYxscFw93PJQekJrU5E4hPAeP9uGNvyHJZ72AjyBdIHf247vpFDguHghWUDggMAMAAJASAJ0BKiAAKAA+YSyQRqQioaElbMiADAlsAKdNQTu6abgMbaDzAeTp6lN5d9Dnyy/1u+ELynaWk9yx6f7t8s2l23gml/iZfGv73+SWqQf4D8pOYGjb/xv3AfRr/Gf7r7jvat8y/7X3A/5J/Q/8L/Yf3l7Gb2QP1mZlYc08tvrS3pDJFKl3WcvvDuBCWaGjA9nk5Vv81yz4TFEme8AA/joJtsycvdVzajnOMOzrFRF7s//0DQsg+YSwtdRsMkf8/gSSKVvuLUB7TltyA/MSxY3T/0GmCRNCzwKd+rVKVivAniF5agkfrILhWVv/+JfTqs1ekabpqX/V4ifPOhjNpv/ByoLirAhdiK571+Cim9M3OgIu/7/xrbb72OMeOAZi/P/VnRQFvtBJ+aLob0XHoOlRfMSY+g12kSxVoUJ+1PEEp9HJYGB/wbPjRhPXopHsa/P+z/8TEFdoMNJDuc//k2+Jm+X8KomoQD8LOA6Kq9xS5yvfy8Xod4MXBUrAs/0eM58JjULQk95zIPEl3gRv7NamOciMjSaxeWb5M+5+4li+//NAjXlwzlohiTEVaEOZHwPHTZub6aewoVlevv8iTsytojeLMaP9ePqYNYEMcQgx8AlgsvehhBtutJZl7iTU2aBJWt8EEBuaCn7/w1UkO+sTgEngPNjnV7a12mfUCwAFiEGtW9Ybpwam5rSrFwou8ZUVCjzLdQ0q2Pf8SY0HCDU0Ksddf1egURVwnNatMfE99ehkkP3afXzhno9fBPapTYB9ffc5otgB0gvFD4OBh35tM6FEqiGfC3hXesUK6Jlshc6osLMRMmk1TeMNRR20P5n0HMSU0o9ilMBn9NWy3jt1ptgb+fzJicrRbfvO9NAIG91X8KYUWCXLnjXtu2hwS4j1e5Bsp20Phl1hTH2XWn/h8DOkpix7Lh1/+4RD8ntvgfUXRExeU6Y/2P6DkZimFxk0VuSyVlxT6mpAXvq+wbsaRkelA2EujYzs/iZfer7mBfZvvow8sKxzVxRib+U1eMfVFjkSi5yhyVwyNkWWxQbioH985kGHD+iN/7x35Vtlms1D5kc1e6Sh0D+XJoAAAA=="],
  ["aus", "Melbourne City", "data:image/webp;base64,UklGRkwFAABXRUJQVlA4WAoAAAAQAAAAJwAAJwAAQUxQSBwBAAABgFxbe+LmkzS2GwjsuA4fVxEox9AA1WEvYzcSTpa8Y9L8+oIDXwURwcBtI0WFhWPs/AH/6QLQ7HTnFw+fnw8X826nCQSHcgZgu3/IQh72t4FQwavjF5K5pUSmZDnJl/FqmZzH/hUZjYW0SF7tw7siOwzJmFjKFMkhnCsYN6aFW5RuMG38G7rgZvxkZX5y5sIfZRj9uo5GyP6caOfX9bSDAO+X7s3qwex+yfsME0bWZOQEGdbfLNVFsrd1YFC/JyMHaJ3S6sN42mqnRAFTaveYK5Czt1DMSePikpoJLx8p4mNUIeqgm+g20R1I935134vu+9N9z1jT/B9rkP1vQff/yvJAli+6vJLlnyxPZfmsynt5/SivRwfnFesRAFZQOCAKBAAAMBMAnQEqKAAoAD5hJI1FJCIhFxWYQAYEtgBOmUI9r8n4Wfi58K7lGA2wHmA82z/Y/qT7gN449DPpQ/8LX5eK/k99dyBKW9/n3WxRu0QMCV+fB/PR57+bb59/7X5b/QH/Lf6//zuxB6NH7DjOZmPVJiFmsfKodwJTZYZr4haGu5Jfd1aCv38A4fHhmsRV0ylCt1gUvPQQZP9Z4c5ZGOhuaqcAAP75yAECJgADcHLP5OTcGMyAhi/nExTYXXLBMuWza7cyQkgxzE+iiGG5a2f2peICc5W0GIed1Wi9Ttvn/h8b4TWk2G1V0XyTsfNfy9X9P5SRwhQ9bJsDxTfxTHZGJxdF3oSqz9uC6wO9bwBxnXYO3OCFSZxclAe+hZuZHlVpOJAZ79jb9ol+cCj6bZ2/SeBxQBKuGnEL5Hpm7xrlrmQKiNG5O1dhOpBSlhWVEVfXoX9XmyMfHz8yCpr6rCulU10oZeTBNHMS/gXO2mk6DMST54m3rsBvhK2sc7hFnRKh5hK72Eb+wEzgKVRZSnOcRV8et31vrIydgCeqwcdR4ApNZp2nGV+ts5zbQYMLlxasa1/mcb/DFSx7FfgX9UBT7LmmAlMKFpWAad7EeYMrSO/jdFP3d/icHZCusQ4Mq7vtmgVs6pL5vR2dsFGlo3Yb4QTj/Z58xdV2Gkxkn1p/bOywhnfoLEnKmn/Aa+lxXv0RaH4x/62mVrecU1EL5T6WSb5o1VJFOi4Gu/evDZEFwLx87X5siY4UtKKG27Ka1UMam+NTCUGtm9FyN9rkugUrlNj6ufMR/m3a6CTUHmuC1oKSn8QYsVBsHWYQkRWxBom5FIIv248AgidDlpfo2l2a377uDawYqhYiLtyYI2HNjDVrO9pczmK4i63revJqaSFTF0oJK2qfbFajOAZ4jxrkNKMlbvqDPmez/qYPpH/p+So7AnQ72vlfXgpQ8znKrvXJkkXbg2kIXXvh8NiT4tfMH/wwmRaiAnyBEBfso4fnxXu5kEcVbqTmLjGo+nAh43MdnjFrbJsnwY8wN8CfywPemf1S8RslP3+cCPZgn+BsFoBlP5an70xWqfqw5X7DyDAhfZgqNMHY5dOQjuB2zWgUPdEpII9blHSS6SHtsYRBmwnGyILyPGr5iDWlImvs1BZS6FraVQS2yUvQbBQbxA4hQxN4CQLXr4X6sAYYB+h1sKKUYC+G1PsQbt0AGQdBVUmLnE33VByK9F0cn2cdxA80UDYJKT6QbNCaL4toTWn5cDnEFEQnWHd3Z5vl7bHdLZgPOSfLi/4bRzZm1XRx9YiEZ9JAU/FpT+kLnPePmb0ZbBgfdoVIatlPqV3yo7XWWX5XgIkMnGPApipjNcPea7zXiIuBvZmfSfAMAAA="],
  ["aus", "Melbourne Victory", "data:image/webp;base64,UklGRuQEAABXRUJQVlA4WAoAAAAQAAAAIAAAJwAAQUxQSGwBAAABCrm1tq2R80taStdsR8xYgaNtYcItwVzEQGZIHboDroCZmZkZRL9Ro98VPO/3R8QEAOkIwOLO4PD1t3mteP3woLPYASMpQCLH2KbusY++uR3rxjFIEwds7N/0kqqSGklQRSTJ+hsdJIsOV151UdVqTmW1VB2JieupsErtYqae43gZ1X6Mx1nwwdcBkC2Y8igkmtriyyBR7A3GgWB2RlUQFO+rDoLiu2Dvfig0dTD+g2/B4gsRBMVzvgqCzu5XGSTKNgfbvDb3YXPSU3UZIGKp2+mLAKYdjjkfa1oDm+NG6KlozdQjJunks4qW4Jmlicvo+KIlUyQDjH3KW8l9xAASmzjpixZMJycy/iBl/l1fDhVlC1zK3zOWP/bFEKa4nIx/Gyvuq2hkiitdRlNj4SWfN8g95jKaGzOOqqz/QtTRGc4YNkW7vEpJUdqVIoZX4qbf+6qu9H7aJalrMzG37JCXiM4S1/IIbL0tR6QxVlA4IFIDAAAwEACdASohACgAPmEkjkUkIiEXFZhABgSyAFiPxN/cbRyl7HVE9R+2A59Tz4L5s/z1eU/efBnv2+Hz+DB6yUnAnJfkJY0v9f6bmdJ52/YD4D/1F/1/YX9FX9VRVR3JC2n3P/E2kPcFsTB/SdkpU+6OQdfGKeq6y8ZAi5rYtPIcXR6myd8i7HDykAAA/uq2d0R0uo3kDJlP5jn0oHIb4XT9z621b84jRCNKYad+n8F3/acWGg8BHZ1td/5mC41HSLnpR9zxnfNjMsj9y8p4WSvzznyf/gfrlN4p2P4JWy6yqLpdbpdPz2Jv3X5bX7IcvCexm2umj+mqZhlWdoF1hGXQO5hfYsJFf3gikC9uZlLryBeSPEhCwOqCDxDga2pSs1TPAjleXH+V0EkLPU0lYH5u1EqT0S0c5T7uATWktNPK+8WkZPJbIpiefTb4Ecf+/7M+J6QAp1n/4jCUyQh/ADx74dnuiyWknCz3Q+g5XJHvaylJLxbsywfvT6B4Ann1tl6a9JiqZ4r/5NGSAqLel4yL0/dHxAhDRRyeRPHHMUVhPqrk8CF8ZRLnk5bHK/pYvwHyvFyFd9OHl6ZNXOFbOGcRuq68Qnc8SqvOkbWSmF4UyB/fy0LWXiNbO+Jip6EfbT7wPz+Ls2hdCe8HlsqjsJ5zAX/HYdGUhqeAWMP1mOgZMCI6zQ582TYtiGRCT+NH2nwJpSOMETxuIJ/Vwlim8saOL7E8K6EmeoqexGJzjVDB8n/YI1AK6hwcvDNIKbzWF46C7JtWDiow/UjHd67Dln8flnaZfM7kP+Jh/Xqibzv9BZSQUEJb4KKz7S9Qr6AzyVaj0jY8iKRH45x631OmN8SDuMxwkkgWFr4plGG5SGvaRm0/Qx8OqQ8uHCVfhOxzqez/1gW/5N45ZWU4hC1Q/lGf7kVv+UZ/uYd/7R/pw+GDb5eNWiN2UQnTIxRG+FT2j8MWpFM9CqNv5H3vRU86BjyZ0W2I9DI0xMeNnrQPKHlM99ChnzREbjCmyfjRcj2MCh+a1SOLv8/BeIuQC/4OpqD+aFm3W9xArfTr1izqmsKozcanBlC7gK2RWYI/bWYsRK0IqjqqKhxzvZq3nBbvJ4NQj+DWzfzVvtWlyi///F2wAAAA"],
  ["aus", "Newcastle Jets|Newcastle United Jets", "data:image/webp;base64,UklGRnAFAABXRUJQVlA4WAoAAAAQAAAAGwAAJwAAQUxQSIYBAAABkCvbtmlbY62969m2/V5m20ptZGamzLYjW5ki27b9rr3XnOPhnHPX+YOImAAYAI2HLz1x+0Navmp++sc7J5eNaArAwKDBwmtZLHT2jcWNYEydTJLinKj+pyrOCcnshgYTmSfKQqvkcjawVyN6dXoWRZ5T/Ch/VmxRQN/KniMpvhxnLaPzt+OkP+GFexRfymdfqf5+5TCJeZIMZVIKkpGXQvWl/PHUn/DBGTpfjkeWJGNBT6ovlQ4l3lP8CJ8XwRZGfiKuBNpQ/Ii0QIDzdD4inkQQoJ0XdVErEyDAZrrCOS5HAJigzH1KYYTXSwQGgEXvgsKo5HWGBWDDJd8cC+2+LQotQoyl5/EIQ4xg5CPiOITGlkihFk6ZXtJYi37f1IemTAUwg1SSVBfFdMrYu4u0YSxhgqIxOK1E69W/qRIx5er+DcuXbzhwLYV0wvw93SoAqP2G5PhKiFt5SA6ZPahaGcAWwUW9sxSwQRiGYWCASZczM0oOG2MBU+T0AMAYxDUh0PxsfQBWUDggxAMAADAVAJ0BKhwAKAA+WSKNRSOiIRqkADgFhLYATplCO9PY/MEpvTECm1pfUB+Gt4B5gP2Z9ID9VfcB6AH9r/t3Wb+gn+0fpk/t38E/9z/637M+09WJuNH0/picLuug/t3gq7q3+A9AO8T/Cd/B53P9V9qvxZf3Pk4+ff1y+Aj+V/0n/Zdgf0QP2IKanN/3nFOpV9X8LdU36THpHVmJCgzUQhsqbGFZ2ZBx+U2CRpSyVdUGCCYA/gupBx3lfR+vCMbULo4BtT4kln865xnzhBl73Qi/Tcj/zEZcllLsuuxtfW8ZXTq/+as7Bx5NbrXCLkdt9zjU8ZSg0IqVV0eEQkFunNY/I5m3zP489kdFu9ZMAFcIyJqYz3U54DDccyyYjYEX9eiuere0bP3MpbvWf36//f/wZvvSu2/5z/Az3lNLmNfK/Aoe/baPMW9ErifPBOBPF2ONwp63T+RrAs92M+XI0UMZDjyvMn5wuByK8v29n++ad99hPewrwrTBlKPtqZEpBWiPsLVpgkF4sMa/IK96bMQYfAIvi6v0v15YymOuMQ/zBk+XjtlHyT+n6WIZki5qPWLYB4aGltnm8MPUE/GlC8/nZ2OaETqNoRstzeDMxtjWXIAdZ/r3s/EJBUNE9buXkqYk83Wxw5llvyEDWg/zD8XTXRnTOqtl2VM2+uEVTJlCgmQ5VD/9h8zjp2ltK+EeFnby/VsI6+G5KpMoZHk08SqVizf6DRdH0iQhmOAVEdOft30yGKJvACdhHGcOSGQB93BSMf5eqQnNnkbr4uj+U6sunKXCGAz8VfeptfgB0w5Sb/Vohs3znUM9wpIWZ4sNEf+e97zM4JPFyrpIaCLeHq0b89bVO1aUqw32TNsi79e0zmp3i04F+bA2Eb0TqC+Tp1QW1oZGnCNUvsQf5guKjeH2ZfiIKoTtMzstwTeb61ksXWb6BB7q2+rkC+HC1vY2wXwUAr6GH1SbYm8jOXhS2o+dUKoi6H3rW726MfhqfcQ/h79e3g6vbBbIpn/2UDRvyyMbkw+9Qqw0UeoyHliv6sLqfQ7vd1bUVThvyYv3hIphk/AZ/8YZacw+gn82iGt44dPHORjDvyvW0Ddmnzq64bNdUuLb7PIGcoKLAAePW6vv0eMxf8Fi6HajSPx7m8jqFmQHzwVtojg6+c1/hq2ro/fTTUzew0Iy7m4698MDZV/8q8QuEiH4S1r/7HVSToypR9JU/X9ej0m4X+mCs8pieGL6LJRvhA745lFz/GegREBOZOdU26ureH0dlNh3rOY2Do+AAAA="],
  ["aus", "Perth Glory|Perth", "data:image/webp;base64,UklGRkwFAABXRUJQVlA4WAoAAAAQAAAAHQAAJwAAQUxQSLQBAAABkGvblmlbc1XVvc+2bSu1rdB+mVPbtm0zZ2jbtlWYwVHdP4iICQA0gFI95py5+/mf//fpzskZXYoD0EhZZsSJ90z/zeFBJSAJkmvDV5LB+RBIhuBdIPlxkRIAaEZaF5h+cJasBgVgrPvPmP/9IBgAB2mjWG5KyL5PH8XzqghQ+x9DlMBfpSHoR8+4nq2gMZUukuVoGOzJgfkwuEgfyfFsKS0PGKJdhOBDNM+rAH4xtudDDbE58DyvUj4HngFw0QI/De9U8Vu88Lx9aXOJPpLlMQDz6aJN1FlobkOcEP5W00byvmCI4sIxJB4JNornzX1jWhRER0axXF68TtNGpTSO8F9mnnfyIFGpwpfoQgbePi8nWaKUQFB4P0NIKwR+7wNoJCpgSKBLI9ANm/Rkfw0kF4NeP2lT2P8vugGm/5re+VQCYNDsHp1PCOQW5DYA6lQUSQKDIttJ6yy5YgpHwEAL0tVAn1skv3QDBtpW0IBIGhCN3GNOH3WVdC60vFwLCplqAHi9HsagxpwSIplAdBY6fswj0CjUVGUGQGPPMBgoQBBTVPl1SgGCyApd6kEhvpiqkDQAVlA4IHIDAACQEACdASoeACgAPlkgjUUjoiEapAA4BYS2AE6coKnvDOdV7B99998JZCA2wHMV+oDzgOoY9ADywv2i+CD9r/SO//95SfVee0ShmCN0HgB3iOFhLufOnnB+iv2K+AP9X/S084D2gP1gI0YBobBPm+6vH4Yn2vFFtEKaDX9I6BTNgBXwk6jIJxtnDOCjWeAA/tzc9zZ+Iu5dCRx7EiOxeAVCqtsQZs2YYNqJw8NWD2aT4yFzwen5nNu6Z0H3j3COJhZl1B/58Ef9PT1HXtSq71UvPRxyvr35HWigfaGzNSLETKOSfNl6grlSdrJ44KyzMP5zLt/+gsMvnMgbK8uz/6sNMk/e5FetCHan34SnRmdtYcxkmkq63Sit0Nc3+OL78q4REO1D2XymdL2Tvdu7fGYAwQ4sImvCPXqH+3mKhP/fjWu1TssQWGwlypHOkc1oJEhOfKWFG94HkU9ixzaeL/7GIeclL4UH5BVmrhGXs/SP+db78IXcs7H7Bno/82uJCL/re/pDLRA7doZhCBaGTZr1+0GK/gQiViIi47XGRj3mZ1ifcNyN+mYdeOxG7nyM5e5d+3QMtO9wlnxiSe8r1zdjJ7wnT7M+G9Ff0sF3QDBLPo3Xkjd0ZPpV0Yxo1cJgJk+v1vraCEZcZzcrpb4wnMjBpZ+HkLdXz8MCiDVhoeDPd4bkn59SdflAckrsZxHkqPS5evbCa33VRpgxyFEuqvd4hGJa+j5m2uITsfjlKtjlH4KlHFqb/YvcjWZ26JvTT0fpDaupRsPGtN60JJm+lERLrIE5D7d0Cg6dY0ExDgdngdRbwDVTCb8X74UR0h9nx1byqgDj44sFb58GF04tlUh7kNmi/lag/HuWlaQAcC4HuSmVAfJXYsNjNcdcDpYJ4ZGi0ogbY7lRgmdPy5awzAdeM0AbbyqM8d9ikAPLaZPqsgzD/YzuWvYdPOeZW/YYrXtRUr+nmKeuaTxeCR5HxH+5Lg3wwb9ONmVX9g9pdilF7qy/XQEZzl1F/cqFH1USHkMhQueP61jK7y0aDFf8hu+gSKrW83zeugwnJ8NMTsmvPrLlb0lCs+UA8xXa//0uGjMots3fCZtgpqDeIP+pqUlPUFKM7t5P1toTQFej+pcxe6zOeqJam+UupO7WZDuXxntCRBzUafwn3J09ZT/waL4AAAA="],
  ["aus", "Sydney FC|Sydney", "data:image/webp;base64,UklGRjYEAABXRUJQVlA4WAoAAAAQAAAAHgAAJwAAQUxQSDEBAAABkKNt27E594exPTuwZ4LKttllA04q984KWNlobbO37eR9n+cez/vsICImAPv1v4b+r7uB2xSGFt5A2QdqMOXb4jZPS9c0h2KgnL6K3sBz2S6jbUeMDlymGAjPP6WaPHplonz+1ejTH9r+8kb/aezNxOj/X6NfX6kGyk8vjZ7doxgIbx+lN/A8uNlo/SSqgXJc6XtqMOWbIhxVF8zpAWAhfTDPOYjyXqsEEn2RE6VYRxfIcS3SKCp+KxJE9GVBFCHBUrogjkuQAEhwji6A43EkABBH1a/oB+X5rDyOeyHB8D8qg/D80Y4EfaeY/I9+QJ6/xyJB/ynGfaEbgOPHkUgx0BSN96i+D6+8VYMUA0+Qu5OkUEjZko0Eg42B4aeUpBzvBGIMPkqAMUc+HBgBJBH6BwBWUDgg3gIAAJAPAJ0BKh8AKAA+YSiSRiQiIaEquAoAgAwJbACdMsvBt7p+FfsCWL+o69maqEBtueeA9DG817y7MhvxmQJ/gJpvxAaUrHB/u/tA+P3OG9Bf9f+1fAL+qv+2/sPCu/oAuZw2SYdalSb1gAuwHqt33YQs/p8q5VnSc3q4amOM8dvHB2yyccAA/vb/lcf1fjt+BsmpvZg8xaKn/+xiigaUYO8K7lFduPeN7Q3AsFuf17+BB1KJloQsv0mRKuat+uT+cXAoZHjAhXYjPh4QW9eMliVHuA2LqN/gjfALIY827j4sjPxUy+ufLWRXAs//meXuDl47lNQ7lZF/8o/EZsSEL/E9Viv5sr139uvy/ERvS1CD1R798D/8ffZvBV994vHV7/QDfT8f1Qk3P65C5M2kBB7LbIofIw6Nm7oCu1LTeisixjn1QOfj6R4uSegZfV5JOqK5KqP5TjZc0xuG/YD5pwDNSFUG+fuaMTY04G99j88indy9w0A6ufgomgn3LIkSqza3rh/TQDV0aYYsehmN9W0hms+wYD0lZGe5m20smMhB1ehiZZPrt59cpvv8EDZeDyx6wWFTGdszbbreOznLxnLC4vA0Z4zKDg9xyPiZLkQN8X2anl1Fn0NJ620/7QpnyMB687tYBKOau605saQWiy0jJ6MNwT95e3V6VpdM0DMtBqJut9lz9sBfKJnzBG/NZhemN/fR1iJho9Y5O202uOLmK5f29HqjAQvrISieysE1QonfL66lpR00fuvigKj1tP/kYoi23YbnSoW9aS5wbAUKFQ/HSW04sKU6VQRJefG0MGCDfd77UX4IlQ/8GYOPM57RphrB6j4HrsPj2ZknIMUAD92csVu5qOuHREqoDdOOvTKfH6NFzm+HqdJf2tVHtwMTvew2W4ty+DhI+2O/Imhss0rFbLAMlseL6z+cQCFM+Xe3W+FQ3FRvYvp+ru40i3QIe0GP98moa0oxAAAA"],
  ["aus", "Wellington Phoenix|Wellington", "data:image/webp;base64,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"],
  ["aus", "Western Sydney Wanderers|Western Sydney|WSW", "data:image/webp;base64,UklGRiQFAABXRUJQVlA4WAoAAAAQAAAAHgAAJwAAQUxQSG8BAAABCrm1bat2cy7IXIPGT83M7Ex2RpGwApcgR3YPasFUADOn7IwhY7xk+v/f18He90TEBGBwy4Ok1PdY8qRBa1mz9PT90rDU2DowsuVdaVtgpBYWPr/8XE01i53jMq7CWv8S9emVBKnKGo74t+FftmEMBb2ZucsPnhFzMz2BNQM5YO/ZL6U/zu4TuAE8Rk8WMgZNgDYleXJUfB/F2PuSYmZ/aOL7MfH/UYznEjhsI8ZFATgcYAKHB9jEwZreh5xKTeQPzVgn50pg3UaFw34G1m4cAy7nWE1xWVa3zPpoeoyxA2W7xNQBqK+ZOwD1J7sFu/7V0a93JXcAtutMHYDXTjB2oDy+KeUOkDaZ2zlWUzQjRxiqNR6G5a0SKylvWTos/55QBdDl0tAwzpgqQDkuDYDHUTIOpSTE41/F+BdGHUiVmBCP/ytWXipkTJkkkpK8tFI8+jfg8KVfpf8vbYDDoNYINsyef/E1fHuBWRUYK/8FAFZQOCCOAwAA0BEAnQEqHwAoAD5hJJBFpCGhmA1UAEAGBLYATpm1ygfM3ygUgDeAPQA8pb2Gv3G9I65d+DPVM9a8oD+Vzje6EZH/tn5d/xjVmeO1mEf2v/c+yH/Mf8HyX/NX/O/wHwB/yT+af5v+1/u7/d/mA6ij9clvxQACwa79dAiqItYybqtmys/aWga/fiZBgTwHBPknWx3k0IkbkAD+//Es/KGg9zRgYAcOfNm2s/o9A4wHA6omNu7y22ZpMekXPbm5iZfy43hpi8qTlh/xcf4V2MvQFEV/7Kf7Y1/+G5cQq8qU999C9PCcE8sl+BgJhh+A+8SiUNx+c4P8vfSvrMpmgQsg2kxdaJztQbD1xrMfCC8dvBn/6QZzX/DH00yz65IR8nMoQv5H4XoXIrs0ydt/nM/8MMTTmpv5ywR2N8vb6rGNACa/pjyHTwE40x282b1EZm/hUM/0QxgxK7KYnnJA6hqqfDdYozMZzsqAdsPYKFPdDw1xSPh/+rh9o2y1TLX/lWqtugj0wZhS2//NZNV/FpFX19PeCX98lSW/Jr9wNHyzYjwp7xnz6jJoTg3/WC3XXaUHO0Et8vw+X3tIHU8X/ilkY/8q/rcjw98dD0uBS3AMfNP/2iJLnFi1FYj1Ofnyykvql3BBwILD5LXuBVUG4jbP9Gew5TBfXXg0rP5nv3R8Os9GuDOvmeGKab5ufLMEnrf8BLsxKNWYfNj9cAsar7//VrW/T1+q57HPOyZ2EeSZ6DgLufWYGLP/iVre1jWivrLx5rOEr+gV3n5O/1IcxhZwWH6D4TIU89wtJao4Osb+TvxFo7ChgzBjpDueZx1VWVGDfOT6iB9h1+uqFX9rf38lw6h7ZF8xVm0pRJBZ3o8jidvMe9if2dEwZj9YJeYqNXeiE02Gis0Xj3WgD6EXwwgtUxD8HLs/8vQ6ci+O/U7W0ZAYnx//rlGzmpSgP3N/dZ2+bZz8/tVlgkzT9451x9/SElfmT3ByB3/qF2in+Y5ErOn3GxdVSywgp2zkY0EFiyyLRngWBzIId8MFfg/MypZJLUrh7TqUu6eDblZ1k/I24+bNNxfvVP8GBrh8nyNr/8y56XdTPd7bKZZG+gbTfXjf9TxkiPz+RQ1pZ23GSm/3OTBO0nlxXhD9pnDrXeMM4ZbodLop8pvhkIgMUIPPJm4CTWl9k6CbgI4LmGqpZynyCf8jP/f//jMRrzHuAAAAAA=="],
  ["esp", "Real Zaragoza|Zaragoza", "data:image/webp;base64,UklGRhgFAABXRUJQVlA4WAoAAAAQAAAAFgAAJwAAQUxQSJ8BAAABkLNtm2m7A3pnZp04qblPF3e27ZROfoVdOZVt267d7X3OqWLb3jPf9xaLETEBSLTOARciOGeR1QAYfPjD5QkATAaDDsNWf7rGm++3T+gGk2KxQb9y9DxdP4Y/uBk2waIvp23+85DK57+PT62OhotFmPnjNkmhkCx/W4go5jBGKRSSSiHnJhnXavN/rxJCEA1yqJUzsfgiKpM3WqRbtP7wu/7W+Wvln786wsbqGhoa6hvKf380PLh7v+6rr2uI17HojxJERKgSV4qIBPn4hMr8yif3KAUI751iKCDw1OqCVs2mFCCc3T2wyNC9xStqLuXLFrjGkCvwGrCUPpfnUmAAJZdwAND0FSWH8FVTRNirPofXPYgijKHkEI5GZEzjJ5RMwseNjUGElfSZPFciAixq/6hmUP1TCwvAYR99Bs99cABgTZeqaIpKtbOxMTjspU/x3AuHRGtKP0UTVH6VjE2CwyL6BM9FcEg1rlGFgWRgpZEzaXDoFbxSQ+gFh6wRFrDKKhcgQmYT4Rz/8Rwikw3GtrjHey2sQV6L0o0SLFIBAFZQOCBSAwAAsBIAnQEqFwAoAD5hJI9FJCIhFVb8QAYEtgBOmYcYG9Q/HTkDNeu+mTH8237L7VfcB6gPEP3AH7GfrN7NfUAfq51gHoO/rH6XfsNfsP+wnsw//e6x9C75pcg3wOBg8AbuDzkf7n0l/m3zj/Q3sC/y3+p/8zpgPZj/YATRuEGkwD/FeMRqCJvzoVJx4O4b1UFK+GI5Ywqd5TexH38Y+QAA/vSdEPXSvaIG+uxbb9T/VAQUv8LCrH4flKJsaVZUU8ufb7rIQiOeKV5c66oMaPLBYXZIMMranJUEqkR1OSj/SYYzfr9acU1N3gf5W8GhAqgxlYdQ21wT5PBOqKkjrgM0WY6cgOMuSBQPzJHZosi0zFWsIaXmX02ODOCAg9OKc6a+l9IVVLpk1oWBON6BUZrnUmh4RdhV0dU4r4UYhP8XMB1sc5zwSXTmNqAxjG8YM+d+xn5yLGtP/if+GLIUnxj/S1mrfH00uTJewI+dS/likvfYu4vDS3blNLn5FKHDTcRJi9XJ4aRaceho+dZ54qRrA8Pkj8HuQiCv5iqAnSEMKQvR/azq10Th1Zfqx9nKND+s5pSGKWpRHH4FB0Ed/H4cnSaZn8n94cdj6VH0mfsU/pCQeFNjmsSykhJfE1Yg97UIGR4ekRw2ZdIwqgCj9Rh93TKAC0ZC18zYsnydm95IxG7FO70qYhzEvuCyOfxV3A3kVMc0i0D286jc0x34+SInakwvAKGt9v7871Oy9a3scA0Gbl6b+/zx942cAtJOyUnzSLN/g5Q9OdXIt9ZP6No3+xCZvyxayOb8mArfe0YQaG6OWuSsHzvmLzjHmau9Fy9OoH/i5gcfMTCaOpB8VCttwcoE/hGiydUBn1l+4Olw+Q7iyi+noOH2/R+PUwfn6OXi5rFbqAKSvsAOhyivayxos80ZNcJiWy1zO6qcyxcddWzT+GqE8dp7bai4q8wmcHprpyPyi20U8uUd/RbnnEPw3FY3k7JBUJaj+OIi9UBpmrB1207XXEbDyPe5gbwSV6jNuobm50Oj+25vvNxzAvjpqj4p5bdZlXvfoC+tk2my/HMQTbZepLYZzrZLWJ9azjL+ZxlNXNxmKkVfcT8y7FAC1z8m4JWzccRUeGjnS1WqoRQAAA=="],
  ["esp", "Real Avila|Avila", "data:image/webp;base64,UklGRlwFAABXRUJQVlA4WAoAAAAQAAAAGQAAJwAAQUxQSPQBAAABoCXZtmnb6nONa6sAxpdt27Zt27Zt27Zt27a5NPq9721F7ApExAQgsBGBdOwaAyIGoYoIgCRJatVIlAiAiAQxAJJV7T66y+rl3Ub0qZECwQ2K9+8/cdbUsVKscKzx0+ZO79erBAwAy/S59an1mPv2oAJA4eG/741r+/1+H2NB0Pjmy+MZ+Lzx6cEiAy+0eM6Mx9/ebgARDL/1+EvTliOucg+wmzfHtmn29dm9kRCRXAe373598vGjP+/HTftgP3969s3h7UfyiVhIOvLMro9v1u6593re4lfPD6x/+W3/meGJYaHMG2fAzb1rt5+eMXfxygVzLx1ct+/e4D+vyyOvTc5YenL5slx7DmbIePRgvnUbz62dRboFTtPWY/X6dG9bbvTkrj3nTKvUpe+Auodo86yrVM5ZePEdg76/uHgWSXWVpJKkqnqeqpKkkvR9kvQ8XxlUfc9lCJH1vWjw3KhwosG1o+JPVPyOnPObqpFQ0vlEVQ1P1ef7w+pFgurqnkaMDD3WiX1DXdVwlJ5ei4USdFQ1HHVYEoLxtMOizSkQI9hEOxRV0uEOSwyMFWsrHSVVqUqq73BPXGMAGGPNIV1VVV9VHXJJTFj4vzFo8Zl0fVXfJb93gDEIbAQpF/5kwN/L0sEyCDEGkGnSrT/2nanZgBgICFZQOCBCAwAAEA8AnQEqGgAoAD5hKpFGJCKhoSVsyIAMCWwAnTKEdJe18a+4/zN44NAx5gPOg0yj0IP1m9Mb2OP3A9F2j3/klcpWQH2lfO/9FTqPOUzvfOP/U9wj+Ofz7/W/mvxtn7GA3+G2Awff49bJ5iLF0tCpLywEnA2CVGR5x10+Qs+6xPmwAP26Zjn3b1nS+Z05vuHwktqu2IoPAOlsHetLNkn9s+O808Aspbd1QxRWm6V481+wB93W+ewjijKBrKtMz1ha0+kojPulSLGSTIrG2cR/mN5F3or4a1H4iuB9+Al7gZrgymy5Gp/9p/iUJ3+uSIMsIbzssLnTBkBOO//HXw+W7K4n4F5/SNgB8RWm+w5vXJSsM/FiaxLlaMgUVgm4zL0XIz0RztzAAkR/7MGK7Mkdp4rhbfq/DvNk6Ru3E2ex/L1Av+Os7ZSeBZUF3VLQLDgz/JDawyg7wx2wGj8T1jWTI3u8evFE4gq0fovstG2qyc7OML8n/QP9TbF2ZuXPH/6YJoViyAy7WpTSU0OfxP1ZJ6xbf/2GeLZC9Hht552zCuGrYYgfvWQToAo++TdCh0fsnFqCnH22+sdGRamQcCp0X7cwmrwivPV9VX55p90+Nb0JuZP45i+vFFTDa0y5WqN8v8M0GpGFLbEvNcmij4QLrR7fhgwBx+oi/pYjQHHNizN9S/+UHotwgW72Reb7K5BaBoKP865zljBULojlmJC5KEcm3FvmD9ByCdBtCAtPcUWV7hMIFrKYs9+691ed528m1HSjIRzewmXDESEcEWEMi74aaZiJNuK3Lbp+x/+GcURM+EG5h//0+DWcej9F/tnBX/q1qgOqupSo1r5qqO/haM6UUpquiuG5y+ZIVkwxb7ReSnOlNHAf0OAiP/wTygspEL+qELu9ZYEvtF9lf8YvMpmQyrzEarlvP/iDuKF/kU9F0eID8Uz/80RfmUWiOFso1jCSAJA4BdpAQ/A5RSc4+gv/D/wz/hKx630g15F2Fj+4IT7/uxFoxXt8yO6pk7F0ivGhuHR/FzXmCA64UteRb7KCXXP5KyuXSdNeO0BFd5Rxg7g+ttqXmz6pa6OYnsX65ul5XDqAw6tgUVJRLyWtAAAA"],
  ["esp", "Arosa|Arosa SC", "data:image/webp;base64,UklGRtIEAABXRUJQVlA4WAoAAAAQAAAAGQAAJwAAQUxQSBYCAAABkHXbeiHB4u+XpMe2bdu2bdu2bdu2bds2nmx7Jql8D9Vd1RExAQAEOo4FAEK2xSUJtf/lgICbJK18075fOYowYO7p5SL6yVuxhJKSiADEXN/vZjm0OBxj3L2BXR5MhkLQ7GfzYVS5/anktrnItTs6Jl2BrNqmYcLog3p97qnmFThXEas/Nb9TAnmXvKx2ZWGpgun7b0jEnbE9er2nKyZPWJ0fg4/vGnj9EmhS3/tDcWpT4y2EtOWTA5FTpahXFMOf9DrbXNiN+cfuuphWBpIcndam1amFFQElC/V91jp764NdI8Cdqt+BpifmlemIoP2aUuIk8VOmT5cubZoCjQdWzt15eJ00adOkSZ86Zqy0V4wx2v3728fvfz5/+KrdxrEX63PY6wfuW2PDaOz9AHqy5jBq7gmK+9Vaf9Z+jUsKC1j707wASiKrsf6syQoJgYNs/Bg+CAFIVGbHj8OVIQGQus+ON4fvKwIAha6svWnuBuUiiv3RWi/WfoxN5ILCTNZeNM+EQlCBDP+tF/s/I0QwSOxmHUrzHkh4KMtOKIfLeQGJW9YEM/a2IHhUaM+huAOUF6IYb9m6LL+LQeQFCpNZuzRPgYJngTR/rWW29l9aCG+Q2MaaWfN2SPihEuwwO1ySfEHQVWuMvUYCvhVasjHcCsofUdRXzK+jEfmDwljmcVAIo0Dy//9TQIQDEvv2QyI8VLYceQJWUDgglgIAADANAJ0BKhoAKAA+YSqPRiQioSEquAwAgAwJbACxHyU627UcplSn+A+wC3ZuBy/s3WS+gB+oHpK+xF+3n7Aezonn5YGkCmWeND6I9gD+P/2rfM/2APpOkbnB5gbzBVa05fPM1srTMj0HU4mDWqh5RSmAAAD+/vtNbLD/P1iwyaDOXgRV+0Lo/H9X78TA47n52c1opz4GHltJCWS+V7E2z8jw0zX/GvNRP0PsftZGRORG3Je2JCcdPW6+Wn/8aJw/wH63mXBtubC+Ttf3ca/aWNw/0ckxFJ6ZXvxr7cEjyC1s62MBHlwXpjc/mkxHhuJz+8cmX5S3LPfWnnOPHZT+N4QrF4OQ/3EfLCzNIpvsBYantQj/1Q9xIVvMi2hI4v+kTcExEtCckXLn7rYy6N7/5ONvJzDYtiDxdIv9/x7MF5dsRwdjhWQR2cfefhn2x+Uhg7NCzL1Zjgx/DVMXpQvIS5ZyUev7qfewanotFCOlXT5Suir89fuf3RJt/4f7Xn+9lfS/r1vhgvHDW5r5VhlhsPBdOewFClHT2XfweSDmH9NaJkWxzVjanXr/YdYan9MgKaZFT7vO7k/w0m+pN6rqcm8/bao8Z39vb6f95K93+2BGo//Qv/u1iO4HtB415lSxfXpBP+PJNhf/vXcc5SZD7EMSqGqb08FVfjd9yja+347fz2gqsK8bV8JL2JOVFQK/+TbPbl03DetdbP/nfUal5ABqJP+BP21qH8vL/1URszwv/d8v26ty3Av4n1T8nfgkYFE6mev5sBeaXiL1Vvn1hzUD1uCp+TP5Z5t1ZFrzzka7/E7ed+1DeV3A/It+zZN+PK//4KPT3/4+7EYAk/dsRCKdWqgw8lOO7b2rAs6Om/7W9lOlwAAA"]];

const crestMem = {}, crestKnown = {};
function crestTeams(league) {
  if (crestMem[league]) return crestMem[league];
  const all = load('kdsCrests', {});
  const kept = all[league];
  if (kept && kept.v === 2 && Date.now() - kept.at < 7 * 864e5) return crestMem[league] = Promise.resolve(kept.t);
  // (2.20: ESPN sends some leagues' plain address without the header that lets a page read it, eng.1 / esp.1 / ger.1 ...,
  // so the browser threw them away; with ?lang=en&region=gb it always sends it. The plain one is still tried after.)
  const base = 'https://site.api.espn.com/apis/site/v2/sports/soccer/' + league + '/teams';
  const get = url => fetch(url).then(r => r.ok ? r.json() : Promise.reject(new Error('http ' + r.status)));
  return crestMem[league] = get(base + '?lang=en&region=gb').catch(() => get(base)).then(d => {
      const teams = (((((d || {}).sports || [])[0] || {}).leagues || [])[0] || {}).teams || [];
      const path = (t, dark) => {
        const l = (t.logos || []).find(x => (x.rel || []).includes('dark') === dark) || (t.logos || [])[0] || {};
        return ((l.href || '').match(/^https:\/\/a\.espncdn\.com(\/i\/[^?]+\.png)$/) || [])[1] || '';
      };
      const t = teams.map(x => x.team || {}).filter(x => x.id).map(x =>
        [[x.displayName, x.shortDisplayName, x.name, x.location, crestExtra[x.displayName]].filter(Boolean).join('|'),
          path(x, false), path(x, true)]);
      // (kept for a week; if the phone's storage is full the list is still used for this page)
      if (t.length) try { const now = load('kdsCrests', {}); now[league] = { v: 2, at: Date.now(), t }; save('kdsCrests', now); } catch (e) {}
      return t;
    }).catch(() => {
      // asked again after a minute, not once per team on the page
      setTimeout(() => { delete crestMem[league]; }, 60e3);
      return [];
    });
}
// the crest for a team name (the real name, before word swaps): the best match in its league, else the others
async function crestFind(name, league) {
  // the user's logos first: every word must match, except under a Scottish heading for Scottish clubs ("Hamilton
  // Accies"), so "Newcastle" (United) never gets the Jets' badge or "QPR" Rangers'
  const scot = /^sco\./.test(league || '');
  let mine = null;
  if (isRangers(name)) return null;
  crestOwn.forEach(([cc, names, pic, big]) => {
    const like = teamLike(name, { names: names.split('|') });
    if (like >= (scot && cc === 'sco' ? 0.75 : 1) && (!mine || like > mine.like)) mine = { like, pic, big, name: names.split('|')[0] };
  });
  if (mine && mine.like >= 1) return mine;
  const leagues = [...new Set([league, ...crestLeagues].filter(l => l && l !== 'all'))];
  const lists = await Promise.all(leagues.map(crestTeams));
  let best = null;
  lists.forEach((list, i) => list.forEach(([names, logo, dark]) => {
    // (a loose match, "Hull" for "Hull City", only in the heading's own league; elsewhere every word must match,
    // so the A-League's "Newcastle Jets" doesn't get Newcastle United's crest)
    const own = i === 0 && league && league !== 'all';
    const like = teamLike(name, { names: names.split('|') }) + (own ? 0.01 : 0);
    if (like >= (own ? 0.75 : 1) && logo && (!best || like > best.like)) best = { like, logo, dark, name: names.split('|')[0] };
  }));
  const found = mine && (!best || mine.like >= best.like) ? mine : best;
  // whatever the poster called them, the club found must not be Rangers
  return found && /^(glasgow )?rangers$/.test(teamWords(found.name).join(' ')) ? null : found;
}
// a crest picture for a team, filled in once found (and straight away when already known); nothing if none
// (big: the scoreboard's, on its own dark background: ESPN's dark logo at 120px, Celtic's big one)
function crestImg(raw, league, big) {
  if (!cfg.crests || !raw || isRangers(raw)) return [];
  const img = document.createElement('img');
  img.className = 'crest';
  img.alt = '';
  const dark = big || current === 'Midnight' || current === 'Black';
  const key = (league || '') + '|' + raw;
  const put = c => {
    if (!c) { img.remove(); return; }
    img.dataset.team = c.name || '';
    const own = (big && c.big) || c.pic;
    if (own) { img.src = own; img.onerror = () => img.remove(); return; }
    const src = 'https://a.espncdn.com/combiner/i?img=' + (dark && c.dark || c.logo) + (big ? '&w=120&h=120' : '&w=40&h=40');
    if (crestTrimmed[src]) { img.src = crestTrimmed[src]; return; }
    // ESPN's pictures have uneven see-through space round the crest (one sat higher than Celtic's on the scoreboard):
    // asked for readable (CORS), the empty edges are cut off, so every crest fills its box and sits centred.
    // If it can't be read that way, it's shown as it is.
    img.crossOrigin = 'anonymous';
    img.onload = () => { if (img.crossOrigin) crestTrim(img, src); };
    img.onerror = () => {
      if (!img.crossOrigin) return img.remove();
      img.removeAttribute('crossorigin');
      img.src = src + '&kds=1';
    };
    img.src = src;
  };
  if (key in crestKnown) { if (!crestKnown[key]) return []; put(crestKnown[key]); return [img]; }
  img.style.visibility = 'hidden';
  crestFind(raw, league).then(c => { crestKnown[key] = c; img.style.visibility = ''; put(c); });
  return [img];
}
const crestTrimmed = {};
function crestTrim(img, src) {
  try {
    const w = img.naturalWidth, h = img.naturalHeight;
    if (!w || !h) return;
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const cx = cv.getContext('2d');
    cx.drawImage(img, 0, 0);
    const px = cx.getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (px[(y * w + x) * 4 + 3] > 16) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    if (x1 < 0) return;
    const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
    if (cw > w * 0.96 && ch > h * 0.96) { crestTrimmed[src] = src; return; }
    const out = document.createElement('canvas');
    out.width = cw; out.height = ch;
    out.getContext('2d').drawImage(cv, x0, y0, cw, ch, 0, 0, cw, ch);
    crestTrimmed[src] = out.toDataURL('image/png');
    img.removeAttribute('crossorigin');
    img.onload = null;
    img.src = crestTrimmed[src];
  } catch (e) { /* not readable: left as it is */ }
}
// the crest and the team's name, the crest kept on the same line as the name's first word
function crestTeam(raw, league, carrot) {
  const crest = crestImg(raw, league), nodes = teamNodes(raw, carrot);
  if (!crest.length) return nodes;
  const m = /^(\S+)(.*)$/s.exec(nodes[0]);
  if (!m) return [...crest, ...nodes];
  const glue = document.createElement('span');
  glue.style.whiteSpace = 'nowrap';
  glue.append(crest[0], m[1]);
  return [glue, m[2], ...nodes.slice(1)];
}
const crestCss = '.crest { width:16px; height:16px; object-fit:contain; vertical-align:-3px; margin-right:4px; display:inline-block; }';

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
  const parts = (fresh || asMatch(heading.textContent)).match(matchTitle);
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
      .row { display:grid; grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);
        gap:8px; align-items:center; padding:8px 10px; }
      .team { font-size:16px; font-weight:bold; text-transform:uppercase; min-width:0; overflow-wrap:anywhere; }
      .row:not(.names) .team { align-self:start; }
      .team .crest { display:block; width:40px; height:40px; object-fit:contain; margin:0 auto 6px; }
      .team .crest[data-kds-carrot] { image-rendering:pixelated; image-rendering:crisp-edges; image-rendering:pixelated; }
      .team .nocrest { display:block; height:46px; }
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
      ${moreCss}
      ${tableCss}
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
      <div class="more"></div>
      <div class="hoops"></div>
    </div>`;

  const q = s => root.querySelector(s);
  // crests above the names (none for Rangers: an empty space keeps the names level)
  [['#home', home], ['#away', away]].forEach(([at, team]) => {
    const crest = crestImg(team, '', true);
    if (crest.length) {
      const gap = document.createElement('span');
      gap.className = 'nocrest';
      crest[0].addEventListener('error', () => q(at).prepend(gap));
      q(at).append(crest[0]);
      crestFind(team, '').then(c => { if (!c) q(at).prepend(gap); });
    } else if (cfg.crests && isRangers(team)) {
      // (2.23, the user's idea) Rangers get no crest: a big :carrot: fills its place instead
      const carrot = document.createElement('img');
      carrot.className = 'crest';
      carrot.src = carrotUrl;
      carrot.alt = ':carrot:';
      carrot.title = ':carrot:';
      carrot.dataset.kdsCarrot = 'crest';
      carrot.addEventListener('error', () => { const gap = document.createElement('span'); gap.className = 'nocrest'; carrot.replaceWith(gap); });
      // (2.24) the smiley is small pixel art: blown up a whole number of times with hard edges it stays sharp
      carrot.addEventListener('load', () => {
        const w = carrot.naturalWidth, h = carrot.naturalHeight;
        if (!w || !h) return;
        const k = Math.max(1, Math.round(40 / Math.max(w, h)));
        const gap = (40 - h * k) / 2;
        carrot.style.cssText = `width:${w * k}px;height:${h * k}px;margin:${gap}px auto ${6 + gap}px`;
      });
      q(at).append(carrot);
    } else if (cfg.crests) {
      const gap = document.createElement('span');
      gap.className = 'nocrest';
      q(at).append(gap);
    }
    q(at).append(...teamNodes(team));
  });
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

  // (2.25) only when Celtic won
  const celticWon = score && (celticAway ? -1 : 1) * (Number(score[1]) - Number(score[2])) > 0;
  if ((isRangers(home) || isRangers(away)) && (status === 'FT' || status === 'AET') && celticWon)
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
  moreDraw(root);
  // (2.22) a long word ("MONCHENGLADBACH") pushed Celtic's side off the board: names shrink until their longest word
  // fits the column (down to 10px), again when the screen turns
  // (if one still doesn't fit at 13px the score box tightens to "1-2" to give the names more room)
  const fits = (t, px) => {
    t.style.fontSize = px + 'px';
    const probe = document.createElement('span');
    probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap';
    t.append(probe);
    const widest = Math.max(0, ...t.textContent.trim().split(/\s+/).map(w => { probe.textContent = w; return probe.offsetWidth; }));
    probe.remove();
    return widest <= t.clientWidth;
  };
  const fitNames = () => {
    const sc = root.querySelector('.score'), row = root.querySelector('.row');
    sc.style.cssText = ''; row.style.gap = '';
    if (score) sc.textContent = score[1] + ' - ' + score[2];
    const teams = [...root.querySelectorAll('.team')];
    if (!teams.every(t => fits(t, 13))) {
      if (score) sc.textContent = score[1] + '-' + score[2];
      sc.style.cssText = 'font-size:28px;padding:4px 7px';
      row.style.gap = '5px';
    }
    teams.forEach(t => { for (let px = 16; px > 9 && !fits(t, px); px--); });
  };
  requestAnimationFrame(fitNames);
  window.addEventListener('resize', () => host.isConnected && fitNames());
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
  .replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/ß/g, 'ss').replace(/ł/g, 'l')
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

// ---------- Scoreboard ▾: line-ups and match stats (2.26) ----------
// ESPN's match summary (the same free feed as the scores, CORS *): both line-ups with the formation, each player's goals,
// cards and subs, and the team stats. The game is looked for in Celtic's competitions on ESPN even when the score
// itself came from the BBC (the BBC feed has no line-ups). Open / tab kept in localStorage kdsScoreMore {open, tab}
const scoreMore = { game: null, sum: null, at: 0, look: 0, busy: false };
// an assist: a little football boot (drawn: the boot emoji is blue on Android)
const bootSvg = '<svg class="boot" viewBox="0 0 20 14" width="15" height="11" aria-label="assist"><path fill="#e6efe9" ' +
  'd="M3 1h5l1 4c2 1 5 1.6 8 2.2 1.6.3 2.5 1.5 2.5 2.8v.8H1.2C.6 10.8.3 10 .6 9.2L3 1z"/><path fill="#3fd46b" ' +
  'd="M8.4 3.2l1.2 1.6M6.9 3.6l1.3 1.7"/><path stroke="#0b0f0c" stroke-width=".9" d="M5 6.5l6.5 1.4"/>' +
  '<g fill="#e6efe9"><rect x="2" y="11" width="1.8" height="2.2" rx=".5"/><rect x="6" y="11" width="1.8" height="2.2" rx=".5"/>' +
  '<rect x="11" y="11" width="1.8" height="2.2" rx=".5"/><rect x="15.5" y="11" width="1.8" height="2.2" rx=".5"/></g></svg>';
const moreState = () => Object.assign({ open: false, tab: 'stats' }, load('kdsScoreMore', {}));
const moreEsc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function moreParse(d, g) {
  const side = id => {
    const r = (d.rosters || []).find(t => String((t.team || {}).id) === String(id)) || {};
    const b = ((d.boxscore || {}).teams || []).find(t => String((t.team || {}).id) === String(id)) || {};
    const stat = {};
    (b.statistics || []).forEach(s => { stat[s.name] = s.displayValue; });
    const team = r.team || b.team || {};
    return {
      name: team.shortDisplayName || team.displayName || '', formation: r.formation || '', stat,
      players: (r.roster || []).map(p => ({
        n: p.jersey || '', name: (p.athlete || {}).displayName || '', start: !!p.starter,
        pos: (p.position || {}).abbreviation || '', place: +p.formationPlace || 0, on: !!p.subbedIn,
        // a scoring play is a goal (didScore) or an assist (didAssist)
        plays: (p.plays || []).map(x => ({ min: (x.clock || {}).displayValue || '', goal: !!x.scoringPlay && !x.didAssist,
          assist: !!x.scoringPlay && !!x.didAssist && !x.didScore,
          og: !!x.ownGoal, pen: !!x.penaltyKick, y: !!x.yellowCard, r: !!x.redCard, sub: !!x.substitution }))
      }))
    };
  };
  const st = ((((d.header || {}).competitions || [])[0] || {}).status || {}).type || {};
  const info = d.gameInfo || {}, venue = info.venue || {};
  return {
    state: st.state || '', home: side(g.ids[0]), away: side(g.ids[1]),
    venue: [venue.fullName, (venue.address || {}).city].filter(Boolean).join(', '),
    crowd: info.attendance ? Number(info.attendance).toLocaleString('en-GB') : ''
  };
}
// the panel under the scoreboard (redrawn whenever the scoreboard is)
function moreDraw(root) {
  const box = root && root.querySelector('.more');
  const sum = scoreMore.sum;
  if (!box) return;
  box.textContent = '';
  if (!sum) return;
  const hasStats = Object.keys(sum.home.stat).length > 0 && sum.state !== 'pre';
  const hasLineups = sum.home.players.length > 0 || sum.away.players.length > 0;
  // (2.28) the competition's table, when it has one (league or European league phase)
  const hasTable = !!(scoreMore.table && scoreMore.table.groups.length);
  const tabs = [hasStats && 'stats', hasLineups && 'lineups', hasTable && 'table'].filter(Boolean);
  if (!tabs.length) return;
  const st = moreState();
  const tab = tabs.includes(st.tab) ? st.tab : tabs[0];
  const tabNames = { stats: 'Stats', lineups: 'Line-ups', table: 'Table' };
  // Celtic's side gets the green bar, the other the grey (home green if neither is Celtic)
  const greenAway = /celtic/i.test(sum.away.name) && !/celtic/i.test(sum.home.name);
  const num = v => { const n = parseFloat(v); return isNaN(n) ? null : n; };
  const statRows = () => {
    const s = [sum.home.stat, sum.away.stat];
    const pct = (a, t) => num(a) != null && num(t) ? Math.round(num(a) / num(t) * 100) : null;
    const rows = [
      ['Possession', s.map(x => num(x.possessionPct) != null ? Math.round(num(x.possessionPct)) : null), '%'],
      ['Shots', s.map(x => num(x.totalShots))],
      ['On target', s.map(x => num(x.shotsOnTarget))],
      ['Corners', s.map(x => num(x.wonCorners))],
      ['Saves', s.map(x => num(x.saves))],
      ['Passes', s.map(x => num(x.totalPasses))],
      ['Pass accuracy', s.map(x => pct(x.accuratePasses, x.totalPasses)), '%'],
      ['Fouls', s.map(x => num(x.foulsCommitted))],
      ['Yellow cards', s.map(x => num(x.yellowCards))],
      ['Red cards', s.map(x => num(x.redCards))],
      ['Offsides', s.map(x => num(x.offsides))]
    ].filter(([, v]) => v[0] != null || v[1] != null);
    return rows.map(([label, [h, a], unit]) => {
      h = h || 0; a = a || 0;
      const hw = h + a ? h / (h + a) * 100 : 50;
      const bold = i => (i ? a > h : h > a) ? ' class="hi"' : '';
      return `<div class="srow"><span${bold(0)}>${h}${unit || ''}</span><span class="lab">${label}</span>` +
        `<span${bold(1)}>${a}${unit || ''}</span></div><div class="sbar"><i class="${greenAway ? 'g2' : 'g1'}" style="width:${hw}%"></i>` +
        `<i class="${greenAway ? 'g1' : 'g2'}" style="width:${100 - hw}%"></i></div>`;
    }).join('');
  };
  // goalkeeper first, then defence, midfield, attack
  const line = pos => /^G/.test(pos) ? 0 : /B$|^CD|^CB|^SW/.test(pos) ? 1 : /^F|^CF|^ST/.test(pos) ? 4 : /^AM|^LW$|^RW$/.test(pos) ? 3 : 2;
  const marks = p => p.plays.map(x => {
    if (x.goal) return `<span class="mk">⚽${moreEsc(x.min)}${x.pen ? ' pen' : ''}${x.og ? ' og' : ''}</span>`;
    if (x.assist) return `<span class="mk" title="Assist">${bootSvg}${moreEsc(x.min)}</span>`;
    if (x.r) return `<span class="mk">🟥${moreEsc(x.min)}</span>`;
    if (x.y) return `<span class="mk">🟨${moreEsc(x.min)}</span>`;
    if (x.sub) return p.start ? `<span class="mk off">▼${moreEsc(x.min)}</span>` : `<span class="mk on">▲${moreEsc(x.min)}</span>`;
    return '';
  }).join('');
  const person = p => `<div class="pl${!p.start && !p.on ? ' bench' : ''}"><span class="no">${moreEsc(p.n)}</span>` +
    `<span class="nm">${moreEsc(swapText(p.name))}${marks(p)}</span></div>`;
  // (2.27) one grid for both teams, a row each for the names, the XIs and the subs, so both Subs headings sit level
  const lineups = () => {
    const parts = [sum.home, sum.away].map(t => ({
      head: `<div class="th">${moreEsc(swapText(t.name))}${t.formation ? ' <span>' + moreEsc(t.formation) + '</span>' : ''}</div>`,
      xi: t.players.filter(p => p.start).sort((a, b) => line(a.pos) - line(b.pos) || a.place - b.place),
      subs: t.players.filter(p => !p.start).sort((a, b) => (b.on - a.on))
    }));
    const anySubs = parts.some(x => x.subs.length);
    return parts.map(x => x.head).join('') +
      parts.map(x => `<div>${x.xi.map(person).join('')}</div>`).join('') +
      (anySubs ? parts.map(x => `<div>${x.subs.length ? '<div class="subs">Subs</div>' + x.subs.map(person).join('') : ''}</div>`).join('') : '');
  };
  const label = hasLineups && hasStats ? 'Line-ups &amp; stats' : hasLineups ? 'Line-ups' : hasStats ? 'Stats' : 'Table';
  box.innerHTML = `<button class="mtog">${st.open ? '▴' : '▾'} ${label}</button>` +
    (st.open ? `<div class="mbody">` +
      (tabs.length > 1 ? `<div class="mtabs">` + tabs.map(t => `<button data-t="${t}"${tab === t ? ' class="on"' : ''}>${tabNames[t]}</button>`).join('') +
        `</div>` : '') +
      (tab === 'stats' ? `<div class="stats">${statRows()}</div>` : tab === 'lineups' ? `<div class="lineups">${lineups()}</div>` :
        `<div class="mtable"></div>`) +
      (tab !== 'table' && (sum.venue || sum.crowd) ? `<div class="mfoot">${moreEsc(sum.venue)}${sum.venue && sum.crowd ? ' · ' : ''}${sum.crowd ? 'Crowd ' + sum.crowd : ''}</div>` : '') +
      `</div>` : '');
  const spot = box.querySelector('.mtable');
  if (spot) spot.append(tableEl(scoreMore.table, scoreMore.game ? scoreMore.game.ids : [], true));
  box.querySelector('.mtog').addEventListener('click', () => {
    save('kdsScoreMore', Object.assign(moreState(), { open: !st.open }));
    moreDraw(root);
    // opened during a game with an old copy: ask again
    if (!st.open && scoreMore.sum.state === 'in' && Date.now() - scoreMore.at > 50e3 && scoreMore.pull) scoreMore.pull();
  });
  box.querySelectorAll('.mtabs button').forEach(b => b.addEventListener('click', () => {
    save('kdsScoreMore', Object.assign(moreState(), { tab: b.dataset.t }));
    moreDraw(root);
  }));
}
const moreCss = `
      .more { padding:0 10px 10px; text-align:left; }
      .more:empty { display:none; }
      .mtog { display:block; margin:0 auto; background:none; border:1px solid #2f5a3c; border-radius:14px; color:#cfe8d8;
        -webkit-text-fill-color:#cfe8d8; font:bold 12px sans-serif; padding:5px 14px; cursor:pointer; }
      .mbody { margin-top:10px; }
      .mtabs { display:flex; justify-content:center; gap:6px; margin-bottom:10px; }
      .mtabs button { background:#16211a; border:1px solid #2f5a3c; border-radius:12px; color:#cfe8d8; -webkit-text-fill-color:#cfe8d8;
        font:12px sans-serif; padding:4px 14px; cursor:pointer; }
      .mtabs button.on { background:#018749; border-color:#018749; color:#fff; -webkit-text-fill-color:#fff; font-weight:bold; }
      .srow { display:flex; justify-content:space-between; align-items:baseline; font-size:13px; color:#e6efe9; margin-top:7px; }
      .srow .lab { font-size:11px; color:#9fb8a7; -webkit-text-fill-color:#9fb8a7; }
      .srow .hi { font-weight:bold; color:#ffd966; -webkit-text-fill-color:#ffd966; }
      .sbar { display:flex; gap:3px; height:5px; margin-top:3px; }
      .sbar i { display:block; height:100%; border-radius:3px; min-width:2px; }
      .sbar .g1 { background:#3fd46b; } .sbar .g2 { background:#8a918c; }
      .lineups { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); column-gap:12px; align-items:start; }
      .th { font-size:12px; font-weight:bold; color:#fff; text-transform:uppercase; border-bottom:1px solid #2f5a3c;
        padding-bottom:3px; margin-bottom:4px; overflow-wrap:anywhere; }
      .th span { font-weight:normal; color:#9fb8a7; -webkit-text-fill-color:#9fb8a7; }
      .pl { display:flex; gap:5px; font-size:12px; line-height:1.35; color:#e6efe9; padding:2px 0; }
      .pl .no { flex:0 0 18px; text-align:right; color:#9fb8a7; -webkit-text-fill-color:#9fb8a7; }
      .pl .nm { min-width:0; overflow-wrap:anywhere; }
      .pl.bench { opacity:.55; }
      .mk { white-space:nowrap; font-size:11px; margin-left:5px; color:#cfe8d8; -webkit-text-fill-color:#cfe8d8; }
      .mk .boot { vertical-align:-1px; margin-right:2px; }
      .mk.off { color:#ff8a80; -webkit-text-fill-color:#ff8a80; }
      .mk.on { color:#7ee29b; -webkit-text-fill-color:#7ee29b; }
      .subs { font-size:11px; font-weight:bold; color:#9fb8a7; -webkit-text-fill-color:#9fb8a7; margin:8px 0 2px; text-transform:uppercase; }
      .mtable { overflow-x:auto; }
      .mfoot { margin-top:10px; font-size:11px; text-align:center; color:#9fb8a7; -webkit-text-fill-color:#9fb8a7; }`;
// find the game on ESPN and fetch its summary; during a game, again every minute while the panel is open
function moreStart(home, away, days, live) {
  if (scoreMore.started) return;
  scoreMore.started = true;
  const find = async () => {
    const ds = days || [ymdOf(new Date()), ymdOf(new Date(Date.now() - 864e5))];
    const tries = celticLeagues.flatMap(league => ds.map(ymd => [league, ymd]));
    const lists = await Promise.all(tries.map(([league, ymd]) => espnDay(league, ymd).catch(() => [])));
    for (let i = 0; i < tries.length; i++) {
      const f = espnFindGame(lists[i], home, away, 0);
      if (f) return { league: tries[i][0], id: f.ev.id, ids: [f.ev.teams[f.h].id, f.ev.teams[f.a].id] };
    }
    return null;
  };
  let timer;
  const pull = scoreMore.pull = async () => {
    if (scoreMore.busy) return;
    scoreMore.busy = true;
    try {
      if (!scoreMore.game) {
        if (Date.now() - scoreMore.look < 5 * 6e4) return;
        scoreMore.look = Date.now();
        scoreMore.game = await find();
        if (!scoreMore.game) return;
        // (2.28) its competition's table, for the Table tab
        if (tableComps.some(c => c[0] === scoreMore.game.league)) tableGet(scoreMore.game.league).then(t => {
          scoreMore.table = t;
          const host = document.querySelector('kds-score');
          if (host && scoreMore.sum) moreDraw(host.shadowRoot);
        });
      }
      const g = scoreMore.game;
      const d = await fetch(espnBase + g.league + '/summary?event=' + g.id).then(r => r.ok ? r.json() : null).catch(() => null);
      if (!d) return;
      scoreMore.sum = moreParse(d, g);
      scoreMore.at = Date.now();
      const host = document.querySelector('kds-score');
      if (host) moreDraw(host.shadowRoot);
      if (scoreMore.sum.state === 'post') clearInterval(timer);
    } finally {
      scoreMore.busy = false;
    }
  };
  pull();
  if (live) timer = setInterval(() => {
    if (document.hidden) return;
    // the line-ups are there once found; while a game is on they're asked for again only with the panel open
    if (scoreMore.sum && !moreState().open && scoreMore.sum.state !== 'pre') return;
    pull();
  }, 60e3);
}

// ---------- League tables (2.28) ----------
// ESPN's standings (apis/v2, CORS *, ~4-7KB gzipped): the Premiership and the European league phases. ☰ "📊 Table" shows them
// on a board like the scoreboard; the scoreboard's ▾ gets a Table tab for the game's competition. Kept 10 minutes in
// sessionStorage kdsTables. Notes' own colours aren't used (some are blue): zones get green / amber / red / grey edges.
const tableBase = 'https://site.api.espn.com/apis/v2/sports/soccer/';
const tableComps = [['sco.1', 'Premiership'], ['uefa.champions', 'Champions League'], ['uefa.europa', 'Europa League'],
  ['uefa.europa.conf', 'Conference League']];
const tableWait = {};
function tableGet(league) {
  const kept = JSON.parse(sessionStorage.getItem('kdsTables') || '{}')[league];
  if (kept && Date.now() - kept.at < 10 * 6e4) return Promise.resolve(kept);
  if (tableWait[league]) return tableWait[league];
  return (tableWait[league] = fetch(tableBase + league + '/standings').then(r => r.ok ? r.json() : null).then(d => {
    delete tableWait[league];
    if (!d) return kept || null;
    const t = {
      at: Date.now(), league, name: d.name || '',
      season: ((d.children || [])[0] || {}).standings ? d.children[0].standings.seasonDisplayName || '' : '',
      groups: (d.children || []).map(c => ({
        name: c.name || '',
        rows: ((c.standings || {}).entries || []).map(e => {
          const s = {};
          (e.stats || []).forEach(x => { s[x.name] = x.displayValue; });
          const [w, dr, l] = (s.overall || '').split('-');
          return { rank: +s.rank || 0, id: String((e.team || {}).id || ''), name: (e.team || {}).displayName || '',
            gp: s.gamesPlayed || '0', w: s.wins || w || '0', d: s.ties || dr || '0', l: s.losses || l || '0',
            gd: s.pointDifferential || '0', pts: s.points || '0', note: (e.note || {}).description || '' };
        }).sort((a, b) => a.rank - b.rank)
      })).filter(g => g.rows.length)
    };
    try {
      const all = JSON.parse(sessionStorage.getItem('kdsTables') || '{}');
      all[league] = t;
      sessionStorage.setItem('kdsTables', JSON.stringify(all));
    } catch (e) { /* full: not kept */ }
    return t;
  }).catch(() => { delete tableWait[league]; return kept || null; }));
}
// a note -> zone: ko (straight through / Champions League), po (play-offs, other Europe), rp (relegation play-off), rl, out
const tableZone = note => /round of 16|champions league/i.test(note) ? 'ko' : /play-?offs?.*seeded|knockout|europa|conference|qualif/i.test(note)
  ? (/relegation/i.test(note) ? 'rp' : 'po') : /relegation play/i.test(note) ? 'rp' : /relegat/i.test(note) ? 'rl' : /eliminat/i.test(note) ? 'out' : '';
const tableCss = `
      .tbl { width:100%; border-collapse:collapse; font:12px sans-serif; color:#e6efe9; }
      .tbl th { font-size:10px; font-weight:bold; color:#9fb8a7; -webkit-text-fill-color:#9fb8a7; text-align:center; padding:3px 2px;
        border-bottom:1px solid #2f5a3c; }
      .tbl th.tn { text-align:left; }
      .tbl td { padding:4px 2px; text-align:center; border-bottom:1px solid #18241c; white-space:nowrap; }
      .tbl td.tp { width:20px; color:#9fb8a7; -webkit-text-fill-color:#9fb8a7; border-left:3px solid transparent; }
      .tbl td.tn { text-align:left; white-space:normal; overflow-wrap:anywhere; width:100%; }
      .tbl td.tn .crest, .tbl td.tn .nocrest { display:inline-block; width:16px; height:16px; object-fit:contain; vertical-align:-3px;
        margin-right:5px; }
      .tbl td.pts { font-weight:bold; color:#fff; -webkit-text-fill-color:#fff; }
      .tbl tr.ko td.tp { border-left-color:#3fd46b; } .tbl tr.po td.tp { border-left-color:#e0a526; }
      .tbl tr.rp td.tp { border-left-color:#e88a6a; } .tbl tr.rl td.tp { border-left-color:#d9473b; }
      .tbl tr.out td { opacity:.6; }
      .tbl tr.me td { background:#123a22; } .tbl tr.me td.tn { font-weight:bold; color:#fff; -webkit-text-fill-color:#fff; }
      .tbl tr.foe td { background:#2a2614; }
      .tbl tr.gap td { color:#6f8577; -webkit-text-fill-color:#6f8577; padding:0; line-height:14px; border-bottom:0; }
      .tgrp { font:bold 11px sans-serif; color:#ffd966; -webkit-text-fill-color:#ffd966; letter-spacing:1px; text-transform:uppercase;
        margin:10px 0 4px; }
      .tsum { font-size:12px; color:#cfe8d8; -webkit-text-fill-color:#cfe8d8; margin:4px 0 8px; text-align:center; }
      .tkey { display:flex; flex-wrap:wrap; justify-content:center; gap:4px 12px; margin-top:8px; font-size:10px;
        color:#9fb8a7; -webkit-text-fill-color:#9fb8a7; }
      .tkey i { display:inline-block; width:8px; height:8px; border-radius:2px; margin-right:4px; vertical-align:0; }`;
const celticRow = rows => rows.find(r => teamLike('Celtic', { names: [r.name] }) >= 0.75);
const ordinal = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
// Celtic's place in a few words: "2nd · 2 points behind Rangers, a game in hand"
function tableSummary(t) {
  for (const g of t.groups) {
    const me = celticRow(g.rows);
    if (!me) continue;
    const pts = r => parseInt(r.pts) || 0, gp = r => parseInt(r.gp) || 0;
    const games = n => n === 0 ? '' : n > 0 ? ', ' + (n === 1 ? 'a game' : n + ' games') + ' in hand' : ', played ' + -n + ' more';
    let words;
    if (me.rank === 1 && g.rows[1]) {
      const d = pts(me) - pts(g.rows[1]);
      words = (d ? d + (d === 1 ? ' point' : ' points') + ' clear of ' : 'level on points with ') + swapText(g.rows[1].name) + games(gp(g.rows[1]) - gp(me));
    } else if (me.rank > 1) {
      const top = g.rows[0], d = pts(top) - pts(me);
      words = (d ? d + (d === 1 ? ' point' : ' points') + ' behind ' : 'level on points with ') + swapText(top.name) + games(gp(top) - gp(me));
    }
    if (/^uefa/.test(t.league)) words = me.note || words;
    return 'Celtic ' + ordinal(me.rank) + ' · ' + me.pts + ' pts' + (words ? ' · ' + words : '');
  }
  return '';
}
// the table as an element; focus = ESPN team ids to highlight (the scoreboard's two teams); trim = only rows near them
function tableEl(t, focus, trim) {
  const box = document.createElement('div');
  const sum = tableSummary(t);
  if (sum) { const s = document.createElement('div'); s.className = 'tsum'; s.textContent = sum; box.append(s); }
  const zonesSeen = {};
  t.groups.forEach(g => {
    if (t.groups.length > 1) { const h = document.createElement('div'); h.className = 'tgrp'; h.textContent = g.name; box.append(h); }
    const table = document.createElement('table');
    table.className = 'tbl';
    table.innerHTML = '<tr><th>#</th><th class="tn">Team</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GD</th><th>Pts</th></tr>';
    const me = celticRow(g.rows);
    const marked = r => (focus || []).includes(r.id) || r === me;
    let rows = g.rows;
    if (trim && rows.length > 14) {
      const keep = new Set();
      rows.forEach((r, i) => { if (marked(r)) for (let k = i - 2; k <= i + 2; k++) keep.add(k); });
      [0, 1, 2].forEach(k => keep.add(k));
      rows = rows.map((r, i) => keep.has(i) ? r : null).filter((r, i, a) => r || a[i - 1]);
    }
    rows.forEach(r => {
      const tr = document.createElement('tr');
      if (!r) { tr.className = 'gap'; tr.innerHTML = '<td colspan="8">⋮</td>'; table.append(tr); return; }
      const zone = tableZone(r.note);
      if (zone) zonesSeen[zone] = r.note.replace(/ - (un)?seeded$/i, '');
      tr.className = [zone, r === me ? 'me' : (focus || []).includes(r.id) ? 'foe' : ''].filter(Boolean).join(' ');
      if (r.note) tr.title = r.note;
      tr.innerHTML = `<td class="tp">${r.rank}</td><td class="tn"></td><td>${moreEsc(r.gp)}</td><td>${moreEsc(r.w)}</td>` +
        `<td>${moreEsc(r.d)}</td><td>${moreEsc(r.l)}</td><td>${moreEsc(r.gd)}</td><td class="pts">${moreEsc(r.pts)}</td>`;
      const name = tr.querySelector('.tn');
      const crest = cfg.crests ? crestImg(r.name, t.league) : [];
      if (crest.length) name.append(crest[0]);
      else { const gap = document.createElement('span'); gap.className = 'nocrest'; name.append(gap); }
      name.append(swapText(r.name));
      table.append(tr);
    });
    box.append(table);
  });
  const key = Object.entries({ ko: '#3fd46b', po: '#e0a526', rp: '#e88a6a', rl: '#d9473b' }).filter(([z]) => zonesSeen[z]);
  if (key.length) {
    const k = document.createElement('div');
    k.className = 'tkey';
    k.innerHTML = key.map(([z, c]) => `<span><i style="background:${c}"></i>${moreEsc(zonesSeen[z])}</span>`).join('');
    box.append(k);
  }
  return box;
}
// ☰ "📊 Table": Premiership first, chips for the European table Celtic are in (found by asking each)
function openTable() {
  document.querySelectorAll('kds-table').forEach(x => x.remove());
  const host = document.createElement('kds-table');
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `
    <style>
      .back { position:fixed; inset:0; z-index:1000000; overflow:auto; background:#000c; padding:12px; box-sizing:border-box; }
      .board { max-width:560px; margin:0 auto; border:3px solid #018749; border-radius:14px; overflow:hidden; background:#0b0f0c;
        font-family:sans-serif; color:#fff; -webkit-text-fill-color:currentColor; }
      .hoops { height:10px; background:repeating-linear-gradient(90deg, #018749 0 24px, #fff 24px 48px); }
      .head { display:flex; align-items:center; justify-content:space-between; padding:10px 12px 0; }
      .title { font:bold 13px sans-serif; letter-spacing:2px; color:#ffd966; -webkit-text-fill-color:#ffd966; text-transform:uppercase; }
      .x { background:none; border:0; color:#cfe8d8; -webkit-text-fill-color:#cfe8d8; font-size:20px; cursor:pointer; padding:0 4px; }
      .chips { display:flex; flex-wrap:wrap; justify-content:center; gap:6px; padding:10px 10px 0; }
      .chips button { background:#16211a; border:1px solid #2f5a3c; border-radius:12px; color:#cfe8d8; -webkit-text-fill-color:#cfe8d8;
        font:12px sans-serif; padding:4px 12px; cursor:pointer; }
      .chips button.on { background:#018749; border-color:#018749; color:#fff; -webkit-text-fill-color:#fff; font-weight:bold; }
      .body { padding:6px 10px 12px; min-height:80px; }
      .msg { text-align:center; color:#9fb8a7; -webkit-text-fill-color:#9fb8a7; font-size:12px; padding:20px 0; }
      ${tableCss}
    </style>
    <div class="back"><div class="board"><div class="hoops"></div>
      <div class="head"><span class="title">League table</span><button class="x" title="Close">✕</button></div>
      <div class="chips"></div><div class="body"><div class="msg">Loading…</div></div><div class="hoops"></div></div></div>`;
  const q = s => root.querySelector(s);
  q('.x').onclick = () => host.remove();
  q('.back').addEventListener('click', e => { if (e.target === q('.back')) host.remove(); });
  let pick = load('kdsTablePick', 'sco.1');
  const shown = ['sco.1'];
  const chips = () => {
    q('.chips').innerHTML = shown.map(l => `<button data-l="${l}"${l === pick ? ' class="on"' : ''}>` +
      moreEsc(tableComps.find(c => c[0] === l)[1]) + '</button>').join('');
    q('.chips').querySelectorAll('button').forEach(b => b.onclick = () => { pick = b.dataset.l; save('kdsTablePick', pick); chips(); draw(); });
  };
  const draw = async () => {
    const want = pick;
    const t = await tableGet(want);
    if (want !== pick || !host.isConnected) return;
    const body = q('.body');
    body.textContent = '';
    if (!t || !t.groups.length) { body.innerHTML = '<div class="msg">The table couldn\'t be loaded. Try again in a minute.</div>'; return; }
    q('.title').textContent = t.season || t.name || 'League table';
    body.append(tableEl(t, [], false));
  };
  if (!shown.includes(pick)) shown.push(pick);
  chips();
  draw();
  // the European competition Celtic are in gets a chip once found
  tableComps.slice(1).forEach(([l]) => tableGet(l).then(t => {
    if (!t || !host.isConnected || shown.includes(l)) return;
    if (t.groups.some(g => celticRow(g.rows))) { shown.push(l); chips(); }
  }));
  document.body.appendChild(host);
}

// ---------- Live scores ----------
// while a live match thread is open (title not yet FT), its own address is read in the background
// once a minute (not while the tab is hidden); a new title redraws the scoreboard, which flashes
function liveScore() {
  if (cfg.board === 'off' || !threadId) return;
  const heading = findMatchTitle();
  if (!heading) return;
  let last = asMatch(heading.textContent);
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
      // (2.26) the day before too: a post-match thread can be started after midnight
      const days = [ymdOf(day), ymdOf(new Date(+day + 864e5)), ymdOf(new Date(+day - 864e5))];
      moreStart(home, away, days, false);
      const found = await findScore(home, away, 0, days, celticLeagues);
      if (found && found.ev.state === 'post') espnBoard(found, home, away, namesIn(last));
    })();
    return;
  }
  let busy = false, timer;
  moreStart(home, away, null, true);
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
      const raw = tidy(bar ? bar.textContent : '');
      const text = asMatch(raw);
      if (!text || text === last) return;
      last = text;
      // the page's own title follows too
      const link = document.querySelector('h2.topic-title a');
      if (link) link.textContent = swapText(raw);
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
    ${crestCss}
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
    teamsLine.append(...crestTeam(it.home, espnLeague(comp), true), ' v ', ...crestTeam(it.away, espnLeague(comp), true));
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
      g.pickTeams.append(...crestTeam(g.home, g.league, true), ' v ', ...crestTeam(g.away, g.league, true));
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
        line.append(side([...crestTeam(g.home, g.league, true), ' ' + hs], hs, as), make('span', 'vs', ' v '),
          side([as + ' ', ...crestTeam(g.away, g.league, true)], as, hs));
        if (g.pickTeams) {
          g.pickTeams.textContent = '';
          g.pickTeams.append(...crestTeam(g.home, g.league, true), ' ' + hs + ' v ' + as + ' ', ...crestTeam(g.away, g.league, true));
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
    ${crestCss}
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
    ${classic ? '.nh { background:#629d68; color:#fff; letter-spacing:1px; }' : ''}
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
      if (p.home && p.away) who.append(...crestTeam(p.home, p.league), has ? ' ' + p.words[2] + ' v ' + p.words[3] + ' ' : ' v ',
        ...crestTeam(p.away, p.league));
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

// ---------- Games panel for other sports' threads (ESPN) ----------
// threads about a sport get the week's games at the top, from ESPN's public scoreboard (the same feed as
// the football scores): kick-offs in the Settings time zone, live scores with the quarter and clock, results,
// ▾ details per game (scores by quarter, leaders, where it's played). Real team logos (the user's choice, blue and all,
// like the Twitter bird); no team colours
const sportFeeds = [
  { id: 'nfl', name: 'NFL', icon: '🏈', path: 'football/nfl', title: /\bNFL\b/i, part: 'Q', round: 'Week', seeds: 7, byes: 1,
    level: 3, pairsWord: 'Wild card games if it ended today',
    legend: 'x playoff place · y wild card · z division · * division + bye · e eliminated' },
  // the NBA goes a (US) day at a time, standings by conference: 1-6 in the playoffs, 7-10 the play-in
  { id: 'nba', name: 'NBA', icon: '🏀', path: 'basketball/nba', title: /\bNBA\b|basketball/i, part: 'Q', mode: 'day',
    seeds: 6, playIn: 10, pairsWord: 'If it ended today', legend: '1-6 playoffs · 7-10 play-in · e eliminated' },
  // the NHL: three periods, then overtime (and in the regular season a shootout); records W-L-OT and points;
  // playoffs: the top three in each division and two wild cards per conference
  { id: 'nhl', name: 'NHL', icon: '🏒', path: 'hockey/nhl', title: /\bNHL\b|ice hockey/i, part: 'P', periods: 3, mode: 'day',
    level: 3, hockey: true, pairsWord: 'First round if it ended today',
    clinch: { x: 'clinched a playoff place', y: 'clinched the division', z: 'clinched the conference',
      p: "clinched the Presidents' Trophy", e: 'eliminated' },
    legend: "x playoff place · y division · z conference · p Presidents' Trophy · e eliminated" },
  // F1: one Grand Prix weekend at a time (‹ › along ESPN's calendar), drivers' and constructors' championships
  { id: 'f1', name: 'F1', icon: '🏁', path: 'racing/f1', title: /\bF1\b|\bFormula (1|One)\b/i, mode: 'race' },
  // tennis: the men's (ATP) and women's (WTA) feeds together, a day at a time; Grand Slams come in both
  { id: 'tennis', name: 'Tennis', icon: '🎾', path: 'tennis/atp', paths: ['tennis/atp', 'tennis/wta'], title: /\btennis\b|\bATP\b|\bWTA\b/i, mode: 'tennis' }
];
const sportState = {};   // feed id -> { data, week, type, at }
// only threads in the Sport forum (f19, or a forum under it): a thread elsewhere with "NFL" or "F1" in its title is left alone
function inSportForum() {
  const crumbs = [...document.querySelectorAll('.breadcrumbs .crumb[data-forum-id], .crumb[data-forum-id]')].map(c => c.dataset.forumId);
  if (crumbs.length) return crumbs.includes('19');
  const f = document.querySelector('input[name="forum_id"]');
  if (f) return f.value === '19';
  return /\bsport-f19\b|[?&]f=19\b/.test(location.href) || !!document.querySelector('.breadcrumbs a[href*="sport-f19"]');
}
function sportFeed() {
  if (!cfg.sportPanels || !threadId || !inSportForum()) return null;
  const bar = document.querySelector('h2.topic-title');
  const title = tidy((bar || document.querySelector('title') || {}).textContent || '');
  return sportFeeds.find(f => f.title.test(title)) || null;
}
// a day in the shown time zone as YYYYMMDD
function sportYmd(ms) {
  let parts;
  try { parts = new Intl.DateTimeFormat('en-CA', { timeZone: sportZone(), year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(ms); }
  catch (e) { parts = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(ms); }
  const v = k => (parts.find(x => x.type === k) || {}).value;
  return v('year') + v('month') + v('day');
}
const ymdStep = (ymd, n) => new Date(Date.parse(ymd.replace(/(\d{4})(\d\d)(\d\d)/, '$1-$2-$3') + 'T12:00Z') + n * 864e5)
  .toISOString().slice(0, 10).replace(/-/g, '');
async function sportFetch(feed, pick) {
  // day by day (the NBA): ESPN files games by the US day, so one US evening is two days here (Tuesday night there runs
  // into Wednesday morning here). A day here is put together from ESPN's day before, that day and the day after,
  // keeping the games that start on it in the shown time zone.
  // tennis: every tournament on that day from both tours (each reply holds all of a tournament's matches)
  if (feed.mode === 'tennis') {
    const day = pick && pick.date || sportYmd(Date.now());
    const replies = await Promise.all(feed.paths.map(path => sportFetch({ path }, { date: day }).catch(() => null)));
    if (replies.every(r => !r)) throw new Error('ESPN');
    const seen = new Set(), events = [];
    replies.forEach((r, i) => (r && r.events || []).forEach(ev => {
      if (seen.has(ev.id)) return;
      seen.add(ev.id);
      ev.kdsTour = i ? 'WTA' : 'ATP';
      events.push(ev);
    }));
    return { events, kdsDay: day };
  }
  if (feed.mode === 'day') {
    const day = pick && pick.date || sportYmd(Date.now());
    const replies = await Promise.all([-1, 0, 1].map(n => sportFetch({ path: feed.path }, { date: ymdStep(day, n) })
      .catch(e => n ? {} : Promise.reject(e))));
    const seen = new Set();
    const events = [].concat(...replies.map(r => r.events || [])).filter(ev => {
      if (!ev || seen.has(ev.id)) return false;
      seen.add(ev.id);
      return sportYmd(Date.parse(ev.date)) === day;
    });
    return Object.assign({}, replies[1], { events, kdsDay: day });
  }
  let url = 'https://site.api.espn.com/apis/site/v2/sports/' + feed.path + '/scoreboard';
  if (pick && pick.date) url += '?dates=' + pick.date;
  else if (pick) url += '?seasontype=' + pick.type + '&week=' + pick.week;
  const r = await fetch(url, { cache: 'no-store' });
  if (!r.ok) throw new Error('ESPN ' + r.status);
  return r.json();
}
// standings: conferences > divisions > teams, from ESPN's standings feed (level=3 gives the divisions; each team
// also carries its playoff seed in the conference and a clinched / eliminated letter)
async function sportStandFetch(feed) {
  if (feed.mode === 'race') return f1StandFetch(feed);
  if (feed.mode === 'tennis') return tennisRankFetch(feed);
  const r = await fetch('https://site.api.espn.com/apis/v2/sports/' + feed.path + '/standings' + (feed.level ? '?level=' + feed.level : ''), { cache: 'no-store' });
  if (!r.ok) throw new Error('ESPN ' + r.status);
  const json = await r.json();
  const team = e => {
    const S = {};
    (e.stats || []).forEach(x => { S[x.name] = x.displayValue != null ? x.displayValue : x.value; });
    const t = e.team || {}, logos = t.logos || [];
    const pick = dark => (logos.find(l => (l.rel || []).includes('dark') === dark) || logos[0] || {}).href || '';
    return { id: t.id, name: t.shortDisplayName || t.name || '?', abbr: t.abbreviation || '', logo: pick(false),
      logoDark: pick(true), rec: String(S.overall || '').replace(/,.*$/, ''), gp: S.gamesPlayed || '', pts: S.points || '', pct: S.winPercent || '', div: S.divisionRecord || '',
      strk: S.streak || '', diff: S.pointDifferential || '', seed: +S.playoffSeed || 99, clinch: S.clincher || '',
      gb: S.gamesBehind || '', l10: String(S['Last Ten Games'] || '').replace(/,.*$/, '') };
  };
  return (json.children || []).map(c => ({
    name: c.name || '', abbr: c.abbreviation || '',
    // (a conference without divisions under it, as the NBA's comes: one table)
    divs: (c.children && c.children.length ? c.children : [c]).map(d => ({ name: d.name || '', abbr: d.abbreviation || '',
      teams: ((d.standings || {}).entries || []).map(team).sort((a, b) => a.seed - b.seed) }))
  }));
}
// F1 teams' badges (sent by the user, cut to their outline, 48px tall WebP; originals in Kds-Test-Pages f1-logos/)
const f1Logos = {
  "McLaren": "data:image/webp;base64,UklGRpoJAABXRUJQVlA4WAoAAAAQAAAAUgAALwAAQUxQSFIDAAABoChJtmnb6p7Xvs+2bdu2bdu2bdu2bdu2ee0xRj8sr/0BETEBaD6ZEpHZY/xp51xinU023mSDZeaYvCcAEs0nmfD/3lMvuumhF9//6uc/DRrr5uOG/vj+Q6dvNA3AhpGJALpMtuQuFz799UhV+dXZc6DJJAGkyZY76PaPR+r/4WbuESEpItwspO927NoUkgD6zLvLDR+NliQ381CVbopDEhtAEsB4Sx/11J+S5OahGk1jVkHdJAGMt9zJr46UFOahuk339qyHJNB78WNfHi3JLdTEiN/nrYME0qx7PTZUknmosb5xZSSB8de+5kdJ7qFGb1sRCXD2g191yS3U6NDYdSohgd4rXP6TJAs1PfTTnBWQwERbPDxKcg813+KRXqVIYKq9X5dkoVa69kBJEpjhsI+lsFA7Pb6cuhgJzHzcV5K7Wus6ECxAAtMf+43krva6XpuIeSQwxSGfS+5qcfiIVUBkExh/9/cld7XadAKJTBI9N3hBclf5iGiQ6b4ByCCBJe4whSs3ws3MPJQdbuZRn+md6UEAIDDtmYMl1//DzVxFY4wr170m0/cLIwEA0WfHjyULKdxcmYM+f/Hui4/Za8v11ll9uVXXWW/bg85/8NPRUngdrr9WRULmvPdJFuEWkjTqy8cv2Hut+abo1xUle0yx3DFvSl6da9AGSMic9SO5uUvSny9fssvSU/dCNlNhAsBEO3wqr8o1aEMkZO+gsSZp1DuXbj3PAPyfKZEkSpIkMPNT8mpMgzZEQu6iv0ojnj9m2YkAgCmRqJ5dMP2H8ipMv64DIj8td+YRS/UHwESi9oTdFBWYvloeRGmSaCQ5zyBFKdM7C4IoTCYSTSWm/kpeIlyPzQSivcR035Vx6eqJQbRqoWGKQqYxR/cC0eaEbRUqavplS4JoM9nlelmBcL2xBEi0C7P8LM9z6capQbScOEiuXNOwQ3qDaDk5xcd54fpodYBoHQ6TK9OkW2cEibYTs/8UGWH6+6A+IFpPdr9WLkkuvbIsQLQ/YbNxHpJM486bDCTaT8z4hVzy0BebdgHRAYk+t8kkk26ZFSQ6w/4yeeiHXXqB6IjE9N+HmXT3vADRGRMWl6Sf9uwDEh2SGO9uG3rzPADRSSfdYPleINFEVlA4ICIGAACQHwCdASpTADAAPlEejESjoaEY6m4AOAUEtgBlsvYtjz5+bfkR0FO0ndHJr+fXAA9gHiMdJD+I+gD9Nv9f/ivf/9AHoAf3v/SdYB6AHlj+xh+2P/O/z3tB5o7/QOz3/CdEr409qs4n9tvxfCD7pP3nyI/2DJWfhf+H/Lj+384Hcb/4z8suYG7j9gD+Pf0n/D/lV/Vfia/uvKJ+Sf2f/UfmB9An8U/k/+C/uH7s/4D//+HH9pPYV/UlturEqPXpIW/i9d4Q7/mSDO9qa1SB/ovrVoiWV7z/ECEehGFZls3yGPKbHgw2R66wv/trEaI2P7KeNAoAb1irDSx8crZW0vpX++e5OAAA/v+Thc/L9drqrF3Fr9AeBZ6SOD6qkdAZ7Mg3MNNuojvxz+Am0d6hpifQBz+sgtxGtFTfH/SxXh9rpdsnLB3sOV2gExN5DI8yJcpngbMr97KZokX37+iS6/dBN7R/U8tJ0pYyxfkv1bYytFuuRks2Vha9UGA0nzU9m9frh5lehDlxQ8siIvZ6aQv6S51aXoQpth8KB2u7A6+Qk3pL1KKB/aoq9nievNUq2222zBJi7S23sIvm5f8p70705SP4UursixMvWtffw5vtd9ZnYhtFlGRkJvsK7qWb7Oo4Mxpk35/5FH9wS62l2vJf5D749xEpyOInXLpnI69Xk2fQyO9ipK/AGyyFW3SD5Bu8iFQ4AL8i0v9t9PfZ2vDfx8wycS0x86dO/9e/3NPFOkW2L9rVzeHrUomw6Ga06b0gBXkQLflQ9XmB24ag/PuJlUqhQD067caKs/ZTeZNomLsLjIlBRLdGYtik1CpM0+1/dU9/nsU7s7wEiWx1WunGMeXYhya3QLbsyAz/3jiq8iN0KjJLmMijHOJ/9LkwSOfrBhErn+o2Udl1Nt54Ep7sRdv4+4APiZA7D2G/dsMrmCLkvvz3+JmWzCYCxuKHZr0At/k2eVo7vDcIgF+Y2h/ij3V3TwJS/RQgZVZ/60N+oZP+NKmd2gnBVUBAWF4fJKFtDePbFGG4UceDj96NnspNZO6jDY1qz+nVgmkl6dNuWZG//vLEXt6H1ykA+MVWl+YutHeoo3FCL3KFhGv/RNfPd6WiKDrH0/5rTctd0+GVOrtfRgeYNQn31BCufvKXPHeHIjfucLCVvf1vkUvbBPzU/NUwDLNt9dqzN0mOh90C1+iQSZO1sCAtVU/pnBp+iNuJVzfcMOLnEWy27yyRDlI8M/1fhUU/+VKx7GMVUbGgzeaxy6GxadcOMPOyayd2JBDXhn8J2poqSzBwjcT7qjTI1jMxKfkTXphqFgTFeTDBRg6AMN3AlFFwzy87ENZ9uvvitftd9q2QjeWu2nBTgWS/7CoDdiFLi6zD3MiprQsYZzNxJBF1VqaGla+z75yHku0xQx1N8yvy2m5RuV1lPx54ijJ/pKF5PTYXWWqDDydLnSAa3Br5Lg1jPYCi65jzukvbTKNbfxdubGkbdOdFY9EN1HaTFjO6ZXywPP5+XXcFHMetzWGPcUgQB1OCXzDQZjlqMwDhZv9Iz9+0JC6RxsMqtVXeoCv8zkxEdLzFoUIIdx51EGN6zkeA8+Qs71qEynqxYok8/fBfof18C6a0JrScbw5fS7zhuMypCs+cZfLMt788bjjXk/QSbtXlR+ENqUPPeP/qQN3qliw2YT6trAAtkJ8nCcd7KH/iOneLFiDJ/Hpy23/+Y8fm7N1pAHwxiXCBMDj/1nuYFVFgJ8xqx7IXrez3Y+4+SHAubRRxVQ5B5Z4P/4iOCmGn4SZ9U6R9U6EXY3fhV65UWXOyW1sPgD87kU6FAo1u26KVCctpz/N15pdcxmAJh4QTI7JT01d3stb4H9azfRvCBGj3BQD4JSRFR3aFk1NBT+MaU58Swn6kBNs0v2A5rCkEjMn9l0rZOvlb/LAnbv+xOXlpiuWzsOUIkXB6511zuUjPBAzSZkifWC+dSBT/nHgpjxO7hHjeNUTwKJf3KxfM15ZakUR57bjdXEIOj3b6p4HvUjbwnTVw6zo7Lks7XX4T93/r8v/+2wf/tn///ti3//Br/d/wwmwj3vqZ/XnT/g1/S583IClwAAAA",
  "Mercedes": "data:image/webp;base64,UklGRooKAABXRUJQVlA4WAoAAAAQAAAALwAALwAAQUxQSIsEAAAB8HZrt2nbtm3rf1NqxugNY0zbtm3btm0M27Zt27Zt23ZDSun5UEqpvUbEBKh3c0njr/vcz/6y0kp/+emnXzMmyU19N5eW+/JGp981R+uzd5623menJbc+ufTKVa+itaqKZl22/Csk74eZnrvK7UBERgJkZARw2/9nZLZUJn3xUoisSHrMrEw491OSLYVpeJVniawA5q65KCEuvG4eiMrg6f8NyHoyTe0KScLi6f/5yNQPqKqvznx0hXOKSgK2HZP1YJo6mCiCOuSzY5L+QyR/kDTx1WMhqGTnMVmH2cjuBCTXfmdA8kHbhgjWt0GXhn96M0EF2wyatblWIyA56GWSm8mPauwnM3PpNceQVPBveYvri3NZJFuNasAk05LLyODsUZlkA1pmZ4Kqpz4ml2T2nMtJgm2H5FLjFfdSya0vaEiukd0JgnOnzSTTqgTJ4eNyNV0fmKeKJ94ib8g1fRJJ8G+5XK+6tzK55ZVydXyHoqjPdcj1hrsqs259scy1GknWz+Tq+jcByW+65PojSfJvuWavrQxOGHXrYatGsHYPZpPnEFEXTUpfrqrKb8jVbrIj2/aSdcj1Y6pY/Li0KZFcOmXWwzKXko0zhmUdZstdRwZrauJsMlhbrh5efg8FyU3P7UGmLYjgpOE33keSn+/F7QNzjeKxt5h3ub5JJbe/4gsLJPe8XNY1oK9TNOqTGujl9Y+QPP2x31HBBRM9uIZ2IgGSTUzeYZq5ioQf/r9xjHW5nr8XRWvVDrPyrqFTieLvyzf2k6lppvdcQNFZnPZmubXpyMbyLfu2ufTD+wh6DG7/uuR9ONpkkmt0rSDoOZhbflDeGDq18Y8/Ns4bl5nrpQdDspQJez9fLtP0FST8+MuLJHe/VAOmj15JFs0KKqpBJRe+Vzag1z1M8uwn3nQ/SXzapd88QtDMoDWSZnD/j2X+NSq545WT55HBapraDBKoKHj0wO/+8MinoKKAINaZ0CZEcOqItiKSc951LFWQAVyz1ttNGnjv+tcDkZBw8LsuJ4P1pG9Sxdz9ZFUUPHH4D58jyV3S83923DOQUZXcO0+Rn5Wec2MlkBXAteu+2yV3k8xdGvrQpjcDUQlkXbZErnUJKODJI378PElu6jSX9OJfnzgPFCTLy11vfKiS4ob13jsguZt6Njdp+BNb3U6Rdfcr5DKtS5AcKpmb+mhuGj6BJFhJJpm98HqSZAM3V19dI9uSJJc/x0yS61uLWVWsNaiBfgxoZCuKyrkvytV0bUBQxW7Plbn1Zm568f4kBKvJ1Wo2cRCLVHLR5yW5mzXM3CV97UoSFtlzxKxNpuecSBTB/B4fGpBk7u6SNPTRfYKggkOmZOo2PecgKkl4+sjfvHWJWqfe9qfj5iBJ2GtKpl5dExsnURXAYxcfuOWaa2190CWPAVEVLKw1IlPvJv3gBoisSHrMqAy46huSaWnN9LJNH4GKzOjMjIL71nuhzNRHl96+yS00q5XmDeu9QXL110x60Q93uuSRpDUfunjbbz1fMlPf3SXNvus7f1955ZVX/vu33jEjyV29AwBWUDgg2AUAAPAcAJ0BKjAAMAA+QRaKRCKhIRxmACgEBLSACeifpPgP3b/CfsB+6HtN/sHQBZkPrR9n/LX0g7weAF+Lfx3+47wTU/0AvTj5x/avy68oP+A9APoB/gPxA9y7+v/mp7s/0T/GeIN8g/rn8d+zP7AP5L/JP8z/ev2F/yX0ifrX+W/tv7N/6X2I/kP9G/x/9Z/uP/T/sv2B/xf+Tf3z+0f4j/g/2//8/9D7kvV9+s3sVfp+6XuutdXzeemf2fcJ4vz3ZUxi7vvFol6oB8cB8RArTLbX/LZR35l3pLVd8DDs9DADgH5GAADAxWxab8XbjwxgAAD+//uomAVFcG+D9rZuakeTV+y3ScNWOJ1LT9h7BnfzfJu0qsfceE9kzV/Mr4CrAG8/nk3wrvAFtL/Nq6V+JkjY38weH5OyG+Pj5CFwShwv83dBdLe1XWDQvsrYOO1SUV6M6PxrKmexTc4G+2BcFUfJa1eaLF34aL35w0oaOhyO/V7n84TfS3Q2WdP7PtVySSv7ff3hQxahVr46nsmCBqQ3KlYd+JX3femPZHT3ZME9//5jaYAmBfDdfsMozBUuviy42PUfhkuV8pVmgatF1F5h6X6mG9zVV6w51JIqJ9BrY7AWkdhUsD4LCLIMzbsoDVr10IMoOdCchQb5gdWFXQRpkADfVACZacLHxWnjrVKLitplG02tp44zA573CPBTdXcrI+WJ5oWch8RglWeL2wEIPLF66a8Po6Hy1sJXSprp9NG5gtKeq5lRGvNDLX7KkGMTGamhdnZV8bpmxoS1PCNg+3bMYGZxW+ulbpS/8KACOnw5BhZbAmD94sqg72tc2t8f7KQoSsie70LDeg2n+v5QseCTdVCDfo2Am+LGOdVGeIMC/fSTWa9vSa39F+sDW/aVlyRx+872lD3XMx/OJynabgV0X+ZOaSRWRJJ1JYkrkgyD2quU9vc7OtIppq7Z5mrtTTdZZehTAh5sPTV/07z/O0LQsd3k0j6SfUFVfwTeW/DWXYyIV2qMURaWbYVJHNDmf6vYAOVmc7oAO1BVpHPuFOXNy89joy+MivxZy6wGlt8W8Mifj145qb2283z3h1Hl9LzATMXi+B4e11qzk7POUKTgPqAmYZ2xSklLGkie0AvYnFmMypJcabHVNGCBMElaPF53LkRdgbgKyu/Xz8j8CTMXxAeXxPrkMNM2GPq3pkFzHRPHQDi3TwV7ABIpdVFE093htIucieDXSbD2UZGmmzAPmkqVuuof/owf/bjhw0AzLPvS975Xg7PfOtDna5GhbGmVBtyQTcWE5yve6nwiPsE/QcYoLvFV3opQsezS2wJA3rymMU0CE3NiQUVz8L3TFoYWiXodAT5ZKh2Wg0VbdPl79cxUnd483tPBu7oEYQ3zZ4Dc0F1379njOCde7ziwyDxRM0dlVCe73y0E96rxNULGTxDnRJcMrjFyPOgZWoQoRyqi2uA2lbjlX2b0LCEbUIBh7vBjdSVBTkvXRgRHrtVJyRzv6GbdJMjndRKFUCVHFKYLxsAfF7rZ1wS8Drz4YI19EY9srKsyGdB4jxcGFNnNrxlX67OjnV4v2iyhJKIzFSPS5Sodd89Ff+hs+SnEZUtnu3Q3YcstXr+jihx1QRAijRQc2pAK9g8bjw1TRUzYCthXXCer740RfeHoT+3Qqmcqr4TweH12Sp60FtEBomu7cmbQC8MW1JYwkJwrFCFo3+dVj6GVykABZ77EX763+QRqcoGwG7WMggFTY9oMZIeBGJ0zx3F+ODEf+biR7yuMO7yQ6nFpWEgjfTu/0xK+kdZ5E7nWtrkX6gaKbhlMGz8Jtt+qE5O6dXvO3Nty4zMXxn2+4Bi+2R2w1cToXjQqS/IbrjSY8IS/MVfMj6ftLbvigvKeKP3sOFLOWstk1bSSrvIXPppvfwlQ23rf9MFSdEp8H1V8ixpjzrvptoFu+HczpsbPikGFM67rIvfk8dJYXXMfih6OXWwbo3H+l0nrtnEQAAAA",
  "Red Bull": "data:image/webp;base64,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",
  "Ferrari": "data:image/webp;base64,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",
  "Aston Martin": "data:image/webp;base64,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",
  "Racing Bulls": "data:image/webp;base64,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",
  "Alpine": "data:image/webp;base64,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",
  "Haas": "data:image/webp;base64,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",
  "Audi": "data:image/webp;base64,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",
  "Cadillac": "data:image/webp;base64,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",
  "Williams": "data:image/webp;base64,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"
  };
// each badge's width / height, so they can all be drawn with about the same area (a wide one isn't bigger than a tall one)
const f1LogoRatio = {"McLaren": 1.73, "Mercedes": 1.0, "Red Bull": 2.46, "Ferrari": 0.75, "Aston Martin": 3.69, "Racing Bulls": 1.19, "Alpine": 1.88, "Haas": 1.12, "Audi": 2.82, "Cadillac": 2.34, "Williams": 1.75};
const f1Logo = name => {
  const n = String(name || '').toLowerCase();
  const k = Object.keys(f1Logos).sort((a, b) => b.length - a.length).find(x => n.includes(x.toLowerCase()));
  if (!k) return '';
  // ~13x13px of badge each, at most 15px tall and 24px wide
  const r = f1LogoRatio[k] || 1, area = 170;
  let h = Math.sqrt(area / r), w = h * r;
  if (h > 15) { h = 15; w = h * r; }
  if (w > 24) { w = 24; h = w / r; }
  return { src: f1Logos[k], w: Math.round(w), h: Math.round(h) };
};
// a country flag from ESPN, asked for small from its resizer
const f1Flag = href => {
  const path = href && (href.match(/^https:\/\/a\.espncdn\.com(\/i\/[^?]+\.png)$/) || [])[1];
  return path ? 'https://a.espncdn.com/combiner/i?img=' + path + '&w=40&h=40' : href || '';
};
// F1: drivers' and constructors' tables, each with the points from every round (stats named AUS, CHN ...; ' ' = not run)
async function f1StandFetch(feed) {
  const r = await fetch('https://site.api.espn.com/apis/v2/sports/' + feed.path + '/standings', { cache: 'no-store' });
  if (!r.ok) throw new Error('ESPN ' + r.status);
  const json = await r.json();
  const list = c => ((c && c.standings || {}).entries || []).map(e => {
    const who = e.athlete || e.team || {}, rounds = [];
    let pos = 99, pts = '';
    (e.stats || []).forEach(x => {
      const v = x.displayValue != null ? String(x.displayValue) : '';
      if (x.name === 'rank') pos = +v || 99;
      else if (x.name === 'championshipPts' || x.name === 'points') pts = v;
      else if (x.name !== 'overall' && /^[A-Z]{2,4}$/.test(x.name) && v.trim()) rounds.push([x.name, v]);
    });
    return { id: who.id, name: who.displayName || who.name || '?', pos, pts, rounds,
      flag: (who.flag || {}).href || '', country: (who.flag || {}).alt || '', logo: e.team ? f1Logo(who.displayName || who.name) : '' };
  }).sort((a, b) => a.pos - b.pos);
  const kids = json.children || [];
  return { f1: true, drivers: list(kids.find(c => /driver/i.test(c.name || '')) || kids[0]),
    teams: list(kids.find(c => /constructor|team/i.test(c.name || '')) || kids[1]) };
}
// every tennis match in a reply (for the live count)
function tennisMatches(d) {
  return [].concat(...(d.events || []).map(ev => [].concat(...(ev.groupings || []).map(g => (g.competitions || [])
    .map(c => ({ state: ((c.status || {}).type || {}).state || 'pre' }))))));
}
// tennis rankings: men's and women's, from each tour's rankings feed
async function tennisRankFetch(feed) {
  const one = async path => {
    const r = await fetch('https://site.api.espn.com/apis/site/v2/sports/' + path + '/rankings', { cache: 'no-store' });
    if (!r.ok) throw new Error('ESPN ' + r.status);
    const rk = ((await r.json()).rankings || [])[0] || {};
    return { update: rk.update, list: (rk.ranks || []).slice(0, 100).map(x => ({ pos: x.current, prev: x.previous,
      pts: x.points != null ? Math.round(x.points).toLocaleString('en-GB') : '', trend: x.trend || '',
      name: (x.athlete || {}).displayName || '?', flag: typeof (x.athlete || {}).flag === 'string' ? x.athlete.flag : ((x.athlete || {}).flag || {}).href || '',
      country: (x.athlete || {}).flagAltText || (x.athlete || {}).citizenshipCountry || '' })) };
  };
  const [atp, wta] = await Promise.all(feed.paths.map(p => one(p).catch(() => null)));
  if (!atp && !wta) throw new Error('ESPN');
  return { tennis: true, ATP: atp, WTA: wta };
}
async function sportStandings(feed, force) {
  const st = sportState[feed.id] = sportState[feed.id] || {};
  if (st.standBusy || (!force && st.stand && Date.now() - st.standAt < 10 * 6e4)) return;
  st.standBusy = true;
  try { st.stand = await sportStandFetch(feed); st.standAt = Date.now(); st.standError = false; }
  catch (e) { st.standError = true; }
  st.standBusy = false;
  sportDraw(feed);
}
const sportTab = (id, tab) => {
  const all = load('kdsSportTab', {});
  if (tab === undefined) return all[id] || 'games';
  all[id] = tab;
  save('kdsSportTab', all);
};

// one game from ESPN's event: the teams away first (as ESPN writes them: away @ home)
function sportGame(ev) {
  const c = (ev.competitions || [])[0] || {};
  const st = (ev.status || c.status || {});
  const type = st.type || {};
  const side = w => (c.competitors || []).find(x => x.homeAway === w) || {};
  const team = x => ({
    id: (x.team || {}).id, name: (x.team || {}).shortDisplayName || (x.team || {}).name || '?',
    logo: (x.team || {}).logo || '', logoDark: (x.team || {}).logoDark || '',
    full: (x.team || {}).displayName || '', abbr: (x.team || {}).abbreviation || '',
    score: x.score, rec: ((x.records || [])[0] || {}).summary || '',
    lines: (x.linescores || []).map(l => l.displayValue != null ? l.displayValue : l.value),
    winner: !!x.winner
  });
  const sit = c.situation || {};
  const link = ((ev.links || []).find(l => (l.rel || []).includes('summary')) || (ev.links || [])[0] || {}).href || '';
  return {
    id: ev.id, start: Date.parse(ev.date), state: type.state || 'pre', detail: type.shortDetail || '',
    playoff: +((ev.season || {}).type) === 3,
    // (the NHL's starting goalies, away first)
    goalies: ['away', 'home'].map(w => ((side(w).probables || []).find(p => /goalie/i.test(p.name || '')) || {}).athlete)
      .map((a, i) => a && { who: a.shortName || a.displayName || '', team: i ? 'home' : 'away' }).filter(Boolean),
    done: !!type.completed, clock: st.displayClock, period: st.period, name: type.name || '',
    away: team(side('away')), home: team(side('home')),
    venue: c.venue ? [c.venue.fullName, ((c.venue.address || {}).city || '')].filter(Boolean).join(', ') : '',
    tv: [].concat(...(c.broadcasts || []).map(b => b.names || [])).join(', '),
    poss: sit.possession || '', down: sit.downDistanceText || sit.shortDownDistanceText || '',
    red: !!sit.isRedZone, last: (sit.lastPlay || {}).text || '',
    recap: ((c.headlines || [])[0] || {}).shortLinkText || '',
    leaders: (c.leaders || []).map(l => {
      const top = (l.leaders || [])[0] || {};
      return { what: l.shortDisplayName || l.displayName || l.name || '', who: (top.athlete || {}).shortName ||
        (top.athlete || {}).displayName || '', value: top.displayValue || '', team: (top.team || {}).id };
    }).filter(l => l.who),
    link
  };
}
// "Q3 8:42", "Half", "End Q1", "Final", "Final/OT"
function sportStatus(g, feed) {
  if (g.state === 'pre') {
    if (/postpon|cancel|delay/i.test(g.name + g.detail)) return [g.detail || 'Postponed', 'done'];
    return [fxStatus(g.start)[0].replace(/Live now|Finished/, 'Soon'), ''];
  }
  if (g.state === 'post') return [g.detail || 'Final', 'done'];
  if (/half/i.test(g.name + g.detail)) return ['Half time', 'live'];
  if (/end of|end q|intermission/i.test(g.detail)) return [g.detail.replace(/^End of (\d)\w* (Quarter|Period)$/i, 'End ' + feed.part + '$1')
    .replace(/^(\d)\w* Intermission$/i, 'End ' + feed.part + '$1'), 'live'];
  const p = sportPeriod(feed, g.period, g.playoff);
  return [p + (g.clock ? ' ' + g.clock : ''), 'live'];
}
// a Grand Prix without its sponsor ("Etihad Airways Abu Dhabi Grand Prix" -> "Abu Dhabi Grand Prix")
function gpName(n) {
  return String(n || '').replace(/^(Qatar Airways|Heineken|Aramco|Gulf Air|STC|Crypto\.com|Lenovo|MSC Cruises|Pirelli|Moët & Chandon|AWS|TAG Heuer|Singapore Airlines|Etihad Airways|Louis Vuitton|Rolex|Formula 1|Emirates|Aramco|Grand Prix de|Santander)\s+/i, '');
}
// the name of a period: Q3 / P2, then OT, 2OT ... (the NHL's regular season: OT then a shootout, SO)
function sportPeriod(feed, n, playoff) {
  const reg = feed.periods || 4;
  if (n <= reg) return feed.part + n;
  if (feed.hockey && !playoff && n > reg + 1) return 'SO';
  return n === reg + 1 ? 'OT' : (n - reg) + 'OT';
}
// day heading and time of day in the Settings time zone (UK unless another is picked)
function sportZone() {
  const z = cfg.koZone || 'uk';
  return z === 'uk' ? 'Europe/London' : z === 'local' ? undefined : z;
}
function sportTime(ms, opts) {
  try { return new Intl.DateTimeFormat('en-GB', Object.assign({ timeZone: sportZone() }, opts)).format(ms); }
  catch (e) { return new Intl.DateTimeFormat('en-GB', opts).format(ms); }
}
const sportFold = (key, shut) => {
  const all = load('kdsSportFold', {});
  if (shut === undefined) return all[key];
  all[key] = shut;
  save('kdsSportFold', all);
};
let sportTimer = 0, sportBusy = false;
const sportOpen = new Set();   // games with their ▾ details open
const sportDays = new Map();   // day folded / opened by a tap (else: days that are over fold)
async function sportPanel(pick) {
  const feed = sportFeed();
  if (!feed || sportBusy) return;
  sportBusy = true;
  const st = sportState[feed.id] = sportState[feed.id] || {};
  try {
    if (pick !== undefined) st.pick = pick;
    st.data = await sportFetch(feed, st.pick);
    st.at = Date.now();
  } catch (e) { st.error = true; }
  sportBusy = false;
  if (!st.data) return;
  sportDraw(feed);
  if (/^(table|playoffs)$/.test(sportTab(feed.id))) sportStandings(feed);
  // again in a minute while a game is on or about to start (not while the page is hidden), else in 15
  clearTimeout(sportTimer);
  const games = feed.mode === 'tennis' ? [].concat(...(st.data.events || []).map(ev => [].concat(...(ev.groupings || [])
    .map(g => (g.competitions || []).map(c => ({ state: ((c.status || {}).type || {}).state || 'pre', start: Date.parse(c.date) }))))))
    : feed.mode === 'race' ? [].concat(...(st.data.events || []).map(ev => (ev.competitions || []).map(c => ({
    state: ((c.status || {}).type || {}).state || 'pre', start: Date.parse(c.date) })))) : (st.data.events || []).map(sportGame);
  const soon = games.some(g => g.state === 'in' || (g.state === 'pre' && g.start - Date.now() < 15 * 6e4 &&
    Date.now() - g.start < 6 * 36e5));
  sportTimer = setTimeout(function again() {
    if (document.hidden) { sportTimer = setTimeout(again, 5000); return; }
    sportPanel();
  // (tennis replies hold whole tournaments, ~170KB each from both tours: every 2 minutes while live)
  }, soon ? (feed.mode === 'tennis' ? 120e3 : 60e3) : 15 * 6e4);
}
function sportDraw(feed) {
  const st = sportState[feed.id];
  const d = st.data;
  const race = feed.mode === 'race', tennis = feed.mode === 'tennis';
  const ev = race ? (d.events || [])[0] : null;
  const games = race || tennis ? [] : (d.events || []).map(sportGame).sort((a, b) => a.start - b.start || (a.home.name > b.home.name ? 1 : -1));
  const t = themes[current];
  const dark = current === 'Midnight' || current === 'Black';
  const old = oldLook(), classic = current === 'Classic';
  const fx = fxTheme();
  const pal = {
    bg: t ? t[1] : '#fff', text: t ? t[2] : '#1d2a22',
    accent: !t || old || current === 'Green & White' ? '#018749' : t[3],
    bar: old ? '#629d68' : current === 'Sepia' ? '#8a4b08' : current === 'Midnight' ? '#2a2a2a'
      : current === 'Black' ? '#132a1c' : '#018749',
    barText: current === 'Midnight' ? '#ffb347' : current === 'Black' ? '#4ade80' : '#fff',
    rule: dark ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.12)', sub: classic ? '#aed9a7' : fx.tint
  };
  const round = classic ? '0' : '10px';
  // the page's own font (the shadow box would otherwise start from the browser's serif)
  const font = getComputedStyle(document.querySelector('div.post .content') || document.body).fontFamily || 'sans-serif';
  // which week this is, and the weeks either side (ESPN's calendar for this part of the season)
  const type = (d.season || {}).type || 2, week = (d.week || {}).number;
  // (kept from the last reply that had it, in case one comes without)
  const cal = (((d.leagues || [])[0] || {}).calendar || []).find(c => +c.value === +type) ||
    (st.cal && +st.cal.value === +type ? st.cal : null);
  if (cal) st.cal = cal;
  const weeks = cal && cal.entries ? cal.entries.map(e => +e.value) : [];
  const label = cal && cal.entries ? (cal.entries.find(e => +e.value === +week) || {}).label : '';
  // the NBA: the day in the shown time zone (sportFetch), and the days either side
  const dayMode = feed.mode === 'day';
  // (a reply for another day doesn't say which day it is: the day asked for)
  const espnDate = d.kdsDay && tennis ? d.kdsDay.replace(/(\d{4})(\d\d)(\d\d)/, '$1-$2-$3') : d.kdsDay ? d.kdsDay.replace(/(\d{4})(\d\d)(\d\d)/, '$1-$2-$3') : '';
  const dayWord = espnDate ? new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' })
    .format(Date.parse(espnDate + 'T12:00Z')) : '';
  // F1: where this Grand Prix is in ESPN's calendar
  const rcal = race ? ((d.leagues || [])[0] || {}).calendar || st.rcal || [] : [];
  if (race && rcal.length) st.rcal = rcal;
  const evId = ev ? String(ev.id) : '';
  const found = evId ? rcal.findIndex(c => ((c.event || {}).$ref || '').includes('/events/' + evId + '?') || ((c.event || {}).$ref || '').endsWith('/events/' + evId)) : -1;
  // (a round ESPN gives nothing for: the round asked for, so ‹ › still work)
  const rIdx = found >= 0 ? found : st.pick && st.goIdx != null ? st.goIdx : -1;
  const sessions = ev ? (ev.competitions || []).map(c => {
    const type = ((c.status || {}).type || {});
    return { id: 'f1' + c.id, start: Date.parse(c.date), kind: (c.type || {}).abbreviation || '', state: type.state || 'pre',
      name: type.name || '', detail: type.detail || '', lap: (c.status || {}).period,
      order: (c.competitors || []).slice().sort((a, b) => (a.order || 99) - (b.order || 99))
        .map(x => ({ pos: x.order, name: ((x.athlete || {}).displayName || (x.athlete || {}).shortName || '?'),
          flag: ((x.athlete || {}).flag || {}).href || '', country: ((x.athlete || {}).flag || {}).alt || '' })),
      tv: [].concat(...(c.broadcasts || []).map(b => b.names || [])).join(', ') };
  }) : [];
  const head = feed.icon + ' ' + feed.name + ' · ' + (tennis ? dayWord || 'Today' : race ? (ev ? gpName(ev.name).replace(/Grand Prix/, 'GP') : 'No race') : dayMode ? dayWord || 'Today'
    : label || (week ? feed.round + ' ' + week : 'This week'));
  const nav = tennis ? !!espnDate : race ? rcal.length > 0 : dayMode ? !!espnDate : weeks.length > 0;
  const prevOff = race ? rIdx <= 0 : !dayMode && !tennis && weeks.indexOf(+week) <= 0;
  const nextOff = race ? rIdx < 0 || rIdx >= rcal.length - 1 : !dayMode && !tennis && weeks.indexOf(+week) >= weeks.length - 1;
  const tMatches = tennis ? tennisMatches(d) : [];
  const live = tennis ? tMatches.filter(m => m.state === 'in').length : race ? sessions.filter(x => x.state === 'in').length : games.filter(g => g.state === 'in').length;
  const shut = !!sportFold(feed.id);

  let host = document.querySelector('kds-sport');
  if (!host) {
    host = document.createElement('kds-sport');
    host.style.display = 'block';
    host.attachShadow({ mode: 'open' });
    const bar = document.querySelector('h2.topic-title');
    if (bar) (bar.closest('h1, h2, h3, h4') || bar).after(host);
    else (document.querySelector('#page-body') || document.body).prepend(host);
  }
  const root = host.shadowRoot;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  // games by day (in the shown time zone)
  const days = [];
  games.forEach(g => {
    const day = sportTime(g.start, { weekday: 'short', day: 'numeric', month: 'short' });
    let d0 = days[days.length - 1];
    if (!d0 || d0.day !== day) days.push(d0 = { day, games: [] });
    d0.games.push(g);
  });
  const today = sportTime(Date.now(), { weekday: 'short', day: 'numeric', month: 'short' });
  // days that are over are folded while the week still has games to come (tap the day to open)
  const toCome = games.some(g => g.state !== 'post');
  days.forEach(dd => {
    const key = feed.id + ((d.week || {}).number || espnDate) + dd.day;
    dd.key = key;
    dd.shut = sportDays.has(key) ? sportDays.get(key) : toCome && dd.day !== today && dd.games.every(g => g.state === 'post');
  });
  // the teams' real logos (blue allowed here, like the Twitter bird): the dark-background version on dark themes,
  // asked for small from ESPN's resizer (else the full 500px picture)
  const logo = tm => {
    const full = dark && tm.logoDark || tm.logo;
    const path = full && (full.match(/^https:\/\/a\.espncdn\.com(\/i\/[^?]+\.png)$/) || [])[1];
    return path ? 'https://a.espncdn.com/combiner/i?img=' + path + '&w=48&h=48' : full;
  };
  const teamLine = (g, tm, other) => {
    const showScore = g.state !== 'pre' && tm.score != null;
    const won = g.state === 'post' && (tm.winner || +tm.score > +other.score);
    const lost = g.state === 'post' && !won && +tm.score !== +other.score;
    return `<div class="tm${won ? ' won' : ''}${lost ? ' lost' : ''}">
      ${logo(tm) ? `<img class="lg" src="${esc(logo(tm))}" data-full="${esc(dark && tm.logoDark || tm.logo)}" alt="" loading="lazy">` : '<span class="lg"></span>'}
      <span class="nm">${esc(tm.name)}${tm === g.away ? ' <span class="at">@</span>' : ''}${g.poss && g.poss === tm.id ? ' <span class="ball' + (g.red ? ' red' : '') + '">●</span>' : ''}</span>
      <span class="rec">${esc(tm.rec)}</span>
      <span class="sc">${showScore ? esc(tm.score) : ''}</span></div>`;
  };
  const details = g => {
    const parts = [];
    const n = Math.max(g.away.lines.length, g.home.lines.length);
    if (n) {
      const cols = Array.from({ length: n }, (_, i) => sportPeriod(feed, i + 1, g.playoff));
      const row = tm => `<tr><th>${esc(tm.abbr || tm.name)}</th>${cols.map((_, i) => `<td>${esc(tm.lines[i] != null ? tm.lines[i] : '')}</td>`).join('')}<td class="tot">${esc(tm.score)}</td></tr>`;
      parts.push(`<table class="qs"><tr><th></th>${cols.map(c => `<td>${c}</td>`).join('')}<td class="tot">T</td></tr>${row(g.away)}${row(g.home)}</table>`);
    }
    if (g.state === 'in' && (g.down || g.last)) parts.push(`<div class="sit">${g.down ? '<b>' + esc(g.down) + '</b>' : ''}${g.down && g.last ? ' · ' : ''}${esc(g.last)}</div>`);
    if (g.leaders.length) parts.push('<div class="ld">' + g.leaders.map(l => {
      const who = l.team === g.home.id ? g.home.abbr : l.team === g.away.id ? g.away.abbr : '';
      return `<div><span class="what">${esc(l.what)}</span> ${esc(l.who)}${who ? ' (' + esc(who) + ')' : ''} <span class="val">${esc(l.value)}</span></div>`;
    }).join('') + '</div>');
    if (g.goalies.length) parts.push(`<div class="ld"><div><span class="what">Goalies</span> ${g.goalies.map(x =>
      esc(x.who) + ' (' + esc(g[x.team].abbr) + ')').join(', ')}</div></div>`);
    if (g.recap) parts.push(`<div class="recap">${esc(g.recap)}</div>`);
    const where = [g.venue, g.tv && 'US TV: ' + g.tv].filter(Boolean).join(' · ');
    if (where) parts.push(`<div class="where">${esc(where)}</div>`);
    if (g.state === 'pre') parts.push(`<div class="where">${esc(g.away.full)} at ${esc(g.home.full)}</div>`);
    if (g.link) parts.push(`<a class="espn" href="${esc(g.link)}" target="_blank" rel="noopener">Game page on ESPN ›</a>`);
    return parts.join('') || '<div class="where">No details yet</div>';
  };
  const row = g => {
    const [words, kind] = sportStatus(g, feed);
    const [time, uk] = koTimes(g.start, sportTime(g.start, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Europe/London' }));
    const open = sportOpen.has(g.id);
    return `<div class="g${kind === 'live' ? ' on' : ''}${open ? ' open' : ''}" data-id="${esc(g.id)}">
      <button class="line">
        <div class="ko">${kind === 'live' ? `<span class="pill">${esc(words)}</span>`
          : kind === 'done' ? `<span class="fin">${esc(words)}</span>`
          : `<span class="t">${esc(time)}</span>${uk ? `<span class="uk">${esc(uk)}</span>` : ''}<span class="in">${esc(words)}</span>`}</div>
        <div class="teams">${teamLine(g, g.away, g.home)}${teamLine(g, g.home, g.away)}</div>
        <span class="ar">${open ? '▴' : '▾'}</span>
      </button>
      <div class="more">${open ? details(g) : ''}</div></div>`;
  };
  // Standings and Playoffs tabs
  const tab = sportTab(feed.id);
  const clinchWord = { x: 'clinched a playoff place', y: 'clinched a wild card', z: 'clinched the division',
    '*': 'clinched the division and the first-round bye', e: 'eliminated' };
  const nameCell = tm => `<span class="tn">${logo(tm) ? `<img class="lg" src="${esc(logo(tm))}" data-full="${esc(dark && tm.logoDark || tm.logo)}" alt="" loading="lazy">` : '<span class="lg"></span>'}<span class="nm">${esc(tm.name)}</span>${tm.clinch ? `<span class="cl" title="${esc((feed.clinch || clinchWord)[tm.clinch] || '')}">${esc(tm.clinch)}</span>` : ''}</span>`;
  const legend = `<div class="legend">${esc(feed.legend || '')}</div>`;
  // F1 weekend: the Grand Prix, then each session by day with its time, top three (▾ the full order)
  const surname = n => String(n).replace(/^.*\s(?=\S+$)/, '');
  // drivers' flags (blue allowed, the user's choice) and the teams' badges
  const flagImg = x => x.flag ? `<img class="fl" src="${esc(f1Flag(x.flag))}" data-full="${esc(x.flag)}" alt="" title="${esc(x.country)}" loading="lazy">` : '<span class="fl"></span>';
  const badge = x => `<span class="tl">${x.logo ? `<img src="${esc(x.logo.src)}" alt="" style="width:${x.logo.w}px;height:${x.logo.h}px">` : ''}</span>`;
  const weekend = () => {
    if (!ev) return '<div class="none">No race found.</div>';
    const c = ev.circuit || {}, addr = c.address || {};
    const where = [c.fullName, [addr.city, addr.country].filter(Boolean).join(', ')].filter(Boolean).join(' · ');
    const top = `<div class="gp"><b>${esc(gpName(ev.name))}</b>${rIdx >= 0 ? `<span class="rd">Round ${rIdx + 1} of ${rcal.length}</span>` : ''}
      ${where ? `<div class="where">${esc(where)}</div>` : ''}</div>`;
    const word = { FP1: 'Practice 1', FP2: 'Practice 2', FP3: 'Practice 3', Qual: 'Qualifying', SS: 'Sprint qualifying',
      SQ: 'Sprint qualifying', SR: 'Sprint', Race: 'Race' };
    let lastDay = '';
    return top + sessions.map(x => {
      const day = sportTime(x.start, { weekday: 'short', day: 'numeric', month: 'short' });
      const bar = day !== lastDay ? `<div class="dy"><span>${esc(day)}${day === today ? '<span class="tag">Today</span>' : ''}</span></div>` : '';
      lastDay = day;
      const off = /cancel|postpon/i.test(x.name + x.detail);
      const [time, uk] = koTimes(x.start, sportTime(x.start, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Europe/London' }));
      const isRace = /^(Race|SR)$/.test(x.kind);
      const ko = off ? `<span class="fin">${esc(x.detail || 'Cancelled')}</span>`
        : x.state === 'in' ? `<span class="pill">${isRace && x.lap ? 'Lap ' + esc(x.lap) : 'Live'}</span>`
        : x.state === 'post' ? `<span class="fin">${esc(time)}</span>${uk ? `<span class="uk">${esc(uk)}</span>` : ''}`
        : `<span class="t">${esc(time)}</span>${uk ? `<span class="uk">${esc(uk)}</span>` : ''}<span class="in">${esc(fxStatus(x.start)[0].replace(/Live now|Finished/, 'Soon'))}</span>`;
      const three = x.order.slice(0, 3).map(o => `<span class="p${o.pos === 1 && x.state === 'post' ? ' won' : ''}"><b>${esc(o.pos)}</b> ${esc(surname(o.name))}</span>`).join('');
      const open = sportOpen.has(x.id) && x.order.length;
      const more = open ? `<ol class="ord">${x.order.map(o => `<li><b>${esc(o.pos)}</b>${flagImg(o)}${esc(o.name)}</li>`).join('')}</ol>
        ${isRace && x.state === 'post' && x.lap ? `<div class="where">${esc(x.lap)} laps</div>` : ''}
        ${x.tv ? `<div class="where">US TV: ${esc(x.tv)}</div>` : ''}` : '';
      return bar + `<div class="g${x.state === 'in' ? ' on' : ''}${open ? ' open' : ''}" data-id="${esc(x.id)}">
        <button class="line"><div class="ko">${ko}</div>
          <div class="teams"><div class="sn">${esc(word[x.kind] || x.kind)}</div>${three ? `<div class="three">${three}</div>` : ''}</div>
          <span class="ar">${x.order.length ? (open ? '▴' : '▾') : ''}</span></button>
        <div class="more">${more}</div></div>`;
    }).join('') + (((ev.links || []).find(l => (l.rel || []).includes('summary')) || {}).href
      ? `<div class="gp"><a class="espn" href="${esc(ev.links.find(l => (l.rel || []).includes('summary')).href)}" target="_blank" rel="noopener">Race page on ESPN ›</a></div>` : '');
  };
  // F1 tables: position, name, points and the gap to the leader; tap a row for the points round by round
  const f1Table = (list, what) => {
    const lead = +(list[0] || {}).pts || 0;
    return `<div class="dy"><span>${esc(what)}</span></div><table class="st po"><tr class="th"><td></td><td></td><td>Pts</td><td>Gap</td></tr>
      ${list.map(x => {
        const key = 'f1t' + what[0] + x.id, open = sportOpen.has(key);
        return `<tr class="tap" data-open="${esc(key)}"><td class="sd">${x.pos < 99 ? x.pos : ''}</td><td><span class="tn">${what[0] === 'C' ? badge(x) : flagImg(x)}<span class="nm">${esc(x.name)}</span> <span class="ar">${open ? '▴' : '▾'}</span></span></td><td><b>${esc(x.pts)}</b></td><td>${x.pos > 1 && lead ? '−' + (lead - (+x.pts || 0)) : ''}</td></tr>
        ${open ? `<tr class="rr"><td></td><td colspan="3">${x.rounds.map(([k, v]) => `<span><b>${esc(k)}</b> ${esc(v === '-' ? '0' : v)}</span>`).join(' ')}</td></tr>` : ''}`;
      }).join('')}</table>`;
  };
  // ---- tennis ----
  // the tournament and event (Men's Singles ...) picked with the chips; the biggest tournament and singles to start with
  const tEvents = tennis ? (d.events || []) : [];
  const tSize = e => (e.major ? 1e6 : 0) + ((e.groupings || []).find(g => /singles/i.test(g.grouping.displayName)) || { competitions: [] }).competitions
    .filter(c => sportYmd(Date.parse(c.date)) === (d.kdsDay || '')).length * 100 + (e.groupings || []).reduce((n, g) => n + g.competitions.length, 0) / 1e3;
  const tEv = tennis ? tEvents.find(e => e.id === st.tEv) || tEvents.slice().sort((a, b) => tSize(b) - tSize(a))[0] : null;
  const tGroups = tEv ? (tEv.groupings || []).filter(g => (g.competitions || []).length) : [];
  const tGrp = tGroups.find(g => g.grouping.displayName === st.tGrp) || tGroups.find(g => /men's singles/i.test(g.grouping.displayName) && !/women/i.test(g.grouping.displayName))
    || tGroups.find(g => /singles/i.test(g.grouping.displayName)) || tGroups[0];
  const chips = (list, attr, on) => list.length > 1 ? `<div class="chips">${list.map(([k, w]) =>
    `<button class="chip${k === on ? ' on' : ''}" data-${attr}="${esc(k)}">${esc(w)}</button>`).join('')}</div>` : '';
  const tPicker = () => chips(tEvents.map(e => [e.id, e.shortName || e.name]), 'tev', tEv && tEv.id) +
    chips(tGroups.map(g => [g.grouping.displayName, g.grouping.displayName.replace(/Singles/, 'singles').replace(/Doubles/, 'doubles')]), 'tgrp', tGrp && tGrp.grouping.displayName);
  const sideName = x => x.athlete ? [x.athlete] : ((x.roster || {}).athletes || []);
  const tSide = (c, x, other) => {
    const who = sideName(x);
    // (short names when there are more than three sets, so the names keep room)
    const short = who.length > 1 || Math.max((x.linescores || []).length, ((other || {}).linescores || []).length) > 3;
    const won = c.state === 'post' && x.winner, lost = c.state === 'post' && other && other.winner;
    const sets = (x.linescores || []).map((l, i) => {
      const o = ((other || {}).linescores || [])[i] || {};
      const tb = l.tiebreak != null && o.tiebreak != null && !l.winner ? `<sup>${esc(l.tiebreak)}</sup>` : '';
      return `<span class="set${l.winner ? ' w' : ''}">${esc(l.value != null ? Math.round(l.value) : '')}${tb}</span>`;
    }).join('');
    const rank = (x.curatedRank || {}).current;
    return `<div class="tm${won ? ' won' : ''}${lost ? ' lost' : ''}"><span class="nm">${who.map(a =>
      flagImg({ flag: (a.flag || {}).href, country: (a.flag || {}).alt }) + esc(short ? a.shortName || a.displayName : a.displayName || a.shortName || '?')).join(' / ') || 'TBC'}${rank && rank < 999 && !short ? ` <span class="rk">${esc(rank)}</span>` : ''}</span>
      <span class="sets">${sets}</span></div>`;
  };
  const tRow = c => {
    const [a, b] = [c.away || c.cs[0] || {}, c.home || c.cs[1] || {}];
    const [time, uk] = koTimes(c.start, sportTime(c.start, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Europe/London' }));
    const off = /cancel|postpon|walkover|retired|w\/o/i.test(c.detail) && c.state !== 'in';
    const ko = c.state === 'in' ? `<span class="pill">${c.period ? 'Set ' + esc(c.period) : 'Live'}</span>`
      : c.state === 'post' ? `<span class="fin">${esc(c.detail && c.detail !== 'Final' ? c.detail : 'Final')}</span>`
      : off ? `<span class="fin">${esc(c.detail)}</span>`
      : `<span class="t">${c.timeValid === false ? 'TBC' : esc(time)}</span>${uk && c.timeValid !== false ? `<span class="uk">${esc(uk)}</span>` : ''}`;
    const open = sportOpen.has(c.id);
    const note = ((c.notes || [])[0] || {}).text || '';
    const tv = [].concat(...(c.broadcasts || []).map(x => x.names || [])).join(', ');
    return `<div class="g tn-m${c.state === 'in' ? ' on' : ''}${open ? ' open' : ''}" data-id="${esc(c.id)}">
      <button class="line"><div class="ko">${ko}</div><div class="teams">${tSide(c, a, b)}${tSide(c, b, a)}</div><span class="ar">${open ? '▴' : '▾'}</span></button>
      <div class="more">${open ? [c.round, (c.venue || {}).court, note, tv && 'US TV: ' + tv].filter(Boolean).map(x => `<div class="where">${esc(x)}</div>`).join('') : ''}</div></div>`;
  };
  const tComps = g => (g ? g.competitions || [] : []).map(c => {
    const cs = (c.competitors || []).slice().sort((x, y) => (x.order || 0) - (y.order || 0));
    const type = (c.status || {}).type || {};
    return { id: 't' + c.id, start: Date.parse(c.date), timeValid: c.timeValid, cs, away: null, home: null,
      state: type.state || 'pre', detail: type.shortDetail || type.detail || '', period: (c.status || {}).period,
      round: (c.round || {}).displayName || '', venue: c.venue, notes: c.notes, broadcasts: c.broadcasts };
  });
  // Matches: that day's, round by round (qualifying left out unless it's all there is), live first within a round
  const tennisDay = () => {
    if (!tEvents.length) return '<div class="none">No tournaments that day.</div>';
    const all = tComps(tGrp).filter(c => sportYmd(c.start) === d.kdsDay);
    const main = all.filter(c => !/qualif/i.test(c.round));
    const list = (main.length ? main : all).sort((a, b) => a.start - b.start);
    const rounds = [];
    list.forEach(c => { let r = rounds.find(x => x.name === c.round); if (!r) rounds.push(r = { name: c.round, cs: [] }); r.cs.push(c); });
    const where = tEv ? [((tEv.venue || {}).displayName || ''), tEv.major ? 'Grand Slam' : ''].filter(Boolean).join(' · ') : '';
    return tPicker() + `<div class="gp"><b>${esc(tEv ? tEv.name : '')}</b>${where ? `<div class="where">${esc(where)}</div>` : ''}</div>` +
      (rounds.map(r => `<div class="dy"><span>${esc(r.name)}</span><span class="cnt">${r.cs.length}</span></div>` +
        r.cs.sort((a, b) => (b.state === 'in') - (a.state === 'in') || a.start - b.start).map(tRow).join('')).join('')
        || '<div class="none">No matches that day.</div>');
  };
  // Draw: one round at a time (chips), every match in it
  const tennisDrawView = () => {
    const all = tComps(tGrp);
    const names = [];
    all.forEach(c => { if (!names.includes(c.round)) names.push(c.round); });
    const main = names.filter(n => !/qualif/i.test(n));
    const list = main.length ? main : names;
    const short = n => n.replace(/^Round (\d)$/, 'R$1').replace(/^Quarterfinal$/, 'QF').replace(/^Semifinal$/, 'SF').replace(/^Final$/, 'F')
      .replace(/^Round Robin$/, 'RR').replace(/^Group Stage$/, 'Groups');
    // the latest round that has started, else the first
    const begun = list.filter(n => all.some(c => c.round === n && c.state !== 'pre'));
    const rd = list.includes(st.tRound) ? st.tRound : begun[begun.length - 1] || list[0];
    const cs = all.filter(c => c.round === rd).sort((a, b) => a.start - b.start);
    return tPicker() + chips(list.map(n => [n, short(n)]), 'trd', rd) + `<div class="dy"><span>${esc(rd || '')}</span><span class="cnt">${cs.length}</span></div>` +
      (cs.map(tRow).join('') || '<div class="none">No draw yet.</div>');
  };
  // Rankings: the top 100 of either tour, with the move since last week
  const tennisRanks = () => {
    if (!st.stand || !st.stand.tennis) return `<div class="none">${st.standError ? 'Rankings could not be loaded.' : 'Loading rankings…'}</div>`;
    const tour = st.tTour === 'WTA' ? 'WTA' : 'ATP', r = st.stand[tour];
    if (!r) return chips([['ATP', 'Men (ATP)'], ['WTA', 'Women (WTA)']], 'ttour', tour) + '<div class="none">Could not be loaded.</div>';
    return chips([['ATP', 'Men (ATP)'], ['WTA', 'Women (WTA)']], 'ttour', tour) +
      `<table class="st po"><tr class="th"><td></td><td></td><td>Pts</td><td></td></tr>${r.list.map(x => {
        const mv = x.prev && x.pos ? x.prev - x.pos : 0;
        return `<tr><td class="sd">${esc(x.pos)}</td><td><span class="tn">${flagImg(x)}<span class="nm">${esc(x.name)}</span></span></td><td>${esc(x.pts)}</td><td class="mv${mv > 0 ? ' up' : mv < 0 ? ' dn' : ''}">${mv > 0 ? '▲' + mv : mv < 0 ? '▼' + -mv : '–'}</td></tr>`;
      }).join('')}</table>` + (r.update ? `<div class="legend">Rankings of ${esc(sportTime(Date.parse(r.update), { day: 'numeric', month: 'short', year: 'numeric' }))}</div>` : '');
  };
  const tables = () => {
    if (tennis) return tab === 'draw' ? tennisDrawView() : tennisRanks();
    if (race && st.stand && st.stand.f1) return f1Table(tab === 'table' ? st.stand.drivers : st.stand.teams, tab === 'table' ? "Drivers' championship" : "Constructors' championship");
    if (!st.stand) return `<div class="none">${st.standError ? 'Standings could not be loaded.' : 'Loading standings…'}</div>`;
    // NHL: each division by points, with games played, W-L-OT, points, last ten and streak
    if (tab === 'table' && feed.hockey) return st.stand.map(c => c.divs.map(dv => `<div class="dy"><span>${esc(dv.name)}</span></div>
      <table class="st"><tr class="th"><td></td><td>GP</td><td>W-L-OT</td><td>PTS</td><td>L10</td><td>Strk</td></tr>
      ${dv.teams.map((tm, i) => `<tr class="${tm.clinch === 'e' ? 'out' : ''}${i === 2 ? ' cut' : ''}"><td>${nameCell(tm)}</td><td>${esc(tm.gp)}</td><td>${esc(tm.rec)}</td><td><b>${esc(tm.pts)}</b></td><td>${esc(tm.l10)}</td><td>${esc(tm.strk)}</td></tr>`).join('')}</table>`).join('')).join('') + legend;
    // NHL playoffs: top three in each division, then the two best of the rest in the conference as wild cards;
    // the better division winner plays the second wild card, the other the first; 2 v 3 in each division
    if (feed.hockey) return st.stand.map(c => {
      const divs = c.divs.map(dv => ({ name: dv.name.replace(/ Division$/, ''), top: dv.teams.slice().sort((a, b) => a.seed - b.seed).slice(0, 3) }));
      const ins = new Set([].concat(...divs.map(dv => dv.top)));
      const others = [].concat(...c.divs.map(dv => dv.teams)).filter(tm => !ins.has(tm)).sort((a, b) => a.seed - b.seed);
      const wc = others.slice(0, 2), rest = others.slice(2);
      const hunt = rest.filter(tm => tm.clinch !== 'e'), gone = rest.filter(tm => tm.clinch === 'e');
      const line = (tm, role) => `<tr><td class="sd">${esc(role[0])}</td><td>${nameCell(tm)}</td><td><b>${esc(tm.pts)}</b></td><td class="rl">${esc(role[1])}</td></tr>`;
      const rows = divs.map(dv => `<tr class="hh"><td colspan="4">${esc(dv.name)}</td></tr>` +
        dv.top.map((tm, i) => line(tm, [dv.name[0] + (i + 1), ''])).join('')).join('') +
        (wc.length ? `<tr class="hh"><td colspan="4">Wild card</td></tr>` + wc.map((tm, i) => line(tm, ['WC' + (i + 1), ''])).join('') : '') +
        (hunt.length ? `<tr class="hh"><td colspan="4">In the hunt</td></tr>` + hunt.map(tm => line(tm, ['', ''])).join('') : '');
      const pairs = [];
      const nm = (tag, tm) => tm ? tag + ' ' + tm.name : '';
      const vs = (lo, hi) => `<div>${esc(lo)} <span class="at">@</span> ${esc(hi)}</div>`;
      if (divs.length === 2 && divs.every(dv => dv.top.length === 3) && wc.length === 2) {
        const [a, b] = divs[0].top[0].seed <= divs[1].top[0].seed ? divs : [divs[1], divs[0]];
        pairs.push(vs(nm('WC2', wc[1]), nm(a.name[0] + '1', a.top[0])), vs(nm(a.name[0] + '3', a.top[2]), nm(a.name[0] + '2', a.top[1])),
          vs(nm('WC1', wc[0]), nm(b.name[0] + '1', b.top[0])), vs(nm(b.name[0] + '3', b.top[2]), nm(b.name[0] + '2', b.top[1])));
      }
      return `<div class="dy"><span>${esc(c.name)}</span></div>
        <table class="st po"><tr class="th"><td></td><td></td><td>PTS</td><td></td></tr>${rows}</table>
        ${gone.length ? `<div class="gone">Eliminated: ${esc(gone.map(tm => tm.name).join(', '))}</div>` : ''}
        ${pairs.length ? `<div class="sub">${esc(feed.pairsWord)}</div><div class="pairs">${pairs.join('')}</div>` : ''}`;
    }).join('') + legend;
    // NBA: one table per conference with the seeds, games behind and last ten; lines under the playoff and play-in places
    if (tab === 'table' && feed.playIn) return st.stand.map(c => c.divs.map(dv => `<div class="dy"><span>${esc(dv.name)}</span></div>
      <table class="st po"><tr class="th"><td></td><td></td><td>W-L</td><td>GB</td><td>L10</td><td>Strk</td></tr>
      ${dv.teams.map(tm => `<tr class="${tm.clinch === 'e' ? 'out' : ''}${tm.seed === feed.seeds || tm.seed === feed.playIn ? ' cut' : ''}"><td class="sd">${tm.seed < 99 ? tm.seed : ''}</td><td>${nameCell(tm)}</td><td>${esc(tm.rec)}</td><td>${esc(tm.gb)}</td><td>${esc(tm.l10)}</td><td>${esc(tm.strk)}</td></tr>`).join('')}</table>`).join('')).join('') + legend;
    if (tab === 'table') return st.stand.map(c => c.divs.map(dv => `<div class="dy"><span>${esc(dv.name)}</span></div>
      <table class="st"><tr class="th"><td></td><td>W-L</td><td>Pct</td><td>Div</td><td>Strk</td></tr>
      ${dv.teams.map(tm => `<tr class="${tm.clinch === 'e' ? 'out' : ''}"><td>${nameCell(tm)}</td><td>${esc(tm.rec)}</td><td>${esc(tm.pct)}</td><td>${esc(tm.div)}</td><td>${esc(tm.strk)}</td></tr>`).join('')}</table>`).join('')).join('') + legend;
    // Playoffs: the seeds in each conference, then who's still in the hunt, and the wild card games if it ended today
    return st.stand.map(c => {
      const all = [].concat(...c.divs.map(dv => dv.teams)).sort((a, b) => a.seed - b.seed);
      const n = feed.seeds || 7, inn = all.slice(0, feed.playIn || n), rest = all.slice(feed.playIn || n);
      const hunt = rest.filter(tm => tm.clinch !== 'e'), gone = rest.filter(tm => tm.clinch === 'e');
      const divCount = c.divs.length;
      const role = tm => feed.playIn ? (tm.seed <= n ? 'Playoffs' : 'Play-in')
        : tm.seed <= (feed.byes || 1) ? 'Bye' : tm.seed <= divCount ? 'Division leader' : 'Wild card';
      const line = tm => `<tr><td class="sd">${tm.seed < 99 ? tm.seed : ''}</td><td>${nameCell(tm)}</td><td>${esc(tm.rec)}</td><td class="rl">${esc(role(tm))}</td></tr>`;
      const pairs = [];
      const vs = (lo, hi) => `<div>${esc(lo)} <span class="at">@</span> ${esc(hi)}</div>`;
      const nm = tm => tm ? tm.seed + ' ' + tm.name : '';
      if (feed.playIn) {
        // play-in: 8 @ 7 (the winner is the 7th seed), 10 @ 9 (the winner plays 7-8's loser for 8th); first round 1-8, 2-7, 3-6, 4-5
        const at = i => all[i];
        if (at(7) && at(9)) pairs.push('<div class="pl">Play-in</div>', vs(nm(at(7)), nm(at(6))), vs(nm(at(9)), nm(at(8))));
        if (at(5)) pairs.push('<div class="pl">First round</div>', vs('8th seed', nm(at(0))), vs('7th seed', nm(at(1))),
          vs(nm(at(5)), nm(at(2))), vs(nm(at(4)), nm(at(3))));
      } else for (let i = (feed.byes || 1); i < Math.floor((n + (feed.byes || 1)) / 2); i++) {
        const hi = inn[i], lo = inn[n - 1 - i + (feed.byes || 1)];
        if (hi && lo && hi !== lo) pairs.push(`<div>${esc(lo.seed + ' ' + lo.name)} <span class="at">@</span> ${esc(hi.seed + ' ' + hi.name)}</div>`);
      }
      return `<div class="dy"><span>${esc(c.name)}</span></div>
        <table class="st po">${inn.map(line).join('')}
        ${hunt.length ? `<tr class="hh"><td colspan="4">In the hunt</td></tr>${hunt.map(tm => `<tr><td class="sd">${tm.seed < 99 ? tm.seed : ''}</td><td>${nameCell(tm)}</td><td>${esc(tm.rec)}</td><td class="rl"></td></tr>`).join('')}` : ''}</table>
        ${gone.length ? `<div class="gone">Eliminated: ${esc(gone.map(tm => tm.name).join(', '))}</div>` : ''}
        ${pairs.length ? `<div class="sub">${esc(feed.pairsWord)}</div><div class="pairs">${pairs.join('')}${inn[0] && feed.byes ? `<div class="bye">${esc(inn[0].seed + ' ' + inn[0].name)}: bye</div>` : ''}</div>` : ''}`;
    }).join('') + legend;
  };
  const byes = ((d.week || {}).teamsOnBye || []).map(x => x.shortDisplayName || x.abbreviation).filter(Boolean);
  const at = st.at ? new Date(st.at) : null;
  root.innerHTML = `<style>${scaleFonts(`
    :host { all:initial; display:block; }
    * { box-sizing:border-box; -webkit-text-fill-color:currentColor; }
    .sp { color:${pal.text}; font-family:${classic ? 'Verdana,sans-serif' : font}; font-size:13px; line-height:1.35;
      margin:8px 0 10px; max-width:720px; border:1px solid ${classic ? '#1e3a1e' : pal.rule}; border-radius:${round}; overflow:hidden; background:${pal.bg}; }
    button { font:inherit; color:inherit; background:none; border:0; padding:0; margin:0; cursor:pointer; text-align:left; }
    .hd { display:flex; align-items:center; gap:8px; padding:8px 10px; background:${pal.bar}; color:${pal.barText};
      font-weight:bold; font-size:14px; ${classic ? 'letter-spacing:1px;' : ''} }
    .hd .ttl { flex:1; display:flex; align-items:center; gap:8px; min-width:0; }
    .hd .tag { font-size:10px; padding:1px 7px; border-radius:${classic ? '0' : '9px'}; background:${fx.live};
      color:${fx.liveText}; letter-spacing:.5px; ${current === 'Midnight' ? '' : 'border:1px solid ' + pal.barText + ';'} }
    .hd .wk { font-size:16px; line-height:1; padding:0 6px; opacity:.95; }
    .hd .wk[disabled] { opacity:.3; cursor:default; }
    .hd .ar { font-size:11px; width:12px; text-align:center; }
    .shut .body { display:none; }
    .dy { display:flex; width:100%; padding:5px 10px; font-size:12px; font-weight:bold; color:${classic ? '#003000' : pal.accent}; background:${pal.sub};
      border-top:1px solid ${pal.rule}; }
    .dy .cnt { margin-left:auto; font-weight:normal; font-size:11px; color:${pal.text}; opacity:.7; }
    .dy .tag { font-size:10px; margin-left:6px; padding:0 6px; border-radius:${classic ? '0' : '8px'}; background:${pal.accent};
      color:${pal.bg.startsWith('#') ? pal.bg : '#fff'}; text-transform:uppercase; letter-spacing:.5px; }
    .g { border-top:1px solid ${pal.rule}; }
    .g.on { background:${fx.tint}; box-shadow:inset 3px 0 ${fx.edge}; }
    .line { display:flex; align-items:center; gap:10px; width:100%; padding:7px 10px; }
    .ko { width:74px; flex:none; font-size:12px; display:flex; flex-direction:column; gap:1px; }
    .ko .t { font-weight:bold; }
    .ko .uk, .ko .in { font-size:10px; opacity:.7; }
    .pill { align-self:flex-start; background:${fx.live}; color:${fx.liveText}; font-weight:bold; font-size:11px;
      padding:1px 6px; border-radius:${classic ? '0' : '9px'}; white-space:nowrap; }
    .fin { font-weight:bold; font-size:11px; opacity:.75; }
    .teams { flex:1; min-width:0; display:flex; flex-direction:column; gap:2px; }
    .tm { display:flex; align-items:baseline; gap:6px; }
    .tm .at { opacity:.6; font-weight:normal; }
    .tm .lg { width:20px; height:20px; flex:none; align-self:center; object-fit:contain; }
    .tm .nm { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .tm .rec { font-size:10px; opacity:.6; }
    .tm .sc { width:24px; text-align:right; font-weight:bold; font-variant-numeric:tabular-nums; }
    .tm.won { font-weight:bold; }
    .tm.lost { opacity:.55; }
    .ball { color:${fx.edge}; font-size:9px; vertical-align:1px; }
    .ball.red { color:${dark ? '#f87171' : '#c0392b'}; }
    .ar { font-size:11px; opacity:.7; width:12px; text-align:center; }
    .more { display:none; padding:0 10px 8px 94px; font-size:12px; }
    .open .more { display:block; }
    table.qs { border-collapse:collapse; margin:2px 0 6px; font-size:11px; font-variant-numeric:tabular-nums; }
    table.qs th { text-align:left; padding:1px 8px 1px 0; }
    table.qs td { text-align:center; padding:1px 5px; min-width:22px; }
    table.qs tr:first-child td { opacity:.6; }
    table.qs td.tot { font-weight:bold; border-left:1px solid ${pal.rule}; }
    .sit { margin:0 0 5px; }
    .ld { margin:0 0 5px; display:flex; flex-direction:column; gap:1px; }
    .ld .what { opacity:.65; display:inline-block; min-width:64px; }
    .ld .val { opacity:.75; font-size:11px; }
    .recap { font-style:italic; margin:0 0 4px; }
    .where { font-size:11px; opacity:.7; }
    a.espn { color:${pal.accent}; display:inline-block; margin-top:4px; font-size:11px; text-decoration:underline; }
    .foot { border-top:1px solid ${pal.rule}; padding:5px 10px; font-size:10px; opacity:.7; display:flex; gap:10px; flex-wrap:wrap; }
    .foot .upd { margin-left:auto; }
    .none { padding:10px; font-size:12px; opacity:.75; }
    .tabs { display:flex; border-bottom:1px solid ${pal.rule}; }
    .tab { flex:1; text-align:center; padding:7px 4px; font-size:12px; font-weight:bold; color:${pal.text}; opacity:.65;
      border-bottom:3px solid transparent; }
    .tab.on { opacity:1; color:${pal.accent}; border-bottom-color:${fx.edge}; }
    table.st { width:100%; border-collapse:collapse; font-size:12px; font-variant-numeric:tabular-nums; }
    table.st td { padding:5px 4px; border-top:1px solid ${pal.rule}; text-align:right; white-space:nowrap; }
    table.st td:first-child, table.st td:nth-child(2):not(:last-child) { text-align:left; }
    table.st td:first-child { padding-left:10px; }
    table.st td:last-child { padding-right:10px; }
    table.st tr.th td { font-size:10px; opacity:.6; border-top:0; padding-top:3px; padding-bottom:3px; }
    table.st:not(.po) td:first-child { width:100%; }
    table.st.po td:nth-child(2) { width:100%; }
    table.st tr.out { opacity:.55; }
    table.st tr.hh td { text-align:left; padding-left:10px; font-size:11px; font-weight:bold; opacity:.75; }
    .tn { display:flex; align-items:center; gap:6px; min-width:0; }
    .tn .nm { overflow:hidden; text-overflow:ellipsis; }
    .tn .lg { width:18px; height:18px; flex:none; object-fit:contain; }
    .cl { font-size:10px; font-weight:bold; color:${pal.accent}; }
    td.sd { width:22px; font-weight:bold; color:${pal.accent}; }
    td.rl { font-size:10px; opacity:.7; }
    .sub { padding:6px 10px 2px; font-size:11px; font-weight:bold; opacity:.75; border-top:1px solid ${pal.rule}; }
    .gone { padding:5px 10px; font-size:11px; opacity:.6; border-top:1px solid ${pal.rule}; }
    .pairs { padding:2px 10px 8px; font-size:12px; display:flex; flex-direction:column; gap:2px; }
    .pairs .at { opacity:.6; }
    .pairs .bye { opacity:.7; font-size:11px; }
    .pairs .pl { font-size:10px; opacity:.6; text-transform:uppercase; letter-spacing:.5px; margin-top:4px; }
    table.st tr.cut td { border-bottom:2px solid ${fx.edge}; }
    .chips { display:flex; gap:5px; padding:6px 10px; overflow-x:auto; border-top:1px solid ${pal.rule}; scrollbar-width:none; }
    .chip { flex:none; font-size:11px; padding:3px 9px; border:1px solid ${pal.rule}; border-radius:${classic ? '0' : '12px'};
      max-width:190px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .chip.on { background:${fx.live}; color:${fx.liveText}; border-color:transparent; font-weight:bold; }
    .tm .sets { display:flex; gap:11px; padding-right:7px; font-variant-numeric:tabular-nums; }
    .tm .set { width:12px; text-align:center; opacity:.75; position:relative; }
    .tm .set.w { font-weight:bold; opacity:1; }
    .tm .set sup { position:absolute; left:100%; top:-3px; font-size:8px; line-height:1; font-weight:normal; }
    .tn-m .ko { width:56px; }
    .tn-m .more { padding-left:76px; }
    .tm .rk { font-size:10px; opacity:.55; font-weight:normal; }
    td.mv { font-size:10px; opacity:.7; }
    td.mv.up { color:${fx.edge}; opacity:1; }
    td.mv.dn { color:${dark ? '#f87171' : '#c0392b'}; opacity:1; }
    .gp { padding:7px 10px; border-top:1px solid ${pal.rule}; }
    .gp .rd { margin-left:8px; font-size:11px; opacity:.65; }
    .sn { font-weight:bold; }
    .three { display:flex; flex-wrap:wrap; gap:2px 10px; font-size:12px; opacity:.85; }
    .three .p b { color:${pal.accent}; }
    ol.ord { list-style:none; margin:0 0 6px; padding:0; columns:2; column-gap:14px; font-size:12px; }
    ol.ord li { break-inside:avoid; padding:1px 0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    ol.ord b { display:inline-block; min-width:20px; color:${pal.accent}; }
    img.fl, span.fl { display:inline-block; width:18px; height:13px; object-fit:contain; vertical-align:-2px; margin-right:5px; flex:none; }
    span.tl { display:inline-flex; width:26px; height:16px; align-items:center; justify-content:center; flex:none; }
    span.tl img { display:block; }
    table.st tr.tap { cursor:pointer; }
    table.st tr.tap .ar { font-size:9px; opacity:.5; }
    table.st tr.rr td { text-align:left; white-space:normal; font-size:11px; opacity:.8; border-top:0; padding-top:0; }
    table.st tr.rr span { display:inline-block; margin:0 8px 2px 0; }
    table.st tr.rr b { opacity:.7; font-weight:normal; }
    .legend { padding:6px 10px; font-size:10px; opacity:.6; border-top:1px solid ${pal.rule}; }
    @media (max-width:420px) { .more { padding-left:10px; } .ko { width:64px; } }`)}</style>
    <div class="sp${shut ? ' shut' : ''}">
      <div class="hd">
        <button class="ttl fold">${esc(head)}${live ? `<span class="tag">${live} LIVE</span>` : ''}</button>
        ${nav && tab === 'games' ? `<button class="wk prev" ${prevOff ? 'disabled' : ''} aria-label="Before">‹</button>
        <button class="wk next" ${nextOff ? 'disabled' : ''} aria-label="After">›</button>` : ''}
        <button class="ar fold">${shut ? '▸' : '▾'}</button>
      </div>
      <div class="body">
        <div class="tabs">${(tennis ? [['games', 'Matches'], ['draw', 'Draw'], ['table', 'Rankings']] : race ? [['games', 'Weekend'], ['table', 'Drivers'], ['playoffs', 'Teams']]
          : [['games', 'Games'], ['table', 'Standings'], ['playoffs', 'Playoffs']]).map(([k, w]) =>
          `<button class="tab${tab === k ? ' on' : ''}" data-tab="${k}">${w}</button>`).join('')}</div>
        ${tab !== 'games' ? tables() + `<div class="foot"><span class="upd">${(tennis && tab === 'draw' ? st.at : st.standAt) ? 'ESPN · ' + sportTime(tennis && tab === 'draw' ? st.at : st.standAt, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) : ''}</span></div>` : `
        ${tennis ? tennisDay() : race ? weekend() : days.map(dd => `<button class="dy" data-key="${esc(dd.key)}"><span>${esc(dd.day)}${dd.day === today ? '<span class="tag">Today</span>' : ''}</span>
          <span class="cnt">${dd.shut ? dd.games.length + (dd.games.length > 1 ? ' games' : ' game') + ' ▸' : '▾'}</span></button>${dd.shut ? '' : dd.games.map(row).join('')}`).join('')
          || `<div class="none">No games ${dayMode ? 'that day' : 'this week'}.</div>`}
        <div class="foot">${byes.length ? '<span>Bye: ' + esc(byes.join(', ')) + '</span>' : ''}
          ${st.pick ? '<button class="now" style="text-decoration:underline">Back to ' + (race ? 'the latest race' : dayMode || tennis ? 'today' : 'this week') + '</button>' : ''}
          <span class="upd">${at ? 'ESPN · ' + sportTime(at, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) : ''}</span></div>`}
      </div>
    </div>`;
  const q = s => root.querySelector(s);
  root.querySelectorAll('.fold').forEach(b => b.onclick = () => {
    sportFold(feed.id, !q('.sp').classList.contains('shut'));
    sportDraw(feed);
  });
  const go = step => {
    if (race) {
      const next = rcal[rIdx + step];
      if (rIdx < 0 || !next) return;
      sportOpen.clear();
      st.goIdx = rIdx + step;
      sportPanel({ date: new Date(next.startDate).toISOString().slice(0, 10).replace(/-/g, '') });
      return;
    }
    if (dayMode || tennis) {
      const day = new Date(Date.parse(espnDate + 'T12:00Z') + step * 864e5).toISOString().slice(0, 10).replace(/-/g, '');
      sportOpen.clear();
      sportPanel({ date: day });
      return;
    }
    const i = weeks.indexOf(+week) + step;
    if (i < 0 || i >= weeks.length) return;
    sportOpen.clear();
    sportPanel({ type, week: weeks[i] });
  };
  if (q('.prev')) q('.prev').onclick = () => go(-1);
  if (q('.next')) q('.next').onclick = () => go(1);
  if (q('.now')) q('.now').onclick = () => { sportOpen.clear(); sportPanel(null); };
  // a logo that won't load: the full-size one, then nothing (an empty space keeps the names in line)
  root.querySelectorAll('img.lg, img.fl').forEach(i => i.onerror = () => {
    if (i.dataset.full && i.src !== i.dataset.full) i.src = i.dataset.full;
    else i.style.visibility = 'hidden';
  });
  root.querySelectorAll('.tab').forEach(b => b.onclick = () => {
    sportTab(feed.id, b.dataset.tab);
    sportDraw(feed);
    if (/^(table|playoffs)$/.test(b.dataset.tab)) sportStandings(feed);
  });
  root.querySelectorAll('button.dy').forEach(b => b.onclick = () => {
    const dd = days.find(x => x.key === b.dataset.key);
    if (dd) sportDays.set(dd.key, !dd.shut);
    sportDraw(feed);
  });
  root.querySelectorAll('.chip').forEach(b => b.onclick = () => {
    if (b.dataset.tev) { st.tEv = b.dataset.tev; st.tGrp = null; st.tRound = null; }
    if (b.dataset.tgrp) { st.tGrp = b.dataset.tgrp; st.tRound = null; }
    if (b.dataset.trd) st.tRound = b.dataset.trd;
    if (b.dataset.ttour) st.tTour = b.dataset.ttour;
    sportOpen.clear();
    sportDraw(feed);
  });
  root.querySelectorAll('tr[data-open]').forEach(b => b.onclick = () => {
    const id = b.dataset.open;
    if (sportOpen.has(id)) sportOpen.delete(id); else sportOpen.add(id);
    sportDraw(feed);
  });
  root.querySelectorAll('.g .line').forEach(b => b.onclick = () => {
    const id = b.parentElement.dataset.id;
    if (sportOpen.has(id)) sportOpen.delete(id); else sportOpen.add(id);
    sportDraw(feed);
  });
}
document.addEventListener('visibilitychange', () => {
  const feed = !document.hidden && sportFeed(), st = feed && sportState[feed.id];
  if (st && Date.now() - (st.at || 0) > 60e3) sportPanel();
});

// ---------- No big gaps between posts ----------
function tightenPosts() {
  if (!threadId) return;
  const all = postNumbers();
  const boxes = all.map(label => postBox(label, all));
  const stuff = 'img, video, input, textarea, button, kds-pager, kds-score, kds-sport';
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
  // short threads have no "Page 2 of 2" in the page numbers (no Jump to page box): read the list itself
  const active = document.querySelector('.pagination li.active > span');
  const listed = [...document.querySelectorAll('.pagination li > a, .pagination li.active > span')]
    .map(e => /^\d+$/.test(e.textContent.trim()) ? Number(e.textContent) : 0).filter(Boolean);
  if (!info && !(active && listed.length)) return;
  const page = info ? Number(info[1]) : parseInt(active.textContent, 10);
  const last = info ? Number(info[2]) : Math.max(...listed);

  // work out the address of any page from one of the site's own page links
  const sample = [...document.querySelectorAll('a[href]')].find(a =>
    /^\d+$/.test(a.textContent.trim()) && Number(a.textContent) > 1 &&
    key(new URL(a.href)) === hereKey() && offset(new URL(a.href)) > 0);
  // on the last page of a short thread (page 2 of 2) the only link is to page 1: then the posts per page come
  // from the forum's "Jump to page" box (data-per-page) and the addresses from page 1's link
  const one = !sample && [...document.querySelectorAll('a[href]')].find(a =>
    a.textContent.trim() === '1' && key(new URL(a.href)) === hereKey());
  // (or, with no Jump to page box either, from this page's own address: -s20 on page 2 is 20 a page)
  const jump = document.querySelector('input[data-per-page]');
  const fromHere = page > 1 && /(?:-s|[?&]start=)\d+/.test(location.href) ? offset(location) / (page - 1) : 0;
  const perPage = sample ? offset(new URL(sample.href)) / (Number(sample.textContent) - 1)
    : jump && +jump.dataset.perPage > 0 ? +jump.dataset.perPage : fromHere;
  if (!sample && !(one && perPage > 0)) return;
  const address = n => {
    if (sample) return sample.href.split('#')[0]
      .replace(/(-s|[?&]start=)\d+/, (all, start) => start + (n - 1) * perPage);
    const first = one.href.split('#')[0];
    if (n === 1) return first;
    if (/(-s|[?&]start=)\d+/.test(first)) return first.replace(/(-s|[?&]start=)\d+/, (all, start) => start + (n - 1) * perPage);
    if (/\.html$/.test(first)) return first.replace(/\.html$/, '-s' + (n - 1) * perPage + '.html');
    return first + (first.includes('?') ? '&' : '?') + 'start=' + (n - 1) * perPage;
  };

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
      <div class="head"><b>Settings</b><span>Version 2.29</span></div>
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
        <label class="check"><input type="checkbox" id="crests"> Club crests beside the teams in fixture lists</label>
        <label>Kick-off times in <select id="koZone"></select></label>
        <label class="check"><input type="checkbox" id="koHideUk"> Hide the UK time when showing another time zone</label>
        <label class="check"><input type="checkbox" id="sportPanels"> Games panel in the NFL, NBA, NHL, F1 and tennis threads in Sport (games, live scores, standings)</label>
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
    'noTapatalk', 'hideMarkRead', 'hideMarkForums', 'hideTopBar', 'oldReactions', 'markMine', 'quoteAlert', 'lastRead', 'collapseLong', 'fixtures', 'crests', 'koHideUk', 'sportPanels'];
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
      <button class="x" title="Close">✕</button>
      <div class="menu"><div class="card"></div></div>
      <input type="file" accept="image/*" multiple>
    </div>`;
  const wrap = root.querySelector('.wrap'), canvas = root.querySelector('canvas'),
        menu = root.querySelector('.menu'), card = root.querySelector('.card'),
        fileInput = root.querySelector('input[type=file]');
  const ctx = canvas.getContext('2d');
  document.body.appendChild(host);
  const oldOverflow = document.documentElement.style.overflow;
  document.documentElement.style.setProperty('overflow', 'hidden', 'important');

  // since 2.03 there's no choosing: every throw is the same, it just goes Mars bar, pie, Bovril, Mars bar...
  const items = {
    bar: { time: 0.4, reach: 1, points: 1, splat: '#4a2a14' },
    pie: { time: 0.4, reach: 1, points: 1, splat: '#d9a441' },
    cup: { time: 0.4, reach: 1, points: 1, splat: '#5b3316' }
  };
  const itemOrder = ['bar', 'pie', 'cup'];
  let item = 'bar';
  const nextItem = () => { item = itemOrder[(itemOrder.indexOf(item) + 1) % itemOrder.length]; };

  // ---- my pictures for faces ----
  let faceUrls = load('kdsGameFaces', []);
  // who my pictures go on: 'away' fans or the 'board'
  // since 2.01 every board member has his own faces, so pictures only go on the away fans (kdsGameFacesOn no longer used)
  const facesOn = 'away';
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
  // the board: six members (the user's names and faces), each with their own drawn look as well (unused while they have faces);
  // their faces: 1 red cheek, 2 black eye and messy hair, 3 two black eyes and a plaster, 4+ bandage and stars
  const board = [
    { title: 'Brian Wilson', skin: '#f1c7a5', hair: '#e2e2e2', style: 'sides', glasses: true, suit: '#2b2d2f', mood: 'ch' },
    { title: 'Michael Nicholson', skin: '#eab894', hair: '#5a3a1e', style: 'slick', suit: '#3a3532', mood: 'ceo' },
    { title: 'Chris McKay', skin: '#f5d6bd', hair: null, style: 'bald', tache: '#6b5a4a', suit: '#262626', mood: 'fd' },
    { title: 'Ross Desmond', skin: '#e0ac85', hair: '#2b1d12', style: 'short', beard: true, suit: '#3d3d3d', mood: 'hr' },
    { title: 'Dermot Desmond', skin: '#c68863', hair: '#777', style: 'curly', glasses: true, suit: '#2f2a26', rank: 'boss', mood: 'cs' },
    { title: 'Peter Lawwell', skin: '#f1c7a5', hair: '#b5651d', style: 'combover', suit: '#33302c', rank: 'sub', mood: 'ne' }
  ];
  board.forEach((m, i) => m.id = i);
  // Board members' own faces (cut-outs sent by the user), least bothered to most. Each hit moves him one
  // face along (stays on the last); stars count the hits. The Chief Executive: grin, taken aback, eyebrow raised,
  // sulking, raging. The Chairman, The Finance Director and Head of Recruitment since 1.98 (orders agreed with the user).
  const moodSets = {
    ceo: [
      'data:image/webp;base64,UklGRkwaAABXRUJQVlA4WAoAAAAQAAAAjwAAswAAQUxQSO8IAAABd8cgkqQ49OBfNeSPgIjI4V7uRcieO+V0usqq5E7Op38mGESS5GQTGfwL/uOeQkFE/ycAJUs0zddUdoMJAPcY4JjZBY0d/qTuZY46Pih79z+eKftJerr9RL37A0lPsHdUJY3jKJCksN1Y1+HGOAAgSdTwtW3bIcnatm37GVm2q919Ddu47Ou6bdv3PXnPWz/Atu1h20bbtrurKjPj3CdKmZFxxnRETAAdKdkAtXz0mjWD/d0n3zqcs2yGIZJUKULonf3UPRON2c0DtRoL+/cd/3Dn5UuXm/kcixVsp0EBG93/hRsnN2wQgI3JgLmrl8/PNw58vP/swqmjQGa79BQARu/5xm+aDmCDEICNxNL1hcbZN5/6eF8DAnaZKYCuu/3mO26fiA5CrNJLGAloHv/o+Rd35BBUWgow+82/89q6ftmBtlq2BEfeffu1d+tkKiUFmPyFxw+cOWMkimgT4OJrfy0IKh1lMPYjD584ffzkGVFcG+ni3/zEBIRQLsoZ/87vubO3qSCKnpPxxp88d54slEgku+db761FAh0ZY21u63P/uju3SkLiyz90Z62ZiY41Ysdfb8IqhQDXfcMIQXS0Hfj57xyA0HHKkHPngY632fLp24moswJMTNUcKEVF7v3adcTQQYKRH3qoJspSMPLtXxtB6pQA3/bQqbOUByiy+VP3Q1AnCEbuuCszJWt0y3X9RBVPketv6rNVNhAZ//o3DOFQNPruvRuLMhaDX/++u7ALNnb3JBIlbbru/8IGit09Ekx5i8jorf2Fcj+m1KXIXE9hzJWrWOUG6MrwLKgQmjuPKH9pYA3gAujKQRJpzp8Wbbc4UJfTAPNv7HH7OD0nUmmdfeei2sXBMzgZwIUrVlsc9m4lsbvfR22w5v6rgVNinf8vQjvYtT+QVvNwQC0z85dJrcPhWwkt0+GDODVi6Cu4RdbCf9dJr3X/gNWq198PTg+6cYQW6cT/OpKimY20+h/ezJwg0fcF3JLs4h/XSbK5u9dqBQ89rpiodeO0MsQ/vEiqRydRC8w3DcdUTd9GCxUHP0OWqJjdhFvApk1WomCsNZ8YNcmezNCqYEtGutcOsXqznmSLdevQahSzLQnz6M2rg/ENKFWYm/FqRP8QKd8YolYBVtIy08KQtIneFkhJG29FLWVi3Sa0qu6ulHn4s6y+liUMc5Piqnq6UgbXjqOViakeK13i1m8Sq53GJMy992XWKiZIurlunJWbIZyy4Pt/VCuDXtJufWXIWlktcWLjzayikbw1Pz4atQJxOXGYjTOsBLpSB9kv7gpxOTOCUtf46V2RlfST/IEn7hrCy4BSJ+6881d/6gaWljWQOsBkmxfQIuidqgDQ5MOt8hLDE6gCEBp/nQdATE9QCWP4x+eW2jBsVQHx6dHI4utlqsE1NwFEbqUaKg+3A4GbPxVDJQBuBfBPzTSphuK6HkL84vfNhcqwZVPw5C91Ux0mr8M/f9d8poqAtSkeXo9idWCGM6MRUx3Hu+kJQRVidEtPVsuqRN+W7iCq5PxERrU8OSZXi4ODokqGuDejSlpHTjdwhYh6g3lUIcQLXKFCxtrBnVytEvDvhJO5XBWcXXxa7DtHZYzhrUzx6H5cFeBVsnz+leoQ4kcAz+ahIjg0zmJ4ZyuxGkDdQHbpIVEZAMy/H5ErwoKBGPb/fUWwrhoD+pejchWAqzWAqIP/WBXOdy0C/dup4ApgHUURiOx5iVgBYDdhEYH3UAUI+Q6W31MFHE6exEuYw1fl9On92kqOkT75YUK+BJzbT/Jj9uEhzJIO3o2Tx38R8qUI5l6lju/ZYLEcVz4TnDTF6x+0WOmJO0i6qH25ixXpTIZTZm5cH1lx5g/rcqocxcg0Whl89FKyFALHWH1o/gfJPv3yo/tbgB59J8QkefL//+4ErQz+3G1WgqzGB9TyvAWgz3RFpQfmpZzWxvEbSFMdtUhMTZEk0cahnhRdreHWEesJOtVFG8Xc2dTkHEOxdcD5LsekRM4Q2iJ+e95JybPDtFfxlXdqeUKaWeNgmwj5M3I6HLtPXMBt4pEzWULcvTO0i7DjEcVk5HS/RcjbJP4/VyrssPAOcpsib+xRTESkd/tpIm12uPgcTkRO31uEvF2Ipx3SkEezB9H2yNt7FZMQTXMHBXQ4+whOgSNunC0C4v8XglOAyfNC5Hr3RaUgGsdmIQj5P1rl54hpNHARoh57SbH87JidO0UhHRb+IlfpRRNrx07gIiD1/Edw6WGHE7mKQcbX1lnlZoPDVgIFVa1Wi+UWsfFRChvYN1VyNtbcseIQTlwZapQbuHZmF7E47Ju2VV42dteh0xRYF89NNF1eGGLXe83MxUFbL3Xn5RXB1N+g0IozN0WVVUBS7drjLhRiw2xTKivUXEs9KxawYSgGlZGEpHX76MBpHErJUmPq0lwonhnttspHBnezTRRf7t8iVDpeNLwz7wTksdkolYtzQ96/66TcCcDQeF4uzo3z3gMfBjpUzEw3VSK2wazpw50C3D4QiSURI9hobMB0rtx9QzClmOfRdp5R70YdhOLUzU3hjosxGnL6Lu+5TMdvnmkKx85yNDF3j9985SIdL64bbeIYOwoc857ae//yLMGd5+yWLgMx7xRHiLG39uF/PrcApgTj6ProxTF2hG3H0LXzP//9DJkpRdFTg2hjhIrWdCCe2PdbmyCI8pzf1+jKI8gOKpSbZHlX339+BjJRqmffPtFDLgEEFSc2pTh89nf6CIFytfjog7m+BpJAoRAmxljLeuMzfwGB0nVgx7+9tba3YSSQ2mYEhPrpd588RhBlbJrPNno3dOVxUQjtsQNXtr14rD5/WRCalLMz8p316akBNy0pqGW2xLkn/+3tCyzOYk5ZO2aOBw70DE321YgotMTRIcStTz3zEgSB3aTUFYBrf/i6+24cpe4sBC1nom110Tz53kPrgCDSqCBg+JrPfP2WERyBKBFthRrMHXznhff21VEQCQ2ZI/Te8cDN164d6K4JsJv1cwd379v93nEgE8lVIAemN86s3TwY4uWrl8+cOHzgKqBgm44FAFZQOCA2EQAA0EsAnQEqkAC0AD5hKJFFpCKhlOl2xEAGBLGEOAC/oXZe/tCVy5T9Lm3x513/UeqreP/QM/TbrJf3E/cr2g//VhMXHbF91MiGVzkHt4OuVeQewB+fvVi/2v2f9PH53/rvYH/ln9d9LD2h/sB7Ev63JWwvsMb1gtycuv8VqDwjdbtF8h3/rdodW9Fw9Fa5ib8PXTTTY0UiQ6FLvHv3Ih7fO4pSjVUYussheYlefUUw8uga8UZutn3PN3TvReyNeMTHN8rlcdBzXTOh+BLoBKzIxRtQoZSlrCxwuzU281DgkSAGRwb8J+oTkuPLpm3kWTiBLtckX+ymMR7mOEWdcX4rjvYajgRqb3gFDb3HFOc1g0+og6BaQzq2XMqF0+9TL/nVfKfLipyz09kEBXcQ0OdA9YNsIL8qVKRJLLMAirpJVzTJtMieNpimYvUT2tkahcloeIu6omfYR84XoCxBTBOxoN/7jpd4bnEg2SgsHoamv4KduunTDxD0exMll5oASlcW7FMvRB+Vt0zismEMuD2dmaLf/soOGJenD7m3BF4c9gKJuZB1/0sK56IW7+8xfGCkRgYC1+l2ro0V+RTREA+t8C/OTpO02rFLNEANU4U87xche3w8POfgG0L/6cIMOwFhCvBQ23eJQQwe38ykSLH7n+vFV6JylSIdnV6lv/qV44yo7vM2v/M6iBCRdnP29wLZbOTMAcyPc6RwtOvNEjd5qI2vz/CUETuTSDCi6sIF1kGZ06lqLifI6Yjw/Z8eZmQaGPH4BORBTSB9HDF9BrcxAwC/3E/3SlI5WZYVIMPK9YMn39mh8FUAAP7cLBD/53nREGjrlUEzUSAxM2i5qBEhsxrvW+uzd5qlKlfiRw7eWR6HauymAIkNP9t+5alktPz6kYqTqHSApZv2nksUUdo9nLOMcIAX0FJ15MetAkSst6S/kYb2/PC/bXjlZYnw4HTPPwgAgT/yRrfx35eVqj042BGU1SaG1NnxMt3nrJQXa4xGwuX2qcsH6CIOuDydN2RzVlFWRsBTsnGj6Ur+B5jFiq844dz7kybkO1dD7S9zWlIMU6kqk32hHldzfHcjil7JuzKatckaIJbX7yGvoD/rzDXvadxAoD0IQ9UnP9vD9nFBEe+i7lwJwH9wSSMRFWJjAwOcWtqj06lpMEFj+Qf/y5II7XlWd91m0Xt+BspwPhIPLv+0oNUh0zAjv3+mgfOe3FHh1XHj/3G/zxBOlrLForRu/fY8sbJunV8X2oe1m/04V4Yu3OwOzpVWpqYf9PllZ9zNTKIHVxG+RfOLaH+f/nAg20LqEyvKtw9Rig2QqH/imLtZfXHiFikaC9RS2T3z2pjF2ue3+Zp8Klsnin/pG7M8MzIecEbe0kZSUTAbG6TVEfTH0+UkUcIKZN8XCPa6FGDDZsgpXWdUxwx2uDSStsaMBNX8/uuiPxrlwnEuT5YrWRXzPD8qM+DjpKzguXKvunpd/W6fxaHqEmA64BVBWGNQmzoJ54I3pnGli/SE2peX6wTOv3tOOKdK/ZrKurTUf37ADKk/7gFAbbWdLF13LKarWXWvaYDrJw+/arKunYCb7YBRedmnJzyI/xHptRidorm47bfCieII1Q/onKzypfnzrrFmyukjzv9fhxBthtBw3LlpRyMlS7qQE7ysyazB/wg1zDpcxv9f/RL9JZ2eNqaT37yf/vUjGF7XR50dXl2Spypcslh1eNVdU74EkBB4bJ/8DPvUklw4XXWpy79IUzvWnd4zAfHhNx0mWFj4Fkh3IaBTg2oYoYMJt9Bzq1al6UC06un7YvZzNWFVbQwpVLVSSYIWuf+1k5Z/Da/+aDRAFUJQXyc3dWZ81ZjO+a0qjLcRc13wABF9Em75gxjEYf3lT54bL6Y+B70mLqO4MVAMmOf8kyO5nR1xG2mLHWnrS7w/3PHkJMMjHv/iLR9l3ZcWaUfuOpKaXkqm57xCi1O7N9Zfh+utuS0yF7VRuAMFq+WG+5wNCPoLbMcMYcgNt0q6zCW/As3vnAZw7gzjqmWY8mm2WI/w7g7aEFbyttlA5QGcagIsMgw8GR9hrWv0Gg+eIOk4eGCJm+a5kt1Z64xRzin9KhatjOYx8eOen9w2+E6QhcHY8TsntBqeuGT5RPn6pRM0dM7PHXkjU+OYuc26JjpPBG0ZlP0irF+0Q7JdziNhYkc8pY4YAgJgltjuIhGDMcSiTC5IUeqYzShxjH5anhrce9QrgQcIDIjrDmXQmei0D50YjrT2DaJTq8x83lD/47NkALp8uc25WE94LGXQZGiJEjO/mqyLEXO/bIKQq7jqFFN9opLlHv1vP860Y9UwnBLXn4rh2JdOrf7RoXIhpRjjxxR7nGPXz4r6EN2UgdHw0Hw/FTe4ODBWPKRltLiwvv8J8KIb2oxueh0VL+Etq/4m0RvgJFvGK3E0qXW3+bcKvHjN3Fi8XYEoGVR9Fzal0C9dQymG6kJEWOTqn/OGBxMRS4BCjDPIrYjnk9ma9mIdGLfNSHxbJwlU85ONcUagck8VJjQBX5tr72rrRj9s62VWFbncYiBbFpfBTXYN/kpCuuRgz9rKbgIFjm9VwrHGZ8OqIY+kUDPLCVEBF1hRVfMH3P20sY5yArRexy4xQJOzfTLH73v/iCKI5cVrw+HQEfmYttAE3lt8YNRgTxTuMeZ3dIEJCYBbKkcKSoYyHYKYsEh+NPROthGWDBlj/IkHpaupLkiI5lakG3FYVvS2Tw3OJbLUl//GZWawdBYggc5JjPhh8Awd6udc47g0wyBoiVMJk6Rl/lOc8SoosZMK2Nnn9xkzZ4yxhgGO8+um3XfhD1LhkcnBjTpVchPmc8V7qzO6tPKFlNifILVGXZRwg+sEbL9k/Z41A3jh2v9eb9Rwa676MeOMeOwP0fENfRZUvY7HWOo9TIMBkxAwJdgjxnBDyQkL/iyZU8wo40wqJs44XI6L2h21YQC1MuRGk52aBcwgGYDLwiuQ5/b0lqeZdrWT99XI0BJ5pNclXZjNpKzMNf/O/xva+uM1CUW42/Q9/bRIV+/+3nH+SX5XxF2Wms/cORZxJq+dT21rDuiFgUTEF4Cp/aTAIbiX+OOi3ax2RqOUef6sHsRis6wR23b2m8whiLlh83wdzQQGivQP5bGUOu+JLSIoE+yOko2jcUIpZ6hbkfbBVnU14fSbbMSbJtUIOsZVSGreP5cX/NeLOvwuQOohTpQbDAVcvUHlHFI3NNv2Vd3YejOVuHr9O91uWlq+oWy9g2VCmlO4tS8IjTg9U3vs8tOTGFTeSivGCkUdR7ynyEiJ5pFDSrkce4x+tTrVrGhp+7XrkPs8Sj/KKv+W6bfHFO3LNXiLcyVBbH/VIbA58VlfTz9FboIh1GB8xoqSJ+oczOCdhTImFveQ8I8pHcWToMMVP3nRDx6f71dtqOmNuklmEtB0R7yb1Wo5tpXJOgL8O8/OaGiAPExMrsLFcoMRKBZGCRH1FsQnuBUf/Uf+zLtnxtyoZGLbofmY4Y3KZduKE+rd9KAVuPN98D1IoEXqnk5/J7N1eImqPDQCMqExzoPbT4KeHPsB0sktiBf/7DNwlzwbR2kTtNLaDY853t+xbw7L5Q06Y4ddJoYQ8MgZDjdPCNvLSYbHRN/72G4By2FvwGkg+haFdu1SMrfxM3ZBxGzz50DhDsfR8QpnrHJHBEanoJj4eUSZuFbulqpMgnM+nS0PNAWdjuz5mxziRHW2hPDczG87eD9yzDvzspbdiu8SWg36LbMFgn9KLYZyaMNdOlI58ED7bHOUj4g93gvie6RIHxinVLJ53Zkoe1sylN2XJNzTAG8HvdCMtJ56vx1+8W2wC4mROnUMXgY+RN/40vdS1qg+tDRP4wWxOyCJ+GeZNshhOFswSY45Ik/Mie+PMc8nJEoGUjlRrwcD/9dMGVVwy0Uf3qYHz3p7slTeG9VgdFJ/siQoFAIJ8VDy7u+zJk/Q5oT/WDjQu5wYglAFeZG2PdwjZV/zaxC51G8uwL397k6YmlD10czO0f0rTZ2+251DRYwmysG5rltP83WXkD90261lo6gFnycjjBMVOAlhFfhXgPxJNuFLraNCrQ5pJxuo9f8a9uzqBab9FpKDck/StKaWBaqNh3AKRbVXA77m12dSJk9wLHP9QA5UB2HltDyeN4NmOrBUA4U7M/vFv5v84w2LnB6Fy/rKWU9ThTrVLZnXN66W6JfHiZIpgUhrkEU7tsJQWfvwCp3ejoyXuow5sfShpgQ08fFWxh14Gwudi+FAO9jXv5BYkTSTGCL+NYLevxLk8gRR2CWl4xuYf60SVSdTs/Q8+pGcKfwPxLT2OObLp0wZ/Sqv32vhpekpW7PF41uk3mR7F7PUtf+/o5xjmiW55FunyfhCcm2Lo/3bpB045WH4/0U/3nx5wWTa+jp7d79DIf8eH//Xv//WhP/9t3ItOfV3auMeyj9vwjkYIpZ0kQSp3fm+i7nURUU+hpYC6OCBbtvunEa64J/HbmyMrdpfS68d9uOmLpgwQB1rGzPWsSXa1sObCax7jnU7nHnbZ5hRa1H0QUS47Hi+7WrTLGiLG9/Is0RB5eBnR7hn7OpBBJ4Syn7MB+A7/7R/fPAc6lbh9FZJYyJtD8vtM8h4N2xBrcWJ/oUsXjd1bnQXM1UTnNmRIsKJRO7zR+60Fkpcr7hr7oOMePR5JKMDG4LvNuJWgMZFHu+ryYZOLO6WB9ogV9+GYqrcOFj60PXLC+w6hQJnxgi6slLEPJ2559VbnBXA1h44Ky/F3BgKTmlnH50pUY3IVklXzYW/iwPg+mR0sXAz8WI7LbtqY217rmRcf2p4cJJS6ejR5KtS6OuKsvTh9C91XW2yuD+CEzQeL9MzH0rhefmDFlQlqlap/bGhZbN+umAPDP6E9KN6A+FFxz0xZ56kZYaZPGEMOOtfrFe5h+48tJBkY1efSS4je++VP+jWEwf46U6DajaB6VLLrouOIJ0B83teE0DatAJVuv2i6ZVVsPpjD2KF1S+E6oZgprXjAV3R9+Ih27PFbZvNiielH8wGAhHUk/VITqUxCZfWAXV6RY/O0a5HCP8dYnKK6m2tjKnDnjvruq/RVeere8e/aYy94enbEobiop/sxVukL7xkhjW2u/5ltWcTep+bl8vbcdab2Nn+MhJtaH0BArKyuVvpD1hroz+rJfKsviCAlxN9FWd2ghgF4TJnS+PSyv+Dlt6+qxZ3kKeWf2Wzn8lSvEtYcSGHO0VzG9vZ0SAUGZoni0JqJx1pmv3OoaMq/sCgyjm7FsnPEAohjjfzlntwHxqFf7W7546AsusYagFYiHQ4f5J/ZNc4G8fPJmOZeH4d1IQ7/I1HZUTGDF2xgBqfJkdNZgMfC3EraCmCe6xptAOYq873iLGfW86xkQx+SeufvUVCdyaw6y8j9hhNfcJaC9Oj+HAzYjaZE0OWGin65NP7DrqDU+fFq9bXK0dUlSRevti+ti57suUGZvawUnWOJF1PYmtUP62NrtbgHSac1yjM+pP4loZJzohlhKhNiZSnRGw6TWKlsnM+b1ocUE0hCGUFj2eq2lUz429ZmkSLkU4xMZm8D8bHbquxi/HPqcxWF0Oz0cevOpTxq7+Eaksc9IGfaKj/fJGVjG8REWkVcdj/h/XA47Df0uDgBV6Pv1jIPKO+svX/WChc/gnLtmgY9dtKx58d2trqRgAAUHyM3j6zAXNx5TuM45HeCRWoFqoQYQWLExqj/7Pjj44pyDtw1q95hIlSm5UkUSjlle1B5kVFmOsZoEBXAF9Cjq4F3Q5lEADMzuMeml/Aoe+zeHFuNLCkbOUrizBzVJScoNa71GdJQwP81w7um5Q6F/686PfpND7VpyYJ9etrf+HqXehQfSq9LkalDOsAAAA=',
      'data:image/webp;base64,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',
      'data:image/webp;base64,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',
      'data:image/webp;base64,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',
      'data:image/webp;base64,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'
    ],
    ch: [
      'data:image/webp;base64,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',
      'data:image/webp;base64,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',
      'data:image/webp;base64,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',
      'data:image/webp;base64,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',
      'data:image/webp;base64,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'
    ],
    fd: [
      'data:image/webp;base64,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',
      'data:image/webp;base64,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',
      'data:image/webp;base64,UklGRvYYAABXRUJQVlA4WAoAAAAQAAAAkwAAswAAQUxQSHoKAAABCYdpJDkSYzh6f2ryD3gtH0FE/yfAlt1VVb2eAKrKrH+zGctF5mLE3sxyHpxZ6oFJOcaNX77DXXc8MHO4Q/4PjnQF8ouuB/BKdTQiIiQ9kXaxlJSZ7m4AJx9zbxgK2raRXP6wt/sPQERMgJq9sDRWV4JcyU922nGvLW7gHgs2GCbQ7HccSZKjdO8JNLzx3z2t4dS8ti9m1oGICZgAT7a1KZJs29b3qygak2MwLWbYjMXabad3EXYFmHmnIbeYGQKcyRiUROT/E25zhYebiqUjYgIQivQ7ap5hLTUemsuUVXO/cXVu4HAviHZ7q6UQKX/w9PAkaUa7L/qXAiIV1STNGeIc8n0dPTvMJjZs7j887H5xzvVBr/xhXOdaGCd2tjLCVm6Tp0ik+ogAFbcCfOrptKgN9mu9F7uJLkRWLz63oGA+Xhn/UTfi3PDK1BIiXTK46tZSq1evHz7rRfVa/8GTOokQF5OZZxbD4UL7Ow9alKZZyj0+HS4DxYVUmOcHQeSDyRbhk8Pe4V633n44qCkiAkQErC1bFuV7ZLUu8uy8kVLNzg2qWzV7vYefeLXTrIe2/vDZoN7u9Ztx4Hn4aGECIBDAgtnk46942qxSVLcX9geDTzx8/OTh7u7h4zZzFEWBj9+cFH5DAYt5+MW9Gs8WQUPZQiqIVBD6cTRdUHvQa0XlBEKK6GJ68q1vzmOdeHlhpEKIPD+M47hZTzybzlZacJ+5WF2eLqncGaQXmVBVeIr8ehI3ajZJykWuBQCE4kCsNoZ1p+6XYWRXlUBhPWFT871+R2WT1AjWEmILw8bx3uNBmJ7lvHGeF4St/WZi2Le5lIxNDsLOQUsV72Z2w8hvJr4OD552yjJNDTbdV34UmfOx3rTa46d9pVZ5qo2gAkmRH6fTYrO8zsNPfPbj7XRWMqrSU/WWb8GbQ/He8262TAstqFI7H47TckO8qD0Y1DIt04xRqVJc/++//nghGwLyOy2llwZVK4sf/zjzfdoIq1X3sFkUjOplrjWUtfeOyG/uPn3RPs8YlWyKy4vrFUuosH/Q7+931XVuBdXMbOqJvV/Ue/akHRXz0goq2wuabSKOFD1uKNKLEtUuMIFnTJhg5+FskrNIxcFTtU5PyX1hUJpbRvWrsNn0+H4IxOpCPLiQeXF0VtwLnenOPoGcIDz53jev+R5IsTDdLgncSMXFD0/sPeB0GbYjOJPNeChMH8wzkwJOlXCnFogP+fVoVTC5xEt2n/U8HyDlQS0TlwBer9OP6UMI48n+ROBWIX/vZUwfgIJXL09LuJZAnz30P0Dw/IuXKTsH4MOHMdNdycvPzucCB0sYF0u5I4pf2rGGk6BvLsq78ZJkPtTsJKC8eL26E0FxpT2Go835jydyF+X4l9//GMRRhOmvp3eiZ8dH3RSuJhlP+C6kLJNr6y4qbwp5P5L4YL+Au7g4mt1F9OxVnd0F4Hxk30uip89bPlzuL0YFzVHt523fcxmp9HKBuZHx4HhavL1gLYmCm5WQ2xAmHvQdzguC44Qtv0f+izczC8eTH/nvsXw30+y6oP+y72mNVCmQ2wjtz34y1pLTmWa4Xg0eJSTJj64L6zzksxLk1uXSwvk8OcmN1Gt5IMcJYHIGOSSB6wmkfOg6M+I6AArvOUxDn5xHvvceplYP3KeSxNOa3Yjgvu5hpIW+wP3UfdlJpGKlxX1+tNfS0nlh3QcVMGjDubbu82smkVbDuWb3BS3WytmiFOeRl6iaNr6ca3Ed4AWauf7VZWndZ8RIdvHuooTzZVl0SIG+vsis68TMdccoIuHgac13HPRcEeiW3AJU70XDcxxr9kF86yNV81k78NxmSrSt2tutz08n6yh53IsdR/ns6cFXvtqxi9f/569BuN+PldvgD770Fd8AvefZ3jrVaCS+2/z+7z0sAEHS+9inwzWguB2I07zmHiBEQPzo9wagWzZsh24DSIgAwOt+9TkBgBhEgXFcXuTZp8NbZDXHpWwHwN4X27fA2rRKbIv1jz+gW+CyNrfbgr/3QK0RE17pbUF1HoVrIOFZAdkOpPaotg7e6wW2RIoOO+vI/vDcbAnwd/vrJHsnLyLaDlTT+wi+Gj9oqe0ATX8dIb2pt/0tIVlHpCS3vtoSPO+W6u0kZI5X2BJFAHgHX/l4kr+eldtCeav+2UeLgrXFtphpgBqP80ywPXJqAer+6W93gy3CpgIg+czHYrU9iOS3UOuE3vYAzj0AvMzUNmHSAIAsRprs1sDlrAEAJvcahWwLdjaPb4FbTwTbYnlRqnXJq+1hcVbz1smDcksQ+3KyRmtgd5eyHcA+vFQy3J3aLUFu/iAjyc22YG8I8sGVhmwDkt8tKDcFtkLJzrYEf5QLbQOYvzTArCN5M2bZBuyyk0CWLPod0BZgVkQCinB3OxguAJl1gMFAKfexud4ClTNV890n6XAFjIB8Hihynh0tCGReqJoi16UnEZBRyNQP6q6zw3cN0Enar3Z9cpro46VHEwkyvtFwO2cnMQhmLG4Kt0k5GceYnQ0zdprNfu0DRhMUo6V1j2SFqikCYIurX3Xx/sXZVSHO0WffmOx89iCmcvnrN/veHZiTt5lzRJ/+53f0y+d9nzUS3KVMzwt2DXQ2PNX/jw8oJjXiHm2F8JFyFxTWPLjnJ0nAN048cg2XNwvgXGZWXGPzux0nySaFc3j1seUEsyrds/xoeHFu4Npy2SE3Y8Qxppw3wJs8uIaX47UILG6RSdpwAyBuETsyiRvnGm615sYHMk5mPDeWXYL8sgHu+vgno6IoSnGGKUYKjJc9/qe/+u//+c/vzawjxCwLkBvy7/7ln//ZX/zdiXEE6+sEEc3o7euf/+DMEWLT0517AQLM5Wkm5AAKdv/wK6GEAMDDXy8FLlAf+9MW7u/yaM5SfRTEX/pt0L0hcz2ycGDQ3e0K7q8dXhT1yiOV7Hu415OTFVce+35M92t5NJWq44JE7pUgOxnqaiPoI9x7qb/sc6Uxz19TOEQvH6HSKX1zBfH9Z8+4wgjh4kYoHu08LbnCbHpVokAOdlemsojyoxE2UXRtaKSiRKic2o0gHZxYVLWMb0psBquj3FQT6/L0xm6ISPfAqya/dnRAUAiY6kRe9YgEjQlBsbwsfB+VS5Z5bQIFZ8sg5IoRo+ecV6BkuywERJVis9llwVB2eT32IFVi06vrQlA4T85TzVIVosvh+TQHbRrs9Y/OLEs12Oz8+FcjhmDzyURkhCqA8+nbn8wCVKT4aRiQ3TAxxeT0V5ddQmWSdHyI2M0RNvnk4s11pFClAoohDNkMtmU6Oj+dhiGqlrK5ERGKJ6bMljcXV4tOhArOr4/mVngUy3KRL8ZXlzN0FKrZnP/g9UwPzCiIsGidz8dXwwlaESqbcPGjr/3qrtMZjVz4lhiri/liNBqmfjsCAJKKAsC//FoYxgFBCN46EUAsSG4JRNiaPE/n0/F0hVrLA0CEKhfCfJGuClYe+QTQGrZCVhtdFkVRlKYssiIrWUUNBQBEcGF6fnJ2fXnTSiJfrMnTLC1Ks1YEQkJeEMUebhMEThQi2NnJT39IUahEdKYNBYHyFRHekyAQbDpWUDggVg4AANBMAJ0BKpQAtAA+bSySRaQioZcaHoBABsSxgGT8KwtY1we2GvBf5aT12+YD9ZPVt/z3q99AD9Ves29Ar+Kf6r03v2e+Dn9xP209of/8dYBugHuQtBuSDWh5R0sHfd+tvYF/mX9Y6vvoZ/rmo48xm9yewiGDN2ikz+9a+Ld3h6jfUiWLejaGzonndbjKFdrctw33RQva44MC9q7S/BDs1rWLDaZH6SHE3vpFPLeX2bAM3vcazAtVSN94w1XrJowWYfXG1X7KxUn1ve/hiSJMZDw9BmoFrsjkVyOUf7TQBL1ui1wuyc96pfgmlhN12jSV7a3kIPTjRsMNI75QWUPpozuZPgUgm3Jco7SQ77k4cOmvMbFAKZ6xZ+qOrc0XS40qtx90BDj259snNZwA+Rc+7xM3F1MHowYTS6jR/sVn+6b0d98ZbzWzWIjpVre1QLyFwZYXha12NwZyetcZ4pvLEBRK0CV/YTzaNtKA8Cv9T0EC0+8uFyRfBuosxi8Xnl0ZT4z0Fa/NEqkcVMeSsjCEmO/oj+hGCFlAoZayEeOIqdo/ANVXzHGBZYWoj1Gj+ebzDb36c8KlE90J7tdA41lV/hYUTTMh9l8pJoZvq8VM2xh7YHgz110wK1roEPbMMg9iwap5aTlCB5EDjkCZOYR1ZAX0Pv/5XXBUNC4Sqw2Jn76Om6vCOUvWVt1i3hnWf/In8yp8PpFaS6/PJ0LDfctiLngO5/7mT20fEKosgA/eHpHMg8q0lpXqaQm/9U4IcDSetBiyrbvKALpBw9lsLu183DItJqtVbGA05k0SakZ4vSyvVS1YqAd+jJaF9VYlV4AAAP79Nmnn70T41FN4koBar+LyEIQcvWIZh5twUGFU0K++JCfnZGJ2jExSJslC4rwPpf/UN8+iykn3cqM4PXZmqwZWO2AT2g3mspDTy2W6Z9XWHS5gtqXaeBClCRVyHhYVgEHoyakiNe7wl3pl8uIZi09H/14h3t3jslke+htIShSUT9TyVVd+tOZTSMlN2GVxnI9OwTbe2/LUiOr+3i5/O1xGNumuxMKJ5WpNKjBqfOBhtU1OloGuuZqi7X10Y42VkmveJZdyf+HV14ExSwOjT5A7W5QFYcSot44Je/aOcQX3MWb6Y4P4h0GpemfKT56tpKJyoBIdGtjHqsVMReAgvDfrrjA7LBGS9R0WOlQVkQKxGlytAn5c3Nvdn9z6XOvPb1ySFGc+/zXc0qWPOQE5h68ev4HNKgB0JUvJGEgZ4Psqdew1j2717xgWk5I7zTaFtRgm/J7ha8tHkVpCAMK+gOHzYaQotyWlTQYjSEc2hfZKMBPktnVLkA+mQIAqEX6QmXwdwKOUSysXn/PFiKd/Eu9Ej8O8/h8/pRyFxW4oruIUCrlb+DAP32WZZ98Y8y42Q7s7rJJeVph1X5ikMhlqZNKs0kqalKLSFoNy840cCtcPQysgAWNe7glxnu6ZqbEjNpQycfg58mPHPlD3ZcY5utO/95u2bcoeIarSO7wYpIgqH2DrQ+3pdLEEAN440jTteICJ1jUYoa0sxF9O0rfHaqnqSZqRD18XXtcx7s6yGmxqNV7Ou0f6scpJDiZ4eaySgA46G2dRdqSIzMWvBmWS3C0gmqeARNw8ZxADfLkc1l7BTuFfzEqcwJkZSKXw+sYrEFcEe0hOvD43Q5KSLQJqDmh9rxScxjQJPlxO2I+1OZ/NLSNc+BWQn1pBXS3AM5C2HAQanpqa6vF1PY77teE2PdWw/IYnUco7kK7cQX57+q5YIhlmjlux5S7NJX6grcFUzOE+9Ld/OLnhviNYc4K7u8C3w3Dzmh9JKIYuzRafoV57m8nXjXvAXq5XnDM5W4BBk30w0+uBvaVKUoscfDBsTWexWml4tXBW1MMKTjiiG4ERtm4jcIMH9Iu8bdl94jPE9Bmwb+kP7z5DTIpqVU4oxhDFeKxEIxbq/eILYRZgzGae9EbSOtIEJQDlcH/sQufvn1ycqQXFbY6Nz5sbgA/0iJZ5x1bbB6ygNFht6egGdjkqrMe6/lhOE2TNsEbtAcpNG6QbUcphzjRXi6t/zjuHk5SqtJy20QbZZ6RPaXauTzmXSAoq7s/mVE5Thqlx6Q91zn5CmMuhctL0sEB6TR/ikqfHFBb5+/nBsKPK2lryHkct0a0h9halSM40Izq3bIYnnxASCvcmNi3vY27nWn0f5NC9/PZODbpKmNowluqpWSPRgHkf/Te3oQDWX2R7LvGeiGQijEyobwrXFPDH8hFls6CBGOXCdy2cOKnnPyjCyY+M2NHXjB/3VCgbkxLSQiyD9JppkIxs62KYqJYQUZJo7dWqnhC85Ff5ZqmczV/JTo8sD/9m8KhVxu0jBkPL7Zez8rmQdOZ6X2Hew4kTQJmw9CeMsMvf8MccnrH55BcWfzNdV/bimhplqHG68YEJcKpsxZ4DXayB/vpNa8zZOeL1B8yyy4yFDKV3PuThG4aRIaUBtph5wzc63aug6/g/MXkLq9Gq/dgSs26z0qb6vn+34SvwudekjA5G1uUueW7bOkI2kutkdkmWCwOEH+wHmjlI554GYYBaYlrmJZWCKnfy/caVdwfPBBQcThgh21u7zsbv3eHPF4dF57mt+MHhZDJBnc+x6wpT5IXolas4wbrqrMx4WwkeBikxTuqpZ/RCUfFfHYERtfK+i3QoDt4larw3dUU0f2D3TpgaA/jbhDzI/egoUGXtavm02zFJK8GIhwz1pv8eppcv7Xi4eeyK6+RE0KGZFfY7FZMIzfuRM78pOeGo6m9f501+bKeoJ7skLYMeddXjci0fMS5lNNyfUVLhGkeaCtiZGkcJsK6zKqZF8mcgfTxh13hqYIQqLiSkkUsLgiSlfWA5h7YJ+7hHaDAas+ScoeCa8E54/jRNoY4XLMDAJFAIU/DK0mb4mRQnZsfppLSwdHORPcbzJrnqkA4hOmEMwc+pGQGZErSLbvljo0cFqIauBdvVG5zU2WhteL1QCbVth9hBGPVfmhKTUwSfqwLJKJQqHfh43Sd8112lbKrW/9nkHJ9yjd6KkBhwbHjIPO25tziafNAhBPax38JTm0oW8VYWIzJfoEbg6pXS4XLmNs1jviaqONHoXXSi23zeCW5aaTeoNCKJ85fdEy3Kkk6Ty3EwYmxgAeEPbeFvQ4tusQ4afmuBI1VAor49THaWKAJ83d0+Je6Rn+WmEYEq0uv/PlnGnMkCgQi/IVdfeZSatM/TlCuq8s8EqBai+uf0ELbQpo3yTlDNq6/UCABpwDsI+L20KaAUvgUY7E3rvv4r86oYz3gbGIJly0ea2qg3xobz2TPC6H+4/f6aiqGISIIhXSjNoP1KOsuJJ8PvA/ZHhqXICLk41btHqz2mEoXl+ESVVy1MHNDJUjbkTZcdt5C8AcKNejXPD7faA9a/5P53C+xBQRxTn5RLYge+CmtzqY8Wp2lfIwOcc9rJO1OiN4fRWUoYp8wiwa15R1rrp7KTbpeNgYx3eZ556DXAiTqVtP8d/2ShZnvS6eizCx+UAkFu+2GysfY1GoKaigrpgOsu1SzjeZE7uuwGL645kldslkLqmLOOeSI7pDY2sQPrQpz44K7KePCXBQqANVYBiC7biohQXEt00ORWusXp8wDtt23Gi8f1Pj6ga+cmWR9WtTKgKZ/Yq9Iv/A/z6fDxfpgIgzhVahYSUjg6ZgbbRb+WpGL4A5v4QSX0ffhw8SlTp7fY/3HruS2wUzjY8BrmfSoog0MkfQtouDHpY2QQ4IyjmqIV/k69f3dJmOe9OdvvdMETB1wnJjP39e7U0fPHoea5yIFVevE7xTuEjajBfaLwNVma3xg7ST7grPIi114mXNC69RZMyGUt03/cXL2qM7uZbnzqUidVOippMNCjUf9EmaMO3jT3rMCjqRig1129kM6QA6J6Wr8tLzbQET6c/B5H6qRTtwCVxGnnigaIBXxkhd26PlTqdtTzSCbLJUUY/g8Pomp2Zl28ZpF4MdwSUGYJs6wboi5PkC1JiyqbMFjbBZXSA4Mff0n/35SOJB24nWdNSqA0aLUgYyxeIjfy2VcV7CIzJO0CjzZez80EpFCLH0TH/6hBxAPPqkoLN92bBwzJkW65ARvjLk5MtuGGSH/5Fm/J5zLPbKHzGovHg7uv5onvXGKKtwHGhL3/3RGyY5O7ZOttlqp8Ud0L++PLukWCpHSZ3CIJwmkFRoD2P7TnDPzk5FPUMdJuX1fw6T2mz53yifw0BrYb50gHFBq6ZvTs2xrPfIUkFJqQS5y2LPC12Rp2ws8BOailbmKlJ+EyNXn/CDsbb9hyXUbWpdTpvsCCDJRIhj4CMV2hylpB1aAFkEfKvaVZ1yxjqmgXAl2hvNilgGY6FVaV9qxvTTn4UW6F39Hgh3nI1G6rBDsqEY354w8r6v5edBEGM36iBM74Acq73zguE7gmhvZ1wkxo5fs7/8ZktWXL3uACADe/HD4MjOFFjZS3tr66Kn4rh/wHACNvMHRbK3g+jcshXMAect6GEr7jOD1RWoAK9/majDuZ49aRuFTOL9bKK1jUEeNXyX/9/ZKSUd/iJQWFp0nnF+jp8nreIN7bBWZTIGFV+jvGrZw9USrYS3cqCnEtHtfk0WzE14JiKiGYmRD2wHpnInU60tYpS8nPxSuWLqFBwuavIVV5+cs/IPHlS7GIcpxLEbFUbVSbTpCRU3medyvhvkK/kdf/9q9iBR/9IAlWQBM0PyZWIwyS0kAAAhHgyEYQzR9SG/6gB6ccp+OgMxFWxcQeAGWmSMLbJNjcZ9wCHfeYgb6+Qy453ALxv8CqtDhh3IInqDP95Ex/eXWXkR3zu2JZolL7X+Z5sEupu1MufOo0gFbTbOsgMiRkFHV/+GB4q9FXlb7/svJ0efyeU3NrtCsmYAAAAAA=',
      'data:image/webp;base64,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',
      'data:image/webp;base64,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'
    ],
    hr: [
      'data:image/webp;base64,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',
      'data:image/webp;base64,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',
      'data:image/webp;base64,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',
      'data:image/webp;base64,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',
      'data:image/webp;base64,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'
    ],
    ne: [
      'data:image/webp;base64,UklGRi4cAABXRUJQVlA4WAoAAAAQAAAAiQAAswAAQUxQSPkJAAABt8egbSNJ6/Bnve8dgojI4f9suWeNzFzyZ37N7wmGkaREWmAL3/wTBtS6SyCi/xOAVEqUZpmLe2KViHgHMM5kb+iDcaX6Iv2f6vhE73fQB+QdhLwCyQNNAPJgV2Q2RgZ6D2ZmBUAGHNNddgLP//8pbqNt2+db1d2SZVmGmAIDoWOYDjqZmZn53B3/w/k6l0z7c8WwZmamYZ5J4nAc2zLGlqWu+i0sybbUNeuImADGVkB9qjbRmJ2rZfVm1tlbu7OyCaCssTBlcXNjHyQzKl4GFPMXLl9anp+bnPC1nNjb/uiD6ytbWrh0dXGy7vbatz989TY4A6ssYfjFi4+dXT7/2EKr5pWBAwd02u12OTuTRQXhOqv//Tf/3eOosOoRGNmlz3zR08utZpFJDGkgoOz2ooH1QtdnW//zx68TujHgMKxCJICpp17++uem67n34tgGCKKZhRAt9Erf/rt3a6o9+OdVQELVIKA4c+Wppz9zpeXkOG2zCGWnR/faXV9Mbb369vtrHcA5VQBu8cu/8PJzF6ZrjHDZLQN77U6YaGh388Z/vpoD0rjVL37zz//F+2dqHo0SlN1I51E3Bld4uqu//pOv1EEap/zMs1/ztU/NFTljGEGUwcwsuqnHLzb22z3Q2DTPP/nk4lQ9YyylKHXLYEaUcFnu3cEj0Fjkjbnz56ZyL8ZVptCzaERzWSazorDdfdDIqXXxxatzNSfGWFgIZmbROycZEbODfTRifnJx8Vwr84x9DNEM5wTBZcX0wly+uYdGSLXmzPnZIpONX1+TnJzJFfXm7Jxbv49GhzPnF5u5JKpSpRnRzEk+myjWFxhRqVUsz9UyT5UakkmZd05y7lc+60bD8sX52dxRuWZWOue9nNnVL3sCnZ4x1Zp1EpVs5nOHEXxz2plOLZ9/fDYTVS3vhFksisPtR5x2Pv/kTKbq6issq/Wu346nVCzM5c5R+cqz2f0VdAqic+A8IoHe1xfLcAqifngQSKR3c1dqdnLM/HBNKBE4d/6iQyek2Ze+2FkkGb74UvcPXZ3M9LPPz5iRTucWv3rj78oTEHb24pSPpIT8yc+989pJdItz006WkujlH599/Xhi8tJC7j0JDXhRLLaPJfIrF2peSkgPjzJHebzO9LlMEum0KMOTT7rjiHx5wkNKIrhYWjHPMcVkMeOcc6TUkCt7nGscA/va815IKXGKUcT9xlPDyS5/Z8s5jJQaziy4eH1rOPPf8rKccEkRJoXD3v8xtHj5a1sCkVIzj1EcfLg2HLx03ksuLQR5BYs33FCy/PJM4cyR1jwGwdo+xzx3teYlUiuwvHsXDaPtg7okl55o3mYOhxL3izqI5Hofeuw5bJj9/YakBGFe5VpgSHErNCBagnxJtmNDldt1F82R4jxIcQixOTmFQlCKpNCqDdPLF7JosWcpwsesGCTu1icDhilJUq0zCG6YjBiNJDsu+EHm9rMIyKVJcXFR1kdMllmUhZJEubJZY+DUpkBYovBbd7qDZrY8EJOVHaxFN2BqC4EpUaaGGNzYdUgxJgpiZ4DpKSfASHZh/UT9qSkT4JLVyPpB66xHyJFoxWG8DGSku/gU1u9w1wApWaZnZwZ0O0dIV7S9SH+T09FkmX28o371lpdw6SLuM2B6BkmOZFtni4EzLRMJM7fTHdSoOXxGsqNtZ4PqNeGUsPJ2gfVbaOJIuNbfpJ/pyUaUEsatNgIQzUsZIuHlRsbA6WUpWrJMtuUGzcyIpFvPD5pumLCExUdFP9GsgaWscwvZEcidIRK+tcngaEBM2P1siHpm4FLWHGDkHswStp0PENHAQsJcGAAHpRkW0+XLIR7sEgylyiAMMDb2iaZkQcMNgF7PzES6HYO1v2aST9hhOcj275d+ImWPoqyP1b/ni+oTjoTv0FfKfuDnXpjKSLfYREewF3/iXEbaI0eFLs57km4UfezR1JOF0iYO+rAxmZP8DXRkZ9opbabuKgYsW+FI/epNjl70jsQbDx5iwMSj5EFJ3+YBnwBCn9nyE8DOYZ8z4RPAXugTOskzOsiAB9vJg0ME0H74CWCHvmsrMX276MjHf9KzxDlW6bv3m23Sbure7sfe2bqSBp1t7Ih2D2ZTl00w8GE9V9omFtER097ObNIUdZ7+YtVyJQx4jtgHdW7Wc0vasy1TP637KZQuceEc/SDsLxWkfHaegWL6t7YSJqufRf0Q3/ZWwjCeYLCY+4PS0gXz2ADQT64lbXYYcek6lrAzMg2R//teTNiEZ0jxtytYunI33FvvxpAup2FAP/v1MUtWGYcSL337pE9W0FBY8Y1X5ZNlw4mlCx5L1F45HFA+6pQhTW2THYMYzSxJDxDHFLXZCbkUbR0PWFwqfAx2JMZkiDYnKH3pF76yZeYJh4elS4Spcxs7HnD2G7/n+ZmcYCHGmAZor3KiMs6+9MwzF58oyxBJo7HWxk4CYVDMPfu36z3DuxTASpuTlszgjQ0wJcH4OHo7IUA4ijM1hBIgVjhlozabGcTKM9e5cVpAa9lbjGWoOu5cI54a8w0HFspQaXD9AadvhF1nIcZQljFU2K1D2akhVq5FhWgxlKWrKnEDMZKr1zouhGCAVZNp9z1GtfP+uiza0VhJcG1kzHF302MWkflqevUeNhqYWL1WumiAV/WYOv/Wc6MCxtqtbi6ACoLtFUbZwbf9eQTJZRW04UYKibNv9XIn+cox7jWwUQLPxvttnPO+asre/Tqj7ujeQ865iom9/dsojhjmODsNwiqlZ1uryEYNbOar68hilYSgez3GUfbsi1jEYmXYYSjfnMTGAHOvtCKYWVWUgbW/xoVxkBUXsogRo1WCUKP2wBjXxrITMlkvjp8i+fJW142LmGxhABbLMG6e2FxYZ5yb8+iIWQjjJcS5na7GibMtczpijFnURH6PMV+chIhFM9w4EWh91NNYCb3YCEaMRMmPT0+xebgmGyuw1mXfsxhiCRqbeGDuU1smxly2MFurlQZ4n2lMfOic/35njL3Re3VtzodgLhsTodB7Zdo0fsDN391tLDcxl5nGwBDllUVEJTrWXru/5yeaXm7kLIJ1H38BUY2Gs/Lj/3q98ZRDI2alSSF7AasKMLzscONrhB8pC8QYRe6MSjW8LW6ikYq9shfybjtSxR/u2ShZ7JYTM3sPqGRpEjQqyl0+t7/+uy/hVEVgvp7ZiPjGTH7rFz4DjmoWKnJGVOz+9m+AHNVtYKNg8NG/rOMd1X6wPwLmeHALH6n87W3DTsWM8to2GFVvYuPuobATM8S1N3cx0rj23kPJ7CQMxPof/zsyEmkd5pabAkMlGmCGh9t//vcgI6Fre77V8ljoOT8AiB//5X+CSKqzsLJysx29z/IBcevmq//2EHAhLeCMtbfeev2Nj2/dueXiwfqdlQ9vAFKMjCIAVlA4IA4SAADwUgCdASqKALQAPm0skkWkIqGW+g7QQAbEsYQ4AMOdeNT0tHk+lOwaD8Zjt6xnpG9AD9VetC9BD9nfTY9jH+z/7z9wvZq//+cxf0/zzeNX7Xwj800UXIPan1XeFM0xibwW3lyyH/9D2Zf9z/veiv62/8/uE/zD+rf9rsAfs97Ef7ROlZF9isyr7VQG4s//7MbC5H1dn/jfP9DUCfftJv0ZKi6IR2yvNp4tVPMiSv+byf16tA+KlLM7JiCYIrz/729agImcQveY85H/05PSKfTV2zi560cCi/r64+j3LxyFAV5LN1vV/bDmEmIc29NGytwjDmj70b5qQCBN1ApeRjSwEDEFTRbU79MZLtkfGQa3ohlVSkmIyK9La+BQCo1cW/XSOmfP+S0GLhmq2eRlg+KmCuHJH9qxKE756wlp0cfec7u5D2KjRdtWjW4MY8pivnykTRhDu8OXTHWn6CO62NXyKnGm1JPQhu+GW3fAkeo7GA/sB1TpTjMDvrWDzMPcWOJbRePY3Q3pfFNQLjRGIeAhwX2QX3062jbI9yRn7WcbMYtfzlHRdwiD5xrHt0c7gBdDXf12Ngz0MkAQsRSoF1h9f+gw3L1q7bNuM8y8gpnftY3Rw6N+bDnZXdBYKW0F5hkwCKxuaGTZCfNBzxRWM81Rc2cVd1lwCGifeWbqg2QGJ+RLB9Z0zS4R1NWMWB4A0x0p0IiFAsWOWT75hJY74E9iQzapq95GUcAPtPb4FUWcpSBDri6tQg+3FRfl9UAawY7HCtI9juUGqYBnZqAKrLww9g0J8i96hd/H96nGzcFSP2q3xFDGVbYOjuBAk8uNrTagVnwUenJxItyY7FUWB9wymkrj6PSi9jkTxJOW2ick3jjjjcS5ViAEDkR9APqqPcAA/uxBzCkQTvyQyKB8DcMfdlb0nzjLHVDz3/LuY96/9d1fbbRviZX/PtgjnZeCfLXx6/vH68aXXLkt/uKqfdfCu7tQInd1eu0U3M6Oemd20xucp+1NvPZ9rUgVHe8ENW0aMIw6boT5uMx/LSB2jIHMQnYILcvnUkRhi/MvIBWNvQcnuisU/H4om6OpcHUFyDizzmBnwPVy/YYtdZsm0bUyyo7Sxsb4F7pAk+KTSyzmfBVHb+9UMA/pDcLd8ie1+sqZmedHq8tgBZYkVSAdRMaD9GdgcswrAQA4ZkCKoxrirfQ52DhxFgzcVKuJTvcmWfN0vpK7o9pmmIIDjFlpz7YQ4e3SGloog+Xg4Cnp9OzjGz3Uf0qWiw5yn5511fJD/CoCpQXon3LuQlrSAdOFofOUH/VU3T+YgSnT9am8tx1890y0QxFobYL4jFnGshU+FnP8391h4nssgxOukB/xXRmyiWwZl4QQSkzEdUYjKqPApyM537l5eMkUC8VTuupPFD2+l/irQMFMk/gGSKrzQC4da0elYs/y2UTFjZZtsfKNlpg7/wA4J8ug3GJW+Td3w9Nk7zkfxNj8OkFMbBA4yWKRFBa1ou0ZoJaWs5H38DX/3m74PL87rKp4PLe/SQ4llcgQJ/0dfeoY+vNCW9DxczYxm76UOpNMkhFEboZJtBP0adY2uRScWUJAVKkTkfhs7QdefZkNeahIcKeq/Gg3vCG7jYfskDEDjyh0C1Eyvkd06EBOrrC4P+DS2d8rtjXcVmJsYzkXXWNc8SCY9sazKfOaP2l2U2JW0F1IvxxcB0nBOphLyw0XkNt9fIxwZeWBV1XINijcGJXLfRc5Pn++u/1Vhdi2Vl/n6e2T5JMtImzhCxYOunzEADntehrtia7mRx+edmbv0RKpzp0AA4KWQGyNkxioVkYgFcrBPWuKHhiNgTjO4cp0/JOYTQU9r0q13VWqILDhsCWZdwOuLIWS2bTEpcEvN7reKaMSWUvG6WgVPifjniamCUnlDyWXkXnVJ9ZZxVr1xchnGicTc5B9M1c3h75Ri0BdBOtaEKJ2QVLMWGscHXKpg6NiaDo312incztpQF8rUAuhy3wgiwu/iKFDWAzBLJm/MT5geMcauuJwjVcSUpzHWL7UHplhI+gvx/QjsbUoUkdQpEbLAooHJIigqZ0whskU0QHIw6iggMSP+x9kRLihTMLVYymEZyHxbFM8jTzyfPzyXuLTGfDi6BIqLzjsAY4naV5YuE8vAVHoGxJwKsdrPR4YF0xOnSbkIKo7R4qdth3MFg752ZYYVwr/+1QxFV+JOi7NVWT4SL9XrhkUsnoX/P/ttjjWSMaxP7H0gofRHQ3B+lnD7dO3PSUNR3YnMiBxpW7/7e0ZV2Dxk1+2ue/gce5Kp487m+LWO2u2kkuOvVgOT/WCQuZ8l7QNybyxxo9qG1mgir/ZCbEM1V6JP51IjKRwiFDqTKzDZZqu074IeSapXlLvSPPknlv1sDHc/hTEsSDEtVWqI4DIk3eFbElhwdrgqRe1hIxIZKTaBQerdJP1CEL+QuqPcR7VJrDNot2EMCQZx1C6FKncGbtBUtk/GQEMcnPNxmETXvRzmcRGhItSdndpH70ZeB29+4QjvqqnlDwTsSSNb89K6ZSfKj4fujCYyMF+Xu16Txzklk3tVSQE0pqhJFyRUu2hd0Rri6cn5B5NMsm/1rYKKx+xVs37tXq6IUIigLt5p/7BJCYQXVEsNGKZBAILh9DFiuMVEu0zVk2kWDmdIm4PwQg2XKVAy0Pox6F5E6d8gheor9/SodWZMYeCT5FIRp69d1EBaqk0z/+XHzB7OmJG9FCpMoxIfiMlkovrdNSoc8ZyYEYWIDZ3BsD/pxf6vbi9GFpicieHmEq2vMKwW20IgtUoYOBRWoxQ44bKjAWX//t0JBrfoEu53yQBdml6iCzpnJz9YcaRYT2FtxJU/1+W7/8k2NDgcnDkSHjOKrNb91DAIdIjvptJqPpagTlqeGtlh3pYtZjkjnQxvbp6rwXfMwxabBRt2xoNcBIHNu0xwD3RIwIYe96BNvKUmQ2uim8doIS6t8lk01XxovdXDmsBmfL8A5YzNySqFFwCZh8tTBEpnD++WOaXbIlm8JLu47ptcz/Dc6svZEWseNu1w/MSGY54nzmbi+/ntUtwUnqLtYwfq9zMQvbL/sSGkv7n8GuRAzDXK9kEncVNNvBP303EbZ8Zo5YLnqR33zYt09GgwAk0xTD41nGJrTY0RBEv3q78CcTYRNWBh2npDKRrRQhNqqx6kgpSZPwqGwV4PNB4fcDt3kc9bSoIiHoIshYpNqGC6qpkPzfmGmYh+7ZuixdTo6SdS+T7lSTuFPIjsS9Sm8XfZw+dHa7Dkp1Lb8oKPH81zW1q1zF4EustQ7LDeXKLDoYFE+r6fkD8Nz7Tz9wgOnh25zpL8KeWJVnxSSZuyKN7J7XzyaErOXqVEeNYOFpAqn32XQq/Ppg3KcRs3ClX+iyLshnuPVgW1XpQbI19QS4cTRsB4Zmvuis12Fo1TZhFymfwV3y5DqwBplNvX9aYVxTRuoEQIZM8EwR5IFoy//ZIvGoN/A8suHIahk+N5U21Zn7VvIRah3OuJwaeO2CCSgQnApnWr8ZuI/wVnHdtR6y+FemtIuUOu+WPTI9dC9SOw43sU5fEy0s6v8pk/BiYOadUif4t+ASFLQ4KLhC6UKS7xSAl26yNDh3+Z8eny4FKV2NaY42jiNhNtTEr/8GFhqyjKP4tMfO0bdEuAN69fCdwJBrP0WQy/HBBY5d+hM7g2RJpUQo6TGE/zJk1kcCdUcOKqyF1qmwb53oHTT8gD3/ugI1Hxd/deLqWndTvI3vQoxW5fdOtcXl/ApX9lVlDgxt3r++y3gq83RO6cn8w29Wres0fKGDFnAgeAJS0nOL0rszCYF15g6seHDmmZi5uzvYgeu8N5IGyPcGJfG3rHxjfFOcZj7xyNswhbOfU8WiZvqSC+sB1DZqmLnbsnwknTFxhtg9K6KUFjzsxqUKFxGge9ZuxgBETrcYTrCpv+Di2vSGLTre2a0vy5Px1KEs3jShG1LXSLclYmSE2ji09yGma8twcg6Lo2uhzvg08OeQSVgiaM/4jhD1sdSxbsbLdt5Ri1eOzNKQfriUctzA3jjuMaKDcFTuMr1Q5R75OvVVzlieHXKskQRYoZV8nbEbrZwt/WgLP7/EXyLlNg6AiGKOc9fJLZv71PQMXxdFpx6Uj6UlKJjaGxBscbyqFffQNna4/MHSqz//XT8FXe3znL3hbRtczxKE6sNUK8zXeoG21OnzBc2k1r1HP6Xcj9M8uZUEnp8iPp4Wq8nSQeO9D5P3wtR6SkOaiTdeo0vvnxPoO+nGUpRNwqJIWlZXTgjdW8pLJ+fHRlR+eI2tj9cMZFm3L+fse29wfVvdaVciuM/PPJqTmbL2VHEtU6NbyJdKCu5TaZPfag+ySwPZmerYVnE+H9VtLDnfjZaLd1m8hR/t5Gsa6ZZe8FtZGdxHO+MZXz3xBpvxjp7Bb5snc4Y4hrDvqfspKQSe4dkBE5l+VLAVJJTbVUJSA8eALCBy7g8AlGIlEGZyfim+p6afl4jkwaa7NT11mrSsux4+qQb3TSIn5v1zT/mFesNdsoYeVodNlVhcOQirWLbAjhQfCJwQJgPEsYgUKBl+kob3htT/K6QnGvPr1zCyz2ndtnE5MsjvFl2l307VF10FfAQYEzQjJOt6Iw78/Awkcv+JHPthv6KZkrSqtwH/kbQQf+eRSxriUYA790VBYrXIpcYyDWZXBkaMIcK/JoMhMArRKTQS/vGanUdDXzdNzkCZBmzzWQGODu3Ax+2xNTVctY5hKuhntKPw/kkmoUdNXzRCW0ZW77+ZZk6qOoww/NoVwQi0R92+sBdVETY8wkkNTbcubhwDammzeUkBfh/9x7eNY9I3vjUt40xGC1NaS0NK3aYAieyvYaiubx9+L2gqypIZLFBExnT1ZVy7nafGrRgDUKwyfx6aL19JOHUWWCIKU63bc/lDJK1DcpfLpNa/69g7fB1mLDcrORi/vJDkbQ+GA0kvKqV6uS9mlrSJXusM+HIvY2Be0b43lVCy5VJJZ49Cv9IZ1kUvQ9w56nI9z+YuMTyWefgY36Hf/mdlJrLxjrd3lfwvHQug+id/64CxY6Zfsju2ccogb0K492b9QvjMCYHXFt5Sh36Jkt/t3yGTkmQ4xca7M3Ls5xSsA3BnWrfquTjJLaPFVDbMrjVvGducJOHU8oKjl/3oRqaSVkM1OIy3CTVv9EgUpqOz4IZxfNzjfBGDXgvn5bZksfBOZ7Lkpxa4VtloHhdnFDsFyRwZQhmiDRRGD5eDik+pkBV29ccLIB8AL58dwNulTYeSQK8N75KghG2tkGWITHT6m00Pb539LShfCzL8SrkSsZ7GAl6k27ytBp2MouFvCg7zwDnCOHRorXJ2ZgiXnwTCHw1e//tEgkccLLu/OO+kB5znOMuGncyERcw/cLBYIup8qUGYFFImv3XlwLJXyP0T8ZqejaxfsfsPBx9vL6kepsF1ByIvqj+qN+UrOnknvUYRIJSG0ItDxmuM8I4EUcunRQgveTzRVXVfl86iOO2fisSSW+aTEo8LLHmkZv2hzvPFyFSDHNziwM6X5s9CxnBY8O8phtgZN0LQ2P8V0gJcPo7+l8owG/wh/6Gd6xE/PmC5l8KzWCoA+mkpKJ/NIiQoKwlxbPoJDILZf9/ubLcEA1XNQLLP/zH4BYDbsXkl/7aGfWuL9qj1c9G0xhWdp523ppDXl5Ek3e8KhpyqrjV4bvFX30WE9atuExd739ZfkLKcOkAYT2TDsCcnOToVuZ8Js139wNob05u+LpvbNoJkhrB1aFoH34vwT+7k9XmMgrjk17ihU+BT900cq2o0R9bjYrR7e5FUxspungwyobo86sBNaT4KM/ABTQlVSFfhkdGRWiL6BIpLrNV+34nA7McuqM5Z4aC7FcDvOUdywxlaZkGqe+xPBiIh55ql899PmifgY38IRF/rlZeRXy/80wpdcsziR8B4KhEmFBvwytyngpP/WC2gaMLWeBtim37cfZhYZwZKbeE4hhr9j2cjhC35c/r8ecTU963dxRngAA65Guo1hQ+p9fMAQjXDtiUW9Wt2gPUhNZ296Tf3hZqwNLO3+QoP1KTthEHE8Mbiy9K6hw2paJSo+TWxOGdMFbtZlpDqi54UZdl5Q4FbQ/0mvmiOZVoON7Of/5i6fUm3Rn+TcoPUmJEeAAAAAAA==',
      'data:image/webp;base64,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',
      'data:image/webp;base64,UklGRqQcAABXRUJQVlA4WAoAAAAQAAAAkwAAswAAQUxQSIYJAAAB8IZtnyFJ/v/dr4ger3tnbdu2bdu28bZt2zbXtm17dhpVlVVZWZWZEa/7wUxnKaMeR8QEYCDFAFhx02M/9auH5sWtzDnvvcvy3OdpklTeeubeG/7+45OXhWwwClgDiKD0jQVWPONP7yXsVEmq59Tv/OfjR//k46sCxgAGImUmBlji4++QpHqvWqSgqnqvJJ98sfLqR9YFlhyBAUQgJWWA9b/4LKlelT1Wp2RC1r+11uY/3h5zpwMGYqSELBa76kNSlf3plerI6E9PRUdf+stjRzETgBVjTZkYg30eIZ1nX6sjle7pOHrhY1dfuc50LChSFmKB82r0yr5XR+VCq2OP/fzYKz51+i6AlIJYYJ3fk54Dqp7qPcm8PZk1KleJyOCJBZb+bIWqHGylkupdqj+yIgMmFrDnvkI6lqGSmik/BSMDZYFZR91FOmV5qvprISJmUIxgkXOfIr1nqSrTKwSAyEBY4MDHSO9Ztkp+ftHRDQEzAAar/p50niWsmn/+3Bs+MQprpM8M9nuT6lnOyurjb8Y3bYh+t9i7SsfSVrYq1dYzV102CukjgxUfzFOWuLIV1+vzWmfC9o9g7v+SNks+bdXn126eZU2/iJnxy7ytZUfNGhPRwYD0icW5jTZDmEbRkxcsCekLi13fyzUImkX11v0rwvSBxTZvUxlGzepj/OU0Kz2z2PEdegYzbUz6L6NnFtu+S8+AplHUOgSmNxZ7vEenIWFa4f97JDj4HXqGVWO9G5AeCM7+IM0Y2pS39UTkvIlG7DQ0jjdA0HXBqvfXKi3P8NzRC8j0Y95NnAbofvRSMPdJVQbX8zED6Z7BjmM+QMqxVWC6J/gucwZYeYDYrhms/x41RI7fRC9OcoFqVbaD7ZaYH1IZYh9l9y0K6Y7Bhm8HSpNK9l1jpBtizPepDHMWT/IimG4YHNjWUOVJJXlzLqQzwbLP0DPQ2q7VmlvCdGbwDToG29UivyNsR4KRB9QHLGq4LWA6MljpbWq4tBbFm3Zlxyxgmkf12npdsDiJynBrM6pv0pXL6EOWRPkusB0ZfIMuYD6p6MGdCWbcQx8wZlV+CaYTgw0b1JAx0mdnQjqwOJ7KoCetypowHRh8nS5sWd0fC1tMYO6gD5s29J8w0sESL4eOaT09HqaQwRpj1MDltez1ZVHYYi8XPG1O8JJOLqNn6POK3mI7+Bxd8FzdvbhEB98fAnwjmbdGIYOfDQHarLrzCwn+PhRM8L9FDFZ9lxo8JuN6axGLM+kZfG2Nu3uLGHyLLnwumcwfLSCwN9OHT5vjenuh0ReHAbbG+IsCBqt/SA2ftif5jUIbVIeBvDnhv15o1feHANeqT7hPFxDMfZk+eGlcm0zPKbTsq0NAqzkRRZsWez182qzP97dPL/YGNXDajquR2w8FDVZ9P3zNqMKfwRTaaDJ0mjeq6bsrdbDpRODUZ40Kvw2LhYu11uzaCl3erjda24pZiFgsuEszcEzjqj46XWQBAZY4+he3/v95ZeBbjZoeCwsAgumffJvDoCY199AsEQAic/5GeuecD10WV3kuLAAx9nfMPIfBrJbOWx0GgMXlzDkUajLJGyBYcKWK+uHAxw09EnYh19JxOGw3+EsYLLjoi+qHhMTFa02xU8phMeXPYLHQL9APC8r9ZIpbhgbPdxeHLOyhIeJhTPUkdUhwvB+ChT87RNxb4ImhIeMtBR4cIn4FO8Uf6YcEz7MKXKg6HCijVWCm2LxKHQo8n5sBmWLRp9QPBY43QDD11+iGhG/DFtisqToMeB5fROTPdEOAsrkGzFQW2yeq4XP8JwwKGvyCbhg4ByNFLHZOVEOndFvAFIGY2+lC5/nmopBCFpfTh87xHggKG6xRpQbvPzDFILiVLnA5fwzbgcVnh4ArMdLRIdTAKfeF7cBgnZgaNOWHo5AOBDMfpQ+a4/3oCBZfpQvcj2DR2Yn0QVMe1AWDnXJqwJTV5WE6EizzFn3AHB80gs5FbqAL2kdhu2Dx0ZCppuvDdMFg50w1WI53GEEXBbMeow+W57Gw3YDFyXQaKM/nZ0C6AiM/pguU429h0SWM3k+nQcr5HekWBCveRNUwfRkj3YLBYt8nfZA+0wMY4KqUTgP0iV5ABPs+RzqvYXG8uieAweiXJ0j6wJwJ2xMYYNVL7k/pQ+J5YK8gBsD2DzJx4SC36xlgrGCF+9lIQ6FM14XpGQCLFf7PdpyHwfOVmZB+gMGMq8dZbWoIHP8Bg/40wKb3sN7IfAjOhe0TiMXsr7m80mj7klNmG8L0C2CAw17mZK3ly83zg8Uh/QMxWOG3PqokvtQc7xRBX1vgoiieiH2Z5fpJjPQXjOCA95KJVpkp94DtM4jFdm/llbS8PF+cA+k3wGLTF3w1La2cX8QIBtBirRdcLS0r9bvCDgJGsOVY1tBy8vr8NJGBwAgOStrtcnK8DBYDanEpW1kZeX1nMZFBEYu/MtEScrwCFgNrsH41a5eP1zeWEhkcWHydcQnxSFgMsJG152Vp2TjeKwYDbfBNxr509oIdMFl7ftYqF8e/wGDADb7Api8T1YmVZfBk9YmsXSaeZ8Fi4MX8inGJeH16xMjgWRzO2JWH48dgMfiCZZ/NYl8WXj9cTqQEYPEtRnlZOH4EFqUge9SbrZLwOn9pMaUAwd9Zz8vB8TpYlKPBjnHSKgXVeXNFSgJi/sKGL4Oc34ZFWVrsmzUSHTzVZCMxpSEy+w5XS/zAOd4Ig/K0uJCTjcQPmnIfsSUisvg9Oh4lqdNB8vqAFSkRGGz0Kscn6nGS6wDxKFiUqsEGdzGtVKK45XRAPJ+cJVIuMJh+9n3KRiWKWzoQ6nkmLMrWANOO+HeDmkTN3Gk/qarP2pm+NEekdCAWwOYff6RJZkni+0dbzThu1mOeAYsyFivAyOZffp4kXd8wqUdRbdw/MVOklAAYC2D2dtfdT6r2hWo7qk6MfzCW7wOL8hZjAZjd/036Psga1bH5lVrU4vdhUO5iLIBTK3S+N+ra1fk1Zbv64l+unC1ScgDEGuzwOjPvtWs+jaNqkxO3XbvVmoshmBbr3kfmWZrn2oWsWa+MVVn90vpY0FgJBCxmXzePzJpxkubqnZsiT9NWdXysTv5tA0CsMYKAGmDFK18kmTTiVtJsZd6rd616ZbLSUOY37QNYg+CKBRY94a9Vklmz3ozr9SiK6vU2mT73+a0BMQiyWAArnvyL53MW1Hn/umrj6YBYBFusATBn61N/evtjTz3x8K0/Pm+PFQFgxKL/AVZQOCD4EgAAEFYAnQEqlAC0AD5tLJJFpCKhlxoegEAGxLKTgGgADGEM5U6PW/BH33EPege696Sv8dvnvoNfrl1nH9t84DqAOE8/sfn78Q8VnS6GHcn1f+C/zWU8HEHffjJ1GP0/2Cv0X/wPWW0mfXPsDfy7+3/9v1zPZ96D/7IuXmuBOUx3KHtu72vZroWvgRXniel64La2fEv+FSHBWEyqZvWh3Ry1/zoQGxcqSju847nDo8sW2wV38air5aZDlq+j9XhXCSVCo2992O4rcUQLSH4MdcX8ANAJOW7Y3f59tpT5lyQ6kAS/f5ptSyxldUEh9Gd7HrVXP/jle0KTOv7t5G7boG8+j6EFEe0zdN+Gv008NJGOdU+vi9R1LtrWWEEDWvxWqCH3h9nGG3sKQUFLEvc9cPgPYRxHVTy9byYgAJ57ToSXkbYUUmFymfEG2tIeRN0s+qrvwUDn6SX77K+qTLv9ihKOPHwDBNYvG9GV6fIgkFHD2OyE8Q7KBQr3f01hAwNFkBB4dl3EVvLgWe8fzZk2RrfTiXooQQFN8FaumnqVVZgyfYk8C6Ey1vkZMhRABjhSE+iF36xn22g0/1baFjhu/ZCWcec6ZSGaWA5BJ0X7Qp4ctPtZpvMJsdCd2UQT4wwULjLZ7G8SXL2svI/+DF903h1mVIktG8htTew5DeEA7knr7M66ubALyRGHQ/1MbwfE9/yAmdOh8DscN3mtPCh8rHxif0VqV46DgdfcMVwM1oXJ1WW52ZLqI9SIFp9RuZ+38XmH/OSszkIQWbw7uLoJPzuAS2i/n5lpH24NcLf90En5ZEwY/urcw8/Ev/WLJ8uvvTd9dLDoJvOIfKiSN8m9xLqsJLw3uINixN2R31Vk4vFrvTDaZUsZEhQmkLPLupCwYCoK77E7+fYGBmukNAjkqyU2cifjB7VMbYgXAAD+7EHSv/i+koSOuzgY90qDqldikoPkmkDZ91kp0/TNqSM7IxRo0oUksNyQ4sh7JvhxP+kCI8W5/2TSFF8NyF6304D76eMFLZvSSfICq/UILGGMUvDW0KeQv/NcL11zssm12LI75aF1YV9Gig5DXtVAAlbtmu5CHG52lF61Kp4ahk3Bx2ZEnv/Xydj1AvNHVja2na7UecIfIJnO5IMSYv3wvKY1rv2kixXScS7P2lURFF8M73zx/4sORaG6y7b5zqwmUIWq7Hu7YYUdYt2xrtJr7bIGI6ik8D+Wfx8i+8cx1eJVhhj+dR4GNyh7ybKYq5yGRlZUeRRyS7dt443dvnxransi1WtcVN5X5R5/PsTRQ1+bYSWAT8lbquYWaN73YPGnoIntRYAqlZXrKab+e5SI3BW6Xhw/2VZH9hCFEDXRisvLKFfZ2JH3gR3KEMzfpKF+30CewmiPkswqWxiOdyIyPsULoBp3ckOTY9FnbzOP/7ePfiapr2ZmsNpEoq0/iCutROBrjlL04h2UhonVmXrWbz6kZNKVUHhGkujW0mDm2HKj9I5+4bI9epSHn11zJWTDfY5WU/rIPhd+pfazgtr/K+zgcaYFH/uywHZvZalpxX2NE0jbfJqQ1hSQmJ3wQyUwPhjV2s080gbbvz95F1qCs4ajBRmXM4lYD8tKZIXhxxyfMn4GemYNT88Z4hcmCUcQdgPHiz384DSOtbFKDYGGOxwePaaBy7fIENmtP9zqqgMRkDZqeu9ACu1txK/nt1jTvLjRd5tPPM6jnS46Bnnf8c33mhCcwnJggeRbxqugVoqNx/Jy33BINeMmxBc6dFFxkZivt06XsJKkVlKFyFz7pq8Gaym6Hc1OshilbzRJ985prsRbkeEKxhBckwB9TJp0aHLCDWLnldyns+W2cz6C89ksVYVEXd4iEsm1eGieOPo3uzTeHXTodkpo85fQZtR1EJZ8DLhTGCEWFpySBW/0wDvfetp4XgodvsUXaWNs0eclXXjcNFn3aOj9oRGMLKaftPz5Gcbd/idYjUCI/JItPr2uM0wqDemqSTZUHSw1zBNgNMH5h7LzquMvP8w2VH6REltTaL70Gew4EwQWffpVP5DeRKlr9zgXhz6i8MMDEmrPoa4NI+CmQN0EG6wU+IJmTGu0WxQDWCqp+u+p3jDF/0QlHbzEeZ216fskspg7FdR/dSw9phM8pu3PylhGoQtxQL/zyiyEPXg7P0ZnFNYMnRyyOIsRHL3GHf0sVVdx91r5PC9nI+xAj/LyYm59m/4NpV2EwJ0cQunQJnxsd+gpMGP3rLLA/ke8nioi/wYJRuJdgb15ZQZs/3zjcFJvaW4K7+t/v7tPAe1p0ReyTfcRDp9L9QEIByyo3+/qrx/qR18MbT4gasbkxdnwnFkPUhGKETMKqqv2aK34JgtI4MG25V5apFuIngAPBajEj8YltXwyKpwTcfbdyBDodmQoU23b6Bp4goidYMGBWhrIqnrrbnJnkz9YU+KPolclUaf1NEOC8jlZMyo1e9cTp8RKrChL9Rce/y9McrnFfkpc5WpegyL5TIn0mcyIoSKAO6uR0fqmlkpzM2zJ4CyzkM5aRUsQfjs/hTfHVEp/GgfYyCpRp5NAjEPgBnZcSthu/cLpknfPKl5muHYURaOxbD2k92pWA/VaaKKO5RPEIjnQoogr0eRGCc/gDqpgHLZxF69VaLaqFN7KFEmic2haE4fs39q8im8vxIK737iwXIBWJqigr/g09NUWzqV9TlBJHLrKY2aURdKjPimq82x60Sbe3mx+ip5ABv5jqgU0+dChO43pxb19eBD+EodQfacDA0TFBcSJj0huKsbIkbJAdGiKqQI6wU4HdhEGnMQq0Uih9NDYATtZOZOkES4PBsRWRX8c9Me5mDujZ22tFVBoRkI+YzRDLDR73Tad0qSiLrIF1MbZKxD9cdvwcgK4IL6BchqGPJWhev1+9V3Hq8j7/JoJFt7cqQet5nSu5ScOG/zZmxHyxcN+9OlL05VfmUQi0lUpjCgb0luGonhLj6/Zy+zjCEb3v5wrSLXAPz+JTCunBlCF/Q1pbOXZL6cmHFhhuGGnDDWYqjbX5YvlwLjhi0GwxFVJf/sQqaX7GnLQvb8cnopi6W9WhBz0FU0d8SyXq4bK8VHwjY2uPj1XnDM1dmTsAvcjbAe6GY+vuTtx+9KPXtBL4YhDcGZKtn0reZZYA4eIik1EG7UvL1CopqQ/GhCPd3ZU3KqTpmddpH90PHxGGa546GMhd7ZupTBbw6VJeHIl1MejViJzNuWiLbTHoVbqM2vot+ajaXdUrpo1D3V9qXdgfVed0LHVf+cwrCFKSi1UjojOhg5IBwcY11ad9DIPbkgpCsBE5SwhF3WsZxpzTAshzdaITTMPZPaHstFutllWFcx0pKO8ZfJaFklpwyByKHKXhNpNlLQT7X5MgwPvlfyLX5acSsux8WPJn2niGP2QK+g3R2ErmTCA2ChTSz0f58j/XvgB3AIVL+SDMlZzHI29Dtpu0I2o0y1EyZ4M43Qb17nd6IvTi6l79im1nNc0M22oUR1doW0wIjt6a1C5OltTJFvPtXUg8F19DEOjNWNIZYY7E4E3J4appsGVHOcdbWFeudwn7d9qhCdLo8DfojNXcNhyc7vUJZzHikzbW/BiHICjqPxn/HPnTFRwXaw1BLm3D2Gr034LnEWKkS1QGfO23NYDlvg1R9PK4KmjktuyY7q4Api1KukNVd2uR95PzHVLn5zWrhUQ5Q9TcadR+DI6KNDonLZCI1XlqE3du+/wSG1M0SrB4eysC0J6WuwPDUdjgQXWEkRxXNFY20g/OjGlPE1aE/cd6d2CiX0Ai8cNN5mnzIuUOmFkWmQPP5oliKpnzbvZiLHiVxFWefHz9AOmprqXJlHBz3G33OslItTa7HV7XU/vog67cH+o5Ex/gmH5rsDy0HP0ElVUmj5rJbDJtmJ0ScDDw5op/p9NlMaXNYlXwVCKSsIn8XHRa/r0q/26ABn/cruKWOJ6rEEXx6xfjtR80QIWEP0lnH+99nYx1zLD8iUCeDFoFWWKnmgCM7RZUoRk9S4UTfj4cIpjkCzYhxAKb7o3rdt4vDO3jPWMqhsRjcsy/50JDBedLFkLDnEtD+Y+M9Q0tsBbk3PLTl6wAgUY6B9VjUrIXW9ZT///vNApOowjjmTKqYXxzMalESUZZIxoK2oWpgpTfHaYi6zoEJJD2vMmAVpcTcQ1uchCaFGT7tnLM/vD7BssICuCLsicYjXjI9N7bw5+pQ645qFhaPruVMK+DlUOtX/Pls2rnkhOUVaxqqLRf/XAGx6oGoObCnMth7wK7aFXz9ldUTm+rwIkWawuPK4tXpSVCsBSX2hIHPx13veER0L3HMSzBbo3M49Qa+lowalWkVQOU1xwE9b2WMB8LkFCHUFbH/+63rSyNh4iuwZ0x7gnmfh4wNC5APWeJpVGqNqjt8k7FIUP6C6yB/nTlTLob5I2+J7NxAgLeWOdYsxoHsC4Cbal0L5vu3OJ7u32i4wBqJnncyDPlg6+l8GpXrUMwStGuVGmyiUWZgJL/3BI0QZDj+UG6HmF6JIHCCcXqlUx+XVW26Zm7wDHnToahdyeXGhgelRQF6x+DpfTx/Q10ypf2OTYcubqM8UqD+eglN0kzmeplrm0ixgrih1+MNCiq5VDbPfEFY3/4zilMtDu/8jjlFRL9R5ZNvGn/CglztNYki7h6RkHGn1AvqNqVR2kdRI+3Q9XKRNc/+FtGSNy+xfhYU35E7T0wX1utWlvJawrHv6RePZjf02BBgfA51QSKff6gHk/kFQq+K4NT3kk+0TfgLGjeKiX+W7MBk9UYw+kQJyT4hjstG2lOeGNqDIf26tjI27OWfwloHgNa3GNRHnYqvgo2M9iYAQu5mCw0Ly6LRbRc1ZISFJnJ6J7EuI7xegXDK0DG0ZILB7fcv+fpBnC0Za9U3FcSS9v4ykMPK7jf9XC4UDnVEN9D8oDnP7Pw1wSLiKLSLfVzgwa8QvmbeWPloQIdiNP0Ik3Oh/KqCKCLdU7vVjkBANaS0RClMe3SFLZrlyDx82Z6J+4CRrbXBb33HKVlYJV+xno92csRZrg6MEsVwiJIGj1YYlW3BxDE6Zxq7/3UPNErpg2tefd0rmPXHtUTJHIspdPW4ztkOR9J/3ain4IqKNkRVISz7gKk6JVp/PRSykqKlf/+6Z/+8Zn/+8pGpKnhqueib8q0U30v/9b2FtYVvEaM06zrM2BccXpZDKeZ+Mrg4nk+N8Pl05/+eoXfyeV7nQZzv3P20DslaGRmaDmi+WQynKEGYZISjW+fRv7pUJECXPz/CBa3rT28S9zdREokfZ4HxIEAI4BOyZ6bW42HnzSNHuTat8CFYblqEQdfxvcb3gXITGCla+a9N/h65J3CydTUEOEpPlhT4lmZBkiTtWWfyuoCBHlVXrAov4jxXNt6HXXzD8pJyDBLPZ3OJK4BtbMLlUrTgWdqNrptW5WKYQJTESLHFAaiH1EsWI4WNk/RTanZpNuUe7TYC7BCzIuba/vXaIJzCAhcAZIwVjaXHwwih0jg/h6Pe9BX7LbhDJFmvu/V/5b24kxUQXOuuMZLEXDxhCVnwv3p0qTP2X6+ZGkGUOJQcb6hfRqDRjoOdx2Z2fmntwAp5mRizdT9vPK7MTByU4tiYZNoIqkEIKCZ3RXt5qeODs5kbSFDxukrg7WlfPxUtvaazDKH/sDNfUnl/NA1B34BHVpri8cZX2tpSIaIXUDPXL4r64vXjMnIqcsiDEBfco9DvAAXriOuneMaIN+UvPlz6PE+STx4iU9MFLyjay3NUkqOJmKZP/iAEQairX5cswypvNljPqXJ4FNiApokqMgKR3judLZwt63Fpkc8JD43ZU86et2mzhUSmu2KifYHQC1/b+zwSMbjp662H8jd07JhRWoNCWswNPyj3tlWS6nQ/q90bZQCs5raD9V/DdLr0FV97dBd85DKbRg1/RWE0tJEReew0MxgBVvpWmw5eT4ailoK/BKbK0LInlHsAuqXn08AU2AmZ5OLlvKiGaUDnmiAAASRI1OM7p5UiyKuBreG8gbUyNZZZbAWdcHg74FLQL3WtUg0yBBHYqXzrIe9vXAbPf7kJCZMuLZfP3OHdgZ8Q4xB+mNRVVP6qNy6ymrz21RueRmei2gmw1kOpU58ZHqtCRdhTKM3dsWB8LX9r9lH9dH463+JSwKOpvF/punU1KDTn7Gh2naVJ5P+8oVi4bA2VKNRYDfjrIwnW/x7XcLFaw7JYhGfAo27+3oBZUd6mm1Hc9btOKdrzy9MwAzRDFTLuCk81vgedePBJLrITZB1NNb0pAMzaqlvd6WW4EdKRR3ggqWrmz4FAdRGLR1OyeJQrls3ie+/bfKtRd/FvFcoSmU1Qs+prdqhas2mGljUKcgAAEaWXCSFgTpWx++0TyHpDAl8ZVfUSFO4diOz+e60fz04g7V+/+jdti7YhkJrPNDRgvyvyM3X8KkGDVOyXBwa1glNOaf8rz/bv00LFlEOwv5A9AAAAA=',
      'data:image/webp;base64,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',
      'data:image/webp;base64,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'
    ],
    cs: [
      'data:image/webp;base64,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',
      'data:image/webp;base64,UklGRgQbAABXRUJQVlA4WAoAAAAQAAAAiwAAswAAQUxQSJcJAAABCQeRJClSNBzP+xc8sE8CIvo/AQCwIQK7WwAS2kaDfU/WBLCka8VWLJHXAniynJ1LcKydb4g/ESEtkeQx2q7k0aWUl47BGY3dSBXt3QAiBkT5ahiK27ZxmP3XLtfvHRETAPFIxv4TI7aYKO2dzCiSJCm9u4AK3ojBv5/59aUgYgImwPO2bcckadu37Wc4WeoutMu4/di27amtEf6AZ2TbmKltlG1mGVlKRkQq4jr3Qaoq4jpzHBETgNAvZAOlWv/qDa9sfmVNtRBi8+ZH7w0jk1YRMYWNX7x7zWBPcWayHMDYm14ceHgjk1IiIurf8qWfWtOYY74dwdG2arWHVydIpzD9X/ONm2gCxiCxYMyECNN37oISAWs+821rImAIiCUXFHAo1V/EKPdkenZ8+Vd86Sw2BJ6kglDxc59ZjS3lmaD8yjf+4GfWFHHgKUoM7Pn6L6wCo7yS4JVv/LYv3lQGiaerYuX5b/6Z795cxJZyyaz/1u/7/Nqi6EwrGzmzb//54TYInCeSKWz/2i9ZKzrXgvb9c3s/vDACSBjngmyK277iM4My6hwwgqlbx949fL8xByAFdR9as+frv2lTwaLjjdx6NHT15vXh0UePp4lR3SWz+st+5Ht29Ep0qWM2N9ts1sce3jmzvUJUN6GNe77sM+sC3RyzLMYYnTV+7Xe+JtDN1fVbNvYVg7oK2m07i9H9m7/8i1d3i8za7S8OFBXo+tiORMcAA1sGu4Tyy7uf7yuIPBRYQliX3mp2RWXD5nXFEPIBAmAkz7z3YcfJ9D+3ulKUyE8BAk+8Oh3cWYSNm9eVVQjkqYSRuXOLjjaDu7YOFiTyVgITHz7uqLBhx4s1BZHDksFTs7hjSs8+319AIp9lY5VRR8g9lVJAIr8jpmo60ZRrMVoixx1tZe1OUO9AFZt8z4w120ZPSQ7PrSlA3jnD1vQ4ejpMjvVUAibv29hkYwX0FEy5XCwFBXK/FW1r7mefhujf0F8Akf/tiInh3BbCkxJ37hcAk8A4z5z6XfSk4NzttklkZsC/d2Ir4YmI0mdnI3YqIgZaf3glxCdB6XPfVIBIIp0BjsX9b8pPorB+y6CxU8E80Mx/3w9elrL69ESM0aTTxo66dJzlMXX9Zt1uk9DMAGakgZfjmYlHM8SYEjLw/LFJlqkW66uiTVIjBszcsUfykhgdCdFupQXPw6W9/8wyNT07EIiJwZpXPPM7WqWWZSQ3CCie/EmFgcrMjNNDCHLxg+9XyrXZWZQgCCru+zlO7u+rtyNplh78OWfqIxsGSXXGq4+xEFBaVZlNlsOZDzByz64G6Y713zIImo9mSFlP7ba1mO/fzlLm2DNXZ4lXL1npMi5x3VqkXFlXSVhmK56bXmzHwAAJN7gyNSIttPpRK2XzS7XbGQvrdstJE9RazUVeejyTJQ2ofmZbQQvce9yKCdM8Vn3x+kzzjp5ppmxB0de8zvzyKjllQhIMHbHmFebshCGEsmvHWvPqF+pB6SoIgZzVmwCtpkS6FUBSGFhfmVd45pmQMAQglTduKyGe/aJnCikLAoGqz2/pgy07SiFlZAaD45f3fHxj9QBpd2S+2fBV/Qf7UocWcnn1zvGsHBIHgflqjzfG20oeIWA8faAvmhWggtDEENZKAKT2eZhu4ZUAmjxV4PEIK0LTaBQYPt9eEcD0YzRxddorAtfr0Ho8syJwHKlBnJxaGbTv18C3h1cETN0LmFvXVwR6OIzMTD1bAZjLowDlXlaEd8O8vtU4fYr3hGFw7UqAmWFkqJRjO3nWxH3mz022WQE+mlrg/LsTXgGMaJ4e/9erjZi+sdI8a+gvj7aTF0cWAIY+nkne3CiKgGk/nMNp08wYMvMzAmm3phosLEclDupzi8BcTF4z4kWmSJ9Y/MZI6jxWXMLdq4lT61Z5CRM3nTZmb6O4SHuipbQ1J5AXMNmdBk6YNTrF4vLxOyhhcDfgReDkPw3jdMmXqyxuTf3N/5Fua/oSIVsEh+Y7TSULHjxm6Rpu4HTdCHhJnmySbHmoxpJNs54sa+o6ikuBsbvJgpEHLN2a2B+VKPkay/YH93CSrPrJKl4G546QZnvoIlqGNXG4rTQ19lZYtrgzgxPk7Oh1FJcDj6dJsDn9AqO5ci8tXiCeeBW8w2lxLEIc+/ATzNlUUmZv3qly80iGLKY1lpTH/3SiRR8oWlC8ayXDunGHDETEPTSNU0F2sUcykSctro+RTLWvochTNA9Hk2G1J0k3xpMBszMsofHbyZCbc2TN9MW2EmFGYUQQB8ZwGuBOkfjBd5yItq4FRsZq/MOjEFNgt68jSOuTPxoPKWgXx+53ANn+4d0JiHFg47jJi5NhGucdcXNtNnQAgdY98t4UPh+tTsCNUzmniPs1gjtCsycs5xmRwssPskBHBp+pk+fKcH9tlA6Vrz3MNSLsaGTqELh+OdcyXPumojuncSnHJMi2/EFv7JjAqWk5twx81VfTuYEDQ+S1Aor9v91jdQxcP55bGLn32+jk0DowI+eShOLAWjp87xD5LFC2FquTIpc+yieBPJhdpLNDe39dzqEg5IGRGDoLjl8jj4W8pnFL0B0Zej/mUQHx+R53GqH92rCcP0FUnhkz7ebIIXI4wAsT06HzNPkfY3LuFKjunDDd+Nb75G+RVZN1dYFD49/H5LxRdcswoQswHx0jd7VKTdwNaGZz7rhw8hSiK4P1SM4VM/sqit0BY0fJWV04R9dq5oNMOXOm0D3B717HeeKZsyh2izn7jslRc+0OcrcQWm+OynnyP0VMF+89RJ4++n1C1kXiB74xP7z2+3ssujjELb9ctXJCX7bToqutH9nVzgfRtz2Y7g5+6YdL+UB1jawuw3zzK63YfXZUge6Xe75+IOIuaxtH8nHPp41jF8UYaTYCebl7fSbjLsmyiPffmiM3i+urhiy6C7JMKjX/ez/KDbm8Pth2loUOi5lDKVz424icG0DPhhDBUVInZZkquvF/n4DIU7FqrWOWWUjqmJaruvLmXhAxV4D+imMWESh0RhbL8dz/nwRCRv62RrNKyREg6OlFh+lj/3cDpBjJX3Pn/U+GenqrRUzhKRkYO/raMEiZyenxv/7FS7dvPC711YL9xAyKU7f3HpmGQGbyWooA5e2f/pqve6UakdDSjJGYunf+w/cuQ8Amz4Wwga3f+12fWSsWNCAsgDh58+zRfRcaEDAplBTN4Oc/s237i6t7yoUAOLbmZibvX7lw+fyNDCRMOgMR6N+44dl1q3pLtKYbk+MTYw8fZEDAprsBAFZQOCBGEQAAcFAAnQEqjAC0AD5tMJRHJCKiISc0DTiADYljCHABg0TCuf64+VCRKoGEXBy5bT2UeLN+wHul+j3eUvQA8uP2PP3D/dT4A/18//+aoef7yaxidIopdbBBKdwLXkzb0Y/97ytfXvsDfzL+1/9bsdftn7Ff67uB1IVIjEV7upzgPCcl/YiRg/VWZ+x8Zr3ZWQTA+/pC3aK/uokysuD/yucwjaS+R4wu/YgBlbKshzK9vLuODj8ZWCP5980twv/bDlXM3F6u0bLUbo0dU75HPb2/sktQI6Zqs99r6ZQQH4H2xIOxs25oDB8pr3QnVuTQ9N2w4TwfgspbYgpSRN8crYGRIDe3dPFENzTcdLroouBiTRHcKyTy7r1SsxEUvkAYE+lfrSMBn47GPWwXdiPNcOUrXXuFaj8DQYFaeHpSR8gl+Zd8ge0GXBVXT4IMeHj3tG3G4kuINa+CHCdRodUJ0QdKtvjuWkvnywP2ctHh8QPIaatpeBshSFYeb2Dau7E4YbdYUqppUkHVmOOowPCunvKpjVEmqp9Urrv+t5MnDqPyFZFltMDETXg3kgmOQtlWfuR36XP/OdzLs+CkJPUP5Yld82wlerVIPnaYbUloxJC5H7Y0xe/ch76VBeZ8k6jYcCdWPfNpB3BquEAP94PetR1KB16u8imUcVOF5iWR4DJyOEOCk/ru641X1mDNOANMfDfMegcQ5z2uZ9ATSbBfsdvNjSqTApB0DoGzubd5CYKRgvNdY9IsUH6mRpLgJI7Cnvxd8b+Ai1O/avYK16iZO4A0jy9qv9cRca3vnskuEv1hhyXcjlSyXCG4sEeWk0GKIf9uZV/NyW/uY7txM2iwFg8J0MWz5UMU4WAi5jjIAAD+5CWY/4QeOOWnydW3jFdyV37386chFU1lvgLvP/DIYqdAIJX6AOP+JNbQDzvsCYem46sLrzqGetH5fE/522Yv/rEGM9pR5miC4CVI9/mxDL7OAt1RsSPwFNnVtpK9UYrk8ULPGjnnHPYc1Wj23ydEBoPawgfj+prZQ1N9LOZ3QbniOar9B03uuamouZQsjm3KLkP/p8JwtngWZ6Be7ebU2ukZnUrZNY1LHmnBM4LxkAYu9yAUT7dxnvoK5HAqQIrTvuez6DK6MPNS/R2xAJqNmWUCUZwAB2ddoOEJ0q8LN1I7GEW7soomWdEoyzy1QmJeIClQoaoVmNaRkod4mky5COogqlONfa7LspsrYdPcxDvAMPub03IiRl0BtCHx1tDOoQnVNs2/59IfKWhz8ZOJbmaiVam7FDl6eCTVg6mAWCWd4BwbNc4ej0roGm07/3X1y+PMluOi7mrNwN6ujltr3SZrKTI2ECNeC8h0csMvrOU8eTm0IsfZCDTTGKyc5niwCn5lWtPouw7OQhwP1+ifvJayiBcc9Z8RyD54alVnx0zrq04ag5JPoMO0hajSYiDwcvyONTzFa642Ox9ByKLX0jQ9/igcb3Q1lnN/sstrh/ieNjTPI98b7hEB1c2YlKY9wU3rpAwLwfeoO/gneghmZzNIklyw8+yr5BcyRXLArFD+p/wGLS+XZ3V/6sSl50Jh24EpzaRhWEjOXMfgFq7YdydOxAwmXzV5sXLGBQmujNwbJK49qS7mYV4I4PNJxd6px2RrNvh5IZe6eCioaUAHenwJGsxxKC0ELdnN9LapHBM9G5oZDHi4QELxcjMzC4hTTr7VnouvGmNQGL3oKMQkcODgXZ/C8GLSyWYPI1rDXTPKoDfQPrkjapV45ehQwMLCHf6gzzxtXdK+NqStlHJga4gokEVKUveGer97Anr9NGn9gsM9JS1fRFMxQZAQZMK3HudzL7RU9p7AgCbdjWnu6si/zFDknVjV/83MAKl2ktyzmS/O3juBAJ7QsubA1V1f2lqL5BNMOWPbWJm4sIvD/DewzFfE66TojVo2sCzA10R3a0QOhaYKFRnHiWfU/yBUC6S+qVmVHnEUfD/mAM3gUU0qxV4Bio5hkzqJuDYvfiVqWPpdU7mjzHgnYnCIXpiVCqxDsfhRr2jF/sYwgUrrZn4i9KFyKcU7IUm9V9QGDE3auQQPjvLzzAD1r0hjk8NxIDfi72vsP1KrIMxJFRhCWAUMGkZJYOcKAvctX2ND3hz+0yHtkaAPNcM1aQxOMzmpQyrfhtctemXDGAdS8FNUurx9/QsvJ0RbT9Ats/fjhKvCcfQYxqB6ZFpDsLVdEjxjWLgs0MlHtywm+5DTrVbO+Ljf6PHftNe3Okl2O9S07AogJdkv6WBO71N7SmgpSEFKmZnMnZCcqXw4jUQeBA9hM0b5QauxpOX9dSY6IhTgN1EwY7GkvCYWg8punmxY7T9fp7NkwyjRV0+YX/70ss9YCv7KBMrMfHqWSnNuVMz+jsgTmIX+aImwjSR+yXMiGs+XMsxeusY0+xaQhH+UZLwunSpS64IZbw5Abi/1lS3Ce18pyYbctS1RhhnEwpqAYYfUyEGPCqQV2pgS/rQF4SR9Szqm5UfdAeWdUMRQREEIYplZQCEcE5G0CR3KamoSPGixfK5wNvJQJOA7Sk629RpXLEpiJPtI3icPdj+rBtSUsiJ+M/cBEkkKeMrrSRMj5CYkCwz4KYv8ZJb9MnimPezAMARbcZVJJCUNDxDhYEnOAOH1mJ4RWxm6Iqzjz/c+G7poRiOInkcGfv+LFFDuIQleoY6U6Gu9FkpwXwa7eUpj5Yt5c/rXzRm+924ufjb1SvRLsQBLF/1kLAbcmhvq4pdad2S7wcpMK4H1dNVHxorztQINVwM/62y8axww7VTk2mSLO+6uk5h5IDzs5qMPfINEgUQvWw2jNIgCxzhXCjTsht3KsvEYd8jzl6DwiLonO9SurXRzof7fUm4LRmHxyMvz5/7ALMr0fuTAbTNBaLym5daOUDGgAEyhYLQKxEjd5Cr5ApiUIe/QrDXn4BPF8qi//hMmZz8+PxXla4QcYVunrS8LFQadF5TV1i8mRe+4Yjh3Do6YIM12tPwEdpJKl8momxJZXf5fC/AL98X3B18Uf7PrFTeTVlbG0gRBMXULv2xobq3D+BhNELYZbrInViUYvUgbRTsp1mzm0f1xkkZl5JlnbojPUTzdPmrJ07G6GNSMMqvfddPwSAaJxsvNQziYqEXfSL14wuojJUGNLPNMGpMSNFzSd8YVEcUatHk2PYmVNtbSV6seyvOiu1NRbeY8UFHHwoJx+KN0mJyaFfzVBA7CyffaNJdxiU58oAecZN6BHhoJHqYP6seufsLhc/2TaSXj0H7Pd290E6Oo6qN5hPRen5l4wP9xDz4rcHUwjpryUq0PntnZLZ+cGEnogymXjUDtmjrxVt2WGlibIClkvgLV2wYMco2E/w7VyXPiO9wSOxgg480yxsevLr3uURl8VjT8Ah5k2zkK/kO537NX5VUC/XbfLPKIHzlFFNJyUjkRDNKQ7T/baYEVVDkNQY6Mn8AtV5X/GxS0YqNmAsNC2pFh2rnn+ZrdR5oxkqpfjjgo5WnP8Q/gv1/wv+7/reislcGbrXi+wiF7nVwmPd3zy4PME+UDT86uSmFsN76f0StkSwkc4Fb3nC/biSH1QqWTr41weNB2YSq7hSp/ud0D75RNAofLk95IYvSIxdfPjI8EH9Am91jBtt64ycCFZ/oG92Hi4ALDP8LrtWAw+C0PMzvq2PqtkusPbefOuu4X1IBNZ7TUjickZp9HTvLWiv+HjJxucI20tZ4SHXJ/Zxmv17SrT63H/kPkXeNtrc5Q9zJEHK+XWrG2yAqYraYaJbcXtlSF4qrSKIHUdbXvkInPPcbgvUQnNL6Gkf8E85fQCCGlkX19YYebozox8meBhNFvQszZGLy0wicqW1y3yT6MI9+UUFSlszM2psMLI20t2QLcfP6DHuSxB1Zzq4GEc865piVZhADWJJ6yv0fQDyL3+/PMicTlHpdMx2zv7AdbgV0Amk0+0wxSkHTXgJItGq1TjdmGKi728opjebbjUYdIR2wrnNcV+X3ZbQJZcTlaeMSRioBPCrcMCdmQ61yaYsS8B6wkW2f7go9LaD0hMrz+422LXLmfw4zOig9r+oDzlpKhXX+djGD01PT8K+23vDihqIGpJJcGR9ulav4p4r4+nnDM0XTNJ3y2li6frvvTT0A2d0613vTjqsYnhXfy327DjBKhQan0Qh7jFhKKtOiW0E2gBzxGakmDWgnGlIdw93SyZ3JQ4D+TbAanZUuvFhaa2j6adkcOuRt8VjliY1a5WFDCoMhBRevmMHFee+Gb722Kj2B6UkZFLmDjnqejFhpCedNWQP6oT3yGAk0ZzPKks3TXsiDTaTRH29EBryqVYggWIRsxXtD6D/aR4vExOUzODSjtEMgrSjjrw+rRge65RoTHHVWNR/SdtAhWAr7BjIsj5Pmd5O+BcBVgZNkSZ0QYYAANoTcHkzq4cyO2nv8w38u1YjtIQOL0T99vasY6Sy72rhZaTgqeG+UhYVjPHbQOaknyAfTWffZAnFbulIDrN1NnBSs40Ixt8qd7opiSGf5b341aTsJTndDv9BAR6ieVZUniAGG+PVbvKTVP8Ph5Wrlv8ZG1vCcDTGNe5WLRxZaiawBniG3PVkWvIw4Nz0lUil4n6dEMUokMNt4e2bSuteInL/hrTgNO+GMiNjQD8NWWpFNVJLam7YMANNbkkE4IAzdflRDW/R2TQ+D2SyVOdrEHCITdTJzqjBk5aVgYmWjssIXRkll7rP4GD81ku2KeaFZNmQ5WnBS751rLJVX+IZeryqxzkeJt2cAEBREXjwRldB/ry/dw7+lsnSu9VZaZwcGVAxMDZXfkK0DZWC6Qy9zAvTCiB5RZS/OA8NAc3nGWuf+raj/xoio/uwMy/naxFaioi8qtKjmNAaxFzawA2hRoPVbfRIQetGUnhVErgsjJJqpFWLk6fmjdsLCG+YaaW3YEXEh+l4SK0ghKHfOGSn/iA2rLOsNfN9d96dqGVMEIMqwb1qrXgLbUtCt3JQxMVwbDMm0NpRzXikeUQY2b4mn6aXclEFLpT3vV1IpT54IJBJjyt5W4nVLCEUx2VoTh+/gv69NYIffIbwngHQsBkXtZ47kgwC0/ozzd3xG0vjCLgJ+RBlvTKKlWgSyZUASBxcDJw40fEvzN7xVgPx9eP37fDyBjoB76oHwy+J/Rk/XA7Rsw2/cvI7BdYFqnbovbuNkRHd3Vdp7MMd1q0+vemyL6gWv4Xiw8o6NSUSQGQqBf0Bui2bJ/2Hk2+gxA12MeRB5SnVIUxEq74v6ZRkDpgnvqQHYiMiSzdie1yQHUNK9Gy9tFQWv0/QUqlVQZWSSNmLjU+vcxrctuXjQ3m9ZVXhuEI/eOGjDF02hsaeR5JdqodaagBQinQdYN40rkVmc9SGC0CCX6CWKF9tju1cs4kXSBr4PsMQipBKSa51GUEeC2Oh374gAAR3jVyqPoaGtNx4V63MNT1UeRTEm+JdcDxHLUArZ4iH/MYQu1lKd3+T67/hzkUlvSkIgqVTXfXi1F0BPH6yiYi2ycnn/ppbk8jWh/G02y5hPiLVEnAK1JQqqX892shnaYDisgm/wUHf4lBbT6PewOnXCB3QF5uDExNhEA/1+iKFoScX4jELBl5W3yVI/3mJVvChYyQ+VGZaIIps+0r1+l7+cwpEEY7m9jwPTW9eyTQgK0cuZbK/fNoqvk+IHJc6RhBt8jD2ZFwSRZsFx0ixnsbjxAV2o604Idvm8AfXJREKl3j7sJ3zgkD7sxyGrdQWSjVAACD5+z1ruNiFrk9a0aoOaBHHPS6bvkNriSEyGCV+wYDi4wP265oc6xlCQ4ZSGqFGTIWg3rz1MF5BMqkdThqA+aUg2uzJaw0tVNlbk7PiaxlUZ4Z8fyui5+L5lJOYIsfRiChl8KHlCoEKar8RQAAAAA',
      'data:image/webp;base64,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',
      'data:image/webp;base64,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',
      'data:image/webp;base64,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'
    ]
  };
  // decoded straight away, so a face doesn't blink the first time it's shown
  for (const k in moodSets) moodSets[k] = moodSets[k].map(u => { const i = new Image(); i.src = u; i.cut = true; if (i.decode) i.decode().catch(() => {}); return i; });
  let boardHits = board.map(() => 0);
  // Five hits and a board member is sacked. The first four come out; once they're all gone the sub boss
  // (The Non-Exec: quicker, ducks quicker), then the boss (The Club Secretary: quicker again).
  const sackAt = 5;
  const sacked = m => boardHits[m.id] >= sackAt;
  const sub = board.find(m => m.rank === 'sub'), boss = board.find(m => m.rank === 'boss');
  function boardUp() {
    const four = board.filter(m => !m.rank && !sacked(m));
    return four.length ? four : !sacked(sub) ? [sub] : !sacked(boss) ? [boss] : [];
  }
  // how fast they go against the rest of their row (1.99 had the sub boss at 1.45: too quick)
  const rankSpeed = { sub: 1.25, boss: 1.6 };
  const bossTime = () => !board.some(m => !m.rank && !sacked(m)) && !sacked(boss);
  // The bosses hide behind Celtic fans and stewards: they pop up just behind one, peek out to one side (in
  // and out), then dash to the next one along, or duck and pop up behind someone in another row.
  const innocent = (row, f) => (f.kind === 'home' || f.kind === 'steward') && !f.hit && !f.gone &&
    f.x > row.r * 1.5 && f.x < W - row.r * 1.5;
  let hops = [];
  function bossMove(row, fan, v, dt, now) {
    if (fan.hop) { fan.ducking = true; fan.x += v * dt; if (fan.duck >= 1) hops.push([row, fan]); return; }
    let sh = fan.shield;
    if (sh && (!row.fans.includes(sh) || !innocent(row, sh))) sh = fan.shield = null;
    if (!sh || fan.hold <= 0) {
      const ahead = row.fans.filter(f => f !== sh && innocent(row, f) && (f.x - fan.x) * row.dir > 0)
        .sort((a, b) => Math.abs(a.x - fan.x) - Math.abs(b.x - fan.x))[0];
      if (ahead && Math.abs(ahead.x - fan.x) < W * 0.6) {
        fan.shield = sh = ahead; fan.side = Math.random() < 0.5 ? -1 : 1;
        fan.hold = fan.boss === 'boss' ? rnd(2, 3.5) : rnd(1.5, 3);
      } else if (rows.some(w => w.fans.some(f => innocent(w, f)))) { fan.hop = true; fan.shield = null; return; }
      else { fan.shield = null; fan.x += v * fan.speed * dt; return; }
    }
    // just behind, peeking out (sometimes far enough to hit cleanly, sometimes not)
    const peek = row.r * (1.25 + 0.35 * Math.sin(now * (fan.boss === 'boss' ? 2.6 : 2) + fan.phase));
    const tx = sh.x + fan.side * peek, d = tx - fan.x, dash = Math.max(W, U * 22) * 0.2 * fan.speed * 2.2;
    if (Math.abs(d) <= dash * dt + 1) { fan.x = tx; fan.hold -= dt; }
    else fan.x += Math.sign(d) * dash * dt;
  }
  // after the loop: a boss who ducked away pops up behind someone in another row
  function doHops(now) {
    for (const [row, fan] of hops) {
      const spots = [];
      rows.forEach(w => w.fans.forEach(f => { if (w !== row && innocent(w, f)) spots.push([w, f]); }));
      if (!spots.length) { fan.hop = false; fan.ducking = false; continue; }
      const [to, sh] = pick(spots);
      // into the new row first, so the fan who takes his old place can't be a second copy of him
      row.fans.splice(row.fans.indexOf(fan), 1);
      to.fans.push(fan);
      if (!fan.extra) { const f = {}; row.fans.push(f); enter(row, f, false); }
      fan.extra = true; fan.hop = false; fan.ducking = false; fan.nextDuck = rnd(1, 2);
      fan.shield = sh; fan.side = Math.random() < 0.5 ? -1 : 1; fan.hold = fan.boss === 'boss' ? rnd(2, 3.5) : rnd(1.5, 3);
      fan.x = sh.x + fan.side * to.r * 1.3;
    }
    hops = [];
  }

  // ---- sizes ----
  let resizeDue = 0;
  let W = 0, H = 0, U = 0, handY = 0, scale = 1, standTop = 0, standBottom = 0, rows = [];
  function fit() {
    const vv = window.visualViewport;
    const vw = vv ? vv.width : innerWidth, vh = vv ? vv.height : innerHeight;
    // the same size on a phone whatever the zoom (desktop mode draws the page small)
    const k = touchScreen && vv && screen.width ? Math.min(5, Math.max(0.2, vw / screen.width)) : 1;
    const box = { left: (vv ? vv.offsetLeft : 0) + 'px', top: (vv ? vv.offsetTop : 0) + 'px',
      width: vw + 'px', height: vh + 'px', fontSize: 16 * k + 'px' };
    for (const p in box) if (wrap.style[p] !== box[p]) wrap.style[p] = box[p];
    // The canvas's pixels are only remade (which blanks it) here, just before a frame is drawn, and for
    // small changes (the address bar sliding, the width wobbling by a pixel) only once the size has
    // settled: in between, the old canvas is stretched a touch. Remaking it every frame was the flicker.
    if (resizeDue && performance.now() >= resizeDue) {
      resizeDue = 0;
      canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale);
    }
    if (Math.abs(vw - W) < 1 && Math.abs(vh - H) < 1) return;
    // the address bar coming and going (or the width changing by a little): keep the fans where they are
    const keep = rows.length && Math.abs(vw - W) < Math.max(W * 0.15, 1);
    W = vw; H = vh;
    scale = Math.min(2, Math.max(1, (devicePixelRatio || 1) / k));
    const tw = Math.round(W * scale), th = Math.round(H * scale);
    if (!canvas.width || Math.abs(canvas.width - tw) > tw * 0.06 || Math.abs(canvas.height - th) > th * 0.15) {
      canvas.width = tw; canvas.height = th; resizeDue = 0;
    } else if (canvas.width !== tw || canvas.height !== th) resizeDue = performance.now() + 300;
    U = Math.min(W / 22, H / 30);
    standTop = U * 3.2;
    // the thrower's hand near the bottom, the advertising board above it
    handY = H - 8 * k - U * 2.6;
    standBottom = handY - U * 4.4;
    layout(keep);
  }

  function newFan(row) {
    const r = Math.random(), t = (elapsed || 0) / 60;
    let kind = 'away';
    // board members not already on show
    const free = boardUp().filter(m => !rows.some(w => w.fans && w.fans.some(f => f.kind === 'board' && f.m === m)));
    // a boss who isn't on comes back on soon
    if (free.some(m => m.rank) && r < 0.6) kind = 'board';
    else if (r < 0.05 + t * 0.04) kind = 'ref';
    else if (r < 0.27 && free.length) kind = 'board';
    // while the bosses are out there are more Celtic fans about for them to hide behind
    else if (r < (bossTime() ? 0.68 : 0.5)) kind = 'home';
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
      fan.speed = 1.2;
      if (fan.m.rank) { fan.boss = fan.m.rank; fan.speed = rankSpeed[fan.m.rank]; fan.nextDuck = rnd(0.6, 1.4); }
      if (fan.m.mood) fan.moods = moodSets[fan.m.mood];
      else if (faceImgs.length && facesOn === 'board') fan.face = faceImgs[fan.m.id % faceImgs.length];
    }
    return fan;
  }
  function newFanFor(row, m) {
    let fan;
    for (let i = 0; i < 500; i++) { fan = newFan(row); if (fan.kind === 'board' && fan.m === m) break; }
    return fan;
  }
  // Never long without a board member on screen (about a second at most: a hit one goes after 0.8s): after 0.35s with none, one waiting off the end comes
  // straight on, or one not on show takes the place of a fan waiting to come on (or joins a row).
  let boardGap = 0;
  const onShow = m => rows.some(w => w.fans.some(f => f.kind === 'board' && f.m === m));
  const waiting = (row, f) => row.dir > 0 ? f.x < -row.r : f.x > W + row.r;
  function bringBoard() {
    const edge = row => row.dir > 0 ? -row.r * 1.3 : W + row.r * 1.3;
    // rows with the most room at their entry end first
    const room = row => Math.min(W, ...row.fans.filter(f => !waiting(row, f) || f.kind === 'board').map(f => Math.abs(f.x - edge(row))));
    const order = rows.slice().sort((a, b) => room(b) / b.r - room(a) / a.r);
    for (const row of rows) for (const f of row.fans) {
      if (f.kind === 'board' && !f.hit && !f.gone && waiting(row, f)) {
        // move it to the front of the queue of its own row
        f.x = edge(row); return;
      }
    }
    const m = boardUp().find(m => !onShow(m));
    if (!m) return;
    const row = order[0];
    let f = row.fans.find(f => f.kind !== 'board' && !f.hit && waiting(row, f));
    if (!f) { f = { extra: true }; row.fans.push(f); }
    const added = f.extra;
    for (const k of Object.keys(f)) delete f[k];
    Object.assign(f, newFanFor(row, m), { x: edge(row), extra: added });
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
  // sacking a board member puts time on the clock; a banner says so in the middle of the stand
  let extra = 0, banner = null;
  const timeLeft = () => roundTime + extra - elapsed;

  function start() {
    score = 0; elapsed = 0; combo = 0; hits = 0; throws = 0;
    boardHits = board.map(() => 0);
    extra = 0; banner = null; boardGap = 0;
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
          <div><span class="dot" style="background:repeating-linear-gradient(45deg,#018749 0 3px,#c8c8c8 3px 6px)"></span>Board members: 20, then 5 more each time. Five hits and they're sacked (+5s)</div>
          <div><span class="dot" style="background:#ff6b5e"></span>Sack all four and the bosses come out: quicker, ducking and hiding behind Celtic fans</div>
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
        ${boardHits.some(n => n) ? '<p><b>The board</b>' + (sacked(boss) ? ' The battle is over, the rebels have won!' : '') + '<br>' + board.filter(m => boardHits[m.id])
          .map(m => m.title + ': ' + (sacked(m) ? 'sacked' : boardHits[m.id] + (boardHits[m.id] > 1 ? ' hits' : ' hit'))).join('<br>') + '</p>' : ''}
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
    const vx = best.fan.vx !== undefined ? best.fan.vx : rowV(best.row) * (best.fan.speed || 1);
    return { tx: best.g.hx + vx * time, ty: best.g.hy + best.g.r * 0.3 };
  }
  function throwAt(tx, ty) {
    if (!playing || timeLeft() <= 0) return;
    const now = performance.now();
    if (now - lastThrow < 200 || shots.length >= 4) return;
    lastThrow = now;
    throws++;
    ({ tx, ty } = assist(tx, ty, item));
    const ox = W / 2 + (tx - W / 2) * 0.2, oy = handY - U * 0.5;
    shots.push({ ox, oy, tx, ty: Math.max(standTop, ty), t: 0, kind: item, spin: Math.random() < 0.5 ? 1 : -1 });
    nextItem();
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
      nextItem();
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
    // the ones in front first: a throw at a boss hiding behind a fan hits the fan
    for (const fan of [...row.fans.filter(f => !f.boss), ...row.fans.filter(f => f.boss)]) {
      if (fan.gone || fan.hit || fan.duck > 0.55) continue;
      const g = fanGeom(row, fan, now);
      const inHead = Math.hypot(s.tx - g.hx, s.ty - g.hy) < g.r * 1.2 * it.reach;
      const inBody = Math.abs(s.tx - g.hx) < g.r * 1.15 * it.reach && s.ty > g.hy && s.ty < g.wallTop;
      if (!inHead && !inBody) continue;
      fan.hit = now; fan.splat = it.splat;
      const k = kinds[fan.kind];
      let pts = k.points;
      if (fan.kind === 'away') pts += Math.round((row.n - 1 - row.i) / (row.n - 1) * 4) * 5;
      let out = false;
      if (fan.kind === 'board') {
        pts += Math.min(6, boardHits[fan.m.id]++) * 5 + (fan.m.rank === 'boss' ? 40 : fan.m.rank === 'sub' ? 20 : 0);
        if (sacked(fan.m)) { out = true; pts += fan.m.rank === 'boss' ? 200 : fan.m.rank === 'sub' ? 100 : 25; }
      }
      if (pts > 0) {
        pts = Math.round(pts * it.points);
        combo++; hits++;
        if (combo >= 3) pts += (combo - 2) * 2;
      } else combo = 0;
      score = Math.max(0, score + pts);
      pops.push({ x: g.hx, y: g.hy - g.r * 1.6, t: now, c: pts > 0 ? '#ffd54a' : '#ff6b5e',
        text: (pts > 0 ? '+' : '') + pts + (Math.random() < 0.5 || pts < 0 || fan.kind === 'ref' || fan.kind === 'board' ? '  ' + pick(k.say) : '') });
      if (fan.kind === 'board') pops.push({ x: g.hx, y: g.hy - g.r * 2.6, t: now, c: '#fff', text: fan.m.title + (out ? ' SACKED!' : '') });
      if (out) sackedOne(fan.m, now);
      if (combo >= 3 && pts > 0) pops.push({ x: g.hx, y: g.hy - g.r * 0.2, t: now, c: '#fff', text: 'Combo ×' + combo });
      return;
    }
    wallSplats.push({ x: s.tx, y: s.ty, c: it.splat, t: now, r: row.r * 0.7, behind: true });
    miss();
  }
  function miss() { combo = 0; }
  function sackedOne(m, now) {
    const left = board.filter(b => !b.rank && !sacked(b)).length;
    extra += m.rank === 'boss' ? 0 : m.rank === 'sub' ? 10 : 5;
    if (m === boss) banner = { text: 'The battle is over,', sub: 'the rebels have won!', t: now, d: 4, big: true };
    else if (m === sub) banner = { text: m.title + ' sacked! +10s', sub: 'Here comes the boss: ' + boss.title, t: now };
    else if (!left) banner = { text: 'The board has been cleared, but...', sub: "they've brought Lawwell back!!", t: now, d: 3.5, big: true };
    else banner = { text: m.title + ' sacked! +5s', sub: left + ' to go', t: now };
    // a boss due on comes straight on, at the end of the middle row
    const next = boardUp()[0];
    if (next && next.rank) {
      const row = rows[Math.floor(rows.length / 2)], f = row.fans.find(f => !f.hit && f.kind !== 'board') || row.fans[0];
      enter(row, f, false);
      for (const k of Object.keys(f)) if (k !== 'x') delete f[k];
      const x = f.x; Object.assign(f, newFanFor(row, next), { x });
    }
  }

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
    // the built-in faces change with each hit and go redder too (a little less red than pictures)
    if (fan.moods) ctx.globalAlpha = Math.min(0.5, 0.11 * dmg);
    if (cut) {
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
    // from the canvas's real size, so a canvas not yet remade after a small resize is just stretched
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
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
      // the bosses behind everyone else in their row
      for (const fan of row.fans) if (fan.boss && fan.duck < 0.999 && !fan.gone) drawFan(row, fan, now);
      for (const fan of row.fans) if (!fan.boss && fan.duck < 0.999 && !fan.gone) drawFan(row, fan, now);
      ctx.restore();
      for (const s of wallSplats) if (s.behind && rowAt(s.y) === row) splat(s, now);
      ctx.fillStyle = '#3a3d3a'; ctx.fillRect(0, wallTop, W, row.y + row.h - wallTop);
      ctx.fillStyle = '#6a6d6a'; ctx.fillRect(0, wallTop, W, Math.max(1, row.r * 0.12));
      for (const s of wallSplats) if (!s.behind && rowAt(s.y) === row) splat(s, now);
    }
    // advertising board (its words slide along) and grass
    ctx.fillStyle = '#018749'; ctx.fillRect(0, standBottom, W, U * 1.6);
    ctx.fillStyle = '#fff'; ctx.font = 'bold ' + U * 0.95 + 'px sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    const words = 'SACK THE BOARD  ·  ', ww = ctx.measureText(words).width;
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
      const age = now - p.t, half = Math.min(W / 2, ctx.measureText(p.text).width / 2 + U * 0.4);
      // kept below the score line at the top
      const px = Math.min(W - half, Math.max(half, p.x)), py = Math.max(U * 3, p.y) - age * U * 2 * (p.y > U * 4 ? 1 : 0.3);
      ctx.globalAlpha = Math.max(0, 1 - age / 1.1);
      ctx.strokeText(p.text, px, py);
      ctx.fillStyle = p.c; ctx.fillText(p.text, px, py);
    }
    ctx.globalAlpha = 1;
    // top line: score, time, best
    ctx.fillStyle = '#000a'; ctx.fillRect(0, 0, W, U * 2.4);
    ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.font = 'bold ' + U * 1.1 + 'px sans-serif';
    ctx.textAlign = 'left'; ctx.fillText('Score ' + score, U * 0.6, U * 1.2);
    const left = Math.max(0, Math.ceil(timeLeft()));
    ctx.textAlign = 'center'; ctx.fillStyle = left <= 10 && playing ? '#ff6b5e' : '#ffd54a';
    ctx.fillText(Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'), W / 2, U * 1.2);
    ctx.fillStyle = '#ffffffaa'; ctx.font = U * 0.8 + 'px sans-serif'; ctx.textAlign = 'right';
    ctx.fillText('Best ' + best(), W - U * 3.6, U * 1.2);
    ctx.fillStyle = '#ffd54a'; ctx.fillRect(0, U * 2.4 - U * 0.18, W * Math.min(1, left / roundTime), U * 0.18);
    // banner: who's been sacked, who's next
    if (banner && now - banner.t < (banner.d || 2.2)) {
      const age = now - banner.t, by = standTop + (standBottom - standTop) * 0.42;
      ctx.globalAlpha = Math.min(1, ((banner.d || 2.2) - age) * 2);
      const big = Math.min(U * 1.3, W / 18), gap = banner.big ? Math.max(U * 0.65, big * 0.62) : U * 0.65;
      ctx.fillStyle = '#0009'; ctx.fillRect(0, by - gap - U * 1.05, W, gap * 2 + U * 2.1);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      // the words made smaller if they'd run off a narrow screen
      const fit = (txt, size, bold) => { ctx.font = (bold ? 'bold ' : '') + size + 'px sans-serif';
        const w = ctx.measureText(txt).width; if (w > W * 0.94) ctx.font = (bold ? 'bold ' : '') + size * W * 0.94 / w + 'px sans-serif'; };
      fit(banner.text, Math.min(U * 1.3, W / 18), true); ctx.fillStyle = '#3fd46b';
      ctx.fillText(banner.text, W / 2, by - gap);
      // the big ones (board cleared, the battle won) in two lines the same size
      fit(banner.sub, banner.big ? Math.min(U * 1.3, W / 18) : Math.min(U * 0.95, W / 24), banner.big); ctx.fillStyle = banner.big ? '#3fd46b' : '#a8ecb8';
      ctx.fillText(banner.sub, W / 2, by + gap);
      ctx.globalAlpha = 1;
    }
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
    if (playing) {
      const seen = rows.some(row => row.fans.some(f => f.kind === 'board' && !f.hit && !f.gone && !waiting(row, f)));
      boardGap = seen ? 0 : boardGap + dt;
      if (boardGap > 0.35) { boardGap = 0; bringBoard(); }
    }
    for (const row of rows) {
      const v = rowV(row);
      for (const fan of row.fans) {
        const px = fan.x;
        if (fan.boss && !fan.hit) bossMove(row, fan, v, dt, now);
        else fan.x += v * (fan.speed || 1) * dt;
        fan.vx = dt ? (fan.x - px) / dt : 0;
        const off = row.dir > 0 ? fan.x > W + row.r * 3 : fan.x < -row.r * 3;
        // a hit fan sinks out of sight, then a new one comes on at the far end (one added to bring a board
        // member on just leaves)
        if (off || (fan.hit && now - fan.hit > (fan.kind === 'board' ? 0.8 : 1.1))) { if (fan.extra) fan.leave = true; else enter(row, fan, false); continue; }
        // away fans (and the ref) duck behind the seats now and then, more as the game goes on
        fan.nextDuck -= dt;
        if (fan.nextDuck <= 0 && (fan.kind === 'away' || fan.kind === 'ref' || fan.kind === 'board') && !fan.hit && !fan.hop) {
          fan.ducking = !fan.ducking;
          // the bosses duck more often and quicker (the boss most); the other four a bit less than the away fans
          // to start with, more with every hit they've taken this round
          const hurt = fan.kind === 'board' && !fan.boss ? boardHits[fan.m.id] : 0;
          fan.nextDuck = fan.ducking ? (fan.boss ? rnd(0.35, 0.75) : rnd(0.5, 1.1))
            : fan.boss === 'boss' ? rnd(0.6, 1.3) : fan.boss ? rnd(0.8, 1.7)
            : fan.kind === 'board' ? rnd(1.8, 4.5) * (1 - t * 0.4) / (1 + hurt * 0.3)
            : rnd(1.2, 3.5) * (1 - t * 0.5);
        }
        const dv = fan.boss === 'boss' ? 13 : fan.boss ? 10 : 6;
        fan.duck = Math.max(0, Math.min(1, fan.duck + (fan.ducking ? dv : -dv) * dt));
      }
    }
    if (hops.length) doHops(now);
    for (const row of rows) if (row.fans.some(f => f.leave)) row.fans = row.fans.filter(f => !f.leave);
    for (const s of shots) {
      s.t += dt / items[s.kind].time;
      if (s.t >= 1) land(s, now);
    }
    shots = shots.filter(s => s.t < 1);
    pops = pops.filter(p => now - p.t < 1.1);
    wallSplats = wallSplats.filter(s => now - s.t < 2.5);
    if (playing && timeLeft() <= 0 && !shots.length) { playing = false; showMenu(true); }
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
  ['📊 Table', makeButton('📊 Table', openTable)],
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
    /* folded long quotes: the forum paints them with a gradient of its own light colours (left white on dark
       themes, the fade under the words fading to it) and the "Show full quote" button in its own colour */
    body blockquote.blockquote-collapse { background-image:none !important; }
    body .blockquote-readmore:not(#x) { color:${t[3]} !important; -webkit-text-fill-color:${t[3]} !important;
      background:${t[1]} !important; border:0 !important; padding:2px 10px !important; border-radius:9px !important; }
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
    if (el.querySelector('img, video, input, textarea, button, svg, kds-score, kds-pager, kds-fixtures, kds-sport')) return;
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
sportPanel();   // NFL (and later other sports) threads: the week's games from ESPN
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
// (2.29) Classic topic rows again too: the forum's stylesheet or a new width can change which avatar box it shows
const settle = () => { fitBanner(); retroDress(); tightenPosts(); trimAvatars(); if (current === 'Classic') classicTopicRows(); };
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
