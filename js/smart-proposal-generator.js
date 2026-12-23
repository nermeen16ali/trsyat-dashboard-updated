(function () {
  "use strict";

  const TOTAL_STEPS = 4;

  function spgIsEn() {
    return (
      document.documentElement.getAttribute("lang") === "en"
    );
  }

  function spgUiDir() {
    return spgIsEn() ? "ltr" : "rtl";
  }

  const STEP_HEADINGS_AR = [
    "بيانات المناقصة / المشروع",
    "مستندات المناقصة",
    "فريق العمل",
    "العقود السابقة",
  ];

  const STEP_HEADINGS_EN = [
    "Tender / project details",
    "Tender documents",
    "Team",
    "Past contracts",
  ];

  function spgStepHeadings() {
    return spgIsEn()
      ? STEP_HEADINGS_EN
      : STEP_HEADINGS_AR;
  }

  let view = "landing";
  let wizardStep = 1;

  let documentFormEditingId = null;
  let documentUploadBound = false;

  let teamFormEditingId = null;
  let teamCvUploadBound = false;
  let contractFormEditingId = null;
  let contractUploadBound = false;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) =>
    Array.from(root.querySelectorAll(sel));

  const SPG_SWAL_TIMER_MS = 1800;

  const SPG_SWAL_SUCCESS_ICON_HTML = `<div class="spg-swal-check-icon" aria-hidden="true">
    <img src="images/checked-green.svg" width="40" height="40" alt="">
  </div>`;

  const SPG_SWAL_DELETE_ICON_HTML = `<div class="spg-swal-trash-icon" aria-hidden="true">
    <img src="images/trash.svg" width="32" height="32" alt="">
  </div>`;

  function spgSwalAvailable() {
    return (
      typeof Swal !== "undefined" &&
      typeof Swal.fire === "function"
    );
  }

  function spgAlertSuccessCompact(title, text) {
    // A toast does not interrupt filling the form.
    if (window.TrsyatFeedback) return TrsyatFeedback.toast(text);
    if (!spgSwalAvailable()) return;

    Swal.fire({
      title,
      text,
      iconHtml: SPG_SWAL_SUCCESS_ICON_HTML,
      showConfirmButton: false,
      timer: SPG_SWAL_TIMER_MS,
      timerProgressBar: false,
      dir: spgUiDir(),
      customClass: {
        popup: "swal2-spg-success-compact",
        title: "swal2-spg-success-title",
        htmlContainer: "swal2-spg-success-text",
        icon: "swal2-spg-success-icon",
      },
      buttonsStyling: false,
    });
  }

  function spgAlertAdded() {
    spgAlertSuccessCompact(
      spgIsEn()
        ? "Added successfully"
        : "تمت الإضافة بنجاح",
      spgIsEn()
        ? "The item was added successfully."
        : "تمت إضافة العنصر بنجاح."
    );
  }

  function spgAlertSaved() {
    spgAlertSuccessCompact(
      spgIsEn()
        ? "Saved successfully"
        : "تم الحفظ بنجاح",
      spgIsEn()
        ? "Your changes were saved."
        : "تم تحديث البيانات بنجاح."
    );
  }

  function spgAlertDocumentUploaded() {
    spgAlertSuccessCompact(
      spgIsEn()
        ? "File uploaded"
        : "تم رفع الملف بنجاح",
      spgIsEn()
        ? "The file was selected and added."
        : "تم اختيار الملف وإضافته بنجاح."
    );
  }

  function spgAlertDeleted() {
    spgAlertSuccessCompact(
      spgIsEn()
        ? "Deleted successfully"
        : "تم الحذف بنجاح",
      spgIsEn()
        ? "The item was deleted."
        : "تم حذف العنصر بنجاح."
    );
  }

  function spgConfirmDelete() {
    if (!spgSwalAvailable()) {
      return Promise.resolve(
        window.confirm(
          spgIsEn()
            ? "Are you sure?"
            : "هل أنت متأكد؟"
        )
      );
    }

    return Swal.fire({
      title: spgIsEn()
        ? "Are you sure?"
        : "هل أنت متأكد؟",
      text: spgIsEn()
        ? "This item will be deleted. This action cannot be undone."
        : "سيتم حذف هذا العنصر ولا يمكن التراجع عن هذه العملية.",
      iconHtml: SPG_SWAL_DELETE_ICON_HTML,
      showCancelButton: true,
      confirmButtonText: spgIsEn() ? "Delete" : "حذف",
      cancelButtonText: spgIsEn() ? "Cancel" : "إلغاء",
      focusCancel: true,
      reverseButtons: !spgIsEn(),
      dir: spgUiDir(),
      customClass: {
        popup: "swal2-spg-confirm",
        title: "swal2-spg-confirm-title",
        htmlContainer: "swal2-spg-confirm-text",
        icon: "swal2-spg-confirm-icon",
        confirmButton:
          "t-btn t-btn--danger swal2-spg-confirm-delete",
        cancelButton:
          "t-btn t-btn--secondary swal2-spg-confirm-cancel",
        actions: "swal2-spg-confirm-actions",
      },
      buttonsStyling: false,
    }).then(
      (result) => result.isConfirmed === true
    );
  }

  function setView(nextView) {
    view = nextView;

    // landing → wizard (4 steps) → generating → ready
    [
      ["#spgViewLanding", "landing"],
      ["#spgViewWizard", "wizard"],
      ["#spgViewGenerating", "generating"],
      ["#spgViewReady", "ready"],
    ].forEach(([selector, name]) => {
      $(selector)?.classList.toggle("d-none", view !== name);
    });

    if (view === "wizard") {
      updateWizardUI();
      toggleConditionalPanels();
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function startWizard(proposalType) {
    wizardStep = 1;
    setView("wizard");

    const typeLabel =
      proposalType === "government"
        ? spgIsEn()
          ? "Government tender proposal"
          : "عرض مناقصة حكومية"
        : spgIsEn()
          ? "Private project proposal"
          : "عرض مشروع خاص";

    const labelEl =
      $("#spgWizardTypeLabel");

    if (labelEl) {
      labelEl.textContent = typeLabel;
    }
  }

  function updateWizardUI() {
    $$(".spg-wizard-step").forEach(
      (stepEl) => {
        const step =
          Number(stepEl.dataset.step);

        stepEl.classList.toggle(
          "d-none",
          step !== wizardStep
        );
      }
    );

    const counter =
      $("#spgStepCounter");

    const heading =
      $("#spgStepHeading");

    const bar =
      $("#spgProgressBar");

    if (counter) {
      counter.textContent = spgIsEn()
        ? `Step ${wizardStep} of ${TOTAL_STEPS}`
        : `الخطوة ${wizardStep} من ${TOTAL_STEPS}`;
    }

    if (heading) {
      heading.textContent =
        spgStepHeadings()[wizardStep - 1] || "";
    }

    if (bar) {
      const pct =
        Math.round(
          (wizardStep / TOTAL_STEPS) * 100
        );

      bar.style.width =
        pct + "%";

      bar.setAttribute(
        "aria-valuenow",
        String(pct)
      );
    }

    renderStepDots();

    const nextBtn =
      $("#spgWizardNext");

    const nextArrowSvg = spgIsEn()
      ? `<svg xmlns="http://www.w3.org/2000/svg" width="21" height="21" viewBox="0 0 21 21" fill="none">
      <path d="M12.5251 5.44172L17.5835 10.5L12.5251 15.5583"
        stroke="#fff"
        stroke-width="1.5"
        stroke-miterlimit="10"
        stroke-linecap="round"
        stroke-linejoin="round"></path>
      <path opacity="0.4"
        d="M3.417 10.5H17.442"
        stroke="#fff"
        stroke-width="1.5"
        stroke-miterlimit="10"
        stroke-linecap="round"
        stroke-linejoin="round"></path>
    </svg>`
      : `<svg xmlns="http://www.w3.org/2000/svg" width="21" height="21" viewBox="0 0 21 21" fill="none">
      <path d="M8.47485 15.5583L3.41652 10.5L8.47485 5.44165"
        stroke="#fff"
        stroke-width="1.5"
        stroke-miterlimit="10"
        stroke-linecap="round"
        stroke-linejoin="round"></path>
      <path opacity="0.4"
        d="M17.583 10.5H3.55801"
        stroke="#fff"
        stroke-width="1.5"
        stroke-miterlimit="10"
        stroke-linecap="round"
        stroke-linejoin="round"></path>
    </svg>`;

    if (nextBtn) {
      const label =
        wizardStep === TOTAL_STEPS
          ? spgIsEn()
            ? "Generate proposal"
            : "إنشاء العرض"
          : spgIsEn()
            ? "Next"
            : "التالي";

      nextBtn.innerHTML =
        `${label} ${nextArrowSvg}`;
    }

    const prevBtn =
      $("#spgWizardPrev");

    if (prevBtn) {
      prevBtn.disabled =
        wizardStep === 1;
    }
  }

  function renderStepDots() {
    const dots =
      $("#spgStepDots");

    if (!dots) return;

    dots.innerHTML = "";

    for (
      let i = 1;
      i <= TOTAL_STEPS;
      i++
    ) {
      const dot =
        document.createElement("span");

      dot.className =
        "spg-step-dot";

      if (i < wizardStep) {
        dot.classList.add(
          "completed"
        );
      }

      if (i === wizardStep) {
        dot.classList.add(
          "current"
        );
      }

      dot.title =
        spgStepHeadings()[i - 1];

      dots.appendChild(dot);
    }
  }

  function validateStep(step) {
    if (step === 1) {
      const name =
        (
          $("#spgProjectName")
            ?.value || ""
        ).trim();

      if (!name) {
        $("#spgProjectName")
          ?.focus();

        $("#spgProjectName")
          ?.classList.add(
            "is-invalid"
          );

        return false;
      }

      $("#spgProjectName")
        ?.classList.remove(
          "is-invalid"
        );
    }

    if (step === 2) {
      const docsCount =
        $("#spgDocumentsTableBody")
          ?.querySelectorAll("tr").length || 0;
      const requiredMsg = $("#spgDocumentsRequired");

      if (!docsCount) {
        requiredMsg?.classList.remove("d-none");
        // The note goes away as soon as a document is in the table.
        new MutationObserver((_, watcher) => {
          if (!$("#spgDocumentsTableBody").querySelector("tr")) return;
          requiredMsg?.classList.add("d-none");
          watcher.disconnect();
        }).observe($("#spgDocumentsTableBody"), { childList: true });
        $("#spgDocDraftName")?.focus();
        return false;
      }

      requiredMsg?.classList.add("d-none");
    }

    return true;
  }

  function wizardNext() {
    if (!validateStep(wizardStep)) {
      return;
    }

    if (wizardStep >= TOTAL_STEPS) {
      // Inputs complete: the backend starts AI generation and later
      // calls window.TrsyatSPG.showReady() when the PDF is available.
      setView("generating");
      return;
    }

    wizardStep += 1;

    updateWizardUI();
  }

  function wizardPrev() {
    if (wizardStep <= 1) {
      return;
    }

    wizardStep -= 1;

    updateWizardUI();
  }

  function toggleConditionalPanels() {
    // Tender documents are a required step: the panel is always shown
    // (the old yes/no question was removed from the page).
    const docsQuestion =
      document.querySelector('input[name="spgHasDocs"]');
    const hasDocs =
      !docsQuestion ||
      document.querySelector(
        'input[name="spgHasDocs"]:checked'
      )?.value === "yes";

    const hasTeam =
      document.querySelector(
        'input[name="spgHasTeam"]:checked'
      )?.value === "yes";

    const hasContracts =
      document.querySelector(
        'input[name="spgHasContracts"]:checked'
      )?.value === "yes";

    $("#spgDocumentsPanel")
      ?.classList.toggle(
        "d-none",
        !hasDocs
      );

    $("#spgTeamPanel")
      ?.classList.toggle(
        "d-none",
        !hasTeam
      );

    $("#spgContractsPanel")
      ?.classList.toggle(
        "d-none",
        !hasContracts
      );
  }

  /*
   * ==========================
   * DOCUMENTS
   * ==========================
   */

  function resolveDocument(id, tr) {
    if (!id || !tr) return null;

    return {
      id,
      name:
        tr.dataset.spgName || "",
      description:
        tr.dataset.spgDescription || "",
      fileName:
        tr.dataset.spgFileName || "",
    };
  }

  function getDocumentDraftFields() {
    return {
      name:
        (
          $("#spgDocDraftName")
            ?.value || ""
        ).trim(),

      description:
        (
          $("#spgDocDraftDesc")
            ?.value || ""
        ).trim(),
    };
  }

  /** Error text under the field itself. False when feedback.js is not on the page. */
  function spgFieldError(selector, message) {
    if (!window.TrsyatFeedback) return false;
    TrsyatFeedback.error($(selector), message);
    $(selector).focus();
    return true;
  }

  function showDocumentFormError(message) {
    const errorEl =
      $("#spgDocDraftFileError");

    if (!errorEl) return;

    if (message) {
      errorEl.textContent =
        message;

      errorEl.classList.remove(
        "d-none"
      );
    } else {
      errorEl.textContent = "";

      errorEl.classList.add(
        "d-none"
      );
    }
  }

  function updateDocumentFormEditUI() {
    const actions =
      $("#spgDocumentEditActions");

    const card =
      $("#spgDocumentFormCard");

    const isEditing =
      Boolean(
        documentFormEditingId
      );

    actions?.classList.toggle(
      "d-none",
      !isEditing
    );

    actions?.classList.toggle(
      "d-flex",
      isEditing
    );

    card?.classList.toggle(
      "spg-collection-form-editing",
      isEditing
    );
  }

  /*
   * Keeps the editing visual state
   * consistent between all collections.
   */
  function updateCollectionFormEditUI(
    activeForm
  ) {
    const forms = [
      $("#spgDocumentFormCard"),
      $("#spgTeamFormCard"),
      $("#spgContractFormCard"),
    ];

    forms.forEach(
      (form) => {
        if (!form) return;

        form.classList.toggle(
          "spg-collection-form-editing",
          form === activeForm
        );
      }
    );
  }

  function resetDocumentForm(
    clearEditing = true
  ) {
    if (clearEditing) {
      documentFormEditingId =
        null;
    }

    const nameEl =
      $("#spgDocDraftName");

    const descEl =
      $("#spgDocDraftDesc");

    const fileEl =
      $("#spgDocDraftFile");

    const infoEl =
      $("#spgDocDraftFileInfo");

    if (nameEl) {
      nameEl.value = "";
    }

    if (descEl) {
      descEl.value = "";
    }

    if (fileEl) {
      fileEl.value = "";
    }

    if (infoEl) {
      infoEl.textContent = "";

      infoEl.classList.add(
        "d-none"
      );
    }

    showDocumentFormError("");

    nameEl?.classList.remove(
      "is-invalid"
    );

    updateDocumentFormEditUI();

    if (
      !teamFormEditingId &&
      !contractFormEditingId
    ) {
      updateCollectionFormEditUI(
        null
      );
    }
  }

  function setSpgFormFieldValue(
    selector,
    value
  ) {
    const el = $(selector);

    if (!el) {
      return;
    }

    const normalized =
      value == null
        ? ""
        : String(value);

    if (el.tagName === "SELECT") {
      el.value = normalized;

      if (
        el.value !== normalized &&
        normalized.trim()
      ) {
        const match = Array.from(
          el.options
        ).find(
          (opt) =>
            opt.text.trim() ===
              normalized.trim() ||
            opt.value === normalized
        );

        if (match) {
          el.value = match.value;
        }
      }

      return;
    }

    el.value = normalized;
  }

  function scrollSpgCollectionFormIntoView(
    formCard,
    focusEl
  ) {
    if (!formCard) {
      return;
    }

    requestAnimationFrame(() => {
      formCard.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });

      const target =
        focusEl ||
        formCard.querySelector(
          "input:not([type='hidden']):not([type='file']), textarea, select"
        );

      if (
        !target ||
        typeof target.focus !==
          "function"
      ) {
        return;
      }

      try {
        target.focus({
          preventScroll: true,
        });
      } catch (_err) {
        target.focus();
      }
    });
  }

  function loadDocumentIntoForm(
    doc
  ) {
    documentFormEditingId =
      doc.id;

    teamFormEditingId = null;
    contractFormEditingId = null;

    const nameEl =
      $("#spgDocDraftName");

    const descEl =
      $("#spgDocDraftDesc");

    const infoEl =
      $("#spgDocDraftFileInfo");

    if (nameEl) {
      nameEl.value =
        doc.name || "";
    }

    if (descEl) {
      descEl.value =
        doc.description || "";
    }

    if (infoEl) {
      if (doc.fileName) {
        infoEl.textContent = spgIsEn()
          ? `Current file: ${doc.fileName}`
          : `الملف الحالي: ${doc.fileName}`;

        infoEl.classList.remove(
          "d-none"
        );
      } else {
        infoEl.textContent = "";

        infoEl.classList.add(
          "d-none"
        );
      }
    }

    const fileEl =
      $("#spgDocDraftFile");

    if (fileEl) {
      fileEl.value = "";
    }

    showDocumentFormError("");

    nameEl?.classList.remove(
      "is-invalid"
    );

    updateCollectionFormEditUI(
      $("#spgDocumentFormCard")
    );

    updateDocumentFormEditUI();

    scrollSpgCollectionFormIntoView(
      $("#spgDocumentFormCard"),
      nameEl
    );
  }

  function saveDocumentEditMetadata() {
    if (!documentFormEditingId) {
      return;
    }

    const { name } =
      getDocumentDraftFields();

    if (!name) {
      const message = spgIsEn() ? "Please enter a file name" : "يرجى إدخال اسم الملف";
      if (spgFieldError("#spgDocDraftName", message)) return;
      showDocumentFormError(message);

      $("#spgDocDraftName")
        ?.classList.add(
          "is-invalid"
        );

      $("#spgDocDraftName")
        ?.focus();

      return;
    }

    showDocumentFormError("");

    $("#spgDocDraftName")
      ?.classList.remove(
        "is-invalid"
      );

    resetDocumentForm(true);

    spgAlertSaved();
  }

  function bindDocumentUploadForm() {
    if (documentUploadBound) {
      return;
    }

    const uploadBox =
      $("#spgDocUploadBox");

    const fileInput =
      $("#spgDocDraftFile");

    if (!uploadBox || !fileInput) {
      return;
    }

    documentUploadBound = true;

    const MAX_SIZE =
      500 * 1024 * 1024;

    const handleFile =
      (file) => {
        const infoEl =
          $("#spgDocDraftFileInfo");

        showDocumentFormError("");

        if (!file) return;

        if (file.size > MAX_SIZE) {
          showDocumentFormError(
            spgIsEn()
              ? "File size exceeds 500 MB"
              : "حجم الملف أكبر من 500 ميغابايت"
          );

          if (infoEl) {
            infoEl.classList.add(
              "d-none"
            );

            infoEl.textContent = "";
          }

          return;
        }

        if (infoEl) {
          infoEl.textContent = spgIsEn()
            ? `Selected file: ${file.name}`
            : `تم اختيار الملف: ${file.name}`;

          infoEl.classList.remove(
            "d-none"
          );
        }

        spgAlertDocumentUploaded();
      };

    uploadBox.addEventListener(
      "click",
      (e) => {
        if (e.target === fileInput) {
          return;
        }

        fileInput.click();
      }
    );

    fileInput.addEventListener(
      "click",
      (e) =>
        e.stopPropagation()
    );

    fileInput.addEventListener(
      "change",
      () =>
        handleFile(
          fileInput.files?.[0]
        )
    );

    uploadBox.addEventListener(
      "dragover",
      (e) => {
        e.preventDefault();

        uploadBox.classList.add(
          "dragover"
        );
      }
    );

    uploadBox.addEventListener(
      "dragleave",
      () =>
        uploadBox.classList.remove(
          "dragover"
        )
    );

    uploadBox.addEventListener(
      "drop",
      (e) => {
        e.preventDefault();

        uploadBox.classList.remove(
          "dragover"
        );

        handleFile(
          e.dataTransfer.files?.[0]
        );
      }
    );

    $("#spgDocEditSave")
      ?.addEventListener(
        "click",
        () =>
          saveDocumentEditMetadata()
      );

    $("#spgDocEditCancel")
      ?.addEventListener(
        "click",
        () =>
          resetDocumentForm(true)
      );
  }

  /*
   * ==========================
   * TEAM MEMBERS
   * ==========================
   */

  function resolveTeamMember(
    id,
    tr
  ) {
    if (!id || !tr) {
      return null;
    }

    return {
      id,

      name:
        tr.dataset.spgName || "",

      nationality:
        tr.dataset.spgNationality || "",

      jobTitle:
        tr.dataset.spgJobTitle || "",

      degree:
        tr.dataset.spgDegree || "",

      years:
        tr.dataset.spgYears || "",

      experiences:
        tr.dataset.spgExperiences || "",

      summary:
        tr.dataset.spgSummary || "",

      cvFileName:
        tr.dataset.spgCvFileName || "",
    };
  }

  function getTeamCvFileName() {
    const fromFile =
      $("#spgTeamDraftCvFile")
        ?.files?.[0]?.name || "";

    if (fromFile) {
      return fromFile.trim();
    }

    return (
      $("#spgTeamDraftCvFileName")
        ?.value || ""
    ).trim();
  }

  function showTeamCvFileError(message) {
    const errorEl =
      $("#spgTeamDraftCvFileError");

    if (!errorEl) {
      return;
    }

    if (message) {
      errorEl.textContent =
        message;

      errorEl.classList.remove(
        "d-none"
      );
    } else {
      errorEl.textContent = "";

      errorEl.classList.add(
        "d-none"
      );
    }
  }

  function setTeamCvFileDisplay(
    fileName,
    options = {}
  ) {
    const infoEl =
      $("#spgTeamDraftCvFileInfo");

    const hiddenEl =
      $("#spgTeamDraftCvFileName");

    const name =
      (fileName || "").trim();

    if (hiddenEl) {
      hiddenEl.value = name;
    }

    if (!infoEl) {
      return;
    }

    if (!name) {
      infoEl.textContent = "";

      infoEl.classList.add(
        "d-none"
      );

      return;
    }

    const prefix =
      options.isCurrent
        ? spgIsEn()
          ? "Current file: "
          : "الملف الحالي: "
        : spgIsEn()
          ? "Selected file: "
          : "تم اختيار الملف: ";

    infoEl.textContent =
      `${prefix}${name}`;

    infoEl.classList.remove(
      "d-none"
    );
  }

  function resetTeamCvUpload() {
    const fileEl =
      $("#spgTeamDraftCvFile");

    if (fileEl) {
      fileEl.value = "";
    }

    setTeamCvFileDisplay("");

    showTeamCvFileError("");
  }

  function bindTeamCvUploadForm() {
    if (teamCvUploadBound) {
      return;
    }

    const uploadBox =
      $("#spgTeamCvUploadBox");

    const fileInput =
      $("#spgTeamDraftCvFile");

    if (!uploadBox || !fileInput) {
      return;
    }

    teamCvUploadBound = true;

    const MAX_SIZE =
      500 * 1024 * 1024;

    const handleFile =
      (file) => {
        showTeamCvFileError("");

        if (!file) {
          return;
        }

        if (file.size > MAX_SIZE) {
          showTeamCvFileError(
            spgIsEn()
              ? "File size exceeds 500 MB"
              : "حجم الملف أكبر من 500 ميغابايت"
          );

          setTeamCvFileDisplay("");

          return;
        }

        setTeamCvFileDisplay(
          file.name
        );

        spgAlertDocumentUploaded();
      };

    uploadBox.addEventListener(
      "click",
      (e) => {
        if (e.target === fileInput) {
          return;
        }

        fileInput.click();
      }
    );

    fileInput.addEventListener(
      "click",
      (e) =>
        e.stopPropagation()
    );

    fileInput.addEventListener(
      "change",
      () =>
        handleFile(
          fileInput.files?.[0]
        )
    );

    uploadBox.addEventListener(
      "dragover",
      (e) => {
        e.preventDefault();

        uploadBox.classList.add(
          "dragover"
        );
      }
    );

    uploadBox.addEventListener(
      "dragleave",
      () =>
        uploadBox.classList.remove(
          "dragover"
        )
    );

    uploadBox.addEventListener(
      "drop",
      (e) => {
        e.preventDefault();

        uploadBox.classList.remove(
          "dragover"
        );

        handleFile(
          e.dataTransfer.files?.[0]
        );
      }
    );
  }

  function getTeamDraftFields() {
    return {
      name:
        (
          $("#spgTeamDraftName")
            ?.value || ""
        ).trim(),

      nationality:
        (
          $("#spgTeamDraftNationality")
            ?.value || ""
        ).trim(),

      jobTitle:
        (
          $("#spgTeamDraftJobTitle")
            ?.value || ""
        ).trim(),

      degree:
        (
          $("#spgTeamDraftDegree")
            ?.value || ""
        ).trim(),

      years:
        (
          $("#spgTeamDraftYears")
            ?.value || ""
        ).trim(),

      cvFileName: getTeamCvFileName(),

      summary:
        (
          $("#spgTeamDraftSummary")
            ?.value || ""
        ).trim(),
    };
  }

  function showTeamFormError(
    message
  ) {
    const errorEl =
      $("#spgTeamFormError");

    if (!errorEl) return;

    if (message) {
      errorEl.textContent =
        message;

      errorEl.classList.remove(
        "d-none"
      );
    } else {
      errorEl.textContent = "";

      errorEl.classList.add(
        "d-none"
      );
    }
  }

  function updateTeamFormEditUI() {
    const primaryActions =
      $("#spgTeamFormPrimaryActions");

    const editActions =
      $("#spgTeamEditActions");

    const card =
      $("#spgTeamFormCard");

    const isEditing =
      Boolean(teamFormEditingId);

    primaryActions?.classList.toggle(
      "d-none",
      isEditing
    );

    editActions?.classList.toggle(
      "d-none",
      !isEditing
    );

    editActions?.classList.toggle(
      "d-flex",
      isEditing
    );

    card?.classList.toggle(
      "spg-collection-form-editing",
      isEditing
    );
  }

  function resetTeamForm(
    clearEditing = true
  ) {
    if (clearEditing) {
      teamFormEditingId =
        null;
    }

    const fields = [
      "#spgTeamDraftName",
      "#spgTeamDraftNationality",
      "#spgTeamDraftJobTitle",
      "#spgTeamDraftDegree",
      "#spgTeamDraftYears",
    ];

    fields.forEach(
      (selector) => {
        const el = $(selector);

        if (el) {
          el.value = "";
        }
      }
    );

    setSpgFormFieldValue(
      "#spgTeamDraftSummary",
      ""
    );

    resetTeamCvUpload();

    showTeamFormError("");

    updateTeamFormEditUI();

    if (
      !documentFormEditingId &&
      !contractFormEditingId
    ) {
      updateCollectionFormEditUI(
        null
      );
    }
  }

  function loadTeamMemberIntoForm(
    member
  ) {
    teamFormEditingId =
      member.id;

    documentFormEditingId = null;
    contractFormEditingId = null;

    setSpgFormFieldValue(
      "#spgTeamDraftName",
      member.name || ""
    );

    setSpgFormFieldValue(
      "#spgTeamDraftNationality",
      member.nationality || ""
    );

    setSpgFormFieldValue(
      "#spgTeamDraftJobTitle",
      member.jobTitle || ""
    );

    setSpgFormFieldValue(
      "#spgTeamDraftDegree",
      member.degree || ""
    );

    const yearsRaw =
      member.years || "";

    const yearsDigits =
      yearsRaw.match(/\d+/)?.[0] ||
      yearsRaw;

    setSpgFormFieldValue(
      "#spgTeamDraftYears",
      yearsDigits
    );

    const fileEl =
      $("#spgTeamDraftCvFile");

    if (fileEl) {
      fileEl.value = "";
    }

    setTeamCvFileDisplay(
      member.cvFileName || "",
      { isCurrent: true }
    );

    setSpgFormFieldValue(
      "#spgTeamDraftSummary",
      member.summary ||
        member.experiences ||
        ""
    );

    showTeamFormError("");

    updateCollectionFormEditUI(
      $("#spgTeamFormCard")
    );

    updateTeamFormEditUI();

    scrollSpgCollectionFormIntoView(
      $("#spgTeamFormCard"),
      $("#spgTeamDraftName")
    );
  }

  function saveTeamFromForm() {
    const fields =
      getTeamDraftFields();

    if (!fields.name) {
      const message = spgIsEn() ? "Please enter the employee name" : "يرجى إدخال اسم الموظف";
      if (spgFieldError("#spgTeamDraftName", message)) return;
      showTeamFormError(message);

      $("#spgTeamDraftName")
        ?.focus();

      return;
    }

    showTeamFormError("");

    const wasEditing =
      Boolean(teamFormEditingId);

    resetTeamForm(true);

    if (wasEditing) {
      spgAlertSaved();
    } else {
      spgAlertAdded();
    }
  }

  function saveTeamEdit() {
    saveTeamFromForm();
  }

  /*
   * ==========================
   * CONTRACTS
   * ==========================
   */

  function resolveContract(
    id,
    tr
  ) {
    if (!id || !tr) {
      return null;
    }

    return {
      id,

      projectName:
        tr.dataset.spgProjectName || "",

      entity:
        tr.dataset.spgEntity || "",

      description:
        tr.dataset.spgDescription || "",

      year:
        tr.dataset.spgYear || "",

      duration:
        tr.dataset.spgDuration || "",

      cost:
        tr.dataset.spgCost || "",

      fileName:
        tr.dataset.spgContractFileName || "",
    };
  }

  function showContractFileError(message) {
    const errorEl =
      $("#spgContractDraftFileError");

    if (!errorEl) {
      return;
    }

    if (message) {
      errorEl.textContent = message;

      errorEl.classList.remove("d-none");
    } else {
      errorEl.textContent = "";

      errorEl.classList.add("d-none");
    }
  }

  function setContractFileDisplay(
    fileName,
    options = {}
  ) {
    const infoEl =
      $("#spgContractDraftFileInfo");

    const hiddenEl =
      $("#spgContractDraftFileName");

    const name =
      (fileName || "").trim();

    if (hiddenEl) {
      hiddenEl.value = name;
    }

    if (!infoEl) {
      return;
    }

    if (!name) {
      infoEl.textContent = "";

      infoEl.classList.add("d-none");

      return;
    }

    const prefix = options.isCurrent
      ? spgIsEn()
        ? "Current file: "
        : "الملف الحالي: "
      : spgIsEn()
        ? "Selected file: "
        : "تم اختيار الملف: ";

    infoEl.textContent = `${prefix}${name}`;

    infoEl.classList.remove("d-none");
  }

  function resetContractUpload() {
    const fileEl =
      $("#spgContractDraftFile");

    if (fileEl) {
      fileEl.value = "";
    }

    setContractFileDisplay("");

    showContractFileError("");
  }

  function bindContractUploadForm() {
    if (contractUploadBound) {
      return;
    }

    const uploadBox =
      $("#spgContractUploadBox");

    const fileInput =
      $("#spgContractDraftFile");

    if (!uploadBox || !fileInput) {
      return;
    }

    contractUploadBound = true;

    const MAX_SIZE =
      500 * 1024 * 1024;

    const handleFile = (file) => {
      showContractFileError("");

      if (!file) {
        return;
      }

      if (file.size > MAX_SIZE) {
        showContractFileError(
          spgIsEn()
            ? "File size exceeds 500 MB"
            : "حجم الملف أكبر من 500 ميغابايت"
        );

        setContractFileDisplay("");

        return;
      }

      setContractFileDisplay(file.name);

      spgAlertDocumentUploaded();
    };

    uploadBox.addEventListener(
      "click",
      (e) => {
        if (e.target === fileInput) {
          return;
        }

        fileInput.click();
      }
    );

    fileInput.addEventListener(
      "click",
      (e) =>
        e.stopPropagation()
    );

    fileInput.addEventListener(
      "change",
      () =>
        handleFile(
          fileInput.files?.[0]
        )
    );

    uploadBox.addEventListener(
      "dragover",
      (e) => {
        e.preventDefault();

        uploadBox.classList.add(
          "dragover"
        );
      }
    );

    uploadBox.addEventListener(
      "dragleave",
      () =>
        uploadBox.classList.remove(
          "dragover"
        )
    );

    uploadBox.addEventListener(
      "drop",
      (e) => {
        e.preventDefault();

        uploadBox.classList.remove(
          "dragover"
        );

        handleFile(
          e.dataTransfer.files?.[0]
        );
      }
    );
  }

  function getContractDraftFields() {
    return {
      projectName:
        (
          $("#spgContractDraftProjectName")
            ?.value || ""
        ).trim(),

      entity:
        (
          $("#spgContractDraftEntity")
            ?.value || ""
        ).trim(),

      description:
        (
          $("#spgContractDraftDescription")
            ?.value || ""
        ).trim(),

      year:
        (
          $("#spgContractDraftYear")
            ?.value || ""
        ).trim(),

      duration:
        (
          $("#spgContractDraftDuration")
            ?.value || ""
        ).trim(),

      cost:
        (
          $("#spgContractDraftCost")
            ?.value || ""
        ).trim(),

      fileName:
        (
          $("#spgContractDraftFileName")
            ?.value || ""
        ).trim(),
    };
  }

  function showContractFormError(
    message
  ) {
    const errorEl =
      $("#spgContractFormError");

    if (!errorEl) return;

    if (message) {
      errorEl.textContent =
        message;

      errorEl.classList.remove(
        "d-none"
      );
    } else {
      errorEl.textContent = "";

      errorEl.classList.add(
        "d-none"
      );
    }
  }

  function updateContractFormEditUI() {
    const primaryActions =
      $("#spgContractFormPrimaryActions");

    const editActions =
      $("#spgContractEditActions");

    const card =
      $("#spgContractFormCard");

    const isEditing =
      Boolean(
        contractFormEditingId
      );

    primaryActions?.classList.toggle(
      "d-none",
      isEditing
    );

    editActions?.classList.toggle(
      "d-none",
      !isEditing
    );

    editActions?.classList.toggle(
      "d-flex",
      isEditing
    );

    card?.classList.toggle(
      "spg-collection-form-editing",
      isEditing
    );
  }

  function resetContractForm(
    clearEditing = true
  ) {
    if (clearEditing) {
      contractFormEditingId =
        null;
    }

    const fields = [
      "#spgContractDraftProjectName",
      "#spgContractDraftEntity",
      "#spgContractDraftDescription",
      "#spgContractDraftYear",
      "#spgContractDraftDuration",
      "#spgContractDraftCost",
      "#spgContractDraftFileName",
    ];

    fields.forEach(
      (selector) => {
        const el = $(selector);

        if (el) {
          el.value = "";
        }
      }
    );

    resetContractUpload();

    showContractFormError("");

    updateContractFormEditUI();

    if (
      !documentFormEditingId &&
      !teamFormEditingId
    ) {
      updateCollectionFormEditUI(
        null
      );
    }
  }

  function loadContractIntoForm(
    contract
  ) {
    contractFormEditingId =
      contract.id;

    documentFormEditingId = null;
    teamFormEditingId = null;

    $("#spgContractDraftProjectName").value =
      contract.projectName || "";

    $("#spgContractDraftEntity").value =
      contract.entity || "";

    $("#spgContractDraftDescription").value =
      contract.description || "";

    $("#spgContractDraftYear").value =
      contract.year || "";

    $("#spgContractDraftDuration").value =
      contract.duration || "";

    $("#spgContractDraftCost").value =
      contract.cost || "";

    setContractFileDisplay(
      contract.fileName || "",
      { isCurrent: true }
    );

    const fileEl =
      $("#spgContractDraftFile");

    if (fileEl) {
      fileEl.value = "";
    }

    showContractFileError("");

    showContractFormError("");

    updateCollectionFormEditUI(
      $("#spgContractFormCard")
    );

    updateContractFormEditUI();

    scrollSpgCollectionFormIntoView(
      $("#spgContractFormCard"),
      $("#spgContractDraftProjectName")
    );
  }

  function saveContractFromForm() {
    const fields =
      getContractDraftFields();

    if (!fields.projectName) {
      const message = spgIsEn() ? "Please enter the project name" : "يرجى إدخال اسم المشروع";
      if (spgFieldError("#spgContractDraftProjectName", message)) return;
      showContractFormError(message);

      $("#spgContractDraftProjectName")
        ?.focus();

      return;
    }

    showContractFormError("");

    const wasEditing =
      Boolean(contractFormEditingId);

    resetContractForm(true);

    if (wasEditing) {
      spgAlertSaved();
    } else {
      spgAlertAdded();
    }
  }

  function saveContractEdit() {
    saveContractFromForm();
  }

  const SPG_DESC_VIEW_MORE_MIN = 72;

  function spgDescriptionDataLabel() {
    return spgIsEn() ? "Description" : "الوصف";
  }

  function spgViewMoreText() {
    return spgIsEn() ? "View more" : "عرض المزيد";
  }

  function spgEscapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function spgGetRowDescription(tr) {
    return tr?.getAttribute("data-spg-description")?.trim() || "";
  }

  function spgBuildDescriptionCellHtml(description) {
    const text = description.trim();
    return `<div class="d-flex align-items-end text-dark-gray">
      <p class="ellipse-text">${spgEscapeHtml(text)}</p>
      <a href="#" class="colored text-decoration-underline fz-12 text-nowrap"
        data-bs-toggle="modal" data-bs-target="#spgCollectionDetailModal">${spgViewMoreText()}</a>
    </div>`;
  }

  /** Plain description cells → truncated + View more when text is long. */
  function spgEnhanceDescriptionCells() {
    const label = spgDescriptionDataLabel();
    document
      .querySelectorAll(`td[data-label="${label}"]`)
      .forEach((td) => {
        if (td.querySelector(".ellipse-text")) {
          return;
        }

        const tr = td.closest("tr");
        const span = td.querySelector("span");
        const text = (
          spgGetRowDescription(tr) ||
          span?.textContent ||
          ""
        ).trim();

        if (!text || text.length < SPG_DESC_VIEW_MORE_MIN) {
          return;
        }

        td.innerHTML = spgBuildDescriptionCellHtml(text);
      });
  }

  function bindDescriptionDetailModal() {
    const modalEl = document.getElementById(
      "spgCollectionDetailModal"
    );

    if (!modalEl || modalEl.dataset.spgDetailBound) {
      return;
    }

    modalEl.dataset.spgDetailBound = "1";

    modalEl.addEventListener("show.bs.modal", (event) => {
      const trigger = event.relatedTarget;
      const tr = trigger?.closest("tr");
      if (!tr) {
        return;
      }

      const titleEl = document.getElementById(
        "spgCollectionDetailTitle"
      );
      const bodyEl = document.querySelector(
        "#spgCollectionDetailBody .spg-collection-detail-body"
      );

      const title =
        tr.getAttribute("data-spg-name") ||
        tr.getAttribute("data-spg-project-name") ||
        (spgIsEn() ? "Details" : "التفاصيل");

      const body =
        spgGetRowDescription(tr) ||
        tr
          .querySelector(`td[data-label="${spgDescriptionDataLabel()}"] .ellipse-text`)
          ?.textContent?.trim() ||
        "";

      if (titleEl) {
        titleEl.textContent = title;
      }

      if (bodyEl) {
        bodyEl.textContent = body;
      }
    });
  }

  /*
   * ==========================
   * COLLECTION TABLE ACTIONS
   * ==========================
   */

  function bindCollectionTableActions() {
    /*
     * ==========================
     * DOCUMENTS
     * ==========================
     */

    const docBody =
      $("#spgDocumentsTableBody");

    if (
      docBody &&
      !docBody.dataset.spgActionsBound
    ) {
      docBody.dataset.spgActionsBound =
        "1";

      docBody.addEventListener(
        "click",
        (e) => {
          const editBtn =
            e.target.closest(
              ".spg-doc-edit"
            );

          const deleteBtn =
            e.target.closest(
              ".spg-doc-delete"
            );

          const tr =
            e.target.closest("tr");

          if (editBtn) {
            const doc =
              resolveDocument(
                editBtn.dataset.id,
                tr
              );

            if (doc) {
              loadDocumentIntoForm(
                doc
              );
            }

            return;
          }

          if (deleteBtn) {
            spgConfirmDelete().then(
              (confirmed) => {
                if (!confirmed) {
                  return;
                }

                const id =
                  deleteBtn.dataset.id;

                if (
                  documentFormEditingId ===
                  id
                ) {
                  resetDocumentForm(
                    true
                  );
                }

                tr?.remove();

                spgAlertDeleted();
              }
            );
          }
        }
      );
    }

    /*
     * ==========================
     * TEAM MEMBERS
     * ==========================
     */

    const teamBody =
      $("#spgTeamList");

    if (
      teamBody &&
      !teamBody.dataset.spgActionsBound
    ) {
      teamBody.dataset.spgActionsBound =
        "1";

      teamBody.addEventListener(
        "click",
        (e) => {
          const editBtn =
            e.target.closest(
              ".spg-team-edit"
            );

          const deleteBtn =
            e.target.closest(
              ".spg-team-delete"
            );

          const tr =
            e.target.closest("tr");

          if (editBtn) {
            const member =
              resolveTeamMember(
                editBtn.dataset.id,
                tr
              );

            if (member) {
              loadTeamMemberIntoForm(
                member
              );
            }

            return;
          }

          if (deleteBtn) {
            spgConfirmDelete().then(
              (confirmed) => {
                if (!confirmed) {
                  return;
                }

                const id =
                  deleteBtn.dataset.id;

                if (
                  teamFormEditingId ===
                  id
                ) {
                  resetTeamForm(
                    true
                  );
                }

                tr?.remove();

                spgAlertDeleted();
              }
            );
          }
        }
      );
    }

    /*
     * ==========================
     * CONTRACTS
     * ==========================
     */

    const contractBody =
      $("#spgContractsList");

    if (
      contractBody &&
      !contractBody.dataset.spgActionsBound
    ) {
      contractBody.dataset.spgActionsBound =
        "1";

      contractBody.addEventListener(
        "click",
        (e) => {
          const editBtn =
            e.target.closest(
              ".spg-contract-edit"
            );

          const deleteBtn =
            e.target.closest(
              ".spg-contract-delete"
            );

          const tr =
            e.target.closest("tr");

          if (editBtn) {
            const contract =
              resolveContract(
                editBtn.dataset.id,
                tr
              );

            if (contract) {
              loadContractIntoForm(
                contract
              );
            }

            return;
          }

          if (deleteBtn) {
            spgConfirmDelete().then(
              (confirmed) => {
                if (!confirmed) {
                  return;
                }

                const id =
                  deleteBtn.dataset.id;

                if (
                  contractFormEditingId ===
                  id
                ) {
                  resetContractForm(
                    true
                  );
                }

                tr?.remove();

                spgAlertDeleted();
              }
            );
          }
        }
      );
    }
  }

  /*
   * ==========================
   * PROJECT DRAWER
   * ==========================
   */

  function bindProjectsDrawer() {
    const root =
      $(".spg-root");

    const panel =
      $("#spgProjectsSidebar");

    const backdrop =
      $("#spgProjectsSidebarBackdrop");

    const openBtn =
      $("#spgProjectsSidebarOpen");

    const closeBtn =
      $("#spgProjectsSidebarClose");

    if (!root || !panel) {
      return;
    }

    const mobileQuery =
      window.matchMedia(
        "(max-width: 767.98px)"
      );

    function syncDrawerA11yDesktop() {
      if (!mobileQuery.matches) {
        root.classList.remove(
          "spg-projects-drawer-open"
        );

        document.body.classList.remove(
          "spg-projects-drawer-open"
        );

        backdrop?.classList.remove(
          "show"
        );

        document.body.classList.remove(
          "spg-projects-drawer-body-lock"
        );

        panel.removeAttribute(
          "aria-hidden"
        );

        panel.setAttribute(
          "role",
          "complementary"
        );

        panel.removeAttribute(
          "aria-modal"
        );

        openBtn?.setAttribute(
          "aria-expanded",
          "false"
        );

        return true;
      }

      panel.setAttribute(
        "role",
        "complementary"
      );

      panel.removeAttribute(
        "aria-modal"
      );

      panel.removeAttribute(
        "aria-hidden"
      );

      const dropdownPanel =
        $("#spgProjectsDropdownPanel");

      if (
        !root.classList.contains(
          "spg-projects-drawer-open"
        )
      ) {
        dropdownPanel?.setAttribute(
          "aria-hidden",
          "true"
        );
      } else {
        dropdownPanel?.setAttribute(
          "aria-hidden",
          "false"
        );
      }

      return false;
    }

    function isMobileDrawerViewport() {
      return mobileQuery.matches;
    }

    function syncMobileProjectSelectLabel() {
      const labelEl =
        $("#spgProjectsMobileSelectLabel");

      const list =
        $("#spgProjectList");

      if (!labelEl || !list) {
        return;
      }

      const activeItem =
        list.querySelector(
          ".spg-project-item.active"
        );

      const title =
        activeItem
          ?.querySelector(".ticket-id")
          ?.textContent?.trim() ||
        "";

      if (title) {
        labelEl.textContent =
          title;
      }
    }

    function openDrawer() {
      if (
        !isMobileDrawerViewport()
      ) {
        return;
      }

      root.classList.add(
        "spg-projects-drawer-open"
      );

      openBtn?.setAttribute(
        "aria-expanded",
        "true"
      );

      $("#spgProjectsDropdownPanel")
        ?.setAttribute(
          "aria-hidden",
          "false"
        );
    }

    function closeDrawer() {
      if (
        !isMobileDrawerViewport()
      ) {
        return;
      }

      root.classList.remove(
        "spg-projects-drawer-open"
      );

      openBtn?.setAttribute(
        "aria-expanded",
        "false"
      );

      $("#spgProjectsDropdownPanel")
        ?.setAttribute(
          "aria-hidden",
          "true"
        );

      openBtn?.focus();
    }

    function toggleDrawer() {
      if (
        root.classList.contains(
          "spg-projects-drawer-open"
        )
      ) {
        closeDrawer();
      } else {
        openDrawer();
      }
    }

    openBtn?.addEventListener(
      "click",
      (e) => {
        e.stopPropagation();
        toggleDrawer();
      }
    );

    closeBtn?.addEventListener(
      "click",
      closeDrawer
    );

    backdrop?.addEventListener(
      "click",
      closeDrawer
    );

    document.addEventListener(
      "keydown",
      (e) => {
        if (
          e.key === "Escape" &&
          root.classList.contains(
            "spg-projects-drawer-open"
          )
        ) {
          closeDrawer();
        }
      }
    );

    document.addEventListener(
      "click",
      (e) => {
        if (
          !isMobileDrawerViewport() ||
          !root.classList.contains(
            "spg-projects-drawer-open"
          )
        ) {
          return;
        }

        const inside =
          e.target.closest(
            "#spgProjectsSidebar, #spgProjectsSidebarOpen"
          );

        if (!inside) {
          closeDrawer();
        }
      }
    );

    const projectList =
      $("#spgProjectList");

    projectList?.addEventListener(
      "click",
      (e) => {
        const item =
          e.target.closest(
            ".spg-project-item, [data-spg-dynamic-project]"
          );

        if (!item) {
          return;
        }

        $$(
          ".spg-project-item",
          projectList
        ).forEach((el) => {
          el.classList.remove(
            "active"
          );
        });

        item.classList.add(
          "active"
        );

        syncMobileProjectSelectLabel();

        if (
          isMobileDrawerViewport()
        ) {
          closeDrawer();
        }
      }
    );

    mobileQuery.addEventListener(
      "change",
      syncDrawerA11yDesktop
    );

    syncDrawerA11yDesktop();

    syncMobileProjectSelectLabel();
  }

  /*
   * ==========================
   * EVENTS
   * ==========================
   */

  function bindEvents() {
    bindProjectsDrawer();

    $$(".spg-path-card[data-proposal-type]")
      .forEach(
        (btn) => {
          btn.addEventListener(
            "click",
            () => {
              btn.classList.add(
                "active"
              );

              startWizard(
                btn.dataset.proposalType
              );
            }
          );
        }
      );

    $("#spgWizardNext")
      ?.addEventListener(
        "click",
        wizardNext
      );

    $("#spgWizardPrev")
      ?.addEventListener(
        "click",
        wizardPrev
      );

    $("#spgWizardBackToLanding")
      ?.addEventListener(
        "click",
        () =>
          setView("landing")
      );

    $$(
      'input[name="spgHasDocs"], input[name="spgHasTeam"], input[name="spgHasContracts"]'
    ).forEach(
      (input) => {
        input.addEventListener(
          "change",
          () =>
            toggleConditionalPanels()
        );
      }
    );

    bindDocumentUploadForm();
    bindTeamCvUploadForm();
    bindContractUploadForm();
    bindCollectionTableActions();

    /*
     * ==========================
     * TEAM EDIT ACTIONS
     * ==========================
     */

    $("#spgAddTeamBtn")
      ?.addEventListener(
        "click",
        () =>
          saveTeamFromForm()
      );

    $("#spgTeamEditSave")
      ?.addEventListener(
        "click",
        () =>
          saveTeamEdit()
      );

    $("#spgTeamEditCancel")
      ?.addEventListener(
        "click",
        () =>
          resetTeamForm(true)
      );

    /*
     * ==========================
     * CONTRACT EDIT ACTIONS
     * ==========================
     */

    $("#spgAddContractBtn")
      ?.addEventListener(
        "click",
        () =>
          saveContractFromForm()
      );

    $("#spgContractEditSave")
      ?.addEventListener(
        "click",
        () =>
          saveContractEdit()
      );

    $("#spgContractEditCancel")
      ?.addEventListener(
        "click",
        () =>
          resetContractForm(true)
      );

    $$("[data-spg-back-landing]").forEach((btn) => {
      btn.addEventListener("click", () => setView("landing"));
    });

    $("#spgStartNew")
      ?.addEventListener("click", () => {
        wizardStep = 1;
        setView("landing");
      });
  }

  function init() {
    if (!$(".spg-root")) {
      return;
    }

    bindEvents();

    spgEnhanceDescriptionCells();
    bindDescriptionDetailModal();

    setView(view);

    // Opened from a tender card (إدارة المناقصات → "إنشاء عرض ذكي"):
    // ?start=government&referenceNumber=…&tenderName=… skips the landing and prefills step 1.
    // The backend can also render these values directly in the inputs.
    const params = new URLSearchParams(window.location.search);
    const startType = params.get("start");

    if (startType === "government" || startType === "private") {
      const projectInput = $("#spgProjectName");
      const numberInput = $("#spgTenderNumber");

      if (projectInput && params.get("tenderName") && !projectInput.value) {
        projectInput.value = params.get("tenderName");
      }

      if (numberInput && params.get("referenceNumber") && !numberInput.value) {
        numberInput.value = params.get("referenceNumber");
      }

      startWizard(startType);
    }

    // Hooks for the backend to move between the generation states.
    initProposalPreview();
    initTokens();

    window.TrsyatSPG = Object.assign(window.TrsyatSPG || {}, {
      showGenerating: () => setView("generating"),
      showReady: () => setView("ready"),
    });
  }

  // Step "إعداد العرض الفني" workspace (#spgViewReady):
  // document viewers (page counter, zoom, full screen, jumps), consultations filter,
  // mobile chat/documents switch, and the chat UI. The chat never invents replies:
  // it shows the user's message and a waiting state, then fires "spg:chat-send"
  // for the backend, which answers through TrsyatSPG.chat.addAssistantMessage(html).
  function initProposalPreview() {
    const ws = document.getElementById("spgViewReady");
    if (!ws || !ws.classList.contains("spgw")) return;
    const isVisible = () => !ws.classList.contains("d-none");

    /* ---------- document viewers ---------- */
    const steps = [0.75, 1, 1.25, 1.5];
    const viewers = Array.from(ws.querySelectorAll("[data-spgw-doc]")).map((doc) => {
      const viewport = doc.querySelector(".spg-doc-viewport");
      const pages = Array.from(doc.querySelectorAll("[data-spg-page]"));
      const current = doc.querySelector("[data-spg-current]");
      const zoomValue = doc.querySelector("[data-spg-zoom-value]");
      const zoomIn = doc.querySelector('[data-spg-zoom="in"]');
      const zoomOut = doc.querySelector('[data-spg-zoom="out"]');
      const full = doc.querySelector("[data-spg-fullscreen]");
      let zoom = 1;
      let observer;

      const setActive = (page) => {
        if (current) current.textContent = page;
        const chips = Array.from(doc.querySelectorAll(".spg-chip"));
        chips.forEach((chip, i) => {
          const start = Number(chip.dataset.spgGoto);
          const next = chips[i + 1] ? Number(chips[i + 1].dataset.spgGoto) : Infinity;
          const on = page >= start && page < next;
          chip.classList.toggle("is-active", on);
          if (on) chip.setAttribute("aria-current", "true");
          else chip.removeAttribute("aria-current");
        });
      };
      const observe = () => {
        if (observer) observer.disconnect();
        const inside = viewport.scrollHeight > viewport.clientHeight + 1;
        observer = new IntersectionObserver(
          (entries) => entries.forEach((en) => en.isIntersecting && setActive(Number(en.target.dataset.spgPage))),
          { root: inside ? viewport : null, rootMargin: "-35% 0px -60% 0px" }
        );
        pages.forEach((p) => observer.observe(p));
      };
      const goTo = (n) => {
        const page = pages.find((p) => p.dataset.spgPage === String(n));
        if (!page) return;
        if (viewport.scrollHeight > viewport.clientHeight + 1) {
          viewport.scrollTo({ top: page.offsetTop - viewport.offsetTop - 12, behavior: "smooth" });
        } else {
          page.scrollIntoView({ behavior: "smooth", block: "start" });
        }
        page.classList.add("is-flash");
        setTimeout(() => page.classList.remove("is-flash"), 1400);
        setActive(Number(n));
      };
      const applyZoom = () => {
        viewport.style.setProperty("--spg-zoom", zoom);
        if (zoomValue) zoomValue.textContent = Math.round(zoom * 100) + "%";
        if (zoomOut) zoomOut.disabled = zoom === steps[0];
        if (zoomIn) zoomIn.disabled = zoom === steps[steps.length - 1];
      };
      zoomIn?.addEventListener("click", () => { zoom = steps[Math.min(steps.indexOf(zoom) + 1, steps.length - 1)]; applyZoom(); });
      zoomOut?.addEventListener("click", () => { zoom = steps[Math.max(steps.indexOf(zoom) - 1, 0)]; applyZoom(); });
      applyZoom();
      if (full) {
        if (!document.fullscreenEnabled || !doc.requestFullscreen) full.hidden = true;
        else full.addEventListener("click", () => {
          if (document.fullscreenElement) document.exitFullscreen();
          else doc.requestFullscreen().catch(() => {});
        });
      }
      doc.addEventListener("click", (event) => {
        const jump = event.target.closest("[data-spg-goto]");
        if (jump && doc.contains(jump)) { event.preventDefault(); goTo(jump.dataset.spgGoto); }
      });
      setActive(1);
      return { name: doc.dataset.spgwDoc, observe, goTo, reset: () => { viewport.scrollTop = 0; setActive(1); } };
    });
    const viewer = (name) => viewers.find((v) => v.name === name);
    const observeAll = () => viewers.forEach((v) => v.observe());

    const showTab = (name) => {
      const btn = document.getElementById("spgw-" + name + "-tab");
      if (btn && window.bootstrap) window.bootstrap.Tab.getOrCreateInstance(btn).show();
    };
    ws.querySelectorAll('.spgw-tabs [data-bs-toggle="tab"]').forEach((btn) =>
      btn.addEventListener("shown.bs.tab", observeAll)
    );

    /* ---------- mobile: chat / documents switch ---------- */
    const setView = (view) => {
      ws.dataset.spgwView = view;
      ws.querySelectorAll("[data-spgw-switch]").forEach((b) =>
        b.setAttribute("aria-selected", String(b.dataset.spgwSwitch === view))
      );
      if (view === "docs") observeAll();
      if (view === "chat") requestAnimationFrame(() => { const l = document.getElementById("spgwMessages"); if (l) l.scrollTop = l.scrollHeight; });
    };
    ws.querySelectorAll("[data-spgw-switch]").forEach((b) =>
      b.addEventListener("click", () => setView(b.dataset.spgwSwitch))
    );

    /* ---------- links that open a document page (chat change cards, consultations) ---------- */
    ws.addEventListener("click", (event) => {
      const open = event.target.closest("[data-spgw-open]");
      if (!open) return;
      event.preventDefault();
      const name = open.dataset.spgwOpen;
      setView("docs");
      showTab(name);
      setTimeout(() => viewer(name)?.goTo(open.dataset.spgGoto), 250);
    });

    /* ---------- consultations filter ---------- */
    const cons = ws.querySelector(".spgw-cons");
    cons?.addEventListener("change", (event) => {
      if (event.target.name !== "spgwConsFilter") return;
      const value = event.target.value;
      cons.querySelectorAll("[data-spgw-group]").forEach((g) => {
        g.hidden = value !== "all" && g.dataset.spgwGroup !== value;
      });
    });

    /* ---------- chat ---------- */
    const form = document.getElementById("spgwChatForm");
    const input = document.getElementById("spgwMessage");
    const target = document.getElementById("spgwTarget");
    const send = document.getElementById("spgwSend");
    const list = document.getElementById("spgwMessages");
    const status = document.getElementById("spgwStatus");
    const state = document.getElementById("spgwAssistantState");
    const time = () => new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    const scrollDown = () => list && (list.scrollTop = list.scrollHeight);
    const grow = () => { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 160) + "px"; };

    const setStatus = (value) => {
      if (!status) return;
      const updating = value === "updating";
      status.dataset.status = value;
      status.textContent = updating ? status.dataset.labelUpdating : status.dataset.labelReady;
      status.classList.toggle("badge-success", !updating);
      status.classList.toggle("badge-reviewed", updating);
      if (state) {
        state.classList.toggle("is-busy", updating);
        const label = state.querySelector("[data-spgw-state-label]");
        if (label) label.textContent = updating ? state.dataset.labelBusy : state.dataset.labelReady;
      }
    };
    const setBusy = (busy) => {
      if (send) send.disabled = busy;
      ws.querySelector("[data-spgw-loading]")?.remove();
      if (busy) {
        const tpl = document.getElementById("spgwLoadingTpl");
        if (tpl) list.appendChild(tpl.content.cloneNode(true));
        scrollDown();
      }
      setStatus(busy ? "updating" : "ready");
    };

    if (form && input && list) {
      input.addEventListener("input", grow);
      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
          event.preventDefault();
          form.requestSubmit();
        }
      });
      ws.querySelectorAll("[data-spgw-suggest]").forEach((chip) =>
        chip.addEventListener("click", () => { input.value = chip.dataset.spgwSuggest + " "; grow(); input.focus(); })
      );
      ws.querySelectorAll("[data-spgw-ask]").forEach((btn) =>
        btn.addEventListener("click", () => {
          input.value = btn.dataset.spgwAsk;
          if (target) {
            const value = btn.dataset.spgwAskDoc + "-" + btn.dataset.spgwAskPage;
            target.value = Array.from(target.options).some((o) => o.value === value) ? value : "";
          }
          grow();
          setView("chat");
          input.focus();
        })
      );
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const message = input.value.trim();
        if (!message || (send && send.disabled)) return;
        const tpl = document.getElementById("spgwUserTpl");
        const node = tpl.content.cloneNode(true);
        node.querySelector(".spgw-bubble").textContent = message;
        node.querySelector(".message-time").textContent = time();
        const chosen = target && target.value ? target.options[target.selectedIndex].text : "";
        const tag = node.querySelector(".spgw-msg-target");
        if (chosen) { tag.textContent = chosen; tag.classList.remove("d-none"); }
        list.appendChild(node);
        input.value = "";
        grow();
        setBusy(true);
        ws.dispatchEvent(new CustomEvent("spg:chat-send", {
          bubbles: true,
          detail: { message, targetSection: target ? target.value : "" },
        }));
      });
    }

    window.TrsyatSPG = window.TrsyatSPG || {};
    window.TrsyatSPG.chat = {
      // html is produced by the backend (already sanitised there)
      addAssistantMessage(html) {
        const tpl = document.getElementById("spgwAssistantTpl");
        if (!tpl || !list) return;
        const node = tpl.content.cloneNode(true);
        node.querySelector(".spgw-bubble").innerHTML = html;
        node.querySelector(".message-time").textContent = time();
        setBusy(false);
        list.appendChild(node);
        scrollDown();
      },
      setBusy,
      setStatus,
    };

    new MutationObserver(() => {
      if (isVisible()) { viewers.forEach((v) => v.reset()); observeAll(); scrollDown(); }
    }).observe(ws, { attributes: true, attributeFilter: ["class"] });
    window.addEventListener("resize", () => isVisible() && observeAll());
  }

  // Usage balance. The page never changes balances or prices itself:
  // - "Use additional balance" / "كمّل عرضي بالرصيد الإضافي" fire "spg:tokens-activate" ({resume}),
  //   the backend confirms with TrsyatSPG.tokens.setExtraState("active") + setSource("extra").
  // - At the daily reset (midnight Riyadh) the backend sets the source back to "plan".
  // - showLimit(reason, {plan, hasExtra}) opens the limit modal; showPurchased() opens the top-up confirmation.
  // The countdown reads [data-tkn-reset] (ISO time from the backend), else next midnight in Riyadh.
  function initTokens() {
    const bar = document.getElementById("tknBar");
    const extra = document.getElementById("tknExtra");
    const limit = document.getElementById("tknExhaustedModal");
    if (!bar || !extra) return;
    const modal = (id) => {
      const el = document.getElementById(id);
      return el && window.bootstrap ? window.bootstrap.Modal.getOrCreateInstance(el) : null;
    };

    // countdown to the daily reset
    const nextReset = () => {
      const iso = bar.dataset.tknReset;
      if (iso) return new Date(iso).getTime();
      const now = new Date();
      const riyadh = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Riyadh" }));
      const midnight = new Date(riyadh);
      midnight.setHours(24, 0, 0, 0);
      return now.getTime() + (midnight - riyadh);
    };
    const tick = () => {
      let s = Math.max(0, Math.floor((nextReset() - Date.now()) / 1000));
      const v = [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => String(n).padStart(2, "0")).join(":");
      document.querySelectorAll("[data-tkn-countdown]").forEach((el) => (el.textContent = v));
    };
    tick();
    setInterval(tick, 1000);

    document.querySelectorAll("[data-tkn-activate]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.disabled) return;
        btn.dataset.labelIdle = btn.dataset.labelIdle || btn.innerHTML;
        btn.disabled = true;
        const label = btn.querySelector("[data-tkn-label]") || btn;
        label.textContent = btn.dataset.labelWorking || label.textContent;
        document.dispatchEvent(new CustomEvent("spg:tokens-activate", { detail: { resume: btn.hasAttribute("data-tkn-resume") } }));
      });
    });
    // Collapse / expand the usage card (open on load; closed on phones, where it would push the steps off screen)
    const tknBody = document.getElementById("tknBody");
    const tknToggle = document.querySelector(".tkn-toggle");
    if (tknBody && tknToggle) {
      const sync = (open) => {
        bar.classList.toggle("is-collapsed", !open);
        const label = open ? tknToggle.dataset.labelHide : tknToggle.dataset.labelShow;
        tknToggle.setAttribute("aria-label", label);
        tknToggle.title = label;
      };
      tknBody.addEventListener("show.bs.collapse", () => sync(true));
      tknBody.addEventListener("hide.bs.collapse", () => sync(false));
      if (window.matchMedia("(max-width: 767.98px)").matches) {
        tknBody.classList.remove("show");
        tknToggle.classList.add("collapsed");
        tknToggle.setAttribute("aria-expanded", "false");
        sync(false);
      }
    }

    document.querySelectorAll("[data-tkn-later]").forEach((btn) =>
      btn.addEventListener("click", () => document.dispatchEvent(new CustomEvent("spg:tokens-later")))
    );

    const resetButtons = () => {
      document.querySelectorAll("[data-tkn-activate]").forEach((btn) => {
        if (btn.dataset.labelIdle) btn.innerHTML = btn.dataset.labelIdle;
        btn.disabled = false;
      });
    };

    window.TrsyatSPG = window.TrsyatSPG || {};
    window.TrsyatSPG.tokens = {
      // state: none | available | active
      setExtraState(state) {
        extra.dataset.state = state;
        if (limit) limit.dataset.extra = state === "available" ? "yes" : "no";
        resetButtons();
        if (state === "active") ["tknActivateModal", "tknExhaustedModal", "tknPurchasedModal"].forEach((id) => modal(id)?.hide());
      },
      // source: plan | extra
      setSource(source) {
        bar.dataset.source = source;
      },
      // reason: daily | plan | extra ; options.plan: monthly | semiannual | annual ; options.hasExtra: boolean
      showLimit(reason = "daily", options = {}) {
        if (!limit) return;
        limit.dataset.reason = reason;
        if (options.plan) limit.dataset.plan = options.plan;
        if (typeof options.hasExtra === "boolean") limit.dataset.extra = options.hasExtra ? "yes" : "no";
        modal("tknExhaustedModal")?.show();
      },
      showExhausted() {
        this.showLimit("daily");
      },
      showPurchased() {
        modal("tknExhaustedModal")?.hide();
        modal("tknPurchasedModal")?.show();
      },
      activationFailed: resetButtons,
    };
  }



  document.addEventListener(
    "DOMContentLoaded",
    init
  );
})();
