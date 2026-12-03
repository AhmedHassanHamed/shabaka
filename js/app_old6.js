(function () {
  "use strict";
  const C = window.CONFIG || {},
    D = window.I18N;
  const $ = (s) => document.querySelector(s) || document.createElement("div");
  function E(tag, cls, txt) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  const S = { lang: "ar", theme: null };
  try {
    const sv = JSON.parse(localStorage.getItem("shabaka") || "{}");
    if (sv.lang === "en") S.lang = "en";
    if (sv.theme === "dark" || sv.theme === "light") S.theme = sv.theme;
  } catch (e) {}
  const t = (k, l) => {
    l = l || S.lang;
    return (D[l] && D[l][k]) || D.ar[k] || k;
  };
  const CATS = ["web", "app", "custom"];
  const BANDS = [
    [5, 10],
    [10, 25],
    [25, 50],
    [50, 100],
    [100, 250],
    [250, 500],
    [500, 0],
  ];
  const bl = (b) => (b[1] ? "$" + b[0] + " – $" + b[1] : "$" + b[0] + "+");
  const half = (n) => "$" + +(n / 2).toFixed(2);
  const catO = [["web", "cat_web"], ["app", "cat_app"], ["custom", "cat_custom"]],
    bandO = BANDS.map((b, i) => [String(i), null, bl(b)]);
  const F = {
    cat: { n: "cat", l: "f_cat", type: "select", o: catO, req: 1 },
    title: { n: "title", l: "f_title", type: "text", max: 80, req: 1 },
    details: {
      n: "details",
      l: "f_details",
      type: "textarea",
      max: 1500,
      min: 20,
      req: 1,
    },
    reflink: { n: "reflink", l: "f_reflink", type: "url", max: 200 },
    band: { n: "band", l: "f_band", type: "select", o: bandO, req: 1 },
    band2: { n: "band", l: "f_minband", type: "select", o: bandO, req: 1 },
    deadline: {
      n: "deadline",
      l: "f_deadline",
      type: "select",
      o: ["d3", "d7", "d14", "d30", "d30p", "flex"].map((x) => [x, x]),
      req: 1,
    },
    exp: {
      n: "exp",
      l: "f_exp",
      type: "select",
      o: ["e0", "e1", "e3", "e5"].map((x) => [x, x]),
      req: 1,
    },
    link: { n: "link", l: "f_link", type: "url", max: 200, req: 1 },
    about: {
      n: "about",
      l: "f_about",
      type: "textarea",
      max: 1500,
      min: 20,
      req: 1,
    },
    avail: {
      n: "avail",
      l: "f_avail",
      type: "select",
      o: ["a_now", "a_week", "a_month"].map((x) => [x, x]),
      req: 1,
    },
    name: { n: "name", l: "f_name", type: "text", max: 80, req: 1 },
    contact: {
      n: "contact",
      l: "f_contact",
      type: "contact",
      max: 120,
      req: 1,
      h: "f_contact_h",
    },
    agc: { n: "agree", l: "f_agc", type: "checkbox" },
    agf: { n: "agree", l: "f_agf", type: "checkbox" },
    stype: {
      n: "type",
      l: "f_type",
      type: "select",
      o: ["tp_inq", "tp_cmp", "tp_fraud", "tp_pay", "tp_sug"].map((x) => [
        x,
        x,
      ]),
      req: 1,
    },
    sref: { n: "ref", l: "f_sref", type: "text", max: 40 },
    msg: {
      n: "details",
      l: "f_msg",
      type: "textarea",
      max: 1500,
      min: 20,
      req: 1,
    },
  };
  const FLOWS = {
    client: [
      { t: "sc1", f: [F.cat, F.title] },
      { t: "sc2", f: [F.details, F.reflink] },
      { t: "sc3", f: [F.band, F.deadline], x: "pay" },
      { t: "sc4", f: [F.name, F.contact, F.agc], x: "review" },
    ],
    freelancer: [
      { t: "sf1", f: [F.cat, F.exp] },
      { t: "sf2", f: [F.link, F.about] },
      { t: "sf3", f: [F.band2, F.avail] },
      { t: "sc4", f: [F.name, F.contact, F.agf], x: "review" },
    ],
    support: [{ t: null, f: [F.stype, F.sref, F.name, F.contact, F.msg] }],
  };
  const V = { client: {}, freelancer: {}, support: {} };
  let role = null,
    last = 0;
  const clean = (v) =>
    String(v)
      .replace(/[\u0000-\u001f\u007f<>]/g, " ")
      .trim()
      .slice(0, 1500);
  const lab = (f, v, l) => {
    if (f.type !== "select") return v;
    const o = f.o.find((x) => x[0] === v);
    return o ? o[2] || t(o[1], l) : v;
  };
  function chk(f, v) {
    v = (v || "").trim();
    if (f.type === "checkbox") return v === "1" ? "" : "e_agree";
    if (f.req && !v) return "e_req";
    if (!v) return "";
    if (f.min && v.length < f.min) return "e_min";
    if (f.type === "url" && !/^https:\/\/[^\s.\/]+\.[^\s]{2,}$/i.test(v))
      return "e_url";
    if (
      f.type === "contact" &&
      !(
        /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ||
        /^\+?[0-9][0-9 ]{7,17}$/.test(v)
      )
    )
      return "e_contact";
    return "";
  }
  function opt(v, txt) {
    const o = E("option", "", txt);
    o.value = v;
    return o;
  }
  function fieldEl(k, f, v) {
    const w = E("div", "fld"),
      id = k + "-" + f.n;
    let c;
    if (f.type === "checkbox") {
      const lb = E("label", "chk");
      c = E("input");
      c.type = "checkbox";
      c.id = id;
      c.checked = v[f.n] === "1";
      c.onchange = () => {
        v[f.n] = c.checked ? "1" : "";
      };
      lb.append(c, E("span", "", t(f.l)));
      w.append(lb);
    } else {
      const lb = E("label", "", t(f.l) + (f.req ? " *" : ""));
      lb.htmlFor = id;
      w.append(lb);
      if (f.type === "select") {
        c = E("select");
        c.append(opt("", t("sel")));
        f.o.forEach((o) => c.append(opt(o[0], o[2] || t(o[1]))));
      } else if (f.type === "textarea") c = E("textarea");
      else {
        c = E("input");
        c.type = f.type === "url" ? "url" : "text";
        if (f.type === "contact" || f.type === "url") c.dir = "ltr";
        if (f.type === "contact") c.inputMode = "email";
      }
      c.id = id;
      c.name = f.n;
      if (f.max) c.maxLength = f.max;
      if (f.n === "title" && !v[f.n]) {
        let pre = "";
        try { pre = (sessionStorage.getItem("shabaka_q") || "").slice(0, 80); } catch (_) {}
        if (pre) v[f.n] = pre;
      }
      c.value = v[f.n] || "";
      c.oninput = c.onchange = () => {
        v[f.n] =
          f.type === "contact"
            ? c.value.replace(/[٠-٩]/g, (x) => "٠١٢٣٤٥٦٧٨٩".indexOf(x))
            : c.value;
        if (f.n === "band" && k === "client") fillPay();
      };
      w.append(c);
    }
    if (f.h) w.append(E("small", "tk", t(f.h)));
    const er = E("small", "err");
    er.id = "err-" + id;
    er.setAttribute("role", "alert");
    w.append(er);
    c.setAttribute("aria-describedby", er.id);
    return w;
  }
  function fillPay(d) {
    d = d || $("#paybox");
    if (!d) return;
    const v = V.client;
    d.textContent = "";
    d.append(E("strong", "", t("pay_h")), E("br"));
    if (v.band === "" || v.band == null) {
      d.append(t("pay_none"));
      return;
    }
    const b = BANDS[+v.band],
      r = b[1] ? "$" + b[0] + " – $" + b[1] : "$" + b[0] + "+";
    d.append(t("rv_dep") + ": " + r, E("br"), t("rv_bal"));
  }
  function review(k, v) {
    const d = E("div", "rv"),
      dl = E("dl");
    d.append(E("h4", "", t("rv_title")));
    FLOWS[k].forEach((s) =>
      s.f.forEach((f) => {
        if (
          f.type === "checkbox" ||
          f.n === "name" ||
          f.n === "contact" ||
          !v[f.n]
        )
          return;
        dl.append(E("dt", "", t(f.l)), E("dd", "", lab(f, v[f.n])));
      }),
    );
    d.append(dl);
    if (k === "client" && v.band) {
      const p = E("div", "note");
      fillPay(p);
      d.append(p, E("p", "tk", t("rv_nc")));
    } else if (k === "freelancer") d.append(E("p", "note", t("rv_nf")));
    return d;
  }
  function mkForm(root, getKey) {
    let step = 0,
      res = null;
    function draw() {
      root.textContent = "";
      const k = getKey();
      if (!k) {
        root.append(E("p", "tk", t("pick")));
        return;
      }
      if (res) return done(k);
      const fl = FLOWS[k],
        st = fl[step],
        v = V[k];
      if (fl.length > 1) {
        const ol = E("ol", "steps");
        fl.forEach((s, i) => {
          const li = E(
            "li",
            i === step ? "on" : i < step ? "ok" : "",
            i + 1 + ". " + t(s.t),
          );
          if (i === step) li.setAttribute("aria-current", "step");
          ol.append(li);
        });
        root.append(ol);
      }
      const fm = E("form");
      fm.noValidate = true;
      const hp = E("input", "hp");
      hp.name = "website";
      hp.tabIndex = -1;
      hp.autocomplete = "off";
      hp.setAttribute("aria-hidden", "true");
      fm.append(hp);
      st.f.forEach((f) => fm.append(fieldEl(k, f, v)));
      if (st.x === "pay") {
        const d = E("div", "note");
        d.id = "paybox";
        fillPay(d);
        fm.append(d);
      }
      if (st.x === "review") fm.append(review(k, v));
      const nav = E("div", "wnav"),
        last_ = step === fl.length - 1;
      if (step > 0) {
        const b = E("button", "btn o", t("back"));
        b.type = "button";
        b.onclick = () => {
          step--;
          draw();
        };
        nav.append(b);
      }
      const nx = E(
        "button",
        "btn",
        t(last_ ? (k === "support" ? "send" : "submit") : "next"),
      );
      nx.type = "submit";
      nav.append(nx);
      fm.append(nav);
      fm.onsubmit = (e) => {
        e.preventDefault();
        if (!validate(k, fm, st, v)) return;
        if (!last_) {
          step++;
          draw();
          root.scrollIntoView({ block: "start" });
          return;
        }
        if (hp.value) {
          res = { ref: "SH-0", mode: "manual", msg: "" };
          draw();
          return;
        }
        if (Date.now() - last < 30000) {
          const m = fm.querySelector(".wnav");
          fm.querySelectorAll(".e30").forEach((x) => x.remove());
          const w = E("p", "err e30", t("e_wait"));
          w.setAttribute("role", "alert");
          m.before(w);
          return;
        }
        res = send(k);
        last = Date.now();
        draw();
      };
      root.append(fm);
    }
    function done(k) {
      const d = E("div", "rv");
      d.append(
        E("h3", "", t("ok_title")),
        E("p", "", t("ok_ref") + ": " + res.ref),
        E(
          "p",
          "",
          t(k === "client" ? "ok_c" : k === "freelancer" ? "ok_f" : "ok_s"),
        ),
      );
      if (res.msg) {
        d.append(
          E(
            "p",
            "tk",
            t(
              res.mode === "wa"
                ? "ok_wa"
                : res.mode === "mail"
                  ? "ok_mail"
                  : "ok_manual",
            ),
          ),
          E("pre", "", res.msg),
        );
      }
      const b = E("button", "btn o", t("ok_new"));
      b.type = "button";
      b.onclick = () => {
        V[k] = {};
        res = null;
        step = 0;
        draw();
      };
      d.append(b);
      root.append(d);
    }
    draw.reset = () => {
      step = 0;
      res = null;
      draw();
    };
    return draw;
  }
  function validate(k, fm, st, v) {
    let first = null;
    st.f.forEach((f) => {
      const e = chk(f, v[f.n]),
        el = fm.querySelector("#err-" + k + "-" + f.n);
      el.textContent = e ? t(e) : "";
      if (e && !first) first = fm.querySelector("#" + k + "-" + f.n);
    });
    if (first) {
      first.focus();
      return false;
    }
    return true;
  }
  function send(k) {
    const ref =
      "SH-" +
      new Date().toISOString().slice(2, 10).replace(/-/g, "") +
      "-" +
      (1000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000));
    const L = [D.ar["msg_" + k], "المرجع: " + ref];
    FLOWS[k].forEach((s) =>
      s.f.forEach((f) => {
        const x = V[k][f.n];
        if (!x) return;
        L.push(
          D.ar[f.l] +
            ": " +
            (f.type === "checkbox" ? "نعم" : clean(lab(f, x, "ar"))),
        );
      }),
    );
    if (k === "client" && V.client.band !== "" && V.client.band != null) {
      const b = BANDS[+V.client.band];
      L.push(
        "نطاق الميزانية: " +
          (b[1] ? "$" + b[0] + " – $" + b[1] : "$" + b[0] + "+"),
      );
    }
    const msg = L.join("\n");
    let mode = "manual";
  if (/^\d{8,15}$/.test(C.whatsapp || "")) {
      mode = "wa";
      window.open(
        "https://wa.me/" + C.whatsapp + "?text=" + encodeURIComponent(msg),
        "_blank",
        "noopener",
      );
    } else if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(C.email || "")) {
      mode = "mail";
      location.href =
        "mailto:" +
        C.email +
        "?subject=" +
        encodeURIComponent(D.ar["msg_" + k] + " " + ref) +
        "&body=" +
        encodeURIComponent(msg);
    }
    return { ref, msg, mode };
  }
  const wiz = mkForm($("#wz"), () => role),
    sup = mkForm($("#sp"), () => "support");
  const hasWz = !!document.querySelector("#wz");
  function setRole(r, cat, scroll) {
    if (!hasWz) {
      location.href = "start.html?r=" + r + (cat ? "&cat=" + cat : "");
      return;
    }
    role = r;
    if (cat) V.client.cat = cat;
    ["client", "freelancer"].forEach((x) =>
      $("#t-" + x).setAttribute("aria-selected", String(x === r)),
    );
    wiz.reset();
    if (scroll) $("#start").scrollIntoView({ behavior: "smooth" });
  }
  document
    .querySelectorAll("[data-role]")
    .forEach((b) =>
      b.addEventListener("click", () =>
        setRole(b.dataset.role, null, !b.closest("#start")),
      ),
    );
  function cats() {
    const g = $("#cats");
    g.textContent = "";
    CATS.forEach((c, i) => {
      const d = E("div", "c");
      d.append(
        E("span", "n", String(i + 1)),
        E("h3", "", t("cat_" + c)),
        E("p", "", t("cd_" + c)),
      );
      {
        const b = E(
          "button",
          "link",
          t("order") + (S.lang === "ar" ? " ←" : " →"),
        );
        b.type = "button";
        b.onclick = () => setRole("client", c, true);
        d.append(b);
      }
      g.append(d);
    });
    const bs = $("#bands");
    bs.textContent = "";
    BANDS.forEach((b) => bs.append(E("li", "", bl(b))));
  }
  const NS = "http://www.w3.org/2000/svg";
  function icon(paths) {
    const s = document.createElementNS(NS, "svg");
    const at = {
      viewBox: "0 0 24 24",
      width: "20",
      height: "20",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    };
    Object.keys(at).forEach((k) => s.setAttribute(k, at[k]));
    paths.forEach((d) => {
      const p = document.createElementNS(NS, "path");
      p.setAttribute("d", d);
      s.append(p);
    });
    return s;
  }
  const SUN = [
    "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z",
    "M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4",
  ];
  const MOON = ["M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"];
  const dark = () =>
    S.theme
      ? S.theme === "dark"
      : matchMedia("(prefers-color-scheme:dark)").matches;
  function apply() {
    const r = document.documentElement;
    r.lang = S.lang;
    r.dir = S.lang === "ar" ? "rtl" : "ltr";
    const pg = (location.pathname.split("/").pop() || "index.html").replace(".html", "");
    document.title =
      pg !== "index" && D.ar["ex_" + pg + "_t"]
        ? t("ex_" + pg + "_t") + " | Shabaka"
        : S.lang === "ar"
          ? "شبكة | Shabaka — تنفيذ مشاريع البرمجة بإشراف أحمد حسن"
          : "Shabaka — programming projects, delivered under Ahmed Hassan's supervision";
    if (S.theme) r.dataset.theme = S.theme;
    else r.removeAttribute("data-theme");
    document.querySelectorAll("[data-i18n]").forEach((n) => {
      n.textContent = t(n.dataset.i18n);
    });
    $("#lang").textContent = S.lang === "ar" ? "EN" : "عربي";
    const th = $("#theme"),
      lbl = t(dark() ? "to_light" : "to_dark");
    th.textContent = "";
    th.append(icon(dark() ? SUN : MOON));
    th.setAttribute("aria-label", lbl);
    th.title = lbl;
    const wa = /^\d{8,15}$/.test(C.whatsapp || ""),
      em = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(C.email || "");
    $("#cw").hidden = !wa;
    $("#ce").hidden = !em;
    if (wa) $("#cw").href = "https://wa.me/" + C.whatsapp;
    if (em) $("#ce").href = "mailto:" + C.email;
    document.querySelectorAll("[data-iph]").forEach((n) => {
      n.placeholder = t(n.dataset.iph);
    });
    document.querySelectorAll("[data-ilabel]").forEach((n) => {
      n.setAttribute("aria-label", t(n.dataset.ilabel));
      n.title = t(n.dataset.ilabel);
    });
    const cu = location.pathname.split("/").pop() || "index.html";
    document.querySelectorAll("a.ic").forEach((n) => {
      if (n.getAttribute("href") === cu) n.setAttribute("aria-current", "true");
    });
    cats();
    wiz();
    sup();
    try {
      localStorage.setItem("shabaka", JSON.stringify(S));
    } catch (e) {}
  }
  $("#lang").onclick = () => {
    S.lang = S.lang === "ar" ? "en" : "ar";
    apply();
  };
  $("#theme").onclick = () => {
    S.theme = dark() ? "light" : "dark";
    apply();
  };
  const nav = $("#nav"),
    mb = $("#mb");
  mb.onclick = () => {
    mb.setAttribute("aria-expanded", String(nav.classList.toggle("open")));
  };
  nav.addEventListener("click", (e) => {
    if (e.target.tagName === "A") {
      nav.classList.remove("open");
      mb.setAttribute("aria-expanded", "false");
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      nav.classList.remove("open");
      mb.setAttribute("aria-expanded", "false");
    }
  });
  const spy = [...document.querySelectorAll("nav a[href^='#']")]
    .map((a) => [a, document.querySelector(a.getAttribute("href"))])
    .filter((x) => x[1]);
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (!e.isIntersecting) return;
          spy.forEach(([a, s]) =>
            s === e.target
              ? a.setAttribute("aria-current", "true")
              : a.removeAttribute("aria-current"),
          );
        }),
      { rootMargin: "-40% 0px -55% 0px" },
    );
    spy.forEach((x) => io.observe(x[1]));
  }
  const A = C.analytics || {};
  if (A.provider && A.id && navigator.doNotTrack !== "1") {
    const s = document.createElement("script");
    s.defer = true;
    let ok = false;
    if (A.provider === "goatcounter" && /^[a-z0-9-]+$/i.test(A.id)) {
      s.src = "https://gc.zgo.at/count.js";
      s.dataset.goatcounter = "https://" + A.id + ".goatcounter.com/count";
      ok = true;
    } else if (A.provider === "plausible" && /^[a-z0-9.-]+$/i.test(A.id)) {
      s.src = "https://plausible.io/js/script.js";
      s.dataset.domain = A.id;
      ok = true;
    }
    if (ok) document.head.append(s);
  }
    if (/^\d{8,15}$/.test(C.whatsapp || "")) {
    const w = document.createElement("a");
    w.className = "wafab";
    w.href = "https://wa.me/" + C.whatsapp;
    w.target = "_blank";
    w.rel = "noopener";
    w.setAttribute("aria-label", "WhatsApp");
    const NS = "http://www.w3.org/2000/svg";
    const sv = document.createElementNS(NS, "svg");
    sv.setAttribute("viewBox", "0 0 32 32");
    sv.setAttribute("width", "30");
    sv.setAttribute("height", "30");
    sv.setAttribute("aria-hidden", "true");
    const pa = document.createElementNS(NS, "path");
    pa.setAttribute("fill", "currentColor");
    pa.setAttribute("d", "M16.04 3C9.4 3 4 8.4 4 15.03c0 2.12.55 4.19 1.6 6.01L4 29l8.14-1.56a12 12 0 0 0 3.9.65C22.68 28.09 28 22.69 28 16.05 28 9.4 22.68 3 16.04 3zm0 22.04c-1.2 0-2.38-.2-3.5-.6l-.25-.1-4.83.93.96-4.7-.17-.27a9.9 9.9 0 0 1-1.5-5.27c0-5.5 4.47-9.97 9.97-9.97S26 9.53 26 15.03s-4.47 10.01-9.96 10.01zm5.47-7.5c-.3-.15-1.77-.87-2.05-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07a8.2 8.2 0 0 1-2.4-1.48 9 9 0 0 1-1.66-2.06c-.17-.3 0-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.08 4.49.7.3 1.26.49 1.69.62.7.23 1.35.2 1.86.12.57-.08 1.77-.72 2.02-1.42.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.35z");
    sv.append(pa);
    w.append(sv);
    document.body.append(w);
  }
  const sbx = document.querySelector(".sbox");
  if (sbx && sbx.id === "sbox") sbx.addEventListener("submit", (e) => {
    e.preventDefault();
    try { sessionStorage.setItem("shabaka_q", sbx.elements.q.value.trim()); } catch (_) {}
    location.href = "start.html?r=client";
  });
  const qs = new URLSearchParams(location.search);
  if (hasWz && qs.get("r")) setRole(qs.get("r") === "freelancer" ? "freelancer" : "client", ["web", "app", "custom"].includes(qs.get("cat")) ? qs.get("cat") : null, false);
  const cur = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll("#nav a").forEach((x) => {
    if (x.getAttribute("href") === cur) x.setAttribute("aria-current", "true");
  });
  apply();
})();

