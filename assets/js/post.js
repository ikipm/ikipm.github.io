/* Post page: sidenotes, contents with scroll-spy, heading links, code blocks,
   quizzes, demos, glossary tips, and on-demand KaTeX / Mermaid. */
(function () {
  "use strict";
  var t = window.I18N || {};
  var article = document.querySelector("article.post");
  var prose = document.querySelector("[data-prose]");
  if (!article || !prose) return;

  /* ---- Sidenotes: Markdown footnotes move into the margin ---- */
  var footnotes = prose.querySelector(".footnotes");
  if (footnotes) {
    prose.querySelectorAll("sup[role='doc-noteref'], sup[id^='fnref']").forEach(function (sup) {
      var link = sup.querySelector("a[href^='#fn']");
      if (!link) return;
      var li = document.getElementById(decodeURIComponent(link.getAttribute("href").slice(1)));
      if (!li) return;
      var n = link.textContent.trim();
      var noteId = "sidenote-" + n;

      var body = li.cloneNode(true);
      body.querySelectorAll(".reversefootnote, [role='doc-backlink']").forEach(function (b) { b.remove(); });
      var html = Array.prototype.map.call(body.children.length ? body.children : [body], function (c) { return c.innerHTML.trim(); }).join(" ");

      var note = document.createElement("span");
      note.className = "sidenote";
      note.id = noteId;
      note.setAttribute("role", "note");
      note.innerHTML = '<span class="sidenote__num">' + n + "</span>" + html;

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sidenote-ref";
      btn.textContent = n;
      btn.setAttribute("aria-controls", noteId);
      btn.setAttribute("aria-expanded", "false");
      btn.setAttribute("aria-label", (t.note_label || "Note") + " " + n);
      btn.addEventListener("click", function () {
        var open = note.classList.toggle("is-open");
        btn.setAttribute("aria-expanded", String(open));
      });

      sup.replaceWith(btn);
      btn.after(note);
    });
    footnotes.classList.add("is-sidenoted");
  }

  /* ---- Heading anchors ---- */
  var heads = Array.prototype.slice.call(prose.querySelectorAll("h2[id], h3[id]"));
  heads.forEach(function (h) {
    var a = document.createElement("a");
    a.className = "heading-anchor";
    a.href = "#" + h.id;
    a.setAttribute("aria-label", t.heading_link || "Link to this section");
    a.textContent = "§";
    h.prepend(a);
  });

  /* ---- Contents with scroll-spy ---- */
  var toc = document.querySelector("[data-toc]");
  if (toc && heads.length >= 2) {
    var ol = toc.querySelector("[data-toc-list]");
    var links = heads.map(function (h) {
      var li = document.createElement("li");
      li.className = "toc__" + h.tagName.toLowerCase();
      var a = document.createElement("a");
      a.href = "#" + h.id;
      a.textContent = Array.prototype.filter.call(h.childNodes, function (n) {
        return !(n.classList && n.classList.contains("heading-anchor"));
      }).map(function (n) { return n.textContent; }).join("").trim();
      li.appendChild(a);
      ol.appendChild(li);
      return a;
    });
    toc.hidden = false;
    var details = toc.querySelector("details");
    var wide = window.matchMedia("(min-width: 1200px)");
    var syncDetails = function () { details.open = wide.matches; };
    syncDetails();
    wide.addEventListener("change", syncDetails);

    var current = -1;
    var spy = function () {
      var idx = 0;
      for (var i = 0; i < heads.length; i++) { if (heads[i].getBoundingClientRect().top <= window.innerHeight * 0.3) idx = i; }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) idx = heads.length - 1;
      if (idx !== current) {
        if (current >= 0) { links[current].classList.remove("is-active"); links[current].removeAttribute("aria-current"); }
        links[idx].classList.add("is-active");
        links[idx].setAttribute("aria-current", "location");
        current = idx;
      }
    };
    var ticking = false;
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(function () { spy(); ticking = false; }); }
    }, { passive: true });
    spy();
  }

  /* ---- Code blocks in languages Rouge doesn't know (e.g. YARA) come out as a bare <pre>.
     Wrap them like the others so they get the same frame, label and copy button. ---- */
  prose.querySelectorAll("pre > code[class*='language-']").forEach(function (code) {
    var pre = code.parentElement;
    if (pre.closest(".highlighter-rouge") || /language-mermaid/.test(code.className)) return;
    var lang = (code.className.match(/language-([\w+#-]+)/) || [])[1] || "";
    var wrap = document.createElement("div");
    wrap.className = "language-" + lang + " highlighter-rouge";
    if (pre.dataset.file) { wrap.dataset.file = pre.dataset.file; pre.removeAttribute("data-file"); }
    var inner = document.createElement("div");
    inner.className = "highlight";
    pre.classList.add("highlight");
    pre.replaceWith(wrap);
    inner.appendChild(pre);
    wrap.appendChild(inner);
  });

  /* ---- Code blocks: file name or language + copy ---- */
  prose.querySelectorAll("div.highlighter-rouge").forEach(function (block) {
    if (block.classList.contains("language-mermaid")) return;
    var m = block.className.match(/language-([\w+#-]+)/);
    var lang = m ? m[1] : "";
    if (lang === "plaintext" || lang === "text") lang = "";
    var fileEl = block.matches("[data-file]") ? block : block.querySelector("[data-file]");
    var file = fileEl ? fileEl.dataset.file : "";
    block.classList.add("code-block");
    var bar = document.createElement("div");
    bar.className = "code-block__bar";
    var label = document.createElement("span");
    label.textContent = file || lang;
    if (file) label.title = file;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "code-block__copy";
    btn.textContent = t.copy_code || "Copy";
    btn.addEventListener("click", function () {
      var code = block.querySelector("pre code") || block.querySelector("pre");
      var text = code.innerText;
      if (lang === "console" || lang === "shell-session") {
        var cmds = text.split("\n").filter(function (l) { return /^\s*[$#] /.test(l); }).map(function (l) { return l.replace(/^\s*[$#] /, ""); });
        if (cmds.length) text = cmds.join("\n");
      }
      window.copyText(text.replace(/\n$/, "")).then(function () {
        btn.textContent = t.copied || "Copied";
        setTimeout(function () { btn.textContent = t.copy_code || "Copy"; }, 1500);
      });
    });
    bar.appendChild(label);
    bar.appendChild(btn);
    block.prepend(bar);
  });

  /* ---- Tables scroll on small screens ---- */
  prose.querySelectorAll("table").forEach(function (tb) {
    if (tb.parentElement.classList.contains("table-wrap")) return;
    var w = document.createElement("div");
    w.className = "table-wrap";
    tb.parentNode.insertBefore(w, tb);
    w.appendChild(tb);
  });

  /* ---- Glossary: kramdown abbreviations get keyboard-reachable tips ---- */
  prose.querySelectorAll("abbr[title]").forEach(function (ab) {
    ab.dataset.tip = ab.title;
    ab.setAttribute("aria-label", ab.textContent + ": " + ab.title);
    ab.removeAttribute("title");
    ab.tabIndex = 0;
  });

  /* ---- Demos: label them so readers know they can play ---- */
  prose.querySelectorAll(".demo").forEach(function (d) {
    if (d.querySelector(".demo__label")) return;
    var l = document.createElement("span");
    l.className = "demo__label";
    l.textContent = d.dataset.label || t.demo_label || "Try it";
    d.prepend(l);
  });

  /* ---- Quizzes ---- */
  prose.querySelectorAll(".quiz").forEach(function (quiz) {
    var answer = parseInt(quiz.dataset.answer, 10);
    var opts = Array.prototype.slice.call(quiz.querySelectorAll("ol > li"));
    var feedback = document.createElement("p");
    feedback.className = "quiz__feedback";
    feedback.setAttribute("aria-live", "polite");
    var buttons = opts.map(function (li, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "quiz__opt";
      while (li.firstChild) b.appendChild(li.firstChild);
      li.appendChild(b);
      b.addEventListener("click", function () {
        if (i + 1 === answer) {
          b.classList.add("is-right");
          buttons.forEach(function (x) { x.disabled = true; });
          quiz.classList.add("is-solved");
          feedback.className = "quiz__feedback is-right";
          feedback.textContent = t.quiz_correct || "Correct.";
        } else {
          b.classList.add("is-wrong");
          b.disabled = true;
          feedback.className = "quiz__feedback is-wrong";
          feedback.textContent = t.quiz_wrong || "Not quite.";
        }
      });
      return b;
    });
    quiz.querySelector("ol").after(feedback);
  });

  /* ---- Copy post link ---- */
  var share = document.querySelector("[data-copy-url]");
  if (share) {
    share.addEventListener("click", function () {
      window.copyText(location.href.split("#")[0]).then(function () { window.showToast(share.dataset.copied); });
    });
  }

  /* ---- Optional: math (front matter `math: true`) ---- */
  function loadCss(href) { var l = document.createElement("link"); l.rel = "stylesheet"; l.href = href; document.head.appendChild(l); }
  function loadJs(src) {
    return new Promise(function (res, rej) { var s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  }
  if (article.dataset.math === "true") {
    var K = "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/";
    loadCss(K + "katex.min.css");
    loadJs(K + "katex.min.js").then(function () { return loadJs(K + "contrib/auto-render.min.js"); }).then(function () {
      window.renderMathInElement(prose, {
        delimiters: [
          { left: "\\[", right: "\\]", display: true },
          { left: "$$", right: "$$", display: true },
          { left: "\\(", right: "\\)", display: false }
        ],
        throwOnError: false
      });
    });
  }

  /* ---- Optional: diagrams (front matter `mermaid: true`, ```mermaid blocks) ---- */
  if (article.dataset.mermaid === "true") {
    var blocks = Array.prototype.slice.call(prose.querySelectorAll("div.language-mermaid, pre > code.language-mermaid"))
      .map(function (b) { return b.tagName === "CODE" ? b.parentElement : b; });
    var sources = blocks.map(function (b) {
      var src = b.textContent;
      var div = document.createElement("div");
      div.className = "mermaid";
      b.replaceWith(div);
      return { el: div, src: src };
    });
    if (sources.length) {
      import("https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs").then(function (mod) {
        var mermaid = mod.default;
        var css = getComputedStyle(document.documentElement);
        var v = function (n) { return css.getPropertyValue(n).trim(); };
        var render = function () {
          css = getComputedStyle(document.documentElement);
          mermaid.initialize({
            startOnLoad: false, theme: "base", fontFamily: "Bricolage Grotesque, sans-serif",
            themeVariables: {
              background: v("--paper"), primaryColor: v("--paper-2"), primaryTextColor: v("--ink"),
              primaryBorderColor: v("--rule-2"), lineColor: v("--accent"), textColor: v("--ink"),
              actorBkg: v("--paper-2"), actorBorder: v("--rule-2"), signalColor: v("--ink-2"), signalTextColor: v("--ink")
            }
          });
          sources.forEach(function (s) { s.el.removeAttribute("data-processed"); s.el.textContent = s.src; });
          mermaid.run({ nodes: sources.map(function (s) { return s.el; }) });
        };
        render();
        document.addEventListener("themechange", render);
      });
    }
  }
})();
