import { uid, type PlannerCourse, type PlannerSlot } from './types';

const DAY_RE =
  /\b(senin|selasa|rabu|kamis|jum'?at|jumat|sabtu|minggu|ahad|mon(?:day)?|tue(?:sday)?|wed(?:nesday)?|thu(?:rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)\b/gi;
const DAY_INDEX: Record<string, number> = {
  senin: 0,
  selasa: 1,
  rabu: 2,
  kamis: 3,
  jumat: 4,
  "jum'at": 4,
  sabtu: 5,
  minggu: 6,
  ahad: 6,
  mon: 0,
  tue: 1,
  wed: 2,
  thu: 3,
  fri: 4,
  sat: 5,
  sun: 6,
};
const T = String.raw`(\d{1,2})\s?[:.]\s?(\d{2})`;
const RANGE_RE = new RegExp(
  String.raw`${T}\s*(?:-|–|—|~|s\.?\/?d\.?|sampai|to)\s*${T}`,
  'gi',
);
const CODE_RE = /^[A-Z]{2,4}[- ]?\d{3,5}[A-Z]?$/;
const ROMAN = /^(I|II|III|IV|V|VI)$/;
const CLASS_RE =
  /^(?:kelas\s*|kls\.?\s*)?([A-Z]{1,2}\d{0,2}|\d{1,2}[A-Z]?|[A-Z]{1,3}-[A-Z0-9]{1,3})$/i;
const HEADER_WORDS = /\b(mata\s*kuliah|matkul|kode|kelas|hari|jam|waktu|ruang|dosen|sks)\b/gi;

function dayIndex(word: string) {
  const w = word.toLowerCase();
  return DAY_INDEX[w] ?? DAY_INDEX[w.slice(0, 3)];
}

/** Perbaiki salah baca OCR yang umum di angka jam: O -> 0, l/I -> 1. */
export function fixOcr(line: string) {
  return line.replace(
    /([0-9OoIl|]{1,2})\s?([:.])\s?([0-9OoIl]{2})(?![A-Za-z])/g,
    (all, h: string, sep: string, m: string) => {
      const fix = (s: string) => s.replace(/[Oo]/g, '0').replace(/[Il|]/g, '1');
      const H = fix(h);
      const M = fix(m);
      if (!/^\d+$/.test(H + M) || +H > 23 || +M > 59) return all;
      return `${H}${sep}${M}`;
    },
  );
}

export type ParseIssue = { line: number; text: string; reason: string };
export type ParseResult = { courses: PlannerCourse[]; issues: ParseIssue[] };

type Found = { index: number; length: number };

export function parseScheduleText(text: string): ParseResult {
  const courses: PlannerCourse[] = [];
  const issues: ParseIssue[] = [];
  let context: { name: string; code?: string; line: number; used: boolean } | null = null;
  const lines = text.split(/\r?\n/);

  const flushContext = () => {
    if (context && !context.used) {
      issues.push({
        line: context.line,
        text: context.name,
        reason: 'Tidak ada hari dan jam di baris ini atau di bawahnya.',
      });
    }
  };

  lines.forEach((raw, i) => {
    const line = fixOcr(raw).replace(/\s+$/, '');
    if (!line.trim()) return;
    const lineNo = i + 1;

    const days: (Found & { day: number })[] = [];
    for (const m of line.matchAll(DAY_RE)) {
      days.push({ index: m.index!, length: m[0].length, day: dayIndex(m[1]) });
    }
    const ranges: (Found & { start: number; end: number })[] = [];
    for (const m of line.matchAll(RANGE_RE)) {
      const [h1, m1, h2, m2] = [m[1], m[2], m[3], m[4]].map(Number);
      ranges.push({
        index: m.index!,
        length: m[0].length,
        start: h1 * 60 + m1,
        end: h2 * 60 + m2,
      });
    }

    if (!ranges.length) {
      const words = line.match(HEADER_WORDS)?.length ?? 0;
      if (words >= 2) return;
      if (days.length) {
        issues.push({ line: lineNo, text: line.trim(), reason: 'Ada hari tapi jamnya tidak terbaca.' });
        return;
      }
      flushContext();
      const fields = splitFields(line);
      const code = fields.find((f) => CODE_RE.test(f));
      const name = fields.filter((f) => f !== code).join(' ').trim();
      context = name ? { name, code, line: lineNo, used: false } : null;
      return;
    }

    const slots: Omit<PlannerSlot, 'room'>[] = [];
    for (const r of ranges) {
      const before = days.filter((d) => d.index < r.index).pop();
      const after = days.find((d) => d.index > r.index);
      const d = before ?? after;
      if (!d) {
        issues.push({ line: lineNo, text: line.trim(), reason: 'Jam terbaca tapi harinya tidak ada.' });
        return;
      }
      if (r.end <= r.start) {
        issues.push({
          line: lineNo,
          text: line.trim(),
          reason: 'Jam selesai lebih awal dari jam mulai.',
        });
        return;
      }
      slots.push({ day: d.day, start: r.start, end: r.end });
    }

    const cuts = [...days, ...ranges].sort((a, b) => a.index - b.index);
    const firstCut = cuts[0].index;
    const lastCut = cuts[cuts.length - 1];
    const head = splitFields(line.slice(0, firstCut));
    const tail = splitFields(line.slice(lastCut.index + lastCut.length));

    let code = head.find((f) => CODE_RE.test(f));
    let rest = head.filter((f) => f !== code);
    let label = '';
    const classField = [...rest]
      .reverse()
      .find((f) => CLASS_RE.test(f) && (!ROMAN.test(f) || rest.length > 1));
    if (classField && rest.length > 1) {
      label = classField.replace(/^(kelas|kls\.?)\s*/i, '');
      rest = rest.filter((f) => f !== classField);
    } else if (rest.length === 1) {
      const words = rest[0].split(/\s+/);
      const last = words[words.length - 1];
      if (words.length > 1 && CLASS_RE.test(last) && !ROMAN.test(last)) {
        label = last.replace(/^(kelas|kls\.?)\s*/i, '');
        rest = [words.slice(0, -1).join(' ')];
      } else if (context && CLASS_RE.test(rest[0])) {
        label = rest[0].replace(/^(kelas|kls\.?)\s*/i, '');
        rest = [];
      }
    }
    if (/^([a-z])\1$/i.test(label) && label[0] !== label[1]) label = label[0].toUpperCase();
    let name = rest.filter((f) => !/^\d+\s*sks$/i.test(f)).join(' ').trim();
    if (!name && context) {
      name = context.name;
      code ??= context.code;
      context.used = true;
    }
    if (!name) {
      issues.push({ line: lineNo, text: line.trim(), reason: 'Nama mata kuliah tidak terbaca.' });
      return;
    }
    if (context && name !== context.name) {
      flushContext();
      context = null;
    }

    const room = tail.filter((f) => !/^\d+\s*sks$/i.test(f)).join(' ').trim();
    let course = courses.find((c) => c.name.toLowerCase() === name.toLowerCase());
    if (!course) {
      course = { id: uid('pc'), name, code, sections: [] };
      courses.push(course);
    }
    let section = label
      ? course.sections.find((s) => s.label.toLowerCase() === label.toLowerCase())
      : undefined;
    if (!section) {
      section = {
        id: uid('ps'),
        label: label || nextLabel(course.sections.map((s) => s.label)),
        slots: [],
      };
      course.sections.push(section);
    }
    section.slots.push(...slots.map((s) => ({ ...s, room })));
  });

  flushContext();
  return { courses, issues };
}

function splitFields(s: string) {
  return s
    .replace(/^\s*\d{1,3}[.)]?\s+(?=\S)/, '')
    .split(/\s*[|;\t]\s*|\s{2,}|\s*,\s+/)
    .flatMap((f) => {
      const m = f.trim().match(/^([A-Z]{2,4}[- ]?\d{3,5}[A-Z]?)\s+(.+)$/);
      return m ? [m[1], m[2]] : [f];
    })
    .map((f) => f.replace(/^[\s\-–:.,"'“”‘’`]+|[\s\-–:,"'“”‘’`]+$/g, ''))
    .filter(Boolean);
}

export function nextLabel(used: string[]) {
  for (let i = 0; i < 26; i++) {
    const l = String.fromCharCode(65 + i);
    if (!used.some((u) => u.toUpperCase() === l)) return l;
  }
  return String(used.length + 1);
}

export function mergePlannerCourses(
  existing: PlannerCourse[],
  incoming: PlannerCourse[],
): PlannerCourse[] {
  const out = existing.map((c) => ({ ...c, sections: [...c.sections] }));
  for (const inc of incoming) {
    const cur = out.find((c) => c.name.toLowerCase() === inc.name.toLowerCase());
    if (!cur) {
      out.push(inc);
      continue;
    }
    cur.code ??= inc.code;
    for (const s of inc.sections) {
      const i = cur.sections.findIndex((x) => x.label.toLowerCase() === s.label.toLowerCase());
      if (i >= 0) cur.sections[i] = { ...s, id: cur.sections[i].id };
      else cur.sections.push(s);
    }
  }
  return out;
}