/* works page nav link (injected so every page stays in sync) */
(function () {
  try {
    var nav = document.getElementById("nav");
    if (!nav || nav.querySelector('a[href="works.html"]')) return;
    var a = document.createElement("a");
    a.href = "works.html";
    a.textContent = document.documentElement.lang === "en" ? "Work" : "الأعمال";
    var svc = nav.querySelector('a[href="services.html"]');
    if (svc && svc.nextSibling) nav.insertBefore(a, svc.nextSibling);
    else nav.appendChild(a);
    if ((location.pathname.split("/").pop() || "index.html") === "works.html") a.setAttribute("aria-current", "true");
    var lb = document.getElementById("lang");
    if (lb) lb.addEventListener("click", function () {
      setTimeout(function () {
        a.textContent = document.documentElement.lang === "en" ? "Work" : "الأعمال";
      }, 60);
    });
  } catch (e) {}
})();

/* site-wide footer (injected so every page stays in sync) */
(function () {
  try {
    var cur = location.pathname.split("/").pop() || "index.html";
    if (["admin.html", "messages.html", "notifications.html", "profile.html"].indexOf(cur) !== -1) return;
    var f = document.querySelector("footer");
    if (!f || f.getAttribute("data-ft")) return;
    f.setAttribute("data-ft", "1");
    f.className = "ft";
    if (!document.querySelector('link[href^="css/footer.css"]')) {
      var lk = document.createElement("link");
      lk.rel = "stylesheet";
      lk.href = "css/footer.css?v=1";
      document.head.appendChild(lk);
    }
    var I = window.I18N || { ar: {}, en: {} };
    var C = window.CONFIG || {};
    var T = {
      ar: {
        tag: "تنفيذ مشاريع البرمجة بإشراف أحمد حسن. سعر مكتوب قبل البدء، وتسليم مراجَع، ودعم بالعربي.",
        c1: "شبكة", c2: "الخدمات", c3: "روابط",
        pay: "وسائل الدفع", wd: "وسائل السحب للمنفذ",
        note: "الدفع قبل بدء التنفيذ، والمبلغ محفوظ حتى تقبل التسليم. العمولة على المنفذ فقط.",
        copy: "© 2026 شبكة / Shabaka — جميع الحقوق محفوظة",
        about: "من نحن", how: "كيف تعمل", safety: "الأمان والثقة", reviews: "التقييمات", contact: "تواصل",
        services: "الخدمات", works: "الأعمال", pricing: "الأسعار والدفع", start: "ابدأ مشروعك",
        faq: "الأسئلة الشائعة", agreement: "اتفاقية العمل", join: "العمل معنا",
        terms: "شروط الاستخدام", privacy: "سياسة الخصوصية",
        soc: "تواصل معنا", wa: "واتساب", gh: "جيت هاب", yt: "يوتيوب", mail: "البريد",
        qr: "امسح الكود للدفع عبر إنستاباي", paylink: "رابط دفع إنستاباي",
        vf: "فودافون كاش: متاحة كطريقة دفع، وبنأكدلك رقم المحفظة قبل ما تحوّل أي مبلغ."
      },
      en: {
        tag: "Programming projects delivered under Ahmed Hassan's supervision. Fixed written price, reviewed delivery, Arabic support.",
        c1: "Shabaka", c2: "Services", c3: "Links",
        pay: "Payment methods", wd: "Withdrawal for freelancers",
        note: "Payment before work starts; the amount is held until you accept delivery. Commission is charged to the freelancer only.",
        copy: "© 2026 Shabaka — All rights reserved",
        about: "About", how: "How it works", safety: "Safety and trust", reviews: "Reviews", contact: "Contact",
        services: "Services", works: "Work", pricing: "Pricing and payment", start: "Start a project",
        faq: "FAQ", agreement: "Agreement", join: "Work with us",
        terms: "Terms of use", privacy: "Privacy policy",
        soc: "Reach us", wa: "WhatsApp", gh: "GitHub", yt: "YouTube", mail: "Email",
        qr: "Scan to pay with InstaPay", paylink: "InstaPay payment link",
        vf: "Vodafone Cash: accepted as a payment method; we confirm the wallet number with you before you send any amount."
      }
    };
    var NS = "http://www.w3.org/2000/svg";
    function E(tag, cls, txt) {
      var e = document.createElement(tag);
      if (cls) e.className = cls;
      if (txt != null) e.textContent = txt;
      return e;
    }
    function svg(d, size, box) {
      var s = document.createElementNS(NS, "svg");
      s.setAttribute("viewBox", box || "0 0 24 24");
      s.setAttribute("width", size);
      s.setAttribute("height", size);
      s.setAttribute("aria-hidden", "true");
      var p = document.createElementNS(NS, "path");
      p.setAttribute("fill", "currentColor");
      p.setAttribute("d", d);
      s.appendChild(p);
      return s;
    }
    var IC = {
      check: "M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z",
      wa: "M16.04 3C9.4 3 4 8.4 4 15.03c0 2.12.55 4.19 1.6 6.01L4 29l8.14-1.56a12 12 0 0 0 3.9.65C22.68 28.09 28 22.69 28 16.05 28 9.4 22.68 3 16.04 3zm0 22.04c-1.2 0-2.38-.2-3.5-.6l-.25-.1-4.83.93.96-4.7-.17-.27a9.9 9.9 0 0 1-1.5-5.27c0-5.5 4.47-9.97 9.97-9.97S26 9.53 26 15.03s-4.47 10.01-9.96 10.01zm5.47-7.5c-.3-.15-1.77-.87-2.05-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07a8.2 8.2 0 0 1-2.4-1.48 9 9 0 0 1-1.66-2.06c-.17-.3 0-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.08 4.49.7.3 1.26.49 1.69.62.7.23 1.35.2 1.86.12.57-.08 1.77-.72 2.02-1.42.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.35z",
      gh: "M12 2C6.48 2 2 6.58 2 12.25c0 4.53 2.87 8.37 6.84 9.73.5.1.68-.22.68-.49 0-.24-.01-.87-.01-1.71-2.78.62-3.37-1.37-3.37-1.37-.45-1.19-1.11-1.5-1.11-1.5-.91-.64.07-.62.07-.62 1 .07 1.53 1.06 1.53 1.06.89 1.57 2.34 1.12 2.91.86.09-.66.35-1.12.63-1.38-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05a9.4 9.4 0 0 1 2.5-.34c.85 0 1.71.12 2.5.34 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.81-4.57 5.06.36.32.68.94.68 1.9 0 1.37-.01 2.47-.01 2.81 0 .27.18.6.69.49A10.06 10.06 0 0 0 22 12.25C22 6.58 17.52 2 12 2z",
      yt: "M23 7.5a3 3 0 0 0-2.1-2.1C19 4.9 12 4.9 12 4.9s-7 0-8.9.5A3 3 0 0 0 1 7.5C.5 9.4.5 12 .5 12s0 2.6.5 4.5a3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1c.5-1.9.5-4.5.5-4.5s0-2.6-.5-4.5zM9.7 15.6V8.4l6.2 3.6-6.2 3.6z",
      mail: "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm0 2v.4l8 5 8-5V6H4zm16 12V8.6l-7.5 4.7a1 1 0 0 1-1 0L4 8.6V18h16z"
    };
    function col(title, items) {
      var d = E("div", "ftcol");
      d.appendChild(E("h4", "", title));
      var ul = E("ul");
      items.forEach(function (it) {
        var li = E("li");
        var a = E("a", "", it[1]);
        a.href = it[0];
        li.appendChild(a);
        ul.appendChild(li);
      });
      d.appendChild(ul);
      return d;
    }
    var IPA = "https://ipn.eg/S/ahmedhassanhamed-cz/instapay/3xiD5K";
    function badge(cls, html, label, href) {
      var s = E(href ? "a" : "span", "badge " + cls);
      s.innerHTML = html;
      s.style.direction = "ltr";
      if (cls === "b-paypal") s.style.gap = "0";
      if (cls === "b-vodafone") {
        s.style.background = "#e60000";
        s.style.color = "#fff";
      }
      if (cls === "b-mc") {
        var cs = s.querySelectorAll(".circles i");
        for (var ci = 0; ci < cs.length; ci++) {
          cs[ci].style.width = "14px";
          cs[ci].style.height = "14px";
          cs[ci].style.borderRadius = "50%";
          cs[ci].style.display = "block";
          cs[ci].style.mixBlendMode = "normal";
        }
        if (cs[1]) cs[1].style.marginInlineStart = "-5px";
      }
      if (label) s.setAttribute("aria-label", label);
      if (href) {
        s.href = href;
        s.target = "_blank";
        s.rel = "noopener";
        s.style.textDecoration = "none";
      }
      return s;
    }
    function build() {
      var l = document.documentElement.lang === "en" ? "en" : "ar";
      var t = function (k) { return (T[l] && T[l][k]) || T.ar[k] || k; };
      var dict = I[l] || I.ar || {};
      f.textContent = "";
      var wrap = E("div", "w ftin");

      var brand = E("div", "ftbrand");
      var logo = E("a", "ftlogo");
      logo.href = "index.html";
      var img = document.createElement("img");
      img.src = "assets/logo.svg";
      img.alt = "";
      img.width = 30;
      img.height = 30;
      logo.appendChild(img);
      logo.appendChild(E("span", "", "شبكة"));
      brand.appendChild(logo);
      brand.appendChild(E("p", "fttag", t("tag")));
      var chips = E("ul", "ftchips");
      ["fs1", "fs2", "fs3"].forEach(function (k) {
        if (!dict[k]) return;
        var li = E("li");
        li.appendChild(svg(IC.check, 15));
        li.appendChild(E("span", "", dict[k]));
        chips.appendChild(li);
      });
      brand.appendChild(chips);
      var soc = E("ul", "ftsoc");
      var wa = String(C.whatsapp || "");
      var em = String(C.email || "");
      var links = [];
      if (/^\d{8,15}$/.test(wa)) links.push(["https://wa.me/" + wa, IC.wa, "soc-wa", t("wa")]);
      links.push(["https://github.com/AhmedHassanHamed", IC.gh, "soc-gh", t("gh")]);
      links.push(["https://www.youtube.com/@AhmedHassanDev", IC.yt, "soc-yt", t("yt")]);
      if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) links.push(["mailto:" + em, IC.mail, "soc-mail", t("mail")]);
      links.forEach(function (x) {
        var li = E("li");
        var a = E("a", x[2]);
        a.href = x[0];
        a.setAttribute("aria-label", x[3]);
        a.title = x[3];
        if (x[0].indexOf("http") === 0) { a.target = "_blank"; a.rel = "noopener"; }
        a.appendChild(svg(x[1], 19, x[2] === "soc-wa" ? "0 0 32 32" : "0 0 24 24"));
        li.appendChild(a);
        soc.appendChild(li);
      });
      brand.appendChild(soc);
      wrap.appendChild(brand);

      wrap.appendChild(col(t("c1"), [
        ["about.html", t("about")],
        ["how.html", t("how")],
        ["safety.html", t("safety")],
        ["reviews.html", t("reviews")],
        ["contact.html", t("contact")]
      ]));
      wrap.appendChild(col(t("c2"), [
        ["services.html", t("services")],
        ["works.html", t("works")],
        ["pricing.html", t("pricing")],
        ["start.html", t("start")]
      ]));
      wrap.appendChild(col(t("c3"), [
        ["faq.html", t("faq")],
        ["agreement.html", t("agreement")],
        ["join.html", t("join")]
      ]));

      var pay = E("div", "ftpay");
      pay.appendChild(E("h4", "", t("pay")));
      var b1 = E("div", "badges");
      b1.appendChild(badge("b-instapay", "InstaPay", t("paylink"), IPA));
      b1.appendChild(badge("b-vodafone", "Vodafone Cash", "Vodafone Cash"));
      b1.appendChild(badge("b-paypal", "<b>Pay</b>Pal", "PayPal"));
      b1.appendChild(badge("b-visa", "VISA", "Visa"));
      b1.appendChild(badge("b-mc", '<span class="circles"><i></i><i></i></span>Mastercard', "Mastercard"));
      pay.appendChild(b1);
      pay.appendChild(E("h4", "", t("wd")));
      var b2 = E("div", "badges");
      b2.appendChild(badge("b-paypal", "<b>Pay</b>Pal", "PayPal"));
      b2.appendChild(badge("b-instapay", "InstaPay", t("paylink"), IPA));
      pay.appendChild(b2);
      var qr = E("div", "ftqr");
      qr.style.display = "flex";
      qr.style.alignItems = "center";
      qr.style.gap = "10px";
      qr.style.margin = "0 0 12px";
      var qa = document.createElement("a");
      qa.href = IPA;
      qa.target = "_blank";
      qa.rel = "noopener";
      var qi = document.createElement("img");
      qi.src = "assets/3-instapay-qr.jpg?v=1";
      qi.onerror = function () {
        if (qi.dataset.r) return;
        qi.dataset.r = "1";
        qi.src = "assets/3-instapay-qr.jpg?v=" + Date.now();
      };
      qi.alt = "InstaPay QR";
      qi.width = 84;
      qi.height = 84;
      qi.style.width = "84px";
      qi.style.height = "84px";
      qi.style.borderRadius = "10px";
      qi.style.background = "#fff";
      qi.style.padding = "4px";
      qi.style.border = "1px solid var(--line)";
      qi.style.display = "block";
      qa.appendChild(qi);
      qr.appendChild(qa);
      var qn = E("p", "ftpaynote", t("qr"));
      qn.style.margin = "0";
      qr.appendChild(qn);
      pay.appendChild(qr);
      pay.appendChild(E("p", "ftpaynote", t("note")));
      wrap.appendChild(pay);
      f.appendChild(wrap);

      var legal = E("div", "w ftlegal");
      [["terms", "terms_body"], ["privacy", "privacy_body"]].forEach(function (x) {
        if (!dict[x[1]]) return;
        var d = document.createElement("details");
        var s = document.createElement("summary");
        s.textContent = t(x[0]);
        d.appendChild(s);
        d.appendChild(E("p", "", dict[x[1]]));
        legal.appendChild(d);
      });
      if (legal.children.length) f.appendChild(legal);

      var bar = E("div", "ftbar");
      var barin = E("div", "w ftbarin");
      barin.appendChild(E("p", "", t("copy")));
      var mu = E("ul");
      [["terms", "terms_body"], ["privacy", "privacy_body"]].forEach(function (x) {
        if (!dict[x[1]]) return;
        var li = E("li");
        var a = E("a", "", t(x[0]));
        a.href = "#";
        a.onclick = function (e) {
          e.preventDefault();
          var ds = f.querySelectorAll(".ftlegal details");
          var i = x[0] === "terms" ? 0 : 1;
          if (ds[i]) { ds[i].open = true; ds[i].scrollIntoView({ block: "center" }); }
        };
        li.appendChild(a);
        mu.appendChild(li);
      });
      var li2 = E("li");
      var a2 = E("a", "", t("agreement"));
      a2.href = "agreement.html";
      li2.appendChild(a2);
      mu.appendChild(li2);
      var li3 = E("li");
      var a3 = E("a", "", t("join"));
      a3.href = "join.html";
      li3.appendChild(a3);
      mu.appendChild(li3);
      barin.appendChild(mu);
      bar.appendChild(barin);
      f.appendChild(bar);
    }
    build();
    var lb = document.getElementById("lang");
    if (lb) lb.addEventListener("click", function () { setTimeout(build, 60); });

    function vfLine() {
      var card = document.querySelector('[data-i18n="pm_card"]');
      if (!card) return;
      var l2 = document.documentElement.lang === "en" ? "en" : "ar";
      var txt = (T[l2] && T[l2].vf) || T.ar.vf;
      var p = document.getElementById("pm-vf");
      if (!p) {
        p = document.createElement("p");
        p.id = "pm-vf";
        if (card.parentNode) card.parentNode.insertBefore(p, card.nextSibling);
      }
      p.textContent = txt;
    }
    vfLine();
    if (lb) lb.addEventListener("click", function () { setTimeout(vfLine, 80); });
  } catch (e) {}
})();
