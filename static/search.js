// The result list over Pagefind's API. Loaded on the first input; nothing is fetched before.
(function () {
  "use strict";
  var input = document.getElementById("q");
  var list = document.getElementById("search-results");
  var status = document.getElementById("search-status");
  if (!input || !list) return;

  var pagefind = null;
  var loading = null;

  function load() {
    if (!loading) {
      var url = input.getAttribute("data-pagefind");
      loading = import(url).then(function (pf) {
        pagefind = pf;
        return pf;
      });
    }
    return loading;
  }

  function clear() {
    list.hidden = true;
    while (list.firstChild) list.removeChild(list.firstChild);
    status.textContent = "";
  }

  // Keeps <mark> and nothing else of an excerpt; everything else becomes text.
  function excerptInto(el, html) {
    var doc = new DOMParser().parseFromString("<body>" + html + "</body>", "text/html");
    (function walk(node, into) {
      Array.prototype.forEach.call(node.childNodes, function (n) {
        if (n.nodeType === 3) {
          into.appendChild(document.createTextNode(n.textContent));
        } else if (n.nodeType === 1) {
          if (n.tagName === "MARK") {
            var m = document.createElement("mark");
            m.textContent = n.textContent;
            into.appendChild(m);
          } else {
            walk(n, into);
          }
        }
      });
    })(doc.body, el);
  }

  function link(href, cls, title, excerpt) {
    var li = document.createElement("li");
    var a = document.createElement("a");
    a.href = href;
    if (cls) a.className = cls;
    var t = document.createElement("span");
    t.className = "r-title";
    t.textContent = title;
    a.appendChild(t);
    if (excerpt) {
      var e = document.createElement("span");
      e.className = "r-excerpt";
      excerptInto(e, excerpt);
      a.appendChild(e);
    }
    li.appendChild(a);
    return li;
  }

  function render(items) {
    while (list.firstChild) list.removeChild(list.firstChild);
    if (!items.length) {
      var none = document.createElement("li");
      none.className = "r-none";
      none.textContent = "No results";
      list.appendChild(none);
      status.textContent = "No results";
    } else {
      items.forEach(function (d) {
        var title = (d.meta && d.meta.title) || d.url;
        list.appendChild(link(d.url, "", title, d.excerpt));
        var sub = (d.sub_results || []).filter(function (s) { return s.url && s.url.indexOf("#") > -1; })[0];
        if (sub) list.appendChild(link(sub.url, "r-sub", sub.title, sub.excerpt));
      });
      status.textContent = items.length + (items.length === 1 ? " result" : " results");
    }
    list.hidden = false;
  }

  input.form.addEventListener("submit", function (e) { e.preventDefault(); });

  var seq = 0;
  input.addEventListener("input", function () {
    var q = input.value.trim();
    var my = ++seq;
    if (!q) { clear(); return; }
    load().then(function (pf) {
      return pf.debouncedSearch(q);
    }).then(function (res) {
      if (res === null || my !== seq) return;
      return Promise.all(res.results.slice(0, 8).map(function (r) { return r.data(); })).then(function (items) {
        if (my === seq) render(items);
      });
    }).catch(function () {
      status.textContent = "Search is not available.";
    });
  });

  function links() { return Array.prototype.slice.call(list.querySelectorAll("a")); }

  input.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown") {
      var l = links();
      if (l.length) { e.preventDefault(); l[0].focus(); }
    } else if (e.key === "Enter") {
      var f = links()[0];
      if (f) { e.preventDefault(); location.href = f.href; }
    } else if (e.key === "Escape") {
      input.value = "";
      seq++;
      clear();
    }
  });

  list.addEventListener("keydown", function (e) {
    var l = links();
    var i = l.indexOf(document.activeElement);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (i < l.length - 1) l[i + 1].focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (i > 0) l[i - 1].focus(); else input.focus();
    } else if (e.key === "Escape") {
      input.value = "";
      seq++;
      clear();
      input.focus();
    }
  });

  document.addEventListener("click", function (e) {
    if (!list.hidden && !input.form.contains(e.target)) list.hidden = true;
  });
  input.addEventListener("focus", function () {
    if (list.firstChild) list.hidden = false;
  });
})();
