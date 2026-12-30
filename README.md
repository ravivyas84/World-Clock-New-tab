World Clock New tab
===================

A focused Chrome new tab extension built around three things:

This project was initially inspired by Humble New Tab.

- world clock cards for quick timezone comparison
- pinned links that sync across Chrome
- pinned and most visited sites as tiles, plus an optional open tabs table

![](media/shot.1.png)

### Current Feature Set

- Large world clock cards with day/night styling
- Up to four configurable timezones with dropdown pickers
- Pinned shortcuts with manual add/remove, shown as tiles
- Most visited links (tiles) filtered to exclude pinned items
- Optional Open tabs table (Settings > Content): sortable columns (last used by default), filters for text, domain, duplicates/pinned and last used, duplicates merged with a "×N" badge, grouping by domain or Chrome tab group, checkboxes for batch close / add to group / remove from group, tab group management (rename, color, collapse, ungroup, close), Discard (unload) per tab or for a selection, "Refresh titles" for discarded tabs after a restart, and a "Close duplicate tabs" action
- Keep toggle for tab groups: a kept group and its tabs stay listed after you close them and can be reopened; toggle single tabs off to leave them out
- Bookmark star on every link: filled if it is already bookmarked, otherwise click it to add the link to Other bookmarks
- Keyboard control of the Open tabs table: Up/Down to move, Space to select or deselect, Enter to switch to the tab, Shift+Enter to open its link in a new tab
- Chrome sync storage for pinned links
- Customizable typography, colors, spacing, and background image

### Load Locally

1. Open `chrome://extensions`
2. Enable Developer mode
3. Click `Load unpacked`
4. Select this repository
5. Open a new tab

### Notes

- The search bar (`/`, enable it in Settings) filters the tiles and the open tabs table together, and shows matching Chrome bookmarks as tiles at the top.
- The Open tabs card is off by default and needs Chrome 121 or newer. It is built when the page is shown and does not update live.
- Tab group names and colors use the optional `tabGroups` permission, requested only when you click "Enable tab groups" on the card.
- Kept tab groups are saved on this device only. Closing, ungrouping or moving a tab does not remove it from a kept group; its toggle does. If a kept tab navigates, the saved link follows it. Group toggles are on the headings shown with "Group by tab group".
- Pinned links sync through `chrome.storage.sync` when Chrome sync is enabled.
- Settings continue to use local browser storage.

### License

This project is licensed under the **MIT License**, see [LICENSE_MIT.txt](LICENSE_MIT.txt) for details.
