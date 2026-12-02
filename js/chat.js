(function () {
  "use strict";
  const C = (window.CONFIG && window.CONFIG.chat) || {};
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(C.url || "") || !C.anonKey) return;
  const U = C.url, K = C.anonKey, SK = "shabaka_chat";
  let lang = "ar";
  try { if (JSON.parse(localStorage.getItem("shabaka") || "{}").lang === "en") lang = "en"; } catch (e) {}
  const T = {
    ar: { open: "دردشة", title: "تحدّث مع شبكة", hi: "اكتب رسالتك وسنرد عليك هنا. لا تكتب كلمات مرور أو بيانات بطاقات.", ph: "اكتب رسالة...", send: "إرسال", name: "اسمك (اختياري)", contact: "واتساب أو بريد للرد إن غادرت (اختياري)", close: "إغلاق", err: "تعذر الإرسال. حاول لاحقًا.", sent: "تم", you: "أنت", us: "شبكة", fn: "أحمد حسن", fd: "مؤسس شبكة", priv: "نحفظ رسالتك لنرد عليك، ويمكنك طلب حذفها." },
    en: { open: "Chat", title: "Chat with Shabaka", hi: "Write your message and we will reply here. Never type passwords or card details.", ph: "Write a message...", send: "Send", name: "Your name (optional)", contact: "WhatsApp or email so we can reach you if you leave (optional)", close: "Close", err: "Could not send. Try again later.", sent: "Sent", you: "You", us: "Shabaka", fn: "Ahmed Hassan", fd: "Founder of Shabaka", priv: "We store your message to reply, and you can ask us to delete it." },
  }[lang];
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  try {
    const ctl = document.querySelector(".ctl"), nt = document.getElementById("inot");
    if (ctl && !document.getElementById("iacc")) {
      const a = el("a", "ib ic" + (/profile\.html$/.test(location.pathname) ? " on" : "")); a.id = "iacc"; a.href = "profile.html"; const lb = lang === "en" ? "My account" : "حسابي"; a.setAttribute("aria-label", lb); a.title = lb;
      a.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-4.4 0-8 2.2-8 5v2h16v-2c0-2.8-3.6-5-8-5z"/></svg>';
      if (nt && nt.nextSibling) nt.parentNode.insertBefore(a, nt.nextSibling); else ctl.prepend(a);
    }
  } catch (e) {}
  let AS = null;
  try { AS = JSON.parse(localStorage.getItem("shabaka_admin") || "null"); } catch (e) {}
  if (AS && AS.access_token) {
    adminInit().then((ok) => { if (ok === false) { localStorage.removeItem("shabaka_admin"); location.reload(); } });
    return;
  }
  async function adminInit() {
    const AK = "shabaka_admin"; let s = AS;
    async function aapi(path, o) {
      o = o || {};
      const r = await fetch(U + path, { method: o.method || "GET", headers: Object.assign({ apikey: K, "Content-Type": "application/json" }, o.anon ? {} : { Authorization: "Bearer " + s.access_token }), body: o.body ? JSON.stringify(o.body) : undefined });
      if (!r.ok) { const e = new Error(r.status); e.status = r.status; throw e; }
      const t = await r.text(); return t ? JSON.parse(t) : null;
    }
    async function refresh() {
      if (s.refresh_token === undefined || s.expires_at - 60 > Date.now() / 1000) return true;
      try { const r = await aapi("/auth/v1/token?grant_type=refresh_token", { method: "POST", anon: true, body: { refresh_token: s.refresh_token } }); s = { access_token: r.access_token, refresh_token: r.refresh_token, expires_at: r.expires_at }; localStorage.setItem(AK, JSON.stringify(s)); return true; } catch (e) { return false; }
    }
    try { await refresh(); const ok = await aapi("/rest/v1/rpc/is_admin", { method: "POST", body: {} }); if (ok !== true) return false; } catch (e) { if (e.status === 401 || e.status === 403) return false; }
    const setBadge = (id, n) => { const a = document.getElementById(id); if (!a) return; let b = a.querySelector(".nb"); if (!b) { b = el("span", "nb"); a.append(b); } b.hidden = n < 1; b.textContent = n > 9 ? "9+" : String(n); };
    let swr = null; try { if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").then((r) => (swr = r)).catch(() => {}); } catch (e) {}
    const canN = () => "Notification" in window;
    async function ping(t, b, url) {
      if (!canN() || Notification.permission !== "granted") return false;
      const o = { body: b || "", icon: "assets/favicon.svg", tag: "shabaka-msg", data: { url: url || "messages.html" } };
      try { const r = swr || (navigator.serviceWorker && (await navigator.serviceWorker.getRegistration())); if (r && r.showNotification) { await r.showNotification(t, o); return true; } } catch (e) {}
      try { new Notification(t, o); return true; } catch (e) { return false; }
    }
    let lastUn = 0;
    async function counts() {
      if (!(await refresh())) return null;
      const um = (await aapi("/rest/v1/messages?select=id,conversation_id,body,created_at&sender=eq.visitor&read=eq.false&order=id.desc&limit=100")) || [];
      let pr = []; try { pr = (await aapi("/rest/v1/reviews?select=id,name,created_at&status=eq.pending&order=id.desc&limit=50")) || []; } catch (e) {}
      setBadge("imsg", um.length); setBadge("inot", um.length + pr.length);
      document.title = (um.length + pr.length ? "(" + (um.length + pr.length) + ") " : "") + document.title.replace(/^\(\d+\) /, "");
      try {
        const top = um.length ? um[0].id : 0, seenId = localStorage.getItem("shabaka_nid");
        if (seenId === null) localStorage.setItem("shabaka_nid", String(top));
        else if (top > +seenId) { localStorage.setItem("shabaka_nid", String(top)); const m = um[0]; ping("رسالة جديدة في شبكة", m.body.length > 80 ? m.body.slice(0, 80) + "..." : m.body, "messages.html#c-" + m.conversation_id); }
      } catch (e) {}
      return { um, pr };
    }
    const fmt = (d) => new Date(d).toLocaleString("ar-EG");
    function notifs(c) {
      const box = document.getElementById("notiflist"); if (!box) return;
      box.textContent = ""; const em = document.getElementById("nempty"); if (em) em.hidden = (c.um.length + c.pr.length) > 0;
      const seen = {};
      c.um.forEach((m) => { if (seen[m.conversation_id]) return; seen[m.conversation_id] = 1; const a = el("a", "nitem un"); a.href = "messages.html#c-" + m.conversation_id; a.append(el("strong", "", "رسالة جديدة من زائر"), el("span", "", m.body.length > 90 ? m.body.slice(0, 90) + "..." : m.body), el("small", "", fmt(m.created_at))); box.append(a); });
      c.pr.forEach((r) => { const a = el("a", "nitem un"); a.href = "reviews.html"; a.append(el("strong", "", "تقييم جديد بانتظار المراجعة"), el("span", "", r.name), el("small", "", fmt(r.created_at))); box.append(a); });
    }
    const host = document.getElementById("chatpage");
    let cur = null, convs = [], first = true, tot = 0;
    const side = el("div", "adlist"), main = el("div", "admain");
    async function loadInbox() {
      if (!(await refresh())) return;
      try {
        convs = (await aapi("/rest/v1/conversations?select=id,name,contact,last_message_at&order=last_message_at.desc&limit=100")) || [];
        const ms = (await aapi("/rest/v1/messages?select=conversation_id&sender=eq.visitor&read=eq.false&limit=1000")) || [];
        const lm = (await aapi("/rest/v1/messages?select=conversation_id,body,sender&order=id.desc&limit=300")) || [];
        const pv = {}; lm.forEach((m) => { if (!pv[m.conversation_id]) pv[m.conversation_id] = (m.sender === "visitor" ? "" : "أنت: ") + m.body; });
        const un = {}; ms.forEach((m) => (un[m.conversation_id] = (un[m.conversation_id] || 0) + 1));
        let total = 0; Object.keys(un).forEach((k) => (total += un[k]));
        tot = total; first = false;
        side.textContent = "";
        convs.forEach((c) => { const nm = c.name || c.contact || ("زائر #" + c.id.slice(0, 4)); const pr = (pv[c.id] || "").replace(/\s+/g, " "); const b = el("div", "adc" + (cur === c.id ? " on" : "")); const t1 = el("strong", "", nm + (c.name && c.contact ? " · " + c.contact : "") + (un[c.id] ? " (" + un[c.id] + ")" : "")); const t2 = el("small", "adp", pr.length > 45 ? pr.slice(0, 45) + "..." : pr); const t3 = el("small", "adp", c.last_message_at ? fmt(c.last_message_at) : ""); const dl = el("button", "addel", "حذف"); dl.type = "button"; dl.onclick = async (ev) => { ev.stopPropagation(); if (!confirm("حذف هذه المحادثة نهائيًا مع كل رسائلها؟")) return; try { await aapi("/rest/v1/conversations?id=eq." + c.id, { method: "DELETE" }); if (cur === c.id) { cur = null; main.textContent = ""; main.dataset.last = 0; } await loadInbox(); } catch (x) { alert("تعذّر الحذف"); } }; b.append(t1, t2, t3, dl); b.onclick = () => { cur = c.id; main.dataset.last = 0; main.textContent = ""; loadInbox(); }; side.append(b); });
        if (!cur && convs.length) { const h = (location.hash.match(/^#c-([0-9a-f-]{36})$/) || [])[1]; const pick = convs.find((c) => c.id === h) || convs[0]; cur = pick.id; main.dataset.last = 0; main.textContent = ""; loadInbox(); return; }
        if (cur) await thread();
        counts().catch(() => {});
      } catch (e) {}
    }
    async function thread() {
      const last = +(main.dataset.last || 0);
      const ms = (await aapi("/rest/v1/messages?select=id,sender,body&conversation_id=eq." + cur + "&id=gt." + last + "&order=id.asc&limit=200")) || [];
      ms.forEach((m) => { const d = el("div", "chmsg " + (m.sender === "admin" ? "me" : "us")); if (m.sender === "admin") { const sm = el("small", "fo", "أحمد حسن"); sm.append(el("span", "fdb", "مؤسس شبكة")); d.append(sm); } d.append(el("span", "", m.body)); main.append(d); main.dataset.last = m.id; });
      if (ms.length) { main.scrollTop = main.scrollHeight; aapi("/rest/v1/rpc/mark_read", { method: "POST", body: { c: cur } }).catch(() => {}); }
    }
    if (host) {
      host.textContent = "";
      const bar = el("div", "adbar"), en = el("button", "btn o", "فعّل إشعارات المتصفح"), out = el("button", "btn o", "تسجيل خروج المدير"); en.type = out.type = "button";
      const st = () => { if (!canN()) { en.textContent = "المتصفح لا يدعم الإشعارات"; en.disabled = true; } else if (Notification.permission === "granted") en.textContent = "الإشعارات مفعّلة ✓ (اضغط لتجربة إشعار)"; else if (Notification.permission === "denied") en.textContent = "الإشعارات محجوبة: افتح إعدادات الموقع بجانب الرابط وفعّلها"; else en.textContent = "فعّل إشعارات المتصفح"; };
      en.onclick = async () => { try { if (canN() && Notification.permission === "default") await Notification.requestPermission(); } catch (e) {} st(); if (canN() && Notification.permission === "granted") { const ok = await ping("شبكة", "الإشعارات تعمل. ستصلك رسائل الزوار الجديدة طالما الموقع مفتوح في المتصفح."); if (!ok) en.textContent = "تعذّر عرض الإشعار على هذا الجهاز"; } };
      st();
      out.onclick = () => { localStorage.removeItem(AK); location.reload(); }; bar.append(el("strong", "", "صندوق الرسائل (للمدير فقط)"), en, out);
      const f = el("form", "chform"), i = el("input"), sb = el("button", "btn", "إرسال"); i.maxLength = 1000; i.required = true; i.placeholder = "ردّك"; sb.type = "submit"; f.append(i, sb);
      f.onsubmit = async (e) => { e.preventDefault(); if (!cur) return; try { await aapi("/rest/v1/messages", { method: "POST", body: { conversation_id: cur, sender: "admin", body: i.value.trim() } }); i.value = ""; await thread(); } catch (x) {} };
      const wrap = el("div", "adwrap"), right = el("div", "adright"); right.append(main, f); wrap.append(side, right); host.append(bar, wrap);
      loadInbox(); setInterval(() => { if (!document.hidden) loadInbox(); }, 6000);
    } else {
      const run = async () => { try { const c = await counts(); if (c) notifs(c); } catch (e) {} };
      run(); setInterval(() => { if (!document.hidden) run(); }, 20000);
    }
    return true;
  }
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
    const sm = el("small", m.sender === "admin" ? "fo" : "", m.sender === "admin" ? T.fn : T.you); if (m.sender === "admin") sm.append(el("span", "fdb", T.fd)); b.append(sm, el("span", "", m.body)); list.append(b);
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
