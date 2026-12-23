/* Upgrade flow: shows the selected plan in the summary and switches views.
   Backend hooks (events on #billing-checkout):
   upgrade:pay  -> detail { plan, coupon, method: "card" | "bank" }. Call preventDefault() to take over,
                   then TrsyatUpgrade.show("done", "card" | "bank") once the payment is confirmed. */
(function () {
  const root = document.getElementById("billing-checkout");
  if (!root) return;
  const $$ = (s) => Array.from(root.querySelectorAll(s));
  const fmt = (n) => Math.round(n).toLocaleString("en-US");
  const money = (n) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const out = (k, v) => $$(`[data-out="${k}"]`).forEach((el) => (el.textContent = v));
  // Sample code for the static preview. The backend validates real codes.
  const COUPONS = { TRSTAT10: 0.1 };
  let coupon = "";
  let method = "card";

  const plan = () => root.querySelector('input[name="plan"]:checked');

  function render() {
    const p = plan();
    const pkg = root.querySelector('input[name="package"]:checked');
    const view = root.dataset.view;
    const price = +p.dataset.total;
    const disc = coupon ? Math.round(price * COUPONS[coupon]) : 0;
    const total = price - disc;
    const down = "downgrade" in p.dataset;

    $$("[data-for]").forEach((el) => (el.hidden = el.dataset.for !== pkg.value));
    $$("[data-step]").forEach((el) => (el.hidden = el.dataset.step !== view));
    // the billing overview above the flow (one-page version) only belongs to the plan step
    document.querySelectorAll("[data-upg-overview]").forEach((el) => (el.hidden = view !== "plan"));
    $$("[data-only]").forEach((el) => (el.hidden = el.dataset.only !== view));
    $$("[data-buy]").forEach((el) => (el.hidden = down));
    $$("[data-support]").forEach((el) => (el.hidden = !down));
    $$("[data-pay]").forEach((el) => (el.hidden = el.dataset.pay !== method));

    out("package", pkg.dataset.name);
    out("label", p.dataset.label);
    const net = Math.round((total / 1.15) * 100) / 100;
    out("price", money(price));
    out("disc", "-" + money(disc));
    out("net", money(net));
    out("vat", money(total - net));
    out("due", money(total));
    out("total", fmt(total));
    root.querySelector('[data-line="disc"]').hidden = down || !disc;
    root.querySelector(".upg-coupon-ok").hidden = view !== "pay" || !disc;
    root.querySelector("#upg-coupon-form").parentElement.hidden = view !== "pay" || !!disc;
  }

  function show(view, how) {
    if (how) method = how;
    root.dataset.view = view;
    render();
    const title = root.querySelector(`[data-step="${view}"] .upg-title`);
    root.querySelector(".upg-band").scrollIntoView({ block: "start" });
    title.focus({ preventScroll: true });
  }
  window.TrsyatUpgrade = { show };

  function go(view) {
    show(view);
    try { history.pushState({ upg: view }, ""); } catch (e) {}
  }
  window.addEventListener("popstate", (e) => {
    if (root.dataset.view !== "done") show((e.state && e.state.upg) || "plan");
  });

  function pay(how) {
    const ev = new CustomEvent("upgrade:pay", { cancelable: true, bubbles: true, detail: { plan: plan().value, coupon, method: how } });
    if (root.dispatchEvent(ev)) show("done", how);
  }

  root.addEventListener("change", (e) => {
    if (e.target.name === "package") {
      // keep the chosen duration when the other package offers it
      const d = plan().value.split("-")[1];
      const same = root.querySelector(`input[name="plan"][value="${e.target.value}-${d}"]`);
      (same || root.querySelector(`input[name="plan"][value="${e.target.value}-6months"]`)).checked = true;
    }
    if (e.target.id === "upg-receipt") out("receipt", e.target.files[0] ? e.target.files[0].name : "رفع الإيصال");
    render();
  });

  root.addEventListener("click", (e) => {
    const g = e.target.closest("[data-go]");
    if (g) go(g.dataset.go);
    if (e.target.closest("[data-done]")) pay("bank");
    if (e.target.closest("[data-coupon-remove]")) { coupon = ""; render(); document.getElementById("coupon-input").focus(); }
  });

  document.getElementById("upg-coupon-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("coupon-input");
    const code = input.value.trim().toUpperCase();
    const ok = Object.prototype.hasOwnProperty.call(COUPONS, code);
    document.getElementById("coupon-e").hidden = ok;
    if (ok) { coupon = code; input.value = ""; render(); } else input.focus();
  });

  const form = document.getElementById("upg-card-form");
  const check = (el) => {
    const ok = el.checkValidity();
    el.setAttribute("aria-invalid", String(!ok));
    document.getElementById(el.id + "-e").hidden = ok;
    return ok;
  };
  const fields = Array.from(form.querySelectorAll("[required]"));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const bad = fields.filter((el) => !check(el));
    if (bad.length) bad[0].focus(); else pay("card");
  });
  fields.forEach((el) => el.addEventListener("input", () => {
    if (el.id === "cc-number") el.value = el.value.replace(/\D/g, "").replace(/(.{4})(?=.)/g, "$1 ");
    if (el.id === "cc-exp") {
      const d = el.value.replace(/\D/g, "").slice(0, 4);
      el.value = d.length > 2 ? d.slice(0, 2) + " / " + d.slice(2) : d;
    }
    if (el.getAttribute("aria-invalid") === "true") check(el);
  }));

  const bar = root.querySelector(".upg-bar");
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([en]) => bar.classList.toggle("is-off", !en.isIntersecting), { rootMargin: "0px 0px -30% 0px" })
      .observe(root.querySelector(".upg-grid"));
  }

  render();
})();
