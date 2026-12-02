(function() {
    "use strict";

    var storagePrefix = 'wrd-sphinx-theme-sidebar-';
    var themeStorageKey = 'wrd-sphinx-theme-color-mode';
    var darkThemeMediaQuery = '(prefers-color-scheme: dark)';
    var darkThemeMediaRules = [];
    var themePreference = 'system';
    var collapsedWidth = 32;

    function readStorage(key) {
        try {
            return window.localStorage.getItem(key);
        } catch (error) {
            return null;
        }
    }

    function writeStorage(key, value) {
        try {
            window.localStorage.setItem(key, value);
        } catch (error) {
            return;
        }
    }

    function collectDarkThemeMediaRules() {
        function collect(rules) {
            Array.prototype.forEach.call(rules, function(rule) {
                if (rule.media && rule.media.mediaText.replace(/\s+/g, '') ===
                    '(prefers-color-scheme:dark)') {
                    darkThemeMediaRules.push(rule);
                } else if (rule.cssRules) {
                    collect(rule.cssRules);
                }
            });
        }

        Array.prototype.forEach.call(document.styleSheets, function(stylesheet) {
            try {
                collect(stylesheet.cssRules);
            } catch (error) {
                return;
            }
        });
    }

    function setThemePreference(mode, persist) {
        var supportedModes = ['system', 'light', 'dark', 'darker'];
        if (supportedModes.indexOf(mode) === -1) mode = 'system';

        themePreference = mode;
        document.documentElement.setAttribute('data-theme', mode);

        var mediaText = mode === 'system' ? darkThemeMediaQuery : mode === 'light' ? 'not all' : 'all';
        darkThemeMediaRules.forEach(function(rule) {
            rule.media.mediaText = mediaText;
        });

        function updateOledClass() {
            if (document.body) {
                document.body.classList.toggle('theme-oled', themePreference === 'darker');
            }
        }

        if (document.body) {
            updateOledClass();
        } else {
            document.addEventListener('DOMContentLoaded', updateOledClass, { once: true });
        }

        if (persist) writeStorage(themeStorageKey, mode);
        document.querySelectorAll('[data-theme-selector]').forEach(function(select) {
            select.value = mode;
        });
    }

    function addThemeSelector(settingsPanel) {
        if (settingsPanel.querySelector('[data-theme-selector]')) return;

        var label = document.createElement('label');
        label.className = 'theme-settings-theme';
        label.appendChild(document.createTextNode('Theme'));

        var select = document.createElement('select');
        select.setAttribute('data-theme-selector', '');
        select.setAttribute('aria-label', 'Theme');
        [
            { value: 'system', label: 'System' },
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
            { value: 'darker', label: 'Darker' }
        ].forEach(function(option) {
            var optionElement = document.createElement('option');
            optionElement.value = option.value;
            optionElement.textContent = option.label;
            select.appendChild(optionElement);
        });

        select.value = themePreference;
        select.addEventListener('change', function() {
            setThemePreference(select.value, true);
        });
        label.appendChild(select);
        settingsPanel.appendChild(label);
    }

    collectDarkThemeMediaRules();
    setThemePreference(readStorage(themeStorageKey), false);

    function isMobile() {
        return window.matchMedia('(max-width: 767px)').matches;
    }

    function initSidebarControls() {
        var content = document.getElementById('content-wrapper');
        if (!content || !content.parentElement) return;

        var row = content.parentElement;
        var sidebars = Array.prototype.filter.call(row.children, function(child) {
            if (child === content) return false;
            return child.id === 'sidebar-wrapper' ||
                child.id === 'sidebar-right' ||
                child.hasAttribute('data-theme-sidebar') ||
                Boolean(child.querySelector('.sidebar'));
        });
        if (!sidebars.length) return;

        row.classList.add('theme-sidebar-layout');
        if (row.parentElement) {
            row.parentElement.classList.add('theme-sidebar-layout-container');
        }

        var navigation = document.querySelector('#navbar-top ul.navbar-nav.navbar-right') ||
            document.querySelector('#navbar-top ul.nav');
        function addSettingsMenu(parent, tagName) {
            if (!parent || parent.querySelector('.theme-settings-menu')) return;
            var menuItem = document.createElement(tagName);
            menuItem.className = 'theme-settings-menu';

            var details = document.createElement('details');
            var summary = document.createElement('summary');
            var twistie = document.createElement('span');
            twistie.className = 'theme-settings-twistie';
            twistie.setAttribute('aria-hidden', 'true');
            if (tagName === 'div') {
                var heading = document.createElement('h3');
                //var gear = document.createElement('span');
                //gear.className = 'theme-settings-gear';
                //gear.setAttribute('aria-hidden', 'true');
                //gear.textContent = '\u2699\uFE0F';
                heading.appendChild(twistie);
                heading.appendChild(document.createTextNode('Settings'));
                //heading.appendChild(gear);
                summary.appendChild(heading);
            } else {
                summary.appendChild(twistie);
                summary.appendChild(document.createTextNode(' Settings'));
            }
            details.appendChild(summary);

            var settingsPanel = document.createElement('div');
            settingsPanel.className = 'theme-settings-panel';
            settingsPanel.setAttribute('role', 'group');
            settingsPanel.setAttribute('aria-label', 'Settings');
            details.appendChild(settingsPanel);
            menuItem.appendChild(details);
            parent.appendChild(menuItem);

            details.addEventListener('keydown', function(event) {
                if (event.key === 'Escape') {
                    details.open = false;
                    summary.focus();
                }
            });
        }
        addSettingsMenu(navigation, 'li');
        var leftSidebar = sidebars.find(function(sidebar) {
            return Array.prototype.indexOf.call(row.children, sidebar) <
                Array.prototype.indexOf.call(row.children, content);
        });
        if (leftSidebar) addSettingsMenu(leftSidebar.querySelector('.sidebar'), 'div');
        var settingsPanels = Array.prototype.slice.call(
            document.querySelectorAll('.theme-settings-panel')
        );

        var states = [];
        var contentIndex = Array.prototype.indexOf.call(row.children, content);

        sidebars.forEach(function(sidebar) {
            if (sidebar.querySelector('.theme-sidebar-resize-handle')) return;
            var sidebarIndex = Array.prototype.indexOf.call(row.children, sidebar);
            var side = sidebarIndex < contentIndex ? 'left' : 'right';
            var widthKey = storagePrefix + side + '-width';
            var openKey = storagePrefix + side + '-open';

            sidebar.setAttribute('data-theme-sidebar-position', side);
            sidebar.classList.remove('hidden-xs');
            if (!sidebar.id) sidebar.id = 'theme-sidebar-' + side;

            var sidebarContent = sidebar.querySelector('.sidebar');
            if (sidebarContent) sidebarContent.classList.remove('hidden-xs');

            var width = sidebar.getBoundingClientRect().width || row.clientWidth * 0.25;
            var storedWidth = parseFloat(readStorage(widthKey));
            if (isFinite(storedWidth) && storedWidth > 0) width = storedWidth;

            var state = {
                side: side,
                sidebar: sidebar,
                width: width,
                open: true,
                handle: null,
                toggleButtons: [],
                drag: null,
                ignoreNextClick: false
            };

            var handle = document.createElement('button');
            handle.type = 'button';
            handle.className = 'theme-sidebar-resize-handle';
            handle.setAttribute('data-theme-sidebar-handle', side);
            handle.setAttribute('aria-controls', sidebar.id);
            handle.setAttribute('aria-label', 'Toggle ' + side + ' sidebar');
            handle.setAttribute('aria-expanded', 'true');
            handle.title = 'Drag to resize. Click to hide or show.';
            sidebar.appendChild(handle);
            state.handle = handle;

            settingsPanels.forEach(function(settingsPanel) {
                var toggleButton = document.createElement('button');
                toggleButton.type = 'button';
                toggleButton.setAttribute('data-theme-sidebar-toggle', side);
                toggleButton.setAttribute('aria-controls', sidebar.id);
                settingsPanel.appendChild(toggleButton);
                state.toggleButtons.push(toggleButton);
                toggleButton.addEventListener('click', function() {
                    setOpen(!state.open, true);
                });
            });

            function setWidth(nextWidth, persist) {
                var maxWidth = Math.min(520, Math.max(180, row.clientWidth - 340));
                state.width = Math.max(180, Math.min(maxWidth, nextWidth));
                row.style.setProperty('--theme-' + side + '-sidebar-width', state.width + 'px');
                if (persist) writeStorage(widthKey, String(state.width));
            }

            function setOpen(open, persist) {
                state.open = open;
                sidebar.classList.toggle('theme-sidebar-collapsed', !open);
                sidebar.classList.toggle('theme-sidebar-mobile-open', open && isMobile());
                row.style.setProperty(
                    '--theme-' + side + '-sidebar-width',
                    open ? state.width + 'px' : collapsedWidth + 'px'
                );
                if (sidebarContent) sidebarContent.setAttribute('aria-hidden', String(!open));
                handle.setAttribute('aria-expanded', String(open));
                state.toggleButtons.forEach(function(toggleButton) {
                    toggleButton.textContent = (open ? 'Hide ' : 'Show ') + side + ' sidebar';
                    toggleButton.setAttribute('aria-pressed', String(open));
                });
                if (persist) writeStorage(openKey, String(open));
            }

            state.setOpen = setOpen;
            state.setWidth = setWidth;
            states.push(state);

            var savedOpen = readStorage(openKey);
            setOpen(savedOpen === null ? !isMobile() : savedOpen === 'true', false);

            handle.addEventListener('pointerdown', function(event) {
                if (isMobile()) return;
                if (typeof event.button === 'number' && event.button !== 0) return;
                event.preventDefault();
                state.drag = {
                    pointerId: event.pointerId,
                    startX: event.clientX,
                    startWidth: state.open ? state.width : collapsedWidth,
                    moved: false
                };
                if (handle.setPointerCapture) {
                    try {
                        handle.setPointerCapture(event.pointerId);
                    } catch (error) {}
                }
            });

            window.addEventListener('pointermove', function(event) {
                if (!state.drag || state.drag.pointerId !== event.pointerId) return;
                var delta = event.clientX - state.drag.startX;
                if (side === 'right') delta = -delta;
                if (Math.abs(delta) > 3) state.drag.moved = true;
                if (state.drag.moved) {
                    if (!state.open) setOpen(true, true);
                    setWidth(state.drag.startWidth + delta, false);
                }
            });

            window.addEventListener('pointerup', function(event) {
                if (!state.drag || state.drag.pointerId !== event.pointerId) return;
                state.ignoreNextClick = state.drag.moved;
                if (state.drag.moved) writeStorage(widthKey, String(state.width));
                state.drag = null;
                window.setTimeout(function() {
                    state.ignoreNextClick = false;
                }, 0);
            });

            window.addEventListener('pointercancel', function() {
                state.drag = null;
            });

            handle.addEventListener('click', function(event) {
                if (state.ignoreNextClick) {
                    event.preventDefault();
                    event.stopPropagation();
                    state.ignoreNextClick = false;
                    return;
                }
                setOpen(!state.open, true);
            });

            handle.addEventListener('keydown', function(event) {
                if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
                event.preventDefault();
                var delta = event.key === 'ArrowRight' ? 16 : -16;
                if (side === 'right') delta = -delta;
                setOpen(true, true);
                setWidth(state.width + delta, true);
            });
        });

        settingsPanels.forEach(function(settingsPanel) {
            addThemeSelector(settingsPanel);
            if (window.initLinkSettings) window.initLinkSettings(settingsPanel);
        });

        window.addEventListener('resize', function() {
            states.forEach(function(state) {
                state.sidebar.classList.toggle(
                    'theme-sidebar-mobile-open',
                    state.open && isMobile()
                );
            });
        });
    }

    window.initSidebarControls = initSidebarControls;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initSidebarControls);
    } else {
        initSidebarControls();
    }
})();