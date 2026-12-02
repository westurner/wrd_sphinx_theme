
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

