'use strict';

var PINNED_STORAGE_KEY = 'pinned.links';
var SYNC_PINNED_KEY = 'pinnedLinks';
var FAVICON_CACHE_KEY = 'favicon_cache';
var FAVICON_CACHE_MAX = 200;
var BOOKMARK_SEARCH_LIMIT = 24;

var pinnedFormVisible = false;
var searchVisible = false;
var bookmarkedUrls = null;
var bookmarkReloadTimer = null;
var settingsInitialized = false;
var tabsSelection = {};
var titleRefresh = null;
var freshTitleTabIds = {};
var tabsFilter = { text: '', domain: '', show: 'all', age: 'any', group: '' };

var TAB_SORT_KEYS = ['title', 'url', 'domain', 'group', 'used'];
var TAB_GROUP_COLORS = {
	grey: '#5f6368',
	blue: '#1a73e8',
	red: '#d93025',
	yellow: '#f9ab00',
	green: '#188038',
	pink: '#d01884',
	purple: '#a142f4',
	cyan: '#007b83',
	orange: '#fa903e'
};
var TAB_SHOW_FILTERS = [
	['all', 'All tabs'],
	['duplicates', 'Duplicates'],
	['pinned', 'Pinned'],
	['asleep', 'Discarded'],
	['awake', 'Loaded']
];
var TITLE_REFRESH_CONCURRENCY = 4;
var TITLE_REFRESH_TIMEOUT = 20000;
var TAB_AGE_FILTERS = [
	['any', 'Any time'],
	['hour', 'Used in the last hour'],
	['day', 'Used in the last day'],
	['old_day', 'Not used for 1 day'],
	['old_week', 'Not used for 1 week'],
	['old_month', 'Not used for 4 weeks']
];

var faviconCache = {};
var styles = {};
var theme = {};
var syncReady = false;
var syncedState = {
	pinnedLinks: []
};

var tzOffsetMinutes = 0;
var tzInterval = null;
var tzCards = [];

var config = {
	font: 'Sans-serif',
	font_size: 16,
	font_weight: 400,
	theme: 'Default',
	font_color: '#555555',
	background_color: '#ffffff',
	highlight_color: '#e4f4ff',
	highlight_font_color: '#000000',
	shadow_color: '#57b0ff',
	background_image_file: '',
	background_image: '',
	background_align: 'left top',
	background_repeat: 'repeat',
	background_size: 'auto',
	shadow_blur: 1,
	highlight_round: 1,
	fade: 1,
	width: 1,
	h_pos: 1,
	v_margin: 1,
	hide_options: 0,
	auto_scale: 1,
	newtab: 0,
	css: '',
	number_top: 10,
	show_timezones: 1,
	tz_home: '1',
	tz_1: 'America/New_York',
	tz_label_1: 'New York',
	tz_2: 'Europe/London',
	tz_label_2: 'London',
	tz_3: 'Asia/Kolkata',
	tz_label_3: 'Mumbai',
	tz_4: 'Asia/Tokyo',
	tz_label_4: 'Tokyo',
	show_search: 0,
	show_tabs: 0,
	tabs_group_domain: 0,
	tabs_sort: 'used:desc',
	tabs_group_by: ''
};

var themes = {
	System: {},
	Default: {},
	Classic: {
		font_color: '#000000',
		background_color: '#ffffff',
		highlight_color: '#3399ff',
		highlight_font_color: '#ffffff',
		shadow_color: '#97cbff'
	},
	Dusk: {
		font_color: '#c8b9be',
		background_color: '#56546b',
		highlight_color: '#494d5a',
		highlight_font_color: '#ffd275',
		shadow_color: '#000000'
	},
	Elegant: {
		font_color: '#888888',
		background_color: '#f6f6f6',
		highlight_color: '#ffffff',
		highlight_font_color: '#000000',
		shadow_color: '#aaaaaa'
	},
	Frosty: {
		font_color: '#3e5e82',
		background_color: '#e4eef3',
		highlight_color: '#0080c0',
		highlight_font_color: '#ffffff',
		shadow_color: '#8080ff'
	},
	Hacker: {
		font_color: '#00ff00',
		background_color: '#000000',
		highlight_color: '#00ff00',
		highlight_font_color: '#000000',
		shadow_color: '#ff0000'
	},
	Melon: {
		font_color: '#594526',
		background_color: '#f8ffe1',
		highlight_color: '#ff8000',
		highlight_font_color: '#ffff80',
		shadow_color: '#ff80c0'
	},
	Midnight: {
		font_color: '#bfdfff',
		background_color: '#101827',
		highlight_color: '#000000',
		highlight_font_color: '#80ecff',
		shadow_color: '#0080ff'
	},
	Slate: {
		font_color: '#555555',
		background_color: '#b7babf',
		highlight_color: '#aaaaaa',
		highlight_font_color: '#000000',
		shadow_color: '#2a2a2a'
	},
	Trees: {
		font_color: '#cdd088',
		background_color: '#566157',
		highlight_color: '#4d674b',
		highlight_font_color: '#ffff80',
		shadow_color: '#183010'
	},
	Valentine: {
		font_color: '#895fc2',
		background_color: '#eae1ff',
		highlight_color: '#ffb7f0',
		highlight_font_color: '#f00000',
		shadow_color: '#ffffff'
	},
	Warm: {
		font_color: '#824100',
		background_color: '#ffeedd',
		highlight_color: '#fffae8',
		highlight_font_color: '#800000',
		shadow_color: '#d98764'
	}
};

function byId(id) {
	return document.getElementById(id);
}

