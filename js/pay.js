(function () {
  var P = (window.CONFIG && window.CONFIG.pay) || {};
  var $ = function (i) { return document.getElementById(i); };
  function link(btn, soon, url) {
    if (url) { btn.href = url; btn.target = "_blank"; soon.hidden = true; }
    else { btn.hidden = true; soon.hidden = false; }
  }
  var pm = String(P.paypalMe || "").replace(/[^A-Za-z0-9._-]/g, "");
  link($("ppb"), $("pps"), pm ? "https://www.paypal.me/" + pm : "");
  var pz = String(P.paymobLink || "");
  link($("vzb"), $("vzs"), /^https:\/\//.test(pz) ? pz : "");
  var n = String(P.instapay || "");
  $("ipn").textContent = n;
  $("ipc").addEventListener("click", function () {
    if (navigator.clipboard) navigator.clipboard.writeText(n);
  });
})();
