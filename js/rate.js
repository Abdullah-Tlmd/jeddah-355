/* التقييم: سؤال واحد في كل خطوة. الأسئلة والمعرّفات هي نفسها في النموذج الأصلي، ويُحفظ المسوّدة محلياً */
(() => {
  const J = window.JD, R = J.S.rate;
  const $ = (s, r = document) => r.querySelector(s);
  const rt = $("#rt"), body = $("#rtBody"), back = $("#rtBack"), next = $("#rtNext"), prog = $("#rtProg"), nEl = $("#rtN"), fail = $("#rtFail");
  const WORDS = ["ضعيف", "مقبول", "جيد", "جيد جداً", "ممتاز"];
  const STEPS = [{ t: "rel", q: R.relation.q, entry: R.relation.entry, opts: R.relation.options }]
    .concat(R.scales.map(s => ({ t: "sc", q: s.q, entry: s.entry })))
    .concat([{ t: "note", q: R.note.q, entry: R.note.entry }]);
  const N = STEPS.length;
  let step = 0, ans = {}, sending = false, done = false, from = null;
  try { const d = JSON.parse(localStorage.getItem("jd2.rate") || "null"); if (d && d.a) { ans = d.a; step = Math.min(d.s || 0, N - 1); } } catch (e) {}
  const save = () => { try { localStorage.setItem("jd2.rate", JSON.stringify({ a: ans, s: step })); } catch (e) {} };
  const answered = i => STEPS[i].t === "note" ? true : ans[STEPS[i].entry] != null;
  const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8 6.8 19.6l1-5.8-4.2-4.1 5.8-.8L12 3.6z"/></svg>';

  function drawProg() {
    prog.innerHTML = ""; prog.setAttribute("role", "group"); prog.setAttribute("aria-label", "مراحل التقييم");
    STEPS.forEach((s, i) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "seg" + (i < step ? " done" : "") + (i === step ? " now" : "");
      b.setAttribute("aria-label", `السؤال ${i + 1} من ${N}`); b.setAttribute("aria-current", i === step ? "step" : "false");
      b.disabled = i > step && !answered(i - 1); b.onclick = () => go(i); prog.appendChild(b);
    });
    nEl.textContent = `${step + 1} / ${N}`;
  }
  function draw() {
    const s = STEPS[step]; fail.hidden = true; body.classList.remove("in"); void body.offsetWidth; body.classList.add("in");
    let h = `<h2 class="rt-q" id="rtTitle" tabindex="-1">${s.q}</h2>`;
    if (s.t === "rel") h += `<div class="rt-opts" role="radiogroup" aria-labelledby="rtTitle">${s.opts.map(o => `<button type="button" class="rt-o${ans[s.entry] === o ? " on" : ""}" role="radio" aria-checked="${ans[s.entry] === o}" data-v="${o}">${o}</button>`).join("")}</div>`;
    else if (s.t === "sc") h += `<div class="rt-sc" role="radiogroup" aria-labelledby="rtTitle">${[1, 2, 3, 4, 5].map(v => `<button type="button" class="rt-s${ans[s.entry] >= v ? " on" : ""}${ans[s.entry] === v ? " pick" : ""}" role="radio" aria-checked="${ans[s.entry] === v}" data-v="${v}" aria-label="${v} من 5، ${WORDS[v - 1]}">${STAR}<b>${v}</b></button>`).join("")}</div><p class="rt-w" aria-live="polite">${ans[s.entry] ? `${ans[s.entry]} · ${WORDS[ans[s.entry] - 1]}` : "اختر درجة من 1 إلى 5"}</p><div class="rt-ends"><span>1 · ${WORDS[0]}</span><span>5 · ${WORDS[4]}</span></div>`;
    else h += `<label class="sr" for="rtNote">${s.q}</label><textarea id="rtNote" rows="5" maxlength="1500" placeholder="اكتب ملاحظتك هنا (اختياري)">${(ans[s.entry] || "").replace(/</g, "&lt;")}</textarea>`;
    body.innerHTML = h;
    back.hidden = step === 0; next.textContent = step === N - 1 ? (sending ? "جارٍ الإرسال…" : "إرسال التقييم") : "التالي";
    next.disabled = !answered(step) || sending; next.classList.toggle("send", step === N - 1);
    drawProg(); save();
    const t = $("#rtNote"); if (t) t.addEventListener("input", () => { ans[s.entry] = t.value; save(); });
  }
  function go(i) { if (i < 0 || i >= N || sending) return; step = i; draw(); $("#rtTitle").focus({ preventScroll: true }); }
  body.addEventListener("click", e => {
    const b = e.target.closest("[data-v]"); if (!b) return; const s = STEPS[step];
    ans[s.entry] = s.t === "sc" ? +b.dataset.v : b.dataset.v; draw();
    if (step < N - 1) setTimeout(() => { if (rt.hidden || STEPS[step] !== s) return; go(step + 1); }, 320);
  });
  back.onclick = () => go(step - 1);
  next.onclick = () => { if (step < N - 1) go(step + 1); else submit(); };

  async function submit() {
    for (let i = 0; i < N; i++) if (!answered(i)) { go(i); return; }
    const fd = new FormData();
    STEPS.forEach(s => { const v = ans[s.entry]; if (v != null && String(v).trim() !== "") fd.append("entry." + s.entry, v); });
    fd.append("fvv", "1"); fd.append("pageHistory", "0");
    sending = true; draw(); fail.hidden = true;
    try { await fetch(R.action, { method: "POST", mode: "no-cors", body: fd }); sending = false; finish(); }
    catch (e) { sending = false; draw(); fail.hidden = false; }
  }
  function finish() {
    ans = {}; step = 0; try { localStorage.removeItem("jd2.rate"); } catch (e) {}
    done = true; prog.innerHTML = ""; nEl.textContent = ""; back.hidden = true; next.hidden = true;
    body.classList.remove("in"); void body.offsetWidth; body.classList.add("in");
    body.innerHTML = `<div class="rt-done"><div class="rt-check" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div><h2 class="rt-q" id="rtTitle" tabindex="-1">شكراً لك</h2><p>تم إرسال تقييمك، ورأيك يساعدنا على تطوير العمل.</p><div class="rt-acts"><button type="button" class="btn-c" data-go="posters">العودة إلى اللوحات</button><button type="button" class="btn-c line" data-go="deck">تصفّح العرض</button></div></div>`;
    $("#rtTitle").focus({ preventScroll: true });
  }
  body.addEventListener("click", e => {
    const g = e.target.closest("[data-go]"); if (!g) return; close(); J.enter && J.enter();
    if (g.dataset.go === "posters") document.getElementById("posters").scrollIntoView({ behavior: "smooth" }); else J.openDeck && J.openDeck();
  });

  function open() {
    from = document.activeElement; rt.hidden = false; document.body.classList.add("lock"); next.hidden = false; done = false;
    history.replaceState(null, "", "#/rate"); draw(); $("#rtTitle").focus({ preventScroll: true });
  }
  function close() {
    rt.hidden = true; document.body.classList.remove("lock");
    if (location.hash === "#/rate") history.replaceState(null, "", location.pathname + location.search);
    if (from && from.focus) from.focus({ preventScroll: true });
  }
  $("#rtClose").onclick = close;
  addEventListener("keydown", e => { if (e.key === "Escape" && !rt.hidden) close(); });
  J.openRate = open; J.closeRate = close;
  if (location.hash === "#/rate") open();
})();