function escapeCssString(value) {
	return String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function scale(value, mid, max, min) {
	min = min || 0;
	return value > 1 ?
		mid + (value - 1) * (max - mid) :
		min + value * (mid - min);
}

function getConfig(key) {
	var value = localStorage.getItem('options.' + key);
	if (value != null)
		return typeof config[key] === 'number' ? Number(value) : value;
	return theme.hasOwnProperty(key) ? theme[key] : config[key];
}

function getGeneratedCss(key, value) {
	switch (key) {
		case 'font':
			return 'body, #timezones, #search_input, #main input, #main select, #main button { font-family: "' + escapeCssString(value) + '"; }';
		case 'font_size':
			return 'body { font-size: ' + Math.max(10, Number(value)) + 'px; }';
		case 'font_weight':
			return '.column-title, .link-title, .card-action, .item-action, .link-form button { font-weight: ' + value + '; }';
		case 'font_color':
			return 'body, #search_input, #options, #options_close_button, #options_nav a, .column-title, .link-title, .link-meta, .list-heading, .tab-table th, .column-meta, .empty-state, .link-form-hint { color: ' + value + '; }';
		case 'background_color':
			return 'body { background-color: ' + value + '; }';
		case 'background_image':
			return 'body { background-image: url(' + value + '); }';
		case 'background_image_file':
			return 'body { background-image: url(' + value + '); }';
		case 'background_align':
			return 'body { background-position: ' + value + '; }';
		case 'background_repeat':
			return 'body { background-repeat: ' + value + '; }';
		case 'background_size':
			return 'body { background-size: ' + value + '; }';
		case 'highlight_color':
			return '.list-link:hover, .list-link:focus-visible, .tab-table tr.link-item:hover td, .card-action:hover, .card-action:focus-visible, .item-action:hover, .item-action:focus-visible, .link-form button:hover, .link-form button:focus-visible { background-color: ' + value + '; }';
		case 'highlight_font_color':
			return '.list-link:hover, .list-link:focus-visible, .tab-table tr.link-item:hover td, .card-action:hover, .card-action:focus-visible, .item-action:hover, .item-action:focus-visible, .link-form button:hover, .link-form button:focus-visible { color: ' + value + '; }';
		case 'shadow_color':
			return '.card { border-color: ' + value + '22; } ' +
				'.list-link:hover, .list-link:focus-visible, .card-action:hover, .card-action:focus-visible, .item-action:hover, .item-action:focus-visible, .link-form button:hover, .link-form button:focus-visible { box-shadow: 0 0 ' + scale(getConfig('shadow_blur'), 7, 40) + 'px ' + value + '; } ' +
				'.link-form input:focus, #search_input:focus { border-color: ' + value + '; box-shadow: 0 0 5px ' + value + '66; }';
		case 'shadow_blur':
			return '.list-link:hover, .list-link:focus-visible, .card-action:hover, .card-action:focus-visible, .item-action:hover, .item-action:focus-visible, .link-form button:hover, .link-form button:focus-visible { box-shadow: 0 0 ' + scale(value, 7, 40) + 'px ' + getConfig('shadow_color') + '; }';
		case 'highlight_round':
			return '.card, .list-link, .card-action, .item-action, .empty-state, .link-form, .link-form input, .link-form button, .tab-filter, #search_input { border-radius: ' + scale(value, 1.1, 2, 0.35) + 'rem; }';
		case 'fade':
			return '.list-link, .card-action, .item-action, .link-form button { transition-duration: ' + scale(value, 0.2, 0.6, 0.05) + 's; }';
		case 'width':
			var w = getConfig('auto_scale') ?
				scale(value, 80, 100, 20) + '%' :
				scale(value, 1000, 1600, 680) + 'px';
			return '#main, #timezones, #search_bar { width: ' + w + '; }';
		case 'h_pos':
			var margin = 100 - scale(getConfig('width'), 80, 100, 20);
			return '#main, #timezones, #search_bar { left: ' + scale(value, 0, margin / 2, -margin / 2) + '%; }';
		case 'v_margin':
			return '#main { margin-top: ' + (getConfig('auto_scale') ?
				scale(value, 4.5, 12, 1.5) + 'rem' :
				scale(value, 80, 280, 24) + 'px') + '; }';
		case 'hide_options':
			return '#options_button { opacity: ' + (value ? '0' : '0.6') + '; pointer-events: ' + (value ? 'none' : 'auto') + '; }';
		case 'auto_scale':
			return value ? null : '#main, #timezones, #search_bar { width: 1000px; left: 0; } #main { margin-top: 80px; }';
		case 'css':
			return value;
		default:
			return null;
	}
}

function onChange(key, value) {
	if (value == null)
		value = getConfig(key);

	var css = null;
	if (value != config[key] || key === 'css' || (theme.hasOwnProperty(key) && value != null))
		css = getGeneratedCss(key, value);

	if (css) {
		var style = styles[key];
		if (!style) {
			style = document.createElement('style');
			styles[key] = style;
			document.head.appendChild(style);
		}
		style.innerText = css;
	} else if (styles[key]) {
		styles[key].parentNode.removeChild(styles[key]);
		delete styles[key];
	}

	if (key === 'width')
		onChange('h_pos');
	else if (key === 'shadow_blur')
		onChange('shadow_color');
	else if (key === 'auto_scale') {
		onChange('width');
		onChange('v_margin');
		onChange('h_pos');
	}

	if (!settingsInitialized)
		return;

	var input = byId('options_' + key);
	if (input && input.reset) {
		var isDefault = value == (theme.hasOwnProperty(key) ? theme[key] : config[key]);
		input.reset.style.visibility = isDefault ? 'hidden' : null;
		if (input.swatch)
			input.swatch.value = value;
	}
}

function setConfig(key, value) {
	if (value != null)
		localStorage.setItem('options.' + key, typeof config[key] === 'number' ? Number(value) : value);
	else {
		localStorage.removeItem('options.' + key);
		value = theme.hasOwnProperty(key) ? theme[key] : config[key];
	}

	if (key === 'theme') {
		theme = value === 'System' ? getSystemTheme() : (themes[value] || {});
		for (var configKey in config) {
			if (configKey !== 'theme') {
				onChange(configKey);
				showConfig(configKey);
			}
		}
		renderTimezones();
		renderMain();
	} else if (key === 'show_timezones' || key.substring(0, 3) === 'tz_') {
		renderTimezones();
	} else if (key === 'show_search' && !value) {
		showSearch(false);
	}

	if (key === 'number_top' || key === 'show_tabs')
		renderMain();

	onChange(key, value);
	return value;
}

function loadSettings() {
	var themeName = getConfig('theme');
	theme = themeName === 'System' ? getSystemTheme() : (themes[themeName] || {});
	for (var key in config) {
		if (key === 'background_image_file') {
			setTimeout(function() {
				onChange('background_image_file');
			}, 0);
		} else {
			onChange(key);
		}
	}
}

function showConfig(key) {
	var input = byId('options_' + key);
	if (!input || input.type === 'file')
		return;
	input[input.type === 'checkbox' ? 'checked' : 'value'] = getConfig(key);
}

function initConfig(key) {
	var input = byId('options_' + key);
	if (!input)
		return;

	if (input.type === 'color') {
		input.type = 'text';
		input.className = 'color';
		var swatch = document.createElement('input');
		swatch.type = 'color';
		swatch.value = input.value;
		swatch.oninput = function(event) {
			input.value = this.value;
			return input.onchange(event);
		};
		input.swatch = swatch;
		input.parentNode.appendChild(swatch);
	}

	input.onchange = function(event) {
		if (input.type === 'file') {
			if (event.target.files.length === 1) {
				var file = event.target.files[0];
				if (file.size > 2097152) {
					input.value = null;
					alert('Image must be less than 2 MB.');
					return false;
				}
				var reader = new FileReader();
				reader.onload = function(f) {
					if (f.target.result)
						setConfig(key, f.target.result);
				};
				reader.readAsDataURL(file);
			}
		} else {
			setConfig(key, input.type === 'checkbox' ? Number(input.checked) : input.value);
		}
	};

	var reset = document.createElement('a');
	reset.className = 'revert';
	reset.title = 'Reset to default';
	reset.tabIndex = 0;
	reset.onclick = function() {
		setConfig(key, null);
		showConfig(key);
		return false;
	};

	input.reset = reset;
	input.parentNode.appendChild(reset);
	showConfig(key);
}

function populateThemes() {
	var select = byId('options_theme');
	if (!select || select.childNodes.length > 0)
		return;

	for (var name in themes) {
		var option = document.createElement('option');
		option.value = name;
		option.innerText = name === 'System' ? 'System (auto)' : name;
		if (name === getConfig('theme'))
			option.selected = true;
		select.appendChild(option);
	}
}

function populateFonts() {
	if (!chrome.fontSettings)
		return;

	var input = byId('options_font');
	var select = document.createElement('select');
	input.parentNode.replaceChild(select, input);
	select.id = input.id;

	chrome.fontSettings.getFontList(function(fonts) {
		if (select.childNodes.length > 0)
			return;

		fonts.unshift({ fontId: 'Sans-serif' });
		for (var i = 0; i < fonts.length; i++) {
			var font = fonts[i].fontId;
			var option = document.createElement('option');
			option.innerText = font;
			option.value = font;
			if (font === getConfig('font'))
				option.selected = true;
			select.appendChild(option);
		}
	});
}

var TZ_COMMON = [
	'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles',
	'America/Anchorage', 'Pacific/Honolulu', 'America/Toronto', 'America/Vancouver',
	'America/Mexico_City', 'America/Bogota', 'America/Lima', 'America/Sao_Paulo',
	'America/Argentina/Buenos_Aires', 'America/Santiago',
	'Europe/London', 'Europe/Dublin', 'Europe/Paris', 'Europe/Berlin',
	'Europe/Madrid', 'Europe/Rome', 'Europe/Amsterdam', 'Europe/Brussels',
	'Europe/Zurich', 'Europe/Vienna', 'Europe/Stockholm', 'Europe/Oslo',
	'Europe/Copenhagen', 'Europe/Helsinki', 'Europe/Warsaw', 'Europe/Prague',
	'Europe/Budapest', 'Europe/Bucharest', 'Europe/Athens', 'Europe/Istanbul',
	'Europe/Moscow', 'Europe/Kiev',
	'Asia/Dubai', 'Asia/Riyadh', 'Asia/Tehran', 'Asia/Karachi',
	'Asia/Kolkata', 'Asia/Colombo', 'Asia/Dhaka', 'Asia/Bangkok',
	'Asia/Jakarta', 'Asia/Singapore', 'Asia/Kuala_Lumpur',
	'Asia/Hong_Kong', 'Asia/Shanghai', 'Asia/Taipei', 'Asia/Seoul',
	'Asia/Tokyo', 'Asia/Manila',
	'Australia/Perth', 'Australia/Adelaide', 'Australia/Sydney',
	'Australia/Melbourne', 'Australia/Brisbane',
	'Pacific/Auckland', 'Pacific/Fiji',
	'Africa/Cairo', 'Africa/Lagos', 'Africa/Nairobi',
	'Africa/Johannesburg', 'Africa/Casablanca',
	'UTC'
];

function tzCityName(tz) {
	var parts = tz.split('/');
	var city = parts[parts.length - 1];
	return city.replace(/_/g, ' ');
}

function populateTimezoneSelects() {
	var allTz;
	try {
		allTz = Intl.supportedValuesOf('timeZone');
	} catch (e) {
		allTz = TZ_COMMON.slice();
	}

	var regions = {};
	for (var i = 0; i < allTz.length; i++) {
		var tz = allTz[i];
		var slash = tz.indexOf('/');
		var region = slash > -1 ? tz.substring(0, slash) : 'Other';
		if (!regions[region])
			regions[region] = [];
		regions[region].push(tz);
	}

	var regionOrder = ['America', 'Europe', 'Asia', 'Africa', 'Australia', 'Pacific', 'Atlantic', 'Indian', 'Antarctica', 'Arctic', 'Other'];

	for (var n = 1; n <= 4; n++) {
		var select = byId('options_tz_' + n);
		if (!select || select.tagName !== 'SELECT')
			continue;

		select.innerHTML = '';

		var empty = document.createElement('option');
		empty.value = '';
		empty.textContent = '\u2014 Select timezone \u2014';
		select.appendChild(empty);

		var commonGroup = document.createElement('optgroup');
		commonGroup.label = 'Common';
		for (var c = 0; c < TZ_COMMON.length; c++) {
			var commonTz = TZ_COMMON[c];
			var commonOpt = document.createElement('option');
			commonOpt.value = commonTz;
			commonOpt.textContent = tzCityName(commonTz) + '  (' + commonTz + ')';
			commonGroup.appendChild(commonOpt);
		}
		select.appendChild(commonGroup);

		for (var r = 0; r < regionOrder.length; r++) {
			var regionName = regionOrder[r];
			if (!regions[regionName])
				continue;

			var group = document.createElement('optgroup');
			group.label = 'All \u2014 ' + regionName;
			for (var j = 0; j < regions[regionName].length; j++) {
				var tzValue = regions[regionName][j];
				var option = document.createElement('option');
				option.value = tzValue;
				option.textContent = tzCityName(tzValue) + '  (' + tzValue + ')';
				group.appendChild(option);
			}
			select.appendChild(group);
		}
	}
}

function bindTimezoneAutoLabel() {
	for (var n = 1; n <= 4; n++) {
		(function(idx) {
			var select = byId('options_tz_' + idx);
			var labelInput = byId('options_tz_label_' + idx);
			if (!select || !labelInput)
				return;

			select.addEventListener('change', function() {
				var current = labelInput.value.trim();
				var wasAuto = !current || labelInput.getAttribute('data-auto') === '1';
				if (wasAuto && select.value) {
					var city = tzCityName(select.value);
					labelInput.value = city;
					labelInput.setAttribute('data-auto', '1');
					setConfig('tz_label_' + idx, city);
				}
			});

			labelInput.addEventListener('input', function() {
				labelInput.setAttribute('data-auto', '0');
			});
		})(n);
	}
}

function initSettings() {
	settingsInitialized = true;

	byId('options_close_button').onclick = function() {
		showOptions(false);
		return false;
	};

	var options = byId('options');
	var nav = byId('options_nav');
	var index = 0;
	for (var i = 0; i < nav.children.length; i++) {
		nav.children[i].firstChild.onclick = function() {
			nav.children[index].firstChild.classList.remove('current');
			options.getElementsByClassName('section')[index].classList.remove('current');
			index = Array.prototype.indexOf.call(nav.children, this.parentNode);
			nav.children[index].firstChild.classList.add('current');
			options.getElementsByClassName('section')[index].classList.add('current');

			if (index === nav.children.length - 1) {
				var allCss = byId('all_css');
				allCss.value = '';
				for (var key in config) {
					var css = getGeneratedCss(key, getConfig(key));
					if (css && css.length < 1000 && key !== 'css')
						allCss.value += css + '\n';
				}
			}

			if (index === nav.children.length - 2) {
				var exportsEl = byId('options_export');
				var importsEl = byId('options_import');
				var replacer = function(key, value) {
					if (key === 'options.background_image_file' || key === FAVICON_CACHE_KEY)
						return undefined;
					return value;
				};
				exportsEl.value = JSON.stringify(localStorage, replacer);
				importsEl.value = '';
				importsEl.placeholder = 'Paste exported settings here';
				importsEl.onchange = function() {
					try {
						var imported = JSON.parse(importsEl.value);
						for (var storageKey in imported)
							localStorage.setItem(storageKey, imported[storageKey]);
						importsEl.value = '';
						importsEl.placeholder = 'Import successful!';
						exportsEl.value = JSON.stringify(localStorage, replacer);
						loadSettings();
						renderTimezones();
						renderMain();
					} catch (e) {
						importsEl.value = '';
						importsEl.placeholder = 'Import error! Please check if your settings are valid JSON.';
					}
				};
			}
			return false;
		};
	}

	populateThemes();
	populateFonts();
	populateTimezoneSelects();

	for (var configKey in config)
		initConfig(configKey);

	bindTimezoneAutoLabel();

	loadSettings();
}

function showOptions(show) {
	byId('options').style.display = show ? 'block' : 'none';
	if (show) {
		if (!settingsInitialized)
			initSettings();
		for (var key in config)
			showConfig(key);
	}
}

function canUseSyncStorage() {
	return !!(chrome.storage && chrome.storage.sync);
}

function sanitizePinnedLinks(entries) {
	if (!Array.isArray(entries))
		return [];

	var seen = {};
	var normalized = [];
	for (var i = 0; i < entries.length; i++) {
		var link = sanitizePinnedLink(entries[i]);
		if (link && !seen[link.url]) {
			seen[link.url] = true;
			normalized.push(link);
		}
	}
	return normalized;
}

function loadPinnedLinksFromLocalStorage() {
	var links = [];
	try {
		var raw = localStorage.getItem(PINNED_STORAGE_KEY);
		if (raw)
			links = JSON.parse(raw);
	} catch (e) {
		links = [];
	}
	return sanitizePinnedLinks(links);
}

function persistSyncedState(callback) {
	localStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify(syncedState.pinnedLinks));

	if (!canUseSyncStorage()) {
		if (callback)
			callback();
		return;
	}

	var payload = {};
	payload[SYNC_PINNED_KEY] = syncedState.pinnedLinks;
	chrome.storage.sync.set(payload, function() {
		if (callback)
			callback();
	});
}

function loadSyncedState(callback) {
	syncedState.pinnedLinks = loadPinnedLinksFromLocalStorage();

	if (!canUseSyncStorage()) {
		syncReady = true;
		if (callback)
			callback();
		return;
	}

	var defaults = {};
	defaults[SYNC_PINNED_KEY] = null;

	chrome.storage.sync.get(defaults, function(result) {
		var syncedPinnedLinks = sanitizePinnedLinks(result[SYNC_PINNED_KEY]);

		if (syncedPinnedLinks.length) {
			syncedState.pinnedLinks = syncedPinnedLinks;
			localStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify(syncedPinnedLinks));
		} else if (syncedState.pinnedLinks.length) {
			persistSyncedState();
		}

		syncReady = true;
		if (callback)
			callback();
	});
}

function initSyncListeners() {
	if (!(chrome.storage && chrome.storage.onChanged))
		return;

	chrome.storage.onChanged.addListener(function(changes, areaName) {
		if (areaName !== 'sync')
			return;

		var shouldRender = false;
		if (changes[SYNC_PINNED_KEY]) {
			syncedState.pinnedLinks = sanitizePinnedLinks(changes[SYNC_PINNED_KEY].newValue);
			shouldRender = true;
		}
		if (shouldRender && syncReady)
			renderMain();
	});
}

function normalizeUrl(value) {
	value = (value || '').trim();
	if (!value)
		return null;
	if (!/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(value))
		value = 'https://' + value;
	try {
		return new URL(value).href;
	} catch (e) {
		return null;
	}
}

function titleFromUrl(url) {
	try {
		var parsed = new URL(url);
		return parsed.hostname.replace(/^www\./, '') || url;
	} catch (e) {
		return url;
	}
}

function subtitleFromUrl(url) {
	try {
		var parsed = new URL(url);
		var host = parsed.hostname.replace(/^www\./, '');
		var path = parsed.pathname === '/' ? '' : parsed.pathname;
		return host + path;
	} catch (e) {
		return url;
	}
}

function sanitizePinnedLink(entry) {
	if (!entry)
		return null;
	var url = normalizeUrl(entry.url);
	if (!url)
		return null;
	var title = (entry.title || '').trim();
	return {
		title: title || titleFromUrl(url),
		url: url
	};
}

