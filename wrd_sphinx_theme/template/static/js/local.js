
(function(i,s,o,g,r,a,m){i['GoogleAnalyticsObject']=r;i[r]=i[r]||function(){
(i[r].q=i[r].q||[]).push(arguments)},i[r].l=1*new Date();a=s.createElement(o),
m=s.getElementsByTagName(o)[0];a.async=1;a.src=g;m.parentNode.insertBefore(a,m)
})(window,document,'script','//www.google-analytics.com/analytics.js','ga');

var keymap = {
    "example.com": "UA-xxxxxxxx-1"
};

if (document.location.hostname in keymap) {
    var gajs_id = keymap[document.location.hostname];
    ga('create', gajs_id, 'auto');
    ga('require', 'displayfeatures');
    ga('send', 'pageview');
}



$(document).ready(function() {
    // Add table-responsive around all tables
    $('table.docutils').wrap('<div class="table-responsive"></div>');
});
/*!
 * JavaScript Cookie v2.1.1
 * https://github.com/js-cookie/js-cookie
 *
 * Copyright 2006, 2015 Klaus Hartl & Fagner Brack
 * Released under the MIT license
 */
;(function (factory) {
	if (typeof define === 'function' && define.amd) {
		define(factory);
	} else if (typeof exports === 'object') {
		module.exports = factory();
	} else {
		var OldCookies = window.Cookies;
		var api = window.Cookies = factory();
		api.noConflict = function () {
			window.Cookies = OldCookies;
			return api;
		};
	}
}(function () {
	function extend () {
		var i = 0;
		var result = {};
		for (; i < arguments.length; i++) {
			var attributes = arguments[ i ];
			for (var key in attributes) {
				result[key] = attributes[key];
			}
		}
		return result;
	}

	function init (converter) {
		function api (key, value, attributes) {
			var result;
			if (typeof document === 'undefined') {
				return;
			}

			// Write

			if (arguments.length > 1) {
				attributes = extend({
					path: '/'
				}, api.defaults, attributes);

				if (typeof attributes.expires === 'number') {
					var expires = new Date();
					expires.setMilliseconds(expires.getMilliseconds() + attributes.expires * 864e+5);
					attributes.expires = expires;
				}

				try {
					result = JSON.stringify(value);
					if (/^[\{\[]/.test(result)) {
						value = result;
					}
				} catch (e) {}

				if (!converter.write) {
					value = encodeURIComponent(String(value))
						.replace(/%(23|24|26|2B|3A|3C|3E|3D|2F|3F|40|5B|5D|5E|60|7B|7D|7C)/g, decodeURIComponent);
				} else {
					value = converter.write(value, key);
				}

				key = encodeURIComponent(String(key));
				key = key.replace(/%(23|24|26|2B|5E|60|7C)/g, decodeURIComponent);
				key = key.replace(/[\(\)]/g, escape);

				return (document.cookie = [
					key, '=', value,
					attributes.expires && '; expires=' + attributes.expires.toUTCString(), // use expires attribute, max-age is not supported by IE
					attributes.path    && '; path=' + attributes.path,
					attributes.domain  && '; domain=' + attributes.domain,
					attributes.secure ? '; secure' : ''
				].join(''));
			}

			// Read

			if (!key) {
				result = {};
			}

			// To prevent the for loop in the first place assign an empty array
			// in case there are no cookies at all. Also prevents odd result when
			// calling "get()"
			var cookies = document.cookie ? document.cookie.split('; ') : [];
			var rdecode = /(%[0-9A-Z]{2})+/g;
			var i = 0;

			for (; i < cookies.length; i++) {
				var parts = cookies[i].split('=');
				var name = parts[0].replace(rdecode, decodeURIComponent);
				var cookie = parts.slice(1).join('=');

				if (cookie.charAt(0) === '"') {
					cookie = cookie.slice(1, -1);
				}

				try {
					cookie = converter.read ?
						converter.read(cookie, name) : converter(cookie, name) ||
						cookie.replace(rdecode, decodeURIComponent);

					if (this.json) {
						try {
							cookie = JSON.parse(cookie);
						} catch (e) {}
					}

					if (key === name) {
						result = cookie;
						break;
					}

					if (!key) {
						result[name] = cookie;
					}
				} catch (e) {}
			}

			return result;
		}

		api.set = api;
		api.get = function (key) {
			return api(key);
		};
		api.getJSON = function () {
			return api.apply({
				json: true
			}, [].slice.call(arguments));
		};
		api.defaults = {};

		api.remove = function (key, attributes) {
			api(key, '', extend(attributes, {
				expires: -1
			}));
		};

		api.withConverter = init;

		return api;
	}

	return init(function () {});
}));

// <affix-sidenav>
$(document).ready(function() {
  $('#sidebar-wrapper').affix({
  });
})
// </affix-sidenav>
/*!
 * jQuery.scrollTo
 * Copyright (c) 2007-2015 Ariel Flesler - aflesler<a>gmail<d>com | http://flesler.blogspot.com
 * Licensed under MIT
 * http://flesler.blogspot.com/2007/10/jqueryscrollto.html
 * @projectDescription Lightweight, cross-browser and highly customizable animated scrolling with jQuery
 * @author Ariel Flesler
 * @version 2.1.1
 */
;(function(factory) {
	'use strict';
	if (typeof define === 'function' && define.amd) {
		// AMD
		define(['jquery'], factory);
	} else if (typeof module !== 'undefined' && module.exports) {
		// CommonJS
		module.exports = factory(require('jquery'));
	} else {
		// Global
		factory(jQuery);
	}
})(function($) {
	'use strict';

	var $scrollTo = $.scrollTo = function(target, duration, settings) {
		return $(window).scrollTo(target, duration, settings);
	};

	$scrollTo.defaults = {
		axis:'xy',
		duration: 0,
		limit:true
	};

	function isWin(elem) {
		return !elem.nodeName ||
			$.inArray(elem.nodeName.toLowerCase(), ['iframe','#document','html','body']) !== -1;
	}		

	$.fn.scrollTo = function(target, duration, settings) {
		if (typeof duration === 'object') {
			settings = duration;
			duration = 0;
		}
		if (typeof settings === 'function') {
			settings = { onAfter:settings };
		}
		if (target === 'max') {
			target = 9e9;
		}

		settings = $.extend({}, $scrollTo.defaults, settings);
		// Speed is still recognized for backwards compatibility
		duration = duration || settings.duration;
		// Make sure the settings are given right
		var queue = settings.queue && settings.axis.length > 1;
		if (queue) {
			// Let's keep the overall duration
			duration /= 2;
		}
		settings.offset = both(settings.offset);
		settings.over = both(settings.over);

		return this.each(function() {
			// Null target yields nothing, just like jQuery does
			if (target === null) return;

			var win = isWin(this),
				elem = win ? this.contentWindow || window : this,
				$elem = $(elem),
				targ = target, 
				attr = {},
				toff;

			switch (typeof targ) {
				// A number will pass the regex
				case 'number':
				case 'string':
					if (/^([+-]=?)?\d+(\.\d+)?(px|%)?$/.test(targ)) {
						targ = both(targ);
						// We are done
						break;
					}
					// Relative/Absolute selector
					targ = win ? $(targ) : $(targ, elem);
					if (!targ.length) return;
					/* falls through */
				case 'object':
					// DOMElement / jQuery
					if (targ.is || targ.style) {
						// Get the real position of the target
						targ = $(targ);
						if (!targ.length) return;
						toff = targ.offset();
						if (!toff) return;
					}
			}

			var offset = $.isFunction(settings.offset) && settings.offset(elem, targ) || settings.offset;

			$.each(settings.axis.split(''), function(i, axis) {
				var Pos	= axis === 'x' ? 'Left' : 'Top',
					pos = Pos.toLowerCase(),
					key = 'scroll' + Pos,
					prev = $elem[key](),
					max = $scrollTo.max(elem, axis);

				if (toff) {// jQuery / DOMElement
					attr[key] = toff[pos] + (win ? 0 : prev - $elem.offset()[pos]);

					// If it's a dom element, reduce the margin
					if (settings.margin) {
						attr[key] -= parseInt(targ.css('margin'+Pos), 10) || 0;
						attr[key] -= parseInt(targ.css('border'+Pos+'Width'), 10) || 0;
					}

					attr[key] += offset[pos] || 0;

					if (settings.over[pos]) {
						// Scroll to a fraction of its width/height
						attr[key] += targ[axis === 'x'?'width':'height']() * settings.over[pos];
					}
				} else {
					var val = targ[pos];
						if (val == null) return;
					// Handle percentage values
						attr[key] = typeof val === 'string' && val.slice(-1) === '%' ?
						parseFloat(val) / 100 * max
						: val;
				}

				// Number or 'number'
				if (settings.limit && /^\d+$/.test(attr[key])) {
					// Check the limits
					attr[key] = attr[key] <= 0 ? 0 : Math.min(attr[key], max);
				}

				// Don't waste time animating, if there's no need.
				if (!i && settings.axis.length > 1) {
					if (prev === attr[key]) {
						// No animation needed
						attr = {};
					} else if (queue) {
						// Intermediate animation
						animate(settings.onAfterFirst);
						// Don't animate this axis again in the next iteration.
						attr = {};
					}
				}
			});

			animate(settings.onAfter);

			function animate(callback) {
				var opts = $.extend({}, settings, {
					// The queue setting conflicts with animate()
					// Force it to always be true
					queue: true,
					duration: duration,
					complete: callback && function() {
						callback.call(elem, targ, settings);
					}
				});
				$elem.animate(attr, opts);
			}
		});
	};

	// Max scrolling position, works on quirks mode
	// It only fails (not too badly) on IE, quirks mode.
	$scrollTo.max = function(elem, axis) {
		var Dim = axis === 'x' ? 'Width' : 'Height',
			scroll = 'scroll'+Dim;

		if (!isWin(elem))
			return elem[scroll] - $(elem)[Dim.toLowerCase()]();

		var size = 'client' + Dim,
			doc = elem.ownerDocument || elem.document,
			html = doc.documentElement,
			body = doc.body;

		return Math.max(html[scroll], body[scroll]) - Math.min(html[size], body[size]);
	};

	function both(val) {
		return $.isFunction(val) || $.isPlainObject(val) ? val : { top:val, left:val };
	}

	// Add special hooks so that window scroll properties can be animated
	$.Tween.propHooks.scrollLeft = 
	$.Tween.propHooks.scrollTop = {
		get: function(t) {
			return $(t.elem)[t.prop]();
		},
		set: function(t) {
			var curr = this.get(t);
			// If interrupt is true and user scrolled, stop animating
			if (t.options.interrupt && t._last && t._last !== curr) {
				return $(t.elem).stop();
			}
			var next = Math.round(t.now);
			// Don't waste CPU
			// Browsers don't render floating point scroll
			if (curr !== next) {
				$(t.elem)[t.prop](next);
				t._last = this.get(t);
			}
		}
	};

	// AMD requirement
	return $scrollTo;
});
(function ($) {

    $.fn.isOnScreen = function(x, y){

        if(x == null || typeof x == 'undefined') x = 1;
        if(y == null || typeof y == 'undefined') y = 1;

        var win = $(window);

        var viewport = {
            top : win.scrollTop(),
            left : win.scrollLeft()
        };
        viewport.right = viewport.left + win.width();
        viewport.bottom = viewport.top + win.height();

        var height = this.outerHeight();
        var width = this.outerWidth();

        if(!width || !height){
            return false;
        }

        var bounds = this.offset();
        bounds.right = bounds.left + width;
        bounds.bottom = bounds.top + height;

        var visible = (!(viewport.right < bounds.left || viewport.left > bounds.right || viewport.bottom < bounds.top || viewport.top > bounds.bottom));

        if(!visible){
            return false;
        }

        var deltas = {
            top : Math.min( 1, ( bounds.bottom - viewport.top ) / height),
            bottom : Math.min(1, ( viewport.bottom - bounds.top ) / height),
            left : Math.min(1, ( bounds.right - viewport.left ) / width),
            right : Math.min(1, ( viewport.right - bounds.left ) / width)
        };

        return (deltas.left * deltas.right) >= x && (deltas.top * deltas.bottom) >= y;

    };

})(jQuery);


"use strict";

function navbar_scrollto(node) {
    var sidebar = $('#sidebar-wrapper').first()[0];
    if (!sidebar) return;

    var navbar = $(sidebar).find('div.sidebar').first()[0];
    var $node = $(node).first();
    if (!navbar || !$node.length || !document.documentElement.contains($node[0])) return;
    if (!$node.offset() || !$(navbar).is(':visible')) return;
    if (typeof $.fn.scrollTo !== 'function' || typeof $.fn.isOnScreen !== 'function') return;

    if (!$node.isOnScreen()) {
        $(sidebar).scrollTo($node, {
            axis: 'y',
            offset: { top: -100 }
        });
    }
}
function navbar_update(nodeurl) {

    // console.log('navbar_update', nodeurl);

    if (typeof nodeurl !== 'string' || nodeurl.length < 2 || nodeurl.charAt(0) !== '#') {
        return;
    }
    if (nodeurl.match('^#index-[0-9]+')) {
        return;
    }
    var targetId;
    try {
        targetId = decodeURIComponent(nodeurl.slice(1));
    } catch (error) {
        return;
    }
    if (!document.getElementById(targetId)) return;

    var content = $('#content-wrapper');
    var navbar = $('#sidebar-wrapper').find('div.sidebar').first()[0];
    ($(content)
        .find('a.headerlink.youarehere')
        .removeClass('youarehere')
        .text('¶')
    );
    ($('#navbar-top')
        .find('a.youarehere')
        .removeClass('youarehere')
    );
    ($('#navbar-top')
        .find('li.youarehere')
        .removeClass('youarehere')
    );
    var selectedlink = $(navbar)
        .find('a.youarehere');
    selectedlink
        .removeClass('youarehere');
    selectedlink.parent()
        .removeClass('youarehere');

    if (nodeurl) {
        var headerlink = $(content).find('a.headerlink').filter(function() {
            return this.hash === nodeurl;
        });
        headerlink
            .addClass('youarehere')
            .text('⬅');
        headerlink.parent()
            .addClass('youarehere');

        var toplink = $('#navbar-top')
            .find('a.reference.internal').filter(function() {
                return this.hash === nodeurl;
            });
        toplink
            .addClass('youarehere');
        toplink.parent()
            .addClass('youarehere');

        var navbarlink = $(navbar)
            .find('a').filter(function() {
                return this.hash === nodeurl;
            }).first();

        if (navbarlink.length) {
            navbarlink
                .addClass('youarehere');
            navbarlink.parent()
                .addClass('youarehere');
            // console.log(navbarlink);
            try {
                navbar_scrollto(navbarlink.first()); // # navbar a.youarehere
            } catch(e) {
               
                console.log('navbar_scrollto(navbarlink.first()): err');
                console.log(e);
            }
        } else {
            console.log("nodeurl not found");
            console.log(nodeurl);
        }
    } else {
        console.log("nodeurl is false");
        console.log(nodeurl);
    }
}

function navbar__remap_sphinx_toc_links() {
    var content = $('#content-wrapper');
    ($(content)
        .find('a.headerlink')
        .map(function(i, node) {
            // console.log(i, node);
            $(node.previousSibling).attr('href', $(node).attr('href'));
        })
    );
}

function navbar__add_top_button() {
    ($('<button type="button" class="toplink navbar-toggle"><a href="#" title="Top"><span>^</span></a></button>')
     .appendTo('body'));
}

function navbar_init() {
    // Basicstrap's placeholder target is not a valid jQuery selector.
    $('[data-toggle="dropdown"][data-target="#"]').removeAttr('data-target');
    // require('jquery.scrollto')
    //var scriptstr = '<script src="https://cdn.jsdelivr.net/jquery.scrollto/2.1.0/jquery.scrollTo.min.js"></script>';
    //$(scriptstr).appendTo("head");
    navbar_update(window.location.hash);

    navbar__remap_sphinx_toc_links();
    navbar__add_top_button();

    function _updatenavbar(hash) {
        // console.log(e); // e.newURL , e.oldURL
        var loc_hash_url = hash || window.location.hash;
        // console.log(loc_hash_url);
        if (loc_hash_url != false) {
            navbar_update(loc_hash_url);
        };
    }

    window.addEventListener('hashchange', function(e) {
        _updatenavbar();
    }, false);

    document.addEventListener('click', function(e) {
        var e = window.e || e;
        if (e.target.tagName !== 'A') {
            return
        }
        // TODO: skip extra-page links
        // a.headerlink
        // a.internal
        _updatenavbar(e.target.hash);
    }, false);
}


$(document).ready(navbar_init);


/**
 * linkstyles.js - Shorten URLs
 */

/**
 * Strip ^https:// from links
 * @param {Number} i - positional index from a map expression
 * @param {HTMLElement} - link element to modify
 */
function striphttps(i, link) {
    if (link.text.startsWith('https://')) { link.text = link.text.substring(8); }
}

/**
 * Strip 'en.wikipedia.org/wiki/[Category:?]' from links and,
 * move 'Wikipedia:' and 'WikipediaCategory:' into the link if present
 * @param {Number} i - positional index from a map expression
 * @param {HTMLElement} - link element to modify
 */
function stripenwikipedia(i, link) {
    if (link.text.startsWith('en.wikipedia.org/wiki/')) {
        if (link.text.startsWith('en.wikipedia.org/wiki/Category:')) {
            link.text = "Wikipedia Category: " + link.text.substring(31);
        } else {
            link.text = "Wikipedia: " + link.text.substring(22);
        }
        var l = $(link);
        l.addClass('linkShortened');
        var prevText = l[0].parentElement.childNodes[0];
        if ((prevText.textContent === "Wikipedia: ") ||
            (prevText.textContent === "WikipediaCategory: ")) {
            if (!(prevText.classList)) {
                $(prevText).wrap('<div class="shortenText hidden"></div>');
            } else if (prevText.classList.contains("shortenText")) {
                $(prevText).addClass("hidden");
            }
        }
    }
}

/**
 * Shorten links with striphttps and stripenwikipedia
 */
function shortenLinks() {
    var links = $('a.reference.external');
    links.each(function(i, link) {
        if ((link.text.startsWith('https://') ||
             link.text.startsWith('en.wikipedia.org/wiki/')) &&
            $(link).data('originalLinkHTML') === undefined) {
            $(link).data('originalLinkHTML', link.innerHTML);
        }
    });
    links.map(striphttps);
    links.map(stripenwikipedia);
}

/**
 * Perform the inverse of shorten links
 */
function unshortenLinks() {
    $('div.shortenText').removeClass('hidden');
    $('a.reference.external').each(function(i, link) {
        var original = $(link).data('originalLinkHTML');
        if (original !== undefined) {
            link.innerHTML = original;
            $(link).removeClass('linkShortened');
        }
    });
}

/* see: newtab.js for cookie-state-conditional init
$(document).ready(function() {
    shortenLinks();
}) */

/* end linkstypes.js */


// newtab.js
//
// Requires
// * jQuery: https://github.com/jquery/jquery
// * js-cookie: https://github.com/js-cookie/js-cookie
//
// References
// * https://mathiasbynens.github.io/rel-noopener/
//
// License: MIT LICENSE
$(document).ready(function() {


  var options;
  var options_cookie_json = Cookies.getJSON('options');
  if (options_cookie_json === undefined) {
    var options_defaults = {
      'open_in_new_tab': true,
      'show_visited_links': true,
      'shorten_links': true
    };
    options = options_defaults;
  } else {
    options = options_cookie_json;
  }
  console.log('options:');
  console.log(options);

  function match_external_url_elem(elem) {
    var elem = $(elem);
    if (elem === undefined) {
      return false;
    }
    var url = elem.attr('href');
    if (url === undefined) {
      return false;
    }
    var relstr = elem.attr('rel');
    var rels = [];
    if (relstr !== undefined) {
      rels = relstr.split(' ');
    }
    // skip rel="noreferrer" (because window.open)
    if (rels.indexOf('noreferrer') !== -1)
    {
      return false;
    }
    if (
      (   elem.attr('target') === '_blank')
      || (rels.indexOf('noopener') > -1)
      || (rels.indexOf('external') !== -1)
      || (elem.hasClass('external'))  // [sphinx,]
      || (url.substring(0,8) === 'http://')
      || (url.substring(0,9) === 'https://')
      || (url.substring(0,3) === '//')
      || (url.substring(0,7) === 'ftp://')
      || (url.substring(0,7) === 'svn://')
      || (url.substring(0,7) === 'git://')
    ) {
        return true;
    }
    return false;
  }
  $(document).on('click', 'a', function(e) {
    if (options['open_in_new_tab']) {
      if (match_external_url_elem(this)) {
        var url = $(this).attr('href');
        e.preventDefault();
        window.open(url, '_blank', 'noopener');
      }
    }
  });

  function create_stylesheet() {
    var css = document.createElement('style');
    css.id = 'newtabcss';
    css.type = 'text/css';
    $('head').append(css);
    return css.sheet;
  }

  var stylesheet = create_stylesheet();

  // show_visited_links
  var localstate = { };
  function set_showvisitedcss() {
    document.documentElement.setAttribute('data-show-visited-links', String(options['show_visited_links']));
    if (options['show_visited_links'] === true) {
      localstate['show_visited_links/a:visited/color'] = (
        stylesheet.insertRule('a:visited { color: #551A8B !important; }',
                             stylesheet.cssRules.length)
      );
    } else {
      var ruleidx = localstate['show_visited_links/a:visited/color'];
      if (ruleidx !== undefined) {
        if (stylesheet.cssRules) {
          if (stylesheet.cssRules.length) {
            stylesheet.deleteRule(ruleidx);
          }
        } else { // IE < 9
          if (stylesheet.rules.length) {
            stylesheet.removeRule(ruleidx);
          }
        }
      }
      localstate['show_visited_links/a:visited/color'] = undefined;
    }
  }
  set_showvisitedcss();

  window.initLinkSettings = function(panel) {
    if (panel.querySelector('[data-link-setting]')) return;
    [
      { key: 'open_in_new_tab', label: 'Open links in a new tab' },
      { key: 'show_visited_links', label: 'Show visited links' },
      { key: 'shorten_links', label: 'Shorten links' }
    ].forEach(function(setting) {
      var label = document.createElement('label');
      label.className = 'theme-settings-link';
      var checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.setAttribute('data-link-setting', setting.key);
      checkbox.checked = options[setting.key];
      label.appendChild(checkbox);
      label.appendChild(document.createTextNode(setting.label));
      panel.appendChild(label);

      checkbox.addEventListener('change', function() {
        options[setting.key] = checkbox.checked;
        Cookies.set('options', options);
        $('[data-link-setting="' + setting.key + '"]').prop('checked', checkbox.checked);
        if (setting.key === 'show_visited_links') set_showvisitedcss();
        if (setting.key === 'shorten_links') {
          if (checkbox.checked) shortenLinks();
          else unshortenLinks();
        }
      });
    });
  };
  document.querySelectorAll('.theme-settings-panel').forEach(window.initLinkSettings);
  if (options['shorten_links'] === true) {
    shortenLinks();
  }

});

(function() {
    "use strict";

    var storagePrefix = 'wrd-sphinx-theme-sidebar-';
    var themeStorageKey = 'wrd-sphinx-theme-color-mode';
    var widenTablesStorageKey = 'wrd-sphinx-theme-widen-all-tables';
    var darkThemeMediaQuery = '(prefers-color-scheme: dark)';
    var darkThemeMediaRules = [];
    var themePreference = 'system';
    var collapsedWidth = 32;
    var displaySettings = [
        { key: 'width', label: 'Width', defaultValue: 'wide',
            options: ['Full', 'Wide', 'Middle', 'Narrow'] },
        { key: 'alignment', label: 'Content alignment', defaultValue: 'left',
            options: ['Left', 'Center', 'Right'] },
        { key: 'line-height', label: 'Line-height', defaultValue: 'middle',
            options: ['Wide', 'Middle', 'Compact'] },
        { key: 'font-size', label: 'Font size', defaultValue: 'medium',
            options: ['Small', 'Medium', 'Large', 'X-large'] },
        { key: 'font-family', label: 'Font family', defaultValue: 'default',
            options: ['Default', 'Monospace', 'Serif', 'Computer Modern'] }
    ];
    var displayPreferences = {};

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

    function setDisplayPreference(setting, value, persist) {
        if (setting.key === 'font-family' && value === 'computer modern') {
            loadComputerModern();
        }
        displayPreferences[setting.key] = value;
        document.documentElement.setAttribute('data-theme-reader-' + setting.key, value);
        document.querySelectorAll('[data-theme-reader-setting="' + setting.key + '"]').forEach(function(button) {
            button.setAttribute('aria-pressed', String(button.getAttribute('data-value') === value));
        });
        if (persist) writeStorage('wrd-sphinx-theme-reader-' + setting.key, value);
    }

    function loadComputerModern() {
        if (document.getElementById('wrd-computer-modern-font')) return;
        var stylesheet = document.createElement('link');
        stylesheet.id = 'wrd-computer-modern-font';
        stylesheet.rel = 'stylesheet';
        stylesheet.href = 'https://cdn.jsdelivr.net/gh/vsalvino/computer-modern@main/fonts/serif.css';
        stylesheet.addEventListener('error', function() {
            console.warn('wrd_sphinx_theme: Computer Modern stylesheet could not be loaded; using serif fallback.');
            stylesheet.remove();
        });
        document.head.appendChild(stylesheet);
    }

    function addDisplaySettings(settingsPanel) {
        if (settingsPanel.querySelector('[data-theme-reader-setting]')) return;
        displaySettings.forEach(function(setting) {
            var group = document.createElement('div');
            group.className = 'theme-settings-display-group';
            group.setAttribute('role', 'group');
            group.setAttribute('aria-label', setting.label);
            var label = document.createElement('span');
            label.className = 'theme-settings-display-label';
            label.textContent = setting.label;
            group.appendChild(label);
            var options = document.createElement('div');
            options.className = 'theme-settings-display-options';
            setting.options.forEach(function(option) {
                var value = option.toLowerCase();
                var button = document.createElement('button');
                button.type = 'button';
                button.textContent = option;
                button.setAttribute('data-theme-reader-setting', setting.key);
                button.setAttribute('data-value', value);
                button.setAttribute('aria-pressed', String(displayPreferences[setting.key] === value));
                button.addEventListener('click', function() {
                    setDisplayPreference(setting, value, true);
                });
                options.appendChild(button);
            });
            group.appendChild(options);
            settingsPanel.appendChild(group);
        });
    }

    function setWidenAllTables(enabled, persist) {
        document.documentElement.setAttribute('data-theme-widen-all-tables', String(enabled));
        document.querySelectorAll('[data-widen-all-tables]').forEach(function(checkbox) {
            checkbox.checked = enabled;
        });
        if (persist) writeStorage(widenTablesStorageKey, String(enabled));
    }

    function addTableSettings(settingsPanel) {
        if (settingsPanel.querySelector('[data-widen-all-tables]')) return;
        var label = document.createElement('label');
        label.className = 'theme-settings-link';
        var checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.setAttribute('data-widen-all-tables', '');
        checkbox.checked = document.documentElement.getAttribute('data-theme-widen-all-tables') === 'true';
        checkbox.addEventListener('change', function() {
            setWidenAllTables(checkbox.checked, true);
        });
        label.appendChild(checkbox);
        label.appendChild(document.createTextNode('Widen all tables'));
        settingsPanel.appendChild(label);
    }

    setWidenAllTables(readStorage(widenTablesStorageKey) === 'true', false);

    displaySettings.forEach(function(setting) {
        var saved = readStorage('wrd-sphinx-theme-reader-' + setting.key);
        var supported = setting.options.some(function(option) {
            return option.toLowerCase() === saved;
        });
        setDisplayPreference(setting, supported ? saved : setting.defaultValue, false);
    });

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
            addDisplaySettings(settingsPanel);
            addTableSettings(settingsPanel);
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