/**
 * Hugo Zen — Client Enhancements (Zero Dependencies)
 *
 * Modules:
 *   1. Theme Mode & Lazy Utterances Comments
 *   2. Homepage Section Filter Tabs (?tab= URL sync)
 *   3. Editorial Content Enhancements (bare URLs, tables, media, deep links, overflow fade)
 *   4. Scroll-Spy TOC (Desktop Piano-Key Sidebar & Mobile Sticky Bar)
 *   5. 5-Year Writing Activity Heatmap
 *   6. Cmd/Ctrl+K Command Palette & Full-Text Search
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'hugo-zen-mode';
  var DEFAULTS = {
    navHome: 'Home',
    navHomeHint: 'Archive',
    sectionPost: 'Posts',
    sectionNote: 'Notes',
    navTags: 'All Tags',
    navAbout: 'About',
    searchAriaCtrl: 'Search (Ctrl+K)',
    searchTitleCtrl: 'Search & Jump (Ctrl+K)',
    searchQuickJump: 'Quick Jump',
    searchRecent: 'Recent Posts',
    searchResults: 'Results',
    searchTotalTpl: '{count} posts',
    searchFoundTpl: '{count} matches',
    searchFoundTopTpl: '{count} matches · top 20',
    searchEmptyTpl: 'No results for "{query}"',
    searchBrowseTags: 'Browse all tags →',
    themeToLight: 'Switch to Light Mode',
    themeToDark: 'Switch to Dark Mode',
    themeHint: 'Theme',
    copyHeadingLink: 'Copy section link',
    commentsFallbackPrefix: 'Comments failed to load · ',
    commentsFallbackLink: 'Discuss on GitHub Issues ↗',
    heatmapJumpTpl: 'Jump to {year}',
    heatmapCellTpl: '{year}-{month} W{week}: {count} posts',
    hasPosts: true,
    hasNotes: true,
    hasAbout: true,
    hasTags: true,
    totalPosts: 0,
    recentPosts: []
  };

  function readJsonScript(id, fallback) {
    var el = document.getElementById(id);
    if (!el || !el.textContent) return fallback;
    try {
      return JSON.parse(el.textContent);
    } catch (e) {
      return fallback;
    }
  }

  var CFG = Object.assign({}, DEFAULTS, readJsonScript('zen-config', {}));

  function fmt(tpl, vars) {
    return String(tpl || '').replace(/\{(\w+)\}/g, function (_, k) {
      return Object.prototype.hasOwnProperty.call(vars, k) ? String(vars[k]) : '';
    });
  }

  function escHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function escReg(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /* ========================================================================
     1. Theme Mode & Lazy Utterances Comments
     ======================================================================== */
  var utterancesHost = document.getElementById('utterances-container');

  function getCurrentMode() {
    return document.documentElement.getAttribute('data-mode') === 'dark' ? 'dark' : 'light';
  }

  function getUtterancesTheme(mode) {
    if (!utterancesHost) return mode === 'dark' ? 'github-dark' : 'github-light';
    return mode === 'dark'
      ? (utterancesHost.dataset.themeDark || 'github-dark')
      : (utterancesHost.dataset.themeLight || 'github-light');
  }

  function syncUtterancesTheme(mode) {
    if (!utterancesHost) return;
    var iframe = utterancesHost.querySelector('iframe.utterances-frame');
    if (iframe && iframe.contentWindow) {
      iframe.contentWindow.postMessage(
        { type: 'set-theme', theme: getUtterancesTheme(mode) },
        'https://utteranc.es'
      );
    }
  }

  function toggleTheme() {
    var next = getCurrentMode() === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-mode', next);
    try { localStorage.setItem(STORAGE_KEY, next); } catch (e) {}
    syncUtterancesTheme(next);
    return next;
  }

  function initThemeAndComments() {
    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      btn.addEventListener('click', toggleTheme);
    });

    if (window.matchMedia) {
      var mq = window.matchMedia('(prefers-color-scheme: dark)');
      var onSystemChange = function (e) {
        var saved = null;
        try { saved = localStorage.getItem(STORAGE_KEY); } catch (err) {}
        if (saved) return;
        var next = e.matches ? 'dark' : 'light';
        document.documentElement.setAttribute('data-mode', next);
        syncUtterancesTheme(next);
      };
      if (mq.addEventListener) mq.addEventListener('change', onSystemChange);
    }

    // Switch Cmd+K visual hint to Ctrl K on non-Apple desktop platforms
    var isApple = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || '');
    if (!isApple) {
      document.querySelectorAll('.page-search-kbd').forEach(function (el) {
        el.innerHTML = '<span class="kbd-key">Ctrl K</span>';
      });
      document.querySelectorAll('[data-search-trigger]').forEach(function (btn) {
        if (btn.getAttribute('aria-label')) btn.setAttribute('aria-label', CFG.searchAriaCtrl);
        if (btn.getAttribute('title')) btn.setAttribute('title', CFG.searchTitleCtrl);
      });
    }

    if (!utterancesHost) return;

    function mountUtterances() {
      if (utterancesHost.dataset.mounted === '1') return;
      utterancesHost.dataset.mounted = '1';

      var repo = utterancesHost.dataset.repo || '';
      var script = document.createElement('script');
      script.src = 'https://utteranc.es/client.js';
      script.setAttribute('repo', repo);
      script.setAttribute('issue-term', utterancesHost.dataset.issueTerm || 'pathname');
      script.setAttribute('label', utterancesHost.dataset.label || 'Comment');
      script.setAttribute('theme', getUtterancesTheme(getCurrentMode()));
      script.setAttribute('crossorigin', 'anonymous');
      script.async = true;
      utterancesHost.appendChild(script);

      var observer = null;
      var fallbackTimer = null;

      function cleanup() {
        if (observer) { observer.disconnect(); observer = null; }
        if (fallbackTimer) { clearTimeout(fallbackTimer); fallbackTimer = null; }
      }

      if (typeof MutationObserver !== 'undefined') {
        observer = new MutationObserver(function () {
          var iframe = utterancesHost.querySelector('iframe.utterances-frame');
          if (iframe) {
            iframe.addEventListener('load', function () {
              syncUtterancesTheme(getCurrentMode());
            });
            cleanup();
          }
        });
        observer.observe(utterancesHost, { childList: true, subtree: true });
      }

      fallbackTimer = setTimeout(function () {
        var hasFrame = !!utterancesHost.querySelector('iframe.utterances-frame');
        cleanup();
        if (!hasFrame && repo && !utterancesHost.querySelector('.comments-fallback')) {
          var p = document.createElement('p');
          p.className = 'comments-fallback';
          p.appendChild(document.createTextNode(CFG.commentsFallbackPrefix));
          var link = document.createElement('a');
          link.href = 'https://github.com/' + encodeURI(repo) + '/issues';
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          link.textContent = CFG.commentsFallbackLink;
          p.appendChild(link);
          utterancesHost.appendChild(p);
        }
      }, 10000);
    }

    if (typeof IntersectionObserver !== 'undefined') {
      var io = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          if (entries[i].isIntersecting) {
            io.disconnect();
            mountUtterances();
            break;
          }
        }
      }, { rootMargin: '320px 0px' });
      io.observe(utterancesHost);
    } else {
      mountUtterances();
    }
  }

  /* ========================================================================
     2. Homepage Section Filter Tabs (?tab= URL sync)
     ======================================================================== */
  function initHomeTabs() {
    var filterBtns = document.querySelectorAll('.home-tab[data-filter]');
    var archiveRoot = document.getElementById('home-archive');
    if (!filterBtns.length || !archiveRoot) return null;

    var validTabs = {};
    filterBtns.forEach(function (b) { validTabs[b.dataset.filter] = true; });
    var defaultTab = filterBtns[0].dataset.filter || 'post';

    function getTabFromUrl() {
      try {
        var tab = new URLSearchParams(window.location.search).get('tab');
        return validTabs[tab] ? tab : defaultTab;
      } catch (e) {
        return defaultTab;
      }
    }

    function applyFilter(filter, syncUrl) {
      if (!validTabs[filter]) filter = defaultTab;
      filterBtns.forEach(function (b) {
        var active = b.dataset.filter === filter;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      archiveRoot.querySelectorAll('[data-year-group]').forEach(function (group) {
        var visibleCount = 0;
        group.querySelectorAll('.archive-row').forEach(function (row) {
          var show = filter === 'all' || row.dataset.section === filter;
          row.classList.toggle('is-hidden', !show);
          if (show) visibleCount++;
        });
        group.classList.toggle('is-hidden', visibleCount === 0);
      });
      if (syncUrl && window.history && window.history.replaceState) {
        try {
          var url = new URL(window.location.href);
          if (filter === defaultTab) url.searchParams.delete('tab');
          else url.searchParams.set('tab', filter);
          window.history.replaceState(null, '', url.pathname + url.search + url.hash);
        } catch (e) {}
      }
    }

    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyFilter(btn.dataset.filter, true);
      });
    });

    applyFilter(getTabFromUrl(), false);
    window.addEventListener('popstate', function () {
      applyFilter(getTabFromUrl(), false);
    });

    return applyFilter;
  }

  /* ========================================================================
     3. Editorial Content Enhancements
     ======================================================================== */
  function initEditorialEnhancements() {
    var contentEl = document.getElementById('editorial-content');
    if (!contentEl) return;

    // 3.1 Clean bare URL links
    contentEl.querySelectorAll('a').forEach(function (a) {
      var text = (a.textContent || '').trim();
      if (!/^https?:\/\//i.test(text)) return;

      var pretty = text.replace(/^https?:\/\//i, '').replace(/\/$/, '');
      try { pretty = decodeURI(pretty); } catch (e) {}
      a.textContent = pretty;
      a.classList.add('is-bare-url');
      if (!a.getAttribute('target')) {
        a.setAttribute('target', '_blank');
        a.setAttribute('rel', 'noopener noreferrer');
      }

      var p = a.parentElement;
      if (p && p.tagName === 'P' && p.querySelectorAll('a').length === 1) {
        var clone = p.cloneNode(true);
        clone.querySelectorAll('a').forEach(function (n) { n.remove(); });
        if (clone.textContent.trim().length === 0) {
          p.classList.add('bare-url-line');
        }
      }
    });

    // 3.2 Wrap tables for horizontal overflow & wide measure
    contentEl.querySelectorAll('table').forEach(function (tbl) {
      if (tbl.classList.contains('lntable') || tbl.closest('.table-wrap')) return;
      var wrap = document.createElement('div');
      wrap.className = 'table-wrap is-wide';
      tbl.parentNode.insertBefore(wrap, tbl);
      wrap.appendChild(tbl);
    });

    // 3.3 Tag standalone image/SVG paragraphs as wide media blocks
    contentEl.querySelectorAll('p').forEach(function (p) {
      var imgs = p.querySelectorAll('img');
      if (imgs.length !== 1) return;
      var img = imgs[0];
      var src = img.getAttribute('src') || '';
      if (src.indexOf('shields.io') !== -1) return;
      if (img.closest('a') && p.querySelectorAll('a > img').length > 0) return;

      var clone = p.cloneNode(true);
      clone.querySelectorAll('img, sup').forEach(function (n) { n.remove(); });
      if (clone.textContent.trim().length > 0) return;

      p.classList.add('media-line');
    });

    // 3.4 Hover-revealed heading deep-link copy buttons
    contentEl.querySelectorAll('h2[id], h3[id], h4[id]').forEach(function (h) {
      if (h.querySelector('a.heading-anchor')) return;
      var id = h.getAttribute('id');
      if (!id) return;

      var anchor = document.createElement('a');
      anchor.className = 'heading-anchor';
      anchor.href = '#' + encodeURIComponent(id);
      anchor.setAttribute('aria-label', CFG.copyHeadingLink);
      anchor.setAttribute('title', CFG.copyHeadingLink);
      anchor.textContent = '#';
      anchor.addEventListener('click', function (e) {
        e.preventDefault();
        var hash = '#' + encodeURIComponent(id);
        var fullUrl = window.location.origin + window.location.pathname + hash;
        if (window.history && window.history.replaceState) {
          window.history.replaceState(null, '', hash);
        }
        var onCopied = function () {
          anchor.textContent = '✓';
          anchor.setAttribute('data-copied', 'true');
          clearTimeout(anchor._timer);
          anchor._timer = setTimeout(function () {
            anchor.textContent = '#';
            anchor.removeAttribute('data-copied');
          }, 1400);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(fullUrl).then(onCopied).catch(onCopied);
        } else {
          onCopied();
        }
      });
      h.appendChild(anchor);
    });

    // 3.5 Right-edge soft fade on horizontally overflowing code blocks & tables
    var scrollables = Array.from(contentEl.querySelectorAll('pre, .table-wrap'));
    function updateOverflowMask(el) {
      var hasRight = (el.scrollWidth - el.clientWidth - el.scrollLeft) > 4;
      el.classList.toggle('has-overflow-right', hasRight);
    }
    scrollables.forEach(function (el) {
      updateOverflowMask(el);
      el.addEventListener('scroll', function () { updateOverflowMask(el); }, { passive: true });
    });
    if (scrollables.length) {
      if (typeof ResizeObserver !== 'undefined') {
        var ro = new ResizeObserver(function (entries) {
          entries.forEach(function (entry) { updateOverflowMask(entry.target); });
        });
        scrollables.forEach(function (el) { ro.observe(el); });
      } else {
        window.addEventListener('resize', function () {
          scrollables.forEach(updateOverflowMask);
        }, { passive: true });
      }
    }
  }

  /* ========================================================================
     4. Scroll-Spy TOC (Desktop Piano-Key Sidebar & Mobile Sticky Bar)
     ======================================================================== */
  function initReadingNavigation() {
    var sidebarHead = document.getElementById('sidebar-sticky-head');
    var sidebarTocNav = document.getElementById('sidebar-toc-nav');
    var sidebarTocPiano = document.getElementById('sidebar-toc-piano');
    var mobileBar = document.getElementById('mobile-sticky-bar');
    var mobileTocTrigger = document.getElementById('mobile-toc-trigger');
    var mobileTocPopover = document.getElementById('mobile-toc-popover');
    var mobileTocLabel = document.getElementById('mobile-toc-label');
    var progressBars = document.querySelectorAll('[data-progress-bar]');
    var progressPcts = document.querySelectorAll('[data-progress-pct]');
    var heroTitle = document.querySelector('.article-hero .article-title');

    if (!heroTitle && !sidebarTocNav && !mobileBar) return;

    var tocContainers = [sidebarTocNav, sidebarTocPiano, mobileTocPopover].filter(Boolean);
    var headingMap = [];

    if (tocContainers.length) {
      var firstLinks = Array.from(tocContainers[0].querySelectorAll('.toc-nav a'));
      headingMap = firstLinks.map(function (link) {
        var href = link.getAttribute('href') || '';
        var id = decodeURIComponent(href.replace(/^#/, ''));
        var el = document.getElementById(id);
        var escapedHref = href.replace(/"/g, '\\"');
        var matchingLinks = tocContainers.map(function (c) {
          return c.querySelector('.toc-nav a[href="' + escapedHref + '"]');
        }).filter(Boolean);
        return { id: id, el: el, links: matchingLinks, text: link.textContent.trim() };
      }).filter(function (item) { return item.el; });
    }

    function updateReadingState() {
      var scrollY = window.scrollY || window.pageYOffset;
      var maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      var pct = maxScroll > 0 ? Math.min(100, Math.max(0, (scrollY / maxScroll) * 100)) : 0;

      progressBars.forEach(function (bar) { bar.style.width = pct.toFixed(1) + '%'; });
      progressPcts.forEach(function (el) { el.textContent = Math.round(pct) + '%'; });

      var passedHero = heroTitle ? (heroTitle.getBoundingClientRect().bottom <= 18) : (scrollY > 140);
      if (sidebarHead) {
        sidebarHead.classList.toggle('is-visible', passedHero);
      }
      if (mobileBar) {
        mobileBar.classList.toggle('is-visible', passedHero);
        mobileBar.setAttribute('aria-hidden', passedHero ? 'false' : 'true');
        if (!passedHero && mobileTocPopover && mobileTocPopover.classList.contains('is-open')) {
          mobileTocPopover.classList.remove('is-open');
          if (mobileTocTrigger) mobileTocTrigger.setAttribute('aria-expanded', 'false');
        }
      }

      if (!headingMap.length) return;

      var active = headingMap[0];
      var atBottom = maxScroll > 0 && (scrollY >= maxScroll - 24);
      if (atBottom) {
        active = headingMap[headingMap.length - 1];
      } else {
        var threshold = window.innerWidth <= 1120
          ? 110
          : Math.max(120, Math.min(200, Math.round(window.innerHeight * 0.22)));
        for (var i = 0; i < headingMap.length; i++) {
          if (headingMap[i].el.getBoundingClientRect().top <= threshold) {
            active = headingMap[i];
          } else {
            break;
          }
        }
      }

      headingMap.forEach(function (item) {
        var isAct = item === active;
        item.links.forEach(function (lnk) {
          lnk.classList.toggle('is-active', isAct);
        });
      });

      if (mobileTocLabel && active) {
        mobileTocLabel.textContent = active.text;
      }

      if (sidebarTocNav && active && active.links[0] && sidebarTocNav.contains(active.links[0])) {
        var linkEl = active.links[0];
        var navRect = sidebarTocNav.getBoundingClientRect();
        var lnkRect = linkEl.getBoundingClientRect();
        if (lnkRect.top < navRect.top + 20) {
          sidebarTocNav.scrollTop += lnkRect.top - navRect.top - 24;
        } else if (lnkRect.bottom > navRect.bottom - 20) {
          sidebarTocNav.scrollTop += lnkRect.bottom - navRect.bottom + 24;
        }
      }
    }

    var ticking = false;
    function scheduleUpdate() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        ticking = false;
        updateReadingState();
      });
    }

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    updateReadingState();

    if (mobileTocTrigger && mobileTocPopover) {
      var setMobileToc = function (open) {
        mobileTocPopover.classList.toggle('is-open', open);
        mobileTocTrigger.setAttribute('aria-expanded', open ? 'true' : 'false');
      };
      mobileTocTrigger.addEventListener('click', function (e) {
        e.stopPropagation();
        setMobileToc(!mobileTocPopover.classList.contains('is-open'));
      });
      document.addEventListener('click', function (e) {
        if (!mobileTocPopover.contains(e.target) && e.target !== mobileTocTrigger) {
          setMobileToc(false);
        }
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && mobileTocPopover.classList.contains('is-open')) {
          setMobileToc(false);
          mobileTocTrigger.focus();
        }
      });
      mobileTocPopover.querySelectorAll('a').forEach(function (a) {
        a.addEventListener('click', function () { setMobileToc(false); });
      });
    }
  }

  /* ========================================================================
     5. 5-Year Writing Activity Heatmap
     ======================================================================== */
  function initHeatmap(applyHomeFilter) {
    var hmBody = document.getElementById('heatmap-body');
    var hmHeader = document.getElementById('month-header');
    var posts = readJsonScript('heatmap-data', null);
    if (!hmBody || !hmHeader || !Array.isArray(posts)) return;

    var MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var WEEKS_PER_MONTH = 4;
    var YEARS_TO_SHOW = 5;
    var now = new Date();
    var currentYear = now.getFullYear();
    var years = [];
    for (var y = currentYear - YEARS_TO_SHOW + 1; y <= currentYear; y++) years.push(y);

    var counts = {};
    posts.forEach(function (post) {
      var d = new Date(post.date);
      if (isNaN(d.getTime())) return;
      var yr = d.getFullYear();
      var mo = d.getMonth() + 1;
      var wk = Math.min(Math.ceil(d.getDate() / 7), WEEKS_PER_MONTH);
      var key = yr + '-' + String(mo).padStart(2, '0') + '-W' + wk;
      if (!counts[key]) counts[key] = { count: 0, titles: [] };
      counts[key].count++;
      counts[key].titles.push(post.title);
    });

    var maxCount = 1;
    Object.keys(counts).forEach(function (k) {
      if (counts[k].count > maxCount) maxCount = counts[k].count;
    });

    hmHeader.innerHTML = '<th></th>';
    MONTH_NAMES.forEach(function (m) {
      var th = document.createElement('th');
      th.textContent = m;
      th.colSpan = WEEKS_PER_MONTH;
      hmHeader.appendChild(th);
    });

    hmBody.innerHTML = '';
    years.forEach(function (year) {
      var tr = document.createElement('tr');
      var ytd = document.createElement('td');
      var yBtn = document.createElement('button');
      yBtn.type = 'button';
      yBtn.className = 'heatmap-year-btn';
      yBtn.textContent = String(year);
      yBtn.title = fmt(CFG.heatmapJumpTpl, { year: year });
      yBtn.addEventListener('click', function () {
        var target = document.getElementById('year-' + year);
        if (!target) return;
        if (target.classList.contains('is-hidden') && typeof applyHomeFilter === 'function') {
          applyHomeFilter('all', true);
        }
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      ytd.appendChild(yBtn);
      tr.appendChild(ytd);

      for (var m = 1; m <= 12; m++) {
        for (var w = 1; w <= WEEKS_PER_MONTH; w++) {
          var key = year + '-' + String(m).padStart(2, '0') + '-W' + w;
          var td = document.createElement('td');
          var cell = document.createElement('div');
          cell.className = 'heatmap-cell';
          var data = counts[key];
          var dt = new Date(year, m - 1, (w - 1) * 7 + 1);
          if (data) {
            var c = data.count;
            var lv = c <= maxCount * 0.25 ? 1 : c <= maxCount * 0.5 ? 2 : c <= maxCount * 0.75 ? 3 : 4;
            cell.classList.add('level-' + lv);
            cell.title = fmt(CFG.heatmapCellTpl, { year: year, month: m, week: w, count: c }) +
              '\n• ' + data.titles.slice(0, 5).join('\n• ');
          } else if (dt > now) {
            cell.classList.add('empty');
          } else {
            cell.classList.add('level-0');
          }
          td.appendChild(cell);
          tr.appendChild(td);
        }
      }
      hmBody.appendChild(tr);
    });
  }

  /* ========================================================================
     6. Cmd/Ctrl+K Command Palette & Full-Text Search
     ======================================================================== */
  function initCommandPalette() {
    var modal = document.getElementById('search-modal');
    var backdrop = document.getElementById('search-backdrop');
    var triggers = document.querySelectorAll('[data-search-trigger], #search-trigger');
    var input = document.getElementById('search-input');
    var clearBtn = document.getElementById('search-clear');
    var escBtn = document.getElementById('search-esc-btn');
    var resultsEl = document.getElementById('search-results');
    var countEl = document.getElementById('search-count');

    if (!modal || !input || !resultsEl) return;

    var clientUrl = modal.dataset.searchClient || '';
    var searchClient = null;
    var searchClientPromise = null;
    var searchSeq = 0;
    var activeIdx = 0;
    var isOpen = false;
    var isComposing = false;
    var debounceTimer = null;
    var lastFocused = null;

    var urlHome = modal.dataset.urlHome || '/';
    var urlPost = modal.dataset.urlPost || '/post/';
    var urlNote = modal.dataset.urlNote || '/note/';
    var urlTags = modal.dataset.urlTags || '/tags/';
    var urlAbout = modal.dataset.urlAbout || '/about/';

    var recentPosts = Array.isArray(CFG.recentPosts) ? CFG.recentPosts : [];
    var totalPosts = typeof CFG.totalPosts === 'number' ? CFG.totalPosts : recentPosts.length;
    var recentByUrl = {};
    recentPosts.forEach(function (p) {
      if (p && p.url) recentByUrl[p.url] = p;
    });
    var containerUrls = {};
    [urlHome, urlPost, urlNote, urlTags].forEach(function (u) {
      if (u) containerUrls[u] = true;
    });

    // Entity-safe match highlighting (matches against raw text before HTML escaping)
    function highlight(text, terms) {
      var raw = String(text || '');
      if (!terms.length || !raw) return escHtml(raw);
      var sorted = terms.slice().sort(function (a, b) { return b.length - a.length; });
      var re = new RegExp(sorted.map(escReg).join('|'), 'gi');
      var out = '';
      var last = 0;
      var m;
      while ((m = re.exec(raw)) !== null) {
        if (m[0].length === 0) { re.lastIndex++; continue; }
        if (m.index > last) out += escHtml(raw.slice(last, m.index));
        out += '<mark>' + escHtml(m[0]) + '</mark>';
        last = m.index + m[0].length;
      }
      if (last < raw.length) out += escHtml(raw.slice(last));
      return out;
    }

    function loadSearchClient() {
      if (searchClient) return Promise.resolve(searchClient);
      if (!clientUrl) return Promise.resolve(null);
      if (!searchClientPromise) {
        searchClientPromise = import(clientUrl)
          .then(function (mod) {
            if (!mod || typeof mod.createSearch !== 'function') return null;
            var client = mod.createSearch();
            return client.init().then(function () {
              searchClient = client;
              return client;
            });
          })
          .catch(function () {
            searchClientPromise = null;
            return null;
          });
      }
      return searchClientPromise;
    }

    function isEmptyContainerPage(r) {
      var pageUrl = r.pageUrl || r.url || '';
      if (!containerUrls[pageUrl]) return false;
      return !String(r.snippet || '').trim();
    }

    function extractResultMeta(r) {
      var pageUrl = r.pageUrl || r.url || '';
      var rec = recentByUrl[pageUrl] || recentByUrl[r.url];
      if (rec) return { tag: rec.tag || '', date: rec.date || '' };
      var m = pageUrl.match(/\/(\d{4})\/(\d{2})\/(\d{2})\//);
      if (m) return { tag: '', date: m[1] + '/' + m[2] + '/' + m[3] };
      var crumbs = Array.isArray(r.pageCrumbs) ? r.pageCrumbs : [];
      var parentCrumb = crumbs.length >= 2 ? crumbs[crumbs.length - 2] : '';
      return { tag: '', date: parentCrumb };
    }

    function snippet(content, terms) {
      var clean = String(content || '').replace(/\s+/g, ' ').trim();
      if (!clean) return '';
      if (!terms.length) return clean.length > 90 ? clean.slice(0, 90) + '...' : clean;
      var low = clean.toLowerCase();
      var idx = -1;
      terms.forEach(function (t) {
        var i = low.indexOf(t.toLowerCase());
        if (i !== -1 && (idx === -1 || i < idx)) idx = i;
      });
      if (idx === -1) return clean.length > 90 ? clean.slice(0, 90) + '...' : clean;
      var start = Math.max(0, idx - 28);
      var end = Math.min(clean.length, idx + 70);
      return (start > 0 ? '...' : '') + clean.slice(start, end) + (end < clean.length ? '...' : '');
    }

    function setActiveItem(idx) {
      var items = resultsEl.querySelectorAll('.search-result-item');
      if (!items.length) return;
      activeIdx = ((idx % items.length) + items.length) % items.length;
      items.forEach(function (el, i) { el.classList.toggle('active', i === activeIdx); });
    }

    function activateCurrentItem() {
      var items = resultsEl.querySelectorAll('.search-result-item');
      var el = items[activeIdx];
      if (!el) return;
      if (el.dataset.action === 'toggle-theme') {
        toggleTheme();
        render(input.value);
        return;
      }
      if (el.href) window.location.href = el.href;
    }

    function renderEmpty() {
      activeIdx = 0;
      var modeLabel = getCurrentMode() === 'dark' ? CFG.themeToLight : CFG.themeToDark;
      var cmds = [
        { title: CFG.navHome, hint: CFG.navHomeHint, href: urlHome }
      ];
      if (CFG.hasPosts) cmds.push({ title: CFG.sectionPost, hint: 'Post', href: urlPost });
      if (CFG.hasNotes) cmds.push({ title: CFG.sectionNote, hint: 'Note', href: urlNote });
      if (CFG.hasTags) cmds.push({ title: CFG.navTags, hint: 'Tags', href: urlTags });
      if (CFG.hasAbout) cmds.push({ title: CFG.navAbout, hint: 'About', href: urlAbout });
      cmds.push({ title: modeLabel, hint: CFG.themeHint, action: 'toggle-theme' });

      var html = '<div class="search-section-label">' + escHtml(CFG.searchQuickJump) + '</div>';
      cmds.forEach(function (cmd, idx) {
        var cls = 'search-result-item is-command' + (idx === 0 ? ' active' : '');
        if (cmd.action) {
          html += '<button type="button" class="' + cls + '" data-action="' + cmd.action + '">' +
            '<div class="search-result-top"><span class="search-result-title">' + escHtml(cmd.title) + '</span>' +
            '<span class="search-result-date">' + escHtml(cmd.hint) + '</span></div></button>';
        } else {
          html += '<a class="' + cls + '" href="' + escHtml(cmd.href) + '">' +
            '<div class="search-result-top"><span class="search-result-title">' + escHtml(cmd.title) + '</span>' +
            '<span class="search-result-date">' + escHtml(cmd.hint) + '</span></div></a>';
        }
      });

      if (recentPosts.length) {
        html += '<div class="search-section-label">' + escHtml(CFG.searchRecent) + '</div>';
        recentPosts.forEach(function (p) {
          var tagHtml = p.tag ? '<span class="search-result-tag">#' + escHtml(p.tag) + '</span>' : '';
          html += '<a class="search-result-item" href="' + escHtml(p.url) + '">' +
            '<div class="search-result-top"><span class="search-result-title">' + escHtml(p.title) + '</span>' +
            '<span class="search-result-meta">' + tagHtml + '<span class="search-result-date">' + escHtml(p.date || '') + '</span></span></div>' +
            '<div class="search-result-summary">' + escHtml(snippet(p.summary, [])) + '</div></a>';
        });
      }

      resultsEl.innerHTML = html;
      if (countEl) countEl.textContent = fmt(CFG.searchTotalTpl, { count: totalPosts });
    }

    function render(query) {
      var trimmed = String(query || '').trim();
      var seq = ++searchSeq;

      if (!trimmed) {
        renderEmpty();
        return;
      }

      var normalizedQuery = trimmed.replace(/(^|\s)#(?=\S)/g, '$1');
      var highlightTerms = normalizedQuery
        .replace(/"/g, ' ')
        .split(/\s+/)
        .filter(Boolean);

      loadSearchClient().then(function (client) {
        if (seq !== searchSeq) return;
        if (!client) {
          renderResults(query, [], 0, highlightTerms);
          return;
        }
        return client.search(normalizedQuery, { limit: 24 }).then(function (res) {
          if (seq !== searchSeq) return;
          var raw = (res && Array.isArray(res.results)) ? res.results : [];
          var filtered = raw.filter(function (r) { return !isEmptyContainerPage(r); });
          var dropped = raw.length - filtered.length;
          var totalMatches = Math.max(filtered.length, ((res && res.total) || 0) - dropped);
          renderResults(query, filtered.slice(0, 20), totalMatches, highlightTerms);
        });
      }).catch(function () {
        if (seq !== searchSeq) return;
        renderResults(query, [], 0, highlightTerms);
      });
    }

    function renderResults(query, shown, totalMatches, highlightTerms) {
      activeIdx = 0;

      if (countEl) {
        countEl.textContent = totalMatches > 20
          ? fmt(CFG.searchFoundTopTpl, { count: totalMatches })
          : fmt(CFG.searchFoundTpl, { count: totalMatches });
      }

      if (!shown.length) {
        resultsEl.innerHTML =
          '<div class="search-empty">' + escHtml(fmt(CFG.searchEmptyTpl, { query: query })) +
          '<div><a class="search-empty-link" href="' + escHtml(urlTags) + '">' + escHtml(CFG.searchBrowseTags) + '</a></div></div>';
        return;
      }

      var out = '<div class="search-section-label">' + escHtml(CFG.searchResults) + '</div>';
      shown.forEach(function (r, i) {
        var meta = extractResultMeta(r);
        var tagHtml = meta.tag
          ? '<span class="search-result-tag">#' + highlight(meta.tag, highlightTerms) + '</span>'
          : '';
        var dateHtml = meta.date
          ? '<span class="search-result-date">' + escHtml(meta.date) + '</span>'
          : '';
        var sumHtml = snippet(r.snippet, highlightTerms);
        out += '<a class="search-result-item' + (i === 0 ? ' active' : '') + '" href="' + escHtml(r.url) + '">' +
          '<div class="search-result-top"><span class="search-result-title">' + highlight(r.title, highlightTerms) + '</span>' +
          '<span class="search-result-meta">' + tagHtml + dateHtml + '</span></div>' +
          (sumHtml ? '<div class="search-result-summary">' + highlight(sumHtml, highlightTerms) + '</div>' : '') +
          '</a>';
      });
      resultsEl.innerHTML = out;
    }

    function openSearch() {
      lastFocused = document.activeElement;
      isOpen = true;
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      render(input.value);
      input.focus();
      window.requestAnimationFrame(function () {
        if (isOpen && document.activeElement !== input) input.focus();
      });
      loadSearchClient();
    }

    function closeSearch() {
      isOpen = false;
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      if (lastFocused && typeof lastFocused.focus === 'function') {
        lastFocused.focus();
      }
      lastFocused = null;
    }

    triggers.forEach(function (btn) {
      btn.addEventListener('click', openSearch);
    });
    if (backdrop) backdrop.addEventListener('click', closeSearch);
    if (escBtn) escBtn.addEventListener('click', closeSearch);
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        input.value = '';
        clearBtn.hidden = true;
        render('');
        input.focus();
      });
    }

    // Keep mouse hover and keyboard selection synchronized (single active row)
    resultsEl.addEventListener('mousemove', function (e) {
      var item = e.target.closest('.search-result-item');
      if (!item) return;
      var items = Array.from(resultsEl.querySelectorAll('.search-result-item'));
      var idx = items.indexOf(item);
      if (idx !== -1 && idx !== activeIdx) setActiveItem(idx);
    });

    resultsEl.addEventListener('click', function (e) {
      var btn = e.target.closest('button.search-result-item[data-action="toggle-theme"]');
      if (!btn) return;
      e.preventDefault();
      toggleTheme();
      render(input.value);
    });

    function scheduleRender() {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(function () {
        render(input.value);
      }, 120);
    }

    input.addEventListener('compositionstart', function () { isComposing = true; });
    input.addEventListener('compositionend', function () {
      isComposing = false;
      if (clearBtn) clearBtn.hidden = !input.value;
      scheduleRender();
    });
    input.addEventListener('input', function () {
      if (clearBtn) clearBtn.hidden = !input.value;
      if (isComposing) return;
      scheduleRender();
    });

    document.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isOpen) closeSearch();
        else openSearch();
      } else if (e.key === 'Escape' && isOpen) {
        closeSearch();
      } else if (isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter')) {
        var items = resultsEl.querySelectorAll('.search-result-item');
        if (!items.length) return;
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          setActiveItem(activeIdx + 1);
          if (items[activeIdx]) items[activeIdx].scrollIntoView({ block: 'nearest' });
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          setActiveItem(activeIdx - 1);
          if (items[activeIdx]) items[activeIdx].scrollIntoView({ block: 'nearest' });
        } else if (e.key === 'Enter') {
          e.preventDefault();
          activateCurrentItem();
        }
      }
    });
  }

  /* Bootstrap */
  initThemeAndComments();
  var applyHomeFilter = initHomeTabs();
  initEditorialEnhancements();
  initReadingNavigation();
  initHeatmap(applyHomeFilter);
  initCommandPalette();
})();