function loadPinnedLinks() {
	return syncedState.pinnedLinks.slice(0);
}

function savePinnedLinks(links) {
	syncedState.pinnedLinks = sanitizePinnedLinks(links);
	persistSyncedState();
}

function addPinnedLink(title, url) {
	var normalized = normalizeUrl(url);
	if (!normalized) {
		alert('Please enter a valid URL.');
		return false;
	}

	var links = loadPinnedLinks();
	for (var i = 0; i < links.length; i++) {
		if (links[i].url === normalized) {
			alert('That link is already pinned.');
			return false;
		}
	}

	links.unshift({
		title: (title || '').trim() || titleFromUrl(normalized),
		url: normalized
	});
	savePinnedLinks(links);
	pinnedFormVisible = false;
	renderMain();
	return true;
}

function removePinnedLink(url) {
	var links = loadPinnedLinks().filter(function(link) {
		return link.url !== url;
	});
	savePinnedLinks(links);
	renderMain();
}

function getPinnedUrlLookup() {
	var links = loadPinnedLinks();
	var lookup = {};
	for (var i = 0; i < links.length; i++)
		lookup[links[i].url] = true;
	return lookup;
}

function openLink(url, mode) {
	if (!url)
		return;

	chrome.tabs.getCurrent(function(tab) {
		if (mode)
			chrome.tabs.create({ url: url, active: mode === 1, openerTabId: tab && tab.id });
		else if (tab)
			chrome.tabs.update(tab.id, { url: url });
		else
			chrome.tabs.create({ url: url, active: true });
	});
}

function handleLinkClick(event, url, forceMode) {
	var mode = forceMode == null ? getConfig('newtab') : forceMode;
	if (mode === 0 && event && (event.ctrlKey || event.metaKey || event.button === 1))
		mode = 2;
	openLink(url, mode);
	event.preventDefault();
	return false;
}

function getIcon(url, skipCache) {
	var icon = document.createElement('img');
	icon.className = 'link-icon';
	icon.alt = '';

	if (faviconCache[url]) {
		icon.src = faviconCache[url];
		return icon;
	}

	icon.src = '/_favicon/?pageUrl=' + encodeURIComponent(url) + '&size=16';
	icon.srcset = '/_favicon/?pageUrl=' + encodeURIComponent(url) + '&size=32 2x';
	if (skipCache)
		return icon;
	icon.addEventListener('load', function() {
		try {
			var canvas = document.createElement('canvas');
			canvas.width = 16;
			canvas.height = 16;
			var ctx = canvas.getContext('2d');
			ctx.drawImage(icon, 0, 0, 16, 16);
			cacheFavicon(url, canvas.toDataURL('image/png'));
		} catch (e) {}
	}, { once: true });
	return icon;
}

function buildEmptyState(message) {
	var empty = document.createElement('div');
	empty.className = 'empty-state';
	empty.textContent = message;
	return empty;
}

function buildCard(title, meta, action) {
	var card = document.createElement('section');
	card.className = 'card';

	var header = document.createElement('div');
	header.className = 'card-header';

	var heading = document.createElement('div');
	heading.className = 'card-heading';

	var titleEl = document.createElement('h2');
	titleEl.className = 'column-title';
	titleEl.textContent = title;
	heading.appendChild(titleEl);

	var metaEl = document.createElement('div');
	metaEl.className = 'column-meta';
	metaEl.textContent = meta;
	heading.appendChild(metaEl);

	header.appendChild(heading);
	if (action)
		header.appendChild(action);

	card.appendChild(header);
	return card;
}

function normalizeUrl(url) {
	try {
		return new URL(url).href;
	} catch (e) {
		return url;
	}
}

function updateBookmarkStar(star) {
	var url = star.getAttribute('data-url');
	var bookmarked = !!bookmarkedUrls && bookmarkedUrls.has(url);
	star.hidden = !bookmarkedUrls;
	star.classList.toggle('bookmarked', bookmarked);
	star.textContent = bookmarked ? '\u2605' : '\u2606';
	star.title = bookmarked ? 'Already in your bookmarks' : 'Bookmark this link (saved to Other bookmarks)';
	star.setAttribute('aria-label', star.title);
	star.setAttribute('aria-disabled', String(bookmarked));
}

function buildBookmarkStar(title, url) {
	var star = document.createElement('button');
	star.type = 'button';
	star.className = 'bookmark-star';
	star.setAttribute('data-url', normalizeUrl(url));
	star.onclick = function(event) {
		event.preventDefault();
		event.stopPropagation();
		if (!bookmarkedUrls || bookmarkedUrls.has(star.getAttribute('data-url')))
			return;
		chrome.bookmarks.create({ title: title || titleFromUrl(url), url: url }, function() {
			var error = chrome.runtime.lastError;
			if (error)
				alert(error.message);
			loadBookmarkedUrls();
		});
	};
	updateBookmarkStar(star);
	return star;
}

function loadBookmarkedUrls() {
	if (!chrome.bookmarks)
		return;
	chrome.bookmarks.getTree(function(tree) {
		if (chrome.runtime.lastError)
			return;
		bookmarkedUrls = new Set();
		var visit = function(node) {
			if (node.url)
				bookmarkedUrls.add(normalizeUrl(node.url));
			(node.children || []).forEach(visit);
		};
		tree.forEach(visit);
		document.querySelectorAll('.bookmark-star').forEach(updateBookmarkStar);
	});
}

// Stars stay current when bookmarks change elsewhere, such as Ctrl+D or another window.
function watchBookmarks() {
	if (!chrome.bookmarks)
		return;
	var reload = function() {
		clearTimeout(bookmarkReloadTimer);
		bookmarkReloadTimer = setTimeout(loadBookmarkedUrls, 200);
	};
	chrome.bookmarks.onCreated.addListener(reload);
	chrome.bookmarks.onRemoved.addListener(reload);
	chrome.bookmarks.onChanged.addListener(reload);
	loadBookmarkedUrls();
}

function buildLinkItem(link, type) {
	var item = document.createElement('div');
	item.className = 'link-item';
	item.setAttribute('data-search', ((link.title || '') + ' ' + (link.url || '')).toLowerCase());

	var anchor = document.createElement('a');
	anchor.className = 'list-link';
	anchor.href = link.url;
	anchor.appendChild(getIcon(link.url));

	var copy = document.createElement('div');
	copy.className = 'link-copy';

	var title = document.createElement('div');
	title.className = 'link-title';
	title.textContent = link.title || titleFromUrl(link.url);
	copy.appendChild(title);

	var meta = document.createElement('div');
	meta.className = 'link-meta';
	meta.textContent = subtitleFromUrl(link.url);
	copy.appendChild(meta);

	anchor.appendChild(copy);
	anchor.onclick = function(event) {
		return handleLinkClick(event, link.url);
	};
	anchor.onauxclick = function(event) {
		if (event.button === 1)
			return handleLinkClick(event, link.url, 2);
	};

	item.appendChild(anchor);
	item.appendChild(buildBookmarkStar(link.title, link.url));

	var action = document.createElement('button');
	action.type = 'button';
	action.className = 'item-action';

	if (type === 'pinned') {
		action.textContent = 'Remove';
		action.title = 'Remove from pinned';
		action.onclick = function(event) {
			event.preventDefault();
			event.stopPropagation();
			removePinnedLink(link.url);
		};
	} else {
		action.textContent = 'Pin';
		action.title = 'Pin link';
		action.onclick = function(event) {
			event.preventDefault();
			event.stopPropagation();
			addPinnedLink(link.title, link.url);
		};
	}

	item.appendChild(action);
	return item;
}

function buildPinnedForm() {
	var form = document.createElement('form');
	form.className = 'link-form' + (pinnedFormVisible ? ' visible' : '');

	var row = document.createElement('div');
	row.className = 'link-form-row';

	var titleInput = document.createElement('input');
	titleInput.type = 'text';
	titleInput.name = 'title';
	titleInput.placeholder = 'Label';
	row.appendChild(titleInput);

	var urlInput = document.createElement('input');
	urlInput.type = 'text';
	urlInput.name = 'url';
	urlInput.placeholder = 'https://example.com';
	row.appendChild(urlInput);

	form.appendChild(row);

	var hint = document.createElement('div');
	hint.className = 'link-form-hint';
	hint.textContent = 'Add your own shortcut. If you leave the label blank, the hostname is used.';
	form.appendChild(hint);

	var actions = document.createElement('div');
	actions.className = 'link-form-actions';

	var cancel = document.createElement('button');
	cancel.type = 'button';
	cancel.textContent = 'Cancel';
	cancel.onclick = function() {
		pinnedFormVisible = false;
		renderMain();
	};
	actions.appendChild(cancel);

	var add = document.createElement('button');
	add.type = 'submit';
	add.textContent = 'Add link';
	actions.appendChild(add);

	form.appendChild(actions);

	form.onsubmit = function(event) {
		event.preventDefault();
		addPinnedLink(titleInput.value, urlInput.value);
	};

	if (pinnedFormVisible) {
		setTimeout(function() {
			titleInput.focus();
		}, 0);
	}

	return form;
}

function renderPinnedCard(links) {
	var action = document.createElement('button');
	action.type = 'button';
	action.className = 'card-action';
	action.textContent = pinnedFormVisible ? 'Close' : 'Add link';
	action.onclick = function() {
		pinnedFormVisible = !pinnedFormVisible;
		renderMain();
	};

	var card = buildCard('Pinned', 'Your hand-picked links stay here.', action);
	card.appendChild(buildPinnedForm());

	var list = document.createElement('div');
	list.className = 'list tile-grid';
	if (links.length === 0) {
		list.appendChild(buildEmptyState('Pin a site from Most Visited or add one manually here.'));
	} else {
		for (var i = 0; i < links.length; i++)
			list.appendChild(buildLinkItem(links[i], 'pinned'));
	}
	card.appendChild(list);
	return card;
}

function getTopSites(callback) {
	if (!chrome.topSites) {
		callback([]);
		return;
	}

	chrome.topSites.get(function(result) {
		var lookup = getPinnedUrlLookup();
		var filtered = [];
		for (var i = 0; i < result.length; i++) {
			var normalized = normalizeUrl(result[i].url);
			if (!normalized || lookup[normalized])
				continue;
			filtered.push({
				title: result[i].title || titleFromUrl(normalized),
				url: normalized
			});
		}
		callback(filtered.slice(0, getConfig('number_top')));
	});
}

function renderTopCard(links) {
	var meta = links.length ?
		'Fresh from Chrome, minus anything you have pinned.' :
		'Your pinned links are already filtered out.';
	var card = buildCard('Most Visited', meta);

	var list = document.createElement('div');
	list.className = 'list tile-grid';
	if (links.length === 0) {
		list.appendChild(buildEmptyState('No top sites are available yet.'));
	} else {
		for (var i = 0; i < links.length; i++)
			list.appendChild(buildLinkItem(links[i], 'top'));
	}
	card.appendChild(list);
	return card;
}

function formatRelativeTime(time) {
	if (!time)
		return '';
	var minutes = Math.floor(Math.max(0, Date.now() - time) / 60000);
	if (minutes < 1)
		return 'now';
	if (minutes < 60)
		return minutes + 'm';
	var hours = Math.floor(minutes / 60);
	if (hours < 24)
		return hours + 'h';
	var days = Math.floor(hours / 24);
	if (days < 7)
		return days + 'd';
	if (days < 365)
		return Math.floor(days / 7) + 'w';
	return Math.floor(days / 365) + 'y';
}

function tabDomain(url) {
	try {
		var parsed = new URL(url);
		return parsed.hostname.replace(/^www\./, '') || parsed.protocol.replace(/:$/, '');
	} catch (e) {
		return url;
	}
}

function hasTabGroupsApi() {
	return !!(chrome.tabGroups && chrome.tabGroups.query);
}

