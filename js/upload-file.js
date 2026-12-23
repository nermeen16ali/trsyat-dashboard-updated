document.addEventListener("DOMContentLoaded", () => {
    const uploadBoxes = document.querySelectorAll(".uploadBox");
    const MAX_SIZE = 500 * 1024 * 1024; // 500 MB

    uploadBoxes.forEach(uploadBox => {
        const fileInput = uploadBox.querySelector(".fileInput");
        const fileInfo = uploadBox.querySelector(".fileInfo");
        const errorMsg = uploadBox.querySelector(".errorMsg");

        if (!fileInput || !fileInfo || !errorMsg) return;

        uploadBox.addEventListener("click", () => {
            fileInput.click();
        });

        // The box works from the keyboard like a button.
        uploadBox.tabIndex = 0;
        uploadBox.setAttribute("role", "button");
        uploadBox.addEventListener("keydown", (e) => {
            if (e.key !== "Enter" && e.key !== " ") return;
            e.preventDefault();
            fileInput.click();
        });
        fileInput.form?.addEventListener("reset", () => handleFile(null, fileInfo, errorMsg));

        uploadBox.addEventListener("dragover", (e) => {
            e.preventDefault();
            uploadBox.classList.add("dragover");
        });

        uploadBox.addEventListener("dragleave", () => {
            uploadBox.classList.remove("dragover");
        });

        uploadBox.addEventListener("drop", (e) => {
            e.preventDefault();
            uploadBox.classList.remove("dragover");
            // Put the dropped file in the field, so it is sent with the form.
            fileInput.files = e.dataTransfer.files;
            handleFile(e.dataTransfer.files[0], fileInfo, errorMsg);
        });

        fileInput.addEventListener("change", () => {
            handleFile(fileInput.files[0], fileInfo, errorMsg);
        });
    });

    function handleFile(file, fileInfo, errorMsg) {
        // reset state
        fileInfo.classList.add("d-none");
        errorMsg.classList.add("d-none");
        fileInfo.textContent = "";
        errorMsg.textContent = "";

        if (!file) return;

        if (file.size > MAX_SIZE) {
            errorMsg.textContent = "حجم الملف أكبر من 500 ميغابايت";
            errorMsg.classList.remove("d-none");
            return;
        }

        const size = file.size < 1024 * 1024
            ? `${Math.max(1, Math.round(file.size / 1024))} KB`
            : `${(file.size / (1024 * 1024)).toFixed(1)} MB`;
        // \u2068 and \u2069 keep a mixed Arabic and Latin file name in the right order.

        fileInfo.textContent = `تم اختيار الملف: \u2068${file.name}\u2069 (\u2068${size}\u2069)`;
        fileInfo.classList.remove("d-none");

        // 👉 upload logic later
        console.log("File ready to upload:", file);
    }
});