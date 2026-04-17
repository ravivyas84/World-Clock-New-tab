'use strict';

var PINNED_STORAGE_KEY = 'pinned.links';
var FAVICON_CACHE_KEY = 'favicon_cache';
var FAVICON_CACHE_MAX = 200;

var pinnedFormVisible = false;
var searchVisible = false;
var settingsInitialized = false;

var faviconCache = {};
var styles = {};
var theme = {};

var tzOffsetMinutes = 0;
var tzInterval = null;
var tzData = [];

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
	show_timezones: 0,
	tz_home: '1',
	tz_1: 'America/New_York',
	tz_label_1: 'New York',
	tz_2: 'Europe/London',
	tz_label_2: 'London',
	tz_3: 'Asia/Kolkata',
	tz_label_3: 'Mumbai',
	tz_4: 'Asia/Tokyo',
	tz_label_4: 'Tokyo',
	show_search: 0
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
			return 'body, #timezones, #search_input, #main input, #main button { font-family: "' + escapeCssString(value) + '"; }';
		case 'font_size':
			return 'body { font-size: ' + Math.max(10, Number(value)) + 'px; }';
		case 'font_weight':
			return '.column-title, .link-title, .card-action, .item-action, .link-form button { font-weight: ' + value + '; }';
		case 'font_color':
			return 'body, #search_input, #options, #options_close_button, #options_nav a, .column-title, .link-title, .link-meta, .column-meta, .empty-state, .link-form-hint { color: ' + value + '; }';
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
			return '.list-link:hover, .list-link:focus-visible, .card-action:hover, .card-action:focus-visible, .item-action:hover, .item-action:focus-visible, .link-form button:hover, .link-form button:focus-visible { background-color: ' + value + '; }';
		case 'highlight_font_color':
			return '.list-link:hover, .list-link:focus-visible, .card-action:hover, .card-action:focus-visible, .item-action:hover, .item-action:focus-visible, .link-form button:hover, .link-form button:focus-visible { color: ' + value + '; }';
		case 'shadow_color':
			return '.card { border-color: ' + value + '22; } ' +
				'.list-link:hover, .list-link:focus-visible, .card-action:hover, .card-action:focus-visible, .item-action:hover, .item-action:focus-visible, .link-form button:hover, .link-form button:focus-visible { box-shadow: 0 0 ' + scale(getConfig('shadow_blur'), 7, 40) + 'px ' + value + '; } ' +
				'.link-form input:focus, #search_input:focus { border-color: ' + value + '; box-shadow: 0 0 5px ' + value + '66; }';
		case 'shadow_blur':
			return '.list-link:hover, .list-link:focus-visible, .card-action:hover, .card-action:focus-visible, .item-action:hover, .item-action:focus-visible, .link-form button:hover, .link-form button:focus-visible { box-shadow: 0 0 ' + scale(value, 7, 40) + 'px ' + getConfig('shadow_color') + '; }';
		case 'highlight_round':
			return '.card, .list-link, .card-action, .item-action, .empty-state, .link-form, .link-form input, .link-form button, #search_input { border-radius: ' + scale(value, 1.1, 2, 0.35) + 'rem; }';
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

	if (key === 'number_top')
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
	var links = [];
	try {
		var raw = localStorage.getItem(PINNED_STORAGE_KEY);
		if (raw)
			links = JSON.parse(raw);
	} catch (e) {
		links = [];
	}

	if (!Array.isArray(links))
		links = [];

	var seen = {};
	var normalized = [];
	for (var i = 0; i < links.length; i++) {
		var link = sanitizePinnedLink(links[i]);
		if (link && !seen[link.url]) {
			seen[link.url] = true;
			normalized.push(link);
		}
	}

	if (JSON.stringify(normalized) !== JSON.stringify(links))
		savePinnedLinks(normalized);

	return normalized;
}

function savePinnedLinks(links) {
	localStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify(links));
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

