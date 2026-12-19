# Kerrydale Street themes

A single userscript, `kds-themes.user.js`, that changes how https://kerrydalestreet.co.uk/
(a Tapatalk-hosted Celtic forum, phpBB-like) looks and behaves for me only.
Current version: 2.79. I use Violentmonkey on an Android phone, sometimes with the site in desktop mode.

## How I want you to work

- Always give me or commit the whole script, never pieces to paste in. Editing on a phone is a pain.
- No theme may contain blue. Exceptions I asked for: the old Twitter bird in Classic keeps its real blue, the NFL games panel shows the teams' real logos, the F1 panel shows drivers' flags and the team badges, the tennis panel shows players' flags, fixture lists show club crests, and 🎬 Videos shows YouTube thumbnails.
- On every change, bump `@version` and the "Version x" label in the settings panel.
- No more Rangers features (said 18 Dec 2026, when a Rangers fixtures tab was offered). Keep the ones already there.
- Put install/update links in their own fenced code block (```), not inline, so the app
  shows a copy button.

## What it does

- Themes: Original, Green & White, Midnight (charcoal and amber), Black, Sepia, Retro
  (mimics the 2005-2014 forum), Classic (a closer copy of the 2008 Invision board from
  web.archive.org screenshots: bordered box on desktop, small Verdana, green title bars,
  grey/pale green topic rows, pale green bar with small green buttons under each post,
  grey quote boxes, square page buttons with [current] page), Office (2.77, a work spreadsheet disguise). Keep Retro as it is. Retro banner:
  https://raw.githubusercontent.com/arnoldtomkins69/Kds-Advanced/refs/heads/main/kerrydale-retro-banner-cropped.png
- Floating ☰ button opening a taskbar: theme, prev/next page, latest post, page
  shortcuts, my own shortcuts, bookmarks, settings. Buttons can be hidden. Since 2.53 a panel (shadow DOM on the bar div,
  boardPaint colours, repainted in apply(), max 520px wide, 70% of the screen tall): hoops strip, icon tiles (makeTile: emoji at
  either end of the label = icon, "(3)" = amber badge; setLabel() for themeBtn / mentionsBtn / newsBtn) in groups Getting about
  (Prev Next Latest Top Find) / Celtic (Fixtures Table News) / Mine (Bookmarks Pinned Mentions Account), Shortcuts as chips (pages +
  cfg.links), footer Theme · Game · Settings (accent). cfg.hidden names unchanged.
- Word swaps (capital letter kept only if the original had one) and word highlighting.
  No muting, the forum has that already.
- Match thread scoreboard (on / off / wins and draws / wins only). Since 2.24 older titles with the score between the
  names ("Celtic 0-1 huns: Post-match shouting into the void") count too: asMatch() rewrites them to the usual form.
  Since 2.25 also "Celtic vs huns: Match Thread || FT: 0-1" (vs, colon, no Live/Post: taken as live) and "Post Match Atrocity"
  (any word after Match); not Pre-Match, Matchday, MIDWEEK / Weekend threads. `:lolhuns:` emote centred
  underneath when a finished match is against Rangers, huns, sevco or zombies (since 2.25 only if Celtic won).
  Line-ups & stats (2.26, moreStart / moreParse / moreDraw): a "▾ Line-ups & stats" button at the bottom of the scoreboard opens
  Stats (possession, shots, on target, corners, saves, passes, pass accuracy, fouls, cards, offsides; split bars, Celtic's side
  green, the bigger number gold) and Line-ups (both teams with formation, XI goalkeeper -> defence -> midfield -> attacking mids ->
  forwards, ⚽ goals with pen/og, assists (didAssist) as a drawn football boot (bootSvg, 2.27; the boot emoji is blue on Android), 🟨🟥, ▼ off / ▲ on minutes, used subs then unused faded; since 2.27 one grid with rows names / XIs / subs so both Subs headings are level), venue + crowd.
  From ESPN's summary https://site.api.espn.com/apis/site/v2/sports/soccer/<league>/summary?event=<id> (CORS *, ~30KB gzipped;
  rosters[] with formation, roster[] jersey / starter / position / formationPlace / subbedIn / plays[] {clock, scoringPlay,
  didScore / didAssist, penaltyKick, ownGoal, yellowCard, redCard, substitution}; boxscore.teams[].statistics; gameInfo venue,
  attendance). The game is found on ESPN in celticLeagues (post #1's day, the next and the day before when finished (the score lookup too); today / yesterday when live,
  again every 5 min till found), even when the score came from the BBC. Live: asked again every minute only while open (or
  before kick-off, for the line-ups). Open / tab in localStorage kdsScoreMore {open, tab}. Redrawn with every scoreboard().
  Saved replies: Kds-Test-Pages espn/summary_<league>_<event>.json (render.js); uefa.europa 401915498 = Omonia v Celtic (match1).
- Head to head (2.41, moreParse h2h / form, moreDraw tab 'h2h'): scoreboard ▾ tab "Head to head" (also before kick-off): "Last 5
  meetings: Celtic 4 · Draws 0 · St Johnstone 1", the meetings newest first (Celtic's W D L pill, else the home side's; date ·
  competition without the season · round), then "Form" with both sides' last five as pills (score, opponent abbreviation, H/A).
  From the same ESPN summary: seasonseries[] (type head-to-head, last 5 meetings across seasons before this game: competitors
  homeAway / winner / score / team) and lastFiveGames[] (team, events[] homeTeamId, homeTeamScore, awayTeamScore, gameResult,
  opponent, leagueName). Saved reply espn/summary_sco.1_401878319.json (Celtic v St Johnstone 5 Dec, sco.1_20261205.json);
  scratch match page mh2h = match1 retitled. The old uefa.europa 401915498 reply has no seasonseries.
- Line-ups alert (2.41, lineupWatch / lineupBody / lineupTest, setting goalLineups, "Test line-ups alert"): every page, from 75 min
  before Celtic's kick-off (celticSched fx) to 15 after, ESPN's summary asked every 4 min until 11 starters; then a goalCard
  (kind team, wait 45s, body): "Celtic team news", "v Opponent · time · competition", formation, the XI by line (surnames, ; between
  lines), "Subs: ...". Noted in kdsGoalSeen 'l' + id. goalCard takes body and wait now.
- Scores in topic lists (2.41, topicScores, setting topicScores): before word swaps, topic rows (ul.topiclist li.row a.topictitle)
  whose title is a Celtic match thread (asMatch / matchTitle, or preMatchTitle "X vs Y: Pre-Match Thread"; not midweek / weekend)
  get a pill after the title link (span[data-kds-tscore], inline styles): "● 1-0 67'" red while on, "HT 1-0", "FT 2-3" / "AET"
  coloured W D L for Celtic, for Celtic's game v that opponent (teamLike .5, or both isRangers) that kicked off in the last 36h.
  findScore (BBC, ESPN) else the schedule's own score; again every minute while on or within the hour of kick-off.
- Form in 📊 Table (2.41, tableForm, tableEl(t, focus, trim, toggle, form)): openTable adds a Form column (5 tiny W D L squares,
  newest right, title "v Opp 2-1") once the results are in: the league's scoreboard a month at a time (?dates=YYYYMM&limit=200,
  ~20KB gzipped; date ranges give 400), newest first, this season only (season.year), until every table team has 5 (at most 6
  months); kept 30 min in sessionStorage kdsForm. ESPN standings have no form. Not in the scoreboard's Table tab. Saved replies
  espn/sco.1_2026MM.json and uefa.europa_2026MM.json (08-12; render.js serves <league>_<dates>.json).
- Rangers watch (2.42, rangersWatch / rangersCard, setting rangersWatch, "Test Rangers watch"): celticSched(kind, fresh, team) now takes an
  ESPN team id (256 Celtic -> sessionStorage kdsCeltic, 257 Rangers -> kdsRangers). Every page, every 60s: a Rangers game that kicked
  off in the last 4h is looked up (findScore, else the schedule's score); once finished, a draw / defeat gets one goalCard (kind lol,
  img lolhunsUrl, 15s): "<swapped Rangers> drop points!" / "lose!", the score, Draw / Defeat · competition; a win is only noted.
  kdsGoalSeen 'r' + id. goalCard takes img (a picture in place of the icon). ⚽ Fixtures board: a line under "Last 5" with Rangers'
  game on now or last result this week (score pill W D L, v / at opponent, day) and :lolhuns: on a draw / defeat. Saved replies
  espn/soccer-all_team257_schedule.json / _fixtures.json.
- Reply drafts (2.42, replyDrafts / draftKey / editorOf, setting drafts): form#postform and form#qr_postform (textarea[name=message]);
  the forum's editor is jQuery SCEditor in WYSIWYG mode (iframe#editor over the hidden textarea, jquery.sceditor.bbcode.min.js), read
  and written with $(textarea).sceditor('instance').val(), else the textarea. Every 3s a changed, non-empty text (not the prefilled
  quote) goes to localStorage kdsDrafts {key: {text, subject, at}} (newest 20; offered for two weeks); keys reply-t<thread> (Fast
  Reply uses 'reply-' + threadId, threadId is 't123', so the two share it), quote-p, edit-p, post-f. A kept draft that differs from
  the box shows an amber bar above it (data-kds-draftbar): "📝 Unsent draft from 2h ago: "…"" + Put it back / Throw away. Submit
  or emptying a box that was typed in drops the draft. Real SCEditor not tested (saved pages have no forum JS).
- Mentions (2.42, openMentions / mentionsSearch / mentionsFromPost, setting mentions): ☰ "💬 Mentions (n)" (n new). Items from
  quoteAlerts (posts quoting me seen in threads: q, read) and the forum's search for my name (search.php?keywords=<name>&sr=posts...,
  .search-results-posts li.row: .postrow-topictitle a.topictitle (?p=), .search-result-author-inline .username, .timespan title,
  .search-result-content.shRt_c snippet; my own posts dropped), at most every 30 min (8s after a page loads) or "Check now";
  localStorage kdsMentions {at, seen, items [{p, title, who, when, text, url, q, read}]} newest 40; seen = newest post id when
  the list was last opened (the first search ever counts as seen). Board in the theme's colours (listThemeCss, 2.56): NEW (amber) / QUOTES YOU tags.
  Search parsing checked with Kds-Test-Pages search1 (a "larsson" search) fed in as the reply.
- Goal markers (2.43, markerParse / goalMarkers, setting goalMarkers): in a match thread with the scoreboard's ESPN summary
  (moreParse now also gives start, score [home, away], comp, events), a bar between posts: KICK-OFF, "⚽ 23' Camilo Durán (pen) ·
  Omonia Nicosia 1-1 Celtic" (green pill for Celtic, red against, grey if Celtic aren't in it), 🟥 red cards, HALF TIME / FULL TIME
  (END OF 90 MINUTES if extra time follows) with the score. From keyEvents (type.text, wallclock = real time, else kick-off + minute,
  +15 in the 2nd half; scoringPlay, not shoot-outs; an own goal's team flipped if that's what adds up to the score). Placed before
  the first post (div.post[id^=p_], its own time[datetime], minute only) written in that minute or later, only if an earlier post is
  on this page (newest-first order handled); div[data-kds-gm=<kind><ms>], inline styles; re-placed by the MutationObserver. Live:
  the summary is asked again every 2 min while the game is on (every minute with ▾ open). Checked on match1 with post times spread.
- Quote just a bit (2.43, quoteBit / quoteInto, setting quoteBit): selecting words inside a post's .content shows a green "❝ Quote this"
  button (fixed, under the selection clear of the phone's handles, scaled like ☰ on touch screens; only if Fast Reply exists); it acts
  on pointerdown (the phone may drop the selection before a click) and adds [quote=Name post_id=N time=T user_id=U]text[/quote] (the
  forum's own Quote format, seen in Kds-Test-Pages raw/2026-12-14-reply-quote.txt; "Name" quoted when it has spaces) after what's in
  Fast Reply (editorOf), then scrolls there.
- Predictions (2.43, predEl / predGame / predSettle / predRecord / predShort, setting predict): − n + per side (home first) under the
  teams on the ⚽ Fixtures next-game card and at the top of the scoreboard's ▾ panel (.more, Celtic's games, before kick-off), saved
  on each tap in localStorage kdsPredict {espnId: {us, them, opp, home, start, comp, at, ft}} (Celtic's goals first, newest 60), Clear.
  After kick-off: "My prediction: Celtic 2-1 Hibs" + spot on ✓✓ / right result ✓ / wrong ✗. Settled from ⚽ Fixtures results, the
  scoreboard summary (post) and the full-time goal card (small line "My prediction 2-1: right result ✓"). ⚽ Fixtures: "My
  predictions: 3 games · 2 right results · 1 spot on" under Last 5, "You 2-1 ✓" under scores / kick-off times. predCss is in the
  scoreboard's and the board's shadow CSS.
- Man of the match (2.44, motmThread / motmPopup / motmArrive / motmDraw / motmVotes / motmMatch, setting motm): MOTM threads (title
  /\bMOTM\b|man of the match/i, not a match thread; real one: "MOTM v Omonia Nicosia (Europa League)", post #1 says votes are
  three lines "Player 1 / Player 2 / Player 3"; posters write CCV, Duran, Yang, Donavan, "N ygren", "Hogh (for the penalty...)",
  "Yang for his 2nd half") get kds-motm under the title: Celtic's players who played (ESPN summary rosters, starter or subbedIn;
  the game = last Celtic result (celticSched res) up to 3 days before post #1's time) as chips, tap three in order (① ② ③),
  "Put in Fast Reply" (names one a line, after what's there); locked / no Fast Reply: "Voting's closed", count only. The user said
  someone else keeps the season's scores, so the tally is just this game: votes so far (each poster's last post with three matched
  names; dl.postprofile data-uid, follow-on posts take the one above; order not scored, "n first" shown), from every page
  (motmPageUrls from the page links, fetched, again every 2 min), "My vote" if my name voted. Matching: name words, surname run
  together, initials (ccv), labels; whole line / first word / first two words, accents and (...) stripped, a letter out allowed
  for 5+ letters. Labels: how the thread writes a player most (used 2+ times), else motmNick (CCV, Yang) or lastName without
  accents. Scoreboard ▾ panel after full time (Celtic's game): "★ Vote man of the match" -> pop-up picker (kds-motm-pop) ->
  "Go to the MOTM thread": looks in /celtic-football-club-discussion-forum-f5/ for an a.topictitle with MOTM + an opponent word,
  sessionStorage kdsMotmGo {text, at} and goes there; motmArrive puts it in Fast Reply (5 min). Picks in localStorage kdsMotm
  {espnId: {picks, at}} (newest 20), fold in kdsMotmFold. Saved page Kds-Test-Pages motm1 (locked, page 1 of 3: 19 voters,
  Yang 17 / CCV 13 / Duran 12 / Donovan 7); scratch motm1x = motm1 + thread2's Fast Reply form.
- ☰ badge (2.46, fabScore / fabPaint, setting fabScore): kds-fab (shadow DOM) inside the ☰ button, left of it: "⚽ 2d 4h" / "5h 12m" /
  "42m" in the 3 days before Celtic's next game (celticSched fx + res), "● 1-0 67'" / "HT 1-0" red while on (Celtic's goals first;
  findScore at most once a minute, else the schedule's score), "FT 2-1" / "AET" in W D L colours up to 5h after kick-off. Every 30s
  (not while hidden). Tap: ⚽ Fixtures (stopPropagation, so the bar doesn't open). Toggling ☰ re-appends it; paint() skips the
  button's insides. Live look not checked (no live reply saved).
- Only one poster (2.46, onlyMenus / onlyApply / onlyAuthors): each post's "..." menu (ul.post-buttons ul.dropdown-contents, after
  Share) gets "👤 Only <name>'s posts" (data-kds-only = uid, data-kds-only-name; one capture listener so the forum's sheet copies
  work). sessionStorage kdsOnly {t, uid, name} for that thread; other posts display none + data-kds-only-hid; kds-only bar before
  the first post: "Only <name>'s posts · n on this page", ‹ Page / Page › (prevPage / nextPage, shown if there is one), Show all.
  Follow-on posts take the poster above. closeGaps leaves hidden posts out (measuring from one pulled the next post up over the
  page by ~800px). Checked on thread2 (Classic, Midnight, Original).
- Calendar (2.47, calChoice / calGoogle / calFile, in openCeltic): ⚽ Fixtures next-game card "Add to calendar" (drawn calendar
  icon, calIcon) and a tap on any game to come in the Fixtures tab open "Add to: Google Calendar | Calendar file" (.calch; rows .g.tap,
  .calrow under the row); "Save all n as a calendar file" at the top of the Fixtures tab (games shown, the chip counts). Google:
  calendar.google.com/calendar/render?action=TEMPLATE text / dates (Z, 2h) / details / location. File: .ics (text/calendar, CRLF,
  folded), UID espn-<id>@kds-celtic so importing again updates, VALARM 1h before, venue as LOCATION, competition + "Kick-off 15:00 UK
  time" in DESCRIPTION; no time yet (timeValid false) = all-day "(time TBC)". Names through swapText.
- Picture viewer (2.47, openViewer / viewerList / viewerSkip, setting viewer): a capture click on a post picture (div.post .content
  img; not smilies / emoji / avatar / reaction, data-kds-old, signatures, buttons, under 60px, or inside a link that isn't to a picture)
  opens kds-viewer (shadow DOM, solid black, placed from the visual viewport like the game, controls scaled by k). Pinch (pointer
  events, midpoint kept), double tap 2.5x / back, wheel, pan clamped to the edges; not zoomed: swipe sideways = next / previous of the
  page's post pictures, swipe down or tap the black = close, tap the picture = hide the bar. Bar: "2 / 7 · poster", Open (the link's
  picture if it links to one, else the picture), ✕; ‹ › on mouse screens; arrows / Esc. Checked on thread2 with two pictures put in
  (no saved page has post pictures).
- Player cards (2.48, openPlayer, setting playerCards): tap a player in ⚽ Fixtures → Squad (.sq.tap) or a Celtic player in the
  scoreboard's line-ups (a.pcard, team id 256; moreParse players now carry pid, teams id) -> kds-player pop-up (shadow DOM, board
  colours): number, name, position, age + birthday, nationality as words (no flag: blue), height m / weight kg (ESPN inches / lbs),
  "This game: started / came on ⚽ 48'" from the line-ups, season boxes (Apps Goals Assists Shots; keepers Apps Saves Conceded Shots
  faced), a row per competition he's played in + All (Apps Sub G A Sh On 🟨 🟥; keepers Sv GA), fouls won / given. celticSquad keeps
  v:2 entries (sh, sot, fc, fs, sf, posName, age, born, nat, cm, kg), older cached ones fetched again.
- Thread catch-up (2.48, catchUp / catchPostInfo, setting catchUp): kdsLastRead[thread].n read before trackReading moves it; if the
  thread's total (data-topic-total-posts) is 10+ past it, kds-catch above the first post: "📖 22 new posts since you were last here
  (3h ago, at #18265)", Most liked ▾ fetches the pages from there (data-per-page, up to 20 pages, 4 at a time), adds likes (.like-count
  "n people like") + reaction counts per post, lists the best 8 (count, poster, #n, 3 lines of text without quotes / "Sent from my");
  tap scrolls to it or opens viewtopic.php?p=. ✕ hides it until more posts come (sessionStorage kdsCatchGone). Checked on thread2
  with the pages faked from the page itself.
- Find in this thread (2.49, openFind / findMark / findPostsIn / threadPageUrl, ☰ "🔎 Find", hideable): kds-find bar at the top
  (visual viewport, scaled like the viewer; input type text, not search: its clear × is blue). Looks through this page's posts'
  own words (findTexts: no quotes, signatures, code boxes), any case, after word swaps: mark[data-kds-find] yellow, current
  orange, ▲ ▼ / Enter, "2 of 10 on this page"; "‹ 5 earlier pages" / "5 later pages ›" fetch pages either side (4 at a time,
  again for 5 more) and list matches by page (poster · #n · words round the match, "Sent from my" dropped), tap ->
  viewtopic.php?p=; "Forum search" -> search.php?keywords=&t=<id>&sf=msgonly&sr=posts. Outside threads: "Open a thread...".
  Checked on thread2 (pages faked from the page itself).
- Dim pictures (2.49, dimPics / dimBright, settings dimPics + dimLevel 10/20/30/40%, default 20): on a theme whose background is
  dark (Midnight, Black) post pictures (not viewerSkip ones) get filter brightness(1 - level) inline + data-kds-dim; readable
  ones (same site) measured 16x16 and only dimmed if over 55% bright; other sites' can't be read, so dimmed. Re-run by the
  observer, on load of late pictures and on the theme button. Checked on thread2 with a white and a dark canvas picture.
- Bookmarks "+n new" / unread jump (2.51, threadInfo / threadBase / threadAt / goToNumber, settings bookmarksNew, unreadJump): opening
  🔖 Bookmarks fetches each bookmarked thread (up to 12, 3 at a time; data-topic-total-posts, data-per-page; sessionStorage
  kdsThreadInfo 5 min) and adds a green "+17 new" (posts after the bookmark or kdsLastRead's n, whichever is further) that goes to
  the first of them (its page + #kdsPost=). In a thread with posts past kdsLastRead's n, trackReading shows "▼ 22 new" (bottom left)
  in place of "↩ Back to", gone once that post is on screen. Checked on thread2 with faked fetches.
- Ignore threads (2.51, ignoreRows / ignoreNote, setting ignoreThreads): a circle-slash button after each topic row's pin; rows of
  hidden threads display none (data-kds-ign), localStorage kdsIgnored [{id, title, at}] newest 200; "Hidden: title · Undo" note 6s;
  📍 Pinned lists them under "🙈 Hidden threads" with Show again.
- Thread watch (2.51, watchTitle / watchCheck, setting watchThreads): a bell in h2.topic-title left of the pin (right 28px, title
  padding-right 56px); localStorage kdsWatch {t: {title, url, forum (last crumb href), last (newest post id), n (replies), at}} max 20;
  reading the thread moves last on. Every 3 min (10s after load, on returning to the tab) each watched forum's page 1 is fetched once;
  a row's dd.lastpost a[href*="#p"] newer than last -> goalCard kind watch 🔔 "New posts", title, "+3 · last by name" (count only
  when Replies isn't "1.6K"), 15s, tap -> ?view=unread#unread (goalCard's new go param). 📍 Pinned: "🔔 Watched threads".
  Checked with a forum5 row fed in.
- Celtic news (2.51, openNews / newsGet / newsParse / newsWhen / newsPoll, ☰ "📰 News (n)", hideable): BBC Sport's Celtic page stream
  https://web-cdn.api.bbci.co.uk/wc-poll-data/container/topic-stream?pageSize=24&urn=urn:bbc:vivo:curation:c633fa5f-e212-4cce-90b8-fe1f7ec4dc8c
  (CORS *): posts with headline.model.blocks, timestampRaw, content blocks (paragraph / unorderedList), header contributor -> shown
  in the board, tap to expand; promos (url, headline text, "16:05 GMT 16 December") open bbc.co.uk in a new tab (VIDEO tag).
  sessionStorage kdsNews 10 min, localStorage kdsNewsSeen (newest seen; NEW tags, button count), kdsNewsMeta every 30 min.
  No pictures. Saved reply Kds-Test-Pages bbc/celtic_topic_stream.json (render.js serves /topic-stream from it).
- My player ratings (2.51, ratePopup / rateAvg, setting ratings): scoreboard ▾ after full time (Celtic's game) "✎ Rate the players"
  -> kds-rate: Celtic's starters then subs who came on, − value + (first tap 6, halves 1-10), "avg 7.2 (4)"; localStorage kdsRatings
  {espnId: {at, start, opp, comp, r: {pid: {n, v}}}} newest 60. Player cards: "My ratings" average + latest six. Checked on match1.
- Fast Reply preview (2.51, replyPreview / bbHtml, setting replyPreview): button2 "Preview" after #qr_submit; a dashed box under the
  buttons with the BBCode drawn (nested [quote=Name ...] as blockquote > div > cite "Name wrote:", b i u s, url (http only), img,
  color, size, list, spoiler, media as a link, smilies from smileyList), redrawn every second while open. Escaped first.
- Night reading (2.51, warmApply / warmNow, settings nightWarm on, nightWarmLevel light / strong, in Night theme; "Try the night
  screen (10s)"): between nightFrom and nightTo (22:00-07:00 by default, night theme or not) kds-warm, a fixed see-through layer
  (pointer-events none, mix-blend-mode multiply): orange .16 + black .06, strong .3 + .14. Checked every minute.
- Spoiler mode (2.57, spoilOn / spoilSet / spoilAsk / spoilIn / spoilPage / spoilWatch, ☰ "🤐 Hide scores" / "🤐 Scores off" in Celtic,
  cfg.hidden name '🤐 Spoilers'): localStorage kdsSpoiler {on, at}, off by itself after 24h. Any text with Celtic / Bhoys / Hoops and a
  score (\d-\d) gets the score wrapped in span[data-kds-spoil] (a match title: everything after "||"), grey stripes with see-through
  writing (spoilMask, inline too: paint() skips them, the theme's inline colours beat a stylesheet); the tab title "|| 🤐". Scoreboard
  (.board.spoil: score masked, scorers / emote / highlights / ▾ hidden, "🤐 Spoiler mode" bar), ⚽ Fixtures (next score, Last 5,
  results, predictions masked + bar), ☰ badge ("● LIVE" / "HT" / "FT" without the score), no goal markers, no topic list scores,
  no Celtic goal / full-time cards; Bookmarks / My threads / Mentions / News roots watched (spoilWatch). Tap any hidden bit -> confirm
  "Show Celtic scores again?" -> off + reload. Checked on match1 / forum5 (Midnight, Classic).
- 🔥 Busy (2.57, busyRows / busySnap / busySeed / openBusy, ☰ in Celtic, hideable): the Celtic forum's page 1 (fetched, or this page)
  against the last look (localStorage kdsBusy {at, r: {t123: [n, exact, lastPostId]}}; seeded when forum5 page 1 is open; replaced only
  when over 30 min old, or "Count from now"). Replies over 999 are "5.4K": n is then the last page's start (-s5420), so gains show
  "~+40". New last post id with no count gain = +1. Busiest first (top 25, ignored threads left out), "n posts · last by X · when",
  first look lists 12 and says counting starts now. Settings (2.57) in the theme's colours too (settingsThemeCss, boardPaint).
  Checked with a changed forum5 copy fetched from match1.
- New posts by themselves (2.58, livePosts / liveButtons / livePill / postNum, setting livePosts): on a thread's last page (no page
  link past hereOffset(), oldest first, not locked: .topic-overview-state .fa-lock or a Reply button titled "topic is locked", and the
  forum's "Read more posts (n remaining)" box div#loadmorediv at 0) the page holding the next number (threadPageUrl(floor(last / per)
  * per), up to 3 pages on) is fetched every 30s while on show (2 min after 10 empty looks; at once on coming back). Newer posts go
  after the last post with an hr.divider, data-kds-live, an amber inset edge for 8s, paint(t, post) (paint takes a root now: it
  only ran in apply(), so later posts kept the forum's colours on dark themes). The forum's JS fills the button row
  (div.postcontent_footer_icon_area_<id> is empty as sent, see raw/2026-12-14-thread-p12696074.txt), so fetched posts get my own
  div.postcontent_button > a "❝ Quote" (quoteInto, the post's own words: quotes / signature out, smilies as codes) and "↻ Like"
  (viewtopic.php?p=, the post fully loaded); shaped like the forum's so tidyButtons / Classic dress them. "▼ n new posts" (bottom
  left, data-kds-livepill, like "▼ n new") for ones below the screen. posterName / nameless(): a letter avatar's link (a.avatar
  with span.ttg-default-avatar "P") was taken as the name (bookmarks, Quote this): avatar links skipped now. Checked on live1 =
  thread2 with the later page links taken out and the next page served with two posts (Classic, Midnight, Sepia, Original).
- Swipe to turn pages (2.59, swipePages, setting swipePages): touch screens, any page with pageLinks() (threads, topic lists):
  touchstart / move / end listeners (capture, passive). Right to left = next page, left to right = previous (go(url)); needs a
  quarter of screen.width (min 80) in screen px (dx / k, k = visualViewport.width / screen.width) and twice as far across as up /
  down; a vertical move of 24 screen px first = scrolling, ignored. Not from within 22 screen px of either edge (Android back
  gesture), two fingers, zoomed in (visualViewport.width < clientWidth), selected words, or when the touch starts on input /
  textarea / select / button / video / iframe / contenteditable / the SCEditor, a sideways-scrolling box, or anything
  position:fixed (☰ panel, boards, viewer, game). kds-swipe (shadow DOM, board colours, scaled by k): a round ‹ / › coming in from
  that side as the finger moves, filled with the accent once far enough, "Next page" / "Previous page", grey "Last page" / "First
  page" when there's none, "Loading…". Checked with CDP touch events on thread2 / forum5 (Classic, Midnight, Sepia, Original).
- Celtic's TV channel (2.60, tvCheck / tvFromTitle / tvShort / tvFor, setting tvChannel): the midweek / weekend fixture lists leave
  Celtic's own games out, but the Celtic forum's pre-match thread titles name the channel ("Aberdeen vs Celtic:  Pre-Match Thread ||
  Sunday 20 December @ 12pm || Sky Sports Football"; live match thread titles count too, not post-match). In the week before a game
  (celticSched fx) the forum's page 1 (busyUrl) is fetched (6s after load, every 10 min, at most every 30 min; 2 min on opening
  ⚽ Fixtures; every 3h once the next game's channel is found; always fetched, as titles on the page have had word swaps) and a
  "||" part with a channel word (tvWords) for a title with Celtic + that game's opponent (teamLike .5) goes in localStorage kdsTv
  {espnId: {ch, url (no ?view=unread), title, at, seen}} newest 10; shown through swapText. ⚽ Fixtures next-game card: drawn TV icon
  (tvIcon, 📺 avoided) + channel chip linking to the thread; Fixtures rows "Premiership · Sky Sports Football"; ☰ countdown
  "⚽ 1d 16h · Sky" (tvShort); calendar DESCRIPTION "TV: ...". ESPN (even region=gb) and the BBC feed have no UK channels.
  Checked with Kds-Test-Pages forum5 (real Aberdeen pre-match title) fetched from thread2 and on forum5 itself.
- Thread pictures (2.61, openGallery / galleryParse / galleryPage, ☰ "🎞️ Pictures" in Getting about, hideable; 🖼️ has a blue sky on
  Android): kds-gallery board (theme colours) of post pictures (img data-src / src: real ones are a.postlink > img.lazyload.postimage
  data-src, linked to the ibb.co page; not in blockquote / signature, not smilies / avatars / reactions, under 60px or failed ones
  dropped as they load and the page's count / heading follows). Never the whole thread (the user: photo threads run to thousands of
  pages; whole-thread "top posters" was dropped for the same reason, ~30-40MB and Cloudflare's bot check): this page and 4 older,
  then 5 at a time (4 fetches at once) when the grid's end comes on screen (IntersectionObserver, at most 4 batches without a
  tap / scroll) or "Older pages ›", "‹ Newer pages", "Go to page n of N". Newest page first, pages with nothing joined as "Pages
  3–5: no pictures". sessionStorage kdsGallery {t123: {start: [[src, href, who, n, postId]]}} one thread, 300 pages; a fetched page
  with no div.post (a check page) isn't kept. Tiles loading lazy, referrerpolicy no-referrer, poster · #n on them. Tap -> openViewer
  with plain items {kdsInfo: {src, href, who, go}} (the viewer takes those now) and a Post link (viewtopic.php?p=). Checked on thread2
  with made-up SVG pictures put in each served page (Midnight, Classic).
- Settings search (2.61, in openSettings): input#sfind under the header; each section's children split into units (a label and
  the controls / buttons after it); units missing a typed word (2+ letters, any order) get .sfhide, sections with none hidden,
  sections with a match opened (open / shut put back when emptied), a section whose heading matches shows whole; words marked
  (mark.sfm, not in selects / textareas); "4 settings found" / "No settings match". Tick rows' words are wrapped in one span first
  (label.check is a flex row: marks split it into spaced pieces). Save still reads by id.
- Save pictures (2.62, picSave / dlIcon): a drawn ⬇ on each 🎞️ Pictures tile (top right) and "Save" in the viewer's bar: the
  picture fetched (cors, no referrer) and saved as a blob under its own file name; if its site refuses (no CORS) it opens on its own
  in a new tab instead (long-press, Download image). i.ibb.co's CORS not known (blocked in the cloud session).
- Who-reacted pop-up (2.62): div.like-user-list-background > div.like-user-list inside the reactions box; Classic's
  classicReactionBar made everything in that box see-through (inline), the pop-up too: it's skipped now, and every theme gives
  .like-user-list the theme's panel colour, writing, link colour, an edge and shadow; ☰ hidden while it's open.
- Wide smilies (2.62, smileyRatio): the real :cry: is 32x17, squeezed into the 20px square; a smiley 1.25x+ wider than tall gets a
  box of its shape (height kept, width up to 2x).
- Sort box (2.63): the forum's "Display and sorting options" dropdown (form.topic-display-options-form > .sort-tools > span.dropdown-trigger +
  div.dropdown > fieldset.display-options: labels with select#st / #sk / #sd, hr.dashed, input.button2[type=submit] Go) in the theme's
  colours on every theme but Original and Retro (grid of label / select, kept on screen, pointer hidden; Go green, amber on Midnight;
  paint() leaves Go's writing alone). Classic: grey #e7e7e7 box, 1px #1e3a1e edge, "Display Options" green bar (::before), Verdana
  11px #003000 labels, white square selects, raised Go; the sort button is a picture with no word (oldButtons.sort =
  classic-buttons/t_sort.png, on the t_search.png button; since 2.64 mirrored: a yellow down arrow on the left poking out above the
  button's top edge (rows 1-16) like ADD REPLY's / Subscribe's pictures, three white bars right-aligned; classicSortButtons, threads and
  topic lists). One-page threads (no page numbers, so no kds-pager): classicTopicOptions now builds the same line from
  .topic-pagination-bar (OPTIONS, sort picture, "9 posts" from .pagination-summary, which is hidden), no big empty gap. Checked
  on thread2 with every page link taken out (scratch one.js).
- 🎬 Videos (2.68, videosGet / videosPoll / videosLabel / openVideos, ☰ in Celtic, hideable): YouTube feeds have no CORS, so a GitHub
  job here (tools/videos.js, .github/workflows/videos.yml, hourly at :17, also on push of those files) finds each channel's id (its
  @handles, else YouTube's channel search; kept while the channel's handles / search words (sig) are unchanged), reads its RSS (15
  newest, views from media:statistics, Shorts from /shorts/ links) and force-pushes videos.json as one orphan commit to the feeds
  branch (raw.githubusercontent.com/.../refs/heads/feeds/videos.json, CORS *): {at, channels [{key, name, title, id, url, how, ok}],
  videos [{id, title, at, views, short, ch}]}; a failed channel keeps its old videos. Channels: Celtic FC (@CelticFC), A Celtic State
  of Mind (@ACelticStateOfMind), The Huddle Breakdown (@huddlebreakdown), Ryan118 (search: @Ryan_118 is someone else), The Cynic
  (@90minutecynic). Board kds-videos like 📰 News: chips Latest (40) / Most watched (last 7 days by views, ranked) / each channel,
  Shorts tick (localStorage kdsVideoPick {tab, shorts}), rows thumbnail (i.ytimg.com mqdefault, lazy, no referrer) + title (swapText)
  + channel · ago · views + NEW / SHORT, tap -> YouTube in a new tab; "Updated 25m ago", "Open the channel ›". sessionStorage kdsVideos
  10 min, localStorage kdsVideoSeen (newest seen), kdsVideoMeta every 30 min for "🎬 Videos (n)". Spoiler mode: scores masked
  (spoilWatch), thumbnails of highlight / score / goal / result titles blurred. GitHub turns schedules off after 60 days without a
  commit in the repo. YouTube's 503 / 429 / 5xx asked again after 5, 15 and 30s; if no channel comes through
  nothing is published (the last good list stays) and the run only fails (GitHub's email) once that list is over a day old (19 Dec 2026:
  one run failed on 503s for every feed). Saved reply Kds-Test-Pages yt/videos.json (feeds.js serves it; i.ytimg.com as grey letter pictures).
- Player threads (2.69, playerThread / playerSlug / playerPic / celticSeason, setting playerThreads): Celtic forum (crumb forum 5)
  threads whose title before "||" / ":" / ";" is a squad player's full name (playerSlug: accents, ø æ ß ł, hyphens, case ignored;
  "Yang Hyun Jun", "Oliver Sorensen"), not match / pre-match / MOTM threads, get kds-pthread under the title: picture, name,
  position · #no · age · nationality, season Apps / Goals / Assists / Shots (keepers Saves / Conceded / Shots faced) over every
  competition in Celtic's results (celticSquad); tap -> openPlayer. Pictures: players/<slug>.webp in this repository (e.g.
  callum-mcgregor, kasper-hogh, yang-hyun-jun; ghFile, CORS *), shown in a circle (object-position 50% 15%) on the card and the
  full player card once they load, else the shirt number. Real titles seen in Kds-Test-Pages forum5 ("Callum McGregor || He's
  done.", "Kasper Høgh:  not a target man ."); checked on thread2 retitled (pt1 / pt2) with a stand-in picture.
- 2.70: MOTM nicknames (motmAlias, matched on part of ESPN's full name, 2-letter keys allowed: Calmac, KT, Ox / The Ox, Benji,
  Bauer, VDB, Bricky / The Bricky, AJ = Alistair Johnston, Big Cam); a vote with fewer than three known names counts the known ones
  (motmVotes: the first three name-like lines in a row, motmNameLike / motmStop; v.first, v.odd) and the tally ends with a red
  fold "n votes for names not recognised" (name, count, posters). Scoreboard − / + (scoreMin, localStorage kdsScoreMin): one slim
  line FT / ● LIVE · teams · score. Player threads remembered (kdsPlayerThreads {slug: {url, title, at}}: his own thread, rows of the
  Celtic forum's topic lists (playerThreadRows), the forum's title search (playerThreadFind, once a session per player,
  sessionStorage kdsPlayerFind; search results' markup not seen, a.topictitle assumed)); the player card shows "💬 His thread ›"
  or "Search for his thread ›". ☰ "☘️ Players" (Celtic group, openPlayers / kds-players): squad by position and number with
  pictures, apps / goals / assists (keepers saves), "💬 Thread" chip, tap -> openPlayer.
  2.71: playersAway (slugs) left off ☘️ Players: johnny-kenny (Preston), michel-ange-balikwisha (on loan at Gent), reo-hatate (left);
  ESPN still lists them. Thread titles forced to wrap (fixes block: h2.topic-title and its a / spans white-space normal, no clamp):
  the user's phone showed a one-line title running under the bell and pin (cause not seen; reproduced with a forced nowrap, scratch mnw).
  2.72: playerAlt {slug: [other name slugs]} for player thread titles (anthony-ralston: tony-ralston; playerIs / playerNames, also
  in playerThreadFind). ☰ badge: a leading ⚽ (countdown, Kick-off) drawn as Celtic's crest (crests/celtic.webp, 15px; ⚽ if it fails).
- Sideways reading (2.73, sideways / sideToggle / sideLabel, ☰ "⇆ Sideways" in Getting about, hideable; ↔️ is a blue box on
  Android): localStorage kdsSideways {on}. In a thread the forum's own posts are moved into div[data-kds-side=track] (put where the
  first post was, everything up to the last post moved in; ads, dividers, goal markers, Classic's [data-kds-foot] hidden by CSS), a
  scroll-snap row: cards calc(100% - 44px) wide so the neighbours peek in (faded), height auto up to --kds-side-h (layout viewport
  height - the bar - 24, - 76 more on touch screens so the card ends above ☰), long posts scroll inside; the button row's wrapper
  (the .postcontent_footer ancestor beside the .content, data-kds-side-foot) is sticky at the card's foot (bottom minus the post's
  padding: Chrome keeps sticky things out of the scroller's padding), given the card's colour if it has none. Theme, Quote, Like,
  reactions untouched. kds-side bar (shadow DOM, board colours) above: ‹ "Post 5 of 20 · #821" / "Page 42 of 81" › and "⇅ Down"
  (off + reload), amber progress line for the whole thread, dots (tap to jump). End cards: past the last post "Page n of N" -> opens
  the next page once fully on screen (450ms); before the first, the previous page with #kdsEnd (starts at its last post); last
  page: "That's the latest post". Start: #kdsEnd / #p123 / #kdsPost= / #unread, else sessionStorage kdsSide {k, p}, else post 1;
  the page is scrolled so the bar is at the top. Posts added later (Read more posts, 2.58 live posts) join the row before the end
  card. collapseLong is off while sideways (folded posts opened out). Arrow keys on desktop. Page links for ‹ › exclude
  watch / unwatch / print links (the saved page's unwatch link has start=). swipePages leaves the row alone (it scrolls sideways).
  Checked on thread2 (Classic, Midnight, Original, Sepia; phone + 1280 desktop) with a made-long post, wkend1.
  2.74 (user's screenshots, Classic): the whole card scrolled, so the poster strip / avatar went out of view and the trim under
  the buttons only showed at the end. Now only the words scroll: fit() gives the post's .content holder (the highest ancestor of
  .content without the .postcontent_footer, pb2 on the real page; data-kds-side-scroll) a max-height so the card is --kds-side-h
  (undo all, measure all, set all; inner scroll position kept; again on picture loads, new posts, height changes, 2.5s after
  start); no holder or under 120px left -> the old whole-card scroll (data-kds-side-over). The sticky button row is gone. A second
  bar (mkBar(true): ‹ text › ⇅ Down, no progress / dots) sits under the cards, above Fast Reply; --kds-side-h leaves room for both
  bars and ☰ (h - top - bottom - 32 - 64 on touch).
  2.75 (user's screenshot, Original, page 17 of 17: no Reply / Quote / Like under a post): the forum's own JS fills each
  .postcontent_footer after the page is read (empty as sent) and the script ran first (DOMContentLoaded listener added at
  document-start runs before jQuery's ready), moving posts it then didn't fill (cause not seen, the forum's JS isn't saved; likely
  it looks for posts where they were). sideWhenReady(): waits (every 200ms, up to 6s) until some post's footer has the forum's
  buttons, then sideways(); sideButtons() at 3s and 9s: a post with an empty footer gets liveButtons (❝ Quote, ↻ Like), removed
  again if the forum's own appear. Checked with thr0 (thread2 with every footer emptied): 20 posts got them. The row's height
  follows the card on screen (track height = cur.offsetHeight + 14, set in draw() and fit()), so the lower bar sits right under
  short posts (it sat under the tallest).
  2.76 (user's screenshot): the row keeps one height (the tallest card, capped at --kds-side-h; set in fit()) so the bars and
  buttons don't move between short and long posts; cards calc(100% - 28px), track padding 14px (neighbours peek less);
  a scrolling post gets a fade at the foot of its words and a "▼ More" pill (data-kds-side-hint, absolute in the card at the
  scroller's bottom; tap scrolls 80%), gone once scrolled to the end; quotes in the row folded to ~6 lines (tap opens,
  data-kds-side-qopen; quotes inside quotes hidden while folded). Every theme, not only sideways: the forum's edit notice
  (div.notice.post-edit-history-notice: "Last edited by ..." + span.history-toggle "Show full history") is one small plain
  line, Show full history and the empty history box hidden.
- Office theme (2.77, officeCss / officeDress / officePages / officeBoss / officeAction; mock-up mockups/office-skin.png; the old site had
  an office skin to hide the forum at work): themes.Office white / black, boardPal grey + #217346 (officeGreen), Calibri / Carlito.
  kds-office (shadow DOM, body's first child, not fixed): title bar "Q4 Budget Review.xlsx" (also the tab title, kept every 1.5s;
  favicon a green grid SVG), ribbon File (opens ☰: toggle.click()) / Home ('/') / Insert (Fast Reply, else reply / new topic link)
  / Page Layout / Formulas / Data / Review (dead) / View (officeBoss), tool row (Sort & Filter clicks the forum's sort button),
  formula bar A1 · fx · the page's title (officeHeading). kds-office-foot (fixed bottom): sheet tabs = page numbers ◀ ▶ Sheet1 …
  Sheet913 [Sheet914] Sheet915 + (last) (officePages: .pagination links, threads findPer / findTotal / threadPageUrl, lists by the
  offset step), green status bar Ready · Count (rows / posts) · Sum (replies). Topic lists: [data-kds-office-cols] (A-D letters,
  row 1 Topic / Started by / Replies / Views) before the first ul.topiclist.topics, forum's li.header hidden there; li.row a grid
  row (CSS counter kdsrow in a grey 34px column; .list-inner grid: title (bold unread, one line) / poster / topic-stat 1 / 2; dd,
  avatars, chips, mini pages, pins, ignore buttons hidden); home forum rows (.forum-name-description contents) title + 2 stats.
  Posts: div.post grid 34px number / 82px name (profile block: only the username; :has) / the post; time + #n small grey, buttons
  as small grey words (Share hidden), quotes grey with a left rule, post pictures hidden with "▦ Picture" links, iframes / videos /
  signatures hidden, smilies and reactions grey. Hidden too: ☰ and Back / new-post pills ([data-kds-float]), kds-score, sport
  panels, player thread card, MOTM, catch-up, picks reminder, kds-pager / .pagination, goal markers, topic list scores, kds-warm,
  #sidebar_right, the banner and icon row (paintBanner). goalCard returns at once; fixtureLists leaves posts as posted. paint()
  doesn't whiten .specialbutton / on-green buttons in Office; the forum-green specialbutton rule is off. View: kds-office-boss, a
  fixed full sheet of made-up Q4 cost centre figures (seeded, same every time), View (or Esc) brings the forum back. Switching to
  or from Office reloads. Checked on forum5 / thread2 / home1 (phone) and forum5 desktop; FontAwesome icons blank in tests only.
  2.78 (user's screenshot: posts started a third of the way across, a gap on the right): posts are flat, no name column: div.post
  grid 34px | auto | 1fr with .postbody / .post_content display contents, so row 1 is the name (profile block, col 2) and pb1
  (time #n 🔖 ⋮, col 3; whole width on follow-on posts), pb2 and pb3 run edge to edge under it; #inner-wrap / #page-body /
  .viewtopic_wrapper width auto (#inner-wrap kept a fixed width, ~24px short on the right); content / reactions gaps trimmed.
  2.79 (user: "make the buttons and stuff blend in more", look at other pages too): page furniture flat and grey: forum buttons
  (.button, .specialbutton, button1/2, submits, .ttg-ui-head-action, .cp-btn) 22px, 12px, white with a #c8c8c8 edge (no display
  set: the posting page has a hidden second Post reply); action bars a #f7f7f7 tool row; breadcrumbs 11px grey "a / b / c";
  thread top chips (Replies / Page / Subscribed) small grey words; title counts / rank / group chips plain; Fast Reply without
  avatar / name, editor tools small and grey; "x likes this post" words only (reactionBoxes hides the smiley inline); goal markers
  removed (inline display beat the CSS). Topic row rules skip .member-row and search post results. Members list: numbered grid
  rows Member / Rank / Joined / Last active with its own column header ([data-kds-office-cols="m"]), no avatars / flags / Message
  buttons. PM inbox: numbered rows (tick, title, by · date), header title left; PM view and tabs small. Profile: no picture, stats
  as three cells, sections as label / value cells with grey heading bars. Search post results: numbered rows, title / words /
  "name · time" (the phone half .responsive-show hidden). Formula bar leaves out title counts; status Count covers members /
  inbox rows, Sum only if there are reply counts. Checked thread2, members1, profile1, pminbox1, pmview1, search1, reply2x,
  forum5, home1, match1 (phone) and thread2 / profile1 desktop.
- League tables (2.28, tableGet / tableEl / openTable): ☰ "📊 Table" (hideable) opens a board like the scoreboard (kds-table, shadow
  DOM, dark, max 560px): season title, chips Premiership + the European competition Celtic are in (each of uefa.champions /
  uefa.europa / uefa.europa.conf asked; chip added if Celtic found; last pick in localStorage kdsTablePick), "Celtic 2nd · 40 pts ·
  2 points behind Sevco, a game in hand" (tableSummary; Europe: the note), # / crest + team / P W D L GD Pts, Celtic's row green,
  zone edges from the notes (tableZone: green round of 16 / CL, amber play-offs / other Europe, salmon relegation play-off, red
  relegation, eliminated faded; ESPN's own note colours not used, some blue) and a key. Rangers no crest (crestImg). Split /
  several groups: one table per children[] with its name. Scoreboard ▾ gets a Table tab (scoreMore.table, game's league if in
  tableComps): both teams highlighted (Celtic green, the other amber), tables over 14 rows trimmed to the top 3 and 2 either
  side of each (⋮ gaps). From https://site.api.espn.com/apis/v2/sports/soccer/<league>/standings (CORS *, 4-7KB gzipped;
  children[].standings.entries[] team + stats rank, gamesPlayed, wins, ties, losses, pointDifferential, points, note.description),
  kept 10 min in sessionStorage kdsTables. Saved replies Kds-Test-Pages espn/soccer-<league>_standings.json (render.js).
- Celtic fixtures and results (2.30, celticSched / openCeltic): ☰ "⚽ Fixtures" (hideable; not "🍀 Celtic": that label is the Celtic
  forum page shortcut) opens kds-celtic, a board like the table (shadow DOM, dark, max 560px): the next game (or the one on now:
  ● LIVE · minute, score) with big crests, competition, round (celticRound: not First Phase / League Phase / friendlies), day and
  time in the Settings zone (koTimes), "in 2d 13h", venue; "Last 5:" W D L pills (green / gold / red; ESPN's winner flag decides
  AET / pens); Fixtures / Results tabs and competition chips (All, Premiership, League Cup, Scottish Cup, Europa League...; tab and
  chip in localStorage kdsCelticPick {tab, comp}); rows by month: weekday + day, crest + opponent (H)/(A)/(N), competition line,
  kick-off (UK time under it) or Celtic's score first in a W D L pill (live: coloured by how it stands, ● minute under it).
  From https://site.api.espn.com/apis/site/v2/sports/soccer/all/teams/256/schedule (results, every competition) and the same with
  ?fixture=true (games to come; per-league schedules only give that league) (CORS *, ~11KB / 7KB gzipped), kept 10 min in
  sessionStorage kdsCeltic; asked again every minute while open and a game is on or within 20 min of kick-off, else every 5.
  Saved replies Kds-Test-Pages espn/soccer-all_team256_schedule.json / _fixtures.json (render.js). Live look checked with a faked reply.
  Squad tab (2.36, celticSquad / drawSquad): every player's Apps, Sub (off the bench), G, A, yellow, red this season, chips All +
  each competition Celtic have played in this season (leagues in the results, friendlies left out; uefa.champions_qual is "CL
  qualifying"; a competition they're not in still answers with an old season, e.g. uefa.champions); All adds them up by player id.
  Top scorer / most assists line, headings tap to sort (# = by position, grouped Goalkeepers / Defenders / Midfielders / Forwards;
  kdsCelticPick.sort, default goals), each column's leader gold, players with no games faded under "Not played", goalkeepers'
  saves and goals conceded under the table. From https://site.api.espn.com/apis/site/v2/sports/soccer/<league>/teams/256/roster
  (CORS *, ~10KB gzipped; athletes[] jersey, position.abbreviation, statistics.splits.categories[].stats[] appearances, subIns,
  totalGoals, goalAssists, yellowCards, redCards, saves, goalsConceded), kept 30 min in sessionStorage kdsCelticSquad. Saved
  replies Kds-Test-Pages espn/soccer-<league>_team256_roster.json (sco.1, sco.cis, uefa.europa, uefa.champions_qual; render.js).
- Goal alerts (2.32, goalWatch / goalCard, settings goalCeltic, goalPicks, goalBuzz in Posts and threads, all on by default;
  "Test goal alert" button): every page, a check 3s after load, every 60s and on returning to the tab (not while hidden).
  Watched: Celtic's game from celticSched fx + res (cached 10 min) and every starred game in kdsPicks (all lists, this page's
  too; a pick that is Celtic's game is left to the Celtic watch), from 1 min before kick-off to 150 min after; findScore (BBC,
  then ESPN) + espnWords. Cards (kds-goal, shadow DOM, fixed top middle, scaled like the ☰ button on phones (goalPlace), max 4,
  10s, tap closes; a pick's card goes to its list): "Celtic goal!" (green, 🍀) / "Goal for <opponent>" (red edge), "Goal ·
  <team>" for picks (scoring side bold, last scorer + minute from the found game's goals), "Bet won" / "Bet lost" when betsState
  settles, "Full time · Celtic win / lose / draw", "Acca won!" (2+ bets in a list all won/void, one just now; earlier games looked
  up again, finished days cached). Buzz: navigator.vibrate (longer for Celtic goals; the browser may ignore it until the page has
  been tapped). Last seen in localStorage kdsGoalSeen {c<espnId> / p<thread>|<pick key>: {h, a, b, ft, at}, a<thread>: acca
  done}, kept a day: a game first seen part-way through is only noted, a lower score (goal ruled out) just noted, so pages and
  tabs don't alert twice. Checked with faked BBC replies (Kds-Test-Pages not needed: scratch copies of bbc/20261217.json).
- :carrot: (1.89, teamNodes(raw, carrot), carrotUrl = the forum's smiley 1536808142.0932): since 2.22 ONLY in the midweek /
  weekend fixture lists and their My picks (the user: "that's the only place they should appear"; not the scoreboard or
  the picks reminder) - except since 2.23 a big :carrot: (40px, the crest's place) above Rangers' name on the
  scoreboard instead of a crest (the user's idea; since 2.24 drawn a whole number of times its own size with hard
  edges, image-rendering pixelated, as it looked blurry). Was: always after Rangers / huns / sevco / zombies
  (isRangers(): since 2.33 only the name on its own: rangers / hun(s) / sevco / zombie(s), with The, Glasgow, FC and a B / Women /
  Colts / U21 / Reserves side allowed; before that any name containing Rangers minus a few (Carrick, Kilwinning, Enugu Rangers got
  carrots); checked on the real name before word swaps) in fixture rows, My picks,
  the picks reminder and the match thread scoreboard. Posters put one after the name but fixture lists are built from the
  writing, so it used to be lost.
- :lolhuns: on Rangers dropped points (2.33, huntsDropped / lolhunsImg): in the midweek / weekend fixture lists, a finished game
  (kind done) with Rangers on one side (isRangers, not both) and Rangers' goals <= the other side's gets the forum's :lolhuns:
  smiley (lolhunsUrl, 1.4em, after the carrot) at the end of its row's teams line and its My picks line (showStatus). Only once
  finished, any competition (a cup draw counts too). Checked on wkend1 with a faked BBC 20261213 (Hibernian 2 v 2 sevco) and the
  clock set to 14 Dec (lists only fetch scores for the last 3 days).
- Live scores (1.70, liveScore): on a match thread whose title isn't FT/AET/Post, the page's own address is fetched every
  60s (not while hidden; again on returning to the tab), h2.topic-title read; a new title redraws the scoreboard
  (scoreboard(fresh) replaces kds-score), flashes it gold 3x and updates the page's title link. Stops at FT.
- Real scores from ESPN (1.71): plain fetch of https://site.api.espn.com/apis/site/v2/sports/soccer/<league>/scoreboard?dates=YYYYMMDD
  (public, no key, CORS *, unofficial; @grant stays none). espnDay() caches per league|day (finished days in sessionStorage
  kdsEspn), espnFindGame() matches poster names loosely (teamWords/teamAliases: hibs, sevco, man, utd, lyonnais...; a name
  wholly inside the other counts .75) within 3h of kick-off. ESPN files games by US date (before 6am: also the day before).
  Match threads: Celtic's competitions (celticLeagues) today/yesterday; when found, espnBoard() redraws the scoreboard
  ("LIVE · 67'", both teams' scorers with minutes, (pen)/(og)), title polling is skipped. Fixture lists: heading -> league
  (espnLeagueList, else 'all'), started games on open days and picks get "1-0 · 67'" (live pill) / "2-1 FT" every minute.
  ESPN has no Scottish League One/Two. Saved real replies: Kds-Test-Pages espn/<league>_<date>.json (tools/render.js serves
  them, ESPN_DIR to override).
- BBC scores first (1.75): https://web-cdn.api.bbci.co.uk/wc-poll-data/container/sport-data-scores-fixtures?selectedStartDate=
  YYYY-MM-DD&selectedEndDate=same&todayDate=...&urn=urn:bbc:sportsdata:football:tournament-collection:collated (the BBC scores
  page's own data; CORS *, unofficial). One reply per UK day holds every league, Scottish League One/Two, Highland/Lowland and
  National League included: eventGroups[].secondaryGroups[].events[] with status PreEvent/PostEvent/Postponed (live: user confirmed
  in-play scores and minutes updating on the phone, Dec 2026), home/away {id, fullName, shortName, score, actions[] goal / card with
  timeLabel "90'+2" and type Goal / Penalty / Own Goal (listed under the team that benefits)}. bbcDay() gives the same
  shape as espnDay() (shared scoreDay() cache, key bbc|ymd); findScore() tries the BBC then ESPN. Fixture lists ask the BBC
  per day and ESPN only for games it hasn't got. Saved real replies: Kds-Test-Pages bbc/<yyyymmdd>.json (render.js, BBC_DIR).
- Custom title banners (phone picture or links), banner visibility setting, and a special
  picture on 25 May with a test button.
- Bookmarks showing poster, thread title and time. Outline icon, filled green when saved.
- Options: hide signatures, avatars, "Sent from Tapatalk", "Mark topics read"; tap to load
  images and videos.
- Plain green avatar trim on every theme except Original (not hoops, not on page numbers).
- Share moved into the post's three dot menu.
- Tidied pagination, hidden VIP box and footer links (keep "Back to top"), no big gaps,
  page stays covered while themes apply so the change isn't seen.
- "Back to where you were" (old) was removed; since 1.40 a "↩ Back to #n" button (bottom left, 30s) offers the
  furthest post I've had on screen in that thread (kdsLastRead {t123: {n, url, time}}, newest 300; setting lastRead).
- Night theme (1.40): Settings "Night theme" + From/To (cfg.night, nightFrom, nightTo). Worked out before the page
  cover, outside main(). A theme picked with the theme button during the night is kept in kdsNightPick {theme, until}
  until the night ends; kdsTheme (daytime) is left alone. Saving Settings clears kdsNightPick.
- Posts quoting me (1.40, quoteAlert): amber #d99a00 outline and "💬 Quotes you" note (cite "Name wrote:" or Classic
  "QUOTE (Name @").
- Very long posts folded (1.40, collapseLong): .content taller than 1.5x the limit (80% of screen, min 450px) gets a
  fade and a "Show more ▾" / "Show less ▴" button.
- My own pinned topics (all themes): pin button (outline pin, filled green when pinned) at the end of each
  topic row's "by name · time" line and beside the thread title. Pinned topics get their own "📌 My pinned
  topics" section under the forum's sticky topics and above the rest, first page of that forum only.
  Kept in localStorage kdsPins [{id:'t123', forum:'f5', title, url}]; ones not on the page get a plain row.
  Taskbar "📍 Pinned" lists them from any page (with unpin).
- Green left edge on my own posts and on topics I started (setting markMine, on by default; my name from
  .header-username .username).
- Fixture lists (1.63, setting fixtures, on by default): any post whose writing has day lines ("Mon 14/12", "Monday 14th December") and 3+ lines like
  "Hull v Tottenham 20:00 <channel spans>" (fixtureLists / buildFixtures, shadow DOM kds-fixtures before the hidden
  .content[data-kds-fixtures=yes]): a bar per day (tap folds; today open with TODAY, TOMORROW tag, past days folded),
  competition headings (short lines followed by games), rows with a star, teams, the poster's channel spans copied as
  they are (Range.cloneContents) and kick-off + "in 2h 9m" / "Live now" (until 115 min after) / "Finished", every 30s.
  Celtic games bold with a green edge. Starred games in kdsPicks {t123: {k: ['Mon 14/12|Hull v Tottenham'], time}}
  (newest 5; since 1.69 also g {key: [startMs, label]} and url), listed in "My picks" at the top (tap jumps there). "Show as posted" toggles back. Posts with a quote skipped.
  Real posts (Kds-Test-Pages midwk1, wkend1; authors differ): days "Mon 14/12" or "Saturday 12th" (no month: the nearest
  such date with that weekday), competitions as bold or underlined lines, "Team v Team 15:00<tab>" with channel spans
  (sky = blue/red spans with hidden "." spacers: posters' colours, kept), "Selected other televised" note lines, and
  lower leagues inside the forum's [+] spoilers (dl.codebox > dt + dd hidden): shown as a folded group (.grp) in the day.
- Picks reminder (1.69, part of the fixtures setting): on any page but that list's own thread, kds-picknote (shadow DOM,
  top of #page-body) lists starred games kicking off within 60 min or on now (until 115 min after), "in 20m" / "Live now",
  tap -> thread url + #kdsPicks (scrolls to the list), × hides that game for the session (sessionStorage kdsPickGone).
  Checked every 30s.
- Coupon (1.76, part of the fixtures setting): each game in "My picks" has a "Bet:" select (No bet, Home to win, Draw,
  Away to win, Over 2.5, Under 2.5, Both teams score, Not both: codes H D A O U B N in kdsPicks[t].b {key: code}; g entries
  are now [startMs, label, league, home, away]). betState() -> won / lost (settled, goals can settle O U B N early) /
  winning / losing / void (postponed) / '' from the BBC/ESPN score; ✓ green, ✗ red. A "Coupon: 1 won · 2 winning · 3 to
  play" line with "Acca alive / losing / lost / won!" (2+ bets) tops My picks and, per list, the picks reminder, which now
  fetches scores itself (noteFetch, findScore, every 50s+) and keeps games with a bet until 150 min after kick-off.
  Each fixture list is its own coupon. No odds or stakes. Since 1.78 a game can have several bets (+ beside the chooser;
  b[key] is a code or an array of codes, betList/betsState: all must come in, any lost = lost).
- Kick-off time zones (1.82, Settings → Posts and threads "Kick-off times in", cfg.koZone: 'uk' default, 'local' = the phone's,
  or an IANA zone from Intl.supportedValuesOf('timeZone')): posted times are always read as UK time (ukMs(), BST included;
  before 1.82 they were read as the phone's time), and fixture rows / My picks show koTimes(): the time there (weekday added
  when it's another day there) with "(15:00 UK)" under it. Day bars stay the posted UK days. Since 1.85 a tick
  "Hide the UK time when showing another time zone" (cfg.koHideUk) leaves that line out.
- Game details (1.83): a ▾ at the end of every fixture row opens .more under it: competition, HT score, live minute,
  scorers (⚽ surname minute, (pen)/(og)) and red cards (🟥, "(2 yellows)") in two columns (home left, away right),
  and "Match page on BBC Sport ›" (onwardJourneyLink). bbcDay() events now also carry cards, half [h, a], comp, link
  (sessionStorage key bbc2| so older cached days are fetched again); ESPN finds give scorers only. openMore() looks the
  game up at once (findScore: BBC for its UK day, then ESPN for its league) if the minute check hasn't found it; the
  minute check redraws open details. Tapping a pick in My picks jumps to the game with its details open.
  Since 1.84 the picks reminder (kds-picknote) has the same ▾ per game (shared gameDetails() / detailsCss(); its finds kept in
  noteFound, open games in noteOpen; the Settings test shows pretend details).
- Letter avatars (1.69, every theme but Original): .ttg-default-avatar colours come from inline --ttg-default-avatar-start/-end;
  blue or violet ones (hue 185-290) swapped for greens (noBlueAvatars, avatarGreens), data-kds-noblue.
- Stand Shy mini game (1.91, redone 1.92; openGame, ☰ "🍫 Game", hideable like other buttons): full-screen canvas in kds-game
  (shadow DOM, placed and sized from the visual viewport like the ☰ button). 3 rows (4 on an upright phone); the green seats stay
  put and a few fans per row (2 on a phone) slide along quickly, coming back on at the far end (enter(): fan cleared first).
  Tap to throw a Mars bar / pie (bigger reach, x0.75) / cup of Bovril (smaller, x1.5) on an arc. Away fans (orange, maroon, red)
  10-30 (back rows more), duck behind the seats more as the round goes on; Celtic fans -15, stewards (front row) -25, the ref
  +50; combo bonus from 3 hits in a row. 60s round, best score in localStorage kdsGameBest. "😀 Faces" on the start card: my
  pictures (up to 20, localStorage kdsGameFaces) go on the away fans' faces. Since 1.93 a cut-out head (see-through PNG edge,
  or plain white background cleared from the edges in) is cropped to its biggest solid piece (drops watermarks), max 160px PNG,
  drawn in its own shape, chin where the face's chin is; other pictures: centre square, 128px JPEG, circle (JPEG = circle).
  Throwing (1.93): tap = land there; swipe up from anywhere = from the hand in the swipe's direction, further the longer
  (half the screen's height reaches the back row), short ones splat on the grass; finger trail drawn. No blue (🎯 and 📷
  emojis avoided for that).
  Board members (1.94): six made-up ones (board[]: The Chairman, The Chief Executive, The Finance Director, Head of Recruitment,
  The Club Secretary, The Non-Exec; own skin/hair style/glasses/tache/beard, charcoal suits, green and silver diagonally
  striped tie), at most one of each on show. Hits this round (boardHits) build damage: 1 red cheek + wide eyes, 2 black eye,
  messy hair (bald: a lump), cracked glasses, tie askew, 3 both eyes, plaster, gap-toothed, glasses squint, 4+ bandage, stars,
  dizzy eyes. Points 20 + 5 per earlier hit (max +30); end card lists who was hit. Faces screen: "Put them on: Away fans /
  Board members" (localStorage kdsGameFacesOn); on board members each gets a picture by number. Since 1.95 damage on a picture
  is a red tint (the picture's own shape, redShape(), alpha 0.15 per hit, max 0.6) and one star per hit (max 5) circling above
  the head, not drawn marks (they never sat right on real faces).
  Since 1.96 The Chief Executive (board[1].mood) always uses five built-in cut-out faces sent by the user (moodImgs, WebP
  180px tall, ~7KB each, in the script as data: addresses), least bothered to most: grin, taken aback, eyebrow raised, sulking,
  raging (the user agreed the order); each hit moves him one face along (stays on the last), stars count hits, no red tint.
  Since 1.98 The Chairman, The Finance Director and Head of Recruitment too (board[].mood = key into moodSets {ceo, ch, fd, hr},
  five faces each, order agreed with the user); only The Club Secretary and The Non-Exec are still drawn (and take Faces pictures).
  Full-size originals of all 20 faces: Kds-Test-Pages game-faces/<member>/1-..5-*.png (private).
  Since 1.99 five hits sack a board member (sackAt, sacked(), boardUp()): the four with faces come out first; once all
  four are sacked the sub boss The Non-Exec (rank 'sub', fan.speed 1.45x his row, ducks often and fast) comes straight on in
  the middle row, then the boss The Club Secretary (rank 'boss', 1.8x, ducks most). A boss not on show comes back on 60% of
  entries; bosses drawn on top of their row. Hits on them +20 / +40; sacking bonus 25 / 100 / 200 points and +5s (four) /
  +10s (sub boss) on the clock (extra, timeLeft()); a banner (2.2s, middle of the stand) says who's sacked and who's next;
  end card says "sacked" / "🏆 all sacked!". Test player (perfect aim, a tap every 350ms) sacks the lot in 53-72s of 90.
  2.00: sub boss 1.25x, boss 1.6x, the four 1.12x their row; never more than ~1.2s without a board member on screen
  (boardGap > 0.35s -> bringBoard(): one waiting off the end jumps to the edge, else one not on show replaces a waiting fan in the
  roomiest row, or joins it as an extra fan that leaves at the end); hit board members go after 0.8s (others 1.1s).
  Test player (board only, a tap every 0.7-1.1s, aim off up to 30px): four sacked in 20-29s, the lot in 34-45s.
  2.01: real names (the user's): Brian Wilson (was The Chairman, ch), Michael Nicholson (Chief Executive, ceo), Chris McKay
  (Finance Director, fd), Ross Desmond (Head of Recruitment, hr), sub boss Peter Lawwell (ne, grey hair; the user wrote
  "Lawell", the real spelling is used), boss Dermot Desmond (cs, moustache); all six have five faces now (originals in
  Kds-Test-Pages game-faces/non-exec, club-secretary), so Faces pictures go on away fans only ("Put them on" removed,
  kdsGameFacesOn ignored). Sacking the four: banner "Peter Lawwell is back as chairman!" (3.2s). Bosses hide (bossMove):
  just behind a Celtic fan / steward (innocent()), peeking out 0.9-1.6 radii (in and out), 1.5-3s (boss 2-3.5s), then dash
  to the next one ahead in the row (2.2x) or duck and pop up behind one in another row (hops/doHops: moved fan becomes
  extra, its old place refilled after it's in its new row, else newFan made a second copy); drawn behind their row, and
  throws check the fans in front first (so the pie's big reach tends to hit the fan); more Celtic fans while the bosses are
  out (home 0.27-0.68); assist leads with the fan's real speed (fan.vx). Banners and pop-ups shrink / move to fit the screen.
  2.02: the four duck too (they never did): up rnd(1.8, 4.5) x (1 - t*0.4) / (1 + 0.3 per hit this round) (away fans 1.2-3.5 x
  (1 - t*0.5)), down 0.5-1.1s; their speed 1.2x their row (was 1.12); built-in faces get the red tint as well (alpha 0.11 per hit,
  max 0.5; pictures 0.15, max 0.6) as they change. Test player: four sacked in 19-23s.
  2.03: no item buttons: every throw is the same (time 0.4, reach 1, points x1) and they just take turns (itemOrder bar, pie,
  cup; nextItem() after each throw, the hand shows the next; hand now H - 8k - 2.6U). Banners (user's words): sacking one of the
  four "Name sacked! +5s" / "n to go" (no "then the bosses": a spoiler); all four: "The board has been cleared" / "but they've
  brought Lawwell back" (big: two gold lines, 3.5s); boss sacked: "The battle is over," / "the rebels have won! 🏆" (4s, also on
  the end card). Advertising board reads "SACK THE BOARD ·". Pop-ups kept below the score line.
  2.04: banner words green (#3fd46b; small banners' second line #a8ecb8), board cleared: "The board has been cleared, but..." /
  "they've brought Lawwell back!!", no trophy (banner or end card); big banners' lines spaced by their size. Flicker: the canvas
  was remade (blanked) every frame while the phone's address bar slid (any height change) and the whole stand rebuilt if the
  width moved by a pixel; now small size changes only stretch the canvas (draw() scales from canvas.width / W) and it's remade
  300ms after the size settles, just before a frame (resizeDue in fit()); rows kept unless the width changes 15%+; built-in
  faces decoded up front.
  1.97 after "throws overshoot, hard to hit" (my test player aiming at heads: 0 of 40 taps hit in 1.96): fans slower (rowV():
  0.2 of the width a second, was 0.3, x1.8 by the end); swipes weaker (two thirds of the screen's height reaches the back row,
  swipeAim()) with a yellow ring + cross showing where it'll land while swiping; aim help (assist()): a landing within 1.4 row
  radii of an away fan / board member / ref (any row, not ducking) goes to where they'll be on landing; never onto Celtic fans
  or stewards. Test player now: taps 38/40, swipes 26/40 (swipe length off by up to 10%).
- Games panel for other sports (2.05, sportPanel / sportDraw, setting sportPanels in Posts and threads): a thread whose
  h2.topic-title matches a feed in sportFeeds (so far only NFL: /\bNFL\b/, ESPN football/nfl) gets kds-sport (shadow DOM,
  after the title, max 720px) from https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard (no dates: ESPN's
  current week; ?seasontype=2&week=N for ‹ › other weeks, weeks from leagues[0].calendar, kept in sportState). Days in the
  Settings time zone (koZone, koTimes for the "(01:15 UK)" line), away team over home, records, scores, live pill "Q3 8:32" /
  "Half time", Final / Final/OT, ● possession (red in the red zone), winner bold; days that are over fold while games are to
  come; ▾ details: scores by quarter, down & distance + last play when live, PASS/RUSH/REC leaders, recap headline, venue,
  US TV, ESPN game page. Header folds (localStorage kdsSportFold {nfl}), "Bye:" line. Every minute while a game is on or
  about to start, else 15 min (not while hidden). No ESPN team colours; since 2.06 the real team logos (user's choice,
  blue allowed like the Twitter bird): 20px before each name, logoDark on Midnight/Black, via ESPN's resizer
  (a.espncdn.com/combiner/i?img=<path>&w=48&h=48), falling back to the full picture, then hidden (space kept).
  a.espncdn.com is blocked in the cloud session: render.js draws grey discs instead. Saved replies: Kds-Test-Pages
  espn/football-nfl_now.json, _w14/_w15/_w16 (render.js serves <sport>-<league>_now / _w<week>); live look checked with a
  faked reply only. Test page: nfl1 (URLPATH /generic-nfl-college-football-thread-t137914-s13640.html).
  Since 2.09 tabs Games / Standings / Playoffs (localStorage kdsSportTab {nfl}): standings from
  https://site.api.espn.com/apis/v2/sports/football/nfl/standings?level=3 (note apis/v2; CORS *; conferences > divisions >
  entries with stats overall, winPercent, divisionRecord, streak, playoffSeed, clincher x/y/z/*/e; team.logos[] with a dark rel),
  fetched when a table tab is open, kept 10 min (sportStandings). Standings: each division by seed, W-L / Pct / Div / Strk,
  eliminated faded. Playoffs: seeds 1-7 per conference (Bye / Division leader / Wild card; feed.seeds 7, feed.byes 1), In the
  hunt, Eliminated line, "Wild card games if it ended today" (7 @ 2, 6 @ 3, 5 @ 4). Saved reply espn/football-nfl_standings.json.
  Since 2.11 NBA too (sportFeeds nba: title /\bNBA\b|basketball/i, ESPN basketball/nba, mode 'day'): ‹ › step a day
  (?dates=YYYYMMDD; ESPN's reply for another day has no day.date, so the asked date is used); the header names the day
  the games are on here (US Tuesday night = Wed UK), not ESPN's US day. Standings: conference tables (no level param: the
  conference has the entries itself) with seed, W-L, GB, L10, Strk and a line under 6 (playoffs) and 10 (play-in).
  Playoffs: 1-6 Playoffs, 7-10 Play-in, in the hunt, "If it ended today": play-in 8 @ 7, 10 @ 9; first round 8th seed @ 1,
  7th seed @ 2, 6 @ 3, 5 @ 4. 2OT etc. for extra periods. Saved replies espn/basketball-nba_now, _d20261215, _standings.
  The real basketball thread's title not seen (tested on nfl1 retitled "Generic Basketball Thread").
  Since 2.12 a day is a day in the shown time zone (sportYmd): sportFetch asks ESPN for the US day before, that day and the
  day after and keeps the games starting on it here (ESPN's US day split one UK day over two bars and skipped days).
  Since 2.13 NHL too (sportFeeds nhl: title /\bNHL\b|ice hockey/i, ESPN hockey/nhl, mode 'day', periods 3, hockey):
  sportPeriod() names periods P1-P3, OT, then SO in the regular season (2OT... in the playoffs, ev.season.type 3); ▾ shows
  P1/P2/P3/OT/SO goals and the starting goalies (competitors[].probables). Standings: divisions (level=3) with GP, W-L-OT
  (overall minus ", 49 PTS"), PTS, L10, Strk, a line under 3rd. Playoffs worked out here (ESPN's playoffSeed is just the
  conference rank by points): top 3 per division (A1-A3, M1-M3...), wild cards WC1/WC2 = the next two in the conference,
  in the hunt, eliminated; first round: better division winner v WC2, the other v WC1, 2 v 3 in each division. Clinch
  letters per feed (feed.clinch). Real NHL thread title not seen (tested on nba1 retitled "NHL Thread: 2026/27 Season").
  Saved replies espn/hockey-nhl_now, _d20261214-17, _standings.
  Since 2.14 F1 (sportFeeds f1: title /\bF1\b|\bFormula (1|One)\b/i, ESPN racing/f1, mode 'race'): no dates = the latest
  Grand Prix; ‹ › along leagues[0].calendar (25 rounds, event.$ref holds the event id; ?dates=<startDate as YYYYMMDD> gives
  that round; st.goIdx keeps the place if a reply has no event). Tabs Weekend / Drivers / Teams. Weekend: name without the
  sponsor (gpName()), Round n of 25, circuit + city; sessions (competitions[]: FP1-3, Qual, SS sprint qualifying, SR sprint,
  Race) by day in the shown zone, UK time, top 3 surnames; ▾ the full order (competitors[].order) in two columns, laps
  (status.period), US TV. Cancelled weekends (Bahrain, Saudi 2026) say Canceled. No times, gaps, teams or grid in the feed;
  live only "Lap n" guessed (none run since Dec). Tables from apis/v2/sports/racing/f1/standings (children Driver /
  Constructor Standings; stats rank, championshipPts / points, one per round code, ' ' = not run): position, points, gap;
  a row taps open its points round by round. Since 2.15 drivers' flags (athlete.flag.href, ESPN resizer, 18x13; blue allowed,
  the user's choice) in the Drivers table and each session's full order, and team badges (f1Logos: the user's 11 sticker
  logos cut to their outline, 48px tall WebP data: addresses, matched on the constructor name by f1Logo(); originals in
  Kds-Test-Pages f1-logos/) in the Teams table. Since 2.16 each badge is sized to the same area (f1LogoRatio: width / height; ~170px², at most 15px tall
  and 24px wide, centred in a 26x16 box) so wide and tall badges look the same size. The feed doesn't say which team a driver is in. Saved replies espn/racing-f1_now,
  _d<every round's start>, _standings.
  Since 2.14 every panel needs the thread to be in the Sport forum (inSportForum(): a .crumb[data-forum-id=19], else
  input[name=forum_id] 19, else a sport-f19 link), so a thread elsewhere with NFL / F1 in its title gets none.
  Since 2.17 tennis (sportFeeds tennis: title /\btennis\b|\bATP\b|\bWTA\b/i, mode 'tennis', paths tennis/atp + tennis/wta):
  sportFetch asks both tours' scoreboard ?dates=<day here> (each reply holds every match of the tournaments on that day:
  events[].groupings[] (Men's Singles, Women's Singles, doubles, Mixed) > competitions[] with round.displayName, date,
  timeValid, venue.court, notes[0].text ("(1) Sinner (ITA) bt ..."), competitors[] order 1/2, winner, curatedRank.current
  (world ranking, no seeds), linescores[] {value, tiebreak, winner}, athlete.flag or doubles roster.athletes[]); Slams come
  in both, deduped by event id. ~170KB gzipped per reply, so live refresh is every 2 min. Tabs Matches / Draw / Rankings
  (tab key 'draw'; sportStandings only for table / playoffs). Chips pick the tournament (default: a Slam, else the most
  singles matches that day) and the event (default Men's singles); Matches: that day's (shown zone) by round, qualifying
  only if nothing else, live first; Draw: round chips R1..F (default the latest begun); rows: flag, name, ranking, set
  games with tiebreak points (superscript, loser), winner bold, short names and no ranking over three sets; ▾ round,
  court, result note, US TV. Rankings: site/v2/sports/tennis/<tour>/rankings top 100 (ranks[]: current, previous,
  points, athlete.flag as a string), Men (ATP) / Women (WTA) chips, ▲▼ moves. Live format (Set n pill, no point score
  seen) guessed: no matches since Dec. Saved replies espn/tennis-atp_d20260710, tennis-wta_d20260710 (Wimbledon semi
  day), _rankings (render.js serves .../rankings as <sport>-<league>_rankings.json).
- Own pictures hosted (2.65): crests/<slug>.webp, game-faces/<ch|ceo|fd|hr|ne|cs>-<1..5>.webp (Stand Shy, loaded crossOrigin
  anonymous so the red tint can read them), f1-logos/<team>.webp in this repository, via ghFile() (raw.githubusercontent.com
  refs/heads/main, CORS *); not data: addresses in the script. tools/feeds.js serves them from the checkout for tests.
- Club crests (2.18, setting crests in Posts and threads, on by default): a 16px crest before each team in fixture rows,
  My picks and the picks reminder (crestTeam(): crest glued to the name's first word). From ESPN's team lists
  site/v2/sports/soccer/<league>/teams (crestLeagues: Scottish 1-4 and cups, English 1-5, Europe's three, the big five
  others), kept a week in localStorage kdsCrests; the heading's league first (loose match), then the rest (every word must
  match, so "Newcastle Jets" doesn't get Newcastle United's). Pictures via ESPN's resizer, dark logos on Midnight/Black.
  Saved lists: Kds-Test-Pages espn/teams/<league>.json (render.js serves soccer/<league>/teams).
  Since 2.19 the user's own logos come first (crestOwn: [country, names, 40px WebP data: address], 81: every SPFL club,
  Highland / Lowland sides, all 12 A-League clubs, Real Zaragoza, Real Ávila, Arosa; originals in Kds-Test-Pages crests/):
  every word must match (aliases listed per club: "Queen of Sth", "Inverness CT", "Hamilton Accies"...), except under a
  Scottish heading where a Scottish club may match loosely. ESPN: den.1 and rsa.1 added, crestExtra gives "F.C. København"
  the name FC Copenhagen, teamWords turns æ ø ß ł into ae o ss l (Nordsjælland), kdsCrests entries need v:2 (older
  lists fetched again). Since 2.20 the lists are asked for as .../teams?lang=en&region=gb (the plain address often
  comes without Access-Control-Allow-Origin, so the phone dropped eng.1, esp.1, ger.1, fra.1, the UEFA lists...; that one
  always has it), the plain address as backup; a failed league is asked again after a minute (not per team); a full
  localStorage no longer loses the list. isRangers also skips Brora, New York / NY and Texas Rangers (no :carrot:). Saved weekend + midweek lists: 284 of 284 crests.
  Since 2.21 the match thread scoreboard has a 40px crest above each name (crestImg(team, '', big): ESPN's dark logo at
  120px, Celtic's own 120px one (crestOwn's fifth item); a club with none gets an empty space so the names stay level).
  Since 2.37 Rangers' badge is the :carrot: wherever badges show (carrotCrest(big) from crestImg: tables, ⚽ Fixtures, fixture
  rows, My picks; in fixture lists it replaces the carrot after the name when crests are on), and every crest gets a faint
  outline in the opposite shade (crestEdge: drop-shadow white on dark boards / pages, black on light) so black crests show on
  dark and white ones on light. No Rangers crest anywhere (the user's rule): crestImg / crestFind give nothing when isRangers() (so sevco, huns too), the
  found club is never ESPN's "Rangers", and Rangers is no longer in crestOwn. Cove Rangers, QPR etc. keep theirs.
  Since 2.22 ESPN crests are loaded readable (crossOrigin anonymous) and their see-through edges cut off (crestTrim,
  crestTrimmed per address), so they sit centred and the same size as the user's tightly cut ones (Omonia sat higher than
  Celtic); unreadable ones are shown as they are. render.js ESPN_PAD=1 serves a top-heavy test disc.
  Scoreboard long names (2.22, Borussia Monchengladbach v Celtic test): the grid was 1fr auto 1fr, so "MONCHENGLADBACH"
  pushed Celtic's side off the board; now minmax(0,1fr) columns, fitNames() shrinks each name until its longest word fits
  (16px down to 10px), and if one won't fit at 13px the score box tightens to "1-2" (28px, gap 5px). Re-run on resize.
- Settings backup: "Save a backup file" downloads every kds* localStorage key (not kdsSmilies) as JSON
  {kdsBackup:1, saved, data}; "Restore from a backup" asks first, writes them back and reloads.

## Things to know

- Violentmonkey updates the script from the main branch (`@updateURL`), so a change only
  reaches my phone once it is on main with a higher `@version`.
- The forum is behind Cloudflare's bot check, so Claude's cloud sessions can't load it.
  Settings has "Save this page's code for Claude": it downloads a .txt with the page as the
  forum sent it and as shown after the script (scripts and login tokens removed). Ask me to
  upload those files rather than guessing at the HTML.
  Saved pages are kept in the private repo arnoldtomkins69/Kds-Test-Pages (see its README); use those first.
- web.archive.org also drops this cloud session's connections. Since 1.24 the script runs on
  archived Kerrydale Street pages (http or https, web.archive.org/web/*kerrydalestreet.co.uk*) only to add a
  "Save page for Claude" button (bottom right); the "as sent" copy uses the archive's id_ address,
  so it's the 2008 HTML untouched. Use these uploads to match Classic to the real old board.
- The 2008 board (Invision 1.x, uploaded Dec 2026) used: body Verdana 11px, black underlined links
  (hover #003000); .maintitle bar #629D68, white bold, letter-spacing 1px; tables bordered 1px #1E3A1E
  with 1px white cell gaps; column headings white with #003000 bold; grey cells #e7e7e7, pale green
  #CFEFCF (topics/replies/last post); posts: header row #e7e7e7 "Posted: date", body 12px line-height
  160%, footer row #C6D9A8 then a 5px #AED9A7 strip; names 12px bold #003000; quotes: bold "QUOTE"
  line above a 95% wide box #e7e7e7, border 1px #999, #003000 11px; signatures 10px #aaa;
  descriptions 10px; nav strip #74B367 white bold 10px; pages "Pages: (153) [1] 2 3 ... Last »".
  Its post/row1 colours (#F5F9FD, #EEF2F7) are faintly blue, so Classic uses neutral grey instead.
- Real HTML seen (Dec 2026, home + Celtic forum): phpBB "Tapatalk" style. Topic rows are
  ul.topiclist > li.row > dl.row-item > dt.item-name + dd.posts/.views/.lastpost; each row has
  an empty div.unread-mark (home: div.forum-unread-mark strip) holding a.row-item-link over the
  whole row. Header: div.headerbar > #site-description > h1. Pages: name-t123.html, -s20.html.
  Profiles: memberlist.php?mode=viewprofile. Main CSS (stylesheet.css) is added by the site's JS.
- Threads: each post is div.post#p_123 (profile block dl.postprofile + div.postbody); the
  number is a.unread > span "#5"; the button row is .postcontent_footer with
  .postcontent_button_reply/_quote/_like/_dislike and a share dropdown; the "..." menu
  (ul.post-buttons) holds "Report this post". Post #1 contains a hidden h1 copy of the title.
  Locked threads have no Reply/Quote. Title bar: h2.topic-title. Desktop layout:
  #contentcolumn with a 300px #rightcolumn (VIP advert).
- Match titles look like "Omonia Nicosia v Celtic - Live Match Thread || FT: 2-3 (Duran, Yang, Høgh)".
  MIDWEEK / WEEKEND match threads list all the week's games and must not get a scoreboard.
- Posters colour text with inline background/colour spans (TV channel logos); keep those.
- tools/feeds.js answers the outside feeds (ESPN, BBC, smilies, logos) from Kds-Test-Pages for both render.js and sweep.js.
- tools/sweep.js opens every dropdown and the script's panels (since 2.55 the ☰ panel's shadow root and every board it opens:
  Bookmarks, My threads, Mentions, News, Fixtures, Table, Find, Settings; text with undefined / NaN reported) in every theme on a saved page and reports problems
  (page errors, low contrast, blue, off screen). Menus going off the screen edge are not real: phpBB's own JS moves them
  (the sweep now nudges them back itself). Kds-Test-Pages thread2 is a thread with the forum's JS-built post buttons,
  "..." menus and reactions (saved on Original, as-shown half cleaned): use it for anything under or inside posts.
- Before Dec 2026 the real forum's HTML had never been inspected directly. Changes were tested with
  Playwright on mock-up pages, then checked from my screenshots.
- Settings live in localStorage (keys starting `kds`), so keep the key names to avoid
  losing my settings and bookmarks.

## Classic ideas saved for later

All the 2008 ideas listed so far are done (1.38). Joined date / member number can't be done (not in thread pages).

## Ideas parked for later

- Custom emojis (asked 18 Dec 2026, parked by the user): a "Custom" tab beside "Smilies" in the reply editor's 😊 panel; tapping
  one puts [img]link[/img] into the post. User's choices: both built-in pictures (the user sends them, shrunk to smiley size,
  hosted in Kds-Advanced emojis/ like the Retro banner) and their own picture links added in Settings; custom only (no forum
  smiley favourites). Needs first: an upload with the smilies panel open (built by the forum's JS, markup not seen), the
  pictures, and whether [img] shows in posts.

## Waiting on feedback for 1.13, 1.14, 1.16, 1.17, 1.23, 1.26, 1.38, 1.39, 1.40, 1.41, 1.42, 1.43, 1.44, 1.45, 1.46, 1.47, 1.48, 1.49, 1.50, 1.51, 1.52, 1.53, 1.54, 1.55, 1.56, 1.57, 1.58, 1.59, 1.60, 1.61, 1.62, 1.63, 1.64, 1.65, 1.66, 1.67, 1.68, 1.69, 1.70, 1.71, 1.72, 1.73, 1.74, 1.75, 1.76, 1.77, 1.78, 1.79, 1.80, 1.81, 1.82, 1.83, 1.84, 1.85, 1.86, 1.87, 1.88, 1.89, 1.90, 1.91, 1.92, 1.93, 1.94, 1.95, 1.96, 1.97, 1.98, 1.99, 2.00, 2.01, 2.02, 2.03, 2.04, 2.05, 2.06, 2.07, 2.08, 2.09, 2.10, 2.11, 2.12, 2.13, 2.14, 2.15, 2.16, 2.17, 2.18, 2.19, 2.20, 2.21, 2.22, 2.23, 2.24, 2.25, 2.26, 2.27, 2.28, 2.29, 2.30, 2.31, 2.32, 2.33, 2.34, 2.35, 2.36, 2.37, 2.38, 2.39, 2.40, 2.41, 2.42, 2.43, 2.44, 2.45, 2.46, 2.47, 2.48, 2.49, 2.50, 2.51, 2.52, 2.53, 2.54, 2.55, 2.56, 2.57, 2.58, 2.59, 2.60, 2.61, 2.62, 2.63, 2.64, 2.65, 2.66, 2.67, 2.68, 2.69, 2.70, 2.71, 2.72, 2.73, 2.74, 2.75, 2.76, 2.77, 2.78 and 2.79

Green avatar trim, Retro row gaps, gaps between posts in desktop mode, white space around
the Retro banner, readable text under usernames on dark themes.
1.16 bug fixes: videos that load late no longer hidden, tap-to-load works on them, bookmark
dates for "weeks/months ago", Prev/Next on titles like "Celtic v F91", no Queen's Park
Rangers emote, avatar trim straight away after leaving Original, less lag when scrolling.
1.17: new Classic theme.
1.18: post buttons styled the same whether logged in or not (row found without Share).
1.19: Settings button to save the page's code to a file.
1.20: stop hiding row links/unread markers, no tap button for hidden Twitter frames, save button includes stylesheets.
1.21: real-thread fixes (post box, button row, share link, scoreboard placement, full width, poster colours).
1.22: Classic forum descriptions not underlined, New Topic / Post Reply buttons green with white writing.
1.23: Get VIP+ button hidden on profiles (box kept), bottom page numbers tidied like the top, Highlights
link on finished scoreboards (Google search "home v away highlights"), post buttons packed left instead
of spread out, Classic: old-style bevelled buttons and "QUOTE (name @ time)" quote headers, faded edge on
long collapsed quotes, scoreboard back on phones (title is ~17px there; h2.topic-title is used first).
1.24: Save button on archived Kerrydale Street pages on web.archive.org (nothing else changes there).
1.25: archive save button also on http:// archive addresses.
1.26: Classic matched to the real 2008 stylesheet (colours, white column headings, quote box under a bold heading, olive bar under posts, text-style page links, smaller text, faded signatures).
1.27: Classic uses the real 2008 button pictures (QUOTE on each post, ADD REPLY, NEW TOPIC), built into the script; copies in classic-buttons/.
1.28: new pictures in the 2008 style for Reply, Like, Dislike and Locked (classic-buttons/p_*.gif; drawn with the old letters, K and S added); buttons' own insides only hidden so Like/Dislike keep working; gold edge when already pressed.
1.29: Share put at the top of each post's "..." menu (ul.post-buttons ul.dropdown-contents) and the Share dropdown (.postcontent_action_share) hidden; buttons/Share/Classic pictures redone when more posts load; "..." pop-up (.post-action-sheet, fixed to the bottom) moved to the bottom of the visible area in desktop mode, its backdrop kept see-through.
1.30: Highlights search adds the date of post #1 (time[datetime], fetches page 1 if needed). Classic: grey "Posted: Dec 6 2026, 11:26 PM" strip at the top of posts (.pb1; original .posttime only hidden, bookmarks read it), poster title/Posts/Likes as text, old column headings (Forum/Topics/Replies/Last Post Info; Topic Title/Replies/Views/Last Action), old Last Post column (date / In: / By:, or Last Post by:), sidebar boxes with green title bars and Board Statistics written out. Joined date / member number aren't in the thread page, so not shown.
1.31: Classic: poster's name leads the grey Posted strip (original name hidden in the profile column), folder pictures in topic/forum lists (classic-buttons/f_new.gif green with star for unread rows (row-item class *_unread), f_old.gif grey) replacing the unread markers, "--------------------" above signatures (site's dashed border removed), pale green "Logged in as: name ( Log Out )" / "Welcome Guest ( Log In | Register )" strip under the menu with View New Posts · My Messages.
1.32: reaction emojis (span.reaction-emoji: 👍❤️😄🤗😮😢😡, in the like box, summary pills and picker) swapped for the forum's own smilies.
The list comes from /posting.php?mode=smilies&f=5 and is kept a week in kdsSmilies. Automatic picks the first code the forum has
(:thumbsup:, :heart:, :lol:, :hug:, :shock:, :cry:, :mad: ...). Settings: on/off and a smiley picker per reaction (kdsSettings.reactionPicks).
1.33: 1.32 did nothing on the real site: the forum sends span.reaction-emoji empty and its own JS fills (and refills) the emoji.
Now the emoji is left in place, made invisible (font-size 0), and the smiley drawn as the span's background (data-kds-smiley).
Also covers lone emojis inside .reaction-summary-list / .reaction-popup-tabs / .emotion-icons (count pill markup not yet seen).
1.34: 1.33 hid the emojis but showed no smiley on the phone. Smiley boxes now get a fixed size (20px, picker 34px,
inline-block) so they can't collapse once the text is size 0; smiley addresses read from data-src/data-original/src (no data: placeholders),
https forced; kdsSmilies cache now has v:2 so lists saved by 1.32/1.33 are fetched again. Not yet confirmed on the real site.
1.35: real cause found from an uploaded page: the forum's smilies page gives addresses like
https://kerrydalestreet.co.uk/forum_data/forums.er/eref/erefugees/smilies/https://groups.tapatalk-cdn.com/smilies/58782/...gif;
only the last full address is kept now (kdsSmilies cache v:3). Real reaction markup: count pills are
div.box.reaction-summary[aria-label="haha: 5"] > div.icon.emotion-icons > span.reaction-emoji.reaction-emoji-sm[data-reaction-emoji=haha]
+ span.reaction-count; pop-up tabs use span.reaction-emoji-md. Forum smilies seen: like 1536808127.082, haha 1536808142.0932 (:carrot:),
sad 1536808121.8459, love 1536808126.0718, wow 1536808126.5215, angry 1536808123.8141, hug 1536808112.5403 (the user's picks).
1.36: smilies 1.35 confirmed working on the phone. Settings reaction pickers no longer full width (max 170px, preview right beside).
1.37: Classic: hot topics (row-item class *_hot*) get flame folders (classic-buttons/f_hot.gif, f_hot_no.gif); sticky rows
(li.sticky, row-item sticky_*) get the 2008 pin picture (f_pinned.gif) and a bold "Sticky:" before the title, the forum's
.topic-status-chip--sticky badge hidden; "Important Topics" / "Forum Topics" headings (#AED9A7) as in 2008; last post arrow
(lastpost.gif) before "Last Post by:" / after "In:"; PM (ucp.php?i=pm&mode=compose&u=ID from dl.postprofile) and TOP buttons
(p_pm.gif, p_up.gif) in the bar under each post, TOP on the right; breadcrumb (.breadcrumbs span.crumb) as 2008:
tri.gif triangle then bold names joined by "->", full names (the forum shortens them). All themes: my own pinned topics
(see above). Retro/Classic's gap-closing treats the pin section headings as rows.
1.38: Classic: locked folders (row-item *_locked: classic-buttons/f_closed.gif green, f_closed_no.gif grey) and moved (f_moved.gif);
2008 toolbar under the menu ("· BOARD RULES & GUIDELINES" -> t140754, Help /faq.php, Search /search.php, Members /memberlist.php
with atb_*.gif icons) above the Logged in strip; "Hosted for free by InvisionFree ... Powered by Invision Power Board v1.3 Final
© 2003 IPS, Inc." line at the top of footer#footer; Board Statistics gets stats.gif and Currently Online user.gif in a pale green
column; OPTIONS button (t_options.gif) left of "Pages:" in threads opening Topic Options (Track this topic = the page's
watch/unwatch link, Email this topic = share, Print this topic = view=print link); quick reply form#qr_postform restyled as the
old Fast Reply (green title bar, grey box, avatar bubble hidden) and a FAST REPLY button (t_qr.gif) beside ADD REPLY jumping to it.
Post button bar may wrap in Classic (PM/TOP drop to a second line on phones). All themes: 📍 Pinned taskbar list, green edge on
my posts / topics I started, settings backup and restore.
1.39: real 2008 icons sent by the user replace the drawn ones (blue parts turned green): green folders (f_old plain, f_new with
star, f_hot / f_hot_no flame bright / faded, f_closed / f_closed_no red lock, f_moved red arrow, 16x16), hoops shirt for forum rows
on the index (strip_off.gif, strip_on.gif with star, 29x25), breadcrumb arrow tri.gif (16x16), toolbar Help/Search/Members
(atb_*.gif), nav_m.gif (8x8) at the start of every green title bar. atb_calendar.gif and lock_sm.gif (small grey padlock) are
saved but unused: the forum has no calendar, and where the padlock went isn't known.
1.40: night theme, back to where I got to, long posts folded, quote alerts (see above). Classic: profile page as 2008
("Viewing Profile -- name" bar, sections boxed, grey labels / pale green values); posting, private message and search
pages (paths /posting.php, /ucp.php, /search.php) get grey boxed .panel / fieldset.fields1 / div.search.post, white
square inputs and bevelled buttons: guessed from normal phpBB markup, those pages' real HTML not yet seen (ask for uploads).
Screenshot sweep fixes: selected nav tab (.nav-item.active) icon was white on the pale tab in Green & White / Sepia / Retro
(now the theme's link colour with an underline; not Classic); New Topic clipped by its pale arrow part (all .specialbutton
buttons stay the forum's green #358639 with white writing, except Retro/Classic); Midnight/Black page number boxes were
white (now dark); light grey edges on span.button on dark themes; paint() now reads color(srgb ...) backgrounds (profile
rank badge was white on dark themes); Classic gap above signatures removed. Retro's New Topic label touches its edge (left
as is, Retro is kept as it is).
1.41: Classic: the forum shirt sits in its own grey column down the left of each forum row (span[data-kds-shirt], absolute in
li.row, white line on its right), centred both ways as on the 2008 board. X (Twitter) icons (a.outbound-link-icon to
twitter.com / x.com, .sr-ic.tw share icon) replaced with the old Twitter bird (classic-buttons/twitter.gif, sent by the user,
light blue turned green).
1.42: Twitter bird back to its real blue (user's choice). Classic: the 2008 bottom of the page after #page-body (div.wrap is
flex and reorders, so not before the footer): "Choose a theme:" box (select of all themes as "KDS name", switches and reloads;
at night it sets kdsNightPick), the trail home (tri.gif + "Kerrydale Street - A Celtic Football Club forum"), the green
#quicklinks bar (All, Celtic f5, Tickets/Travel f8, Wiki f10, General f6, Sport f19, F&D f11, Entertainment f13, Travel f14,
Tipsters f15, Tech f16, KDS f17, Repository f18; white bold 10px, white dividers, black on hover) and a Radio: bar (Radio Scotland
on BBC Sounds, Clyde 1 on planetradio.co.uk, talkSPORT; the old Real Radio and Clyde 2 no longer exist).
1.43: the forum's own KDS logo kept on every theme (the hooped square hoopLogo is no longer swapped in; only myLogo would).
All themes and Original: html/body overflow-x clip (the forum's search box could push the page sideways), search box
kept inside the width, its writing in the page font. Classic: shirt cell 56px from the row's left edge with the shirt in
its middle; Twitter bird the size of the X it replaces, no green avatar trim on it (trimAvatars skips .outbound-link-icon and
data-kds pictures); profile numbers (Posts/Likes/Liked) without pale boxes behind them; topic list strip
(.action-bar.bar-top with #forum-search, not threads) on tidy lines: NEW TOPIC, Subscribed, a square Verdana search box with
a bevelled button, "Mark topics read • 46974 topics" on the right, the forum's page numbers as small text links with [1].
1.44: ☰ button, its bar and the "↩ Back" button keep the same size and corner of the phone screen at any zoom (desktop
mode or pinching): on touch screens they're scaled by visualViewport.width / screen.width and placed from the visual
viewport (data-kds-float right/bar/left; keepOnScreen on viewport resize/scroll). Radio bar: Clyde 1 ->
https://radioplayer.planetradio.co.uk/ (user's link), talkSPORT -> https://talksport.com/ (/radio/ was dead). The " • "
before the topic count hidden when Mark topics read is hidden. Classic: topic folders (and sticky pin) in their own 40px
grey cell down the left, centred both ways like the shirts; topic list strip: topic count beside the page numbers, Mark
topics read after them (all one line where it fits); thread top: Replies / Page / Subscribed / locked as one small line,
no rule or gap above the LOCKED/ADD REPLY row, OPTIONS + Pages + "( First unread post ) 1068 posts" + sort button on one
line; phones (under 700px wide): the profile block above each post hidden, a 34px avatar copy, "rank · 22K posts ·
19,197 likes" beside the name and the Posted line under it, all in the grey strip (data-kds-av / -mini / -br, style #kds-compact).
1.45: threads opened from viewtopic.php?f=5&t=123 addresses (first unread post, notifications) weren't seen as threads
(threadId only read -t123 from the path), so the pager, OPTIONS line, compact top, Share-in-menu etc. didn't happen there;
idFrom(url, kinds) now also reads ?t= / ?f=, and hereOffset() works out the page start when the address has no start=
(Prev/Next/Latest, first page of pins); last read stores path + query. Classic: Reply under posts hidden (it doesn't
quote; Quote does), TOP moved small (18px) to the right of the grey strip's first line beside the "...", ADD REPLY at the
bottom of threads hidden and no FAST REPLY there (the reply box is right under it). Phones: strip is name / "rank · posts
· likes" / "Posted: … #n 🔖" beside a 40px avatar without trim; device icon (.post-client-type) hidden.
1.46: forum's top bar (#navbar_home + .nv-ph: logo, search, account picture) hidden on every theme but Original (setting
hideTopBar, on by default); the account panel (nav#menu, outside that bar) opens from a new ☰ "👤 Account" button (clicks
.topbar-drawer-toggle, or unhides nav#menu / .account-drawer-scrim itself); the banner (img[data-kds-retro]) and the
header title area link home. Pins take the theme's link colour (green on Original/Classic/Retro); the thread title pin is
white on Classic/Retro's green bar and sits in the title box's bottom right corner. Classic: thread title has no "›" or
nav_m icon; thread top in two lines: OPTIONS left, "46627 posts" + sort button right, then "( First unread post )" left
and the pages right (top kds-pager has data-kds-top: its own info hidden; on phones under 500px, three numbers and no
"Pages: (n)" lead), first post 6px under it; lime bar under posts the same distance in from both sides. Phone post strip:
avatar centred down the left (absolute, 50%), TOP level with the "..." (absolute, right 46px), bookmark straight under the
"..." (right 9px, top 32px), strip text min-height 58px.
1.47: phone post strip as the user's mock-up: the "..." button (ul.post-buttons, right 48px, 30px tall) then TOP at the very
right edge (right 6px), both centred 15px down; the bookmark back after "#n" on the Posted line; a float spacer
(data-kds-spacer, 92x14) keeps only the name line clear of them.
1.48: follow-on posts (same poster again, the forum gives them no profile block) get the same strip layout without the
avatar column (p.author data-kds-compact="follow"), so the "..." no longer sits on TOP; bookmarks on them save the poster
from the nearest post above that has a profile (posterName ignores quoted names). Bookmark icon smaller (14x16), outline in
the theme's writing colour (green on Original, black on Classic), green and filled once saved (markColour()).
1.49: threads opened from links straight to a post (viewtopic.php?p=123#p123: no t= in the address) weren't seen as threads
either (no pager, Share back, no bookmarks). On viewtopic.php without t=, threadId comes from the page: .topic_data_for_js
data-topic TOPIC_ID, else form#topic-search input[name=t], else the h2.topic-title link; page links are matched with
hereKey() (threadId, else key(location)).
1.50: user confirmed on the phone: links to posts/unread open as tidied threads, Classic thread top and post strip, bookmark
icon, Account button, ☰ at any zoom. Clyde 1 -> https://radioplayer.planetradio.co.uk/cl1 (bare address was a 404).
Classic thread bottom tidied like the top ([data-kds-foot], placed straight after the last post and moved there again when
more posts load): "( First unread post )" left and the pages right (bottom kds-pager has data-kds-bottom: no "Pages: (n)"
lead, no info line), then "More (619 remaining)" left (clicks the forum's hidden "Read more posts (n remaining)" button,
found by its words; its empty box hidden too, [data-kds-more-src]) and the post count right. Device icon
(.post-client-type) now hidden on follow-on posts too. Tested on a mock page only: the real "Read more posts" markup
hasn't been seen.
1.51: Classic: "Subscribed" shown once in threads (the .topic-overview-chip one hidden: it stayed "Subscribed" after
unsubscribing; the action bar's own button is kept). The forum refills the Like / Dislike buttons after a tap (its icon and
"Like" word reappeared above the LIKE picture): oldPicture() now hides whatever is inside a picture button each time it
runs (hideInsides), also 300ms-3s after tapping. Lime green (#aed9a7) fills the strips inside each post's dark green
edge above and below the grey box (div.post background gradient, sizes measured from its children, data-kds-lime).
Topic list search box and its button both 24px, border-box, level.
1.52: user: Clyde 1, lime strips, search button, Like fix all good. Thread bottom (1.50) did nothing on the real site: the
Fast Reply box holds a div.post too, so the "last post" was below the pages; posts are now div.post[id^="p_"] only.
Picture buttons hide new insides at once by CSS ([data-kds-pic] > :not(img[data-kds-old])), no Like flash. Classic:
no "›" before titles and no nav_m icon on any green title bar (navIcon() gives nothing, classicBarIcons removed).
Side box headings (.alt-block-title) words left, a count ("25,532 Members", "1,386 Visitors") right (barLeftRight).
Topic list line: Mark topics read left (if shown), topic count + pages always right.
1.53: thread bottom confirmed working (1.52). Empty boxes left by the hidden bottom pagination / Read more are hidden
(hideEmptyUp: biggest ancestor with nothing on show). Classic: the box under Fast Reply (Subscribe, Share, sort, Return to,
Jump to, Next Unread Topic; found from the "Return to" link, biggest ancestor without posts / #qr_postform / h1-h2 /
kds-pager, data-kds-tail) is one grey bordered box with 11px Verdana, no rule, rows as lines, Jump to on the right, its
sort button hidden (the top has one). Real markup of that box not seen.
1.54: Classic phone post strip: "#n" and the bookmark wrapped in span[data-kds-num] (inline-flex, baseline, 4px gap),
placed in the strip's bottom right corner (absolute right 8px bottom 4px, under 700px); letter avatars (no photo) in the
avatar copy centred and not underlined (inline styles, the forum's underline rule outranks a stylesheet); the avatar's
left moved so it is as far from the post's left edge as from the writing (classicStripFit, measured). Topic lists:
the bottom .action-bar.bar-bottom gets the same treatment as the top (pages line first: Mark topics read left, count +
pages right; then NEW TOPIC, Subscribe, small sort button), Jump to small on the right.
1.55: Settings panel tidied into folding sections (details/summary: Words, Posts and threads, Reactions, Page, Night
theme, Banner, Taskbar, Backup and help), version in its header, Save/Cancel side by side; same element ids. Ticks green
(accent-color #018749 in Settings, and :root on every theme but Original). Classic topic lists: my pin button in the top
right corner of each row (absolute in li.row, dt padding-right 30px, classicPinCorner); bottom strip's Jump to moved onto
the NEW TOPIC line at the right. Waiting on an uploaded forum page for: replies/views under the topic avatar, hiding the
paper clip icons, one fewer number in each row's mini page list.
1.56 (from an uploaded Celtic forum page, Dec 2026): topic row dt.item-name holds div.posteravatar.topiclist-starter-avatar
(i.avatar-bg) and div.posteravatar.topiclist-mobile-avatar (img.avatar, or the forum's letter span.ttg-default-avatar),
then div.list-inner: a.topictitle, span > i.icon-attachment (paper clip), div.topic-poster, div.pagination.tp-pg (ul li,
li.ellipsis; the forum hides one number itself on phones), div.responsive_forumlist_row_stats (span.topic-stat[title=Replies/
Views] > i.fa + b). The forum styles every span inside .posteravatar as a 50px circle. Classic (classicTopicRows): the stats
moved into the shown avatar box, which becomes a 52px centred column (picture, then replies and views at 10px); paper clips
hidden; the first number on show after "…" hidden; the pin keeps only the title clear (max-width calc(100% - 30px)).
1.57: 🔠 Text size button removed (the forum has its own text size: display settings 12/14/16/18 px, set as the
page's base size, html font-size, default 12px; the old kdsSize key is just ignored). Retro and Classic now follow
it: their px font sizes (retroCss/classicCss, the kds-pager shadow CSS, and set() font-size values on those themes)
are written as rem / 12 (scaleFonts, remSize), so at 12px they look exactly as before.
1.58: Classic thread tail box (under Fast Reply): grey squares were the forum's icons (i.icon.fa-*) drawn in Verdana
(the box set Verdana on every element); icons keep their own font now. Its sort button (form > .sort-tools, the real
form has no class) hidden: it left an icon and a ▾ after Share.
1.59 (test sweep of every theme, dropdowns opened): Classic topic lists' "Jump to page" box (the ↪ by the page numbers) was cut
in half (the forum's .pagination is overflow auto/hidden; Classic's strip is short): overflow visible there. Current page number
(.pagination li.active) was dark writing on the green box on Sepia and Black (text fill inherited from the painted list): it keeps
the forum's white (fill currentColor).
1.60 (sweep of the uploaded profile, match thread phone/desktop, search, PM inbox/message and reply pages, all themes): forum
buttons on its own green (rgb 53,134,57: inbox "New message" button1, Share "Copy link" .cp-btn) keep white writing
(data-kds-on-green, not Retro/Classic); green .specialbutton buttons (profile Follow, .zebra) no longer get the white-button
or dark-theme background swap on the non-old themes (their white writing vanished on Green & White / Sepia). Real markup of
those pages is in Kds-Test-Pages; Classic's guessed styling for them looked right in the renders.
1.61 (sweep of thread2, a thread saved on Original with the forum's real post buttons and menus): Classic's "..." menu under
each post was see-through (the grey post strip cleared every background inside it, the menu's too; the post number, bookmark
and PM button showed through): the menu now has its own grey box (#f2f2f2, 1px #1e3a1e edge, shadow) and sits above the strip
(z-index 30). Every other theme passed with the real buttons, menus and reactions.
1.62: Classic: Fast Reply "Expand" (button2 #qr_full_editor with span.qr-full-editor-label-mobile / -desktop) had black writing:
bevelled buttons now whiten everything inside them (bevelButton()). PM inbox / search results heading (header.ttg-ui-head:
h2.ttg-ui-title + span.ttg-ui-title-count, button1.ttg-ui-head-action) is one green bar across the box, title left, New message
right; the list card (.ttg-ui-card, the forum pulls it 8px out on phones) fits the box. Profile "Other actions"
(.profile-action-panel-title) and "Recently uploaded" (.profile-gallery-card .view_profile_title) get the green title bar.
1.63: fixture lists in midweek / weekend threads (see What it does). Tested on a mock post in thread2; real post not seen.
1.64: fixture lists checked on real midweek and weekend threads: "Saturday 12th" days, [+] spoiler groups folded,
no indent before channels. Fixed a 1.63 bug: trimPosts / closeGaps hid the post holding the list (they can't see writing
inside kds-fixtures' shadow DOM; it is now in `media` and closeGaps' list), so a list with no links or pictures vanished.
1.65: picks kept for the newest 5 fixture lists (was 30).
1.66: Settings → Posts and threads: "Tidy fixture lists" on/off (cfg.fixtures; off leaves the posts as written).
1.67: fixture rows' status ("in 2h ›" / "Live now ›" / "Finished ›") is a Google search link (new tab): "Home v Away 14 December
2026" before, "Home v Away score" while live, "Home v Away highlights <date>" after (real names, not swapped). Dots posters
put round a name (".Celtic.", hidden on their own highlight colour) stripped from team names.
1.68: Classic fixture lists: competition headings on the 2008 lime (#aed9a7, #003000 writing), apart from the green day bars and grey rows.
1.69: picks reminder on other pages, no blue letter avatars (see What it does).
1.70: live scores on the match thread scoreboard (see What it does). Tested with a faked title change only.
1.71: real live scores and results from ESPN on match thread scoreboards and fixture lists (see What it does).
1.72: fixture scores in the match-up ("Lazio 2 v 1 AS Roma", also in My picks), status just the minute / HT / FT; finished winner
  darker (.85) than loser (.5), draws as before (.55). User confirmed 1.71 ESPN results show on the phone.
1.73: scoreboard scorers with real minutes from ESPN on finished threads too (looked up once: Celtic's competitions on post #1's
  day and the next). Celtic's scorers use the title's names in order ("Yang", not ESPN's "Y. Hyun-Jun") when the counts
  agree, else ESPN surnames ("C. Durán" -> "Durán"); title names tidied by scorerName() ("Høgh! pen" -> "Høgh (pen)").
1.74: Settings → Posts and threads: "Test picks reminder" closes Settings and shows a pretend kds-picknote (one game in 20m,
  one Live now) for 15s; picksReminder(test), the 30s check leaves it alone meanwhile, × just removes the row (nothing saved).
1.75: BBC scores first, ESPN as backup (see What it does): weekend list 96 of 97 scored (ESPN alone 87; the other
  was postponed), Scottish League One/Two included. Live BBC format guessed (no game was on), checked with a faked reply only.
1.76: coupon tracker (see What it does). Settings test shows a pretend coupon (won / losing / to play).
1.77: Classic phones: follow-on posts (same poster again) had "#n" and the bookmark drawn over TOP (their strip was one line, 17px,
  the number sits in the bottom right corner since 1.54): that strip is now at least 44px tall, number under TOP as on other posts.
1.78: line under "My pinned topics" where they end (li[data-kds-pinhead=end], not Classic: it has Forum Topics there). My picks
  (fixture list) and the picks reminder fold from their header, remembered in localStorage kdsPickFold {list, note} until opened
  again; folded My picks still shows the coupon line. Several bets per game (+). Fixture list / reminder tint, Celtic edge and live
  pill follow the theme (fxTheme: amber Midnight, brown Sepia, green others). Settings: "Hide Mark forums read" (hideMarkForums;
  hideMarkRead is now topics only; the home page's div.button box goes too). Classic: home page New topic (span.specialbutton
  dropdown) gets the NEW TOPIC picture; members list (memberlist.php, not viewprofile) Message buttons get the PM picture
  (members list markup not seen, matched on the word Message); New Poll arrow (.caret::after, white) dark green; topic rows'
  avatar + replies/views column centred down the row (dt flex, align-items center).
1.79: the 1.77 fix for follow-on posts lasted half a second on the real site: trimPosts() (500ms-5s after load) zeroes any
  min-height over 40px inside posts (advert boxes) as inline !important, which beat the strip's 44px. It now skips [data-kds-compact]
  strips. Reproduced and checked on the uploaded NFL thread page (Kds-Test-Pages nfl1).
1.80: Classic members list (memberlist.php, real markup from Kds-Test-Pages members1: ul.member-card-list > li.member-row >
  .avatar-box + .username-box (p.username-row: a.username, span.profile-rank-name, img.national-flag, i.user-agent-icon;
  .location-row, .activity-row, .message-box.responsive500show) + .message-box.responsive500hide): lime avatar column with
  the avatar centred, the lighter box full height, 3px lime line between members, rank on its own line without its faint
  green box, device icon moved straight after the name, flag top right, PM picture bottom right (either message box).
1.81: Classic: members list lines between members white, right across (lime column too); phones (under 900px) have no
  body side padding and #inner-wrap 6px in, so the page is as wide as the banner; quick links / Radio bars are flex rows
  whose links grow to share each line; Outbound Links: the bird and the links (p.other-outbound-links moved into
  .outbound-links-icons) on one wrapped line; Board Statistics / Currently Online lime columns run from the bar to the box's
  bottom and edges (edge(): no padding up to the block); phone post strip avatar copy gets the green trim (left off since 1.45).
  All themes: no boxes round "x likes this post" lines (.like-count .box) or reaction counts (.reaction-summary), set inline
  by reactionBoxes(); dislike line's thumb (.award-icon.dislike, the forum's blue svg) drawn as a forum smiley (dislike kind:
  :thumbsdown: etc. or a Settings pick; else turned green with hue-rotate); :wub: / :thumbsup: / :there: reactions 1.35x
  bigger (bigSmilies); top bar logo button (#navbar_home .logo-pic-box) without its box and switcher arrow. Dislike line
  markup not seen (guessed from the forum CSS).
1.82: kick-off times in another time zone (see What it does). Checked New York / Sydney on the weekend list, a phone set to
  New York (same scores found as from the UK), and BST/GMT dates.
1.83: game details ▾ on every fixture row (see What it does). Classic: thread buttons (Subscribe, Share, "..." tools,
  Search, Jump to; .action-bar.topic-action-bar and the box under Fast Reply) bevelled like Submit/Expand
  (classicThreadButtons); quick links lines balanced by width (13 links: 7 and 6; balance(), re-run on resize, no
  divider at a line's end); Twitter bird in its own pale green column (#cfefcf) in Outbound Links, the links wrapping
  beside it; phones: #inner-wrap width auto (it kept a fixed width meant for the old 12px margins, so the right gap was
  18px against 6px). All themes: "x likes / dislikes this post" lines keep their box again; only reaction count pills
  lose theirs.
1.84: ▾ game details in the picks reminder too (see What it does). User confirmed live BBC scores and minutes update on the
  phone during games (the live format had only been guessed before).
1.85: Classic thread top on one line: OPTIONS (its left edge level with ADD REPLY's, measured: inset()) then the sort button on
  the left, the post count and the pages together on the right (wrapping as one group on long threads), the same inset from the
  right edge (also the thread bottom, [data-kds-foot]); "( First unread post )" on a small line under it only when there is one.
  Top and bottom page numbers bigger (13px phones, 12px desktop) with more room between them. Subscribe / Subscribed, Share, the
  "..." topic tools (TOOLS), Search and Jump to are now 2008-style picture buttons (classic-buttons/t_*.png, drawn from the old
  buttons' own letters with B, H and J added, outline/shadow rule copied exactly from t_options.gif; icons: yellow bell, the PM
  envelope, the OPTIONS list, the old toolbar magnifier, the last post arrow); words not known still get the bevel. The open topic
  search box is a white square Verdana box. Time zones: "Hide the UK time" tick; My picks no longer shows both days ("Wed Thu 03:00").
1.86: Classic picture buttons redrawn: Search and the "..." tools are small square pictures with no word (old magnifier / three
  outlined dots), the Subscribe bell bigger (15px), Share a yellow forward arrow instead of the PM envelope (the envelope's cut-out
  bent the button's top line). Box under Fast Reply: #jumpbox moved into its .topic-action-bar, which is a grid of three equal
  columns (Subscribe, Share, Jump to, each centred); its empty inner .action-bar hidden. Jump to menu not testable on saved pages
  (the forum's dropdown JS isn't in them).
1.87: Classic: the topic search box and its picture button touch again (no gap; box 21px tall like the button's body, 1px
  overlap). JUMP TO picture redrawn: the NEW TOPIC paper poking out the top with a big yellow arrow (like ADD REPLY's plus).
1.88: user: Jump to menu opens fine beside Subscribe/Share. Classic thread top: the "..." topic tools button removed (it only
  held Print view, which OPTIONS has); the button bar is one flex row (floats off, margins 0, all level, all starting at
  ADD REPLY's left edge); the open search box grows to fill the rest of its line. The drawn t_*.png pictures moved 1px down
  (the 2008 pictures' button runs from row 3 to 23, mine were 2 to 22, so they sat higher than ADD REPLY).
1.89: :carrot: after Rangers / huns / sevco / zombies in fixture lists, My picks, the picks reminder and the scoreboard (see What it
  does). Checked on wkend1: "Hibernian 1 v 3 sevco 🥕", Cove Rangers (shown "Cove Sevco" by the user's word swap) left alone.
1.90: Classic desktop: thread top's page numbers reach the right (the forum's .topic-pagination-bar is ~908px wide on desktop,
  narrower than the posts: it and everything between it and the OPTIONS line now width 100% / auto). Home page forum rows
  (ul.topiclist.forums / .forumsheader, 700px and wider): dl flex, dt flex 1 with no float margin (the forum's -538px margin
  left descriptions 124px wide), Topics / Replies 80px, Last Post 260px, 12px gap after the description.
1.91: Stand Shy mini game from the ☰ bar (see What it does). Checked on phone, desktop mode and desktop renders.
1.92: Stand Shy redone after "glitchy": fewer rows and fans, faster, seats no longer slide, no rebuilding when the address
  bar changes the height, smooth arm waves, canvas at most 2x; Faces (my pictures on the away fans).
1.93: Stand Shy: cut-out heads keep their shape (checked with the user's see-through PNG with a "fotor" watermark, and the same
  head on white), swipe to throw.
1.94: Stand Shy board members who show damage the more they're hit; pictures can go on them instead of the away fans.
1.95: Stand Shy: pictures on board members show damage as a red tint and a star per hit (user's idea).
1.96: Stand Shy: The Chief Executive gets the user's five faces, changing with each hit.
1.97: Stand Shy easier to hit: slower fans, weaker swipes with an aiming ring, aim help that leads moving targets.
1.98: Stand Shy: The Chairman, The Finance Director and Head of Recruitment get the user's own faces (five each, least to most bothered).
1.99: Stand Shy: board members sacked after 5 hits; then the sub boss (The Non-Exec) and the boss (The Club Secretary), faster and ducking more.
2.00: Stand Shy: sub boss slower, board members a little faster, a board member always on screen within about a second.
2.01: Stand Shy: the board gets real names, Peter Lawwell (sub boss, back as chairman) and Dermot Desmond (boss) get faces and hide behind Celtic fans.
2.02: Stand Shy: the first four board members duck (a bit less than away fans, more with each hit), move a little faster and go redder with each hit.
2.03: Stand Shy: one kind of throw (Mars bar, pie and Bovril in turn), new banner wording, SACK THE BOARD advertising board.
2.04: Stand Shy: green banner words, new board-cleared wording, no trophy, less flicker when the address bar moves.
2.05: NFL thread games panel from ESPN: the week's games, live scores, results, ‹ › weeks, ▾ details (see What it does).
2.06: NFL games panel shows the teams' real logos (blue allowed, the user's choice).
2.07: NFL panel: "@" after the away team. Threads' page numbers on the last page of a two-page thread (only a link to page 1)
  were left in the forum's own style with no OPTIONS line (tidyPager needed a link to a page above 1 to work out addresses):
  now the posts per page come from the Jump to page box (input[data-per-page]) and addresses from page 1's link
  (-s<n>.html / start=). Checked on a two-page copy of nfl1 (scratch only).
2.08: 2.07's page 2 fix didn't work on the real site (user's upload, Kds-Test-Pages midwk2p2): a two-page thread has no Jump
  to page box at all, so no "Page x of y" in the page numbers and no data-per-page. tidyPager now reads the page and the last
  page from the list itself (li.active, highest number) and the posts per page from this page's address (-s20 on page 2).
  Checked on midwk2p2: 2.07 0 tidied page bars, 2.08 2.
2.09: NFL panel: Standings (divisions) and Playoffs (seeds, in the hunt, wild card games if it ended today) tabs.
2.10: user: NFL logos look right on every theme. Classic: NFL panel day / division / conference bars on the 2008 lime (#aed9a7,
  #003000 writing); picks reminder's "My picks" header a green bar (#629d68, white) like My picks in the fixture list.
2.11: NBA games panel in the basketball thread: the day's games, live scores, standings by conference, play-in and playoff picture.
2.12: NBA panel steps by the day here (one bar per day, Monday's games on Monday, no skipped days). Folded long quotes
  (blockquote.blockquote-collapse) kept the forum's light gradient on every theme (a white area on dark themes, the fade
  showing it) and "Show full quote" was in the theme's writing colour on it: gradient removed, button in the link colour
  on the theme's background.
2.13: NHL games panel in the ice hockey thread: day's games with OT / shootouts, goalies, division standings, playoff picture.
2.14: F1 panel in the F1 thread (weekend sessions and results, drivers' and constructors' championships); sport panels only in the Sport forum.
2.15: F1 panel: drivers' flags and the user's team badges.
2.16: F1 team badges smaller and evened out (same area each, so wide ones don't look bigger).
2.17: tennis panel in the tennis thread: the day's matches, the draw round by round, ATP / WTA rankings.
2.18: club crests beside the teams in fixture lists, My picks and the picks reminder.
2.19: the user's own crests for Scottish, A-League and three Spanish clubs; Copenhagen, Nordsjælland and Mamelodi Sundowns found on ESPN.
2.20: crests for the Premier League, La Liga, Bundesliga, Ligue 1, European games and others (ESPN's lists were refused by the phone's browser).
2.21: crests on the match thread scoreboard; no Rangers crest anywhere.
2.22: ESPN crests trimmed so they sit level with the user's; carrots only in the midweek / weekend fixture lists; long team
  names (Borussia Monchengladbach) no longer push the other team off the scoreboard.
2.23: a big :carrot: takes the crest's place above Rangers on the match thread scoreboard.
2.24: the scoreboard carrot drawn sharp (whole-number size, hard edges); older post-match titles like "Celtic 0-1 huns: Post-match ..."
  get a scoreboard.
2.25: :lolhuns: only when Celtic beat them; scoreboards for "Celtic vs huns: Match Thread" and "Post Match Atrocity" titles.
2.26: line-ups and match stats under the match thread scoreboard (▾ Line-ups & stats); finished threads started after midnight
  (post-match threads) now find the game too (the day before is tried).
2.27: line-ups: both teams' Subs start level; assists shown with a football boot.
2.28: league tables: ☰ 📊 Table (Premiership and Celtic's European table) and a Table tab under the match thread scoreboard.
2.29: Classic topic lists: two avatars side by side in each row (user saw it once, gone after a refresh). classicTopicRows picked the
  avatar box on show and forced it on (display flex, inline !important); picked before the forum's stylesheet (added late by its
  JS) hid the wide-screen box (.topiclist-starter-avatar, display none !important), both were on show, so that one was forced on
  and the phone box (.topiclist-mobile-avatar) appeared beside it (a width change could do the same). Now the last pick
  (data-kds-col) is let go each run so the forum decides again, nothing is picked while both or neither show, and it re-runs in
  settle() (load, width change, 0.5/2/5s). Reproduced on forum5 by holding the forum's rule back 3s: 2.28 2 per row, 2.29 1.
2.30: Celtic fixtures and results: ☰ ⚽ Fixtures (next game or live score, last five, fixtures and results by competition).
2.31: user: "CS Uni Craiova v FC Copenhagen" in My picks stayed "Finished" with no score. BBC calls it Universitatea Craiova
  (short U Craiova) v Copenhagen, ESPN Universitatea Craiova / Craiova v F.C. København: "cs uni craiova" scored 1/3 against both
  BBC names (needs .5) and København never matched Copenhagen. teamAliases uni -> universitatea, kobenhavn -> copenhagen; "cs"
  dropped like fc / sc. Checked on midwk1 with the real 17 Dec replies (Kds-Test-Pages bbc/20261217.json,
  espn/uefa.europa.conf_20261217.json): 2.30 no score, 2.31 0-3. The "+ another bet" button had class "more", the ▾ details
  box's class (grid row of its own, 30px left margin), so it sat far from the chooser in a big box: now class addbet, a plain
  bold + right after the last chooser, no box.
2.32: goal alerts: pop-up cards (and a buzz) for Celtic goals and full time, goals in my starred games, bets won / lost, acca won.
2.33: :lolhuns: after Rangers' dropped points (draws and defeats) in the fixture lists and My picks; only Rangers themselves count
  as Rangers now (Carrick, Kilwinning, Enugu Rangers etc. no longer got carrots / lost their crests).
2.34: Classic topic lists load faster (user: Firefox felt stuttery). Measured on forum5 (Classic phone, fast PC): page frozen 2.5s at
  load, 2.5s of it classicFolders + classicTopicRows, each reading a row's layout (getBoundingClientRect / offsetHeight /
  getComputedStyle) straight after changing the row before, so a full page layout per row. Now all rows are measured first,
  then changed (classicTopicRows: hide clips + let go of the last avatar pick, measure, change). 0.69s now; renders of forum5
  and home1 (phone + desktop) byte-identical to 2.33. Idle: no work, observer quiet, scrolling smooth (unchanged).
2.35: reactions under posts: "x likes / dislikes this post" lines lose their boxes again (every theme; 1.83 had put them back)
  and every reaction picture sits in one 24px column (.like-count .box > .icon and the count pills' .icon; a pill whose .icon
  is itself the 20px smiley gets 2px either side; reactionBoxes runs again at the end of reactionSmilies, after drawSmiley).
  Classic (classicReactionBar, from the button bar code and reactionBoxes): the reactions box after the bar
  (.postcontent_footer's next sibling, div.<post id>) gets the bar's #c6d9a8 and the 5px #aed9a7 strip moves under it, so
  the reactions sit in the bar under the buttons; decided by content only (a .like-count .box not inside .hide), no measuring.
  Real dislike line markup still not seen: tested on a scratch copy of thread2 with a made-up one (rx1).
2.36: ⚽ Fixtures gets a Squad tab: each player's appearances, goals, assists and cards this season, per competition or all added up.
2.37: (user's screenshots) scoreboard (with ▾ stats / line-ups / table), ☰ Table and ☰ Fixtures boards follow the theme: their CSS
  uses var(--k-bg / card / chip / on / me / foe / line / edge / strong / body / soft / muted / faint / hi / live / good / acc /
  onacc / score / scoretext / hoopA / hoopB / rad), set on the host by boardPaint() from boardPal() (dark green as before for
  Black-ish dark, charcoal + amber Midnight, white + green Original / Green & White, cream + brown Sepia, grey Retro, Classic
  #efefef with #629d68 hoops / score box and square corners), repainted in apply(); W/D/L pills (#01874A, #FFF), card and
  zone colours stay fixed. Crests: dark logos only where boardsDark(), faint outline (crestEdge), Rangers' badge the carrot.
  Scoreboard Table tab: tap ⋮ for the whole table, "Show less ▴" trims it again (kdsScoreMore.full; tableEl toggle).
  Classic thread top (user's layout): with "( First unread post )": OPTIONS + sort left, post count right, then First unread
  left and the pages right on the line under; without it one line, pages far right. Classic home page: the New topic / Mark
  forums read row (.index-action-bar) had ~20px above and under it (#inner-wrap padding 20px, the .button's own height):
  now 6px each side.
2.38: (user's screenshots) reaction pictures' column 28px (was 24px: the 1.35x bigger smilies, 27px, stuck out of it; a pill
  whose .icon is the smiley gets (28 - its width) / 2 on the left so all centres line up). Classic: the page's first post had no
  lime strip on top (the forum gives it padding-top 0): it gets the next post's top padding (8px phone, 16px desktop). QUOTE
  headings are lime bars (#aed9a7, 1px #999 edge, no bottom edge) joined to the top of their grey box; a quote inside a quote
  showed the post's lighter grey behind its heading (the heading's wrapper div): now see-through.
2.39: Classic Fast Reply: Submit (#qr_submit) and Expand (#qr_full_editor, "Full Editor & Preview" on desktop) are 2008-style
  picture buttons like Subscribe / Share (oldButtons.submit / expand, classic-buttons/t_submit.png yellow tick, t_expand.png
  yellow outward arrow; drawn with the old letters, X added; oldPicture keeps the buttons themselves, so they still work).
2.40: Classic posting page (posting.php reply / quote / new topic; real markup from the user's upload, Kds-Test-Pages reply2:
  form#postform > .panel.ttg-posting-card > h3, .fields1 (div.pm-compose-title "Message:", #message-box with the forum's
  SCEditor: .sceditor-container > .sceditor-toolbar > .sceditor-group > button.sceditor-button-*, built by its JS), then
  .ttg-posting-extras (#tabs li#options-panel-tab a "Options" + #options-panel ticks) and fieldset.submit-buttons.ttg-posting-actions
  with <input type=submit> Post reply / Save draft / Preview): the buttons are 2008 pictures drawn as the inputs' background
  (picInput(): Post reply = ADD REPLY, Submit, classic-buttons/t_preview.png old magnifier, t_draft.png yellow floppy; V drawn),
  in one centred row Preview / Save draft / Add reply on the Fast Reply's pale green (#d5f1d5); editor tool row #cfefcf with
  square #999 edges; Options a lime bar (▸ / ▾) like QUOTE headings, the ticks in a grey #e7e7e7 box under it; "Message:"
  11px bold #003000. Checked on reply2 with the editor's tool row pasted in from the "as shown" half (scratch reply2x), and reply1.
2.41: head to head tab under the scoreboard (last meetings, both teams' form); line-ups alert card when Celtic's team is
  announced; live / full-time scores beside Celtic match threads in topic lists; Form column (last five) in 📊 Table.
2.42: Rangers watch (a card with :lolhuns: when they drop points, their latest on the ⚽ Fixtures board); reply drafts kept and
  offered back; ☰ 💬 Mentions (posts quoting or naming me).
2.43: goal markers between posts in match threads, quote just the words selected, score predictions for Celtic's games.
2.44: man of the match: pick three players in MOTM threads (or from the match thread after full time), with this game's vote count.
2.45: Stand Shy (user's friend on desktop: "a lot faster than mobile"): rowV() was 0.2 of the screen's width a second
  (max(W, 22U)), while fans are sized by U = min(W/22, H/30), the height on a wide screen; so on desktop / laptop / phone sideways
  fans crossed ~2.8x as many of their own widths a second (12 against 4.4). Now U * 22 * 0.2 (an upright phone unchanged) and the
  wait off the end before a fan comes back rnd(0, min(W, 22U) * 0.25); fans per row still grow with the width, so as many on show.
2.46: ☰ badge with the countdown to Celtic's next game, then the live / full-time score; "Only <name>'s posts" in each post's "..." menu.
2.47: Celtic's games into a calendar from ⚽ Fixtures (Google Calendar or a calendar file, one game or all); full-screen picture viewer for post pictures.
2.48: player cards (tap a Celtic player in the Squad tab or the line-ups); catch-up bar with the most liked posts since my last visit.
2.49: 🔎 Find in this thread (marks on the page, earlier / later pages searched, forum search); bright post pictures dimmed on dark themes.
2.50: (user's screenshot, Midnight) the forum's phone "..." pop-up (div.post-action-sheet, built by its JS when tapped, after the
  theme paints) kept #222 writing on #1c1c1c: apply() now gives it the theme's colours (sheet t[1], writing t[2], icons t[3] on
  a faint circle, Report red, Cancel t[0] with an edge); ☰ / badge / Back hidden while it's open (body:has(.is-open)). "👤" (blue
  on Android) dropped from "Only <name>'s posts"; the ☰ Account button shows 🔑 (still '👤 Account' in cfg.hidden). Checked on
  thread2 with a sheet built from the forum's CSS classes (Midnight, Black, Sepia, Classic).
2.51: bookmarks show "+n new", "▼ n new" jump in threads, hide threads from topic lists, watch threads (a card when someone posts),
  ☰ 📰 News (BBC Sport's Celtic stream), my own player ratings after full time, Fast Reply preview, warmer dimmer screen at night.
2.52: (user's screenshot, Classic) Fast Reply's Preview is the 2008 PREVIEW picture (oldButtons.preview, as on the posting page;
  gold edge while open, title says Hide preview); the editor's tool icons had grey/white squares (Classic's grey on the icon's inner
  div, .sceditor-button div): now see-through on the pale green row.
2.53: (user: "cleaner and tidier, better than a simple green box") the ☰ panel in the theme's colours with a hoops strip, buttons as
  icon tiles in groups (Getting about / Celtic / Mine), shortcuts as chips, Theme · Game · Settings along the bottom, counts as badges;
  Top shows ⏫ (⬆️ is blue on Android). Checked on forum5 in Classic, Midnight, Original (phone) and Sepia (desktop).
2.54: (user's screenshot: long 📍 Pinned list) 📍 Pinned is "📍 My threads" with a ✕ at the top and folding sections (details, folds in
  localStorage kdsPinFold {pins, hidden, watch}): 📌 Pinned threads / 🙈 Hidden threads / 🔔 Watched threads, each with a count pill
  and its own list scrolling after about six rows (.sc, max-height min(390px, 48vh); "Scroll the list for all n" under it); rows
  more compact, titles cut to one line. 🔖 Bookmarks: "(n)" and ✕ at the top, the list scrolls (68vh) with Close always in view.
2.55: (test sweep of every page, theme and ☰ board) Classic threads kept the phone busy for ever while sitting still: the
  thread bottom's "More (n remaining)" was written again on every run, which woke the page watcher, which ran it again (~17%
  of the CPU, 2-3 runs a second); now written only when it changes. Opening a Classic thread froze the page ~3s on a fast PC
  (classicPostHeaders / classicStripFit measured each post straight after changing the one before): now all changed, then
  all measured, then placed (1.1s; renders pixel-identical). My posts' green edge (markMine) was wiped by retroDress on
  Retro and Classic (Classic only got it back through that endless loop): retroDress keeps it.
2.56: 🔖 Bookmarks, 📍 My threads and 💬 Mentions follow the theme like the ☰ panel (were white with a green edge on every theme):
  listThemeCss (appended to each one's shadow CSS, --k- colours from boardPaint(host)): hoops strip on top, rows var(--k-card),
  counts / Close / "+n new" in the accent, NEW mentions amber edge on var(--k-foe), square corners in Classic.
2.57: ☰ 🤐 spoiler mode (Celtic scores hidden everywhere until tapped, off after a day), ☰ 🔥 Busy (Celtic forum threads with the
  most new posts since the last look), Settings in the theme's colours.
2.58: new posts appear by themselves on a thread's last page (▼ n new posts, Quote / Like on them); quotes and bookmarks of
  members with a letter avatar no longer name them "P".
2.59: swipe sideways in threads and topic lists for the next / previous page (an arrow shows as you swipe).
2.60: Celtic's TV channel (from the forum's pre-match thread title) on the ⚽ Fixtures card and list, the ☰ countdown and calendar entries.
2.61: ☰ 🎞️ Pictures (a thread's pictures a few pages at a time, opening in the viewer); search box in Settings.
2.62: Save button on gallery tiles and in the picture viewer; "See who reacted" pop-up solid (was see-through in Classic) and in the theme's colours; :cry: and other wide smilies no longer squashed small.
2.63: sort box in the theme's colours (Classic: 2008 grey box with a green "Display Options" bar), Classic sort button a picture with no word, one-page threads' top line compact (OPTIONS, sort, post count).
2.64: Classic sort picture mirrored (arrow on the left, bars on the right) with the arrow poking out the top like the other buttons.
2.65: (user's screenshots at the forum's biggest text size) Classic's "Hosted for free" line had line-height 12px while its 10px
  font is scaled to rem (lines ran into each other): line-height 1.35. Reactions line (.like-count .box) cut at the bottom on the phone
  (not reproduced on thread2 at 18px, nor with 18px set late): the box, .like-count and its wrapper now height auto / overflow visible,
  line-height 1.4, 6px gap after the smiley; if still cut, ask for a saved page. Aberdeen's crest blurry on the ⚽ Fixtures next game:
  big crests used crestOwn's 40px picture blown up; the twelve Premiership-ish clubs (Aberdeen, Dundee, Dundee United, Falkirk, Hearts,
  Hibernian, Kilmarnock, Livingston, Motherwell, Ross County, St Johnstone, St Mirren) now have a 120px fifth item like Celtic
  (from Kds-Test-Pages crests/scotland originals). Then (the user: "Can you not just host them on the GitHub?") all 80 of the user's
  crests moved out of the script into this repository's crests/<slug>.webp (120px WebP q80, ~6KB each, made from the originals),
  crestOwn is [country, names, slug] and crestUrl() gives the raw.githubusercontent.com address (refs/heads/main, like the Retro banner;
  raw serves image/webp); the script went 1.42MB -> 1.15MB and every own crest is sharp big. tools/feeds.js serves crests/ from the
  checkout for tests. Then the Stand Shy faces (30) and F1 badges (11) too: game-faces/ and f1-logos/ (ghFile()); script
  0.84MB. Only the Classic buttons (~28KB) and a few small pictures are still data: addresses.
2.66: (user: "any other way of optimising it?") load measured at phone speed (Chrome CPU slowed 4x, CDP Profiler): the Celtic forum
  in Classic froze ~10s, mostly the browser working out styles again and again. classicPinCorner read each row's position
  straight after moving the pin in the row before (12.5s of it); paint() read each element's background straight after writing
  the one before (~1.9s); trimAvatars the same. Longest freeze at phone speed: Celtic forum 10.3s -> 3.1s, thread2 3.6s -> 3.1s. All now undo / read everything / then write (same pattern as 2.34 and 2.55).
  Renders pixel-identical to 2.65 (thread2, forum5, home1, match1, profile1, wkend1; Classic, Midnight, Black, Sepia, Retro,
  Original, phone + desktop). Idle cost was already near nothing (0.2s of work in 20s). Scratch tools: perf266.js (load / idle
  metrics), prof266.js (functions by time), cmp266.js (old vs new full-page screenshots).
2.67: (user: "go for it", more load trimming) Chrome trace of forced style / layout with stacks (scratch trace266.js): balance
  (quick links bars), classicActionBar (topic list strips: display checks read up front), fitBanner (every level looked at, then
  changed) now read before writing: forced full-page style passes on the Celtic forum 74 -> 48, but total style time about the
  same (~3.5s at phone speed): one full pass costs ~45ms on a fast PC (~180ms phone speed) whatever changed, and the forum's own
  1.2MB stylesheet is most of it (all of the script's <style>s together add ~8ms; css266.js). Classic's dress runs 8 times
  per load on purpose (apply, settle at load / 0.5 / 2 / 5s, the page watcher) to catch what the forum adds late; nothing
  runs while idle or scrolling. balance and Classic's thread-top inset re-ran on every resize, which on a phone includes the
  address bar sliding in and out while scrolling (~300ms at phone speed each time): now only when the width changes.
  Renders pixel-identical to 2.66.
2.68: ☰ 🎬 Videos: the latest from Celtic FC, A Celtic State of Mind, The Huddle Breakdown, Ryan118 and The Cynic on YouTube (an hourly
  GitHub job collects them), most watched this week, NEW count on the ☰ button.
2.69: player threads get the player's picture and this season's numbers under the title (tap for the full card).
2.70: MOTM nicknames and part-counted votes (unrecognised names listed in red), scoreboard − to make it small, "His thread" on player cards, ☰ ☘️ Players.
2.71: Johnny Kenny, Michel-Ange Balikwisha and Reo Hatate left off ☘️ Players; long thread titles wrap instead of running under the bell and pin.
2.72: "Tony Ralston" threads count as Anthony Ralston's; the ☰ countdown shows Celtic's badge instead of ⚽.
2.73: ⇆ Sideways reading in threads: one post at a time as cards, swipe along, the next page opens after the last post.
2.74: sideways: only a long post's words scroll (poster, avatar, buttons and trim stay in view); a second ‹ › bar under the posts.
2.75: sideways waits for the forum to put in the post buttons (Quote / Like went missing), own Quote / Like if it never does; lower bar right under the post on screen.
2.76: sideways: posts stay put (one height), wider cards, "▼ More" on posts that scroll, quotes folded; "Show full history" boxes gone (just the Last edited line).
2.77: Office theme: the forum as a work spreadsheet (rows, sheet tabs for pages, File for the ☰ menu, View swaps in a budget sheet).
2.78: Office: posts flat and full width (name on the same line as the time), no gap on the right.
2.79: Office: buttons, bars and boxes small, flat and grey; members, messages, profile, search and posting pages dressed as sheets too.
