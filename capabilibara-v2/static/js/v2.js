// Capabilibara v2 interactions: counterfactual tabs, data-value slider,
// control loop, evidence ladder, matched-cost lab.

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Counterfactual tabs ---------- */
(function cfTabs() {
  const root = document.querySelector("[data-cf]");
  if (!root) return;
  const tabs = root.querySelectorAll("[data-cf-tab]");
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      tabs.forEach((t) => t.setAttribute("aria-selected", String(t === tab)));
      root.querySelectorAll("[data-cf-panel]").forEach((p) => {
        p.hidden = p.dataset.cfPanel !== tab.dataset.cfTab;
      });
    });
  });
})();

/* ---------- Conditional data value slider ---------- */
(function dataValue() {
  const range = document.getElementById("dv-range");
  if (!range) return;
  const pathA = document.querySelector(".dv-a");
  const pathB = document.querySelector(".dv-b");
  const line = document.getElementById("dv-now");
  const dotA = document.getElementById("dv-dot-a");
  const dotB = document.getElementById("dv-dot-b");
  const out = document.getElementById("dv-readout");
  const X0 = 40, X1 = 340;

  function yAt(path, x) {
    const len = path.getTotalLength();
    let lo = 0, hi = len;
    for (let i = 0; i < 30; i++) {
      const mid = (lo + hi) / 2;
      if (path.getPointAtLength(mid).x < x) lo = mid; else hi = mid;
    }
    return path.getPointAtLength(lo).y;
  }
  function update() {
    const t = Number(range.value) / 100;
    const x = X0 + t * (X1 - X0);
    const ya = yAt(pathA, x), yb = yAt(pathB, x);
    line.setAttribute("x1", x); line.setAttribute("x2", x);
    dotA.setAttribute("cx", x); dotA.setAttribute("cy", ya);
    dotB.setAttribute("cx", x); dotB.setAttribute("cy", yb);
    let msg;
    if (ya < yb - 12) msg = "Early: the text that forms the skill is worth more. Upweighting past winners still looks right.";
    else if (yb < ya - 12) msg = "Later: past winners are redundant and the other text has become useful. A rule of “upweight the most influential past examples” now picks the wrong data.";
    else msg = "Crossover: the two kinds of text are worth about the same here. Which to show next depends on the checkpoint, mixture, and remaining budget.";
    out.textContent = msg;
  }
  range.addEventListener("input", update);
  update();
})();

/* ---------- Control loop ---------- */
(function controlLoop() {
  const root = document.querySelector("[data-loop]");
  if (!root) return;
  const steps = [
    { t: "Observe learning", b: "Track capability and safety metrics across checkpoints, and match the unit of attribution to the unit of intervention you could actually make." },
    { t: "Attribute and interpret sources", b: "Score training data against the target behavior, then read what the attributed sources share. Broad buckets can conceal opposing effects, and summed document scores do not equal a group effect." },
    { t: "Assess evidence for this decision", b: "A readable label only proposes a hypothesis: discourse structure, source identity, and lexical overlap can drive the same score. Check the claim against the evidence ladder (§4) before acting on it." },
    { t: "Revise the hypothesis or narrow the claim", b: "When explanations remain entangled at the evidentiary check, take the dashed path: refine the explanation, add separating controls, or claim less, then attribute again." },
    { t: "Test a data policy change", b: "Run a bounded trial proportionate to the decision's cost and uncertainty, such as an end-of-training ablation, before committing a larger run to an uncertain attribution." },
    { t: "Measure target and side effects", b: "Every data change evaluates its target capability, adjacent capabilities, safety, and general language modeling as a joint outcome vector. A gain on one metric cannot offset an unacceptable regression on another." },
    { t: "Update policy and criteria", b: "Findings may suggest a revised criterion or selector: expensive judgments are distilled into cheap raters and tested on new data at matched cost, then carried into the next run." },
  ];
  // Token path: center of each node in loop order (with the revise detour shown on demand)
  const centers = [[99, 70], [295, 70], [491, 70], [675, 70], [491, 224], [295, 224], [99, 224]];
  const order = [0, 1, 2, 3, 2, 4, 5, 6, 0];
  const nodes = root.querySelectorAll(".l-node");
  const kicker = document.getElementById("loop-kicker");
  const title = document.getElementById("loop-title-h");
  const body = document.getElementById("loop-body");
  const token = document.getElementById("l-token");
  const play = root.querySelector("[data-loop-play]");
  let timer = null;

  function select(i) {
    nodes.forEach((n) => n.classList.toggle("is-active", Number(n.dataset.step) === i));
    kicker.textContent = i === 3 ? "Dashed path · revision" : `Step ${[1, 2, 3, null, 4, 5, 6][i]} of 6`;
    title.textContent = steps[i].t;
    body.textContent = steps[i].b;
    token.setAttribute("cx", centers[i][0]);
    token.setAttribute("cy", centers[i][1]);
  }
  nodes.forEach((n) => {
    const go = () => { stop(); select(Number(n.dataset.step)); };
    n.addEventListener("click", go);
    n.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
  });
  function stop() {
    if (timer) clearInterval(timer);
    timer = null;
    token.classList.remove("on");
    play.querySelector("span").textContent = "Play the loop";
  }
  play.addEventListener("click", () => {
    if (timer) { stop(); return; }
    let k = 0;
    token.classList.add("on");
    play.querySelector("span").textContent = "Pause";
    select(order[k]);
    timer = setInterval(() => {
      k += 1;
      if (k >= order.length) { stop(); select(0); return; }
      select(order[k]);
    }, reduceMotion ? 2600 : 1900);
  });
  token.style.transition = reduceMotion ? "none" : "cx 600ms ease, cy 600ms ease, opacity 200ms";
  select(0);
})();

