(() => {
  const S = window.SITE, list = S.posters || [];
  const $ = s => document.querySelector(s);
  const grid = $("#pGrid"); if (!grid) return;
  list.forEach(p => {
    const li = document.createElement("li");
    li.className = "reveal in";
    li.innerHTML = `<button class="pcard${p.wide ? " wide" : ""}" data-id="${p.id}">
      <span class="pcard-img"><img src="posters/${p.id}/preview.webp?v=${S.pv || 1}" alt="بوستر ${p.title}" loading="lazy" width="${p.pw}" height="${p.ph}"><span class="pcard-open">فتح بالدقة الكاملة</span></span>
      <span class="pcard-t">${p.title}</span><span class="pcard-s">${p.sub || ""}</span></button>`;
    grid.appendChild(li);
  });
  if (!list.length) { const sec = $("#posters"); if (sec) sec.hidden = true; const a = document.querySelector('a[href="#posters"]'); if (a) a.hidden = true; return; }

  const pv = $("#pv"), stage = $("#pvStage"), world = $("#pvWorld"), zlab = $("#pvZoom"), hint = $("#pvHint");
  const DPR = Math.min(window.devicePixelRatio || 1, 3);
  let meta = null, cur = null, s = 1, tx = 0, ty = 0, minS = .1, maxS = 4, lastFocus = null, tiles = new Map(), raf = 0;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function fitScale() { const r = stage.getBoundingClientRect(); return Math.min(r.width / meta.w, r.height / meta.h) * .98; }
  function clampPos() {
    const r = stage.getBoundingClientRect(), w = meta.w * s, h = meta.h * s, m = 60;
    tx = w <= r.width ? (r.width - w) / 2 : clamp(tx, r.width - w - m, m);
    ty = h <= r.height ? (r.height - h) / 2 : clamp(ty, r.height - h - m, m);
  }
  function schedule() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(); }); }
  function render() {
    clampPos();
    world.style.transform = `translate(${tx}px,${ty}px) scale(${s})`;
    zlab.textContent = Math.round(s * DPR * 100) + "٪";
    const need = Math.min(meta.maxLevel, Math.max(0, meta.maxLevel + Math.ceil(Math.log2(Math.max(s * DPR, 1e-6)) - 1e-6)));
    const L = need, k = Math.pow(2, meta.maxLevel - L), ts = meta.tile * k;
    const r = stage.getBoundingClientRect();
    const x0 = Math.max(0, -tx / s), y0 = Math.max(0, -ty / s), x1 = Math.min(meta.w, (r.width - tx) / s), y1 = Math.min(meta.h, (r.height - ty) / s);
    const want = new Set();
    for (let yy = Math.floor(y0 / ts); yy <= Math.floor((y1 - 1) / ts); yy++)
      for (let xx = Math.floor(x0 / ts); xx <= Math.floor((x1 - 1) / ts); xx++) {
        const key = `${L}/${xx}_${yy}`; want.add(key);
        if (!tiles.has(key)) {
          const im = new Image(); im.decoding = "async";
          im.style.left = xx * ts + "px"; im.style.top = yy * ts + "px";
          im.style.width = Math.min(ts, meta.w - xx * ts) + "px"; im.style.height = Math.min(ts, meta.h - yy * ts) + "px";
          im.style.opacity = 0; im.style.transition = "opacity .25s";
          im.onload = () => { im.style.opacity = 1; };
          im.src = `posters/${cur.id}/${key}.webp`; im.dataset.key = key;
          world.appendChild(im); tiles.set(key, im);
        }
      }
    tiles.forEach((im, key) => {
      if (!want.has(key)) {
        const lv = +key.split("/")[0];
        if (lv > L || !im.complete || (lv !== L && !isCovered(im))) { /* keep coarser tiles under finer ones until replaced */ }
        if (lv !== L) { if (lv > L) { /* finer than needed: drop */ im.remove(); tiles.delete(key); } else if (!visibleKeep(L, lv)) { im.remove(); tiles.delete(key); } }
        else { im.remove(); tiles.delete(key); }
      }
    });
  }
  const isCovered = () => true;
  const visibleKeep = (L, lv) => lv >= L - 3;
  function zoomAt(f, cx, cy) {
    const ns = clamp(s * f, minS, maxS), r = stage.getBoundingClientRect(), px = cx - r.left, py = cy - r.top;
    tx = px - (px - tx) * ns / s; ty = py - (py - ty) * ns / s; s = ns; schedule();
  }
  function setFit() { s = minS = fitScale(); const r = stage.getBoundingClientRect(); tx = (r.width - meta.w * s) / 2; ty = (r.height - meta.h * s) / 2; schedule(); }
  function set100() { const r = stage.getBoundingClientRect(); zoomAt((1 / DPR) / s, r.left + r.width / 2, r.top + r.height / 2); }

  async function open(id, push) {
    cur = list.find(p => p.id === id); if (!cur) return;
    lastFocus = document.activeElement;
    meta = await (await fetch(`posters/${id}/meta.json?v=${S.pv || 1}`)).json();
    $("#pvTitle").textContent = cur.title; $("#pvSub").textContent = cur.sub || "";
    pv.hidden = false; document.documentElement.style.overflow = "hidden";
    world.innerHTML = ""; tiles.clear();
    world.style.width = meta.w + "px"; world.style.height = meta.h + "px";
    const base = new Image(); base.src = `posters/${id}/preview.webp?v=${S.pv || 1}`; base.style.cssText = `left:0;top:0;width:${meta.w}px;height:${meta.h}px`; world.appendChild(base);
    maxS = 4; setFit(); hint.classList.remove("off"); setTimeout(() => hint.classList.add("off"), 3500);
    if (push !== false) history.replaceState(null, "", `#/p/${id}`);
    $("#pvClose").focus();
  }
  function close() {
    pv.hidden = true; document.documentElement.style.overflow = ""; world.innerHTML = ""; tiles.clear();
    if (location.hash.startsWith("#/p/")) history.replaceState(null, "", location.pathname + location.search + "#posters");
    if (lastFocus) lastFocus.focus();
  }
  grid.addEventListener("click", e => { const b = e.target.closest(".pcard"); if (b) open(b.dataset.id); });
  $("#pvClose").onclick = close;
  $("#pvIn").onclick = () => { const r = stage.getBoundingClientRect(); zoomAt(1.6, r.left + r.width / 2, r.top + r.height / 2); };
  $("#pvOut").onclick = () => { const r = stage.getBoundingClientRect(); zoomAt(1 / 1.6, r.left + r.width / 2, r.top + r.height / 2); };
  $("#pvFit").onclick = setFit; $("#pv100").onclick = set100;
  stage.addEventListener("wheel", e => { e.preventDefault(); zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0018)), e.clientX, e.clientY); }, { passive: false });
  stage.addEventListener("dblclick", e => { const fit = fitScale(); if (s < fit * 1.6) zoomAt((1 / DPR) / s, e.clientX, e.clientY); else setFit(); });
  const ptr = new Map(); let pd = 0, pc = null;
  stage.addEventListener("pointerdown", e => { stage.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); stage.classList.add("drag"); hint.classList.add("off"); if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pd = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  stage.addEventListener("pointermove", e => {
    if (!ptr.has(e.pointerId)) return;
    const old = ptr.get(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 1) { tx += e.clientX - old[0]; ty += e.clientY - old[1]; schedule(); }
    else if (ptr.size === 2) {
      const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pd) zoomAt(d / pd, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pd = d;
    }
  });
  const up = e => { ptr.delete(e.pointerId); pd = 0; if (!ptr.size) stage.classList.remove("drag"); };
  stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
  addEventListener("keydown", e => {
    if (pv.hidden) return; const r = stage.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    if (e.key === "Escape") close(); else if (e.key === "+" || e.key === "=") zoomAt(1.4, cx, cy); else if (e.key === "-") zoomAt(1 / 1.4, cx, cy);
    else if (e.key === "ArrowLeft") { tx += 80; schedule(); } else if (e.key === "ArrowRight") { tx -= 80; schedule(); }
    else if (e.key === "ArrowUp") { ty += 80; schedule(); } else if (e.key === "ArrowDown") { ty -= 80; schedule(); }
  });
  addEventListener("resize", () => { if (!pv.hidden && meta) { const wasFit = Math.abs(s - minS) < 1e-6; minS = fitScale(); if (wasFit) setFit(); else schedule(); } });
  const m = location.hash.match(/^#\/p\/(.+)$/); if (m) open(decodeURIComponent(m[1]), false);
})();
