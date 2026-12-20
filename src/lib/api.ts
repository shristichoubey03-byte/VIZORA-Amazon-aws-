import type {
  CityPreset,
  CurrentSnapshot,
  DailyPoint,
  EnvironmentData,
  HourlyPoint,
  RouteResponse,
  WorkspaceDiscovery,
} from './types';

export const WINTER_CITY_PRESETS: CityPreset[] = [
  { name: 'New Delhi', region: 'Delhi NCT', country: 'India', latitude: 28.6139, longitude: 77.209 },
  { name: 'Chandigarh', region: 'Punjab / Haryana', country: 'India', latitude: 30.7333, longitude: 76.7794 },
  { name: 'Lucknow', region: 'Uttar Pradesh', country: 'India', latitude: 26.8467, longitude: 80.9462 },
  { name: 'Noida', region: 'Uttar Pradesh', country: 'India', latitude: 28.5355, longitude: 77.391 },
  { name: 'Amritsar', region: 'Punjab', country: 'India', latitude: 31.634, longitude: 74.8723 },
  { name: 'Bengaluru', region: 'Karnataka', country: 'India', latitude: 12.9716, longitude: 77.5946 },
];

export const CHARACTER_ASSETS = {
  heroCity: '/src/assets/images/hero_winter_city_1797768493556.jpg',
  foggy: '/src/assets/images/char_foggy_1797768495036.jpg',
  airi: '/src/assets/images/char_airi_1797768496354.jpg',
  sunny: '/src/assets/images/char_sunny_1797768495337.jpg',
  dhundhu: '/src/assets/images/char_dhundhu_1797768494427.jpg',
} as const;

function numOrNull(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  return null;
}

function formatHourLabel(iso: string): string {
  const parts = iso.split('T');
  if (parts.length < 2) return iso;
  const datePart = parts[0].slice(5);
  const timePart = parts[1].slice(0, 5);
  return `${datePart} ${timePart}`;
}

function formatDayLabel(dateIso: string): string {
  const dt = new Date(`${dateIso}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return dateIso;
  return dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

export function describeWeatherCode(code: number | null): string {
  if (code === null) return 'Data Not Available';
  if (code === 0) return 'Clear Sky';
  if (code === 1) return 'Mainly Clear';
  if (code === 2) return 'Partly Cloudy';
  if (code === 3) return 'Overcast';
  if (code === 45) return 'Fog';
  if (code === 48) return 'Rime Fog';
  if (code === 51 || code === 53 || code === 55) return 'Drizzle';
  if (code === 56 || code === 57) return 'Freezing Drizzle';
  if (code === 61 || code === 63 || code === 65) return 'Rain';
  if (code === 66 || code === 67) return 'Freezing Rain';
  if (code === 71 || code === 73 || code === 75) return 'Snowfall';
  if (code === 77) return 'Snow Grains';
  if (code === 80 || code === 81 || code === 82) return 'Rain Showers';
  if (code === 85 || code === 86) return 'Snow Showers';
  if (code === 95) return 'Thunderstorm';
  return 'Mixed Conditions';
}

export async function searchCities(query: string): Promise<CityPreset[]> {
  const res = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`);
  if (!res.ok) throw new Error('City search unavailable.');
  const data = await res.json();
  return Array.isArray(data.results)
    ? data.results.map((r: Record<string, unknown>) => ({
        name: String(r.name || ''),
        region: String(r.admin1 || ''),
        country: String(r.country || ''),
        latitude: Number(r.latitude),
        longitude: Number(r.longitude),
      }))
    : [];
}

