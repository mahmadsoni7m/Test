(function () {
  "use strict";
  var BATCH = 100;
  var $app = document.getElementById("app");
  var L = ["А", "Б", "В"];
  var HUES = { history: 28, ecology: 140, tajik: 205, literature: 330, russian: 0, english: 225, geography: 170, biology: 110, zoology: 35, law: 265, politology: 300 };

  function $(id) { return document.getElementById(id); }
  function h(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function hash(s) { var x = 5381; for (var i = 0; i < s.length; i++) { x = ((x << 5) + x + s.charCodeAt(i)) | 0; } return (x >>> 0).toString(36); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var MAP = { "ӣ": "и", "ӯ": "у", "қ": "к", "ғ": "г", "ҳ": "х", "ҷ": "ч", "ё": "е", "ъ": "", "ь": "", "’": "", "'": "" };
  function norm(s) { s = s.toLowerCase(); var o = ""; for (var i = 0; i < s.length; i++) { var c = s.charAt(i); o += MAP.hasOwnProperty(c) ? MAP[c] : c; } return o; }
  var store = {
    get: function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };

  /* ---------- data ---------- */
  var BY = {}, SUBJ = [], ALL = [];
  (window.QB ? QB.subjects : []).forEach(function (d) {
    var s = BY[d.id];
    if (!s) {
      s = BY[d.id] = { id: d.id, name: d.name, icon: d.icon || "📘", list: [], map: {}, hue: HUES.hasOwnProperty(d.id) ? HUES[d.id] : (SUBJ.length * 47) % 360 };
      SUBJ.push(s);
    }
    (d.list || []).forEach(function (r) {
      if (!r || r.length < 3) return;
      var q = String(r[0]).trim(), a = String(r[1]).trim();
      var w = r.slice(2, 4).map(function (x) { return String(x).trim(); }).filter(Boolean);
      if (!q || !a || !w.length) return;
      var id = hash(q);
      if (s.map[id]) return;
      var o = { h: id, q: q, a: a, w: w, s: s };
      var all = q + " \n" + a + " \n" + w.join(" \n");
      o.lo = all.toLowerCase();
      o.no = norm(all);
      s.map[id] = o; s.list.push(o); ALL.push(o);
    });
  });

  /* ---------- progress ---------- */
  function stateOf(s) {
    var st = store.get("t_" + s.id) || {};
    st.m = (st.m || []).filter(function (x) { return s.map[x]; });
    st.q = (st.q || []).filter(function (x) { return s.map[x]; });
    st.c = st.c || 0; st.w = st.w || 0; st.n = st.q.length ? (st.n || st.q.length) : 0;
    return st;
  }
  function save(s, st) { store.set("t_" + s.id, st); }
  function newBatch(s, st) {
    var ms = {}; st.m.forEach(function (x) { ms[x] = 1; });
    var pool = s.list.filter(function (q) { return !ms[q.h]; }).map(function (q) { return q.h; });
    if (!pool.length) { st.m = []; pool = s.list.map(function (q) { return q.h; }); }
    st.q = shuffle(pool).slice(0, BATCH);
    st.n = st.q.length; st.c = 0; st.w = 0;
  }

  /* ---------- search ---------- */
  var S = { q: "", f: "all", lim: 30 };
  function search(v, sid) {
    var raw = v.trim().toLowerCase();
    if (!raw) return [];
    var nq = norm(raw), words = nq.split(/\s+/).filter(Boolean), res = [];
    for (var i = 0; i < ALL.length; i++) {
      var it = ALL[i];
      if (sid !== "all" && it.s.id !== sid) continue;
      var sc = 0;
      if (it.lo.indexOf(raw) >= 0) sc = 3;
      else if (it.no.indexOf(nq) >= 0) sc = 2;
      else {
        var ok = true;
        for (var k = 0; k < words.length; k++) { if (it.no.indexOf(words[k]) < 0) { ok = false; break; } }
        if (ok) sc = 1;
      }
      if (sc) res.push({ it: it, sc: sc, i: i });
    }
    res.sort(function (a, b) { return (b.sc - a.sc) || (a.i - b.i); });
    return res;
  }
  function hl(text, raw) {
    var lo = text.toLowerCase();
    if (lo.length !== text.length) return h(text);
    var terms = lo.indexOf(raw) >= 0 ? [raw] : raw.split(/\s+/);
    var m = [], i, t, p;
    for (i = 0; i < text.length; i++) m[i] = 0;
    terms.forEach(function (t) {
      if (!t) return;
      p = lo.indexOf(t);
      while (p >= 0) { for (var j = p; j < p + t.length; j++) m[j] = 1; p = lo.indexOf(t, p + t.length); }
    });
    var out = "", on = false;
    for (i = 0; i < text.length; i++) {
      if (m[i] && !on) { out += "<mark>"; on = true; }
      if (!m[i] && on) { out += "</mark>"; on = false; }
      out += h(text.charAt(i));
    }
    return on ? out + "</mark>" : out;
  }
  function doSearch() {
    var inp = $("q"); if (!inp) return;
    var v = inp.value, res = $("res"), grid = $("grid");
    S.q = v;
    $("clr").style.display = v ? "block" : "none";
    if (!v.trim()) { res.innerHTML = ""; grid.style.display = ""; return; }
    grid.style.display = "none";
    var r = search(v, S.f), raw = v.trim().toLowerCase();
    if (!r.length) { res.innerHTML = '<div class="empty"><b>😕</b>Чизе ёфт нашуд.<br>Ҳарфҳоро санҷед ё фанни дигар интихоб кунед.</div>'; return; }
    var out = '<div class="rc">Ёфт шуд: ' + r.length + '</div>';
    r.slice(0, S.lim).forEach(function (x) {
      var it = x.it;
      out += '<div class="rcard"><div class="rs">' + it.s.icon + " " + h(it.s.name) + '</div><div class="rq">' + hl(it.q, raw) + '</div><div class="ra">✓ ' + hl(it.a, raw) + '</div><div class="rw">' + it.w.map(function (t) { return hl(t, raw); }).join("  ·  ") + '</div></div>';
    });
    if (r.length > S.lim) out += '<button class="more" data-act="more">Бештар нишон деҳ</button>';
    res.innerHTML = out;
  }

  /* ---------- views ---------- */
  var view = "home", cur = null;
  function stat(n, t) { return '<div class="st"><b>' + n + "</b><span>" + t + "</span></div>"; }

  function home() {
    if (cur && cur.t) clearTimeout(cur.t);
    var old = document.querySelector(".cf"); if (old) old.remove();
    view = "home";
    var tot = 0, mas = 0;
    SUBJ.forEach(function (s) { tot += s.list.length; mas += stateOf(s).m.length; });
    var chips = '<button class="chip' + (S.f === "all" ? " on" : "") + '" data-act="f" data-id="all">Ҳамаи фанҳо</button>';
    SUBJ.forEach(function (s) { chips += '<button class="chip' + (S.f === s.id ? " on" : "") + '" data-act="f" data-id="' + h(s.id) + '">' + s.icon + " " + h(s.name) + "</button>"; });
    var cards = "";
    SUBJ.forEach(function (s, i) {
      var st = stateOf(s), n = s.list.length, p = n ? Math.round(st.m.length / n * 100) : 0;
      var meta = n + " савол" + (st.m.length ? " · " + p + "%" : "");
      cards += '<button class="sc" style="--h:' + s.hue + ";--i:" + i + '" data-act="go" data-id="' + h(s.id) + '"' + (n ? "" : " disabled") + '><span class="ic">' + s.icon + '</span><div class="nm">' + h(s.name) + '</div><div class="mt">' + meta + '</div><div class="pb"><i style="width:' + p + '%"></i></div></button>';
    });
    $app.innerHTML = '<div class="wrap"><div class="hero"><div class="logo">TEST</div><div class="tag">Омодагӣ ба имтиҳон</div></div>' +
      '<div class="stats">' + stat(tot, "Савол") + stat(SUBJ.length, "Фан") + stat(mas, "Азхудшуда") + "</div>" +
      '<div class="search"><span class="si">🔍</span><input id="q" type="text" placeholder="Ҷустуҷӯи савол..." autocomplete="off" autocorrect="off" spellcheck="false"><button class="cl" id="clr" data-act="clr">✕</button></div>' +
      '<div class="chips">' + chips + '</div><div id="res"></div><div class="grid" id="grid">' + cards + "</div></div>";
    var inp = $("q"), tm;
    inp.value = S.q;
    inp.addEventListener("input", function () { S.lim = 30; clearTimeout(tm); tm = setTimeout(doSearch, 70); });
    doSearch();
  }

  function startSubject(id) {
    var s = BY[id]; if (!s || !s.list.length) return;
    var st = stateOf(s);
    if (!st.q.length) newBatch(s, st);
    save(s, st);
    view = "quiz"; cur = { s: s, st: st, locked: false, t: 0 };
    window.scrollTo(0, 0);
    $app.innerHTML = '<div class="wrap"><div class="qtop"><button class="bk" data-act="home">‹</button><div class="qt">' + s.icon + " " + h(s.name) + '</div><div class="cnt" id="cnt"></div></div><div class="bar"><div class="fill" id="fill"></div></div><div id="qa"></div></div>';
    showQ();
  }

  function progress() {
    var st = cur.st, done = st.n - st.q.length;
    $("cnt").textContent = done + "/" + st.n;
    $("fill").style.width = (st.n ? done / st.n * 100 : 0) + "%";
  }

  function showQ() {
    if (view !== "quiz") return;
    var s = cur.s, st = cur.st;
    if (!st.q.length) return result();
    var q = s.map[st.q[0]];
    var opts = [{ t: q.a, ok: 1 }].concat(q.w.map(function (x) { return { t: x, ok: 0 }; }));
    shuffle(opts);
    cur.opts = opts; cur.locked = false;
    progress();
    var done = st.n - st.q.length;
    $("qa").innerHTML = '<div class="qcard"><div class="qn">Савол ' + (done + 1) + '</div><div class="qx">' + h(q.q) + "</div></div><div>" +
      opts.map(function (o, i) { return '<button class="opt" style="animation-delay:' + (80 + i * 70) + 'ms" data-act="ans" data-i="' + i + '"><b>' + L[i] + "</b><span>" + h(o.t) + "</span></button>"; }).join("") +
      '</div><div id="nx"></div>';
  }

  function ans(i) {
    if (cur.locked) return;
    cur.locked = true;
    var st = cur.st, hs = st.q.shift(), ok = cur.opts[i].ok;
    if (ok) { st.c++; if (st.m.indexOf(hs) < 0) st.m.push(hs); } else st.w++;
    save(cur.s, st);
    var btns = document.querySelectorAll(".opt");
    for (var j = 0; j < btns.length; j++) {
      if (cur.opts[j].ok) btns[j].classList.add("ok");
      else if (j === i) btns[j].classList.add("bad");
      else btns[j].classList.add("dim");
    }
    progress();
    if (ok) cur.t = setTimeout(showQ, 800);
    else $("nx").innerHTML = '<button class="btn" data-act="next">Давом ›</button>';
  }

  function result() {
    view = "result";
    var s = cur.s, st = cur.st, pct = st.n ? Math.round(st.c / st.n * 100) : 0;
    var full = st.m.length >= s.list.length;
    var em = pct >= 90 ? "🏆" : pct >= 70 ? "🎉" : pct >= 50 ? "👍" : "💪";
    $app.innerHTML = '<div class="wrap"><div class="res"><div class="big">' + em + '</div><div class="score">' + st.c + " / " + st.n + '</div><div class="rsub">' + pct + '% ҷавоби дуруст</div>' +
      '<div class="rrow"><div><b>' + st.c + '</b><span>Дуруст</span></div><div><b>' + st.w + '</b><span>Нодуруст</span></div><div><b>' + st.m.length + "/" + s.list.length + '</b><span>Азхудшуда</span></div></div>' +
      (full ? '<div class="full">🎊 Табрик! Ба ҳамаи саволҳои ин фан дуруст ҷавоб додед. Давр аз нав оғоз мешавад.</div>' : "") +
      '<button class="btn" data-act="again">' + (full ? "Аз нав оғоз кардан" : "Давом ›") + '</button><button class="btn ghost" data-act="home">Ба саҳифаи асосӣ</button></div></div>';
    window.scrollTo(0, 0);
    if (pct >= 70) confetti();
  }

  function confetti() {
    var c = document.createElement("div"); c.className = "cf";
    var cols = ["#7c5cff", "#19d3ff", "#22c55e", "#fbbf24", "#ff5caa"];
    for (var i = 0; i < 36; i++) {
      var e = document.createElement("i");
      e.style.left = Math.random() * 100 + "%";
      e.style.background = cols[i % cols.length];
      e.style.animationDelay = Math.random() * 0.6 + "s";
      e.style.animationDuration = 1.6 + Math.random() * 1.4 + "s";
      c.appendChild(e);
    }
    document.body.appendChild(c);
    setTimeout(function () { if (c.parentNode) c.remove(); }, 3600);
  }

  /* ---------- events ---------- */
  $app.addEventListener("click", function (e) {
    var el = e.target; while (el && el !== $app && !(el.dataset && el.dataset.act)) el = el.parentNode;
    if (!el || el === $app) return;
    var a = el.dataset.act;
    if (a === "go") startSubject(el.dataset.id);
    else if (a === "home") home();
    else if (a === "ans") ans(+el.dataset.i);
    else if (a === "next") showQ();
    else if (a === "again") { var s = cur.s, st = cur.st; newBatch(s, st); save(s, st); var oc = document.querySelector(".cf"); if (oc) oc.remove(); startSubject(s.id); }
    else if (a === "f") { S.f = el.dataset.id; S.lim = 30; var chips = document.querySelectorAll(".chip"); for (var i = 0; i < chips.length; i++) chips[i].classList.toggle("on", chips[i].dataset.id === S.f); doSearch(); }
    else if (a === "clr") { $("q").value = ""; S.lim = 30; doSearch(); $("q").focus(); }
    else if (a === "more") { S.lim += 30; doSearch(); }
  });

  window.goBack = function () {
    if (view === "quiz" || view === "result") { home(); return true; }
    var q = $("q");
    if (q && q.value) { q.value = ""; doSearch(); return true; }
    return false;
  };

  home();
})();
