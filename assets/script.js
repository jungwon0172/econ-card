// econ.card — 공통 스크립트 (쿠키 배너 + 갤러리 3단 필터)
(function () {
  // ---- 쿠키 배너 (hidden 속성 대신 클래스로 제어) ----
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

  // ---- 갤러리 필터: 스타일 / 주제 / 비율 (AND 조건) ----
  var chips = document.querySelectorAll(".filter-chip[data-group]");
  var tiles = document.querySelectorAll(".tpl-card");
  if (!chips.length || !tiles.length) return;

  var active = { mood: "all", topic: "all", format: "all" };
  var countEl = document.getElementById("resultCount");
  var emptyEl = document.getElementById("emptyNote");

  function apply() {
    var shown = 0;
    tiles.forEach(function (tile) {
      var ok = (active.mood === "all" || tile.dataset.mood === active.mood) &&
               (active.topic === "all" || tile.dataset.topic === active.topic) &&
               (active.format === "all" || tile.dataset.format === active.format);
      tile.style.display = ok ? "" : "none";
      if (ok) shown++;
    });
    if (countEl) countEl.textContent = shown + "개의 템플릿";
    if (emptyEl) emptyEl.style.display = shown === 0 ? "block" : "none";
  }

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      var group = chip.dataset.group;
      document.querySelectorAll('.filter-chip[data-group="' + group + '"]').forEach(function (c) {
        c.classList.remove("is-active");
      });
      chip.classList.add("is-active");
      active[group] = chip.dataset.filter;
      apply();
    });
  });
})();
