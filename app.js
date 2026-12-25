/* Khata — Crop Price Calculator (Pakistan)
 * Vanilla JS, no build step required.
 * The English and Urdu sections share one saved Khata ledger.
 */
(function () {
  "use strict";

  // --- Constants -----------------------------------------------------------
  const KG_PER = { kg: 1, maund: 40, ton: 1000 };
  const STORAGE_KEY = "khata.items.v1";
  const LANGUAGE_KEY = "khata.language.v1";

  const sections = {
    en: document.querySelector("#english-section"),
    ur: document.querySelector("#urdu-section")
  };

  const TEXT = {
    en: {
      title: "Khata — Crop Price Calculator (Pakistan)",
      description: "Khata — a simple crop price calculator for popular crops in Pakistan. Calculate crop prices by weight in PKR.",
      language: "Language",
      invalid: "Please enter a valid crop, weight and rate first.",
      clearConfirm: "Clear all items from the Khata?",
      remove: "Remove"
    },
    ur: {
      title: "کھاتہ — فصل کی قیمت کا کیلکولیٹر (پاکستان)",
      description: "کھاتہ — پاکستان میں فصلوں کی قیمت کا آسان کیلکولیٹر۔ وزن کے مطابق فصل کی قیمت پاکستانی روپوں میں معلوم کریں۔",
      language: "زبان",
      invalid: "پہلے درست فصل، وزن اور ریٹ درج کریں۔",
      clearConfirm: "کیا آپ کھاتے سے تمام چیزیں صاف کرنا چاہتے ہیں؟",
      remove: "ہٹائیں"
    }
  };

  const state = { language: "en", view: "calc" };
  const refs = {};
  let khataItems = loadKhata();

  // --- Helpers -------------------------------------------------------------
  function byRole(lang, role) {
    return sections[lang].querySelector(`[data-role="${role}"]`);
  }

  function byAction(lang, action) {
    return sections[lang].querySelector(`[data-action="${action}"]`);
  }

  function cropById(id) {
    return (window.CROPS || []).find((crop) => crop.id === id);
  }

  function toKg(weight, unit) {
    return (Number(weight) || 0) * (KG_PER[unit] || 1);
  }

  // Convert a rate supplied per kg/maund/ton into a rate per kg.
  function toRatePerKg(rate, unit) {
    const factor = KG_PER[unit] || 1;
    return factor === 0 ? 0 : (Number(rate) || 0) / factor;
  }

  function formatNumber(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) return "0";
    return number.toLocaleString("en-IN", { maximumFractionDigits: 2 });
  }

  // Pakistani / Indian style grouping: 1,23,456.
  function groupInteger(value) {
    const s = Math.abs(value).toString();
    const last3 = s.slice(-3);
    const rest = s.slice(0, -3);
    return rest
      ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + last3
      : last3;
  }

  function formatPKR(amount, lang) {
    const rounded = Math.round(Number(amount) || 0);
    const sign = rounded < 0 ? "-" : "";
    const grouped = groupInteger(rounded);
    return lang === "ur" ? `${sign}${grouped} روپے` : `${sign}Rs ${grouped}`;
  }

  function unitName(unit, lang) {
    const names = {
      en: { kg: "kg", maund: "Maund", ton: "Ton" },
      ur: { kg: "کلوگرام", maund: "من", ton: "ٹن" }
    };
    return (names[lang] && names[lang][unit]) || names[lang].kg;
  }

  function formatRate(rate, unit, lang) {
    const amount = formatNumber(rate);
    return lang === "ur"
      ? `${amount} روپے / ${unitName(unit, lang)}`
      : `Rs ${amount} / ${unitName(unit, lang)}`;
  }

  function formatWeight(kg, lang) {
    return `${formatNumber(kg)} ${unitName("kg", lang)}`;
  }

  function localizedCropName(crop, lang, fallback) {
    if (crop) return lang === "ur" ? crop.urdu : crop.name;
    if (fallback) return lang === "ur" ? fallback.urdu : fallback.name;
    return "—";
  }

  // --- Saved state ---------------------------------------------------------
  function loadKhata() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveKhata() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(khataItems));
    } catch (e) {
      /* Ignore storage quota/privacy errors; the current session still works. */
    }
  }

  function savedLanguage() {
    try {
      return localStorage.getItem(LANGUAGE_KEY) === "ur" ? "ur" : "en";
    } catch (e) {
      return "en";
    }
  }

  // --- DOM references ------------------------------------------------------
  function cacheRefs() {
    Object.keys(sections).forEach((lang) => {
      refs[lang] = {
        crop: byRole(lang, "crop"),
        weight: byRole(lang, "weight"),
        weightUnit: byRole(lang, "weight-unit"),
        rate: byRole(lang, "rate"),
        rateUnit: byRole(lang, "rate-unit"),
        rateHint: byRole(lang, "rate-hint"),
        total: byRole(lang, "total"),
        breakdown: byRole(lang, "breakdown"),
        addToKhata: byAction(lang, "add-to-khata"),
        khataList: byRole(lang, "khata-list"),
        khataEmpty: byRole(lang, "khata-empty"),
        grandTotal: byRole(lang, "grand-total"),
        grandTotalAmount: byRole(lang, "grand-total-amount"),
        khataCount: byRole(lang, "khata-count"),
        clearKhata: byAction(lang, "clear-khata"),
        rateGuide: byRole(lang, "rate-guide"),
        cutResult: byRole(lang, "cut-result"),
        cutRate: byRole(lang, "cut-rate"),
        cutPer: byRole(lang, "cut-per"),
        cutTotal: byRole(lang, "cut-total"),
        netPrice: byRole(lang, "net-price"),
        cutBreakdown: byRole(lang, "cut-breakdown")
      };
    });
  }

  // --- Calculator ----------------------------------------------------------
  function currentCrop(lang) {
    return cropById(refs[lang].crop.value);
  }

  function populateCrops(lang) {
    refs[lang].crop.innerHTML = (window.CROPS || [])
      .map((crop) => {
        const name = lang === "ur" ? crop.urdu : crop.name;
        return `<option value="${crop.id}">${crop.icon} ${name}</option>`;
      })
      .join("");
  }

  function updateRateHint(lang) {
    const crop = currentCrop(lang);
    if (!crop) {
      refs[lang].rateHint.textContent = "";
      return;
    }

    if (lang === "ur") {
      refs[lang].rateHint.textContent = `تجویز کردہ مارکیٹ ریٹ: ${crop.icon} ${crop.urdu} ≈ ${formatNumber(crop.ratePerMaund)} روپے فی من (40 کلوگرام)۔ ضرورت کے مطابق تبدیل کریں۔`;
    } else {
      refs[lang].rateHint.textContent = `Suggested market rate: ${crop.icon} ${crop.name} ≈ Rs ${formatNumber(crop.ratePerMaund)} per Maund (40 kg). Edit as needed.`;
    }
  }

  function setDefaultRate(lang) {
    const crop = currentCrop(lang);
    if (!crop) return;
    refs[lang].rate.value = crop.ratePerMaund;
    refs[lang].rateUnit.value = "maund";
    refs[lang].rate.dataset.lockedCrop = crop.id;
    updateRateHint(lang);
  }

  function recalc(lang) {
    const ref = refs[lang];
    const crop = currentCrop(lang);
    if (!crop) {
      ref.total.textContent = formatPKR(0, lang);
      ref.breakdown.innerHTML = "";
      return;
    }

    const kg = toKg(ref.weight.value, ref.weightUnit.value);
    const rate = parseFloat(ref.rate.value) || 0;
    const ratePerKg = toRatePerKg(rate, ref.rateUnit.value);
    const total = kg * ratePerKg;

    ref.total.textContent = formatPKR(total, lang);

    const parts = [
      `${formatNumber(kg)} ${unitName("kg", lang)}`,
      formatRate(rate, ref.rateUnit.value, lang),
      lang === "ur"
        ? `(${formatNumber(Math.round(ratePerKg))} روپے / کلوگرام)`
        : `(Rs ${formatNumber(Math.round(ratePerKg))} / kg)`
    ];
    ref.breakdown.innerHTML = parts
      .map((part) => `<span class="chip">${part}</span>`)
      .join("");
  }

  function recalcCut(lang) {
    const ref = refs[lang];
    // Cut is a rupee deduction and uses the same weight and price as Calculator.
    // Older cached pages may not contain these fields, so leave them untouched.
    if (
      !ref.weight || !ref.weightUnit || !ref.rate || !ref.rateUnit ||
      !ref.cutRate || !ref.cutPer || !ref.cutResult || !ref.cutTotal ||
      !ref.netPrice || !ref.cutBreakdown
    ) return;

    const cropKg = toKg(ref.weight.value, ref.weightUnit.value);
    const pricePerKg = toRatePerKg(parseFloat(ref.rate.value) || 0, ref.rateUnit.value);
    const grossPrice = cropKg * pricePerKg;
    const cutRate = Math.max(0, parseFloat(ref.cutRate.value) || 0);
    const cutUnitKg = KG_PER[ref.cutPer.value] || 1;
    const cutUnits = cropKg / cutUnitKg;
    const cutTotal = cutUnits * cutRate;
    const netPrice = grossPrice - cutTotal;

    // Always show the complete calculation. A blank Cut rate means Rs 0 cut.
    ref.cutResult.hidden = false;
    ref.cutTotal.textContent = formatPKR(cutTotal, lang);
    ref.netPrice.textContent = formatPKR(netPrice, lang);

    const parts = [
      lang === "ur" ? `وزن: ${formatWeight(cropKg, lang)}` : `Weight: ${formatWeight(cropKg, lang)}`,
      lang === "ur" ? `کاٹ ریٹ: ${formatRate(cutRate, ref.cutPer.value, lang)}` : `Cut rate: ${formatRate(cutRate, ref.cutPer.value, lang)}`
    ];
    ref.cutBreakdown.innerHTML = parts
      .map((part) => `<span class="chip">${part}</span>`)
      .join("");
  }

  // Keep the two language forms in sync when the user changes language.
  function copyForm(fromLang, toLang) {
    const from = refs[fromLang];
    const to = refs[toLang];
    to.crop.value = from.crop.value;
    to.weight.value = from.weight.value;
    to.weightUnit.value = from.weightUnit.value;
    to.rate.value = from.rate.value;
    to.rateUnit.value = from.rateUnit.value;
    to.rate.dataset.lockedCrop = from.rate.dataset.lockedCrop || "";
    if (from.cutRate && to.cutRate) {
      to.cutRate.value = from.cutRate.value;
      to.cutPer.value = from.cutPer.value;
    }
    updateRateHint(toLang);
    recalc(toLang);
    recalcCut(toLang);
  }

  // --- Khata (ledger) ------------------------------------------------------
  function addToKhata(lang) {
    const ref = refs[lang];
    const crop = currentCrop(lang);
    const weight = parseFloat(ref.weight.value);
    const rate = parseFloat(ref.rate.value);

    if (
      !crop ||
      !Number.isFinite(weight) ||
      !Number.isFinite(rate) ||
      !(weight > 0) ||
      !(rate >= 0)
    ) {
      window.alert(TEXT[lang].invalid);
      return;
    }

    const wUnit = ref.weightUnit.value;
    const rUnit = ref.rateUnit.value;
    const kg = toKg(weight, wUnit);
    const ratePerKg = toRatePerKg(rate, rUnit);
    const grossTotal = kg * ratePerKg;
    let cutTotal = 0;
    let cutRate = 0;
    let cutPer = "kg";
    if (ref.cutRate && ref.cutPer) {
      cutRate = Math.max(0, parseFloat(ref.cutRate.value) || 0);
      cutPer = ref.cutPer.value;
      const cutUnitKg = KG_PER[cutPer] || 1;
      cutTotal = (kg / cutUnitKg) * cutRate;
    }
    const netTotal = grossTotal - cutTotal;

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
      cutRate,
      cutPer,
      grossTotal: Math.round(grossTotal),
      cutTotal: Math.round(cutTotal),
      total: Math.round(netTotal)
    });
    saveKhata();
    renderAll();
    switchView("khata");
  }

  function removeItem(id) {
    khataItems = khataItems.filter((item) => item.id !== id);
    saveKhata();
    renderAll();
  }

  function clearKhata(lang) {
    if (!khataItems.length) return;
    if (!window.confirm(TEXT[lang].clearConfirm)) return;
    khataItems = [];
    saveKhata();
    renderAll();
  }

  function renderKhata(lang) {
    const ref = refs[lang];
    const hasItems = khataItems.length > 0;
    ref.khataCount.textContent = khataItems.length;
    ref.khataEmpty.hidden = hasItems;
    ref.grandTotal.hidden = !hasItems;
    ref.khataList.innerHTML = "";

    if (!hasItems) return;

    let grand = 0;
    khataItems.forEach((item) => {
      const crop = cropById(item.cropId);
      const name = localizedCropName(crop, lang, item);
      const icon = crop ? crop.icon : item.icon || "🌾";
      const weight = Number(item.weight) || 0;
      const rate = Number(item.rate) || 0;
      const total = Number(item.total) || 0;
      const grossTotal = item.grossTotal === undefined ? total : Number(item.grossTotal) || 0;
      const cutTotal = Number(item.cutTotal) || 0;
      const hasCut = cutTotal > 0;
      grand += total;

      const weightLabel = `${formatNumber(weight)} ${unitName(item.wUnit, lang)}`;
      const rateLabel = formatRate(rate, item.rUnit, lang);
      const cutLabel = hasCut
        ? `${lang === "ur" ? "کل قیمت" : "Gross"} ${formatPKR(grossTotal, lang)} · ${lang === "ur" ? "کاٹ" : "Cut"} ${formatPKR(cutTotal, lang)}`
        : "";
      const amountLabel = hasCut ? (lang === "ur" ? "خالص " : "Net ") : "";
      const li = document.createElement("li");
      li.className = "khata-item";
      li.innerHTML = `
        <span class="kh-icon">${icon}</span>
        <div class="kh-main">
          <div class="kh-name">${name}</div>
          <div class="kh-sub">${weightLabel} · ${rateLabel}${cutLabel ? ` · ${cutLabel}` : ""}</div>
        </div>
        <div class="kh-amount">${amountLabel}${formatPKR(total, lang)}</div>
        <button class="kh-remove" type="button">✕</button>
      `;

      const removeButton = li.querySelector(".kh-remove");
      removeButton.title = TEXT[lang].remove;
      removeButton.setAttribute("aria-label", TEXT[lang].remove);
      removeButton.addEventListener("click", () => removeItem(item.id));
      ref.khataList.appendChild(li);
    });

    ref.grandTotalAmount.textContent = formatPKR(grand, lang);
  }

  function renderRateGuide(lang) {
    refs[lang].rateGuide.innerHTML = (window.CROPS || [])
      .map((crop) => {
        const name = lang === "ur" ? crop.urdu : crop.name;
        return `<div class="guide-row"><span>${crop.icon} ${name}</span><span>${formatRate(crop.ratePerMaund, "maund", lang)}</span></div>`;
      })
      .join("");
  }

  function renderAll() {
    Object.keys(sections).forEach((lang) => {
      renderKhata(lang);
      renderRateGuide(lang);
    });
  }

  // --- Navigation and language --------------------------------------------
  function switchView(view) {
    // Older cached pages had a separate Cut tab; keep that link working.
    if (view === "cut") view = "calc";
    state.view = view;
    Object.keys(sections).forEach((lang) => {
      const section = sections[lang];
      section.querySelectorAll(".tab[data-view]").forEach((tab) => {
        const active = tab.dataset.view === view;
        tab.classList.toggle("active", active);
        tab.setAttribute("aria-selected", active ? "true" : "false");
      });
      section.querySelectorAll("[data-panel]").forEach((panel) => {
        const active = panel.dataset.panel === view;
        panel.hidden = !active;
        panel.classList.toggle("active", active);
      });
    });
  }

  function updateLanguageSwitch() {
    const text = TEXT[state.language];
    const nav = document.querySelector(".language-switch");
    nav.setAttribute("aria-label", text.language);
    document.querySelectorAll(".language-button").forEach((button) => {
      const lang = button.dataset.language;
      const active = lang === state.language;
      button.classList.toggle("active", active);
      button.setAttribute("aria-selected", active ? "true" : "false");
      // Labels and positions are fixed in the HTML: English stays English,
      // and the second button always displays اردو. Do not rewrite them here.
    });
  }

  function switchLanguage(lang) {
    if (!sections[lang]) return;
    if (lang !== state.language) copyForm(state.language, lang);
    state.language = lang;

    try {
      localStorage.setItem(LANGUAGE_KEY, lang);
    } catch (e) {
      /* Ignore storage errors. */
    }

    Object.keys(sections).forEach((key) => {
      sections[key].hidden = key !== lang;
      sections[key].classList.toggle("active", key === lang);
    });

    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ur" ? "rtl" : "ltr";
    document.title = TEXT[lang].title;
    const description = document.querySelector('meta[name="description"]');
    if (description) description.content = TEXT[lang].description;

    updateLanguageSwitch();
    switchView(state.view);
  }

  // --- Wire up -------------------------------------------------------------
  function setupSection(lang) {
    const ref = refs[lang];
    ref.crop.addEventListener("change", () => {
      setDefaultRate(lang);
      recalc(lang);
      recalcCut(lang);
    });
    ref.weight.addEventListener("input", () => {
      recalc(lang);
      recalcCut(lang);
    });
    ref.rate.addEventListener("input", () => {
      ref.rate.dataset.lockedCrop = "custom";
      recalc(lang);
      recalcCut(lang);
    });
    ref.weightUnit.addEventListener("change", () => {
      recalc(lang);
      recalcCut(lang);
    });
    ref.rateUnit.addEventListener("change", () => {
      recalc(lang);
      recalcCut(lang);
    });
    if (ref.cutRate && ref.cutPer) {
      ref.cutRate.addEventListener("input", () => recalcCut(lang));
      ref.cutPer.addEventListener("change", () => recalcCut(lang));
    }
    ref.addToKhata.addEventListener("click", () => addToKhata(lang));
    ref.clearKhata.addEventListener("click", () => clearKhata(lang));
    sections[lang].querySelectorAll(".tab[data-view]").forEach((tab) => {
      tab.addEventListener("click", () => switchView(tab.dataset.view));
    });
  }

  function init() {
    cacheRefs();
    Object.keys(sections).forEach((lang) => {
      populateCrops(lang);
      setDefaultRate(lang);
      recalc(lang);
      recalcCut(lang);
      setupSection(lang);
    });
    renderAll();
    switchView("calc");

    document.querySelectorAll(".language-button").forEach((button) => {
      button.addEventListener("click", () => switchLanguage(button.dataset.language));
    });
    switchLanguage(savedLanguage());
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
