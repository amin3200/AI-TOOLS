// Third-party files the app loads at run time. The single-file build uses the CDN
// copies; the offline site sets window.AAI_ASSETS to point at its bundled ones.
export const ASSETS = {
  leafletCss: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css',
  leafletJs: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js',
  tesseractJs: 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js',
  tesseractOptions: {},
  pdfJs: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
  pdfWorker: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',
  pdfLibJs: 'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js',
  qrJs: 'https://cdn.jsdelivr.net/npm/qrcode-generator@2.0.4/dist/qrcode.js',
  jsqrJs: 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js',
  fontDir: null, // the offline site points this at its bundled report fonts
  ...globalThis.AAI_ASSETS,
};
