// econ.card — 템플릿 캔버스 편집기
// window.__TEMPLATE__ = { kind, catColor, defaults } 는 각 상세 페이지에서 주입됩니다.
(function () {
  var tpl = window.__TEMPLATE__;
  if (!tpl) return;

  var canvas = document.getElementById("tplCanvas");
  var ctx = canvas.getContext("2d");
  var W = canvas.width, H = canvas.height;
  var state = Object.assign({}, tpl.defaults);

  // ---------------- 유틸 ----------------

  function hexToRgba(hex, alpha) {
    var r = parseInt(hex.slice(1, 3), 16);
    var g = parseInt(hex.slice(3, 5), 16);
    var b = parseInt(hex.slice(5, 7), 16);
    return "rgba(" + r + "," + g + "," + b + "," + alpha + ")";
  }

  function wrapText(text, x, y, maxWidth, lineHeight) {
    var paragraphs = String(text || "").split("\n");
    var curY = y;
    paragraphs.forEach(function (para) {
      var words = para.split(" ");
      var line = "";
      for (var n = 0; n < words.length; n++) {
        var testLine = line + words[n] + " ";
        var testWidth = ctx.measureText(testLine).width;
        if (testWidth > maxWidth && n > 0) {
          ctx.fillText(line.trim(), x, curY);
          line = words[n] + " ";
          curY += lineHeight;
        } else {
          line = testLine;
        }
      }
      ctx.fillText(line.trim(), x, curY);
      curY += lineHeight;
    });
    return curY;
  }

  function drawBackground(catColor) {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#0F1B2D";
    ctx.fillRect(0, 0, W, H);
    var grad = ctx.createRadialGradient(200, 0, 60, 200, 0, 1000);
    grad.addColorStop(0, hexToRgba(catColor, 0.32));
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = catColor;
    ctx.fillRect(0, 0, W, 10);
  }

  var PAD = 80;
  var MAXW = W - PAD * 2;
  var PAPER = "#EFF1EC";

  // ---------------- 렌더러 (kind별) ----------------

  var renderers = {

    cover: function (s, cat) {
      drawBackground(cat);
      ctx.fillStyle = cat;
      ctx.font = "600 32px 'IBM Plex Mono'";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(s.eyebrow || "", PAD, 190);

      ctx.fillStyle = PAPER;
      ctx.font = "900 78px 'Noto Serif KR'";
      var y = wrapText(s.headline || "", PAD, 300, MAXW, 94);

      ctx.font = "400 34px 'Pretendard'";
      ctx.fillStyle = hexToRgba(PAPER, 0.75);
      wrapText(s.sub || "", PAD, y + 50, MAXW, 44);
    },

    stat: function (s, cat) {
      drawBackground(cat);
      var dir = s.direction || "flat";
      var arrow = dir === "up" ? " ▲" : dir === "down" ? " ▼" : "";
      var arrowColor = dir === "up" ? "#6FCF97" : dir === "down" ? "#EB9A94" : cat;

      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = cat;
      ctx.font = "600 150px 'IBM Plex Mono'";
      ctx.fillText(s.stat || "", PAD, 560);
      if (arrow) {
        var w = ctx.measureText(s.stat || "").width;
        ctx.fillStyle = arrowColor;
        ctx.font = "600 70px 'IBM Plex Mono'";
        ctx.fillText(arrow, PAD + w + 10, 560);
      }

      ctx.fillStyle = hexToRgba(PAPER, 0.7);
      ctx.font = "500 32px 'IBM Plex Mono'";
      ctx.fillText(s.label || "", PAD, 630);

      ctx.fillStyle = PAPER;
      ctx.font = "400 36px 'Pretendard'";
      wrapText(s.body || "", PAD, 730, MAXW, 48);
    },

    list: function (s, cat) {
      drawBackground(cat);
      ctx.fillStyle = PAPER;
      ctx.font = "700 54px 'Noto Serif KR'";
      ctx.fillText(s.title || "", PAD, 230);

      var items = [s.item1, s.item2, s.item3].filter(Boolean);
      var rowY = 380;
      items.forEach(function (item) {
        ctx.fillStyle = cat;
        ctx.beginPath();
        ctx.arc(PAD + 10, rowY - 14, 9, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = PAPER;
        ctx.font = "400 38px 'Pretendard'";
        wrapText(item, PAD + 44, rowY, MAXW - 44, 48);
        rowY += 150;
      });
    },

    compare: function (s, cat) {
      drawBackground(cat);
      ctx.fillStyle = PAPER;
      ctx.font = "700 50px 'Noto Serif KR'";
      ctx.fillText(s.title || "", PAD, 220);

      var colW = (MAXW - 60) / 2;
      var leftX = PAD, rightX = PAD + colW + 60;
      var topY = 340;

      [[leftX, s.label_a, s.value_a], [rightX, s.label_b, s.value_b]].forEach(function (col) {
        var x = col[0];
        ctx.fillStyle = cat;
        ctx.font = "600 30px 'IBM Plex Mono'";
        ctx.fillText(col[1] || "", x, topY);

        ctx.fillStyle = hexToRgba(PAPER, 0.9);
        ctx.font = "400 34px 'Pretendard'";
        wrapText(col[2] || "", x, topY + 60, colW, 46);
      });

      ctx.fillStyle = hexToRgba(PAPER, 0.35);
      ctx.font = "600 30px 'IBM Plex Mono'";
      ctx.textAlign = "center";
      ctx.fillText("VS", W / 2, topY - 6);
      ctx.textAlign = "left";
    },

    quote: function (s, cat) {
      drawBackground(cat);
      ctx.fillStyle = cat;
      ctx.font = "900 160px 'Noto Serif KR'";
      ctx.fillText('"', PAD - 10, 340);

      ctx.fillStyle = PAPER;
      ctx.font = "700 52px 'Noto Serif KR'";
      var y = wrapText(s.quote || "", PAD, 460, MAXW, 68);

      ctx.fillStyle = hexToRgba(PAPER, 0.6);
      ctx.font = "500 30px 'IBM Plex Mono'";
      ctx.fillText("— " + (s.attribution || ""), PAD, y + 50);
    },

    closing: function (s, cat) {
      drawBackground(cat);
      ctx.fillStyle = PAPER;
      ctx.font = "700 56px 'Noto Serif KR'";
      ctx.fillText(s.headline || "", PAD, 280);

      ctx.font = "400 36px 'Pretendard'";
      ctx.fillStyle = hexToRgba(PAPER, 0.85);
      var y = wrapText(s.body || "", PAD, 380, MAXW, 48);

      if (s.cta) {
        ctx.fillStyle = cat;
        ctx.font = "600 30px 'IBM Plex Mono'";
        ctx.fillText(s.cta, PAD, y + 60);
      }
    },

    ticker: function (s, cat) {
      drawBackground(cat);
      ctx.fillStyle = PAPER;
      ctx.font = "700 50px 'Noto Serif KR'";
      ctx.fillText(s.title || "", PAD, 220);

      var rows = [
        [s.row1_label, s.row1_value, s.row1_delta],
        [s.row2_label, s.row2_value, s.row2_delta],
        [s.row3_label, s.row3_value, s.row3_delta],
      ];
      var y = 360;
      rows.forEach(function (row) {
        ctx.fillStyle = hexToRgba(PAPER, 0.65);
        ctx.font = "500 32px 'IBM Plex Mono'";
        ctx.fillText(row[0] || "", PAD, y);

        ctx.textAlign = "right";
        ctx.fillStyle = PAPER;
        ctx.font = "600 52px 'IBM Plex Mono'";
        ctx.fillText(row[1] || "", W - PAD, y);
        ctx.textAlign = "left";

        var delta = row[2] || "";
        var up = delta.indexOf("+") === 0 || delta.indexOf("▲") === 0;
        var down = delta.indexOf("-") === 0 || delta.indexOf("▼") === 0;
        ctx.fillStyle = up ? "#6FCF97" : down ? "#EB9A94" : cat;
        ctx.font = "600 30px 'IBM Plex Mono'";
        ctx.textAlign = "right";
        ctx.fillText(delta, W - PAD, y + 42);
        ctx.textAlign = "left";

        ctx.strokeStyle = hexToRgba(PAPER, 0.12);
        ctx.beginPath();
        ctx.moveTo(PAD, y + 70);
        ctx.lineTo(W - PAD, y + 70);
        ctx.stroke();

        y += 170;
      });
    },

    timeline: function (s, cat) {
      drawBackground(cat);
      ctx.fillStyle = PAPER;
      ctx.font = "700 50px 'Noto Serif KR'";
      ctx.fillText(s.title || "", PAD, 220);

      var lineX = PAD + 14;
      var steps = [
        [s.step1_label, s.step1_body],
        [s.step2_label, s.step2_body],
        [s.step3_label, s.step3_body],
      ];
      var startY = 340, gap = 260;

      ctx.strokeStyle = hexToRgba(PAPER, 0.2);
      ctx.beginPath();
      ctx.moveTo(lineX, startY - 20);
      ctx.lineTo(lineX, startY + gap * (steps.length - 1) + 20);
      ctx.stroke();

      steps.forEach(function (step, i) {
        var y = startY + gap * i;
        ctx.fillStyle = cat;
        ctx.beginPath();
        ctx.arc(lineX, y - 16, 12, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = "600 28px 'IBM Plex Mono'";
        ctx.fillStyle = cat;
        ctx.fillText(step[0] || "", lineX + 46, y - 22);

        ctx.font = "400 36px 'Pretendard'";
        ctx.fillStyle = PAPER;
        wrapText(step[1] || "", lineX + 46, y + 24, MAXW - 46 - 34, 46);
      });
    },
  };

  function draw() {
    var renderer = renderers[tpl.kind];
    if (renderer) renderer(state, tpl.catColor);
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
    // 일부 구형 브라우저 대비 지연 재시도
    setTimeout(draw, 300);
    setTimeout(draw, 900);
  } else {
    setTimeout(draw, 400);
  }
})();
