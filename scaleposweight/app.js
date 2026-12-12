(() => {
  "use strict";

  // -----------------------------
  // Configuración del lienzo 2D
  // -----------------------------
  const WORLD_MIN = 0;
  const WORLD_MAX = 10;
  const PADDING = { top: 24, right: 24, bottom: 42, left: 46 };

  const canvas = document.getElementById("spwCanvas");
  const ctx = canvas.getContext("2d");

  // Controles UI
  const datasetSelect = document.getElementById("datasetSelect");
  const spwSlider = document.getElementById("spwSlider");
  const spwBadge = document.getElementById("spwBadge");
  const spwHint = document.getElementById("spwHint");

  const btnPaso = document.getElementById("btnPaso");
  const btnAuto = document.getElementById("btnAuto");
  const btnReiniciarDataset = document.getElementById("btnReiniciarDataset");
  const clickModeButtons = document.querySelectorAll("[data-click-mode]");

  const stepStageBadge = document.getElementById("stepStageBadge");
  const stepDescription = document.getElementById("stepDescription");
  const mathLiveBox = document.getElementById("mathLiveBox");

  const countNegativeEl = document.getElementById("countNegative");
  const countPositiveEl = document.getElementById("countPositive");
  const heuristicDisplayEl = document.getElementById("heuristicDisplay");
  const spwDisplayEl = document.getElementById("spwDisplay");

  const cmTN = document.getElementById("cmTN");
  const cmFP = document.getElementById("cmFP");
  const cmFN = document.getElementById("cmFN");
  const cmTP = document.getElementById("cmTP");
  const scoreRecall = document.getElementById("scoreRecall");
  const scorePrecision = document.getElementById("scorePrecision");
  const scoreF1 = document.getElementById("scoreF1");
  const deltaRecall = document.getElementById("deltaRecall");
  const deltaPrecision = document.getElementById("deltaPrecision");
  const deltaF1 = document.getElementById("deltaF1");

  // -----------------------------
  // Estado del simulador
  // -----------------------------
  const state = {
    points: [], // { x, y, cls: 0 (negativa) | 1 (positiva) }
    clickMode: "positive", // 'positive' | 'negative'
    spw: 1,
    model: null, // modelo con el peso actual
    baseline: null, // modelo con peso = 1 (referencia)
    stepStage: 0
  };

  // -----------------------------
  // Escenarios predefinidos
  // -----------------------------
  function createScenario(name) {
    if (name === "empty") {
      return { negative: [], positive: [] };
    }

    if (name === "extreme") {
      return {
        negative: [
          { x: 4.2, y: 6.6 }, { x: 4.8, y: 7.5 }, { x: 5.3, y: 6.1 }, { x: 5.8, y: 7.9 },
          { x: 6.2, y: 6.8 }, { x: 6.6, y: 5.8 }, { x: 7.0, y: 7.4 }, { x: 7.4, y: 6.3 },
          { x: 7.8, y: 7.8 }, { x: 8.2, y: 6.6 }, { x: 8.6, y: 7.3 }, { x: 5.0, y: 5.4 },
          { x: 5.6, y: 4.8 }, { x: 6.1, y: 5.3 }, { x: 6.7, y: 4.6 }, { x: 7.2, y: 5.2 },
          { x: 7.8, y: 4.9 }, { x: 8.4, y: 5.6 }, { x: 4.5, y: 4.4 }, { x: 5.2, y: 3.9 },
          { x: 5.9, y: 4.2 }, { x: 6.5, y: 3.7 }, { x: 7.1, y: 4.0 }, { x: 4.0, y: 5.6 },
          { x: 3.7, y: 4.8 }, { x: 4.3, y: 3.5 }, { x: 3.4, y: 3.8 }, { x: 8.9, y: 6.4 },
          { x: 6.3, y: 8.6 }, { x: 5.1, y: 8.4 }
        ],
        positive: [
          { x: 3.2, y: 3.4 }, { x: 4.2, y: 3.7 }, { x: 5.0, y: 3.4 }
        ]
      };
    }

    if (name === "separable") {
      return {
        negative: [
          { x: 6.4, y: 7.2 }, { x: 7.0, y: 8.0 }, { x: 7.5, y: 6.7 }, { x: 8.0, y: 7.8 },
          { x: 8.4, y: 6.9 }, { x: 6.8, y: 6.2 }, { x: 7.7, y: 8.6 }, { x: 8.8, y: 7.6 },
          { x: 6.1, y: 8.3 }, { x: 8.6, y: 6.0 }, { x: 7.3, y: 7.3 }, { x: 9.0, y: 8.3 },
          { x: 6.6, y: 9.0 }, { x: 8.1, y: 5.6 }, { x: 9.2, y: 6.9 }, { x: 5.9, y: 7.0 }
        ],
        positive: [
          { x: 1.7, y: 2.3 }, { x: 2.4, y: 3.1 }, { x: 2.9, y: 1.8 },
          { x: 3.3, y: 2.7 }, { x: 2.0, y: 3.7 }
        ]
      };
    }

    // Escenario por defecto: desbalanceo con solapamiento
    return {
      negative: [
        { x: 5.4, y: 7.0 }, { x: 6.0, y: 7.9 }, { x: 6.5, y: 6.5 }, { x: 7.0, y: 7.6 },
        { x: 7.5, y: 6.2 }, { x: 8.0, y: 7.2 }, { x: 8.4, y: 5.9 }, { x: 8.8, y: 7.8 },
        { x: 5.8, y: 5.6 }, { x: 6.8, y: 5.2 }, { x: 7.8, y: 4.8 }, { x: 8.8, y: 5.1 },
        { x: 4.9, y: 8.1 }, { x: 6.7, y: 8.7 }, { x: 8.2, y: 8.5 }, { x: 5.1, y: 6.2 },
        { x: 4.6, y: 5.3 }, { x: 5.3, y: 4.5 }, { x: 4.1, y: 4.5 }, { x: 4.7, y: 3.8 },
        { x: 5.9, y: 4.0 }, { x: 3.8, y: 5.8 }, { x: 6.6, y: 3.6 }, { x: 3.5, y: 3.4 }
      ],
      positive: [
        { x: 1.9, y: 2.3 }, { x: 2.7, y: 3.3 }, { x: 3.2, y: 1.9 },
        { x: 2.2, y: 4.1 }, { x: 4.0, y: 3.1 }, { x: 4.6, y: 4.4 }
      ]
    };
  }

  function loadScenario(name) {
    const data = createScenario(name);
    state.points = [
      ...data.negative.map((p) => ({ x: p.x, y: p.y, cls: 0 })),
      ...data.positive.map((p) => ({ x: p.x, y: p.y, cls: 1 }))
    ];
    state.spw = 1;
    spwSlider.value = "1";
    state.stepStage = 0;
    retrainAll();
    updateInspector(
      "Listo",
      "Escenario cargado con <strong>peso = 1</strong> (sin corrección). Sube el deslizador o usa el <strong>peso automático</strong> y mira cómo se mueve la frontera.",
      "Modelo entrenado con sp = 1 (pérdida estándar)."
    );
  }

  // -----------------------------
  // Utilidades
  // -----------------------------
  function fmt(num, dec = 2) {
    return Number(num).toFixed(dec);
  }

  function counts() {
    const neg = state.points.filter((p) => p.cls === 0).length;
    const pos = state.points.filter((p) => p.cls === 1).length;
    return { neg, pos };
  }

  function heuristicWeight() {
    const { neg, pos } = counts();
    if (pos === 0) return null;
    return neg / pos;
  }

  // -----------------------------
  // Regresión logística ponderada (descenso de gradiente)
  // -----------------------------
  function sigmoid(z) {
    return 1 / (1 + Math.exp(-z));
  }

  function trainLogistic(points, spw) {
    if (points.length < 2) return null;
    const hasPos = points.some((p) => p.cls === 1);
    const hasNeg = points.some((p) => p.cls === 0);
    if (!hasPos || !hasNeg) return null;

    // Características normalizadas a [0, 1]
    const data = points.map((p) => ({ u: p.x / 10, v: p.y / 10, y: p.cls }));
    let w0 = 0, w1 = 0, w2 = 0;
    const lr = 2.5;
    const iters = 3500;

    for (let it = 0; it < iters; it++) {
      let g0 = 0, g1 = 0, g2 = 0, wsum = 0;
      for (const d of data) {
        const p = sigmoid(w0 + w1 * d.u + w2 * d.v);
        const weight = d.y === 1 ? spw : 1;
        const err = weight * (p - d.y);
        g0 += err;
        g1 += err * d.u;
        g2 += err * d.v;
        wsum += weight;
      }
      w0 -= (lr * g0) / wsum;
      w1 -= (lr * g1) / wsum;
      w2 -= (lr * g2) / wsum;
    }
    return { w0, w1, w2, spw };
  }

  function predictProb(model, p) {
    return sigmoid(model.w0 + (model.w1 * p.x) / 10 + (model.w2 * p.y) / 10);
  }

  function evaluate(model) {
    if (!model) return null;
    let tp = 0, fp = 0, tn = 0, fn = 0;
    for (const p of state.points) {
      const pred = predictProb(model, p) >= 0.5 ? 1 : 0;
      if (p.cls === 1 && pred === 1) tp++;
      else if (p.cls === 1 && pred === 0) fn++;
      else if (p.cls === 0 && pred === 0) tn++;
      else fp++;
    }
    const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
    const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
    const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
    return { tp, fp, tn, fn, recall, precision, f1 };
  }

  function retrainCurrent() {
    state.model = trainLogistic(state.points, state.spw);
    updateMetrics();
    render();
  }

  function retrainAll() {
    state.baseline = trainLogistic(state.points, 1);
    retrainCurrent();
  }

  // -----------------------------
  // Dibujo del lienzo
  // -----------------------------
  function getPlotBounds() {
    return {
      left: PADDING.left,
      top: PADDING.top,
      width: canvas.width - PADDING.left - PADDING.right,
      height: canvas.height - PADDING.top - PADDING.bottom
    };
  }

  function worldToCanvas(p) {
    const b = getPlotBounds();
    const scale = WORLD_MAX - WORLD_MIN;
    return {
      x: b.left + ((p.x - WORLD_MIN) / scale) * b.width,
      y: b.top + b.height - ((p.y - WORLD_MIN) / scale) * b.height
    };
  }

  function canvasToWorld(cx, cy) {
    const b = getPlotBounds();
    const scale = WORLD_MAX - WORLD_MIN;
    return {
      x: WORLD_MIN + ((cx - b.left) / b.width) * scale,
      y: WORLD_MIN + ((b.top + b.height - cy) / b.height) * scale
    };
  }

  function drawGrid() {
    const b = getPlotBounds();
    ctx.save();
    ctx.strokeStyle = "#eef2f7";
    ctx.lineWidth = 1;
    for (let v = WORLD_MIN; v <= WORLD_MAX; v++) {
      const px = worldToCanvas({ x: v, y: 0 }).x;
      const py = worldToCanvas({ x: 0, y: v }).y;
      ctx.beginPath();
      ctx.moveTo(px, b.top);
      ctx.lineTo(px, b.top + b.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(b.left, py);
      ctx.lineTo(b.left + b.width, py);
      ctx.stroke();
    }

    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(b.left, b.top);
    ctx.lineTo(b.left, b.top + b.height);
    ctx.lineTo(b.left + b.width, b.top + b.height);
    ctx.stroke();

    ctx.fillStyle = "#64748b";
    ctx.font = "11px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    for (let v = WORLD_MIN; v <= WORLD_MAX; v += 2) {
      const px = worldToCanvas({ x: v, y: 0 }).x;
      const py = worldToCanvas({ x: 0, y: v }).y;
      ctx.fillText(String(v), px, b.top + b.height + 16);
      ctx.textAlign = "right";
      ctx.fillText(String(v), b.left - 7, py + 4);
      ctx.textAlign = "center";
    }
    ctx.font = "12px 'Segoe UI', sans-serif";
    ctx.fillText("x₁", b.left + b.width / 2, canvas.height - 8);
    ctx.save();
    ctx.translate(14, b.top + b.height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText("x₂", 0, 0);
    ctx.restore();
    ctx.restore();
  }

  function drawRegions(model) {
    if (!model) return;
    const b = getPlotBounds();
    const cols = 70;
    const rows = 46;
    const cw = b.width / cols;
    const ch = b.height / rows;
    ctx.save();
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        const cx = b.left + (i + 0.5) * cw;
        const cy = b.top + (j + 0.5) * ch;
        const w = canvasToWorld(cx, cy);
        const prob = predictProb(model, w);
        if (prob >= 0.5) {
          ctx.fillStyle = "rgba(249, 115, 22, 0.10)";
        } else {
          ctx.fillStyle = "rgba(59, 130, 246, 0.05)";
        }
        ctx.fillRect(b.left + i * cw, b.top + j * ch, cw + 0.5, ch + 0.5);
      }
    }
    ctx.restore();
  }

  // Segmento de la recta w0 + w1·(x/10) + w2·(y/10) = 0 recortado al cuadro [0,10]²
  function boundarySegment(model) {
    const pts = [];
    const { w0, w1, w2 } = model;
    const eps = 1e-9;

    // Intersecciones con x = 0 y x = 10
    for (const x of [0, 10]) {
      if (Math.abs(w2) > eps) {
        const y = (-(w0 + (w1 * x) / 10) * 10) / w2;
        if (y >= 0 && y <= 10) pts.push({ x, y });
      }
    }
    // Intersecciones con y = 0 y y = 10
    for (const y of [0, 10]) {
      if (Math.abs(w1) > eps) {
        const x = (-(w0 + (w2 * y) / 10) * 10) / w1;
        if (x >= 0 && x <= 10) pts.push({ x, y });
      }
    }
    if (pts.length < 2) return null;
    // Tomar los dos puntos más alejados entre sí (evita duplicados en esquinas)
    let best = [pts[0], pts[1]];
    let bestD = -1;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
        if (d > bestD) {
          bestD = d;
          best = [pts[i], pts[j]];
        }
      }
    }
    return best;
  }

  function drawBoundary(model, style) {
    if (!model) return;
    const seg = boundarySegment(model);
    if (!seg) return;
    const a = worldToCanvas(seg[0]);
    const b = worldToCanvas(seg[1]);
    ctx.save();
    ctx.strokeStyle = style.color;
    ctx.lineWidth = style.width;
    if (style.dash) ctx.setLineDash(style.dash);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  }

  function drawPoint(p) {
    const c = worldToCanvas(p);
    ctx.save();
    ctx.beginPath();
    ctx.arc(c.x, c.y, 7, 0, Math.PI * 2);
    ctx.fillStyle = p.cls === 0 ? "#3b82f6" : "#f97316";
    ctx.fill();
    ctx.strokeStyle = p.cls === 0 ? "#1d4ed8" : "#c2410c";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Marcar errores del modelo actual con un halo rojo
    if (state.model) {
      const pred = predictProb(state.model, p) >= 0.5 ? 1 : 0;
      if (pred !== p.cls) {
        ctx.beginPath();
        ctx.arc(c.x, c.y, 11, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(225, 29, 72, 0.7)";
        ctx.lineWidth = 2;
        ctx.setLineDash([3, 3]);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawRegions(state.model);
    drawGrid();
    drawBoundary(state.baseline, { color: "#94a3b8", width: 2, dash: [7, 5] });
    drawBoundary(state.model, { color: "#d97706", width: 3 });
    for (const p of state.points) drawPoint(p);
  }

  // -----------------------------
  // Inspector y métricas
  // -----------------------------
  function updateInspector(stageText, descriptionHtml, mathHtml) {
    stepStageBadge.textContent = stageText;
    stepDescription.innerHTML = descriptionHtml;
    mathLiveBox.innerHTML = mathHtml;
  }

  function deltaBadge(el, current, base) {
    const d = current - base;
    if (Math.abs(d) < 0.005) {
      el.textContent = "=";
      el.className = "delta";
      return;
    }
    el.textContent = `${d > 0 ? "▲" : "▼"} ${fmt(Math.abs(d))}`;
    el.className = `delta ${d > 0 ? "up" : "down"}`;
  }

  function updateMetrics() {
    const { neg, pos } = counts();
    countNegativeEl.textContent = String(neg);
    countPositiveEl.textContent = String(pos);
    const h = heuristicWeight();
    heuristicDisplayEl.textContent = h === null ? "—" : fmt(h, 1);
    spwDisplayEl.textContent = fmt(state.spw, 1);
    spwBadge.textContent = fmt(state.spw, 1);
    spwHint.textContent =
      state.spw === 1
        ? "Peso = 1: pérdida estándar sin corrección."
        : `Cada error sobre un positivo cuesta lo mismo que ${fmt(state.spw, 1)} errores sobre negativos.`;

    const ev = evaluate(state.model);
    const evBase = evaluate(state.baseline);
    if (!ev) {
      cmTN.textContent = cmFP.textContent = cmFN.textContent = cmTP.textContent = "0";
      scoreRecall.textContent = scorePrecision.textContent = scoreF1.textContent = "—";
      deltaRecall.textContent = deltaPrecision.textContent = deltaF1.textContent = "";
      return;
    }
    cmTN.textContent = String(ev.tn);
    cmFP.textContent = String(ev.fp);
    cmFN.textContent = String(ev.fn);
    cmTP.textContent = String(ev.tp);
    scoreRecall.textContent = fmt(ev.recall);
    scorePrecision.textContent = fmt(ev.precision);
    scoreF1.textContent = fmt(ev.f1);
    if (evBase) {
      deltaBadge(deltaRecall, ev.recall, evBase.recall);
      deltaBadge(deltaPrecision, ev.precision, evBase.precision);
      deltaBadge(deltaF1, ev.f1, evBase.f1);
    }
  }

  // -----------------------------
  // Máquina de pasos (1 → 4)
  // -----------------------------
  function runSingleStep() {
    const { neg, pos } = counts();
    if (neg === 0 || pos === 0) {
      updateInspector(
        "Faltan datos",
        "Necesitas al menos <strong>1 punto de cada clase</strong>. Agrega puntos haciendo clic en el lienzo.",
        "Datos insuficientes para entrenar."
      );
      return;
    }

    state.stepStage = state.stepStage >= 4 ? 1 : state.stepStage + 1;
    const h = heuristicWeight();

    if (state.stepStage === 1) {
      updateInspector(
        "Paso 1 · Contar clases",
        "Se cuentan los ejemplos de cada clase <strong>en el conjunto de entrenamiento</strong>. El desbalanceo es la razón entre ambas.",
        `N_neg = ${neg}   N_pos = ${pos}<br>Desbalanceo: ${fmt(neg / pos, 1)} negativos por cada positivo`
      );
      return;
    }

    if (state.stepStage === 2) {
      updateInspector(
        "Paso 2 · Calcular el peso",
        `La heurística clásica iguala la influencia de ambas clases. Pulsa <strong>Peso automático</strong> para aplicarla, o afina el deslizador a mano.`,
        `scale_pos_weight = N_neg / N_pos = ${neg} / ${pos} = <code>${fmt(h, 2)}</code><br>Peso actual del deslizador: ${fmt(state.spw, 1)}`
      );
      return;
    }

    if (state.stepStage === 3) {
      const effPos = pos * state.spw;
      updateInspector(
        "Paso 3 · Ponderar la pérdida",
        `En la pérdida, cada positivo se multiplica por <strong>sp = ${fmt(state.spw, 1)}</strong>: es como si hubiera ${fmt(effPos, 1)} positivos "efectivos" frente a ${neg} negativos.`,
        `L = −Σ [ ${fmt(state.spw, 1)}·y·log(p) + (1−y)·log(1−p) ]<br>Influencia efectiva → positivos: ${pos} × ${fmt(state.spw, 1)} = ${fmt(effPos, 1)}   negativos: ${neg}`
      );
      return;
    }

    // Paso 4: entrenar y evaluar
    const ev = evaluate(state.model);
    const evBase = evaluate(state.baseline);
    updateInspector(
      "Paso 4 · Entrenar y evaluar",
      `Con sp = <strong>${fmt(state.spw, 1)}</strong> la frontera ámbar se aleja de los positivos (comparada con la gris de sp = 1). Observa el intercambio: sube el recall, puede bajar la precision.`,
      `              sp = 1    sp = ${fmt(state.spw, 1)}<br>Recall (pos):    ${fmt(evBase.recall)}     ${fmt(ev.recall)}<br>Precision (pos): ${fmt(evBase.precision)}     ${fmt(ev.precision)}<br>F1 (pos):        ${fmt(evBase.f1)}     ${fmt(ev.f1)}`
    );
  }

  // -----------------------------
  // Interacción
  // -----------------------------
  function getCanvasPos(evt) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (evt.clientX - rect.left) * scaleX,
      y: (evt.clientY - rect.top) * scaleY
    };
  }

  canvas.addEventListener("click", (evt) => {
    const pos = getCanvasPos(evt);
    const worldPt = canvasToWorld(pos.x, pos.y);
    if (
      worldPt.x < WORLD_MIN || worldPt.x > WORLD_MAX ||
      worldPt.y < WORLD_MIN || worldPt.y > WORLD_MAX
    ) {
      return;
    }
    state.points.push({
      x: worldPt.x,
      y: worldPt.y,
      cls: state.clickMode === "positive" ? 1 : 0
    });
    state.stepStage = 0;
    retrainAll();
  });

  clickModeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      clickModeButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.clickMode = btn.dataset.clickMode;
    });
  });

  datasetSelect.addEventListener("change", () => {
    loadScenario(datasetSelect.value);
  });

  spwSlider.addEventListener("input", () => {
    state.spw = Number(spwSlider.value);
    state.stepStage = 0;
    retrainCurrent();
  });

  btnAuto.addEventListener("click", () => {
    const h = heuristicWeight();
    if (h === null) {
      updateInspector(
        "Faltan datos",
        "Agrega al menos 1 punto positivo para poder calcular <code>N_neg / N_pos</code>.",
        "N_pos = 0 → división indefinida."
      );
      return;
    }
    const clamped = Math.min(20, Math.max(0.5, Math.round(h * 2) / 2));
    state.spw = clamped;
    spwSlider.value = String(clamped);
    state.stepStage = 0;
    retrainCurrent();
    const { neg, pos } = counts();
    updateInspector(
      "Peso automático",
      `Se aplicó la heurística <strong>N<sub>neg</sub> / N<sub>pos</sub></strong>${h > 20 ? " (recortada al máximo del deslizador)" : ""}. Compara la frontera ámbar con la gris punteada.`,
      `scale_pos_weight = ${neg} / ${pos} = ${fmt(h, 2)} → en uso: ${fmt(clamped, 1)}`
    );
  });

  btnPaso.addEventListener("click", runSingleStep);
  btnReiniciarDataset.addEventListener("click", () => loadScenario(datasetSelect.value));

  window.addEventListener("resize", render);

  // -----------------------------
  // Mini Quiz interactivo
  // -----------------------------
  const QUIZ_QUESTIONS = [
    {
      question: "1. ¿Qué modifica scale_pos_weight para combatir el desbalanceo?",
      options: [
        "Los datos: agrega copias de la clase minoritaria antes de entrenar.",
        "La función de pérdida: multiplica el gradiente de los ejemplos positivos por el peso.",
        "El umbral de decisión: cambia el corte de 0.5 a otro valor."
      ],
      correctIndex: 1,
      explanation: "Correcto: es una técnica a nivel de algoritmo (cost-sensitive). Los datos quedan intactos; cada positivo pesa sp veces más en la pérdida."
    },
    {
      question: "2. ¿Cuál es el valor heurístico recomendado como punto de partida?",
      options: [
        "N_neg / N_pos calculado sobre el conjunto de entrenamiento.",
        "Siempre 10, sin importar el dataset.",
        "N_pos / N_neg calculado sobre todo el dataset."
      ],
      correctIndex: 0,
      explanation: "Exacto: la razón negativos/positivos del train. Y luego se afina con validación, porque el óptimo suele estar entre 1 y la heurística."
    },
    {
      question: "3. Al aumentar scale_pos_weight, ¿qué intercambio (trade-off) ocurre típicamente?",
      options: [
        "Sube la precision y baja el recall de la clase positiva.",
        "Sube el recall de la clase positiva y puede bajar la precision (más falsos positivos).",
        "Mejoran todas las métricas a la vez, sin costo alguno."
      ],
      correctIndex: 1,
      explanation: "Muy bien: la frontera se desplaza hacia la clase negativa; se rescatan positivos (recall ↑) a cambio de capturar negativos por error (precision ↓)."
    },
    {
      question: "4. ¿Por qué hay que tener cuidado con las probabilidades predichas cuando sp > 1?",
      options: [
        "Porque el modelo deja de converger y las probabilidades son aleatorias.",
        "Porque quedan infladas hacia la clase positiva: sirven para ordenar, pero no están calibradas.",
        "Porque siempre valen exactamente 0.5 en la frontera ponderada."
      ],
      correctIndex: 1,
      explanation: "Correcto: la ponderación distorsiona las probabilidades. Si las necesitas calibradas, recalibra (Platt/isotónica) o evita ponderar."
    }
  ];

  function renderQuiz() {
    const container = document.getElementById("quizContainer");
    container.innerHTML = "";

    QUIZ_QUESTIONS.forEach((item) => {
      const card = document.createElement("article");
      card.className = "quiz-card";

      const qEl = document.createElement("p");
      qEl.className = "quiz-question";
      qEl.textContent = item.question;
      card.appendChild(qEl);

      const optsWrap = document.createElement("div");
      optsWrap.className = "quiz-options";

      const feedback = document.createElement("p");
      feedback.className = "quiz-feedback";

      item.options.forEach((optText, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "quiz-opt-btn";
        btn.textContent = optText;

        btn.addEventListener("click", () => {
          const allBtns = optsWrap.querySelectorAll("button");
          allBtns.forEach((b, bIdx) => {
            b.disabled = true;
            if (bIdx === item.correctIndex) {
              b.classList.add("correct");
            }
          });
          if (idx !== item.correctIndex) {
            btn.classList.add("wrong");
            feedback.textContent = `No exactamente. ${item.explanation}`;
          } else {
            feedback.textContent = item.explanation;
          }
        });

        optsWrap.appendChild(btn);
      });

      card.appendChild(optsWrap);
      card.appendChild(feedback);
      container.appendChild(card);
    });
  }

  // Inicialización
  renderQuiz();
  loadScenario("overlap");
})();
