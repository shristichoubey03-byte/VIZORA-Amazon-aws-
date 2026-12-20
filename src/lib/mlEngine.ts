import type { DatasetReport, EnvironmentData, MLModelResult } from './types';

interface TrainingSample {
  label: string;
  features: number[];
  target: number;
}

interface DecisionStump {
  featureIndex: number;
  threshold: number;
  leftValue: number;
  rightValue: number;
}

function buildRegressionDataset(
  env: EnvironmentData | null,
  datasets: DatasetReport[]
): { samples: TrainingSample[]; sourceName: string; latestFeatures: number[] | null; latestActual: number | null } {
  // Prefer uploaded Excel dataset if one contains enough PM2.5 records
  for (const ds of datasets) {
    const valid = ds.cleanedRows.filter((r) => r.pm25 !== null && Number.isFinite(r.pm25));
    if (valid.length >= 24) {
      const samples: TrainingSample[] = [];
      for (let i = 2; i < valid.length; i++) {
        const cur = valid[i];
        const prev1 = valid[i - 1];
        const prev2 = valid[i - 2];
        const hour = prev1.timestamp ? new Date(prev1.timestamp).getHours() : i % 24;
        samples.push({
          label: cur.timestamp ? cur.timestamp.slice(5, 16).replace('T', ' ') : `Row ${i + 1}`,
          features: [
            prev1.pm25!,
            prev2.pm25!,
            prev1.pm10 ?? prev1.pm25! * 1.4,
            prev1.humidity ?? 60,
            prev1.windSpeed ?? 8,
            prev1.temperature ?? 12,
            hour,
          ],
          target: cur.pm25!,
        });
      }
      const last = valid[valid.length - 1];
      const before = valid[valid.length - 2];
      return {
        samples,
        sourceName: `Uploaded Excel: ${ds.filename}`,
        latestFeatures: [
          last.pm25!,
          before.pm25!,
          last.pm10 ?? last.pm25! * 1.4,
          last.humidity ?? 60,
          last.windSpeed ?? 8,
          last.temperature ?? 12,
          last.timestamp ? new Date(last.timestamp).getHours() : 12,
        ],
        latestActual: last.pm25!,
      };
    }
  }

  // Fallback to real historical + current Open-Meteo hourly air-quality records
  if (env && env.hourly.length >= 20) {
    const observed = env.hourly.filter((h) => !h.isForecast && h.pm25 !== null);
    const pool = observed.length >= 16 ? observed : env.hourly.filter((h) => h.pm25 !== null);
    if (pool.length >= 16) {
      const samples: TrainingSample[] = [];
      for (let i = 2; i < pool.length; i++) {
        const cur = pool[i];
        const prev1 = pool[i - 1];
        const prev2 = pool[i - 2];
        samples.push({
          label: cur.label,
          features: [
            prev1.pm25!,
            prev2.pm25!,
            prev1.pm10 ?? prev1.pm25! * 1.4,
            prev1.humidity ?? 60,
            prev1.windSpeed ?? 8,
            prev1.temperature ?? 12,
            prev1.hourOfDay,
          ],
          target: cur.pm25!,
        });
      }
      const last = pool[pool.length - 1];
      const before = pool[pool.length - 2];
      return {
        samples,
        sourceName: `Open-Meteo Hourly Observations (${env.location.label})`,
        latestFeatures: [
          last.pm25!,
          before.pm25!,
          last.pm10 ?? last.pm25! * 1.4,
          last.humidity ?? 60,
          last.windSpeed ?? 8,
          last.temperature ?? 12,
          last.hourOfDay,
        ],
        latestActual: last.pm25!,
      };
    }
  }

  return { samples: [], sourceName: 'No usable PM2.5 series', latestFeatures: null, latestActual: null };
}

