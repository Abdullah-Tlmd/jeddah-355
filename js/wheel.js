/* الحلقة: عجلة حقيقية على دائرة، البند النشط في المنتصف والشخص تحته على المحور نفسه.
   مصدر الحالة الوحيد: pos (عدد عشري). النشط = أقرب عدد صحيح. */
(() => {
  const J = window.JD, items = J.items, n = items.length;
  const $ = (s, r = document) => r.querySelector(s);
  const wheel = $("#wheel"), host = $("#wheelItems"), ring = $("#ring"), person = $("#person"), swap = $("#pSwap");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mod = (a, m) => ((a % m) + m) % m;
  const AR = x => String(x).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);

  /* العناصر */
  const btns = items.map(it => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "wi"; b.dataset.i = it.i;
    b.setAttribute("aria-label", `${it.title}، ${it.name}`);
    b.innerHTML = `<span class="wi-c">${jdIcon(it.icon)}</span><span class="wi-l">${it.short}</span>`;
    host.appendChild(b); return b;
  });
  const ph = new Image(); items.forEach(it => { const i = new Image(); i.src = it.photo; });

  /* الهندسة */
  let cfg = null, W = 0;
  function geometry() {
    W = wheel.clientWidth;
    const mob = W < 700;
    const size = mob ? 76 : 84, top = mob ? 6 : 8;
    const R = mob ? Math.min(190, W * .5) : Math.min(560, W * .38);
    const step = mob ? 32 : 20, K = mob ? 2 : 3;
    cfg = { mob, size, top, R, step, K, px: R * step * Math.PI / 180 };
    const rad = s => s * Math.PI / 180, y = d => top + size / 2 + R * (1 - Math.cos(rad(step * d)));
    const sc = d => Math.max(.42, 1 - .26 * Math.abs(d));
    const lowest = y(K) + size * sc(K) / 2 + (mob ? 6 : 22);
    const titleY = Math.max(top + size + (mob ? 14 : 30), y(1) + size * sc(1) / 2 + (mob ? 8 : 28));
    wheel.style.height = Math.ceil(lowest) + "px";
    person.style.marginTop = Math.round(titleY - lowest) + "px";
    ring.setAttribute("viewBox", `0 0 ${W} ${Math.ceil(lowest)}`);
    ring.innerHTML = `<circle cx="${W / 2}" cy="${top + size / 2 + R}" r="${R}" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="2 9" stroke-linecap="round"/>`;
    host.style.setProperty("--wi", size + "px");
  }

  let pos = 0, target = null, dragging = false, raf = 0, last = 0, idx = -1, vel = 0;
  function layout() {
    const { size, top, R, step, K } = cfg, cx = W / 2;
    const cur = mod(Math.round(pos), n);
    for (let i = 0; i < n; i++) {
      let d = mod(i - pos + n / 2, n) - n / 2;            // أقرب مسافة على الدائرة
      const ad = Math.abs(d), th = d * step * Math.PI / 180;
      const x = cx - R * Math.sin(th), y = top + size / 2 + R * (1 - Math.cos(th));
      const s = Math.max(.42, 1 - .26 * ad);
      const o = ad > K + .6 ? 0 : Math.min(1, 1.32 - ad * .3);
      const b = btns[i];
      b.style.transform = `translate3d(${(x - size / 2).toFixed(1)}px,${(y - size / 2).toFixed(1)}px,0) scale(${s.toFixed(3)})`;
      b.style.opacity = o.toFixed(2); b.style.zIndex = 100 - Math.round(ad * 10);
      b.style.visibility = o <= 0 ? "hidden" : "visible";
      b.classList.toggle("on", i === cur); b.classList.toggle("near", ad < 1.5 && i !== cur);
      b.tabIndex = i === cur ? 0 : -1;
      if (i === cur) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
    }
    if (cur !== idx) { const dir = idx < 0 ? 0 : (shortest(idx, cur) > 0 ? 1 : -1); idx = cur; renderPerson(items[cur], dir); }
  }
  const shortest = (from, to) => mod(to - from + n / 2, n) - n / 2;

  function tick(t) {
    const dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
    if (!dragging && target != null) {
      pos += (target - pos) * (1 - Math.exp(-dt * 11));
      if (Math.abs(target - pos) < .002) { pos = target; target = null; settle(); }
    }
    layout();
    raf = (dragging || target != null) ? requestAnimationFrame(tick) : 0;
  }
  const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  function goTo(i, instant) {
    const base = Math.round(pos), t = base + shortest(mod(base, n), i);
    if (instant || reduce) { pos = t; target = null; layout(); settle(); } else { target = t; kick(); }
  }
  function settle() {
    pos = Math.round(pos);                                  // يمنع تراكم الكسور
    try { sessionStorage.setItem("jd2.m", items[mod(pos, n)].id); } catch (e) {}
    if (!location.hash || location.hash.startsWith("#/m/")) history.replaceState(null, "", location.pathname + location.search + "#/m/" + items[mod(pos, n)].id);
  }

  /* الشخص: يُعاد رسمه كاملاً بالتزامن مع تغيّر البند النشط */
  function renderPerson(it, dir) {
    $("#pItem").textContent = it.title;
    const p = $("#pPhoto"); p.src = it.photo; p.alt = `صورة ${it.name}`;
    $("#pName").textContent = it.name;
    const li = $("#pLi"); li.href = it.linkedin; li.setAttribute("aria-label", `حساب ${it.name} في لينكدإن، يفتح في تبويب جديد`);
    const w = $("#pWorks"); w.innerHTML = "";
    ["analysis", "solutions"].forEach(k => {
      const s = it[k]; if (!s) return;
      const b = document.createElement("button"); b.type = "button"; b.className = "work " + k;
      const nc = s.chapters.length, extra = nc > 1 ? ` · ${nc === 2 ? "فصلان" : AR(nc) + " فصول"}` : "";
      b.innerHTML = `<span class="work-img"><img src="${J.thumb(s.cover)}" alt="" width="480" height="270"></span><span class="work-k">${k === "solutions" ? "الحلول التفصيلية" : s.label}</span><span class="work-m">${AR(s.count)} ${s.count > 10 ? "شريحة" : "شرائح"}${extra}</span>`;
      b.setAttribute("aria-label", `${s.label} لدى ${it.name}، ${s.count} شريحة`);
      b.onclick = () => { J.viewer.openRange(it, k); };
      w.appendChild(b);
    });
    swap.classList.remove("swap-l", "swap-r"); void swap.offsetWidth;
    if (dir && !reduce) swap.classList.add(dir > 0 ? "swap-l" : "swap-r");
  }

  /* السحب والزخم */
  let sx = 0, sp = 0, moved = false, tLast = 0, justDragged = false, pid = null, samples = [];
  wheel.addEventListener("pointerdown", e => {
    if (e.button > 0 || e.target.closest(".wnav")) return;
    sx = e.clientX; sp = pos; moved = false; pid = e.pointerId; samples = [[performance.now(), pos]];
  });
  wheel.addEventListener("pointermove", e => {
    if (pid !== e.pointerId) return;
    const dx = e.clientX - sx;
    if (!moved && Math.abs(dx) > 7) { moved = true; dragging = true; target = null; try { wheel.setPointerCapture(pid); } catch (er) {} wheel.classList.add("drag"); kick(); }
    if (!moved) return;
    pos = sp + dx / cfg.px; samples.push([performance.now(), pos]); if (samples.length > 6) samples.shift();
  });
  const end = e => {
    if (pid !== e.pointerId) return; pid = null;
    if (!moved) return;
    dragging = false; wheel.classList.remove("drag"); justDragged = true; setTimeout(() => justDragged = false, 60);
    const a = samples[0], b = samples[samples.length - 1], dt = (b[0] - a[0]) / 1000;
    vel = dt > 0 ? (b[1] - a[1]) / dt : 0;
    const t = Math.round(pos + Math.max(-3, Math.min(3, vel * .15)));
    if (reduce) { pos = t; target = null; layout(); settle(); } else { target = t; kick(); }
  };
  wheel.addEventListener("pointerup", end); wheel.addEventListener("pointercancel", end);
  wheel.addEventListener("click", e => {
    if (justDragged) { e.stopPropagation(); e.preventDefault(); return; }
    const b = e.target.closest(".wi"); if (b && +b.dataset.i !== mod(Math.round(pos), n)) goTo(+b.dataset.i);
  }, true);

  /* العجلة الأفقية فقط، حتى يبقى تمرير الصفحة عمودياً طبيعياً */
  let wt = 0;
  wheel.addEventListener("wheel", e => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault(); target = null; pos -= e.deltaX / cfg.px * .9; layout(); clearTimeout(wt);
    wt = setTimeout(() => { target = Math.round(pos); kick(); }, 110);
  }, { passive: false });

  const step = d => { const t = (target != null ? target : Math.round(pos)) + d; if (reduce) { pos = t; layout(); settle(); } else { target = t; kick(); } };
  $("#wNext").onclick = () => step(1); $("#wPrev").onclick = () => step(-1);
  addEventListener("keydown", e => {
    if (document.body.classList.contains("lock") || e.target.matches("input,textarea")) return;
    const ok = e.target === document.body || wheel.contains(e.target);
    if (!ok) return;
    if (e.key === "ArrowLeft") { e.preventDefault(); step(1); } else if (e.key === "ArrowRight") { e.preventDefault(); step(-1); }
  });

  addEventListener("resize", () => { geometry(); layout(); });
  geometry();
  const fromHash = () => { const m = location.hash.match(/^#\/m\/([\w-]+)/); return m && J.byId[m[1]] ? m[1] : null; };
  let first = fromHash(); try { first = first || sessionStorage.getItem("jd2.m"); } catch (e) {}
  first = J.byId[first] ? first : "hani";
  pos = J.byId[first].i; layout();

  J.wheel = { goTo: (id, inst) => { if (J.byId[id]) goTo(J.byId[id].i, inst); }, active: () => items[mod(Math.round(pos), n)], layout, get pos() { return pos; } };
  addEventListener("hashchange", () => { const m = fromHash(); if (m && m !== items[mod(Math.round(pos), n)].id) J.wheel.goTo(m); });
})();
