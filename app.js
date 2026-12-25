/* Khata — Crop Price Calculator (Pakistan)
 * Vanilla JS, no build step required.
 * English and Urdu share the same Khata ledger and voice recordings.
 */
(function () {
  "use strict";

  const KG_PER = { kg: 1, maund: 40, ton: 1000 };
  const STORAGE_KEY = "khata.items.v1";
  const DELETED_STORAGE_KEY = "khata.deleted.v1";
  const CROP_RATES_KEY = "khata.crop-rates.v1";
  const LANGUAGE_KEY = "khata.language.v1";
  const DAY_MS = 24 * 60 * 60 * 1000;
  const RETENTION_MS = 30 * DAY_MS;
  const DB_NAME = "khata-voice-v1";
  const DB_STORE = "recordings";

  const sections = {
    en: document.querySelector("#english-section"),
    ur: document.querySelector("#urdu-section")
  };
  const deleteDialog = document.querySelector("#delete-confirmation");
  const cropPicker = document.querySelector("#crop-picker");
  const settingsDialog = document.querySelector("#settings-dialog");

  const TEXT = {
    en: {
      title: "Khata — Crop Price Calculator (Pakistan)",
      description: "Khata — a simple crop price calculator for popular crops in Pakistan. Calculate crop prices by weight in PKR.",
      language: "Language",
      invalid: "Please enter a valid crop, weight and rate first.",
      remove: "Delete calculation",
      deleteTitle: "Delete calculation?",
      deleteAllTitle: "Delete all calculations?",
      deleteConfirm: "Move this calculation to Deleted Calculations? You can restore it for up to 30 days.",
      deleteAllConfirm: "Move all calculations to Deleted Calculations? You can restore them for up to 30 days.",
      confirmDelete: "Confirm Delete",
      cancel: "Cancel",
      restore: "↩ Restore",
      deletedOn: "Deleted",
      record: "🎤 Record",
      playVoice: "▶ Play Voice",
      stop: "■ Stop",
      clearRecording: "🗑 Remove recording",
      clearRecordingConfirm: "Remove this unsaved voice recording? This cannot be undone.",
      addVoice: "🎤 Add voice",
      playbackError: "Voice could not be played. Please try again.",
      recordingExists: "This entry already has a voice recording. Use Play Voice to listen to it.",
      recordingUnsupported: "Voice recording is not supported in this browser.",
      recordingStartError: "Could not access the microphone. Please allow microphone access and try again.",
      recordingStopFirst: "Please stop the voice recording before saving.",
      recordingSaveError: "The voice recording could not be saved.",
      recordingStarting: "Requesting microphone access…",
      recordingActive: "Recording… tap Stop when finished.",
      recordingForItem: "Recording for this Khata entry…",
      recordingReady: "Recording ready. Save Khata to store it with this entry.",
      chooseCrop: "Choose crop",
      chooseOption: "Choose an option",
      pickerHint: "Tap an option. Your selection is used for this calculation.",
      close: "Close",
      settings: "Settings",
      settingsTitle: "Crop price settings",
      settingsDescription: "Fix a rate for each crop. Choosing that crop will use this rate. Existing Khata entries stay unchanged.",
      settingsRate: "Rate",
      settingsSaved: "Settings saved.",
      settingsInvalid: "Enter a valid rate (0 or more) for every crop.",
      perKg: "per Kg",
      perMaund: "per Maund",
      saveSettings: "Save settings",
      fixedRate: "Saved fixed rate",
      suggestedRate: "Suggested market rate",
      rateUnit: "Rate unit"
    },
    ur: {
      title: "کھاتا — فصل کی قیمت کا کیلکولیٹر (پاکستان)",
      description: "کھاتا — پاکستان میں فصلوں کی قیمت کا آسان کیلکولیٹر۔ وزن کے مطابق فصل کی قیمت پاکستانی روپوں میں معلوم کریں۔",
      language: "زبان",
      invalid: "پہلے درست فصل، وزن اور ریٹ درج کریں۔",
      remove: "حساب حذف کریں",
      deleteTitle: "کیا آپ یہ حساب حذف کرنا چاہتے ہیں؟",
      deleteAllTitle: "کیا آپ تمام حسابات حذف کرنا چاہتے ہیں؟",
      deleteConfirm: "اس حساب کو حذف شدہ حسابات میں منتقل کریں؟ اسے 30 دن تک بحال کیا جا سکتا ہے۔",
      deleteAllConfirm: "تمام حسابات کو حذف شدہ حسابات میں منتقل کریں؟ انہیں 30 دن تک بحال کیا جا سکتا ہے۔",
      confirmDelete: "حذف کی تصدیق کریں",
      cancel: "منسوخ",
      restore: "↩ بحال کریں",
      deletedOn: "حذف شدہ",
      record: "🎤 ریکارڈ",
      playVoice: "▶ آواز چلائیں",
      stop: "■ روکیں",
      clearRecording: "🗑 ریکارڈنگ ہٹائیں",
      clearRecordingConfirm: "کیا آپ یہ غیر محفوظ آواز کی ریکارڈنگ ہٹانا چاہتے ہیں؟ اسے واپس نہیں لایا جا سکے گا۔",
      addVoice: "🎤 آواز شامل کریں",
      playbackError: "آواز چل نہیں سکی۔ دوبارہ کوشش کریں۔",
      recordingExists: "اس حساب میں پہلے سے آواز موجود ہے۔ سننے کے لیے آواز چلائیں دبائیں۔",
      recordingUnsupported: "اس براؤزر میں آواز کی ریکارڈنگ دستیاب نہیں ہے۔",
      recordingStartError: "مائیکروفون تک رسائی ممکن نہیں ہوئی۔ اجازت دے کر دوبارہ کوشش کریں۔",
      recordingStopFirst: "محفوظ کرنے سے پہلے آواز کی ریکارڈنگ روکیں۔",
      recordingSaveError: "آواز کی ریکارڈنگ محفوظ نہیں ہو سکی۔",
      recordingStarting: "مائیکروفون تک رسائی مانگی جا رہی ہے…",
      recordingActive: "ریکارڈنگ جاری ہے… مکمل ہونے پر روکیں۔",
      recordingForItem: "اس کھاتے کے لیے ریکارڈنگ جاری ہے…",
      recordingReady: "ریکارڈنگ تیار ہے۔ کھاتا محفوظ کرتے وقت یہ اس کے ساتھ محفوظ ہوگی۔",
      chooseCrop: "فصل منتخب کریں",
      chooseOption: "کوئی اختیار منتخب کریں",
      pickerHint: "انتخاب کرنے کے لیے اختیار دبائیں۔ یہ انتخاب اسی حساب کے لیے رہے گا۔",
      close: "بند کریں",
      settings: "ترتیبات",
      settingsTitle: "فصل کی قیمتوں کی ترتیبات",
      settingsDescription: "ہر فصل کے لیے طے شدہ ریٹ محفوظ کریں۔ وہ فصل منتخب کرنے پر یہی ریٹ استعمال ہوگا۔ محفوظ کھاتا کے اندراجات تبدیل نہیں ہوں گے۔",
      settingsRate: "ریٹ",
      settingsSaved: "ترتیبات محفوظ ہو گئیں۔",
      settingsInvalid: "ہر فصل کے لیے 0 یا اس سے زیادہ درست ریٹ درج کریں۔",
      perKg: "فی کلوگرام",
      perMaund: "فی من",
      saveSettings: "ترتیبات محفوظ کریں",
      fixedRate: "محفوظ طے شدہ ریٹ",
      suggestedRate: "تجویز کردہ مارکیٹ ریٹ",
      rateUnit: "ریٹ کا یونٹ"
    }
  };

  const state = { language: "en", view: "khata" };
  const refs = {};
  let khataItems = loadKhata();
  let deletedItems = loadDeleted();
  let savingKhata = false;
  let pendingDeletion = null;
  let cropRates = loadCropRates();
  let pickerState = null;

  const recording = {
    recorder: null,
    stream: null,
    targetId: null,
    lang: null,
    pendingBlob: null,
    pendingUrl: null,
    active: false,
    starting: false
  };
  // Each audio element owns its object URL. This avoids revoking a URL that
  // the other language's player is still using.
  const audioUrls = new WeakMap();
  const playback = { audio: null, key: null, active: false };

  // --- General helpers -----------------------------------------------------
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

  function toRatePerKg(rate, unit) {
    const factor = KG_PER[unit] || 1;
    return factor === 0 ? 0 : (Number(rate) || 0) / factor;
  }

  function formatNumber(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) return "0";
    return number.toLocaleString("en-IN", { maximumFractionDigits: 2 });
  }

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

  function escapeHTML(value) {
    return String(value === undefined || value === null ? "" : value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }

  function validRateValue(value) {
    if (value === null || value === undefined || String(value).trim() === "") return false;
    const number = Number(value);
    return Number.isFinite(number) && number >= 0;
  }

  function loadCropRates() {
    const rates = {};
    try {
      const raw = localStorage.getItem(CROP_RATES_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return rates;
      (window.CROPS || []).forEach((crop) => {
        const saved = parsed[crop.id];
        if (!saved || typeof saved !== "object") return;
        if (validRateValue(saved.rate) && (saved.unit === "kg" || saved.unit === "maund")) {
          rates[crop.id] = { rate: Number(saved.rate), unit: saved.unit };
        }
      });
    } catch (e) {
      /* A malformed or unavailable storage value falls back to defaults. */
    }
    return rates;
  }

  function saveCropRates() {
    try {
      localStorage.setItem(CROP_RATES_KEY, JSON.stringify(cropRates));
    } catch (e) {
      /* Keep the in-memory rates if storage is unavailable. */
    }
  }

  function getCropRate(crop) {
    const saved = crop && cropRates[crop.id];
    if (saved && validRateValue(saved.rate) && (saved.unit === "kg" || saved.unit === "maund")) {
      return { rate: Number(saved.rate), unit: saved.unit };
    }
    return { rate: Number(crop && crop.ratePerMaund) || 0, unit: "maund" };
  }

  function hasCustomCropRate(crop) {
    return Boolean(crop && cropRates[crop.id]);
  }

  // Native dialog is used where available; the open attribute also provides a
  // small fallback for older WebViews and DOM test environments.
  function openDialog(dialog) {
    if (!dialog) return;
    if (typeof dialog.showModal === "function" && !dialog.hasAttribute("open")) {
      try {
        dialog.showModal();
        return;
      } catch (e) {
        /* Fall through to the non-modal fallback. */
      }
    }
    dialog.setAttribute("open", "");
  }

  function closeDialog(dialog) {
    if (!dialog) return;
    const wasOpen = dialog.hasAttribute("open") || dialog.open;
    if (wasOpen && typeof dialog.close === "function") {
      try { dialog.close(); } catch (e) { /* Use the attribute fallback. */ }
    }
    dialog.removeAttribute("open");
  }

  function calculateTotals(lang) {
    const ref = refs[lang];
    const kg = toKg(ref.weight.value, ref.weightUnit.value);
    const ratePerKg = toRatePerKg(parseFloat(ref.rate.value) || 0, ref.rateUnit.value);
    const grossTotal = kg * ratePerKg;
    const cutRate = ref.cutRate ? Math.max(0, parseFloat(ref.cutRate.value) || 0) : 0;
    const cutPer = ref.cutPer ? ref.cutPer.value : "kg";
    const cutUnitKg = KG_PER[cutPer] || 1;
    const cutTotal = ref.cutRate ? (kg / cutUnitKg) * cutRate : 0;
    return { kg, grossTotal, cutRate, cutPer, cutTotal, netTotal: grossTotal - cutTotal };
  }

  // --- Saved Khata metadata ------------------------------------------------
  function loadKhata() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed)
        ? parsed.filter((item) => item && typeof item === "object")
        : [];
    } catch (e) {
      return [];
    }
  }

  function loadDeleted() {
    try {
      const raw = localStorage.getItem(DELETED_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((item) => item && typeof item === "object")
        .map((item) => {
          const timestamp = Number(item.deletedAt);
          const hasTimestamp = item.deletedAt !== undefined && item.deletedAt !== null && Number.isFinite(timestamp);
          return Object.assign({}, item, { deletedAt: hasTimestamp ? timestamp : Date.now() });
        });
    } catch (e) {
      return [];
    }
  }

  function saveKhata() {
    try {
      // Audio blobs live in IndexedDB; only lightweight record metadata is
      // serialized into localStorage.
      localStorage.setItem(STORAGE_KEY, JSON.stringify(khataItems));
    } catch (e) {
      /* The current session still works if storage is unavailable. */
    }
  }

  function saveDeleted() {
    try {
      localStorage.setItem(DELETED_STORAGE_KEY, JSON.stringify(deletedItems));
    } catch (e) {
      /* Keep the in-memory deleted ledger if storage is unavailable. */
    }
  }

  function formatDeletedDate(timestamp, lang) {
    const date = new Date(Number(timestamp) || Date.now());
    return date.toLocaleDateString(lang === "ur" ? "ur-PK" : "en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  }

  function retentionLabel(timestamp, lang) {
    const deletedAt = Number(timestamp);
    const elapsed = Number.isFinite(deletedAt) ? Math.max(0, Date.now() - deletedAt) : 0;
    const days = Math.max(0, Math.min(30, Math.ceil((RETENTION_MS - elapsed) / DAY_MS)));
    return lang === "ur" ? `${formatNumber(days)} دن باقی` : `${formatNumber(days)} days left`;
  }

  function savedLanguage() {
    try {
      return localStorage.getItem(LANGUAGE_KEY) === "ur" ? "ur" : "en";
    } catch (e) {
      return "en";
    }
  }

  // --- Voice storage (IndexedDB) ------------------------------------------
  function openRecordingDB() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error("IndexedDB is unavailable"));
        return;
      }
      const request = window.indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(DB_STORE)) db.createObjectStore(DB_STORE);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async function putRecording(id, blob) {
    const db = await openRecordingDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, "readwrite");
      tx.objectStore(DB_STORE).put(blob, id);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    });
  }

  async function getRecording(id) {
    const db = await openRecordingDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, "readonly");
      const request = tx.objectStore(DB_STORE).get(id);
      let result = null;
      request.onsuccess = () => { result = request.result || null; };
      tx.oncomplete = () => { db.close(); resolve(result); };
      tx.onerror = () => { db.close(); reject(tx.error); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    });
  }

  async function deleteRecording(id) {
    const db = await openRecordingDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, "readwrite");
      tx.objectStore(DB_STORE).delete(id);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    });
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
        addKhata: byAction(lang, "add-khata"),
        settingsButton: byAction(lang, "open-settings"),
        khataList: byRole(lang, "khata-list"),
        khataEmpty: byRole(lang, "khata-empty"),
        grandTotal: byRole(lang, "grand-total"),
        grandTotalAmount: byRole(lang, "grand-total-amount"),
        khataCount: byRole(lang, "khata-count"),
        clearKhata: byAction(lang, "clear-khata"),
        deletedToggle: byAction(lang, "toggle-deleted"),
        deletedPanel: byRole(lang, "deleted-panel"),
        deletedList: byRole(lang, "deleted-list"),
        deletedEmpty: byRole(lang, "deleted-empty"),
        deletedCount: byRole(lang, "deleted-count"),
        rateGuide: byRole(lang, "rate-guide"),
        cutResult: byRole(lang, "cut-result"),
        cutRate: byRole(lang, "cut-rate"),
        cutPer: byRole(lang, "cut-per"),
        cutTotal: byRole(lang, "cut-total"),
        netPrice: byRole(lang, "net-price"),
        cutBreakdown: byRole(lang, "cut-breakdown"),
        recordCalculation: byAction(lang, "record-calculation"),
        playRecording: byRole(lang, "play-recording"),
        stopRecording: byAction(lang, "stop-recording"),
        clearRecording: byAction(lang, "clear-recording"),
        recordingPreview: byRole(lang, "recording-preview"),
        recordingStatus: byRole(lang, "recording-status")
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
    syncCustomSelect(refs[lang].crop);
  }

  function updateRateHint(lang) {
    const crop = currentCrop(lang);
    if (!crop) {
      refs[lang].rateHint.textContent = "";
      return;
    }
    const fixed = getCropRate(crop);
    const label = hasCustomCropRate(crop) ? TEXT[lang].fixedRate : TEXT[lang].suggestedRate;
    const rate = formatRate(fixed.rate, fixed.unit, lang);
    if (lang === "ur") {
      refs[lang].rateHint.textContent = `${label}: ${crop.icon} ${crop.urdu} = ${rate}۔ یہاں یا ترتیبات میں تبدیل کریں۔`;
    } else {
      refs[lang].rateHint.textContent = `${label}: ${crop.icon} ${crop.name} = ${rate}. Edit here or in Settings.`;
    }
  }

  function setDefaultRate(lang) {
    const crop = currentCrop(lang);
    if (!crop) return;
    const fixed = getCropRate(crop);
    refs[lang].rate.value = fixed.rate;
    refs[lang].rateUnit.value = fixed.unit;
    refs[lang].rate.dataset.lockedCrop = crop.id;
    syncCustomSelect(refs[lang].rateUnit);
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
    ref.total.textContent = formatPKR(kg * ratePerKg, lang);
    const parts = [
      `${formatNumber(kg)} ${unitName("kg", lang)}`,
      formatRate(rate, ref.rateUnit.value, lang),
      lang === "ur"
        ? `(${formatNumber(Math.round(ratePerKg))} روپے / کلوگرام)`
        : `(Rs ${formatNumber(Math.round(ratePerKg))} / kg)`
    ];
    ref.breakdown.innerHTML = parts.map((part) => `<span class="chip">${part}</span>`).join("");
  }

  function recalcCut(lang) {
    const ref = refs[lang];
    if (
      !ref.weight || !ref.weightUnit || !ref.rate || !ref.rateUnit ||
      !ref.cutRate || !ref.cutPer || !ref.cutResult || !ref.cutTotal ||
      !ref.netPrice || !ref.cutBreakdown
    ) return;
    const totals = calculateTotals(lang);
    ref.cutResult.hidden = false;
    ref.cutTotal.textContent = formatPKR(totals.cutTotal, lang);
    ref.netPrice.textContent = formatPKR(totals.netTotal, lang);
    const parts = [
      lang === "ur" ? `وزن: ${formatWeight(totals.kg, lang)}` : `Weight: ${formatWeight(totals.kg, lang)}`,
      lang === "ur" ? `کاٹ ریٹ: ${formatRate(totals.cutRate, totals.cutPer, lang)}` : `Cut rate: ${formatRate(totals.cutRate, totals.cutPer, lang)}`
    ];
    ref.cutBreakdown.innerHTML = parts.map((part) => `<span class="chip">${part}</span>`).join("");
  }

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
    [to.crop, to.weightUnit, to.rateUnit, to.cutPer].forEach((select) => {
      if (select) syncCustomSelect(select);
    });
    updateRateHint(toLang);
    recalc(toLang);
    recalcCut(toLang);
  }

  // --- Custom touch-friendly selectors -------------------------------------
  function syncCustomSelect(select) {
    if (!select) return;
    const trigger = select.parentElement && select.parentElement.querySelector(`[data-custom-target="${select.dataset.role}"]`);
    if (!trigger) return;
    const option = select.options[select.selectedIndex];
    const value = trigger.querySelector(".custom-select-value");
    if (value) value.textContent = option ? option.textContent : "";
    trigger.dataset.value = select.value;
    const label = select.getAttribute("aria-label") || (select.parentElement.querySelector(".label") || {}).textContent || "";
    trigger.setAttribute("aria-label", `${label}: ${option ? option.textContent : ""}`);
  }

  function setupCustomSelects(lang) {
    const section = sections[lang];
    section.querySelectorAll("select[data-custom-select]").forEach((select) => {
      if (select.dataset.customReady === "true") return;
      select.dataset.customReady = "true";
      const trigger = document.createElement("button");
      trigger.type = "button";
      trigger.className = `custom-select-trigger${select.dataset.role === "crop" ? " crop-select-trigger" : ""}`;
      trigger.dataset.action = "open-option-picker";
      trigger.dataset.customTarget = select.dataset.role;
      trigger.dataset.lang = lang;
      trigger.setAttribute("aria-haspopup", "dialog");
      trigger.setAttribute("aria-controls", "crop-picker");
      trigger.setAttribute("aria-expanded", "false");
      trigger.innerHTML = '<span class="custom-select-value"></span><span class="custom-select-chevron" aria-hidden="true">⌄</span>';
      select.insertAdjacentElement("afterend", trigger);
      // Keep the native select as the single source of truth for calculations
      // and for accessibility fallback, but show our large custom control.
      select.hidden = true;
      select.setAttribute("aria-hidden", "true");
      select.tabIndex = -1;
      select.addEventListener("change", () => syncCustomSelect(select));
      trigger.addEventListener("click", () => openOptionPicker(select, lang, trigger));
      syncCustomSelect(select);
    });
  }

  function pickerTitle(select, lang) {
    if (select.dataset.role === "crop") return TEXT[lang].chooseCrop;
    const titles = {
      "weight-unit": { en: "Choose unit", ur: "یونٹ منتخب کریں" },
      "rate-unit": { en: "Choose rate unit", ur: "ریٹ کا یونٹ منتخب کریں" },
      "cut-per": { en: "Choose cut unit", ur: "کاٹ کا یونٹ منتخب کریں" }
    };
    const title = titles[select.dataset.role];
    return title ? title[lang] : TEXT[lang].chooseOption;
  }

  function openOptionPicker(select, lang, trigger) {
    if (!cropPicker || !select) return;
    if (settingsDialog && (settingsDialog.hasAttribute("open") || settingsDialog.open)) closeSettings();
    if (pickerState || cropPicker.hasAttribute("open")) closeOptionPicker(false);
    const title = pickerTitle(select, lang);
    pickerState = { select, lang, trigger };
    cropPicker.lang = lang;
    cropPicker.dir = lang === "ur" ? "rtl" : "ltr";
    cropPicker.dataset.picker = select.dataset.role;
    const titleElement = cropPicker.querySelector('[data-role="picker-title"]');
    const hintElement = cropPicker.querySelector('[data-role="picker-hint"]');
    const closeButton = cropPicker.querySelector('[data-action="close-picker"]');
    const list = cropPicker.querySelector('[data-role="picker-list"]');
    if (titleElement) titleElement.textContent = title;
    if (hintElement) hintElement.textContent = TEXT[lang].pickerHint;
    if (closeButton) closeButton.setAttribute("aria-label", TEXT[lang].close);
    if (list) {
      list.setAttribute("aria-label", title);
      list.innerHTML = "";
      Array.from(select.options).forEach((option) => {
        const isCrop = select.dataset.role === "crop";
        const crop = isCrop ? cropById(option.value) : null;
        const fixed = crop ? getCropRate(crop) : null;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "picker-option";
        button.dataset.value = option.value;
        button.setAttribute("role", "option");
        button.setAttribute("aria-selected", option.value === select.value ? "true" : "false");

        const icon = document.createElement("span");
        icon.className = "picker-option-icon";
        icon.setAttribute("aria-hidden", "true");
        icon.textContent = crop ? crop.icon : "";
        if (!crop) icon.classList.add("no-icon");

        const copy = document.createElement("span");
        copy.className = "picker-option-copy";
        const name = document.createElement("span");
        name.className = "picker-option-name";
        name.textContent = crop ? localizedCropName(crop, lang) : option.textContent;
        copy.appendChild(name);
        if (fixed) {
          const detail = document.createElement("span");
          detail.className = "picker-option-detail";
          detail.textContent = formatRate(fixed.rate, fixed.unit, lang);
          copy.appendChild(detail);
        }

        const radio = document.createElement("span");
        radio.className = "picker-radio";
        radio.setAttribute("aria-hidden", "true");
        button.appendChild(icon);
        button.appendChild(copy);
        button.appendChild(radio);
        button.addEventListener("click", () => choosePickerOption(option.value));
        list.appendChild(button);
      });
    }
    trigger.setAttribute("aria-expanded", "true");
    openDialog(cropPicker);
    const selected = cropPicker.querySelector('.picker-option[aria-selected="true"]') || cropPicker.querySelector(".picker-option");
    if (selected) selected.focus();
  }

  function choosePickerOption(value) {
    if (!pickerState) return;
    const current = pickerState;
    current.select.value = value;
    current.select.dispatchEvent(new window.Event("change", { bubbles: true }));
    syncCustomSelect(current.select);
    closeOptionPicker();
  }

  function clearPickerState() {
    if (pickerState && pickerState.trigger) pickerState.trigger.setAttribute("aria-expanded", "false");
    pickerState = null;
  }

  function closeOptionPicker(restoreFocus = true) {
    const trigger = pickerState && pickerState.trigger;
    clearPickerState();
    closeDialog(cropPicker);
    if (restoreFocus && trigger && typeof trigger.focus === "function") trigger.focus();
  }

  // --- Fixed crop rates / Settings ----------------------------------------
  function renderSettings(lang) {
    if (!settingsDialog) return;
    settingsDialog.lang = lang;
    settingsDialog.dir = lang === "ur" ? "rtl" : "ltr";
    const title = settingsDialog.querySelector('[data-role="settings-title"]');
    const description = settingsDialog.querySelector('[data-role="settings-description"]');
    const closeButton = settingsDialog.querySelector('[data-action="close-settings"]');
    const cancelButton = settingsDialog.querySelector('[data-action="cancel-settings"]');
    const saveButton = settingsDialog.querySelector('[data-action="save-settings"]');
    const status = settingsDialog.querySelector('[data-role="settings-status"]');
    const list = settingsDialog.querySelector('[data-role="settings-list"]');
    if (title) title.textContent = TEXT[lang].settingsTitle;
    if (description) description.textContent = TEXT[lang].settingsDescription;
    if (closeButton) closeButton.setAttribute("aria-label", TEXT[lang].close);
    if (cancelButton) cancelButton.textContent = TEXT[lang].cancel;
    if (saveButton) saveButton.textContent = TEXT[lang].saveSettings;
    if (status) status.textContent = "";
    if (!list) return;
    list.innerHTML = "";

    (window.CROPS || []).forEach((crop) => {
      const fixed = getCropRate(crop);
      const otherLang = lang === "ur" ? "en" : "ur";
      const name = localizedCropName(crop, lang);
      const otherName = localizedCropName(crop, otherLang);
      const row = document.createElement("div");
      row.className = "setting-row";
      row.dataset.cropId = crop.id;
      row.dataset.unit = fixed.unit;
      row.innerHTML = `
        <div class="setting-crop">
          <span class="setting-icon" aria-hidden="true">${escapeHTML(crop.icon)}</span>
          <span class="setting-names"><strong>${escapeHTML(name)}</strong><small>${escapeHTML(otherName)}</small></span>
        </div>
        <div class="setting-controls">
          <label class="setting-rate">
            <span>${lang === "ur" ? "روپے" : "Rs"}</span>
            <input type="number" inputmode="decimal" min="0" step="any" data-setting-rate="${escapeHTML(crop.id)}" value="${escapeHTML(fixed.rate)}" aria-label="${escapeHTML(`${name} ${TEXT[lang].settingsRate}`)}" />
          </label>
          <div class="setting-units" role="group" aria-label="${escapeHTML(TEXT[lang].rateUnit)}">
            ${["kg", "maund"].map((unit) => `<button class="setting-unit${unit === fixed.unit ? " active" : ""}" type="button" data-setting-unit="${unit}" aria-pressed="${unit === fixed.unit ? "true" : "false"}">${unit === "kg" ? TEXT[lang].perKg : TEXT[lang].perMaund}</button>`).join("")}
          </div>
        </div>`;
      row.querySelectorAll("[data-setting-unit]").forEach((button) => {
        button.addEventListener("click", () => {
          row.dataset.unit = button.dataset.settingUnit;
          row.querySelectorAll("[data-setting-unit]").forEach((candidate) => {
            const active = candidate.dataset.settingUnit === row.dataset.unit;
            candidate.classList.toggle("active", active);
            candidate.setAttribute("aria-pressed", active ? "true" : "false");
          });
        });
      });
      list.appendChild(row);
    });
  }

  function openSettings(lang) {
    if (!settingsDialog) return;
    if (pickerState || (cropPicker && cropPicker.hasAttribute("open"))) closeOptionPicker(false);
    renderSettings(lang);
    openDialog(settingsDialog);
  }

  function closeSettings() {
    closeDialog(settingsDialog);
  }

  function refreshFixedRates() {
    Object.keys(sections).forEach((lang) => {
      const ref = refs[lang];
      if (!ref) return;
      const crop = currentCrop(lang);
      if (crop && ref.rate && (!ref.rate.dataset.lockedCrop || ref.rate.dataset.lockedCrop === crop.id)) {
        const fixed = getCropRate(crop);
        ref.rate.value = fixed.rate;
        ref.rateUnit.value = fixed.unit;
        ref.rate.dataset.lockedCrop = crop.id;
        syncCustomSelect(ref.rateUnit);
      }
      updateRateHint(lang);
      recalc(lang);
      recalcCut(lang);
      renderRateGuide(lang);
    });
  }

  function saveSettings(lang) {
    if (!settingsDialog) return;
    const list = settingsDialog.querySelector('[data-role="settings-list"]');
    const status = settingsDialog.querySelector('[data-role="settings-status"]');
    if (!list) return;
    const nextRates = {};
    let firstInvalid = null;
    list.querySelectorAll(".setting-row").forEach((row) => {
      const crop = cropById(row.dataset.cropId);
      const input = row.querySelector("[data-setting-rate]");
      if (!crop || !input) return;
      const unit = row.dataset.unit;
      const valid = validRateValue(input.value) && (unit === "kg" || unit === "maund");
      input.setAttribute("aria-invalid", valid ? "false" : "true");
      if (!valid) {
        if (!firstInvalid) firstInvalid = input;
        return;
      }
      nextRates[crop.id] = { rate: Number(input.value), unit };
    });
    if (firstInvalid) {
      if (status) status.textContent = TEXT[lang].settingsInvalid;
      firstInvalid.focus();
      return;
    }
    cropRates = nextRates;
    saveCropRates();
    refreshFixedRates();
    if (status) status.textContent = TEXT[lang].settingsSaved;
    closeSettings();
  }

  // --- Voice recording controls -------------------------------------------
  function isRecording() {
    return recording.active;
  }

  function voiceKey(button) {
    return button.dataset.preview === "true" ? "preview" : button.dataset.id;
  }

  function updateVoiceButtons(container, lang) {
    if (!container) return;
    const busy = isRecording() || recording.starting;
    const voiceBusy = busy || playback.active;
    container.querySelectorAll('[data-action="record-item"]').forEach((button) => {
      const item = khataItems.find((entry) => entry.id === button.dataset.id);
      const activeForItem = isRecording() && recording.targetId === button.dataset.id;
      button.hidden = Boolean(item && item.hasRecording);
      button.disabled = (busy && !activeForItem) || playback.active;
      button.textContent = activeForItem ? TEXT[lang].stop : TEXT[lang].addVoice;
      button.classList.toggle("btn-stop-voice", activeForItem);
      button.classList.toggle("btn-voice", !activeForItem);
    });
    container.querySelectorAll('[data-action="play-voice"]').forEach((button) => {
      const key = voiceKey(button);
      const item = key === "preview"
        ? null
        : khataItems.find((entry) => entry.id === key) || deletedItems.find((entry) => entry.id === key);
      const available = key === "preview" ? Boolean(recording.pendingBlob) : Boolean(item && item.hasRecording);
      const scope = container.closest(".language-section");
      const audio = key !== "preview" && scope
        ? Array.from(scope.querySelectorAll("audio[data-audio-id]"))
          .find((candidate) => candidate.dataset.audioId === key)
        : null;
      const ready = key === "preview" || Boolean(audio && audio.dataset.ready === "true");
      button.disabled = voiceBusy || !available || !ready;
    });
    container.querySelectorAll('[data-action="stop-voice"]').forEach((button) => {
      const activeRecording = isRecording() && recording.targetId === button.dataset.id;
      // Any visible Stop can stop the single shared playback, even after the
      // user moves between the calculation and ledger views.
      button.disabled = !playback.active && !activeRecording;
    });
    container.querySelectorAll(".kh-remove").forEach((button) => {
      button.disabled = savingKhata || voiceBusy;
    });
    container.querySelectorAll(".kh-restore").forEach((button) => {
      button.disabled = savingKhata || voiceBusy;
    });
  }

  function updateRecordingUI() {
    const busy = isRecording() || recording.starting;
    const voiceBusy = busy || playback.active;
    Object.keys(sections).forEach((lang) => {
      const ref = refs[lang];
      if (ref.recordCalculation) {
        ref.recordCalculation.textContent = TEXT[lang].record;
        ref.recordCalculation.disabled = voiceBusy;
      }
      if (ref.playRecording) {
        ref.playRecording.textContent = TEXT[lang].playVoice;
        ref.playRecording.hidden = !recording.pendingBlob;
        ref.playRecording.disabled = voiceBusy || !recording.pendingBlob;
      }
      if (ref.stopRecording) {
        ref.stopRecording.textContent = TEXT[lang].stop;
        ref.stopRecording.disabled = !isRecording() && !playback.active;
      }
      if (ref.clearRecording) {
        ref.clearRecording.textContent = TEXT[lang].clearRecording;
        ref.clearRecording.disabled = voiceBusy || !recording.pendingBlob;
      }
      if (ref.addToKhata) ref.addToKhata.disabled = savingKhata || voiceBusy;
      if (ref.clearKhata) ref.clearKhata.disabled = savingKhata || voiceBusy || !khataItems.length;
      if (ref.recordingStatus) {
        if (recording.starting) ref.recordingStatus.textContent = TEXT[lang].recordingStarting;
        else if (isRecording()) ref.recordingStatus.textContent = recording.targetId ? TEXT[lang].recordingForItem : TEXT[lang].recordingActive;
        else if (recording.pendingBlob) ref.recordingStatus.textContent = TEXT[lang].recordingReady;
        else ref.recordingStatus.textContent = "";
      }
      if (ref.recordingPreview) {
        // The native audio menu is intentionally not shown. Playback uses the
        // large Play Voice and Stop buttons above this hidden audio element.
        ref.recordingPreview.hidden = true;
        if (recording.pendingUrl) {
          if (ref.recordingPreview.getAttribute("src") !== recording.pendingUrl) {
            ref.recordingPreview.src = recording.pendingUrl;
            ref.recordingPreview.dataset.ready = "true";
          }
        } else {
          ref.recordingPreview.removeAttribute("src");
          ref.recordingPreview.dataset.ready = "false";
        }
      }
      updateVoiceButtons(ref.khataList, lang);
      updateVoiceButtons(ref.deletedList, lang);
    });
    document.querySelectorAll(".language-button").forEach((button) => {
      button.disabled = voiceBusy;
    });
  }

  function voiceAudioKey(audio) {
    return audio.dataset.audioId || (audio.dataset.role === "recording-preview" ? "preview" : null);
  }

  function bindVoiceAudio(audio) {
    if (audio.dataset.voiceEventsBound) return;
    audio.dataset.voiceEventsBound = "true";
    const clearPlayback = () => {
      if (playback.audio !== audio) return;
      playback.audio = null;
      playback.key = null;
      playback.active = false;
      updateRecordingUI();
    };
    audio.addEventListener("play", () => {
      playback.audio = audio;
      playback.key = voiceAudioKey(audio);
      playback.active = true;
      updateRecordingUI();
    });
    audio.addEventListener("pause", clearPlayback);
    audio.addEventListener("ended", () => {
      clearPlayback();
      try { audio.currentTime = 0; } catch (e) { /* Ignore unsupported seek. */ }
    });
    audio.addEventListener("error", clearPlayback);
  }

  function stopPlayback(updateUI = true) {
    playback.audio = null;
    playback.key = null;
    playback.active = false;
    document.querySelectorAll("audio[data-audio-id], audio[data-role='recording-preview']").forEach((audio) => {
      if (!audio.paused) audio.pause();
      try { audio.currentTime = 0; } catch (e) { /* Ignore unsupported seek. */ }
    });
    if (updateUI) updateRecordingUI();
  }

  function stopVoice() {
    if (isRecording()) stopRecording();
    stopPlayback();
  }

  function playVoice(audio, lang) {
    if (!audio || !audio.getAttribute("src") || isRecording() || recording.starting || playback.active) return;
    bindVoiceAudio(audio);
    stopPlayback(false);
    playback.audio = audio;
    playback.key = voiceAudioKey(audio);
    playback.active = true;
    try { audio.currentTime = 0; } catch (e) { /* Ignore unsupported seek. */ }
    const reportError = () => {
      if (playback.audio !== audio) return;
      playback.audio = null;
      playback.key = null;
      playback.active = false;
      updateRecordingUI();
      window.alert(TEXT[lang].playbackError);
    };
    try {
      const result = audio.play();
      if (result && typeof result.catch === "function") result.catch(reportError);
    } catch (e) {
      reportError();
    }
    updateRecordingUI();
  }

  function playVoiceButton(button, lang) {
    if (!button) return;
    const ref = refs[lang];
    const audio = button.dataset.preview === "true"
      ? ref.recordingPreview
      : Array.from(sections[lang].querySelectorAll("audio[data-audio-id]"))
        .find((candidate) => candidate.dataset.audioId === button.dataset.id);
    if (audio && audio.dataset.ready !== "false" && audio.getAttribute("src")) {
      playVoice(audio, lang);
    }
  }

  function clearPendingRecording(requireConfirmation = false) {
    if (isRecording()) return;
    if (requireConfirmation && recording.pendingBlob) {
      let confirmed = false;
      try {
        confirmed = typeof window.confirm === "function" && window.confirm(TEXT[state.language].clearRecordingConfirm);
      } catch (e) {
        confirmed = false;
      }
      if (!confirmed) return;
    }
    stopPlayback();
    if (recording.pendingUrl) URL.revokeObjectURL(recording.pendingUrl);
    recording.pendingBlob = null;
    recording.pendingUrl = null;
    updateRecordingUI();
  }

  async function saveRecordingForItem(id, blob, lang) {
    const item = khataItems.find((entry) => entry.id === id);
    // Never overwrite an existing saved note through the old rerecording path.
    if (item && item.hasRecording) {
      window.alert(TEXT[lang].recordingExists);
      return;
    }
    await putRecording(id, blob);
    if (item) {
      item.hasRecording = true;
      saveKhata();
      renderAll();
    }
  }

  function revokeAudioPlayers() {
    stopPlayback(false);
    document.querySelectorAll("audio[data-audio-id]").forEach((audio) => {
      if (!audio.paused) audio.pause();
      const url = audioUrls.get(audio);
      if (url) {
        URL.revokeObjectURL(url);
        audioUrls.delete(audio);
      }
      audio.removeAttribute("src");
      audio.dataset.ready = "false";
      audio.hidden = true;
    });
  }

  async function loadAudioPlayers() {
    const jobs = [];
    document.querySelectorAll("audio[data-audio-id]").forEach((audio) => {
      const id = audio.dataset.audioId;
      bindVoiceAudio(audio);
      audio.hidden = true;
      audio.dataset.ready = "false";
      jobs.push((async () => {
        try {
          const blob = await getRecording(id);
          // The list may have been rerendered while IndexedDB was reading.
          if (!blob || !audio.isConnected || !URL.createObjectURL) {
            audio.dataset.ready = "false";
            return;
          }
          const oldUrl = audioUrls.get(audio);
          if (oldUrl) URL.revokeObjectURL(oldUrl);
          const url = URL.createObjectURL(blob);
          audioUrls.set(audio, url);
          audio.src = url;
          audio.dataset.ready = "true";
          audio.hidden = true;
        } catch (e) {
          audio.dataset.ready = "false";
          audio.hidden = true;
          audio.removeAttribute("src");
        }
      })());
    });
    await Promise.all(jobs);
    updateRecordingUI();
  }

  async function startRecording(lang, targetId) {
    if (isRecording()) {
      if (targetId && recording.targetId === targetId) stopVoice();
      return;
    }
    if (recording.starting) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
      window.alert(TEXT[lang].recordingUnsupported);
      return;
    }
    stopPlayback();
    if (targetId === null && recording.pendingBlob) clearPendingRecording();

    recording.starting = true;
    updateRecordingUI();
    let stream = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks = [];
      const recorder = new MediaRecorder(stream);
      recording.recorder = recorder;
      recording.stream = stream;
      recording.targetId = targetId;
      recording.lang = lang;
      recording.active = true;
      recording.starting = false;
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size) chunks.push(event.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
        stream.getTracks().forEach((track) => track.stop());
        recording.recorder = null;
        recording.stream = null;
        recording.active = false;
        recording.targetId = null;
        recording.lang = null;
        if (targetId) {
          saveRecordingForItem(targetId, blob, lang).catch(() => window.alert(TEXT[lang].recordingSaveError));
        } else {
          if (recording.pendingUrl) URL.revokeObjectURL(recording.pendingUrl);
          recording.pendingBlob = blob;
          recording.pendingUrl = URL.createObjectURL(blob);
        }
        updateRecordingUI();
      };
      recorder.onerror = () => {
        recorder.onstop = null;
        stream.getTracks().forEach((track) => track.stop());
        recording.recorder = null;
        recording.stream = null;
        recording.active = false;
        recording.targetId = null;
        recording.lang = null;
        updateRecordingUI();
        window.alert(TEXT[lang].recordingStartError);
      };
      recorder.start();
    } catch (error) {
      if (stream) stream.getTracks().forEach((track) => track.stop());
      recording.recorder = null;
      recording.stream = null;
      recording.active = false;
      recording.targetId = null;
      recording.lang = null;
      window.alert(TEXT[lang].recordingStartError);
    } finally {
      recording.starting = false;
      updateRecordingUI();
    }
  }

  function stopRecording() {
    if (recording.recorder && recording.recorder.state !== "inactive") recording.recorder.stop();
  }

  // --- Khata (ledger) ------------------------------------------------------
  async function addToKhata(lang) {
    if (savingKhata) return;
    if (isRecording()) {
      window.alert(TEXT[lang].recordingStopFirst);
      return;
    }
    if (recording.starting) {
      window.alert(TEXT[lang].recordingStopFirst);
      return;
    }
    const ref = refs[lang];
    const crop = currentCrop(lang);
    const weight = parseFloat(ref.weight.value);
    const rate = parseFloat(ref.rate.value);
    if (!crop || !Number.isFinite(weight) || !Number.isFinite(rate) || !(weight > 0) || !(rate >= 0)) {
      window.alert(TEXT[lang].invalid);
      return;
    }

    savingKhata = true;
    updateRecordingUI();
    try {
      const totals = calculateTotals(lang);
      const id = Date.now() + "-" + Math.random().toString(36).slice(2, 7);
      const item = {
        id,
        cropId: crop.id,
        name: crop.name,
        urdu: crop.urdu,
        icon: crop.icon,
        weight,
        wUnit: ref.weightUnit.value,
        rate,
        rUnit: ref.rateUnit.value,
        cutRate: totals.cutRate,
        cutPer: totals.cutPer,
        grossTotal: Math.round(totals.grossTotal),
        cutTotal: Math.round(totals.cutTotal),
        total: Math.round(totals.netTotal),
        hasRecording: false
      };
      khataItems.push(item);
      if (recording.pendingBlob) {
        try {
          await putRecording(id, recording.pendingBlob);
          item.hasRecording = true;
        } catch (error) {
          window.alert(TEXT[lang].recordingSaveError);
        }
        clearPendingRecording();
      }
      saveKhata();
      renderAll();
      switchView("khata");
    } finally {
      savingKhata = false;
      updateRecordingUI();
    }
  }

  function updateDeleteDialog(lang) {
    if (!deleteDialog) return;
    const all = pendingDeletion && pendingDeletion.all;
    deleteDialog.lang = lang;
    deleteDialog.dir = lang === "ur" ? "rtl" : "ltr";
    const title = deleteDialog.querySelector('[data-role="delete-dialog-title"]');
    const message = deleteDialog.querySelector('[data-role="delete-dialog-message"]');
    const confirmButton = deleteDialog.querySelector('[data-action="confirm-delete"]');
    const cancelButton = deleteDialog.querySelector('[data-action="cancel-delete"]');
    if (title) title.textContent = all ? TEXT[lang].deleteAllTitle : TEXT[lang].deleteTitle;
    if (message) message.textContent = all ? TEXT[lang].deleteAllConfirm : TEXT[lang].deleteConfirm;
    if (confirmButton) confirmButton.textContent = TEXT[lang].confirmDelete;
    if (cancelButton) cancelButton.textContent = TEXT[lang].cancel;
  }

  function requestSoftDelete(ids, all, lang) {
    const uniqueIds = [...new Set(ids)];
    if (!uniqueIds.length) return;
    const language = lang || state.language;
    if (isRecording() || recording.starting) {
      window.alert(TEXT[language].recordingStopFirst);
      return;
    }

    pendingDeletion = { ids: uniqueIds, all: Boolean(all) };
    updateDeleteDialog(language);
    if (deleteDialog && typeof deleteDialog.showModal === "function") {
      try {
        deleteDialog.showModal();
        return;
      } catch (e) {
        // Older browsers can fall back to the native confirmation dialog.
      }
    }

    const message = all ? TEXT[language].deleteAllConfirm : TEXT[language].deleteConfirm;
    let confirmed = false;
    try {
      confirmed = typeof window.confirm === "function" && window.confirm(message);
    } catch (e) {
      confirmed = false;
    }
    pendingDeletion = null;
    if (confirmed) softDelete(uniqueIds);
  }

  function finishDeleteConfirmation(confirmed) {
    const request = pendingDeletion;
    if (!request) return;
    pendingDeletion = null;
    if (deleteDialog && deleteDialog.open && typeof deleteDialog.close === "function") {
      deleteDialog.close();
    }
    if (confirmed) softDelete(request.ids);
  }

  function softDelete(ids) {
    const idSet = new Set(ids);
    const moving = khataItems.filter((item) => idSet.has(item.id));
    if (!moving.length) return;
    const deletedAt = Date.now();
    khataItems = khataItems.filter((item) => !idSet.has(item.id));
    moving.forEach((item) => {
      deletedItems = deletedItems.filter((deleted) => deleted.id !== item.id);
      deletedItems.push(Object.assign({}, item, { deletedAt }));
    });
    saveKhata();
    saveDeleted();
    renderAll();
    Object.keys(sections).forEach((lang) => setDeletedPanelOpen(lang, true));
  }

  function removeItem(id, lang) {
    requestSoftDelete([id], false, lang);
  }

  function clearKhata(lang) {
    if (!khataItems.length) return;
    requestSoftDelete(khataItems.map((item) => item.id), true, lang);
  }

  function restoreItem(id) {
    if (isRecording() || recording.starting) {
      window.alert(TEXT[state.language].recordingStopFirst);
      return;
    }
    const purged = purgeExpiredDeleted();
    const index = deletedItems.findIndex((item) => item.id === id);
    if (index < 0 || khataItems.some((item) => item.id === id)) {
      if (purged) renderAll();
      return;
    }
    const item = deletedItems[index];
    deletedItems.splice(index, 1);
    delete item.deletedAt;
    khataItems.push(item);
    saveKhata();
    saveDeleted();
    renderAll();
  }

  function purgeExpiredDeleted() {
    const now = Date.now();
    const expired = deletedItems.filter((item) => now - Number(item.deletedAt) >= RETENTION_MS);
    if (!expired.length) return false;
    const expiredIds = new Set(expired.map((item) => item.id));
    deletedItems = deletedItems.filter((item) => !expiredIds.has(item.id));
    saveDeleted();
    // Audio is deleted only after the 30-day retention period, not on soft delete.
    expired.forEach((item) => deleteRecording(item.id).catch(() => {}));
    return true;
  }

  function createKhataItem(item, lang, isDeleted) {
    const crop = cropById(item.cropId);
    const name = localizedCropName(crop, lang, item);
    const icon = crop ? crop.icon : item.icon || "🌾";
    const weight = Number(item.weight) || 0;
    const rate = Number(item.rate) || 0;
    const total = Number(item.total) || 0;
    const grossTotal = item.grossTotal === undefined ? total : Number(item.grossTotal) || 0;
    const cutTotal = Number(item.cutTotal) || 0;
    const hasCut = cutTotal > 0;
    const hasRecording = Boolean(item.hasRecording);
    const weightLabel = `${formatNumber(weight)} ${unitName(item.wUnit || "kg", lang)}`;
    const rateLabel = formatRate(rate, item.rUnit || "maund", lang);
    const cutLabel = hasCut
      ? `${lang === "ur" ? "کل قیمت" : "Gross"} ${formatPKR(grossTotal, lang)} · ${lang === "ur" ? "کاٹ" : "Cut"} ${formatPKR(cutTotal, lang)}`
      : "";
    const amountLabel = hasCut ? (lang === "ur" ? "خالص " : "Net ") : "";
    const audio = hasRecording ? `<audio data-audio-id="${item.id}" data-ready="false" hidden></audio>` : "";
    const playbackControls = hasRecording ? `
      <div class="voice-playback-actions">
        <button class="btn btn-play-voice kh-voice-button" type="button" data-action="play-voice" data-id="${item.id}">${TEXT[lang].playVoice}</button>
        <button class="btn btn-stop-voice kh-voice-button" type="button" data-action="stop-voice" data-id="${item.id}">${TEXT[lang].stop}</button>
      </div>` : "";
    const recordControl = !isDeleted && !hasRecording
      ? `<button class="btn btn-voice kh-voice-button" type="button" data-action="record-item" data-id="${item.id}">${TEXT[lang].addVoice}</button>`
      : "";
    const recordingControls = (hasRecording || recordControl)
      ? `<div class="kh-recording">${audio}${playbackControls}${recordControl}</div>`
      : "";
    const deletedMeta = isDeleted
      ? `<div class="kh-deleted-meta">${TEXT[lang].deletedOn} ${formatDeletedDate(item.deletedAt, lang)} · ${retentionLabel(item.deletedAt, lang)}</div>`
      : "";
    const action = isDeleted
      ? `<button class="kh-restore" type="button" data-action="restore-item" data-id="${item.id}">${TEXT[lang].restore}</button>`
      : `<button class="kh-remove" type="button">🗑</button>`;
    const li = document.createElement("li");
    li.className = isDeleted ? "khata-item deleted-item" : "khata-item";
    li.innerHTML = `
      <span class="kh-icon">${icon}</span>
      <div class="kh-main">
        <div class="kh-name">${name}</div>
        <div class="kh-sub">${weightLabel} · ${rateLabel}${cutLabel ? ` · ${cutLabel}` : ""}</div>
        ${deletedMeta}
        ${recordingControls}
      </div>
      <div class="kh-amount">${amountLabel}${formatPKR(total, lang)}</div>
      ${action}
    `;
    if (!isDeleted) {
      const removeButton = li.querySelector(".kh-remove");
      removeButton.title = TEXT[lang].remove;
      removeButton.setAttribute("aria-label", TEXT[lang].remove);
      removeButton.addEventListener("click", () => removeItem(item.id, lang));
    }
    return li;
  }

  function renderKhata(lang) {
    const ref = refs[lang];
    const hasItems = khataItems.length > 0;
    ref.khataCount.textContent = khataItems.length;
    ref.khataEmpty.hidden = hasItems;
    ref.grandTotal.hidden = !hasItems;
    ref.khataList.innerHTML = "";
    if (ref.clearKhata) ref.clearKhata.disabled = !hasItems || savingKhata || isRecording() || recording.starting;
    if (!hasItems) return;

    let grand = 0;
    khataItems.forEach((item) => {
      grand += Number(item.total) || 0;
      ref.khataList.appendChild(createKhataItem(item, lang, false));
    });
    ref.grandTotalAmount.textContent = formatPKR(grand, lang);
  }

  function setDeletedPanelOpen(lang, open) {
    const ref = refs[lang];
    if (!ref.deletedPanel || !ref.deletedToggle) return;
    ref.deletedPanel.hidden = !open;
    ref.deletedToggle.setAttribute("aria-expanded", open ? "true" : "false");
  }

  function renderDeletedKhata(lang) {
    const ref = refs[lang];
    if (!ref.deletedList) return;
    if (ref.deletedCount) ref.deletedCount.textContent = deletedItems.length;
    if (ref.deletedEmpty) ref.deletedEmpty.hidden = deletedItems.length > 0;
    ref.deletedList.innerHTML = "";
    deletedItems.forEach((item) => ref.deletedList.appendChild(createKhataItem(item, lang, true)));
  }

  function renderRateGuide(lang) {
    refs[lang].rateGuide.innerHTML = (window.CROPS || [])
      .map((crop) => {
        const name = lang === "ur" ? crop.urdu : crop.name;
        const fixed = getCropRate(crop);
        return `<div class="guide-row"><span>${crop.icon} ${name}</span><span>${formatRate(fixed.rate, fixed.unit, lang)}</span></div>`;
      })
      .join("");
  }

  function renderAll() {
    revokeAudioPlayers();
    Object.keys(sections).forEach((lang) => {
      renderKhata(lang);
      renderDeletedKhata(lang);
      renderRateGuide(lang);
    });
    updateRecordingUI();
    loadAudioPlayers().catch(() => {});
  }

  // --- Navigation and language --------------------------------------------
  function switchView(view) {
    if (view === "cut") view = "calc";
    if (view === "home") view = "khata";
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
    });
  }

  function switchLanguage(lang) {
    if (!sections[lang]) return;
    if (pickerState) closeOptionPicker(false);
    if (settingsDialog && (settingsDialog.hasAttribute("open") || settingsDialog.open)) closeSettings();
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
    updateRecordingUI();
    if (pendingDeletion) updateDeleteDialog(lang);
    switchView(state.view);
  }

  // --- Wire up -------------------------------------------------------------
  function setupSection(lang) {
    const ref = refs[lang];
    if (ref.settingsButton) ref.settingsButton.addEventListener("click", () => openSettings(lang));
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
      ref.rate.dataset.lockedCrop = "custom";
      recalc(lang);
      recalcCut(lang);
    });
    if (ref.cutRate && ref.cutPer) {
      ref.cutRate.addEventListener("input", () => recalcCut(lang));
      ref.cutPer.addEventListener("change", () => recalcCut(lang));
    }
    if (ref.addKhata) ref.addKhata.addEventListener("click", () => switchView("calc"));
    if (ref.recordCalculation) ref.recordCalculation.addEventListener("click", () => startRecording(lang, null));
    if (ref.playRecording) ref.playRecording.addEventListener("click", () => playVoiceButton(ref.playRecording, lang));
    if (ref.stopRecording) ref.stopRecording.addEventListener("click", stopVoice);
    if (ref.clearRecording) ref.clearRecording.addEventListener("click", () => clearPendingRecording(true));
    if (ref.khataList) {
      ref.khataList.addEventListener("click", (event) => {
        const playButton = event.target.closest ? event.target.closest('[data-action="play-voice"]') : null;
        if (playButton) {
          playVoiceButton(playButton, lang);
          return;
        }
        const stopButton = event.target.closest ? event.target.closest('[data-action="stop-voice"]') : null;
        if (stopButton) {
          stopVoice();
          return;
        }
        const button = event.target.closest ? event.target.closest('[data-action="record-item"]') : null;
        if (!button) return;
        if (isRecording() && recording.targetId === button.dataset.id) stopVoice();
        else startRecording(lang, button.dataset.id);
      });
    }
    if (ref.deletedToggle && ref.deletedPanel) {
      ref.deletedToggle.addEventListener("click", () => {
        setDeletedPanelOpen(lang, ref.deletedPanel.hidden);
      });
    }
    if (ref.deletedList) {
      ref.deletedList.addEventListener("click", (event) => {
        const playButton = event.target.closest ? event.target.closest('[data-action="play-voice"]') : null;
        if (playButton) {
          playVoiceButton(playButton, lang);
          return;
        }
        const stopButton = event.target.closest ? event.target.closest('[data-action="stop-voice"]') : null;
        if (stopButton) {
          stopVoice();
          return;
        }
        const button = event.target.closest ? event.target.closest('[data-action="restore-item"]') : null;
        if (button) restoreItem(button.dataset.id);
      });
    }
    ref.addToKhata.addEventListener("click", () => addToKhata(lang));
    ref.clearKhata.addEventListener("click", () => clearKhata(lang));
    sections[lang].querySelectorAll(".tab[data-view]").forEach((tab) => {
      tab.addEventListener("click", () => switchView(tab.dataset.view));
    });
  }

  function setupDialogs() {
    document.querySelectorAll('[data-action="close-picker"]').forEach((button) => {
      button.addEventListener("click", () => closeOptionPicker());
    });
    document.querySelectorAll('[data-action="close-settings"], [data-action="cancel-settings"]').forEach((button) => {
      button.addEventListener("click", closeSettings);
    });
    const saveButton = settingsDialog && settingsDialog.querySelector('[data-action="save-settings"]');
    if (saveButton) {
      saveButton.addEventListener("click", () => {
        saveSettings(settingsDialog.lang === "ur" ? "ur" : "en");
      });
    }

    if (cropPicker) {
      cropPicker.addEventListener("cancel", (event) => {
        event.preventDefault();
        closeOptionPicker();
      });
      cropPicker.addEventListener("close", () => {
        if (!cropPicker.hasAttribute("open")) clearPickerState();
      });
      cropPicker.addEventListener("click", (event) => {
        if (event.target === cropPicker) closeOptionPicker();
      });
      const list = cropPicker.querySelector('[data-role="picker-list"]');
      if (list) {
        list.addEventListener("keydown", (event) => {
          const buttons = Array.from(list.querySelectorAll(".picker-option"));
          if (!buttons.length) return;
          if (event.key === "Escape") {
            event.preventDefault();
            closeOptionPicker();
            return;
          }
          let index = buttons.indexOf(document.activeElement);
          if (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Home" || event.key === "End") {
            event.preventDefault();
            if (event.key === "Home") index = 0;
            else if (event.key === "End") index = buttons.length - 1;
            else if (event.key === "ArrowDown") index = (Math.max(0, index) + 1) % buttons.length;
            else index = (Math.max(0, index) - 1 + buttons.length) % buttons.length;
            buttons[index].focus();
          }
        });
      }
    }

    if (settingsDialog) {
      settingsDialog.addEventListener("cancel", (event) => {
        event.preventDefault();
        closeSettings();
      });
      settingsDialog.addEventListener("click", (event) => {
        if (event.target === settingsDialog) closeSettings();
      });
    }
  }

  function setupDeleteDialog() {
    if (!deleteDialog) return;
    const confirmButton = deleteDialog.querySelector('[data-action="confirm-delete"]');
    const cancelButton = deleteDialog.querySelector('[data-action="cancel-delete"]');
    if (confirmButton) confirmButton.addEventListener("click", () => finishDeleteConfirmation(true));
    if (cancelButton) cancelButton.addEventListener("click", () => finishDeleteConfirmation(false));
    deleteDialog.addEventListener("cancel", () => { pendingDeletion = null; });
    deleteDialog.addEventListener("close", () => { pendingDeletion = null; });
    updateDeleteDialog(state.language);
  }

  function init() {
    cacheRefs();
    // Expired records are removed on startup, even if the app was closed for
    // longer than the retention period.
    purgeExpiredDeleted();
    setupDialogs();
    setupDeleteDialog();
    Object.keys(sections).forEach((lang) => {
      populateCrops(lang);
      setupCustomSelects(lang);
      setDefaultRate(lang);
      recalc(lang);
      recalcCut(lang);
      setupSection(lang);
    });
    renderAll();
    switchView("khata");
    document.querySelectorAll(".language-button").forEach((button) => {
      button.addEventListener("click", () => switchLanguage(button.dataset.language));
    });
    switchLanguage(savedLanguage());
    window.setInterval(() => {
      if (purgeExpiredDeleted()) renderAll();
    }, 60 * 60 * 1000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
