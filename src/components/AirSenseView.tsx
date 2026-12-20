import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { classifyAqi } from '../lib/api';
import { computePearsonCorrelation } from '../lib/excelParser';
import type { DatasetReport, EnvironmentData } from '../lib/types';
import { CharacterMascot } from './CharacterMascot';
import { DataMeta } from './DataMeta';

type AirTab = 'trends' | 'hourly' | 'daily' | 'correlation';

export function AirSenseView({
  env,
  datasets,
}: {
  env: EnvironmentData | null;
  datasets: DatasetReport[];
}) {
  const [tab, setTab] = useState<AirTab>('trends');
  const aqiMeta = classifyAqi(env?.current.usAqi ?? null);

  const pollutants = [
    { key: 'usAqi', label: 'US AQI', value: env?.current.usAqi ?? null, unit: 'AQI', digits: 0 },
    { key: 'pm25', label: 'PM2.5', value: env?.current.pm25 ?? null, unit: 'µg/m³', digits: 1 },
    { key: 'pm10', label: 'PM10', value: env?.current.pm10 ?? null, unit: 'µg/m³', digits: 1 },
    { key: 'co', label: 'CO', value: env?.current.co ?? null, unit: 'µg/m³', digits: 0 },
    { key: 'no2', label: 'NO2', value: env?.current.no2 ?? null, unit: 'µg/m³', digits: 1 },
    { key: 'so2', label: 'SO2', value: env?.current.so2 ?? null, unit: 'µg/m³', digits: 1 },
    { key: 'ozone', label: 'Ozone (O3)', value: env?.current.ozone ?? null, unit: 'µg/m³', digits: 1 },
  ];

  const hourlyPatterns = useMemo(() => {
    const buckets = Array.from({ length: 24 }, (_, hour) => ({
      hour: `${String(hour).padStart(2, '0')}:00`,
      pm25Sum: 0,
      pm25Count: 0,
      aqiSum: 0,
      aqiCount: 0,
    }));
    for (const h of env?.hourly || []) {
      const b = buckets[h.hourOfDay];
      if (!b) continue;
      if (h.pm25 !== null) {
        b.pm25Sum += h.pm25;
        b.pm25Count++;
      }
      if (h.usAqi !== null) {
        b.aqiSum += h.usAqi;
        b.aqiCount++;
      }
    }
    return buckets.map((b) => ({
      hour: b.hour,
      avgPm25: b.pm25Count ? Number((b.pm25Sum / b.pm25Count).toFixed(1)) : null,
      avgAqi: b.aqiCount ? Math.round(b.aqiSum / b.aqiCount) : null,
    }));
  }, [env]);

  const dailySummary = useMemo(() => {
    const map = new Map<string, { pm25: number[]; pm10: number[]; aqi: number[] }>();
    for (const h of env?.hourly || []) {
      const dateKey = h.time.slice(0, 10);
      if (!map.has(dateKey)) map.set(dateKey, { pm25: [], pm10: [], aqi: [] });
      const entry = map.get(dateKey)!;
      if (h.pm25 !== null) entry.pm25.push(h.pm25);
      if (h.pm10 !== null) entry.pm10.push(h.pm10);
      if (h.usAqi !== null) entry.aqi.push(h.usAqi);
    }
    return Array.from(map.entries()).map(([date, vals]) => ({
      date: date.slice(5),
      avgPm25: vals.pm25.length
        ? Number((vals.pm25.reduce((a, b) => a + b, 0) / vals.pm25.length).toFixed(1))
        : null,
      avgPm10: vals.pm10.length
        ? Number((vals.pm10.reduce((a, b) => a + b, 0) / vals.pm10.length).toFixed(1))
        : null,
      avgAqi: vals.aqi.length
        ? Math.round(vals.aqi.reduce((a, b) => a + b, 0) / vals.aqi.length)
        : null,
    }));
  }, [env]);

  const correlations = useMemo(() => {
    const h = env?.hourly || [];
    const pm25 = h.map((p) => p.pm25);
    return [
      { label: 'PM2.5 vs Humidity', r: computePearsonCorrelation(pm25, h.map((p) => p.humidity)) },
      { label: 'PM2.5 vs Wind Speed', r: computePearsonCorrelation(pm25, h.map((p) => p.windSpeed)) },
      { label: 'PM2.5 vs Temperature', r: computePearsonCorrelation(pm25, h.map((p) => p.temperature)) },
      { label: 'PM2.5 vs Visibility', r: computePearsonCorrelation(pm25, h.map((p) => p.visibilityMeters)) },
    ];
  }, [env]);

  const scatterPoints = (env?.hourly || [])
    .filter((p) => p.pm25 !== null && p.humidity !== null)
    .map((p) => ({ humidity: p.humidity!, pm25: p.pm25!, wind: p.windSpeed ?? 0 }));

  const aqQualityPct = useMemo(() => {
    const rows = env?.hourly || [];
    if (rows.length === 0) return 0;
    const present = rows.filter((r) => r.pm25 !== null && r.pm10 !== null && r.usAqi !== null).length;
    return Math.round((present / rows.length) * 100);
  }, [env]);

  const excelPmCount = datasets.reduce(
    (sum, d) => sum + d.cleanedRows.filter((r) => r.pm25 !== null).length,
    0
  );

  return (
    <div className="space-y-6">
      {/* Airi Hero Card */}
      <section className="sticker-card rounded-[2rem] bg-gradient-to-br from-[#E3FBF4] via-[#F2FCF9] to-[#E5F1FF] p-6 sm:p-7 flex flex-col md:flex-row items-start md:items-center gap-6">
        <CharacterMascot character="airi" size="lg" />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-[#0B6E5B]">
            AirSense AI · Live CAMS Atmospheric Composition
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#0F1D36] mt-1 tracking-tight">
            Air Quality Intelligence
          </h1>
          <p className="text-sm text-[#314466] mt-2 max-w-2xl leading-relaxed">
            {aqiMeta.mood === 'happy'
              ? `Airi says the air in ${env?.location.label || 'this city'} feels pretty fresh right now.`
              : aqiMeta.mood === 'chill'
              ? `Airi sees moderate particulate levels in ${env?.location.label || 'this city'}.`
              : `Airi notices heavier pollution in ${env?.location.label || 'this city'}. Check PM2.5 and wind dispersion before extended outdoor trips.`}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-[#314466]">
            <span>Data completeness: {aqQualityPct}%</span>
            <span aria-hidden="true">·</span>
            <span>Uploaded Excel PM2.5 rows: {excelPmCount.toLocaleString()}</span>
          </div>
        </div>
        <div
          className="shrink-0 rounded-2xl border-2 border-[#0F1D36] shadow-[3px_3px_0_#0F1D36] px-5 py-4"
          style={{ backgroundColor: aqiMeta.bg }}
        >
          <p className="text-[11px] font-bold text-[#314466]">Current US AQI</p>
          <p className="font-display text-4xl font-extrabold tabular-nums text-[#0F1D36] mt-0.5">
            {env?.current.usAqi !== null && env?.current.usAqi !== undefined
              ? Math.round(env.current.usAqi)
              : 'N/A'}
          </p>
          <p className="text-xs font-bold mt-0.5" style={{ color: aqiMeta.color }}>
            {aqiMeta.label}
          </p>
        </div>
      </section>

      {/* 7 Pollutant Readouts */}
      <section className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-3.5">
        {pollutants.map((item) => (
          <div key={item.key} className="sticker-card-soft rounded-2xl p-4 bg-white">
            <p className="text-[11px] font-bold text-[#465A7D]">{item.label}</p>
            <p className="font-display text-2xl font-extrabold tabular-nums text-[#0F1D36] mt-1">
              {item.value !== null ? item.value.toFixed(item.digits) : 'N/A'}
            </p>
            <p className="text-[11px] font-mono text-[#5B6F92]">{item.unit}</p>
          </div>
        ))}
      </section>

      {/* Main Analytics Panel */}
      <section className="sticker-card-soft rounded-3xl p-6 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#0F1D36]">
              {tab === 'trends'
                ? 'Particulate & Gas Trends'
                : tab === 'hourly'
                ? 'Average Hourly Pattern'
                : tab === 'daily'
                ? 'Daily Historical vs Forecast Summary'
                : 'Weather vs PM2.5 Correlation'}
            </h2>
            <DataMeta
              source={env?.sources.airQuality || 'Open-Meteo AQ API'}
              timestamp={env?.current.timestamp}
              status={env?.airQualityAvailable ? 'live' : 'unavailable'}
              className="mt-1"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F3F8FF] rounded-xl border border-[#0F1D36]/10">
            {(
              [
                { id: 'trends', label: 'Trend' },
                { id: 'hourly', label: 'Hourly Pattern' },
                { id: 'daily', label: 'Daily Compare' },
                { id: 'correlation', label: 'Correlation' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTab(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  tab === opt.id
                    ? 'bg-white text-[#0F1D36] shadow-xs border border-[#0F1D36]/15'
                    : 'text-[#465A7D] hover:text-[#0F1D36]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="h-80 w-full">
          {tab === 'trends' && (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={env?.hourly.slice(-36) || []} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(15,29,54,0.08)" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#465A7D' }} minTickGap={30} />
                <YAxis tick={{ fontSize: 11, fill: '#465A7D' }} unit=" µg" width={54} />
                <Tooltip contentStyle={{ borderRadius: '14px', border: '2px solid #0F1D36', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line type="monotone" dataKey="pm25" name="PM2.5 (µg/m³)" stroke="#0F9D82" strokeWidth={2.5} dot={false} />
                <Line type="monotone" dataKey="pm10" name="PM10 (µg/m³)" stroke="#7C6DF2" strokeWidth={2.5} dot={false} />
                <Line type="monotone" dataKey="no2" name="NO2 (µg/m³)" stroke="#D9822B" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}

          {tab === 'hourly' && (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourlyPatterns} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(15,29,54,0.08)" />
                <XAxis dataKey="hour" tick={{ fontSize: 10, fill: '#465A7D' }} />
                <YAxis tick={{ fontSize: 11, fill: '#465A7D' }} />
                <Tooltip contentStyle={{ borderRadius: '14px', border: '2px solid #0F1D36', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="avgPm25" name="Avg PM2.5 (µg/m³)" fill="#0F9D82" radius={[6, 6, 0, 0]} />
                <Bar dataKey="avgAqi" name="Avg US AQI" fill="#7C6DF2" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}

          {tab === 'daily' && (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailySummary} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(15,29,54,0.08)" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#465A7D' }} />
                <YAxis tick={{ fontSize: 11, fill: '#465A7D' }} />
                <Tooltip contentStyle={{ borderRadius: '14px', border: '2px solid #0F1D36', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="avgAqi" name="Daily Avg AQI" fill="#5A4AE3" radius={[8, 8, 0, 0]} />
                <Bar dataKey="avgPm25" name="Daily Avg PM2.5" fill="#0F9D82" radius={[8, 8, 0, 0]} />
                <Bar dataKey="avgPm10" name="Daily Avg PM10" fill="#2E7DD1" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}

          {tab === 'correlation' && (
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(15,29,54,0.08)" />
                <XAxis type="number" dataKey="humidity" name="Humidity" unit="%" tick={{ fontSize: 11, fill: '#465A7D' }} />
                <YAxis type="number" dataKey="pm25" name="PM2.5" unit=" µg" tick={{ fontSize: 11, fill: '#465A7D' }} />
                <Tooltip cursor={{ strokeDasharray: '3 3' }} contentStyle={{ borderRadius: '14px', border: '2px solid #0F1D36', fontSize: '12px' }} />
                <Scatter name="PM2.5 vs Humidity" data={scatterPoints} fill="#0F9D82" />
              </ScatterChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Real Pearson correlation cards */}
        <div className="mt-6 pt-5 border-t border-[#0F1D36]/10 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {correlations.map((c) => {
            const rVal = c.r;
            const desc =
              rVal === null
                ? 'Insufficient pairs'
                : Math.abs(rVal) >= 0.6
                ? rVal > 0
                  ? 'Strong positive'
                  : 'Strong negative'
                : Math.abs(rVal) >= 0.3
                ? rVal > 0
                  ? 'Moderate positive'
                  : 'Moderate negative'
                : 'Weak linear link';
            return (
              <div key={c.label} className="rounded-2xl bg-[#F3F8FF] p-4">
                <p className="text-xs font-semibold text-[#465A7D]">{c.label}</p>
                <p className="font-mono text-xl font-bold text-[#0F1D36] tabular-nums mt-1">
                  {rVal !== null ? `r = ${rVal.toFixed(2)}` : 'N/A'}
                </p>
                <p className="text-[11px] text-[#314466] mt-0.5">{desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
