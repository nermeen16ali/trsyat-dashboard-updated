/* Trsyat form feedback: one pattern for every form and message.
 *
 *  1. Field problem   -> text under the field. Shown on submit, cleared while typing.
 *  2. Blocked action  -> note beside the button that was pressed, with a way to fix it.
 *  3. Page condition  -> note at the top of the page (subscription, session, connection).
 *  4. Success         -> short toast. Errors never use a toast.
 *
 * HTML:  <form data-validate data-success="تم حفظ التعديلات.">
 *        <input required data-msg="...">      custom "required" text (optional)
 *        <input data-match="NewPassword">     must equal the field with that id
 * After a server redirect: <div data-toast hidden>تم حفظ التعديلات.</div>
 * JS:    TrsyatFeedback.error(input, text) / clear(input) / note(el, {...}) / toast(text) / busy(form, on)
 */
(function () {
  const WRAPPERS = ".password-wrapper, .search-wrapper, .search-box, .iti, .input-group, .upg-cc";
  let count = 0;

  /* ---------- Fields ---------- */
  const labelOf = (input) => {
    const label = input.labels?.[0] || input.closest("div:has(> .form-label)")?.querySelector(".form-label");
    return label ? label.textContent.replace(/\(.*?\)|\*/g, "").replace(/\s+/g, " ").trim() : "";
  };

  function slot(input) {
    const known = (input.getAttribute("aria-describedby") || "").split(" ").filter(Boolean).map((id) => document.getElementById(id));
    const found = known.find((el) => el?.classList.contains("invalid-feedback"));
    if (found) return found;
    let after = input.type === "checkbox" ? input.closest(".form-check") || input : input;
    for (let w = after.parentElement?.closest(WRAPPERS); w; w = w.parentElement?.closest(WRAPPERS)) after = w;
    const el = document.createElement("div");
    el.className = "invalid-feedback";
    el.id = `fb-${++count}`;
    after.after(el);
    input.setAttribute("aria-describedby", [input.getAttribute("aria-describedby"), el.id].filter(Boolean).join(" "));
    return el;
  }

  function problem(input) {
    const v = input.validity;
    const value = input.value.trim();
    const label = labelOf(input);
    if (input.type === "checkbox") return input.required && !input.checked ? input.dataset.msg || "يلزم تحديد هذا الخيار للمتابعة." : "";
    if (input.required && !value) return input.dataset.msg || (label ? `${input.tagName === "SELECT" ? "اختر" : "أدخل"} ${label}.` : "هذا الحقل مطلوب.");
    if (input.dataset.match && value !== document.getElementById(input.dataset.match).value) return "كلمتا المرور غير متطابقتين.";
    if (!value) return v.badInput ? "أدخل رقمًا صحيحًا." : "";
    if (v.typeMismatch && input.type === "email") return "اكتب البريد كاملًا، مثل name@company.com.";
    if (input.type === "tel" && value.replace(/\D/g, "").length < 8) return "رقم الجوال غير مكتمل.";
    if (v.rangeUnderflow) return `أدخل ${input.min} أو أكثر.`;
    return "";
  }

  function error(input, text) {
    slot(input).textContent = text;
    input.classList.add("is-invalid");
    sync(input);
  }
  function clear(input) {
    input.classList.remove("is-invalid");
    sync(input);
  }

  /** Keeps text and screen-reader state in step with .is-invalid, whichever script sets it. */
  function sync(input) {
    const bad = input.classList.contains("is-invalid");
    if (!bad && !input.hasAttribute("aria-invalid")) return;
    const wants = input.required || input.dataset.msg || (input.getAttribute("aria-describedby") || "");
    if (bad) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
    if (!wants) return;
    const el = slot(input);
    if (bad && !el.textContent) el.textContent = problem(input) || "راجع هذا الحقل.";
    el.classList.toggle("d-block", bad);
  }

  function check(input) {
    const text = problem(input);
    if (text) error(input, text);
    else clear(input);
    return !text;
  }

  /* ---------- Notes ---------- */
  /** type: error | warning | info | success. action: { label, href } or { label, onClick }. */
  function note(el, { type = "error", title = "", text = "", action = null } = {}) {
    el.classList.add("info-note");
    ["error", "warning", "info", "success"].forEach((t) => el.classList.toggle(t, t === type));
    el.setAttribute("role", type === "error" || type === "warning" ? "alert" : "status");
    el.classList.toggle("d-none", !title && !text);
    const body = document.createElement("div");
    body.className = "info-note-body";
    if (title) body.append(Object.assign(document.createElement("strong"), { textContent: title }));
    if (text) body.append(Object.assign(document.createElement("span"), { textContent: text }));
    el.replaceChildren(body);
    if (action) {
      const button = document.createElement(action.href ? "a" : "button");
      if (action.href) button.href = action.href;
      else button.type = "button";
      button.className = "t-btn t-btn--secondary t-btn--sm";
      button.textContent = action.label;
      if (action.onClick) button.addEventListener("click", action.onClick);
      el.append(button);
    }
  }

  /** "حقل واحد يحتاج", "حقلان يحتاجان", "5 حقول تحتاج", "12 حقلًا يحتاج" */
  function needs(n, [one, two, few, many]) {
    if (n === 1) return `${one} واحد يحتاج`;
    if (n === 2) return `${two} يحتاجان`;
    return n <= 10 ? `${n} ${few} تحتاج` : `${n} ${many} يحتاج`;
  }

  /* Long forms also say how many fields are left. Dialogs do not: every field is in view. */
  function summary(form, opening) {
    const left = form.querySelectorAll(".is-invalid").length;
    let el = form.querySelector("[data-form-summary]");
    if (!el && (!opening || left < 3 || form.closest(".modal, .offcanvas"))) return;
    if (!el) {
      el = document.createElement("div");
      el.dataset.formSummary = "";
      el.className = "mb-4";
      form.prepend(el);
    }
    if (left) note(el, { title: `${needs(left, ["حقل", "حقلان", "حقول", "حقلًا"])} إلى مراجعة`, text: "التوضيح مكتوب تحت كل حقل." });
    else el.remove();
  }

  /* ---------- Toast ---------- */
  let toastEl, timer;
  function toast(text) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "bank-copy-toast feedback-toast";
      toastEl.setAttribute("role", "status");
      toastEl.innerHTML =
        '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg><span></span>';
      document.body.append(toastEl);
      const hide = () => (timer = setTimeout(() => toastEl.classList.remove("show"), 4000));
      toastEl.addEventListener("mouseenter", () => clearTimeout(timer));
      toastEl.addEventListener("mouseleave", hide);
      toastEl.start = hide;
    }
    clearTimeout(timer);
    setTimeout(() => {
      toastEl.lastElementChild.textContent = text;
      toastEl.classList.add("show");
      toastEl.start();
    }, 30);
  }

  /* ---------- Submit ---------- */
  function busy(form, on) {
    const button = form.querySelector('[type="submit"]');
    if (!button) return;
    button.disabled = on;
    button.toggleAttribute("aria-busy", on);
    button.querySelector(".spinner-border")?.remove();
    if (on) button.insertAdjacentHTML("afterbegin", '<span class="spinner-border spinner-border-sm" aria-hidden="true"></span>');
  }

  const fields = (form) => [...form.querySelectorAll("input, select, textarea")].filter((i) => i.willValidate && i.type !== "file" && !i.closest(".d-none:not(input)"));

  document.addEventListener(
    "submit",
    (e) => {
      const form = e.target;
      if (!form.matches("[data-validate]")) return;
      const bad = fields(form).filter((i) => !check(i));
      if (!bad.length) return;
      e.preventDefault();
      e.stopPropagation();
      summary(form, true);
      bad[0].focus({ preventScroll: true });
      reveal(bad[0]);
    },
    true
  );
  /* A form that really leaves the page cannot be sent twice. */
  window.addEventListener("submit", (e) => {
    if (e.target.matches("[data-validate]")) setTimeout(() => e.defaultPrevented || busy(e.target, true));
  });
  window.addEventListener("pageshow", (e) => e.persisted && document.querySelectorAll("form[data-validate]").forEach((f) => busy(f, false)));

  /** Scrolls only when the element is not already in view. */
  function reveal(el) {
    const { top, bottom } = el.getBoundingClientRect();
    if (top > 90 && bottom < innerHeight - 24) return;
    el.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  /* An error goes away as soon as the value is right. */
  function recheck(e) {
    const input = e.target;
    if (!input.classList?.contains("is-invalid")) return;
    const form = input.closest("form[data-validate]");
    if (form ? !problem(input) : input.value.trim()) clear(input);
    if (form) summary(form);
  }
  document.addEventListener("input", recheck);
  document.addEventListener("change", recheck);
  /* A filled field with a wrong format is flagged on leaving it; an empty one waits for submit. */
  document.addEventListener("focusout", (e) => {
    const input = e.target;
    if (input.matches?.("[data-validate] input") && input.type !== "checkbox" && input.type !== "file" && input.value.trim()) check(input);
  });

  /** Verification code boxes: true when all are filled, otherwise explains and focuses the first empty one. */
  function code(button) {
    const group = button.parentElement.querySelector(".verification-inputs");
    const inputs = [...group.querySelectorAll("input")];
    const empty = inputs.find((i) => !i.value);
    let el = group.nextElementSibling;
    if (!el?.matches(".invalid-feedback")) {
      el = Object.assign(document.createElement("div"), { className: "invalid-feedback verification-error", textContent: `أدخل الرمز كاملًا، وهو ${inputs.length} أرقام.` });
      el.setAttribute("role", "alert");
      group.after(el);
      group.addEventListener("input", () => {
        if (inputs.every((i) => i.value)) mark(false);
      });
    }
    const mark = (on) => {
      group.classList.toggle("has-error", on);
      el.classList.toggle("d-block", on);
    };
    mark(Boolean(empty));
    empty?.focus();
    return !empty;
  }

  function start() {
    document.querySelectorAll("form[data-validate]").forEach((f) => (f.noValidate = true));
    const el = document.querySelector("[data-toast]");
    if (el) toast(el.textContent.trim());
    new MutationObserver((list) => list.forEach((m) => m.target.matches("input, select, textarea") && sync(m.target))).observe(document.body, {
      subtree: true,
      attributeFilter: ["class"],
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();

  window.TrsyatFeedback = { error, clear, note, toast, busy, reveal, needs, code };
})();
