World Clock New tab
===================

A focused Chrome new tab extension built around three things:

This project was initially inspired by Humble New Tab.

- world clock cards for quick timezone comparison
- pinned links that sync across Chrome
- most visited sites plus bookmark search for quick launch

![](media/shot.1.png)

### Current Feature Set

- Large world clock cards with day/night styling
- Up to four configurable timezones with dropdown pickers
- Pinned shortcuts with manual add/remove
- Most visited links filtered to exclude pinned items
- Bookmark search column for fast lookup without showing the full tree
- Optional Open tabs table (Settings > Content): sortable columns (last used by default), filters for text, domain, duplicates/pinned and last used, duplicates merged with a "×N" badge, grouping by domain or Chrome tab group, checkboxes for batch close / add to group / remove from group, tab group management (rename, color, collapse, ungroup, close), and a "Close duplicate tabs" action
- Chrome sync storage for pinned links
- Customizable typography, colors, spacing, and background image

### Load Locally

1. Open `chrome://extensions`
2. Enable Developer mode
3. Click `Load unpacked`
4. Select this repository
5. Open a new tab

### Notes

- Bookmarks are used only for search in the third column.
- The Open tabs card is off by default and needs Chrome 121 or newer. It is built when the page is shown and does not update live.
- Tab group names and colors use the optional `tabGroups` permission, requested only when you click "Enable tab groups" on the card.
- Pinned links sync through `chrome.storage.sync` when Chrome sync is enabled.
- Settings continue to use local browser storage.

### License

This project is licensed under the **MIT License**, see [LICENSE_MIT.txt](LICENSE_MIT.txt) for details.
