/**
 * Tender pricing flow (تسعير المناقصات).
 * Sample data stands in for the API; every row's markup lives in the page's <template> elements.
 */
document.addEventListener("DOMContentLoaded", () => {
  const $ = (id) => document.getElementById(id);
  if (!$("tpWorkspace")) return;

  /* ---------- Rules ---------- */
  const VAT = 0.15;
  const MAX_FILES = 10;
  const MAX_SIZE = 30 * 1024 * 1024;
  const FILE_TYPES = /\.(pdf|xlsx|xls|csv|docx|png|jpe?g|webp)$/i;
  const NO_SOURCE = "لم يتوفر مصدر سعر متوافق مع مواصفات ووحدة البند.";

  const STATUS = {
    draft: ["مسودة", "badge-draft"],
    review: ["مراجعة البنود", "prim-opacity-outlined"],
    running: ["قيد التنفيذ", "prim-opacity-outlined"],
    ready: ["النتائج جاهزة", "prim-opacity-outlined"],
    completed: ["مكتمل", "badge-success"],
    partial: ["مكتمل جزئياً", "badge-reviewed"],
    failed: ["تعذر الإكمال", "badge-rejected"],
    stopped: ["متوقف", "badge-ended"],
    waiting: ["في الانتظار", "prim-opacity-outlined"],
    queued: ["جاهز للاستخراج", "prim-opacity-outlined"],
    priced: ["مسعّر", "badge-success"],
    manual: ["سعر يدوي", "prim-opacity-outlined"],
    check: ["يحتاج مراجعة", "badge-reviewed"],
    unpriced: ["غير مسعّر", "badge-ended"],
    excluded: ["مستبعد من الإجمالي", "badge-ended"],
  };

  /* ---------- Sample data ---------- */
  const source = (name, price, url = "#", partialScope = false) => ({ name, price, url, partialScope });
  const PRICES = {
    "توريد وتركيب مكيفات سبليت 18000 وحدة": [
      source("مصدر أسعار السوق", 2850),
      source("تقرير أسعار محلي", 3060),
      source("منصة بيانات الأسعار", 3270),
      source("قاعدة بيانات الموردين", 3420, ""),
    ],
    "توريد كراسي مكتبية هيدروليك": [
      source("مصدر أسعار السوق", 420),
      source("منصة بيانات الأسعار", 470),
      source("قاعدة بيانات الموردين", 640, ""),
    ],
    "توريد وتركيب نقاط شبكة": [source("تقرير أسعار محلي", 180, "#", true)],
  };
  const item = (num, name, desc, unit, qty) => ({ num, name, desc, unit, qty });
  const sampleItems = () => [
    item("001", "توريد وتركيب مكيفات سبليت 18000 وحدة", "تبريد 18000 BTU مع توصيلات معتمدة.", "حبة", 12),
    item("002", "توريد كراسي مكتبية هيدروليك", "مقاعد مكتب قابلة للتعديل مع دعم قطني.", "حبة", 25),
    item("003", "توريد وتركيب نقاط شبكة", "Gigabit مع توصيلات معتمدة.", "عدد", 48),
    item("004", "أعمال تجهيز غرفة الخوادم", "", "مقطوعية", 1),
  ];
  const price = (items) =>
    items.forEach((i) => {
      i.sources = PRICES[i.name] || [];
      i.done = true;
    });
  const priced = (items) => (price(items), items);
  const sampleFiles = (status) => [
    { kind: "جدول الكميات", name: "جدول_الكميات_المرحلة_الأولى.xlsx", size: 880640, status },
    { kind: "كراسة شروط", name: "كراسة_الشروط_الفنية.pdf", size: 2516582, status },
  ];

  const requests = [
    { name: "توريد وتجهيز البنية التقنية لمقر الوزارة", date: "22/12/2026، 10:14 م", today: true, status: "ready", source: "files",
      files: sampleFiles("completed"), items: priced(sampleItems()), version: 1,
      jobs: [["تسعير", "partial", "22/12/2026، 10:12 م"], ["استخراج البنود", "completed", "22/12/2026، 10:05 م"]] },
    { name: "توريد أجهزة حاسب", date: "22/12/2026، 9:41 م", today: true, status: "review", source: "files",
      files: sampleFiles("completed"),
      items: [
        ...sampleItems().slice(1, 3),
        item("004", "توريد وتركيب نقاط شبكة", "Gigabit مع توصيلات معتمدة.", "عدد", 48),
      ],
      jobs: [["استخراج البنود", "completed", "22/12/2026، 9:40 م"]] },
    { name: "تأثيث مكاتب الإدارة", date: "22/12/2026، 8:20 م", today: true, status: "draft", source: "files", files: [], items: [], jobs: [] },
    { name: "أجهزة شبكات وملحقاتها", date: "20/12/2026، 1:30 م", status: "failed", source: "manual", files: [],
      items: sampleItems().map((i, n) => (n < 2 ? priced([i])[0] : i)),
      jobs: [["تسعير", "failed", "20/12/2026، 1:30 م"]] },
    { name: "مشروع تشغيل وصيانة", date: "18/12/2026، 11:05 ص", status: "completed", source: "manual", files: [],
      items: priced(sampleItems().slice(0, 2)), version: 3,
      jobs: [["تسعير", "completed", "18/12/2026، 11:02 ص"]] },
  ];

  let used = 1;
  let dailyLimit = 3; // null = no daily limit
  let current = null;
  let timer = 0;

  /* ---------- Helpers ---------- */
  const money = (n) => `${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ر.س`;
  const amount = (n) => n.toLocaleString("en-US", { maximumFractionDigits: 2 });
  const now = () =>
    new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
      timeZone: "Asia/Riyadh", day: "numeric", month: "numeric", year: "numeric", hour: "numeric", minute: "2-digit",
    }).format(new Date());
  const fileSize = (b) => (b < 1048576 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1048576).toFixed(1)} MB`);
  const show = (el, on) => el.classList.toggle("d-none", !on);

  /** Clone a template and fill its slots. Empty slots are removed. */
  function row(tplId, values, status) {
    const el = $(tplId).content.firstElementChild.cloneNode(true);
    el.querySelectorAll("[data-f]").forEach((slot) => {
      const value = values[slot.dataset.f];
      if (value === "" || value == null) {
        if (slot.tagName === "TD") slot.textContent = "—";
        else slot.remove();
      } else slot.textContent = value;
    });
    const badge = el.querySelector("[data-badge]");
    if (badge && status) {
      badge.textContent = STATUS[status][0];
      badge.classList.add(STATUS[status][1]);
    }
    return el;
  }

  function emptyRow(columns, text) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = columns;
    td.className = "text-center text-gray fz-12 py-4";
    td.textContent = text;
    tr.append(td);
    return tr;
  }

  /** One note for the page. `near` puts it beside the control that caused it; without it, it sits on top. */
  function message(text, { near = null, ...options } = {}) {
    const box = $("tpMessage");
    if (near) near.before(box);
    else $("tpMessageHome").after(box);
    TrsyatFeedback.note(box, { text, ...options });
    if (text) TrsyatFeedback.reveal(box);
  }
  /** The action row of the open step. */
  const actions = () => [...document.querySelectorAll("#tpWorkspace .spg-wizard-actions")].find((e) => e.offsetParent);
  const atUpload = (text, type) => message(text, { type, near: $("tpFilesHeading") });

  function requireText(input) {
    const ok = Boolean(input.value.trim());
    input.classList.toggle("is-invalid", !ok);
    if (!ok) input.focus();
    return ok;
  }

  const modal = (id) => bootstrap.Modal.getOrCreateInstance($(id));

  /* ---------- Pricing maths ---------- */
  function itemPrice(i) {
    if (i.manual) return { low: i.manual, avg: i.manual, high: i.manual, status: "manual" };
    if (!i.sources?.length) return { status: "unpriced" };
    const p = i.sources.map((s) => s.price);
    return {
      low: Math.min(...p),
      avg: p.reduce((a, b) => a + b, 0) / p.length,
      high: Math.max(...p),
      status: i.sources.every((s) => s.partialScope) ? "check" : "priced",
    };
  }
  const total = (key) => current.items.reduce((sum, i) => sum + (itemPrice(i)[key] || 0) * i.qty, 0);

  /* ---------- Navigation ---------- */
  const path = (n) => {
    const manual = current?.source === "manual";
    if (n === 2 || n === 3) return manual ? "tp-step-manual" : `tp-step-${n}`;
    return `tp-step-${n}${manual && n > 3 ? "-manual" : ""}`;
  };
  function go(n) {
    const hash = `#${n ? path(n) : "tp-welcome"}`;
    if (location.hash === hash) render();
    else location.hash = hash;
  }
  const STEP_OF = { draft: 1, review: 3, waiting: 4, running: 4, failed: 4, stopped: 4, ready: 5, completed: 6 };

  function open(request) {
    current = request;
    message("");
    resetForm();
    go(request.status === "review" && request.source === "manual" ? 2 : STEP_OF[request.status]);
  }

  function create(name) {
    const request = { name, date: now(), today: true, status: "draft", source: "files", files: [], items: [], jobs: [] };
    requests.unshift(request);
    open(request);
  }

  /* ---------- Rendering ---------- */
  function renderHistory() {
    const query = $("tpHistorySearch").value.trim();
    const list = $("tpHistoryList");
    list.replaceChildren();
    const groups = [["اليوم", true], ["سابقة", false]];
    groups.forEach(([label, today]) => {
      const matches = requests.filter((r) => Boolean(r.today) === today && r.name.includes(query));
      if (!matches.length) return;
      const title = document.createElement("div");
      title.className = "black-text fw-medium fz-12 mb-2";
      title.textContent = label;
      const box = document.createElement("div");
      box.className = "chat-list d-flex flex-column gap-2 mb-3";
      matches.forEach((r) => {
        const link = row("tpRequestTpl", { name: r.name, date: r.date }, r.status);
        link.title = r.name;
        if (r === current) {
          link.classList.add("active");
          link.setAttribute("aria-current", "true");
        }
        link.addEventListener("click", (e) => {
          e.preventDefault();
          open(r);
        });
        box.append(link);
      });
      list.append(title, box);
    });
    if (!list.children.length) {
      const p = document.createElement("p");
      p.className = "fz-12 text-gray text-center py-3 mb-0";
      p.textContent = "لا توجد طلبات مطابقة.";
      list.append(p);
    }
    show($("tpCurrentTender"), current);
    $("tpCurrentTenderName").textContent = current?.name || "";
    const label = document.querySelector("[data-history-label]");
    if (label) label.textContent = current?.name || "تسعيراتك السابقة";
    $("tpAllowance").textContent = dailyLimit
      ? `المستخدم اليوم: ${used} من ${dailyLimit} — توقيت السعودية`
      : "عمليات التسعير اليومية: بدون حد";
  }

  function renderFiles() {
    const body = $("tpFilesBody");
    $("tpFilesCount").textContent = current.files.length;
    body.replaceChildren(
      ...current.files.map((f) => {
        const tr = row("tpFileTpl", { kind: f.kind, name: f.name, type: f.name.split(".").pop().toUpperCase(), size: fileSize(f.size) }, f.status);
        tr.querySelector('[data-act="delete"]').addEventListener("click", () => askDeleteFile(f));
        return tr;
      })
    );
    if (!current.files.length) body.append(emptyRow(6, "لم تُضف ملفات بعد."));
    $("tpExtract").disabled = Boolean(current.extracting);
    $("tpExtractLabel").textContent = current.extracting ? "جارٍ استخراج البنود…" : "استخراج البنود";
  }

  const sameItem = (a, b) => a !== b && a.name === b.name && a.unit === b.unit;
  function renderItems() {
    let duplicates = 0;
    [["tpManualItemsTableBody", false], ["tpReviewBody", true]].forEach(([id, review]) => {
      const rows = current.items.map((i) => {
        const dup = review && current.items.some((o) => sameItem(i, o));
        if (dup) duplicates += 1;
        const tr = row("tpItemTpl", { ...i, desc: i.desc || "—", dup: dup ? "تكرار محتمل — راجعه" : "" });
        if (current.checked)
          Object.keys(LACKS).filter((k) => lacks(i)[k]).forEach((k) => {
            const add = Object.assign(document.createElement("button"), { type: "button", className: "tp-missing", textContent: LACKS[k] });
            add.addEventListener("click", (e) => (e.stopPropagation(), editItem(i)));
            tr.querySelector(`[data-f="${k}"]`).replaceChildren(add);
          });
        tr.classList.toggle("tp-manual-item-row-editing", !review && i === editing);
        tr.addEventListener("click", (e) => {
          const act = e.target.closest("[data-act]")?.dataset.act;
          if (act === "delete") {
            current.items.splice(current.items.indexOf(i), 1);
            if (i === editing) resetForm();
            itemsChanged();
          } else if (act && review) openItemModal(act === "edit" ? i : null, i);
          else if (act) fillForm(act === "edit" ? i : null, i);
        });
        return tr;
      });
      if (!rows.length) rows.push(emptyRow(6, review ? "أضف أول بند للبدء، أو ارفع جدول كميات." : "أضف أول بند للبدء."));
      $(id).replaceChildren(...rows);
    });
    $("tpManualItemsCount").textContent = current.items.length;
    $("tpReviewCount").textContent = current.items.length;
    show($("tpDuplicateNote"), duplicates);
  }

  function renderJob() {
    const all = current.items.length;
    const done = current.items.filter((i) => i.done).length;
    const status = STATUS[current.status] ? current.status : "running";
    const running = status === "running" || status === "waiting";
    const halted = status === "stopped" || status === "failed";
    const pct = all ? Math.round((done / all) * 100) : 0;
    $("tpJobTitle").textContent = { stopped: "التسعير الذكي متوقف", failed: "تعذر إكمال التسعير الذكي" }[status] || (running ? "جاري التسعير الذكي" : "اكتمل التسعير الذكي");
    show($("tpJobEllipsis"), running);
    show($("tpJobHint"), running);
    show($("tpJobHero").querySelector(".tp-smart-pricing-status"), running);
    $("tpJobHero").classList.toggle("is-idle", !running);
    $("tpJobCount").textContent = `تمت معالجة ${done} من ${all}`;
    $("tpJobPct").textContent = `${pct}%`;
    $("tpJobBar").style.width = `${pct}%`;
    $("tpJobProgress").setAttribute("aria-valuenow", pct);
    $("tpJobDone").textContent = done;
    $("tpJobLeft").textContent = all - done;
    $("tpJobStatus").textContent = halted || running ? STATUS[status][0] : STATUS.completed[0];
    show($("tpJobStop"), running);
    show($("tpJobRetry"), halted);
    show($("tpJobResults"), !running && done);
  }

  function renderResults() {
    const all = current.items.length;
    const missing = current.items.filter((i) => itemPrice(i).status === "unpriced");
    const partial = missing.length > 0;

    $("tpResultsLead").textContent = `تم تسعير ${all - missing.length} من ${all} بنداً${partial ? " — الإجمالي جزئي ولا يشمل البنود غير المسعرة." : "."}`;
    $("tpLow").textContent = money(total("low"));
    $("tpMid").textContent = money(total("avg"));
    $("tpHigh").textContent = money(total("high"));

    const notes = ["تقدير تكلفة مباشرة استرشادي قبل الضريبة، ولا يشمل تلقائياً الربح أو المصروفات العامة أو التمويل."];
    if (partial) notes.push("إجمالي جزئي؛ البنود الموضحة في قائمة المستبعد لم تدخل في الإجمالي.");
    document.querySelectorAll("[data-tp-notes]").forEach((box) =>
      box.replaceChildren(...notes.map((n) => Object.assign(document.createElement("p"), { textContent: n })))
    );

    $("tpResultsBody").replaceChildren(
      ...current.items.map((i) => {
        const p = itemPrice(i);
        const has = p.status !== "unpriced";
        const count = p.status === "manual" ? 0 : i.sources?.length || 0;
        const tr = row(
          "tpResultTpl",
          {
            name: i.name,
            reason: has ? "" : NO_SOURCE,
            qty: `${amount(i.qty)} ${i.unit}`,
            low: has ? amount(p.low) : "—",
            avg: has ? amount(p.avg) : "—",
            high: has ? amount(p.high) : "—",
            sources: count === 1 ? "مصدر واحد" : count === 2 ? "مصدران" : `${count} مصادر`,
            nosources: count ? "" : "—",
            action: has ? "تعديل السعر" : "سعّر يدوياً",
          },
          p.status
        );
        const sourcesBtn = tr.querySelector('[data-act="sources"]');
        if (count) sourcesBtn.addEventListener("click", () => openSources(i));
        else sourcesBtn.remove();
        tr.querySelector('[data-act="price"]').addEventListener("click", () => openPrice(i));
        return tr;
      })
    );

    /* step 6 */
    const net = total("avg");
    $("tpNet").textContent = money(net);
    $("tpVat").textContent = money(net * VAT);
    $("tpGross").textContent = money(net * (1 + VAT));
    show($("tpPartialNote"), partial);
    $("tpPartialNote").textContent = `تقرير جزئي: ${missing.length} من البنود المعروفة لم تدخل في الإجمالي. راجع ملاحظات اكتمال الاستخراج أدناه. يمكنك إنهاء الطلب وتنزيل التقرير؛ إدخال أسعارها يدوياً اختياري.`;
    $("tpSummaryBody").replaceChildren(
      ...current.items.map((i) => {
        const p = itemPrice(i);
        const has = p.status !== "unpriced";
        return row(
          "tpSummaryTpl",
          { name: i.name, qty: `${amount(i.qty)} ${i.unit}`, unitPrice: has ? money(p.avg) : "—", total: has ? money(p.avg * i.qty) : "—" },
          has ? p.status : "excluded"
        );
      })
    );
    show($("tpExcluded"), partial);
    $("tpExcludedList").replaceChildren(
      ...missing.map((i) => Object.assign(document.createElement("li"), { className: "mb-2", textContent: `${i.name} — ${NO_SOURCE}` }))
    );
    $("tpReportVersion").textContent = `إصدار التقرير: ${current.version || 1} · ${current.date} بتوقيت السعودية`;
    $("tpFinish").disabled = current.status === "completed";
  }

  function render() {
    renderHistory();
    const step = location.hash.startsWith("#tp-step-");
    show($("tpJobHistoryPanel"), step && current?.jobs.length);
    if (!current) return;
    renderFiles();
    renderItems();
    renderJob();
    renderResults();
    $("tpJobHistory").replaceChildren(...current.jobs.map(([type, status, date]) => row("tpJobTpl", { type, date }, status)));
  }

  /* ---------- Request ---------- */
  $("tpHistorySearch").addEventListener("input", renderHistory);
  const startFromWelcome = (e) => {
    e.preventDefault();
    const input = $("tpTenderName");
    if (!requireText(input)) return;
    create(input.value.trim());
    input.value = "";
  };
  $("tpWelcomeStart").addEventListener("click", startFromWelcome);
  $("tpTenderName").addEventListener("keydown", (e) => e.key === "Enter" && startFromWelcome(e));
  $("tpQuoteForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = $("tpQuoteModalTenderName");
    if (!requireText(input)) return;
    modal("tpQuoteRequestModal").hide();
    create(input.value.trim());
    input.value = "";
  });
  document.querySelectorAll("[data-tp-source]").forEach((card) =>
    card.addEventListener("click", () => {
      current.source = card.dataset.tpSource;
    })
  );
  document.querySelectorAll("[data-tp-download]").forEach((a) => a.addEventListener("click", (e) => e.preventDefault()));

  /* ---------- Files ---------- */
  function addFiles(list) {
    if (current.extracting) return atUpload("انتظر اكتمال المهمة الحالية قبل إضافة ملفات.", "info");
    const files = [...list];
    const bad = files.find((f) => !FILE_TYPES.test(f.name) || f.size > MAX_SIZE);
    if (bad) return atUpload(`ملف غير مدعوم أو حجمه يتجاوز 30 ميجابايت: ${bad.name}`);
    if (current.files.length + files.length > MAX_FILES) return atUpload("الحد الأقصى 10 ملفات في الدفعة.");
    const kind = $("tpFileKind").value === "Specs" ? "كراسة شروط" : "جدول الكميات";
    files.forEach((f) => current.files.push({ kind, name: f.name, size: f.size, status: "queued" }));
    message("");
    render();
  }
  $("tpFileInput").addEventListener("change", (e) => {
    addFiles(e.target.files);
    e.target.value = "";
  });
  const box = $("tpUploadBox");
  ["dragover", "dragleave", "drop"].forEach((type) =>
    box.addEventListener(type, (e) => {
      e.preventDefault();
      box.classList.toggle("dragover", type === "dragover");
      if (type === "drop") addFiles(e.dataTransfer.files);
    })
  );
  let fileToDelete = null;
  function askDeleteFile(f) {
    fileToDelete = f;
    $("tpDeleteFileName").textContent = f.name;
    modal("tpDeleteFileModal").show();
  }
  $("tpDeleteFileConfirm").addEventListener("click", () => {
    current.files = current.files.filter((f) => f !== fileToDelete);
    current.items = current.items.filter((i) => i.file !== fileToDelete);
    modal("tpDeleteFileModal").hide();
    itemsChanged();
  });

  $("tpExtract").addEventListener("click", () => {
    const request = current;
    const pending = request.files.filter((f) => f.status === "queued");
    if (!pending.length) return atUpload("أضف ملفاً للاستخراج أولاً.");
    message("");
    request.extracting = true;
    pending.forEach((f) => (f.status = "running"));
    render();
    setTimeout(() => {
      request.extracting = false;
      pending.forEach((f, n) => {
        f.status = "completed";
        (n ? sampleItems().slice(2, 3) : sampleItems()).forEach((i) => request.items.push({ ...i, num: String(request.items.length + 1).padStart(3, "0"), file: f }));
      });
      request.status = "review";
      request.jobs.unshift(["استخراج البنود", "completed", now()]);
      if (current === request && location.hash === "#tp-step-2") go(3);
      else render();
    }, 1800);
  });
  /* With no items yet, reviewing opens manual entry. */
  $("tpToReview").addEventListener("click", (e) => {
    if (current.items.length) return;
    e.preventDefault();
    current.source = "manual";
    go(2);
  });

  /* ---------- Items ---------- */
  let editing = null;
  const FORM = { num: "tpManualNum", name: "tpManualName", unit: "tpManualUnit", qty: "tpManualQty", desc: "tpManualDesc" };
  const DIALOG = { num: "tpItemNumber", name: "tpItemName", unit: "tpItemUnit", qty: "tpItemQty", desc: "tpItemNotes" };
  const read = (ids) => ({
    num: $(ids.num).value.trim() || String(current.items.length + 1).padStart(3, "0"),
    name: $(ids.name).value.trim(),
    unit: $(ids.unit).value.trim(),
    qty: Number($(ids.qty).value) || 0,
    desc: $(ids.desc).value.trim(),
  });
  const write = (ids, i) =>
    Object.keys(ids).forEach((k) => {
      $(ids[k]).value = i?.[k] ?? "";
      $(ids[k]).classList.remove("is-invalid");
    });

  /** Saving an edit drops the item's old price: its scope may have changed. */
  function saveItem(target, data) {
    if (target) Object.assign(target, data, { sources: null, done: false });
    else current.items.push(data);
    itemsChanged();
  }
  function itemsChanged() {
    if (current.status !== "running") current.status = current.items.length ? "review" : "draft";
    if (current.checked && !missingItems().length) {
      current.checked = false;
      message("");
      if (current.items.length) TrsyatFeedback.toast("اكتملت بيانات البنود، ويمكنك بدء التسعير.");
    } else if (!current.checked) message("");
    render();
    if (current.checked) showMissing();
  }

  function toggleEditing(on) {
    $("tpManualFormPrimaryActions").classList.toggle("d-none", on);
    $("tpManualFormPrimaryActions").classList.toggle("d-flex", !on);
    $("tpManualEditActions").classList.toggle("d-none", !on);
    $("tpManualEditActions").classList.toggle("d-flex", on);
    $("tpManualItemFormCard").classList.toggle("spg-collection-form-editing", on);
  }
  function resetForm() {
    editing = null;
    write(FORM, null);
    toggleEditing(false);
  }
  function fillForm(target, values) {
    editing = target;
    write(FORM, target ? values : { ...values, num: "" });
    toggleEditing(Boolean(target));
    renderItems();
    $("tpManualItemFormCard").scrollIntoView({ block: "start" });
    $(FORM.name).focus({ preventScroll: true });
  }
  const submitForm = (e) => {
    e.preventDefault();
    if (!requireText($(FORM.name))) return;
    const target = editing;
    const data = read(FORM);
    resetForm();
    saveItem(target, data);
  };
  $("tpManualItemForm").addEventListener("submit", submitForm);
  $("tpManualEditSave").addEventListener("click", submitForm);
  $("tpManualEditCancel").addEventListener("click", () => {
    resetForm();
    renderItems();
  });

  let dialogItem = null;
  function openItemModal(target, values) {
    dialogItem = target;
    $("tpItemModalLabel").textContent = target ? "تعديل بند" : "إضافة بند";
    write(DIALOG, target ? values : { ...values, num: "" });
    modal("tpItemModal").show();
  }
  $("tpAddItem").addEventListener("click", () => openItemModal(null, null));
  $("tpItemForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!requireText($(DIALOG.name))) return;
    saveItem(dialogItem, read(DIALOG));
    modal("tpItemModal").hide();
  });

  /* ---------- Incomplete items: marked in the table, fixed one after the other ---------- */
  const lacks = (i) => ({ name: !i.name, unit: !i.unit, qty: !(i.qty > 0) });
  const missingItems = () => current.items.filter((i) => Object.values(lacks(i)).some(Boolean));
  const LACKS = { name: "أضف الاسم", unit: "أضف الوحدة", qty: "أضف الكمية" };
  const LACKS_FIELD = { name: "اكتب اسم البند.", unit: "اكتب وحدة القياس، مثل: حبة أو متر.", qty: "أدخل كمية أكبر من صفر." };

  function editItem(i) {
    const manual = current.source === "manual";
    if (manual) fillForm(i, i);
    else openItemModal(i, i);
    if (!i) return;
    const ids = manual ? FORM : DIALOG;
    const keys = Object.keys(LACKS).filter((k) => lacks(i)[k]);
    keys.forEach((k) => TrsyatFeedback.error($(ids[k]), LACKS_FIELD[k]));
    if (!keys.length) return;
    const first = $(ids[keys[0]]);
    if (manual) first.focus({ preventScroll: true });
    else $("tpItemModal").addEventListener("shown.bs.modal", () => first.focus(), { once: true });
  }
  function showMissing() {
    const list = missingItems();
    message("يلزم اسم ووحدة وكمية أكبر من صفر لكل بند.", {
      title: `${TrsyatFeedback.needs(list.length, ["بند", "بندان", "بنود", "بندًا"])} إلى استكمال قبل التسعير`,
      near: actions(),
      action: { label: `استكمال البند ${list[0].num}`, onClick: () => editItem(list[0]) },
    });
  }

  /* ---------- Pricing job ---------- */
  function startPricing() {
    if (!current.items.length)
      return message("أضف بنود المناقصة أولاً.", { near: actions(), action: { label: "إضافة بند", onClick: () => editItem(null) } });
    if (missingItems().length) {
      current.checked = true;
      renderItems();
      return showMissing();
    }
    if (dailyLimit && used >= dailyLimit)
      return message(`استخدمت عمليات التسعير المتاحة اليوم (${used} من ${dailyLimit}).`, { type: "warning", near: actions() });
    used += 1;
    current.items.forEach((i) => (i.done = false));
    message("");
    runJob();
    go(4);
  }
  /** Retry resumes the same job, so it is not charged again. */
  function runJob() {
    const request = current;
    request.status = "running";
    request.jobs = request.jobs.filter((j) => j[1] !== "running" && !(j[0] === "تسعير" && ["failed", "stopped"].includes(j[1])));
    request.jobs.unshift(["تسعير", "running", now()]);
    clearInterval(timer);
    timer = setInterval(() => {
      const next = request.items.find((i) => !i.done);
      if (next) price([next]);
      if (request.items.every((i) => i.done)) {
        clearInterval(timer);
        request.status = "ready";
        request.date = now();
        request.version = (request.version || 0) + 1;
        request.jobs[0][1] = request.items.some((i) => itemPrice(i).status === "unpriced") ? "partial" : "completed";
        if (current === request && location.hash.startsWith("#tp-step-4")) return go(5);
      }
      render();
    }, 1400);
  }
  document.querySelectorAll("[data-tp-start]").forEach((a) =>
    a.addEventListener("click", (e) => {
      e.preventDefault();
      startPricing();
    })
  );
  $("tpReprice").addEventListener("click", startPricing);
  $("tpJobStop").addEventListener("click", () => {
    clearInterval(timer);
    current.status = "stopped";
    current.jobs[0][1] = "stopped";
    render();
  });
  $("tpJobRetry").addEventListener("click", () => {
    runJob();
    render();
  });
  $("tpJobResults").addEventListener("click", () => go(5));

  /* ---------- Manual price, sources, finish ---------- */
  let priceItem = null;
  function openPrice(i) {
    priceItem = i;
    $("tpManualDescription").textContent = i.name;
    $("tpManualUnitPrice").value = i.manual || "";
    $("tpManualUnitPrice").classList.remove("is-invalid");
    show($("tpManualRemove"), i.manual);
    show($("tpManualCancel"), !i.manual);
    modal("tpManualPriceModal").show();
  }
  function setManual(value) {
    priceItem.manual = value;
    if (current.status === "completed") current.status = "ready";
    current.version = (current.version || 0) + 1;
    modal("tpManualPriceModal").hide();
    render();
  }
  $("tpManualForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = $("tpManualUnitPrice");
    const value = Number(input.value);
    input.classList.toggle("is-invalid", !(value > 0));
    if (value > 0) setManual(value);
    else input.focus();
  });
  $("tpManualRemove").addEventListener("click", () => setManual(null));

  function openSources(i) {
    $("tpSourcesItem").textContent = i.name;
    $("tpSourcesList").replaceChildren(
      ...i.sources.map((s) => {
        const li = row("tpSourceTpl", {
          name: s.name,
          price: `سعر المصدر: ${money(s.price)}`,
          link: s.url ? "فتح المصدر" : "رابط المصدر غير متاح.",
          scope: s.partialScope ? "المصدر لا يغطي كامل نطاق البند." : "",
        });
        if (s.url) {
          const a = Object.assign(document.createElement("a"), { href: s.url, className: "colored", textContent: "فتح المصدر" });
          a.addEventListener("click", (e) => s.url === "#" && e.preventDefault());
          li.querySelector('[data-f="link"]').replaceChildren(a);
        }
        return li;
      })
    );
    $("tpSourcesCount").textContent = `عدد المصادر الفعلية لهذا البند: ${i.sources.length}`;
    modal("tpSourcesModal").show();
  }

  $("tpFinish").addEventListener("click", () => {
    current.status = "completed";
    current.date = now();
    render();
    message("تم حفظ التقرير النهائي؛ ويمكن تنزيله حتى لو كانت بعض البنود غير مسعرة.", { type: "success", near: actions() });
  });

  /* ---------- Start ---------- */
  function onHash() {
    if (location.hash.startsWith("#tp-step-")) {
      if (!current) current = requests[0];
      if (/^#tp-step-(manual|[456]-manual)$/.test(location.hash)) current.source = "manual";
    } else current = null;
    message("");
    render();
  }
  window.addEventListener("hashchange", onHash);
  onHash();

  /* ---------- Hooks: put the page in a given state ---------- */
  let shown = null;
  window.TrsyatPricing = {
    sampleItems, sampleFiles, price, message, addFiles, askDeleteFile, openItemModal, openPrice, openSources, fillForm, startPricing,
    /** Open a request at a step (0 = welcome). It replaces the last one opened this way. */
    show(step, request = {}) {
      clearInterval(timer);
      if (shown) requests.splice(requests.indexOf(shown), 1);
      shown = step ? { name: "توريد وتجهيز البنية التقنية", date: now(), today: true, status: "draft", source: "files", files: [], items: [], jobs: [], ...request } : null;
      if (shown) requests.unshift(shown);
      current = shown;
      message("");
      resetForm();
      go(step);
      return shown;
    },
    allowance(count, limit) {
      used = count;
      dailyLimit = limit;
      renderHistory();
    },
    loading(on) {
      show($("tpLoading"), on);
      show($("tpWorkspace"), !on);
    },
  };
});
