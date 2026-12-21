/* Blog index: live search and topic filter, kept in the URL (?q=…&topic=…). */
(function () {
  "use strict";
  var tools = document.querySelector("[data-blog-tools]");
  var list = document.querySelector("[data-post-list]");
  if (!tools || !list) return;
  tools.hidden = false;

  var t = window.I18N || {};
  var input = tools.querySelector("#post-search");
  var chips = Array.prototype.slice.call(tools.querySelectorAll("[data-tag]"));
  var count = tools.querySelector("[data-count]");
  var empty = document.querySelector("[data-empty]");
  var years = Array.prototype.slice.call(list.querySelectorAll(".year"));
  var items = Array.prototype.slice.call(list.querySelectorAll(".post-row"));
  var state = { q: "", topic: "" };

  function norm(s) {
    return (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  }
  items.forEach(function (li) {
    li._hay = norm(li.dataset.search + " " + li.textContent);
    li._tags = (li.dataset.tags || "").split(" ");
  });

  function apply(push) {
    var words = norm(state.q).split(/\s+/).filter(Boolean);
    var shown = 0;
    items.forEach(function (li) {
      var okTopic = !state.topic || li._tags.indexOf(state.topic) !== -1;
      var okText = words.every(function (w) { return li._hay.indexOf(w) !== -1; });
      li.hidden = !(okTopic && okText);
      if (!li.hidden) shown++;
    });
    years.forEach(function (y) { y.hidden = !y.querySelector(".post-row:not([hidden])"); });
    chips.forEach(function (c) { c.setAttribute("aria-pressed", String(c.dataset.tag === state.topic)); });
    if (typeof syncMenuLabel === "function") syncMenuLabel();
    var filtered = state.q || state.topic;
    count.textContent = shown === 1 ? t.results_one : (t.results_many || "{n}").replace("{n}", shown);
    empty.hidden = shown !== 0;

    var params = new URLSearchParams();
    if (state.q) params.set("q", state.q);
    if (state.topic) params.set("topic", state.topic);
    var url = location.pathname + (params.toString() ? "?" + params : "");
    history[push ? "pushState" : "replaceState"](state, "", url);
  }

  // Topic menu: a toggle that shows the current topic and folds out the full list
  var menu = tools.querySelector("[data-topic-menu]");
  var toggle = tools.querySelector("[data-topic-toggle]");
  var panel = tools.querySelector("[data-topics]");
  var current = tools.querySelector("[data-topic-current]");
  function setMenu(open) {
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    if (open) { var sel = panel.querySelector("[aria-pressed='true']") || panel.querySelector("button"); sel.focus(); }
  }
  toggle.addEventListener("click", function () { setMenu(panel.hidden); });
  document.addEventListener("click", function (e) { if (!panel.hidden && !menu.contains(e.target)) setMenu(false); });
  menu.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !panel.hidden) { setMenu(false); toggle.focus(); }
    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !panel.hidden) {
      var opts = Array.prototype.slice.call(panel.querySelectorAll("button"));
      var i = opts.indexOf(document.activeElement);
      e.preventDefault();
      opts[(i + (e.key === "ArrowDown" ? 1 : opts.length - 1)) % opts.length].focus();
    }
  });
  function syncMenuLabel() {
    var on = panel.querySelector("[aria-pressed='true']");
    if (on) current.textContent = on.firstChild.textContent.trim();
    menu.classList.toggle("is-filtered", !!state.topic);
  }

  function readUrl() {
    var p = new URLSearchParams(location.search);
    state.q = p.get("q") || "";
    state.topic = p.get("topic") || "";
    if (!chips.some(function (c) { return c.dataset.tag === state.topic; })) state.topic = "";
    input.value = state.q;
  }

  // Full-text index, fetched the first time someone searches
  var indexLoaded = false;
  function loadIndex() {
    if (indexLoaded) return;
    indexLoaded = true;
    fetch(document.documentElement.dataset.base + "search.json")
      .then(function (r) { return r.json(); })
      .then(function (docs) {
        var byUrl = {};
        docs.forEach(function (d) { byUrl[d.url] = d.text; });
        items.forEach(function (li) { if (byUrl[li.dataset.url]) li._hay += " " + norm(byUrl[li.dataset.url]); });
        if (state.q) apply(false);
      })
      .catch(function () { indexLoaded = false; });
  }
  input.addEventListener("focus", loadIndex);

  var timer;
  input.addEventListener("input", function () {
    clearTimeout(timer);
    timer = setTimeout(function () { state.q = input.value.trim(); apply(false); }, 120);
  });
  input.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && input.value) { input.value = ""; state.q = ""; apply(false); }
  });
  chips.forEach(function (c) {
    c.addEventListener("click", function () {
      state.topic = c.dataset.tag;
      apply(true);
      setMenu(false);
      toggle.focus();
    });
  });
  document.querySelector("[data-clear]").addEventListener("click", function () {
    state.q = ""; state.topic = ""; input.value = ""; apply(true); input.focus();
  });
  document.addEventListener("keydown", function (e) {
    var a = document.activeElement;
    if (e.key === "/" && a !== input && !/input|textarea|select/i.test(a.tagName) && !a.isContentEditable) {
      e.preventDefault(); input.focus();
    }
  });
  window.addEventListener("popstate", function () { readUrl(); apply(false); });

  readUrl();
  if (state.q) loadIndex();
  apply(false);
})();
