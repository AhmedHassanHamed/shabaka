(function () {
  "use strict";
  const C = (window.CONFIG && window.CONFIG.chat) || {}, app = document.getElementById("app");
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(C.url || "") || !C.anonKey) { app.append(el("h1", "", "الدردشة غير مفعّلة بعد"), el("p", "", "أضف رابط المشروع والمفتاح العام في js/config.js.")); return; }
  const U = C.url, K = C.anonKey, SK = "shabaka_admin";
  let sess = null;
  try { sess = JSON.parse(localStorage.getItem(SK) || "null"); } catch (e) {}
  const h = new URLSearchParams(location.hash.slice(1));
  if (h.get("access_token")) {
    sess = { access_token: h.get("access_token"), refresh_token: h.get("refresh_token"), expires_at: +h.get("expires_at") || Math.floor(Date.now() / 1000) + 3000 };
    localStorage.setItem(SK, JSON.stringify(sess)); history.replaceState(null, "", location.pathname);
  }
  async function api(path, o) {
    o = o || {};
    const r = await fetch(U + path, { method: o.method || "GET", headers: Object.assign({ apikey: K, "Content-Type": "application/json" }, o.anon || !sess ? (K.startsWith("eyJ") ? { Authorization: "Bearer " + K } : {}) : { Authorization: "Bearer " + sess.access_token }), body: o.body ? JSON.stringify(o.body) : undefined });
    if (!r.ok) throw new Error(r.status);
    const t = await r.text(); return t ? JSON.parse(t) : null;
  }
  async function refresh() {
    if (!sess) return false;
    if (sess.expires_at - 60 > Date.now() / 1000) return true;
    try {
      const r = await api("/auth/v1/token?grant_type=refresh_token", { method: "POST", anon: true, body: { refresh_token: sess.refresh_token } });
      sess = { access_token: r.access_token, refresh_token: r.refresh_token, expires_at: r.expires_at }; localStorage.setItem(SK, JSON.stringify(sess)); return true;
    } catch (e) { sess = null; localStorage.removeItem(SK); return false; }
  }
  function login() {
    app.textContent = ""; app.append(el("h1", "", "صندوق رسائل شبكة"), el("p", "", "اكتب بريدك لنرسل لك رابط دخول. يعمل فقط للبريد المسموح."));
    const f = el("form"), i = el("input"), b = el("button", "btn", "أرسل الرابط"), m = el("p");
    i.type = "email"; i.required = true; i.placeholder = "email"; b.type = "submit"; f.append(i, b); app.append(f, m);
    f.onsubmit = async (e) => { e.preventDefault(); try { await api("/auth/v1/otp?redirect_to=" + encodeURIComponent(location.origin + location.pathname), { method: "POST", anon: true, body: { email: i.value.trim(), create_user: true } }); m.textContent = "تم الإرسال. افتح الرابط من بريدك."; } catch (x) { m.textContent = "تعذر الإرسال."; } };
  }
  let cur = null, convs = [], known = {}, first = true;
  const side = el("div", "adlist"), main = el("div", "admain");
  async function load() {
    if (!(await refresh())) return login();
    try {
      convs = await api("/rest/v1/conversations?select=id,name,contact,last_message_at&order=last_message_at.desc&limit=100");
      const ms = await api("/rest/v1/messages?select=conversation_id,sender,read&sender=eq.visitor&read=eq.false&limit=1000");
      const un = {}; (ms || []).forEach((m) => (un[m.conversation_id] = (un[m.conversation_id] || 0) + 1));
      let total = 0; Object.keys(un).forEach((k) => (total += un[k]));
      const was = known.total || 0; known.total = total;
      document.title = (total ? "(" + total + ") " : "") + "صندوق الرسائل | شبكة";
      if (!first && total > was) { try { new Notification("رسالة جديدة في شبكة"); } catch (e) {} }
      first = false;
      side.textContent = "";
      convs.forEach((c) => { const b = el("button", "adc" + (cur === c.id ? " on" : ""), (c.name || "زائر") + (c.contact ? " · " + c.contact : "") + (un[c.id] ? " (" + un[c.id] + ")" : "")); b.type = "button"; b.onclick = () => { cur = c.id; main.dataset.last = 0; main.textContent = ""; load(); }; side.append(b); });
      if (cur) await thread();
    } catch (e) { app.textContent = "تعذر التحميل. تأكد أن بريدك مسموح."; const b = el("button", "btn", "خروج"); b.onclick = () => { localStorage.removeItem(SK); location.reload(); }; app.append(b); }
  }
  async function thread() {
    const last = +(main.dataset.last || 0);
    const ms = await api("/rest/v1/messages?select=id,sender,body&conversation_id=eq." + cur + "&id=gt." + last + "&order=id.asc&limit=200");
    (ms || []).forEach((m) => { const b = el("div", "chmsg " + (m.sender === "admin" ? "me" : "us"), m.body); main.append(b); main.dataset.last = m.id; });
    if ((ms || []).length) { main.scrollTop = main.scrollHeight; api("/rest/v1/rpc/mark_read", { method: "POST", body: { c: cur } }).catch(() => {}); }
  }
  const CATS = ["الاحترافية بالتعامل", "التواصل والمتابعة", "جودة العمل المسلَّم", "الخبرة بمجال المشروع", "التسليم في الموعد", "التعامل معنا مرّة أخرى"];
  const ST = { pending: "بانتظار المراجعة", approved: "منشور", rejected: "مرفوض" };
  async function reviews() {
    const rv = document.getElementById("radm"); if (!rv) return;
    let rows; try { rows = (await api("/rest/v1/reviews?select=*&order=id.desc&limit=100")) || []; } catch (e) { rv.textContent = "تعذر تحميل التقييمات."; return; }
    rv.textContent = ""; const pend = rows.filter((r) => r.status === "pending").length;
    const hd = el("h2", "", "التقييمات (" + pend + " بانتظار المراجعة)"), rf = el("button", "btn o", "تحديث"); rf.type = "button"; rf.onclick = reviews; rv.append(hd, rf);
    rows.forEach((r) => {
      const c = el("div", "rcard"); c.append(el("strong", "", r.name + (r.project ? " · " + r.project : "")), el("div", "st", ST[r.status] || r.status));
      CATS.forEach((n, i) => c.append(el("div", "", n + ": " + r["r" + (i + 1)] + " / 5"))); c.append(el("p", "", r.comment));
      const ta = el("textarea"); ta.rows = 2; ta.maxLength = 600; ta.placeholder = "ردّ شبكة (اختياري، يظهر تحت التقييم)"; ta.value = r.reply || ""; c.append(ta);
      const act = (st, lbl, cls) => { const b = el("button", cls, lbl); b.type = "button"; b.onclick = async () => { try { await api("/rest/v1/reviews?id=eq." + r.id, { method: "PATCH", body: { status: st, reply: ta.value.trim() || null } }); reviews(); } catch (e) { b.textContent = "فشل"; } }; return b; };
      c.append(act("approved", r.status === "approved" ? "حفظ الرد" : "نشر", "btn"), act("rejected", "رفض", "btn o"));
      const dl = el("button", "btn o", "حذف"); dl.type = "button"; dl.onclick = async () => { if (!confirm("حذف نهائي؟")) return; try { await api("/rest/v1/reviews?id=eq." + r.id, { method: "DELETE" }); reviews(); } catch (e) {} }; c.append(dl);
      rv.append(c);
    });
  }
  function start() {
    app.textContent = ""; app.append(el("h1", "", "صندوق رسائل شبكة"));
    const en = el("button", "btn o", "فعّل إشعارات المتصفح"); en.type = "button"; en.onclick = () => { try { Notification.requestPermission(); } catch (e) {} };
    const f = el("form", "chform"), i = el("input"), s = el("button", "btn", "إرسال"); i.maxLength = 1000; i.required = true; i.placeholder = "ردّك"; s.type = "submit"; f.append(i, s);
    f.onsubmit = async (e) => { e.preventDefault(); if (!cur) return; try { await api("/rest/v1/messages", { method: "POST", body: { conversation_id: cur, sender: "admin", body: i.value.trim() } }); i.value = ""; await thread(); } catch (x) {} };
    const wrap = el("div", "adwrap"); wrap.append(side, el("div", "adright"));
    wrap.lastChild.append(main, f); app.append(en, wrap);
    const rv = el("div", "radm"); rv.id = "radm"; app.append(rv); reviews();
    load(); setInterval(() => { if (!document.hidden) load(); }, 6000);
  }
  if (sess) start(); else login();
})();
