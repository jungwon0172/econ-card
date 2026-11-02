// econ.card — 템플릿 캔버스 편집기 (강화판)
// window.__TEMPLATE__ = { slug, kind, catColor, theme, defaults }
(function () {
  var tpl = window.__TEMPLATE__;
  if (!tpl || !window.ECRenderers) return;

  var canvas = document.getElementById("tplCanvas");
  var ctx = canvas.getContext("2d");
  var W = canvas.width, H = canvas.height;
  var KEY = "econcard_edit_v2_" + tpl.slug;

  function defaultOpts() {
    return {
      theme: tpl.theme || "navy", accent: null, headFont: "serif", fontSize: "normal",
      colorMode: "kr", watermark: true, wmText: "econ.card", overlay: 0.72, bgImage: null
    };
  }
  var state = Object.assign({}, tpl.defaults);
  var opts = defaultOpts();

  function $(id) { return document.getElementById(id); }
  var statusEl = $("editStatus");
  var statusTimer = null;
  function setStatus(msg) {
    if (!statusEl) return;
    statusEl.textContent = msg;
    clearTimeout(statusTimer);
    statusTimer = setTimeout(function () { statusEl.textContent = ""; }, 3000);
  }

  function draw() {
    window.ECRenderers.draw(ctx, W, H, tpl.kind, state, tpl.catColor, opts);
  }

  // ---------- 자동 저장 / 복원 ----------
  var saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try {
        var o = Object.assign({}, opts); delete o.bgImage;
        localStorage.setItem(KEY, JSON.stringify({ state: state, opts: o }));
        setStatus("자동 저장됨");
      } catch (e) {}
    }, 350);
  }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return;
      var d = JSON.parse(raw);
      if (d.state) Object.keys(state).forEach(function (k) { if (d.state[k] != null) state[k] = d.state[k]; });
      if (d.opts) Object.keys(opts).forEach(function (k) { if (k !== "bgImage" && d.opts[k] !== undefined) opts[k] = d.opts[k]; });
    } catch (e) {}
  }

  function changed() { draw(); save(); }

  // ---------- 컨트롤 ↔ 상태 동기화 ----------
  var form = $("editorForm");
  var fieldEls = form.querySelectorAll("[data-field]");

  function syncControls() {
    fieldEls.forEach(function (el) { el.value = state[el.dataset.field] == null ? "" : state[el.dataset.field]; });
    if ($("themeSelect")) $("themeSelect").value = opts.theme;
    if ($("headFontSelect")) $("headFontSelect").value = opts.headFont;
    if ($("fontSizeSelect")) $("fontSizeSelect").value = opts.fontSize;
    if ($("colorModeSelect")) $("colorModeSelect").value = opts.colorMode;
    if ($("wmToggle")) $("wmToggle").checked = opts.watermark;
    if ($("wmText")) $("wmText").value = opts.wmText;
    if ($("overlayRange")) $("overlayRange").value = Math.round(opts.overlay * 100);
    if ($("accentCustom") && opts.accent && /^#[0-9a-fA-F]{6}$/.test(opts.accent)) $("accentCustom").value = opts.accent;
    document.querySelectorAll(".swatch").forEach(function (b) {
      b.classList.toggle("is-active", !!opts.accent && b.dataset.color.toLowerCase() === String(opts.accent).toLowerCase());
    });
    var hasBg = !!opts.bgImage;
    if ($("bgControls")) $("bgControls").style.display = hasBg ? "block" : "none";
  }

  fieldEls.forEach(function (el) {
    el.addEventListener("input", function () { state[el.dataset.field] = el.value; changed(); });
  });

  function bindSelect(id, key) {
    var el = $(id);
    if (el) el.addEventListener("change", function () { opts[key] = el.value; changed(); });
  }
  bindSelect("themeSelect", "theme");
  bindSelect("headFontSelect", "headFont");
  bindSelect("fontSizeSelect", "fontSize");
  bindSelect("colorModeSelect", "colorMode");

  if ($("wmToggle")) $("wmToggle").addEventListener("change", function (e) { opts.watermark = e.target.checked; changed(); });
  if ($("wmText")) $("wmText").addEventListener("input", function (e) { opts.wmText = e.target.value; changed(); });

  // 강조색
  document.querySelectorAll(".swatch").forEach(function (b) {
    b.addEventListener("click", function () { opts.accent = b.dataset.color; syncControls(); changed(); });
  });
  if ($("accentCustom")) $("accentCustom").addEventListener("input", function (e) { opts.accent = e.target.value; syncControls(); changed(); });
  if ($("accentReset")) $("accentReset").addEventListener("click", function () { opts.accent = null; syncControls(); changed(); });

  // 배경 사진 (브라우저 안에서만 처리, 저장되지 않음)
  if ($("bgFile")) $("bgFile").addEventListener("change", function (e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    if (!/^image\//.test(file.type)) { setStatus("이미지 파일만 선택할 수 있어요"); return; }
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () { opts.bgImage = img; syncControls(); draw(); setStatus("배경 사진 적용됨 (새로고침하면 사라져요)"); };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
  if ($("overlayRange")) $("overlayRange").addEventListener("input", function (e) { opts.overlay = e.target.value / 100; draw(); save(); });
  if ($("bgClear")) $("bgClear").addEventListener("click", function () { opts.bgImage = null; if ($("bgFile")) $("bgFile").value = ""; syncControls(); draw(); });

  // 되돌리기
  if ($("resetBtn")) $("resetBtn").addEventListener("click", function () {
    if (!confirm("입력한 내용과 스타일을 처음 상태로 되돌릴까요?")) return;
    try { localStorage.removeItem(KEY); } catch (e) {}
    state = Object.assign({}, tpl.defaults);
    opts = defaultOpts();
    if ($("bgFile")) $("bgFile").value = "";
    syncControls(); draw(); setStatus("처음 상태로 되돌렸어요");
  });

  // ---------- 내보내기 ----------
  function fileName() { return "econcard-" + tpl.slug + ".png"; }

  $("downloadBtn").addEventListener("click", function () {
    canvas.toBlob(function (blob) {
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = fileName();
      a.click();
    }, "image/png");
  });

  var copyBtn = $("copyBtn");
  if (copyBtn) copyBtn.addEventListener("click", function () {
    if (!navigator.clipboard || !window.ClipboardItem) { setStatus("이 브라우저는 이미지 복사를 지원하지 않아요. 다운로드를 이용해 주세요."); return; }
    canvas.toBlob(function (blob) {
      navigator.clipboard.write([new ClipboardItem({ "image/png": blob })])
        .then(function () { setStatus("이미지를 복사했어요. 원하는 곳에 붙여넣기 하세요."); })
        .catch(function () { setStatus("복사에 실패했어요. 다운로드를 이용해 주세요."); });
    }, "image/png");
  });

  var shareBtn = $("shareBtn");
  if (shareBtn) {
    var canShareFiles = false;
    try {
      canShareFiles = !!(navigator.canShare && navigator.canShare({ files: [new File([""], "a.png", { type: "image/png" })] }));
    } catch (e) {}
    if (canShareFiles) {
      shareBtn.style.display = "block";
      shareBtn.addEventListener("click", function () {
        canvas.toBlob(function (blob) {
          var file = new File([blob], fileName(), { type: "image/png" });
          navigator.share({ files: [file], title: "econ.card" }).catch(function () {});
        }, "image/png");
      });
    }
  }

  // ---------- 초기화 ----------
  load();
  syncControls();
  draw();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { draw(); }).catch(function () {});
    setTimeout(draw, 300);
    setTimeout(draw, 900);
  } else {
    setTimeout(draw, 400);
  }
})();
