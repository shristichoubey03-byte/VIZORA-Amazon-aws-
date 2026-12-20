import type {
  CommuteAssessment,
  CommuteFactor,
  DepartureWindow,
  EnvironmentData,
  HourlyPoint,
} from './types';

function scoreVisibility(meters: number | null): { points: number; impact: CommuteFactor['impact']; note: string } {
  if (meters === null) return { points: 0, impact: 'missing', note: 'Visibility data unavailable.' };
  if (meters < 200) return { points: 34, impact: 'high', note: 'Dense fog severely restricts sight distance.' };
  if (meters < 500) return { points: 26, impact: 'high', note: 'Heavy fog may slow traffic significantly.' };
  if (meters < 1000) return { points: 18, impact: 'moderate', note: 'Moderate fog reported for this window.' };
  if (meters < 3000) return { points: 9, impact: 'moderate', note: 'Light mist or haze present.' };
  return { points: 2, impact: 'low', note: 'Open visibility conditions.' };
}

function scoreAqi(aqi: number | null): { points: number; impact: CommuteFactor['impact']; note: string } {
  if (aqi === null) return { points: 0, impact: 'missing', note: 'AQI data unavailable.' };
  if (aqi > 200) return { points: 24, impact: 'high', note: 'Very poor air quality; limit prolonged outdoor exposure.' };
  if (aqi > 150) return { points: 18, impact: 'high', note: 'Unhealthy air quality level.' };
  if (aqi > 100) return { points: 11, impact: 'moderate', note: 'Sensitive groups may feel discomfort.' };
  if (aqi > 50) return { points: 5, impact: 'low', note: 'Moderate air quality.' };
  return { points: 1, impact: 'low', note: 'Clean ambient air quality.' };
}

function scorePm25(pm25: number | null): { points: number; impact: CommuteFactor['impact']; note: string } {
  if (pm25 === null) return { points: 0, impact: 'missing', note: 'PM2.5 data unavailable.' };
  if (pm25 > 120) return { points: 16, impact: 'high', note: 'Elevated fine particulate matter.' };
  if (pm25 > 55) return { points: 11, impact: 'moderate', note: 'Above ideal winter commute levels.' };
  if (pm25 > 35) return { points: 6, impact: 'moderate', note: 'Mildly elevated particulates.' };
  return { points: 1, impact: 'low', note: 'Low fine particulate load.' };
}

function scoreTempHumidity(temp: number | null, humidity: number | null): {
  points: number;
  impact: CommuteFactor['impact'];
  note: string;
} {
  if (temp === null && humidity === null) {
    return { points: 0, impact: 'missing', note: 'Temperature & humidity unavailable.' };
  }
  let pts = 0;
  const notes: string[] = [];
  if (temp !== null && temp <= 4) {
    pts += 9;
    notes.push('Cold ambient temperature');
  } else if (temp !== null && temp <= 10) {
    pts += 4;
    notes.push('Cool winter conditions');
  }
  if (humidity !== null && humidity >= 88) {
    pts += 8;
    notes.push('High humidity supports fog persistence');
  } else if (humidity !== null && humidity >= 75) {
    pts += 4;
    notes.push('Elevated humidity');
  }
  const impact: CommuteFactor['impact'] = pts >= 12 ? 'high' : pts >= 6 ? 'moderate' : 'low';
  return {
    points: Math.min(16, pts),
    impact,
    note: notes.length ? notes.join('; ') + '.' : 'Comfortable temperature and moisture balance.',
  };
}

function scoreWind(wind: number | null): { points: number; impact: CommuteFactor['impact']; note: string } {
  if (wind === null) return { points: 0, impact: 'missing', note: 'Wind speed unavailable.' };
  if (wind < 5) return { points: 6, impact: 'moderate', note: 'Calm winds can trap fog and pollutants.' };
  if (wind > 35) return { points: 10, impact: 'high', note: 'Gusty winds may affect two-wheelers and cycling.' };
  if (wind > 20) return { points: 4, impact: 'low', note: 'Breezy air aids dispersion.' };
  return { points: 1, impact: 'low', note: 'Steady light breeze helps disperse haze.' };
}