function getOpenTabs(callback) {
	if (!(chrome.tabs && chrome.tabs.query)) {
		callback(null, null);
		return;
	}

	chrome.tabs.getCurrent(function(current) {
		chrome.tabs.query({}, function(tabs) {
			var lookup = {};
			var entries = [];
			for (var i = 0; i < tabs.length; i++) {
				var tab = tabs[i];
				var url = tab.url || tab.pendingUrl;
				if (tab.incognito || (current && tab.id === current.id) || !url)
					continue;
				if (!lookup[url]) {
					lookup[url] = { url: url, tabs: [] };
					entries.push(lookup[url]);
				}
				lookup[url].tabs.push(tab);
			}

			for (var j = 0; j < entries.length; j++) {
				var entry = entries[j];
				entry.tabs.sort(function(a, b) {
					return (b.pinned - a.pinned) || ((b.lastAccessed || 0) - (a.lastAccessed || 0));
				});
				entry.tab = entry.tabs[0];
				entry.title = entry.tab.title || titleFromUrl(entry.url);
				entry.lastAccessed = 0;
				entry.groupIds = [];
				for (var k = 0; k < entry.tabs.length; k++) {
					entry.lastAccessed = Math.max(entry.lastAccessed, entry.tabs[k].lastAccessed || 0);
					var groupId = entry.tabs[k].groupId;
					if (groupId > -1 && entry.groupIds.indexOf(groupId) === -1)
						entry.groupIds.push(groupId);
				}
				entry.groupId = entry.tab.groupId > -1 ? entry.tab.groupId : (entry.groupIds.length ? entry.groupIds[0] : -1);
			}

			entries.sort(function(a, b) {
				return b.lastAccessed - a.lastAccessed;
			});

			loadFreshTitleTabIds(function() {
				if (!hasTabGroupsApi()) {
					callback(entries, null);
					return;
				}
				chrome.tabGroups.query({}, function(result) {
					var groups = {};
					for (var g = 0; g < (result || []).length; g++)
						groups[result[g].id] = result[g];
					if (!SavedGroups.isAvailable()) {
						callback(entries, groups, null);
						return;
					}
					SavedGroups.sync().then(function(kept) {
						callback(entries, groups, kept);
					}, function(error) {
						console.error(error);
						callback(entries, groups, null);
					});
				});
			});
		});
	});
}

function countTabs(entries) {
	var count = 0;
	for (var i = 0; i < entries.length; i++)
		count += entries[i].tabs.length;
	return count;
}

function getTabIds(entries, filter) {
	var ids = [];
	for (var i = 0; i < entries.length; i++) {
		for (var j = 0; j < entries[i].tabs.length; j++) {
			if (!filter || filter(entries[i].tabs[j]))
				ids.push(entries[i].tabs[j].id);
		}
	}
	return ids;
}

function getDuplicateTabIds(entries) {
	var ids = [];
	for (var i = 0; i < entries.length; i++) {
		for (var j = 1; j < entries[i].tabs.length; j++) {
			if (!entries[i].tabs[j].pinned)
				ids.push(entries[i].tabs[j].id);
		}
	}
	return ids;
}

function switchToTab(tab) {
	chrome.tabs.update(tab.id, { active: true }, function() {
		if (chrome.runtime.lastError) {
			refreshTabsCard();
			return;
		}
		chrome.windows.update(tab.windowId, { focused: true });
	});
}

function afterTabChange() {
	var error = chrome.runtime.lastError;
	if (error)
		alert(error.message);
	refreshTabsCard();
}

function closeTabs(ids) {
	if (!ids.length)
		return;
	chrome.tabs.remove(ids, function() {
		void chrome.runtime.lastError;
		refreshTabsCard();
	});
}

function addTabsToGroup(ids, groupId) {
	if (!ids.length) {
		alert('Pinned tabs can\'t be added to a tab group.');
		return;
	}
	if (groupId !== 'new') {
		chrome.tabs.group({ groupId: Number(groupId), tabIds: ids }, afterTabChange);
		return;
	}
	var title = prompt('Name for the new tab group:', '');
	if (title === null)
		return;
	chrome.tabs.group({ tabIds: ids }, function(newGroupId) {
		if (chrome.runtime.lastError || !title.trim()) {
			afterTabChange();
			return;
		}
		chrome.tabGroups.update(newGroupId, { title: title.trim() }, afterTabChange);
	});
}

function withGroupTabIds(groupId, callback) {
	chrome.tabs.query({ groupId: groupId }, function(tabs) {
		callback((tabs || []).map(function(tab) {
			return tab.id;
		}));
	});
}

function afterKeptChange(promise) {
	promise.catch(function(error) {
		alert(error.message);
	}).then(refreshTabsCard);
}

function getKeptGroup(kept, groupId) {
	if (!kept)
		return null;
	for (var i = 0; i < kept.groups.length; i++) {
		var link = kept.links[kept.groups[i].id];
		if (link && link.groupId === groupId)
			return kept.groups[i];
	}
	return null;
}

function getKeptItems(kept, saved, entry) {
	var tabs = kept.links[saved.id].tabs;
	return saved.tabs.filter(function(item) {
		return entry.tabs.some(function(tab) {
			return tabs[tab.id] === item.id;
		});
	});
}

function buildKeepToggle(label, title, checked, onchange) {
	var toggle = document.createElement('input');
	toggle.type = 'checkbox';
	toggle.className = 'keep-toggle';
	toggle.setAttribute('role', 'switch');
	toggle.setAttribute('aria-label', label);
	toggle.title = title;
	toggle.checked = checked;
	toggle.onchange = function() {
		onchange(toggle.checked);
	};
	return toggle;
}

function buildGroupKeepToggle(group, saved, kept) {
	var label = document.createElement('label');
	label.className = 'keep-label';
	label.appendChild(buildKeepToggle('Keep group ' + tabGroupLabel(group || saved),
		saved ? 'Turn off to forget the saved copy of this group' : 'Keep this group and its tabs after they are closed',
		!!saved, function(on) {
			if (on) {
				afterKeptChange(SavedGroups.keep(group.id));
				return;
			}
			var closed = SavedGroups.getClosedItems(kept, saved).length;
			if (closed && !confirm('Stop keeping "' + tabGroupLabel(saved) + '"? ' + tabCountText(closed) + ' that ' +
				(closed === 1 ? 'is' : 'are') + ' not open will be forgotten.')) {
				refreshTabsCard();
				return;
			}
			afterKeptChange(SavedGroups.forget(saved.id));
		}));
	label.appendChild(document.createTextNode('Keep'));
	return label;
}

function isTabAsleep(tab) {
	return !!(tab.discarded || tab.status === 'unloaded');
}

function isEntryAsleep(entry) {
	for (var i = 0; i < entry.tabs.length; i++) {
		if (!isTabAsleep(entry.tabs[i]))
			return false;
	}
	return true;
}

function canDiscardTab(tab) {
	return !tab.active && !isTabAsleep(tab);
}

