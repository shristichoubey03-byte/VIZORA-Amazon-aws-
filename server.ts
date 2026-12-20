import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function fetchJsonWithTimeout(url: string, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'VIZORA-Nexora-ClimateTech/1.0',
      },
    });
    if (!res.ok) {
      throw new Error(`Upstream HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function scanDirectoryForFiles(dirPath: string, exts: string[]): string[] {
  if (!fs.existsSync(dirPath)) return [];
  const results: string[] = [];
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === 'dist') {
      continue;
    }
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...scanDirectoryForFiles(full, exts));
    } else if (exts.some((ext) => entry.name.toLowerCase().endsWith(ext))) {
      results.push(path.relative(__dirname, full));
    }
  }
  return results;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'vizora-api', timestamp: new Date().toISOString() });
  });

  app.get('/api/geocode', async (req, res) => {
    const q = String(req.query.q || '').trim();
    if (q.length < 2) {
      res.status(400).json({ error: 'Query must be at least 2 characters.' });
      return;
    }
    try {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
        q
      )}&count=6&language=en&format=json`;
      const data = await fetchJsonWithTimeout(url);
      const results = Array.isArray(data.results)
        ? data.results.map((item: Record<string, unknown>) => ({
            id: Number(item.id),
            name: String(item.name || ''),
            admin1: String(item.admin1 || ''),
            country: String(item.country || ''),
            latitude: Number(item.latitude),
            longitude: Number(item.longitude),
            timezone: String(item.timezone || 'auto'),
          }))
        : [];
      res.json({ results, source: 'Open-Meteo Geocoding API' });
    } catch (err) {
      res.status(502).json({
        error: 'Geocoding service temporarily unavailable.',
        detail: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  });

  app.get('/api/environment', async (req, res) => {
    const lat = Number(req.query.lat);
    const lon = Number(req.query.lon);
    const label = String(req.query.label || '').trim() || `${lat.toFixed(2)}, ${lon.toFixed(2)}`;

    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      res.status(400).json({ error: 'Valid latitude and longitude are required.' });
      return;
    }

    const weatherUrl =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,cloud_cover,surface_pressure,wind_speed_10m,wind_direction_10m` +
      `&hourly=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation_probability,precipitation,visibility,cloud_cover,surface_pressure,wind_speed_10m,wind_direction_10m,weather_code` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max` +
      `&past_days=2&forecast_days=3&timezone=auto`;

    const airUrl =
      `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}` +
      `&current=us_aqi,european_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone` +
      `&hourly=us_aqi,european_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone` +
      `&past_days=2&forecast_days=3&timezone=auto`;

    const [weatherSettled, airSettled] = await Promise.allSettled([
      fetchJsonWithTimeout(weatherUrl),
      fetchJsonWithTimeout(airUrl),
    ]);

    const weatherOk = weatherSettled.status === 'fulfilled';
    const airOk = airSettled.status === 'fulfilled';

    if (!weatherOk && !airOk) {
      res.status(502).json({
        error: 'Both Open-Meteo Weather and Air Quality APIs are currently unreachable.',
        fetchedAt: new Date().toISOString(),
      });
      return;
    }

    res.json({
      location: { label, latitude: lat, longitude: lon },
      fetchedAt: new Date().toISOString(),
      weather: weatherOk ? weatherSettled.value : null,
      weatherError: weatherOk ? null : String(weatherSettled.reason?.message || 'Unavailable'),
      airQuality: airOk ? airSettled.value : null,
      airQualityError: airOk ? null : String(airSettled.reason?.message || 'Unavailable'),
      sources: {
        weather: 'Open-Meteo Weather Forecast API',
        airQuality: 'Open-Meteo Air Quality API (CAMS)',
      },
    });
  });

  app.get('/api/route', async (req, res) => {
    const startLat = Number(req.query.startLat);
    const startLon = Number(req.query.startLon);
    const endLat = Number(req.query.endLat);
    const endLon = Number(req.query.endLon);
    const mode = String(req.query.mode || 'driving');

    if (
      !Number.isFinite(startLat) ||
      !Number.isFinite(startLon) ||
      !Number.isFinite(endLat) ||
      !Number.isFinite(endLon)
    ) {
      res.status(400).json({ error: 'Valid start and destination coordinates are required.' });
      return;
    }

    const profile = mode === 'walking' ? 'foot' : mode === 'cycling' ? 'bike' : 'driving';
    const url = `https://router.project-osrm.org/route/v1/${profile}/${startLon},${startLat};${endLon},${endLat}?overview=full&geometries=geojson&alternatives=true&steps=false`;

    try {
      const data = await fetchJsonWithTimeout(url, 15000);
      if (data.code !== 'Ok' || !Array.isArray(data.routes) || data.routes.length === 0) {
        res.status(404).json({ error: 'No route could be found between these points.' });
        return;
      }
      const routes = data.routes.map((r: Record<string, unknown>, idx: number) => {
        const geometry = r.geometry as { coordinates?: [number, number][] } | undefined;
        const coords = Array.isArray(geometry?.coordinates)
          ? geometry.coordinates.map(([lon, lat]) => [lat, lon] as [number, number])
          : [];
        return {
          id: `route-${idx + 1}`,
          label: idx === 0 ? 'Primary Route' : `Alternative ${idx}`,
          distanceKm: Number(r.distance || 0) / 1000,
          durationMin: Number(r.duration || 0) / 60,
          coordinates: coords,
        };
      });
      res.json({
        routes,
        profile,
        source: 'OSRM / OpenStreetMap Routing',
        fetchedAt: new Date().toISOString(),
      });
    } catch (err) {
      res.status(502).json({
        error: 'Routing service is temporarily unavailable.',
        detail: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  });

  app.get('/api/ml/status', (_req, res) => {
    const modelFiles = scanDirectoryForFiles(__dirname, ['.pkl', '.joblib', '.onnx', '.h5']);
    const datasetFiles = scanDirectoryForFiles(__dirname, ['.xlsx', '.xls', '.csv']);
    res.json({
      savedModelFiles: modelFiles,
      hasSavedModels: modelFiles.length > 0,
      discoveredDatasetFiles: datasetFiles,
      checkedAt: new Date().toISOString(),
    });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VIZORA server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start VIZORA server:', err);
  process.exit(1);
});
