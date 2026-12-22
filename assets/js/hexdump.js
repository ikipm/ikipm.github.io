/* Hero hexdump: the introduction as bytes (left) and as readable text (right).
   Hovering or moving with the arrow keys highlights a character and all of its UTF-8 bytes.
   The plain text stays in #hex-text for screen readers; this view is
   exposed as a single labelled image (role="img"), so its bytes and letters are not read out. */
(function () {
  "use strict";
  var host = document.querySelector("[data-hexdump]");
  if (!host || !window.TextEncoder) return;

  var enc = new TextEncoder();
  var text = host.dataset.hexdump;
  var bytes = enc.encode(text);
  var status = document.querySelector("[data-hex-status]");
  var plain = document.getElementById("hex-text");
  var size = document.querySelector("[data-hex-size]");
  var narrow = window.matchMedia("(max-width: 640px)");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hexEls = [], chEls = [], group = [], chars = [], active = -1, decoded = false;

  if (size) size.textContent = bytes.length + " " + (host.dataset.bytesLabel || "bytes");

  /* Map every byte to its character (UTF-8 lead + continuation bytes) */
  (function mapChars() {
    var i = 0;
    for (var ch of text) {
      var n = enc.encode(ch).length;
      var g = { start: i, len: n, ch: ch };
      chars.push(g);
      for (var k = 0; k < n; k++) group[i + k] = g;
      i += n;
    }
  })();

  function hx(n, w) { return n.toString(16).padStart(w, "0"); }

  function render() {
    var per = narrow.matches ? 8 : 16;
    var offW = 4;
    host.innerHTML = "";
    hexEls = []; chEls = [];

    var dump = document.createElement("div");
    dump.className = "hx-dump";
    for (var r = 0; r < bytes.length; r += per) {
      var row = document.createElement("div");
      row.className = "hx-row";
      var off = document.createElement("span");
      off.className = "hx-off";
      off.textContent = hx(r, offW);
      var hex = document.createElement("span");
      hex.className = "hx-hex";
      for (var c = 0; c < per && r + c < bytes.length; c++) {
        var i = r + c;
        var b = document.createElement("span");
        b.className = "hx-b" + (c % 2 === 1 ? " gap" : "") + (decoded ? "" : " is-pending");
        b.textContent = hx(bytes[i], 2);
        b.dataset.i = i;
        hexEls[i] = b;
        hex.appendChild(b);
      }
      row.append(off, hex);
      dump.appendChild(row);
    }

    var para = document.createElement("p");
    para.className = "hx-text";
    chars.forEach(function (g) {
      var s = document.createElement("span");
      s.className = "hx-ch" + (decoded ? "" : " is-pending");
      s.textContent = g.ch;
      s.dataset.i = g.start;
      for (var k = 0; k < g.len; k++) chEls[g.start + k] = s;
      para.appendChild(s);
    });

    host.append(dump, para);
    if (active >= 0) setActive(active);
  }

  function setActive(i) {
    host.querySelectorAll(".is-on").forEach(function (el) { el.classList.remove("is-on"); });
    active = i;
    if (i < 0 || i >= bytes.length) { if (status) status.textContent = status.dataset.hint; return; }
    var g = group[i];
    for (var k = g.start; k < g.start + g.len; k++) hexEls[k].classList.add("is-on");
    chEls[g.start].classList.add("is-on");
    if (status) {
      var bs = [];
      for (var j = g.start; j < g.start + g.len; j++) bs.push("0x" + hx(bytes[j], 2));
      var cp = "U+" + g.ch.codePointAt(0).toString(16).toUpperCase().padStart(4, "0");
      status.innerHTML = "offset <b>0x" + hx(g.start, 4) + "</b>&ensp;" + bs.join(" ") + "&ensp;" + cp + "&ensp;<b></b>";
      status.lastElementChild.textContent = g.ch === " " ? "␠" : g.ch;
    }
  }

  host.addEventListener("pointerover", function (e) {
    var t = e.target.closest("[data-i]");
    if (t) setActive(+t.dataset.i);
  });
  host.addEventListener("pointerleave", function () { if (document.activeElement !== host) setActive(-1); });
  host.addEventListener("focus", function () { if (active < 0) setActive(0); });
  host.addEventListener("blur", function () { setActive(-1); });
  host.addEventListener("keydown", function (e) {
    var per = narrow.matches ? 8 : 16, next = active;
    var g = active >= 0 ? group[active] : null;
    switch (e.key) {
      case "ArrowRight": next = g ? g.start + g.len : 0; break;
      case "ArrowLeft": next = g ? group[Math.max(0, g.start - 1)].start : 0; break;
      case "ArrowDown": next = Math.min(bytes.length - 1, active + per); break;
      case "ArrowUp": next = Math.max(0, active - per); break;
      case "Home": next = 0; break;
      case "End": next = bytes.length - 1; break;
      case "Escape": setActive(-1); return;
      default: return;
    }
    e.preventDefault();
    setActive(Math.min(bytes.length - 1, Math.max(0, next)));
  });

  if (status) {
    var touch = window.matchMedia("(hover: none)").matches && status.dataset.touchHint;
    status.dataset.hint = touch ? status.dataset.touchHint : status.textContent;
    status.textContent = status.dataset.hint;
    status.hidden = false;
  }
  host.hidden = false;
  if (plain) plain.classList.add("is-ready");
  render();
  narrow.addEventListener("change", render);

  /* One short decode pass on load: a cursor walks the bytes and each character appears. */
  function finish() {
    decoded = true;
    host.querySelectorAll(".is-pending, .is-cursor").forEach(function (el) { el.classList.remove("is-pending", "is-cursor"); });
  }
  if (reduce) { finish(); return; }
  var t0 = null, dur = Math.min(1600, bytes.length * 9), last = -1;
  function frame(ts) {
    if (t0 === null) t0 = ts;
    var k = Math.min(bytes.length - 1, Math.floor(((ts - t0) / dur) * bytes.length));
    for (var i = last + 1; i <= k; i++) {
      if (hexEls[i - 1]) hexEls[i - 1].classList.remove("is-cursor");
      hexEls[i].classList.remove("is-pending");
      hexEls[i].classList.add("is-cursor");
      var g = group[i];
      if (i === g.start + g.len - 1) chEls[i].classList.remove("is-pending");
    }
    last = Math.max(last, k);
    if (((ts - t0) / dur) < 1) requestAnimationFrame(frame); else finish();
  }
  setTimeout(function () { requestAnimationFrame(frame); }, 250);
})();