/* ---------- Evidence ladder ---------- */
(function ladder() {
  const root = document.querySelector("[data-ladder]");
  if (!root) return;
  const rungs = root.querySelectorAll(".rung");
  function open(r) {
    rungs.forEach((x) => {
      const on = x === r;
      x.classList.toggle("is-open", on);
      x.querySelector(".rung-head").setAttribute("aria-expanded", String(on));
    });
  }
  rungs.forEach((r) => r.querySelector(".rung-head").addEventListener("click", () => {
    if (root.classList.contains("mode-coalson")) return;
    open(r.classList.contains("is-open") ? null : r);
  }));
  open(rungs[0]);
  root.querySelectorAll("[data-ladder-mode]").forEach((b) => {
    b.addEventListener("click", () => {
      const coalson = b.dataset.ladderMode === "coalson";
      root.classList.toggle("mode-coalson", coalson);
      root.querySelectorAll("[data-ladder-mode]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      if (!coalson) open(rungs[0]);
    });
  });
})();

/* ---------- Matched-cost lab ---------- */
(function costLab() {
  const root = document.querySelector("[data-cost]");
  if (!root) return;
  const inputs = {};
  root.querySelectorAll("[data-cost-in]").forEach((i) => { inputs[i.dataset.costIn] = i; });
  const outs = {};
  root.querySelectorAll("[data-out]").forEach((o) => { outs[o.dataset.out] = o; });
  const attr = document.getElementById("cb-attr");
  const base = document.getElementById("cb-base");
  const readout = document.getElementById("cost-readout");
  const TRAIN = 100;
  const H = 300; // px for the tallest stack

  function seg(cls, val, scale, label) {
    const d = document.createElement("div");
    d.className = "cb-seg " + cls;
    d.style.height = Math.max(0, val * scale) + "px";
    if (val * scale > 18) d.textContent = label;
    return d;
  }
  function update() {
    const v = {};
    Object.keys(inputs).forEach((k) => { v[k] = Number(inputs[k].value); outs[k].textContent = v[k] + "%"; });
    const disc = v.index + v.query + v.screen + v.distill;
    const total = TRAIN + disc;
    const sel = Math.min(v.sel, disc);
    const extra = Math.max(0, disc - sel);
    const scale = H / Math.max(total, TRAIN + v.sel);
    attr.replaceChildren(seg("train", TRAIN, scale, "train 100"), seg("disc", disc, scale, "discovery " + disc));
    base.replaceChildren(seg("train", TRAIN, scale, "train 100"), seg("sel", sel, scale, "sel " + sel), seg("extra", extra, scale, "+" + extra + " tokens"));
    const pct = Math.round((extra / TRAIN) * 100);
    readout.innerHTML = disc === 0
      ? "With no discovery cost, both arms train on the same budget."
      : `Total budget per arm: <strong>${total}%</strong> of a base run. The baseline gets <strong>${pct}% more training</strong> on the held-out pool, so the attribution-derived criterion must beat a better-fed baseline.`;
  }
  Object.values(inputs).forEach((i) => i.addEventListener("input", update));
  update();
})();
