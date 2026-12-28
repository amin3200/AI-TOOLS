// Third-party files the app loads at run time. The single-file build uses the CDN
// copies; the offline site sets window.AAI_ASSETS to point at its bundled ones.
export const ASSETS = {
  leafletCss: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css',
  leafletJs: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js',
  tesseractJs: 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js',
  tesseractOptions: {},
  pdfJs: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
  pdfWorker: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',
  fontCss: 'https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;600;800&display=swap',
  ...globalThis.AAI_ASSETS,
};
