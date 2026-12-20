import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, CloudFog, Compass, Wind, Sun, Database } from 'lucide-react';
import { CHARACTER_ASSETS, classifyAqi, classifyVisibility, describeWeatherCode } from '../lib/api';
import type { EnvironmentData, NavSection } from '../lib/types';
import { CharacterMascot } from './CharacterMascot';

const SNOW_FLAKES = [
  { left: '8%', delay: '0s', duration: '11s', size: 5 },
  { left: '22%', delay: '2.4s', duration: '13s', size: 4 },
  { left: '37%', delay: '4.1s', duration: '10s', size: 6 },
  { left: '54%', delay: '1.2s', duration: '12s', size: 4 },
  { left: '68%', delay: '3.6s', duration: '14s', size: 5 },
  { left: '84%', delay: '0.8s', duration: '11.5s', size: 4 },
  { left: '92%', delay: '5s', duration: '12.5s', size: 5 },
];

export function LandingPage({
  env,
  loading,
  onNavigate,
}: {
  env: EnvironmentData | null;
  loading: boolean;
  onNavigate: (section: NavSection) => void;
}) {
  const prefersReduced = useReducedMotion();
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const aqiMeta = classifyAqi(env?.current.usAqi ?? null);
  const visMeta = classifyVisibility(env?.current.visibilityMeters ?? null);
  const tempText =
    env?.current.temperature !== null && env?.current.temperature !== undefined
      ? `${env.current.temperature.toFixed(1)}°C`
      : loading
      ? 'Loading…'
      : 'Data Not Available';
  const visText =
    env?.current.visibilityMeters !== null && env?.current.visibilityMeters !== undefined
      ? env.current.visibilityMeters >= 1000
        ? `${(env.current.visibilityMeters / 1000).toFixed(1)} km`
        : `${Math.round(env.current.visibilityMeters)} m`
      : loading
      ? 'Loading…'
      : 'Data Not Available';
  const aqiText =
    env?.current.usAqi !== null && env?.current.usAqi !== undefined
      ? `${Math.round(env.current.usAqi)} US AQI`
      : loading
      ? 'Loading…'
      : 'Data Not Available';

  return (
    <div className="min-h-screen bg-[#F3F8FF] text-[#0F1D36] overflow-x-clip">
      {/* Subtle drifting pastel sky backdrop */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10">
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#DCEEFF] blur-3xl opacity-75 animate-cloud-drift" />
        <div
          className="absolute top-32 -right-24 w-[28rem] h-[28rem] rounded-full bg-[#E9E4FF] blur-3xl opacity-70 animate-cloud-drift"
          style={{ animationDelay: '-3s' }}
        />
        <div className="absolute bottom-0 left-1/3 w-96 h-96 rounded-full bg-[#DCFAF1] blur-3xl opacity-60" />
      </div>

      {/* Top Bar Contract: 3 zones only */}
      <header className="sticky top-0 z-30 bg-[#F3F8FF]/85 backdrop-blur-md border-b border-[#0F1D36]/10">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="font-display text-2xl font-extrabold tracking-tight text-[#0F1D36] whitespace-nowrap shrink-0 cursor-pointer"
          >
            VIZORA
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#314466]">
            <button
              type="button"
              onClick={() => onNavigate('overview')}
              className="hover:text-[#0F1D36] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => onNavigate('fogvision')}
              className="hover:text-[#0F1D36] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              FogVision
            </button>
            <button
              type="button"
              onClick={() => onNavigate('dhundhdost')}
              className="hover:text-[#0F1D36] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              DhundhDost
            </button>
            <button
              type="button"
              onClick={() => onNavigate('datasets')}
              className="hover:text-[#0F1D36] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Datasets
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('overview')}
              className="sticker-btn bg-[#7C6DF2] text-white font-semibold text-sm px-5 py-2.5 rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
            >
              Explore Dashboard
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-6 pt-10 pb-16 lg:pt-14">
        <div className="grid lg:grid-cols-12 gap-10 items-stretch">
          {/* Left Hero Copy */}
          <motion.div
            initial={prefersReduced ? undefined : { opacity: 0, y: 18 }}
            animate={prefersReduced ? undefined : { opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 flex flex-col justify-center"
          >
            <p className="text-xs font-semibold tracking-wide text-[#465A7D] mb-4">
              Nexora Innovation Team · Proudly Presents
            </p>

            <h1
              className="font-display font-extrabold tracking-tight text-[#0F1D36] leading-[0.98]"
              style={{ fontSize: 'clamp(3rem, 5.4vw, 4.75rem)', textWrap: 'balance' }}
            >
              VIZORA
            </h1>

            <p className="font-display text-2xl sm:text-3xl font-bold text-[#5A4AE3] mt-3 leading-snug">
              &ldquo;See Beyond the Weather.&rdquo;
            </p>

            <p className="text-base text-[#314466] leading-relaxed mt-5 max-w-md">
              AI-powered winter environmental intelligence that transforms weather, fog, air
              quality, and route data into calm, understandable everyday decisions.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 mt-8">
              <button
                type="button"
                onClick={() => onNavigate('overview')}
                className="sticker-btn bg-[#0F1D36] text-white font-semibold text-sm px-6 py-3.5 rounded-2xl inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                Explore Dashboard
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('dhundhdost')}
                className="sticker-btn bg-[#EFEBFF] text-[#0F1D36] font-semibold text-sm px-6 py-3.5 rounded-2xl inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Compass className="w-4 h-4 text-[#5A4AE3]" />
                Meet DhundhDost
              </button>
            </div>

            <div className="mt-8 pt-6 border-t border-[#0F1D36]/12 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-[#465A7D]">
              <span>ClimateTech + Artificial Intelligence</span>
              <span aria-hidden="true">·</span>
              <span>Live Open-Meteo Feeds</span>
              <span aria-hidden="true">·</span>
              <span>Excel Dataset Ready</span>
            </div>
          </motion.div>

          {/* Right Hero Winter City Illustration */}
          <motion.div
            initial={prefersReduced ? undefined : { opacity: 0, scale: 0.97 }}
            animate={prefersReduced ? undefined : { opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 relative rounded-[2rem] overflow-hidden border-2 border-[#0F1D36] shadow-[6px_6px_0_#0F1D36] bg-[#DDEEFF] min-h-[340px] lg:min-h-[440px]"
          >
            {!heroImgFailed ? (
              <img
                src={CHARACTER_ASSETS.heroCity}
                alt="Illustrated 3D winter city skyline with pastel buildings, misty roads, snow pines, and floating clouds"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover lg:h-full"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#DCEEFF] via-[#EFEAFF] to-[#DFFAF2]">
                <CloudFog className="w-20 h-20 text-[#314466]/50" />
              </div>
            )}

            {/* Gentle drifting snow particles */}
            {!prefersReduced && (
              <div className="pointer-events-none absolute inset-0 overflow-hidden">
                {SNOW_FLAKES.map((f, idx) => (
                  <span
                    key={idx}
                    className="absolute -top-3 rounded-full bg-white/80 animate-snow-fall"
                    style={{
                      left: f.left,
                      width: `${f.size}px`,
                      height: `${f.size}px`,
                      animationDelay: f.delay,
                      animationDuration: f.duration,
                    }}
                  />
                ))}
              </div>
            )}

            {/* Bottom scrim with real live dashboard preview */}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0F1D36]/82 via-[#0F1D36]/45 to-transparent p-5 sm:p-6 text-white">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-white/80 font-medium">
                    Live Snapshot · {env?.location.label || 'Connecting to Open-Meteo…'}
                  </p>
                  <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums mt-0.5">
                    {tempText}{' '}
                    <span className="text-base font-normal text-white/85">
                      · {describeWeatherCode(env?.current.weatherCode ?? null)}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-5 text-xs font-mono tabular-nums">
                  <div>
                    <p className="text-white/70">Visibility</p>
                    <p className="text-sm font-semibold">{visText}</p>
                  </div>
                  <div>
                    <p className="text-white/70">Air Quality</p>
                    <p className="text-sm font-semibold">{aqiText}</p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Character Squad Row (4-col strip below hero split) */}
        <section className="mt-12" aria-label="VIZORA weather characters">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F1D36]">
                Meet the weather crew
              </h2>
              <p className="text-sm text-[#465A7D] mt-1">
                Four friendly companions translating raw environmental feeds into clear guidance.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('about')}
              className="text-sm font-semibold text-[#5A4AE3] hover:text-[#0F1D36] transition-colors cursor-pointer"
            >
              Read about VIZORA →
            </button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <button
              type="button"
              onClick={() => onNavigate('fogvision')}
              className="sticker-card sticker-card-interactive rounded-3xl p-5 text-left flex flex-col gap-4 cursor-pointer bg-[#F5FAFF]"
            >
              <div className="flex items-center gap-4">
                <CharacterMascot character="foggy" size="md" />
                <div>
                  <h3 className="font-display text-xl font-bold text-[#0F1D36]">Foggy</h3>
                  <p className="text-xs font-medium text-[#465A7D]">FogVision · Visibility</p>
                </div>
              </div>
              <div className="text-sm text-[#314466] leading-relaxed">
                Tracks dense mist, visibility trends, and live fog intensity for morning drives.
              </div>
              <div className="mt-auto pt-3 border-t border-[#0F1D36]/10 flex items-center justify-between text-xs font-mono tabular-nums">
                <span className="font-semibold" style={{ color: visMeta.color }}>
                  {visMeta.label}
                </span>
                <span className="text-[#465A7D]">{visText}</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('airsense')}
              className="sticker-card sticker-card-interactive rounded-3xl p-5 text-left flex flex-col gap-4 cursor-pointer bg-[#F2FCF9]"
            >
              <div className="flex items-center gap-4">
                <CharacterMascot character="airi" size="md" />
                <div>
                  <h3 className="font-display text-xl font-bold text-[#0F1D36]">Airi</h3>
                  <p className="text-xs font-medium text-[#465A7D]">AirSense AI · Air Quality</p>
                </div>
              </div>
              <div className="text-sm text-[#314466] leading-relaxed">
                Watches AQI, PM2.5, PM10, CO, NO2, SO2, and ozone with weather correlations.
              </div>
              <div className="mt-auto pt-3 border-t border-[#0F1D36]/10 flex items-center justify-between text-xs font-mono tabular-nums">
                <span className="font-semibold" style={{ color: aqiMeta.color }}>
                  {aqiMeta.label}
                </span>
                <span className="text-[#465A7D]">{aqiText}</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('weather')}
              className="sticker-card sticker-card-interactive rounded-3xl p-5 text-left flex flex-col gap-4 cursor-pointer bg-[#FFFBF0]"
            >
              <div className="flex items-center gap-4">
                <CharacterMascot character="sunny" size="md" />
                <div>
                  <h3 className="font-display text-xl font-bold text-[#0F1D36]">Sunny</h3>
                  <p className="text-xs font-medium text-[#465A7D]">Weather · Forecasts</p>
                </div>
              </div>
              <div className="text-sm text-[#314466] leading-relaxed">
                Monitors temperature, humidity, wind direction, pressure, and multi-day shifts.
              </div>
              <div className="mt-auto pt-3 border-t border-[#0F1D36]/10 flex items-center justify-between text-xs font-mono tabular-nums">
                <span className="font-semibold text-[#8A5A00]">
                  {describeWeatherCode(env?.current.weatherCode ?? null)}
                </span>
                <span className="text-[#465A7D]">{tempText}</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('dhundhdost')}
              className="sticker-card sticker-card-interactive rounded-3xl p-5 text-left flex flex-col gap-4 cursor-pointer bg-[#F6F4FF]"
            >
              <div className="flex items-center gap-4">
                <CharacterMascot character="dhundhu" size="md" />
                <div>
                  <h3 className="font-display text-xl font-bold text-[#0F1D36]">Dhundhu</h3>
                  <p className="text-xs font-medium text-[#465A7D]">DhundhDost · Commute</p>
                </div>
              </div>
              <div className="text-sm text-[#314466] leading-relaxed">
                Combines route duration, fog, and air data into clear winter commute checklists.
              </div>
              <div className="mt-auto pt-3 border-t border-[#0F1D36]/10 flex items-center justify-between text-xs font-semibold text-[#5A4AE3]">
                <span>Open commute planner</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>
          </div>
        </section>

        {/* Core Platform Capabilities — Asymmetric Bento */}
        <section className="mt-14 grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 sticker-card-soft rounded-3xl p-7 bg-white">
            <p className="text-xs font-semibold text-[#5A4AE3]">01. Transparent Winter Intelligence</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F1D36] mt-2">
              Real measurements, honest gaps, zero guesswork
            </h2>
            <p className="text-sm text-[#314466] mt-3 leading-relaxed max-w-2xl">
              Every single metric in VIZORA carries its source, timestamp, unit, and status — clearly
              separating live Open-Meteo API feeds, forecast horizons, your uploaded Excel datasets,
              and experimental machine-learning benchmarks. Missing columns always read &ldquo;Data
              Not Available&rdquo;.
            </p>
            <div className="mt-6 grid sm:grid-cols-3 gap-4 pt-5 border-t border-[#0F1D36]/10">
              <div className="flex items-start gap-2.5">
                <CloudFog className="w-5 h-5 text-[#1E4C8A] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-[#0F1D36]">Fog & Visibility</p>
                  <p className="text-xs text-[#465A7D] mt-0.5">Live meters & hourly shifts</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Wind className="w-5 h-5 text-[#0B6E5B] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-[#0F1D36]">Air & Gases</p>
                  <p className="text-xs text-[#465A7D] mt-0.5">PM2.5, PM10, CO, NO2, SO2, O3</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Sun className="w-5 h-5 text-[#A34700] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-[#0F1D36]">Weather + Routes</p>
                  <p className="text-xs text-[#465A7D] mt-0.5">OSRM + OpenStreetMap</p>
                </div>
              </div>
            </div>
          </div>

          <div className="sticker-card-soft rounded-3xl p-7 bg-[#EFEBFF] flex flex-col justify-between">
            <div>
              <Database className="w-7 h-7 text-[#5A4AE3]" />
              <h3 className="font-display text-2xl font-bold text-[#0F1D36] mt-3">
                02. Excel Dataset Hub
              </h3>
              <p className="text-sm text-[#314466] mt-2 leading-relaxed">
                Drop up to three Excel or CSV files to profile columns, detect duplicates, validate
                timestamps, and link real historical records directly into charts.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('datasets')}
              className="sticker-btn mt-6 bg-white text-[#0F1D36] font-semibold text-sm px-5 py-2.5 rounded-xl w-fit inline-flex items-center gap-2 cursor-pointer"
            >
              Open Dataset Manager
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#0F1D36]/10 bg-white/70">
        <div className="max-w-7xl mx-auto px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#465A7D]">
          <span>
            <strong className="text-[#0F1D36] font-display">VIZORA</strong> · See Beyond the Weather
          </span>
          <span>Presented by NEXORA INNOVATION TEAM · Open-Meteo & OpenStreetMap</span>
        </div>
      </footer>
    </div>
  );
}
