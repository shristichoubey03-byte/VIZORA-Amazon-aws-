import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Compass, Droplets, Gauge, CloudRain, Cloud, Wind, Thermometer } from 'lucide-react';
import { describeWeatherCode } from '../lib/api';
import type { EnvironmentData } from '../lib/types';
import { CharacterMascot } from './CharacterMascot';
import { DataMeta } from './DataMeta';

function degreesToCardinal(deg: number | null): string {
  if (deg === null) return 'Data Not Available';
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return `${dirs[Math.round(deg / 45) % 8]} (${Math.round(deg)}°)`;
}

export function WeatherView({ env }: { env: EnvironmentData | null }) {
  const curr = env?.current;

  const stats = [
    {
      label: 'Temperature',
      value: curr?.temperature !== null && curr?.temperature !== undefined ? `${curr.temperature.toFixed(1)}°C` : 'Data Not Available',
      icon: Thermometer,
      bg: '#FFFBF0',
    },
    {
      label: 'Feels Like',
      value:
        curr?.apparentTemperature !== null && curr?.apparentTemperature !== undefined
          ? `${curr.apparentTemperature.toFixed(1)}°C`
          : 'Data Not Available',
      icon: Thermometer,
      bg: '#FFF5DA',
    },
    {
      label: 'Humidity',
      value: curr?.humidity !== null && curr?.humidity !== undefined ? `${Math.round(curr.humidity)}%` : 'Data Not Available',
      icon: Droplets,
      bg: '#F1F8FF',
    },
    {
      label: 'Wind Speed',
      value: curr?.windSpeed !== null && curr?.windSpeed !== undefined ? `${curr.windSpeed.toFixed(1)} km/h` : 'Data Not Available',
      icon: Wind,
      bg: '#F6F4FF',
    },
    {
      label: 'Wind Direction',
      value: degreesToCardinal(curr?.windDirection ?? null),
      icon: Compass,
      bg: '#EFEBFF',
    },
    {
      label: 'Cloud Cover',
      value: curr?.cloudCover !== null && curr?.cloudCover !== undefined ? `${Math.round(curr.cloudCover)}%` : 'Data Not Available',
      icon: Cloud,
      bg: '#F3F8FF',
    },
    {
      label: 'Precipitation',
      value:
        curr?.precipitation !== null && curr?.precipitation !== undefined
          ? `${curr.precipitation.toFixed(1)} mm`
          : 'Data Not Available',
      icon: CloudRain,
      bg: '#E5F1FF',
    },
    {
      label: 'Pressure',
      value: curr?.pressure !== null && curr?.pressure !== undefined ? `${curr.pressure.toFixed(1)} hPa` : 'Data Not Available',
      icon: Gauge,
      bg: '#F4F7FC',
    },
  ];

  const hourlyChart = (env?.hourly.slice(-30) || []).map((h) => ({
    label: h.label.slice(6),
    temp: h.temperature,
    precipProb: h.precipitationProbability,
  }));

  return (
    <div className="space-y-6">
      <section className="sticker-card rounded-[2rem] bg-gradient-to-br from-[#FFF5DA] via-[#FFFBF0] to-[#E5F1FF] p-6 sm:p-7 flex flex-col md:flex-row items-start md:items-center gap-6">
        <CharacterMascot character="sunny" size="lg" />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-[#8A5A00]">
            Weather Intelligence · Open-Meteo Weather API
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#0F1D36] mt-1 tracking-tight">
            {curr?.temperature !== null && curr?.temperature !== undefined
              ? `${curr.temperature.toFixed(1)}°C`
              : 'Weather Unavailable'}
          </h1>
          <p className="text-base font-semibold text-[#314466] mt-1">
            {describeWeatherCode(curr?.weatherCode ?? null)} · {env?.location.label || 'Loading…'}
          </p>
          <DataMeta
            source={env?.sources.weather || 'Open-Meteo Weather API'}
            timestamp={curr?.timestamp}
            status={env?.weatherAvailable ? 'live' : 'unavailable'}
            className="mt-2"
          />
        </div>
      </section>

      <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.label}
              style={{ backgroundColor: s.bg }}
              className="sticker-card-soft rounded-2xl p-4 flex items-start justify-between gap-3"
            >
              <div>
                <p className="text-xs font-bold text-[#465A7D]">{s.label}</p>
                <p className="font-display text-xl font-extrabold text-[#0F1D36] tabular-nums mt-1">
                  {s.value}
                </p>
              </div>
              <Icon className="w-5 h-5 text-[#314466]/70 shrink-0" />
            </div>
          );
        })}
      </section>

      <section className="sticker-card-soft rounded-3xl p-6 bg-white">
        <h2 className="font-display text-2xl font-bold text-[#0F1D36] mb-1">
          Temperature &amp; Precipitation Outlook
        </h2>
        <p className="text-xs text-[#465A7D] mb-5">
          Hourly values fetched directly from Open-Meteo (temperature in °C, precipitation chance in %).
        </p>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={hourlyChart} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(15,29,54,0.08)" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#465A7D' }} minTickGap={24} />
              <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#465A7D' }} unit="°C" width={48} />
              <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#465A7D' }} unit="%" width={44} domain={[0, 100]} />
              <Tooltip contentStyle={{ borderRadius: '14px', border: '2px solid #0F1D36', fontSize: '12px' }} />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar yAxisId="right" dataKey="precipProb" name="Precip Chance (%)" fill="#B6D9FF" radius={[6, 6, 0, 0]} />
              <Area yAxisId="left" type="monotone" dataKey="temp" name="Temperature (°C)" stroke="#D9822B" strokeWidth={2.5} fill="#FFE2B0" fillOpacity={0.35} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="sticker-card-soft rounded-3xl p-6 bg-white">
        <h2 className="font-display text-xl font-bold text-[#0F1D36] mb-4">Daily Forecast Horizon</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {(env?.daily || []).map((day) => (
            <div key={day.date} className="rounded-2xl bg-[#F3F8FF] p-4 border border-[#0F1D36]/10">
              <p className="text-xs font-bold text-[#0F1D36]">{day.label}</p>
              <p className="text-[11px] text-[#465A7D] mt-0.5">{describeWeatherCode(day.weatherCode)}</p>
              <p className="font-display text-xl font-extrabold tabular-nums text-[#0F1D36] mt-3">
                {day.tempMax !== null ? `${Math.round(day.tempMax)}°` : 'N/A'}{' '}
                <span className="text-sm font-medium text-[#5B6F92]">
                  / {day.tempMin !== null ? `${Math.round(day.tempMin)}°` : 'N/A'}
                </span>
              </p>
              <p className="text-[11px] font-mono tabular-nums text-[#465A7D] mt-2">
                Rain {day.precipitationSum !== null ? `${day.precipitationSum.toFixed(1)} mm` : 'N/A'} · Wind{' '}
                {day.windMax !== null ? `${Math.round(day.windMax)} km/h` : 'N/A'}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
