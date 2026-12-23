/* =====================================================================
   states-preview.js — FRONTEND PREVIEW ONLY. Remove this file and its <script> tag in production.
   Adds a "حالات … في النموذج" bar above tender pricing and tender results
   that opens every state without a backend. Same look as js/spg-preview.js.
   ===================================================================== */
window.addEventListener("load", () => {
  const $ = (id) => document.getElementById(id);
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  const click = (selector) => document.querySelector(selector).click();

  /* ---------- Tender pricing ---------- */
  function pricing(P) {
    const done = (items) => (P.price(items), items);
    const items = P.sampleItems;
    const full = () => done(items().slice(0, 3).map((i) => ({ ...i })));
    const partial = () => done(items());
    const some = (n) => items().map((i, k) => (k < n ? done([i])[0] : i));
    const manual = (list) => list.map((i) => (i.sources.length ? i : { ...i, manual: 18500 }));
    const job = (status) => [["تسعير", status, "22/12/2026، 10:12 م"], ["استخراج البنود", "completed", "22/12/2026، 10:05 م"]];
    const files = (status) => P.sampleFiles(status);
    const review = (list) => P.show(3, { status: "review", files: files("completed"), items: list, jobs: job("completed").slice(1) });
    const running = (status, n) => P.show(4, { status, files: files("completed"), items: some(n), jobs: job(status) });
    const results = (list, status = "ready") => P.show(5, { status, files: files("completed"), items: list, jobs: job("partial"), version: 1 });
    const summary = (list, status = "ready") => P.show(6, { status, files: files("completed"), items: list, jobs: job("partial"), version: 2 });
    const hand = (list) => P.show(2, { status: list.length ? "review" : "draft", source: "manual", items: list });
    const upload = (list, more = {}) => P.show(2, { files: list, ...more });
    const later = async (text, options, near) => (await wait(80), P.message(text, { ...options, near: near && document.querySelector(near) }));

    return {
      title: "حالات التسعير في النموذج:",
      anchor: $("tpMessage"),
      reset() {
        P.loading(false);
        P.allowance(1, 3);
        $("tpTenderName").classList.remove("is-invalid");
        $("tpQuoteModalTenderName").classList.remove("is-invalid");
      },
      groups: [
        ["البداية", [
          ["الوضع الطبيعي", () => P.show(0)],
          ["جارٍ التحميل", () => (P.show(0), P.loading(true))],
          ["اسم المناقصة مطلوب", () => (P.show(0), ($("tpTenderName").value = ""), click("#tpWelcomeStart"))],
          ["نافذة طلب جديد", () => (P.show(0), click('[data-bs-target="#tpQuoteRequestModal"]'))],
          ["وصلت إلى الحد اليومي", async () => (review(items()), P.allowance(3, 3), await wait(80), P.startPricing())],
          ["باقة بدون حد يومي", () => (P.show(0), P.allowance(1, null))],
          ["انتهى الاشتراك", () => (P.show(0), later("انتهى اشتراكك أو لا يشمل خدمة التسعير. جدّد باقة تشمل الخدمة للوصول للتسعيرات وتقاريرها.", { type: "warning", action: { label: "تجديد الاشتراك", href: "upgrade.html" } }))],
          ["اختيار طريقة الإدخال", () => P.show(1)],
        ]],
        ["رفع الملفات", [
          ["لا توجد ملفات", () => upload([])],
          ["ملفات جاهزة للاستخراج", () => upload(files("queued"))],
          ["جارٍ الاستخراج", () => upload(files("running"), { extracting: true, status: "running" })],
          ["اكتمل الاستخراج", () => upload(files("completed"), { status: "review", items: items() })],
          ["تعذر استخراج ملف", () => upload([files("completed")[0], files("failed")[1]], { status: "review", items: items() })],
          ["استخراج بدون ملفات", async () => (upload([]), await wait(80), click("#tpExtract"))],
          ["ملف غير مدعوم", () => (upload([]), wait(80).then(() => P.addFiles([{ name: "مخطط_الموقع.dwg", size: 1 }])))],
          ["أكثر من 10 ملفات", () => (upload(files("queued")), wait(80).then(() => P.addFiles(Array.from({ length: 11 }, (_, n) => ({ name: `ملف_${n}.pdf`, size: 1 })))))],
          ["حذف ملف", () => P.askDeleteFile(upload(files("queued")).files[0])],
        ]],
        ["الإدخال اليدوي", [
          ["لا توجد بنود", () => hand([])],
          ["بنود مضافة", () => hand(items())],
          ["تعديل بند", async () => {
            const r = hand(items());
            await wait(80);
            P.fillForm(r.items[1], r.items[1]);
          }],
          ["اسم البند مطلوب", async () => (hand([]), await wait(80), click("#tpManualSaveNew"))],
          ["بدء التسعير بدون بنود", async () => (hand([]), await wait(80), P.startPricing())],
        ]],
        ["مراجعة البنود", [
          ["الوضع الطبيعي", () => review(items())],
          ["بنود مكررة", () => review([...items(), { ...items()[2], num: "005" }])],
          ["لا توجد بنود", () => review([])],
          ["بيانات ناقصة", async () => (review([...items(), { num: "005", name: "توريد شاشات عرض", desc: "", unit: "", qty: 0 }]), await wait(80), P.startPricing())],
          ["إضافة بند", () => (review(items()), P.openItemModal(null, null))],
          ["تعديل بند", () => {
            const r = review(items());
            P.openItemModal(r.items[0], r.items[0]);
          }],
        ]],
        ["التسعير الذكي", [
          ["في الانتظار", () => running("waiting", 0)],
          ["قيد التنفيذ", () => running("running", 2)],
          ["متوقف", () => running("stopped", 2)],
          ["تعذر الإكمال", () => running("failed", 2)],
          ["تعذر قبل أي نتيجة", () => running("failed", 0)],
          ["انقطع الاتصال", () => (running("running", 2), later("توقف تحديث الحالة مؤقتاً؛ المهمة محفوظة. سنعيد الاتصال تلقائياً.", { type: "warning" }, ".tender-card:has(> #tpJobHero)"))],
        ]],
        ["مراجعة النتائج", [
          ["كل البنود مسعّرة", () => results(full())],
          ["نتائج جزئية", () => results(partial())],
          ["لا يوجد أي سعر", () => results(done(items().slice(3)))],
          ["بند بسعر يدوي", () => results(manual(partial()))],
          ["مصادر التقدير", () => P.openSources(results(full()).items[0])],
          ["مصدر لا يغطي النطاق", () => P.openSources(results(full()).items[2])],
          ["تسعير يدوي", () => P.openPrice(results(partial()).items[3])],
          ["تعديل سعر يدوي", () => P.openPrice(results(manual(partial())).items[3])],
        ]],
        ["ملخص التكلفة", [
          ["تقرير كامل", () => summary(full())],
          ["تقرير جزئي", () => summary(partial())],
          ["تم حفظ التقرير", async () => (summary(partial()), await wait(80), click("#tpFinish"))],
          ["تعذر تنزيل التقرير", () => (summary(partial()), later("تعذر تنزيل التقرير.", { action: { label: "إعادة المحاولة", onClick: () => P.message("") } }, "#tp-step-6-shell .tr-flow-head-row + .row"))],
        ]],
      ],
    };
  }

  /* ---------- Tender results ---------- */
  function results(R) {
    const by = (ref) => R.tenders.find((t) => t.ref === ref);
    const one = by("251039008815");
    const many = by("251139001964");
    const unknown = by("250939006452");
    const search = (query, force) => R.show("tr-results", { query }, force);
    const prior = (name, ref, mode) => R.show("tr-history-list", { prior: { name, ref, mode } });
    const detail = async (tender, tab) => (R.show("tr-detail-full", { tender }), await wait(80), tab && click(tab));
    const supplier = async (name, tab) => (R.show("tr-supplier", { supplier: name }), await wait(80), tab && click(tab));
    const form = async (view, submit, before) => (R.show(view), await wait(80), before?.(), submit && click(submit));
    const filter = async (dates) => {
      search("صيانة");
      await wait(80);
      $("tr-results").querySelector("details").open = true;
      if (!dates) return;
      $("tr-results-from").value = "2026-01-01";
      $("tr-results-to").value = "2025-01-01";
      click('#tr-results form button[type="submit"]');
    };

    return {
      title: "حالات ذكاء المناقصات في النموذج:",
      anchor: $("tr-notice"),
      reset() {
        R.notice("");
        R.history("");
        document.querySelectorAll("#tr-panels details").forEach((d) => (d.open = false));
        document.querySelectorAll("[data-tr-date-error], #trAgencyError").forEach((e) => e.classList.add("d-none"));
        document.querySelectorAll("#tr-panels .is-invalid").forEach((e) => e.classList.remove("is-invalid"));
        ["tr-direct-form", "trSearchPriorForm"].forEach((id) => $(id).reset());
      },
      groups: [
        ["البداية", [
          ["الوضع الطبيعي", () => R.show("tr-welcome")],
          ["لا توجد طلبات سابقة", () => (R.show("tr-welcome"), wait(80).then(() => R.history("empty")))],
          ["تعذر تحميل السجل", () => (R.show("tr-welcome"), wait(80).then(() => R.history("error")))],
          ["الخدمة غير متاحة في الباقة", () => (R.show("tr-welcome"), R.notice("الخدمة غير متاحة في اشتراكك الساري. جدد الاشتراك أو اختر باقة تشمل نتائج المناقصات.", { action: { label: "عرض الباقات", href: "upgrade.html" } }))],
          ["انتهت الجلسة", () => (R.show("tr-welcome"), R.notice("انتهت الجلسة أو لم يعد اشتراكك يتيح الخدمة. حدّث الصفحة وسجّل الدخول.", { action: { label: "تسجيل الدخول", href: "login.html" } }))],
        ]],
        ["البحث المباشر", [
          ["نموذج البحث", () => form("tr-search")],
          ["الحقل مطلوب", () => form("tr-search", "#tr-direct-form button")],
          ["جارٍ التحميل", () => search("صيانة", "loading")],
          ["نتائج البحث", () => search("صيانة")],
          ["لا توجد نتائج", () => search("إنشاء جسور")],
          ["تعذر الاتصال", () => search("صيانة", "error")],
          ["تصفية النتائج", () => filter()],
          ["فترة غير صحيحة", () => filter(true)],
          ["تعذر حفظ البحث", () => (search("صيانة"), R.notice("نتائج البحث متاحة، لكن تعذر حفظ هذا البحث في السجل."))],
        ]],
        ["هل طرحت سابقاً؟", [
          ["نموذج البحث", () => form("tr-search-prior")],
          ["الاسم أو الرقم مطلوب", () => form("tr-search-prior", "#trSearchPriorForm button")],
          ["الرقم المرجعي مطلوب", () => form("tr-search-prior", "#trSearchPriorForm button", () => ($("tr-match").value = "exactReference"))],
          ["مطابقة بالرقم", () => prior("", one.ref, "exactReference")],
          ["مطابقة بالاسم", () => prior(one.title, "", "exactName")],
          ["منافسات مشابهة", () => prior("صيانة", "", "similar")],
          ["لا توجد نتائج", () => prior("إنشاء جسور", "", "all")],
        ]],
        ["الجهات الحكومية", [
          ["اختيار الجهة", () => form("tr-entity")],
          ["الجهة مطلوبة", () => form("tr-entity", '#tr-agency-form button[type="submit"]')],
          ["مناقصات الجهة", () => R.show("tr-entity-kfu", { agency: "جامعة الملك فيصل" })],
          ["الشركات الفائزة", () => R.show("tr-entity-kfu", { agency: "جامعة الملك فيصل", mode: "suppliers" })],
          ["أكبر الجهات", () => R.show("tr-largest-agencies")],
        ]],
        ["الترسيات والتحليل", [
          ["منافسات حسب النشاط", () => R.show("tr-sector")],
          ["أحدث الترسيات", () => R.show("tr-latest-awards")],
          ["كيف تُحسب النتائج", async () => {
            R.show("tr-latest-awards");
            await wait(400);
            $("tr-latest-awards").querySelector(".cd-quota-explanation").open = true;
          }],
          ["الصفحة الثانية", async () => (R.show("tr-latest-awards"), await wait(400), click('#tr-latest-awards [data-act="next"]'))],
          ["مبالغ كبيرة", async () => {
            R.show("tr-latest-awards");
            await wait(400);
            const slot = (name, text) => ($("tr-latest-awards").querySelector(`.tr-stat-grid [data-f="${name}"]`).textContent = text);
            slot("total", "66,523");
            slot("awarded", "66,523");
            slot("winners", "10,646");
            slot("sum", "135,021,114,045.25 ر.س");
            slot("avg", "2,007,659.35 ر.س");
          }],
          ["الأكثر فوزاً", () => R.show("tr-top-winners")],
          ["الأعلى قيمة", () => R.show("tr-top-winners", { metric: "value" })],
          ["الأعلى معدل فوز", () => R.show("tr-top-winners", { metric: "rate" })],
          ["تحليل القطاعات", () => R.show("tr-sector-analysis")],
        ]],
        ["تفاصيل المناقصة", [
          ["نظرة عامة", () => detail(one)],
          ["تفاصيل تنفيذ طويلة", () =>
            detail({
              ...one,
              purpose: "صيانة دورية ووقائية لمراكز البيانات وإصلاح الأعطال الطارئة، مع توفير قطع الغيار والدعم الفني طوال مدة العقد.",
              exec: "منطقة الرياض: مركز البيانات الرئيس وثلاثة مواقع فرعية، مع تواجد فريق مقيم خلال ساعات العمل الرسمية. المنطقة الشرقية: موقع التعافي من الكوارث وموقعان للاتصالات، بزيارات صيانة شهرية. منطقة مكة المكرمة: موقعان في جدة ومكة المكرمة، بزيارات ربع سنوية واستجابة للأعطال خلال أربع ساعات. منطقة تبوك ومنطقة الجوف: خمسة مواقع طرفية تشمل أنظمة الطاقة والتبريد وكابلات الشبكة، مع تقرير فني بعد كل زيارة. يلتزم المورد بتوفير وسائل النقل والعدد اللازمة لجميع المواقع.",
              cities: ["الرياض", "الخرج", "الدمام", "الأحساء", "جدة", "مكة المكرمة", "تبوك", "سكاكا", "طبرجل"],
            })],
          ["المتقدمون", () => detail(by("250739020801"), "#tr-applicants-tab")],
          ["الترسيات", () => detail(one, "#tr-awards-tab")],
          ["أكثر من فائز", () => detail(many, "#tr-awards-tab")],
          ["مبلغ غير متاح", () => detail(unknown)],
          ["إجمالي جزئي", () => detail({ ...many, awards: [many.awards[0], [many.awards[1][0], null]] })],
          ["لا توجد بيانات متقدمين", () => detail({ ...one, bids: [] }, "#tr-applicants-tab")],
          ["لا توجد بيانات ترسية", () => detail({ ...one, awards: [] }, "#tr-awards-tab")],
        ]],
        ["ملف المورد", [
          ["المنافسات الفائز بها", () => supplier("شركة الحلول الرقمية المتقدمة")],
          ["الشركات المنافسة", () => supplier("شركة الحلول الرقمية المتقدمة", "#tr-sup-rivals-tab")],
          ["لا توجد ترسيات", () => supplier("مؤسسة الخدمات المتكاملة")],
          ["مبلغ غير متاح", () => supplier("شركة إمداد المختبرات")],
        ]],
      ],
    };
  }

  /* ---------- The bar ---------- */
  const page = window.TrsyatPricing ? pricing(window.TrsyatPricing) : window.TrsyatResults ? results(window.TrsyatResults) : null;
  if (!page) return;

  const style = document.createElement("style");
  style.textContent = `
    .pv-states{border:1px dashed #d9dde2;border-radius:14px;padding:14px 16px;margin-bottom:16px;scroll-margin-top:80px}
    .pv-states-label{display:flex;align-items:center;gap:6px;font-size:14px;color:#0c2030;margin-bottom:12px}
    .pv-states-row{display:flex;align-items:baseline;gap:12px}
    .pv-states-row + .pv-states-row{margin-top:12px;padding-top:12px;border-top:1px solid #f0f1f3}
    .pv-states-name{flex:0 0 44px;font-size:12px;color:#6b7785}
    .pv-states-list{display:flex;flex-wrap:wrap;gap:8px;min-width:0}
    .pv-states button{border:1px solid #e3e6ea;background:#f1f3f4;border-radius:999px;padding:7px 16px;font:inherit;font-size:14px;color:#5b6673;line-height:1.4}
    .pv-states button:hover{color:#0c2030}
    .pv-states button[aria-pressed="true"]{background:#fff;color:#0c2030;border-color:#0c2030}
    @media (max-width:767.98px){.pv-states-row{display:block}.pv-states-name{display:block;margin-bottom:8px}.pv-states button{padding:6px 12px;font-size:12px}}`;
  document.head.append(style);

  const bar = document.createElement("div");
  bar.className = "pv-states";
  bar.innerHTML = `<div class="pv-states-label"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0c2030" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 3 8l9 5 9-5-9-5Z"/><path d="m3 12 9 5 9-5" opacity=".6"/><path d="m3 16 9 5 9-5" opacity=".4"/></svg><span></span></div>
    <div class="pv-states-row"><span class="pv-states-name">الخطوة</span><div class="pv-states-list" role="group" aria-label="الخطوة"></div></div>
    <div class="pv-states-row"><span class="pv-states-name">الحالة</span><div class="pv-states-list" role="group" aria-label="الحالة"></div></div>`;
  bar.querySelector(".pv-states-label span").textContent = page.title;
  const [steps, states] = bar.querySelectorAll(".pv-states-list");
  page.anchor.before(bar);

  function pills(box, labels, onPick) {
    box.replaceChildren(
      ...labels.map((label, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = label;
        b.setAttribute("aria-pressed", "false");
        b.addEventListener("click", () => {
          press(box, i);
          onPick(i);
        });
        return b;
      })
    );
  }
  const press = (box, i) => [...box.children].forEach((b, n) => b.setAttribute("aria-pressed", String(n === i)));

  async function open(state) {
    const modal = document.querySelector(".modal.show");
    if (modal) {
      bootstrap.Modal.getInstance(modal)?.hide();
      await wait(400);
    }
    page.reset();
    await state[1]();
    await wait(60);
    // Opening a step scrolls to it; keep the bar and the state under it in view.
    const keep = () => bar.scrollIntoView({ block: "start", behavior: "instant" });
    keep();
    await wait(350);
    keep();
    // A message appears beside its button, which can be further down the page.
    const note = [...document.querySelectorAll("#tpMessage, #tr-notice")].find((n) => n.offsetParent);
    if (note) TrsyatFeedback.reveal(note);
  }
  function pickStep(i, run = true) {
    const list = page.groups[i][1];
    pills(states, list.map((s) => s[0]), (n) => open(list[n]));
    press(states, run ? 0 : -1);
    if (run) open(list[0]);
  }
  pills(steps, page.groups.map((g) => g[0]), (i) => pickStep(i));
  press(steps, 0);
  pickStep(0, false);
  if (!location.hash) press(states, 0);
  window.TrsyatStates = page.groups;
});
