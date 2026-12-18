// Sweep: every theme, open every dropdown (the way phpBB does; the forum's own JS is not in the saved copies, so menus near
// the edge are not pulled back on screen as they are on the real site) and the script's taskbar / Bookmarks / Pinned / Settings.
// Reports page errors, low contrast, blue, writing off screen, covered menu items; saves crops in sweep/.
// usage (from a folder holding real/ and fa/, see render.js): node sweep.js <page> <urlpath> <phone|desktop> [theme,theme]
const { chromium, devices } = require('playwright');
const fs = require('fs');
const feeds = require('./feeds');
const [page, urlpath, device, only] = process.argv.slice(2);
const script = fs.readFileSync('/home/user/Kds-Advanced/kds-themes.user.js', 'utf8');
const css = fs.readFileSync(`real/${page}.css`, 'utf8');
const fa = 'fa/package/';
const html = fs.readFileSync(`real/${page}-clean.html`, 'utf8')
  .replace('</head>', `<style>${css.replace(/<\/style/gi, '')}</style></head>`);
const themes = (only || 'Original,Green & White,Midnight,Black,Sepia,Retro,Classic').split(',');
fs.mkdirSync('sweep', { recursive: true });

// runs in the page: helpers for colour checks
const helpers = () => {
  window.__rgb = s => { const m = (s || '').match(/[\d.]+/g); if (!m) return null;
    // newer colours come as color(srgb 0.9 0.9 0.9 / 0.5), from 0 to 1
    return /^color\(srgb/.test(s) ? m.slice(0, 4).map((v, i) => i < 3 ? v * 255 : +v) : m.slice(0, 4).map(Number); };
  window.__bg = el => {
    for (let e = el; e && e.nodeType === 1; e = e.parentElement || (e.getRootNode().host)) {
      const c = __rgb(getComputedStyle(e).backgroundColor);
      if (c && (c[3] === undefined || c[3] > 0.5)) return c;
    }
    return [255, 255, 255];
  };
  window.__lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
    return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
  window.__contrast = (a, b) => { const x = __lum(a), y = __lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  window.__blue = c => c && (c[3] === undefined || c[3] > 0.3) && c[2] > c[0] + 40 && c[2] > c[1] + 25;
  window.__shown = el => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05; };
  // problems inside a box: unreadable text, blue, off the screen
  window.__check = (root, label) => {
    const out = [];
    const all = [root, ...root.querySelectorAll('*')];
    const vw = document.documentElement.clientWidth;
    all.forEach(el => {
      if (!__shown(el)) return;
      const s = getComputedStyle(el);
      const txt = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.nodeValue.trim()).join(' ').trim();
      const name = el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
      if (el.closest('.content [style*="background"], .content [style*="color"]')) return; // posters' own colours
      if (txt && s.fontSize !== '0px') {
        const fg = __rgb(s.webkitTextFillColor && s.webkitTextFillColor !== s.color ? s.webkitTextFillColor : s.color);
        const c = __contrast(fg, __bg(el));
        if (c < 3) out.push(`${label}: low contrast ${c.toFixed(1)} "${txt.slice(0, 30)}" (${name})`);
        if (__blue(fg)) out.push(`${label}: blue text "${txt.slice(0, 30)}" ${s.color} (${name})`);
      }
      if (__blue(__rgb(s.backgroundColor))) out.push(`${label}: blue background ${s.backgroundColor} (${name})`);
      ['borderTopColor', 'borderLeftColor'].forEach(k => {
        const w = parseFloat(s[k.replace('Color', 'Width')]);
        if (w > 0 && s[k.replace('Color', 'Style')] !== 'none' && __blue(__rgb(s[k]))) out.push(`${label}: blue border ${s[k]} (${name})`);
      });
      if ((el.matches('svg, svg *')) && __blue(__rgb(s.fill))) out.push(`${label}: blue icon fill ${s.fill} (${name})`);
      const r = el.getBoundingClientRect();
      if (txt && (r.right > vw + 2 || r.left < -2)) out.push(`${label}: off screen "${txt.slice(0, 30)}" left ${Math.round(r.left)} right ${Math.round(r.right)} of ${vw} (${name})`);
    });
    return out;
  };
};

