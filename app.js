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
const exportCanvas = document.getElementById("exportCanvas");
const previewCanvas = document.getElementById("previewCanvas");

const modal = document.getElementById("modal");
const closeModal = document.getElementById("closeModal");
const formatSelect = document.getElementById("formatSelect");
const qualityRange = document.getElementById("qualityRange");
const qualityValue = document.getElementById("qualityValue");
const downloadBtn = document.getElementById("downloadBtn");
const sizeInfo = document.getElementById("sizeInfo");

let currentDoc = null;
let currentDocName = null;
let currentFormName = null;

// Convert cm → px (assuming 96 DPI)
const cmToPx = cm => cm * 37.8;

// Show document buttons when form selected
formSelect.addEventListener("change", () => {
  docButtons.innerHTML = "";
  const selectedForm = forms[formSelect.value];
  currentFormName = formSelect.value;
  if (!selectedForm) return;

  Object.keys(selectedForm).forEach(doc => {
    const btn = document.createElement("button");
    btn.textContent = `Upload ${doc}`;
    btn.onclick = () => {
      currentDoc = selectedForm[doc];
      currentDocName = doc;
      fileInput.click();
    };
    docButtons.appendChild(btn);
  });
});

// Helper: open modal and set focus
function openModal() {
  modal.hidden = false;
  modal.setAttribute('aria-hidden', 'false');
  // focus first control
  formatSelect.focus();
}

function closeModalWindow() {
  modal.hidden = true;
  modal.setAttribute('aria-hidden', 'true');
}

// Update preview canvas from export canvas and calculate size
function updatePreviewAndSize() {
  if (!exportCanvas) return;
  // draw exportCanvas into previewCanvas scaled to fit
  const maxW = 800, maxH = 600;
  const scale = Math.min(maxW / exportCanvas.width, maxH / exportCanvas.height, 1);
  previewCanvas.width = Math.round(exportCanvas.width * scale);
  previewCanvas.height = Math.round(exportCanvas.height * scale);
  const pctx = previewCanvas.getContext('2d');
  pctx.clearRect(0,0,previewCanvas.width, previewCanvas.height);
  pctx.drawImage(exportCanvas, 0, 0, previewCanvas.width, previewCanvas.height);

  const chosenFormat = formatSelect.value;
  const mime = chosenFormat === 'jpg' ? 'image/jpeg' : 'image/png';
  const quality = Number(qualityRange.value);

  exportCanvas.toBlob(blob => {
    if (!blob) return;
    const sizeKB = blob.size / 1024;
    sizeInfo.textContent = `${Math.round(sizeKB)} KB (limit: ${currentDoc.maxSizeKB} KB)`;
    sizeInfo.classList.remove('warn','ok');
    if (sizeKB > currentDoc.maxSizeKB) {
      sizeInfo.classList.add('warn');
    } else {
      sizeInfo.classList.add('ok');
    }
  }, mime, chosenFormat === 'jpg' ? quality : undefined);
}

// Handle file upload
fileInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file || !currentDoc) return;

  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      const widthPx = cmToPx(currentDoc.widthCm);
      const heightPx = cmToPx(currentDoc.heightCm);

      exportCanvas.width = widthPx;
      exportCanvas.height = heightPx;
      const ctx = exportCanvas.getContext("2d");
      ctx.clearRect(0,0,widthPx,heightPx);
      ctx.drawImage(img, 0, 0, widthPx, heightPx);

      // Prepare modal controls
      formatSelect.value = currentDoc.type === 'jpg' ? 'jpg' : 'png';
      qualityRange.value = 0.9;
      qualityValue.textContent = Number(qualityRange.value).toFixed(2);

      updatePreviewAndSize();
      openModal();
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
});

// Control listeners
formatSelect.addEventListener('change', () => updatePreviewAndSize());
qualityRange.addEventListener('input', () => {
  qualityValue.textContent = Number(qualityRange.value).toFixed(2);
  updatePreviewAndSize();
});

closeModal.addEventListener('click', closeModalWindow);

// Download handler
downloadBtn.addEventListener('click', () => {
  const chosenFormat = formatSelect.value;
  const mime = chosenFormat === 'jpg' ? 'image/jpeg' : 'image/png';
  const quality = Number(qualityRange.value);

  exportCanvas.toBlob(blob => {
    if (!blob) return;
    const sizeKB = blob.size / 1024;
    if (sizeKB > currentDoc.maxSizeKB) {
      // still allow download but warn
      if (!confirm(`Exported file is ${Math.round(sizeKB)}KB which exceeds the limit of ${currentDoc.maxSizeKB}KB. Download anyway?`)) {
        return;
      }
    }

    const ext = chosenFormat === 'jpg' ? 'jpg' : 'png';
    const filename = `${currentFormName || 'form'}_${currentDocName || 'doc'}_${Date.now()}.${ext}`;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
  }, mime, chosenFormat === 'jpg' ? quality : undefined);
});

// Keyboard accessibility
document.addEventListener('keydown', (e) => {
  if (!modal.hidden && e.key === 'Escape') {
    closeModalWindow();
  }
  if (!modal.hidden && e.key === 'Enter' && (document.activeElement === downloadBtn || document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'SELECT')) {
    e.preventDefault();
    downloadBtn.click();
  }
});

// Close modal when clicking outside content
modal.addEventListener('click', (e) => {
  if (e.target === modal) closeModalWindow();
});
