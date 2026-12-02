import { parseScheduleFromImage } from '../lib/parseSchedule';

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Metode tidak diizinkan.' });
  }

  try {
    const { image, mimeType } = req.body ?? {};
    const courses = await parseScheduleFromImage({ image, mimeType });
    return res.status(200).json({ courses });
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : 'Gagal menganalisis gambar jadwal kuliah.';
    const status = message.includes('tidak ditemukan') || message.includes('terlalu besar')
      ? 400
      : 500;
    console.error('Error on Vercel /api/parse-schedule:', error);
    return res.status(status).json({ error: message });
  }
}
