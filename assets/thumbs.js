// econ.card — 갤러리 썸네일 (화면에 보일 때만 그려 초기 로딩을 줄인다)
(function () {
  var list = window.__THUMBS__;
  if (!list || !window.ECRenderers) return;

  function drawOne(t) {
    var canvas = document.getElementById("thumb-" + t.slug);
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var scale = canvas.width / 1080;
    ctx.save();
    ctx.scale(scale, scale);
    window.ECRenderers.draw(ctx, 1080, t.h, t.kind, t.defaults, t.catColor,
      { theme: t.theme, watermark: false, colorMode: "kr" });
    ctx.restore();
  }

  var seen = [];
  function drawSeen() { seen.forEach(drawOne); }

  if ("IntersectionObserver" in window) {
    var bySlug = {};
    list.forEach(function (t) { bySlug[t.slug] = t; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var slug = e.target.id.replace("thumb-", "");
        io.unobserve(e.target);
        if (bySlug[slug]) { seen.push(bySlug[slug]); drawOne(bySlug[slug]); }
      });
    }, { rootMargin: "300px" });
    list.forEach(function (t) {
      var c = document.getElementById("thumb-" + t.slug);
      if (c) io.observe(c);
    });
  } else {
    seen = list.slice();
    drawSeen();
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(drawSeen).catch(function () {});
  }
})();
