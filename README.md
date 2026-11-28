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
- Up to ten configurable timezones (current or smaller card size) with dropdown pickers
- Pinned shortcuts with manual add/remove
- Pinned links can switch between a list and an icon grid (up to 30 icons)
- Most visited links filtered to exclude pinned items
- Bookmark search column for fast lookup without showing the full tree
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
- Pinned links sync through `chrome.storage.sync` when Chrome sync is enabled.
- Settings continue to use local browser storage.

### License

This project is licensed under the **MIT License**, see [LICENSE_MIT.txt](LICENSE_MIT.txt) for details.
