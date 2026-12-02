(function () {
  "use strict";
  const C = (window.CONFIG && window.CONFIG.chat) || {};
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(C.url || "") || !C.anonKey) return;
  const U = C.url, K = C.anonKey, SK = "shabaka_chat";
  let lang = "ar";
  try { if (JSON.parse(localStorage.getItem("shabaka") || "{}").lang === "en") lang = "en"; } catch (e) {}
  const T = {
    ar: { open: "دردشة", title: "تحدّث مع شبكة", hi: "اكتب رسالتك وسنرد عليك هنا. لا تكتب كلمات مرور أو بيانات بطاقات.", ph: "اكتب رسالة...", send: "إرسال", name: "اسمك (اختياري)", contact: "واتساب أو بريد للرد إن غادرت (اختياري)", close: "إغلاق", err: "تعذر الإرسال. حاول لاحقًا.", sent: "تم", you: "أنت", us: "شبكة", priv: "نحفظ رسالتك لنرد عليك، ويمكنك طلب حذفها." },
    en: { open: "Chat", title: "Chat with Shabaka", hi: "Write your message and we will reply here. Never type passwords or card details.", ph: "Write a message...", send: "Send", name: "Your name (optional)", contact: "WhatsApp or email so we can reach you if you leave (optional)", close: "Close", err: "Could not send. Try again later.", sent: "Sent", you: "You", us: "Shabaka", priv: "We store your message to reply, and you can ask us to delete it." },
  }[lang];
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  let sess = null, conv = null, lastId = 0, open = false, unread = 0, timer = null;
  try { sess = JSON.parse(localStorage.getItem(SK) || "null"); } catch (e) {}
  const save = () => localStorage.setItem(SK, JSON.stringify(sess));
  async function api(path, o) {
    o = o || {};
    const h = { apikey: K, "Content-Type": "application/json" };
    if (o.auth !== false && sess) h.Authorization = "Bearer " + sess.access_token;
    else if (K.startsWith("eyJ")) h.Authorization = "Bearer " + K;
    const r = await fetch(U + path, { method: o.method || "GET", headers: Object.assign(h, o.headers || {}), body: o.body ? JSON.stringify(o.body) : undefined });
    if (!r.ok) throw new Error(r.status);
    const t = await r.text();
    return t ? JSON.parse(t) : null;
  }
  async function session() {
    const now = Math.floor(Date.now() / 1000);
    if (sess && sess.expires_at - 60 > now) return;
    if (sess && sess.refresh_token) {
      try {
        const r = await api("/auth/v1/token?grant_type=refresh_token", { method: "POST", auth: false, body: { refresh_token: sess.refresh_token } });
        sess = { access_token: r.access_token, refresh_token: r.refresh_token, expires_at: r.expires_at, uid: r.user.id }; save(); return;
      } catch (e) {}
    }
    const r = await api("/auth/v1/signup", { method: "POST", auth: false, body: { data: {} } });
    sess = { access_token: r.access_token, refresh_token: r.refresh_token, expires_at: r.expires_at, uid: r.user.id }; save();
  }
  const setBadge = (n) => ["imsg", "inot"].forEach((id) => { const a = document.getElementById(id); if (!a) return; let b = a.querySelector(".nb"); if (!b) { b = el("span", "nb"); a.append(b); } b.hidden = n < 1; b.textContent = n > 9 ? "9+" : String(n); });
  const NT = lang === "en" ? { t: "New reply from Shabaka", o: "Open Messages" } : { t: "رد جديد من شبكة", o: "فتح الرسائل" };
  function renderNotifs(ms) {
    const box = document.getElementById("notiflist"); if (!box) return;
    box.textContent = ""; const em = document.getElementById("nempty"); if (em) em.hidden = ms.length > 0;
    ms.forEach((m) => { const a = el("a", "nitem" + (m.read ? "" : " un")); a.href = "messages.html"; a.append(el("strong", "", NT.t), el("span", "", m.body.length > 90 ? m.body.slice(0, 90) + "..." : m.body), el("small", "", new Date(m.created_at).toLocaleString(lang === "en" ? "en-GB" : "ar-EG"))); box.append(a); });
  }
  async function unreadOnce() {
    if (!sess) return;
    try { await session(); const ms = await api("/rest/v1/messages?select=id,body,created_at,read&sender=eq.admin&order=id.desc&limit=30"); setBadge((ms || []).filter((m) => !m.read).length); renderNotifs(ms || []); } catch (e) {}
  }
  const fab = el("button", "chfab"), badge = el("span", "chbadge"), panel = el("div", "chpanel");
  fab.type = "button"; fab.setAttribute("aria-label", T.open);
  const NS = "http://www.w3.org/2000/svg", sv = document.createElementNS(NS, "svg");
  sv.setAttribute("viewBox", "0 0 24 24"); sv.setAttribute("width", "26"); sv.setAttribute("height", "26"); sv.setAttribute("aria-hidden", "true");
  const pa = document.createElementNS(NS, "path"); pa.setAttribute("fill", "currentColor");
  pa.setAttribute("d", "M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z");
  sv.append(pa); fab.append(sv, badge); badge.hidden = true;
  panel.hidden = true; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", T.title);
  const head = el("div", "chhead"), ttl = el("strong", "", T.title), cls = el("button", "chx", "×");
  cls.type = "button"; cls.setAttribute("aria-label", T.close); head.append(ttl, cls);
  const list = el("div", "chlist"); list.setAttribute("aria-live", "polite");
  list.append(el("p", "chhi", T.hi));
  const info = el("div", "chinfo"), nm = el("input"), ct = el("input");
  nm.placeholder = T.name; nm.maxLength = 60; ct.placeholder = T.contact; ct.maxLength = 120; info.append(nm, ct);
  const form = el("form", "chform"), ta = el("input"), sb = el("button", "btn", T.send);
  ta.placeholder = T.ph; ta.maxLength = 1000; ta.required = true; ta.setAttribute("aria-label", T.ph); sb.type = "submit"; form.append(ta, sb);
  const pv = el("p", "chpriv", T.priv), er = el("p", "cherr"); er.hidden = true;
  panel.append(head, list, info, er, form, pv);
  const pageEl = document.getElementById("chatpage");
  if (pageEl) { open = true; panel.hidden = false; panel.classList.add("chinline"); cls.hidden = true; pageEl.append(panel); }
  else { unreadOnce(); setInterval(() => { if (!document.hidden) unreadOnce(); }, 20000); return; }
  function add(m) {
    if (m.id <= lastId) return; lastId = m.id;
    const b = el("div", "chmsg " + (m.sender === "admin" ? "us" : "me"));
    b.append(el("small", "", m.sender === "admin" ? T.us : T.you), el("span", "", m.body)); list.append(b);
    if (m.sender === "admin" && !m.read) { if (open) mark(); else { unread++; show(); } }
    list.scrollTop = list.scrollHeight;
  }
  function show() { setBadge(unread); badge.hidden = unread < 1; badge.textContent = unread > 9 ? "9+" : String(unread); document.title = (unread ? "(" + unread + ") " : "") + document.title.replace(/^\(\d+\) /, ""); }
  async function mark() { try { await api("/rest/v1/rpc/mark_read", { method: "POST", body: { c: conv.id } }); } catch (e) {} unread = 0; show(); }
  async function poll() {
    if (!sess) return;
    try {
      await session();
      if (!conv) { const r = await api("/rest/v1/conversations?select=id,name,contact&limit=1"); if (r && r[0]) { conv = r[0]; info.hidden = true; } else { unreadOnce(); setInterval(() => { if (!document.hidden) unreadOnce(); }, 20000); return; } }
      const ms = await api("/rest/v1/messages?select=id,sender,body,read&conversation_id=eq." + conv.id + "&id=gt." + lastId + "&order=id.asc&limit=100");
      (ms || []).forEach(add);
    } catch (e) {}
  }
  function loop() { clearTimeout(timer); timer = setTimeout(async () => { if (!document.hidden) await poll(); loop(); }, open ? 4000 : 20000); }
  fab.onclick = () => { open = true; panel.hidden = false; fab.hidden = true; unread = 0; show(); poll().then(() => { if (conv) mark(); }); loop(); ta.focus(); };
  cls.onclick = () => { open = false; panel.hidden = true; fab.hidden = false; loop(); };
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && open) cls.onclick(); });
  form.onsubmit = async (e) => {
    e.preventDefault(); const txt = ta.value.trim(); if (!txt) return; sb.disabled = true; er.hidden = true;
    try {
      await session();
      if (!conv) {
        const r = await api("/rest/v1/conversations", { method: "POST", headers: { Prefer: "return=representation" }, body: { name: nm.value.trim() || null, contact: ct.value.trim() || null } });
        conv = r[0]; info.hidden = true;
      }
      await api("/rest/v1/messages", { method: "POST", body: { conversation_id: conv.id, sender: "visitor", body: txt } });
      ta.value = ""; await poll();
    } catch (x) { er.textContent = T.err; er.hidden = false; }
    sb.disabled = false;
  };
  poll().then(() => { if (pageEl && conv) mark(); }); loop();
})();
