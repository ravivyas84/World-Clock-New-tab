# World Clock New tab - Repository Documentation

> **Version:** 1.32.0 | **License:** MIT

## Overview

World Clock New tab replaces the default Chrome new tab page with a compact productivity surface:

- world clock cards across the top
- a pinned links column
- a most visited column

The codebase is still a no-build, single-page extension built with vanilla HTML, CSS, and JavaScript.

## Tech Stack

| Layer | Technology |
|---|---|
| Markup | HTML5 |
| Styling | CSS3 + runtime-generated CSS |
| Logic | Vanilla JavaScript |
| Extension | Chrome Manifest V3 |
| Storage | `localStorage` + `chrome.storage.sync` |

## Project Structure

```
HumbleNewTabPage/
├── manifest.json
├── newtab.html
├── newtab.css
├── newtab.js
├── saved-groups.js
├── README.md
├── REPOSITORY.md
├── PLAN.md
├── privacy.md
├── LICENSE_MIT.txt
├── icons/
└── media/
```

## Current Product Model

### Main UI

- `#timezones` renders the world clock cards
- `#main` renders full-width cards stacked vertically (Pinned and Most Visited as tile grids):
  - `Pinned`
  - `Most Visited`
  - `Open tabs` (optional, off by default)
- `#search_bar` is the optional global page filter
- `#options` contains the inline settings UI

### Storage Model

| Store | Purpose |
|---|---|
| `localStorage` | appearance/settings, background image data, favicon cache |
| `chrome.storage.local` | kept tab groups |
| `chrome.storage.session` | ids of tabs whose titles are known to be fresh; links between kept groups and live tab/group ids (cleared when Chrome restarts) |
| `chrome.storage.sync` | pinned links |

Pinned links are migrated from the old local key on first load so existing users keep their shortcuts.

## Key Runtime Responsibilities

### `manifest.json`

- declares the extension name and description
- overrides Chrome's new tab page
- requests `bookmarks`, `storage`, `topSites`, `tabs`, `favicon`, and `fontSettings`
- declares `tabGroups` as an optional permission, requested from the Open tabs card

### `newtab.html`

- defines the new tab shell
- contains the options panel and timezone configuration fields

### `newtab.css`

- provides the core visual system
- styles the three-column card layout
- styles the world clock card treatment
- styles the tile grids and the open tabs table

### `newtab.js`

- loads settings and sync state
- renders pinned links, most visited links, open tabs, and timezone cards
- manages timezone picker behavior and auto-filled labels
- persists pinned links to sync storage
- reacts to sync changes

### `saved-groups.js`

- stores kept tab groups; loaded by the page and also run as the background service worker
- `SavedGroups.sync()` merges live groups into the saved copies; after a restart it matches groups by name plus a shared URL
- `SavedGroups.open()` reopens the closed tabs of a kept group

## Important Functions

| Function | Purpose |
|---|---|
| `renderBookmarkResults()` | Shows `chrome.bookmarks.search()` matches for the `/` search as a tile card |
| `buildBookmarkStar()` | Star on tiles and tab rows: shows whether the URL is bookmarked, or bookmarks it |
| `renderMain()` | Builds the Pinned, Most Visited and optional Open tabs cards |
| `renderPinnedCard()` | Renders pinned shortcuts |
| `renderTopCard()` | Renders filtered top sites |
| `getOpenTabs()` | Queries `chrome.tabs`, merges duplicate URLs, sorts by `lastAccessed` |
| `renderTabsCard()` | Renders the optional Open tabs card: header actions and filter bar |
| `sortTabEntries()` | Sorts entries by the saved `tabs_sort` column and direction |
| `renderTabsTable()` | Applies `tabsFilter` and renders the tabs table, flat or grouped by domain |
| `addTabsToGroup()` | Adds tab ids to a new (named) or existing Chrome tab group |
| `getTabSections()` | Splits rows into domain or tab group sections |
| `refreshTabTitles()` | Reloads discarded / not-loaded tabs in the background (4 at a time), waits for them to load, then discards them again |
| `discardTabs()` | Discards tabs one by one; returns their new ids (discarding changes a tab's id) |
| `closeTabs()` | Closes tab ids (per entry, per domain, selection, duplicates) and refreshes the card |
| `updateTabSelection()` | Syncs row/heading/header checkboxes and shows the batch actions |
| `handleTabRowKey()` | Keyboard control of the tab rows |
| `refreshTabsCard()` | Rebuilds the Open tabs card (on render, page shown, after closing duplicates) |
| `renderTimezones()` | Builds the world clock card row |
| `tzUpdateAll()` | Updates all visible timezone cards |
| `loadSyncedState()` | Loads pinned links from sync storage |
| `persistSyncedState()` | Saves pinned links to sync storage |
| `setConfig()` | Updates local settings and re-renders dependent UI |

## Manual Testing

There is no automated test suite. Validate changes by:

1. Loading the unpacked extension in Chrome.
2. Opening a new tab and checking the three-column layout.
3. Verifying pinned add/remove behavior.
4. Verifying pinned items disappear from Most Visited.
5. Using the `/` search bar to filter tiles and the tabs table, and checking bookmark matches appear.
6. Enabling Open tabs in Settings, checking order, duplicate badges, domain grouping, filters, switching, closing one entry, a domain, a selection, and duplicates.
7. Editing timezone settings and confirming the top cards update.
8. Confirming sync-backed pinned links survive reloads.
9. Keeping a tab group, toggling one of its tabs off, closing the group, restarting Chrome, and reopening it.
10. Checking the bookmark star on tiles and tab rows, bookmarking a link, and removing that bookmark in Chrome.
11. Moving through the tab rows with Up/Down, then Space, Enter and Shift+Enter.

## Constraints

- No bundler or framework
- No external backend
- Minimal dependencies and direct browser API usage
- All behavior should remain understandable from `newtab.js` and `saved-groups.js`
