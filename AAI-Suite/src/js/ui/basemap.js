// Street map background. OpenStreetMap needs no key; its usage policy requires the
// attribution and a Referer, and forbids bulk or offline downloading of tiles.
export const baseTiles = (maxZoom) =>
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom,
    crossOrigin: true,
    referrerPolicy: 'strict-origin-when-cross-origin',
    attribution:
      '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  });
