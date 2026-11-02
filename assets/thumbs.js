// econ.card — 갤러리 썸네일 (각 템플릿의 기본 문구로 실제 디자인을 작게 그린다)
(function () {
  var list = window.__THUMBS__;
  if (!list || !window.ECRenderers) return;

  function drawAll() {
    list.forEach(function (t) {
      var canvas = document.getElementById("thumb-" + t.slug);
      if (!canvas) return;
      var ctx = canvas.getContext("2d");
      var scale = canvas.width / 1080;
      ctx.save();
      ctx.scale(scale, scale);
      window.ECRenderers.draw(ctx, 1080, t.h, t.kind, t.defaults, t.catColor,
        { theme: t.theme, watermark: false, colorMode: "kr" });
      ctx.restore();
    });
  }

  drawAll();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(drawAll).catch(function () {});
    setTimeout(drawAll, 500);
    setTimeout(drawAll, 1500);
  }
})();
