import {
  SURVEY_QUESTIONS,
  getOptionCode,
  getOptionLabel,
  type StoredSurveyResponse,
} from '../data/surveyData';

function escapeCsvCell(value: string | number): string {
  const raw = String(value);
  if (raw.includes('"') || raw.includes(';') || raw.includes('\n') || raw.includes('\r')) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

function formatDateTimePl(date: Date | null): string {
  if (!date) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

export function downloadResponsesCsv(
  responses: StoredSurveyResponse[],
  mode: 'labels' | 'codes',
): void {
  const delimiter = ';';
  const header = [
    'Lp.',
    'Data_wyslania',
    ...SURVEY_QUESTIONS.map((q) => `P${q.number}_${q.shortLabel}`),
  ];

  const rows = responses.map((res, index) => [
    index + 1,
    formatDateTimePl(res.submittedAt),
    ...SURVEY_QUESTIONS.map((q) => {
      const value = res[q.id];
      return mode === 'labels' ? getOptionLabel(q.id, value) : getOptionCode(q.id, value);
    }),
  ]);

  const csvBody = [header, ...rows]
    .map((line) => line.map(escapeCsvCell).join(delimiter))
    .join('\r\n');

  // UTF-8 BOM guarantees proper Polish diacritics inside Microsoft Excel.
  const blob = new Blob([`\uFEFF${csvBody}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const today = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download =
    mode === 'labels'
      ? `ankieta_parczew_etykiety_${today}.csv`
      : `ankieta_parczew_kody_spss_${today}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
