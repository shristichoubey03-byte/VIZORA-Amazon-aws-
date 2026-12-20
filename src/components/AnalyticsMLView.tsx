import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { FlaskConical, AlertTriangle } from 'lucide-react';
import { runExperimentalPM25Models } from '../lib/mlEngine';
import type { DatasetReport, EnvironmentData, WorkspaceDiscovery } from '../lib/types';
import { DataMeta } from './DataMeta';

export function AnalyticsMLView({
  env,
  datasets,
  discovery,
}: {
  env: EnvironmentData | null;
  datasets: DatasetReport[];
  discovery: WorkspaceDiscovery | null;
}) {
  const [selectedModelIdx, setSelectedModelIdx] = useState(0);

  const models = useMemo(
    () => runExperimentalPM25Models(env, datasets),
    [env, datasets]
  );

  const activeModel = models[selectedModelIdx] || models[0] || null;

  // Build uploaded dataset chart if any uploaded dataset has PM2.5 or Temperature
  const firstUsableDataset = datasets.find(
    (d) => d.cleanedRows.filter((r) => r.pm25 !== null || r.aqi !== null || r.temperature !== null).length >= 3
  );
  const excelChartData = useMemo(() => {
    if (!firstUsableDataset) return [];
    return firstUsableDataset.cleanedRows.slice(0, 60).map((r, i) => ({
      label: r.timestamp ? r.timestamp.slice(5, 16).replace('T', ' ') : `#${i + 1}`,
      pm25: r.pm25,
      pm10: r.pm10,
      aqi: r.aqi,
      temperature: r.temperature,
    }));
  }, [firstUsableDataset]);

  return (
    <div className="space-y-6">
      <section className="sticker-card rounded-[2rem] bg-gradient-to-br from-[#E5F1FF] via-[#F3F8FF] to-[#EFEBFF] p-6 sm:p-7">
        <p className="text-xs font-bold text-[#1D4E89]">
          Analytics &amp; Experimental ML Lab · Target: Next-Hour PM2.5
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#0F1D36] mt-1 tracking-tight">
          Random Forest &amp; XGBoost Evaluation
        </h1>
        <p className="text-sm text-[#314466] mt-2 max-w-3xl leading-relaxed">
          Compares next-hour PM2.5 prediction performance using chronological train/test splits.
          Experimental predictions are strictly labeled and are never used as the sole basis for
          commute recommendations.
        </p>
      </section>

      {/* Honest Saved Model Artifact Status */}
      <div className="rounded-2xl border-2 border-[#8A5A00] bg-[#FFF5DA] p-4 flex items-start gap-3 text-xs sm:text-sm text-[#5B3B00]">
        <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
        <div>
          {discovery?.hasSavedModels ? (
            <>
              <strong>Saved model artifacts detected:</strong>{' '}
              {discovery.savedModelFiles.join(', ')}.
            </>
          ) : (
            <>
              <strong>No saved .pkl / .joblib model files were attached in this workspace.</strong>{' '}
              Below are live <strong>experimental</strong> browser-side Random Forest (Bagged Trees)
              and XGBoost-style Gradient Boosting benchmarks trained right now on actual{' '}
              {activeModel?.trainingSource || 'environmental'} records — zero hardcoded metrics.
            </>
          )}
        </div>
      </div>

      {/* Model Comparison Cards */}
      {models.length > 0 ? (
        <>
          <section className="grid md:grid-cols-2 gap-5">
            {models.map((m, idx) => {
              const isSelected = idx === selectedModelIdx;
              return (
                <button
                  key={m.name}
                  type="button"
                  onClick={() => setSelectedModelIdx(idx)}
                  className={`text-left rounded-3xl p-6 border-2 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-white border-[#0F1D36] shadow-[5px_5px_0_#0F1D36]'
                      : 'bg-white/85 border-[#0F1D36]/20 hover:border-[#0F1D36]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-bold text-[#5A4AE3]">
                        Experimental ML Prediction
                      </p>
                      <h2 className="font-display text-xl font-bold text-[#0F1D36] mt-0.5">
                        {m.name}
                      </h2>
                    </div>
                    <FlaskConical className="w-5 h-5 text-[#5A4AE3] shrink-0" />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-5 pt-4 border-t border-[#0F1D36]/10 font-mono tabular-nums">
                    <div>
                      <p className="text-[10px] text-[#5B6F92]">Predicted</p>
                      <p className="text-lg font-bold text-[#5A4AE3]">
                        {m.nextHourPrediction !== null ? m.nextHourPrediction : 'N/A'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-[#5B6F92]">Latest Actual</p>
                      <p className="text-lg font-bold text-[#0F1D36]">
                        {m.latestActual !== null ? m.latestActual : 'N/A'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-[#5B6F92]">MAE</p>
                      <p className="text-lg font-bold text-[#0F1D36]">{m.mae}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-[#5B6F92]">RMSE</p>
                      <p className="text-lg font-bold text-[#0F1D36]">{m.rmse}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-[#5B6F92]">R²</p>
                      <p className="text-lg font-bold text-[#0F1D36]">{m.r2}</p>
                    </div>
                  </div>

                  <p className="text-[11px] text-[#465A7D] mt-3 leading-relaxed">
                    {m.featureNote} Train: {m.trainSamples} rows · Test: {m.testSamples} rows.
                  </p>
                </button>
              );
            })}
          </section>

          {activeModel && (
            <section className="sticker-card-soft rounded-3xl p-6 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#0F1D36]">
                    Actual vs Predicted PM2.5 — {activeModel.name}
                  </h2>
                  <DataMeta
                    source={activeModel.trainingSource}
                    unit="µg/m³"
                    status="experimental_ml"
                    className="mt-1"
                  />
                </div>
              </div>

              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={activeModel.series}
                    margin={{ top: 8, right: 16, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(15,29,54,0.08)" />
                    <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#465A7D' }} minTickGap={16} />
                    <YAxis tick={{ fontSize: 11, fill: '#465A7D' }} unit=" µg" width={54} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '14px',
                        border: '2px solid #0F1D36',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Line
                      type="monotone"
                      dataKey="actual"
                      name="Actual PM2.5 (µg/m³)"
                      stroke="#0F1D36"
                      strokeWidth={2.5}
                      dot={{ r: 3 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="predicted"
                      name="Experimental Predicted PM2.5"
                      stroke="#7C6DF2"
                      strokeWidth={2.5}
                      strokeDasharray="6 4"
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}
        </>
      ) : (
        <div className="sticker-card-soft rounded-3xl p-8 bg-white text-center text-sm text-[#465A7D]">
          Not enough hourly PM2.5 records yet to evaluate the experimental models. Wait for live
          Open-Meteo data or upload an Excel dataset containing a PM2.5 column.
        </div>
      )}

      {/* Uploaded Excel Dataset Series Chart */}
      {firstUsableDataset && excelChartData.length > 0 && (
        <section className="sticker-card-soft rounded-3xl p-6 bg-white">
          <h2 className="font-display text-2xl font-bold text-[#0F1D36] mb-1">
            Historical Series from {firstUsableDataset.filename}
          </h2>
          <DataMeta
            source={`Uploaded Excel: ${firstUsableDataset.filename}`}
            timestamp={firstUsableDataset.processedAt}
            status="historical"
            className="mb-5"
          />
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={excelChartData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(15,29,54,0.08)" />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#465A7D' }} minTickGap={20} />
                <YAxis tick={{ fontSize: 11, fill: '#465A7D' }} width={48} />
                <Tooltip contentStyle={{ borderRadius: '14px', border: '2px solid #0F1D36', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line type="monotone" dataKey="pm25" name="PM2.5" stroke="#0F9D82" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="pm10" name="PM10" stroke="#7C6DF2" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="aqi" name="AQI" stroke="#2E7DD1" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="temperature" name="Temp" stroke="#D9822B" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}
    </div>
  );
}
