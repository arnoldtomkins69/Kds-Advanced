# Kerrydale Street themes

A single userscript, `kds-themes.user.js`, that changes how https://kerrydalestreet.co.uk/
(a Tapatalk-hosted Celtic forum, phpBB-like) looks and behaves for me only.
Current version: 1.25. I use Violentmonkey on an Android phone, sometimes with the site in desktop mode.

## How I want you to work

- Always give me or commit the whole script, never pieces to paste in. Editing on a phone is a pain.
- No theme may contain blue.
- On every change, bump `@version` and the "Version x" label in the settings panel.
- Put install/update links in their own fenced code block (```), not inline, so the app
  shows a copy button.

## What it does

- Themes: Original, Green & White, Midnight (charcoal and amber), Black, Sepia, Retro
  (mimics the 2005-2014 forum), Classic (a closer copy of the 2008 Invision board from
  web.archive.org screenshots: bordered box on desktop, small Verdana, green title bars,
  grey/pale green topic rows, pale green bar with small green buttons under each post,
  grey quote boxes, square page buttons with [current] page). Keep Retro as it is. Retro banner:
  https://raw.githubusercontent.com/arnoldtomkins69/Kds-Advanced/refs/heads/main/kerrydale-retro-banner-cropped.png
- Floating ☰ button opening a taskbar: theme, text size, prev/next page, latest post, page
  shortcuts, my own shortcuts, bookmarks, settings. Buttons can be hidden.
- Word swaps (capital letter kept only if the original had one) and word highlighting.
  No muting, the forum has that already.
- Match thread scoreboard (on / off / wins and draws / wins only). `:lolhuns:` emote centred
  underneath when a finished match is against Rangers, huns, sevco or zombies.
- Custom title banners (phone picture or links), banner visibility setting, and a special
  picture on 25 May with a test button.
- Bookmarks showing poster, thread title and time. Outline icon, filled green when saved.
- Options: hide signatures, avatars, "Sent from Tapatalk", "Mark topics read"; tap to load
  images and videos.
- Plain green avatar trim on every theme except Original (not hoops, not on page numbers).
- Share moved into the post's three dot menu.
- Tidied pagination, hidden VIP box and footer links (keep "Back to top"), no big gaps,
  page stays covered while themes apply so the change isn't seen.
- "Back to where you were" was removed for now.

## Things to know

- Violentmonkey updates the script from the main branch (`@updateURL`), so a change only
  reaches my phone once it is on main with a higher `@version`.
- The forum is behind Cloudflare's bot check, so Claude's cloud sessions can't load it.
  Settings has "Save this page's code for Claude": it downloads a .txt with the page as the
  forum sent it and as shown after the script (scripts and login tokens removed). Ask me to
  upload those files rather than guessing at the HTML.
- web.archive.org also drops this cloud session's connections. Since 1.24 the script runs on
  archived Kerrydale Street pages (http or https, web.archive.org/web/*kerrydalestreet.co.uk*) only to add a
  "Save page for Claude" button (bottom right); the "as sent" copy uses the archive's id_ address,
  so it's the 2008 HTML untouched. Use these uploads to match Classic to the real old board.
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
- Before Dec 2026 the real forum's HTML had never been inspected directly. Changes were tested with
  Playwright on mock-up pages, then checked from my screenshots.
- Settings live in localStorage (keys starting `kds`), so keep the key names to avoid
  losing my settings and bookmarks.

## Waiting on feedback for 1.13, 1.14, 1.16, 1.17 and 1.23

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
