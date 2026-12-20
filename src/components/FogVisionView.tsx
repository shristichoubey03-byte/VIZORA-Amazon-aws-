import { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { AlertTriangle, CloudFog, MapPin, CheckCircle2 } from 'lucide-react';
import { classifyVisibility } from '../lib/api';
import type { EnvironmentData } from '../lib/types';
import { CharacterMascot } from './CharacterMascot';
import { DataMeta } from './DataMeta';

export function FogVisionView({
  env,
  loading,
}: {
  env: EnvironmentData | null;
  loading: boolean;
}) {
  const [range, setRange] = useState<'all' | 'observed' | 'forecast'>('all');

  const visMeters = env?.current.visibilityMeters ?? null;
  const visMeta = classifyVisibility(visMeters);

  const rawSeries = (env?.hourly || [])
    .filter((h) => h.visibilityMeters !== null)
    .filter((h) => {
      if (range === 'observed') return !h.isForecast;
      if (range === 'forecast') return h.isForecast;
      return true;
    })
    .map((h) => ({
      label: h.label,
      observedKm: !h.isForecast ? Number((h.visibilityMeters! / 1000).toFixed(2)) : null,
      forecastKm: h.isForecast ? Number((h.visibilityMeters! / 1000).toFixed(2)) : null,
      humidity: h.humidity,
      isForecast: h.isForecast,
    }));

  const isAlert = visMeters !== null && visMeters < 1000;
  const upcomingLowHours = (env?.hourly || []).filter(
    (h) => h.isForecast && h.visibilityMeters !== null && h.visibilityMeters < 1000
  );

  return (
    <div className="space-y-6">
      {/* Illustrated Fog Banner with Animated Mist Layers */}
      <section className="relative overflow-hidden sticker-card rounded-[2rem] bg-gradient-to-br from-[#E4F2FF] via-[#F2F8FF] to-[#E8EBFF] p-6 sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-white/85 via-white/40 to-transparent animate-mist-slide"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-8 right-12 w-56 h-20 rounded-full bg-white/70 blur-xl animate-cloud-drift"
        />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center gap-6">
          <CharacterMascot character="foggy" size="lg" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-[#1E4C8A]">
              FogVision · Powered by Open-Meteo Hourly Visibility
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#0F1D36] mt-1 tracking-tight">
              Fog &amp; Visibility Monitor
            </h1>
            <p className="text-sm text-[#314466] mt-2 max-w-2xl leading-relaxed">
              {loading && !env
                ? 'Foggy is checking live atmospheric visibility…'
                : visMeters === null
                ? 'Visibility measurements are currently unavailable for this location.'
                : visMeta.mood === 'alert'
                ? `Whoa — thick mist is hanging around ${env?.location.label}. Visibility is roughly ${Math.round(
                    visMeters
                  )} m right now. Keep headlights low-beam and watch local advisories.`
                : visMeta.mood === 'caution'
                ? `Foggy spots moderate mist in ${env?.location.label}. Visibility stands near ${(
                    visMeters / 1000
                  ).toFixed(1)} km — allow extra buffer time.`
                : `Looking clear out there in ${env?.location.label}! Visibility reads ${(
                    visMeters / 1000
                  ).toFixed(1)} km with ${visMeta.fogIntensity.toLowerCase()} fog intensity.`}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-[#314466]">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#2E7DD1]" />
                {env?.location.label || 'Location pending'}
              </span>
              <span aria-hidden="true">·</span>
              <span>Fog intensity: {visMeta.fogIntensity}</span>
              <span aria-hidden="true">·</span>
              <span style={{ color: visMeta.color }} className="font-semibold">
                {visMeta.label}
              </span>
            </div>
          </div>

          <div className="shrink-0 bg-white/90 border-2 border-[#0F1D36] shadow-[3px_3px_0_#0F1D36] rounded-2xl px-5 py-4 text-left md:text-right">
            <p className="text-[11px] font-bold text-[#465A7D]">Current Visibility</p>
            <p className="font-display text-4xl font-extrabold text-[#0F1D36] tabular-nums mt-0.5">
              {visMeters !== null
                ? visMeters >= 1000
                  ? `${(visMeters / 1000).toFixed(1)} km`
                  : `${Math.round(visMeters)} m`
                : 'N/A'}
            </p>
            <DataMeta
              source="Open-Meteo Weather"
              timestamp={env?.current.timestamp}
              status={visMeters !== null ? 'live' : 'unavailable'}
              className="mt-1 md:justify-end"
            />
          </div>
        </div>
      </section>

      {/* Fog Alert Strip */}
      <section
        className={`rounded-2xl p-4 border-2 flex flex-wrap items-center justify-between gap-4 ${
          isAlert
            ? 'bg-[#FFF5DA] border-[#8A5A00] text-[#5B3B00]'
            : 'bg-[#E3FBF4] border-[#0B6E5B] text-[#094D40]'
        }`}
      >
        <div className="flex items-center gap-3">
          {isAlert ? (
            <AlertTriangle className="w-5 h-5 shrink-0" />
          ) : (
            <CheckCircle2 className="w-5 h-5 shrink-0" />
          )}
          <div className="text-sm font-medium">
            {isAlert
              ? `Low visibility alert: Current reading (${Math.round(
                  visMeters!
                )} m) falls below the 1,000 m fog threshold.`
              : upcomingLowHours.length > 0
              ? `Clear right now, with ${upcomingLowHours.length} upcoming forecast hour(s) below 1 km visibility.`
              : 'No low-visibility fog periods (< 1 km) detected in the active forecast window.'}
          </div>
        </div>
        <span className="text-xs font-mono tabular-nums font-semibold">
          Threshold: 1.0 km
        </span>
      </section>

      {/* Hourly Visibility Chart: Observed vs Forecast */}
      <section className="sticker-card-soft rounded-3xl p-6 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#0F1D36]">
              Visibility Trend — Observed vs Forecast
            </h2>
            <p className="text-xs text-[#465A7D] mt-0.5">
              Solid blue curve shows past/current observations. Dashed lavender curve marks model
              forecast estimates.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-[#F3F8FF] rounded-xl border border-[#0F1D36]/10">
            {(
              [
                { id: 'all', label: 'Combined' },
                { id: 'observed', label: 'Observed' },
                { id: 'forecast', label: 'Forecast' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  range === opt.id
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
          {rawSeries.length >= 2 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={rawSeries} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="visObsFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2E7DD1" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#2E7DD1" stopOpacity={0.04} />
                  </linearGradient>
                  <linearGradient id="visFcFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7C6DF2" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#7C6DF2" stopOpacity={0.04} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(15,29,54,0.08)" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#465A7D' }}
                  minTickGap={30}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#465A7D' }}
                  unit=" km"
                  width={54}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '14px',
                    border: '2px solid #0F1D36',
                    fontSize: '12px',
                  }}
                />
                <ReferenceLine
                  y={1}
                  stroke="#A61B38"
                  strokeDasharray="4 4"
                  label={{ value: 'Fog (1 km)', fill: '#A61B38', fontSize: 11, position: 'insideTopRight' }}
                />
                <Area
                  type="monotone"
                  dataKey="observedKm"
                  name="Observed Visibility (km)"
                  stroke="#2E7DD1"
                  strokeWidth={2.5}
                  fill="url(#visObsFill)"
                  connectNulls={false}
                />
                <Area
                  type="monotone"
                  dataKey="forecastKm"
                  name="Forecast Visibility (km)"
                  stroke="#7C6DF2"
                  strokeWidth={2.5}
                  strokeDasharray="6 4"
                  fill="url(#visFcFill)"
                  connectNulls={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-[#5B6F92] text-sm gap-2">
              <CloudFog className="w-8 h-8 opacity-60" />
              <span>Data Not Available for visibility trend in this filter.</span>
            </div>
          )}
        </div>
      </section>

      {/* Low Visibility Forecast Table */}
      <section className="sticker-card-soft rounded-3xl p-6 bg-white overflow-x-auto">
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 className="font-display text-xl font-bold text-[#0F1D36]">
            Next 12 Hours Breakdown
          </h2>
          <span className="text-xs font-mono text-[#465A7D]">Forecast values from Open-Meteo</span>
        </div>
        <table className="w-full text-left border-collapse min-w-[560px]">
          <thead>
            <tr className="border-b border-[#0F1D36]/12 text-[11px] font-bold text-[#465A7D]">
              <th className="py-2.5 pr-4">Time Window</th>
              <th className="py-2.5 px-4">Type</th>
              <th className="py-2.5 px-4 text-right">Visibility</th>
              <th className="py-2.5 px-4 text-right">Humidity</th>
              <th className="py-2.5 pl-4">Condition</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#0F1D36]/8 text-xs">
            {(env?.hourly.filter((h) => h.isForecast).slice(0, 12) || []).map((row) => {
              const cls = classifyVisibility(row.visibilityMeters);
              return (
                <tr key={row.time} className="hover:bg-[#F3F8FF]/70 transition-colors">
                  <td className="py-2.5 pr-4 font-mono tabular-nums text-[#0F1D36]">{row.label}</td>
                  <td className="py-2.5 px-4 text-[#465A7D]">Forecast</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-[#0F1D36]">
                    {row.visibilityMeters !== null
                      ? row.visibilityMeters >= 1000
                        ? `${(row.visibilityMeters / 1000).toFixed(1)} km`
                        : `${Math.round(row.visibilityMeters)} m`
                      : 'Data Not Available'}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#314466]">
                    {row.humidity !== null ? `${Math.round(row.humidity)}%` : 'N/A'}
                  </td>
                  <td className="py-2.5 pl-4 font-semibold" style={{ color: cls.color }}>
                    {cls.label}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
