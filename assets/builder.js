// econ.card — 카드뉴스 빌더 (여러 템플릿을 스토리처럼 이어 붙이기)
// window.__BUILDER__ = { templates: [{slug, code, title, kind, catColor, moodLabel, fields}] }
(function () {
  var data = window.__BUILDER__;
  if (!data || !window.ECRenderers) return;

  var TEMPLATES = data.templates;
  var canvas = document.getElementById("storyCanvas");
  var ctx = canvas.getContext("2d");
  var W = canvas.width, H = canvas.height;

  var slides = [];       // [{ tplSlug, kind, catColor, title, fields, state }]
  var current = 0;

  function defaultsOf(tpl) {
    var s = {};
    tpl.fields.forEach(function (f) { s[f.key] = f.default || ""; });
    return s;
  }

  // ---------------- 렌더 ----------------

  function draw() {
    var frame = document.getElementById("storyFrame");
    var empty = document.getElementById("storyEmpty");
    var downloadAllBtn = document.getElementById("downloadAllBtn");

    if (slides.length === 0) {
      ctx.clearRect(0, 0, W, H);
      empty.style.display = "flex";
      canvas.style.visibility = "hidden";
      downloadAllBtn.disabled = true;
      renderSlideList();
      renderEditPanel();
      return;
    }
    empty.style.display = "none";
    canvas.style.visibility = "visible";
    downloadAllBtn.disabled = false;

    if (current >= slides.length) current = slides.length - 1;
    if (current < 0) current = 0;

    var slide = slides[current];
    frame.style.setProperty("--cat-color", slide.catColor);
    window.ECRenderers.draw(ctx, W, H, slide.kind, slide.state, slide.catColor);

    renderProgress();
    renderSlideList();
    renderEditPanel();
  }

  function renderProgress() {
    var wrap = document.getElementById("storyProgress");
    wrap.innerHTML = "";
    slides.forEach(function (s, i) {
      var seg = document.createElement("span");
      seg.className = "story-seg" + (i <= current ? " is-filled" : "");
      seg.style.setProperty("--seg-color", s.catColor);
      wrap.appendChild(seg);
    });
  }

  // ---------------- 사이드바: 템플릿 추가 버튼 ----------------

  function renderPicker() {
    var wrap = document.getElementById("templatePicker");
    wrap.innerHTML = "";
    TEMPLATES.forEach(function (tpl) {
      var btn = document.createElement("button");
      btn.className = "picker-btn";
      btn.style.setProperty("--cat-color", tpl.catColor);
      btn.innerHTML = '<span class="picker-code">' + tpl.code + '</span><span>' + tpl.title + '</span>';
      btn.addEventListener("click", function () {
        slides.push({
          tplSlug: tpl.slug, kind: tpl.kind, catColor: tpl.catColor,
          title: tpl.title, fields: tpl.fields, state: defaultsOf(tpl),
        });
        current = slides.length - 1;
        draw();
      });
      wrap.appendChild(btn);
    });
  }

  // ---------------- 사이드바: 슬라이드 목록 ----------------

  function renderSlideList() {
    document.getElementById("slideCount").textContent = "(" + slides.length + "장)";
    var wrap = document.getElementById("slideList");
    wrap.innerHTML = "";
    slides.forEach(function (s, i) {
      var row = document.createElement("div");
      row.className = "slide-mini-row" + (i === current ? " is-active" : "");
      row.style.setProperty("--cat-color", s.catColor);
      row.innerHTML =
        '<span class="slide-mini-num">' + (i + 1) + '</span>' +
        '<span class="slide-mini-title">' + s.title + '</span>' +
        '<span class="slide-mini-actions">' +
        '<button data-act="up" title="위로">↑</button>' +
        '<button data-act="down" title="아래로">↓</button>' +
        '<button data-act="del" title="삭제">✕</button>' +
        '</span>';
      row.querySelector(".slide-mini-title").addEventListener("click", function () { current = i; draw(); });
      row.querySelector('[data-act="up"]').addEventListener("click", function (e) {
        e.stopPropagation();
        if (i === 0) return;
        var tmp = slides[i - 1]; slides[i - 1] = slides[i]; slides[i] = tmp;
        current = i - 1; draw();
      });
      row.querySelector('[data-act="down"]').addEventListener("click", function (e) {
        e.stopPropagation();
        if (i === slides.length - 1) return;
        var tmp = slides[i + 1]; slides[i + 1] = slides[i]; slides[i] = tmp;
        current = i + 1; draw();
      });
      row.querySelector('[data-act="del"]').addEventListener("click", function (e) {
        e.stopPropagation();
        slides.splice(i, 1);
        if (current >= slides.length) current = slides.length - 1;
        draw();
      });
      wrap.appendChild(row);
    });
  }

  // ---------------- 편집 패널 ----------------

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function renderEditPanel() {
    var col = document.getElementById("slideEditCol");
    if (slides.length === 0) {
      col.innerHTML = '<p class="empty-note">슬라이드를 추가하거나 선택하면 여기서 내용을 편집할 수 있어요.</p>';
      return;
    }
    var slide = slides[current];
    var fieldsHtml = slide.fields.map(function (f) {
      var val = slide.state[f.key] || "";
      if (f.type === "textarea") {
        return '<div class="field-row"><label>' + esc(f.label) + '</label><textarea data-key="' + f.key + '">' + esc(val) + '</textarea></div>';
      }
      if (f.type === "select") {
        var opts = f.options.map(function (o) {
          return '<option value="' + esc(o) + '" ' + (o === val ? "selected" : "") + '>' + esc(o) + '</option>';
        }).join("");
        return '<div class="field-row"><label>' + esc(f.label) + '</label><select data-key="' + f.key + '">' + opts + '</select></div>';
      }
      return '<div class="field-row"><label>' + esc(f.label) + '</label><input type="text" data-key="' + f.key + '" value="' + esc(val) + '"></div>';
    }).join("");

    col.innerHTML =
      '<span class="catalog-code">' + (current + 1) + ' / ' + slides.length + ' — ' + esc(slide.title) + '</span>' +
      '<div class="editor-form" id="builderForm">' + fieldsHtml + '</div>' +
      '<button class="btn btn--gold btn--wide" id="downloadOneBtn">이 슬라이드만 PNG로 다운로드</button>';

    col.querySelectorAll("[data-key]").forEach(function (el) {
      el.addEventListener("input", function () {
        slide.state[el.dataset.key] = el.value;
        window.ECRenderers.draw(ctx, W, H, slide.kind, slide.state, slide.catColor);
      });
    });

    document.getElementById("downloadOneBtn").addEventListener("click", function () {
      canvas.toBlob(function (blob) {
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "econcard-" + (current + 1) + "-" + slide.kind + ".png";
        a.click();
      }, "image/png");
    });
  }

  // ---------------- 스토리 내비게이션 ----------------

  function go(delta) {
    if (slides.length === 0) return;
    current = Math.max(0, Math.min(slides.length - 1, current + delta));
    draw();
  }

  document.getElementById("prevBtn").addEventListener("click", function () { go(-1); });
  document.getElementById("nextBtn").addEventListener("click", function () { go(1); });

  document.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight") go(1);
    if (e.key === "ArrowLeft") go(-1);
  });

  var touchStartX = null;
  var frame = document.getElementById("storyFrame");
  frame.addEventListener("touchstart", function (e) { touchStartX = e.touches[0].clientX; }, { passive: true });
  frame.addEventListener("touchend", function (e) {
    if (touchStartX === null) return;
    var dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
    touchStartX = null;
  }, { passive: true });

  // ---------------- 전체 ZIP 다운로드 ----------------
  // 각 슬라이드를 오프스크린 캔버스에 그려서 PNG로 추출한 뒤 zip으로 묶는다.

  document.getElementById("downloadAllBtn").addEventListener("click", function () {
    if (slides.length === 0) return;
    var zip = new JSZip();
    var off = document.createElement("canvas");
    off.width = W; off.height = H;
    var offCtx = off.getContext("2d");

    var tasks = slides.map(function (s, i) {
      return new Promise(function (resolve) {
        window.ECRenderers.draw(offCtx, W, H, s.kind, s.state, s.catColor);
        off.toBlob(function (blob) {
          zip.file(String(i + 1).padStart(2, "0") + "-" + s.kind + ".png", blob);
          resolve();
        }, "image/png");
      });
    });

    Promise.all(tasks).then(function () {
      return zip.generateAsync({ type: "blob" });
    }).then(function (blob) {
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "econcard-story.zip";
      a.click();
    });
  });

  // ---------------- 초기화 ----------------

  renderPicker();
  draw();

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { draw(); }).catch(function () {});
    setTimeout(draw, 300);
    setTimeout(draw, 900);
  } else {
    setTimeout(draw, 400);
  }
})();
