// Kept tab groups: a saved copy of a Chrome tab group that outlives its tabs.
// Loaded by newtab.html and also run as the background service worker, so changes
// are recorded while no new tab page is open.
//
// Saved copy (storage.local):   [{ id, title, color, tabs: [{ id, url, title, off }] }]
// Live links (storage.session): { savedId: { groupId, tabs: { tabId: savedTabId } } }
//
// Closing or ungrouping tabs never removes them from the saved copy. Only the toggles do.
var SavedGroups = (function() {
	var GROUPS_KEY = 'savedTabGroups';
	var LINKS_KEY = 'savedTabGroupLinks';

	function isAvailable() {
		return !!(chrome.tabGroups && chrome.tabGroups.query && chrome.storage && chrome.storage.local &&
			chrome.storage.session && navigator.locks);
	}

	function findById(list, id) {
		return list.find(function(item) {
			return item.id === id;
		});
	}

	function tabUrl(tab) {
		var url = tab.url || tab.pendingUrl || '';
		if (!url || url === 'about:blank' || /^chrome:\/\/(newtab|new-tab-page)\b/.test(url) || url.indexOf(chrome.runtime.getURL('')) === 0)
			return '';
		return url;
	}

	// The page and the worker share this lock, so they can't overwrite each other's changes.
	function withState(change) {
		return navigator.locks.request('saved-tab-groups', async function() {
			var stored = await chrome.storage.local.get(GROUPS_KEY);
			var session = await chrome.storage.session.get(LINKS_KEY);
			var state = { groups: stored[GROUPS_KEY] || [], links: session[LINKS_KEY] || {} };
			var groupsBefore = JSON.stringify(state.groups);
			var linksBefore = JSON.stringify(state.links);
			try {
				await change(state);
			} finally {
				if (JSON.stringify(state.groups) !== groupsBefore)
					await chrome.storage.local.set({ [GROUPS_KEY]: state.groups });
				if (JSON.stringify(state.links) !== linksBefore)
					await chrome.storage.session.set({ [LINKS_KEY]: state.links });
			}
			return state;
		});
	}

	async function getLiveGroups() {
		var groups = await chrome.tabGroups.query({});
		var tabs = await chrome.tabs.query({});
		return groups.map(function(group) {
			return {
				group: group,
				tabs: tabs.filter(function(tab) {
					return tab.groupId === group.id && !tab.incognito;
				})
			};
		}).filter(function(live) {
			return live.tabs.length;
		});
	}

	function mergeLiveGroup(saved, link, live) {
		saved.title = live.group.title || '';
		saved.color = live.group.color;

		var linked = {};
		var used = {};
		var record = function(tab, item) {
			linked[tab.id] = item.id;
			used[item.id] = true;
			var url = tabUrl(tab);
			if (!url)
				return;
			if (item.url !== url) {
				item.url = url;
				item.title = tab.title || url;
			} else if (tab.title && tab.status === 'complete') {
				item.title = tab.title;
			}
		};

		// Tabs already linked keep their saved entry, even after navigating.
		var unlinked = live.tabs.filter(function(tab) {
			var item = findById(saved.tabs, link.tabs[tab.id]);
			if (item)
				record(tab, item);
			return !item;
		});
		// Others (new, reopened, discarded or restored tabs) reuse a free entry with the same URL.
		unlinked.forEach(function(tab) {
			var url = tabUrl(tab);
			if (!url)
				return;
			var item = saved.tabs.find(function(candidate) {
				return candidate.url === url && !used[candidate.id];
			});
			if (!item) {
				item = { id: crypto.randomUUID(), url: url, title: tab.title || url, off: false };
				saved.tabs.push(item);
			}
			record(tab, item);
		});
		link.tabs = linked;

		// Drop closed entries for pages that are open in the group.
		saved.tabs = saved.tabs.filter(function(item) {
			return used[item.id] || !saved.tabs.some(function(other) {
				return used[other.id] && other.url === item.url;
			});
		});
	}

	async function syncState(state) {
		if (!state.groups.length)
			return;
		var live = await getLiveGroups();
		var taken = {};
		state.groups.forEach(function(saved) {
			var link = state.links[saved.id];
			if (!link)
				return;
			if (live.some(function(item) { return item.group.id === link.groupId; }))
				taken[link.groupId] = true;
			else
				delete state.links[saved.id];
		});
		state.groups.forEach(function(saved) {
			// Group ids change when Chrome restarts: match on name plus a shared page.
			if (!state.links[saved.id]) {
				var match = live.find(function(item) {
					return !taken[item.group.id] && (item.group.title || '') === saved.title && item.tabs.some(function(tab) {
						return saved.tabs.some(function(savedTab) {
							return savedTab.url === tabUrl(tab);
						});
					});
				});
				if (!match)
					return;
				taken[match.group.id] = true;
				state.links[saved.id] = { groupId: match.group.id, tabs: {} };
			}
			var link = state.links[saved.id];
			mergeLiveGroup(saved, link, live.find(function(item) {
				return item.group.id === link.groupId;
			}));
		});
	}

	function sync() {
		return withState(syncState);
	}

	function keep(groupId) {
		return withState(async function(state) {
			await syncState(state);
			for (var id in state.links) {
				if (state.links[id].groupId === groupId)
					return;
			}
			var saved = { id: crypto.randomUUID(), title: '', color: 'grey', tabs: [] };
			state.groups.push(saved);
			state.links[saved.id] = { groupId: groupId, tabs: {} };
			await syncState(state);
			if (!state.links[saved.id]) {
				state.groups.pop();
				throw new Error('This tab group is no longer open.');
			}
		});
	}

	function forget(savedId) {
		return withState(function(state) {
			state.groups = state.groups.filter(function(saved) {
				return saved.id !== savedId;
			});
			delete state.links[savedId];
		});
	}

	// Open tabs stay listed as "off" so they aren't picked up again. Closed ones are removed.
	function setTabsKept(savedId, itemIds, kept) {
		return withState(function(state) {
			var saved = findById(state.groups, savedId);
			if (!saved)
				return;
			var openIds = getOpenItemIds(state, savedId);
			saved.tabs = saved.tabs.filter(function(item) {
				if (itemIds.indexOf(item.id) === -1)
					return true;
				item.off = !kept;
				return kept || openIds.indexOf(item.id) > -1;
			});
		});
	}

	function getOpenItemIds(state, savedId) {
		var link = state.links[savedId];
		return link ? Object.values(link.tabs) : [];
	}

	function getClosedItems(state, saved) {
		var openIds = getOpenItemIds(state, saved.id);
		return saved.tabs.filter(function(item) {
			return !item.off && openIds.indexOf(item.id) === -1;
		});
	}

	// Opens the closed tabs of a kept group (or just one of them) in its live group, or a new one.
	function open(savedId, itemId) {
		return withState(async function(state) {
			await syncState(state);
			var saved = findById(state.groups, savedId);
			if (!saved)
				return;
			var items = getClosedItems(state, saved).filter(function(item) {
				return !itemId || item.id === itemId;
			});
			var opened = [];
			var failed = [];
			for (var i = 0; i < items.length; i++) {
				try {
					var tab = await chrome.tabs.create({ url: items[i].url, active: false });
					opened.push({ tab: tab, item: items[i] });
				} catch (e) {
					failed.push(items[i].url);
				}
			}
			if (opened.length) {
				var tabIds = opened.map(function(entry) {
					return entry.tab.id;
				});
				var link = state.links[savedId];
				if (link) {
					await chrome.tabs.group({ groupId: link.groupId, tabIds: tabIds });
				} else {
					var groupId = await chrome.tabs.group({ tabIds: tabIds, createProperties: { windowId: opened[0].tab.windowId } });
					link = state.links[savedId] = { groupId: groupId, tabs: {} };
					await chrome.tabGroups.update(groupId, { title: saved.title, color: saved.color });
				}
				opened.forEach(function(entry) {
					link.tabs[entry.tab.id] = entry.item.id;
				});
				if (itemId) {
					var target = await chrome.tabs.update(tabIds[0], { active: true });
					await chrome.windows.update(target.windowId, { focused: true });
				}
			}
			if (failed.length)
				throw new Error('Chrome could not open:\n' + failed.join('\n'));
		});
	}

	return {
		isAvailable: isAvailable,
		sync: sync,
		keep: keep,
		forget: forget,
		setTabsKept: setTabsKept,
		getClosedItems: getClosedItems,
		open: open
	};
})();

if (typeof window === 'undefined') {
	(function() {
		var timer = null;
		var scheduleSync = function() {
			if (timer)
				return;
			timer = setTimeout(function() {
				timer = null;
				if (SavedGroups.isAvailable())
					SavedGroups.sync().catch(console.error);
			}, 300);
		};
		var listenToGroups = function() {
			if (chrome.tabGroups && !chrome.tabGroups.onUpdated.hasListener(scheduleSync))
				chrome.tabGroups.onUpdated.addListener(scheduleSync);
		};
		chrome.tabs.onUpdated.addListener(scheduleSync);
		chrome.tabs.onReplaced.addListener(scheduleSync);
		chrome.permissions.onAdded.addListener(listenToGroups);
		listenToGroups();
	})();
}
