import * as XLSX from 'xlsx';
import type {
  CanonicalMetricKey,
  CleanedEnvRow,
  ColumnProfile,
  DatasetReport,
} from './types';

const COLUMN_PATTERNS: { key: CanonicalMetricKey; patterns: RegExp[] }[] = [
  { key: 'timestamp', patterns: [/time/i, /date/i, /datetime/i, /timestamp/i, /recorded/i, /day/i] },
  { key: 'pm25', patterns: [/pm\s*2[\._\s]*5/i, /pm25/i] },
  { key: 'pm10', patterns: [/pm\s*10/i, /pm10/i] },
  { key: 'aqi', patterns: [/\baqi\b/i, /air\s*quality\s*index/i, /us_aqi/i] },
  { key: 'co', patterns: [/\bco\b/i, /carbon\s*monoxide/i] },
  { key: 'no2', patterns: [/\bno\s*2\b/i, /nitrogen\s*dioxide/i] },
  { key: 'so2', patterns: [/\bso\s*2\b/i, /sulph?ur\s*dioxide/i] },
  { key: 'ozone', patterns: [/\bo\s*3\b/i, /ozone/i] },
  { key: 'visibility', patterns: [/visib/i, /\bvis\b/i, /fog.*dist/i] },
  { key: 'temperature', patterns: [/\btemp/i, /temperature/i, /deg/i] },
  { key: 'humidity', patterns: [/humid/i, /\brh\b/i] },
  { key: 'windSpeed', patterns: [/wind/i, /\bws\b/i] },
  { key: 'pressure', patterns: [/press/i, /\bhpa\b/i, /\bmbar\b/i, /\bbp\b/i] },
];

export function mapColumnName(name: string): CanonicalMetricKey | null {
  for (const entry of COLUMN_PATTERNS) {
    if (entry.patterns.some((re) => re.test(name))) {
      return entry.key;
    }
  }
  return null;
}

function parseNumber(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  const cleaned = String(val).replace(/,/g, '').trim();
  if (!cleaned || /^n\/?a$|^null$|^nan$|^-$/i.test(cleaned)) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function isMissing(val: unknown): boolean {
  if (val === null || val === undefined) return true;
  const s = String(val).trim();
  return s === '' || /^n\/?a$|^null$|^nan$|^none$/i.test(s);
}

function parseTimestamp(val: unknown): string | null {
  if (val === null || val === undefined || val === '') return null;
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return val.toISOString();
  }
  if (typeof val === 'number' && val > 25000 && val < 70000) {
    // Excel serial date
    const utcMs = Math.round((val - 25569) * 86400 * 1000);
    const dt = new Date(utcMs);
    if (!Number.isNaN(dt.getTime())) return dt.toISOString();
  }
  const s = String(val).trim();
  const parsed = Date.parse(s);
  if (!Number.isNaN(parsed)) return new Date(parsed).toISOString();
  return null;
}

function inferType(values: unknown[]): 'number' | 'date' | 'string' | 'empty' {
  const nonEmpty = values.filter((v) => !isMissing(v));
  if (nonEmpty.length === 0) return 'empty';
  let numCount = 0;
  let dateCount = 0;
  for (const v of nonEmpty.slice(0, 60)) {
    if (v instanceof Date) {
      dateCount++;
    } else if (parseNumber(v) !== null) {
      numCount++;
    } else if (parseTimestamp(v) !== null && /[-/:]/.test(String(v))) {
      dateCount++;
    }
  }
  const total = Math.min(nonEmpty.length, 60);
  if (dateCount / total >= 0.65) return 'date';
  if (numCount / total >= 0.75) return 'number';
  return 'string';
}

