import { motion, useReducedMotion } from 'framer-motion';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Database, Upload } from 'lucide-react';
import {
  WINTER_CITY_PRESETS,
  classifyAqi,
  classifyVisibility,
  describeWeatherCode,
} from '../lib/api';
import type { CityPreset, DatasetReport, EnvironmentData, HourlyPoint, NavSection } from '../lib/types';
import { CharacterMascot, type CharacterKey } from './CharacterMascot';
import { DataMeta } from './DataMeta';

interface MetricCardDef {
  id: string;
  label: string;
  character: CharacterKey;
  value: number | null;
  prevValue: number | null;
  unit: string;
  statusLabel: string;
  statusColor: string;
  surface: string;
  stroke: string;
  fill: string;
  source: string;
  seriesKey: keyof HourlyPoint;
  digits?: number;
}

function formatValue(val: number | null, unit: string, digits = 0): string {
  if (val === null || !Number.isFinite(val)) return 'Data Not Available';
  if (unit === 'km') return `${(val / 1000).toFixed(1)}`;
  return digits > 0 ? val.toFixed(digits) : `${Math.round(val)}`;
}

function formatDelta(curr: number | null, prev: number | null, unit: string, digits = 0): string {
  if (curr === null || prev === null) return 'No prior hour comparison';
  const diff = unit === 'km' ? (curr - prev) / 1000 : curr - prev;
  if (Math.abs(diff) < 0.05) return 'Unchanged vs prev hr';
  const sign = diff > 0 ? '+' : '';
  return `${sign}${diff.toFixed(digits || (unit === 'km' ? 1 : 0))} ${unit} vs prev hr`;
}

