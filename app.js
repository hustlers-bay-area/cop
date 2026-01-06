// Requirements for each form
const forms = {
  UPSC: {
    photo: { type: "jpg", widthCm: 3.5, heightCm: 4.5, maxSizeKB: 100 },
    signature: { type: "jpg", widthCm: 3.5, heightCm: 1.5, maxSizeKB: 50 }
  },
  SSC: {
    photo: { type: "png", widthCm: 3.5, heightCm: 4.5, maxSizeKB: 200 }
  }
};

const formSelect = document.getElementById("formSelect");
const docButtons = document.getElementById("docButtons");
const fileInput = document.getElementById("fileInput");
const canvas = document.getElementById("canvas");

let currentDoc = null;

// Show document buttons when form selected
formSelect.addEventListener("change", () => {
  docButtons.innerHTML = "";
  const selectedForm = forms[formSelect.value];
  if (!selectedForm) return;

  Object.keys(selectedForm).forEach(doc => {
    const btn = document.createElement("button");
    btn.textContent = `Upload ${doc}`;
    btn.onclick = () => {
      currentDoc = selectedForm[doc];
      fileInput.click();
    };
    docButtons.appendChild(btn);
  });
});

// Handle file upload
fileInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file || !currentDoc) return;

  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      // Convert cm → px (assuming 96 DPI)
      const cmToPx = cm => cm * 37.8;
      const widthPx = cmToPx(currentDoc.widthCm);
      const heightPx = cmToPx(currentDoc.heightCm);

      canvas.width = widthPx;
      canvas.height = heightPx;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, widthPx, heightPx);

      // Export to required format
      const mime = currentDoc.type === "jpg" ? "image/jpeg" : "image/png";
      canvas.toBlob(blob => {
        // Check size
        const sizeKB = blob.size / 1024;
        if (sizeKB > currentDoc.maxSizeKB) {
          alert(`File too large! ${Math.round(sizeKB)}KB > ${currentDoc.maxSizeKB}KB`);
        }

        // Download
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = `converted_${currentDoc.type}`;
        link.click();
      }, mime, 0.9); // 0.9 = quality for JPEG
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
});