export async function parseExcelDataset(file: File, slotIndex: number): Promise<DatasetReport> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
  const sheetNames = workbook.SheetNames;
  const activeSheet = sheetNames[0] || 'Sheet1';
  const sheet = workbook.Sheets[activeSheet];

  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: null,
    raw: true,
  });

  const columnNames = Array.from(
    rows.reduce<Set<string>>((acc, row) => {
      Object.keys(row).forEach((k) => acc.add(k));
      return acc;
    }, new Set())
  );

  // Detect visibility unit heuristic (km vs meters)
  const visCol = columnNames.find((c) => mapColumnName(c) === 'visibility');
  let visLooksLikeKm = false;
  if (visCol) {
    if (/\bkm\b|kilometer/i.test(visCol)) {
      visLooksLikeKm = true;
    } else {
      const nums = rows.map((r) => parseNumber(r[visCol])).filter((n): n is number => n !== null);
      if (nums.length > 0 && Math.max(...nums) <= 50) {
        visLooksLikeKm = true;
      }
    }
  }

  // Duplicate detection
  const seen = new Set<string>();
  let duplicateCount = 0;
  for (const row of rows) {
    const sig = JSON.stringify(columnNames.map((c) => row[c] ?? null));
    if (seen.has(sig)) duplicateCount++;
    else seen.add(sig);
  }

  let missingTotalCells = 0;
  const totalCells = rows.length * columnNames.length;

  const mappingByMetric = new Map<CanonicalMetricKey, string>();
  const columns: ColumnProfile[] = columnNames.map((col) => {
    const colVals = rows.map((r) => r[col]);
    const missingCount = colVals.filter((v) => isMissing(v)).length;
    missingTotalCells += missingCount;
    const mappedTo = mapColumnName(col);
    if (mappedTo && !mappingByMetric.has(mappedTo)) {
      mappingByMetric.set(mappedTo, col);
    }
    const sampleValues = colVals
      .filter((v) => !isMissing(v))
      .slice(0, 3)
      .map((v) => (v instanceof Date ? v.toISOString().slice(0, 16) : String(v).slice(0, 28)));

    return {
      name: col,
      inferredType: inferType(colVals),
      missingCount,
      missingPct: rows.length > 0 ? Math.round((missingCount / rows.length) * 1000) / 10 : 0,
      sampleValues,
      mappedTo,
    };
  });

  const tsCol = mappingByMetric.get('timestamp');
  let validTimestampCount = 0;
  let invalidTimestampCount = 0;

  const cleanedRows: CleanedEnvRow[] = rows.map((rawRow) => {
    let ts: string | null = null;
    if (tsCol) {
      ts = parseTimestamp(rawRow[tsCol]);
      if (ts) validTimestampCount++;
      else if (!isMissing(rawRow[tsCol])) invalidTimestampCount++;
    }
    const rawVis = mappingByMetric.has('visibility')
      ? parseNumber(rawRow[mappingByMetric.get('visibility')!])
      : null;

    return {
      timestamp: ts,
      rawRow,
      aqi: mappingByMetric.has('aqi') ? parseNumber(rawRow[mappingByMetric.get('aqi')!]) : null,
      pm25: mappingByMetric.has('pm25') ? parseNumber(rawRow[mappingByMetric.get('pm25')!]) : null,
      pm10: mappingByMetric.has('pm10') ? parseNumber(rawRow[mappingByMetric.get('pm10')!]) : null,
      co: mappingByMetric.has('co') ? parseNumber(rawRow[mappingByMetric.get('co')!]) : null,
      no2: mappingByMetric.has('no2') ? parseNumber(rawRow[mappingByMetric.get('no2')!]) : null,
      so2: mappingByMetric.has('so2') ? parseNumber(rawRow[mappingByMetric.get('so2')!]) : null,
      ozone: mappingByMetric.has('ozone') ? parseNumber(rawRow[mappingByMetric.get('ozone')!]) : null,
      visibilityMeters: rawVis !== null ? (visLooksLikeKm ? rawVis * 1000 : rawVis) : null,
      temperature: mappingByMetric.has('temperature')
        ? parseNumber(rawRow[mappingByMetric.get('temperature')!])
        : null,
      humidity: mappingByMetric.has('humidity')
        ? parseNumber(rawRow[mappingByMetric.get('humidity')!])
        : null,
      windSpeed: mappingByMetric.has('windSpeed')
        ? parseNumber(rawRow[mappingByMetric.get('windSpeed')!])
        : null,
      pressure: mappingByMetric.has('pressure')
        ? parseNumber(rawRow[mappingByMetric.get('pressure')!])
        : null,
    };
  });

  const mappedMetrics = Array.from(mappingByMetric.keys());
  const status = mappedMetrics.length > 0 && rows.length > 0 ? 'Processed & Linked' : 'Needs Review';

  return {
    slotIndex,
    id: `${file.name}-${Date.now()}`,
    filename: file.name,
    sheetNames,
    activeSheet,
    rowCount: rows.length,
    columnCount: columnNames.length,
    duplicateCount,
    validTimestampCount,
    invalidTimestampCount,
    missingTotalCells,
    totalCells,
    processedAt: new Date().toISOString(),
    status,
    columns,
    previewRows: rows.slice(0, 12).map((row) => {
      const normalized: Record<string, unknown> = {};
      for (const k of columnNames) {
        const v = row[k];
        normalized[k] = v instanceof Date ? v.toISOString().replace('T', ' ').slice(0, 16) : v;
      }
      return normalized;
    }),
    cleanedRows,
    mappedMetrics,
  };
}

export function computePearsonCorrelation(xs: (number | null)[], ys: (number | null)[]): number | null {
  const pairs: [number, number][] = [];
  for (let i = 0; i < Math.min(xs.length, ys.length); i++) {
    const x = xs[i];
    const y = ys[i];
    if (x !== null && y !== null && Number.isFinite(x) && Number.isFinite(y)) {
      pairs.push([x, y]);
    }
  }
  if (pairs.length < 4) return null;
  const n = pairs.length;
  const meanX = pairs.reduce((s, p) => s + p[0], 0) / n;
  const meanY = pairs.reduce((s, p) => s + p[1], 0) / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (const [x, y] of pairs) {
    const dx = x - meanX;
    const dy = y - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const denom = Math.sqrt(denX * denY);
  if (denom === 0) return null;
  return num / denom;
}
