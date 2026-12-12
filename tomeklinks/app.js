(() => {
  "use strict";

  // -----------------------------
  // Configuración del lienzo 2D
  // -----------------------------
  const WORLD_MIN = 0;
  const WORLD_MAX = 10;
  const PADDING = { top: 24, right: 24, bottom: 42, left: 46 };

  const canvas = document.getElementById("tomekCanvas");
  const ctx = canvas.getContext("2d");

  // Controles UI
  const datasetSelect = document.getElementById("datasetSelect");
  const removalModeSelect = document.getElementById("removalModeSelect");
  const removalHint = document.getElementById("removalHint");

  const btnPaso = document.getElementById("btnPaso");
  const btnDetectarTodos = document.getElementById("btnDetectarTodos");
  const btnEliminar = document.getElementById("btnEliminar");
  const btnRestaurarEliminados = document.getElementById("btnRestaurarEliminados");
  const btnReiniciarDataset = document.getElementById("btnReiniciarDataset");
  const clickModeButtons = document.querySelectorAll("[data-click-mode]");

  const stepStageBadge = document.getElementById("stepStageBadge");
  const stepDescription = document.getElementById("stepDescription");
  const mathLiveBox = document.getElementById("mathLiveBox");

  const countMajorityEl = document.getElementById("countMajority");
  const countMinorityEl = document.getElementById("countMinority");
  const countLinksEl = document.getElementById("countLinks");
  const countRemovedEl = document.getElementById("countRemoved");
  const ratioDisplayEl = document.getElementById("ratioDisplay");
  const barMajorityEl = document.getElementById("barMajority");
  const barMinorityEl = document.getElementById("barMinority");

  // -----------------------------
  // Estado del simulador
  // -----------------------------
  let nextId = 1;

  const state = {
    points: [], // { id, x, y, cls: 0 (mayoritaria) | 1 (minoritaria), removed: false }
    links: [], // pares [idA, idB] con idA < idB
    clickMode: "minority", // 'minority' | 'majority' | 'inspect'
    removalMode: "majority", // 'majority' | 'both'
    cursor: 0, // índice del recorrido paso a paso
    step: {
      stage: 0, // 0: listo, 1: xi elegido, 2: vecino xj hallado, 3: condiciones, 4: veredicto
      xi: null,
      xj: null,
      distXiXj: null,
      nnOfXj: null,
      isOpposite: null,
      isReciprocal: null,
      isLink: null
    }
  };

  function makePoint(x, y, cls) {
    return { id: nextId++, x, y, cls, removed: false };
  }

  // -----------------------------
  // Escenarios predefinidos
  // -----------------------------
  function createScenario(name) {
    if (name === "empty") {
      return { majority: [], minority: [] };
    }

    if (name === "noise") {
      // Puntos minoritarios aislados dentro del territorio mayoritario
      return {
        majority: [
          { x: 5.2, y: 6.6 }, { x: 5.8, y: 7.4 }, { x: 6.3, y: 6.1 }, { x: 6.8, y: 7.8 },
          { x: 7.2, y: 6.7 }, { x: 7.6, y: 5.6 }, { x: 8.0, y: 7.2 }, { x: 8.4, y: 6.2 },
          { x: 6.0, y: 5.2 }, { x: 6.6, y: 4.6 }, { x: 7.3, y: 4.3 }, { x: 8.1, y: 4.8 },
          { x: 5.4, y: 4.4 }, { x: 8.8, y: 5.4 }, { x: 7.0, y: 8.6 }, { x: 5.9, y: 8.3 },
          { x: 8.7, y: 7.9 }, { x: 4.8, y: 5.7 }, { x: 4.6, y: 7.1 }, { x: 9.1, y: 6.8 }
        ],
        minority: [
          { x: 1.6, y: 2.3 }, { x: 2.2, y: 3.2 }, { x: 2.8, y: 1.9 },
          { x: 3.3, y: 2.9 }, { x: 1.9, y: 4.0 },
          // Ruido: minoritarios perdidos dentro de la zona mayoritaria
          { x: 6.5, y: 6.5 }, { x: 7.8, y: 6.4 }
        ]
      };
    }

    if (name === "clean") {
      // Clases bien separadas: no debería aparecer ningún Tomek link
      return {
        majority: [
          { x: 6.8, y: 7.2 }, { x: 7.4, y: 8.1 }, { x: 7.9, y: 6.6 }, { x: 8.3, y: 7.8 },
          { x: 8.7, y: 6.9 }, { x: 7.1, y: 6.2 }, { x: 8.0, y: 8.6 }, { x: 9.0, y: 7.7 },
          { x: 6.5, y: 8.4 }, { x: 8.9, y: 6.0 }, { x: 7.6, y: 7.4 }, { x: 9.2, y: 8.4 }
        ],
        minority: [
          { x: 1.6, y: 2.2 }, { x: 2.3, y: 3.0 }, { x: 2.8, y: 1.7 },
          { x: 3.2, y: 2.6 }, { x: 1.9, y: 3.6 }, { x: 2.6, y: 2.3 }
        ]
      };
    }

    // Escenario por defecto: frontera con solapamiento
    return {
      majority: [
        { x: 5.6, y: 7.5 }, { x: 6.2, y: 8.3 }, { x: 6.7, y: 6.9 }, { x: 7.2, y: 8.0 },
        { x: 7.7, y: 6.6 }, { x: 8.2, y: 7.6 }, { x: 8.6, y: 6.1 }, { x: 8.9, y: 8.2 },
        { x: 6.0, y: 6.0 }, { x: 7.0, y: 5.6 }, { x: 8.0, y: 5.2 }, { x: 9.0, y: 5.5 },
        { x: 5.1, y: 8.5 }, { x: 6.9, y: 9.0 }, { x: 8.4, y: 8.9 },
        // Mayoritarios que invaden la zona de solapamiento
        { x: 4.3, y: 4.5 }, { x: 5.5, y: 3.4 }, { x: 3.6, y: 2.6 }
      ],
      minority: [
        { x: 1.8, y: 2.4 }, { x: 2.5, y: 3.4 }, { x: 3.0, y: 1.9 },
        { x: 3.3, y: 3.2 }, { x: 2.1, y: 4.2 },
        // Minoritarios en la zona de solapamiento
        { x: 4.6, y: 4.0 }, { x: 5.9, y: 3.8 }, { x: 4.1, y: 2.3 }
      ]
    };
  }

  function loadScenario(name) {
    const data = createScenario(name);
    nextId = 1;
    state.points = [
      ...data.majority.map((p) => makePoint(p.x, p.y, 0)),
      ...data.minority.map((p) => makePoint(p.x, p.y, 1))
    ];
    state.links = [];
    state.cursor = 0;
    resetStepState();
    updateInspector(
      "Listo",
      "Escenario cargado. Pulsa <strong>Siguiente paso</strong> para analizar punto por punto, o haz clic en un punto en modo <strong>Inspeccionar</strong>.",
      "Esperando selección de <code>x_i</code>..."
    );
    updateMetrics();
    render();
  }

  // -----------------------------
  // Utilidades matemáticas
  // -----------------------------
  function distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function fmt(num) {
    return num.toFixed(2);
  }

  function fmtVec(p) {
    return `(${fmt(p.x)}, ${fmt(p.y)})`;
  }

  function activePoints() {
    return state.points.filter((p) => !p.removed);
  }

  function clsName(cls) {
    return cls === 0 ? "mayoritaria (0)" : "minoritaria (1)";
  }

  function nearestNeighbor(p, pts) {
    let best = null;
    let bestDist = Infinity;
    for (const q of pts) {
      if (q.id === p.id) continue;
      const d = distance(p, q);
      if (d < bestDist) {
        bestDist = d;
        best = q;
      }
    }
    return best ? { point: best, dist: bestDist } : null;
  }

  function linkKey(a, b) {
    return a.id < b.id ? `${a.id}-${b.id}` : `${b.id}-${a.id}`;
  }

  function hasLink(a, b) {
    const key = linkKey(a, b);
    return state.links.some((l) => linkKey(l[0], l[1]) === key);
  }

  function computeAllLinks() {
    const pts = activePoints();
    const found = [];
    const seen = new Set();
    for (const p of pts) {
      const nn = nearestNeighbor(p, pts);
      if (!nn) continue;
      const q = nn.point;
      if (q.cls === p.cls) continue; // misma clase: no puede ser link
      const nnBack = nearestNeighbor(q, pts);
      if (!nnBack || nnBack.point.id !== p.id) continue; // sin reciprocidad
      const key = linkKey(p, q);
      if (seen.has(key)) continue;
      seen.add(key);
      found.push([p, q]);
    }
    return found;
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

    // Ejes
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(b.left, b.top);
    ctx.lineTo(b.left, b.top + b.height);
    ctx.lineTo(b.left + b.width, b.top + b.height);
    ctx.stroke();

    // Etiquetas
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

  function drawPoint(p, opts = {}) {
    const c = worldToCanvas(p);
    const r = opts.radius || 7;
    ctx.save();

    if (p.removed) {
      // Punto eliminado: fantasma gris con una X
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
      ctx.fillStyle = "#e2e8f0";
      ctx.fill();
      ctx.strokeStyle = "#94a3b8";
      ctx.setLineDash([3, 2]);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = "#64748b";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(c.x - 4, c.y - 4);
      ctx.lineTo(c.x + 4, c.y + 4);
      ctx.moveTo(c.x + 4, c.y - 4);
      ctx.lineTo(c.x - 4, c.y + 4);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (opts.halo) {
      ctx.beginPath();
      ctx.arc(c.x, c.y, r + 6, 0, Math.PI * 2);
      ctx.fillStyle = opts.halo;
      ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
    ctx.fillStyle = p.cls === 0 ? "#3b82f6" : "#f97316";
    ctx.fill();
    ctx.strokeStyle = p.cls === 0 ? "#1d4ed8" : "#c2410c";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  function drawLine(a, b, style) {
    const ca = worldToCanvas(a);
    const cb = worldToCanvas(b);
    ctx.save();
    ctx.strokeStyle = style.color;
    ctx.lineWidth = style.width || 2;
    if (style.dash) ctx.setLineDash(style.dash);
    ctx.beginPath();
    ctx.moveTo(ca.x, ca.y);
    ctx.lineTo(cb.x, cb.y);
    ctx.stroke();
    ctx.restore();
  }

  function drawLinkRing(p) {
    const c = worldToCanvas(p);
    ctx.save();
    ctx.beginPath();
    ctx.arc(c.x, c.y, 11, 0, Math.PI * 2);
    ctx.strokeStyle = "#e11d48";
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.restore();
  }

  function drawSearchRadius(center, radius) {
    const c = worldToCanvas(center);
    const edge = worldToCanvas({ x: center.x + radius, y: center.y });
    const rPx = Math.abs(edge.x - c.x);
    ctx.save();
    ctx.beginPath();
    ctx.arc(c.x, c.y, rPx, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(139, 92, 246, 0.55)";
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawGrid();

    // Links detectados
    for (const [a, b] of state.links) {
      if (a.removed || b.removed) continue;
      drawLine(a, b, { color: "#e11d48", width: 3 });
    }

    // Puntos eliminados primero (debajo)
    for (const p of state.points) {
      if (p.removed) drawPoint(p);
    }

    // Puntos activos
    for (const p of state.points) {
      if (!p.removed) drawPoint(p);
    }

    // Anillos rojos sobre los extremos de cada link (para que resalten)
    for (const [a, b] of state.links) {
      if (a.removed || b.removed) continue;
      drawLinkRing(a);
      drawLinkRing(b);
    }

    // Resaltado del análisis paso a paso
    const s = state.step;
    if (s.xi && !s.xi.removed) {
      if (s.stage >= 2 && s.xj) {
        drawSearchRadius(s.xi, s.distXiXj);
        drawLine(s.xi, s.xj, {
          color: s.stage >= 4 && s.isLink ? "#e11d48" : "#8b5cf6",
          width: s.stage >= 4 && s.isLink ? 3.5 : 2,
          dash: s.stage >= 4 && s.isLink ? null : [6, 4]
        });
        drawPoint(s.xj, { halo: "rgba(14, 165, 233, 0.25)", radius: 8 });
      }
      drawPoint(s.xi, { halo: "rgba(139, 92, 246, 0.3)", radius: 8 });
    }
  }

  // -----------------------------
  // Inspector y métricas
  // -----------------------------
  function updateInspector(stageText, descriptionHtml, mathHtml) {
    stepStageBadge.textContent = stageText;
    stepDescription.innerHTML = descriptionHtml;
    mathLiveBox.innerHTML = mathHtml;
  }

  function updateMetrics() {
    const pts = activePoints();
    const maj = pts.filter((p) => p.cls === 0).length;
    const min = pts.filter((p) => p.cls === 1).length;
    const removed = state.points.filter((p) => p.removed).length;
    const liveLinks = state.links.filter(([a, b]) => !a.removed && !b.removed).length;

    countMajorityEl.textContent = String(maj);
    countMinorityEl.textContent = String(min);
    countLinksEl.textContent = String(liveLinks);
    countRemovedEl.textContent = String(removed);

    const total = maj + min;
    if (total === 0) {
      ratioDisplayEl.textContent = "—";
      barMajorityEl.style.width = "50%";
      barMinorityEl.style.width = "50%";
      return;
    }
    const ratio = maj > 0 ? (min / maj).toFixed(2) : "∞";
    ratioDisplayEl.textContent = maj > 0 ? `${ratio} : 1` : "solo minoritaria";
    barMajorityEl.style.width = `${(maj / total) * 100}%`;
    barMinorityEl.style.width = `${(min / total) * 100}%`;
  }

  function resetStepState() {
    state.step = {
      stage: 0,
      xi: null,
      xj: null,
      distXiXj: null,
      nnOfXj: null,
      isOpposite: null,
      isReciprocal: null,
      isLink: null
    };
  }

  function invalidateAnalysis() {
    // Al modificar los datos, los links calculados dejan de ser válidos
    state.links = [];
    state.cursor = 0;
    resetStepState();
  }

  // -----------------------------
  // Máquina de pasos (1 → 4)
  // -----------------------------
  function runSingleStep(forcedXi = null) {
    const pts = activePoints();
    if (pts.length < 2) {
      updateInspector(
        "Faltan datos",
        "Necesitas al menos <strong>2 puntos activos</strong>. Agrega puntos haciendo clic en el lienzo.",
        "Puntos activos insuficientes."
      );
      return;
    }

    const s = state.step;

    // Paso 1: elegir x_i
    if (s.stage === 0 || s.stage >= 4 || forcedXi) {
      resetStepState();
      let xi;
      if (forcedXi) {
        xi = forcedXi;
      } else {
        if (state.cursor >= pts.length) state.cursor = 0;
        xi = pts[state.cursor];
        state.cursor++;
      }
      state.step.xi = xi;
      state.step.stage = 1;
      updateInspector(
        "Paso 1 · Elegir x_i",
        `Se toma la muestra <strong>x<sub>i</sub></strong> de clase <strong>${clsName(xi.cls)}</strong>. Ahora buscaremos su vecino más cercano en <em>todo</em> el dataset.`,
        `x_i = ${fmtVec(xi)}   clase(x_i) = ${xi.cls}`
      );
      render();
      return;
    }

    // Paso 2: hallar vecino más cercano x_j
    if (s.stage === 1) {
      const nn = nearestNeighbor(s.xi, pts);
      s.xj = nn.point;
      s.distXiXj = nn.dist;
      s.stage = 2;

      // Mostrar las 3 distancias más cercanas para contexto
      const dists = pts
        .filter((q) => q.id !== s.xi.id)
        .map((q) => ({ q, d: distance(s.xi, q) }))
        .sort((a, b) => a.d - b.d)
        .slice(0, 3);
      const distLines = dists
        .map((e, i) => `  ${i + 1}. d(x_i, ${fmtVec(e.q)}) = ${fmt(e.d)}  [clase ${e.q.cls}]${i === 0 ? "  ← x_j" : ""}`)
        .join("<br>");

      updateInspector(
        "Paso 2 · Vecino más cercano",
        `El vecino más cercano de x<sub>i</sub> es <strong>x<sub>j</sub></strong>, de clase <strong>${clsName(s.xj.cls)}</strong>, a distancia euclidiana <strong>${fmt(s.distXiXj)}</strong>.`,
        `Distancias más cercanas desde x_i:<br>${distLines}`
      );
      render();
      return;
    }

    // Paso 3: verificar condiciones
    if (s.stage === 2) {
      s.isOpposite = s.xi.cls !== s.xj.cls;
      const nnBack = nearestNeighbor(s.xj, pts);
      s.nnOfXj = nnBack.point;
      s.isReciprocal = nnBack.point.id === s.xi.id;
      s.stage = 3;

      const condA = s.isOpposite ? "✔ clases opuestas" : "✘ misma clase";
      const condB = s.isReciprocal
        ? "✔ NN(x_j) = x_i (reciprocidad)"
        : `✘ NN(x_j) = ${fmtVec(s.nnOfXj)} ≠ x_i`;

      updateInspector(
        "Paso 3 · Condiciones",
        `Se comprueban las dos condiciones del Tomek link: que las clases sean <strong>opuestas</strong> y que la cercanía sea <strong>recíproca</strong>.`,
        `Condición 1: clase(x_i)=${s.xi.cls}, clase(x_j)=${s.xj.cls} → ${condA}<br>Condición 2: ${condB}`
      );
      render();
      return;
    }

    // Paso 4: veredicto
    if (s.stage === 3) {
      s.isLink = s.isOpposite && s.isReciprocal;
      s.stage = 4;

      if (s.isLink) {
        if (!hasLink(s.xi, s.xj)) {
          state.links.push([s.xi, s.xj]);
        }
        updateInspector(
          "Paso 4 · ¡Tomek link!",
          `El par <strong>(x<sub>i</sub>, x<sub>j</sub>)</strong> cumple ambas condiciones: es un <strong>Tomek link</strong> (línea roja). Puedes eliminarlo con el botón <strong>Eliminar según estrategia</strong>, o seguir analizando más puntos.`,
          `TOMEK LINK: ${fmtVec(s.xi)} ↔ ${fmtVec(s.xj)}   d = ${fmt(s.distXiXj)}<br>Links detectados hasta ahora: ${state.links.length}`
        );
      } else {
        const reason = !s.isOpposite
          ? "sus clases son iguales (un vecino de la misma clase es señal de una región 'segura')."
          : "no hay reciprocidad: x_j tiene otro punto aún más cercano que x_i.";
        updateInspector(
          "Paso 4 · No es link",
          `El par <strong>no</strong> forma un Tomek link porque ${reason} Pulsa <strong>Siguiente paso</strong> para analizar el siguiente punto.`,
          `Resultado: (x_i, x_j) NO es Tomek link.<br>opuestas=${s.isOpposite ? "sí" : "no"}, recíproco=${s.isReciprocal ? "sí" : "no"}`
        );
      }
      updateMetrics();
      render();
    }
  }

  // -----------------------------
  // Acciones globales
  // -----------------------------
  function detectAllLinks() {
    const pts = activePoints();
    if (pts.length < 2) {
      updateInspector("Faltan datos", "Agrega al menos 2 puntos para buscar Tomek links.", "Puntos insuficientes.");
      return;
    }
    resetStepState();
    state.links = computeAllLinks();
    state.cursor = 0;

    if (state.links.length === 0) {
      updateInspector(
        "Sin links",
        "No se encontró ningún Tomek link: ningún par de clases opuestas es mutuamente su vecino más cercano. La frontera está limpia.",
        "Links encontrados: 0"
      );
    } else {
      const list = state.links
        .map(([a, b], i) => `  ${i + 1}. ${fmtVec(a)} [${a.cls}] ↔ ${fmtVec(b)} [${b.cls}]  d=${fmt(distance(a, b))}`)
        .join("<br>");
      updateInspector(
        `${state.links.length} link(s)`,
        `Se detectaron <strong>${state.links.length}</strong> Tomek links (líneas rojas). Elige la estrategia y pulsa <strong>Eliminar según estrategia</strong>.`,
        `Tomek links encontrados:<br>${list}`
      );
    }
    updateMetrics();
    render();
  }

  function removeByStrategy() {
    const liveLinks = state.links.filter(([a, b]) => !a.removed && !b.removed);
    if (liveLinks.length === 0) {
      updateInspector(
        "Nada que eliminar",
        "Primero detecta los Tomek links con <strong>Detectar todos los links</strong> o con el análisis paso a paso.",
        "Links activos: 0"
      );
      return;
    }

    let removedCount = 0;
    for (const [a, b] of liveLinks) {
      if (state.removalMode === "both") {
        if (!a.removed) { a.removed = true; removedCount++; }
        if (!b.removed) { b.removed = true; removedCount++; }
      } else {
        // Solo el punto de la clase mayoritaria (0)
        const majPoint = a.cls === 0 ? a : b.cls === 0 ? b : null;
        if (majPoint && !majPoint.removed) {
          majPoint.removed = true;
          removedCount++;
        }
      }
    }

    state.links = [];
    state.cursor = 0;
    resetStepState();

    const modeText =
      state.removalMode === "both"
        ? "ambos puntos de cada par (limpieza)"
        : "solo el punto mayoritario de cada par (submuestreo)";
    updateInspector(
      "Eliminación",
      `Se eliminaron <strong>${removedCount}</strong> punto(s): ${modeText}. Los puntos eliminados quedan marcados con una ✕ gris. Vuelve a <strong>detectar links</strong>: a veces al limpiar aparecen nuevos pares frontera.`,
      `Puntos eliminados en esta pasada: ${removedCount}<br>Consejo: repite detectar → eliminar hasta que no queden links.`
    );
    updateMetrics();
    render();
  }

  function restoreRemoved() {
    let restored = 0;
    for (const p of state.points) {
      if (p.removed) {
        p.removed = false;
        restored++;
      }
    }
    invalidateAnalysis();
    updateInspector(
      "Restaurado",
      `Se restauraron <strong>${restored}</strong> punto(s) eliminados. El dataset vuelve a su estado previo a la limpieza.`,
      `Puntos restaurados: ${restored}`
    );
    updateMetrics();
    render();
  }

  // -----------------------------
  // Interacción con el lienzo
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

    if (state.clickMode === "inspect") {
      // Buscar el punto activo más cercano al clic (de cualquier clase)
      let closest = null;
      let bestDist = Infinity;
      for (const p of activePoints()) {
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
          "Haz clic directamente sobre un punto para seleccionarlo como <strong>x<sub>i</sub></strong> y analizar si forma parte de un Tomek link.",
          "Ningún punto cerca del cursor."
        );
      }
      return;
    }

    const cls = state.clickMode === "minority" ? 1 : 0;
    state.points.push(makePoint(worldPt.x, worldPt.y, cls));
    invalidateAnalysis();
    updateMetrics();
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

  removalModeSelect.addEventListener("change", () => {
    state.removalMode = removalModeSelect.value;
    removalHint.textContent =
      state.removalMode === "both"
        ? "Modo limpieza: se eliminan los dos puntos del par (útil tras SMOTE)."
        : "Modo clásico: se elimina únicamente el punto mayoritario de cada link.";
  });

  btnPaso.addEventListener("click", () => runSingleStep());
  btnDetectarTodos.addEventListener("click", detectAllLinks);
  btnEliminar.addEventListener("click", removeByStrategy);
  btnRestaurarEliminados.addEventListener("click", restoreRemoved);
  btnReiniciarDataset.addEventListener("click", () => loadScenario(datasetSelect.value));

  window.addEventListener("resize", render);

  // -----------------------------
  // Mini Quiz interactivo
  // -----------------------------
  const QUIZ_QUESTIONS = [
    {
      question: "1. ¿Qué condiciones debe cumplir un par de puntos para ser un Tomek link?",
      options: [
        "Ser de clases opuestas y mutuamente los vecinos más cercanos entre sí.",
        "Ser de la misma clase y estar a menos de 1 unidad de distancia.",
        "Que ambos pertenezcan a la clase minoritaria y estén en la frontera."
      ],
      correctIndex: 0,
      explanation: "Correcto: clases opuestas + reciprocidad (ninguno tiene otro punto más cercano que el otro)."
    },
    {
      question: "2. En el modo clásico de submuestreo con Tomek Links, ¿qué se elimina?",
      options: [
        "Ambos puntos de cada par detectado.",
        "Solo el punto de la clase mayoritaria de cada par.",
        "Todos los puntos minoritarios cercanos a la frontera."
      ],
      correctIndex: 1,
      explanation: "Exacto: para submuestrear se quita el punto mayoritario; eliminar ambos es el modo 'limpieza' de datos."
    },
    {
      question: "3. ¿Por qué Tomek Links casi nunca equilibra las clases por sí solo?",
      options: [
        "Porque genera puntos sintéticos en lugar de eliminarlos.",
        "Porque solo elimina los pocos pares conflictivos de la frontera, no la masa de la clase mayoritaria.",
        "Porque siempre elimina la misma cantidad de puntos de cada clase."
      ],
      correctIndex: 1,
      explanation: "Muy bien: es un método de limpieza quirúrgica de frontera; para balancear fuerte se combina con SMOTE (SMOTETomek)."
    },
    {
      question: "4. ¿En qué orden se suele aplicar la combinación con SMOTE?",
      options: [
        "Primero Tomek Links para limpiar y luego SMOTE sobre los datos limpios... siempre en ese orden.",
        "Primero SMOTE para generar sintéticos y después Tomek Links para limpiar los puentes ruidosos de la frontera.",
        "Se aplican a la vez sobre el conjunto de prueba."
      ],
      correctIndex: 1,
      explanation: "Correcto: SMOTE puede crear sintéticos que invaden la zona contraria; Tomek Links los limpia después (imblearn.SMOTETomek)."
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
