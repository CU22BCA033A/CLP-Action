# CLP-Action

A cricket player auction web app, built by studying how an existing auction
site works and then rebuilding it with additional features.

**Reference site:** https://cpl-auction-chanakya-university.vercel.app/

## Goal

1. **Understand the reference site.** Map its pages, data, and auction flow
   (teams, players, bidding, budgets, sold/unsold states) from what the site
   publicly serves.
2. **Rebuild it.** Write our own implementation that works the same way, with
   our own code, name, and branding.
3. **Extend it.** Add new features on top (list to be defined).

## Status

**Working app, version 1.** The reference site now returns a Vercel 404 and no
public copy of its source code could be found (see
[`docs/analysis.md`](docs/analysis.md)), so this is an independent build of a
CPL-style auction, not a copy of the original.

Open `index.html` in a browser, or deploy the repository root on Vercel or
Netlify as a static site. No build step and no server needed.

## Features

- **Auction room:** bring up the next player (by set, random, or list order),
  one-click bids per team using increment slabs, custom bids, Sold / Unsold,
  bid timer, bid history, and unlimited undo.
- **Budget guard:** each team's max bid keeps enough purse to fill its
  minimum squad at the lowest base price; full squads can't bid.
- **Projector screen:** `#/screen` opens a big-screen view that updates live
  from the auction tab (same browser).
- **Squads:** purse left, spent, squad size, role breakdown, and roster per team.
- **Players:** search and filter, add, delete, release, bring a specific player
  up now, re-auction unsold players in a new round, CSV import and export.
- **Setup:** league name, currency label, purse, squad limits, timer, bid
  increments, sets and base prices, teams (name, code, colour, owner, purse).
- **Data:** saved in the browser; JSON backup and restore; results CSV export.
- **Keyboard:** `N` next, `1`–`9` bid for team, `S` sold, `U` unsold, `Z` undo.
- Light and dark themes; works on phones and tablets.

Default teams are the CPL Season 2 franchises (Magadha Lions, Chalukya
Challengers, Maurya Strikers, Rashtrakuta Warriors). Player names are
placeholders: import your real list as CSV on the Players page.

## Tooling: REA

Analysis uses [REA (Reverse Engineer Anything)](https://github.com/morluto/rea),
an MCP server that lets a coding agent inspect websites and JavaScript bundles
and report what it finds, with evidence. See [`docs/rea.md`](docs/rea.md) for
how it is installed and used.

## Structure

```
index.html   app shell
app.js       all app logic (state, rules, views)
data.js      default teams, sets and placeholder players
styles.css   styles, light/dark, projector screen
docs/        REA notes and reference-site research
```