function mean(arr: number[]): number {
  if (arr.length === 0) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function fitStump(X: number[][], y: number[], featureSubset: number[]): DecisionStump {
  let bestLoss = Infinity;
  let bestStump: DecisionStump = {
    featureIndex: featureSubset[0] ?? 0,
    threshold: 0,
    leftValue: mean(y),
    rightValue: mean(y),
  };

  for (const fi of featureSubset) {
    const vals = X.map((row) => row[fi]).sort((a, b) => a - b);
    const step = Math.max(1, Math.floor(vals.length / 10));
    for (let k = step; k < vals.length - step; k += step) {
      const threshold = vals[k];
      const leftY: number[] = [];
      const rightY: number[] = [];
      for (let i = 0; i < X.length; i++) {
        if (X[i][fi] <= threshold) leftY.push(y[i]);
        else rightY.push(y[i]);
      }
      if (leftY.length === 0 || rightY.length === 0) continue;
      const lv = mean(leftY);
      const rv = mean(rightY);
      let loss = 0;
      for (let i = 0; i < leftY.length; i++) loss += (leftY[i] - lv) ** 2;
      for (let i = 0; i < rightY.length; i++) loss += (rightY[i] - rv) ** 2;
      if (loss < bestLoss) {
        bestLoss = loss;
        bestStump = { featureIndex: fi, threshold, leftValue: lv, rightValue: rv };
      }
    }
  }
  return bestStump;
}

function evalStump(stump: DecisionStump, x: number[]): number {
  return x[stump.featureIndex] <= stump.threshold ? stump.leftValue : stump.rightValue;
}

function computeMetrics(actual: number[], predicted: number[]) {
  const n = actual.length;
  if (n === 0) return { mae: 0, rmse: 0, r2: 0 };
  let absErr = 0;
  let sqErr = 0;
  const avg = mean(actual);
  let ssTot = 0;
  for (let i = 0; i < n; i++) {
    const err = actual[i] - predicted[i];
    absErr += Math.abs(err);
    sqErr += err * err;
    ssTot += (actual[i] - avg) ** 2;
  }
  const mae = absErr / n;
  const rmse = Math.sqrt(sqErr / n);
  const r2 = ssTot > 0 ? 1 - sqErr / ssTot : 0;
  return { mae, rmse, r2 };
}

// Deterministic seeded PRNG for reproducible experimental benchmarks
function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function runExperimentalPM25Models(
  env: EnvironmentData | null,
  datasets: DatasetReport[]
): MLModelResult[] {
  const { samples, sourceName, latestFeatures, latestActual } = buildRegressionDataset(env, datasets);
  if (samples.length < 14) return [];

  const splitIdx = Math.max(8, Math.floor(samples.length * 0.72));
  const train = samples.slice(0, splitIdx);
  const test = samples.slice(splitIdx);
  const trainX = train.map((s) => s.features);
  const trainY = train.map((s) => s.target);
  const testX = test.map((s) => s.features);
  const testY = test.map((s) => s.target);

  const rand = mulberry32(42);
  const allFeatures = [0, 1, 2, 3, 4, 5, 6];

  // 1. Bagged Decision Tree Ensemble (Random Forest-style)
  const rfTrees: { s1: DecisionStump; s2: DecisionStump }[] = [];
  const numTrees = 24;
  for (let t = 0; t < numTrees; t++) {
    const bootX: number[][] = [];
    const bootY: number[] = [];
    for (let i = 0; i < train.length; i++) {
      const idx = Math.floor(rand() * train.length);
      bootX.push(trainX[idx]);
      bootY.push(trainY[idx]);
    }
    const subset = allFeatures.filter(() => rand() > 0.35);
    if (subset.length === 0) subset.push(0, 1);
    const s1 = fitStump(bootX, bootY, subset);
    const residuals = bootY.map((val, i) => val - evalStump(s1, bootX[i]));
    const s2 = fitStump(bootX, residuals, [0, 1, 2, 3, 4]);
    rfTrees.push({ s1, s2 });
  }

  const predictRF = (x: number[]) =>
    mean(rfTrees.map((tr) => evalStump(tr.s1, x) + 0.65 * evalStump(tr.s2, x)));

  const rfPreds = testX.map(predictRF);
  const rfMetrics = computeMetrics(testY, rfPreds);

  // 2. Gradient Boosted Tree Regressor (XGBoost-style sequential shrinkage)
  const baseMean = mean(trainY);
  const learningRate = 0.16;
  const boostingRounds = 32;
  const boostedStumps: DecisionStump[] = [];
  const currentPred = trainY.map(() => baseMean);
  for (let r = 0; r < boostingRounds; r++) {
    const residuals = trainY.map((val, i) => val - currentPred[i]);
    const stump = fitStump(trainX, residuals, allFeatures);
    boostedStumps.push(stump);
    for (let i = 0; i < trainX.length; i++) {
      currentPred[i] += learningRate * evalStump(stump, trainX[i]);
    }
  }

  const predictBoost = (x: number[]) => {
    let val = baseMean;
    for (const s of boostedStumps) {
      val += learningRate * evalStump(s, x);
    }
    return Math.max(0, val);
  };

  const boostPreds = testX.map(predictBoost);
  const boostMetrics = computeMetrics(testY, boostPreds);

  return [
    {
      name: 'Random Forest (Bagged Trees)',
      trainingSource: sourceName,
      trainSamples: train.length,
      testSamples: test.length,
      mae: Number(rfMetrics.mae.toFixed(2)),
      rmse: Number(rfMetrics.rmse.toFixed(2)),
      r2: Number(rfMetrics.r2.toFixed(3)),
      nextHourPrediction: latestFeatures ? Number(Math.max(0, predictRF(latestFeatures)).toFixed(1)) : null,
      latestActual: latestActual !== null ? Number(latestActual.toFixed(1)) : null,
      series: test.map((s, i) => ({
        label: s.label,
        actual: Number(s.target.toFixed(1)),
        predicted: Number(Math.max(0, rfPreds[i]).toFixed(1)),
      })),
      featureNote:
        'Experimental browser-side bagged tree benchmark trained chronologically on lags (t-1, t-2), PM10, humidity, wind, temp & hour.',
    },
    {
      name: 'XGBoost-Style Gradient Boosting',
      trainingSource: sourceName,
      trainSamples: train.length,
      testSamples: test.length,
      mae: Number(boostMetrics.mae.toFixed(2)),
      rmse: Number(boostMetrics.rmse.toFixed(2)),
      r2: Number(boostMetrics.r2.toFixed(3)),
      nextHourPrediction: latestFeatures ? Number(predictBoost(latestFeatures).toFixed(1)) : null,
      latestActual: latestActual !== null ? Number(latestActual.toFixed(1)) : null,
      series: test.map((s, i) => ({
        label: s.label,
        actual: Number(s.target.toFixed(1)),
        predicted: Number(Math.max(0, boostPreds[i]).toFixed(1)),
      })),
      featureNote:
        'Experimental sequential shrinkage booster (no .pkl/.joblib artifact was attached in workspace). Pair with official forecasts.',
    },
  ];
}