export async function fetchEnvironment(
  latitude: number,
  longitude: number,
  label: string
): Promise<EnvironmentData> {
  const res = await fetch(
    `/api/environment?lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(
      longitude
    )}&label=${encodeURIComponent(label)}`
  );
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.error || `Failed to load environmental data (${res.status}).`);
  }
  const payload = await res.json();
  const weather = payload.weather;
  const air = payload.airQuality;

  const wTimes: string[] = weather?.hourly?.time || [];
  const aTimes: string[] = air?.hourly?.time || [];
  const timeSet = wTimes.length >= aTimes.length ? wTimes : aTimes;

  const airIndexByTime = new Map<string, number>();
  aTimes.forEach((t, idx) => airIndexByTime.set(t, idx));
  const weatherIndexByTime = new Map<string, number>();
  wTimes.forEach((t, idx) => weatherIndexByTime.set(t, idx));

  const currentIsoRef: string =
    weather?.current?.time || air?.current?.time || new Date().toISOString().slice(0, 16);
  const currentHourKey = currentIsoRef.slice(0, 13);

  const hourly: HourlyPoint[] = timeSet.map((t) => {
    const wi = weatherIndexByTime.get(t);
    const ai = airIndexByTime.get(t);
    const hourOfDay = Number(t.slice(11, 13)) || 0;
    const isForecast = t.slice(0, 13) > currentHourKey;

    return {
      time: t,
      label: formatHourLabel(t),
      hourOfDay,
      isForecast,
      temperature: wi !== undefined ? numOrNull(weather.hourly.temperature_2m?.[wi]) : null,
      apparentTemperature:
        wi !== undefined ? numOrNull(weather.hourly.apparent_temperature?.[wi]) : null,
      humidity: wi !== undefined ? numOrNull(weather.hourly.relative_humidity_2m?.[wi]) : null,
      precipitation: wi !== undefined ? numOrNull(weather.hourly.precipitation?.[wi]) : null,
      precipitationProbability:
        wi !== undefined ? numOrNull(weather.hourly.precipitation_probability?.[wi]) : null,
      visibilityMeters: wi !== undefined ? numOrNull(weather.hourly.visibility?.[wi]) : null,
      cloudCover: wi !== undefined ? numOrNull(weather.hourly.cloud_cover?.[wi]) : null,
      pressure: wi !== undefined ? numOrNull(weather.hourly.surface_pressure?.[wi]) : null,
      windSpeed: wi !== undefined ? numOrNull(weather.hourly.wind_speed_10m?.[wi]) : null,
      windDirection: wi !== undefined ? numOrNull(weather.hourly.wind_direction_10m?.[wi]) : null,
      weatherCode: wi !== undefined ? numOrNull(weather.hourly.weather_code?.[wi]) : null,
      usAqi: ai !== undefined ? numOrNull(air.hourly.us_aqi?.[ai]) : null,
      europeanAqi: ai !== undefined ? numOrNull(air.hourly.european_aqi?.[ai]) : null,
      pm25: ai !== undefined ? numOrNull(air.hourly.pm2_5?.[ai]) : null,
      pm10: ai !== undefined ? numOrNull(air.hourly.pm10?.[ai]) : null,
      co: ai !== undefined ? numOrNull(air.hourly.carbon_monoxide?.[ai]) : null,
      no2: ai !== undefined ? numOrNull(air.hourly.nitrogen_dioxide?.[ai]) : null,
      so2: ai !== undefined ? numOrNull(air.hourly.sulphur_dioxide?.[ai]) : null,
      ozone: ai !== undefined ? numOrNull(air.hourly.ozone?.[ai]) : null,
    };
  });

  // Find current hourly index for visibility + previous hour comparison
  let currIdx = hourly.findIndex((h) => h.time.slice(0, 13) === currentHourKey);
  if (currIdx === -1 && hourly.length > 0) {
    currIdx = Math.min(Math.floor(hourly.length / 2), hourly.length - 1);
  }
  const currHourly = currIdx >= 0 ? hourly[currIdx] : null;
  const prevHourly = currIdx > 0 ? hourly[currIdx - 1] : null;

  const current: CurrentSnapshot = {
    timestamp: weather?.current?.time || air?.current?.time || payload.fetchedAt,
    temperature: numOrNull(weather?.current?.temperature_2m) ?? currHourly?.temperature ?? null,
    apparentTemperature:
      numOrNull(weather?.current?.apparent_temperature) ?? currHourly?.apparentTemperature ?? null,
    humidity: numOrNull(weather?.current?.relative_humidity_2m) ?? currHourly?.humidity ?? null,
    precipitation: numOrNull(weather?.current?.precipitation) ?? currHourly?.precipitation ?? null,
    weatherCode: numOrNull(weather?.current?.weather_code) ?? currHourly?.weatherCode ?? null,
    cloudCover: numOrNull(weather?.current?.cloud_cover) ?? currHourly?.cloudCover ?? null,
    pressure: numOrNull(weather?.current?.surface_pressure) ?? currHourly?.pressure ?? null,
    windSpeed: numOrNull(weather?.current?.wind_speed_10m) ?? currHourly?.windSpeed ?? null,
    windDirection: numOrNull(weather?.current?.wind_direction_10m) ?? currHourly?.windDirection ?? null,
    visibilityMeters: currHourly?.visibilityMeters ?? null,
    usAqi: numOrNull(air?.current?.us_aqi) ?? currHourly?.usAqi ?? null,
    europeanAqi: numOrNull(air?.current?.european_aqi) ?? currHourly?.europeanAqi ?? null,
    pm25: numOrNull(air?.current?.pm2_5) ?? currHourly?.pm25 ?? null,
    pm10: numOrNull(air?.current?.pm10) ?? currHourly?.pm10 ?? null,
    co: numOrNull(air?.current?.carbon_monoxide) ?? currHourly?.co ?? null,
    no2: numOrNull(air?.current?.nitrogen_dioxide) ?? currHourly?.no2 ?? null,
    so2: numOrNull(air?.current?.sulphur_dioxide) ?? currHourly?.so2 ?? null,
    ozone: numOrNull(air?.current?.ozone) ?? currHourly?.ozone ?? null,
  };

  const previous: CurrentSnapshot | null = prevHourly
    ? {
        timestamp: prevHourly.time,
        temperature: prevHourly.temperature,
        apparentTemperature: prevHourly.apparentTemperature,
        humidity: prevHourly.humidity,
        precipitation: prevHourly.precipitation,
        weatherCode: prevHourly.weatherCode,
        cloudCover: prevHourly.cloudCover,
        pressure: prevHourly.pressure,
        windSpeed: prevHourly.windSpeed,
        windDirection: prevHourly.windDirection,
        visibilityMeters: prevHourly.visibilityMeters,
        usAqi: prevHourly.usAqi,
        europeanAqi: prevHourly.europeanAqi,
        pm25: prevHourly.pm25,
        pm10: prevHourly.pm10,
        co: prevHourly.co,
        no2: prevHourly.no2,
        so2: prevHourly.so2,
        ozone: prevHourly.ozone,
      }
    : null;

  const dTimes: string[] = weather?.daily?.time || [];
  const daily: DailyPoint[] = dTimes.map((d, idx) => ({
    date: d,
    label: formatDayLabel(d),
    weatherCode: numOrNull(weather.daily.weather_code?.[idx]),
    tempMax: numOrNull(weather.daily.temperature_2m_max?.[idx]),
    tempMin: numOrNull(weather.daily.temperature_2m_min?.[idx]),
    precipitationSum: numOrNull(weather.daily.precipitation_sum?.[idx]),
    windMax: numOrNull(weather.daily.wind_speed_10m_max?.[idx]),
  }));

  return {
    location: {
      label: payload.location.label,
      latitude: payload.location.latitude,
      longitude: payload.location.longitude,
      timezone: weather?.timezone || air?.timezone || 'UTC',
    },
    fetchedAt: payload.fetchedAt,
    weatherAvailable: Boolean(weather),
    airQualityAvailable: Boolean(air),
    weatherError: payload.weatherError,
    airQualityError: payload.airQualityError,
    current,
    previous,
    hourly,
    daily,
    sources: payload.sources,
  };
}

