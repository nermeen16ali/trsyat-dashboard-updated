/* =====================================================================
   spg-preview.js — FRONTEND PREVIEW ONLY. Remove this file and its <script> tag in production.
   Without a backend, it lets you walk the whole Smart Proposal Generator flow locally:
   - the "جارٍ إعداد عرضك" screen moves on to the ready workspace after 4 seconds
     (the backend calls TrsyatSPG.showReady() when the proposal is really ready);
   - #ready in the address opens the ready workspace directly;
   - a "حالات الرصيد في النموذج" bar above the usage card opens each balance state.
   ===================================================================== */
(function () {
  var style = document.createElement("style");
  style.textContent = '.pv-states{display:flex;align-items:center;flex-wrap:wrap;gap:10px 14px;border:1px dashed #d9dde2;border-radius:14px;padding:12px 16px;margin-bottom:16px;background:transparent} .pv-states-label{display:inline-flex;align-items:center;gap:6px;font-size:14px;color:#0c2030;white-space:nowrap} .pv-states-list{display:flex;flex-wrap:wrap;gap:8px} .pv-states button{border:1px solid #e3e6ea;background:#f1f3f4;border-radius:999px;padding:7px 16px;font:inherit;font-size:14px;color:#6b7785;line-height:1.4} .pv-states button:hover{color:#0c2030} .pv-states button[aria-pressed="true"]{background:#fff;color:#0c2030;border-color:#d9dde2}';
  document.head.appendChild(style);
})();
  /* Preview-site only (not in the project): the backend normally calls TrsyatSPG.showReady().
     Here, the generating screen moves on after 4 seconds, and #ready opens the ready screen directly. */
  (function () {
    // Wait until the generator script has set up window.TrsyatSPG, then watch for the generating screen.
    var shownAt = 0;
    var timer = setInterval(function () {
      var spg = window.TrsyatSPG, gen = document.getElementById("spgViewGenerating");
      if (!spg || !spg.showReady || !gen) return;
      if (location.hash === "#ready" && !shownAt) { shownAt = -1; spg.showReady(); }
      var visible = !gen.classList.contains("d-none");
      if (!visible) { if (shownAt > 0) shownAt = 0; return; }
      if (!shownAt || shownAt < 0) shownAt = Date.now();
      else if (Date.now() - shownAt > 4000) { shownAt = 0; spg.showReady(); }
    }, 250);
    window.addEventListener("hashchange", function () {
      if (location.hash === "#ready" && window.TrsyatSPG) window.TrsyatSPG.showReady();
    });
  })();
  /* Preview-site only: show balance states without a backend.
     #limit  #limit-plan  #topped-up  #extra-active  #extra-none */
  (function () {
    function apply() {
      var t = window.TrsyatSPG && window.TrsyatSPG.tokens; if (!t) return;
      var h = location.hash;
      if (h === "#limit") t.showLimit("daily", { plan: "monthly", hasExtra: true });
      else if (h === "#limit-plan") t.showLimit("plan", { plan: "monthly", hasExtra: false });
      else if (h === "#topped-up") t.showPurchased();
      else if (h === "#extra-active") { t.setExtraState("active"); t.setSource("extra"); }
      else if (h === "#extra-none") { t.setExtraState("none"); t.setSource("plan"); }
    }
    window.addEventListener("load", function () { setTimeout(apply, 50); });
    window.addEventListener("hashchange", apply);
  })();
  /* Preview-site only: model states for the usage balance (the backend does this in the real dashboard). */
  (function () {
    function build() {
      var t = window.TrsyatSPG && window.TrsyatSPG.tokens, bar = document.getElementById("tknBar");
      if (!t || !bar) return;
      var ar = document.documentElement.dir === "rtl";
      var normal = function(){ t.setExtraState("available"); t.setSource("plan"); };
      var items = ar ? [
        ["الوضع الطبيعي", normal, true],
        ["العمل على الرصيد الإضافي", function(){ t.setExtraState("active"); t.setSource("extra"); }, true],
        ["لا يوجد رصيد إضافي", function(){ t.setExtraState("none"); t.setSource("plan"); }, true],
        ["وصلت إلى حدك اليومي", function(){ normal(); t.showLimit("daily",{plan:"monthly",hasExtra:true}); }],
        ["نفد رصيد باقتك", function(){ normal(); t.showLimit("plan",{plan:"monthly",hasExtra:false}); }],
        ["نفد الرصيد الإضافي", function(){ normal(); t.showLimit("extra",{plan:"monthly",hasExtra:false}); }],
        ["تم شحن رصيدك الإضافي", function(){ normal(); t.showPurchased(); }]
      ] : [
        ["Normal", normal, true],
        ["Working on additional", function(){ t.setExtraState("active"); t.setSource("extra"); }, true],
        ["No additional balance", function(){ t.setExtraState("none"); t.setSource("plan"); }, true],
        ["Daily limit reached", function(){ normal(); t.showLimit("daily",{plan:"monthly",hasExtra:true}); }],
        ["Plan balance used up", function(){ normal(); t.showLimit("plan",{plan:"monthly",hasExtra:false}); }],
        ["Additional used up", function(){ normal(); t.showLimit("extra",{plan:"monthly",hasExtra:false}); }],
        ["Top-up confirmed", function(){ normal(); t.showPurchased(); }]
      ];
      var icon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0c2030" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 3 8l9 5 9-5-9-5Z"/><path d="m3 12 9 5 9-5" opacity=".6"/><path d="m3 16 9 5 9-5" opacity=".4"/></svg>';
      var d = document.createElement("div"); d.className = "pv-states";
      d.innerHTML = '<span class="pv-states-label">' + icon + (ar ? "حالات الرصيد في النموذج:" : "Balance states in this prototype:") + '</span><div class="pv-states-list" role="group"></div>';
      var list = d.querySelector(".pv-states-list"), btns = [];
      items.forEach(function (it, i) {
        var b = document.createElement("button"); b.type = "button"; b.textContent = it[0];
        b.setAttribute("aria-pressed", i === 0 ? "true" : "false");
        b.onclick = function () {
          it[1]();
          if (it[2]) btns.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
          else btns.forEach(function (x, j) { x.setAttribute("aria-pressed", j === 0 ? "true" : "false"); });
        };
        btns.push(b); list.appendChild(b);
      });
      bar.parentNode.insertBefore(d, bar);
    }
    window.addEventListener("load", function () { setTimeout(build, 60); });
  })();
