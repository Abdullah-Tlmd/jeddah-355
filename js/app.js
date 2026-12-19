(() => {
  const S = window.SITE, TOTAL = S.total;
  const $ = (s, r = document) => r.querySelector(s);
  const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  const pad = n => String(n).padStart(3, "0");
  const AR = n => String(n);
  const rv = p => { const r = (S.rev && S.rev[p]) || 0, v = p >= 312 ? (S.ver || 0) : 0; return (r || v) ? `?r=${v}.${r}` : ""; };
  const slide = p => `slides/${pad(p)}.webp${rv(p)}`;
  const thumb = p => `thumbs/${pad(p)}.webp${rv(p)}`;
  const ARROW = '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>';

  /* ترتيب خطي للفصول والبنود لمعرفة موقع أي شريحة */
  const flat = [];
  S.parts.forEach(pt => pt.chapters.forEach(ch => {
    flat.push({ kind: "ch", part: pt.title, chapter: ch[0], page: ch[1], owner: ch[2], title: ch[0] });
    ch[3].forEach(it => flat.push({ kind: "it", part: pt.title, chapter: ch[0], page: it[1], title: it[0] }));
  }));
  flat.sort((a, b) => a.page - b.page || (a.kind === "ch" ? -1 : 1));
  const where = p => { let r = flat[0]; for (const f of flat) { if (f.page <= p) r = f; else break; } return r; };
  const chaptersCount = new Set(flat.map(f => f.page)).size;

  /* ===== شاشة الترحيب ===== */
  const root = document.documentElement, wel = $("#welcome"), wRate = $("#wRate"), wEnter = $("#wEnter"), navRate = $("#navRate");
  /* التقييم يفتح داخل الموقع (بدون صفحات وسيطة) */
  const enter = () => {
    try { sessionStorage.setItem("entered", "1"); } catch (e) {}
    wel.classList.add("out");
    setTimeout(() => { root.classList.remove("wl"); wel.classList.remove("out"); window.scrollTo(0, 0); }, 480);
  };
  wEnter.addEventListener("click", enter);
  wRate.addEventListener("click", () => openRate());
  navRate.addEventListener("click", e => { e.preventDefault(); openRate(); });
  if (root.classList.contains("wl")) setTimeout(() => wEnter.focus({ preventScroll: true }), 300);
  /* العودة إلى شاشة البطاقات الأولى من أي مكان في الموقع */
  $("#navHome").addEventListener("click", () => {
    ["#vClose", "#rClose", "#pvClose"].forEach(id => { const b = $(id); if (b && b.offsetParent !== null) b.click(); });
    try { sessionStorage.removeItem("entered"); } catch (e) {}
    history.replaceState(null, "", location.pathname + location.search);
    window.scrollTo(0, 0); root.classList.add("wl");
    setTimeout(() => wEnter.focus({ preventScroll: true }), 300);
  });


  /* ===== تقييم اللوحات: نفس أسئلة النموذج الأصلي، وتصل الإجابات إلى ردوده ===== */
  const R = S.rate, rate = $("#rate"), rForm = $("#rForm"), rDone = $("#rDone");
  let rateBuilt = false, rateFrom = null;
  const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8 6.8 19.6l1-5.8-4.2-4.1 5.8-.8L12 3.6z"/></svg>';
  const WORDS = ["ضعيف", "مقبول", "جيد", "جيد جداً", "ممتاز"];
  function buildRate() {
    if (rateBuilt) return; rateBuilt = true;
    $("#rTitle").textContent = R.title; $("#rLines").innerHTML = R.lines.join("<br>");
    $("#rTeam").innerHTML = "<b>عمل الطلاب:</b> " + S.team.map(m => m.name).join(" · ");
    const fs = $("#rRel"); $("legend", fs).textContent = R.relation.q;
    const chips = $(".r-chips", fs);
    R.relation.options.forEach((o, i) => {
      const id = "rel" + i;
      chips.insertAdjacentHTML("beforeend", `<input type="radio" name="rel" id="${id}" value="${o}"><label for="${id}">${o}</label>`);
    });
    const box = $("#rScales");
    R.scales.forEach((s, i) => {
      const f = el("fieldset", "r-q"); f.dataset.entry = s.entry;
      f.innerHTML = `<legend>${s.q}</legend><div class="r-stars" role="radiogroup">` +
        [1, 2, 3, 4, 5].map(n => `<input type="radio" name="s${i}" id="s${i}_${n}" value="${n}"><label for="s${i}_${n}" title="${n}"><span class="sr">${n}</span>${STAR}</label>`).join("") +
        `</div><div class="r-scale-l"><span>1 · ${WORDS[0]}</span><span class="r-pick" aria-live="polite"></span><span>5 · ${WORDS[4]}</span></div><p class="r-err" hidden>هذا السؤال مطلوب</p>`;
      box.appendChild(f);
    });
    $("#rNoteQ").textContent = R.note.q;
    rForm.addEventListener("change", e => {
      const t = e.target; if (t.type !== "radio") return;
      const fsq = t.closest("fieldset"); $(".r-err", fsq).hidden = true;
      if (t.name.startsWith("s")) {
        const v = +t.value; fsq.querySelectorAll(".r-stars label").forEach((l, k) => l.classList.toggle("on", k < v));
        $(".r-pick", fsq).textContent = `${v} · ${WORDS[v - 1]}`;
      }
    });
    rForm.addEventListener("submit", submitRate);
  }
  function openRate() {
    buildRate(); rateFrom = root.classList.contains("wl") ? "welcome" : "site";
    rate.hidden = false; document.body.classList.add("lock"); rForm.hidden = false; rDone.hidden = true;
    rate.scrollTop = 0; history.replaceState(null, "", "#/rate");
    setTimeout(() => $("#rClose").focus({ preventScroll: true }), 50);
  }
  function closeRate(goSite) {
    rate.hidden = true; document.body.classList.remove("lock");
    history.replaceState(null, "", location.pathname + location.search);
    if (goSite && root.classList.contains("wl")) enter();
  }
  async function submitRate(e) {
    e.preventDefault();
    let ok = true; const fd = new FormData();
    const rel = rForm.querySelector('input[name="rel"]:checked');
    const relFs = $("#rRel");
    if (!rel) { ok = false; $(".r-err", relFs).hidden = false; } else fd.append("entry." + R.relation.entry, rel.value);
    R.scales.forEach((s, i) => {
      const c = rForm.querySelector(`input[name="s${i}"]:checked`), f = rForm.querySelectorAll("#rScales .r-q")[i];
      if (!c) { ok = false; $(".r-err", f).hidden = false; } else fd.append("entry." + s.entry, c.value);
    });
    if (!ok) { const bad = [...rForm.querySelectorAll(".r-err")].find(x => !x.hidden); if (bad) bad.closest(".r-q").scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    const note = $("#rNote").value.trim(); if (note) fd.append("entry." + R.note.entry, note);
    fd.append("fvv", "1"); fd.append("pageHistory", "0");
    const btn = $("#rSubmit"); btn.disabled = true; btn.textContent = "جارٍ الإرسال…"; $("#rFail").hidden = true;
    try {
      await fetch(R.action, { method: "POST", mode: "no-cors", body: fd });
      rForm.hidden = true; rDone.hidden = false; rate.scrollTop = 0; rForm.reset();
      rForm.querySelectorAll(".r-stars label.on").forEach(l => l.classList.remove("on")); rForm.querySelectorAll(".r-pick").forEach(p => p.textContent = "");
    } catch (err) { $("#rFail").hidden = false; }
    btn.disabled = false; btn.textContent = "إرسال التقييم";
  }
  $("#rClose").addEventListener("click", () => closeRate(false));
  $("#rDetails").addEventListener("click", () => { closeRate(true); });
  addEventListener("keydown", e => { if (e.key === "Escape" && !rate.hidden) closeRate(false); });
  if (location.hash === "#/rate") { root.classList.add("wl"); openRate(); }

  /* ===== الفهرس ===== */
  const tabs = $("#tabs"), toc = $("#toc"), q = $("#q"), none = $("#noresult");
  const parts = S.parts.filter(p => p.id !== "intro");
  let active = parts[0].id;
  parts.forEach(p => {
    const b = el("button", "", p.title); b.setAttribute("role", "tab"); b.dataset.id = p.id;
    b.onclick = () => { active = p.id; q.value = ""; render(); };
    tabs.appendChild(b);
  });
  const intro = S.parts[0].chapters[0];
  const norm = s => s.replace(/[\u064B-\u065F\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").toLowerCase().trim();

  function chapterCard(ch, i, term) {
    const card = el("article", "ch reveal in"); card.style.setProperty("--i", i);
    const head = el("button", "ch-head");
    head.innerHTML = `<span><span class="ch-title">${ch[0]}</span>${ch[2] ? `<span class="ch-own" style="display:block">${ch[2]}</span>` : ""}</span><span class="ch-go">${ARROW}</span>`;
    head.setAttribute("aria-label", `فتح ${ch[0]}`);
    head.onclick = () => openViewer(ch[1]);
    const chips = el("div", "chips");
    ch[3].forEach(it => {
      const c = el("button", "chip" + (term && norm(it[0]).includes(term) ? " hit" : ""), `${it[0]}<small>${AR(it[1])}</small>`);
      c.onclick = () => openViewer(it[1]);
      chips.appendChild(c);
    });
    card.append(head); if (ch[3].length) card.append(chips); else head.style.marginBottom = "0";
    return card;
  }
  function render() {
    [...tabs.children].forEach(b => b.setAttribute("aria-selected", b.dataset.id === active && !q.value));
    toc.innerHTML = "";
    const term = norm(q.value);
    if (term) {
      let n = 0;
      S.parts.forEach(pt => pt.chapters.forEach(ch => {
        const match = ch[3].some(it => norm(it[0]).includes(term)) || norm(ch[0]).includes(term);
        if (match) toc.appendChild(chapterCard([`${ch[0]}`, ch[1], `${pt.title}${ch[2] ? " · " + ch[2] : ""}`, ch[3]], n++, term));
      }));
      none.hidden = n > 0;
    } else {
      none.hidden = true;
      parts.find(p => p.id === active).chapters.forEach((ch, i) => toc.appendChild(chapterCard(ch, i)));
    }
  }
  q.addEventListener("input", render);
  render();

  /* ===== الفريق ===== */
  const grid = $("#teamGrid");
  const LI = '<svg viewBox="0 0 24 24"><path d="M20.4 20.5h-3.6v-5.6c0-1.3 0-3-1.8-3s-2.1 1.4-2.1 2.9v5.7H9.4V9h3.4v1.6c.5-.9 1.6-1.8 3.4-1.8 3.6 0 4.3 2.4 4.3 5.5v6.2zM5.3 7.4a2.1 2.1 0 1 1 0-4.2 2.1 2.1 0 0 1 0 4.2zM7.1 20.5H3.6V9h3.5v11.5z"/></svg>';
  S.team.forEach(m => {
    const li = el("li", "member reveal");
    const inner = `<div class="ph">${m.photo ? `<img src="${m.photo}" alt="صورة ${m.name}" loading="lazy">` : m.name.split(" ")[0][0] + (m.name.split(" ")[1] || "")[0]}</div>
      <div class="m-name">${m.name}</div><div class="m-role">${m.role}</div>
      <span class="m-in${m.linkedin ? "" : " off"}">${LI}${m.linkedin ? "لينكدإن" : "الحساب قريباً"}</span>`;
    if (m.linkedin) {
      const a = el("a", "member-a", inner); a.href = m.linkedin; a.target = "_blank"; a.rel = "noopener noreferrer";
      a.setAttribute("aria-label", `${m.name} على لينكدإن`); li.appendChild(a);
    } else li.appendChild(el("div", "member-a", inner));
    grid.appendChild(li);
  });

  /* ===== العارض ===== */
  const V = $("#viewer"), stage = $("#vStage"), strip = $("#vStrip"), panel = $("#vPanel");
  const img = new Image(); img.alt = ""; img.draggable = false; stage.appendChild(img);
  let cur = 1, isOpen = false, built = false, lastFocus = null;

  function buildStrip() {
    if (built) return; built = true;
    for (let p = 1; p <= TOTAL; p++) {
      const b = el("button"); b.dataset.p = p; b.setAttribute("aria-label", `الشريحة ${p}`);
      const i = new Image(); i.loading = "lazy"; i.decoding = "async"; i.src = thumb(p); i.alt = "";
      b.appendChild(i); b.onclick = () => setPage(p);
      strip.appendChild(b);
    }
    const t = $("#vToc");
    S.parts.forEach(pt => {
      t.appendChild(el("div", "vt-part", pt.title));
      pt.chapters.forEach(ch => {
        const c = el("button", "vt-ch", ch[0]); c.dataset.p = ch[1]; c.onclick = () => { setPage(ch[1]); panelOpen(false); };
        t.appendChild(c);
        ch[3].forEach(it => {
          if (it[1] === ch[1]) return;
          const b = el("button", "vt-it", `<span>${it[0]}</span><small>${AR(it[1])}</small>`); b.dataset.p = it[1];
          b.onclick = () => { setPage(it[1]); panelOpen(false); };
          t.appendChild(b);
        });
      });
    });
  }
  function preload(p) { [p + 1, p - 1, p + 2].forEach(n => { if (n >= 1 && n <= TOTAL) { const i = new Image(); i.src = slide(n); } }); }
  function setPage(p, push = true) {
    p = Math.max(1, Math.min(TOTAL, p)); cur = p;
    stage.classList.add("loading");
    img.onload = () => stage.classList.remove("loading");
    img.src = slide(p);
    const w = where(p);
    img.alt = `${w.chapter} — ${w.title}، الشريحة ${p}`;
    $("#vChapter").textContent = w.chapter; $("#vItem").textContent = w.kind === "it" && w.title !== w.chapter ? w.title : w.part;
    $("#vCount").textContent = `${p} / ${TOTAL}`;
    $("#vPrev").disabled = $("#vPrev2").disabled = p === 1; $("#vNext").disabled = $("#vNext2").disabled = p === TOTAL;
    $("#vCnt2").textContent = `${p} / ${TOTAL}`; $("#vBar").style.width = `${(p / TOTAL) * 100}%`;
    strip.querySelectorAll("[aria-current]").forEach(b => b.removeAttribute("aria-current"));
    const tb = strip.querySelector(`[data-p="${p}"]`);
    if (tb) { tb.setAttribute("aria-current", "true"); strip.scrollTo({ left: tb.offsetLeft - strip.clientWidth / 2 + tb.clientWidth / 2 + 0, behavior: "smooth" }); }
    $("#vToc").querySelectorAll(".cur").forEach(b => b.classList.remove("cur"));
    const cands = [...$("#vToc").querySelectorAll("[data-p]")].filter(b => +b.dataset.p <= p);
    const last = cands[cands.length - 1]; if (last) { last.classList.add("cur"); }
    zoom(false); preload(p);
    if (push && isOpen) history.replaceState(null, "", `#/s/${p}`);
  }
  function openViewer(p) {
    lastFocus = document.activeElement; buildStrip();
    isOpen = true; V.hidden = false; document.body.classList.add("lock");
    setPage(p || 1); setRot(rot); maybeHint();
    $("#vClose").focus({ preventScroll: true });
  }
  function closeViewer() {
    if (!isOpen) return; isOpen = false; V.hidden = true; document.body.classList.remove("lock");
    panelOpen(false); if (document.fullscreenElement) document.exitFullscreen();
    history.replaceState(null, "", location.pathname + location.search);
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }
  const panelOpen = on => { panel.classList.toggle("open", on); $("#vMenu").setAttribute("aria-expanded", on); $("#vMenu").setAttribute("aria-pressed", on); };
  function zoom(on) {
    const z = on ?? !stage.classList.contains("zoomed");
    stage.classList.toggle("zoomed", z); $("#vZoom").setAttribute("aria-pressed", z);
    if (z) requestAnimationFrame(() => { stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / 2 * (document.dir === "rtl" ? 1 : 1); });
  }
  let rot = sessionStorage.getItem("rot") === "1";
  function fitRot() {
    if (!rot) { img.style.width = ""; return; }
    const w = Math.min(stage.clientHeight - 6, (stage.clientWidth - 6) * 16 / 9);
    img.style.width = Math.max(100, w) + "px"; img.style.height = "auto";
  }
  function setRot(on) {
    rot = on; sessionStorage.setItem("rot", on ? "1" : "0");
    if (on) zoom(false);
    stage.classList.toggle("rot", on); $("#vRot").setAttribute("aria-pressed", on); fitRot();
  }
  addEventListener("resize", () => { if (isOpen) fitRot(); });
  $("#vRot").onclick = () => { setRot(!rot); $("#vHint").hidden = true; };
  $("#vHintGo").onclick = () => { setRot(true); $("#vHint").hidden = true; };
  $("#vHintX").onclick = () => { $("#vHint").hidden = true; sessionStorage.setItem("hint", "1"); };
  function maybeHint() {
    const portrait = matchMedia("(orientation: portrait) and (max-width: 700px)").matches;
    if (portrait && !rot && !sessionStorage.getItem("hint")) {
      sessionStorage.setItem("hint", "1"); const h = $("#vHint"); h.hidden = false; setTimeout(() => { h.hidden = true; }, 9000);
    }
  }
  function toast(t) { const e = $("#toast"); e.textContent = t; e.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("show"), 1800); }

  document.querySelectorAll("[data-open]").forEach(b => b.addEventListener("click", () => openViewer(+b.dataset.open)));
  $("#vClose").onclick = closeViewer;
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
    if (k === "Escape") { panel.classList.contains("open") ? panelOpen(false) : closeViewer(); }
    else if (k === "ArrowLeft" || k === "PageDown" || k === " ") { e.preventDefault(); setPage(cur + 1); }
    else if (k === "ArrowRight" || k === "PageUp") { e.preventDefault(); setPage(cur - 1); }
    else if (k === "Home") setPage(1); else if (k === "End") setPage(TOTAL);
    else if (k === "f" || k === "F") $("#vFull").click();
    else if (k === "z" || k === "Z") zoom();
    else if (k === "Tab") { /* حصر التركيز داخل العارض */
      const f = [...V.querySelectorAll("button:not([disabled])")].filter(b => b.offsetParent !== null);
      if (!f.length) return; const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
  });
  /* السحب باللمس */
  let tx = 0, ty = 0;
  stage.addEventListener("touchstart", e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  stage.addEventListener("touchend", e => {
    if (stage.classList.contains("zoomed")) return;
    const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (stage.classList.contains("rot")) { if (Math.abs(dy) > 50 && Math.abs(dy) > Math.abs(dx) * 1.4) setPage(dy > 0 ? cur + 1 : cur - 1); }
    else if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) setPage(dx > 0 ? cur + 1 : cur - 1);
  }, { passive: true });

  /* رابط مباشر لشريحة */
  const fromHash = () => { const m = location.hash.match(/^#(?:\/s\/|s=)(\d+)/); if (m) openViewer(+m[1]); };
  addEventListener("hashchange", () => { const m = location.hash.match(/^#(?:\/s\/|s=)(\d+)/); if (m && !isOpen) openViewer(+m[1]); });
  fromHash();

  /* ظهور تدريجي وحجم صورة الواجهة */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .12 });
  document.querySelectorAll(".reveal").forEach(n => io.observe(n));
  const shot = $(".hero-shot");
  const onScroll = () => {
    const r = shot.getBoundingClientRect(), vh = innerHeight;
    const t = Math.min(1, Math.max(0, (vh - r.top) / (vh * .9)));
    shot.style.setProperty("--s", (.94 + .06 * t).toFixed(3));
  };
  const bg = $("#bgImg");
  const moveBg = () => {
    const max = document.documentElement.scrollHeight - innerHeight; if (max <= 0) return;
    const t = scrollY / max, over = Math.max(0, bg.offsetHeight - innerHeight);
    bg.style.transform = `translate3d(-50%, ${(-(0.30 + 0.70 * t) * over).toFixed(1)}px, 0)`;
  };
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) { addEventListener("scroll", moveBg, { passive: true }); addEventListener("resize", moveBg); bg.addEventListener("load", moveBg); moveBg(); }
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) { addEventListener("scroll", onScroll, { passive: true }); onScroll(); }
})();
