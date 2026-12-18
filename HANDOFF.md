# Handoff (18 Dec 2026, version 2.32)

Read CLAUDE.md first: it has the rules, what the script does, what the real forum's HTML looks
like, and notes on every version. This file is about where things stand and how to carry on.

## Where things are

- `kds-themes.user.js` is at **1.49**, on `main` (merged 13 Dec 2026) and on the working branch
  `claude/hopeful-tesla-wx2p3n`. Violentmonkey on the phone updates from main.
- 1.39 to 1.49 all reached the phone at once in that merge. None of them has been confirmed on the
  real site yet, apart from what the user's screenshots showed while 1.44 to 1.48 were being made.
- Recent work was almost all Classic on a phone in a thread page, from the user's screenshots.

## Check first next time

Ask the user how 1.49 looks on the real site, especially:

1. **Threads opened from any kind of link** (normal `-t123.html`, `viewtopic.php?f=5&t=123` from
   "first unread post" / notifications, `viewtopic.php?p=123#p123` from "last post"). All three must
   show the tidied pages, bookmarks and no Share button in the post bar. The thread number comes from
   `idFrom()` / `pageThreadId()`. If one still fails, ask for "Save this page's code for Claude" on
   that page.
2. **Classic thread top on a phone**: OPTIONS left, post count and sort button right; then
   "( First unread post )" left and the pages right, directly above the first post.
3. **Classic post strip on a phone**: avatar centred on the left; name, then "rank · posts · likes",
   then "Posted: … #n 🔖"; ⋮ then TOP on the right, level with each other. Follow-on posts (same
   poster again, no avatar) get the same strip without the avatar.
4. **Bookmark icon**: smaller, theme's writing colour (black on Classic), green and filled once saved;
   bookmarks on follow-on posts must save the right poster.
5. **Top bar hidden** (all themes but Original, setting "Hide the forum's top bar"): ☰ → 👤 Account
   must open the forum's account panel (profile, messages, display mode, log out) and close it again.
   Only the fallback way of opening it could be tested here. The banner / title area links home.
6. **☰ button at any zoom** (1.44): same size and corner in desktop mode and when pinching in.
   Pinch zoom couldn't be tested here.
7. **Radio links** (Classic bottom bar): Clyde 1 → https://radioplayer.planetradio.co.uk/ (the user's
   link), talkSPORT → https://talksport.com/. Neither could be opened from the cloud.

## Known gaps

- A thread page that starts with a follow-on post has no post above it to take the poster's name
  from, so its bookmark may save no name.
- Classic posting / private message / search pages (1.40) were styled from normal phpBB markup;
  their real HTML has never been seen. Ask for uploads if they look wrong.
- Avatars never load in the test pages (pictures are blocked), so avatar placement has only been
  checked by measuring, not by eye.

## How to test

The forum is behind Cloudflare and can't be loaded from a cloud session. Changes are tested with
Playwright on saved copies of real pages:

- `tools/render.js` loads a saved page with the forum's own stylesheet, runs the script in a chosen
  theme and saves screenshots (`shot-<page>-<theme>-<device>.png` and `-full.png`). Usage and
  options are at the top of the file. `phonedesk` = a 980px page on a 412px touch screen (desktop
  mode on the phone).
- It needs a folder holding `real/` (the saved pages: `<page>-clean.html` plus `forum3.css`) and
  `fa/` (Font Awesome from npm: `npm pack font-awesome@4` unpacked as `fa/package`). The saved pages
  are **not in this repository** (it's public and they hold the user's username and other members'
  posts). They were made from the user's "Save this page's code for Claude" uploads. Next time, ask
  the user to upload fresh ones (home, a forum, a thread, a profile) and rebuild the `-clean.html`
  copies: the "as sent" half of the upload with scripts removed.
- Saved real pages now live in the **private** repository `arnoldtomkins69/Kds-Test-Pages` (raw uploads in
  `raw/`, render-ready copies in `real/`, table of pages in its README). Add it to the session (add_repo) and
  run render.js from a folder holding its `real/` plus `fa/`. Add new uploads there, never to this public repo.
- Pages used so far: home3, forum3, live (a locked match thread), deep (live as page 2323 of 2332
  with a "First unread post" link, opened as `viewtopic.php`), midweek, longtest, profile, posting.
- Before each commit: check every theme (Original, Green & White, Midnight, Black, Sepia, Retro,
  Classic) on phone and desktop for page errors, and look at screenshots of whatever changed.

## Working rules (from CLAUDE.md, the ones that matter most)

- Commit the whole script; bump `@version` (line 4) and the "Version x" label in Settings every time;
  add a version note to CLAUDE.md.
- No blue in any theme (the old Twitter bird in Classic is the one exception). Keep Retro as it is.
- Keep every `kds*` localStorage key name.
- Give install links in their own code block. Merge to main only when the user says so.