function getIcon(url) {
	var icon = document.createElement('img');
	icon.className = 'link-icon';
	icon.alt = '';

	if (faviconCache[url]) {
		icon.src = faviconCache[url];
		return icon;
	}

	icon.src = '/_favicon/?pageUrl=' + encodeURIComponent(url) + '&size=16';
	icon.srcset = '/_favicon/?pageUrl=' + encodeURIComponent(url) + '&size=32 2x';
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
	list.className = 'list';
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
	list.className = 'list';
	if (links.length === 0) {
		list.appendChild(buildEmptyState('No top sites are available yet.'));
	} else {
		for (var i = 0; i < links.length; i++)
			list.appendChild(buildLinkItem(links[i], 'top'));
	}
	card.appendChild(list);
	return card;
}

function applySearchFilter(query) {
	query = (query || '').toLowerCase().trim();
	var items = document.querySelectorAll('.link-item');
	for (var i = 0; i < items.length; i++) {
		var haystack = items[i].getAttribute('data-search') || '';
		items[i].classList.toggle('search-hidden', !!query && haystack.indexOf(query) === -1);
	}
}

function renderMain() {
	var main = byId('main');
	main.innerHTML = '';

	var pinnedLinks = loadPinnedLinks();
	main.appendChild(renderPinnedCard(pinnedLinks));
	main.appendChild(renderTopCard([]));

	getTopSites(function(topLinks) {
		if (main.childNodes.length > 1)
			main.replaceChild(renderTopCard(topLinks), main.childNodes[1]);
		if (searchVisible)
			applySearchFilter(byId('search_input').value);
	});

	if (searchVisible)
		applySearchFilter(byId('search_input').value);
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

function getTimeInTimezone(tz, offsetMinutes) {
	var now = new Date();
	now.setMinutes(now.getMinutes() + offsetMinutes);
	try {
		var formatter = new Intl.DateTimeFormat('en-US', {
			timeZone: tz,
			hour: 'numeric',
			minute: '2-digit',
			hour12: true
		});
		var dayFormatter = new Intl.DateTimeFormat('en-US', {
			timeZone: tz,
			weekday: 'short'
		});
		return {
			time: formatter.format(now),
			day: dayFormatter.format(now),
			minutes: getMinutesInTimezone(tz, now)
		};
	} catch (e) {
		return { time: '\u2014', day: '', minutes: 0 };
	}
}

function getMinutesInTimezone(tz, date) {
	try {
		var parts = new Intl.DateTimeFormat('en-US', {
			timeZone: tz,
			hour: 'numeric',
			minute: 'numeric',
			hour12: false
		}).formatToParts(date);
		var h = 0;
		var m = 0;
		for (var i = 0; i < parts.length; i++) {
			if (parts[i].type === 'hour')
				h = parseInt(parts[i].value, 10);
			if (parts[i].type === 'minute')
				m = parseInt(parts[i].value, 10);
		}
		if (h === 24)
			h = 0;
		return h * 60 + m;
	} catch (e) {
		return 0;
	}
}

function formatHourLabel(h) {
	h = ((h % 24) + 24) % 24;
	if (h === 0)
		return '12a';
	if (h === 12)
		return '12p';
	if (h < 12)
		return h + 'a';
	return (h - 12) + 'p';
}

function getUtcOffset(tz, date) {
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
		var localMinutes = ((Y * 400 + M * 32 + D) * 1440) + h * 60 + m;
		var utcMinutes = ((date.getUTCFullYear() * 400 + (date.getUTCMonth() + 1) * 32 + date.getUTCDate()) * 1440) +
			date.getUTCHours() * 60 +
			date.getUTCMinutes();
		return localMinutes - utcMinutes;
	} catch (e) {
		return 0;
	}
}

function updateTicks(hoveredIndex) {
	var now = new Date();
	now.setMinutes(now.getMinutes() + tzOffsetMinutes);

	var hoveredTz = tzData[hoveredIndex].tz;
	var hoveredOffset = getUtcOffset(hoveredTz, now);
	var tickHours = [0, 3, 6, 9, 12, 15, 18, 21];

	for (var i = 0; i < tzData.length; i++) {
		var entry = tzData[i];
		var container = entry.ticksContainer;
		container.innerHTML = '';

		var thisOffset = getUtcOffset(entry.tz, now);
		var diffMinutes = thisOffset - hoveredOffset;

		for (var t = 0; t < tickHours.length; t++) {
			var hoveredMinute = tickHours[t] * 60;
			var localMinute = hoveredMinute + diffMinutes;
			localMinute = ((localMinute % 1440) + 1440) % 1440;

			var pct = (localMinute / 1439) * 100;

			var tick = document.createElement('div');
			tick.className = 'tz-tick';
			tick.style.left = pct + '%';
			container.appendChild(tick);

			var label = document.createElement('div');
			label.className = 'tz-tick-label';
			label.textContent = formatHourLabel(Math.floor(localMinute / 60));
			label.style.left = pct + '%';
			container.appendChild(label);
		}
	}
}

