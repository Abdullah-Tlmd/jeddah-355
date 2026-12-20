/* نموذج البيانات: مصدر واحد (data.js) تُشتق منه البنود والأقسام والنطاقات */
(() => {
  const S = window.SITE, TOTAL = S.total;
  const META = {
    hani:      { icon: "land",    short: "استعمالات الأراضي" },
    abdulelah: { icon: "people",  short: "السكان والإسكان" },
    "eyad-s":  { icon: "center",  short: "المركز وأنشطة المدينة", full: "المركز وأنشطة المدينة" },
    musab:     { icon: "transit", short: "النقل والمرور" },
    mohammed:  { icon: "school",  short: "التعليم والصحة", full: "الخدمات التعليمية والصحية" },
    faisal:    { icon: "mosque",  short: "الخدمات المجتمعية" },
    "eyad-d":  { icon: "palm",    short: "الحدائق والفراغات", full: "الحدائق والفراغات المفتوحة" },
    ammar:     { icon: "water",   short: "المياه والنفايات", full: "المياه والصرف الصحي والنفايات" },
    abdullah:  { icon: "energy",  short: "الكهرباء والبيئة", full: "الكهرباء والاتصالات والسيول والبيئة" },
    basim:     { icon: "roshan",  short: "الطابع العمراني" }
  };
  const PART_LABEL = { analysis: "الوضع الراهن والتحليل", solutions: "الحلول الاستراتيجية التفصيلية" };
  const pad = n => String(n).padStart(3, "0");
  const rv = p => { const r = (S.rev && S.rev[p]) || 0, v = p >= 312 ? (S.ver || 0) : 0; return (r || v) ? `?r=${v}.${r}` : ""; };
  const slide = p => `../slides/${pad(p)}.webp${rv(p)}`;
  const thumb = p => `../thumbs/${pad(p)}.webp${rv(p)}`;

  const chapPages = [...new Set(S.parts.flatMap(pt => pt.chapters.map(c => c[1])))].sort((a, b) => a - b);
  const nextChapter = p => chapPages.find(x => x > p) || TOTAL + 1;

  function chapterModel(c) {
    const items = c[3].map(it => ({ title: it[0], page: it[1] }));
    return { title: c[0], page: c[1], end: nextChapter(c[1]) - 1, owner: c[2], items };
  }
  function section(m, partId) {
    const pt = S.parts.find(p => p.id === partId);
    const chs = pt.chapters.filter(c => c[2] === m.name).map(chapterModel);
    if (!chs.length) return null;
    const start = Math.min(...chs.map(c => c.page)), end = Math.max(...chs.map(c => c.end));
    return { kind: partId, label: PART_LABEL[partId], start, end, count: end - start + 1, chapters: chs, cover: start };
  }
  const items = S.team.map((m, i) => {
    const meta = META[m.id];
    return { i, id: m.id, name: m.name, role: m.role, linkedin: m.linkedin, photo: "../" + m.photo,
      icon: meta.icon, short: meta.short, title: meta.full || m.role,
      analysis: section(m, "analysis"), solutions: section(m, "solutions") };
  });
  const byId = Object.fromEntries(items.map(x => [x.id, x]));

  /* النطاق الذي تقع فيه شريحة، لمعرفة صاحبها وقسمها */
  function rangeOf(p) {
    for (const it of items) for (const k of ["analysis", "solutions"]) {
      const s = it[k]; if (s && p >= s.start && p <= s.end) return { member: it, kind: k, start: s.start, end: s.end, label: s.label, sec: s };
    }
    return null;
  }
  /* ترتيب خطي لعنوان الشريحة الحالية */
  const flat = [];
  S.parts.forEach(pt => pt.chapters.forEach(ch => {
    flat.push({ kind: "ch", part: pt.title, chapter: ch[0], page: ch[1], title: ch[0] });
    ch[3].forEach(it => flat.push({ kind: "it", part: pt.title, chapter: ch[0], page: it[1], title: it[0] }));
  }));
  flat.sort((a, b) => a.page - b.page || (a.kind === "ch" ? -1 : 1));
  const where = p => { let r = flat[0]; for (const f of flat) { if (f.page <= p) r = f; else break; } return r; };

  window.JD = { S, TOTAL, items, byId, rangeOf, where, slide, thumb, flat, PART_LABEL, pad };
})();
