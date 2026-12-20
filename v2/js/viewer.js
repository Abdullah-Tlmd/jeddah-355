/* عارض الشرائح: يعمل على كامل العرض أو داخل نطاق شخص (بداية القسم ونهايته) */
(() => {
  const J = window.JD, TOTAL = J.TOTAL, root = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  const V = $("#viewer"), stage = $("#vStage"), strip = $("#vStrip"), panel = $("#vPanel"), toc = $("#vToc");
  const img = new Image(); img.alt = ""; img.draggable = false; stage.appendChild(img);
  let cur = 1, isOpen = false, lastFocus = null, range = null, onBack = null;
  const lo = () => range ? range.start : 1, hi = () => range ? range.end : TOTAL;

  /* ---- بناء الشريط والفهرس حسب النطاق ---- */
  function build() {
    strip.innerHTML = ""; toc.innerHTML = "";
    for (let p = lo(); p <= hi(); p++) {
      const b = el("button"); b.dataset.p = p; b.setAttribute("aria-label", `الشريحة ${p}`);
      const i = new Image(); i.loading = "lazy"; i.decoding = "async"; i.src = J.thumb(p); i.alt = "";
      b.appendChild(i); b.onclick = () => setPage(p); strip.appendChild(b);
    }
    const addCh = (title, page, its) => {
      const c = el("button", "vt-ch", title); c.dataset.p = page; c.onclick = () => { setPage(page); panelOpen(false); }; toc.appendChild(c);
      its.forEach(it => {
        if (it.page === page) return;
        const b = el("button", "vt-it", `<span>${it.title}</span><small>${it.page}</small>`); b.dataset.p = it.page;
        b.onclick = () => { setPage(it.page); panelOpen(false); }; toc.appendChild(b);
      });
    };
    if (range) {
      toc.appendChild(el("div", "vt-part", `${range.member.name} · ${range.label}`));
      range.sec.chapters.forEach(ch => addCh(ch.title, ch.page, ch.items));
    } else {
      J.S.parts.forEach(pt => {
        toc.appendChild(el("div", "vt-part", pt.title));
        pt.chapters.forEach(ch => addCh(ch[0], ch[1], ch[3].map(it => ({ title: it[0], page: it[1] }))));
      });
    }
  }
  const preload = p => [p + 1, p - 1, p + 2].forEach(n => { if (n >= lo() && n <= hi()) { const i = new Image(); i.src = J.slide(n); } });

  function setPage(p, push = true) {
    p = Math.max(lo(), Math.min(hi(), p)); cur = p;
    stage.classList.add("loading"); img.onload = () => stage.classList.remove("loading");
    img.src = J.slide(p);
    const w = J.where(p);
    img.alt = `${w.chapter} — ${w.title}، الشريحة ${p}`;
    $("#vChapter").textContent = w.chapter;
    $("#vItem").textContent = range ? `${range.member.name} · ${range.label}` : (w.kind === "it" && w.title !== w.chapter ? w.title : w.part);
    const k = p - lo() + 1, n = hi() - lo() + 1;
    $("#vCount").textContent = `${k} / ${n}`; $("#vCnt2").textContent = `${k} / ${n}`;
    $("#vBar").style.width = `${(k / n) * 100}%`;
    $("#vPrev").disabled = $("#vPrev2").disabled = p <= lo(); $("#vNext").disabled = $("#vNext2").disabled = p >= hi();
    $("#vEnd").hidden = !(range && p >= hi());
    strip.querySelectorAll("[aria-current]").forEach(b => b.removeAttribute("aria-current"));
    const tb = strip.querySelector(`[data-p="${p}"]`);
    if (tb) { tb.setAttribute("aria-current", "true"); strip.scrollTo({ left: tb.offsetLeft - strip.clientWidth / 2 + tb.clientWidth / 2, behavior: "smooth" }); }
    toc.querySelectorAll(".cur").forEach(b => b.classList.remove("cur"));
    const cands = [...toc.querySelectorAll("[data-p]")].filter(b => +b.dataset.p <= p); const last = cands[cands.length - 1]; if (last) last.classList.add("cur");
    zoom(false); preload(p);
    try { localStorage.setItem("jd2.last", JSON.stringify({ p, m: range ? range.member.id : null, k: range ? range.kind : null })); } catch (e) {}
    if (push && isOpen) history.replaceState(null, "", `#/s/${p}`);
  }
  function setRange(r) {
    range = r; build();
    const rg = $("#vRange"); rg.hidden = !r;
    if (r) {
      const other = r.kind === "analysis" ? "solutions" : "analysis", os = r.member[other];
      const nm = r.member.name.split(" ").slice(0, 2).join(" "); $("#rBack").textContent = `العودة إلى ${nm}`;
      const ob = $("#rOther"), eo = $("#eOther");
      [ob, eo].forEach(b => { b.hidden = !os; if (os) b.textContent = b === ob ? "القسم الآخر" : `الانتقال إلى ${os.label}`; });
      $("#eBack").textContent = `العودة إلى ${nm}`;
      ob.onclick = eo.onclick = () => { const mm = r.member; openRange(mm, other); };
    }
  }
  function open(p, r) {
    lastFocus = document.activeElement; isOpen = true; V.hidden = false; document.body.classList.add("lock");
    setRange(r || null); setPage(p || lo()); setRot(rot); maybeHint(); $("#vClose").focus({ preventScroll: true });
  }
  function openRange(member, kind, page) {
    const s = member[kind]; if (!s) return;
    const r = { member, kind, start: s.start, end: s.end, label: s.label, sec: s };
    if (isOpen) { setRange(r); setPage(page || s.start); } else open(page || s.start, r);
  }
  function close() {
    if (!isOpen) return; isOpen = false; V.hidden = true; document.body.classList.remove("lock");
    panelOpen(false); if (document.fullscreenElement) document.exitFullscreen();
    history.replaceState(null, "", location.pathname + location.search + (onBack ? onBack() : ""));
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  const panelOpen = on => { panel.classList.toggle("open", on); $("#vMenu").setAttribute("aria-expanded", on); $("#vMenu").setAttribute("aria-pressed", on); };
  function zoom(on) {
    const z = on ?? !stage.classList.contains("zoomed");
    stage.classList.toggle("zoomed", z); $("#vZoom").setAttribute("aria-pressed", z);
    if (z) requestAnimationFrame(() => { stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / 2; });
  }
  let rot = sessionStorage.getItem("rot") === "1";
  function fitRot() { if (!rot) { img.style.width = ""; return; } const w = Math.min(stage.clientHeight - 6, (stage.clientWidth - 6) * 16 / 9); img.style.width = Math.max(100, w) + "px"; img.style.height = "auto"; }
  function setRot(on) { rot = on; sessionStorage.setItem("rot", on ? "1" : "0"); if (on) zoom(false); stage.classList.toggle("rot", on); $("#vRot").setAttribute("aria-pressed", on); fitRot(); }
  addEventListener("resize", () => { if (isOpen) fitRot(); });
  $("#vRot").onclick = () => { setRot(!rot); $("#vHint").hidden = true; };
  $("#vHintGo").onclick = () => { setRot(true); $("#vHint").hidden = true; };
  $("#vHintX").onclick = () => { $("#vHint").hidden = true; sessionStorage.setItem("hint", "1"); };
  function maybeHint() {
    if (matchMedia("(orientation: portrait) and (max-width: 700px)").matches && !rot && !sessionStorage.getItem("hint")) {
      sessionStorage.setItem("hint", "1"); const h = $("#vHint"); h.hidden = false; setTimeout(() => { h.hidden = true; }, 9000);
    }
  }
  function toast(t) { const e = $("#toast"); e.textContent = t; e.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("show"), 1800); }

  $("#vClose").onclick = close; $("#rBack").onclick = $("#eBack").onclick = close;
  $("#rAll").onclick = () => { const p = cur; setRange(null); setPage(p); };
  $("#vNext").onclick = $("#vNext2").onclick = () => setPage(cur + 1);
  $("#vPrev").onclick = $("#vPrev2").onclick = () => setPage(cur - 1);
  $("#vMenu").onclick = () => panelOpen(!panel.classList.contains("open"));
  $("#vZoom").onclick = () => zoom();
  stage.addEventListener("dblclick", e => { if (e.target === img || e.target === stage) zoom(); });
  $("#vFull").onclick = () => document.fullscreenElement ? document.exitFullscreen() : V.requestFullscreen && V.requestFullscreen();
  $("#vShare").onclick = async () => {
    const url = `${location.origin}${location.pathname}#/s/${cur}`;
    try { await navigator.clipboard.writeText(url); toast("تم نسخ رابط الشريحة"); } catch { toast(url); }
  };
  addEventListener("keydown", e => {
    if (!isOpen || e.target.matches("input")) return;
    const k = e.key;
    if (k === "Escape") { panel.classList.contains("open") ? panelOpen(false) : close(); }
    else if (k === "ArrowLeft" || k === "PageDown" || k === " ") { e.preventDefault(); setPage(cur + 1); }
    else if (k === "ArrowRight" || k === "PageUp") { e.preventDefault(); setPage(cur - 1); }
    else if (k === "Home") setPage(lo()); else if (k === "End") setPage(hi());
    else if (k === "f" || k === "F") $("#vFull").click();
    else if (k === "z" || k === "Z") zoom();
    else if (k === "Tab") {
      const f = [...V.querySelectorAll("button:not([disabled])")].filter(b => b.offsetParent !== null);
      if (!f.length) return; const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
  });
  let tx = 0, ty = 0;
  stage.addEventListener("touchstart", e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  stage.addEventListener("touchend", e => {
    if (stage.classList.contains("zoomed")) return;
    const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (stage.classList.contains("rot")) { if (Math.abs(dy) > 50 && Math.abs(dy) > Math.abs(dx) * 1.4) setPage(dy > 0 ? cur + 1 : cur - 1); }
    else if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) setPage(dx > 0 ? cur + 1 : cur - 1);
  }, { passive: true });

  /* رابط مباشر لشريحة: يفتح داخل نطاق صاحبها إن وُجد */
  const fromHash = () => { const m = location.hash.match(/^#(?:\/s\/|s=)(\d+)/); if (m && !isOpen) { const p = +m[1], r = J.rangeOf(p); open(p, r); } };
  addEventListener("hashchange", fromHash);

  J.viewer = { open, openRange, close, isOpen: () => isOpen, fromHash, setBackHash: f => { onBack = f; } };
})();