export function OverviewView({
  env,
  loading,
  error,
  selectedCity,
  onSelectCity,
  datasets,
  onNavigate,
}: {
  env: EnvironmentData | null;
  loading: boolean;
  error: string | null;
  selectedCity: CityPreset;
  onSelectCity: (city: CityPreset) => void;
  datasets: DatasetReport[];
  onNavigate: (section: NavSection) => void;
}) {
  const prefersReduced = useReducedMotion();
  const aqiMeta = classifyAqi(env?.current.usAqi ?? null);
  const visMeta = classifyVisibility(env?.current.visibilityMeters ?? null);

  const recentHours = env ? env.hourly.slice(-18) : [];

  const cards: MetricCardDef[] = [
    {
      id: 'aqi',
      label: 'AQI (US)',
      character: 'airi',
      value: env?.current.usAqi ?? null,
      prevValue: env?.previous?.usAqi ?? null,
      unit: 'AQI',
      statusLabel: aqiMeta.label,
      statusColor: aqiMeta.color,
      surface: '#F1FCF9',
      stroke: '#0F9D82',
      fill: '#9AEAD4',
      source: env?.sources.airQuality || 'Open-Meteo AQ API',
      seriesKey: 'usAqi',
    },
    {
      id: 'pm25',
      label: 'PM2.5',
      character: 'airi',
      value: env?.current.pm25 ?? null,
      prevValue: env?.previous?.pm25 ?? null,
      unit: 'µg/m³',
      statusLabel:
        env?.current.pm25 === null || env?.current.pm25 === undefined
          ? 'Data Not Available'
          : env.current.pm25 <= 35
          ? 'Low Load'
          : env.current.pm25 <= 75
          ? 'Elevated'
          : 'High Load',
      statusColor:
        (env?.current.pm25 ?? 0) <= 35
          ? '#0B6E5B'
          : (env?.current.pm25 ?? 0) <= 75
          ? '#8A5A00'
          : '#A61B38',
      surface: '#F2FBFF',
      stroke: '#0E8FA3',
      fill: '#A3E8F2',
      source: env?.sources.airQuality || 'Open-Meteo AQ API',
      seriesKey: 'pm25',
      digits: 1,
    },
    {
      id: 'pm10',
      label: 'PM10',
      character: 'airi',
      value: env?.current.pm10 ?? null,
      prevValue: env?.previous?.pm10 ?? null,
      unit: 'µg/m³',
      statusLabel:
        env?.current.pm10 === null || env?.current.pm10 === undefined
          ? 'Data Not Available'
          : env.current.pm10 <= 50
          ? 'Good'
          : env.current.pm10 <= 120
          ? 'Moderate'
          : 'Heavy Dust',
      statusColor:
        (env?.current.pm10 ?? 0) <= 50
          ? '#0B6E5B'
          : (env?.current.pm10 ?? 0) <= 120
          ? '#8A5A00'
          : '#A61B38',
      surface: '#F5F3FF',
      stroke: '#7C6DF2',
      fill: '#CDC6FF',
      source: env?.sources.airQuality || 'Open-Meteo AQ API',
      seriesKey: 'pm10',
      digits: 1,
    },
    {
      id: 'visibility',
      label: 'Visibility',
      character: 'foggy',
      value: env?.current.visibilityMeters ?? null,
      prevValue: env?.previous?.visibilityMeters ?? null,
      unit: 'km',
      statusLabel: visMeta.label,
      statusColor: visMeta.color,
      surface: '#F2F7FF',
      stroke: '#2E7DD1',
      fill: '#B6D9FF',
      source: env?.sources.weather || 'Open-Meteo Weather API',
      seriesKey: 'visibilityMeters',
      digits: 1,
    },
    {
      id: 'temperature',
      label: 'Temperature',
      character: 'sunny',
      value: env?.current.temperature ?? null,
      prevValue: env?.previous?.temperature ?? null,
      unit: '°C',
      statusLabel: describeWeatherCode(env?.current.weatherCode ?? null),
      statusColor: '#8A5A00',
      surface: '#FFFBF0',
      stroke: '#D9822B',
      fill: '#FFE2B0',
      source: env?.sources.weather || 'Open-Meteo Weather API',
      seriesKey: 'temperature',
      digits: 1,
    },
    {
      id: 'humidity',
      label: 'Humidity',
      character: 'foggy',
      value: env?.current.humidity ?? null,
      prevValue: env?.previous?.humidity ?? null,
      unit: '%',
      statusLabel:
        env?.current.humidity === null || env?.current.humidity === undefined
          ? 'Data Not Available'
          : env.current.humidity >= 80
          ? 'High Moisture'
          : env.current.humidity >= 50
          ? 'Balanced'
          : 'Dry Air',
      statusColor: '#1E4C8A',
      surface: '#F1F8FF',
      stroke: '#3A79C6',
      fill: '#BFD9FA',
      source: env?.sources.weather || 'Open-Meteo Weather API',
      seriesKey: 'humidity',
    },
    {
      id: 'wind',
      label: 'Wind Speed',
      character: 'dhundhu',
      value: env?.current.windSpeed ?? null,
      prevValue: env?.previous?.windSpeed ?? null,
      unit: 'km/h',
      statusLabel:
        env?.current.windSpeed === null || env?.current.windSpeed === undefined
          ? 'Data Not Available'
          : env.current.windSpeed < 6
          ? 'Calm Air'
          : env.current.windSpeed <= 20
          ? 'Light Breeze'
          : 'Gusty',
      statusColor: '#4A3EC4',
      surface: '#F6F4FF',
      stroke: '#6C5CE7',
      fill: '#D2CCFF',
      source: env?.sources.weather || 'Open-Meteo Weather API',
      seriesKey: 'windSpeed',
      digits: 1,
    },
    {
      id: 'pressure',
      label: 'Pressure',
      character: 'sunny',
      value: env?.current.pressure ?? null,
      prevValue: env?.previous?.pressure ?? null,
      unit: 'hPa',
      statusLabel:
        env?.current.pressure === null || env?.current.pressure === undefined
          ? 'Data Not Available'
          : env.current.pressure >= 1016
          ? 'High Pressure'
          : env.current.pressure >= 1005
          ? 'Standard'
          : 'Low Pressure',
      statusColor: '#314466',
      surface: '#F4F7FC',
      stroke: '#314466',
      fill: '#C8D4E8',
      source: env?.sources.weather || 'Open-Meteo Weather API',
      seriesKey: 'pressure',
      digits: 1,
    },
  ];

  const introSummary = !env
    ? loading
      ? 'Fetching live weather, fog visibility, and air quality measurements from Open-Meteo…'
      : 'Live environmental readings are currently unavailable. You can retry Refresh or upload your Excel datasets below.'
    : `Today in ${env.location.label}, visibility reads ${
        env.current.visibilityMeters !== null
          ? `${(env.current.visibilityMeters / 1000).toFixed(1)} km (${visMeta.label})`
          : 'unavailable'
      }, temperature is ${
        env.current.temperature !== null ? `${env.current.temperature.toFixed(1)}°C` : 'unavailable'
      }, and US AQI sits at ${
        env.current.usAqi !== null ? `${Math.round(env.current.usAqi)} (${aqiMeta.label})` : 'unavailable'
      }.`;

  return (
    <div className="space-y-7">
      {/* Welcome Banner with Cartoon Mascot */}
      <motion.section
        initial={prefersReduced ? undefined : { opacity: 0, y: 12 }}
        animate={prefersReduced ? undefined : { opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="sticker-card rounded-[2rem] p-6 sm:p-7 bg-gradient-to-br from-[#EFEBFF] via-[#F4F8FF] to-[#E3FBF4] flex flex-col md:flex-row items-start md:items-center gap-6"
      >
        <CharacterMascot character="dhundhu" size="lg" />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-[#5A4AE3]">VIZORA Environmental Briefing</p>
          <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-[#0F1D36] mt-1 tracking-tight">
            Hello! Welcome to VIZORA.
          </h1>
          <p className="font-display text-lg font-semibold text-[#314466] mt-0.5">
            Let&rsquo;s understand today&rsquo;s environment.
          </p>
          <p className="text-sm text-[#314466] mt-2.5 max-w-2xl leading-relaxed">{introSummary}</p>

          {/* City quick switcher (interactive filter buttons) */}
          <div className="mt-4 flex flex-wrap items-center gap-1.5">
            {WINTER_CITY_PRESETS.map((city) => {
              const active = city.name === selectedCity.name;
              return (
                <button
                  key={city.name}
                  type="button"
                  onClick={() => onSelectCity(city)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#0F1D36] text-white'
                      : 'bg-white/80 text-[#314466] border border-[#0F1D36]/15 hover:bg-white'
                  }`}
                >
                  {city.name}
                </button>
              );
            })}
          </div>
        </div>
        <div className="shrink-0 flex flex-col gap-2 w-full md:w-auto">
          <button
            type="button"
            onClick={() => onNavigate('dhundhdost')}
            className="sticker-btn bg-[#7C6DF2] text-white text-sm font-semibold px-5 py-2.5 rounded-xl inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            Plan Commute
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('datasets')}
            className="sticker-btn bg-white text-[#0F1D36] text-xs font-semibold px-5 py-2.5 rounded-xl inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            {datasets.length > 0 ? `${datasets.length}/3 Datasets Linked` : 'Upload Excel Data'}
          </button>
        </div>
      </motion.section>

      {error && (
        <div className="rounded-2xl border-2 border-[#A61B38] bg-[#FFE6EC] p-4 text-sm text-[#6E1226]">
          <strong className="font-bold">Live API notice:</strong> {error} Missing measurements are
          explicitly marked &ldquo;Data Not Available&rdquo;.
        </div>
      )}

      {/* 8 Metric Cards Grid */}
      <section aria-label="Key environmental metrics">
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-5">
          {cards.map((card) => {
            const chartData = recentHours
              .map((h) => ({
                label: h.label.slice(6),
                val:
                  card.unit === 'km' && typeof h[card.seriesKey] === 'number'
                    ? Number(((h[card.seriesKey] as number) / 1000).toFixed(2))
                    : typeof h[card.seriesKey] === 'number'
                    ? Number((h[card.seriesKey] as number).toFixed(1))
                    : null,
              }))
              .filter((pt) => pt.val !== null);

            return (
              <article
                key={card.id}
                style={{ backgroundColor: card.surface }}
                className="sticker-card sticker-card-interactive rounded-3xl p-5 flex flex-col justify-between"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-[#465A7D]">{card.label}</p>
                    <p className="font-display text-3xl font-extrabold text-[#0F1D36] tabular-nums mt-1 leading-none">
                      {loading && !env ? (
                        <span className="text-base font-medium text-[#5B6F92]">Loading…</span>
                      ) : card.value !== null ? (
                        <>
                          {formatValue(card.value, card.unit, card.digits)}{' '}
                          <span className="text-sm font-semibold text-[#465A7D]">{card.unit}</span>
                        </>
                      ) : (
                        <span className="text-sm font-semibold text-[#5B6F92]">
                          Data Not Available
                        </span>
                      )}
                    </p>
                    <p
                      className="text-xs font-semibold mt-1.5"
                      style={{ color: card.statusColor }}
                    >
                      {card.statusLabel}
                    </p>
                  </div>
                  <CharacterMascot character={card.character} size="xs" animated={false} />
                </div>

                {/* Mini trend sparkline from actual hourly data */}
                <div className="h-16 mt-3">
                  {chartData.length >= 2 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData} margin={{ top: 4, right: 2, left: 2, bottom: 0 }}>
                        <defs>
                          <linearGradient id={`grad-${card.id}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={card.fill} stopOpacity={0.85} />
                            <stop offset="100%" stopColor={card.fill} stopOpacity={0.1} />
                          </linearGradient>
                        </defs>
                        <XAxis dataKey="label" hide />
                        <YAxis hide domain={['auto', 'auto']} />
                        <Tooltip
                          contentStyle={{
                            borderRadius: '12px',
                            border: '1.5px solid #0F1D36',
                            fontSize: '11px',
                            padding: '6px 10px',
                          }}
                          formatter={(v: unknown) => [`${String(v)} ${card.unit}`, card.label]}
                        />
                        <Area
                          type="monotone"
                          dataKey="val"
                          stroke={card.stroke}
                          strokeWidth={2.2}
                          fill={`url(#grad-${card.id})`}
                          isAnimationActive={!prefersReduced}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center text-[11px] text-[#5B6F92] font-mono">
                      Trend unavailable
                    </div>
                  )}
                </div>

                <div className="mt-2 pt-2.5 border-t border-[#0F1D36]/10 space-y-1">
                  <p className="text-[11px] font-medium text-[#314466] tabular-nums">
                    {formatDelta(card.value, card.prevValue, card.unit, card.digits)}
                  </p>
                  <DataMeta
                    source={card.source}
                    timestamp={env?.current.timestamp}
                    unit={card.unit}
                    status={card.value !== null ? 'live' : 'unavailable'}
                  />
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Connected Excel Datasets Notice + Quick Exploration Row */}
      <section className="grid lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 sticker-card-soft rounded-3xl p-6 bg-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#E3FBF4] border-2 border-[#0F1D36] flex items-center justify-center shrink-0">
              <Database className="w-6 h-6 text-[#0B6E5B]" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-[#0F1D36]">
                Three Excel Dataset Slots
              </h2>
              <p className="text-sm text-[#314466] mt-1 leading-relaxed">
                {datasets.length === 0
                  ? 'No Excel files are currently attached to this workspace. Upload your 3 provided .xlsx or .csv files to inspect missing values, duplicates, timestamps, and plot real historical charts.'
                  : `${datasets.length} of 3 Excel dataset slots loaded (${datasets
                      .reduce((s, d) => s + d.rowCount, 0)
                      .toLocaleString()} total rows). Head to Dataset Management or Analytics to explore them.`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('datasets')}
            className="sticker-btn bg-[#E3FBF4] text-[#0F1D36] text-xs font-semibold px-4 py-2.5 rounded-xl whitespace-nowrap cursor-pointer"
          >
            Manage Datasets
          </button>
        </div>

        <div className="sticker-card-soft rounded-3xl p-6 bg-[#FFF5DA] flex flex-col justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#8A5A00]">Next Best Step</p>
            <h2 className="font-display text-xl font-bold text-[#0F1D36] mt-1">
              Check your best departure slot
            </h2>
            <p className="text-xs text-[#314466] mt-1.5 leading-relaxed">
              Compare upcoming forecast windows by visibility, AQI, PM2.5, humidity, and wind speed.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('besttime')}
            className="sticker-btn bg-white text-[#0F1D36] text-xs font-semibold px-4 py-2 rounded-xl w-fit inline-flex items-center gap-1.5 cursor-pointer"
          >
            Open BestTime Predictor
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>
    </div>
  );
}
