// Behaviour of the site theme. No dependency. Every feature runs only when its element is there,
// and every page reads without this file.
(function () {
  "use strict";
  var root = document.documentElement;
  var article = document.querySelector("article");

  function each(list, fn) { Array.prototype.forEach.call(list, fn); }

  // ---- Colour scheme: auto, light, dark ---------------------------------
  var toggle = document.getElementById("theme-toggle");
  if (toggle) {
    var order = ["auto", "light", "dark"];
    var nameEl = document.getElementById("theme-name");
    var current = function () { return root.getAttribute("data-theme") || "auto"; };
    var show = function () { if (nameEl) nameEl.textContent = current(); };
    show();
    toggle.addEventListener("click", function () {
      var next = order[(order.indexOf(current()) + 1) % order.length];
      if (next === "auto") root.removeAttribute("data-theme"); else root.setAttribute("data-theme", next);
      try {
        if (next === "auto") localStorage.removeItem("os-theme"); else localStorage.setItem("os-theme", next);
      } catch (e) {}
      show();
    });
  }

  // ---- Menu button of the narrow layout ---------------------------------
  var menu = document.querySelector(".menu-toggle");
  var side = document.getElementById("sidebar");
  if (menu && side) {
    menu.addEventListener("click", function () {
      var open = side.classList.toggle("open");
      menu.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  // ---- Text of the nearest heading above an element ---------------------
  function headingBefore(el) {
    var found = null;
    each(document.querySelectorAll("article h1, article h2, article h3, article h4"), function (h) {
      if (h.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) found = h;
    });
    if (!found) return "";
    var c = found.cloneNode(true);
    each(c.querySelectorAll(".anchor"), function (a) { a.remove(); });
    return c.textContent.trim();
  }

  // ---- Code blocks: language label and a Copy button --------------------
  each(document.querySelectorAll("article pre"), function (pre) {
    var code = pre.querySelector("code");
    var lang = (code && code.getAttribute("data-lang")) || pre.getAttribute("data-lang") || "";
    if (lang === "shellscript") lang = "shell";
    if (lang === "plain") lang = "";
    var wrap = document.createElement("div");
    wrap.className = "code";
    var bar = document.createElement("div");
    bar.className = "code-bar";
    var label = document.createElement("span");
    label.textContent = lang;
    var button = document.createElement("button");
    button.type = "button";
    button.className = "btn copy";
    button.textContent = "Copy";
    button.setAttribute("aria-live", "polite");
    bar.appendChild(label);
    bar.appendChild(button);
    pre.parentNode.insertBefore(wrap, pre);
    wrap.appendChild(bar);
    wrap.appendChild(pre);
    button.addEventListener("click", function () {
      var text = (code || pre).textContent;
      var done = function () {
        button.textContent = "Copied";
        setTimeout(function () { button.textContent = "Copy"; }, 1600);
      };
      try {
        navigator.clipboard.writeText(text).then(done, done);
      } catch (e) { done(); }
    });
  });

  // ---- Wide tables: a box of their own that scrolls ----------------------
  each(document.querySelectorAll("article table"), function (table) {
    if (table.parentNode.classList.contains("table-wrap")) return;
    var box = document.createElement("div");
    box.className = "table-wrap";
    table.parentNode.insertBefore(box, table);
    box.appendChild(table);
  });

  // ---- A box that scrolls can be reached by keyboard and has a name ------
  function markScrollable() {
    each(document.querySelectorAll("article pre, article .table-wrap"), function (box) {
      var wide = box.scrollWidth > box.clientWidth + 1;
      if (wide) {
        var h = headingBefore(box);
        var kind = box.tagName === "PRE" ? "Code" : "Table";
        box.setAttribute("tabindex", "0");
        box.setAttribute("role", "region");
        box.setAttribute("aria-label", h ? kind + " in " + h : kind);
      } else {
        box.removeAttribute("tabindex");
        box.removeAttribute("role");
        box.removeAttribute("aria-label");
      }
    });
  }
  markScrollable();
  var resizeTimer;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(markScrollable, 120);
  });

  // ---- On this page: mark the heading in view ---------------------------
  var links = Array.prototype.slice.call(document.querySelectorAll(".toc a"));
  if (links.length && "IntersectionObserver" in window) {
    var mark = function (id) {
      links.forEach(function (a) {
        if (a.getAttribute("href") === "#" + id) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      });
    };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) mark(en.target.id); });
    }, { rootMargin: "0px 0px -70% 0px" });
    each(document.querySelectorAll("article h2[id], article h3[id]"), function (h) { io.observe(h); });
  }

  // ---- "/" focuses the search field --------------------------------------
  document.addEventListener("keydown", function (e) {
    var q = document.getElementById("q");
    var t = e.target.tagName;
    if (q && e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && t !== "INPUT" && t !== "TEXTAREA" && t !== "SELECT" && !e.target.isContentEditable) {
      e.preventDefault();
      q.focus();
    }
  });

  // ---- Tabs: the WAI-ARIA pattern ----------------------------------------
  each(document.querySelectorAll(".tabs"), function (tabs, n) {
    var panels = Array.prototype.slice.call(tabs.querySelectorAll(":scope > .tab-panel"));
    if (panels.length < 2) return;
    var list = document.createElement("div");
    list.className = "tablist";
    list.setAttribute("role", "tablist");
    var buttons = panels.map(function (panel, i) {
      var b = document.createElement("button");
      var id = "tab-" + n + "-" + i;
      b.type = "button";
      b.className = "tab";
      b.id = id;
      b.setAttribute("role", "tab");
      b.setAttribute("aria-controls", id + "-panel");
      b.textContent = panel.querySelector("h3").textContent;
      panel.id = id + "-panel";
      panel.setAttribute("role", "tabpanel");
      panel.setAttribute("aria-labelledby", id);
      list.appendChild(b);
      return b;
    });
    function select(i, focus) {
      buttons.forEach(function (b, j) {
        b.setAttribute("aria-selected", j === i ? "true" : "false");
        b.tabIndex = j === i ? 0 : -1;
        panels[j].hidden = j !== i;
      });
      if (focus) buttons[i].focus();
      markScrollable();
    }
    buttons.forEach(function (b, i) {
      b.addEventListener("click", function () { select(i, false); });
      b.addEventListener("keydown", function (e) {
        var to = null;
        if (e.key === "ArrowRight") to = (i + 1) % buttons.length;
        else if (e.key === "ArrowLeft") to = (i + buttons.length - 1) % buttons.length;
        else if (e.key === "Home") to = 0;
        else if (e.key === "End") to = buttons.length - 1;
        if (to !== null) { e.preventDefault(); select(to, true); }
      });
    });
    tabs.insertBefore(list, tabs.firstChild);
    tabs.classList.add("enhanced");
    select(0, false);
  });
})();