function tabTitleLooksStale(tab) {
	var title = (tab.title || '').trim();
	if (!title)
		return true;
	var url = tab.url || tab.pendingUrl || '';
	return url.replace(/^[a-z][a-z\d+\-.]*:\/\//i, '').indexOf(title.replace(/^[a-z][a-z\d+\-.]*:\/\//i, '')) === 0;
}

function canUseSessionStorage() {
	return !!(chrome.storage && chrome.storage.session);
}

function loadFreshTitleTabIds(callback) {
	if (!canUseSessionStorage()) {
		callback();
		return;
	}
	chrome.storage.session.get({ freshTitleTabIds: [] }, function(result) {
		freshTitleTabIds = {};
		var ids = (result && result.freshTitleTabIds) || [];
		for (var i = 0; i < ids.length; i++)
			freshTitleTabIds[ids[i]] = true;
		callback();
	});
}

function markTitlesFresh(ids, callback) {
	for (var i = 0; i < ids.length; i++)
		freshTitleTabIds[ids[i]] = true;
	if (!canUseSessionStorage()) {
		if (callback)
			callback();
		return;
	}
	chrome.storage.session.set({ freshTitleTabIds: Object.keys(freshTitleTabIds).map(Number) }, function() {
		void chrome.runtime.lastError;
		if (callback)
			callback();
	});
}

function discardTabsKeepingTitles(ids) {
	discardTabs(ids, function(newIds) {
		markTitlesFresh(newIds, refreshTabsCard);
	});
}

function getTitleRefreshTargets(entries) {
	var targets = [];
	for (var i = 0; i < entries.length; i++) {
		for (var j = 0; j < entries[i].tabs.length; j++) {
			var tab = entries[i].tabs[j];
			if (tab.active || freshTitleTabIds[tab.id])
				continue;
			var asleep = isTabAsleep(tab);
			if (asleep || (tab.frozen && tabTitleLooksStale(tab)))
				targets.push({ id: tab.id, asleep: asleep });
		}
	}
	return targets;
}

// Discarding gives a tab a new id; the callback receives the new ids.
function discardTabs(ids, callback) {
	var index = 0;
	var newIds = [];
	var next = function() {
		if (index >= ids.length) {
			if (callback)
				callback(newIds);
			return;
		}
		chrome.tabs.discard(ids[index++], function(tab) {
			if (!chrome.runtime.lastError && tab)
				newIds.push(tab.id);
			next();
		});
	};
	next();
}

function waitForTabLoad(tabId, callback) {
	var started = Date.now();
	var check = function() {
		chrome.tabs.get(tabId, function(tab) {
			if (chrome.runtime.lastError || !tab) {
				callback(false);
				return;
			}
			if ((tab.status === 'complete' && !tab.discarded) || Date.now() - started > TITLE_REFRESH_TIMEOUT) {
				setTimeout(function() {
					callback(true);
				}, 300);
				return;
			}
			setTimeout(check, 400);
		});
	};
	setTimeout(check, 400);
}

function updateTitleRefreshButton() {
	var button = document.querySelector('.tab-refresh-titles');
	if (!button || !titleRefresh)
		return;
	button.disabled = true;
	button.textContent = 'Refreshing titles ' + titleRefresh.done + '/' + titleRefresh.total + '...';
}

function refreshTabTitles(targets) {
	if (titleRefresh || !targets.length)
		return;
	var asleepCount = targets.filter(function(target) {
		return target.asleep;
	}).length;
	if (targets.length > 10 && !confirm('Reload ' + tabCountText(targets.length) + ' in the background to refresh their titles?' +
		(asleepCount ? ' ' + tabCountText(asleepCount) + ' that were discarded will be discarded again afterwards.' : '')))
		return;

	titleRefresh = { done: 0, total: targets.length };
	updateTitleRefreshButton();

	var queue = targets.slice(0);
	var running = 0;
	var refreshed = [];
	var finish = function() {
		titleRefresh = null;
		markTitlesFresh(refreshed, refreshTabsCard);
	};
	var startNext = function() {
		if (!queue.length) {
			if (!running)
				finish();
			return;
		}
		var target = queue.shift();
		running++;
		chrome.tabs.reload(target.id, function() {
			var failed = !!chrome.runtime.lastError;
			var done = function() {
				running--;
				titleRefresh.done++;
				updateTitleRefreshButton();
				startNext();
			};
			if (failed) {
				done();
				return;
			}
			waitForTabLoad(target.id, function(loaded) {
				if (!loaded) {
					done();
				} else if (target.asleep) {
					discardTabs([target.id], function(newIds) {
						refreshed.push.apply(refreshed, newIds);
						done();
					});
				} else {
					refreshed.push(target.id);
					done();
				}
			});
		});
	};
	for (var i = 0; i < TITLE_REFRESH_CONCURRENCY; i++)
		startNext();
}

function tabCountText(count) {
	return count + (count === 1 ? ' tab' : ' tabs');
}

function tabGroupLabel(group) {
	return group && group.title ? group.title : 'Unnamed group';
}

function buildTabGroupChip(group) {
	var chip = document.createElement('span');
	chip.className = 'tab-group-chip';
	var dot = document.createElement('span');
	dot.className = 'tab-group-dot';
	dot.style.backgroundColor = TAB_GROUP_COLORS[group.color] || TAB_GROUP_COLORS.grey;
	chip.appendChild(dot);
	var label = document.createElement('span');
	label.textContent = tabGroupLabel(group);
	chip.appendChild(label);
	if (group.collapsed)
		chip.title = 'Collapsed';
	return chip;
}

function getEntryGroup(entry, groups) {
	return groups && entry.groupId > -1 ? groups[entry.groupId] || null : null;
}

function getTabGrouping(groups) {
	var value = getConfig('tabs_group_by');
	if (value === 'tabgroup')
		return groups ? 'tabgroup' : 'none';
	if (value === 'domain' || value === 'none')
		return value;
	return getConfig('tabs_group_domain') ? 'domain' : 'none';
}

function getVisibleTabItems(ui, group) {
	return ui.items.filter(function(entry) {
		return !entry.item.classList.contains('search-hidden') && (!group || entry.group === group);
	});
}

function setTabsSelected(items, selected, ui) {
	for (var i = 0; i < items.length; i++) {
		if (selected)
			tabsSelection[items[i].entry.url] = true;
		else
			delete tabsSelection[items[i].entry.url];
	}
	updateTabSelection(ui);
}

function allTabsSelected(items) {
	for (var i = 0; i < items.length; i++) {
		if (!tabsSelection[items[i].entry.url])
			return false;
	}
	return items.length > 0;
}

function setCheckboxState(box, items) {
	var all = allTabsSelected(items);
	var some = false;
	for (var i = 0; i < items.length; i++)
		some = some || !!tabsSelection[items[i].entry.url];
	box.checked = all;
	box.indeterminate = some && !all;
}

function getSelectedTabEntries(entries) {
	return entries.filter(function(entry) {
		return tabsSelection[entry.url];
	});
}

function updateTabSelection(ui) {
	if (!ui.batch)
		return;

	for (var i = 0; i < ui.items.length; i++) {
		var selected = !!tabsSelection[ui.items[i].entry.url];
		ui.items[i].box.checked = selected;
		ui.items[i].item.classList.toggle('selected', selected);
	}
	for (var j = 0; j < ui.groups.length; j++)
		setCheckboxState(ui.groups[j].box, getVisibleTabItems(ui, ui.groups[j]));
	if (ui.headBox)
		setCheckboxState(ui.headBox, getVisibleTabItems(ui));

	var selectedEntries = getSelectedTabEntries(ui.entries);
	var count = countTabs(selectedEntries);
	ui.batch.style.display = count ? '' : 'none';
	ui.normal.style.display = count ? 'none' : '';
	ui.batchCount.textContent = tabCountText(count) + ' selected';
	ui.closeSelected.textContent = 'Close ' + tabCountText(count);
	if (ui.ungroupSelected) {
		ui.ungroupSelected.style.display = getTabIds(selectedEntries, function(tab) {
			return tab.groupId > -1;
		}).length ? '' : 'none';
	}
}

function buildTabCheckbox(label) {
	var box = document.createElement('input');
	box.type = 'checkbox';
	box.className = 'link-select';
	box.setAttribute('aria-label', label);
	return box;
}

function tabMatchesFilter(entry) {
	var filter = tabsFilter;
	if (filter.domain && tabDomain(entry.url) !== filter.domain)
		return false;
	if (filter.show === 'duplicates' && entry.tabs.length < 2)
		return false;
	if (filter.show === 'pinned' && !entry.tab.pinned)
		return false;
	if (filter.show === 'asleep' && !isEntryAsleep(entry))
		return false;
	if (filter.show === 'awake' && isEntryAsleep(entry))
		return false;
	if (filter.group === 'none' && entry.groupIds.length)
		return false;
	if (filter.group && filter.group !== 'none' && entry.groupIds.indexOf(Number(filter.group)) === -1)
		return false;

	var hour = 3600000;
	var day = 24 * hour;
	var age = Date.now() - entry.lastAccessed;
	if ((filter.age === 'hour' && age > hour) ||
		(filter.age === 'day' && age > day) ||
		(filter.age === 'old_day' && age < day) ||
		(filter.age === 'old_week' && age < 7 * day) ||
		(filter.age === 'old_month' && age < 28 * day))
		return false;

	var text = filter.text.trim().toLowerCase();
	if (text && (entry.title + ' ' + entry.url).toLowerCase().indexOf(text) === -1)
		return false;
	return true;
}

function isTabFilterActive() {
	return !!(tabsFilter.text.trim() || tabsFilter.domain || tabsFilter.group || tabsFilter.show !== 'all' || tabsFilter.age !== 'any');
}

function buildTabSelect(className, label, options, value, onchange) {
	var select = document.createElement('select');
	select.className = className;
	select.setAttribute('aria-label', label);
	for (var i = 0; i < options.length; i++) {
		var option = document.createElement('option');
		option.value = options[i][0];
		option.textContent = options[i][1];
		select.appendChild(option);
	}
	select.value = value;
	select.onchange = function() {
		onchange(select.value);
	};
	return select;
}

function buildTabFilterSelect(key, label, options, onchange) {
	return buildTabSelect('tab-filter', label, options, tabsFilter[key], function(value) {
		tabsFilter[key] = value;
		onchange();
	});
}

function getUsedTabGroups(entries, groups) {
	var used = [];
	if (!groups)
		return used;
	var seen = {};
	for (var i = 0; i < entries.length; i++) {
		for (var j = 0; j < entries[i].groupIds.length; j++) {
			var group = groups[entries[i].groupIds[j]];
			if (group && !seen[group.id]) {
				seen[group.id] = true;
				used.push(group);
			}
		}
	}
	return used;
}

function buildTabFilters(entries, groups, onchange) {
	var wrap = document.createElement('div');
	wrap.className = 'tab-filters';

	var text = document.createElement('input');
	text.type = 'search';
	text.className = 'tab-filter tab-filter-text';
	text.placeholder = 'Filter tabs...';
	text.value = tabsFilter.text;
	text.setAttribute('aria-label', 'Filter tabs by title or URL');
	text.addEventListener('input', function() {
		tabsFilter.text = text.value;
		onchange();
	});
	wrap.appendChild(text);

	var domainCounts = {};
	for (var i = 0; i < entries.length; i++) {
		var domain = tabDomain(entries[i].url);
		domainCounts[domain] = (domainCounts[domain] || 0) + entries[i].tabs.length;
	}
	if (!domainCounts[tabsFilter.domain])
		tabsFilter.domain = '';
	var domainOptions = [['', 'All domains']];
	var domains = Object.keys(domainCounts).sort();
	for (var j = 0; j < domains.length; j++)
		domainOptions.push([domains[j], domains[j] + ' (' + domainCounts[domains[j]] + ')']);
	wrap.appendChild(buildTabFilterSelect('domain', 'Filter by domain', domainOptions, onchange));

	var usedGroups = getUsedTabGroups(entries, groups);
	if (usedGroups.length) {
		var groupOptions = [['', 'All tab groups'], ['none', 'Not in a group']];
		var found = tabsFilter.group === '' || tabsFilter.group === 'none';
		for (var g = 0; g < usedGroups.length; g++) {
			groupOptions.push([String(usedGroups[g].id), tabGroupLabel(usedGroups[g])]);
			found = found || String(usedGroups[g].id) === tabsFilter.group;
		}
		if (!found)
			tabsFilter.group = '';
		wrap.appendChild(buildTabFilterSelect('group', 'Filter by tab group', groupOptions, onchange));
	} else {
		tabsFilter.group = '';
	}

	wrap.appendChild(buildTabFilterSelect('show', 'Show', TAB_SHOW_FILTERS, onchange));
	wrap.appendChild(buildTabFilterSelect('age', 'Filter by last used', TAB_AGE_FILTERS, onchange));

	var groupByOptions = [['none', 'No grouping'], ['domain', 'Group by domain']];
	if (groups)
		groupByOptions.push(['tabgroup', 'Group by tab group']);
	wrap.appendChild(buildTabSelect('tab-filter', 'Group rows', groupByOptions, getTabGrouping(groups), function(value) {
		setConfig('tabs_group_by', value);
		onchange();
	}));

	var count = document.createElement('span');
	count.className = 'tab-filter-count';
	wrap.appendChild(count);

	var clear = document.createElement('button');
	clear.type = 'button';
	clear.className = 'item-action';
	clear.textContent = 'Clear filters';
	clear.onclick = function() {
		tabsFilter = { text: '', domain: '', show: 'all', age: 'any', group: '' };
		refreshTabsCard();
	};
	wrap.appendChild(clear);

	return { el: wrap, count: count, clear: clear };
}

function buildTabCell(className, content) {
	var cell = document.createElement('td');
	cell.className = className;
	if (typeof content === 'string') {
		var span = document.createElement('span');
		span.className = 'link-meta';
		span.textContent = content;
		cell.appendChild(span);
	} else if (content) {
		cell.appendChild(content);
	}
	return cell;
}

function buildTabRow(entry, ui, group, columns) {
	var count = entry.tabs.length;
	var age = formatRelativeTime(entry.lastAccessed);

	var row = document.createElement('tr');
	row.className = 'link-item';
	makeRowNavigable(row, entry.url, entry.url);
	row.setAttribute('data-search', (entry.title + ' ' + entry.url).toLowerCase());

	var tooltip = [entry.title, entry.url];
	if (age)
		tooltip.push('Last used: ' + (age === 'now' ? 'just now' : age + ' ago'));
	if (count > 1)
		tooltip.push('Open in ' + count + ' tabs');
	var entryGroup = getEntryGroup(entry, ui.tabGroups);
	if (entryGroup)
		tooltip.push('Tab group: ' + tabGroupLabel(entryGroup));
	row.title = tooltip.join('\n');

	var selectCell = document.createElement('td');
	selectCell.className = 'col-select';
	var box = buildTabCheckbox('Select ' + entry.title);
	var uiItem = { item: row, box: box, entry: entry, group: group };
	box.onchange = function() {
		setTabsSelected([uiItem], box.checked, ui);
	};
	selectCell.appendChild(box);
	row.appendChild(selectCell);
	ui.items.push(uiItem);

	var titleCell = document.createElement('td');
	var titleWrap = document.createElement('div');
	titleWrap.className = 'tab-title';
	titleWrap.appendChild(getIcon(entry.url, true));
	var anchor = document.createElement('a');
	anchor.className = 'link-title';
	anchor.href = entry.url;
	anchor.textContent = entry.title;
	anchor.onclick = function(event) {
		event.preventDefault();
		event.stopPropagation();
		switchToTab(entry.tab);
		return false;
	};
	anchor.onauxclick = function(event) {
		if (event.button === 1) {
			event.preventDefault();
			switchToTab(entry.tab);
			return false;
		}
	};
	titleWrap.appendChild(anchor);
	if (isEntryAsleep(entry)) {
		var state = document.createElement('span');
		state.className = 'tab-state';
		state.textContent = entry.tab.discarded ? 'Discarded' : 'Not loaded';
		state.title = 'Unloaded from memory. It reloads when you switch to it.';
		titleWrap.appendChild(state);
		row.classList.add('asleep');
	}
	if (count > 1) {
		var badge = document.createElement('span');
		badge.className = 'link-count';
		badge.textContent = '\u00D7' + count;
		titleWrap.appendChild(badge);
	}
	titleWrap.appendChild(buildBookmarkStar(entry.title, entry.url));
	titleCell.appendChild(titleWrap);
	row.appendChild(titleCell);

	row.appendChild(buildTabCell('col-url', subtitleFromUrl(entry.url)));
	if (columns.domain)
		row.appendChild(buildTabCell('col-domain', tabDomain(entry.url)));
	if (columns.group) {
		var chips = document.createElement('div');
		chips.className = 'tab-group-chips';
		for (var g = 0; g < entry.groupIds.length; g++) {
			if (ui.tabGroups[entry.groupIds[g]])
				chips.appendChild(buildTabGroupChip(ui.tabGroups[entry.groupIds[g]]));
		}
		row.appendChild(buildTabCell('col-group', chips));
	}
	row.appendChild(buildTabCell('col-time', age));

	var action = document.createElement('button');
	action.type = 'button';
	action.className = 'item-action';
	action.textContent = 'Close';
	action.title = count > 1 ? 'Close all ' + count + ' tabs' : 'Close tab';
	action.onclick = function(event) {
		event.preventDefault();
		event.stopPropagation();
		closeTabs(getTabIds([entry]));
	};
	var discardIds = getTabIds([entry], canDiscardTab);
	var discard = document.createElement('button');
	discard.type = 'button';
	discard.className = 'item-action';
	discard.textContent = 'Discard';
	discard.disabled = !discardIds.length;
	discard.title = discardIds.length ?
		'Unload from memory (' + tabCountText(discardIds.length) + '). It stays in the tab strip and reloads when you switch to it.' :
		(isEntryAsleep(entry) ? 'Already discarded' : 'The tab you are viewing can\'t be discarded');
	discard.onclick = function(event) {
		event.preventDefault();
		event.stopPropagation();
		discardTabsKeepingTitles(discardIds);
	};
	var actionWrap = document.createElement('div');
	actionWrap.className = 'tab-row-actions';
	var saved = entryGroup && getKeptGroup(ui.kept, entryGroup.id);
	var keptItems = saved ? getKeptItems(ui.kept, saved, entry) : [];
	if (keptItems.length) {
		actionWrap.appendChild(buildKeepToggle('Keep ' + entry.title + ' in ' + tabGroupLabel(saved),
			'Keep this tab in the saved group after it is closed',
			keptItems.some(function(item) {
				return !item.off;
			}), function(on) {
				afterKeptChange(SavedGroups.setTabsKept(saved.id, keptItems.map(function(item) {
					return item.id;
				}), on));
			}));
	}
	actionWrap.appendChild(discard);
	actionWrap.appendChild(action);
	row.appendChild(buildTabCell('col-action', actionWrap));

	row.onclick = function(event) {
		if (event.target.tagName !== 'INPUT')
			switchToTab(entry.tab);
	};
	return row;
}

function getClosedKeptItems(ui, saved) {
	if (tabsFilter.show !== 'all' || tabsFilter.age !== 'any')
		return [];
	var text = tabsFilter.text.trim().toLowerCase();
	return SavedGroups.getClosedItems(ui.kept, saved).filter(function(item) {
		return (!tabsFilter.domain || tabDomain(item.url) === tabsFilter.domain) &&
			(!text || (item.title + ' ' + item.url).toLowerCase().indexOf(text) > -1);
	});
}

// Kept groups that need their own section: they have saved tabs that no shown section lists.
function getSavedSections(ui, shownSections) {
	if (!ui.kept)
		return [];
	return ui.kept.groups.filter(function(saved) {
		var link = ui.kept.links[saved.id];
		if (tabsFilter.group && !(link && String(link.groupId) === tabsFilter.group))
			return false;
		if (link && shownSections.some(function(section) {
			return section.group && section.group.id === link.groupId;
		}))
			return false;
		return getClosedKeptItems(ui, saved).length || (!link && !isTabFilterActive());
	}).map(function(saved) {
		return { name: tabGroupLabel(saved), kept: saved, entries: [] };
	});
}

function buildKeptTabRow(saved, item, columns) {
	var row = document.createElement('tr');
	row.className = 'link-item asleep';
	makeRowNavigable(row, 'saved:' + item.id, item.url);
	row.setAttribute('data-search', (item.title + ' ' + item.url).toLowerCase());
	row.title = item.title + '\n' + item.url;
	row.appendChild(buildTabCell('col-select'));

	var open = function(event) {
		event.preventDefault();
		event.stopPropagation();
		afterKeptChange(SavedGroups.open(saved.id, item.id));
	};
	var titleWrap = document.createElement('div');
	titleWrap.className = 'tab-title';
	titleWrap.appendChild(getIcon(item.url, true));
	var anchor = document.createElement('a');
	anchor.className = 'link-title';
	anchor.href = item.url;
	anchor.textContent = item.title;
	anchor.onclick = open;
	titleWrap.appendChild(anchor);
	var state = document.createElement('span');
	state.className = 'tab-state';
	state.textContent = 'Saved';
	state.title = 'Not open in this group. Click to open it.';
	titleWrap.appendChild(state);
	titleWrap.appendChild(buildBookmarkStar(item.title, item.url));
	row.appendChild(buildTabCell('col-title', titleWrap));

	row.appendChild(buildTabCell('col-url', subtitleFromUrl(item.url)));
	if (columns.domain)
		row.appendChild(buildTabCell('col-domain', tabDomain(item.url)));
	if (columns.group)
		row.appendChild(buildTabCell('col-group', buildTabGroupChip(saved)));
	row.appendChild(buildTabCell('col-time', ''));

	var actions = document.createElement('div');
	actions.className = 'tab-row-actions';
	actions.appendChild(buildKeepToggle('Keep ' + item.title + ' in ' + tabGroupLabel(saved),
		'Turn off to remove this saved tab from the group', true, function() {
			afterKeptChange(SavedGroups.setTabsKept(saved.id, [item.id], false));
		}));
	actions.appendChild(buildHeadingAction('Open', 'Open this tab in its group', open));
	row.appendChild(buildTabCell('col-action', actions));
	row.onclick = function(event) {
		if (event.target.tagName !== 'INPUT')
			open(event);
	};
	return row;
}

function buildHeadingAction(text, title, onclick) {
	var action = document.createElement('button');
	action.type = 'button';
	action.className = 'item-action';
	action.textContent = text;
	action.title = title;
	action.onclick = onclick;
	return action;
}

function buildTabGroupHeadingActions(group, heading, kept) {
	var saved = getKeptGroup(kept, group.id);
	if (kept)
		heading.appendChild(buildGroupKeepToggle(group, saved, kept));
	if (saved) {
		var closedCount = SavedGroups.getClosedItems(kept, saved).length;
		if (closedCount) {
			heading.appendChild(buildHeadingAction('Open saved (' + closedCount + ')', 'Open the saved tabs that are not open in this group', function() {
				afterKeptChange(SavedGroups.open(saved.id));
			}));
		}
	}
	heading.appendChild(buildHeadingAction('Rename', 'Rename this tab group', function() {
		var title = prompt('Rename tab group:', group.title || '');
		if (title !== null)
			chrome.tabGroups.update(group.id, { title: title.trim() }, afterTabChange);
	}));

	var colorOptions = [];
	for (var color in TAB_GROUP_COLORS)
		colorOptions.push([color, color.charAt(0).toUpperCase() + color.substring(1)]);
	heading.appendChild(buildTabSelect('tab-group-color', 'Tab group color', colorOptions, group.color, function(value) {
		chrome.tabGroups.update(group.id, { color: value }, afterTabChange);
	}));

	heading.appendChild(buildHeadingAction(group.collapsed ? 'Expand' : 'Collapse',
		group.collapsed ? 'Expand this group in the tab strip' : 'Collapse this group in the tab strip', function() {
			chrome.tabGroups.update(group.id, { collapsed: !group.collapsed }, afterTabChange);
		}));

	heading.appendChild(buildHeadingAction('Ungroup', 'Keep the tabs open and remove the group', function() {
		withGroupTabIds(group.id, function(ids) {
			chrome.tabs.ungroup(ids, afterTabChange);
		});
	}));

	heading.appendChild(buildHeadingAction('Close group', 'Close every tab in this group', function() {
		withGroupTabIds(group.id, function(ids) {
			if (confirm('Close ' + tabCountText(ids.length) + ' in "' + tabGroupLabel(group) + '"?' +
				(saved ? ' The group stays saved here.' : '')))
				closeTabs(ids);
		});
	}));
}

function buildTabSection(section, ui, columns) {
	var body = document.createElement('tbody');
	body.className = 'tab-group';

	var tabCount = countTabs(section.entries);
	var uiGroup = {};

	var headingRow = document.createElement('tr');
	headingRow.className = 'tab-group-row';
	var headingCell = document.createElement('td');
	headingCell.colSpan = columns.count;
	var heading = document.createElement('div');
	heading.className = 'list-heading';

	if (section.entries.length) {
		var box = buildTabCheckbox('Select all tabs in ' + section.name);
		uiGroup.box = box;
		box.onchange = function() {
			setTabsSelected(getVisibleTabItems(ui, uiGroup), box.checked, ui);
		};
		heading.appendChild(box);
		ui.groups.push(uiGroup);
	}

	var saved = section.kept || (section.group && getKeptGroup(ui.kept, section.group.id));
	var closedItems = saved ? getClosedKeptItems(ui, saved) : [];

	var nameEl = document.createElement('span');
	nameEl.className = 'list-heading-name';
	if (section.group || section.kept) {
		nameEl.appendChild(buildTabGroupChip(section.group || section.kept));
		if (section.group && section.group.collapsed) {
			var state = document.createElement('span');
			state.className = 'tab-group-state';
			state.textContent = 'collapsed';
			nameEl.appendChild(state);
		}
	} else {
		nameEl.textContent = section.name;
	}
	heading.appendChild(nameEl);

	var countEl = document.createElement('span');
	countEl.textContent = section.kept ? tabCountText(closedItems.length) + ' saved' :
		tabCountText(tabCount) + (closedItems.length ? ' + ' + closedItems.length + ' saved' : '');
	heading.appendChild(countEl);

	if (section.kept) {
		heading.appendChild(buildGroupKeepToggle(null, saved, ui.kept));
		if (SavedGroups.getClosedItems(ui.kept, saved).length) {
			heading.appendChild(buildHeadingAction(ui.kept.links[saved.id] ? 'Open saved' : 'Open group', 'Open all saved tabs of this group', function() {
				afterKeptChange(SavedGroups.open(saved.id));
			}));
		}
	} else if (section.group) {
		buildTabGroupHeadingActions(section.group, heading, ui.kept);
	} else if (section.domain) {
		heading.appendChild(buildHeadingAction('Close all', 'Close all ' + tabCountText(tabCount) + ' from ' + section.name, function() {
			if (tabCount > 1 && !confirm('Close ' + tabCountText(tabCount) + ' from ' + section.name + '?'))
				return;
			closeTabs(getTabIds(section.entries));
		}));
	}

	headingCell.appendChild(heading);
	headingRow.appendChild(headingCell);
	body.appendChild(headingRow);

	for (var j = 0; j < section.entries.length; j++)
		body.appendChild(buildTabRow(section.entries[j], ui, uiGroup, columns));
	for (var c = 0; c < closedItems.length; c++)
		body.appendChild(buildKeptTabRow(saved, closedItems[c], columns));
	return body;
}

function getTabSort() {
	var parts = String(getConfig('tabs_sort')).split(':');
	var key = TAB_SORT_KEYS.indexOf(parts[0]) > -1 ? parts[0] : 'used';
	return { key: key, desc: parts.length > 1 ? parts[1] === 'desc' : key === 'used' };
}

function sortTabEntries(entries, sort, groups) {
	var value = function(entry) {
		if (sort.key === 'title')
			return entry.title;
		if (sort.key === 'url')
			return subtitleFromUrl(entry.url);
		if (sort.key === 'domain')
			return tabDomain(entry.url);
		if (sort.key === 'group') {
			var group = getEntryGroup(entry, groups);
			return group ? tabGroupLabel(group) : '';
		}
		return entry.lastAccessed;
	};
	return entries.slice(0).sort(function(a, b) {
		var x = value(a);
		var y = value(b);
		var result = typeof x === 'number' ? x - y : x.localeCompare(y, undefined, { sensitivity: 'base', numeric: true });
		if (sort.desc)
			result = -result;
		return result || b.lastAccessed - a.lastAccessed;
	});
}

function buildTabTableHead(ui, columns, onsort) {
	var sort = getTabSort();
	var head = document.createElement('thead');
	var row = document.createElement('tr');
	var list = [['col-select', '']];
	list.push(['col-title', 'Tab', 'title'], ['col-url', 'URL', 'url']);
	if (columns.domain)
		list.push(['col-domain', 'Domain', 'domain']);
	if (columns.group)
		list.push(['col-group', 'Group', 'group']);
	list.push(['col-time', 'Last used', 'used'], ['col-action', '']);
	columns.count = list.length;

	for (var i = 0; i < list.length; i++) {
		var cell = document.createElement('th');
		cell.className = list[i][0];
		var key = list[i][2];
		if (i === 0) {
			ui.headBox = buildTabCheckbox('Select all shown tabs');
			ui.headBox.onchange = function() {
				setTabsSelected(getVisibleTabItems(ui), ui.headBox.checked, ui);
			};
			cell.appendChild(ui.headBox);
		} else if (!key) {
			cell.textContent = list[i][1];
		} else {
			var active = key === sort.key;
			cell.setAttribute('aria-sort', active ? (sort.desc ? 'descending' : 'ascending') : 'none');
			var button = document.createElement('button');
			button.type = 'button';
			button.className = 'tab-sort';
			button.textContent = list[i][1];
			button.title = 'Sort by ' + list[i][1].toLowerCase();
			if (active) {
				var arrow = document.createElement('span');
				arrow.className = 'tab-sort-arrow';
				arrow.textContent = sort.desc ? '\u25BC' : '\u25B2';
				button.appendChild(arrow);
			}
			button.onclick = (function(sortKey) {
				return function() {
					var desc = sortKey === sort.key ? !sort.desc : sortKey === 'used';
					setConfig('tabs_sort', sortKey + ':' + (desc ? 'desc' : 'asc'));
					onsort();
				};
			})(key);
			cell.appendChild(button);
		}
		row.appendChild(cell);
	}
	head.appendChild(row);
	return head;
}

function getTabSections(entries, grouping, groups) {
	var sections = [];
	var lookup = {};
	var ungrouped = null;
	for (var i = 0; i < entries.length; i++) {
		var entry = entries[i];
		var key;
		if (grouping === 'domain') {
			key = tabDomain(entry.url);
			if (!lookup[key]) {
				lookup[key] = { name: key, domain: true, entries: [] };
				sections.push(lookup[key]);
			}
			lookup[key].entries.push(entry);
			continue;
		}
		var group = getEntryGroup(entry, groups);
		if (!group) {
			if (!ungrouped)
				ungrouped = { name: 'Not in a group', entries: [] };
			ungrouped.entries.push(entry);
			continue;
		}
		key = 'g' + group.id;
		if (!lookup[key]) {
			lookup[key] = { name: tabGroupLabel(group), group: group, entries: [] };
			sections.push(lookup[key]);
		}
		lookup[key].entries.push(entry);
	}
	if (ungrouped)
		sections.push(ungrouped);
	return sections;
}

function renderTabsTable(target, entries, ui, filters) {
	target.innerHTML = '';
	ui.items = [];
	ui.groups = [];
	ui.headBox = null;

	var filtered = sortTabEntries(entries.filter(tabMatchesFilter), getTabSort(), ui.tabGroups);
	var selection = {};
	for (var s = 0; s < filtered.length; s++) {
		if (tabsSelection[filtered[s].url])
			selection[filtered[s].url] = true;
	}
	tabsSelection = selection;

	var active = isTabFilterActive();
	filters.count.textContent = active ? countTabs(filtered) + ' of ' + tabCountText(countTabs(entries)) : '';
	filters.clear.style.display = active ? '' : 'none';

	var grouping = getTabGrouping(ui.tabGroups);
	var sections = grouping === 'none' ? [] : getTabSections(filtered, grouping, ui.tabGroups);
	sections = sections.concat(getSavedSections(ui, sections));
	if (!filtered.length && !sections.length) {
		target.appendChild(buildEmptyState('No tabs match these filters.'));
		updateTabSelection(ui);
		return;
	}

	var columns = {
		domain: grouping !== 'domain',
		group: grouping !== 'tabgroup' && getUsedTabGroups(entries, ui.tabGroups).length > 0
	};
	var table = document.createElement('table');
	table.className = 'tab-table';
	table.appendChild(buildTabTableHead(ui, columns, function() {
		renderTabsTable(target, entries, ui, filters);
	}));

	if (grouping === 'none') {
		var body = document.createElement('tbody');
		for (var n = 0; n < filtered.length; n++)
			body.appendChild(buildTabRow(filtered[n], ui, null, columns));
		table.appendChild(body);
	}
	for (var k = 0; k < sections.length; k++)
		table.appendChild(buildTabSection(sections[k], ui, columns));

	target.appendChild(table);
	if (searchVisible)
		applySearchFilter(byId('search_input').value);
	updateTabSelection(ui);
}

function buildCardAction(text, onclick, title) {
	var action = document.createElement('button');
	action.type = 'button';
	action.className = 'card-action';
	action.textContent = text;
	if (title)
		action.title = title;
	action.onclick = onclick;
	return action;
}

function buildTabBatchActions(entries, groups, ui) {
	var batch = document.createElement('div');
	batch.className = 'card-actions';

	ui.batchCount = document.createElement('span');
	ui.batchCount.className = 'tab-filter-count';
	batch.appendChild(ui.batchCount);

	ui.closeSelected = buildCardAction('Close', function() {
		var ids = getTabIds(getSelectedTabEntries(entries));
		tabsSelection = {};
		closeTabs(ids);
	});
	batch.appendChild(ui.closeSelected);

	batch.appendChild(buildCardAction('Discard', function() {
		var ids = getTabIds(getSelectedTabEntries(entries), canDiscardTab);
		tabsSelection = {};
		discardTabsKeepingTitles(ids);
	}, 'Unload the selected tabs from memory'));

	if (groups) {
		var groupOptions = [['', 'Add to group...'], ['new', 'New group...']];
		var usedGroups = getUsedTabGroups(entries, groups);
		for (var g = 0; g < usedGroups.length; g++)
			groupOptions.push([String(usedGroups[g].id), tabGroupLabel(usedGroups[g])]);
		var addSelect = buildTabSelect('card-action', 'Add selected tabs to a tab group', groupOptions, '', function(value) {
			addSelect.value = '';
			if (!value)
				return;
			var ids = getTabIds(getSelectedTabEntries(entries), function(tab) {
				return !tab.pinned;
			});
			tabsSelection = {};
			addTabsToGroup(ids, value);
		});
		batch.appendChild(addSelect);

		ui.ungroupSelected = buildCardAction('Remove from group', function() {
			var ids = getTabIds(getSelectedTabEntries(entries), function(tab) {
				return tab.groupId > -1;
			});
			tabsSelection = {};
			chrome.tabs.ungroup(ids, afterTabChange);
		});
		batch.appendChild(ui.ungroupSelected);
	}

	batch.appendChild(buildCardAction('Clear', function() {
		tabsSelection = {};
		updateTabSelection(ui);
	}, 'Clear the selection'));
	return batch;
}

function renderTabsCard(entries, groups, kept) {
	var ui = { items: [], groups: [], entries: entries || [], tabGroups: groups, kept: kept };
	var actions = document.createElement('div');
	actions.className = 'card-actions';

	ui.normal = document.createElement('div');
	ui.normal.className = 'card-actions';
	var duplicateIds = entries ? getDuplicateTabIds(entries) : [];
	if (duplicateIds.length) {
		ui.normal.appendChild(buildCardAction('Close duplicate tabs', function() {
			closeTabs(duplicateIds);
		}, 'Close ' + duplicateIds.length + (duplicateIds.length === 1 ? ' duplicate tab' : ' duplicate tabs') + ', keeping pinned and most recently used ones'));
	}
	var refreshTargets = entries ? getTitleRefreshTargets(entries) : [];
	if (refreshTargets.length || titleRefresh) {
		var refreshButton = buildCardAction('Refresh titles (' + refreshTargets.length + ')', function() {
			refreshTabTitles(refreshTargets);
		}, 'Reload discarded and not-yet-loaded tabs in the background to fetch their titles, then discard them again');
		refreshButton.classList.add('tab-refresh-titles');
		ui.normal.appendChild(refreshButton);
		if (titleRefresh) {
			refreshButton.disabled = true;
			refreshButton.textContent = 'Refreshing titles ' + titleRefresh.done + '/' + titleRefresh.total + '...';
		}
	}
	if (entries && !groups && chrome.permissions && chrome.tabs.group) {
		ui.normal.appendChild(buildCardAction('Enable tab groups', function() {
			chrome.permissions.request({ permissions: ['tabGroups'] }, function(granted) {
				if (!granted)
					return;
				if (hasTabGroupsApi())
					refreshTabsCard();
				else
					location.reload();
			});
		}, 'Allow this page to show and manage your Chrome tab groups'));
	}
	actions.appendChild(ui.normal);

	if (entries && entries.length) {
		ui.batch = buildTabBatchActions(entries, groups, ui);
		actions.appendChild(ui.batch);
	}

	var tabCount = entries ? countTabs(entries) : 0;

	var card = buildCard('Open tabs', tabCount ?
		tabCountText(tabCount) + ' open. Click a column to sort. Keys: \u2191 \u2193 move, Space select, Enter open, Shift+Enter open in a new tab.' :
		'Switch to a tab you already have open.', actions);
	card.classList.add('tabs-card');
	card.tabsUi = ui;

	if (!entries || (!entries.length && !(kept && kept.groups.length))) {
		card.appendChild(buildEmptyState(!entries ?
			(chrome.tabs ? 'Loading tabs...' : 'Open tabs are unavailable.') :
			'No other tabs are open.'));
		return card;
	}

	var tableWrap = document.createElement('div');
	tableWrap.className = 'tab-table-wrap';
	var filters = buildTabFilters(entries, groups, function() {
		renderTabsTable(tableWrap, entries, ui, filters);
	});
	card.appendChild(filters.el);
	card.appendChild(tableWrap);
	renderTabsTable(tableWrap, entries, ui, filters);
	return card;
}

function makeRowNavigable(row, key, url) {
	row.tabIndex = -1;
	row.setAttribute('data-key', key);
	row.setAttribute('data-url', url);
}

function getTabRows() {
	return Array.prototype.slice.call(document.querySelectorAll('.tabs-card tr.link-item:not(.search-hidden)'));
}

function focusTabRow(row) {
	row.focus({ preventScroll: true });
	row.scrollIntoView({ block: 'nearest' });
}

// Keeps the keyboard position when the card is rebuilt. If the row is gone, its neighbour gets it.
function rememberTabRow() {
	var row = document.activeElement;
	var index = getTabRows().indexOf(row);
	if (index === -1)
		return function() {};
	var key = row.getAttribute('data-key');
	return function() {
		var rows = getTabRows();
		var target = rows.find(function(candidate) {
			return candidate.getAttribute('data-key') === key;
		}) || rows[Math.min(index, rows.length - 1)];
		if (target)
			target.focus({ preventScroll: true });
	};
}

// Up/Down move through the tab rows, Space selects, Enter opens, Shift+Enter opens a new tab.
function handleTabRowKey(event) {
	if (event.ctrlKey || event.altKey || event.metaKey)
		return false;
	var target = event.target;

	if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && !event.shiftKey) {
		if (/^(SELECT|TEXTAREA)$/.test(target.tagName) || (target.tagName === 'INPUT' &&
			target.id !== 'search_input' && !target.matches('.tab-filter-text, .link-select, .keep-toggle')))
			return false;
		var rows = getTabRows();
		if (!rows.length)
			return false;
		var index = rows.indexOf(target.closest('tr.link-item'));
		if (event.key === 'ArrowDown')
			index = Math.min(index + 1, rows.length - 1);
		else if (index === -1)
			return false;
		else
			index = Math.max(index - 1, 0);
		focusTabRow(rows[index]);
		return true;
	}

	// Leave buttons and links inside a row to handle their own keys.
	if (!target.matches('.tabs-card tr.link-item'))
		return false;
	if (event.key === ' ') {
		var box = target.querySelector('.link-select');
		if (box && !event.repeat)
			box.click();
		return true;
	}
	if (event.key === 'Enter') {
		if (event.repeat)
			return true;
		if (event.shiftKey) {
			chrome.tabs.create({ url: target.getAttribute('data-url') }, function() {
				var error = chrome.runtime.lastError;
				if (error)
					alert(error.message);
			});
		} else {
			target.click();
		}
		return true;
	}
	return false;
}

