(function () {
  'use strict';

  var SITE_BASE = '/alhusein5253';

  document.documentElement.classList.add('js');

  var META = {
    en: {
      title: 'Al Husein International | The Paper Company',
      description:
        'Al Husein International Paper Company — established 1994 in Giza, Egypt. AZHAR office paper, printing paper, board, packaging and self-adhesive labels for Egypt, the Middle East and Africa.'
    },
    ar: {
      title: 'الحسين إنترناشيونال | شركة الورق',
      description:
        'شركة الحسين إنترناشيونال للورق — تأسست عام ١٩٩٤ في الجيزة، مصر. ورق مكاتب وطباعة وكرتون وتغليف وملصقات لاصقة من علامة أزهار لمصر والشرق الأوسط وأفريقيا.'
    }
  };

  var AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
  var LATIN_DIGITS = '0123456789';
  var HAS_DIGIT = /[0-9٠-٩]/;
  var DIGIT_RUN = /[0-9٠-٩]+/g;

  function isNumeralLocked(el) {
    return !!el.closest(
      'a[href^="tel:"], a[href^="mailto:"], a[href*="wa.me"], .contact-value, .phone-list, script, style'
    );
  }

  /* Numerals follow the page language: 1/2/3 for English, ١/٢/٣ for Arabic.
     Runs glued to Latin letters (A4, GD2) stay as written. */
  function localizeNumerals(isAr) {
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    var nodes = [];

    while (walker.nextNode()) {
      var node = walker.currentNode;
      if (HAS_DIGIT.test(node.nodeValue) && !isNumeralLocked(node.parentElement)) {
        nodes.push(node);
      }
    }

    nodes.forEach(function (node) {
      node.nodeValue = node.nodeValue.replace(DIGIT_RUN, function (run, offset, whole) {
        var before = whole.charAt(offset - 1);
        var after = whole.charAt(offset + run.length);
        if (/[A-Za-z]/.test(before) || /[A-Za-z]/.test(after)) return run;

        var out = '';
        for (var i = 0; i < run.length; i++) {
          var ch = run.charAt(i);
          var latin = LATIN_DIGITS.indexOf(ch);
          var arabic = AR_DIGITS.indexOf(ch);
          if (isAr) out += latin > -1 ? AR_DIGITS.charAt(latin) : ch;
          else out += arabic > -1 ? LATIN_DIGITS.charAt(arabic) : ch;
        }
        return out;
      });
    });
  }

  var langButtons = Array.prototype.slice.call(document.querySelectorAll('.lang-btn'));
  var description = document.querySelector('meta[name="description"]');
  var LANG_STORE = 'alhusein-lang';

  /* The single-file build inlines the registry and every dictionary in
     <script id="i18n-bundle">, so a language change repaints this page instead of
     navigating to a locale file or fetching /i18n/<code>.json. Without that block
     the page is the multi-file build and its links decide the language. */
  var BUNDLE = (function () {
    var tag = document.getElementById('i18n-bundle');
    if (!tag) return null;
    var data;
    try {
      data = JSON.parse(tag.textContent);
    } catch (e) {
      return null;
    }
    return data && Array.isArray(data.locales) && data.locales.length && data.dicts ? data : null;
  })();

  function setLang(lang) {
    var isAr = lang === 'ar';

    /* <html lang> describes the words on screen, and dir follows them — not the
       requested code. A /ur/ visitor reads English today, so claiming ur-PK here
       would mispronounce the page for screen readers. The code lives in the URL,
       data-locale and the menu until a real translation replaces the fallback. */
    document.documentElement.lang = isAr ? 'ar' : 'en';
    document.documentElement.dir = isAr ? 'rtl' : 'ltr';

    document.querySelectorAll('[data-en]').forEach(function (el) {
      var value = el.getAttribute(isAr ? 'data-ar' : 'data-en');
      if (value !== null) el.textContent = value;
    });

    document.querySelectorAll('img[alt]').forEach(function (img) {
      /* alt is the only translated attribute with no authored attribute to restore
         it from, so the markup value is captured the first time the image is
         touched — the product cards and the flag icons are built after this runs. */
      if (img.dataset.altEn === undefined) img.dataset.altEn = img.alt;
      img.alt = (isAr && img.dataset.altAr) || img.dataset.altEn || '';
    });

    document.querySelectorAll('[data-aria-en]').forEach(function (el) {
      var english = el.getAttribute('data-aria-en');
      el.setAttribute('aria-label', (isAr && el.getAttribute('data-aria-ar')) || english);
    });

    langButtons.forEach(function (btn) {
      var active = btn.dataset.lang === lang;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    document.title = META[isAr ? 'ar' : 'en'].title;
    if (description) description.setAttribute('content', META[isAr ? 'ar' : 'en'].description);

    localizeNumerals(isAr);
  }

  // The authored <html lang> is the only locale signal that survives hosting
  // rewrites: this build links the Arabic page by filename (/ar.html), while a
  // host may present it at /ar or /ar/, so the path cannot be trusted.
  var pageLang = /^ar\b/.test(document.documentElement.lang) ? 'ar' : 'en';

  /* The single-file build boots at lang="en" and repaints the same document in
     place, so pageLang is only true for the page that shipped that language.
     Anything that runs after a switch — a chat reply, a timestamp — has to read
     the live attribute or it answers an Arabic visitor in English. */
  function liveArabic() {
    return /^ar\b/.test(document.documentElement.lang);
  }

  /* A statically generated locale page ships its own words already painted into
     the markup. data-pretranslated names the dictionary code they came from, and
     it is only trusted on a route that asks for exactly that code. */
  var PREPAINTED = document.documentElement.getAttribute('data-pretranslated');

  var WA_NUMBER = '201101300497';

  langButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var code = btn.dataset.lang;
      if (BUNDLE) {
        choose(entryFor(code) || BUNDLE.locales[0]);
        return;
      }
      if (code === pageLang) return;
      location.href = code === 'ar' ? SITE_BASE + '/ar.html' : SITE_BASE + '/';
    });
  });

  if (!PREPAINTED) setLang(pageLang);

  /* Translated locales ------------------------------------------------------
     A locale with its own dictionary ships /i18n/<content>.json, keyed by the exact
     English string already in data-en, data-aria-en or alt. index.html stays the one
     authored document: the registry decides what a route renders, not the markup.
     A dictionary that fails to load leaves the English page plus the "not translated
     yet" note — the state from before the translation, not a blank route.
     The review widget and the WhatsApp composer still speak English on these routes. */
  var DICTIONARIES = {};

  function loadDictionary(code) {
    if (!DICTIONARIES[code]) {
      DICTIONARIES[code] = fetch(SITE_BASE + '/i18n/' + code + '.json', { cache: 'no-cache' })
        .then(function (res) {
          return res.ok ? res.json() : null;
        })
        .catch(function () {
          return null;
        });
    }
    return DICTIONARIES[code];
  }

  function applyDictionary(dict) {
    var text = dict.text || {};
    document.querySelectorAll('[data-en]').forEach(function (el) {
      var value = text[el.getAttribute('data-en')];
      if (value) el.textContent = value;
    });

    var aria = dict.aria || {};
    document.querySelectorAll('[data-aria-en]').forEach(function (el) {
      var value = aria[el.getAttribute('data-aria-en')];
      if (value) el.setAttribute('aria-label', value);
    });

    var alt = dict.alt || {};
    document.querySelectorAll('img[alt]').forEach(function (img) {
      var value = alt[img.getAttribute('alt')];
      if (value) img.alt = value;
    });

    if (dict.title) document.title = dict.title;
    ['og:title', 'og:description', 'twitter:title', 'twitter:description'].forEach(function (property) {
      var tag = document.querySelector('meta[property="' + property + '"]');
      var value = /title$/.test(property) ? dict.title : dict.description;
      if (tag && value) tag.setAttribute('content', value);
    });
    if (description && dict.description) description.setAttribute('content', dict.description);
  }

  /* The registry spells its codes with regions (hi-IN, pt-BR), a pasted ?lang= arrives
     in any case and often without the region, so both are matched and a bare subtag
     only resolves when exactly one code carries it. */
  function entryFor(code) {
    if (!BUNDLE || !code) return null;
    var want = String(code).toLowerCase();
    var i;
    for (i = 0; i < BUNDLE.locales.length; i++) {
      if (BUNDLE.locales[i].code.toLowerCase() === want) return BUNDLE.locales[i];
    }
    var bare = want.split(/[-_]/)[0];
    var hits = BUNDLE.locales.filter(function (l) { return l.code.toLowerCase().split(/[-_]/)[0] === bare; });
    return hits.length === 1 ? hits[0] : null;
  }

  /* A pasted ?lang=hi-IN is the entry point and localStorage carries it for the
     next visit. A code the registry does not know falls through to the default
     rather than to English by accident, so the panel never disagrees with the
     words on screen. */
  function requestedLocale() {
    var codes = [];
    var deep = /[?&]lang=([a-z0-9-]+)/i.exec(location.search);
    if (deep) codes.push(deep[1].toLowerCase());
    try {
      codes.push(localStorage.getItem(LANG_STORE));
    } catch (e) {}
    codes.push(BUNDLE.default);
    for (var i = 0; i < codes.length; i++) {
      var loc = entryFor(codes[i]);
      if (loc) return loc;
    }
    return BUNDLE.locales[0];
  }

  /* One paint per switch. setLang repoints every string at the authored markup —
     that is what clears the language that was showing — and the dictionary paints
     over the English base. Arabic needs no dictionary: it is authored into the
     markup as data-ar, so it travels the same path the EN/عربي buttons always did. */
  function choose(loc) {
    var base = loc.content === 'ar' ? 'ar' : 'en';
    var translated = loc.content !== 'en' && loc.content !== 'ar';
    var dict = translated ? BUNDLE.dicts[loc.content] : null;

    setLang(base);
    if (dict) applyDictionary(dict);

    document.documentElement.lang = dict ? loc.code : base;
    document.documentElement.dir = (dict ? loc.dir === 'rtl' : base === 'ar') ? 'rtl' : 'ltr';

    langButtons.forEach(function (btn) {
      var active = btn.dataset.lang === loc.code;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    document.querySelectorAll('.lang-opt').forEach(function (opt) {
      if (opt.dataset.lang === loc.code) opt.setAttribute('aria-current', 'true');
      else opt.removeAttribute('aria-current');
    });

    var more = document.getElementById('langMore');
    if (more) {
      var label = more.querySelector('.lang-more-code');
      if (label) label.textContent = loc.label;
      more.dataset.locale = loc.code;
    }

    showLocaleNote(loc, base, !!dict);
    try {
      localStorage.setItem(LANG_STORE, loc.code);
    } catch (e) {}
    if (window.history && history.replaceState) {
      history.replaceState({}, '', SITE_BASE + (loc.code === 'en' ? '/' : '/?lang=' + encodeURIComponent(loc.code)));
    }
  }

  /* Locale routing ----------------------------------------------------------
     locales.json is the registry: every code has a URL of its own. A locale whose
     content is 'en' or 'ar' shows the matching source page and says so; a locale
     with a content code of its own is translated and painted from its dictionary.
     Arabic-script codes fall back to the Arabic page, everything else to English.
     Adding a real translation is a registry edit plus one JSON file. */
  var LOCALE_NOTE = {
    en: function (native, code) {
      return native + ' (' + code + ') is not translated yet — you are reading the English page.';
    },
    ar: function (native, code) {
      return native + ' (' + code + ') غير مترجمة بعد — تُعرض النسخة العربية الفصحى.';
    }
  };

  function localeFromPath(data) {
    var path = location.pathname;
    if (path.indexOf(SITE_BASE) === 0) path = path.slice(SITE_BASE.length);
    path = path.replace(/\/+$/, '');
    var segment = path.slice(path.lastIndexOf('/') + 1);
    for (var i = 0; i < data.locales.length; i++) {
      if (data.locales[i].slug && data.locales[i].slug === segment) return data.locales[i];
    }
    return data.locales[0];
  }

  function buildLangPanel(data, active, content) {
    var panel = document.querySelector('.lang-panel');
    if (!panel) return;
    panel.textContent = '';
    data.regions.forEach(function (region) {
      var group = document.createElement('div');
      group.className = 'lang-group';
      var title = document.createElement('p');
      title.className = 'lang-group-title';
      title.textContent = region.label[content] || region.label.en;
      group.appendChild(title);
      data.locales.forEach(function (loc) {
        if (loc.region !== region.id) return;
        var link = document.createElement('a');
        link.className = 'lang-opt';
        if (BUNDLE) {
          link.href = SITE_BASE + '/?lang=' + encodeURIComponent(loc.code);
          link.dataset.lang = loc.code;
        } else {
          link.href = SITE_BASE + (loc.slug ? '/' + loc.slug : '/');
        }
        link.hreflang = loc.code;
        link.lang = loc.code;
        /* The row is a flag, the native name and the code in a flex line, so the
           accessible name would otherwise run them together ("Gàidhliggd-GB"). */
        link.setAttribute('aria-label', loc.native + ' (' + loc.code + ')');
        if (loc.code === active.code) link.setAttribute('aria-current', 'true');
        var flag = document.createElement('img');
        flag.className = 'lang-flag';
        flag.src = SITE_BASE + '/images/flags/' + loc.flag + '.svg';
        flag.alt = '';
        flag.width = 20;
        flag.height = 15;
        flag.loading = 'lazy';
        var name = document.createElement('span');
        name.textContent = loc.native;
        var code = document.createElement('small');
        code.textContent = loc.code;
        link.appendChild(flag);
        link.appendChild(name);
        link.appendChild(code);
        group.appendChild(link);
      });
      panel.appendChild(group);
    });
  }

  function showLocaleNote(loc, content, translated) {
    var main = document.getElementById('main');
    if (!main) return;
    var stale = main.querySelector('.locale-note');
    if (stale) stale.parentNode.removeChild(stale);
    if (translated || loc.code === content) return;
    var note = document.createElement('div');
    note.className = 'locale-note';
    note.setAttribute('role', 'status');
    var line = document.createElement('p');
    line.textContent = LOCALE_NOTE[content](loc.native, loc.code);
    note.appendChild(line);
    main.insertBefore(note, main.firstChild);
  }

  (function localeRouting() {
    var details = document.getElementById('langMore');
    if (!details) return;

    document.addEventListener('click', function (event) {
      if (details.open && !details.contains(event.target)) details.open = false;
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && details.open) details.open = false;
    });

    if (BUNDLE) {
      var initial = requestedLocale();
      buildLangPanel(BUNDLE, initial, initial.content === 'ar' ? 'ar' : 'en');
      choose(initial);
      document.addEventListener('click', function (event) {
        var opt = event.target.closest && event.target.closest('.lang-opt');
        if (!opt || !opt.dataset.lang) return;
        var picked = entryFor(opt.dataset.lang);
        if (!picked) return;
        event.preventDefault();
        choose(picked);
        details.open = false;
      });
      return;
    }

    fetch(SITE_BASE + '/locales.json', { cache: 'no-cache' })
      .then(function (res) {
        return res.ok ? res.json() : null;
      })
      .then(function (data) {
        if (!data || !data.locales || !data.locales.length) throw new Error('no registry');
        var loc = localeFromPath(data);
        var content = loc.content === 'ar' ? 'ar' : 'en';
        var painted = !!PREPAINTED && loc.content === PREPAINTED;
        var translated = content !== loc.content;
        if (!painted) setLang(content);
        buildLangPanel(data, loc, content);
        if (painted) {
          showLocaleNote(loc, content, true);
        } else if (translated) {
          loadDictionary(loc.content).then(function (dict) {
            if (!dict) {
              showLocaleNote(loc, content, false);
              return;
            }
            document.documentElement.lang = loc.code;
            document.documentElement.dir = loc.dir === 'rtl' ? 'rtl' : 'ltr';
            applyDictionary(dict);
            showLocaleNote(loc, content, true);
          });
        } else {
          showLocaleNote(loc, content, false);
        }
        var code = details.querySelector('.lang-more-code');
        if (code) code.textContent = loc.label;
        details.dataset.locale = loc.code;
      })
      .catch(function () {
        /* Leave the authored two-link fallback in place; EN/عربي work regardless. */
      });
  })();

  /* Mobile navigation ------------------------------------------------------ */

  var menuBtn = document.querySelector('.menu-btn');
  var nav = document.getElementById('siteNav');

  function closeMenu() {
    document.body.classList.remove('nav-open');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
  }

  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () {
      var open = document.body.classList.toggle('nav-open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });

    nav.addEventListener('click', function (event) {
      if (event.target.closest('a')) closeMenu();
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') closeMenu();
    });

    var wide = window.matchMedia('(min-width: 961px)');
    if (wide.addEventListener) {
      wide.addEventListener('change', function (event) {
        if (event.matches) closeMenu();
      });
    }
  }

  /* Product filters -------------------------------------------------------- */

  var chips = Array.prototype.slice.call(document.querySelectorAll('.chip'));
  var cards = Array.prototype.slice.call(document.querySelectorAll('.product-card'));

  /* A card can serve more than one filter: data-cat="office printing".
     Filtered-out cards never intersect, so the reveal observer alone cannot be
     trusted to light them up — show them outright and replay the cascade. */
  function applyFilter(filter) {
    var order = 0;

    cards.forEach(function (card) {
      var show = filter === 'all' || card.dataset.cat.split(' ').indexOf(filter) !== -1;
      card.classList.toggle('is-hidden', !show);
      if (!show) return;

      card.classList.add('in');
      card.style.setProperty('--reveal-delay', Math.min(order * 0.06, 0.36) + 's');
      card.classList.remove('is-pop');
      void card.offsetWidth;
      card.classList.add('is-pop');
      order += 1;
    });
  }

  chips.forEach(function (chip) {
    chip.setAttribute('aria-pressed', String(chip.classList.contains('is-active')));

    chip.addEventListener('click', function () {
      chips.forEach(function (other) {
        other.classList.remove('is-active');
        other.setAttribute('aria-pressed', 'false');
      });
      chip.classList.add('is-active');
      chip.setAttribute('aria-pressed', 'true');

      applyFilter(chip.dataset.filter);
    });
  });

  /* Scroll reveal ---------------------------------------------------------- */

  var reveals = Array.prototype.slice.call(
    document.querySelectorAll('.reveal, .reveal-group')
  );
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Siblings reveal in sequence so grids cascade instead of popping as a block. */
  var revealGroups = new Map();
  reveals.forEach(function (el) {
    if (!el.classList.contains('reveal')) return;
    var parent = el.parentElement;
    if (!parent) return;
    if (!revealGroups.has(parent)) revealGroups.set(parent, []);
    revealGroups.get(parent).push(el);
  });

  revealGroups.forEach(function (items) {
    if (items.length < 2) return;
    items.forEach(function (el, index) {
      el.style.setProperty('--reveal-delay', Math.min(index * 0.07, 0.42) + 's');
    });
  });

  if ('IntersectionObserver' in window && !reduceMotion) {
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    );

    reveals.forEach(function (el) {
      observer.observe(el);
    });
  } else {
    reveals.forEach(function (el) {
      el.classList.add('in');
    });
  }

  /* Scroll progress + header state ----------------------------------------- */

  var progressBar = document.querySelector('.scroll-progress span');
  var header = document.getElementById('siteHeader');
  var topButton = document.querySelector('.top-float');
  var scrollQueued = false;

  function updateScrollUI() {
    scrollQueued = false;
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    var top = window.pageYOffset || doc.scrollTop || 0;

    if (progressBar) {
      var ratio = max > 0 ? Math.min(Math.max(top / max, 0), 1) : 0;
      progressBar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
    }

    if (header) header.classList.toggle('is-scrolled', top > 8);
    if (topButton) topButton.classList.toggle('is-visible', top > window.innerHeight * 0.8);
  }

  if (topButton) {
    topButton.addEventListener('click', function () {
      window.scrollTo({ top: 0, left: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      topButton.blur();
    });
  }

  window.addEventListener(
    'scroll',
    function () {
      if (scrollQueued) return;
      scrollQueued = true;
      window.requestAnimationFrame(updateScrollUI);
    },
    { passive: true }
  );
  window.addEventListener('resize', updateScrollUI, { passive: true });
  updateScrollUI();

  /* Section highlight in the header nav ------------------------------------ */

  var navLinks = Array.prototype.slice.call(
    document.querySelectorAll('.site-nav > a[href^="#"]:not(.nav-wa)')
  );

  if ('IntersectionObserver' in window && navLinks.length) {
    var spy = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var id = '#' + entry.target.id;
          navLinks.forEach(function (link) {
            var match = link.getAttribute('href') === id;
            link.classList.toggle('is-current', match);
            if (match) link.setAttribute('aria-current', 'location');
            else link.removeAttribute('aria-current');
          });
        });
      },
      { rootMargin: '-45% 0px -50% 0px' }
    );

    navLinks.forEach(function (link) {
      var section = document.querySelector(link.getAttribute('href'));
      if (section) spy.observe(section);
    });
  }

  /* Pointer capability gate -------------------------------------------------- */

  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* Cursor spotlight on cards ------------------------------------------------ */

  if (finePointer && !reduceMotion) {
    document.querySelectorAll('.product-card, .contact-card').forEach(function (card) {
      var tilts = card.classList.contains('product-card');
      card.addEventListener('pointermove', function (event) {
        var rect = card.getBoundingClientRect();
        var px = (event.clientX - rect.left) / rect.width;
        var py = (event.clientY - rect.top) / rect.height;
        card.style.setProperty('--mx', (px * 100).toFixed(2) + '%');
        card.style.setProperty('--my', (py * 100).toFixed(2) + '%');
        if (!tilts) return;
        card.style.setProperty('--tilt-y', ((px - 0.5) * 7).toFixed(2) + 'deg');
        card.style.setProperty('--tilt-x', ((0.5 - py) * 5).toFixed(2) + 'deg');
        card.classList.add('is-tilting');
      });
      card.addEventListener('pointerleave', function () {
        if (!tilts) return;
        card.classList.remove('is-tilting');
        card.style.removeProperty('--tilt-x');
        card.style.removeProperty('--tilt-y');
      });
    });
  }

  /* WhatsApp chat panel ---------------------------------------------------- */

  var chat = document.getElementById('waChat');

  if (chat) {
    /* Answers travel with the site: one pack per translated locale, keyed by the
       language the visitor actually wrote in. Every pack carries the same keys,
       so an Arabic question asked on the English page is still answered in
       Arabic. The English pack is also the fallback for a language we do not
       carry. Copy stays factual: anything commercial that is not published
       (payment terms, MOQ, lead time) is confirmed by sales, never invented. */
    var CHAT_PACKS = {
      en: {
        head: 'Al Husein International Paper — chat from the website',
        from: 'Sent from the Al Husein website chat.',
        a: {
          hello: 'Hello — good to have you here. Ask me about grades, sizes, packing, prices, labels, board or export, in any language.',
          thanks: 'Any time — we look forward to the order.',
          who:
            'Al Husein International Paper has converted and supplied paper in Giza, Egypt, since 1994. I am the site assistant for the AZHAR brand family; the sales desk confirms every order on WhatsApp.',
          products:
            'Five product lines under AZHAR: Copier (A4 office reams), Offset (uncoated press paper), Art-Couche (gloss or matt coated), Board (duplex, GD2, FBB, eco board, ODB) and Stick (self-adhesive labels).',
          sizes:
            'The standing lines are A4 and A3 reams — 500 sheets to the ream, five reams to the carton — and 70 × 100 cm sheets. Copy and printing grades run 70, 75 and 80 gsm. Tell us the size and gsm and we confirm stock.',
          packing:
            'Office reams are 500 sheets, five to a carton, shrink-wrapped. Offset moves as reels on pallet (RWOP) or bulk sheets on pallet (BPOP); board and labels ship in reels or sheets. Private-label wrap is available.',
          quote:
            'Send the grade, grammage, size, quantity and destination market — the sales desk replies with availability and a quotation. The same message reaches them on WhatsApp, and payment terms come with the quote.',
          samples:
            'For samples or a trial quantity, send the grade, gsm and size you need on WhatsApp — the sales desk confirms what can be sent and how.',
          labels:
            'Self-adhesive labels under AZHAR Stick: chromo, fluorescent or PVC faces with a solid-back or slit-back liner, in sheets cut to your size.',
          board:
            'Board under AZHAR: duplex board with GD2 liner, FBB folding box board, eco board and ODB Olaikan duplex board — reel, sheet or BPOP pallet.',
          export:
            'We palletise, shrink-wrap and prepare the shipping documents, and quote FOB from Egypt to markets across the Middle East and Africa. Tell us the destination port and the quantity.',
          where:
            'Plot 175, 179 Hamada Imam St., Industrial Zone 6, 6 October City, Giza 12566, Egypt. Visits are by appointment with sales; the team confirms a time on WhatsApp.',
          contact:
            'WhatsApp +20 110 130 0497, telephone +20 2 3820 4371, email huzefa.curim@ezzi-group.com. The sales desk replies in English or Arabic.',
          fallback:
            'Got it — I’ve saved your message. Tap the button below to send it on WhatsApp and the team replies from there.'
        }
      },
      ar: {
        head: 'شركة الحسين الدولية للورق — محادثة من الموقع',
        from: 'أُرسلت من محادثة موقع الحسين.',
        a: {
          hello: 'أهلاً وسهلاً! اسألني عن الأنواع والمقاسات والتغليف والأسعار والملصقات والكرتون والتصدير، بأي لغة.',
          thanks: 'على الرحب والسعة — في انتظار طلبك.',
          who:
            'شركة الحسين الدولية للورق تعمل في تجهيز وتوريد الورق في الجيزة بمصر منذ عام ١٩٩٤. أنا مساعد الموقع لعائلة AZHAR، وقسم المبيعات يؤكد كل طلب على واتساب.',
          products:
            'خمسة خطوط تحت علامة AZHAR: كوبير (رزم A4 للمكاتب)، وأوفست (ورق طباعة غير مطلي)، وكوشيه/أرت (مطلي لامع أو مطفي)، وبورد (دوبلكس وGD2 وFBB وإيكو بورد وODB)، وستيك (ملصقات لاصقة).',
          sizes:
            'المقاسات الأساسية هي رزم A4 وA3 — ٥٠٠ ورقة في الرزمة وخمس رزم في الكرتونة — وأفرخ ٧٠ × ١٠٠ سم. درجات التصوير والطباعة متوفرة بـ ٧٠ و٧٥ و٨٠ جم/م². أخبرنا بالمقاس والجرام لنؤكد التوافر.',
          packing:
            'رزم المكاتب ٥٠٠ ورقة، وخمس رزم في الكرتونة، مغلفة انكماشياً. والأوفست يُشحن بكرات على منصات (RWOP) أو أفرخ سائبة على منصات (BPOP)، والكرتون والملصقات بكرات أو أفرخ. والتغليف بعلامتكم متاح.',
          quote:
            'أرسل النوع والجرام والمقاس والكمية وسوق الوصول، ونرد عليك بالتوافر وعرض السعر. وتصل الرسالة نفسها إلى قسم المبيعات على واتساب، وشروط الدفع تُؤكد مع عرض السعر.',
          samples:
            'للعينات أو كمية تجريبية، أرسل النوع والجرام والمقاس على واتساب، ويؤكد قسم المبيعات ما يمكن إرساله وكيف.',
          labels:
            'الملصقات اللاصقة بأوجه كروم وفلورسنت وPVC بظهر صلب أو مشقوق، وتُقصّ على مقاسك.',
          board:
            'الكرتون تحت علامة AZHAR: دوبلكس بلاينر GD2، وكرتون العلب المطوية FBB، وإيكو بورد، وODB أولايكان دوبلكس — بكرات أو أفرخ أو منصات BPOP.',
          export:
            'نحمّل المنصات ونغلّفها انكماشياً ونجهّز مستندات الشحن، ونعرض الأسعار بشروط FOB من مصر إلى أسواق المنطقة وأفريقيا. أخبرنا بميناء الوصول والكمية.',
          where:
            'قطعة ١٧٥، ١٧٩ — شارع حمادة إمام، المنطقة الصناعية السادسة، مدينة 6 أكتوبر، الجيزة 12566، مصر. والزيارات بموعد مع قسم المبيعات؛ ويحدد الفريق الوقت على واتساب.',
          contact:
            'واتساب ‎+20 110 130 0497، والهاتف ‎+20 2 3820 4371، والبريد huzefa.curim@ezzi-group.com. قسم المبيعات يرد بالإنجليزية أو العربية.',
          fallback:
            'تمام — حفظت رسالتك. اضغط الزر بالأسفل لإرسالها على واتساب ويرد عليك الفريق من هناك.'
        }
      },
      fr: {
        head: 'Al Husein International Paper — discussion depuis le site',
        from: 'Envoyé depuis la discussion du site Al Husein.',
        a: {
          hello: 'Bonjour — bienvenue. Posez vos questions sur les qualités, formats, conditionnement, prix, étiquettes, carton ou export, dans votre langue.',
          thanks: 'Avec plaisir — nous attendons votre commande.',
          who:
            'Al Husein International Paper transforme et fournit du papier à Gizeh, en Égypte, depuis 1994. Je suis l’assistant du site pour la famille de marques AZHAR ; le service commercial confirme chaque commande sur WhatsApp.',
          products:
            'Cinq lignes sous AZHAR : Copier (rames A4 de bureau), Offset (papier d’impression non couché), Art-Couche (couché brillant ou mat), Board (duplex, GD2, FBB, carton écologique, ODB) et Stick (étiquettes auto-adhésives).',
          sizes:
            'Les lignes courantes sont les rames A4 et A3 — 500 feuilles par rame, cinq rames par carton — et les feuilles 70 × 100 cm. Les qualités copie et impression existent en 70, 75 et 80 g/m². Indiquez format et grammage, nous confirmons le stock.',
          packing:
            'Les rames de bureau font 500 feuilles, cinq par carton, sous film rétractable. L’Offset part en bobines sur palette (RWOP) ou en feuilles en vrac sur palette (BPOP) ; carton et étiquettes en bobines ou feuilles. L’emballage à votre marque est possible.',
          quote:
            'Envoyez la qualité, le grammage, le format, la quantité et le marché de destination : le service commercial répond avec la disponibilité et un devis. Le même message lui parvient sur WhatsApp, et les conditions de paiement accompagnent le devis.',
          samples:
            'Pour des échantillons ou une quantité d’essai, envoyez la qualité, le grammage et le format sur WhatsApp : le service commercial confirme ce qui peut être envoyé et comment.',
          labels:
            'Étiquettes auto-adhésives AZHAR Stick : faces chromo, fluorescentes ou PVC, doublure pleine ou fendue, en feuilles coupées à votre format.',
          board:
            'Carton AZHAR : duplex à doublure GD2, carton pliant FBB, carton écologique et ODB Olaikan duplex — en bobines, feuilles ou palettes BPOP.',
          export:
            'Nous palettisons, emballons sous film et préparons les documents d’expédition, avec des prix FOB depuis l’Égypte vers le Moyen-Orient et l’Afrique. Indiquez le port de destination et la quantité.',
          where:
            'Plot 175, 179 Hamada Imam St., Industrial Zone 6, 6 October City, Gizeh 12566, Égypte. Visites sur rendez-vous avec le service commercial, qui fixe l’heure sur WhatsApp.',
          contact:
            'WhatsApp +20 110 130 0497, téléphone +20 2 3820 4371, e-mail huzefa.curim@ezzi-group.com. Le service commercial répond en anglais ou en arabe.',
          fallback:
            'C’est noté — votre message est conservé. Appuyez sur le bouton ci-dessous pour l’envoyer sur WhatsApp ; l’équipe vous répond là-bas.'
        }
      },
      de: {
        head: 'Al Husein International Paper — Chat von der Website',
        from: 'Gesendet aus dem Chat der Al-Husein-Website.',
        a: {
          hello: 'Hallo — willkommen. Fragen Sie nach Sorten, Formaten, Verpackung, Preisen, Etiketten, Karton oder Export, in Ihrer Sprache.',
          thanks: 'Gern geschehen — wir freuen uns auf Ihre Bestellung.',
          who:
            'Al Husein International Paper verarbeitet und liefert seit 1994 Papier in Gizeh, Ägypten. Ich bin der Website-Assistent der Markenfamilie AZHAR; der Vertrieb bestätigt jede Bestellung per WhatsApp.',
          products:
            'Fünf Linien unter AZHAR: Copier (A4-Büropacken), Offset (ungestrichenes Druckpapier), Art-Couche (gestrichen, glänzend oder matt), Board (Duplex, GD2, FBB, Eco Board, ODB) und Stick (Selbstklebeetiketten).',
          sizes:
            'Standard sind A4- und A3-Packen — 500 Blatt pro Pack, fünf Pack pro Karton — sowie Bögen 70 × 100 cm. Kopier- und Druckpapier gibt es in 70, 75 und 80 g/m². Nennen Sie Format und Grammatur, wir bestätigen den Bestand.',
          packing:
            'Büropacken haben 500 Blatt, fünf pro Karton, schrumpffoliert. Offset liefern wir als Rollen auf Palette (RWOP) oder lose Bögen auf Palette (BPOP); Karton und Etiketten als Rollen oder Bögen. Private-Label-Verpackung ist möglich.',
          quote:
            'Senden Sie Sorte, Grammatur, Format, Menge und Zielmarkt — der Vertrieb antwortet mit Verfügbarkeit und Angebot. Dieselbe Nachricht erreicht ihn per WhatsApp, die Zahlungsbedingungen stehen im Angebot.',
          samples:
            'Für Muster oder eine Testmenge senden Sie Sorte, Grammatur und Format per WhatsApp — der Vertrieb bestätigt, was versandt werden kann und wie.',
          labels:
            'Selbstklebeetiketten AZHAR Stick: Chromo-, Fluoreszenz- oder PVC-Oberfläche, mit vollflächigem oder geschlitztem Träger, in Bögen auf Ihr Format geschnitten.',
          board:
            'Karton unter AZHAR: Duplex mit GD2-Decke, FBB Faltschachtelkarton, Eco Board und ODB Olaikan Duplex — als Rolle, Bogen oder BPOP-Palette.',
          export:
            'Wir palettieren, schrumpffolieren und bereiten die Versandpapiere vor und liefern FOB ab Ägypten in den Nahen Osten und nach Afrika. Nennen Sie Zielhafen und Menge.',
          where:
            'Plot 175, 179 Hamada Imam St., Industrial Zone 6, 6 October City, Gizeh 12566, Ägypten. Besuche nach Termin mit dem Vertrieb; die Uhrzeit wird per WhatsApp bestätigt.',
          contact:
            'WhatsApp +20 110 130 0497, Telefon +20 2 3820 4371, E-Mail huzefa.curim@ezzi-group.com. Der Vertrieb antwortet auf Englisch oder Arabisch.',
          fallback:
            'Verstanden — Ihre Nachricht ist gespeichert. Tippen Sie unten, um sie per WhatsApp zu senden; das Team antwortet dort.'
        }
      },
      es: {
        head: 'Al Husein International Paper — chat desde el sitio web',
        from: 'Enviado desde el chat del sitio de Al Husein.',
        a: {
          hello: 'Hola — bienvenido. Pregunte por calidades, formatos, embalaje, precios, etiquetas, cartón o exportación, en su idioma.',
          thanks: 'Con gusto — esperamos su pedido.',
          who:
            'Al Husein International Paper transforma y suministra papel en Giza, Egipto, desde 1994. Soy el asistente del sitio de la familia de marcas AZHAR; el equipo comercial confirma cada pedido por WhatsApp.',
          products:
            'Cinco líneas AZHAR: Copier (resmas A4 de oficina), Offset (papel de impresión sin estucar), Art-Couche (estucado brillo o mate), Board (dúplex, GD2, FBB, cartón ecológico, ODB) y Stick (etiquetas autoadhesivas).',
          sizes:
            'Las líneas habituales son resmas A4 y A3 —500 hojas por resma, cinco resmas por caja— y pliegos de 70 × 100 cm. Las calidades de copia e impresión van en 70, 75 y 80 g/m². Indique formato y gramaje y confirmamos existencias.',
          packing:
            'Las resmas de oficina llevan 500 hojas, cinco por caja, con film retráctil. El Offset se envía en bobinas sobre palet (RWOP) o pliegos a granel sobre palet (BPOP); cartón y etiquetas en bobinas o pliegos. Hay embalaje con su marca.',
          quote:
            'Envíe la calidad, el gramaje, el formato, la cantidad y el mercado de destino: el equipo comercial responde con disponibilidad y cotización. El mismo mensaje le llega por WhatsApp y las condiciones de pago van con la cotización.',
          samples:
            'Para muestras o una cantidad de prueba, envíe la calidad, el gramaje y el formato por WhatsApp; el equipo comercial confirma qué se puede enviar y cómo.',
          labels:
            'Etiquetas autoadhesivas AZHAR Stick: caras cromo, fluorescente o PVC, con respaldo macizo o troquelado, en pliegos cortados a su medida.',
          board:
            'Cartón AZHAR: dúplex con liner GD2, cartón plegadizo FBB, cartón ecológico y ODB Olaikan dúplex — en bobinas, pliegos o palets BPOP.',
          export:
            'Paletizamos, retractilamos y preparamos los documentos de envío, y cotizamos FOB desde Egipto a Oriente Medio y África. Indique el puerto de destino y la cantidad.',
          where:
            'Plot 175, 179 Hamada Imam St., Industrial Zone 6, 6 October City, Giza 12566, Egipto. Visitas con cita previa con el equipo de ventas, que confirma la hora por WhatsApp.',
          contact:
            'WhatsApp +20 110 130 0497, teléfono +20 2 3820 4371, correo huzefa.curim@ezzi-group.com. El equipo comercial responde en inglés o árabe.',
          fallback:
            'Entendido — su mensaje queda guardado. Pulse el botón de abajo para enviarlo por WhatsApp y el equipo le responde allí.'
        }
      },
      pt: {
        head: 'Al Husein International Paper — conversa a partir do site',
        from: 'Enviado a partir da conversa do site da Al Husein.',
        a: {
          hello: 'Olá — bem-vindo. Pergunte sobre qualidades, formatos, embalagem, preços, etiquetas, cartão ou exportação, no seu idioma.',
          thanks: 'Sempre às ordens — aguardamos o seu pedido.',
          who:
            'A Al Husein International Paper transforma e fornece papel no Giza, Egito, desde 1994. Sou o assistente do site da família de marcas AZHAR; a equipa comercial confirma cada pedido no WhatsApp.',
          products:
            'Cinco linhas AZHAR: Copier (resmas A4 de escritório), Offset (papel de impressão não revestido), Art-Couche (revestido brilho ou mate), Board (duplex, GD2, FBB, cartão ecológico, ODB) e Stick (etiquetas autoadesivas).',
          sizes:
            'As linhas habituais são resmas A4 e A3 — 500 folhas por resma, cinco resmas por caixa — e folhas de 70 × 100 cm. As qualidades de cópia e impressão existem em 70, 75 e 80 g/m². Indique formato e gramagem e confirmamos o stock.',
          packing:
            'As resmas de escritório têm 500 folhas, cinco por caixa, com filme retrátil. O Offset segue em bobinas sobre palete (RWOP) ou folhas a granel sobre palete (BPOP); cartão e etiquetas em bobinas ou folhas. Há embalagem com a sua marca.',
          quote:
            'Envie a qualidade, a gramagem, o formato, a quantidade e o mercado de destino: a equipa comercial responde com disponibilidade e cotação. A mesma mensagem chega por WhatsApp e as condições de pagamento acompanham a cotação.',
          samples:
            'Para amostras ou uma quantidade de teste, envie a qualidade, a gramagem e o formato por WhatsApp; a equipa comercial confirma o que pode ser enviado e como.',
          labels:
            'Etiquetas autoadesivas AZHAR Stick: faces cromas, fluorescentes ou PVC, com suporte maciço ou fendido, em folhas cortadas à sua medida.',
          board:
            'Cartão AZHAR: duplex com liner GD2, cartão dobrável FBB, cartão ecológico e ODB Olaikan duplex — em bobinas, folhas ou paletes BPOP.',
          export:
            'Paletizamos, envolvemos em filme e preparamos os documentos de embarque, com preços FOB do Egito para o Médio Oriente e África. Indique o porto de destino e a quantidade.',
          where:
            'Plot 175, 179 Hamada Imam St., Industrial Zone 6, 6 October City, Giza 12566, Egito. Visitas mediante marcação com a equipa comercial, que confirma a hora por WhatsApp.',
          contact:
            'WhatsApp +20 110 130 0497, telefone +20 2 3820 4371, e-mail huzefa.curim@ezzi-group.com. A equipa comercial responde em inglês ou árabe.',
          fallback:
            'Entendido — a sua mensagem ficou guardada. Toque no botão abaixo para a enviar no WhatsApp; a equipa responde por lá.'
        }
      },
      it: {
        head: 'Al Husein International Paper — chat dal sito',
        from: 'Inviato dalla chat del sito Al Husein.',
        a: {
          hello: 'Salve — benvenuto. Chieda di qualità, formati, imballaggio, prezzi, etichette, cartone o export, nella sua lingua.',
          thanks: 'Prego — attendiamo il suo ordine.',
          who:
            'Al Husein International Paper trasforma e fornisce carta a Giza, in Egitto, dal 1994. Sono l’assistente del sito della famiglia AZHAR; il servizio commerciale conferma ogni ordine su WhatsApp.',
          products:
            'Cinque linee AZHAR: Copier (risme A4 per ufficio), Offset (carta da stampa non patinata), Art-Couche (patinata lucida o opaca), Board (duplex, GD2, FBB, cartone ecologico, ODB) e Stick (etichette autoadesive).',
          sizes:
            'Le linee standard sono risme A4 e A3 — 500 fogli per risma, cinque risme per cartone — e fogli 70 × 100 cm. Le qualità copia e stampa sono in 70, 75 e 80 g/m². Indichi formato e grammatura, confermiamo la disponibilità.',
          packing:
            'Le risme da ufficio hanno 500 fogli, cinque per cartone, con film termoretraibile. L’Offset parte in bobine su pallet (RWOP) o fogli sfusi su pallet (BPOP); cartone ed etichette in bobine o fogli. È disponibile l’imballaggio con il suo marchio.',
          quote:
            'Invii qualità, grammatura, formato, quantità e mercato di destinazione: il servizio commerciale risponde con disponibilità e preventivo. Lo stesso messaggio arriva su WhatsApp e le condizioni di pagamento accompagnano il preventivo.',
          samples:
            'Per campioni o una quantità di prova invii qualità, grammatura e formato su WhatsApp; il servizio commerciale conferma cosa può essere inviato e come.',
          labels:
            'Etichette autoadesive AZHAR Stick: facce cromo, fluorescente o PVC, supporto pieno o fessurato, in fogli tagliati a misura.',
          board:
            'Cartone AZHAR: duplex con liner GD2, cartoncino pieghevole FBB, cartone ecologico e ODB Olaikan duplex — in bobine, fogli o pallet BPOP.',
          export:
            'Palletizziamo, avvolgiamo con film e prepariamo i documenti di spedizione, con prezzi FOB dall’Egitto verso Medio Oriente e Africa. Indichi porto di destinazione e quantità.',
          where:
            'Plot 175, 179 Hamada Imam St., Industrial Zone 6, 6 October City, Giza 12566, Egitto. Visite su appuntamento con il servizio commerciale, che conferma l’orario su WhatsApp.',
          contact:
            'WhatsApp +20 110 130 0497, telefono +20 2 3820 4371, e-mail huzefa.curim@ezzi-group.com. Il servizio commerciale risponde in inglese o arabo.',
          fallback:
            'Ricevuto — il messaggio è salvato. Tocchi il pulsante sotto per inviarlo su WhatsApp; il team risponde lì.'
        }
      },
      nl: {
        head: 'Al Husein International Paper — chat vanaf de website',
        from: 'Verzonden vanuit de chat op de website van Al Husein.',
        a: {
          hello: 'Hallo — welkom. Vraag naar soorten, formaten, verpakking, prijzen, etiketten, karton of export, in uw taal.',
          thanks: 'Graag gedaan — we kijken uit naar uw bestelling.',
          who:
            'Al Husein International Paper verwerkt en levert sinds 1994 papier in Gizeh, Egypte. Ik ben de website-assistent van de merkfamilie AZHAR; de verkoop bevestigt elke bestelling via WhatsApp.',
          products:
            'Vijf lijnen onder AZHAR: Copier (A4-kantoorpakken), Offset (ongecoat drukwerkpapier), Art-Couche (gecoat glanzend of mat), Board (duplex, GD2, FBB, ecoboard, ODB) en Stick (zelfklevende etiketten).',
          sizes:
            'De standaardlijnen zijn A4- en A3-pakken — 500 vel per pak, vijf pakken per doos — en vellen van 70 × 100 cm. Kopieer- en drukkwaliteiten zijn er in 70, 75 en 80 g/m². Noem formaat en grammage, dan bevestigen we de voorraad.',
          packing:
            'Kantoorpakken hebben 500 vel, vijf per doos, in krimpfolie. Offset gaat als rollen op pallet (RWOP) of losse vellen op pallet (BPOP); karton en etiketten als rollen of vellen. Verpakking met uw eigen merk is mogelijk.',
          quote:
            'Stuur soort, grammage, formaat, hoeveelheid en bestemmingsmarkt — de verkoop antwoordt met beschikbaarheid en een offerte. Hetzelfde bericht komt via WhatsApp binnen en de betalingsvoorwaarden staan in de offerte.',
          samples:
            'Voor monsters of een proefhoeveelheid stuurt u soort, grammage en formaat via WhatsApp; de verkoop bevestigt wat er verstuurd kan worden en hoe.',
          labels:
            'Zelfklevende etiketten AZHAR Stick: chromo-, fluorescerende of PVC-folie, met massieve of gesneden drager, in vellen op maat gesneden.',
          board:
            'Karton onder AZHAR: duplex met GD2-deklaag, FBB-vouwkarton, ecoboard en ODB Olaikan duplex — als rol, vel of BPOP-pallet.',
          export:
            'Wij palletiseren, wikkelen in krimpfolie en verzorgen de verzenddocumenten, met FOB-prijzen vanuit Egypte naar het Midden-Oosten en Afrika. Noem de bestemmingshaven en de hoeveelheid.',
          where:
            'Plot 175, 179 Hamada Imam St., Industrial Zone 6, 6 October City, Gizeh 12566, Egypte. Bezoeken op afspraak met de verkoop, die de tijd via WhatsApp bevestigt.',
          contact:
            'WhatsApp +20 110 130 0497, telefoon +20 2 3820 4371, e-mail huzefa.curim@ezzi-group.com. De verkoop antwoordt in het Engels of Arabisch.',
          fallback:
            'Begrepen — uw bericht is bewaard. Tik op de knop hieronder om het via WhatsApp te versturen; het team antwoordt daar.'
        }
      },
      pl: {
        head: 'Al Husein International Paper — czat ze strony',
        from: 'Wysłano z czatu strony Al Husein.',
        a: {
          hello: 'Dzień dobry — witamy. Proszę pytać o gatunki, formaty, pakowanie, ceny, etykiety, tekturę lub eksport, w swoim języku.',
          thanks: 'Cała przyjemność po naszej stronie — czekamy na zamówienie.',
          who:
            'Al Husein International Paper przetwarza i dostarcza papier w Gizie w Egipcie od 1994 roku. Jestem asystentem strony rodziny marek AZHAR; dział handlowy potwierdza każde zamówienie na WhatsAppie.',
          products:
            'Pięć linii AZHAR: Copier (ryzy A4 do biur), Offset (papier drukarski niepowlekany), Art-Couche (powlekany błyszczący lub matowy), Board (duplex, GD2, FBB, tektura ekologiczna, ODB) i Stick (etykiety samoprzylepne).',
          sizes:
            'Standardowe linie to ryzy A4 i A3 — 500 arkuszy w ryzie, pięć ryz w kartonie — oraz arkusze 70 × 100 cm. Gatunki do kopiowania i druku występują w 70, 75 i 80 g/m². Proszę podać format i gramaturę, potwierdzimy stan.',
          packing:
            'Ryzy biurowe mają 500 arkuszy, pięć w kartonie, w folii kurczliwej. Offset wysyłamy w rolkach na palecie (RWOP) lub luzem w arkuszach na palecie (BPOP); tektura i etykiety w rolkach lub arkuszach. Możliwe pakowanie pod własną marką.',
          quote:
            'Proszę przesłać gatunek, gramaturę, format, ilość i rynek docelowy — dział handlowy odpowie dostępnością i ofertą. Ta sama wiadomość trafia na WhatsApp, a warunki płatności są w ofercie.',
          samples:
            'W sprawie próbek lub ilości testowej proszę wysłać gatunek, gramaturę i format na WhatsApp; dział handlowy potwierdzi, co można wysłać i w jaki sposób.',
          labels:
            'Etykiety samoprzylepne AZHAR Stick: podłoże chromo, fluorescencyjne lub PVC, podkład pełny lub cięty, w arkuszach ciętych na wymiar.',
          board:
            'Tektura AZHAR: duplex z wierzchnią warstwą GD2, tektura składana FBB, tektura ekologiczna i ODB Olaikan duplex — w rolkach, arkuszach lub paletach BPOP.',
          export:
            'Paletyzujemy, owijamy folią i przygotowujemy dokumenty wysyłkowe, oferując ceny FOB z Egiptu na Bliski Wschód i do Afryki. Proszę podać port docelowy i ilość.',
          where:
            'Plot 175, 179 Hamada Imam St., Industrial Zone 6, 6 October City, Giza 12566, Egipt. Wizyty po umówieniu z działem handlowym, który potwierdza termin na WhatsAppie.',
          contact:
            'WhatsApp +20 110 130 0497, telefon +20 2 3820 4371, e-mail huzefa.curim@ezzi-group.com. Dział handlowy odpowiada po angielsku lub arabsku.',
          fallback:
            'Rozumiem — wiadomość została zapisana. Proszę nacisnąć przycisk poniżej, aby wysłać ją na WhatsApp; zespół odpowie tam.'
        }
      },
      ru: {
        head: 'Al Husein International Paper — чат с сайта',
        from: 'Отправлено из чата на сайте Al Husein.',
        a: {
          hello: 'Здравствуйте — добро пожаловать. Спрашивайте о сортах, форматах, упаковке, ценах, этикетках, картоне или экспорте — на вашем языке.',
          thanks: 'Всегда рады — ждём вашего заказа.',
          who:
            'Al Husein International Paper перерабатывает и поставляет бумагу в Гизе, Египет, с 1994 года. Я помощник сайта семейства брендов AZHAR; отдел продаж подтверждает каждый заказ в WhatsApp.',
          products:
            'Пять линеек AZHAR: Copier (офисные пачки A4), Offset (немелованная печатная бумага), Art-Couche (мелованная глянцевая или матовая), Board (дуплекс, GD2, FBB, эко-картон, ODB) и Stick (самоклеящиеся этикетки).',
          sizes:
            'Основные позиции — пачки A4 и A3 (500 листов в пачке, пять пачек в коробке) и листы 70 × 100 см. Копировальные и печатные сорта выпускаются 70, 75 и 80 г/м². Сообщите формат и плотность, и мы подтвердим наличие.',
          packing:
            'В офисной пачке 500 листов, пять пачек в коробке, в термоусадочной плёнке. Offset поставляется рулонами на палете (RWOP) или листами навалом на палете (BPOP); картон и этикетки — рулонами или листами. Возможна упаковка под вашим брендом.',
          quote:
            'Пришлите сорт, плотность, формат, количество и рынок назначения — отдел продаж ответит о наличии и пришлёт предложение. Это же сообщение поступит в WhatsApp, а условия оплаты указаны в предложении.',
          samples:
            'Для образцов или пробной партии пришлите сорт, плотность и формат в WhatsApp; отдел продаж подтвердит, что можно отправить и каким способом.',
          labels:
            'Самоклеящиеся этикетки AZHAR Stick: основы хромо, флуоресцентная или ПВХ, подложка сплошная или разрезанная, листы режутся под ваш размер.',
          board:
            'Картон AZHAR: дуплекс с покрытием GD2, складной картон FBB, эко-картон и ODB Olaikan дуплекс — в рулонах, листах или на палетах BPOP.',
          export:
            'Мы палетируем, упаковываем в плёнку и готовим отгрузочные документы, предлагая цены FOB из Египта на Ближний Восток и в Африку. Укажите порт назначения и количество.',
          where:
            'Plot 175, 179 Hamada Imam St., Industrial Zone 6, 6 October City, Гиза 12566, Египет. Визиты — по договорённости с отделом продаж, время подтверждают в WhatsApp.',
          contact:
            'WhatsApp +20 110 130 0497, телефон +20 2 3820 4371, e-mail huzefa.curim@ezzi-group.com. Отдел продаж отвечает на английском или арабском.',
          fallback:
            'Принято — сообщение сохранено. Нажмите кнопку ниже, чтобы отправить его в WhatsApp; там вам ответит команда.'
        }
      },
      tr: {
        head: 'Al Husein International Paper — web sitesinden sohbet',
        from: 'Al Husein web sitesi sohbetinden gönderildi.',
        a: {
          hello: 'Merhaba — hoş geldiniz. Cins, ebat, ambalaj, fiyat, etiket, karton veya ihracat hakkında kendi dilinizde sorabilirsiniz.',
          thanks: 'Rica ederiz — siparişinizi bekliyoruz.',
          who:
            'Al Husein International Paper, 1994’ten beri Giza, Mısır’da kâğıt işleyip tedarik ediyor. Ben AZHAR marka ailesinin site asistanıyım; satış ekibi her siparişi WhatsApp’tan teyit eder.',
          products:
            'AZHAR altında beş hat: Copier (A4 ofis topakları), Offset (kaplamasız baskı kâğıdı), Art-Couche (parlak veya mat kaplamalı), Board (duplex, GD2, FBB, eko karton, ODB) ve Stick (kendinden yapışkanlı etiketler).',
          sizes:
            'Standart hatlar A4 ve A3 topakları — top başına 500 yaprak, kolide beş top — ve 70 × 100 cm tabakalardır. Fotokopi ve baskı cinsleri 70, 75 ve 80 g/m² olarak bulunur. Ebat ve gramajı söyleyin, stoğu teyit edelim.',
          packing:
            'Ofis topakları 500 yaprak, kolide beş top, şrink filmli. Offset palet üzerinde rulo (RWOP) veya palet üzerinde dökme tabaka (BPOP) olarak sevk edilir; karton ve etiketler rulo veya tabaka gelir. Kendi markanızla ambalaj mümkündür.',
          quote:
            'Cins, gramaj, ebat, miktar ve hedef pazarı gönderin — satış ekibi stok durumu ve fiyat teklifiyle döner. Aynı mesaj WhatsApp’a da ulaşır; ödeme koşulları teklifle birlikte verilir.',
          samples:
            'Numune veya deneme miktarı için cins, gramaj ve ebadı WhatsApp’tan gönderin; satış ekibi neyin nasıl gönderilebileceğini teyit eder.',
          labels:
            'AZHAR Stick kendinden yapışkanlı etiketler: kromo, floresan veya PVC yüzey, tam veya yarık astar, ölçünüze göre kesilmiş tabakalar.',
          board:
            'AZHAR karton: GD2 kaplamalı duplex, FBB katlanır karton, eko karton ve ODB Olaikan duplex — rulo, tabaka veya BPOP palet olarak.',
          export:
            'Paletliyor, şrink filmle sarıyor ve sevkiyat belgelerini hazırlıyoruz; Mısır’dan Orta Doğu ve Afrika’ya FOB fiyat veriyoruz. Varış limanını ve miktarı belirtin.',
          where:
            'Plot 175, 179 Hamada Imam St., Industrial Zone 6, 6 October City, Giza 12566, Mısır. Ziyaretler satış ekibiyle randevu ile; saat WhatsApp’tan teyit edilir.',
          contact:
            'WhatsApp +20 110 130 0497, telefon +20 2 3820 4371, e-posta huzefa.curim@ezzi-group.com. Satış ekibi İngilizce veya Arapça yanıt verir.',
          fallback:
            'Anlaşıldı — mesajınız kaydedildi. WhatsApp’tan göndermek için aşağıdaki düğmeye dokunun; ekip oradan yanıtlar.'
        }
      },
      el: {
        head: 'Al Husein International Paper — συνομιλία από τον ιστότοπο',
        from: 'Στάλθηκε από τη συνομιλία του ιστότοπου Al Husein.',
        a: {
          hello: 'Γεια σας — καλώς ήρθατε. Ρωτήστε για ποιότητες, μεγέθη, συσκευασία, τιμές, ετικέτες, χαρτόνι ή εξαγωγή, στη γλώσσα σας.',
          thanks: 'Στη διάθεσή σας — περιμένουμε την παραγγελία σας.',
          who:
            'Η Al Husein International Paper μεταποιεί και προμηθεύει χαρτί στη Γκίζα της Αιγύπτου από το 1994. Είμαι ο βοηθός του ιστότοπου για την οικογένεια AZHAR· το τμήμα πωλήσεων επιβεβαιώνει κάθε παραγγελία στο WhatsApp.',
          products:
            'Πέντε σειρές AZHAR: Copier (δέσμες A4 γραφείου), Offset (χαρτί εκτύπωσης χωρίς επίχρισμα), Art-Couche (επιχρισμένο γυαλιστερό ή ματ), Board (δούπλεξ, GD2, FBB, οικολογικό χαρτόνι, ODB) και Stick (αυτοκόλλητες ετικέτες).',
          sizes:
            'Οι βασικές σειρές είναι δέσμες A4 και A3 — 500 φύλλα ανά δέσμη, πέντε δέσμες ανά χαρτοκιβώτιο — και φύλλα 70 × 100 εκ. Οι ποιότητες αντιγραφής και εκτύπωσης διατίθενται σε 70, 75 και 80 g/m². Πείτε μέγεθος και gsm και επιβεβαιώνουμε το απόθεμα.',
          packing:
            'Οι δέσμες γραφείου έχουν 500 φύλλα, πέντε ανά χαρτοκιβώτιο, με σελοφάν. Το Offset αποστέλλεται σε ρολά πάνω σε παλέτα (RWOP) ή χύμα φύλλα σε παλέτα (BPOP)· χαρτόνι και ετικέτες σε ρολά ή φύλλα. Διατίθεται συσκευασία με το δικό σας σήμα.',
          quote:
            'Στείλτε ποιότητα, gsm, μέγεθος, ποσότητα και αγορά προορισμού — το τμήμα πωλήσεων απαντά με διαθεσιμότητα και προσφορά. Το ίδιο μήνυμα φτάνει στο WhatsApp και οι όροι πληρωμής συνοδεύουν την προσφορά.',
          samples:
            'Για δείγματα ή ποσότητα δοκιμής, στείλτε ποιότητα, gsm και μέγεθος στο WhatsApp· το τμήμα πωλήσεων επιβεβαιώνει τι μπορεί να σταλεί και πώς.',
          labels:
            'Αυτοκόλλητες ετικέτες AZHAR Stick: όψη κρόμο, φθορίζουσα ή PVC, υπόστρωμα συμπαγές ή χαραγμένο, σε φύλλα κομμένα στο μέγεθός σας.',
          board:
            'Χαρτόνι AZHAR: δούπλεξ με επένδυση GD2, αναδιπλούμενο χαρτόνι FBB, οικολογικό χαρτόνι και ODB Olaikan δούπλεξ — σε ρολά, φύλλα ή παλέτες BPOP.',
          export:
            'Παλετοποιούμε, τυλίγουμε με μεμβράνη και ετοιμάζουμε τα έγγραφα αποστολής, με τιμές FOB από την Αίγυπτο προς τη Μέση Ανατολή και την Αφρική. Πείτε λιμάνι προορισμού και ποσότητα.',
          where:
            'Plot 175, 179 Hamada Imam St., Industrial Zone 6, 6 October City, Γκίζα 12566, Αίγυπτος. Επισκέψεις κατόπιν ραντεβού με τις πωλήσεις, που επιβεβαιώνουν την ώρα στο WhatsApp.',
          contact:
            'WhatsApp +20 110 130 0497, τηλέφωνο +20 2 3820 4371, email huzefa.curim@ezzi-group.com. Το τμήμα πωλήσεων απαντά στα αγγλικά ή στα αραβικά.',
          fallback:
            'Κατανοητό — το μήνυμά σας αποθηκεύτηκε. Πατήστε το κουμπί παρακάτω για αποστολή στο WhatsApp· η ομάδα απαντά εκεί.'
        }
      },
      hi: {
        head: 'Al Husein International Paper — वेबसाइट से चैट',
        from: 'Al Husein वेबसाइट चैट से भेजा गया।',
        a: {
          hello: 'नमस्ते — स्वागत है। कागज़ की किस्म, आकार, पैकिंग, कीमत, लेबल, बोर्ड या निर्यात के बारे में अपनी भाषा में पूछें।',
          thanks: 'कोई बात नहीं — हम आपके ऑर्डर के इंतज़ार में हैं।',
          who:
            'Al Husein International Paper 1994 से गीज़ा, मिस्र में कागज़ तैयार और आपूर्ति करता है। मैं AZHAR ब्रांड परिवार का वेबसाइट सहायक हूँ; सेल्स टीम हर ऑर्डर की पुष्टि WhatsApp पर करती है।',
          products:
            'AZHAR के तहत पाँच श्रेणियाँ: Copier (ऑफिस के लिए A4 कागज़ की रीमें), Offset (बिना कोटिंग वाला प्रिंटिंग कागज़), Art-Couche (चमकदार या मैट कोटेड), Board (डुप्लेक्स, GD2, FBB, इको बोर्ड, ODB) और Stick (स्व-चिपकने वाले लेबल)।',
          sizes:
            'मुख्य लाइनें A4 और A3 कागज़ की रीमें हैं — प्रति रीम 500 शीट, प्रति कार्टन पाँच रीमें — और 70 × 100 सेमी शीट। कॉपी और प्रिंटिंग किस्में 70, 75 और 80 gsm में हैं। आकार और gsm बताएँ, हम स्टॉक की पुष्टि करेंगे।',
          packing:
            'ऑफिस की रीमों में 500 शीट होती हैं, कार्टन में पाँच रीमें, श्रिंक रैप के साथ। Offset पैलेट पर रोल (RWOP) या पैलेट पर बल्क शीट (BPOP) में भेजा जाता है; बोर्ड और लेबल रोल या शीट में। अपने ब्रांड की पैकिंग उपलब्ध है।',
          quote:
            'किस्म, ग्रामेज, आकार, मात्रा और गंतव्य बाज़ार भेजें — सेल्स डेस्क उपलब्धता और कीमत के साथ जवाब देगा। वही संदेश WhatsApp पर भी पहुँचता है और भुगतान की शर्तें कोटेशन के साथ आती हैं।',
          samples:
            'नमूने या परीक्षण मात्रा के लिए किस्म, gsm और आकार WhatsApp पर भेजें; सेल्स डेस्क बताएगा कि क्या और कैसे भेजा जा सकता है।',
          labels:
            'AZHAR Stick स्व-चिपकने वाले लेबल: क्रोमो, फ्लोरोसेंट या PVC सतह, सॉलिड-बैक या स्लिट-बैक लाइनर, आपके आकार में कटी शीट।',
          board:
            'AZHAR बोर्ड: GD2 लाइनर वाला डुप्लेक्स, FBB फोल्डिंग बॉक्स बोर्ड, इको बोर्ड और ODB ओलाइकन डुप्लेक्स — रोल, शीट या BPOP पैलेट में।',
          export:
            'हम पैलेटिंग, श्रिंक रैप और शिपिंग दस्तावेज़ तैयार करते हैं, और मिस्र से मध्य पूर्व तथा अफ़्रीका के लिए FOB कीमत देते हैं। गंतव्य बंदरगाह और मात्रा बताएँ।',
          where:
            'Plot 175, 179 Hamada Imam St., Industrial Zone 6, 6 October City, गीज़ा 12566, मिस्र। विज़िट सेल्स से अपॉइंटमेंट पर; समय WhatsApp पर तय होता है।',
          contact:
            'WhatsApp +20 110 130 0497, फ़ोन +20 2 3820 4371, ईमेल huzefa.curim@ezzi-group.com। सेल्स डेस्क अंग्रेज़ी या अरबी में जवाब देता है।',
          fallback:
            'समझ गया — आपका संदेश सहेज लिया गया है। नीचे के बटन से इसे WhatsApp पर भेजें; टीम वहीं जवाब देगी।'
        }
      },
      mr: {
        head: 'Al Husein International Paper — वेबसाइटवरून चॅट',
        from: 'Al Husein वेबसाइट चॅटमधून पाठवले.',
        a: {
          hello: 'नमस्कार — स्वागत आहे. कागदाचे प्रकार, आकार, पॅकिंग, किंमत, लेबल, बोर्ड किंवा निर्यात याबद्दल तुमच्या भाषेत विचारा.',
          thanks: 'काही हरकत नाही — आम्ही तुमच्या ऑर्डरची वाट पाहत आहोत.',
          who:
            'Al Husein International Paper 1994 पासून गिझा, इजिप्तमध्ये कागद तयार करून पुरवतो. मी AZHAR ब्रँड कुटुंबाचा वेबसाइट सहाय्यक आहे; सेल्स टीम प्रत्येक ऑर्डर WhatsApp वर निश्चित करते.',
          products:
            'AZHAR अंतर्गत पाच श्रेणी: Copier (ऑफिससाठी A4 रिम), Offset (कोटिंग नसलेला छपाई कागद), Art-Couche (चमकदार किंवा मॅट कोटेड), Board (डुप्लेक्स, GD2, FBB, इको बोर्ड, ODB) आणि Stick (स्व-चिकट लेबल).',
          sizes:
            'मुख्य लाइन्स A4 आणि A3 रिम आहेत — एका रिममध्ये 500 पाने, एका कार्टनमध्ये पाच रिम — आणि 70 × 100 सेमी पाने. कॉपी आणि छपाई प्रकार 70, 75 आणि 80 gsm मध्ये आहेत. आकार आणि gsm सांगा, आम्ही स्टॉक निश्चित करू.',
          packing:
            'ऑफिस रिममध्ये 500 पाने, कार्टनमध्ये पाच रिम, श्रिंक रॅपसह. Offset पॅलेटवर रोल (RWOP) किंवा पॅलेटवर बल्क पाने (BPOP) म्हणून पाठवला जातो; बोर्ड आणि लेबल रोल किंवा पानांमध्ये. तुमच्या ब्रँडची पॅकिंग उपलब्ध आहे.',
          quote:
            'प्रकार, ग्रामेज, आकार, प्रमाण आणि गंतव्य बाजार पाठवा — सेल्स डेस्क उपलब्धता आणि किंमतीसह उत्तर देईल. तोच संदेश WhatsApp वरही पोहोचतो आणि पेमेंट अटी कोटेशनसोबत येतात.',
          samples:
            'नमुने किंवा चाचणी प्रमाणासाठी प्रकार, gsm आणि आकार WhatsApp वर पाठवा; सेल्स डेस्क काय आणि कसे पाठवता येईल ते निश्चित करेल.',
          labels:
            'AZHAR Stick स्व-चिकट लेबल: क्रोमो, फ्लोरोसेंट किंवा PVC पृष्ठभाग, सॉलिड-बॅक किंवा स्लिट-बॅक लाइनर, तुमच्या आकारात कापलेली पाने.',
          board:
            'AZHAR बोर्ड: GD2 लाइनरसह डुप्लेक्स, FBB फोल्डिंग बॉक्स बोर्ड, इको बोर्ड आणि ODB ओलाइकन डुप्लेक्स — रोल, पाने किंवा BPOP पॅलेटमध्ये.',
          export:
            'आम्ही पॅलेटिंग, श्रिंक रॅप आणि शिपिंग कागदपत्रे तयार करतो, आणि इजिप्तहून मध्य पूर्व व आफ्रिकेसाठी FOB दर देतो. गंतव्य बंदर आणि प्रमाण सांगा.',
          where:
            'Plot 175, 179 Hamada Imam St., Industrial Zone 6, 6 October City, गिझा 12566, इजिप्त. भेटी सेल्सशी वेळ ठरवून; वेळ WhatsApp वर निश्चित होते.',
          contact:
            'WhatsApp +20 110 130 0497, फोन +20 2 3820 4371, ईमेल huzefa.curim@ezzi-group.com. सेल्स डेस्क इंग्रजी किंवा अरबीमध्ये उत्तर देते.',
          fallback:
            'समजले — तुमचा संदेश जतन केला आहे. खालील बटणाने तो WhatsApp वर पाठवा; टीम तिथे उत्तर देईल.'
        }
      },
      bn: {
        head: 'Al Husein International Paper — ওয়েবসাইট থেকে চ্যাট',
        from: 'Al Husein ওয়েবসাইট চ্যাট থেকে পাঠানো হয়েছে।',
        a: {
          hello: 'নমস্কার — স্বাগতম। কাগজের ধরন, মাপ, প্যাকিং, দাম, লেবেল, বোর্ড বা রপ্তানি সম্পর্কে আপনার ভাষায় জিজ্ঞাসা করুন।',
          thanks: 'কোনো ব্যাপার নেই — আমরা আপনার অর্ডারের অপেক্ষায় আছি।',
          who:
            'Al Husein International Paper ১৯৯৪ সাল থেকে গিজা, মিসরে কাগজ প্রস্তুত ও সরবরাহ করে। আমি AZHAR ব্র্যান্ড পরিবারের ওয়েবসাইট সহায়ক; সেলস টিম প্রতিটি অর্ডার WhatsApp-এ নিশ্চিত করে।',
          products:
            'AZHAR-এর পাঁচটি লাইন: Copier (অফিসের A4 রিম), Offset (কোটিং ছাড়া প্রিন্টিং কাগজ), Art-Couche (গ্লস বা ম্যাট কোটেড), Board (ডুপ্লেক্স, GD2, FBB, ইকো বোর্ড, ODB) এবং Stick (সেলফ-অ্যাডহেসিভ লেবেল)।',
          sizes:
            'প্রধান লাইন A4 ও A3 রিম — প্রতি রিমে ৫০০ শিট, কার্টনে পাঁচ রিম — এবং ৭০ × ১০০ সেমি শিট। কপি ও প্রিন্টিং গ্রেড ৭০, ৭৫ ও ৮০ gsm-এ পাওয়া যায়। মাপ ও gsm জানান, আমরা স্টক নিশ্চিত করব।',
          packing:
            'অফিস রিমে ৫০০ শিট, কার্টনে পাঁচ রিম, শ্রিংক র্যাপসহ। Offset প্যালেটে রোল (RWOP) বা প্যালেটে বাল্ক শিট (BPOP) হিসেবে যায়; বোর্ড ও লেবেল রোল বা শিটে। নিজের ব্র্যান্ডের প্যাকিং পাওয়া যায়।',
          quote:
            'ধরন, গ্রামেজ, মাপ, পরিমাণ ও গন্তব্য বাজার পাঠান — সেলস ডেস্ক স্টক ও দাম জানিয়ে উত্তর দেবে। একই বার্তা WhatsApp-এ পৌঁছায় এবং পেমেন্ট শর্তাবলি কোটেশনের সাথে আসে।',
          samples:
            'নমুনা বা পরীক্ষামূলক পরিমাণের জন্য ধরন, gsm ও মাপ WhatsApp-এ পাঠান; সেলস ডেস্ক জানাবে কী এবং কীভাবে পাঠানো যাবে।',
          labels:
            'AZHAR Stick সেলফ-অ্যাডহেসিভ লেবেল: ক্রোমো, ফ্লুরোসেন্ট বা PVC ফেস, সলিড-ব্যাক বা স্লিট-ব্যাক লাইনার, আপনার মাপে কাটা শিট।',
          board:
            'AZHAR বোর্ড: GD2 লাইনারসহ ডুপ্লেক্স, FBB ফোল্ডিং বক্স বোর্ড, ইকো বোর্ড ও ODB ওলাইকান ডুপ্লেক্স — রোল, শিট বা BPOP প্যালেটে।',
          export:
            'আমরা প্যালেটিং, শ্রিংক র্যাপ ও শিপিং ডকুমেন্ট প্রস্তুত করি এবং মিসর থেকে মধ্যপ্রাচ্য ও আফ্রিকায় FOB দাম দিই। গন্তব্য বন্দর ও পরিমাণ জানান।',
          where:
            'Plot 175, 179 Hamada Imam St., Industrial Zone 6, 6 October City, গিজা ১২৫৬৬, মিসর। সেলসের সঙ্গে অ্যাপয়েন্টমেন্ট নিয়ে সাক্ষাৎ; সময় WhatsApp-এ নিশ্চিত হয়।',
          contact:
            'WhatsApp +20 110 130 0497, ফোন +20 2 3820 4371, ইমেল huzefa.curim@ezzi-group.com। সেলস ডেস্ক ইংরেজি বা আরবিতে উত্তর দেয়।',
          fallback:
            'বুঝেছি — আপনার বার্তা সংরক্ষিত হয়েছে। নিচের বোতামে চাপ দিয়ে WhatsApp-এ পাঠান; টিম সেখানেই উত্তর দেবে।'
        }
      },
      gu: {
        head: 'Al Husein International Paper — વેબસાઇટ પરથી ચેટ',
        from: 'Al Husein વેબસાઇટ ચેટ પરથી મોકલ્યું.',
        a: {
          hello: 'નમસ્તે — સ્વાગત છે. કાગળના પ્રકાર, માપ, પેકિંગ, ભાવ, લેબલ, બોર્ડ કે નિકાસ વિશે તમારી ભાષામાં પૂછો.',
          thanks: 'કોઈ વાંધો નહીં — અમે તમારા ઓર્ડરની રાહ જોઈએ છીએ.',
          who:
            'Al Husein International Paper 1994થી ગીઝા, ઇજિપ્તમાં કાગળ તૈયાર કરે છે અને પૂરો પાડે છે. હું AZHAR બ્રાન્ડ પરિવારનો વેબસાઇટ સહાયક છું; સેલ્સ ટીમ દરેક ઓર્ડર WhatsApp પર નિશ્ચિત કરે છે.',
          products:
            'AZHAR હેઠળ પાંચ લાઇન: Copier (ઓફિસ માટે A4 રિઅમ), Offset (કોટિંગ વગરનું પ્રિન્ટિંગ કાગળ), Art-Couche (ચમકદાર કે મેટ કોટેડ), Board (ડુપ્લેક્સ, GD2, FBB, ઇકો બોર્ડ, ODB) અને Stick (સ્વ-ચીપકનારા લેબલ).',
          sizes:
            'મુખ્ય લાઇન A4 અને A3 રિઅમ છે — એક રિઅમમાં 500 શીટ, કાર્ટનમાં પાંચ રિઅમ — અને 70 × 100 સેમી શીટ. કોપી અને પ્રિન્ટિંગ ગ્રેડ 70, 75 અને 80 gsm માં છે. માપ અને gsm જણાવો, અમે સ્ટોક નિશ્ચિત કરીશું.',
          packing:
            'ઓફિસ રિઅમમાં 500 શીટ, કાર્ટનમાં પાંચ રિઅમ, શ્રિંક રેપ સાથે. Offset પેલેટ પર રીલ (RWOP) અથવા પેલેટ પર બલ્ક શીટ (BPOP) તરીકે જાય છે; બોર્ડ અને લેબલ રીલ કે શીટમાં. તમારી બ્રાન્ડનું પેકિંગ ઉપલબ્ધ છે.',
          quote:
            'પ્રકાર, ગ્રામેજ, માપ, જથ્થો અને ગંતવ્ય બજાર મોકલો — સેલ્સ ડેસ્ક ઉપલબ્ધતા અને ભાવ સાથે જવાબ આપશે. એ જ સંદેશ WhatsApp પર પણ પહોંચે છે અને ચુકવણીની શરતો ક્વોટેશન સાથે આવે છે.',
          samples:
            'નમૂના કે પરીક્ષણ જથ્થા માટે પ્રકાર, gsm અને માપ WhatsApp પર મોકલો; સેલ્સ ડેસ્ક શું અને કેવી રીતે મોકલી શકાય તે નિશ્ચિત કરશે.',
          labels:
            'AZHAR Stick સ્વ-ચીપકનારા લેબલ: ક્રોમો, ફ્લોરોસન્ટ કે PVC ફેસ, સોલિડ-બેક કે સ્લિટ-બેક લાઇનર, તમારા માપમાં કાપેલી શીટ.',
          board:
            'AZHAR બોર્ડ: GD2 લાઇનર સાથે ડુપ્લેક્સ, FBB ફોલ્ડિંગ બોક્સ બોર્ડ, ઇકો બોર્ડ અને ODB ઓલાઇકન ડુપ્લેક્સ — રીલ, શીટ કે BPOP પેલેટમાં.',
          export:
            'અમે પેલેટિંગ, શ્રિંક રેપ અને શિપિંગ દસ્તાવેજો તૈયાર કરીએ છીએ, અને ઇજિપ્તથી મધ્ય પૂર્વ અને આફ્રિકા માટે FOB ભાવ આપીએ છીએ. ગંતવ્ય બંદર અને જથ્થો જણાવો.',
          where:
            'Plot 175, 179 Hamada Imam St., Industrial Zone 6, 6 October City, ગીઝા 12566, ઇજિપ્ત. મુલાકાત સેલ્સ સાથે એપોઈન્ટમેન્ટ પર; સમય WhatsApp પર નિશ્ચિત થાય છે.',
          contact:
            'WhatsApp +20 110 130 0497, ફોન +20 2 3820 4371, ઈમેલ huzefa.curim@ezzi-group.com. સેલ્સ ડેસ્ક અંગ્રેજી કે અરબીમાં જવાબ આપે છે.',
          fallback:
            'સમજ્યું — તમારો સંદેશ સાચવેલો છે. નીચેના બટનથી તેને WhatsApp પર મોકલો; ટીમ ત્યાં જ જવાબ આપશે.'
        }
      },
      ta: {
        head: 'Al Husein International Paper — இணையதள அரட்டை',
        from: 'Al Husein இணையதள அரட்டையிலிருந்து அனுப்பப்பட்டது.',
        a: {
          hello: 'வணக்கம் — நல்வரவு. காகித வகைகள், அளவுகள், பேக்கிங், விலை, லேபிள்கள், பலகை அல்லது ஏற்றுமதி பற்றி உங்கள் மொழியில் கேளுங்கள்.',
          thanks: 'பரவாயில்லை — உங்கள் ஆர்டருக்காகக் காத்திருக்கிறோம்.',
          who:
            'Al Husein International Paper 1994 முதல் கீசா, எகிப்தில் காகிதத்தைத் தயாரித்து வழங்குகிறது. நான் AZHAR பிராண்டு குடும்பத்தின் இணையதள உதவியாளர்; விற்பனைக் குழு ஒவ்வொரு ஆர்டரையும் WhatsApp-இல் உறுதிப்படுத்தும்.',
          products:
            'AZHAR-இன் கீழ் ஐந்து வரிசைகள்: Copier (அலுவலக A4 ரீம்கள்), Offset (பூச்சில்லாத அச்சுக் காகிதம்), Art-Couche (பளபளப்பு அல்லது மேட் பூச்சு), Board (டூப்ளக்ஸ், GD2, FBB, சூழல் பலகை, ODB) மற்றும் Stick (தானே ஒட்டும் லேபிள்கள்).',
          sizes:
            'முதன்மை வரிசைகள் A4 மற்றும் A3 ரீம்கள் — ரீமுக்கு 500 தாள்கள், கார்டனுக்கு ஐந்து ரீம்கள் — மற்றும் 70 × 100 செ.மீ. தாள்கள். நகல் மற்றும் அச்சு வகைகள் 70, 75, 80 gsm-இல் கிடைக்கின்றன. அளவு மற்றும் gsm சொல்லுங்கள், இருப்பை உறுதிப்படுத்துகிறோம்.',
          packing:
            'அலுவலக ரீம்களில் 500 தாள்கள், கார்டனுக்கு ஐந்து ரீம்கள், சுருக்குப் படலத்துடன். Offset பாலெட்டில் ரோல்களாக (RWOP) அல்லது பாலெட்டில் மொத்தத் தாள்களாக (BPOP) அனுப்பப்படும்; பலகையும் லேபிள்களும் ரோல் அல்லது தாள்களாக. உங்கள் பிராண்ட் பேக்கிங் கிடைக்கும்.',
          quote:
            'வகை, கிராமேஜ், அளவு, எண்ணிக்கை மற்றும் இலக்கு சந்தையை அனுப்புங்கள் — விற்பனைப் பிரிவு இருப்பு மற்றும் விலையுடன் பதிலளிக்கும். அதே செய்தி WhatsApp-க்கும் செல்லும்; கட்டண விதிமுறைகள் மேற்கோளுடன் வரும்.',
          samples:
            'மாதிரிகள் அல்லது சோதனை அளவுக்கு வகை, gsm மற்றும் அளவை WhatsApp-இல் அனுப்புங்கள்; விற்பனைப் பிரிவு என்ன, எப்படி அனுப்பலாம் என்பதை உறுதிப்படுத்தும்.',
          labels:
            'AZHAR Stick தானே ஒட்டும் லேபிள்கள்: குரோமோ, ஃப்ளோரசன்ட் அல்லது PVC மேற்பரப்பு, திட அல்லது வெட்டப்பட்ட பின்தாள், உங்கள் அளவுக்கு வெட்டப்பட்ட தாள்கள்.',
          board:
            'AZHAR பலகை: GD2 லைனருடன் டூப்ளக்ஸ், FBB மடிப்புப் பெட்டிப் பலகை, சூழல் பலகை மற்றும் ODB ஒலைக்கான் டூப்ளக்ஸ் — ரோல், தாள் அல்லது BPOP பாலெட்டில்.',
          export:
            'நாங்கள் பாலெட்டிங், சுருக்கப் படலம் மற்றும் ஏற்றுமதி ஆவணங்களைத் தயார் செய்கிறோம்; எகிப்திலிருந்து மத்திய கிழக்கு மற்றும் ஆப்பிரிக்காவுக்கு FOB விலை தருகிறோம். சேருமிடத் துறைமுகம் மற்றும் அளவைச் சொல்லுங்கள்.',
          where:
            'Plot 175, 179 Hamada Imam St., Industrial Zone 6, 6 October City, கீசா 12566, எகிப்து. விற்பனைக் குழுவிடம் முன்பதிவு செய்து வருகை; நேரம் WhatsApp-இல் உறுதிப்படுத்தப்படும்.',
          contact:
            'WhatsApp +20 110 130 0497, தொலைபேசி +20 2 3820 4371, மின்னஞ்சல் huzefa.curim@ezzi-group.com. விற்பனைப் பிரிவு ஆங்கிலம் அல்லது அரபியில் பதிலளிக்கும்.',
          fallback:
            'புரிந்தது — உங்கள் செய்தி சேமிக்கப்பட்டது. கீழே உள்ள பொத்தானை அழுத்தி WhatsApp-இல் அனுப்புங்கள்; குழு அங்கே பதிலளிக்கும்.'
        }
      },
      ur: {
        head: 'Al Husein International Paper — ویب سائٹ سے چیٹ',
        from: 'Al Husein ویب سائٹ چیٹ سے بھیجا گیا۔',
        a: {
          hello: 'السلام علیکم — خوش آمدید۔ کاغذ کی اقسام، سائز، پیکنگ، قیمت، لیبل، بورڈ یا ایکسپورٹ کے بارے میں اپنی زبان میں پوچھیں۔',
          thanks: 'کوئی بات نہیں — ہم آپ کے آرڈر کے منتظر ہیں۔',
          who:
            'Al Husein International Paper 1994 سے گیزا، مصر میں کاغذ تیار اور فراہم کرتا ہے۔ میں AZHAR برانڈ فیملی کا ویب سائٹ اسسٹنٹ ہوں؛ سیلز ٹیم ہر آرڈر کی تصدیق WhatsApp پر کرتی ہے۔',
          products:
            'AZHAR کے تحت پانچ لائنیں: Copier (دفتر کے لیے A4 گٹھلیاں)، Offset (بغیر کوٹنگ پرنٹنگ پیپر)، Art-Couche (چمکدار یا میٹ کوٹڈ)، Board (ڈوپلیکس، GD2، FBB، ایکو بورڈ، ODB) اور Stick (خود چپکنے والے لیبل)۔',
          sizes:
            'بنیادی لائنیں A4 اور A3 گٹھلیاں ہیں — ایک گٹھلی میں 500 شیٹس، ایک کارٹن میں پانچ گٹھلیاں — اور 70 × 100 سینٹی میٹر شیٹس۔ کاپی اور پرنٹنگ گریڈز 70، 75 اور 80 gsm میں دستیاب ہیں۔ سائز اور gsm بتائیں، ہم اسٹاک کی تصدیق کریں گے۔',
          packing:
            'دفتری گٹھلی میں 500 شیٹس، کارٹن میں پانچ گٹھلیاں، شرنک رپ کے ساتھ۔ Offset پیلیٹ پر رول (RWOP) یا پیلیٹ پر بلک شیٹس (BPOP) کے طور پر جاتا ہے؛ بورڈ اور لیبل رول یا شیٹس میں۔ اپنے برانڈ کی پیکنگ دستیاب ہے۔',
          quote:
            'قسم، گرام، سائز، مقدار اور منزل بازار بھیجیں — سیلز ڈیسک دستیابی اور قیمت کے ساتھ جواب دے گا۔ وہی پیغام WhatsApp پر بھی پہنچتا ہے اور ادائیگی کی شرائط کوٹیشن کے ساتھ آتی ہیں۔',
          samples:
            'نمونے یا آزمائشی مقدار کے لیے قسم، gsm اور سائز WhatsApp پر بھیجیں؛ سیلز ڈیسک بتائے گا کہ کیا اور کیسے بھیجا جا سکتا ہے۔',
          labels:
            'AZHAR Stick خود چپکنے والے لیبل: کروومو، فلوروسنٹ یا PVC سطح، سالڈ بیک یا سلٹ بیک لائنر، آپ کے سائز میں کٹی شیٹس۔',
          board:
            'AZHAR بورڈ: GD2 لائنر کے ساتھ ڈوپلیکس، FBB فولڈنگ باکس بورڈ، ایکو بورڈ اور ODB اولائیکان ڈوپلیکس — رول، شیٹس یا BPOP پیلیٹ میں۔',
          export:
            'ہم پیلیٹنگ، شرنک رپ اور شپنگ دستاویزات تیار کرتے ہیں، اور مصر سے مشرق وسطیٰ اور افریقہ کے لیے FOB قیمت دیتے ہیں۔ منزل بندرگاہ اور مقدار بتائیں۔',
          where:
            'Plot 175, 179 Hamada Imam St., Industrial Zone 6, 6 October City، گیزا 12566، مصر۔ ملاقاتیں سیلز کے ساتھ وقت طے کرنے پر؛ وقت WhatsApp پر طے ہوتا ہے۔',
          contact:
            'WhatsApp +20 110 130 0497، فون +20 2 3820 4371، ای میل huzefa.curim@ezzi-group.com۔ سیلز ڈیسک انگریزی یا عربی میں جواب دیتا ہے۔',
          fallback:
            'سمجھ گیا — آپ کا پیغام محفوظ ہے۔ نیچے والے بٹن سے اسے WhatsApp پر بھیجیں؛ ٹیم وہیں جواب دے گی۔'
        }
      },
      fa: {
        head: 'Al Husein International Paper — گفت‌وگو از وب‌سایت',
        from: 'از گفت‌وگوی وب‌سایت Al Husein ارسال شد.',
        a: {
          hello: 'سلام — خوش آمدید. درباره انواع کاغذ، ابعاد، بسته‌بندی، قیمت، برچسب، مقوا یا صادرات به زبان خودتان بپرسید.',
          thanks: 'خواهش می‌کنم — منتظر سفارش شما هستیم.',
          who:
            'Al Husein International Paper از سال ۱۹۹۴ در جیزه مصر کاغذ را فرآوری و تأمین می‌کند. من دستیار وب‌سایت خانواده برند AZHAR هستم؛ تیم فروش هر سفارش را در WhatsApp تأیید می‌کند.',
          products:
            'پنج خط زیر AZHAR: Copier (بسته‌های A4 اداری)، Offset (کاغذ چاپ بدون پوشش)، Art-Couche (پوشش‌دار براق یا مات)، Board (دوبلکس، GD2، FBB، مقوای زیست‌محیطی، ODB) و Stick (برچسب چسب‌دار).',
          sizes:
            'خطوط اصلی بسته‌های A4 و A3 است — ۵۰۰ برگ در هر بسته، پنج بسته در هر کارتن — و برگ‌های ۷۰ × ۱۰۰ سانتی‌متر. کاغذ کپی و چاپ در ۷۰، ۷۵ و ۸۰ گرم بر مترمربع موجود است. ابعاد و وزن را بگویید تا موجودی را تأیید کنیم.',
          packing:
            'بسته‌های اداری ۵۰۰ برگ، پنج عدد در کارتن، با شیرینک‌رپ. Offset به‌صورت قلم روی پالت (RWOP) یا برگ فله روی پالت (BPOP) ارسال می‌شود؛ مقوا و برچسب به‌صورت قلم یا برگ. بسته‌بندی با برند خودتان موجود است.',
          quote:
            'نوع، وزن، ابعاد، مقدار و بازار مقصد را بفرستید — میز فروش با موجودی و قیمت پاسخ می‌دهد. همان پیام به WhatsApp هم می‌رسد و شرایط پرداخت همراه پیش‌فاکتور اعلام می‌شود.',
          samples:
            'برای نمونه یا مقدار آزمایشی، نوع، وزن و ابعاد را در WhatsApp بفرستید؛ میز فروش تأیید می‌کند چه چیزی و چگونه ارسال می‌شود.',
          labels:
            'برچسب‌های چسب‌دار AZHAR Stick: سطح کرومو، فلورسنت یا PVC، پشت‌چسب یکپارچه یا شیاردار، برگ‌های بریده‌شده در ابعاد شما.',
          board:
            'مقوای AZHAR: دوبلکس با لاینر GD2، مقوای تاشو FBB، مقوای زیست‌محیطی و ODB اولایکان دوبلکس — قلم، برگ یا پالت BPOP.',
          export:
            'ما پالت‌بندی، شیرینک و اسناد حمل را آماده می‌کنیم و قیمت FOB از مصر به خاورمیانه و آفریقا می‌دهیم. بندر مقصد و مقدار را بگویید.',
          where:
            'Plot 175, 179 Hamada Imam St., Industrial Zone 6, 6 October City، جیزه ۱۲۵۶۶، مصر. مراجعه با هماهنگیِ بخشِ فروش؛ زمان در WhatsApp تأیید می‌شود.',
          contact:
            'WhatsApp +20 110 130 0497، تلفن +20 2 3820 4371، ایمیل huzefa.curim@ezzi-group.com. میز فروش به انگلیسی یا عربی پاسخ می‌دهد.',
          fallback:
            'متوجه شدم — پیام شما ذخیره شد. برای ارسال در WhatsApp دکمه پایین را بزنید؛ تیم همان‌جا پاسخ می‌دهد.'
        }
      },
      zh: {
        head: 'Al Husein International Paper — 网站聊天',
        from: '发自 Al Husein 网站聊天。',
        a: {
          hello: '您好，欢迎。可以用您的语言询问纸种、规格、包装、价格、标签、纸板或出口。',
          thanks: '不客气——期待您的订单。',
          who:
            'Al Husein International Paper 自 1994 年起在埃及吉萨加工和供应纸张。我是 AZHAR 品牌家族的网站助手；销售团队会在 WhatsApp 上确认每一笔订单。',
          products:
            'AZHAR 旗下有五条产品线：Copier（A4 办公复印纸令）、Offset（非涂布印刷纸）、Art-Couche（光面或哑光铜版纸）、Board（灰底白板、GD2、FBB、环保纸板、ODB）和 Stick（不干胶标签）。',
          sizes:
            '常规产品是 A4 和 A3 令纸——每令 500 张，每箱 5 令——以及 70 × 100 厘米平板纸。复印和印刷纸种有 70、75 和 80 克/平方米。请告知规格和克重，我们确认库存。',
          packing:
            '办公令纸每令 500 张，每箱 5 令，热缩膜包装。Offset 以卷筒打托（RWOP）或平板散装打托（BPOP）出货；纸板和标签以卷筒或平板供货。可提供自有品牌包装。',
          quote:
            '请发送纸种、克重、规格、数量和目的地市场，销售团队会回复库存和报价。同一条消息也会发送到 WhatsApp，付款条件随报价确认。',
          samples:
            '如需样品或试单数量，请通过 WhatsApp 发送纸种、克重和规格，销售团队会确认可寄送的内容和方式。',
          labels:
            'AZHAR Stick 不干胶标签：铜版、荧光或 PVC 面材，实底或切缝底纸，按您的尺寸分切成平板。',
          board:
            'AZHAR 纸板：GD2 面灰底白板、FBB 折叠纸盒纸板、环保纸板和 ODB Olaikan 灰底白板——卷筒、平板或 BPOP 托盘。',
          export:
            '我们负责打托、热缩包装和准备装运单据，按埃及 FOB 报价，发往中东和非洲。请告知目的港和数量。',
          where:
            'Plot 175, 179 Hamada Imam St., Industrial Zone 6, 6 October City, 吉萨 12566，埃及。来访需与销售部门预约，时间在 WhatsApp 上确认。',
          contact:
            'WhatsApp +20 110 130 0497，电话 +20 2 3820 4371，邮箱 huzefa.curim@ezzi-group.com。销售团队以英语或阿拉伯语回复。',
          fallback:
            '已记录，您的消息已保存。点按下方按钮在 WhatsApp 发送，团队会在那里回复。'
        }
      },
      sw: {
        head: 'Al Husein International Paper — mazungumzo kutoka tovuti',
        from: 'Imetumwa kutoka mazungumzo ya tovuti ya Al Husein.',
        a: {
          hello: 'Habari — karibu. Uliza kuhusu aina, ukubwa, vifungashio, bei, lebo, mbao au uuaji nje, kwa lugha yako.',
          thanks: 'Karibu — tunasubiri oda yako.',
          who:
            'Al Husein International Paper inasindika na kusambaza karatasi huko Giza, Misri, tangu 1994. Mimi ni msaidizi wa tovuti wa familia ya chapa AZHAR; idara ya mauzo huthibitisha kila oda kwa WhatsApp.',
          products:
            'Mistari mitano chini ya AZHAR: Copier (rimu za A4 za ofisi), Offset (karatasi ya uchapishaji isiyofunikwa), Art-Couche (iliyofunikwa ing’aayo au isiyo na mng’ao), Board (duplex, GD2, FBB, eco board, ODB) na Stick (lebo za kujibandia).',
          sizes:
            'Mistari ya kawaida ni rimu za A4 na A3 — karatasi 500 kwa rimu, rimu tano kwa katoni — na karatasi za 70 × 100 cm. Aina za kunakili na uchapishaji zinapatikana kwa 70, 75 na 80 g/m². Tuambie ukubwa na gramu, tutathibitisha hisa.',
          packing:
            'Rimu za ofisi zina karatasi 500, tano kwa katoni, zimefungwa kwa filamu. Offset husafirishwa kwa rola kwenye palete (RWOP) au karatasi nyingi kwenye palete (BPOP); mbao na lebo kwa rola au karatasi. Vifungashio vya chapa yako vinapatikana.',
          quote:
            'Tuma aina, gramu, ukubwa, kiasi na soko la mwisho — idara ya mauzo hujibu kwa upatikanaji na bei. Ujumbe huo huo hufika kwa WhatsApp, na masharti ya malipo huja na bei.',
          samples:
            'Kwa sampuli au kiasi cha kujaribu, tuma aina, gramu na ukubwa kwa WhatsApp; idara ya mauzo huthibitisha kile kinachoweza kutumwa na jinsi gani.',
          labels:
            'Lebo za kujibandia AZHAR Stick: uso wa kromo, fluorescent au PVC, msingi mgumu au uliopasuliwa, kwa karatasi zilizokatwa kwa ukubwa wako.',
          board:
            'Mbao za AZHAR: duplex yenye GD2, mbao za kukunja FBB, eco board na ODB Olaikan duplex — kwa rola, karatasi au palete za BPOP.',
          export:
            'Tunapanga palete, tunafunga kwa filamu na kuandaa nyaraka za usafirishaji, na tunatoa bei za FOB kutoka Misri kuelekea Mashariki ya Kati na Afrika. Tuambie bandari ya mwisho na kiasi.',
          where:
            'Plot 175, 179 Hamada Imam St., Industrial Zone 6, 6 October City, Giza 12566, Misri. Tembeleo kwa ratiba na idara ya mauzo, ambayo huthibitisha muda kwa WhatsApp.',
          contact:
            'WhatsApp +20 110 130 0497, simu +20 2 3820 4371, barua pepe huzefa.curim@ezzi-group.com. Idara ya mauzo hujibu kwa Kiingereza au Kiarabu.',
          fallback:
            'Sawa — ujumbe wako umehifadhiwa. Gusa kitufe kilicho chini ili kuutuma kwa WhatsApp; timu itakujibu huko.'
        }
      },
      gd: {
        head: 'Al Husein International Paper — còmhradh bhon làrach',
        from: 'Air a chur bho chòmhradh làrach Al Husein.',
        a: {
          hello:
            'Halò — math do thilleadh. Faighnich dhomh mu ghrèidh, meudan, pacadh, prìsean, leubailean, bòrd no às-mhalairt, ann an cànan sam bith.',
          thanks:
            'Uair sam bith — tha sinn a’ coimhead air adhart ris an òrdugh.',
          who:
            'Tha Al Husein International Paper air pàipear a thionndadh agus a sholarachadh ann an Giza, an Èiphit, bho 1994. Is mise neach-cuideachaidh na làraich airson teaghlach brand AZHAR; bidh an deasg reic a’ daingneachadh gach òrdugh air WhatsApp.',
          products:
            'Còig loidhnichean toraidh fo AZHAR: Copier (reaman oifise A4), Offset (pàipear clò gun chòmhdach), Art-Couche (còmhdaichte le gleans no mat), Board (duplex, GD2, FBB, eco board, ODB) agus Stick (leubailean fèin-ghlèidhte).',
          sizes:
            'Is e na loidhnichean seasmhach reaman A4 agus A3 — 500 duilleag sa ream, còig reaman sa bhogsa — agus duilleagan 70 × 100 cm. Tha na grèidhean copaidh is clò a’ ruith 70, 75 agus 80 gsm. Inns dhuinn am meud is an gsm agus daingnicheamaid an stoc.',
          packing:
            'Tha reaman oifise 500 duilleag, còig sa bhogsa, air an lùbachadh. Bidh Offset a’ gluasad mar ruileagan air màileid (RWOP) no duilleagan mòra air màileid (BPOP); bidh bòrd is leubailean a’ falbh ann an ruileagan no duilleagan. Tha lùbachadh leubaile prìobhaideach ri fhaighinn.',
          quote:
            'Cuir a’ ghrèidh, an gramachd, am meud, an àireamh agus am margaidh ceann-uidhe — freagraidh an deasg reic le cothrom agus cuòt. Thèid an aon teachdaireachd thuca air WhatsApp, agus thig cumhaichean pàighidh leis a’ chuòt.',
          samples:
            'Airson sampallan no àireamh deuchainn, cuir a’ ghrèidh, an gsm agus am meud a dh’fheumas tu air WhatsApp — daingnichidh an deasg reic dè a ghabhas cur agus ciamar.',
          labels:
            'Leubailean fèin-ghlèidhte fo AZHAR Stick: aghaidhean chromo, fluorescent no PVC le lìnear cùl cruaidh no cùl sgoltadh, ann an duilleagan air an gearradh a rèir do mheud.',
          board:
            'Bòrd fo AZHAR: bòrd duplex le lìnear GD2, bòrd bogsa fillte FBB, eco board agus bòrd duplex ODB Olaikan — ruileag, duilleag no màileid BPOP.',
          export:
            'Bidh sinn a’ màileideachadh, a’ lùbachadh agus ag ullachadh na sgrìobhainnean luingeis, agus a’ toirt cuòt FOB às an Èiphit gu margaidhean air feadh an Ear Mheadhanach agus Afraga. Inns dhuinn am port ceann-uidhe agus an àireamh.',
          where:
            'Plot 175, 179 Hamada Imam St., Industrial Zone 6, 6 October City, Giza 12566, an Èiphit. Tha tadhal airson coinne ris an reic; daingnichidh an sgioba àm air WhatsApp.',
          contact:
            'WhatsApp +20 110 130 0497, fòn +20 2 3820 4371, post-d huzefa.curim@ezzi-group.com. Freagraidh an deasg reic sa Bheurla no Arabais.',
          fallback:
            'Thuigeamh — tha mi air do theachdaireachd a shàbhaladh. Brùth air a’ phutan gu h-ìosal gus a chur air WhatsApp agus freagraidh an sgioba às an sin.'
        }
      },
      sd: {
        head: 'ال حسين انٽرنيشنل پيپر — ويب سائيٽ تان چيٽ',
        from: 'ال حسين ويب سائيٽ چيٽ مان موڪليو ويو.',
        a: {
          hello:
            'سلام — ڀلي ڪري آيا. مون کان گريڊ، سائيز، پيڪنگ، قيمتون، ليبل، بورڊ يا برآمد بابت ڪنهن به ٻوليءَ ۾ پڇو.',
          thanks:
            'ڪڏهن به — اسان آرڊر جي انتظار ۾ آهيون.',
          who:
            'ال حسين انٽرنيشنل پيپر 1994ع کان مصر جي گيزا ۾ ڪاغذ تبديل ۽ فراهم ڪري رهيو آهي. مان AZHAR برانڊ فيملي لاءِ سائيٽ اسسٽنٽ آهيان؛ سيلز ڊيسڪ هر آرڊر جي WhatsApp تي تصديق ڪري ٿي.',
          products:
            'AZHAR تحت پنج پراڊڪٽ لائينون: Copier (A4 آفيس ريم)، Offset (اڻ ڍڪيل پريس ڪاغذ)، Art-Couche (گلوس يا ميٽ ڪوٽيڊ)، Board (duplex، GD2، FBB، eco board، ODB) ۽ Stick (پاڻ چنبڙندڙ ليبل).',
          sizes:
            'مستقل لائينون A4 ۽ A3 ريمون آهن — 500 شيٽ في ريم، پنج ريم في ڪارٽن — ۽ 70 × 100 سينٽي ميٽر شيٽ. ڪاپي ۽ پرنٽنگ گريڊ 70، 75 ۽ 80 gsm تي هلن ٿا. اسان کي سائيز ۽ gsm ٻڌايو ته اسان اسٽاڪ جي تصديق ڪنداسين.',
          packing:
            'آفيس ريم 500 شيٽ، پنج في ڪارٽن، شرنڪ ريپ ٿيل. Offset پيليٽ تي ريل (RWOP) يا پيليٽ تي بلڪ شيٽ (BPOP) جي صورت ۾ هلندو آهي؛ بورڊ ۽ ليبل ريل يا شيٽ ۾ موڪليا وڃن ٿا. خانگي ليبل ريپ دستياب آهي.',
          quote:
            'گريڊ، گراميج، سائيز، مقدار ۽ منزل مارڪيٽ موڪليو — سيلز ڊيسڪ دستيابي ۽ قيمت جي پيشڪش سان جواب ڏيندو. اهو ئي پيغام WhatsApp تي به انهن تائين پهچندو، ۽ ادائيگي جون شرطون قيمت سان گڏ اينديون.',
          samples:
            'نمونا يا آزمائشي مقدار لاءِ، گريڊ، gsm ۽ سائيز WhatsApp تي موڪليو — سيلز ڊيسڪ تصديق ڪندو ته ڇا موڪلي سگهجي ٿو ۽ ڪيئن.',
          labels:
            'AZHAR Stick تحت پاڻ چنبڙندڙ ليبل: ڪرومو، فلوريسنٽ يا PVC منهن سان، سخت پٺي يا سلٽ پٺي واري لائنر سان، توهان جي سائيز تي ڪٽيل شيٽن ۾.',
          board:
            'AZHAR تحت بورڊ: GD2 لائنر سان ڊوپليڪس بورڊ، FBB فولڊنگ باڪس بورڊ، ايڪو بورڊ ۽ ODB اولائيڪان ڊوپليڪس بورڊ — ريل، شيٽ يا BPOP پيليٽ.',
          export:
            'اسان پيليٽائز، شرنڪ ريپ ۽ شپنگ دستاويز تيار ڪريون ٿا، ۽ مصر کان وچ اوڀر ۽ آفريڪا جي مارڪيٽن تائين FOB قيمت ڏيون ٿا. اسان کي منزل بندرگاهه ۽ مقدار ٻڌايو.',
          where:
            'پلاٽ 175، 179 حمادہ امام اسٽريٽ، انڊسٽريل زون 6، 6 آڪٽوبر سٽي، گيزا 12566، مصر. دورو سيلز سان ملاقات سان؛ ٽيم WhatsApp تي وقت جي تصديق ڪري ٿي.',
          contact:
            'WhatsApp +20 110 130 0497، ٽيليفون +20 2 3820 4371، اي ميل huzefa.curim@ezzi-group.com. سيلز ڊيسڪ انگريزي يا عربي ۾ جواب ڏيندو.',
          fallback:
            'سمجهي ويس — مون توهان جو پيغام محفوظ ڪيو آهي. هيٺئين بٽڻ تي دٻايو ته WhatsApp تي موڪليو ۽ ٽيم اتان جواب ڏيندي.'
        }
      },
      ps: {
        head: 'ال حسین انټرنیشنل پیپر — د وېبسایټ چټ',
        from: 'د ال حسین وېبسایټ چټ څخه لېږل شوی.',
        a: {
          hello:
            'سلام — ښه راغلاست. له ما څخه د ګریډ، اندازو، بسته‌بندي، بیو، لیبلونو، بورډ یا صادراتو په اړه په هرې ژبې پوښتنه وکړئ.',
          thanks:
            'هر وخت — موږ د فرمایش په تمه یو.',
          who:
            'ال حسین انټرنیشنل پیپر له 1994 راهیسې په مصر کې په جیزه کې کاغذ بدل او برابروي. زه د AZHAR برانډ کورنۍ لپاره د سایټ مرستندوی یم؛ د پلور ډیسک هره فرمایش په WhatsApp کې تاییدوي.',
          products:
            'د AZHAR لاندې پنځه محصولاتي لینونه: Copier (A4 دفتري ریمونه)، Offset (ناسپړل شوی پریس کاغذ)، Art-Couche (ګلوس یا مات پوښل شوی)، Board (duplex، GD2، FBB، eco board، ODB) او Stick (په ځان نښلېدونکي لیبلونه).',
          sizes:
            'ثابت لینونه A4 او A3 ریمونه دي — 500 پاڼې په ریم کې، پنځه ریمونه په کارټن کې — او 70 × 100 سانتي پاڼې. د کاپي او چاپ ګریډونه 70، 75 او 80 gsm دي. اندازه او gsm راته ووایاست، موږ یې موجودي تاییدوو.',
          packing:
            'دفتري ریمونه 500 پاڼې، پنځه په کارټن، شرنک شوي. Offset د پیلټ پر سر ریل (RWOP) یا پر پیلټ لویې پاڼې (BPOP) ډول ځي؛ بورډ او لیبلونه په ریل یا پاڼو کې لېږل کیږي. شخصي لیبل بسته‌بندي شته.',
          quote:
            'ګریډ، ګرام، اندازه، مقدار او د منزل بازار ولېږئ — د پلور ډیسک د موجودۍ او بیې سره ځواب ورکوي. همدا پیغام WhatsApp ته هم رسي، او د تادیې شرایط د بیې سره راځي.',
          samples:
            'د نمونو یا ازموینې مقدار لپاره، ګریډ، gsm او اندازه په WhatsApp ولېږئ — د پلور ډیسک تاییدوي چې څه لېږل کېدای شي او څنګه.',
          labels:
            'د AZHAR Stick لاندې په ځان نښلېدونکي لیبلونه: کرووم، فلوریسینټ یا PVC مخونه، کلک شا یا سلټ شا لاینر سره، ستاسو اندازې ته پرې شوې پاڼې.',
          board:
            'د AZHAR لاندې بورډ: د GD2 لاینر سره duplex بورډ، FBB فولډینګ باکس بورډ، eco board او ODB اولایکان duplex بورډ — ریل، پاڼه یا BPOP پیلټ.',
          export:
            'موږ پیلټ، شرنک او د لېږد اسناد چمتو کوو، او له مصر څخه د منځني ختیځ او افریقا بازارونو ته FOB بیه ورکوو. منزل بندر او مقدار راته ووایاست.',
          where:
            'پلاټ 175، 179 حمادہ امام سړک، صنعتي زون 6، 6 اکتوبر ښار، جیزه 12566، مصر. لیدنه د پلور له ټیم سره د وخت په ټاکلو؛ ټیم په WhatsApp کې وخت تاییدوي.',
          contact:
            'WhatsApp +20 110 130 0497، ټیلیفون +20 2 3820 4371، برېښنالیک huzefa.curim@ezzi-group.com. د پلور ډیسک په انګلیسي یا عربي ځواب ورکوي.',
          fallback:
            'پوه شوم — ستاسو پیغام مې خوندي کړ. لاندې تڼۍ کېکاږئ چې WhatsApp ته یې ولېږئ او ټیم له هغه ځایه ځواب ورکوي.'
        }
      }
    };

    var CHAT_FALLBACK = 'en';

    function chatUiCode() {
      var code = String(document.documentElement.lang || 'en').toLowerCase();
      if (code === 'pt-br') return 'pt';
      if (code === 'es-419') return 'es';
      var base = code.split(/[-_]/)[0];
      return CHAT_PACKS[base] ? base : CHAT_FALLBACK;
    }

    function chatPack(code) {
      return CHAT_PACKS[code] || CHAT_PACKS[CHAT_FALLBACK];
    }

    /* The handoff header follows the page language; the answers follow the
       visitor’s question, so both are resolved separately. */
    function chatCopy() {
      var pack = chatPack(chatUiCode());
      return { head: pack.head, bullet: '• ', from: pack.from };
    }

    /* Script wins over everything: a page of Arabic or Han characters is not
       ambiguous the way a short Latin phrase is. Urdu and Persian share the
       Arabic block, so their distinctive letters split them out. */
    function chatScript(text) {
      var counts = { ar: 0, hi: 0, bn: 0, gu: 0, ta: 0, zh: 0, el: 0, ru: 0 };
      for (var i = 0; i < text.length; i++) {
        var c = text.charCodeAt(i);
        if ((c >= 0x600 && c <= 0x6ff) || (c >= 0xfb50 && c <= 0xfeff)) counts.ar++;
        else if (c >= 0x900 && c <= 0x97f) counts.hi++;
        else if (c >= 0x980 && c <= 0x9ff) counts.bn++;
        else if (c >= 0xa80 && c <= 0xaff) counts.gu++;
        else if (c >= 0xb80 && c <= 0xbff) counts.ta++;
        else if (c >= 0x2e80 && c <= 0x9fff) counts.zh++;
        else if (c >= 0x370 && c <= 0x3ff) counts.el++;
        else if (c >= 0x400 && c <= 0x4ff) counts.ru++;
      }
      if (counts.ar) {
        if (/[ڪڳڱڻٽڊڏ۾۽ڀٻٺٿڇڄڃ]/.test(text)) return 'sd';
        if (/[ښځڅږډړڼټېۍ]/.test(text)) return 'ps';
        if (/[ےںھٹڈڑ]/.test(text)) return 'ur';
        if (/[پچگ]/.test(text)) return 'fa';
        return 'ar';
      }
      if (counts.bn) return 'bn';
      if (counts.gu) return 'gu';
      if (counts.ta) return 'ta';
      if (counts.zh) return 'zh';
      if (counts.el) return 'el';
      if (counts.ru) return 'ru';
      if (counts.hi) {
        return /(आहे|कृपया|किती|कागद|पाहिजे|तुमच्या|आम्ही|नमस्कार)/.test(text) || chatUiCode() === 'mr'
          ? 'mr'
          : 'hi';
      }
      return '';
    }

    /* Latin scripts need word evidence; a single hit is not enough unless it
       is a word this trade uses and its neighbours do not. Ties fall back to
       the page language, which is what the visitor is already reading. */
    var CHAT_LATIN_HINTS = {
      en: ' the and for with price cost quote paper ream need please how much you your hello thanks delivery shipping ',
      es: ' el la los las del que para con precio precios cotización cotizacion papel resma necesito quiero cuánto cuanto hola gracias envío entrega ',
      pt: ' o a os as do da dos das para com preço preco orçamento orcamento papel resma preciso quero quanto olá ola obrigado envio entrega ',
      fr: ' le la les des du pour avec prix tarif devis papier rame besoin je vous combien bonjour merci livraison ',
      de: ' der die das und für fur mit preis kosten angebot papier paket ich sie wie bitte danke lieferung hallo was kostet eine ist ',
      it: ' il lo la gli di per con prezzo preventivo carta risma bisogno quanto ciao grazie consegna buongiorno ',
      nl: ' het de een en voor met prijs kosten offerte papier pak ik u hoeveel alstublieft bedankt levering hallo ',
      pl: ' i w na do z za cena koszt oferta papier ryza potrzebuję potrzebuje ile proszę prosze dziękuję dziekuje dostawa cześć ',
      tr: ' ve için icin fiyat fiyatı fiyati maliyet teklif kağıt kagit top ihtiyacım ihtiyacim ne kadar lütfen lutfen teşekkür tesekkur teslimat merhaba ',
      sw: ' na kwa ya bei gharama karatasi rimu ninahitaji nahitaji ngapi tafadhali asante uwasilishaji habari ',
      gd: ' an agus air airson le den dhan gu is tha mi thu sibh pàipear paipear prìs pris reama feum tapadh halò halo madainn feasgar '
    };
    var CHAT_LATIN_STRONG = {
      en: /\b(prices?|quote|paper|ream|samples?|swatch|thanks|shipping|delivery)\b/i,
      es: /\b(precio|cotizaci[oó]n|papel|resma|muestras?|gracias|cu[aá]nto|cuesta)\b/i,
      pt: /\b(pre[cç]o|or[cç]amento|papel|resma|amostras?|obrigad|quanto|custa)\b/i,
      fr: /\b(prix|devis|papier|rame|[eé]chantillons?|merci)\b/i,
      de: /\b(kostet|preis|angebot|papier|packung\w*|pack\b|muster|danke)\b/i,
      it: /\b(prezzo|preventivo|carta|risma|campioni?|grazie)\b/i,
      nl: /\b(prijs|offerte|papier|pak|monsters?|bedankt)\b/i,
      pl: /\b(cena|oferta|papier|ryza|pr[oó]bk\w*|dzi[eę]kuj)\b/i,
      tr: /\b(fiyat|teklif|ka[ğg][ıi]t|top|numune|te[şs]ekk)\b/i,
      sw: /\b(bei|gharama|karatasi|rimu|sampuli|asante)\b/i,
      gd: /\b(pàipear|paipear|prìs|pris|reama?|feum|tapadh|halò|halo|tairgse)\b/i
    };

    function chatLatin(text) {
      var spaced = ' ' + text.toLowerCase().replace(/[^a-zà-ÿışğüöçâêîôûñäöüßąćęłńóśźż]+/g, ' ') + ' ';
      var best = '';
      var bestScore = 0;
      var tie = false;
      Object.keys(CHAT_LATIN_HINTS).forEach(function (code) {
        var score = 0;
        var words = CHAT_LATIN_HINTS[code].split(' ');
        for (var i = 0; i < words.length; i++) {
          /* One- and two-letter words ("a", "do", "de") survive the digit strip
             of "A4" and count in languages they do not belong to. */
          if (words[i].length > 2 && spaced.indexOf(' ' + words[i] + ' ') > -1) score++;
        }
        if (CHAT_LATIN_STRONG[code] && CHAT_LATIN_STRONG[code].test(text)) score += 2;
        if (score > bestScore) {
          best = code;
          bestScore = score;
          tie = false;
        } else if (score === bestScore && score > 0) {
          tie = true;
        }
      });
      if (bestScore < 2 || tie) return '';
      return best;
    }

    function chatLangFor(text) {
      var code = chatScript(text) || chatLatin(text);
      return CHAT_PACKS[code] ? code : chatUiCode();
    }

    /* Latin stems get word boundaries — without them "this" greets and
       "programme" asks for grammages. Arabic, Indic and Han runs sit outside
       the groups because \b is meaningless around them. */
    var TOPICS = [
      {
        key: 'samples',
        hit: /\b(samples?|sampling|swatch|trial order|test quantity)\b|عينة|عينات|नमूना|नमूने|নমুনা|નમૂનો|மாதிரி|نمونہ|نمونه|样品|样品纸|échantillon|muster|muestra|amostra|campione|monster|pr[oó]bka|образец|numune|sampuli|sampall|eisimpleir|نمونو|نمونا|نمونې/i
      },
      {
        key: 'quote',
        hit: /\b(quote|quotes|quotation|prices?|pricing|costs?|costing|offers?|budget|how much|moq|minimum order|payment|pricelist|price list)\b|precio|cotizaci[oó]n|presupuesto|coste|cu[aá]nto|cuesta|tarifa|prix|tarif|devis|co[uû]t|combien|preis|kosten|kostet|angebot|wie viel|prezzo|preventivo|costo|quanto|costa|pre[cç]o|or[cç]amento|cota[cç][aã]o|quanto custa|prijs|kosten|hoeveel|cen[ay]|koszt|ile|цена|цену|стоимость|сколько|стоит|fiyat|ücret|bei|gharama|τιμ[ήη]|πόσο|κοστίζ|κόστος|προσφορά|سعر|أسعار|اسعار|بكم|تكلفة|عرض سعر|कोटेशन|कीमत|दाम|रेट|किंमत|মূল্য|দাম|ભાવ|કિંમત|விலை|قیمت|نرخ|价格|价钱|报价|qeemat|qimat|keemat|kimat|prìs|pris|tairgse|luach|قيمت|ڀاء|قيمتون|بيه|بيې/i
      },
      {
        key: 'packing',
        hit: /\b(packing|packaging|packed|shrink|shrink[- ]wrap|palletis|palletiz|pallets?|rwop|bpop|private label|ream wrap|wrapped)\b|emballage|verpackung|imballaggio|embalagem|empaque|pakowanie|упаковк|ambalaj|vifungashio|συσκευασ|تغليف|पैकिंग|প্যাকিং|પેકિંગ|பேக்கிங்|پیکنگ|بسته‌بندی|包装|打包|pacadh|pacaid|lùbach|پيڪنگ|بستہ|بسته‌بندي/i
      },
      {
        key: 'sizes',
        hit: /\b(sizes?|sized|gsm|grammages?|grams?|reams?|sheets?|formats?|a4|a3|a5|weights?|dimensions?)\b|medidas?|tama[nñ]os?|formato|gramaje|resmas?|hojas?|format|grammage|rame|feuilles?|gr[oö][sß]e|grammatur|blatt|grammatura|risma|foglio|tamanho|gramatura|folha|rozmiar|ryza|arkusz|размер|формат|плотность|пачка|лист|boyut|ebat|gramaj|yaprak|saizi|ukubwa|gramu|μέγεθος|διαστάσεις|مقاس|حجم|جرام|وزن|رزم|أفرخ|आकार|साइज़|साइज|ग्राम|शीट|रीम|माप|ग्राम|रिम|মাপ|সাইজ|গ্রাম|রিম|শিট|કદ|માપ|ગ્રામ|રિઅમ|શીટ|அளவு|கிராம்|ரீம்|தாள்|سائز|گرام|ریم|شیٹ|اندازه|ابعاد|گرم|برگ|بسته|尺寸|规格|克重|令|meud|meudan|ream|duilleag|سائيز|ريم|شيٽ|ګرام|ریم|پاڼه/i
      },
      {
        key: 'labels',
        hit: /\b(labels?|labelling|labeling|stickers?|adhesive|self[- ]adhesive|chromo|pvc|slit[- ]back|solid[- ]back|stick)\b|étiquettes?|etiquetas?|etichette|etikett|etiket|etykiet|lebo|этикетк|наклейк|ليبل|لاصق|ملصقات|ملصق|लेबल|स्टिकर|লেবেল|স্টিকার|લેબલ|સ્ટીકર|லேபிள்|ஒட்டும்|لیبل|اسٹیکر|برچسب|标签|贴纸|不干胶|leubail|leubailean|sticker|ليبل|چنبڙندڙ|لیبل|نښلېدونکي/i
      },
      {
        key: 'board',
        hit: /\b(board|boards|cartons?|cartonboard|paperboard|duplex|gd2|fbb|odb|corrugated|liner|folding box|eco board)\b|cart[oó]n|cart[oõ]es|karton|cartone|cartonagem|tektura|картон|mbao|χαρτ[όο]νι|كرتون|كرتان|كرتونة|مقوى|دوبلكس|गत्ता|बोर्ड|পিচবোর্ড|বোর্ড|બોર્ડ|பலகை|அட்டை|بورڈ|گتا|مقوا|纸板|纸箱|卡纸|bòrd|bord|cartan|بورڊ|ڪارٽن|بورډ|کارټن/i
      },
      {
        key: 'export',
        hit: /\b(exports?|exporting|shipping|shipments?|ships?|deliver(y|ies|ed)?|freight|fob|cif|containers?|ports?|lead time|how long|logistics?)\b|exportaci[oó]n|env[ií]os?|entrega|exp[eé]dition|livraison|versand|lieferung|spedizione|consegna|expedi[cç][aã]o|wysy[łl]ka|dostawa|экспорт|доставка|отгрузка|ihracat|teslimat|uuaji nje|uwasilishaji|εξαγωγ|παράδοσ|تصدير|شحن|توصيل|تسليم|निर्यात|डिलीवरी|रवानगी|রপ্তানি|ডেলিভারি|નિકાસ|ડિલિવરી|ஏற்றுமதி|வழங்கல்|ایکسپورٹ|ترسیل|صادرات|تحویل|出口|交付|发货|运送|快递|às-mhalairt|malairt|lìbhrigeadh|luingeis|برآمد|شپنگ|ڊيليوري|لېږد|رسونه/i
      },
      {
        key: 'where',
        hit: /\b(where|address|location|located|factory|office|offices|visit|visits|map|directions|showroom|headquarters|hq|giza)\b|adresse|direcci[oó]n|endere[cç]o|indirizzo|adres|адрес|adresi|anwani|διε[υύ]θυνση|موقع|عنوان|أين|فين|مصنع|مكتب|زيارة|पता|कारखाना|प्लांट|ठिकाना|ঠিকানা|কারখানা|સરનામું|કારખાનું|முகவரி|தொழிற்சாலை|پتہ|کارخانہ|دفتر|آدرس|کارخانه|地址|工厂|地图|位置|fabrik|usine|f[aá]brica|fabbrica|fabriek|fabryka|fabrika|фабрик|завод|εργοστ[άα]σιο|kiwanda|standort|càite|seòladh|factaraidh|oifis|ڪٿي|پتو|ڪارخانو|آفيس|چېرته|پته|فابریکه|دفتر/i
      },
      {
        key: 'contact',
        hit: /\b(phone|telephone|tel|call|whatsapp|email|e-mail|mail|fax|contact|contacts|number|hotline|mobile)\b|t[eé]l[eé]phone|courriel|adresse e-?mail|telefon|kontakt|telefono|contatt|telefone|contato|telefoon|телефон|почта|контакт|e-?posta|simu|barua pepe|wasiliana|τηλ[εέ]φων|επικοινων|هاتف|جوال|واتساب|بريد|اتصال|تواصل|फोन|फ़ोन|ईमेल|संपर्क|व्हाट्सएप|ফোন|ইমেল|যোগাযোগ|ફોન|ઈમેલ|સંપર્ક|தொலைபேசி|மின்னஞ்சல்|தொடர்பு|فون|ای میل|رابطہ|تلفن|ایمیل|تماس|电话|邮箱|联系|fòn|post-d|conaltradh|فون|اي ميل|رابطو|واٽساپ|ټیلیفون|برېښنالیک|اړیکه|واټساپ/i
      },
      {
        key: 'who',
        hit: /\b(who are you|about (us|you|the company)|company|founded|established|history|since when|brand|azhar|are you (a )?(bot|ai|robot|human)|what are you)\b|qui êtes|entreprise|société|depuis quand|qui es-tu|wer sind sie|unternehmen|firma|seit wann|chi siete|azienda|dal quando|empresa|desde quando|bedrijf|sinds wanneer|firma|od kiedy|компания|фирма|с какого|şirket|kimsiniz|kampuni|nani|εταιρε|από πότε|من أنت|عن الشركة|الشركة|تاريخ|منذ متى|कंपनी|कौन हो|कब से|কোম্পানি|কে|કંપની|કોણ|நிறுவனம்|யார்|کمپنی|کون|شرکت|چه کسی|公司|品牌|你是谁|关于|cò thusa|companaidh|eachdraidh|ڪير آهين|ڪمپني|تاريخ|څوک یې|شرکت|تاریخ/i
      },
      {
        key: 'products',
        hit: /\b(products?|catalogue|catalog|range|types?|kinds?|what do you (sell|make|produce|supply|offer)|paper types?|grades?|portfolio|lines?)\b|produits?|produkte|prodotti|productos?|produtos?|продукц|produkty|ürün|bidhaa|προ[ιϊ]?[οό]ν|منتجات|أنواع|انواع|उत्पाद|प्रोडक्ट|किस्म|पण्य|পণ্য|પ્રકાર|உற்பத்தி|தயாரிப்பு|வகைகள்|مصنوعات|اقسام|محصول|产品|品种|系列|纸张类型|toraidhean|seòrsa|پراڊڪٽ|ڪاغذ|محصولات|ډولونه|کاغذ/i
      },
      {
        key: 'hello',
        hit: /\b(hello|hi|hey|good (morning|afternoon|evening)|salam|salaam|ahlan|marhaba|greetings)\b|bonjour|salut|bonsoir|hallo|guten tag|guten morgen|ciao|buongiorno|olá|ola|bom dia|hoi|goedendag|dzień dobry|cześć|здравств|привет|добрый|merhaba|selam|habari|jambo|γεια|μου|مرحبا|أهلا|اهلا|هلا|السلام|صباح|مساء|नमस्ते|नमस्कार|সালাম|নমস্কার|નમસ્તે|வணக்கம்|سلام|درود|你好|您好|嗨|halò|halo|madainn mhath|feasgar math|هيلو|سهار مو نیک|ښه راغلاست/i
      },
      { key: 'thanks', hit: /\b(thanks?|thank you|cheers)\b|merci|danke|grazie|obrigad|gracias|bedankt|dziękuj|спасиб|благодар|teşekkür|sağol|asante|ευχαριστ|شكرا|شكراً|مشكور|تسلم|धन्यवाद|शुक्रिया|ধন্যবাদ|આભાર|நன்றி|شکریہ|ممنون|مرسی|谢谢|感谢|tapadh leat|tapadh leibh|mòran taing|مهرباني|شڪريو|مننه/i }
    ];

    var chatLog = chat.querySelector('.wa-chat-log');
    var chatForm = chat.querySelector('.wa-chat-composer');
    var chatInput = document.getElementById('waChatInput');
    var chatHandoff = chat.querySelector('.wa-chat-open');
    var chatTrigger = document.querySelector('.wa-float');
    var chatAsked = [];
    var chatIsOpen = false;
    var chatStamped = false;
    var chatPaintedUi = chatUiCode();

    function chatTime(at) {
      var when = at === undefined ? new Date() : new Date(at);
      return when.toLocaleTimeString(liveArabic() ? 'ar-EG' : 'en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      });
    }

    function chatDown() {
      chatLog.scrollTop = chatLog.scrollHeight;
    }

    /* The answer key, its language and the moment are kept on the bubble: the
       key lets a page-language switch re-paint an answer, the language stops it
       rewriting a reply that was deliberately given in another one. */
    function chatSay(kind, text, key, lang) {
      var row = document.createElement('div');
      row.className = 'wa-msg wa-msg--' + kind;
      var bubble = document.createElement('p');
      bubble.className = 'wa-bubble';
      bubble.setAttribute('dir', 'auto');
      bubble.appendChild(document.createTextNode(text));
      if (key) bubble.dataset.chatKey = key;
      if (lang) bubble.dataset.chatLang = lang;
      var stamp = document.createElement('span');
      stamp.className = 'wa-time';
      stamp.dataset.ms = String(Date.now());
      stamp.textContent = chatTime();
      bubble.appendChild(stamp);
      row.appendChild(bubble);
      chatLog.appendChild(row);
      chatDown();
    }

    /* The typing row is returned so an overlapping send cannot delete the
       indicator that belongs to a later message. */
    function chatTyping() {
      var row = document.createElement('div');
      row.className = 'wa-msg wa-msg--in wa-msg--typing';
      row.setAttribute('aria-hidden', 'true');
      var bubble = document.createElement('p');
      bubble.className = 'wa-bubble';
      for (var i = 0; i < 3; i++) bubble.appendChild(document.createElement('i'));
      row.appendChild(bubble);
      chatLog.appendChild(row);
      chatDown();
      return row;
    }

    /* Both sides of a match are folded the same way, so a typed "اسعار" still
       finds the authored "أسعار", "probka" still finds "próbka", and Arabic
       diacritics or a stray tatweel can never break a match. NFD has to run
       before the mark strip or the accented letters stay composed. */
    function chatFold(value) {
      var text = String(value).toLowerCase();
      if (text.normalize) text = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      return text
        .replace(/[\u064b-\u065f\u0670\u0640]/g, '')
        .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
        .replace(/\u0649/g, '\u064a')
        .replace(/\u0629/g, '\u0647')
        .replace(/\u0624/g, '\u0648')
        .replace(/\u0626/g, '\u064a')
        .replace(/[\u0660-\u0669]/g, function (d) {
          return String(d.charCodeAt(0) - 0x0660);
        })
        .replace(/[\u06f0-\u06f9]/g, function (d) {
          return String(d.charCodeAt(0) - 0x06f0);
        })
        .replace(/\s+/g, ' ')
        .trim();
    }

    /* Scored rather than first-match: "price for 80 gsm A4" names three
       subjects and should not be answered only with the sizes paragraph just
       because that row happened to be tested before the quote row. */
    var CHAT_INDEX = TOPICS.map(function (topic) {
      return { key: topic.key, re: new RegExp(chatFold(topic.hit.source), 'g') };
    });

    var CHAT_SMALL_TALK = { hello: true, thanks: true };
    /* A price question is the commercial one, so it outranks a passing mention
       of a size or a board when both are present. */
    var CHAT_WEIGHT = { quote: 2 };
    /* A bare "paper", "ورق" or "papier" is a product question even though the
       catalogue row is keyed on what the paper is for. */
    var CHAT_PAPER = /\b(papers?|paperboard|stock)\b|ورق|[كک]اغذ|papier|carta|papel|χαρτ[ιί]|бумаг|ka[ğg][ıi]t|karatasi|纸张|纸板|纸|कागज़|कागज|কাগজ|કાગળ|காகித|कागद/i;

    function chatTopics(text) {
      var folded = ' ' + chatFold(text) + ' ';
      var scored = [];
      for (var i = 0; i < CHAT_INDEX.length; i++) {
        var found = folded.match(CHAT_INDEX[i].re);
        if (!found) continue;
        if (CHAT_INDEX[i].key === 'labels') {
          /* "Private label wraps" is a packing question; the self-adhesive
             label-stock answer would be a tangent, so those occurrences do
             not count toward the labels row. */
          var wrap = folded.match(/\bprivate labels?\b/g);
          if (wrap) found = found.slice(wrap.length);
          if (!found.length) continue;
        }
        scored.push({
          key: CHAT_INDEX[i].key,
          score: found.length * (CHAT_WEIGHT[CHAT_INDEX[i].key] || 1),
          order: i
        });
      }
      scored.sort(function (a, b) {
        return b.score - a.score || a.order - b.order;
      });
      var info = [];
      var small = [];
      for (var j = 0; j < scored.length; j++) {
        if (CHAT_SMALL_TALK[scored[j].key]) small.push(scored[j].key);
        else info.push(scored[j]);
      }
      if (!info.length) {
        if (CHAT_PAPER.test(folded)) return small.length ? [small[0], 'products'] : ['products'];
        return small.length ? small.slice(0, 1) : ['fallback'];
      }
      /* Two subjects get two bubbles; three would read as a wall of text, and
         the visitor can ask the third in their next message. */
      var keys = [info[0].key];
      if (info.length > 1) keys.push(info[1].key);
      if (small.length) keys.unshift(small[0]);
      return keys.slice(0, 2);
    }

    function chatHref() {
      var copy = chatCopy();
      var base = 'https://wa.me/' + WA_NUMBER;
      if (!chatAsked.length) return base;
      var lines = [copy.head];
      chatAsked.slice(-6).forEach(function (ask) {
        lines.push(copy.bullet + ask);
      });
      lines.push(copy.from);
      return base + '?text=' + encodeURIComponent(lines.join('\n'));
    }

    function chatSend(text, intent) {
      var message = text.replace(/\s+/g, ' ').trim().slice(0, 400);
      if (!message) {
        chatInput.focus();
        return;
      }
      chatSay('out', message);
      chatAsked.push(message);
      chatHandoff.href = chatHref();
      var keys = intent ? [intent] : chatTopics(message);
      var lang = chatLangFor(message);
      var pack = chatPack(lang);

      /* One bubble per subject the visitor actually named, each with its own
         reading pause. The indicator is per reply, so a second send cannot
         strip the dots that belong to the answer already on its way. */
      function answer(i) {
        if (i >= keys.length) return;
        var key = keys[i];
        var indicator = chatTyping();
        window.setTimeout(
          function () {
            if (indicator.parentNode) indicator.parentNode.removeChild(indicator);
            chatSay('in', pack.a[key] || pack.a.fallback, key, lang);
            answer(i + 1);
          },
          i === 0 ? 620 : 700
        );
      }
      answer(0);
    }

    function chatStamp() {
      chat.querySelectorAll('.wa-bubble').forEach(function (bubble) {
        if (bubble.querySelector('.wa-time')) return;
        var stamp = document.createElement('span');
        stamp.className = 'wa-time';
        stamp.dataset.ms = String(Date.now());
        stamp.textContent = chatTime();
        bubble.appendChild(stamp);
      });
    }

    /* Switching the page language re-paints the answers that were given in it.
       A reply to a question asked in another language keeps that language —
       the visitor already received it in the language they wrote in. */
    function chatRepaint() {
      var ui = chatUiCode();
      chat.querySelectorAll('.wa-bubble[data-chat-key]').forEach(function (bubble) {
        if (bubble.dataset.chatLang !== chatPaintedUi) return;
        var pack = chatPack(ui);
        var key = bubble.dataset.chatKey;
        if (pack.a[key]) {
          bubble.firstChild.nodeValue = pack.a[key];
          bubble.dataset.chatLang = ui;
        }
      });
      chatPaintedUi = ui;
      chat.querySelectorAll('.wa-time[data-ms]').forEach(function (stamp) {
        stamp.textContent = chatTime(Number(stamp.dataset.ms));
      });
      /* Restoring an authored bubble's text replaces its children, so the stamp
         that was appended inside it is gone and has to come back. Before the
         panel has ever opened there is no stamp to restore. */
      if (chatStamped) chatStamp();
      if (chatHandoff) chatHandoff.href = chatHref();
    }

    if ('MutationObserver' in window) {
      new MutationObserver(chatRepaint).observe(document.documentElement, {
        attributeFilter: ['lang']
      });
    }

    function setChat(state) {
      if (state === chatIsOpen) return;
      chatIsOpen = state;
      chat.classList.toggle('is-open', state);
      chat.setAttribute('aria-hidden', state ? 'false' : 'true');
      document.body.classList.toggle('chat-open', state);
      if (chatTrigger) chatTrigger.setAttribute('aria-expanded', String(state));
      if (!state) {
        /* On a phone the launcher is hidden only while the panel is up, so read
           the settled style before handing focus back to it. */
        if (chatTrigger && window.getComputedStyle(chatTrigger).visibility !== 'hidden') {
          chatTrigger.focus();
        }
        return;
      }
      if (!chatStamped) {
        chatStamp();
        chatStamped = true;
      }
      chatDown();
      /* focus() is silently dropped while the browser still computes the panel
         as hidden, so settle the style change before asking for focus. */
      chat.getBoundingClientRect();
      /* Tapping the field on a phone should not summon the keyboard before the
         panel has been seen, so focus the panel itself and let the user choose. */
      if (finePointer) chatInput.focus();
      else chat.focus();
    }

    chat.querySelector('.wa-chat-close').addEventListener('click', function () {
      setChat(false);
    });

    chatForm.addEventListener('submit', function (event) {
      event.preventDefault();
      var value = chatInput.value;
      chatInput.value = '';
      chatSend(value);
    });

    chat.querySelectorAll('.wa-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        chatSend(chip.textContent.replace(/\s+/g, ' ').trim(), chip.getAttribute('data-chat-intent'));
      });
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && chatIsOpen) setChat(false);
    });

    if (chatTrigger) {
      chatTrigger.setAttribute('aria-haspopup', 'dialog');
      chatTrigger.setAttribute('aria-controls', 'waChat');
      chatTrigger.setAttribute('aria-expanded', 'false');
      chatTrigger.addEventListener('click', function (event) {
        /* Modifier clicks still open the plain wa.me link in a new tab. */
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        setChat(true);
      });
    }
  }

  /* Client reviews --------------------------------------------------------- */

  var reviewSection = document.getElementById('reviews');

  /* #reviews is now the static trust band. The widget markup is gone, so this
     module stays dormant until a backend is allocated for REVIEWS_URL. */
  if (reviewSection && document.getElementById('reviewList')) {
    var REVIEWS_URL = SITE_BASE + '/functions/v1/app/api/reviews';
    var PAGE_SIZE = 9;
    var MIN_REVIEW = 10;
    var STAR_GLYPHS = '★★★★★';

    var T =
      pageLang === 'ar'
        ? {
            loading: 'جارٍ تحميل التقييمات…',
            error: 'التقييمات غير متاحة حالياً.',
            retry: 'أعد المحاولة',
            empty: 'لا توجد تقييمات بعد — يمكن أن يكون تقييمك الأول.',
            emptyService: 'لا توجد تقييمات لهذه الخدمة بعد.',
            count: function (n) {
              return 'استناداً إلى ' + locNum(n) + ' تقييماً من عملائنا على هذه الصفحة.';
            },
            tabCount: function (n) {
              return n === 0 ? 'لا توجد تقييمات بعد' : locNum(n) + ' تقييم';
            },
            starsAria: function (v) {
              return locNum(v) + ' من ٥ نجوم';
            },
            ratingAria: function (avg) {
              return 'متوسط التقييم ' + locNum(avg) + ' من ٥ نجوم';
            },
            submitting: 'جارٍ إرسال تقييمك…',
            saved: 'نُشر تقييمك على هذه الصفحة، ونرسل نسخته إلى قسم المبيعات عبر واتساب.',
            writeFailed: 'لم نتمكن من نشر التقييم على الموقع الآن. ما زال يمكنك إرساله على واتساب.',
            missing: 'اختر التقييم بالنجوم، ثم أضف اسمك وتقييماً مختصراً.',
            more: 'عرض مزيد من التقييمات',
            waLabel: 'أرسل على واتساب',
            waHead: 'شركة الحسين الدولية — تقييم عميل',
            waService: 'الخدمة: ',
            waRating: 'التقييم: ',
            waName: 'الاسم: ',
            waOrg: 'الشركة أو الدولة: ',
            waBody: 'التعليق: '
          }
        : {
            loading: 'Loading reviews…',
            error: 'Reviews are not available right now.',
            retry: 'Try again',
            empty: 'No reviews yet — yours could be the first.',
            emptyService: 'No reviews for this service yet.',
            count: function (n) {
              return 'Based on ' + locNum(n) + ' customer ' + (n === 1 ? 'review' : 'reviews') + ' on this page.';
            },
            tabCount: function (n) {
              return n === 0 ? 'No ratings yet' : locNum(n) + ' ratings';
            },
            starsAria: function (v) {
              return locNum(v) + ' out of 5 stars';
            },
            ratingAria: function (avg) {
              return 'Average rating ' + locNum(avg) + ' out of 5 stars';
            },
            submitting: 'Sending your review…',
            saved: 'Your review is posted on this page, and we are sending a copy to our sales desk on WhatsApp.',
            writeFailed: 'We could not post this review on the site right now. You can still send it to us on WhatsApp.',
            missing: 'Choose a star rating, then add your name and a short review.',
            more: 'Show more reviews',
            waLabel: 'Send on WhatsApp',
            waHead: 'Al Husein International — client review',
            waService: 'Service: ',
            waRating: 'Rating: ',
            waName: 'Name: ',
            waOrg: 'Company or country: ',
            waBody: 'Review: '
          };

    function locNum(value) {
      var text = String(value);
      if (pageLang !== 'ar') return text;
      return text
        .replace(/[0-9]/g, function (digit) {
          return AR_DIGITS.charAt(Number(digit));
        })
        .replace('.', '٫');
    }

    var tablist = document.getElementById('reviewTabs');
    var tabs = Array.prototype.slice.call(tablist.querySelectorAll('.review-tab'));
    var panel = document.getElementById('reviewList');
    var loadingSlot = panel.querySelector('.review-state');
    var overallNum = document.getElementById('reviewOverall');
    var overallStars = document.getElementById('reviewOverallStars');
    var overallAlt = document.getElementById('reviewOverallAlt');
    var countLine = document.getElementById('reviewCount');
    var form = document.getElementById('reviewForm');
    var statusLine = document.getElementById('reviewStatus');
    var submitBtn = document.getElementById('reviewSubmit');
    var serviceSelect = document.getElementById('reviewService');
    var pick = document.getElementById('starsPick');

    var serviceNames = {};
    Array.prototype.forEach.call(serviceSelect.options, function (option) {
      serviceNames[option.value] = option.textContent;
    });

    var dateFmt = new Intl.DateTimeFormat(pageLang === 'ar' ? 'ar-EG' : 'en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });

    var reviews = [];
    var stats = null;
    var activeTab = 0;
    var shown = PAGE_SIZE;
    var sending = false;
    var renderedService = null;

    function el(tag, className, text) {
      var node = document.createElement(tag);
      if (className) node.className = className;
      if (text !== undefined) node.textContent = text;
      return node;
    }

    function starRow(filled, sizeClass) {
      var row = el('span', 'stars ' + sizeClass);
      row.setAttribute('aria-hidden', 'true');
      row.appendChild(el('span', 'stars-bg', STAR_GLYPHS));
      var fill = el('span', 'stars-fill', STAR_GLYPHS);
      var ratio = Math.max(0, Math.min(100, (filled / 5) * 100));
      fill.style.setProperty('--fill', ratio.toFixed(2) + '%');
      row.appendChild(fill);
      return row;
    }

    function activeService() {
      return tabs[activeTab].dataset.service;
    }

    function serviceStat(service) {
      var found = stats && stats.byService ? stats.byService[service] : null;
      return found && found.count ? found : { avg: null, count: 0 };
    }

    /* The endpoint may report a count without an average; treat that as
       un-rated instead of throwing on undefined.toFixed(). */
    function score(stat) {
      var avg = Number(stat.avg);
      return stat.count && isFinite(avg) ? avg : null;
    }

    function fillOf(value) {
      return ((value / 5) * 100).toFixed(2) + '%';
    }

    function renderStats() {
      var overall = stats && stats.overall ? stats.overall : { avg: null, count: 0 };
      var avg = score(overall);
      overallNum.textContent = avg === null ? '–' : locNum(avg.toFixed(1));
      overallStars.style.setProperty('--fill', avg === null ? '0%' : fillOf(avg));
      overallAlt.textContent = avg === null ? T.empty : T.ratingAria(avg.toFixed(1));
      countLine.textContent = overall.count ? T.count(overall.count) : T.empty;

      tabs.forEach(function (tab) {
        var stat = serviceStat(tab.dataset.service);
        var tabAvg = score(stat);
        tab.querySelector('.review-tab-num').textContent = tabAvg === null ? '–' : locNum(tabAvg.toFixed(1));
        tab.querySelector('.stars-fill').style.setProperty('--fill', tabAvg === null ? '0%' : fillOf(tabAvg));
        tab.querySelector('.review-tab-count').textContent = T.tabCount(stat.count);
      });
    }

    function showState(text, isError, action) {
      renderedService = null;
      panel.textContent = '';
      /* The authored #reviewState node already carries the loading copy in both
         languages plus the live-region role. Reusing it keeps ar.html generated
         from swapping an attribute-less English node back in. */
      var state;
      if (!isError && loadingSlot) {
        state = loadingSlot;
        loadingSlot = null;
      } else {
        state = el('p', 'review-state' + (isError ? ' is-error' : ''), text);
      }
      panel.appendChild(state);
      if (action) {
        var retry = el('button', 'review-retry', T.retry);
        retry.type = 'button';
        retry.addEventListener('click', action);
        panel.appendChild(retry);
      }
    }

    function reviewCard(item) {
      var card = el('article', 'review-card');

      var top = el('div', 'review-card-top');
      var stars = el('span');
      stars.appendChild(starRow(item.rating, 'stars--sm'));
      stars.appendChild(el('span', 'sr-only', T.starsAria(item.rating)));
      top.appendChild(stars);
      top.appendChild(el('span', 'review-service', serviceNames[item.service] || item.service));
      card.appendChild(top);

      card.appendChild(el('p', 'review-body', item.body));

      var meta = el('footer', 'review-meta');
      meta.appendChild(el('span', 'review-author', item.author));
      if (item.org) meta.appendChild(el('span', 'review-org', item.org));
      var when = new Date(item.created_at);
      if (!isNaN(when.getTime())) {
        var time = el('time', 'review-date', dateFmt.format(when));
        time.setAttribute('datetime', when.toISOString());
        meta.appendChild(time);
      }
      card.appendChild(meta);
      return card;
    }

    function renderList() {
      var service = activeService();
      var matching = reviews.filter(function (item) {
        return item.service === service;
      });

      if (!reviews.length) {
        showState(T.empty, false);
        return;
      }
      if (!matching.length) {
        showState(T.emptyService, false);
        return;
      }

      /* Only a service switch clears the panel, so "show more" animates in the
         new cards instead of replaying the ones already on screen. */
      var more = panel.querySelector('.review-more');
      if (more) more.remove();

      if (renderedService !== service) {
        panel.textContent = '';
        renderedService = service;
      }

      var listed = panel.querySelectorAll('.review-card');
      var want = Math.min(shown, matching.length);

      for (var drop = listed.length - 1; drop >= want; drop--) listed[drop].remove();

      for (var next = listed.length; next < want; next++) {
        var card = reviewCard(matching[next]);
        card.style.setProperty('--card-index', Math.min(next - listed.length, 8));
        panel.appendChild(card);
      }

      if (matching.length > want) {
        var button = el('button', 'review-more', T.more);
        button.type = 'button';
        button.addEventListener('click', function () {
          shown += PAGE_SIZE;
          renderList();
        });
        panel.appendChild(button);
      }
    }

    function loadReviews() {
      showState(T.loading, false);
      fetch(REVIEWS_URL, { credentials: 'same-origin', headers: { accept: 'application/json' } })
        .then(function (res) {
          if (!res.ok) throw new Error('reviews_unavailable');
          return res.json();
        })
        .then(function (data) {
          if (!data || !Array.isArray(data.items) || !data.stats) throw new Error('reviews_unavailable');
          reviews = data.items;
          stats = data.stats;
          shown = PAGE_SIZE;
          renderStats();
          renderList();
        })
        .catch(function () {
          reviews = [];
          stats = null;
          renderStats();
          showState(T.error, true, loadReviews);
        });
    }

    function activateTab(index, moveFocus) {
      activeTab = index;
      shown = PAGE_SIZE;
      tabs.forEach(function (tab, i) {
        var isActive = i === index;
        tab.classList.toggle('is-active', isActive);
        tab.setAttribute('aria-selected', String(isActive));
        tab.tabIndex = isActive ? 0 : -1;
        if (isActive && moveFocus) tab.focus();
      });
      panel.setAttribute('aria-labelledby', tabs[index].id);
      serviceSelect.value = activeService();
      renderList();
    }

    tabs.forEach(function (tab, index) {
      tab.addEventListener('click', function () {
        activateTab(index, false);
      });
    });

    tablist.addEventListener('keydown', function (event) {
      var forward = pageLang === 'ar' ? 'ArrowLeft' : 'ArrowRight';
      var backward = pageLang === 'ar' ? 'ArrowRight' : 'ArrowLeft';
      var current = activeTab;

      if (event.key === forward) current += 1;
      else if (event.key === backward) current -= 1;
      else if (event.key === 'Home') current = 0;
      else if (event.key === 'End') current = tabs.length - 1;
      else return;

      event.preventDefault();
      activateTab((current + tabs.length) % tabs.length, true);
    });

    serviceSelect.addEventListener('change', function () {
      tabs.forEach(function (tab, index) {
        if (tab.dataset.service === serviceSelect.value) activateTab(index, false);
      });
    });

    /* Star picker ---------------------------------------------------------- */

    var starInputs = Array.prototype.slice.call(pick.querySelectorAll('.star-input'));
    var starLabels = Array.prototype.slice.call(pick.querySelectorAll('.star'));

    function checkedRating() {
      var found = starInputs.filter(function (input) {
        return input.checked;
      })[0];
      return found ? Number(found.value) : 0;
    }

    function setPick(value) {
      starLabels.forEach(function (label, index) {
        label.classList.toggle('is-on', index < value);
      });
    }

    starInputs.forEach(function (input) {
      var value = Number(input.value);
      input.addEventListener('change', function () {
        setPick(value);
      });
      input.addEventListener('focus', function () {
        setPick(Math.max(value, checkedRating()));
      });
      input.addEventListener('blur', function () {
        setPick(checkedRating());
      });
      input.addEventListener('pointerenter', function () {
        setPick(value);
      });
    });

    pick.addEventListener('pointerleave', function () {
      setPick(checkedRating());
    });

    /* Submit --------------------------------------------------------------- */

    function waHref(payload) {
      var lines = [
        T.waHead,
        T.waService + serviceNames[payload.service],
        T.waRating + locNum(payload.rating) + '/5',
        T.waName + payload.author
      ];
      if (payload.org) lines.push(T.waOrg + payload.org);
      lines.push(T.waBody + payload.body);
      return 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(lines.join('\n'));
    }

    function setStatus(text, stateClass) {
      statusLine.className = 'review-status' + (stateClass ? ' ' + stateClass : '');
      statusLine.textContent = text;
    }

    function addWaButton(href) {
      var link = el('a', 'review-wa', T.waLabel);
      link.href = href;
      link.target = '_blank';
      link.rel = 'noopener';
      var source = document.querySelector('.icon.wa');
      if (source) {
        var icon = source.cloneNode(true);
        icon.setAttribute('aria-hidden', 'true');
        link.insertBefore(icon, link.firstChild);
      }
      statusLine.appendChild(document.createElement('br'));
      statusLine.appendChild(link);
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (sending) return;

      var rating = checkedRating();
      var payload = {
        service: serviceSelect.value,
        rating: rating,
        author: form.elements.author.value.trim(),
        org: form.elements.org.value.trim(),
        body: form.elements.body.value.trim()
      };

      if (!rating || !payload.author || payload.body.length < MIN_REVIEW) {
        setStatus(T.missing, 'is-error');
        return;
      }

      var href = waHref(payload);
      sending = true;
      submitBtn.disabled = true;
      setStatus(T.submitting, '');

      fetch(REVIEWS_URL, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload)
      })
        .then(function (res) {
          if (!res.ok) throw new Error('review_write_failed');
          return res.json();
        })
        .then(function (saved) {
          if (!saved || !saved.id) throw new Error('review_write_failed');
          sending = false;
          submitBtn.disabled = false;
          form.reset();
          serviceSelect.value = activeService();
          setPick(0);
          setStatus(T.saved, 'is-ok');
          addWaButton(href);
          window.open(href, '_blank', 'noopener');
          loadReviews();
        })
        .catch(function () {
          sending = false;
          submitBtn.disabled = false;
          setStatus(T.writeFailed, 'is-error');
          addWaButton(href);
        });
    });

    loadReviews();
  }

  /* Range sequence --------------------------------------------------------- */
  /* Photo-on-top strip that you can grab and throw. Mouse and pen get pointer
     drag plus momentum; touch keeps native scrolling. Every move is a physical
     scrollBy delta, so the same maths holds on the RTL page. */

  (function () {
    var view = document.querySelector('.range-seq-view');
    if (!view) return;

    var items = Array.prototype.slice.call(view.querySelectorAll('.range-item'));
    var thumb = document.querySelector('.seq-bar span');
    var buttons = Array.prototype.slice.call(document.querySelectorAll('[data-seq-dir]'));
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    Array.prototype.forEach.call(view.querySelectorAll('img'), function (img) {
      img.setAttribute('draggable', 'false');
    });

    function isRtl() {
      return getComputedStyle(view).direction === 'rtl';
    }

    /* How far the strip has travelled, measured from geometry rather than
       scrollLeft so the RTL sign convention cannot matter. A tile sitting proud
       of the reading-start edge reads as a negative offset, hence the flip. */
    function travelled() {
      var vr = view.getBoundingClientRect();
      var ir = items[0].getBoundingClientRect();
      return -(isRtl() ? vr.right - ir.right : ir.left - vr.left);
    }

    function progress() {
      var max = view.scrollWidth - view.clientWidth;
      return max > 1 ? Math.min(Math.max(travelled() / max, 0), 1) : 0;
    }

    function stepSize() {
      if (items.length < 2) return 240;
      return Math.abs(items[1].getBoundingClientRect().left - items[0].getBoundingClientRect().left) || 240;
    }

    /* The tile sitting on the reading-start edge counts as live, so the autoplay
       sweep reads as a travelling spotlight rather than a sliding row of tiles. */
    function markLive() {
      var vr = view.getBoundingClientRect();
      var best = null;
      var bestGap = Infinity;
      items.forEach(function (item) {
        var ir = item.getBoundingClientRect();
        var gap = Math.abs(isRtl() ? vr.right - ir.right : ir.left - vr.left);
        if (gap < bestGap) {
          bestGap = gap;
          best = item;
        }
      });
      items.forEach(function (item) {
        item.classList.toggle('is-live', item === best);
      });
    }

    function paint() {
      var p = progress();
      if (thumb) thumb.style.insetInlineStart = (p * 66).toFixed(2) + '%';
      buttons.forEach(function (btn) {
        var forward = Number(btn.getAttribute('data-seq-dir')) > 0;
        btn.disabled = forward ? p > 0.995 : p < 0.005;
      });
      markLive();
    }

    function nudge(delta) {
      view.scrollBy({ left: delta, behavior: reduceMotion ? 'auto' : 'smooth' });
    }

    /* Nearest tile edge to the reading-start edge, then let snap finish it. */
    function settle() {
      var best = 0;
      var bestGap = Infinity;
      items.forEach(function (item) {
        var vr = view.getBoundingClientRect();
        var ir = item.getBoundingClientRect();
        var gap = isRtl() ? vr.right - ir.right : ir.left - vr.left;
        if (Math.abs(gap) < bestGap && gap >= -1) {
          bestGap = Math.abs(gap);
          best = gap;
        }
      });
      if (Math.abs(best) > 1) nudge(isRtl() ? -best : best);
    }

    /* Autoplay: the strip sweeps itself a tile at a time so the grammages and
       sizes keep moving. It bounces at each end instead of rewinding, which
       keeps every stop on a snap point. Any manual input buys back control. */
    var autoTimer = null;
    var autoDir = 1;
    var paused = false;
    var resumeAfter = 0;
    var visible = !('IntersectionObserver' in window);

    function travelBy(d) {
      nudge(isRtl() ? -d : d);
    }

    function autoTick() {
      if (paused || !visible || drag || view.classList.contains('is-gliding')) return;
      if (document.hidden || window.performance.now() < resumeAfter) return;
      var p = progress();
      if (p > 0.995) autoDir = -1;
      else if (p < 0.005) autoDir = 1;
      travelBy(autoDir * stepSize());
    }

    function startAuto() {
      if (reduceMotion || autoTimer) return;
      autoTimer = window.setInterval(autoTick, 3400);
    }

    function yieldToUser() {
      resumeAfter = window.performance.now() + 12000;
    }

    if (finePointer) {
      view.addEventListener('pointerenter', function () {
        paused = true;
      });
      view.addEventListener('pointerleave', function () {
        paused = false;
      });
    }

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        yieldToUser();
        var dir = Number(btn.getAttribute('data-seq-dir')) * (isRtl() ? -1 : 1);
        nudge(dir * stepSize());
      });
    });

    var scrollQueued = false;
    view.addEventListener(
      'scroll',
      function () {
        if (scrollQueued) return;
        scrollQueued = true;
        window.requestAnimationFrame(function () {
          scrollQueued = false;
          paint();
        });
      },
      { passive: true }
    );
    window.addEventListener('resize', paint, { passive: true });

    var drag = null;
    var glide = 0;

    view.addEventListener('pointerdown', function (event) {
      yieldToUser();
      if (event.pointerType === 'touch' || event.button !== 0) return;
      window.cancelAnimationFrame(glide);
      view.classList.remove('is-gliding');
      drag = {
        id: event.pointerId,
        x: event.clientX,
        lastX: event.clientX,
        moved: 0,
        velocity: 0,
        stamp: event.timeStamp
      };
      view.classList.add('is-dragging');
      view.setPointerCapture(event.pointerId);
      event.preventDefault();
    });

    view.addEventListener('pointermove', function (event) {
      if (!drag || event.pointerId !== drag.id) return;
      var dx = event.clientX - drag.x;
      var dt = Math.max(event.timeStamp - drag.stamp, 1);
      drag.velocity = (event.clientX - drag.lastX) / dt * 1000;
      drag.lastX = event.clientX;
      drag.stamp = event.timeStamp;
      drag.moved = Math.max(drag.moved, Math.abs(dx));
      view.scrollBy({ left: -(dx - (drag.applied || 0)), behavior: 'instant' });
      drag.applied = dx;
    });

    function release(event) {
      if (!drag || event.pointerId !== drag.id) return;
      var velocity = drag.velocity;
      var moved = drag.moved;
      drag = null;
      view.classList.remove('is-dragging');
      if (moved < 6 || reduceMotion) {
        settle();
        return;
      }
      /* Snap stays off for the whole throw: re-enabling it per frame would
         cancel the momentum the moment the pointer lifts. */
      view.classList.add('is-gliding');
      var last = window.performance.now();
      var frame = function (now) {
        var dt = Math.min(now - last, 40);
        last = now;
        velocity *= Math.pow(0.94, dt / 16);
        view.scrollBy({ left: -(velocity * dt) / 1000, behavior: 'instant' });
        if (Math.abs(velocity) > 24) {
          glide = window.requestAnimationFrame(frame);
        } else {
          view.classList.remove('is-gliding');
          settle();
        }
      };
      glide = window.requestAnimationFrame(frame);
    }

    view.addEventListener('pointerup', release);
    view.addEventListener('pointercancel', release);
    view.addEventListener('lostpointercapture', release);

    paint();

    /* One small slide on first sight tells the visitor the strip can move. */
    if (!reduceMotion && 'IntersectionObserver' in window) {
      var hinted = false;
      var hint = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting || hinted) return;
            hinted = true;
            hint.disconnect();
            var dir = isRtl() ? -1 : 1;
            window.setTimeout(function () {
              nudge(dir * 26);
              window.setTimeout(function () {
                nudge(-dir * 26);
              }, 420);
            }, 260);
          });
        },
        { threshold: 0.35 }
      );
      hint.observe(view);
    }

    /* Autoplay only runs while the strip is on screen and the tab is active. */
    if ('IntersectionObserver' in window) {
      var sight = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            visible = entry.isIntersecting;
            if (entry.isIntersecting) startAuto();
          });
        },
        { threshold: 0.2 }
      );
      sight.observe(view);
    } else {
      startAuto();
    }
  })();
  /* Light / dark / system. The stored preference is restored by the inline head
     script; this only renders the control and cycles it. */
  (function themeControl() {
    var KEY = 'alhusein-theme';
    var root = document.documentElement;
    var stored = 'system';
    try {
      stored = localStorage.getItem(KEY) || 'system';
    } catch (e) {}
    if (['light', 'dark', 'system'].indexOf(stored) < 0) stored = 'system';

    var media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    var COPY = {
      en: {
        group: 'Colour theme',
        state: { light: 'light', dark: 'dark', system: 'following the system' },
        next: {
          light: 'Switch to dark',
          dark: 'Switch to following the system',
          system: 'Switch to light'
        }
      },
      ar: {
        group: 'مظهر الألوان',
        state: { light: 'فاتح', dark: 'داكن', system: 'يتبع إعداد النظام' },
        next: {
          light: 'التبديل إلى المظهر الداكن',
          dark: 'التبديل إلى إعداد النظام',
          system: 'التبديل إلى المظهر الفاتح'
        }
      }
    };

    function copy() {
      return root.lang === 'ar' ? COPY.ar : COPY.en;
    }

    function effective() {
      if (stored !== 'system') return stored;
      return media && media.matches ? 'dark' : 'light';
    }

    function paint() {
      if (stored === 'system') root.removeAttribute('data-theme');
      else root.setAttribute('data-theme', stored);
      root.style.colorScheme = stored === 'system' ? '' : stored;

      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', effective() === 'dark' ? '#0b2119' : '#7c1d3c');

      var btn = document.querySelector('.theme-btn');
      if (!btn) return;
      var c = copy();
      btn.setAttribute('data-state', stored);
      btn.setAttribute('aria-label', c.group + ': ' + c.state[stored] + '. ' + c.next[stored]);
      btn.setAttribute('title', c.next[stored]);
      btn.setAttribute('aria-pressed', stored === 'dark' ? 'true' : 'false');
    }

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'theme-btn';
    btn.innerHTML =
      '<svg class="theme-icon theme-icon--sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>' +
      '<svg class="theme-icon theme-icon--moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8.2 8.2 0 1 0 10.5 10.5Z"/></svg>' +
      '<svg class="theme-icon theme-icon--auto" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 4v16M12 4a8 8 0 0 1 0 16Z" fill="currentColor" stroke="none"/></svg>';
    btn.addEventListener('click', function () {
      stored = stored === 'light' ? 'dark' : stored === 'dark' ? 'system' : 'light';
      try {
        localStorage.setItem(KEY, stored);
      } catch (e) {}
      paint();
    });

    var inner = document.querySelector('.topbar-inner');
    var langSwitch = inner && inner.querySelector('.lang-switch');
    if (inner && langSwitch) {
      /* ar.html is a DOM snapshot, so a wrapper built here can already exist on
         reload; reuse it instead of inserting a second one. */
      var actions = langSwitch.parentElement;
      if (!actions || !actions.classList.contains('topbar-actions')) {
        actions = document.createElement('div');
        actions.className = 'topbar-actions';
        inner.insertBefore(actions, langSwitch);
        actions.appendChild(langSwitch);
      }
      /* The regional menu is authored beside the toggle, not inside the wrapper
         the snapshot dumps, so pull it in here too. */
      var more = inner.querySelector('.lang-more');
      if (more && more.parentElement !== actions) actions.appendChild(more);
      var stale = actions.querySelector('.theme-btn');
      if (stale) stale.parentNode.removeChild(stale);
      actions.appendChild(btn);
    }

    if (media && media.addEventListener) {
      media.addEventListener('change', function () {
        if (stored === 'system') paint();
      });
    }

    paint();
  })();

  /* Moveable animated features ----------------------------------------------
     Four pointer-and-keyboard interactions layered onto the shipped page: a hero
     stack of pack shots you grab and throw, catalogue cards you drag into a new
     order, a comparison tray that follows the pointer and parks itself in the
     nearest corner, and parallax sheets in the hero and history bands.

     Every node is built here. Nothing is authored in index.html or ar.html, so the
     structural parity the release gate measures between the two documents is
     untouched, and deleting this one block removes the whole feature set. */
  (function moveableFeatures() {
    var heroGrid = document.querySelector('.hero .hero-grid');
    var grid = document.getElementById('productGrid');
    if (!heroGrid && !grid) return;

    /* Runtime copy — the same route the locale note and the review states take.
       These strings are not in the markup, so they are not dictionary keys; each
       locale reads them from here off <html lang>. */
    var COPY = {
      stackHint: {
        en: 'Grab the stack and throw it sideways — the arrow keys flip it too',
        ar: 'أمسك الرزمة وارمها جانبياً — أسهم لوحة المفاتيح تقلبها أيضاً',
        fr: 'Saisissez la pile et lancez-la sur le côté — les flèches aussi',
        es: 'Agarra la pila y lánzala a un lado — las flechas también la giran',
        pt: 'Pegue a pilha e lance-a para o lado — as setas também viram',
        de: 'Stapel greifen und zur Seite werfen — Pfeiltasten blättern ebenfalls',
        ru: 'Возьмите стопку и бросьте её вбок — стрелки тоже листают',
        zh: '抓住纸堆向旁边抛掷 — 方向键也能翻页',
        hi: 'स्टैक पकड़ें और उसे साइड में फेंकें — तीर कुंजियाँ भी पलटती हैं',
        ur: 'ڈھیر پکڑیں اور اسے پہلو میں پھینکیں — تیر کی بورڈ بھی پلٹتے ہیں',
        fa: 'دسته را بگیرید و به کنار پرتاب کنید — کلیدهای جهت هم ورق می‌زنند',
        it: 'Prendi il plico e lancialo di lato — anche i tasti freccia lo girano',
        nl: 'Pak de stapel op en gooi hem opzij — ook de pijltjestoetsen bladeren',
        pl: 'Chwyć stos i rzuć nim w bok — strzałki też go obracają',
        el: 'Πιάστε τη στοίβα και ρίξτε την στο πλάι — τα βέλη την γυρνούν επίσης',
        tr: 'Desteyi kavrayın ve yana fırlatın — ok tuşları da çevirir',
        sw: 'Shika kifungu na ulitupe upande — vitufe vya mishale huguza pia',
        mr: 'स्टॅक पकडा आणि बाजूला फेका — ऍरो कीसुद्धा ते पलटतात',
        gu: 'સ્ટૅક પકડો અને બાજુમાં ફેંકો — એરો કીથી પણ પલટાય છે',
        ta: 'கட்டைப் பிடித்து பக்கவாத்தில் வீசவும் — அம்பு விசைகளும் திருப்பும்',
        bn: 'স্ট্যাক ধরে পাশে ছুঁড়ে দিন — অ্যারো কী দিয়েও ঘোরানো যায়',
        gd: 'Thoir greim air an stos is tilg a-null e — bidh na saighdean ga thionndadh cuideachd',
        sd: 'ڍير کڻو ۽ پاسي ڏانهن اڇلايو — تير وارا ڪي بورڊ به ان کي ڦيرائيندا آهن',
        ps: 'ډېره واخلئ او غاړې ته يې وغورځوئ — د تيرو کيلي يې هم ګرځوي'
      },
      showing: {
        en: 'Showing',
        ar: 'يعرض',
        fr: 'Affiché',
        es: 'Mostrando',
        pt: 'Mostrando',
        de: 'Ansicht',
        ru: 'Показано',
        zh: '当前显示',
        hi: 'दिखा रहे हैं',
        ur: 'دکھایا جا رہا ہے',
        fa: 'در نمایش',
        it: 'Visualizzazione',
        nl: 'Weergegeven',
        pl: 'Wyświetlane',
        el: 'Εμφάνιση',
        tr: 'Görüntülenen',
        sw: 'Inaonyesha',
        mr: 'दर्शवित',
        gu: 'બતાવી રહ્યું છે',
        ta: 'காட்டுகிறது',
        bn: 'দেখানো হচ্ছে',
        gd: 'A’ sealltainn',
        sd: 'ڏيکاريو پيو وڃي',
        ps: 'ښودل کيږي'
      },
      grip: {
        en: 'Drag to reorder',
        ar: 'اسحب لإعادة الترتيب',
        fr: 'Glisser pour réordonner',
        es: 'Arrastra para reordenar',
        pt: 'Arraste para reordenar',
        de: 'Ziehen zum Umsortieren',
        ru: 'Перетащите, чтобы изменить порядок',
        zh: '拖动以重新排序',
        hi: 'क्रम बदलने के लिए खींचें',
        ur: 'ترتیب بدلنے کے لیے کھینچیں',
        fa: 'برای تغییر ترتیب بکشید',
        it: 'Trascina per riordinare',
        nl: 'Sleep om te herschikken',
        pl: 'Przeciągnij, aby zmienić kolejność',
        el: 'Σύρετε για αναδιάταξη',
        tr: 'Sıralamak için sürükleyin',
        sw: 'Buruta ili kupanga upya',
        mr: 'क्रम बदलण्यासाठी ड्रॅग करा',
        gu: 'ક્રમ બદલવા માટે ડ્રૅગ કરો',
        ta: 'வரிசைமாற்ற இழுக்கவும்',
        bn: 'ক্রম বদলাতে ড্র্যাগ করুন',
        gd: 'Slaod gus an òrdugh atharrachadh',
        sd: 'ترتيب بدلائڻ لاءِ ڇڪيو',
        ps: 'د ترتيب بدلولو لپاره يې کش کړئ'
      },
      gripHint: {
        en: 'Drag the card, or hold Alt with the arrow keys',
        ar: 'اسحب البطاقة، أو اضغط Alt مع الأسهم',
        fr: 'Faites glisser la carte, ou Alt avec les flèches',
        es: 'Arrastra la ficha, o Alt con las flechas',
        pt: 'Arraste o cartão, ou Alt com as setas',
        de: 'Karte ziehen, oder Alt mit den Pfeiltasten',
        ru: 'Перетащите карточку или зажмите Alt со стрелками',
        zh: '拖动卡片，或按住 Alt 配合方向键',
        hi: 'कार्ड खींचें, या तीर कुंजियों के साथ Alt दबाएँ',
        ur: 'کارڈ کھینچیں، یا تیر کی بورڈ کے ساتھ Alt دبائیں',
        fa: 'کارت را بکشید، یا Alt را با کلیدهای جهت نگه دارید',
        it: 'Trascina la scheda, oppure tieni premuto Alt con i tasti freccia',
        nl: 'Sleep de kaart, of houd Alt ingedrukt met de pijltjestoetsen',
        pl: 'Przeciągnij kartę lub przytrzymaj Alt ze strzałkami',
        el: 'Σύρετε την κάρτα ή κρατήστε Alt με τα βέλη',
        tr: 'Kartı sürükleyin ya da ok tuşlarıyla Alt tuşuna basılı tutun',
        sw: 'Buruta kadi, au shikilia Alt pamoja na vitufe vya mishale',
        mr: 'कार्ड ड्रॅग करा, किंवा ऍरो कीसह Alt दाबून ठेवा',
        gu: 'કાર્ડ ડ્રૅગ કરો, અથવા એરો કી સાથે Alt દબાવી રાખો',
        ta: 'அட்டையை இழுக்கவும், அல்லது அம்பு விசைகளுடன் Alt அழுத்திப் பிடிக்கவும்',
        bn: 'কার্ডটি ড্র্যাগ করুন, বা অ্যারো কীসহ Alt চেপে ধরুন',
        gd: 'Slaod a’ chairt, no cùm Alt le na saighdean',
        sd: 'ڪارڊ ڇڪيو، يا Alt کي تيرن سان گڏ دٻايو',
        ps: 'کارت کش کړئ، يا Alt له تيرو کيلي سره ونيسئ'
      },
      moved: {
        en: 'Moved to position',
        ar: 'نُقل إلى الموقع',
        fr: 'Placé en position',
        es: 'Colocado en la posición',
        pt: 'Movido para a posição',
        de: 'Verschoben an Position',
        ru: 'Перемещено на позицию',
        zh: '已移动到位置',
        hi: 'इस स्थान पर ले जाया गया',
        ur: 'اس مقام پر منتقل ہو گیا',
        fa: 'به جایگاه منتقل شد',
        it: 'Spostato alla posizione',
        nl: 'Verplaatst naar positie',
        pl: 'Przeniesiono do pozycji',
        el: 'Μετακινήθηκε στη θέση',
        tr: 'Şu konuma taşındı',
        sw: 'Imehamishwa hadi nafasi',
        mr: 'या स्थानावर हलवले',
        gu: 'આ સ્થાને ખસેડ્યું',
        ta: 'இந்த நிலைக்கு நகர்த்தப்பட்டது',
        bn: 'এই অবস্থানে সরানো হলো',
        gd: 'Air a ghluasad gu suidheachadh',
        sd: 'هن جاءِ تي منتقل ٿيو',
        ps: 'دې موقعيت ته ولېږدول شو'
      },
      reset: {
        en: 'Reset order',
        ar: 'إعادة الترتيب الأصلي',
        fr: 'Rétablir l’ordre',
        es: 'Restablecer el orden',
        pt: 'Redefinir a ordem',
        de: 'Reihenfolge zurücksetzen',
        ru: 'Сбросить порядок',
        zh: '重置顺序',
        hi: 'क्रम रीसेट करें',
        ur: 'ترتیب اصل کریں',
        fa: 'بازنشانی ترتیب',
        it: 'Ripristina l’ordine',
        nl: 'Volgorde herstellen',
        pl: 'Przywróć kolejność',
        el: 'Επαναφορά σειράς',
        tr: 'Sıralamayı sıfırla',
        sw: 'Rudisha mpangilio',
        mr: 'क्रम पूर्वस्थितीत आणा',
        gu: 'ક્રમ મૂળ સ્થિતિમાં કરો',
        ta: 'வரிசையை மீட்டமை',
        bn: 'ক্রম আগের অবস্থায় ফেরান',
        gd: 'Ath-shuidhich an t-òrdugh',
        sd: 'ترتيب اصل ڪريو',
        ps: 'ترتيب بيا تنظيم کړئ'
      },
      compare: {
        en: 'Compare',
        ar: 'قارن',
        fr: 'Comparer',
        es: 'Comparar',
        pt: 'Comparar',
        de: 'Vergleichen',
        ru: 'Сравнить',
        zh: '对比',
        hi: 'तुलना करें',
        ur: 'موازنہ',
        fa: 'مقایسه',
        it: 'Confronta',
        nl: 'Vergelijken',
        pl: 'Porównaj',
        el: 'Σύγκρινε',
        tr: 'Karşılaştır',
        sw: 'Linganisha',
        mr: 'तुलना करा',
        gu: 'સરખામણી કરો',
        ta: 'ஒப்பிடு',
        bn: 'তুলনা করুন',
        gd: 'Dèan coimeas',
        sd: 'ڀيٽيو',
        ps: 'پرتلنه'
      },
      tray: {
        en: 'Comparison',
        ar: 'المقارنة',
        fr: 'Comparaison',
        es: 'Comparación',
        pt: 'Comparação',
        de: 'Vergleich',
        ru: 'Сравнение',
        zh: '对比清单',
        hi: 'तुलना',
        ur: 'موازنہ',
        fa: 'مقایسه',
        it: 'Confronto',
        nl: 'Vergelijking',
        pl: 'Porównanie',
        el: 'Σύγκριση',
        tr: 'Karşılaştırma',
        sw: 'Ulinganisho',
        mr: 'तुलना',
        gu: 'સરખામણી',
        ta: 'ஒப்பீடு',
        bn: 'তুলনা',
        gd: 'Coimeas',
        sd: 'ڀيٽ',
        ps: 'پرتلنه'
      },
      trayEmpty: {
        en: 'Pick products to compare',
        ar: 'اختر منتجات للمقارنة',
        fr: 'Choisissez des produits à comparer',
        es: 'Elige productos para comparar',
        pt: 'Escolha produtos para comparar',
        de: 'Produkte zum Vergleich auswählen',
        ru: 'Выберите товары для сравнения',
        zh: '选择要对比的产品',
        hi: 'तुलना के लिए उत्पाद चुनें',
        ur: 'موازنے کے لیے مصنوعات چنیں',
        fa: 'محصولات را برای مقایسه برگزینید',
        it: 'Scegli i prodotti da confrontare',
        nl: 'Kies producten om te vergelijken',
        pl: 'Wybierz produkty do porównania',
        el: 'Επιλέξτε προϊόντα για σύγκριση',
        tr: 'Karşılaştırmak için ürün seçin',
        sw: 'Chagua bidhaa za kulinganisha',
        mr: 'तुलनेसाठी उत्पादने निवडा',
        gu: 'સરખામણી માટે ઉત્પાદનો પસંદ કરો',
        ta: 'ஒப்பிட தயாரிப்புகளைத் தேர்ந்தெடுக்கவும்',
        bn: 'তুলনা করতে পণ্য বেছে নিন',
        gd: 'Tagh toraidhean ri coimeas',
        sd: 'ڀيٽڻ لاءِ پراڊڪٽ چونڊيو',
        ps: 'د پرتلې لپاره محصولات وټاکئ'
      },
      trayFull: {
        en: 'The comparison holds four products',
        ar: 'المقارنة تتسع لأربعة منتجات',
        fr: 'La comparaison tient quatre produits',
        es: 'La comparación admite cuatro productos',
        pt: 'A comparação aceita quatro produtos',
        de: 'Der Vergleich umfasst vier Produkte',
        ru: 'Сравнение вмещает четыре товара',
        zh: '对比清单最多容纳四种产品',
        hi: 'तुलना में चार उत्पाद हो सकते हैं',
        ur: 'موازنے میں چار مصنوعات سما سکتی ہیں',
        fa: 'مقایسه چهار محصول جا می‌دهد',
        it: 'Il confronto tiene quattro prodotti',
        nl: 'De vergelijking bevat vier producten',
        pl: 'Porównanie mieści cztery produkty',
        el: 'Η σύγκριση χωράει τέσσερα προϊόντα',
        tr: 'Karşılaştırma dört ürün alır',
        sw: 'Ulinganisho huchukua bidhaa nne',
        mr: 'तुलनेत चार उत्पादने मावतात',
        gu: 'સરખામણીમાં ચાર ઉત્પાદનો સમાય છે',
        ta: 'ஒப்பீட்டில் நான்கு தயாரிப்புகள் இடம்பெறும்',
        bn: 'তুলনায় চারটি পণ্য ধরে',
        gd: 'Gleidhidh an coimeas ceithir toraidhean',
        sd: 'ڀيٽ ۾ چار پراڊڪٽ رکي سگهجن ٿا',
        ps: 'پرتلنه څلور محصولات ساتي'
      },
      remove: {
        en: 'Remove',
        ar: 'إزالة',
        fr: 'Retirer',
        es: 'Quitar',
        pt: 'Remover',
        de: 'Entfernen',
        ru: 'Убрать',
        zh: '移除',
        hi: 'हटाएँ',
        ur: 'ہٹائیں',
        fa: 'حذف',
        it: 'Rimuovi',
        nl: 'Verwijderen',
        pl: 'Usuń',
        el: 'Αφαίρεση',
        tr: 'Kaldır',
        sw: 'Ondoa',
        mr: 'काढा',
        gu: 'કાઢી નાખો',
        ta: 'நீக்கு',
        bn: 'সরান',
        gd: 'Thoir air falbh',
        sd: 'هٽايو',
        ps: 'لرې کړئ'
      },
      clear: {
        en: 'Clear',
        ar: 'مسح',
        fr: 'Effacer',
        es: 'Limpiar',
        pt: 'Limpar',
        de: 'Leeren',
        ru: 'Очистить',
        zh: '清空',
        hi: 'साफ़ करें',
        ur: 'صاف کریں',
        fa: 'پاک کردن',
        it: 'Cancella',
        nl: 'Wissen',
        pl: 'Wyczyść',
        el: 'Καθαρισμός',
        tr: 'Temizle',
        sw: 'Futa',
        mr: 'साफ करा',
        gu: 'સાફ કરો',
        ta: 'அழி',
        bn: 'মুছুন',
        gd: 'Falamhaich',
        sd: 'خالي ڪريو',
        ps: 'پاک کړئ'
      },
      collapse: {
        en: 'Collapse',
        ar: 'طيّ',
        fr: 'Réduire',
        es: 'Minimizar',
        pt: 'Recolher',
        de: 'Einklappen',
        ru: 'Свернуть',
        zh: '折叠',
        hi: 'सिकोड़ें',
        ur: 'سمیٹیں',
        fa: 'جمع کردن',
        it: 'Comprimi',
        nl: 'Inklappen',
        pl: 'Zwiń',
        el: 'Σύμπτυξη',
        tr: 'Daralt',
        sw: 'Kunja',
        mr: 'संकोचित करा',
        gu: 'સંકુચિત કરો',
        ta: 'சுருக்கு',
        bn: 'সংকুচিত করুন',
        gd: 'Falaich',
        sd: 'لڪايو',
        ps: 'پټ کړئ'
      },
      expand: {
        en: 'Expand',
        ar: 'توسيع',
        fr: 'Développer',
        es: 'Expandir',
        pt: 'Expandir',
        de: 'Ausklappen',
        ru: 'Развернуть',
        zh: '展开',
        hi: 'बढ़ाएँ',
        ur: 'پھیلائیں',
        fa: 'گسترش',
        it: 'Espandi',
        nl: 'Uitklappen',
        pl: 'Rozwiń',
        el: 'Ανάπτυξη',
        tr: 'Genişlet',
        sw: 'Panua',
        mr: 'विस्तारित करा',
        gu: 'વિસ્તૃત કરો',
        ta: 'விரிவுபடுத்து',
        bn: 'প্রসারিত করুন',
        gd: 'Leudaich',
        sd: 'وڌايو',
        ps: 'پراخ کړئ'
      },
      trayHint: {
        it: 'Trascina la barra per spostare il riquadro — si ferma nell’angolo più vicino',
        nl: 'Sleep de balk om de lade te verplaatsen — hij parkeert in de dichtstbijzijnde hoek',
        pl: 'Przeciągnij pasek, aby przesunąć tackę — zatrzyma się w najbliższym rogu',
        el: 'Σύρετε τη μπάρα για να μετακινήσετε τον δίσκο — σταματά στην πλησιέστερη γωνία',
        tr: 'Tepsiyi taşımak için çubuğu sürükleyin — en yakın köşeye durur',
        sw: 'Buruta upau kusonga sahani — huganda kwenye kona ya karibu',
        mr: 'ट्रे हलवण्यासाठी पट्टी ड्रॅग करा — ती जवळच्या कोपऱ्यात थांबते',
        gu: 'ટ્રે ખસેડવા માટે પટ્ટી ડ્રૅગ કરો — તે નજીકના ખૂણે ટકે છે',
        ta: 'டிரேவை நகர்த்த பட்டையை இழுக்கவும் — அருகிலுள்ள மூலையில் நிற்கும்',
        bn: 'ট্রে সরাতে বারটি ড্র্যাগ করুন — এটি নিকটতম কোণে থেমে যায়',
        en: 'Drag the bar to move the tray — it parks in the nearest corner',
        ar: 'اسحب الشريط لتحريك المقارنة — تستقر في أقرب زاوية',
        fr: 'Faites glisser la barre — le panier se range au coin le plus proche',
        es: 'Arrastra la barra para mover la bandeja — se estaciona en la esquina',
        pt: 'Arraste a barra para mover a bandeja — ela encosta no canto mais próximo',
        de: 'Leiste ziehen, um das Fach zu bewegen — es rastet in die nächste Ecke ein',
        ru: 'Перетащите панель — лоток припаркуется в ближайшем углу',
        zh: '拖动标题栏移动清单 — 它会自动停靠到最近的角落',
        hi: 'ट्रे हिलाने के लिए बार खींचें — यह नज़दीकी कोने में रुक जाएगी',
        ur: 'ٹرے ہلانے کے لیے بار کھینچیں — یہ قریبی کونے میں جم جائے گی',
        fa: 'نوار را بکشید تا سینی جابه‌جا شود — به نزدیک‌ترین گوشه می‌چسبد',
        gd: 'Slaod a’ bhàr gus an treidheadair a ghluasad — stadaidh e san oisinn as fhaisge',
        sd: 'ٽري هلائڻ لاءِ بار ڇڪيو — اها ويجهي ڪنڊ ۾ بيهي ٿي',
        ps: 'د ټرې د خوځولو لپاره بار کش کړئ — نږدې کونج ته درېږي'
      }
    };

    var KNOWN_LANGS = 'en ar fr es pt de ru zh hi ur fa it nl pl el tr sw mr gu ta bn gd sd ps'.split(' ');

    function localeKey() {
      var code = String(document.documentElement.lang || 'en').slice(0, 2).toLowerCase();
      return KNOWN_LANGS.indexOf(code) > -1 ? code : 'en';
    }

    function say(key) {
      var entry = COPY[key] || {};
      return entry[localeKey()] || entry.en || '';
    }

    function isRtl() {
      return document.documentElement.dir === 'rtl';
    }

    function el(tag, cls, text) {
      var node = document.createElement(tag);
      if (cls) node.className = cls;
      if (text != null) node.textContent = text;
      return node;
    }

    /* Nodes that carry runtime copy are registered once and re-painted whenever
       <html lang> changes, which is how a locale route that paints after load
       still gets these labels. */
    var copyNodes = [];

    /* A node can carry more than one piece of runtime copy — the card grips hold
       both an aria-label and a title — so the registrations are a list. */
    function tagCopy(node, key, mode) {
      var list = node.__copy || (node.__copy = []);
      list.push([key, mode || 'text']);
      if (list.length === 1) copyNodes.push(node);
      paintCopy(node);
      return node;
    }

    function paintCopy(node) {
      node.__copy.forEach(function (pair) {
        var value = say(pair[0]);
        if (!value) return;
        if (pair[1] === 'aria') node.setAttribute('aria-label', value);
        else if (pair[1] === 'hint') node.setAttribute('title', value);
        else node.textContent = value;
      });
    }

    function store(key, value) {
      try {
        localStorage.setItem('alhusein-' + key, value);
      } catch (error) {}
    }

    function recall(key) {
      try {
        return localStorage.getItem('alhusein-' + key);
      } catch (error) {
        return null;
      }
    }

    /* Motion knobs ---------------------------------------------------------- */
    function dur(ms) {
      return reduceMotion ? 0 : ms;
    }

    function animate(node, frames, options) {
      if (!node.animate || dur(1) === 0) return null;
      return node.animate(frames, options);
    }

    function spring(ms) {
      return { duration: dur(ms), easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)' };
    }

    var live = el('span', 'mv-live');
    live.setAttribute('aria-live', 'polite');
    live.setAttribute('role', 'status');
    document.body.appendChild(live);

    function announce(message) {
      live.textContent = '';
      window.setTimeout(function () {
        live.textContent = message;
      }, 40);
    }

    if ('MutationObserver' in window) {
      new MutationObserver(function () {
        copyNodes.forEach(paintCopy);
        if (tray) tray.renderRows();
      }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    }

    /* A pressed <img> starts a native file drag, and that gesture ends the pointer
       stream the throws and reorders are built on — so it is switched off here. */
    function noDrag(node) {
      node.draggable = false;
      node.addEventListener('dragstart', function (event) {
        event.preventDefault();
      });
    }

    /* FLIP: remember where the cards sit, change the DOM, animate back. */
    function flip(container, except, mutate) {
      var kids = Array.prototype.slice.call(container.children);
      var first = [];
      kids.forEach(function (kid) {
        var clear = kid === except ? kid.style.transform : null;
        if (kid === except) kid.style.transform = '';
        first.push(kid.getBoundingClientRect());
        if (kid === except) kid.style.transform = clear;
      });

      mutate();

      var deltas = [];
      kids.forEach(function (kid, i) {
        var was = first[i];
        var now = kid.getBoundingClientRect();
        deltas.push([was.left - now.left, was.top - now.top]);
      });

      kids.forEach(function (kid, i) {
        if (kid === except || !kid.offsetParent) return;
        var dx = deltas[i][0];
        var dy = deltas[i][1];
        if (!dx && !dy) return;
        animate(
          kid,
          [{ transform: 'translate(' + dx + 'px, ' + dy + 'px)' }, { transform: 'none' }],
          spring(320)
        );
      });
      return deltas;
    }

    /* 1 — hero pack-shot stack ---------------------------------------------
       A stack of four sheets. Grab the top one and throw it: it leaves, the next
       takes its place, and a short drag that is not a throw springs back. */
    var SHEETS = [
      { src: 'images/product-laser-80.jpg', name: 'AZHAR COPIER' },
      { src: 'images/product-ream-art.jpg', name: 'AZHAR OFFSET' },
      { src: 'images/product-eco-board.jpg', name: 'AZHAR BOARD' },
      { src: 'images/label-layers.jpg', name: 'AZHAR STICK' }
    ];

    (function heroStack() {
      if (!heroGrid) return;

      var stack = el('div', 'mv-stack');
      stack.tabIndex = 0;
      stack.setAttribute('role', 'group');
      tagCopy(stack, 'stackHint', 'aria');
      noDrag(stack);

      var plates = el('div', 'mv-plates');
      var sheets = SHEETS.map(function (sheet) {
        var node = el('div', 'mv-sheet');
        var img = el('img');
        img.src = sheet.src;
        img.alt = '';
        img.setAttribute('aria-hidden', 'true');
        img.draggable = false;
        img.width = 600;
        img.height = 424;
        img.decoding = 'async';
        img.loading = 'lazy';
        node.appendChild(img);
        node.appendChild(el('span', 'mv-sheet-name', sheet.name));
        plates.appendChild(node);
        return node;
      });

      var stage = el('div', 'mv-stage');
      stage.appendChild(plates);
      stack.appendChild(stage);

      var dots = el('div', 'mv-dots');
      dots.setAttribute('aria-hidden', 'true');
      var pips = SHEETS.map(function () {
        var pip = el('i');
        dots.appendChild(pip);
        return pip;
      });
      stack.appendChild(dots);
      var hint = el('p', 'mv-hint');
      hint.setAttribute('dir', 'auto');
      stack.appendChild(hint);
      tagCopy(hint, 'stackHint');

      heroGrid.classList.add('mv-split');
      heroGrid.appendChild(stack);

      var order = sheets.slice();

      function render() {
        order.forEach(function (node, i) {
          node.style.setProperty('--p', String(i));
          node.style.zIndex = String(order.length - i);
          node.classList.toggle('is-front', i === 0);
          node.classList.toggle('is-tail', i === order.length - 1);
        });
        pips.forEach(function (pip, i) {
          pip.classList.toggle('is-now', order[0] === sheets[i]);
        });
      }

      function frontName() {
        return order[0].querySelector('.mv-sheet-name').textContent;
      }

      function shift(step) {
        if (step > 0) order.push(order.shift());
        else order.unshift(order.pop());
        render();
        announce(say('showing') + ' ' + frontName());
      }

      /* Throwing: the front sheet leaves the frame, the next one takes its place. */
      var animating = false;

      function fling(direction) {
        var node = order[0];
        if (!node || animating) return;
        animating = true;
        node.classList.add('is-flung');
        node.style.transition =
          'transform ' + dur(430) + 'ms ease-out, opacity ' + dur(320) + 'ms ease';
        node.style.transform =
          'translate(' + direction * 132 + '%, -8%) rotate(' + direction * 13 + 'deg) scale(1.04)';
        window.setTimeout(
          function () {
            node.style.transition = 'none';
            node.style.transform = '';
            node.classList.remove('is-flung');
            shift(direction > 0 ? 1 : -1);
            animating = false;
            /* Re-arm the stylesheet transitions a frame after the reset. */
            window.requestAnimationFrame(function () {
              node.style.transition = '';
            });
          },
          dur(440) + 10
        );
      }

      var drag = null;
      var samples = [];
      var threwAt = 0;

      stack.addEventListener('pointerdown', function (event) {
        if (event.button || animating) return;
        drag = {
          id: event.pointerId,
          type: event.pointerType,
          x0: event.clientX,
          y0: event.clientY,
          dx: 0,
          dy: 0,
          live: false,
          wide: stack.getBoundingClientRect().width || 320
        };
        samples = [{ t: event.timeStamp, x: event.clientX }];
        stack.classList.add('is-grabbing');
        try {
          stack.setPointerCapture(event.pointerId);
        } catch (error) {}
      });

      stack.addEventListener('pointermove', function (event) {
        if (!drag || event.pointerId !== drag.id) return;
        drag.dx = event.clientX - drag.x0;
        drag.dy = event.clientY - drag.y0;
        samples.push({ t: event.timeStamp, x: event.clientX });
        if (samples.length > 4) samples.shift();

        /* Touch keeps the vertical scroll for the page: commit to a throw only
           once the gesture is clearly horizontal. */
        if (!drag.live) {
          if (Math.abs(drag.dx) < 8) return;
          if (drag.type === 'touch' && Math.abs(drag.dy) > Math.abs(drag.dx)) return;
          drag.live = true;
          stack.classList.add('is-throwing');
        }
        event.preventDefault();
        var front = order[0];
        front.style.transition = 'none';
        front.style.transform =
          'translate(' + drag.dx + 'px, ' + drag.dy + 'px) rotate(' + drag.dx * 0.035 + 'deg)';
        plates.style.setProperty('--pull', (drag.dx / drag.wide).toFixed(4));
      });

      function endDrag(event) {
        if (!drag || (event && event.pointerId !== drag.id)) return;
        var state = drag;
        drag = null;
        stack.classList.remove('is-grabbing');
        stack.classList.remove('is-throwing');
        plates.style.setProperty('--pull', '0');
        if (!state.live) return;

        threwAt = Date.now();
        var last = samples[samples.length - 1];
        var first = samples[0];
        var speed = (last.x - first.x) / (last.t - first.t || 1);
        var front = order[0];

        if (Math.abs(state.dx) > state.wide * 0.26 || Math.abs(speed) > 0.5) {
          window.requestAnimationFrame(function () {
            fling(state.dx > 0 ? 1 : -1);
          });
          return;
        }

        /* A short drag is a miss: the sheet springs back onto the stack. */
        front.style.transition = 'transform ' + dur(520) + 'ms cubic-bezier(0.34, 1.56, 0.64, 1)';
        front.style.transform = '';
        window.setTimeout(function () {
          front.style.transition = '';
        }, dur(530) + 10);
      }

      ['pointerup', 'pointercancel'].forEach(function (type) {
        stack.addEventListener(type, endDrag);
      });

      /* A tap with no throw flips the stack; a released throw must not fire a
         second flip through the click event. */
      stack.addEventListener('click', function (event) {
        if (event.target.closest('button')) return;
        if (Date.now() - threwAt < 500) return;
        fling(isRtl() ? -1 : 1);
      });

      stack.addEventListener('keydown', function (event) {
        var forward = isRtl() ? 'ArrowLeft' : 'ArrowRight';
        var back = isRtl() ? 'ArrowRight' : 'ArrowLeft';
        if (event.key === forward || event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          fling(1);
        } else if (event.key === back) {
          event.preventDefault();
          order.unshift(order.pop());
          render();
          announce(say('showing') + ' ' + frontName());
        } else if (event.key === 'Home') {
          event.preventDefault();
          order = sheets.slice();
          render();
          announce(say('showing') + ' ' + frontName());
        }
      });

      render();

      /* Idle drift only runs while the hero is on screen. */
      if (!reduceMotion && 'IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          stack.classList.toggle('is-away', !entries[0].isIntersecting);
        }).observe(stack);
      }
    })();

    /* 2 — drag-to-reorder catalogue cards ---------------------------------- */
    var cards = grid ? Array.prototype.slice.call(grid.querySelectorAll('.product-card')) : [];
    var authored = cards.slice();
    var resetButton = null;

    function cardKey(card) {
      var h3 = card.querySelector('h3');
      return h3 ? h3.textContent.trim() : '';
    }

    function visibleCards() {
      return Array.prototype.slice
        .call(grid.children)
        .filter(function (kid) {
          return kid.classList && kid.classList.contains('product-card') && !kid.classList.contains('is-hidden');
        });
    }

    function savedOrder() {
      var raw = recall('card-order');
      if (!raw) return null;
      try {
        return JSON.parse(raw);
      } catch (error) {
        return null;
      }
    }

    function saveOrder() {
      var keys = visibleKeys();
      var isAuthored =
        keys.length === authored.length &&
        keys.every(function (k, i) {
          return k === cardKey(authored[i]);
        });
      if (isAuthored) {
        try {
          localStorage.removeItem('alhusein-card-order');
        } catch (error) {}
      } else {
        store('card-order', JSON.stringify(keys));
      }
      if (resetButton) resetButton.hidden = isAuthored;
    }

    function visibleKeys() {
      return Array.prototype.slice
        .call(grid.children)
        .filter(function (kid) {
          return kid.classList && kid.classList.contains('product-card');
        })
        .map(cardKey);
    }

    function restoreOrder() {
      var keys = savedOrder();
      if (!keys) return;
      var byKey = {};
      authored.forEach(function (card) {
        byKey[cardKey(card)] = card;
      });
      var next = keys.map(function (k) { return byKey[k]; }).filter(Boolean);
      if (next.length !== authored.length) return;
      next.forEach(function (card) {
        grid.appendChild(card);
      });
      cascade();
    }

    /* The reveal cascade is numbered by DOM position, so a reorder re-stamps it. */
    function cascade() {
      Array.prototype.slice.call(grid.children).forEach(function (kid, i) {
        if (!kid.classList || !kid.classList.contains('product-card')) return;
        kid.style.setProperty('--reveal-delay', Math.min(i * 0.07, 0.42) + 's');
      });
    }

    (function reorderCards() {
      if (!grid || cards.length < 2) return;

      restoreOrder();

      cards.forEach(function (card) {
        var grip = el('button', 'mv-grip');
        grip.type = 'button';
        tagCopy(grip, 'grip', 'aria');
        tagCopy(grip, 'gripHint', 'hint');
        grip.appendChild(el('span', 'mv-grip-dots'));
        card.appendChild(grip);
        noDrag(card);

        var track = null;

        /* The move and release listeners sit on the window, not the grip: swapping
           a card in the DOM releases its pointer capture, which would otherwise
           cut the gesture short after a single hop. */

        grip.addEventListener('pointerdown', function (event) {
          if (event.button !== 0 && event.pointerType === 'mouse') return;
          event.preventDefault();
          var rect = card.getBoundingClientRect();
          track = {
            id: event.pointerId,
            x0: event.clientX,
            y0: event.clientY,
            grabX: event.clientX - rect.left,
            grabY: event.clientY - rect.top,
            live: false
          };
          try {
            grip.setPointerCapture(event.pointerId);
          } catch (error) {}
        });

        window.addEventListener('pointermove', function (event) {
          if (!track || event.pointerId !== track.id) return;

          if (!track.live) {
            if (Math.abs(event.clientX - track.x0) + Math.abs(event.clientY - track.y0) < 7) return;
            track.live = true;
            card.classList.remove('is-tilting');
            card.classList.add('is-dragging');
            card.style.transform = '';
            var home = card.getBoundingClientRect();
            track.bx = home.left;
            track.by = home.top;
          }
          event.preventDefault();

          var target = visibleCards().find(function (other) {
            if (other === card) return false;
            var r = other.getBoundingClientRect();
            return (
              event.clientX > r.left &&
              event.clientX < r.right &&
              event.clientY > r.top &&
              event.clientY < r.bottom
            );
          });

          if (target) {
            var kids = Array.prototype.slice.call(grid.children);
            var at = kids.indexOf(target);
            var self = kids.indexOf(card);
            if (at !== self) {
              flip(grid, card, function () {
                if (at < self) grid.insertBefore(card, target);
                else grid.insertBefore(card, target.nextElementSibling);
              });
              /* The slot moved under the card, so re-baseline where it lives. */
              card.style.transform = '';
              var moved = card.getBoundingClientRect();
              track.bx = moved.left;
              track.by = moved.top;
            }
          }

          var dx = event.clientX - track.grabX - track.bx;
          var dy = event.clientY - track.grabY - track.by;
          card.style.transform =
            'translate(' + dx + 'px, ' + dy + 'px) scale(1.025) rotate(' + dx * 0.012 + 'deg)';
        });

        function settle(event) {
          if (!track || (event && event.pointerId !== track.id)) return;
          var wasLive = track.live;
          track = null;
          card.classList.remove('is-dragging');
          if (!wasLive) return;

          card.style.transition = 'transform ' + dur(280) + 'ms cubic-bezier(0.22, 0.9, 0.3, 1)';
          card.style.transform = '';
          window.setTimeout(function () {
            card.style.transition = '';
            card.style.transform = '';
          }, dur(290) + 10);

          cascade();
          saveOrder();
          var at = visibleCards().indexOf(card) + 1;
          announce(
            say('moved') + ' ' + at + ' / ' + visibleCards().length + ' — ' + cardKey(card)
          );
        }

        ['pointerup', 'pointercancel'].forEach(function (type) {
          window.addEventListener(type, settle);
        });

        grip.addEventListener('keydown', function (event) {
          if (!event.altKey) return;
          var forward = isRtl() ? 'ArrowLeft' : 'ArrowRight';
          var back = isRtl() ? 'ArrowRight' : 'ArrowLeft';
          if (event.key !== forward && event.key !== back) return;
          event.preventDefault();

          var row = visibleCards();
          var at = row.indexOf(card);
          var other = row[at + (event.key === forward ? 1 : -1)];
          if (!other) return;

          flip(grid, card, function () {
            if (event.key === forward) grid.insertBefore(card, other.nextElementSibling);
            else grid.insertBefore(card, other);
          });
          cascade();
          saveOrder();
          announce(
            say('moved') +
              ' ' +
              (visibleCards().indexOf(card) + 1) +
              ' / ' +
              row.length +
              ' — ' +
              cardKey(card)
          );
          grip.focus();
        });
      });

      var bar = grid.parentElement.querySelector('.filter-bar');
      if (bar) {
        resetButton = el('button', 'chip mv-reset');
        resetButton.type = 'button';
        resetButton.hidden = true;
        resetButton.appendChild(el('span', null, ''));
        tagCopy(resetButton.querySelector('span'), 'reset');
        resetButton.addEventListener('click', function () {
          flip(grid, null, function () {
            authored.forEach(function (card) {
              grid.appendChild(card);
            });
          });
          cascade();
          saveOrder();
          announce(say('reset'));
        });
        bar.appendChild(resetButton);
        if (!savedOrder()) resetButton.hidden = true;
      }
    })();

    /* 3 — draggable comparison tray --------------------------------------- */
    var tray = null;

    (function compareTray() {
      if (!grid) return;

      var MAX = 4;
      var picked = [];

      var panel = el('aside', 'mv-tray');
      panel.setAttribute('aria-label', say('tray'));
      panel.hidden = true;

      var bar = el('div', 'mv-tray-bar');
      bar.tabIndex = 0;
      tagCopy(bar.querySelector('.mv-tray-title') || bar.appendChild(el('span', 'mv-tray-title')), 'tray');
      tagCopy(bar, 'trayHint', 'hint');

      var toggle = el('button', 'mv-tray-btn');
      toggle.type = 'button';
      tagCopy(toggle, 'collapse');
      var clear = el('button', 'mv-tray-btn mv-tray-clear');
      clear.type = 'button';
      tagCopy(clear, 'clear');
      bar.appendChild(toggle);
      bar.appendChild(clear);

      var list = el('ul', 'mv-tray-list');
      list.id = 'mvTrayList';
      var empty = el('p', 'mv-tray-empty');
      tagCopy(empty, 'trayEmpty');

      panel.appendChild(bar);
      panel.appendChild(empty);
      panel.appendChild(list);
      document.body.appendChild(panel);
      if (recall('tray-min') === '1') panel.classList.add('is-min');
      toggle.setAttribute('aria-controls', list.id);
      toggle.setAttribute('aria-expanded', String(!panel.classList.contains('is-min')));

      var wasVisible = false;

      tray = {
        renderRows: function () {
          list.textContent = '';
          picked.forEach(function (card) {
            var row = el('li', 'mv-tray-row');
            row.appendChild(el('h4', 'mv-tray-name', cardKey(card)));

            /* The spec lines are read out of the card as they stand, so they are
               already in the visitor's language. */
            var specs = el('dl', 'mv-tray-specs');
            Array.prototype.slice
              .call(card.querySelectorAll('.specs > div'))
              .slice(0, 3)
              .forEach(function (pair) {
                var dt = pair.querySelector('dt');
                var dd = pair.querySelector('dd');
                if (!dt || !dd) return;
                specs.appendChild(el('div', null, dt.textContent + ' — ' + dd.textContent));
              });
            row.appendChild(specs);

            var off = el('button', 'mv-tray-x');
            off.type = 'button';
            off.setAttribute('aria-label', say('remove'));
            off.appendChild(el('span', 'mv-tray-x-mark', '×'));
            off.addEventListener('click', function () {
              picked = picked.filter(function (c) {
                return c !== card;
              });
              sync(false);
            });
            row.appendChild(off);
            list.appendChild(row);
          });

          empty.hidden = picked.length > 0;
          var show = picked.length > 0 || isDraggingTray;
          panel.hidden = !show;
          /* Measure only once the panel has size: a bottom spot has to grow
             upwards, and the first reveal has no box to place at all. */
          if (show && (!wasVisible || (panel.dataset.spot || '').charAt(0) === 'b')) place();
          wasVisible = show;
          syncButtons();
        }
      };

      function syncButtons() {
        cards.forEach(function (card) {
          var button = card.querySelector('.mv-cmp');
          if (!button) return;
          var on = picked.indexOf(card) > -1;
          button.classList.toggle('is-on', on);
          button.setAttribute('aria-pressed', String(on));
        });
      }

      function sync(pop) {
        tray.renderRows();
        if (pop && !reduceMotion) {
          panel.classList.remove('is-pop');
          void panel.offsetWidth;
          panel.classList.add('is-pop');
          window.setTimeout(function () {
            panel.classList.remove('is-pop');
          }, 420);
        }
      }

      cards.forEach(function (card) {
        var body = card.querySelector('.card-body');
        if (!body) return;
        var button = el('button', 'mv-cmp');
        button.type = 'button';
        button.setAttribute('aria-pressed', 'false');
        tagCopy(button, 'compare');
        button.addEventListener('click', function () {
          if (picked.indexOf(card) > -1) {
            picked = picked.filter(function (c) {
              return c !== card;
            });
            sync(false);
            return;
          }
          if (picked.length >= MAX) {
            announce(say('trayFull'));
            sync(true);
            return;
          }
          picked.push(card);
          sync(true);
        });
        body.appendChild(button);
      });

      /* Free placement, then a spring into the nearest corner. */
      var SPOTS = ['tl', 'tr', 'bl', 'br'];
      var INSET = 18;
      var isDraggingTray = false;

      function cornerSpot(rect) {
        var midX = rect.left + rect.width / 2;
        var midY = rect.top + rect.height / 2;
        var left = midX < window.innerWidth / 2;
        var top = midY < window.innerHeight / 2;
        return (top ? 't' : 'b') + (left ? 'l' : 'r');
      }

      function spotRect(spot) {
        var box = panel.getBoundingClientRect();
        var left = spot.charAt(1) === 'l' ? INSET : window.innerWidth - box.width - INSET;
        var top = spot.charAt(0) === 't' ? INSET : window.innerHeight - box.height - INSET;
        return { left: Math.max(6, left), top: Math.max(6, top) };
      }

      function place(spot) {
        var key = spot || recall('tray-spot') || 'tr';
        if (SPOTS.indexOf(key) < 0) key = 'tr';
        var at = spotRect(key);
        panel.style.left = Math.round(at.left) + 'px';
        panel.style.top = Math.round(at.top) + 'px';
        panel.style.right = 'auto';
        panel.style.bottom = 'auto';
        panel.dataset.spot = key;
      }

      function snap() {
        var rect = panel.getBoundingClientRect();
        var key = cornerSpot(rect);
        var at = spotRect(key);
        panel.style.transition = 'left ' + dur(340) + 'ms ease, top ' + dur(340) + 'ms ease';
        panel.style.left = Math.round(at.left) + 'px';
        panel.style.top = Math.round(at.top) + 'px';
        panel.dataset.spot = key;
        store('tray-spot', key);
        window.setTimeout(function () {
          panel.style.transition = '';
        }, dur(350) + 10);
      }

      var grip = null;

      bar.addEventListener('pointerdown', function (event) {
        if (event.target.closest('button')) return;
        var rect = panel.getBoundingClientRect();
        grip = {
          id: event.pointerId,
          dx: event.clientX - rect.left,
          dy: event.clientY - rect.top,
          moved: false
        };
        try { bar.setPointerCapture(event.pointerId); } catch (error) {}
      });

      bar.addEventListener('pointermove', function (event) {
        if (!grip || event.pointerId !== grip.id) return;
        var box = panel.getBoundingClientRect();
        var left = Math.max(6, Math.min(event.clientX - grip.dx, window.innerWidth - box.width - 6));
        var top = Math.max(6, Math.min(event.clientY - grip.dy, window.innerHeight - box.height - 6));
        if (!grip.moved && Math.abs(left - parseFloat(panel.style.left || 0)) + Math.abs(top - parseFloat(panel.style.top || 0)) < 3) {
          return;
        }
        grip.moved = true;
        isDraggingTray = true;
        panel.classList.add('is-moving');
        panel.style.transition = 'none';
        panel.style.left = Math.round(left) + 'px';
        panel.style.top = Math.round(top) + 'px';
        event.preventDefault();
      });

      function release(event) {
        if (!grip || (event && event.pointerId !== grip.id)) return;
        grip = null;
        panel.classList.remove('is-moving');
        if (!isDraggingTray) return;
        snap();
        window.setTimeout(function () {
          isDraggingTray = false;
        }, 60);
      }

      ['pointerup', 'pointercancel'].forEach(function (type) {
        bar.addEventListener(type, release);
      });

      bar.addEventListener('keydown', function (event) {
        var step = event.shiftKey ? 64 : 24;
        var moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
        if (moves[event.key]) {
          event.preventDefault();
          var rect = panel.getBoundingClientRect();
          panel.style.left = Math.round(Math.max(6, Math.min(rect.left + moves[event.key][0], window.innerWidth - rect.width - 6))) + 'px';
          panel.style.top = Math.round(
            Math.max(6, Math.min(rect.top + moves[event.key][1], window.innerHeight - rect.height - 6))
          ) + 'px';
          return;
        }
        if (event.key === 'Home') {
          event.preventDefault();
          snap();
          announce(say('trayHint'));
        } else if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          toggleCollapse();
        }
      });

      function toggleCollapse() {
        var min = panel.classList.toggle('is-min');
        store('tray-min', min ? '1' : '0');
        toggle.__copy = [[min ? 'expand' : 'collapse', 'text']];
        paintCopy(toggle);
        toggle.setAttribute('aria-expanded', String(!min));
        if (!panel.hidden && (panel.dataset.spot || '').charAt(0) === 'b') place();
        announce(say('tray') + ' · ' + say(min ? 'collapse' : 'expand'));
      }

      toggle.addEventListener('click', function () {
        toggleCollapse();
      });

      clear.addEventListener('click', function () {
        picked = [];
        sync(false);
        announce(say('clear') + ' — ' + say('tray'));
      });

      window.addEventListener(
        'resize',
        function () {
          if (!panel.hidden) place();
        },
        { passive: true }
      );

      var savedSpot = recall('tray-spot');
      panel.dataset.spot = SPOTS.indexOf(savedSpot) > -1 ? savedSpot : 'tr';
    })();

    /* 4 — parallax sheets in the hero and history bands -------------------- */
    (function parallax() {
      if (reduceMotion) return;

      var hosts = [];
      var DEPTH = [0.3, 0.6, 1, 1.6];

      [['.hero', 'hero'], ['.history-paper', 'dark']].forEach(function (pair) {
        var host = document.querySelector(pair[0]);
        if (!host) return;
        var box = el('div', 'mv-plx mv-plx--' + pair[1]);
        box.setAttribute('aria-hidden', 'true');
        for (var i = 0; i < DEPTH.length; i++) {
          var sheet = el('span', 'mv-plx-s');
          sheet.style.setProperty('--d', String(DEPTH[i]));
          box.appendChild(sheet);
        }
        host.appendChild(box);
        hosts.push({ host: host, box: box });
      });

      if (!hosts.length) return;

      var target = { x: 0, y: 0, gx: 0, gy: 0 };
      var current = { x: 0, y: 0, gx: 0, gy: 0 };
      var raf = null;
      var scrolledAt = 0;
      var KEYS = ['x', 'y', 'gx', 'gy'];

      function sheetDrift(host) {
        var rect = host.getBoundingClientRect();
        var vh = window.innerHeight || 1;
        return Math.max(-1.2, Math.min(1.2, (rect.top + rect.height / 2 - vh / 2) / vh));
      }

      function write() {
        var settled = 0;
        KEYS.forEach(function (k) {
          var delta = target[k] - current[k];
          if (Math.abs(delta) < 0.0006) {
            current[k] = target[k];
            settled += 1;
          } else {
            current[k] += delta * 0.12;
          }
        });

        var recent = Date.now() - scrolledAt < 260;
        hosts.forEach(function (h) {
          h.box.style.setProperty('--px', current.x.toFixed(4));
          h.box.style.setProperty('--py', current.y.toFixed(4));
          h.box.style.setProperty('--gx', current.gx.toFixed(4));
          h.box.style.setProperty('--gy', current.gy.toFixed(4));
          h.box.style.setProperty('--sy', sheetDrift(h.host).toFixed(4));
        });
        return settled === KEYS.length && !recent;
      }

      function tick() {
        raf = null;
        if (write()) return;
        raf = window.requestAnimationFrame(tick);
      }

      function wake() {
        if (raf === null) raf = window.requestAnimationFrame(tick);
      }

      if (finePointer) {
        hosts.forEach(function (h) {
          h.host.addEventListener('pointermove', function (event) {
            var rect = h.host.getBoundingClientRect();
            target.x = (event.clientX - rect.left) / (rect.width || 1) - 0.5;
            target.y = (event.clientY - rect.top) / (rect.height || 1) - 0.5;
            wake();
          });
          h.host.addEventListener('pointerleave', function () {
            target.x = 0;
            target.y = 0;
            wake();
          });
        });
      }

      window.addEventListener(
        'deviceorientation',
        function (event) {
          if (finePointer || event.gamma == null) return;
          target.gx = Math.max(-1, Math.min(1, (event.gamma || 0) / 26));
          target.gy = Math.max(-1, Math.min(1, ((event.beta || 0) - 40) / 34));
          wake();
        },
        { passive: true }
      );

      window.addEventListener(
        'scroll',
        function () {
          scrolledAt = Date.now();
          wake();
        },
        { passive: true }
      );

      write();
    })();
  })();

  /* Language desk. The section only exists in a WITH_TRANSLATE=1 build, so this
     block is inert everywhere else and no request is ever made without a Function. */
  (function () {
    var desk = document.getElementById('language-desk');
    if (!desk) return;
    var ENDPOINT = SITE_BASE + '/functions/v1/app/api/translate';
    var input = document.getElementById('ldInput');
    var output = document.getElementById('ldOutput');
    var langField = document.getElementById('ldLang');
    var send = document.getElementById('ldSend');
    var swap = document.getElementById('ldSwap');
    var statusLine = document.getElementById('ldStatus');
    var inLabel = document.getElementById('ldInLabel');
    var outLabel = document.getElementById('ldOutLabel');
    var COPY = {
      en: {
        kicker: 'Language desk',
        title: 'Write to us in your own language.',
        lede: 'Paste your inquiry and it arrives in English at the factory; the answer comes back in yours.',
        yours: 'Your message',
        english: 'English',
        answerIn: 'Answer in',
        translate: 'Translate',
        useEnglish: 'Use English input',
        useYours: 'Use your language input',
        working: 'Translating…',
        failed: 'That did not go through. Check the text and try again.',
        empty: 'Type a message first.',
        copied: 'Translation ready. Copy it into WhatsApp or email.'
      },
      ar: {
        kicker: 'مكتب اللغات',
        title: 'اكتب لنا بلغتك أنت.',
        lede: 'ألصق استفسارك فيصل بالإنجليزية إلى المصنع، ويعود الرد بلغتك.',
        yours: 'رسالتك',
        english: 'الإنجليزية',
        answerIn: 'الرد باللغة',
        translate: 'ترجمة',
        useEnglish: 'الإدخال بالإنجليزية',
        useYours: 'الإدخال بلغتك',
        working: 'جارٍ الترجمة…',
        failed: 'لم تتم الترجمة. راجع النص وحاول مجددًا.',
        empty: 'اكتب رسالة أولًا.',
        copied: 'الترجمة جاهزة. انسخها إلى واتساب أو البريد.'
      }
    };
    var toEnglish = true;
    var busy = false;

    function copy() {
      return COPY[/^ar\b/.test(document.documentElement.lang || '') ? 'ar' : 'en'];
    }
    function paintChrome() {
      var t = copy();
      document.getElementById('ldKicker').textContent = t.kicker;
      document.getElementById('ldTitle').textContent = t.title;
      document.getElementById('ldLede').textContent = t.lede;
      inLabel.textContent = toEnglish ? t.yours : t.english;
      outLabel.textContent = toEnglish ? t.english : langField.value.trim() || t.yours;
      document.getElementById('ldToLabel').textContent = t.answerIn;
      send.textContent = t.translate;
      swap.textContent = toEnglish ? t.useEnglish : t.useYours;
      langField.closest('.field').hidden = toEnglish;
    }
    function say(text) {
      statusLine.textContent = text || '';
    }

    new MutationObserver(paintChrome).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['lang']
    });
    paintChrome();

    langField.addEventListener('input', paintChrome);

    swap.addEventListener('click', function () {
      toEnglish = !toEnglish;
      output.value = '';
      paintChrome();
    });

    send.addEventListener('click', function () {
      if (busy) return;
      var text = input.value.trim();
      if (!text) { say(copy().empty); return; }
      var target = toEnglish ? 'English' : langField.value.trim();
      if (!target) { say(copy().empty); return; }
      busy = true;
      send.disabled = true;
      say(copy().working);
      fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: text, to: target })
      })
        .then(function (response) {
          if (!response.ok) throw new Error('translate_' + response.status);
          return response.json();
        })
        .then(function (data) {
          output.value = typeof data.translated === 'string' ? data.translated : '';
          say(copy().copied);
        })
        .catch(function () {
          output.value = '';
          say(copy().failed);
        })
        .finally(function () {
          busy = false;
          send.disabled = false;
        });
    });
  })();

})();
