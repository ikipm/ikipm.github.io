/* Command palette: Ctrl/⌘ K. Navigation, posts, language, theme and a few actions.
   Combobox + listbox pattern; everything works from the keyboard. */
(function () {
  "use strict";
  var dlg = document.querySelector("[data-palette]");
  var dataEl = document.getElementById("palette-data");
  if (!dlg || !dataEl || typeof dlg.showModal !== "function") {
    document.querySelectorAll("[data-palette-open]").forEach(function (b) { b.hidden = true; });
    return;
  }
  var data = JSON.parse(dataEl.textContent);
  var input = dlg.querySelector("[data-palette-input]");
  var list = dlg.querySelector("[data-palette-list]");
  var empty = dlg.querySelector("[data-palette-empty]");
  var base = document.documentElement.dataset.base || "/";
  var isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  var items = [], sel = 0, posts = null, opener = null;

  document.querySelectorAll("[data-mod-key]").forEach(function (k) { k.textContent = isMac ? "⌘" : "Ctrl"; });

  /* The flag is stored encoded so a plain-text search of the source doesn't give it away. */
  var FLAG = atob("aWtpcG17cjM0ZF90aDNfYnl0M3N9");

  function norm(s) { return (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }

  function loadPosts() {
    if (posts) return Promise.resolve(posts);
    return fetch(base + "search.json").then(function (r) { return r.json(); }).then(function (all) {
      posts = all.filter(function (p) { return p.lang === data.lang; }).map(function (p) {
        return { group: "posts", label: p.title, href: p.url, hint: p.date, hay: norm(p.title + " " + p.text.slice(0, 600)) };
      });
      return posts;
    }).catch(function () { posts = []; return posts; });
  }

  function build(q) {
    var nq = norm(q.trim());
    var out = [];
    if (/^sudo\b/.test(nq)) {
      out.push({ group: "actions", label: data.secret + " " + FLAG, action: "flag", secret: true });
    }
    var words = nq.split(/\s+/).filter(Boolean);
    function match(it) { var h = it.hay || norm(it.label); return words.every(function (w) { return h.indexOf(w) !== -1; }); }
    var cmds = data.commands.filter(match);
    var ps = (posts || []).filter(function (p) { return !words.length ? true : match(p); }).slice(0, words.length ? 8 : 4);
    ["go", "posts", "actions"].forEach(function (g) {
      var pool = g === "posts" ? ps : cmds.filter(function (c) { return c.group === g; });
      pool.forEach(function (c) { out.push(c); });
    });
    return out;
  }

  function render() {
    items = build(input.value);
    list.innerHTML = "";
    var lastGroup = null;
    items.forEach(function (it, i) {
      if (it.group !== lastGroup && !it.secret) {
        var h = document.createElement("li");
        h.className = "palette__group";
        h.setAttribute("role", "presentation");
        h.textContent = data.groups[it.group];
        list.appendChild(h);
        lastGroup = it.group;
      }
      var li = document.createElement("li");
      li.className = "palette__item" + (it.secret ? " palette__item--secret" : "");
      li.id = "palette-opt-" + i;
      li.setAttribute("role", "option");
      var span = document.createElement("span");
      span.textContent = it.label;
      li.appendChild(span);
      if (it.hint) { var s = document.createElement("small"); s.textContent = it.hint; li.appendChild(s); }
      li.addEventListener("mousemove", function () { if (sel !== i) select(i); });
      li.addEventListener("click", function () { run(it); });
      list.appendChild(li);
    });
    empty.hidden = items.length > 0;
    select(Math.min(sel, Math.max(0, items.length - 1)));
  }

  function select(i) {
    sel = i;
    list.querySelectorAll("[role=option]").forEach(function (el) { el.setAttribute("aria-selected", "false"); });
    var el = document.getElementById("palette-opt-" + i);
    if (el) {
      el.setAttribute("aria-selected", "true");
      input.setAttribute("aria-activedescendant", el.id);
      el.scrollIntoView({ block: "nearest" });
    } else {
      input.removeAttribute("aria-activedescendant");
    }
  }

  function run(it) {
    if (!it) return;
    if (it.action === "copy") {
      window.copyText(it.value).then(function () { window.showToast(it.done); });
      close();
    } else if (it.action === "theme") {
      window.toggleTheme();
      close();
    } else if (it.action === "flag") {
      window.copyText(FLAG).then(function () { window.showToast(FLAG); });
    } else if (it.href) {
      if (it.setLang) { try { localStorage.setItem("lang", it.setLang); } catch (e) {} }
      close();
      if (it.external) window.open(it.href, "_blank", "noopener");
      else location.href = it.href;
    }
  }

  function open() {
    if (dlg.open) return;
    opener = document.activeElement;
    input.value = "";
    sel = 0;
    render();
    dlg.showModal();
    input.focus();
    loadPosts().then(function () { if (dlg.open) render(); });
  }
  function close() {
    if (!dlg.open) return;
    dlg.close();
  }
  dlg.addEventListener("close", function () { if (opener && opener.focus) opener.focus(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) close(); });

  input.addEventListener("input", function () { sel = 0; render(); });
  input.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown") { e.preventDefault(); select(Math.min(items.length - 1, sel + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); select(Math.max(0, sel - 1)); }
    else if (e.key === "Home" && e.ctrlKey) { e.preventDefault(); select(0); }
    else if (e.key === "End" && e.ctrlKey) { e.preventDefault(); select(items.length - 1); }
    else if (e.key === "Enter") { e.preventDefault(); run(items[sel]); }
  });

  document.addEventListener("keydown", function (e) {
    if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === "k") {
      e.preventDefault();
      dlg.open ? close() : open();
    }
  });
  document.querySelectorAll("[data-palette-open]").forEach(function (b) { b.addEventListener("click", open); });
})();
