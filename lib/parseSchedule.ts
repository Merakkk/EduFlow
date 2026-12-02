import { GoogleGenAI, Type } from '@google/genai';

const VALID_DAYS = new Set([
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
  'Minggu',
]);

const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
]);

export interface ParsedScheduleCourse {
  code: string;
  name: string;
  lecturer: string;
  room: string;
  day: string;
  timeStart: string;
  timeEnd: string;
  sks: number;
  semester?: number;
}

function normalizeTime(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const match = /^(\d{1,2})[:.](\d{2})/.exec(value.trim());
  if (!match) return fallback;
  const h = Math.min(23, Math.max(0, Number(match[1])));
  const m = Math.min(59, Math.max(0, Number(match[2])));
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function normalizeDay(value: unknown): string {
  if (typeof value !== 'string') return 'Senin';
  const trimmed = value.trim();
  if (VALID_DAYS.has(trimmed)) return trimmed;
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('sen')) return 'Senin';
  if (lower.startsWith('sel')) return 'Selasa';
  if (lower.startsWith('rab')) return 'Rabu';
  if (lower.startsWith('kam')) return 'Kamis';
  if (lower.startsWith('jum')) return 'Jumat';
  if (lower.startsWith('sab')) return 'Sabtu';
  if (lower.startsWith('min') || lower.startsWith('ahad')) return 'Minggu';
  return 'Senin';
}

export async function parseScheduleFromImage(params: {
  image: string;
  mimeType?: string;
  apiKey?: string;
}): Promise<ParsedScheduleCourse[]> {
  const { image, mimeType = 'image/png', apiKey = process.env.GEMINI_API_KEY } = params;

  if (!image || typeof image !== 'string') {
    throw new Error('Data gambar screenshot tidak ditemukan.');
  }

  if (!apiKey) {
    throw new Error(
      'Kunci API Gemini belum dikonfigurasi pada server. Atur variabel lingkungan GEMINI_API_KEY.',
    );
  }

  const normalizedMime = ALLOWED_MIME_TYPES.has(mimeType.toLowerCase())
    ? mimeType.toLowerCase()
    : 'image/png';

  const cleanBase64 = image.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '');
  if (!cleanBase64 || cleanBase64.length > 20 * 1024 * 1024) {
    throw new Error('Ukuran gambar terlalu besar atau format data tidak valid.');
  }

  const ai = new GoogleGenAI({ apiKey });
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        inlineData: {
          mimeType: normalizedMime,
          data: cleanBase64,
        },
      },
      {
        text: `Analisis gambar screenshot jadwal kuliah ini dan ekstrak seluruh mata kuliah secara lengkap dan akurat.
Pastikan membaca nama mata kuliah, kode mata kuliah, dosen pengampu, hari, jam mulai, jam selesai, ruangan, dan SKS jika terlihat.

Aturan keluaran:
- Kembalikan JSON array valid sesuai skema.
- Hari wajib salah satu dari: "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu".
- Jika kode mata kuliah tidak terlihat, buat singkatan ringkas maksimal 10 karakter (misal "ALGO", "BASDAT").
- Format jam wajib HH:MM 24 jam (misal "08:00", "13:30").`,
      },
    ],
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        description: 'Daftar mata kuliah yang diekstrak dari gambar jadwal.',
        items: {
          type: Type.OBJECT,
          properties: {
            code: { type: Type.STRING, description: 'Kode mata kuliah (misal IF-301)' },
            name: { type: Type.STRING, description: 'Nama lengkap mata kuliah' },
            lecturer: { type: Type.STRING, description: 'Nama dosen pengampu' },
            room: { type: Type.STRING, description: 'Ruangan kelas atau lab' },
            day: { type: Type.STRING, description: 'Hari kuliah (Senin sampai Minggu)' },
            timeStart: { type: Type.STRING, description: 'Jam mulai HH:MM' },
            timeEnd: { type: Type.STRING, description: 'Jam selesai HH:MM' },
            sks: { type: Type.INTEGER, description: 'Jumlah SKS (default 3)' },
            semester: { type: Type.INTEGER, description: 'Nomor semester jika terlihat' },
          },
          required: ['name', 'day', 'timeStart', 'timeEnd'],
        },
      },
    },
  });

  const rawText = response.text || '[]';
  const parsed = JSON.parse(rawText);
  if (!Array.isArray(parsed)) {
    return [];
  }

  return parsed
    .filter((item) => item && typeof item.name === 'string' && item.name.trim().length > 0)
    .map((item, index) => {
      const sksNum = Number(item.sks);
      const semNum = Number(item.semester);
      return {
        code:
          typeof item.code === 'string' && item.code.trim()
            ? item.code.trim().slice(0, 20).toUpperCase()
            : `MK-${101 + index}`,
        name: item.name.trim().slice(0, 100),
        lecturer:
          typeof item.lecturer === 'string' && item.lecturer.trim()
            ? item.lecturer.trim().slice(0, 100)
            : 'Dosen Pengampu',
        room:
          typeof item.room === 'string' && item.room.trim()
            ? item.room.trim().slice(0, 100)
            : 'Ruang kelas',
        day: normalizeDay(item.day),
        timeStart: normalizeTime(item.timeStart, '08:00'),
        timeEnd: normalizeTime(item.timeEnd, '09:40'),
        sks: Number.isInteger(sksNum) && sksNum >= 1 && sksNum <= 12 ? sksNum : 3,
        semester: Number.isInteger(semNum) && semNum >= 1 && semNum <= 14 ? semNum : undefined,
      };
    });
}
