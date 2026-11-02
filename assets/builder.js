// econ.card — 카드뉴스 빌더 (강화판)
// window.__BUILDER__ = { templates: [{slug, code, title, kind, theme, catColor, fields}] }
(function () {
  var data = window.__BUILDER__;
  if (!data || !window.ECRenderers) return;

  var TEMPLATES = data.templates;
  var KEY = "econcard_builder_v2";
  var THEME_LIST = [["navy", "다크 네이비"], ["forest", "딥 포레스트"], ["ink", "블랙 잉크"], ["paper", "라이트 페이퍼"], ["sand", "웜 샌드"]];
  var canvas = document.getElementById("storyCanvas");
  var ctx = canvas.getContext("2d");
  var W = canvas.width, H = canvas.height;

  var slides = [];
  var current = 0;
  function defaultGlobal() {
    return { watermark: true, wmText: "econ.card", colorMode: "kr", headFont: "serif", fontSize: "normal", accent: null, pageNumbers: true };
  }
  var G = defaultGlobal();

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function tplBySlug(slug) { return TEMPLATES.filter(function (t) { return t.slug === slug; })[0]; }
  function defaultsOf(tpl) {
    var s = {};
    tpl.fields.forEach(function (f) { s[f.key] = f.default || ""; });
    return s;
  }

  function optsFor(slide, i) {
    return {
      theme: slide.theme, accent: G.accent, headFont: G.headFont, fontSize: G.fontSize,
      colorMode: G.colorMode, watermark: G.watermark, wmText: G.wmText,
      pageLabel: G.pageNumbers && slides.length > 1 ? (i + 1) + " / " + slides.length : ""
    };
  }
  function paint(slide, c, w, h, i) {
    window.ECRenderers.draw(c, w, h, slide.kind, slide.state, slide.catColor, optsFor(slide, i));
  }

  // ---------- 자동 저장 ----------
  var saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try {
        localStorage.setItem(KEY, JSON.stringify({
          slides: slides.map(function (s) { return { slug: s.tplSlug, theme: s.theme, state: s.state }; }),
          current: current, g: G
        }));
      } catch (e) {}
    }, 350);
  }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return;
      var d = JSON.parse(raw);
      if (d.g) Object.keys(G).forEach(function (k) { if (d.g[k] !== undefined) G[k] = d.g[k]; });
      (d.slides || []).forEach(function (s) {
        var tpl = tplBySlug(s.slug);
        if (!tpl) return;
        var st = defaultsOf(tpl);
        Object.keys(st).forEach(function (k) { if (s.state && s.state[k] != null) st[k] = s.state[k]; });
        slides.push({ tplSlug: tpl.slug, kind: tpl.kind, catColor: tpl.catColor, theme: s.theme || tpl.theme, title: tpl.title, fields: tpl.fields, state: st });
      });
      current = Math.min(d.current || 0, Math.max(0, slides.length - 1));
    } catch (e) {}
  }

  // ---------- 렌더 ----------
  function draw() {
    var frame = $("storyFrame"), empty = $("storyEmpty"), dlAll = $("downloadAllBtn");
    if (slides.length === 0) {
      ctx.clearRect(0, 0, W, H);
      empty.style.display = "flex";
      canvas.style.visibility = "hidden";
      dlAll.disabled = true;
      $("storyProgress").innerHTML = "";
      renderSlideList(); renderEditPanel();
      return;
    }
    empty.style.display = "none";
    canvas.style.visibility = "visible";
    dlAll.disabled = false;
    if (current >= slides.length) current = slides.length - 1;
    if (current < 0) current = 0;
    var slide = slides[current];
    frame.style.setProperty("--cat-color", slide.catColor);
    paint(slide, ctx, W, H, current);
    renderProgress(); renderSlideList(); renderEditPanel();
  }
  function redrawOnly() { if (slides.length) paint(slides[current], ctx, W, H, current); save(); }

  function renderProgress() {
    var wrap = $("storyProgress");
    wrap.innerHTML = "";
    slides.forEach(function (s, i) {
      var seg = document.createElement("span");
      seg.className = "story-seg" + (i <= current ? " is-filled" : "");
      seg.style.setProperty("--seg-color", s.catColor);
      seg.addEventListener("click", function () { current = i; draw(); save(); });
      wrap.appendChild(seg);
    });
  }

  function renderPicker() {
    var wrap = $("templatePicker");
    wrap.innerHTML = "";
    TEMPLATES.forEach(function (tpl) {
      var btn = document.createElement("button");
      btn.className = "picker-btn";
      btn.style.setProperty("--cat-color", tpl.catColor);
      btn.innerHTML = '<span class="picker-code">' + esc(tpl.code) + '</span><span>' + esc(tpl.title) + '</span>';
      btn.addEventListener("click", function () {
        slides.push({ tplSlug: tpl.slug, kind: tpl.kind, catColor: tpl.catColor, theme: tpl.theme, title: tpl.title, fields: tpl.fields, state: defaultsOf(tpl) });
        current = slides.length - 1;
        draw(); save();
      });
      wrap.appendChild(btn);
    });
  }

  function renderSlideList() {
    $("slideCount").textContent = "(" + slides.length + "장)";
    var wrap = $("slideList");
    wrap.innerHTML = "";
    slides.forEach(function (s, i) {
      var row = document.createElement("div");
      row.className = "slide-mini-row" + (i === current ? " is-active" : "");
      row.style.setProperty("--cat-color", s.catColor);
      row.innerHTML =
        '<span class="slide-mini-num">' + (i + 1) + '</span>' +
        '<span class="slide-mini-title">' + esc(s.title) + '</span>' +
        '<span class="slide-mini-actions">' +
        '<button data-act="up" title="위로">↑</button><button data-act="down" title="아래로">↓</button>' +
        '<button data-act="dup" title="복제">⧉</button><button data-act="del" title="삭제">✕</button></span>';
      row.querySelector(".slide-mini-title").addEventListener("click", function () { current = i; draw(); save(); });
      function act(name, fn) { row.querySelector('[data-act="' + name + '"]').addEventListener("click", function (e) { e.stopPropagation(); fn(); draw(); save(); }); }
      act("up", function () { if (i === 0) return; var t = slides[i - 1]; slides[i - 1] = slides[i]; slides[i] = t; current = i - 1; });
      act("down", function () { if (i === slides.length - 1) return; var t = slides[i + 1]; slides[i + 1] = slides[i]; slides[i] = t; current = i + 1; });
      act("dup", function () {
        var copy = Object.assign({}, s, { state: Object.assign({}, s.state) });
        slides.splice(i + 1, 0, copy); current = i + 1;
      });
      act("del", function () { slides.splice(i, 1); if (current >= slides.length) current = slides.length - 1; });
      wrap.appendChild(row);
    });
  }

  function renderEditPanel() {
    var col = $("slideEditCol");
    if (slides.length === 0) {
      col.innerHTML = '<p class="empty-note">슬라이드를 추가하거나 선택하면 여기서 내용을 편집할 수 있어요.</p>';
      return;
    }
    var slide = slides[current];
    var fieldsHtml = slide.fields.map(function (f) {
      var val = slide.state[f.key] || "";
      if (f.type === "textarea") return '<div class="field-row"><label>' + esc(f.label) + '</label><textarea data-key="' + f.key + '">' + esc(val) + '</textarea></div>';
      if (f.type === "select") {
        var o = f.options.map(function (x) { return '<option value="' + esc(x) + '" ' + (x === val ? "selected" : "") + '>' + esc(x) + '</option>'; }).join("");
        return '<div class="field-row"><label>' + esc(f.label) + '</label><select data-key="' + f.key + '">' + o + '</select></div>';
      }
      return '<div class="field-row"><label>' + esc(f.label) + '</label><input type="text" data-key="' + f.key + '" value="' + esc(val) + '"></div>';
    }).join("");
    var themeOpts = THEME_LIST.map(function (t) { return '<option value="' + t[0] + '" ' + (slide.theme === t[0] ? "selected" : "") + '>' + t[1] + '</option>'; }).join("");

    col.innerHTML =
      '<span class="catalog-code">' + (current + 1) + ' / ' + slides.length + ' — ' + esc(slide.title) + '</span>' +
      '<div class="field-row"><label>이 슬라이드 배경 테마</label><select id="slideTheme">' + themeOpts + '</select></div>' +
      '<div class="editor-form">' + fieldsHtml + '</div>' +
      '<button class="btn btn--gold btn--wide" id="downloadOneBtn">이 슬라이드만 PNG로 다운로드</button>';

    $("slideTheme").addEventListener("change", function (e) { slide.theme = e.target.value; redrawOnly(); });
    col.querySelectorAll("[data-key]").forEach(function (el) {
      el.addEventListener("input", function () { slide.state[el.dataset.key] = el.value; redrawOnly(); });
    });
    $("downloadOneBtn").addEventListener("click", function () {
      canvas.toBlob(function (blob) {
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "econcard-" + (current + 1) + "-" + slide.kind + ".png";
        a.click();
      }, "image/png");
    });
  }

  // ---------- 전체 옵션 ----------
  function syncGlobal() {
    if ($("builderWm")) $("builderWm").checked = G.watermark;
    if ($("builderWmText")) $("builderWmText").value = G.wmText;
    if ($("builderColorMode")) $("builderColorMode").value = G.colorMode;
    if ($("builderHeadFont")) $("builderHeadFont").value = G.headFont;
    if ($("builderFontSize")) $("builderFontSize").value = G.fontSize;
    if ($("builderPageNum")) $("builderPageNum").checked = G.pageNumbers;
    document.querySelectorAll(".b-swatch").forEach(function (b) {
      b.classList.toggle("is-active", !!G.accent && b.dataset.color.toLowerCase() === String(G.accent).toLowerCase());
    });
  }
  function bindG(id, key, evt, getter) {
    var el = $(id);
    if (el) el.addEventListener(evt, function () { G[key] = getter(el); redrawOnly(); });
  }
  bindG("builderWm", "watermark", "change", function (e) { return e.checked; });
  bindG("builderWmText", "wmText", "input", function (e) { return e.value; });
  bindG("builderColorMode", "colorMode", "change", function (e) { return e.value; });
  bindG("builderHeadFont", "headFont", "change", function (e) { return e.value; });
  bindG("builderFontSize", "fontSize", "change", function (e) { return e.value; });
  bindG("builderPageNum", "pageNumbers", "change", function (e) { return e.checked; });
  document.querySelectorAll(".b-swatch").forEach(function (b) {
    b.addEventListener("click", function () { G.accent = b.dataset.color; syncGlobal(); redrawOnly(); });
  });
  if ($("builderAccentReset")) $("builderAccentReset").addEventListener("click", function () { G.accent = null; syncGlobal(); redrawOnly(); });
  if ($("builderReset")) $("builderReset").addEventListener("click", function () {
    if (!confirm("만든 슬라이드와 설정을 모두 지울까요?")) return;
    try { localStorage.removeItem(KEY); } catch (e) {}
    slides = []; current = 0; G = defaultGlobal();
    syncGlobal(); draw();
  });

  // ---------- 내비게이션 ----------
  function go(delta) {
    if (slides.length === 0) return;
    current = Math.max(0, Math.min(slides.length - 1, current + delta));
    draw(); save();
  }
  $("prevBtn").addEventListener("click", function () { go(-1); });
  $("nextBtn").addEventListener("click", function () { go(1); });
  document.addEventListener("keydown", function (e) {
    var tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (e.key === "ArrowRight") go(1);
    if (e.key === "ArrowLeft") go(-1);
  });
  var touchStartX = null, frame = $("storyFrame");
  frame.addEventListener("touchstart", function (e) { touchStartX = e.touches[0].clientX; }, { passive: true });
  frame.addEventListener("touchend", function (e) {
    if (touchStartX === null) return;
    var dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
    touchStartX = null;
  }, { passive: true });

  // ---------- ZIP ----------
  $("downloadAllBtn").addEventListener("click", function () {
    if (slides.length === 0) return;
    var zip = new JSZip();
    var tasks = slides.map(function (s, i) {
      return new Promise(function (resolve) {
        var off = document.createElement("canvas");
        off.width = W; off.height = H;
        paint(s, off.getContext("2d"), W, H, i);
        off.toBlob(function (blob) {
          zip.file(String(i + 1).padStart(2, "0") + "-" + s.kind + ".png", blob);
          resolve();
        }, "image/png");
      });
    });
    Promise.all(tasks).then(function () { return zip.generateAsync({ type: "blob" }); }).then(function (blob) {
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "econcard-story.zip";
      a.click();
    });
  });

  // ---------- 초기화 ----------
  load();
  syncGlobal();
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
