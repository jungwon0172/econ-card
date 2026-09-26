// econ.card — 템플릿 캔버스 편집기
// window.__TEMPLATE__ = { kind, catColor, defaults } 는 각 상세 페이지에서 주입됩니다.
// 실제 그리기 로직은 renderers.js(window.ECRenderers)를 공유해서 씁니다.
(function () {
  var tpl = window.__TEMPLATE__;
  if (!tpl || !window.ECRenderers) return;

  var canvas = document.getElementById("tplCanvas");
  var ctx = canvas.getContext("2d");
  var W = canvas.width, H = canvas.height;
  var state = Object.assign({}, tpl.defaults);

  function draw() {
    window.ECRenderers.draw(ctx, W, H, tpl.kind, state, tpl.catColor);
  }

  // ---------------- 폼 바인딩 ----------------

  var form = document.getElementById("editorForm");
  form.querySelectorAll("[data-field]").forEach(function (el) {
    el.addEventListener("input", function () {
      state[el.dataset.field] = el.value;
      draw();
    });
  });

  // ---------------- 다운로드 ----------------

  document.getElementById("downloadBtn").addEventListener("click", function () {
    canvas.toBlob(function (blob) {
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "econcard-" + tpl.kind + ".png";
      a.click();
    }, "image/png");
  });

  // ---------------- 폰트 로딩 방어 ----------------
  // 웹폰트가 늦게 로드되면 캔버스가 시스템 폰트로 그려진 채 멈출 수 있어,
  // 우선 즉시 한 번 그리고 폰트 로딩이 끝나면 다시 그린다.
  draw();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { draw(); }).catch(function () {});
    setTimeout(draw, 300);
    setTimeout(draw, 900);
  } else {
    setTimeout(draw, 400);
  }
})();
