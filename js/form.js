document.querySelectorAll("textarea[maxlength]").forEach((textarea) => {
  const charCount = textarea.nextElementSibling;
  if (!charCount) return;
  textarea.addEventListener("input", () => {
    charCount.textContent = `${textarea.value.length}/${textarea.maxLength}`;
  });
});

document.getElementById("tenderForm")?.addEventListener("submit", (e) => {
  e.preventDefault();
  TrsyatFeedback.toast("تم إرسال النموذج.");
});
