// Saved replies for the outside feeds the script asks (ESPN, BBC, smilies, logos), shared by render.js and sweep.js.
// feeds(r, u) answers the request and returns true, or returns false for anything else.
const fs = require('fs');
module.exports = (r, u) => {
  if (u.pathname.startsWith('/posting.php') && u.searchParams.get('mode') === 'smilies' && r.request().resourceType() !== 'document') { r.fulfill({ contentType: 'text/html', body: '<html><body>' + [':thumbsup:',':lol:',':heart:',':cry:',':mad:',':shock:',':lolhuns:',':carrot:'].map((c,i)=>`<img src="./forum_data/forums.er/eref/erefugees/smilies/https://groups.tapatalk-cdn.com/smilies/58782/s${i}.gif" alt="${c}">`).join('') + '</body></html>' }); return true; }
  const run = () => {
    // (2.65) the user's own crests, hosted in this repository's crests/ folder: served from the checkout, so they work before they're on main
    { const m = u.hostname === 'raw.githubusercontent.com' && u.pathname.match(/\/((?:crests|game-faces|f1-logos|players)\/[\w-]+\.webp)$/);
      if (m) { const f = __dirname + '/../' + m[1]; return fs.existsSync(f) ? r.fulfill({ contentType: 'image/webp', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' }); } }
    // (2.68) ☰ 🎬 Videos: the GitHub job's videos.json (feeds branch), saved in Kds-Test-Pages/yt/videos.json; thumbnails (i.ytimg.com,
    // blocked here) as grey 16:9 pictures with the video id's first letter
    if (u.hostname === 'raw.githubusercontent.com' && /\/feeds\/videos\.json$/.test(u.pathname)) {
      const f = (process.env.YT_FILE || '/home/user/kds-test-pages/yt/videos.json');
      return r.fulfill({ contentType: 'text/plain', headers: { 'access-control-allow-origin': '*' }, body: fs.existsSync(f) ? fs.readFileSync(f) : '{}' });
    }
    if (u.hostname === 'i.ytimg.com') { const id = (u.pathname.split('/')[2] || '?');
      return r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180" fill="#6a6a6a"/>' +
        '<text x="160" y="110" font-size="70" text-anchor="middle" fill="#ddd" font-family="sans-serif">' + id[0].replace(/[<&]/g, '') + '</text></svg>' }); }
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
    return null;
  };
  const res = run();
  return res !== null;
};