export async function fetchRoutes(
  startLat: number,
  startLon: number,
  endLat: number,
  endLon: number,
  mode: 'driving' | 'cycling' | 'walking'
): Promise<RouteResponse> {
  const res = await fetch(
    `/api/route?startLat=${startLat}&startLon=${startLon}&endLat=${endLat}&endLon=${endLon}&mode=${mode}`
  );
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || 'Unable to compute route right now.');
  }
  return res.json();
}

export async function fetchWorkspaceDiscovery(): Promise<WorkspaceDiscovery> {
  const res = await fetch('/api/ml/status');
  if (!res.ok) {
    throw new Error('Could not inspect server workspace.');
  }
  return res.json();
}

export function classifyAqi(aqi: number | null): {
  label: string;
  color: string;
  bg: string;
  mood: 'happy' | 'chill' | 'caution' | 'alert';
} {
  if (aqi === null) return { label: 'Data Not Available', color: '#475569', bg: '#F1F5F9', mood: 'chill' };
  if (aqi <= 50) return { label: 'Good', color: '#0B6E5B', bg: '#E3FBF4', mood: 'happy' };
  if (aqi <= 100) return { label: 'Moderate', color: '#8A5A00', bg: '#FFF5DA', mood: 'chill' };
  if (aqi <= 150) return { label: 'Sensitive', color: '#A34700', bg: '#FFEDE0', mood: 'caution' };
  if (aqi <= 200) return { label: 'Unhealthy', color: '#A61B38', bg: '#FFE6EC', mood: 'alert' };
  return { label: 'Very Poor', color: '#6B21A8', bg: '#F3E8FF', mood: 'alert' };
}

export function classifyVisibility(meters: number | null): {
  label: string;
  fogIntensity: string;
  color: string;
  bg: string;
  mood: 'happy' | 'chill' | 'caution' | 'alert';
} {
  if (meters === null) {
    return {
      label: 'Data Not Available',
      fogIntensity: 'Unknown',
      color: '#475569',
      bg: '#F1F5F9',
      mood: 'chill',
    };
  }
  if (meters < 200) {
    return { label: 'Dense Fog', fogIntensity: 'Severe', color: '#A61B38', bg: '#FFE6EC', mood: 'alert' };
  }
  if (meters < 500) {
    return { label: 'Heavy Fog', fogIntensity: 'High', color: '#A34700', bg: '#FFEDE0', mood: 'alert' };
  }
  if (meters < 1000) {
    return { label: 'Moderate Fog', fogIntensity: 'Moderate', color: '#8A5A00', bg: '#FFF5DA', mood: 'caution' };
  }
  if (meters < 4000) {
    return { label: 'Light Mist', fogIntensity: 'Low', color: '#1E4C8A', bg: '#E5F1FF', mood: 'chill' };
  }
  return { label: 'Clear View', fogIntensity: 'Minimal', color: '#0B6E5B', bg: '#E3FBF4', mood: 'happy' };
}