export function evaluateCommuteWindow(params: {
  visibilityMeters: number | null;
  usAqi: number | null;
  pm25: number | null;
  temperature: number | null;
  humidity: number | null;
  windSpeed: number | null;
  travelMode: 'driving' | 'cycling' | 'walking';
  durationMin: number | null;
  dataFreshness: string;
}): CommuteAssessment {
  const v = scoreVisibility(params.visibilityMeters);
  const a = scoreAqi(params.usAqi);
  const p = scorePm25(params.pm25);
  const th = scoreTempHumidity(params.temperature, params.humidity);
  const w = scoreWind(params.windSpeed);

  const factors: CommuteFactor[] = [
    {
      label: 'Visibility & Fog',
      valueText:
        params.visibilityMeters !== null
          ? params.visibilityMeters >= 1000
            ? `${(params.visibilityMeters / 1000).toFixed(1)} km`
            : `${Math.round(params.visibilityMeters)} m`
          : 'Data Not Available',
      ...v,
    },
    {
      label: 'Air Quality Index (US)',
      valueText: params.usAqi !== null ? `${Math.round(params.usAqi)} AQI` : 'Data Not Available',
      ...a,
    },
    {
      label: 'PM2.5 Particulates',
      valueText: params.pm25 !== null ? `${params.pm25.toFixed(1)} µg/m³` : 'Data Not Available',
      ...p,
    },
    {
      label: 'Temperature & Humidity',
      valueText:
        params.temperature !== null || params.humidity !== null
          ? `${params.temperature !== null ? `${params.temperature.toFixed(1)}°C` : 'N/A'} / ${
              params.humidity !== null ? `${Math.round(params.humidity)}%` : 'N/A'
            }`
          : 'Data Not Available',
      ...th,
    },
    {
      label: 'Wind Speed',
      valueText: params.windSpeed !== null ? `${params.windSpeed.toFixed(1)} km/h` : 'Data Not Available',
      ...w,
    },
  ];

  const availableFactors = factors.filter((f) => f.impact !== 'missing');
  const coverageCount = availableFactors.length;
  const totalFactors = factors.length;

  if (coverageCount < 2) {
    return {
      riskScore: null,
      category: 'Insufficient data for a reliable recommendation',
      tone: 'insufficient',
      confidence: 'Low',
      dataFreshness: params.dataFreshness,
      message:
        "Hello! I don't have enough live environmental readings right now to summarize your winter commute conditions. Please refresh or check local updates before leaving.",
      factors,
      coverageCount,
      totalFactors,
    };
  }

  let rawScore = v.points + a.points + p.points + th.points + w.points;
  // Exposure adjustment for open-air travel modes (transparent rule)
  if (params.travelMode === 'cycling' && params.usAqi !== null && params.usAqi > 100) {
    rawScore += 7;
  } else if (params.travelMode === 'walking' && params.usAqi !== null && params.usAqi > 120) {
    rawScore += 5;
  }
  if (params.durationMin !== null && params.durationMin > 45 && rawScore >= 30) {
    rawScore += 5;
  }

  // Normalize to 0–100 based on available maximum weights
  const riskScore = Math.max(0, Math.min(100, Math.round(rawScore)));

  let category: CommuteAssessment['category'];
  let tone: CommuteAssessment['tone'];
  let message: string;

  if (riskScore <= 28) {
    category = 'Conditions currently favourable';
    tone = 'good';
    message =
      "Hello! I've checked the available environmental information. Visibility looks open and ambient air levels are currently mild. Always stay attentive to road and traffic updates.";
  } else if (riskScore <= 56) {
    category = 'Use caution and check updated conditions';
    tone = 'caution';
    message =
      "Hello! I've checked the available environmental information. Reduced visibility, chill, or moderate-to-high particulates are present. Consider checking updated conditions before leaving.";
  } else {
    category = 'Consider delaying departure';
    tone = 'delay';
    message =
      "Hello! I've checked the available environmental information. Visibility is notably reduced and air quality is poor for this window. If flexible, consider waiting for a clearer forecast slot and verifying local advisories.";
  }

  const confidence: CommuteAssessment['confidence'] =
    coverageCount === totalFactors ? 'High' : coverageCount >= 3 ? 'Moderate' : 'Low';

  return {
    riskScore,
    category,
    tone,
    confidence,
    dataFreshness: params.dataFreshness,
    message,
    factors,
    coverageCount,
    totalFactors,
  };
}

export function buildBestTimeWindows(env: EnvironmentData | null): DepartureWindow[] {
  if (!env || env.hourly.length === 0) return [];
  const upcoming = env.hourly.filter((h) => h.isForecast).slice(0, 18);
  const candidates: HourlyPoint[] = upcoming.length >= 4 ? upcoming : env.hourly.slice(-12);

  const scored = candidates.map((h) => {
    const assessment = evaluateCommuteWindow({
      visibilityMeters: h.visibilityMeters,
      usAqi: h.usAqi,
      pm25: h.pm25,
      temperature: h.temperature,
      humidity: h.humidity,
      windSpeed: h.windSpeed,
      travelMode: 'driving',
      durationMin: null,
      dataFreshness: h.time,
    });

    const reasons: string[] = [];
    if (h.visibilityMeters !== null) {
      reasons.push(
        h.visibilityMeters >= 4000
          ? 'clearer visibility'
          : h.visibilityMeters >= 1000
          ? 'moderate haze'
          : 'foggy visibility'
      );
    }
    if (h.usAqi !== null) {
      reasons.push(
        h.usAqi <= 80 ? 'lighter AQI' : h.usAqi <= 140 ? 'elevated AQI' : 'heavy pollution'
      );
    }
    if (h.windSpeed !== null && h.windSpeed >= 8 && h.windSpeed <= 25) {
      reasons.push('steady breeze helps dispersion');
    } else if (h.windSpeed !== null && h.windSpeed < 5) {
      reasons.push('calm wind traps mist');
    }

    return {
      time: h.time,
      label: h.label,
      hourOfDay: h.hourOfDay,
      score: assessment.riskScore,
      visibilityMeters: h.visibilityMeters,
      usAqi: h.usAqi,
      pm25: h.pm25,
      temperature: h.temperature,
      humidity: h.humidity,
      windSpeed: h.windSpeed,
      verdict:
        assessment.riskScore === null
          ? 'Insufficient Data'
          : assessment.riskScore <= 28
          ? 'Better Window'
          : assessment.riskScore <= 56
          ? 'Moderate'
          : 'Rougher Window',
      reason: reasons.length ? reasons.join(', ') : 'Limited forecast attributes.',
      isRecommended: false,
    };
  });

  const valid = scored.filter((s) => s.score !== null);
  if (valid.length > 0) {
    const best = valid.reduce((min, cur) => ((cur.score ?? 999) < (min.score ?? 999) ? cur : min));
    const idx = scored.findIndex((s) => s.time === best.time);
    if (idx >= 0) scored[idx].isRecommended = true;
  }

  return scored;
}
