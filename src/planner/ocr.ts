// OCR foto jadwal di browser dengan Tesseract.js (dimuat lazy saat dipakai pertama kali).

export function prepareImageForOcr(
  source: CanvasImageSource & { width: number; height: number },
): HTMLCanvasElement {
  const scale = Math.min(3, Math.max(1, 1800 / source.width));
  const w = Math.round(source.width * scale);
  const h = Math.round(source.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(source, 0, 0, w, h);
  const img = g.getImageData(0, 0, w, h);
  const px = img.data;

  const lum = new Uint8Array(w * h);
  let sum = 0;
  for (let i = 0; i < w * h; i++) {
    const v = (px[i * 4] * 299 + px[i * 4 + 1] * 587 + px[i * 4 + 2] * 114) / 1000;
    lum[i] = v;
    sum += v;
  }
  const mean = sum / (w * h);
  const darkBg = mean < 128;
  const dark = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    dark[i] = darkBg ? +(lum[i] > mean + 30) : +(lum[i] < Math.min(mean - 30, 170));
  }

  const minRun = Math.round(60 * Math.max(1, w / 1800));
  const erase = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    let start = -1;
    for (let x = 0; x <= w; x++) {
      const on = x < w && dark[y * w + x];
      if (on && start < 0) start = x;
      if (!on && start >= 0) {
        if (x - start >= minRun * 2) {
          for (let k = start; k < x; k++) erase[y * w + k] = 1;
        }
        start = -1;
      }
    }
  }
  for (let x = 0; x < w; x++) {
    let start = -1;
    for (let y = 0; y <= h; y++) {
      const on = y < h && dark[y * w + x];
      if (on && start < 0) start = y;
      if (!on && start >= 0) {
        if (y - start >= minRun) {
          for (let k = start; k < y; k++) erase[k * w + x] = 1;
        }
        start = -1;
      }
    }
  }
  for (let i = 0; i < w * h; i++) {
    const v = dark[i] && !erase[i] ? 0 : 255;
    px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = v;
    px[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return canvas;
}

export async function readScheduleImage(
  file: Blob,
  onProgress: (p: number, label: string) => void,
): Promise<string> {
  const { createWorker } = await import('tesseract.js');
  const bitmap = await createImageBitmap(file);
  const canvas = prepareImageForOcr(bitmap);
  bitmap.close();
  const worker = await createWorker('ind', 1, {
    logger: (m: { status: string; progress: number }) => {
      if (m.status === 'recognizing text') onProgress(m.progress, 'Membaca teks');
      else if (m.status.includes('load')) onProgress(m.progress, 'Mengunduh model bahasa');
    },
  });
  try {
    await worker.setParameters({ preserve_interword_spaces: '1' });
    const { data } = await worker.recognize(canvas);
    return data.text;
  } finally {
    await worker.terminate();
  }
}
