(() => {
  "use strict";

  // -----------------------------
  // Configuración del lienzo 2D
  // -----------------------------
  const WORLD_MIN = 0;
  const WORLD_MAX = 10;
  const PADDING = { top: 24, right: 24, bottom: 42, left: 46 };

  const canvas = document.getElementById("smoteCanvas");
  const ctx = canvas.getContext("2d");

  // Controles UI
  const datasetSelect = document.getElementById("datasetSelect");
  const kSlider = document.getElementById("kSlider");
  const kValueBadge = document.getElementById("kValueBadge");
  const kHint = document.getElementById("kHint");
  const oversampleSlider = document.getElementById("oversampleSlider");
  const oversampleBadge = document.getElementById("oversampleBadge");
  const oversampleHint = document.getElementById("oversampleHint");

  const btnPaso = document.getElementById("btnPaso");
  const btnUnaMuestra = document.getElementById("btnUnaMuestra");
  const btnEjecutarTodo = document.getElementById("btnEjecutarTodo");
  const btnLimpiarSinteticos = document.getElementById("btnLimpiarSinteticos");
  const btnReiniciarDataset = document.getElementById("btnReiniciarDataset");
  const clickModeButtons = document.querySelectorAll("[data-click-mode]");

  const stepStageBadge = document.getElementById("stepStageBadge");
  const stepDescription = document.getElementById("stepDescription");
  const mathLiveBox = document.getElementById("mathLiveBox");

  const countMajorityEl = document.getElementById("countMajority");
  const countMinorityEl = document.getElementById("countMinority");
  const countSyntheticEl = document.getElementById("countSynthetic");
  const ratioDisplayEl = document.getElementById("ratioDisplay");
  const barMajorityEl = document.getElementById("barMajority");
  const barMinorityEl = document.getElementById("barMinority");
  const barSyntheticEl = document.getElementById("barSynthetic");

  // -----------------------------
  // Estado del simulador
  // -----------------------------
  const state = {
    majority: [],
    minority: [],
    synthetic: [],
    clickMode: "minority", // 'minority' | 'majority' | 'inspect'
    k: 3,
    oversamplePct: 200,
    minorityCursor: 0,
    step: {
      stage: 0, // 0: listo, 1: xi elegido, 2: k vecinos, 3: xzi + lambda, 4: punto creado
      xi: null,
      neighbors: [], // [{ point, dist }]
      xzi: null,
      lambda: null,
      candidate: null
    }
  };

  // -----------------------------
  // Escenarios predefinidos
  // -----------------------------
  function createScenario(name) {
    if (name === "empty") {
      return { majority: [], minority: [] };
    }

    if (name === "border") {
      return {
        majority: [
          { x: 1.5, y: 7.8 }, { x: 2.1, y: 6.9 }, { x: 2.6, y: 8.2 }, { x: 3.0, y: 6.2 },
          { x: 3.4, y: 7.4 }, { x: 3.9, y: 8.6 }, { x: 4.2, y: 6.5 }, { x: 4.6, y: 5.5 },
          { x: 4.9, y: 7.7 }, { x: 5.3, y: 6.4 }, { x: 5.7, y: 8.1 }, { x: 6.1, y: 5.3 },
          { x: 6.5, y: 7.1 }, { x: 6.8, y: 8.4 }, { x: 7.3, y: 6.2 }, { x: 7.8, y: 7.6 },
          { x: 8.2, y: 5.9 }, { x: 8.6, y: 7.9 }, { x: 2.3, y: 5.4 }, { x: 3.6, y: 5.1 },
          { x: 5.0, y: 4.8 }, { x: 6.2, y: 4.3 }, { x: 7.4, y: 4.7 }, { x: 8.4, y: 4.4 }
        ],
        minority: [
          { x: 4.1, y: 4.2 }, { x: 4.8, y: 3.5 }, { x: 5.5, y: 4.1 },
          { x: 5.9, y: 2.8 }, { x: 6.7, y: 3.4 }, { x: 3.5, y: 2.9 }
        ]
      };
    }

    if (name === "islands") {
      return {
        majority: [
          { x: 4.3, y: 6.0 }, { x: 4.7, y: 5.2 }, { x: 5.1, y: 6.4 }, { x: 5.4, y: 4.8 },
          { x: 5.6, y: 5.8 }, { x: 6.0, y: 4.4 }, { x: 4.9, y: 3.9 }, { x: 3.8, y: 4.9 },
          { x: 6.4, y: 5.4 }, { x: 5.2, y: 7.1 }, { x: 4.1, y: 7.2 }, { x: 6.1, y: 6.8 },
          { x: 3.2, y: 6.3 }, { x: 3.5, y: 3.7 }, { x: 6.9, y: 4.2 }, { x: 7.2, y: 6.1 },
          { x: 4.5, y: 2.8 }, { x: 5.8, y: 2.7 }, { x: 2.9, y: 5.0 }, { x: 7.4, y: 5.0 },
          { x: 5.0, y: 8.0 }, { x: 3.9, y: 8.2 }, { x: 6.2, y: 8.1 }, { x: 5.1, y: 1.9 }
        ],
        minority: [
          { x: 1.6, y: 7.6 }, { x: 2.3, y: 8.3 }, { x: 2.6, y: 7.1 },
          { x: 7.9, y: 2.2 }, { x: 8.6, y: 2.9 }, { x: 8.2, y: 1.6 }
        ]
      };
    }

    // Escenario por defecto: Desbalanceo clásico (2 grupos bien definidos)
    return {
      majority: [
        { x: 4.8, y: 6.8 }, { x: 5.3, y: 7.9 }, { x: 5.8, y: 6.3 }, { x: 6.1, y: 8.4 },
        { x: 6.4, y: 7.2 }, { x: 6.7, y: 5.7 }, { x: 7.0, y: 8.0 }, { x: 7.3, y: 6.7 },
        { x: 7.5, y: 4.9 }, { x: 7.8, y: 7.4 }, { x: 8.0, y: 8.7 }, { x: 8.2, y: 5.8 },
        { x: 8.4, y: 6.9 }, { x: 8.7, y: 8.1 }, { x: 8.9, y: 5.2 }, { x: 6.2, y: 4.8 },
        { x: 5.4, y: 5.4 }, { x: 4.5, y: 8.1 }, { x: 7.1, y: 9.0 }, { x: 9.1, y: 7.4 },
        { x: 6.9, y: 3.9 }, { x: 7.9, y: 4.0 }, { x: 8.6, y: 4.2 }, { x: 5.8, y: 8.9 },
        { x: 4.1, y: 6.1 }, { x: 5.0, y: 4.4 }
      ],
      minority: [
        { x: 1.7, y: 2.4 }, { x: 2.3, y: 3.6 }, { x: 2.8, y: 1.8 },
        { x: 3.3, y: 3.1 }, { x: 3.8, y: 2.1 }, { x: 2.1, y: 4.3 }
      ]
    };
  }

  // -----------------------------
  // Utilidades matemáticas y dibujo
  // -----------------------------
  function distance(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return Math.hypot(dx, dy);
  }

  function fmt(num) {
    return num.toFixed(2);
  }

  function fmtVec(p) {
    return `(${fmt(p.x)}, ${fmt(p.y)})`;
  }

  function getPlotBounds() {
    const w = canvas.clientWidth || 720;
    const h = canvas.clientHeight || 460;
    return {
      width: w,
      height: h,
      plotW: w - PADDING.left - PADDING.right,
      plotH: h - PADDING.top - PADDING.bottom
    };
  }

  function worldToCanvas(p) {
    const { plotW, plotH } = getPlotBounds();
    const nx = (p.x - WORLD_MIN) / (WORLD_MAX - WORLD_MIN);
    const ny = (p.y - WORLD_MIN) / (WORLD_MAX - WORLD_MIN);
    return {
      cx: PADDING.left + nx * plotW,
      cy: PADDING.top + (1 - ny) * plotH
    };
  }

  function canvasToWorld(cx, cy) {
    const { plotW, plotH } = getPlotBounds();
    const nx = (cx - PADDING.left) / plotW;
    const ny = 1 - (cy - PADDING.top) / plotH;
    return {
      x: Math.min(WORLD_MAX - 0.1, Math.max(WORLD_MIN + 0.1, nx * (WORLD_MAX - WORLD_MIN))),
      y: Math.min(WORLD_MAX - 0.1, Math.max(WORLD_MIN + 0.1, ny * (WORLD_MAX - WORLD_MIN)))
    };
  }

  function resizeCanvasForHiDPI() {
    const rect = canvas.getBoundingClientRect();
    const targetW = Math.max(320, Math.round(rect.width));
    const targetH = Math.round(targetW * (460 / 720));
    const dpr = window.devicePixelRatio || 1;
    const pixelW = Math.round(targetW * dpr);
    const pixelH = Math.round(targetH * dpr);

    if (canvas.width !== pixelW || canvas.height !== pixelH) {
      canvas.width = pixelW;
      canvas.height = pixelH;
      canvas.style.height = `${targetH}px`;
    }
    ctx.setTransform(pixelW / targetW, 0, 0, pixelH / targetH, 0, 0);
  }

  // -----------------------------
  // Lógica de SMOTE
  // -----------------------------
  function getEffectiveK() {
    if (state.minority.length <= 1) return 0;
    return Math.min(state.k, state.minority.length - 1);
  }

  function findKNearestMinority(targetPoint, k) {
    return state.minority
      .filter((p) => p !== targetPoint)
      .map((p) => ({ point: p, dist: distance(targetPoint, p) }))
      .sort((a, b) => a.dist - b.dist)
      .slice(0, k);
  }

  function resetStepState() {
    state.step = {
      stage: 0,
      xi: null,
      neighbors: [],
      xzi: null,
      lambda: null,
      candidate: null
    };
  }

  function updateInspector(stageLabel, descriptionHtml, codeText) {
    stepStageBadge.textContent = stageLabel;
    stepDescription.innerHTML = descriptionHtml;
    mathLiveBox.textContent = codeText;
  }

  function checkMinimumMinority() {
    if (state.minority.length < 2) {
      updateInspector(
        "Aviso",
        "Necesitas al menos <strong>2 puntos minoritarios</strong> para poder buscar vecinos e interpolar. Haz clic en el lienzo en modo <em>+ Minoritaria</em>.",
        "minoritaria.length < 2 -> no es posible calcular k-NN"
      );
      return false;
    }
    return true;
  }

  function runSingleStep(customXi = null) {
    if (!checkMinimumMinority()) return;

    const kEff = getEffectiveK();
    const s = state.step;

    // Si viene de stage 0 o 4, inicia nuevo ciclo en stage 1
    if (s.stage === 0 || s.stage === 4 || customXi) {
      const xi = customXi || state.minority[state.minorityCursor % state.minority.length];
      if (!customXi) {
        state.minorityCursor = (state.minorityCursor + 1) % state.minority.length;
      }
      state.step = {
        stage: 1,
        xi,
        neighbors: [],
        xzi: null,
        lambda: null,
        candidate: null
      };
      updateInspector(
        "Paso 1 / 4",
        `Se selecciona el punto minoritario base <strong>x<sub>i</sub></strong> = ${fmtVec(xi)}.`,
        `x_i = ${fmtVec(xi)}\nSiguiente: buscar k = ${kEff} vecinos minoritarios.`
      );
      render();
      return;
    }

    if (s.stage === 1) {
      s.neighbors = findKNearestMinority(s.xi, kEff);
      s.stage = 2;
      const listTxt = s.neighbors
        .map((n, idx) => `  v${idx + 1}: ${fmtVec(n.point)}  d=${fmt(n.dist)}`)
        .join("\n");
      updateInspector(
        "Paso 2 / 4",
        `Se encuentran sus <strong>${kEff} vecinos minoritarios</strong> más cercanos usando distancia euclidiana.`,
        `x_i = ${fmtVec(s.xi)}\nVecinos (k=${kEff}):\n${listTxt}`
      );
      render();
      return;
    }

    if (s.stage === 2) {
      const chosen = s.neighbors[Math.floor(Math.random() * s.neighbors.length)].point;
      const lambda = Math.random();
      const candidate = {
        x: s.xi.x + lambda * (chosen.x - s.xi.x),
        y: s.xi.y + lambda * (chosen.y - s.xi.y)
      };
      s.xzi = chosen;
      s.lambda = lambda;
      s.candidate = candidate;
      s.stage = 3;

      updateInspector(
        "Paso 3 / 4",
        `Se elige al azar el vecino <strong>x<sub>zi</sub></strong> = ${fmtVec(chosen)} y se genera <strong>λ = ${fmt(lambda)}</strong>.`,
        `x_i   = ${fmtVec(s.xi)}\nx_zi  = ${fmtVec(chosen)}\nλ     = ${fmt(lambda)}\nx_nuevo = x_i + λ * (x_zi - x_i)`
      );
      render();
      return;
    }

    if (s.stage === 3) {
      state.synthetic.push({ ...s.candidate });
      s.stage = 4;
      updateInspector(
        "Paso 4 / 4",
        `¡Muestra sintética añadida en <strong>${fmtVec(s.candidate)}</strong>! Pulsa de nuevo para elegir otro punto.`,
        `x_nuevo = ${fmtVec(s.xi)} + ${fmt(s.lambda)} * (${fmtVec(s.xzi)} - ${fmtVec(s.xi)})\nx_nuevo = ${fmtVec(s.candidate)}`
      );
      updateMetricsAndHints();
      render();
    }
  }

  function generateOneCompleteSample() {
    if (!checkMinimumMinority()) return;
    const kEff = getEffectiveK();
    const xi = state.minority[state.minorityCursor % state.minority.length];
    state.minorityCursor = (state.minorityCursor + 1) % state.minority.length;

    const neighbors = findKNearestMinority(xi, kEff);
    const xzi = neighbors[Math.floor(Math.random() * neighbors.length)].point;
    const lambda = Math.random();
    const nuevo = {
      x: xi.x + lambda * (xzi.x - xi.x),
      y: xi.y + lambda * (xzi.y - xi.y)
    };

    state.synthetic.push(nuevo);
    state.step = {
      stage: 4,
      xi,
      neighbors,
      xzi,
      lambda,
      candidate: nuevo
    };

    updateInspector(
      "Muestra generada",
      `Se generó 1 punto sintético en <strong>${fmtVec(nuevo)}</strong> interpolando entre ${fmtVec(xi)} y ${fmtVec(xzi)}.`,
      `x_i   = ${fmtVec(xi)}\nx_zi  = ${fmtVec(xzi)} (entre k=${kEff} vecinos)\nλ     = ${fmt(lambda)}\nx_nuevo = ${fmtVec(nuevo)}`
    );
    updateMetricsAndHints();
    render();
  }

  function runFullSMOTE() {
    if (!checkMinimumMinority()) return;
    const kEff = getEffectiveK();
    const samplesPerPoint = Math.round(state.oversamplePct / 100);

    state.synthetic = [];
    let lastSample = null;

    for (const xi of state.minority) {
      const neighbors = findKNearestMinority(xi, kEff);
      for (let m = 0; m < samplesPerPoint; m++) {
        const xzi = neighbors[Math.floor(Math.random() * neighbors.length)].point;
        const lambda = Math.random();
        const nuevo = {
          x: xi.x + lambda * (xzi.x - xi.x),
          y: xi.y + lambda * (xzi.y - xi.y)
        };
        state.synthetic.push(nuevo);
        lastSample = { xi, neighbors, xzi, lambda, candidate: nuevo };
      }
    }

    if (lastSample) {
      state.step = { stage: 4, ...lastSample };
    }

    updateInspector(
      "SMOTE completo",
      `Se generaron <strong>${state.synthetic.length} muestras sintéticas</strong> (${samplesPerPoint} por cada uno de los ${state.minority.length} puntos minoritarios).`,
      `N = ${state.oversamplePct}% (${samplesPerPoint} sintético(s)/punto)\nk usado = ${kEff}\nTotal sintéticos = ${state.synthetic.length}`
    );
    updateMetricsAndHints();
    render();
  }

  // -----------------------------
  // Renderizado Canvas 2D
  // -----------------------------
  function drawGridAndAxes() {
    const { width, height, plotW, plotH } = getPlotBounds();
    ctx.clearRect(0, 0, width, height);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);

    // Cuadrícula
    ctx.strokeStyle = "#f1f5f9";
    ctx.lineWidth = 1;
    for (let v = 0; v <= 10; v += 1) {
      const pH = worldToCanvas({ x: v, y: 0 });
      ctx.beginPath();
      ctx.moveTo(pH.cx, PADDING.top);
      ctx.lineTo(pH.cx, PADDING.top + plotH);
      ctx.stroke();

      const pV = worldToCanvas({ x: 0, y: v });
      ctx.beginPath();
      ctx.moveTo(PADDING.left, pV.cy);
      ctx.lineTo(PADDING.left + plotW, pV.cy);
      ctx.stroke();
    }

    // Ejes principales
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(PADDING.left, PADDING.top, plotW, plotH);

    // Marcas numéricas
    ctx.fillStyle = "#64748b";
    ctx.font = "11px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    for (let v = 0; v <= 10; v += 2) {
      const pt = worldToCanvas({ x: v, y: 0 });
      ctx.fillText(String(v), pt.cx, PADDING.top + plotH + 16);
    }

    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (let v = 0; v <= 10; v += 2) {
      const pt = worldToCanvas({ x: 0, y: v });
      ctx.fillText(String(v), PADDING.left - 8, pt.cy);
    }

    // Etiquetas de ejes
    ctx.fillStyle = "#334155";
    ctx.font = "600 12px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("Característica X₁", PADDING.left + plotW / 2, height - 8);

    ctx.save();
    ctx.translate(15, PADDING.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText("Característica X₂", 0, 0);
    ctx.restore();
  }

  function drawCirclePoint(point, radius, fill, stroke, lineWidth = 2) {
    const { cx, cy } = worldToCanvas(point);
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.lineWidth = lineWidth;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  function drawDiamondPoint(point, size, fill, stroke) {
    const { cx, cy } = worldToCanvas(point);
    ctx.beginPath();
    ctx.moveTo(cx, cy - size);
    ctx.lineTo(cx + size, cy);
    ctx.lineTo(cx, cy + size);
    ctx.lineTo(cx - size, cy);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }

  function drawStepOverlays() {
    const s = state.step;
    if (s.stage === 0 || !s.xi) return;

    const xiPx = worldToCanvas(s.xi);

    // En pasos >= 2: líneas a los k vecinos y radio al vecino k-ésimo
    if (s.stage >= 2 && s.neighbors.length > 0) {
      const farthest = s.neighbors[s.neighbors.length - 1];
      const farPx = worldToCanvas(farthest.point);
      const radiusPx = Math.hypot(farPx.cx - xiPx.cx, farPx.cy - xiPx.cy);

      ctx.save();
      ctx.beginPath();
      ctx.arc(xiPx.cx, xiPx.cy, radiusPx, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(139, 92, 246, 0.05)";
      ctx.fill();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = "rgba(139, 92, 246, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();

      for (const n of s.neighbors) {
        const nPx = worldToCanvas(n.point);
        ctx.save();
        ctx.beginPath();
        ctx.setLineDash([4, 4]);
        ctx.moveTo(xiPx.cx, xiPx.cy);
        ctx.lineTo(nPx.cx, nPx.cy);
        ctx.strokeStyle = "#8b5cf6";
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();

        drawCirclePoint(n.point, 9, "rgba(139, 92, 246, 0.16)", "#8b5cf6", 2);
      }
    }

    // En pasos >= 3: segmento resaltado hacia x_zi y punto candidato/generado
    if (s.stage >= 3 && s.xzi && s.candidate) {
      const xziPx = worldToCanvas(s.xzi);
      const candPx = worldToCanvas(s.candidate);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(xiPx.cx, xiPx.cy);
      ctx.lineTo(xziPx.cx, xziPx.cy);
      ctx.strokeStyle = "#059669";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();

      // Etiqueta de lambda sobre el punto
      if (s.stage === 3) {
        ctx.beginPath();
        ctx.arc(candPx.cx, candPx.cy, 10, 0, Math.PI * 2);
        ctx.strokeStyle = "#10b981";
        ctx.lineWidth = 2;
        ctx.stroke();
        drawDiamondPoint(s.candidate, 6.5, "rgba(16, 185, 129, 0.65)", "#047857");
      }

      ctx.fillStyle = "#065f46";
      ctx.font = "700 12px Segoe UI, sans-serif";
      ctx.fillText(`λ=${fmt(s.lambda)}`, candPx.cx + 10, candPx.cy - 10);
    }

    // Resaltado del punto base x_i
    drawCirclePoint(s.xi, 10, "rgba(139, 92, 246, 0.25)", "#7c3aed", 2.5);
    ctx.fillStyle = "#5b21b6";
    ctx.font = "700 12px Segoe UI, sans-serif";
    ctx.fillText("xᵢ", xiPx.cx + 10, xiPx.cy - 10);
  }

  function render() {
    resizeCanvasForHiDPI();
    drawGridAndAxes();

    // Puntos mayoritarios
    for (const p of state.majority) {
      drawCirclePoint(p, 5.5, "#3b82f6", "#1d4ed8", 1.5);
    }

    // Puntos sintéticos generados
    for (const p of state.synthetic) {
      drawDiamondPoint(p, 6, "#10b981", "#047857");
    }

    // Puntos minoritarios originales
    for (const p of state.minority) {
      drawCirclePoint(p, 6, "#f97316", "#c2410c", 1.8);
    }

    // Superposiciones del paso actual
    drawStepOverlays();
  }

  // -----------------------------
  // Métricas e interfaz
  // -----------------------------
  function updateMetricsAndHints() {
    const maj = state.majority.length;
    const min = state.minority.length;
    const syn = state.synthetic.length;
    const totalMin = min + syn;
    const total = maj + totalMin;

    countMajorityEl.textContent = String(maj);
    countMinorityEl.textContent = String(min);
    countSyntheticEl.textContent = String(syn);

    if (totalMin === 0 && maj === 0) {
      ratioDisplayEl.textContent = "0 : 0";
    } else if (totalMin === 0) {
      ratioDisplayEl.textContent = `0 : ${maj}`;
    } else {
      const ratio = maj / totalMin;
      ratioDisplayEl.textContent = `1 : ${ratio.toFixed(2)}`;
    }

    if (total === 0) {
      barMajorityEl.style.width = "0%";
      barMinorityEl.style.width = "0%";
      barSyntheticEl.style.width = "0%";
    } else {
      barMajorityEl.style.width = `${(maj / total) * 100}%`;
      barMinorityEl.style.width = `${(min / total) * 100}%`;
      barSyntheticEl.style.width = `${(syn / total) * 100}%`;
    }

    kValueBadge.textContent = `k = ${state.k}`;
    const kEff = getEffectiveK();
    if (state.minority.length >= 2 && kEff < state.k) {
      kHint.textContent = `Solo hay ${state.minority.length} minoritarios; se usará k efectivo = ${kEff}.`;
    } else {
      kHint.textContent = `Se buscan los ${state.k} vecino(s) minoritario(s) más cercano(s).`;
    }

    const mult = Math.round(state.oversamplePct / 100);
    oversampleBadge.textContent = `${state.oversamplePct}%`;
    oversampleHint.textContent = `${mult} muestra(s) sintética(s) por cada punto minoritario original.`;
  }

  function loadScenario(name) {
    const data = createScenario(name);
    state.majority = data.majority;
    state.minority = data.minority;
    state.synthetic = [];
    state.minorityCursor = 0;
    resetStepState();

    updateInspector(
      "Listo",
      "Escenario cargado. Pulsa <strong>Siguiente paso</strong> o <strong>Ejecutar SMOTE completo</strong>.",
      "Esperando selección de x_i..."
    );
    updateMetricsAndHints();
    render();
  }

  // -----------------------------
  // Eventos del usuario
  // -----------------------------
  canvas.addEventListener("click", (ev) => {
    const rect = canvas.getBoundingClientRect();
    const cx = ev.clientX - rect.left;
    const cy = ev.clientY - rect.top;
    const worldPt = canvasToWorld(cx, cy);

    if (state.clickMode === "inspect") {
      if (state.minority.length < 2) {
        checkMinimumMinority();
        return;
      }
      // Buscar el punto minoritario más cercano al clic
      let closest = null;
      let bestDist = Infinity;
      for (const p of state.minority) {
        const d = distance(p, worldPt);
        if (d < bestDist) {
          bestDist = d;
          closest = p;
        }
      }
      if (closest && bestDist <= 0.85) {
        runSingleStep(closest);
      } else {
        updateInspector(
          "Inspección",
          "Haz clic directamente sobre un punto naranja (minoritario) para seleccionarlo como <strong>x<sub>i</sub></strong>.",
          "Ningún punto minoritario cerca del cursor."
        );
      }
      return;
    }

    if (state.clickMode === "minority") {
      state.minority.push(worldPt);
    } else if (state.clickMode === "majority") {
      state.majority.push(worldPt);
    }

    updateMetricsAndHints();
    render();
  });

  clickModeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      clickModeButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.clickMode = btn.dataset.clickMode;
      canvas.style.cursor = state.clickMode === "inspect" ? "pointer" : "crosshair";
    });
  });

  datasetSelect.addEventListener("change", () => {
    loadScenario(datasetSelect.value);
  });

  kSlider.addEventListener("input", () => {
    state.k = Number(kSlider.value);
    updateMetricsAndHints();
    if (state.step.stage >= 2 && state.step.xi) {
      const kEff = getEffectiveK();
      state.step.neighbors = findKNearestMinority(state.step.xi, kEff);
      render();
    }
  });

  oversampleSlider.addEventListener("input", () => {
    state.oversamplePct = Number(oversampleSlider.value);
    updateMetricsAndHints();
  });

  btnPaso.addEventListener("click", () => runSingleStep());
  btnUnaMuestra.addEventListener("click", generateOneCompleteSample);
  btnEjecutarTodo.addEventListener("click", runFullSMOTE);

  btnLimpiarSinteticos.addEventListener("click", () => {
    state.synthetic = [];
    resetStepState();
    updateInspector(
      "Limpio",
      "Se eliminaron las muestras sintéticas. Los puntos originales se mantienen intactos.",
      "Sintéticos = 0"
    );
    updateMetricsAndHints();
    render();
  });

  btnReiniciarDataset.addEventListener("click", () => {
    loadScenario(datasetSelect.value);
  });

  window.addEventListener("resize", render);

  // -----------------------------
  // Mini Quiz interactivo
  // -----------------------------
  const QUIZ_QUESTIONS = [
    {
      question: "1. ¿Qué diferencia principal tiene SMOTE frente a duplicar filas aleatoriamente?",
      options: [
        "Crea nuevos ejemplos interpolando entre vecinos cercanos en lugar de repetir copias exactas.",
        "Elimina registros de la clase mayoritaria hasta igualar tamaños.",
        "Entrena una red neuronal profunda para generar imágenes."
      ],
      correctIndex: 0,
      explanation: "Correcto: SMOTE genera puntos nuevos sobre el segmento entre un punto minoritario y uno de sus k vecinos minoritarios."
    },
    {
      question: "2. Al buscar los k vecinos cercanos de un punto minoritario x_i, ¿qué puntos considera SMOTE?",
      options: [
        "Todos los puntos del dataset sin importar la clase.",
        "Únicamente otros puntos de la clase minoritaria.",
        "Únicamente los puntos de la clase mayoritaria más lejanos."
      ],
      correctIndex: 1,
      explanation: "Exacto: los k vecinos siempre pertenecen a la misma clase minoritaria para interpolar dentro de su propia región."
    },
    {
      question: "3. ¿En qué momento del flujo de entrenamiento se debe aplicar SMOTE?",
      options: [
        "Antes de dividir los datos en entrenamiento y prueba.",
        "Solo sobre el conjunto de prueba para evaluar mejor.",
        "Únicamente sobre los datos de entrenamiento (y dentro de cada fold en validación cruzada)."
      ],
      correctIndex: 2,
      explanation: "Muy bien: aplicarlo antes del split filtraría información sintética del test al train (data leakage)."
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
  loadScenario("classic");
})();
