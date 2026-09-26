// econ.card — 공통 스크립트 (쿠키 배너 + 무드 필터)
(function () {
  var KEY = "econcard_cookie_ok";
  var banner = document.getElementById("cookie-banner");
  if (banner) {
    try {
      if (!localStorage.getItem(KEY)) banner.classList.add("is-visible");
    } catch (e) { banner.classList.add("is-visible"); }
    var btn = document.getElementById("cookie-accept");
    if (btn) {
      btn.addEventListener("click", function () {
        banner.classList.remove("is-visible");
        try { localStorage.setItem(KEY, "1"); } catch (e) {}
      });
    }
  }

  var chips = document.querySelectorAll(".filter-chip");
  var tiles = document.querySelectorAll(".tpl-card");
  if (chips.length && tiles.length) {
    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        chips.forEach(function (c) { c.classList.remove("is-active"); });
        chip.classList.add("is-active");
        var target = chip.dataset.filter;
        tiles.forEach(function (tile) {
          var show = target === "all" || tile.dataset.mood === target;
          tile.style.display = show ? "" : "none";
        });
      });
    });
  }
})();
