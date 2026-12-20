import { useCallback, useEffect, useState } from 'react';
import {
  WINTER_CITY_PRESETS,
  fetchEnvironment,
  fetchWorkspaceDiscovery,
} from './lib/api';
import type {
  CityPreset,
  DatasetReport,
  EnvironmentData,
  NavSection,
  WorkspaceDiscovery,
} from './lib/types';
import { LandingPage } from './components/LandingPage';
import { DashboardShell } from './components/DashboardShell';
import { OverviewView } from './components/OverviewView';
import { FogVisionView } from './components/FogVisionView';
import { AirSenseView } from './components/AirSenseView';
import { WeatherView } from './components/WeatherView';
import { DhundhDostView } from './components/DhundhDostView';
import { RouteIntelligenceView } from './components/RouteIntelligenceView';
import { BestTimeView } from './components/BestTimeView';
import { AnalyticsMLView } from './components/AnalyticsMLView';
import { DatasetsView } from './components/DatasetsView';
import { AboutView } from './components/AboutView';

export default function App() {
  const [section, setSection] = useState<NavSection>('landing');
  const [selectedCity, setSelectedCity] = useState<CityPreset>(WINTER_CITY_PRESETS[0]);
  const [env, setEnv] = useState<EnvironmentData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [datasets, setDatasets] = useState<(DatasetReport | null)[]>([null, null, null]);
  const [discovery, setDiscovery] = useState<WorkspaceDiscovery | null>(null);

  const loadEnvironment = useCallback(async (city: CityPreset) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchEnvironment(
        city.latitude,
        city.longitude,
        `${city.name}${city.region ? `, ${city.region}` : ''}`
      );
      setEnv(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach live weather APIs.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEnvironment(selectedCity);
  }, [selectedCity, loadEnvironment]);

  useEffect(() => {
    fetchWorkspaceDiscovery()
      .then((res) => setDiscovery(res))
      .catch(() => setDiscovery(null));
  }, []);

  const loadedDatasets = datasets.filter((d): d is DatasetReport => d !== null);

  const handleSetDataset = (slotIndex: number, report: DatasetReport) => {
    setDatasets((prev) => {
      const next = [...prev];
      next[slotIndex] = report;
      return next;
    });
  };

  const handleRemoveDataset = (slotIndex: number) => {
    setDatasets((prev) => {
      const next = [...prev];
      next[slotIndex] = null;
      return next;
    });
  };

  if (section === 'landing') {
    return (
      <LandingPage
        env={env}
        loading={loading}
        onNavigate={(next) => {
          setSection(next);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    );
  }

  return (
    <DashboardShell
      active={section}
      onNavigate={(next) => {
        setSection(next);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
      selectedCity={selectedCity}
      onSelectCity={(city) => setSelectedCity(city)}
      onRefresh={() => void loadEnvironment(selectedCity)}
      loading={loading}
      datasetCount={loadedDatasets.length}
    >
      {section === 'overview' && (
        <OverviewView
          env={env}
          loading={loading}
          error={error}
          selectedCity={selectedCity}
          onSelectCity={(city) => setSelectedCity(city)}
          datasets={loadedDatasets}
          onNavigate={setSection}
        />
      )}
      {section === 'fogvision' && <FogVisionView env={env} loading={loading} />}
      {section === 'airsense' && <AirSenseView env={env} datasets={loadedDatasets} />}
      {section === 'weather' && <WeatherView env={env} />}
      {section === 'dhundhdost' && <DhundhDostView env={env} onNavigate={setSection} />}
      {section === 'routes' && <RouteIntelligenceView env={env} />}
      {section === 'besttime' && <BestTimeView env={env} />}
      {section === 'analytics' && (
        <AnalyticsMLView env={env} datasets={loadedDatasets} discovery={discovery} />
      )}
      {section === 'datasets' && (
        <DatasetsView
          datasets={datasets}
          onSetDataset={handleSetDataset}
          onRemoveDataset={handleRemoveDataset}
          discovery={discovery}
        />
      )}
      {section === 'about' && <AboutView onNavigate={setSection} />}
    </DashboardShell>
  );
}
