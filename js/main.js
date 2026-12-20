/* ربط الصفحة: الأزرار السريعة، الفهرس، البحث، متابعة القراءة */
(() => {
  const J = window.JD, S = J.S;
  const $ = (s, r = document) => r.querySelector(s);
  const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  const AR = x => String(x).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
  const norm = s => (s || "").replace(/[\u064B-\u065F\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").toLowerCase().trim();

  /* بوابة الدخول: التقييم أو تفاصيل العمل */
  const root = document.documentElement, gate = $("#gate");
  J.enter = () => {
    try { sessionStorage.setItem("entered", "1"); } catch (e) {}
    if (!root.classList.contains("wl")) return;
    gate.classList.add("out");
    setTimeout(() => { root.classList.remove("wl"); gate.classList.remove("out"); scrollTo(0, 0); }, 420);
  };
  $("#gEnter").addEventListener("click", J.enter);
  $("#gRate").addEventListener("click", () => J.openRate());
  if (root.classList.contains("wl")) setTimeout(() => $("#gRate").focus({ preventScroll: true }), 300);
  $("#btnHome").addEventListener("click", () => {
    ["#vClose", "#rtClose", "#pvClose"].forEach(id => { const b = $(id); if (b && b.offsetParent !== null) b.click(); });
    try { sessionStorage.removeItem("entered"); sessionStorage.removeItem("jd2.m"); } catch (e) {}
    history.replaceState(null, "", location.pathname + location.search);
    scrollTo(0, 0); root.classList.add("wl"); J.wheel.goTo("hani", true);
    setTimeout(() => $("#gRate").focus({ preventScroll: true }), 300);
  });

  /* الوصول السريع إلى العرض والتقييم من كل مكان */
  J.openDeck = () => J.viewer.open(1, null);
  ["#btnDeck", "#btnDeckTop", "#btnDeck2"].forEach(s => $(s).addEventListener("click", J.openDeck));
  ["#btnRate", "#btnRateTop", "#btnRate2"].forEach(s => $(s).addEventListener("click", () => J.openRate()));
  J.viewer.setBackHash(() => "#/m/" + J.wheel.active().id);

  /* الفهرس الكامل */
  const tabs = $("#tabs"), toc = $("#toc");
  const TABS = [["intro", "المدخل"], ["analysis", "الوضع الراهن والتحليل"], ["solutions", "الحلول التفصيلية"], ["plan", "الخطة المجمعة"]];
  let active = "analysis";
  TABS.forEach(([id, t]) => { const b = el("button", "", t); b.type = "button"; b.setAttribute("role", "tab"); b.dataset.id = id; b.onclick = () => { active = id; render(); }; tabs.appendChild(b); });
  const openAt = p => { const r = J.rangeOf(p); J.viewer.open(p, r); };
  function render() {
    [...tabs.children].forEach(b => b.setAttribute("aria-selected", b.dataset.id === active));
    toc.innerHTML = "";
    S.parts.find(p => p.id === active).chapters.forEach(ch => {
      const row = el("article", "ch");
      const head = el("button", "ch-h", `<span class="ch-img"><img src="${J.thumb(ch[1])}" alt="" loading="lazy" width="480" height="270"></span><span class="ch-t">${ch[0]}</span>${ch[2] ? `<span class="ch-o">${ch[2]}</span>` : ""}`);
      head.type = "button"; head.setAttribute("aria-label", `فتح ${ch[0]}`); head.onclick = () => openAt(ch[1]);
      row.appendChild(head);
      if (ch[3].length) { const c = el("div", "ch-c"); ch[3].forEach(it => { const b = el("button", "", `${it[0]}<small>${it[1]}</small>`); b.type = "button"; b.onclick = () => openAt(it[1]); c.appendChild(b); }); row.appendChild(c); }
      toc.appendChild(row);
    });
  }
  render();

  /* البحث بالموضوع أو باسم الطالب */
  const sh = $("#search"), sq = $("#sq"), sres = $("#sRes");
  let sFrom = null;
  const openSearch = () => { sFrom = document.activeElement; sh.hidden = false; document.body.classList.add("lock"); sq.value = ""; runSearch(); setTimeout(() => sq.focus(), 30); };
  const closeSearch = () => { sh.hidden = true; document.body.classList.remove("lock"); if (sFrom && sFrom.focus) sFrom.focus({ preventScroll: true }); };
  function runSearch() {
    const t = norm(sq.value); sres.innerHTML = "";
    const add = (title, sub, fn, ic) => { const b = el("button", "sr-i", `${ic ? `<span class="sr-ic">${ic}</span>` : ""}<span class="sr-t"><b>${title}</b><small>${sub}</small></span>`); b.type = "button"; b.onclick = () => { closeSearch(); fn(); }; sres.appendChild(b); };
    const ms = J.items.filter(m => !t || norm(m.name + " " + m.role + " " + m.short).includes(t));
    ms.forEach(m => add(m.name, m.role, () => { document.getElementById("stage").scrollIntoView({ behavior: "smooth" }); J.wheel.goTo(m.id); }, jdIcon(m.icon)));
    if (t) {
      let n = 0;
      J.flat.forEach(f => { if (n < 24 && norm(f.title).includes(t)) { n++; const r = J.rangeOf(f.page); add(f.title, `${r ? r.member.name + " · " : ""}${f.part} · الشريحة ${f.page}`, () => J.viewer.open(f.page, r)); } });
      if (!ms.length && !n) sres.innerHTML = '<p class="sr-none">ما وجدنا نتيجة. جرّب كلمة أقصر.</p>';
    }
  }
  $("#btnSearch").onclick = openSearch; $("#sClose").onclick = closeSearch; sq.addEventListener("input", runSearch);
  sh.addEventListener("click", e => { if (e.target === sh) closeSearch(); });
  addEventListener("keydown", e => { if (e.key === "Escape" && !sh.hidden) closeSearch(); });

  /* متابعة القراءة من آخر شريحة */
  try {
    const l = JSON.parse(localStorage.getItem("jd2.last") || "null");
    if (l && l.p > 1) {
      const r = $("#resume"), w = J.where(l.p);
      r.innerHTML = `<button type="button">تابع القراءة: ${w.title} · الشريحة ${AR(l.p)}</button>`; r.hidden = false;
      r.firstChild.onclick = () => { const m = l.m && J.byId[l.m], s = m && m[l.k]; J.viewer.open(l.p, s ? { member: m, kind: l.k, start: s.start, end: s.end, label: s.label, sec: s } : null); };
    }
  } catch (e) {}

  /* الروابط المباشرة */
  J.viewer.fromHash();
})();
