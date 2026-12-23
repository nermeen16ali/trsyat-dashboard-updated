document.addEventListener("DOMContentLoaded", function () {
    if (typeof flatpickr === "undefined") return; // page has no date fields
    flatpickr(".flatpickr-input", {
        dateFormat: "Y-m-d",
        locale: "ar",
        disableMobile: true,
    });
});