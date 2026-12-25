/* Khata — Crop Price Calculator (Pakistan)
 * Vanilla JS, no build step required.
 */
(function () {
  "use strict";

  // --- Constants -----------------------------------------------------------
  const KG_PER = { kg: 1, maund: 40, ton: 1000 };
  const STORAGE_KEY = "khata.items.v1";

  // --- Helpers -------------------------------------------------------------
  const $ = (sel) => document.querySelector(sel);
  const cropById = (id) => (window.CROPS || []).find((c) => c.id === id);

  function toKg(weight, unit) {
    return (Number(weight) || 0) * (KG_PER[unit] || 1);
  }
  // rate is given per `unit`; convert to per-kg
  function toRatePerKg(rate, unit) {
    const f = KG_PER[unit] || 1;
    return f === 0 ? 0 : (Number(rate) || 0) / f;
  }

  // Pakistani / Indian style grouping: 1,23,456
  function formatPKR(amount) {
    const rounded = Math.round(Number(amount) || 0);
    const neg = rounded < 0;
    const s = Math.abs(rounded).toString();
    const last3 = s.slice(-3);
    const rest = s.slice(0, -3);
    const grouped = rest
      ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + last3
      : last3;
    return (neg ? "-Rs " : "Rs ") + grouped;
  }

  function formatWeight(kg) {
    return (Math.round(kg * 100) / 100).toLocaleString("en-IN");
  }

  // --- State ---------------------------------------------------------------
  let khataItems = loadKhata();

  function loadKhata() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }
  function saveKhata() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(khataItems));
    } catch (e) {
      /* ignore quota errors */
    }
  }

  // --- DOM refs ------------------------------------------------------------
  const els = {
    crop: $("#crop"),
    weight: $("#weight"),
    weightUnit: $("#weight-unit"),
    rate: $("#rate"),
    rateUnit: $("#rate-unit"),
    rateHint: $("#rate-hint"),
    total: $("#total"),
    breakdown: $("#breakdown"),
    addToKhata: $("#add-to-khata"),
    khataList: $("#khata-list"),
    khataEmpty: $("#khata-empty"),
    grandTotal: $("#grand-total"),
    grandTotalAmount: $("#grand-total-amount"),
    khataCount: $("#khata-count"),
    clearKhata: $("#clear-khata"),
    rateGuide: $("#rate-guide"),
  };

  // --- Calculator ----------------------------------------------------------
  function populateCrops() {
    els.crop.innerHTML = (window.CROPS || [])
      .map(
        (c) =>
          `<option value="${c.id}">${c.icon} ${c.name} · ${c.urdu}</option>`
      )
      .join("");
  }

  function currentCrop() {
    return cropById(els.crop.value);
  }

  function syncRateDefault() {
    const crop = currentCrop();
    if (!crop) return;
    // Only auto-fill the rate when the user hasn't typed a custom value,
    // or when switching crops. We track last auto-filled crop.
    if (els.rate.dataset.lockedCrop !== crop.id) {
      els.rate.value = crop.ratePerMaund;
      els.rateUnit.value = "maund";
      els.rate.dataset.lockedCrop = crop.id;
    }
    els.rateHint.textContent = `Suggested market rate: ${crop.icon} ${crop.name} ≈ Rs ${crop.ratePerMaund.toLocaleString("en-IN")} per Maund (من). Edit as needed.`;
  }

  function recalc() {
    const crop = currentCrop();
    const weight = parseFloat(els.weight.value);
    const rate = parseFloat(els.rate.value);
    const wUnit = els.weightUnit.value;
    const rUnit = els.rateUnit.value;

    if (!crop) {
      els.total.textContent = "Rs 0";
      els.breakdown.innerHTML = "";
      return;
    }

    const kg = toKg(weight, wUnit);
    const ratePerKg = toRatePerKg(rate, rUnit);
    const total = kg * ratePerKg;

    els.total.textContent = formatPKR(total);

    const parts = [];
    parts.push(`${formatWeight(kg)} kg`);
    if (rUnit === "maund") {
      parts.push(`@ Rs ${rate.toLocaleString("en-IN")} / Maund`);
    } else {
      parts.push(`@ Rs ${rate.toLocaleString("en-IN")} / kg`);
    }
    parts.push(`(Rs ${Math.round(ratePerKg).toLocaleString("en-IN")} / kg)`);
    els.breakdown.innerHTML = parts
      .map((p) => `<span class="chip">${p}</span>`)
      .join("");
  }

  // --- Khata (ledger) ------------------------------------------------------
  function addToKhata() {
    const crop = currentCrop();
    const weight = parseFloat(els.weight.value);
    const rate = parseFloat(els.rate.value);
    if (!crop || !(weight > 0) || !(rate >= 0)) {
      alert("Please enter a valid crop, weight and rate first.");
      return;
    }
    const wUnit = els.weightUnit.value;
    const rUnit = els.rateUnit.value;
    const kg = toKg(weight, wUnit);
    const ratePerKg = toRatePerKg(rate, rUnit);
    const total = kg * ratePerKg;

    khataItems.push({
      id: Date.now() + "-" + Math.random().toString(36).slice(2, 7),
      cropId: crop.id,
      name: crop.name,
      urdu: crop.urdu,
      icon: crop.icon,
      weight,
      wUnit,
      rate,
      rUnit,
      total: Math.round(total),
    });
    saveKhata();
    renderKhata();
    switchView("khata");
  }

  function removeItem(id) {
    khataItems = khataItems.filter((it) => it.id !== id);
    saveKhata();
    renderKhata();
  }

  function clearKhata() {
    if (!khataItems.length) return;
    if (!confirm("Clear all items from the Khata?")) return;
    khataItems = [];
    saveKhata();
    renderKhata();
  }

  function renderKhata() {
    els.khataCount.textContent = khataItems.length;
    const has = khataItems.length > 0;
    els.khataEmpty.hidden = has;
    els.grandTotal.hidden = !has;
    els.khataList.innerHTML = "";

    if (!has) return;

    let grand = 0;
    khataItems.forEach((it) => {
      grand += it.total;
      const wLabel =
        it.wUnit === "maund"
          ? `${it.weight} Maund`
          : it.wUnit === "ton"
          ? `${it.weight} Ton`
          : `${it.weight} kg`;
      const rLabel =
        it.rUnit === "maund"
          ? `Rs ${it.rate.toLocaleString("en-IN")}/Maund`
          : `Rs ${it.rate.toLocaleString("en-IN")}/kg`;
      const li = document.createElement("li");
      li.className = "khata-item";
      li.innerHTML = `
        <span class="kh-icon">${it.icon}</span>
        <div class="kh-main">
          <div class="kh-name">${it.name} <span class="urdu">${it.urdu}</span></div>
          <div class="kh-sub">${wLabel} · ${rLabel}</div>
        </div>
        <div class="kh-amount">${formatPKR(it.total)}</div>
        <button class="kh-remove" title="Remove" aria-label="Remove">✕</button>
      `;
      li.querySelector(".kh-remove").addEventListener("click", () =>
        removeItem(it.id)
      );
      els.khataList.appendChild(li);
    });

    els.grandTotalAmount.textContent = formatPKR(grand);
  }

  function renderRateGuide() {
    els.rateGuide.innerHTML = (window.CROPS || [])
      .map(
        (c) =>
          `<div class="guide-row"><span>${c.icon} ${c.name} <span class="urdu">${c.urdu}</span></span><span>Rs ${c.ratePerMaund.toLocaleString(
            "en-IN"
          )} / Maund</span></div>`
      )
      .join("");
  }

  // --- Tabs ----------------------------------------------------------------
  function switchView(view) {
    document
      .querySelectorAll(".tab")
      .forEach((t) => {
        const active = t.dataset.view === view;
        t.classList.toggle("active", active);
        t.setAttribute("aria-selected", active ? "true" : "false");
      });
    $("#view-calc").hidden = view !== "calc";
    $("#view-calc").classList.toggle("active", view === "calc");
    $("#view-khata").hidden = view !== "khata";
    $("#view-khata").classList.toggle("active", view === "khata");
  }

  // --- Wire up -------------------------------------------------------------
  function init() {
    populateCrops();
    renderRateGuide();
    syncRateDefault();
    recalc();
    renderKhata();

    els.crop.addEventListener("change", () => {
      els.rate.dataset.lockedCrop = ""; // allow default refresh on crop change
      syncRateDefault();
      recalc();
    });
    [els.weight, els.rate].forEach((el) =>
      el.addEventListener("input", () => {
        // if user edits rate manually, mark it as no longer auto-locked
        if (el === els.rate) els.rate.dataset.lockedCrop = "custom";
        recalc();
      })
    );
    [els.weightUnit, els.rateUnit].forEach((el) =>
      el.addEventListener("change", recalc)
    );

    els.addToKhata.addEventListener("click", addToKhata);
    els.clearKhata.addEventListener("click", clearKhata);
    document
      .querySelectorAll(".tab")
      .forEach((t) => t.addEventListener("click", () => switchView(t.dataset.view)));
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
