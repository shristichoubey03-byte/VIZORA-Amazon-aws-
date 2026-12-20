import { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import { Clock, CheckCircle2, Info } from 'lucide-react';
import { buildBestTimeWindows } from '../lib/commuteEngine';
import type { EnvironmentData } from '../lib/types';
import { CharacterMascot } from './CharacterMascot';
import { DataMeta } from './DataMeta';

export function BestTimeView({ env }: { env: EnvironmentData | null }) {
  const windows = useMemo(() => buildBestTimeWindows(env), [env]);
  const recommended = windows.find((w) => w.isRecommended) || null;

  return (
    <div className="space-y-6">
      <section className="sticker-card rounded-[2rem] bg-gradient-to-br from-[#EFEBFF] via-[#FFFBF0] to-[#E3FBF4] p-6 sm:p-7 flex flex-col md:flex-row items-start md:items-center gap-6">
        <div className="relative shrink-0">
          <CharacterMascot character="dhundhu" size="lg" />
          <div className="w-10 h-10 rounded-full bg-white border-2 border-[#0F1D36] shadow-[2px_2px_0_#0F1D36] flex items-center justify-center absolute -bottom-2 -right-2">
            <Clock className="w-5 h-5 text-[#5A4AE3]" />
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold text-[#5A4AE3]">BestTime Predictor · Transparent Rules</p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#0F1D36] mt-1 tracking-tight">
            {recommended
              ? `Better window: ${recommended.label}`
              : 'Waiting for forecast windows'}
          </h1>
          <p className="text-sm text-[#314466] mt-2 max-w-2xl leading-relaxed">
            {recommended
              ? `Based on upcoming Open-Meteo forecasts, ${recommended.label} posts the lowest composite winter friction score (${recommended.score}/100) due to ${recommended.reason}. Forecasts never guarantee future road safety.`
              : 'Once Open-Meteo hourly forecast data loads, BestTime compares each upcoming slot by visibility, AQI, PM2.5, temperature, humidity, and wind speed.'}
          </p>
          <DataMeta
            source={env?.sources.weather || 'Open-Meteo Forecast'}
            timestamp={recommended?.time}
            status={recommended ? 'forecast' : 'unavailable'}
            className="mt-2.5"
          />
        </div>
      </section>

      <section className="sticker-card-soft rounded-3xl p-6 bg-white">
        <h2 className="font-display text-2xl font-bold text-[#0F1D36] mb-1">
          Hourly Commute Friction Comparison
        </h2>
        <p className="text-xs text-[#465A7D] mb-5">
          Lower score indicates comparatively lighter fog and air-quality friction across upcoming
          forecast hours.
        </p>
        <div className="h-72 w-full">
          {windows.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={windows} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(15,29,54,0.08)" />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#465A7D' }} minTickGap={16} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#465A7D' }} width={40} />
                <Tooltip
                  contentStyle={{ borderRadius: '14px', border: '2px solid #0F1D36', fontSize: '12px' }}
                  formatter={(v: unknown) => [`${String(v)} / 100`, 'Commute Risk Score']}
                />
                <Bar dataKey="score" radius={[8, 8, 0, 0]}>
                  {windows.map((w) => (
                    <Cell
                      key={w.time}
                      fill={
                        w.isRecommended
                          ? '#0F9D82'
                          : (w.score ?? 0) <= 28
                          ? '#7DD9C3'
                          : (w.score ?? 0) <= 56
                          ? '#F6C26B'
                          : '#F28DA1'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-sm text-[#5B6F92]">
              Data Not Available
            </div>
          )}
        </div>
      </section>

      <section className="sticker-card-soft rounded-3xl p-6 bg-white overflow-x-auto">
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 className="font-display text-xl font-bold text-[#0F1D36]">
            Upcoming Forecast Slots
          </h2>
          <span className="inline-flex items-center gap-1.5 text-xs text-[#465A7D]">
            <Info className="w-3.5 h-3.5" />
            Does not guarantee future safety
          </span>
        </div>
        <table className="w-full text-left border-collapse min-w-[680px]">
          <thead>
            <tr className="border-b border-[#0F1D36]/12 text-[11px] font-bold text-[#465A7D]">
              <th className="py-2.5 pr-3">Window</th>
              <th className="py-2.5 px-3 text-right">Score</th>
              <th className="py-2.5 px-3 text-right">Visibility</th>
              <th className="py-2.5 px-3 text-right">US AQI</th>
              <th className="py-2.5 px-3 text-right">PM2.5</th>
              <th className="py-2.5 px-3 text-right">Temp</th>
              <th className="py-2.5 px-3 text-right">Wind</th>
              <th className="py-2.5 pl-3">Why</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#0F1D36]/8 text-xs">
            {windows.map((w) => (
              <tr
                key={w.time}
                className={w.isRecommended ? 'bg-[#E3FBF4]/70 font-semibold' : 'hover:bg-[#F3F8FF]/60'}
              >
                <td className="py-2.5 pr-3 font-mono tabular-nums text-[#0F1D36] whitespace-nowrap">
                  <span className="inline-flex items-center gap-1.5">
                    {w.isRecommended && <CheckCircle2 className="w-3.5 h-3.5 text-[#0B6E5B]" />}
                    {w.label}
                  </span>
                </td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                  {w.score !== null ? w.score : 'N/A'}
                </td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                  {w.visibilityMeters !== null
                    ? `${(w.visibilityMeters / 1000).toFixed(1)} km`
                    : 'N/A'}
                </td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                  {w.usAqi !== null ? Math.round(w.usAqi) : 'N/A'}
                </td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                  {w.pm25 !== null ? w.pm25.toFixed(1) : 'N/A'}
                </td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                  {w.temperature !== null ? `${w.temperature.toFixed(1)}°C` : 'N/A'}
                </td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                  {w.windSpeed !== null ? `${w.windSpeed.toFixed(1)}` : 'N/A'}
                </td>
                <td className="py-2.5 pl-3 text-[#314466]">{w.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
