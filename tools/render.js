// Show a real forum page (cleaned copy + the forum's real stylesheet) with the script, in any theme.
// usage: node tools/render.js <page> <theme> <phone|desktop|phonedesk> [settingsJSON]   (run from a folder holding real/ and fa/)
// env: PROBE (JS evaluated after 6.5s, result printed), INIT (init script), URLPATH (address to open instead of the page's own)
const { chromium, devices } = require('playwright');
const fs = require('fs');
const [page, theme, device, extra] = process.argv.slice(2);
const script = fs.readFileSync('/home/user/Kds-Advanced/kds-themes.user.js', 'utf8');
// the page's own stylesheet file (real/<page>.css, from Kds-Test-Pages), else the old shared one
const css = fs.readFileSync(fs.existsSync(`real/${page}.css`) ? `real/${page}.css` : 'real/forum3.css', 'utf8');
const fa = 'fa/package/';
let html = fs.readFileSync(`real/${page}-clean.html`, 'utf8')
  .replace(/(<span class="reaction-emoji[^"]*"[^>]*>)[^<]+(<\/span>)/g, '$1$2')
  .replace('</body>', `<script>const M={like:'👍',love:'❤️',haha:'😄',hug:'🤗',wow:'😮',sad:'😢',angry:'😡'};
   const fill=()=>document.querySelectorAll('span.reaction-emoji').forEach(s=>{ if(!s.textContent && M[s.dataset.reactionEmoji]) s.textContent=M[s.dataset.reactionEmoji]; });
   setTimeout(()=>{fill(); const lc=document.querySelector('.like-count'); if(lc) lc.insertAdjacentHTML('beforeend','<div class="reaction-summary-list"><button class="reaction-summary"><span class="icon emotion-icons">😄</span><span class="reaction-count">5</span></button><button class="reaction-summary"><span class="icon emotion-icons"><span class="reaction-emoji reaction-emoji-md">😢</span></span><span class="reaction-count">2</span></button></div>');},1500); setInterval(fill,400);</script></body>`)
  .replace('</head>', '<style>.reaction-emoji{display:inline !important;width:auto !important;height:auto !important}</style></head>').replace('</head>', `<style>${css.replace(/<\/style/gi, '')}</style></head>`);
const paths = { deep: '/viewtopic.php?f=5&t=145493&view=unread', live: '/omonia-nicosia-v-celtic-live-match-thread-ft-2-3-d-t145493-s0.html',
  midweek: '/midweek-match-thread-mon-7th-fri-11th-december-202-t145487.html',
  longtest: '/midweek-match-thread-mon-7th-fri-11th-december-202-t145487.html', midweekraw: '/midweek-match-thread-mon-7th-fri-11th-december-202-t145487.html', forum: '/celtic-football-club-discussion-forum-f5/', home: '/', forum3: '/celtic-football-club-discussion-forum-f5/', home3: '/', posting: '/ucp.php?i=pm&mode=compose', profile: '/memberlist.php?mode=viewprofile&u=1' };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext(device === 'phone' ? devices['Pixel 7'] : device === 'phonedesk' ? { viewport: { width: 980, height: 2000 }, screen: { width: 412, height: 915 }, hasTouch: true, deviceScaleFactor: 1 } : { viewport: { width: 1280, height: 900 } });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', e => errors.push(e.message.slice(0, 120)));
  await p.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.pathname.startsWith('/posting.php') && u.searchParams.get('mode') === 'smilies' && r.request().resourceType() !== 'document') return r.fulfill({ contentType: 'text/html', body: '<html><body>' + [':thumbsup:',':lol:',':heart:',':cry:',':mad:',':shock:',':lolhuns:',':carrot:'].map((c,i)=>`<img src="./forum_data/forums.er/eref/erefugees/smilies/https://groups.tapatalk-cdn.com/smilies/58782/s${i}.gif" alt="${c}">`).join('') + '</body></html>' });
    // forum smilies (groups.tapatalk-cdn.com is blocked here): a stand-in orange carrot so the layout can be seen
    if (u.hostname === 'groups.tapatalk-cdn.com' && !/\/s\d\.gif$/.test(u.pathname)) return r.fulfill({ contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><path d="M4 17 L14 5 L16 7 Z" fill="#f08a1c"/><path d="M14 5 l2-3 M15 6 l4-1 M14 5 l3 0" stroke="#3a3" stroke-width="1.6"/></svg>' });
    if (u.pathname.includes('/smilies/')) { const m=u.pathname.match(/\/s(\d)\.gif/); if(!m) return r.abort(); const i=+m[1]; const cols=['#c80','#080','#c00','#08c','#a00','#880','#606','#f80']; return r.fulfill({ contentType:'image/svg+xml', body:`<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><circle cx="10" cy="10" r="9" fill="${cols[i]}"/></svg>`}); }
    // ESPN team logos (not reachable from the cloud session): a grey disc in their place
    // (ESPN_PAD=1: the disc sits high with empty space under it, like some real ESPN crests, to test trimming)
    if (u.hostname === 'a.espncdn.com') return r.fulfill({ contentType: 'image/svg+xml',
      headers: { 'access-control-allow-origin': '*' },
      body: process.env.ESPN_PAD ? '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"><circle cx="24" cy="14" r="12" fill="#888"/></svg>'
        : '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"><circle cx="24" cy="24" r="22" fill="#888"/></svg>' });
    // ESPN score feeds: saved real replies in Kds-Test-Pages/espn/<league>_<date>.json (ESPN_DIR), else no games
    if (u.hostname === 'site.api.espn.com') {
      // league team lists (club crests): Kds-Test-Pages/espn/teams/<league>.json
      const tl = u.pathname.match(/soccer\/([^/]+)\/teams$/);
      if (tl) {
        const f = (process.env.ESPN_DIR || '/home/user/kds-test-pages/espn') + '/teams/' + tl[1] + '.json';
        return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
          body: fs.existsSync(f) ? fs.readFileSync(f) : '{}' });
      }
      // one game's line-ups and stats (scoreboard ▾): Kds-Test-Pages/espn/summary_<league>_<event>.json
      const sm = u.pathname.match(/soccer\/([^/]+)\/summary$/);
      if (sm) {
        const f = (process.env.ESPN_DIR || '/home/user/kds-test-pages/espn') + '/summary_' + sm[1] + '_' + u.searchParams.get('event') + '.json';
        return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
          body: fs.existsSync(f) ? fs.readFileSync(f) : '{}' });
      }
      // a team's results / fixtures (☰ Celtic): Kds-Test-Pages/espn/soccer-all_team<id>_schedule.json / _fixtures.json
      const ts = u.pathname.match(/soccer\/([^/]+)\/teams\/(\d+)\/schedule$/);
      if (ts) {
        const f = (process.env.ESPN_DIR || '/home/user/kds-test-pages/espn') + '/soccer-' + ts[1] + '_team' + ts[2] + '_' +
          (u.searchParams.get('fixture') ? 'fixtures' : 'schedule') + '.json';
        return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
          body: fs.existsSync(f) ? fs.readFileSync(f) : '{"events":[]}' });
      }
      // a team's squad with season stats (⚽ Fixtures → Squad): Kds-Test-Pages/espn/soccer-<league>_team<id>_roster.json
      const ro = u.pathname.match(/soccer\/([^/]+)\/teams\/(\d+)\/roster$/);
      if (ro) {
        const f = (process.env.ESPN_DIR || '/home/user/kds-test-pages/espn') + '/soccer-' + ro[1] + '_team' + ro[2] + '_roster.json';
        return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
          body: fs.existsSync(f) ? fs.readFileSync(f) : '{}' });
      }
      const m = u.pathname.match(/soccer\/([^/]+)\/scoreboard/);
      // other sports (games panel): <sport>-<league>_now.json, or _w<week>.json for another week
      const o = !m && u.pathname.match(/sports\/([^/]+)\/([^/]+)\/(scoreboard|standings|rankings)/);
      const dir = process.env.ESPN_DIR || '/home/user/kds-test-pages/espn';
      const f = o ? dir + '/' + o[1] + '-' + o[2] + '_' + (o[3] !== 'scoreboard' ? o[3] : u.searchParams.get('week') ? 'w' + u.searchParams.get('week')
          : u.searchParams.get('dates') ? 'd' + u.searchParams.get('dates') : 'now') + '.json'
        : dir + '/' + (m ? m[1] : 'x') + '_' + u.searchParams.get('dates') + '.json';
      return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
        body: fs.existsSync(f) ? fs.readFileSync(f) : '{"events":[]}' });
    }
    // BBC scores data: saved real replies in Kds-Test-Pages/bbc/<yyyymmdd>.json (BBC_DIR), else no games
    if (u.hostname === 'web-cdn.api.bbci.co.uk') {
      // the Celtic news stream (2.51): bbc/celtic_topic_stream.json
      const f = (process.env.BBC_DIR || '/home/user/kds-test-pages/bbc') + '/' + (u.pathname.includes('/topic-stream') ? 'celtic_topic_stream'
        : (u.searchParams.get('selectedStartDate') || '').replace(/-/g, '')) + '.json';
      return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
        body: fs.existsSync(f) ? fs.readFileSync(f) : '{"eventGroups":[]}' });
    }
    if (r.request().resourceType() === 'document') return r.fulfill({ contentType: 'text/html', body: html });
    if (u.pathname.endsWith('font-awesome.min.css')) return r.fulfill({ contentType: 'text/css', body: fs.readFileSync(fa + 'css/font-awesome.min.css') });
    const font = u.pathname.match(/fonts\/(fontawesome-webfont\.\w+)/);
    if (font) return r.fulfill({ body: fs.readFileSync(fa + 'fonts/' + font[1]) });
    if (u.href.includes('kerrydale-retro-banner')) return r.fulfill({ contentType: 'image/png', body: fs.readFileSync('/home/user/Kds-Advanced/kerrydale-retro-banner-cropped.png') });
    r.abort();
  });
  await p.addInitScript(([t, e]) => {
    if (t !== 'none') localStorage.setItem('kdsTheme', t);
    if (e) localStorage.setItem('kdsSettings', e);
  }, [theme, extra || '']);
  if (process.env.INIT) await p.addInitScript(process.env.INIT);
  if (theme !== 'none') await p.addInitScript(script);
  await p.goto('https://kerrydalestreet.co.uk' + (process.env.URLPATH || paths[page]));
  await p.waitForTimeout(6500);
  const name = `shot-${page}-${theme}-${device}.png`;
  if (process.env.PROBE) console.log(await p.evaluate(process.env.PROBE));
  await p.screenshot({ path: name });
  await p.screenshot({ path: name.replace('.png', '-full.png'), fullPage: true });
  console.log(name, 'errors:', [...new Set(errors)]);
  await b.close();
})();
