/* Khata — Crop Price Calculator (Pakistan)
 * Vanilla JS, no build step required.
 * English and Urdu share the same Khata ledger and voice recordings.
 */
(function () {
  "use strict";

  const KG_PER = { kg: 1, maund: 40, ton: 1000 };
  const STORAGE_KEY = "khata.items.v1";
  const DELETED_STORAGE_KEY = "khata.deleted.v1";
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
      stop: "■ Stop",
      clearRecording: "🗑 Remove",
      addVoice: "🎤 Add voice",
      replaceVoice: "🎤 Replace voice",
      recordingUnsupported: "Voice recording is not supported in this browser.",
      recordingStartError: "Could not access the microphone. Please allow microphone access and try again.",
      recordingStopFirst: "Please stop the voice recording before saving.",
      recordingSaveError: "The voice recording could not be saved.",
      recordingStarting: "Requesting microphone access…",
      recordingActive: "Recording… tap Stop when finished.",
      recordingForItem: "Recording for this Khata entry…",
      recordingReady: "Recording ready. Save Khata to store it with this entry."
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
      stop: "■ روکیں",
      clearRecording: "🗑 ہٹائیں",
      addVoice: "🎤 آواز شامل کریں",
      replaceVoice: "🎤 آواز دوبارہ ریکارڈ کریں",
      recordingUnsupported: "اس براؤزر میں آواز کی ریکارڈنگ دستیاب نہیں ہے۔",
      recordingStartError: "مائیکروفون تک رسائی ممکن نہیں ہوئی۔ اجازت دے کر دوبارہ کوشش کریں۔",
      recordingStopFirst: "محفوظ کرنے سے پہلے آواز کی ریکارڈنگ روکیں۔",
      recordingSaveError: "آواز کی ریکارڈنگ محفوظ نہیں ہو سکی۔",
      recordingStarting: "مائیکروفون تک رسائی مانگی جا رہی ہے…",
      recordingActive: "ریکارڈنگ جاری ہے… مکمل ہونے پر روکیں۔",
      recordingForItem: "اس کھاتے کے لیے ریکارڈنگ جاری ہے…",
      recordingReady: "ریکارڈنگ تیار ہے۔ کھاتا محفوظ کرتے وقت یہ اس کے ساتھ محفوظ ہوگی۔"
    }
  };

  const state = { language: "en", view: "khata" };
  const refs = {};
  let khataItems = loadKhata();
  let deletedItems = loadDeleted();
  let savingKhata = false;
  let pendingDeletion = null;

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
    updateRateHint(toLang);
    recalc(toLang);
    recalcCut(toLang);
  }

  // --- Voice recording controls -------------------------------------------
  function isRecording() {
    return recording.active;
  }

  function updateRecordingUI() {
    const busy = isRecording() || recording.starting;
    Object.keys(sections).forEach((lang) => {
      const ref = refs[lang];
      if (ref.recordCalculation) {
        ref.recordCalculation.textContent = TEXT[lang].record;
        ref.recordCalculation.disabled = busy;
      }
      if (ref.stopRecording) {
        ref.stopRecording.textContent = TEXT[lang].stop;
        ref.stopRecording.disabled = !isRecording();
      }
      if (ref.clearRecording) {
        ref.clearRecording.textContent = TEXT[lang].clearRecording;
        ref.clearRecording.disabled = busy || !recording.pendingBlob;
      }
      if (ref.addToKhata) ref.addToKhata.disabled = savingKhata || busy;
      if (ref.clearKhata) ref.clearKhata.disabled = savingKhata || busy || !khataItems.length;
      if (ref.recordingStatus) {
        if (recording.starting) ref.recordingStatus.textContent = TEXT[lang].recordingStarting;
        else if (isRecording()) ref.recordingStatus.textContent = recording.targetId ? TEXT[lang].recordingForItem : TEXT[lang].recordingActive;
        else if (recording.pendingBlob) ref.recordingStatus.textContent = TEXT[lang].recordingReady;
        else ref.recordingStatus.textContent = "";
      }
      if (ref.recordingPreview) {
        if (recording.pendingUrl) {
          if (ref.recordingPreview.getAttribute("src") !== recording.pendingUrl) ref.recordingPreview.src = recording.pendingUrl;
          ref.recordingPreview.hidden = false;
        } else {
          ref.recordingPreview.hidden = true;
          ref.recordingPreview.removeAttribute("src");
        }
      }
      if (ref.khataList) {
        ref.khataList.querySelectorAll('[data-action="record-item"]').forEach((button) => {
          const item = khataItems.find((entry) => entry.id === button.dataset.id);
          const activeForItem = isRecording() && recording.targetId === button.dataset.id;
          button.disabled = busy && !activeForItem;
          button.textContent = activeForItem
            ? TEXT[lang].stop
            : item && item.hasRecording
              ? TEXT[lang].replaceVoice
              : TEXT[lang].addVoice;
        });
        ref.khataList.querySelectorAll(".kh-remove").forEach((button) => {
          button.disabled = savingKhata || busy;
        });
      }
      if (ref.deletedList) {
        ref.deletedList.querySelectorAll(".kh-restore").forEach((button) => {
          button.disabled = savingKhata || busy;
        });
      }
    });
    document.querySelectorAll(".language-button").forEach((button) => {
      button.disabled = busy;
    });
  }

  function clearPendingRecording() {
    if (isRecording()) return;
    if (recording.pendingUrl) URL.revokeObjectURL(recording.pendingUrl);
    recording.pendingBlob = null;
    recording.pendingUrl = null;
    updateRecordingUI();
  }

  async function saveRecordingForItem(id, blob) {
    await putRecording(id, blob);
    const item = khataItems.find((entry) => entry.id === id);
    if (item) {
      item.hasRecording = true;
      saveKhata();
      renderAll();
    }
  }

  function revokeAudioPlayers() {
    document.querySelectorAll("audio[data-audio-id]").forEach((audio) => {
      const url = audioUrls.get(audio);
      if (url) {
        URL.revokeObjectURL(url);
        audioUrls.delete(audio);
      }
      audio.removeAttribute("src");
    });
  }

  async function loadAudioPlayers() {
    const jobs = [];
    document.querySelectorAll("audio[data-audio-id]").forEach((audio) => {
      const id = audio.dataset.audioId;
      jobs.push((async () => {
        try {
          const blob = await getRecording(id);
          // The list may have been rerendered while IndexedDB was reading.
          if (!blob || !audio.isConnected || !URL.createObjectURL) return;
          const oldUrl = audioUrls.get(audio);
          if (oldUrl) URL.revokeObjectURL(oldUrl);
          const url = URL.createObjectURL(blob);
          audioUrls.set(audio, url);
          audio.src = url;
          audio.hidden = false;
        } catch (e) {
          audio.hidden = true;
        }
      })());
    });
    await Promise.all(jobs);
  }

  async function startRecording(lang, targetId) {
    if (isRecording()) {
      if (targetId && recording.targetId === targetId) stopRecording();
      return;
    }
    if (recording.starting) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
      window.alert(TEXT[lang].recordingUnsupported);
      return;
    }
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
          saveRecordingForItem(targetId, blob).catch(() => window.alert(TEXT[lang].recordingSaveError));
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
    const voiceLabel = hasRecording ? TEXT[lang].replaceVoice : TEXT[lang].addVoice;
    const audio = hasRecording ? `<audio controls data-audio-id="${item.id}" hidden></audio>` : "";
    const recordingControls = isDeleted
      ? (hasRecording ? `<div class="kh-recording">${audio}</div>` : "")
      : `<div class="kh-recording">${audio}<button class="kh-voice-button" type="button" data-action="record-item" data-id="${item.id}">${voiceLabel}</button></div>`;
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
        return `<div class="guide-row"><span>${crop.icon} ${name}</span><span>${formatRate(crop.ratePerMaund, "maund", lang)}</span></div>`;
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
    if (ref.addKhata) ref.addKhata.addEventListener("click", () => switchView("calc"));
    if (ref.recordCalculation) ref.recordCalculation.addEventListener("click", () => startRecording(lang, null));
    if (ref.stopRecording) ref.stopRecording.addEventListener("click", stopRecording);
    if (ref.clearRecording) ref.clearRecording.addEventListener("click", clearPendingRecording);
    if (ref.khataList) {
      ref.khataList.addEventListener("click", (event) => {
        const button = event.target.closest ? event.target.closest('[data-action="record-item"]') : null;
        if (!button) return;
        if (isRecording() && recording.targetId === button.dataset.id) stopRecording();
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
    setupDeleteDialog();
    Object.keys(sections).forEach((lang) => {
      populateCrops(lang);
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
