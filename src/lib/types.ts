export type NavSection =
  | 'landing'
  | 'overview'
  | 'fogvision'
  | 'airsense'
  | 'weather'
  | 'dhundhdost'
  | 'routes'
  | 'besttime'
  | 'analytics'
  | 'datasets'
  | 'about';

export type DataStatus =
  | 'live'
  | 'forecast'
  | 'historical'
  | 'experimental_ml'
  | 'unavailable';

export interface CityPreset {
  name: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
}

export interface HourlyPoint {
  time: string;
  label: string;
  hourOfDay: number;
  isForecast: boolean;
  temperature: number | null;
  apparentTemperature: number | null;
  humidity: number | null;
  precipitation: number | null;
  precipitationProbability: number | null;
  visibilityMeters: number | null;
  cloudCover: number | null;
  pressure: number | null;
  windSpeed: number | null;
  windDirection: number | null;
  weatherCode: number | null;
  usAqi: number | null;
  europeanAqi: number | null;
  pm25: number | null;
  pm10: number | null;
  co: number | null;
  no2: number | null;
  so2: number | null;
  ozone: number | null;
}

export interface DailyPoint {
  date: string;
  label: string;
  weatherCode: number | null;
  tempMax: number | null;
  tempMin: number | null;
  precipitationSum: number | null;
  windMax: number | null;
}

export interface CurrentSnapshot {
  timestamp: string;
  temperature: number | null;
  apparentTemperature: number | null;
  humidity: number | null;
  precipitation: number | null;
  weatherCode: number | null;
  cloudCover: number | null;
  pressure: number | null;
  windSpeed: number | null;
  windDirection: number | null;
  visibilityMeters: number | null;
  usAqi: number | null;
  europeanAqi: number | null;
  pm25: number | null;
  pm10: number | null;
  co: number | null;
  no2: number | null;
  so2: number | null;
  ozone: number | null;
}

export interface EnvironmentData {
  location: {
    label: string;
    latitude: number;
    longitude: number;
    timezone: string;
  };
  fetchedAt: string;
  weatherAvailable: boolean;
  airQualityAvailable: boolean;
  weatherError: string | null;
  airQualityError: string | null;
  current: CurrentSnapshot;
  previous: CurrentSnapshot | null;
  hourly: HourlyPoint[];
  daily: DailyPoint[];
  sources: {
    weather: string;
    airQuality: string;
  };
}

export type CanonicalMetricKey =
  | 'timestamp'
  | 'aqi'
  | 'pm25'
  | 'pm10'
  | 'co'
  | 'no2'
  | 'so2'
  | 'ozone'
  | 'visibility'
  | 'temperature'
  | 'humidity'
  | 'windSpeed'
  | 'pressure';

export interface ColumnProfile {
  name: string;
  inferredType: 'number' | 'date' | 'string' | 'empty';
  missingCount: number;
  missingPct: number;
  sampleValues: string[];
  mappedTo: CanonicalMetricKey | null;
}

export interface CleanedEnvRow {
  timestamp: string | null;
  rawRow: Record<string, unknown>;
  aqi: number | null;
  pm25: number | null;
  pm10: number | null;
  co: number | null;
  no2: number | null;
  so2: number | null;
  ozone: number | null;
  visibilityMeters: number | null;
  temperature: number | null;
  humidity: number | null;
  windSpeed: number | null;
  pressure: number | null;
}

export interface DatasetReport {
  slotIndex: number;
  id: string;
  filename: string;
  sheetNames: string[];
  activeSheet: string;
  rowCount: number;
  columnCount: number;
  duplicateCount: number;
  validTimestampCount: number;
  invalidTimestampCount: number;
  missingTotalCells: number;
  totalCells: number;
  processedAt: string;
  status: 'Processed & Linked' | 'Needs Review';
  columns: ColumnProfile[];
  previewRows: Record<string, unknown>[];
  cleanedRows: CleanedEnvRow[];
  mappedMetrics: CanonicalMetricKey[];
}

export interface RouteOption {
  id: string;
  label: string;
  distanceKm: number;
  durationMin: number;
  coordinates: [number, number][];
}

export interface RouteResponse {
  routes: RouteOption[];
  profile: string;
  source: string;
  fetchedAt: string;
}

export interface CommuteFactor {
  label: string;
  valueText: string;
  impact: 'low' | 'moderate' | 'high' | 'missing';
  points: number;
  note: string;
}

export interface CommuteAssessment {
  riskScore: number | null;
  category:
    | 'Conditions currently favourable'
    | 'Use caution and check updated conditions'
    | 'Consider delaying departure'
    | 'Insufficient data for a reliable recommendation';
  tone: 'good' | 'caution' | 'delay' | 'insufficient';
  confidence: 'High' | 'Moderate' | 'Low';
  dataFreshness: string;
  message: string;
  factors: CommuteFactor[];
  coverageCount: number;
  totalFactors: number;
}

export interface DepartureWindow {
  time: string;
  label: string;
  hourOfDay: number;
  score: number | null;
  visibilityMeters: number | null;
  usAqi: number | null;
  pm25: number | null;
  temperature: number | null;
  humidity: number | null;
  windSpeed: number | null;
  verdict: string;
  reason: string;
  isRecommended: boolean;
}

export interface MLModelResult {
  name: 'Random Forest (Bagged Trees)' | 'XGBoost-Style Gradient Boosting';
  trainingSource: string;
  trainSamples: number;
  testSamples: number;
  mae: number;
  rmse: number;
  r2: number;
  nextHourPrediction: number | null;
  latestActual: number | null;
  series: {
    label: string;
    actual: number;
    predicted: number;
  }[];
  featureNote: string;
}

export interface WorkspaceDiscovery {
  savedModelFiles: string[];
  hasSavedModels: boolean;
  discoveredDatasetFiles: string[];
  checkedAt: string;
}
