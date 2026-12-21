/* Shared behaviour: theme, language preference, header state, copy buttons. */
(function () {
  "use strict";
  var root = document.documentElement;

  // Theme toggle: the label always names what a click will do
  var toggle = document.querySelector("[data-theme-toggle]");
  function syncToggle() {
    if (!toggle) return;
    var label = root.dataset.theme === "dark" ? toggle.dataset.labelLight : toggle.dataset.labelDark;
    toggle.setAttribute("aria-label", label);
    toggle.title = label;
  }
  window.toggleTheme = function () {
    var next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch (e) {}
    syncToggle();
    document.dispatchEvent(new CustomEvent("themechange", { detail: next }));
  };
  if (toggle) {
    syncToggle();
    toggle.addEventListener("click", window.toggleTheme);
  }
  // Follow the system theme live, unless the visitor picked one
  try {
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function (e) {
      if (localStorage.getItem("theme")) return;
      root.dataset.theme = e.matches ? "dark" : "light";
      syncToggle();
      document.dispatchEvent(new CustomEvent("themechange", { detail: root.dataset.theme }));
    });
  } catch (e) {}

  // Remember an explicit language choice (used by the root page on later visits)
  document.querySelectorAll("[data-set-lang]").forEach(function (a) {
    a.addEventListener("click", function () {
      try { localStorage.setItem("lang", a.dataset.setLang); } catch (e) {}
    });
  });

  // Header border once the page scrolls
  var header = document.querySelector(".site-header");
  if (header) {
    var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 4); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  // Toast + clipboard helpers, shared with post.js
  var toastEl;
  window.showToast = function (msg) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "toast";
      toastEl.setAttribute("role", "status");
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add("is-on");
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(function () { toastEl.classList.remove("is-on"); }, 1800);
  };
  window.copyText = function (text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy") ? resolve() : reject(); } catch (e) { reject(e); }
      document.body.removeChild(ta);
    });
  };

  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    var label = btn.textContent;
    btn.addEventListener("click", function () {
      window.copyText(btn.dataset.copy).then(function () {
        btn.textContent = btn.dataset.copied || "Copied";
        setTimeout(function () { btn.textContent = label; }, 1600);
      });
    });
  });

  // For the curious
  try {
    console.log("%cikipm.github.io", "font: 700 14px sans-serif");
    console.log("Reading the source? Good habit. The command palette (Ctrl/⌘ K) knows a command it doesn't list.");
  } catch (e) {}

})();