function renderTimezones() {
	var container = byId('timezones');
	container.innerHTML = '';
	tzData = [];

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

	for (var i = 1; i <= 4; i++) {
		var tz = getConfig('tz_' + i);
		var labelText = getConfig('tz_label_' + i);
		if (!tz || !labelText)
			continue;

		var isHome = i === homeIndex;
		var row = document.createElement('div');
		row.className = 'tz-row' + (isHome ? ' tz-row-home' : '');

		var labelEl = document.createElement('span');
		labelEl.className = 'tz-label';
		labelEl.textContent = labelText;
		if (isHome) {
			var badge = document.createElement('span');
			badge.className = 'tz-home-badge';
			badge.textContent = 'home';
			labelEl.appendChild(badge);
		}

		var barWrapper = document.createElement('div');
		barWrapper.className = 'tz-bar-wrapper';

		var timeDisplay = document.createElement('div');
		timeDisplay.className = 'tz-time-display';

		var barContainer = document.createElement('div');
		barContainer.className = 'tz-bar-container';

		var slider = document.createElement('input');
		slider.type = 'range';
		slider.className = 'tz-slider';
		slider.min = 0;
		slider.max = 1439;
		slider.step = 1;
		slider.setAttribute('data-tz', tz);
		slider.setAttribute('data-index', String(tzData.length));
		slider.setAttribute('aria-label', labelText + ' timezone slider');

		var ticksContainer = document.createElement('div');
		ticksContainer.className = 'tz-ticks';

		barContainer.appendChild(slider);
		barContainer.appendChild(ticksContainer);
		barWrapper.appendChild(timeDisplay);
		barWrapper.appendChild(barContainer);
		row.appendChild(labelEl);
		row.appendChild(barWrapper);
		container.appendChild(row);

		tzData.push({
			tz: tz,
			slider: slider,
			timeDisplay: timeDisplay,
			ticksContainer: ticksContainer
		});
	}

	function updateAllSliders() {
		for (var j = 0; j < tzData.length; j++) {
			var info = getTimeInTimezone(tzData[j].tz, tzOffsetMinutes);
			tzData[j].slider.value = info.minutes;
			tzData[j].timeDisplay.textContent = info.time + '  ' + info.day;
		}
	}

	for (var k = 0; k < tzData.length; k++) {
		(function(index) {
			var row = tzData[index].slider.closest('.tz-row');
			row.addEventListener('mouseenter', function() {
				container.classList.add('show-ticks');
				updateTicks(index);
			});
			row.addEventListener('mouseleave', function() {
				container.classList.remove('show-ticks');
			});
			tzData[index].slider.addEventListener('input', function() {
				var currentMinutes = getMinutesInTimezone(this.getAttribute('data-tz'), new Date());
				var sliderMinutes = parseInt(this.value, 10);
				var diff = sliderMinutes - currentMinutes;
				if (diff > 720) diff -= 1440;
				if (diff < -720) diff += 1440;
				tzOffsetMinutes = diff;
				updateAllSliders();
				tzData[index].slider.value = sliderMinutes;
				if (container.classList.contains('show-ticks'))
					updateTicks(index);
			});
			tzData[index].slider.addEventListener('dblclick', function() {
				tzOffsetMinutes = 0;
				updateAllSliders();
			});
		})(k);
	}

	updateAllSliders();

	if (tzInterval)
		clearInterval(tzInterval);
	tzInterval = setInterval(function() {
		if (tzOffsetMinutes === 0)
			updateAllSliders();
	}, 60000);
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
renderMain();
renderTimezones();
addAriaAttributes();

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

byId('search_input').addEventListener('input', function() {
	applySearchFilter(this.value);
});

byId('search_close').addEventListener('click', function() {
	showSearch(false);
});

byId('options_button').onclick = function() {
	showOptions(true);
	return false;
};

if (location.search === '?options')
	showOptions(true);