function refreshTabsCard() {
	var main = byId('main');
	var placeholder = main.querySelector('.tabs-card');
	if (!placeholder || !chrome.tabs)
		return;

	getOpenTabs(function(entries, groups, kept) {
		if (placeholder.parentNode !== main)
			return;
		var restoreRow = rememberTabRow();
		main.replaceChild(renderTabsCard(entries, groups, kept), placeholder);
		if (searchVisible)
			applySearchFilter(byId('search_input').value);
		restoreRow();
	});
}

function applySearchFilter(query) {
	query = (query || '').toLowerCase().trim();
	var items = document.querySelectorAll('.link-item:not(.bookmarks-card .link-item)');
	for (var i = 0; i < items.length; i++) {
		var haystack = items[i].getAttribute('data-search') || '';
		items[i].classList.toggle('search-hidden', !!query && haystack.indexOf(query) === -1);
	}

	var groups = document.querySelectorAll('.tab-group');
	for (var j = 0; j < groups.length; j++)
		groups[j].classList.toggle('search-hidden', !groups[j].querySelector('.link-item:not(.search-hidden)'));

	var tabsCard = document.querySelector('.tabs-card');
	if (tabsCard && tabsCard.tabsUi)
		updateTabSelection(tabsCard.tabsUi);
}

