import { CharacterMascot } from './CharacterMascot';
import type { NavSection } from '../lib/types';

export function AboutView({ onNavigate }: { onNavigate: (section: NavSection) => void }) {
  const crew = [
    {
      key: 'foggy' as const,
      name: 'Foggy',
      role: 'FogVision Character',
      desc: 'Tracks visibility in meters, separates live fog observations from forecasts, and alerts commuters when visibility dips below 1 km.',
    },
    {
      key: 'airi' as const,
      name: 'Airi',
      role: 'AirSense AI Character',
      desc: 'Translates US AQI, PM2.5, PM10, CO, NO2, SO2, and ozone readings alongside weather-pollution correlations.',
    },
    {
      key: 'sunny' as const,
      name: 'Sunny',
      role: 'Weather Intelligence Character',
      desc: 'Monitors temperature, feels-like chill, humidity, wind direction, cloud cover, precipitation, and atmospheric pressure.',
    },
    {
      key: 'dhundhu' as const,
      name: 'Dhundhu',
      role: 'DhundhDost Commute Companion',
      desc: 'Weighs visibility, air quality, weather, travel mode, and road duration into transparent winter commute guidance.',
    },
  ];

  return (
    <div className="space-y-7">
      <section className="sticker-card rounded-[2rem] bg-gradient-to-br from-[#EFEBFF] via-[#F3F8FF] to-[#E3FBF4] p-7 sm:p-9">
        <p className="text-xs font-bold text-[#5A4AE3]">NEXORA INNOVATION TEAM</p>
        <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-[#0F1D36] mt-1 tracking-tight">
          VIZORA — &ldquo;See Beyond the Weather.&rdquo;
        </h1>
        <p className="text-base text-[#314466] mt-3 max-w-3xl leading-relaxed">
          An intelligent environmental assistant built for winter haze, fog, air quality, and
          commute planning — turning complex meteorological and particulate datasets into clear,
          honest, everyday decisions.
        </p>
      </section>

      <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {crew.map((c) => (
          <article
            key={c.key}
            className="sticker-card-soft rounded-3xl p-5 bg-white flex flex-col items-start gap-4"
          >
            <CharacterMascot character={c.key} size="md" />
            <div>
              <h2 className="font-display text-xl font-bold text-[#0F1D36]">{c.name}</h2>
              <p className="text-xs font-semibold text-[#5A4AE3] mt-0.5">{c.role}</p>
              <p className="text-sm text-[#314466] mt-2 leading-relaxed">{c.desc}</p>
            </div>
          </article>
        ))}
      </section>

      <section className="grid md:grid-cols-2 gap-6">
        <div className="sticker-card-soft rounded-3xl p-6 bg-white space-y-3">
          <h2 className="font-display text-2xl font-bold text-[#0F1D36]">
            Data Transparency Charter
          </h2>
          <ul className="space-y-2.5 text-sm text-[#314466] leading-relaxed">
            <li>• Every readout carries its source, timestamp, unit, and observation status.</li>
            <li>• Historical Excel records, live API readings, forecasts, and experimental ML predictions are strictly separated.</li>
            <li>• When an upstream feed or column is missing, VIZORA reports &ldquo;Data Not Available&rdquo; rather than inventing values.</li>
            <li>• Environmental guidance never certifies a road or route as guaranteed safe or unsafe.</li>
          </ul>
        </div>

        <div className="sticker-card-soft rounded-3xl p-6 bg-white space-y-3">
          <h2 className="font-display text-2xl font-bold text-[#0F1D36]">Architecture Stack</h2>
          <div className="grid grid-cols-2 gap-3 text-xs text-[#314466]">
            <div className="rounded-2xl bg-[#F3F8FF] p-3.5">
              <p className="font-bold text-[#0F1D36]">Frontend</p>
              <p className="mt-1">React, TypeScript, Tailwind CSS, Framer Motion, Recharts, Leaflet, SheetJS</p>
            </div>
            <div className="rounded-2xl bg-[#F2FCF9] p-3.5">
              <p className="font-bold text-[#0F1D36]">Live Backend</p>
              <p className="mt-1">Express proxy + FastAPI companion (`backend/main.py`) for Pandas, Scikit-learn, XGBoost</p>
            </div>
            <div className="rounded-2xl bg-[#EFEBFF] p-3.5">
              <p className="font-bold text-[#0F1D36]">Open APIs</p>
              <p className="mt-1">Open-Meteo Weather, Open-Meteo Air Quality, OpenStreetMap, OSRM Routing</p>
            </div>
            <div className="rounded-2xl bg-[#FFF5DA] p-3.5">
              <p className="font-bold text-[#0F1D36]">Cloud Blueprint</p>
              <p className="mt-1">AWS Amplify, API Gateway, AWS Lambda, Amazon S3, DynamoDB configs included</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('datasets')}
            className="sticker-btn mt-2 bg-[#0F1D36] text-white text-xs font-semibold px-4 py-2 rounded-xl cursor-pointer"
          >
            Go to Dataset Management
          </button>
        </div>
      </section>
    </div>
  );
}
