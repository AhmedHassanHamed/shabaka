(function () {
  "use strict";
  const C = (window.CONFIG && window.CONFIG.chat) || {}, app = document.getElementById("app");
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const SK = "shabaka_admin";
  const h = new URLSearchParams(location.hash.slice(1));
  if (h.get("access_token")) {
    localStorage.setItem(SK, JSON.stringify({ access_token: h.get("access_token"), refresh_token: h.get("refresh_token"), expires_at: +h.get("expires_at") || Math.floor(Date.now() / 1000) + 3000 }));
    location.replace("messages.html"); return;
  }
  let has = null; try { has = JSON.parse(localStorage.getItem(SK) || "null"); } catch (e) {}
  if (has && has.access_token) { location.replace("messages.html"); return; }
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(C.url || "") || !C.anonKey) { app.append(el("h1", "", "غير مفعّل")); return; }
  app.append(el("h1", "", "دخول المدير"), el("p", "", "اكتب بريدك لنرسل لك رابط دخول. يعمل فقط للبريد المسموح، وبعدها تبقى مسجّلًا ويظهر لك الصندوق داخل الموقع."));
  const f = el("form"), i = el("input"), b = el("button", "btn", "أرسل الرابط"), m = el("p");
  i.type = "email"; i.required = true; i.placeholder = "email"; b.type = "submit"; f.append(i, b); app.append(f, m);
  f.onsubmit = async (e) => {
    e.preventDefault();
    try {
      const r = await fetch(C.url + "/auth/v1/otp?redirect_to=" + encodeURIComponent(location.origin + location.pathname), { method: "POST", headers: { apikey: C.anonKey, "Content-Type": "application/json" }, body: JSON.stringify({ email: i.value.trim(), create_user: true }) });
      m.textContent = r.ok ? "تم الإرسال. افتح الرابط من بريدك." : "تعذر الإرسال.";
    } catch (x) { m.textContent = "تعذر الإرسال."; }
  };
})();
