/* Preview only: there is no backend here, so a valid form shows its saving and success states instead of
   leaving the page. For production, delete this file and its <script> tags. */
window.addEventListener("submit", (e) => {
  const form = e.target;
  if (!form.matches('[data-validate][action^="/Customer/"]') || e.defaultPrevented) return;
  e.preventDefault();
  TrsyatFeedback.busy(form, true);
  setTimeout(() => {
    TrsyatFeedback.busy(form, false);
    const dialog = form.closest(".modal");
    if (dialog) {
      bootstrap.Modal.getOrCreateInstance(dialog).hide();
      form.reset();
    }
    TrsyatFeedback.toast(form.dataset.success);
  }, 900);
});
