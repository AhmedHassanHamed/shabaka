/* works page: project thumbnail lightbox (vanilla, no libraries) */
(function () {
  var imgs = document.querySelectorAll("img.wkimg");
  if (!imgs.length) return;

  var lb = document.createElement("div");
  lb.className = "lb";
  lb.setAttribute("role", "dialog");
  lb.setAttribute("aria-modal", "true");
  lb.setAttribute("aria-label", "Project preview");
  lb.innerHTML =
    '<button class="lbx" type="button" aria-label="إغلاق / Close">' +
    '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">' +
    '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>' +
    "</button><img alt=\"\" />";
  document.body.appendChild(lb);

  var big = lb.querySelector("img");
  var last = null;

  function open(img) {
    last = img;
    big.src = img.currentSrc || img.src;
    big.alt = img.alt || "";
    lb.classList.add("on");
    document.body.classList.add("lbopen");
    lb.querySelector(".lbx").focus();
  }

  function close() {
    lb.classList.remove("on");
    document.body.classList.remove("lbopen");
    if (last && last.focus) last.focus();
    window.setTimeout(function () {
      if (!lb.classList.contains("on")) big.removeAttribute("src");
    }, 220);
  }

  Array.prototype.forEach.call(imgs, function (img) {
    img.classList.add("zoomable");
    img.setAttribute("role", "button");
    img.setAttribute("tabindex", "0");
    img.addEventListener("click", function () {
      open(img);
    });
    img.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        open(img);
      }
    });
  });

  lb.addEventListener("click", function (e) {
    if (e.target === big || e.target === lb || e.target.closest(".lbx")) close();
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && lb.classList.contains("on")) close();
  });
})();