(async () => {
  const b = await chromium.launch();
  for (const theme of themes) {
    const ctx = await b.newContext(device === 'phone' ? devices['Pixel 7'] : { viewport: { width: 1280, height: 900 } });
    const p = await ctx.newPage();
    const errors = [];
    p.on('pageerror', e => errors.push(e.message.slice(0, 120)));
    await p.route('**/*', r => {
      const u = new URL(r.request().url());
      if (feeds(r, u)) return;
      if (r.request().resourceType() === 'document') return r.fulfill({ contentType: 'text/html', body: html });
      if (u.pathname.endsWith('font-awesome.min.css')) return r.fulfill({ contentType: 'text/css', body: fs.readFileSync(fa + 'css/font-awesome.min.css') });
      const font = u.pathname.match(/fonts\/(fontawesome-webfont\.\w+)/);
      if (font) return r.fulfill({ body: fs.readFileSync(fa + 'fonts/' + font[1]) });
      if (u.href.includes('kerrydale-retro-banner')) return r.fulfill({ contentType: 'image/png', body: fs.readFileSync('/home/user/Kds-Advanced/kerrydale-retro-banner-cropped.png') });
      r.abort();
    });
    await p.addInitScript(t => localStorage.setItem('kdsTheme', t), theme);
    await p.addInitScript(script);
    await p.addInitScript(helpers);
    await p.goto('https://kerrydalestreet.co.uk' + urlpath);
    await p.waitForTimeout(5000);
    const tag = `${page}-${theme.replace(/\W/g, '')}-${device}`;
    const problems = [];
    const shot = async (name, sel) => {
      const el = sel && await p.$(sel);
      try { if (el) await el.screenshot({ path: `sweep/${tag}-${name}.png` }); else await p.screenshot({ path: `sweep/${tag}-${name}.png` }); } catch (e) { problems.push(`${name}: screenshot failed ${e.message.slice(0, 60)}`); }
    };
    // whole page (theme == Original is the forum as is: report but expect blue there)
    problems.push(...await p.evaluate(() => __check(document.body, 'page')));

    // the forum's dropdowns (its own JS is stripped from the copy, so opened the way phpBB does)
    const n = await p.evaluate(() => document.querySelectorAll('.dropdown-container').length);
    for (let i = 0; i < n; i++) {
      const res = await p.evaluate(i => {
        const c = document.querySelectorAll('.dropdown-container')[i];
        if (!__shown(c)) return { skip: true };
        const d = c.querySelector(':scope > .dropdown, .dropdown');
        if (!d) return { skip: true };
        d.classList.remove('hidden'); d.style.display = 'block'; c.classList.add('dropdown-visible');
        c.scrollIntoView({ block: 'center' });
        // the forum's JS (phpBB toggleDropdown) moves a menu back inside the screen; do the same
        { const W = document.documentElement.clientWidth; d.style.marginLeft = '0';
          const r = d.getBoundingClientRect();
          if (r.right + 2 > W) d.style.marginLeft = Math.max(2 - r.left, W - r.right - 2) + 'px';
          else if (r.left < 2) d.style.marginLeft = (2 - r.left) + 'px'; }
        const name = (c.className.split(/\s+/).find(k => /jump|sort|sr-b|newtopic|profile|nml|share/.test(k)) || 'dd') + i;
        d.setAttribute('data-sweep', name);
        const r = d.getBoundingClientRect();
        const out = __shown(d) ? __check(d, name) : [`${name}: dropdown does not show (size ${Math.round(r.width)}x${Math.round(r.height)})`];
        // something drawn on top of the menu?
        if (__shown(d)) {
          const items = [...d.querySelectorAll('a, li, label, select, input')].filter(__shown);
          items.slice(0, 6).forEach(it => { const q = it.getBoundingClientRect(); const x = q.left + q.width / 2, y = q.top + q.height / 2;
            if (y < 0 || y > innerHeight) return; const top = document.elementFromPoint(x, y);
            if (top && !d.contains(top) && !top.closest('[data-kds-float]')) out.push(`${name}: item "${it.textContent.trim().slice(0, 20)}" covered by ${top.tagName.toLowerCase()}.${top.className}`); });
        }
        return { name, out };
      }, i);
      if (res.skip) continue;
      problems.push(...res.out);
      await shot(res.name, `[data-sweep="${res.name}"]`);
      await p.evaluate(i => { const c = document.querySelectorAll('.dropdown-container')[i]; const d = c.querySelector('.dropdown');
        d.style.display = 'none'; c.classList.remove('dropdown-visible'); }, i);
    }

    // the script's own taskbar (2.53: a shadow root on the bar div) and the boards it opens
    const barRoot = () => { const bar = document.querySelector('[data-kds-float="bar"]'); return bar && bar.shadowRoot; };
    const clickText = async (re) => p.evaluate(src => {
      const re = new RegExp(src);
      const bar = document.querySelector('[data-kds-float="bar"]');
      const pool = [...document.querySelectorAll('button, a'), ...(bar && bar.shadowRoot ? bar.shadowRoot.querySelectorAll('button') : [])];
      const b = pool.find(e => re.test(e.textContent.replace(/\s+/g, ' ').trim()) && __shown(e));
      if (b) b.click(); return !!b;
    }, re.source);
    const barOpen = () => p.evaluate(() => { const bar = document.querySelector('[data-kds-float="bar"]'); return !!bar && getComputedStyle(bar).display !== 'none'; });
    await p.evaluate(() => window.scrollTo(0, 0));
    if (!await clickText(/^☰$/)) problems.push('no ☰ button');
    await p.waitForTimeout(400);
    problems.push(...await p.evaluate(() => { const bar = document.querySelector('[data-kds-float="bar"]');
      if (!bar || !bar.shadowRoot) return ['taskbar missing'];
      const out = []; bar.shadowRoot.querySelectorAll('*').forEach(el => { if (el.children.length === 0 || el.matches('button')) out.push(...__check(el, 'taskbar')); });
      const r = bar.getBoundingClientRect(); if (r.bottom > innerHeight + 2 || r.top < -2) out.push(`taskbar: off screen top ${Math.round(r.top)} bottom ${Math.round(r.bottom)} of ${innerHeight}`);
      return [...new Set(out)]; }));
    await shot('taskbar');
    const before = await p.evaluate(() => [...document.querySelectorAll('body > *')].filter(h => h.shadowRoot).map(h => h.tagName));
    for (const [label, re] of [['bookmarks', /Bookmarks/], ['pinned', /Pinned/], ['mentions', /Mentions/], ['news', /News/],
      ['fixtures', /Fixtures/], ['table', /Table/], ['find', /Find/], ['settings', /Settings/]]) {
      if (!await barOpen()) await clickText(/^☰$/);
      await p.waitForTimeout(200);
      const found = await p.evaluate(src => { const re = new RegExp(src); const bar = document.querySelector('[data-kds-float="bar"]');
        const b = bar && bar.shadowRoot && [...bar.shadowRoot.querySelectorAll('button')].find(e => re.test(e.textContent) && __shown(e));
        if (b) b.click(); return !!b; }, re.source);
      if (!found) { problems.push(`no ${label} button`); continue; }
      await p.waitForTimeout(label === 'fixtures' || label === 'table' || label === 'news' ? 2500 : 700);
      const r = await p.evaluate(([label, before]) => {
        // panels live in shadow roots: the newest host with an open shadow root that wasn't there before
        const hosts = [...document.querySelectorAll('body > *, html > *')].filter(h => h.shadowRoot && h.dataset.kdsFloat !== 'bar' && !/^KDS-(PAGER|SCORE|FAB)$/.test(h.tagName) && getComputedStyle(h).display !== 'none');
        const h = hosts.reverse().find(h => !h.dataset.sweep);
        if (!h) return [`${label}: panel not found`];
        h.shadowRoot.querySelectorAll('details').forEach(d => d.open = true);
        const out = [];
        h.shadowRoot.querySelectorAll('*').forEach(el => { if (el.children.length === 0 || el.matches('summary,label,button')) out.push(...__check(el, label)); });
        // the board's box itself on the screen
        const box = [...h.shadowRoot.children].find(e => e.getBoundingClientRect().width > 0) || h;
        const br = box.getBoundingClientRect();
        if (br.width > innerWidth + 2) out.push(`${label}: wider than the screen ${Math.round(br.width)} of ${innerWidth}`);
        const txt = h.shadowRoot.textContent.replace(/\s+/g, ' ').trim();
        if (/undefined|NaN|\[object|null\b/.test(txt)) out.push(`${label}: odd text "${(txt.match(/.{0,30}(undefined|NaN|\[object|null\b).{0,30}/) || [''])[0]}"`);
        h.setAttribute('data-sweep', label);
        return [...new Set(out)];
      }, [label, before]);
      problems.push(...r);
      await shot(label);
      await p.evaluate(() => document.querySelectorAll('[data-sweep]:not(.dropdown)').forEach(h => { if (h.shadowRoot) h.remove(); }));
      await p.waitForTimeout(200);
    }
    // page text the script wrote with gaps in it
    problems.push(...await p.evaluate(() => { const out = []; const walk = root => root.querySelectorAll('*').forEach(el => {
      if (el.shadowRoot) { const t = el.shadowRoot.textContent; const m = t.match(/.{0,30}(undefined|NaN|\[object Object\]).{0,30}/); if (m) out.push(`odd text in ${el.tagName}: "${m[0].replace(/\s+/g, ' ')}"`); walk(el.shadowRoot); } });
      walk(document); const m = document.body.innerText.match(/.{0,30}(\bundefined\b|\bNaN\b|\[object Object\]).{0,30}/); if (m) out.push(`odd page text: "${m[0]}"`); return out; }));

    // Classic thread: OPTIONS box
    if (theme === 'Classic' && await p.$('[data-kds-options] a')) {
      await p.click('[data-kds-options] a');
      await p.waitForTimeout(300);
      problems.push(...await p.evaluate(() => __check(document.querySelector('[data-kds-options]'), 'options')));
      await shot('options', '[data-kds-options]');
    }
    const uniq = [...new Set(problems)];
    console.log(`\n== ${theme} (${page}, ${device}) errors: ${JSON.stringify([...new Set(errors)])}`);
    uniq.filter(x => !/topictitle|\(b\)$/.test(x) || process.env.ALL).slice(0, 80).forEach(x => console.log('  ' + x));
    if (false) console.log(`  ... ${uniq.length - 60} more`);
    await ctx.close();
  }
  await b.close();
})();
