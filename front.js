(function () {
  'use strict';
  var d = document, root = d.documentElement, data = window.pvoltData || {}, opener = null;
  var q = function (s, c) { return (c || d).querySelector(s); };

  function toggleTheme() {
    var now = root.getAttribute('data-theme');
    var dark = now === 'dark' || (now === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    var next = dark ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('pvolt-theme', next); } catch (e) {}
  }

  function open(id, btn) {
    var el = d.getElementById(id);
    if (!el) { return; }
    var isDialog = el.tagName === 'DIALOG';
    opener = btn;
    if (isDialog) {
      if (el.showModal) { el.showModal(); } else { el.setAttribute('open', ''); }
    } else {
      el.hidden = false;
      d.body.style.overflow = 'hidden';
    }
    btn.setAttribute('aria-expanded', 'true');
    var target = q(isDialog ? 'input' : '[data-pv-close]', el);
    if (target) { target.focus(); }
  }

  function close() {
    var drawer = q('#pv-drawer'), dialog = q('#pv-search');
    if (dialog && dialog.open) { dialog.close(); }
    if (drawer) { drawer.hidden = true; }
    d.body.style.overflow = '';
    if (opener) {
      opener.setAttribute('aria-expanded', 'false');
      opener.focus();
      opener = null;
    }
  }

  function loadMore(btn) {
    if (btn.getAttribute('aria-busy') === 'true') { return; }
    btn.setAttribute('aria-busy', 'true');
    fetch(btn.href, { credentials: 'same-origin' })
      .then(function (r) { return r.text(); })
      .then(function (html) {
        var page = new DOMParser().parseFromString(html, 'text/html');
        var list = q('.pv-content > .pv-posts');
        page.querySelectorAll('.pv-content > .pv-posts > .pv-card-post').forEach(function (card) {
          list.appendChild(d.adoptNode(card));
        });
        var next = q('.pv-loadmore', page);
        if (next) {
          btn.href = next.getAttribute('href');
          btn.setAttribute('aria-busy', 'false');
        } else {
          btn.parentNode.remove();
        }
      })
      .catch(function () { window.location.href = btn.href; });
  }

  d.addEventListener('click', function (e) {
    var t = e.target.closest('button, a, dialog, .pv-drawer');
    if (!t) { return; }
    if (t.classList.contains('pv-theme-toggle')) {
      toggleTheme();
    } else if (t.hasAttribute('data-pv-open')) {
      open(t.getAttribute('data-pv-open'), t);
    } else if (t.hasAttribute('data-pv-close') || ((t.tagName === 'DIALOG' || t.classList.contains('pv-drawer')) && e.target === t)) {
      close();
    } else if (t.hasAttribute('data-pv-copy')) {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(t.getAttribute('data-pv-copy')).then(function () {
          t.title = data.copied;
          t.classList.add('is-copied');
        });
      }
    } else if (t.classList.contains('pv-loadmore')) {
      e.preventDefault();
      loadMore(t);
    } else if (t.classList.contains('pv-top')) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (t.tagName === 'A' && t.closest('#pv-drawer')) {
      close();
    }
  });

  d.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && opener) { close(); }
  });

  var input = q('[data-pv-live]'), list = q('.pv-results'), timer;
  if (input && list && data.rest) {
    input.addEventListener('input', function () {
      clearTimeout(timer);
      var term = input.value.trim();
      if (term.length < 2) { list.textContent = ''; return; }
      timer = setTimeout(function () {
        var url = new URL(data.rest, window.location.href);
        url.searchParams.set('search', term);
        url.searchParams.set('per_page', '6');
        fetch(url)
          .then(function (r) { return r.json(); })
          .then(function (items) {
            if (input.value.trim() !== term) { return; }
            list.textContent = '';
            if (!items.length) {
              var empty = d.createElement('li');
              empty.textContent = data.noResults;
              list.appendChild(empty);
              return;
            }
            items.forEach(function (item) {
              var li = d.createElement('li'), a = d.createElement('a'), decoder = d.createElement('textarea');
              decoder.innerHTML = item.title;
              a.textContent = decoder.value;
              a.href = item.url;
              li.appendChild(a);
              list.appendChild(li);
            });
          })
          .catch(function () {});
      }, 250);
    });
  }

  var header = q('.pv-header'), topBtn = q('.pv-top'), bar = q('.pv-progress'), entry = q('.entry-content');
  function onScroll() {
    var y = window.scrollY;
    if (header) { header.classList.toggle('is-scrolled', y > 10); }
    if (topBtn) { topBtn.hidden = y < 600; }
    if (bar && entry) {
      var rect = entry.getBoundingClientRect(), total = rect.height - window.innerHeight;
      var done = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : (rect.bottom <= window.innerHeight ? 1 : 0);
      bar.style.transform = 'scaleX(' + done + ')';
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var more = q('.pv-loadmore[data-mode="infinite"]');
  if (more && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting && more.isConnected) { loadMore(more); }
    }, { rootMargin: '300px' }).observe(more);
  }
})();
