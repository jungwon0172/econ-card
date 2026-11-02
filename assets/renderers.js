// econ.card — 공유 캔버스 렌더러
// window.ECRenderers.draw(ctx, W, H, kind, state, catColor, opts)
// opts: theme, accent, headFont('serif'|'sans'), fontSize('small'|'normal'|'large'),
//       colorMode('kr'|'global'), watermark(bool), wmText, bgImage, overlay(0~1), pageLabel
(function () {
  var THEMES = {
    navy:   { bg: "#0F1B2D", text: "#EFF1EC", light: false, glow: 0.32 },
    forest: { bg: "#0D2B24", text: "#EFF1EC", light: false, glow: 0.30 },
    ink:    { bg: "#111113", text: "#F2F2F0", light: false, glow: 0.20 },
    paper:  { bg: "#EFF1EC", text: "#14202B", light: true,  glow: 0.10 },
    sand:   { bg: "#F3ECDF", text: "#2B2118", light: true,  glow: 0.12 }
  };

  function hexToRgba(hex, alpha) {
    var r = parseInt(hex.slice(1, 3), 16);
    var g = parseInt(hex.slice(3, 5), 16);
    var b = parseInt(hex.slice(5, 7), 16);
    return "rgba(" + r + "," + g + "," + b + "," + alpha + ")";
  }

  function darken(hex, amt) {
    var r = Math.round(parseInt(hex.slice(1, 3), 16) * (1 - amt));
    var g = Math.round(parseInt(hex.slice(3, 5), 16) * (1 - amt));
    var b = Math.round(parseInt(hex.slice(5, 7), 16) * (1 - amt));
    return "rgb(" + r + "," + g + "," + b + ")";
  }

  function num(v) {
    var n = parseFloat(String(v == null ? "" : v).replace(/[^0-9.\-+]/g, ""));
    return isNaN(n) ? 0 : n;
  }

  // 등락 색상: 한국식(상승=빨강, 하락=파랑) / 해외식(상승=초록, 하락=빨강)
  function moveColors(light, mode) {
    if (mode === "global") {
      return { up: light ? "#1B7A5C" : "#6FCF97", down: light ? "#C1453D" : "#EB9A94" };
    }
    return { up: light ? "#C1453D" : "#F0847B", down: light ? "#2F6FB5" : "#7FB2F0" };
  }

  function makeWrap(ctx) {
    // dry=true 이면 그리지 않고 끝 y 좌표만 계산
    return function wrap(text, x, y, maxWidth, lineHeight, dry) {
      var paragraphs = String(text || "").split("\n");
      var curY = y;
      paragraphs.forEach(function (para) {
        var words = para.split(" ");
        var line = "";
        for (var n = 0; n < words.length; n++) {
          var test = line + words[n] + " ";
          if (ctx.measureText(test).width > maxWidth && n > 0) {
            if (!dry) ctx.fillText(line.trim(), x, curY);
            line = words[n] + " ";
            curY += lineHeight;
          } else {
            line = test;
          }
        }
        if (!dry) ctx.fillText(line.trim(), x, curY);
        curY += lineHeight;
      });
      return curY;
    };
  }

  function draw(ctx, W, H, kind, s, cat, opts) {
    opts = opts || {};
    var T = THEMES[opts.theme] || THEMES.navy;
    var base = opts.accent || cat;
    var accent = opts.accent ? opts.accent : (T.light ? darken(cat, 0.28) : cat);
    var TEXT = T.text;
    var MV = moveColors(T.light, opts.colorMode || "kr");
    var S = { small: 0.92, normal: 1, large: 1.1 }[opts.fontSize] || 1;
    var HF = opts.headFont === "sans" ? "'Pretendard'" : "'Noto Serif KR'";
    var MONO = "'IBM Plex Mono'";
    var BODY = "'Pretendard'";
    var wrapText = makeWrap(ctx);
    var PAD = 80;
    var BASE_H = 1350;
    var MAXW = W - PAD * 2;
    var offY = Math.max(0, (H - BASE_H) / 2);

    function F(weight, px, fam) { return weight + " " + Math.round(px * S) + "px " + fam; }
    function muted(a) { return hexToRgba(TEXT, a); }
    function rr(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
    function rule(x, y) { ctx.fillStyle = accent; ctx.fillRect(x, y, 72, 6); }
    function fit(text, maxW, startPx, weight, fam) {
      var px = startPx;
      while (px > 30) {
        ctx.font = weight + " " + Math.round(px * S) + "px " + fam;
        if (ctx.measureText(text).width <= maxW) break;
        px -= 4;
      }
    }
    function deltaColor(d) {
      d = String(d || "");
      if (d.indexOf("+") === 0 || d.indexOf("▲") === 0) return MV.up;
      if (d.indexOf("-") === 0 || d.indexOf("▼") === 0) return MV.down;
      return accent;
    }

    // ---- 배경 ----
    ctx.save();
    ctx.setLineDash([]);
    ctx.clearRect(0, 0, W, H);
    var im = opts.bgImage;
    if (im && im.complete && im.naturalWidth) {
      var r = Math.max(W / im.naturalWidth, H / im.naturalHeight);
      var dw = im.naturalWidth * r, dh = im.naturalHeight * r;
      ctx.drawImage(im, (W - dw) / 2, (H - dh) / 2, dw, dh);
      ctx.fillStyle = hexToRgba(T.bg, opts.overlay == null ? 0.72 : opts.overlay);
      ctx.fillRect(0, 0, W, H);
    } else {
      ctx.fillStyle = T.bg;
      ctx.fillRect(0, 0, W, H);
      var grad = ctx.createRadialGradient(200, 0, 60, 200, 0, 1000);
      grad.addColorStop(0, hexToRgba(base, T.glow));
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, W, 10);

    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    ctx.translate(0, offY);

    // ================= 레이아웃 =================
    if (kind === "cover") {
      ctx.fillStyle = accent;
      ctx.font = F(600, 34, MONO);
      ctx.fillText(s.eyebrow || "", PAD, 540);
      rule(PAD, 566);

      ctx.fillStyle = TEXT;
      ctx.font = F(900, 84, HF);
      var y = wrapText(s.headline || "", PAD, 680, MAXW, Math.round(102 * S));

      ctx.font = F(400, 36, BODY);
      ctx.fillStyle = muted(0.75);
      wrapText(s.sub || "", PAD, y + 40, MAXW, Math.round(48 * S));

    } else if (kind === "stat") {
      var dir = s.direction || "flat";
      var arrow = dir === "up" ? " ▲" : dir === "down" ? " ▼" : "";
      var arrowColor = dir === "up" ? MV.up : dir === "down" ? MV.down : accent;

      ctx.fillStyle = accent;
      fit(s.stat || "", MAXW - 120, 164, 600, MONO);
      ctx.fillText(s.stat || "", PAD, 640);
      if (arrow) {
        var w = ctx.measureText(s.stat || "").width;
        ctx.fillStyle = arrowColor;
        ctx.font = F(600, 72, MONO);
        ctx.fillText(arrow, PAD + w + 10, 640);
      }
      rule(PAD, 676);

      ctx.fillStyle = muted(0.72);
      ctx.font = F(500, 34, MONO);
      ctx.fillText(s.label || "", PAD, 740);

      ctx.fillStyle = TEXT;
      ctx.font = F(400, 40, BODY);
      wrapText(s.body || "", PAD, 840, MAXW, Math.round(56 * S));

    } else if (kind === "list") {
      ctx.fillStyle = TEXT;
      ctx.font = F(700, 58, HF);
      ctx.fillText(s.title || "", PAD, 300);
      rule(PAD, 330);

      var items = [s.item1, s.item2, s.item3].filter(Boolean);
      var rowY = 470;
      items.forEach(function (item, idx) {
        ctx.fillStyle = accent;
        ctx.font = F(600, 34, MONO);
        ctx.fillText(String(idx + 1).padStart(2, "0"), PAD, rowY);

        ctx.fillStyle = TEXT;
        ctx.font = F(400, 42, BODY);
        wrapText(item, PAD + 90, rowY, MAXW - 90, Math.round(56 * S));

        ctx.strokeStyle = muted(0.12);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(PAD, rowY + 70);
        ctx.lineTo(W - PAD, rowY + 70);
        ctx.stroke();
        rowY += 200;
      });

    } else if (kind === "compare") {
      ctx.fillStyle = TEXT;
      ctx.font = F(700, 56, HF);
      ctx.fillText(s.title || "", PAD, 290);
      rule(PAD, 320);

      var gap = 40;
      var colW = (MAXW - gap) / 2;
      var py = 400, ph = 540;

      [[PAD, s.label_a, s.value_a], [PAD + colW + gap, s.label_b, s.value_b]].forEach(function (col) {
        ctx.fillStyle = muted(0.07);
        rr(col[0], py, colW, ph, 22);
        ctx.fill();

        ctx.fillStyle = accent;
        ctx.font = F(600, 34, MONO);
        ctx.fillText(col[1] || "", col[0] + 36, py + 84);
        ctx.fillRect(col[0] + 36, py + 112, 48, 4);

        ctx.fillStyle = muted(0.92);
        ctx.font = F(400, 38, BODY);
        wrapText(col[2] || "", col[0] + 36, py + 190, colW - 72, Math.round(54 * S));
      });

      var cx = W / 2, cyy = py + ph / 2;
      ctx.fillStyle = T.bg;
      ctx.beginPath();
      ctx.arc(cx, cyy, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = muted(0.3);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = muted(0.6);
      ctx.font = "600 26px " + MONO;
      ctx.textAlign = "center";
      ctx.fillText("VS", cx, cyy + 9);
      ctx.textAlign = "left";

    } else if (kind === "quote") {
      ctx.fillStyle = accent;
      ctx.font = "900 200px " + HF;
      ctx.fillText('"', PAD - 10, 480);

      ctx.fillStyle = TEXT;
      ctx.font = F(700, 58, HF);
      var qy = wrapText(s.quote || "", PAD, 600, MAXW, Math.round(80 * S));
      rule(PAD, qy + 10);

      ctx.fillStyle = muted(0.65);
      ctx.font = F(500, 32, MONO);
      ctx.fillText("— " + (s.attribution || ""), PAD, qy + 80);

    } else if (kind === "closing") {
      ctx.fillStyle = TEXT;
      ctx.font = F(700, 70, HF);
      ctx.fillText(s.headline || "", PAD, 480);
      rule(PAD, 514);

      ctx.font = F(400, 40, BODY);
      ctx.fillStyle = muted(0.88);
      var cy = wrapText(s.body || "", PAD, 600, MAXW, Math.round(58 * S));

      if (s.cta) {
        ctx.fillStyle = accent;
        ctx.font = F(600, 32, MONO);
        ctx.fillText(s.cta, PAD, cy + 50);
      }

    } else if (kind === "ticker") {
      ctx.fillStyle = TEXT;
      ctx.font = F(700, 58, HF);
      ctx.fillText(s.title || "", PAD, 300);
      rule(PAD, 330);

      var rows = [
        [s.row1_label, s.row1_value, s.row1_delta],
        [s.row2_label, s.row2_value, s.row2_delta],
        [s.row3_label, s.row3_value, s.row3_delta]
      ];
      var ty = 480;
      rows.forEach(function (row) {
        ctx.fillStyle = muted(0.7);
        ctx.font = F(500, 36, MONO);
        ctx.fillText(row[0] || "", PAD, ty);

        ctx.textAlign = "right";
        ctx.fillStyle = TEXT;
        ctx.font = F(600, 68, MONO);
        ctx.fillText(row[1] || "", W - PAD, ty + 10);

        ctx.fillStyle = deltaColor(row[2]);
        ctx.font = F(600, 34, MONO);
        ctx.fillText(row[2] || "", W - PAD, ty + 62);
        ctx.textAlign = "left";

        ctx.strokeStyle = muted(0.14);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(PAD, ty + 96);
        ctx.lineTo(W - PAD, ty + 96);
        ctx.stroke();
        ty += 230;
      });

    } else if (kind === "timeline") {
      ctx.fillStyle = TEXT;
      ctx.font = F(700, 58, HF);
      ctx.fillText(s.title || "", PAD, 300);
      rule(PAD, 330);

      var lineX = PAD + 14;
      var steps = [
        [s.step1_label, s.step1_body],
        [s.step2_label, s.step2_body],
        [s.step3_label, s.step3_body]
      ];
      var startY = 500, tgap = 290;

      ctx.strokeStyle = muted(0.22);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(lineX, startY - 20);
      ctx.lineTo(lineX, startY + tgap * (steps.length - 1) + 20);
      ctx.stroke();

      steps.forEach(function (step, i) {
        var sy = startY + tgap * i;
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(lineX, sy - 16, 14, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = F(600, 32, MONO);
        ctx.fillStyle = accent;
        ctx.fillText(step[0] || "", lineX + 52, sy - 20);

        ctx.font = F(400, 42, BODY);
        ctx.fillStyle = TEXT;
        wrapText(step[1] || "", lineX + 52, sy + 36, MAXW - 52 - 20, Math.round(54 * S));
      });

    } else if (kind === "bar") {
      ctx.fillStyle = TEXT;
      ctx.font = F(700, 58, HF);
      ctx.fillText(s.title || "", PAD, 300);
      rule(PAD, 330);

      ctx.fillStyle = muted(0.6);
      ctx.font = F(500, 28, MONO);
      ctx.fillText(s.unit || "", PAD, 392);

      var bars = [
        [s.a_label, s.a_value], [s.b_label, s.b_value], [s.c_label, s.c_value], [s.d_label, s.d_value]
      ];
      var maxAbs = 0;
      bars.forEach(function (b) { maxAbs = Math.max(maxAbs, Math.abs(num(b[1]))); });
      if (maxAbs === 0) maxAbs = 1;
      var by = 470;
      bars.forEach(function (b) {
        var v = num(b[1]);
        ctx.fillStyle = muted(0.78);
        ctx.font = F(500, 34, MONO);
        ctx.fillText(b[0] || "", PAD, by);

        ctx.textAlign = "right";
        ctx.fillStyle = v < 0 ? MV.down : TEXT;
        ctx.font = F(600, 40, MONO);
        ctx.fillText(String(b[1] == null ? "" : b[1]), W - PAD, by);
        ctx.textAlign = "left";

        ctx.fillStyle = muted(0.08);
        rr(PAD, by + 22, MAXW, 40, 20);
        ctx.fill();
        var bw = Math.max(16, MAXW * Math.abs(v) / maxAbs);
        ctx.fillStyle = v < 0 ? MV.down : accent;
        rr(PAD, by + 22, bw, 40, 20);
        ctx.fill();
        by += 190;
      });

      if (s.note) {
        ctx.fillStyle = muted(0.55);
        ctx.font = F(400, 26, BODY);
        wrapText(s.note, PAD, 1200, MAXW, Math.round(36 * S));
      }

    } else if (kind === "donut") {
      ctx.fillStyle = TEXT;
      ctx.font = F(700, 58, HF);
      ctx.fillText(s.title || "", PAD, 300);
      rule(PAD, 330);

      var pct = Math.max(0, Math.min(100, num(s.percent)));
      var dcx = W / 2, dcy = 650, dr = 230;
      ctx.lineWidth = 60;
      ctx.lineCap = "butt";
      ctx.strokeStyle = muted(0.1);
      ctx.beginPath();
      ctx.arc(dcx, dcy, dr, 0, Math.PI * 2);
      ctx.stroke();
      if (pct > 0) {
        ctx.strokeStyle = accent;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(dcx, dcy, dr, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct / 100);
        ctx.stroke();
      }
      ctx.lineCap = "butt";
      ctx.textAlign = "center";
      ctx.fillStyle = TEXT;
      ctx.font = F(600, 130, MONO);
      ctx.fillText(String(Math.round(pct * 10) / 10) + "%", dcx, dcy + 46);
      ctx.textAlign = "left";

      ctx.fillStyle = accent;
      ctx.font = F(700, 42, HF);
      var ly = wrapText(s.label || "", PAD, 1000, MAXW, Math.round(54 * S));
      ctx.fillStyle = muted(0.8);
      ctx.font = F(400, 34, BODY);
      wrapText(s.body || "", PAD, ly + 10, MAXW, Math.round(48 * S));

    } else if (kind === "kpi") {
      ctx.fillStyle = TEXT;
      ctx.font = F(700, 58, HF);
      ctx.fillText(s.title || "", PAD, 300);
      rule(PAD, 330);

      var kp = [
        [s.k1_label, s.k1_value, s.k1_delta], [s.k2_label, s.k2_value, s.k2_delta],
        [s.k3_label, s.k3_value, s.k3_delta], [s.k4_label, s.k4_value, s.k4_delta]
      ];
      var kgap = 30, bw2 = (MAXW - kgap) / 2, bh = 330;
      kp.forEach(function (k, i) {
        var kx = PAD + (i % 2) * (bw2 + kgap);
        var ky = 420 + Math.floor(i / 2) * (bh + kgap);
        ctx.fillStyle = muted(0.07);
        rr(kx, ky, bw2, bh, 22);
        ctx.fill();

        ctx.fillStyle = muted(0.7);
        ctx.font = F(500, 30, MONO);
        ctx.fillText(k[0] || "", kx + 32, ky + 70);

        ctx.fillStyle = TEXT;
        fit(String(k[1] || ""), bw2 - 64, 72, 600, MONO);
        ctx.fillText(String(k[1] || ""), kx + 32, ky + 190);

        ctx.fillStyle = deltaColor(k[2]);
        ctx.font = F(600, 32, MONO);
        ctx.fillText(k[2] || "", kx + 32, ky + 262);
      });

    } else if (kind === "headline") {
      var badge = s.badge || "";
      ctx.font = F(600, 30, MONO);
      var bwid = ctx.measureText(badge).width + 56;
      if (badge) {
        ctx.fillStyle = accent;
        rr(PAD, 380, bwid, 62, 31);
        ctx.fill();
        ctx.fillStyle = T.light ? "#FFFFFF" : T.bg;
        ctx.fillText(badge, PAD + 28, 421);
      }

      ctx.fillStyle = TEXT;
      ctx.font = F(900, 84, HF);
      var hy = wrapText(s.headline || "", PAD, 565, MAXW, Math.round(108 * S));
      rule(PAD, hy - 40);

      ctx.fillStyle = muted(0.82);
      ctx.font = F(400, 38, BODY);
      wrapText(s.summary || "", PAD, hy + 40, MAXW, Math.round(56 * S));

      if (s.source) {
        ctx.fillStyle = muted(0.55);
        ctx.font = F(500, 26, MONO);
        wrapText(s.source, PAD, 1190, MAXW, 36);
      }

    } else if (kind === "term") {
      ctx.fillStyle = accent;
      ctx.font = F(600, 30, MONO);
      ctx.fillText("경제 용어", PAD, 330);
      rule(PAD, 356);

      ctx.fillStyle = TEXT;
      fit(s.term || "", MAXW, 120, 900, HF);
      ctx.fillText(s.term || "", PAD, 500);

      ctx.fillStyle = muted(0.62);
      ctx.font = F(500, 34, MONO);
      ctx.fillText(s.sub || "", PAD, 568);

      ctx.strokeStyle = muted(0.16);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(PAD, 620);
      ctx.lineTo(W - PAD, 620);
      ctx.stroke();

      ctx.fillStyle = accent;
      ctx.font = F(600, 28, MONO);
      ctx.fillText("뜻", PAD, 690);

      ctx.fillStyle = TEXT;
      ctx.font = F(500, 42, BODY);
      var dy = wrapText(s.definition || "", PAD, 756, MAXW, Math.round(60 * S));

      // 예시 패널 (높이를 먼저 계산)
      ctx.font = F(400, 38, BODY);
      var exTop = dy + 10;
      var exEnd = wrapText(s.example || "", PAD + 36, exTop + 110, MAXW - 72, Math.round(54 * S), true);
      ctx.fillStyle = muted(0.07);
      rr(PAD, exTop, MAXW, exEnd - exTop - 10, 22);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.font = F(600, 28, MONO);
      ctx.fillText("예시", PAD + 36, exTop + 62);
      ctx.fillStyle = muted(0.92);
      ctx.font = F(400, 38, BODY);
      wrapText(s.example || "", PAD + 36, exTop + 116, MAXW - 72, Math.round(54 * S));
    }

    // 페이지 번호 (빌더에서 사용)
    if (opts.pageLabel) {
      ctx.fillStyle = muted(0.5);
      ctx.font = "500 26px " + MONO;
      ctx.textAlign = "right";
      ctx.fillText(opts.pageLabel, W - PAD, 74);
      ctx.textAlign = "left";
    }

    ctx.restore();

    // ---- 워터마크 / 계정명 ----
    if (opts.watermark !== false) {
      ctx.save();
      ctx.textAlign = "right";
      ctx.textBaseline = "alphabetic";
      ctx.font = "500 26px " + MONO;
      ctx.fillStyle = hexToRgba(TEXT, 0.4);
      ctx.fillText(opts.wmText || "econ.card", W - PAD, H - 56);
      ctx.restore();
    }
  }

  window.ECRenderers = { draw: draw, THEMES: THEMES, hexToRgba: hexToRgba };
})();
