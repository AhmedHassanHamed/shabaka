(function () {
  "use strict";
  const C = (window.CONFIG && window.CONFIG.chat) || {};
  const box = document.getElementById("rlist");
  if (!box || !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(C.url || "") || !C.anonKey) return;
  const U = C.url, K = C.anonKey, SK = "shabaka_chat";
  "use strict";
  const C = (window.CONFIG && window.CONFIG.chat) || {};
  const box = document.getElementById("rlist");
  if (!box || !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(C.url || "") || !C.anonKey) return;
  const U = C.url, K = C.anonKey, SK = "shabaka_chat";
  let lang = "ar";
  try { if (JSON.parse(localStorage.getItem("shabaka") || "{}").lang === "en") lang = "en"; } catch (e) {}
  const T = {
    ar: { cats: ["الاحترافية بالتعامل", "التواصل والمتابعة", "جودة العمل المسلَّم", "الخبرة بمجال المشروع", "التسليم في الموعد", "التعامل معنا مرّة أخرى"],
      none: "لا توجد تقييمات منشورة بعد. تظهر التقييمات هنا بعد مراجعتها فقط.", avg: "متوسط التقييم", cnt: (n) => (n === 1 ? "تقييم واحد" : n + " تقييمات"), reply: "رد شبكة", copy: "نسخ رابط التقييم", copied: "تم النسخ",
      fh: "قيّم مشروعك", fs: "استلمت مشروعك من شبكة؟ قيّمه هنا. يظهر تقييمك بعد مراجعتنا له.", name: "اسمك *", proj: "اسم المشروع (اختياري)", cm: "تعليقك * (5 أحرف على الأقل)", send: "إرسال التقييم",
      need: "اختر نجمة لكل بند واكتب اسمك وتعليقك.", ok: "وصل تقييمك وسيظهر بعد مراجعته. شكرًا لك.", err: "تعذر الإرسال. حاول لاحقًا.", lim: "وصلت للحد اليومي للتقييمات." },
    en: { cats: ["Professionalism", "Communication and follow-up", "Quality of delivered work", "Expertise in the field", "On-time delivery", "Would work with us again"],
      none: "No published reviews yet. Reviews appear here only after we check them.", avg: "Average rating", cnt: (n) => n + (n === 1 ? " review" : " reviews"), reply: "Shabaka reply", copy: "Copy review link", copied: "Copied",
      fh: "Rate your project", fs: "Received your project from Shabaka? Rate it here. Your review appears after we check it.", name: "Your name *", proj: "Project name (optional)", cm: "Your comment * (at least 5 characters)", send: "Send review",
      need: "Pick a star for every item and enter your name and comment.", ok: "Your review was received and will appear after it is checked. Thank you.", err: "Could not send. Try again later.", lim: "You reached the daily review limit." },
  }[lang];
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const stars = (n) => { const s = el("span", "stars"); s.setAttribute("role", "img"); s.setAttribute("aria-label", (Math.round(n * 10) / 10) + " / 5"); const full = Math.round(n); s.append(document.createTextNode("★".repeat(full))); if (full < 5) s.append(el("span", "off", "★".repeat(5 - full))); return s; };
  let sess = null;
  try { sess = JSON.parse(localStorage.getItem(SK) || "null"); } catch (e) {}
  async function api(path, o) {
    o = o || {};
    const h = { apikey: K, "Content-Type": "application/json" };
    if (o.auth !== false && sess) h.Authorization = "Bearer " + sess.access_token;
    else if (K.startsWith("eyJ")) h.Authorization = "Bearer " + K;
    const r = await fetch(U + path, { method: o.method || "GET", headers: Object.assign(h, o.headers || {}), body: o.body ? JSON.stringify(o.body) : undefined });
    if (!r.ok) { const e = new Error(r.status); try { e.msg = await r.text(); } catch (x) {} throw e; }
    const t = await r.text(); return t ? JSON.parse(t) : null;
  }
  async function session() {
    const now = Math.floor(Date.now() / 1000);
    if (sess && sess.expires_at - 60 > now) return;
    if (sess && sess.refresh_token) {
      try { const r = await api("/auth/v1/token?grant_type=refresh_token", { method: "POST", auth: false, body: { refresh_token: sess.refresh_token } }); sess = { access_token: r.access_token, refresh_token: r.refresh_token, expires_at: r.expires_at, uid: r.user.id }; localStorage.setItem(SK, JSON.stringify(sess)); return; } catch (e) {}
    }
    const r = await api("/auth/v1/signup", { method: "POST", auth: false, body: { data: {} } });
    sess = { access_token: r.access_token, refresh_token: r.refresh_token, expires_at: r.expires_at, uid: r.user.id }; localStorage.setItem(SK, JSON.stringify(sess));
  }
  const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  async function load() {
    let rows = [];
    try { await (sess ? session() : Promise.resolve()); rows = (await api("/rest/v1/reviews?select=*&status=eq.approved&order=id.desc&limit=100")) || []; } catch (e) {}
    const sum = document.getElementById("rsum"); sum.textContent = ""; box.textContent = "";
    if (!rows.length) { sum.append(el("p", "tk", T.none)); return; }
    const s = el("div", "rsum"), top = el("div", "rrow"); const per = [1, 2, 3, 4, 5, 6].map((i) => avg(rows.map((r) => r["r" + i])));
    const all = avg(per); const big = el("div"); big.append(el("div", "rbig", (Math.round(all * 10) / 10).toFixed(1)), stars(all), el("div", "", T.avg + " · " + T.cnt(rows.length))); top.append(big); s.append(top);
    if (rows.length >= 3) per.forEach((v, i) => { const r = el("div", "rrow"); r.append(el("span", "", T.cats[i]), el("span", "", (Math.round(v * 10) / 10).toFixed(1))); r.append(stars(v)); s.append(r); });
    sum.append(s);
    rows.forEach((r) => {
      const c = el("div", "rcard"); c.id = "r-" + r.id; const hd = el("div", "rhead"); hd.append(el("strong", "", r.name), el("small", "", (r.project ? r.project + " · " : "") + new Date(r.created_at).toLocaleDateString(lang === "en" ? "en-GB" : "ar-EG", { year: "numeric", month: "long" }))); c.append(hd);
      [1, 2, 3, 4, 5, 6].forEach((i) => { const w = el("div", "rrow"); w.append(el("span", "", T.cats[i - 1]), stars(r["r" + i])); c.append(w); });
      c.append(el("p", "", r.comment));
      if (r.reply) { const rp = el("div", "rreply"); rp.append(el("strong", "", T.reply), el("p", "", r.reply)); c.append(rp); }
      const ac = el("div", "ract");
      if (r.source_url && /^https:\/\/mostaql\.com\//.test(r.source_url)) { const l = el("a", "btn o", lang === "en" ? "Original review on Mostaql" : "التقييم الأصلي على مستقل"); l.href = r.source_url; l.target = "_blank"; l.rel = "noopener noreferrer"; ac.append(l); }
      if (r.source_url && r.name === "فيصل س.") { const b = el("a", "btn o", lang === "en" ? "Preview the store" : "معاينة المتجر"); b.href = "https://logitex.sa/"; b.target = "_blank"; b.rel = "noopener noreferrer"; ac.append(b); }
      const cp = el("button", "btn o rcopy", T.copy); cp.type = "button"; cp.onclick = async () => { try { await navigator.clipboard.writeText(location.origin + location.pathname + "#r-" + r.id); cp.textContent = T.copied; } catch (e) {} }; ac.append(cp); c.append(ac);
      box.append(c);
    });
    if (location.hash) { const t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
  }
  function form() {
    const f = el("form", "rform"); f.append(el("h3", "", T.fh), el("p", "", T.fs));
    const nm = el("input"), pj = el("input"), cm = el("textarea"); nm.placeholder = T.name; nm.maxLength = 60; nm.setAttribute("aria-label", T.name); pj.placeholder = T.proj; pj.maxLength = 100; pj.setAttribute("aria-label", T.proj); cm.placeholder = T.cm; cm.rows = 4; cm.maxLength = 800; cm.setAttribute("aria-label", T.cm);
    const val = [0, 0, 0, 0, 0, 0]; f.append(nm, pj);
    T.cats.forEach((cat, i) => { const row = el("div", "rrow"), pk = el("div", "rpick"); pk.setAttribute("role", "group"); pk.setAttribute("aria-label", cat);
      for (let k = 1; k <= 5; k++) { const b = el("button", "", "★"); b.type = "button"; b.setAttribute("aria-label", k + " / 5"); b.onclick = () => { val[i] = k; [...pk.children].forEach((x, j) => x.classList.toggle("on", j < k)); }; pk.append(b); }
      row.append(el("span", "", cat), pk); f.append(row); });
    const sb = el("button", "btn", T.send), ms = el("p", "rmsg"); sb.type = "submit"; f.append(cm, sb, ms);
    f.onsubmit = async (e) => {
      e.preventDefault(); ms.textContent = "";
      if (val.some((v) => !v) || !nm.value.trim() || cm.value.trim().length < 5) { ms.textContent = T.need; return; }
      sb.disabled = true;
      try {
        await session();
        await api("/rest/v1/reviews", { method: "POST", body: { name: nm.value.trim(), project: pj.value.trim() || null, r1: val[0], r2: val[1], r3: val[2], r4: val[3], r5: val[4], r6: val[5], comment: cm.value.trim() } });
        ms.textContent = T.ok; nm.value = pj.value = cm.value = ""; [...f.querySelectorAll(".rpick button")].forEach((b) => b.classList.remove("on")); val.fill(0);
      } catch (x) { ms.textContent = /too many/.test(x.msg || "") ? T.lim : T.err; }
      sb.disabled = false;
    };
    document.getElementById("rform").append(f);
  }
  let AD = null; try { AD = JSON.parse(localStorage.getItem("shabaka_admin") || "null"); } catch (e) {}
  async function aapi(path, o) {
    if (AD.expires_at - 60 < Date.now() / 1000) { try { const r = await fetch(U + "/auth/v1/token?grant_type=refresh_token", { method: "POST", headers: { apikey: K, "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: AD.refresh_token }) }); const j = await r.json(); if (r.ok) { AD = { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at }; localStorage.setItem("shabaka_admin", JSON.stringify(AD)); } } catch (e) {} }
    o = o || {}; const r = await fetch(U + path, { method: o.method || "GET", headers: { apikey: K, "Content-Type": "application/json", Authorization: "Bearer " + AD.access_token }, body: o.body ? JSON.stringify(o.body) : undefined });
    if (!r.ok) throw new Error(r.status); const t = await r.text(); return t ? JSON.parse(t) : null;
  }
  const ST = { pending: "بانتظار المراجعة", approved: "منشور", rejected: "مرفوض" };
  async function admin() {
    let pn = document.getElementById("radm");
    if (!pn) { pn = el("div", "radm"); pn.id = "radm"; const sm = document.getElementById("rsum"); sm.parentNode.insertBefore(pn, sm); }
    let rows; try { rows = (await aapi("/rest/v1/reviews?select=*&order=id.desc&limit=100")) || []; } catch (e) { return; }
    rows.sort((a, b) => (a.status === "pending" ? 0 : 1) - (b.status === "pending" ? 0 : 1));
    pn.textContent = ""; const pend = rows.filter((r) => r.status === "pending").length;
    pn.append(el("h3", "", "إدارة التقييمات (للمدير فقط) · " + pend + " بانتظار المراجعة"));
    if (!rows.length) pn.append(el("p", "tk", "لا توجد تقييمات مُرسلة بعد."));
    rows.forEach((r) => {
      const c = el("div", "rcard"); c.append(el("strong", "", r.name + (r.project ? " · " + r.project : "")), el("div", "st", ST[r.status] || r.status));
      T.cats.forEach((n, i) => c.append(el("div", "", n + ": " + r["r" + (i + 1)] + " / 5"))); c.append(el("p", "", r.comment));
      const ta = el("textarea"); ta.rows = 2; ta.maxLength = 600; ta.placeholder = "ردّ شبكة (اختياري، يظهر تحت التقييم)"; ta.value = r.reply || ""; c.append(ta);
      const act = (st, lbl, cls) => { const b = el("button", cls, lbl); b.type = "button"; b.onclick = async () => { try { await aapi("/rest/v1/reviews?id=eq." + r.id, { method: "PATCH", body: { status: st, reply: ta.value.trim() || null } }); await admin(); load(); } catch (e) { b.textContent = "فشل"; } }; return b; };
      c.append(act("approved", r.status === "approved" ? "حفظ الرد" : "نشر", "btn"), act("rejected", "رفض", "btn o"));
      const dl = el("button", "btn o", "حذف"); dl.type = "button"; dl.onclick = async () => { if (!confirm("حذف نهائي؟")) return; try { await aapi("/rest/v1/reviews?id=eq." + r.id, { method: "DELETE" }); await admin(); load(); } catch (e) {} }; c.append(dl);
      pn.append(c);
    });
  }
  if (AD && AD.access_token) { admin(); } else form();
  load();
})();
