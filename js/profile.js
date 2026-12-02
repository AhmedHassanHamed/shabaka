(function () {
  "use strict";
  const C = (window.CONFIG && window.CONFIG.chat) || {}, app = document.getElementById("pfapp");
  if (!app) return;
  const U = C.url, K = C.anonKey, UK = "shabaka_user", AK = "shabaka_admin";
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(U || "") || !K) { app.append(el("p", "", "الحساب غير مفعّل حاليًا.")); return; }
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
  let key = null, s = null;
  const pick = () => { s = read(UK); key = UK; if (!(s && s.access_token)) { s = read(AK); key = AK; } if (!(s && s.access_token)) { s = null; key = null; } };
  async function raw(path, o) {
    o = o || {};
    const h = Object.assign({ apikey: K, "Content-Type": "application/json" }, o.headers || {});
    if (!o.anon && s) h.Authorization = "Bearer " + s.access_token;
    const r = await fetch(U + path, { method: o.method || "GET", headers: h, body: o.body ? JSON.stringify(o.body) : undefined });
    const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {}
    if (!r.ok) { const e = new Error(r.status); e.status = r.status; e.body = j; throw e; }
    return j;
  }
  function save(r, email) { const v = { access_token: r.access_token, refresh_token: r.refresh_token, expires_at: r.expires_at || Math.floor(Date.now() / 1000) + 3000, email: email || r.user && r.user.email || "" }; localStorage.setItem(UK, JSON.stringify(v)); }
  async function refresh() {
    if (!s || s.refresh_token === undefined || s.expires_at - 60 > Date.now() / 1000) return true;
    try { const r = await raw("/auth/v1/token?grant_type=refresh_token", { method: "POST", anon: true, body: { refresh_token: s.refresh_token } }); s = { access_token: r.access_token, refresh_token: r.refresh_token, expires_at: r.expires_at, email: s.email }; localStorage.setItem(key, JSON.stringify(s)); return true; } catch (e) { return false; }
  }
  const authMsg = (e, mode) => {
    const c = e && e.body && (e.body.error_code || e.body.code || e.body.msg || "");
    if (/exists|registered/i.test(String(c) + String(e && e.body && e.body.msg || ""))) return "هذا البريد مسجّل بالفعل. سجّل الدخول بدلًا من إنشاء حساب.";
    if (/invalid_credentials|invalid login/i.test(String(c) + String(e && e.body && e.body.msg || ""))) return "البريد أو كلمة المرور غير صحيحة.";
    if (/weak|password/i.test(String(c))) return "كلمة المرور ضعيفة. استخدم 8 أحرف على الأقل.";
    if (/over_.*rate|rate/i.test(String(c))) return "محاولات كثيرة. انتظر قليلًا ثم أعد المحاولة.";
    if (/signup_disabled/i.test(String(c))) return "إنشاء الحسابات متوقف حاليًا.";
    return mode === "up" ? "تعذّر إنشاء الحساب. تأكد من البريد وجرّب مرة أخرى." : "تعذّر تسجيل الدخول. جرّب مرة أخرى.";
  };
  function loginView() {
    app.textContent = "";
    let mode = "in";
    const tabs = el("div", "pftabs"), bi = el("button", "btn", "تسجيل الدخول"), bu = el("button", "btn o", "حساب جديد"); bi.type = bu.type = "button"; tabs.append(bi, bu);
    const f = el("form", "pfform"), em = el("input"), pw = el("input"), sb = el("button", "btn", "دخول"), msg = el("p", "pfmsg");
    em.type = "email"; em.required = true; em.placeholder = "البريد الإلكتروني"; em.autocomplete = "email"; em.maxLength = 120; em.setAttribute("aria-label", "البريد الإلكتروني");
    pw.type = "password"; pw.required = true; pw.minLength = 8; pw.maxLength = 72; pw.placeholder = "كلمة المرور (8 أحرف على الأقل)"; pw.autocomplete = "current-password"; pw.setAttribute("aria-label", "كلمة المرور");
    sb.type = "submit"; msg.setAttribute("aria-live", "polite");
    const note = el("p", "sub", "لا نرسل لك رسائل ترويجية. لو نسيت كلمة المرور راسلنا من صفحة الرسائل أو واتساب.");
    f.append(em, pw, sb, msg, note);
    const set = (m) => { mode = m; bi.className = "btn" + (m === "in" ? "" : " o"); bu.className = "btn" + (m === "up" ? "" : " o"); sb.textContent = m === "in" ? "دخول" : "إنشاء الحساب"; pw.autocomplete = m === "in" ? "current-password" : "new-password"; msg.textContent = ""; msg.className = "pfmsg"; };
    bi.onclick = () => set("in"); bu.onclick = () => set("up");
    f.onsubmit = async (e) => {
      e.preventDefault(); sb.disabled = true; msg.className = "pfmsg"; msg.textContent = "";
      try {
        const email = em.value.trim().toLowerCase();
        if (pw.value.length < 8) { msg.className = "pfmsg err"; msg.textContent = "كلمة المرور 8 أحرف على الأقل."; sb.disabled = false; return; }
        let r;
        if (mode === "up") { r = await raw("/auth/v1/signup", { method: "POST", anon: true, body: { email, password: pw.value } }); if (!r || !r.access_token) throw Object.assign(new Error("noses"), { body: { error_code: "signup_disabled" } }); }
        else r = await raw("/auth/v1/token?grant_type=password", { method: "POST", anon: true, body: { email, password: pw.value } });
        save(r, email); pick(); await profileView();
      } catch (x) { msg.className = "pfmsg err"; msg.textContent = authMsg(x, mode); }
      sb.disabled = false;
    };
    app.append(tabs, f);
  }
  function shrink(file) {
    return new Promise((res, rej) => {
      if (!/^image\/(png|jpe?g|webp|gif)$/.test(file.type)) return rej(new Error("type"));
      if (file.size > 8 * 1024 * 1024) return rej(new Error("size"));
      const fr = new FileReader(), im = new Image();
      im.onload = () => { const n = 256, c = document.createElement("canvas"); c.width = c.height = n; const m = Math.min(im.width, im.height), sx = (im.width - m) / 2, sy = (im.height - m) / 2; const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, n, n); g.drawImage(im, sx, sy, m, m, 0, 0, n, n); res(c.toDataURL("image/jpeg", 0.82)); };
      im.onerror = () => rej(new Error("img"));
      fr.onerror = () => rej(new Error("img"));
      fr.onload = () => { im.src = fr.result; };
      fr.readAsDataURL(file);
    });
  }
  async function profileView() {
    app.textContent = "";
    if (!(await refresh())) { if (key === UK) localStorage.removeItem(UK); pick(); return loginView(); }
    let me, row = null;
    try { me = await raw("/auth/v1/user"); } catch (e) { if (key === UK) localStorage.removeItem(UK); pick(); return loginView(); }
    try { const r = await raw("/rest/v1/profiles?select=*&user_id=eq." + me.id); row = r && r[0] || null; } catch (e) {}
    let avatar = row && row.avatar || null;
    const card = el("div", "pfcard"), av = el("div", "pfav"), info = el("div"), nm = el("strong", "", ""), em = el("small", "", me.email || ""), bio = el("p", "", ""), chips = el("div", "pfchips");
    info.append(nm, el("br"), em, bio, chips); card.append(av, info);
    const draw = (name, b, sk) => {
      av.textContent = ""; if (avatar) { const im = el("img"); im.src = avatar; im.alt = ""; av.append(im); } else av.textContent = ((name || me.email || "?").trim()[0] || "?").toUpperCase();
      nm.textContent = name || "بدون اسم بعد"; bio.textContent = b || "أضف نبذة عنك."; chips.textContent = "";
      String(sk || "").split(/[,،]/).map((x) => x.trim()).filter(Boolean).slice(0, 20).forEach((x) => chips.append(el("span", "", x)));
    };
    const f = el("form", "pfform"), mk = (lbl, node) => { const l = el("label", "", lbl); l.append(node); return l; };
    const dn = el("input"), bi = el("textarea"), sk = el("input"), ph = el("input"), msg = el("p", "pfmsg");
    dn.maxLength = 60; dn.value = row && row.display_name || ""; bi.maxLength = 600; bi.rows = 5; bi.value = row && row.bio || ""; sk.maxLength = 300; sk.placeholder = "مثال: HTML, CSS, WordPress"; sk.value = row && row.skills || "";
    ph.type = "file"; ph.accept = "image/png,image/jpeg,image/webp,image/gif";
    msg.setAttribute("aria-live", "polite");
    const sv = el("button", "btn", "حفظ"), rm = el("button", "btn o", "حذف الصورة"), out = el("button", "btn o", "تسجيل الخروج"); sv.type = "submit"; rm.type = out.type = "button";
    const row2 = el("div", "pfrow"); row2.append(sv, rm); if (key === UK) row2.append(out);
    f.append(mk("الاسم", dn), mk("نبذة عنك", bi), mk("المهارات (افصل بينها بفاصلة)", sk), mk("الصورة", ph), row2, msg);
    const upd = () => draw(dn.value.trim(), bi.value.trim(), sk.value);
    [dn, bi, sk].forEach((x) => x.addEventListener("input", upd));
    ph.onchange = async () => { const fl = ph.files && ph.files[0]; if (!fl) return; try { avatar = await shrink(fl); upd(); msg.className = "pfmsg ok"; msg.textContent = "تم اختيار الصورة. اضغط حفظ."; } catch (e) { msg.className = "pfmsg err"; msg.textContent = e.message === "size" ? "الصورة كبيرة جدًا (الحد 8 ميجا)." : "اختر صورة بصيغة PNG أو JPG أو WebP."; ph.value = ""; } };
    rm.onclick = () => { avatar = null; ph.value = ""; upd(); msg.className = "pfmsg"; msg.textContent = "اضغط حفظ لتأكيد حذف الصورة."; };
    out.onclick = () => { localStorage.removeItem(UK); pick(); loginView(); };
    f.onsubmit = async (e) => {
      e.preventDefault(); sv.disabled = true; msg.className = "pfmsg"; msg.textContent = "";
      try {
        if (!(await refresh())) throw new Error("auth");
        await raw("/rest/v1/profiles", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: { user_id: me.id, display_name: dn.value.trim() || null, bio: bi.value.trim() || null, skills: sk.value.trim() || null, avatar, updated_at: new Date().toISOString() } });
        msg.className = "pfmsg ok"; msg.textContent = "تم الحفظ.";
      } catch (x) { msg.className = "pfmsg err"; msg.textContent = "تعذّر الحفظ. تأكد من الاتصال وأن الصورة صغيرة، ثم حاول مرة أخرى."; }
      sv.disabled = false;
    };
    upd(); app.append(card, f);
  }
  pick(); if (s) profileView(); else loginView();
})();