function renderMain() {
	var main = byId('main');
	main.innerHTML = '';

	var pinnedLinks = loadPinnedLinks();
	main.appendChild(renderPinnedCard(pinnedLinks));
	var topCard = renderTopCard([]);
	main.appendChild(topCard);
	if (getConfig('show_tabs')) {
		main.appendChild(renderTabsCard(null));
		refreshTabsCard();
	}

	getTopSites(function(topLinks) {
		if (topCard.parentNode === main)
			main.replaceChild(renderTopCard(topLinks), topCard);
		if (searchVisible)
			applySearchFilter(byId('search_input').value);
	});

	if (searchVisible) {
		applySearchFilter(byId('search_input').value);
		renderBookmarkResults(byId('search_input').value);
	}
}

function renderBookmarkResults(query) {
	var main = byId('main');
	var existing = main.querySelector('.bookmarks-card');
	query = (query || '').trim();

	if (!query || !chrome.bookmarks) {
		if (existing)
			main.removeChild(existing);
		return;
	}

	chrome.bookmarks.search(query, function(results) {
		if (!searchVisible || byId('search_input').value.trim() !== query)
			return;

		var seen = {};
		var links = [];
		for (var i = 0; i < results.length && links.length < BOOKMARK_SEARCH_LIMIT; i++) {
			var url = results[i].url;
			if (!url || seen[url])
				continue;
			seen[url] = true;
			links.push({ title: results[i].title || titleFromUrl(url), url: url });
		}

		var card = buildCard('Bookmarks', links.length ?
			'Matches from your Chrome bookmarks.' :
			'No bookmarks match "' + query + '".');
		card.classList.add('bookmarks-card');
		if (links.length) {
			var list = document.createElement('div');
			list.className = 'list tile-grid';
			for (var j = 0; j < links.length; j++)
				list.appendChild(buildLinkItem(links[j], 'top'));
			card.appendChild(list);
		}

		var current = main.querySelector('.bookmarks-card');
		if (current)
			main.replaceChild(card, current);
		else
			main.insertBefore(card, main.firstChild);
	});
}

