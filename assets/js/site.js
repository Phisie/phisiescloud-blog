(function () {
  'use strict';
  var root = document.documentElement;

  // Light / dark switch
  var btn = document.querySelector('.theme');
  if (btn) {
    btn.hidden = false;
    btn.addEventListener('click', function () {
      var dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
      root.dataset.theme = dark ? 'light' : 'dark';
      try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
    });
  }

  // Copy buttons
  if (navigator.clipboard) document.querySelectorAll('.highlight').forEach(function (box) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'copy'; b.textContent = 'Copy';
    b.addEventListener('click', function () {
      navigator.clipboard.writeText(box.querySelector('code').textContent.replace(/\n$/, '')).then(function () {
        b.textContent = 'Copied'; b.classList.add('done');
        setTimeout(function () { b.textContent = 'Copy'; b.classList.remove('done'); }, 1600);
      });
    });
    box.appendChild(b);
  });

  // Enlarge screenshots
  var links = document.querySelectorAll('a.zoom');
  if (links.length && window.HTMLDialogElement) {
    var d = document.createElement('dialog'), im = document.createElement('img');
    d.className = 'light'; d.setAttribute('aria-label', 'Enlarged image'); d.appendChild(im); document.body.appendChild(d);
    d.addEventListener('click', function () { d.close(); });
    links.forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault(); im.src = a.href; im.alt = a.querySelector('img').alt; d.showModal();
      });
    });
  }

  // Table of contents starts closed on small screens
  var toc = document.querySelector('details.toc');
  if (toc && !matchMedia('(min-width: 68rem)').matches) toc.open = false;

  // Search
  var form = document.querySelector('form.search');
  if (!form) return;
  var input = form.q, list = document.getElementById('results'), status = document.getElementById('status'), data;
  function mark(el, text, words) {
    var re = new RegExp('(' + words.map(function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')', 'ig');
    text.split(re).forEach(function (part, i) {
      if (i % 2) { var m = document.createElement('mark'); m.textContent = part; el.appendChild(m); }
      else el.appendChild(document.createTextNode(part));
    });
  }
  function run() {
    var q = input.value.trim().toLowerCase(), words = q.split(/\s+/).filter(Boolean);
    list.textContent = ''; status.textContent = '';
    if (!words.length || !data) return;
    var hits = data.map(function (p) {
      var t = p.t.toLowerCase(), g = p.g.join(' ').toLowerCase(), c = p.c.toLowerCase(), s = 0;
      for (var i = 0; i < words.length; i++) {
        var w = words[i], x = (t.includes(w) ? 10 : 0) + (g.includes(w) ? 5 : 0) + (c.includes(w) ? 1 : 0);
        if (!x) return null; s += x;
      }
      return { p: p, s: s, at: c.indexOf(words[0]) };
    }).filter(Boolean).sort(function (a, b) { return b.s - a.s; });
    status.textContent = hits.length ? hits.length + (hits.length === 1 ? ' post' : ' posts') : 'No posts match. Try fewer or shorter words.';
    hits.forEach(function (h) {
      var li = document.createElement('li'), a = document.createElement('a'), p = document.createElement('p');
      a.href = h.p.u; a.textContent = h.p.t;
      var from = Math.max(0, h.at - 70);
      mark(p, (from ? '… ' : '') + h.p.c.slice(from, from + 200) + ' …', words);
      li.append(a, p); list.appendChild(li);
    });
  }
  fetch(form.dataset.index).then(function (r) { return r.json(); }).then(function (j) { data = j; run(); })
    .catch(function () { status.textContent = 'The search index could not be loaded. Reload the page to try again.'; });
  input.value = new URLSearchParams(location.search).get('q') || '';
  input.addEventListener('input', function () {
    history.replaceState(null, '', input.value ? '?q=' + encodeURIComponent(input.value) : location.pathname); run();
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); run(); });
  input.focus();
})();
