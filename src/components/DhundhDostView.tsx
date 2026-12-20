import { useMemo, useState } from 'react';
import {
  Car,
  Bike,
  Footprints,
  Navigation,
  Clock,
  ShieldAlert,
  ArrowRight,
  Route,
} from 'lucide-react';
import { fetchRoutes, searchCities } from '../lib/api';
import { evaluateCommuteWindow } from '../lib/commuteEngine';
import type { EnvironmentData, NavSection, RouteOption } from '../lib/types';
import { CharacterMascot } from './CharacterMascot';
import { DataMeta } from './DataMeta';

export function DhundhDostView({
  env,
  onNavigate,
}: {
  env: EnvironmentData | null;
  onNavigate: (section: NavSection) => void;
}) {
  const [startText, setStartText] = useState(env?.location.label || 'New Delhi');
  const [endText, setEndText] = useState('Noida');
  const [travelMode, setTravelMode] = useState<'driving' | 'cycling' | 'walking'>('driving');

  const timeOptions = useMemo(() => {
    const forecast = env?.hourly.filter((h) => h.isForecast).slice(0, 18) || [];
    return forecast.length > 0 ? forecast : env?.hourly.slice(-8) || [];
  }, [env]);

  const [selectedTimeIso, setSelectedTimeIso] = useState<string>('');
  const [routeResult, setRouteResult] = useState<RouteOption | null>(null);
  const [routeStatus, setRouteStatus] = useState<string | null>(null);
  const [planning, setPlanning] = useState(false);

  const chosenHour = useMemo(() => {
    if (!env) return null;
    if (selectedTimeIso) {
      return env.hourly.find((h) => h.time === selectedTimeIso) || null;
    }
    return timeOptions[0] || null;
  }, [env, selectedTimeIso, timeOptions]);

  const assessment = useMemo(() => {
    return evaluateCommuteWindow({
      visibilityMeters: chosenHour?.visibilityMeters ?? env?.current.visibilityMeters ?? null,
      usAqi: chosenHour?.usAqi ?? env?.current.usAqi ?? null,
      pm25: chosenHour?.pm25 ?? env?.current.pm25 ?? null,
      temperature: chosenHour?.temperature ?? env?.current.temperature ?? null,
      humidity: chosenHour?.humidity ?? env?.current.humidity ?? null,
      windSpeed: chosenHour?.windSpeed ?? env?.current.windSpeed ?? null,
      travelMode,
      durationMin: routeResult?.durationMin ?? null,
      dataFreshness: chosenHour?.time || env?.current.timestamp || 'Unavailable',
    });
  }, [chosenHour, env, travelMode, routeResult]);

  async function handlePlanSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!startText.trim() || !endText.trim()) return;
    setPlanning(true);
    setRouteStatus(null);
    setRouteResult(null);
    try {
      const [sList, eList] = await Promise.all([
        searchCities(startText.trim()),
        searchCities(endText.trim()),
      ]);
      if (sList.length === 0 || eList.length === 0) {
        setRouteStatus('Could not resolve one of the entered locations. Try a city or landmark name.');
        return;
      }
      const res = await fetchRoutes(
        sList[0].latitude,
        sList[0].longitude,
        eList[0].latitude,
        eList[0].longitude,
        travelMode
      );
      if (res.routes.length > 0) {
        setRouteResult(res.routes[0]);
      } else {
        setRouteStatus('No road route returned for these coordinates.');
      }
    } catch (err) {
      setRouteStatus(err instanceof Error ? err.message : 'Route service unavailable.');
    } finally {
      setPlanning(false);
    }
  }

  const toneStyles = {
    good: { bg: '#E3FBF4', border: '#0B6E5B', text: '#084C3F', bar: '#0F9D82' },
    caution: { bg: '#FFF5DA', border: '#8A5A00', text: '#5B3B00', bar: '#D9822B' },
    delay: { bg: '#FFE6EC', border: '#A61B38', text: '#6E1226', bar: '#C81E45' },
    insufficient: { bg: '#F1F5F9', border: '#475569', text: '#334155', bar: '#64748B' },
  }[assessment.tone];

  return (
    <div className="space-y-6">
      {/* Feature Header */}
      <section className="sticker-card rounded-[2rem] bg-gradient-to-br from-[#EFEBFF] via-[#F7F5FF] to-[#E5F1FF] p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center gap-6">
        <CharacterMascot character="dhundhu" size="xl" />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold text-[#5A4AE3]">
            DhundhDost · The Winter Commute Intelligence System
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#0F1D36] mt-1 tracking-tight">
            Meet Dhundhu, your winter travel buddy
          </h1>
          <p className="text-sm text-[#314466] mt-2.5 max-w-2xl leading-relaxed">
            Enter your start, destination, departure slot, and travel mode. Dhundhu weighs live
            visibility, fog, AQI, PM2.5, wind, temperature, humidity, and real road duration using
            transparent rules.
          </p>
          <DataMeta
            source={env ? `${env.sources.weather} + ${env.sources.airQuality}` : 'Open-Meteo'}
            timestamp={assessment.dataFreshness}
            status={chosenHour?.isForecast ? 'forecast' : env ? 'live' : 'unavailable'}
            className="mt-3"
          />
        </div>
      </section>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Commute Planner Form */}
        <form
          onSubmit={handlePlanSubmit}
          className="lg:col-span-5 sticker-card-soft rounded-3xl p-6 bg-white space-y-5"
        >
          <h2 className="font-display text-xl font-bold text-[#0F1D36]">Plan Your Commute</h2>

          <div className="space-y-3.5">
            <div>
              <label
                htmlFor="dd-start"
                className="block text-xs font-bold text-[#314466] mb-1.5"
              >
                Starting location
              </label>
              <input
                id="dd-start"
                type="text"
                value={startText}
                onChange={(e) => setStartText(e.target.value)}
                placeholder="e.g. New Delhi"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F3F8FF] border border-[#0F1D36]/20 focus:outline-none focus:border-[#7C6DF2]"
              />
            </div>

            <div>
              <label htmlFor="dd-end" className="block text-xs font-bold text-[#314466] mb-1.5">
                Destination
              </label>
              <input
                id="dd-end"
                type="text"
                value={endText}
                onChange={(e) => setEndText(e.target.value)}
                placeholder="e.g. Noida"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F3F8FF] border border-[#0F1D36]/20 focus:outline-none focus:border-[#7C6DF2]"
              />
            </div>

            <div>
              <label htmlFor="dd-time" className="block text-xs font-bold text-[#314466] mb-1.5">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  Departure window
                </span>
              </label>
              <select
                id="dd-time"
                value={selectedTimeIso || chosenHour?.time || ''}
                onChange={(e) => setSelectedTimeIso(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#F3F8FF] border border-[#0F1D36]/20 focus:outline-none focus:border-[#7C6DF2] font-mono tabular-nums"
              >
                {timeOptions.length === 0 ? (
                  <option value="">No forecast slots loaded</option>
                ) : (
                  timeOptions.map((opt) => (
                    <option key={opt.time} value={opt.time}>
                      {opt.label} ({opt.isForecast ? 'Forecast' : 'Observed'})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <span className="block text-xs font-bold text-[#314466] mb-1.5">Travel mode</span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'driving', label: 'Drive', icon: Car },
                    { id: 'cycling', label: 'Cycle', icon: Bike },
                    { id: 'walking', label: 'Walk', icon: Footprints },
                  ] as const
                ).map((m) => {
                  const Icon = m.icon;
                  const active = travelMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setTravelMode(m.id)}
                      className={`py-2.5 px-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 border-2 transition-all cursor-pointer ${
                        active
                          ? 'bg-[#EFEBFF] border-[#0F1D36] text-[#0F1D36] shadow-[2px_2px_0_#0F1D36]'
                          : 'bg-white border-[#0F1D36]/15 text-[#465A7D] hover:border-[#0F1D36]/40'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={planning}
            className="sticker-btn w-full bg-[#7C6DF2] text-white font-semibold text-sm py-3 rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <Navigation className="w-4 h-4" />
            {planning ? 'Calculating route & conditions…' : 'Analyse Route & Conditions'}
          </button>

          {routeStatus && (
            <p className="text-xs text-[#A61B38] bg-[#FFE6EC] p-3 rounded-xl">{routeStatus}</p>
          )}

          {routeResult && (
            <div className="rounded-2xl bg-[#F3F8FF] border border-[#0F1D36]/12 p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Route className="w-5 h-5 text-[#5A4AE3]" />
                <div>
                  <p className="text-xs font-bold text-[#0F1D36]">{routeResult.label}</p>
                  <p className="text-xs font-mono tabular-nums text-[#465A7D]">
                    {routeResult.distanceKm.toFixed(1)} km · ~{Math.round(routeResult.durationMin)}{' '}
                    min
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('routes')}
                className="text-xs font-bold text-[#5A4AE3] hover:text-[#0F1D36] whitespace-nowrap cursor-pointer inline-flex items-center gap-1"
              >
                Map
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </form>

        {/* Recommendation Panel */}
        <div className="lg:col-span-7 space-y-5">
          <div
            style={{ backgroundColor: toneStyles.bg, borderColor: toneStyles.border }}
            className="rounded-3xl border-2 p-6 shadow-[4px_4px_0_#0F1D36]"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-lg">
                <p className="text-xs font-bold" style={{ color: toneStyles.text }}>
                  Dhundhu&rsquo;s Recommendation
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F1D36] mt-1">
                  {assessment.category}
                </h2>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-[11px] font-bold text-[#314466]">Winter Commute Risk Score</p>
                <p className="font-display text-4xl font-extrabold tabular-nums text-[#0F1D36]">
                  {assessment.riskScore !== null ? `${assessment.riskScore}` : 'N/A'}
                  <span className="text-base font-semibold text-[#465A7D]">/100</span>
                </p>
              </div>
            </div>

            {assessment.riskScore !== null && (
              <div className="mt-4 h-3 w-full rounded-full bg-white/80 overflow-hidden border border-[#0F1D36]/20">
                <div
                  className="h-full transition-all duration-300"
                  style={{ width: `${assessment.riskScore}%`, backgroundColor: toneStyles.bar }}
                />
              </div>
            )}

            <p className="mt-4 text-sm text-[#0F1D36] leading-relaxed bg-white/70 rounded-2xl p-4 border border-[#0F1D36]/10">
              &ldquo;{assessment.message}&rdquo;
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs font-mono tabular-nums text-[#314466]">
              <span>Confidence: {assessment.confidence}</span>
              <span aria-hidden="true">·</span>
              <span>
                Data coverage: {assessment.coverageCount}/{assessment.totalFactors} factors
              </span>
              <span aria-hidden="true">·</span>
              <span>Freshness: {assessment.dataFreshness.replace('T', ' ').slice(0, 16)}</span>
            </div>
          </div>

          {/* Contributing Factors Breakdown */}
          <div className="sticker-card-soft rounded-3xl p-6 bg-white">
            <h3 className="font-display text-lg font-bold text-[#0F1D36] mb-4">
              Main Contributing Factors
            </h3>
            <div className="divide-y divide-[#0F1D36]/8">
              {assessment.factors.map((f) => {
                const impactColor =
                  f.impact === 'high'
                    ? '#A61B38'
                    : f.impact === 'moderate'
                    ? '#8A5A00'
                    : f.impact === 'low'
                    ? '#0B6E5B'
                    : '#5B6F92';
                return (
                  <div
                    key={f.label}
                    className="py-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-[180px]">
                      <p className="text-sm font-bold text-[#0F1D36]">{f.label}</p>
                      <p className="text-xs text-[#465A7D] mt-0.5">{f.note}</p>
                    </div>
                    <div className="flex items-center gap-5 font-mono tabular-nums text-xs">
                      <span className="font-semibold text-[#0F1D36]">{f.valueText}</span>
                      <span className="font-bold w-16 text-right" style={{ color: impactColor }}>
                        {f.impact === 'missing' ? 'No Data' : `+${f.points} pts`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 pt-4 border-t border-[#0F1D36]/10 flex items-start gap-2.5 text-xs text-[#465A7D]">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#5A4AE3]" />
              <span>
                Environmental readings alone cannot guarantee that any road is safe or unsafe.
                Always combine VIZORA guidance with live traffic, road surface, and official local
                advisories.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