function showSearch(show) {
	var bar = byId('search_bar');
	var input = byId('search_input');
	searchVisible = show;

	if (show) {
		bar.classList.add('visible');
		input.value = '';
		input.focus();
		applySearchFilter('');
	} else {
		bar.classList.remove('visible');
		input.value = '';
		applySearchFilter('');
	}
	renderBookmarkResults('');
}

function loadFaviconCache() {
	try {
		var data = localStorage.getItem(FAVICON_CACHE_KEY);
		if (data)
			faviconCache = JSON.parse(data);
	} catch (e) {
		faviconCache = {};
	}
}

function saveFaviconCache() {
	try {
		var keys = Object.keys(faviconCache);
		if (keys.length > FAVICON_CACHE_MAX) {
			var toRemove = keys.slice(0, keys.length - FAVICON_CACHE_MAX);
			for (var i = 0; i < toRemove.length; i++)
				delete faviconCache[toRemove[i]];
		}
		localStorage.setItem(FAVICON_CACHE_KEY, JSON.stringify(faviconCache));
	} catch (e) {}
}

function cacheFavicon(url, dataUri) {
	if (dataUri && dataUri.length < 10000) {
		faviconCache[url] = dataUri;
		saveFaviconCache();
	}
}

function addAriaAttributes() {
	var optBtn = byId('options_button');
	if (optBtn) {
		optBtn.setAttribute('role', 'button');
		optBtn.setAttribute('aria-label', 'Open options');
	}

	var closeBtn = byId('options_close_button');
	if (closeBtn) {
		closeBtn.setAttribute('role', 'button');
		closeBtn.setAttribute('aria-label', 'Close options');
	}
}

function tzGetFullInfo(tz, offsetMinutes) {
	var now = new Date();
	now.setMinutes(now.getMinutes() + offsetMinutes);
	try {
		var parts24 = new Intl.DateTimeFormat('en-US', {
			timeZone: tz,
			hour: 'numeric',
			minute: 'numeric',
			second: 'numeric',
			hour12: false
		}).formatToParts(now);
		var h = 0;
		var m = 0;
		var s = 0;
		for (var i = 0; i < parts24.length; i++) {
			if (parts24[i].type === 'hour') h = parseInt(parts24[i].value, 10);
			if (parts24[i].type === 'minute') m = parseInt(parts24[i].value, 10);
			if (parts24[i].type === 'second') s = parseInt(parts24[i].value, 10);
		}
		if (h === 24) h = 0;

		var dayFmt = new Intl.DateTimeFormat('en-US', {
			timeZone: tz,
			weekday: 'long',
			month: 'short',
			day: 'numeric'
		});

		var utcOffsetMin = tzGetUtcOffset(tz, now);
		var sign = utcOffsetMin >= 0 ? '+' : '-';
		var absOff = Math.abs(utcOffsetMin);
		var offH = Math.floor(absOff / 60);
		var offM = absOff % 60;
		var utcStr = 'UTC ' + sign + offH + (offM ? ':' + (offM < 10 ? '0' : '') + offM : '');

		var isDay = h >= 6 && h < 18;
		var period = isDay ? 'Day' : 'Night';
		var periodEmoji = isDay ? '\u2600\uFE0F' : '\uD83C\uDF19';

		var pad = function(n) {
			return n < 10 ? '0' + n : '' + n;
		};

		return {
			time: pad(h) + ':' + pad(m) + ':' + pad(s),
			date: dayFmt.format(now),
			utc: utcStr,
			period: period,
			periodEmoji: periodEmoji,
			isDay: isDay
		};
	} catch (e) {
		return { time: '--:--:--', date: '', utc: '', period: '', periodEmoji: '', isDay: true };
	}
}

function tzGetUtcOffset(tz, date) {
	try {
		var parts = new Intl.DateTimeFormat('en-US', {
			timeZone: tz,
			hour: 'numeric',
			minute: 'numeric',
			hour12: false,
			year: 'numeric',
			month: '2-digit',
			day: '2-digit'
		}).formatToParts(date);
		var h = 0;
		var m = 0;
		var Y = 0;
		var M = 0;
		var D = 0;
		for (var i = 0; i < parts.length; i++) {
			if (parts[i].type === 'hour') h = parseInt(parts[i].value, 10);
			if (parts[i].type === 'minute') m = parseInt(parts[i].value, 10);
			if (parts[i].type === 'year') Y = parseInt(parts[i].value, 10);
			if (parts[i].type === 'month') M = parseInt(parts[i].value, 10);
			if (parts[i].type === 'day') D = parseInt(parts[i].value, 10);
		}
		if (h === 24)
			h = 0;
		var local = ((Y * 400 + M * 32 + D) * 1440) + h * 60 + m;
		var uH = date.getUTCHours();
		var uM = date.getUTCMinutes();
		var uY = date.getUTCFullYear();
		var uMo = date.getUTCMonth() + 1;
		var uD = date.getUTCDate();
		var utc = ((uY * 400 + uMo * 32 + uD) * 1440) + uH * 60 + uM;
		return local - utc;
	} catch (e) {
		return 0;
	}
}

function tzFormatOffset(minutes) {
	var sign = minutes >= 0 ? '+' : '-';
	var abs = Math.abs(minutes);
	var h = Math.floor(abs / 60);
	var m = abs % 60;
	return sign + h + 'h' + (m ? ' ' + m + 'm' : '');
}

function tzUpdateAll() {
	var resetEl = document.querySelector('.tz-reset');
	var offsetBadge = document.querySelector('.tz-offset-badge');
	if (resetEl) {
		if (tzOffsetMinutes !== 0) resetEl.classList.add('visible');
		else resetEl.classList.remove('visible');
	}
	if (offsetBadge) {
		if (tzOffsetMinutes !== 0) {
			offsetBadge.classList.add('visible');
			offsetBadge.textContent = tzFormatOffset(tzOffsetMinutes) + ' from now';
		} else {
			offsetBadge.classList.remove('visible');
		}
	}
	for (var j = 0; j < tzCards.length; j++) {
		var info = tzGetFullInfo(tzCards[j].tz, tzOffsetMinutes);
		tzCards[j].timeEl.textContent = info.time;
		tzCards[j].periodEl.textContent = info.period + ' ' + info.periodEmoji;
		tzCards[j].dateEl.textContent = info.date;
		tzCards[j].utcEl.textContent = info.utc;
		if (info.isDay) {
			tzCards[j].card.classList.add('tz-card-day');
			tzCards[j].card.classList.remove('tz-card-night');
		} else {
			tzCards[j].card.classList.add('tz-card-night');
			tzCards[j].card.classList.remove('tz-card-day');
		}
	}
}

function renderTimezones() {
	var container = byId('timezones');
	container.innerHTML = '';
	tzCards = [];

	if (!getConfig('show_timezones')) {
		container.classList.remove('visible');
		if (tzInterval) {
			clearInterval(tzInterval);
			tzInterval = null;
		}
		return;
	}

	container.classList.add('visible');
	tzOffsetMinutes = 0;

	var homeIndex = parseInt(getConfig('tz_home'), 10) || 1;
	var cardsRow = document.createElement('div');
	cardsRow.className = 'tz-cards';

	for (var i = 1; i <= 4; i++) {
		var tz = getConfig('tz_' + i);
		var labelText = getConfig('tz_label_' + i);
		if (!tz || !labelText)
			continue;

		var isHome = i === homeIndex;
		var card = document.createElement('div');
		card.className = 'tz-card' + (isHome ? ' tz-card-home' : '');

		var hint = document.createElement('div');
		hint.className = 'tz-scroll-hint';
		hint.textContent = '\u21C5 scroll';

		var header = document.createElement('div');
		header.className = 'tz-card-header';

		var nameEl = document.createElement('span');
		nameEl.className = 'tz-card-name';
		nameEl.textContent = labelText;

		var utcEl = document.createElement('span');
		utcEl.className = 'tz-card-utc';
		header.appendChild(nameEl);
		header.appendChild(utcEl);

		var periodEl = document.createElement('div');
		periodEl.className = 'tz-card-period';

		var timeEl = document.createElement('div');
		timeEl.className = 'tz-card-time';
		timeEl.setAttribute('aria-label', labelText + ' time card');

		var dateEl = document.createElement('div');
		dateEl.className = 'tz-card-date';

		card.appendChild(hint);
		card.appendChild(header);
		card.appendChild(periodEl);
		card.appendChild(timeEl);
		card.appendChild(dateEl);
		cardsRow.appendChild(card);

		tzCards.push({
			tz: tz,
			timeEl: timeEl,
			periodEl: periodEl,
			dateEl: dateEl,
			utcEl: utcEl,
			card: card
		});

		(function(cardEl) {
			cardEl.addEventListener('wheel', function(event) {
				event.preventDefault();
				var delta = event.deltaY < 0 ? 60 : -60;
				if (event.shiftKey)
					delta = delta > 0 ? 15 : -15;
				tzOffsetMinutes += delta;
				tzUpdateAll();
			}, { passive: false });
		})(card);
	}

	container.appendChild(cardsRow);

	var offsetBadge = document.createElement('div');
	offsetBadge.className = 'tz-offset-badge';
	container.appendChild(offsetBadge);

	var resetWrap = document.createElement('div');
	resetWrap.className = 'tz-reset';
	var resetBtn = document.createElement('span');
	resetBtn.className = 'tz-reset-btn';
	resetBtn.textContent = 'Back to now';
	resetBtn.addEventListener('click', function() {
		tzOffsetMinutes = 0;
		tzUpdateAll();
	});
	resetWrap.appendChild(resetBtn);
	container.appendChild(resetWrap);

	tzUpdateAll();

	if (tzInterval)
		clearInterval(tzInterval);
	tzInterval = setInterval(function() {
		tzUpdateAll();
	}, 1000);
}

var darkModeQuery = window.matchMedia('(prefers-color-scheme: dark)');

function getSystemTheme() {
	return darkModeQuery.matches ? themes.Midnight : themes.Default;
}

function onSystemThemeChange() {
	if (getConfig('theme') !== 'System')
		return;

	theme = getSystemTheme();
	for (var key in config) {
		if (key !== 'theme') {
			onChange(key);
			if (settingsInitialized)
				showConfig(key);
		}
	}
	renderTimezones();
	renderMain();
}

if (darkModeQuery.addEventListener)
	darkModeQuery.addEventListener('change', onSystemThemeChange);
else if (darkModeQuery.addListener)
	darkModeQuery.addListener(onSystemThemeChange);

loadFaviconCache();
loadSettings();
renderTimezones();
addAriaAttributes();
initSyncListeners();
loadSyncedState(function() {
	renderMain();
});

document.addEventListener('keypress', function(event) {
	if (event.keyCode === 13 && event.target && event.target.onclick && event.target.tagName === 'A') {
		event.target.dispatchEvent(new MouseEvent('click'));
		event.preventDefault();
	}
});

document.addEventListener('mousedown', function() {
	document.body.classList.add('hide-focus');
});

document.addEventListener('keydown', function(event) {
	document.body.classList.remove('hide-focus');

	if (handleTabRowKey(event)) {
		event.preventDefault();
		return;
	}

	var tag = event.target.tagName;
	if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
		if (event.keyCode === 27 && searchVisible) {
			showSearch(false);
			event.preventDefault();
		}
		return;
	}

	if (event.key === '/' && getConfig('show_search')) {
		showSearch(true);
		event.preventDefault();
		return;
	}

	if (event.keyCode === 27 && searchVisible) {
		showSearch(false);
		event.preventDefault();
	}
});

document.addEventListener('visibilitychange', function() {
	if (!document.hidden && syncReady && getConfig('show_tabs'))
		refreshTabsCard();
});

byId('search_input').addEventListener('input', function() {
	applySearchFilter(this.value);
	renderBookmarkResults(this.value);
});

watchBookmarks();

byId('search_close').addEventListener('click', function() {
	showSearch(false);
});

byId('options_button').onclick = function() {
	showOptions(true);
	return false;
};

if (location.search === '?options')
	showOptions(true);
