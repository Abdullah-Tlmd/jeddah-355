/* معرض اللوحات: شريط أفقي بنسب حقيقية، وعارض بلاطات عالي الدقة (تكبير وسحب) */
(() => {
  const J = window.JD, S = J.S, list = S.posters || [];
  const $ = s => document.querySelector(s);
  const gal = $("#gal"); if (!gal) return;
  const base = "../posters/";
  list.forEach((p, i) => {
    const b = document.createElement("button"); b.type = "button"; b.className = "gp" + (p.wide ? " wide" : ""); b.dataset.id = p.id;
    b.style.setProperty("--ar", (p.pw / p.ph).toFixed(4));
    b.innerHTML = `<span class="gp-img"><img src="${base}${p.id}/preview.webp?v=${S.pv || 1}" alt="لوحة ${p.title}" loading="${i < 2 ? "eager" : "lazy"}" width="${p.pw}" height="${p.ph}"></span><span class="gp-t">${p.title}</span><span class="gp-s">${p.sub || ""}</span><span class="gp-o">فتح بالدقة الكاملة</span>`;
    gal.appendChild(b);
  });
  if (!list.length) { const s = $("#posters"); if (s) s.hidden = true; return; }

  const pv = $("#pv"), stage = $("#pvStage"), world = $("#pvWorld"), zlab = $("#pvZoom"), hint = $("#pvHint");
  const DPR = Math.min(window.devicePixelRatio || 1, 3);
  let meta = null, cur = null, s = 1, tx = 0, ty = 0, minS = .1, maxS = 4, lastFocus = null, tiles = new Map(), raf = 0, token = 0;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fitScale = () => { const r = stage.getBoundingClientRect(); return Math.min(r.width / meta.w, r.height / meta.h) * .98; };
  function clampPos() {
    const r = stage.getBoundingClientRect(), w = meta.w * s, h = meta.h * s, m = 60;
    tx = w <= r.width ? (r.width - w) / 2 : clamp(tx, r.width - w - m, m);
    ty = h <= r.height ? (r.height - h) / 2 : clamp(ty, r.height - h - m, m);
  }
  const schedule = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(); }); };
  function render() {
    if (!meta) return; clampPos();
    world.style.transform = `translate(${tx}px,${ty}px) scale(${s})`;
    zlab.textContent = Math.round(s * DPR * 100) + "٪";
    const L = Math.min(meta.maxLevel, Math.max(0, meta.maxLevel + Math.ceil(Math.log2(Math.max(s * DPR, 1e-6)) - 1e-6)));
    const k = Math.pow(2, meta.maxLevel - L), ts = meta.tile * k, r = stage.getBoundingClientRect();
    const x0 = Math.max(0, -tx / s), y0 = Math.max(0, -ty / s), x1 = Math.min(meta.w, (r.width - tx) / s), y1 = Math.min(meta.h, (r.height - ty) / s);
    const want = new Set();
    for (let yy = Math.floor(y0 / ts); yy <= Math.floor((y1 - 1) / ts); yy++)
      for (let xx = Math.floor(x0 / ts); xx <= Math.floor((x1 - 1) / ts); xx++) {
        const key = `${L}/${xx}_${yy}`; want.add(key);
        if (!tiles.has(key)) {
          const im = new Image(); im.decoding = "async";
          im.style.left = xx * ts + "px"; im.style.top = yy * ts + "px";
          im.style.width = Math.min(ts, meta.w - xx * ts) + "px"; im.style.height = Math.min(ts, meta.h - yy * ts) + "px";
          im.style.opacity = 0; im.style.transition = "opacity .25s"; im.onload = () => { im.style.opacity = 1; };
          im.src = `${base}${cur.id}/${key}.webp`; world.appendChild(im); tiles.set(key, im);
        }
      }
    tiles.forEach((im, key) => { if (want.has(key)) return; const lv = +key.split("/")[0]; if (lv > L || lv < L - 3 || lv === L) { im.remove(); tiles.delete(key); } });
  }
  function zoomAt(f, cx, cy) { const ns = clamp(s * f, minS, maxS), r = stage.getBoundingClientRect(), px = cx - r.left, py = cy - r.top; tx = px - (px - tx) * ns / s; ty = py - (py - ty) * ns / s; s = ns; schedule(); }
  function setFit() { s = minS = fitScale(); const r = stage.getBoundingClientRect(); tx = (r.width - meta.w * s) / 2; ty = (r.height - meta.h * s) / 2; schedule(); }
  const set100 = () => { const r = stage.getBoundingClientRect(); zoomAt((1 / DPR) / s, r.left + r.width / 2, r.top + r.height / 2); };

  async function open(id, push) {
    const c = list.find(p => p.id === id); if (!c) return; cur = c; const my = ++token;
    if (pv.hidden) lastFocus = document.activeElement;
    const m = await (await fetch(`${base}${id}/meta.json?v=${S.pv || 1}`)).json(); if (my !== token) return; meta = m;
    $("#pvTitle").textContent = c.title; $("#pvSub").textContent = c.sub || "";
    pv.hidden = false; document.documentElement.style.overflow = "hidden";
    world.innerHTML = ""; tiles.clear(); world.style.width = meta.w + "px"; world.style.height = meta.h + "px";
    const b = new Image(); b.src = `${base}${id}/preview.webp?v=${S.pv || 1}`; b.style.cssText = `left:0;top:0;width:${meta.w}px;height:${meta.h}px`; world.appendChild(b);
    maxS = 4; setFit(); hint.classList.remove("off"); setTimeout(() => hint.classList.add("off"), 3500);
    if (push !== false) history.replaceState(null, "", `#/p/${id}`);
    $("#pvClose").focus({ preventScroll: true });
  }
  const sib = d => { const i = list.indexOf(cur); open(list[(i + d + list.length) % list.length].id); };
  function close() {
    pv.hidden = true; document.documentElement.style.overflow = ""; world.innerHTML = ""; tiles.clear(); meta = null; token++;
    history.replaceState(null, "", location.pathname + location.search + "#posters");
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  gal.addEventListener("click", e => { const b = e.target.closest(".gp"); if (b) open(b.dataset.id); });
  $("#pvClose").onclick = close; $("#pvPrev").onclick = () => sib(-1); $("#pvNext").onclick = () => sib(1);
  $("#pvIn").onclick = () => { const r = stage.getBoundingClientRect(); zoomAt(1.6, r.left + r.width / 2, r.top + r.height / 2); };
  $("#pvOut").onclick = () => { const r = stage.getBoundingClientRect(); zoomAt(1 / 1.6, r.left + r.width / 2, r.top + r.height / 2); };
  $("#pvFit").onclick = () => meta && setFit(); $("#pv100").onclick = () => meta && set100();
  stage.addEventListener("wheel", e => { if (!meta) return; e.preventDefault(); zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0018)), e.clientX, e.clientY); }, { passive: false });
  stage.addEventListener("dblclick", e => { if (!meta) return; const fit = fitScale(); if (s < fit * 1.6) zoomAt((1 / DPR) / s, e.clientX, e.clientY); else setFit(); });
  const ptr = new Map(); let pd = 0;
  stage.addEventListener("pointerdown", e => { stage.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); stage.classList.add("drag"); hint.classList.add("off"); if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pd = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  stage.addEventListener("pointermove", e => {
    if (!ptr.has(e.pointerId) || !meta) return;
    const old = ptr.get(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 1) { tx += e.clientX - old[0]; ty += e.clientY - old[1]; schedule(); }
    else if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) zoomAt(d / pd, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pd = d; }
  });
  const up = e => { ptr.delete(e.pointerId); pd = 0; if (!ptr.size) stage.classList.remove("drag"); };
  stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
  addEventListener("keydown", e => {
    if (pv.hidden || !meta) return; const r = stage.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    if (e.key === "Escape") close(); else if (e.key === "+" || e.key === "=") zoomAt(1.4, cx, cy); else if (e.key === "-") zoomAt(1 / 1.4, cx, cy);
    else if (e.key === "ArrowLeft") { tx += 80; schedule(); } else if (e.key === "ArrowRight") { tx -= 80; schedule(); }
    else if (e.key === "ArrowUp") { ty += 80; schedule(); } else if (e.key === "ArrowDown") { ty -= 80; schedule(); }
  });
  addEventListener("resize", () => { if (!pv.hidden && meta) { const was = Math.abs(s - minS) < 1e-6; minS = fitScale(); if (was) setFit(); else schedule(); } });
  const fromHash = () => { const m = location.hash.match(/^#\/p\/(.+)$/); if (m && pv.hidden) open(decodeURIComponent(m[1]), false); };
  addEventListener("hashchange", fromHash); fromHash();
})();
