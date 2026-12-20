import { useState, type ReactNode } from 'react';
import {
  LayoutGrid,
  CloudFog,
  Wind,
  Sun,
  Compass,
  Map as MapIcon,
  Clock,
  BarChart3,
  Database,
  Info,
  Menu,
  X,
  Search,
  RefreshCw,
  Home,
} from 'lucide-react';
import { WINTER_CITY_PRESETS, searchCities } from '../lib/api';
import type { CityPreset, NavSection } from '../lib/types';

export const DASHBOARD_NAV_ITEMS: {
  id: NavSection;
  label: string;
  icon: typeof LayoutGrid;
  accent: string;
}[] = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid, accent: '#7C6DF2' },
  { id: 'fogvision', label: 'FogVision', icon: CloudFog, accent: '#2E7DD1' },
  { id: 'airsense', label: 'AirSense AI', icon: Wind, accent: '#0F9D82' },
  { id: 'weather', label: 'Weather Intelligence', icon: Sun, accent: '#D9822B' },
  { id: 'dhundhdost', label: 'DhundhDost', icon: Compass, accent: '#5A4AE3' },
  { id: 'routes', label: 'Route Intelligence', icon: MapIcon, accent: '#0B7A9E' },
  { id: 'besttime', label: 'BestTime Predictor', icon: Clock, accent: '#6C5CE7' },
  { id: 'analytics', label: 'Analytics & ML', icon: BarChart3, accent: '#1D4E89' },
  { id: 'datasets', label: 'Dataset Management', icon: Database, accent: '#0E8F6E' },
  { id: 'about', label: 'About VIZORA', icon: Info, accent: '#4A5D7E' },
];

export function DashboardShell({
  active,
  onNavigate,
  selectedCity,
  onSelectCity,
  onRefresh,
  loading,
  datasetCount,
  children,
}: {
  active: NavSection;
  onNavigate: (section: NavSection) => void;
  selectedCity: CityPreset;
  onSelectCity: (city: CityPreset) => void;
  onRefresh: () => void;
  loading: boolean;
  datasetCount: number;
  children: ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<CityPreset[]>([]);
  const [searching, setSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  const activeItem = DASHBOARD_NAV_ITEMS.find((i) => i.id === active);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (query.trim().length < 2) return;
    setSearching(true);
    try {
      const results = await searchCities(query.trim());
      setSearchResults(results);
      setShowDropdown(true);
    } catch {
      setSearchResults([]);
      setShowDropdown(true);
    } finally {
      setSearching(false);
    }
  }

  function pickCity(city: CityPreset) {
    onSelectCity(city);
    setShowDropdown(false);
    setQuery('');
  }

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r-2 border-[#0F1D36]/12">
      <div className="px-5 h-16 flex items-center justify-between border-b border-[#0F1D36]/10">
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="font-display text-2xl font-extrabold tracking-tight text-[#0F1D36] cursor-pointer"
        >
          VIZORA
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-2 rounded-lg hover:bg-[#EEF5FF] text-[#0F1D36] cursor-pointer"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Dashboard sections">
        {DASHBOARD_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.id);
                setMobileOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-[#EFEBFF] text-[#0F1D36] border-2 border-[#0F1D36] shadow-[2px_2px_0_#0F1D36]'
                  : 'text-[#314466] border-2 border-transparent hover:bg-[#F3F8FF] hover:text-[#0F1D36]'
              }`}
            >
              <Icon
                className="w-4 h-4 shrink-0"
                style={{ color: isActive ? item.accent : '#5B6F92' }}
              />
              <span className="truncate">{item.label}</span>
              {item.id === 'datasets' && datasetCount > 0 ? (
                <span className="ml-auto text-[11px] font-mono tabular-nums text-[#0B6E5B]">
                  {datasetCount}/3
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#0F1D36]/10 space-y-2">
        <button
          type="button"
          onClick={() => {
            onNavigate('landing');
            setMobileOpen(false);
          }}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[#465A7D] hover:bg-[#F3F8FF] hover:text-[#0F1D36] transition-colors cursor-pointer"
        >
          <Home className="w-4 h-4" />
          Back to Landing Page
        </button>
        <p className="px-3 text-[11px] text-[#5B6F92]">NEXORA INNOVATION TEAM</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F3F8FF] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0F1D36]/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 bg-[#F3F8FF]/90 backdrop-blur-md border-b border-[#0F1D36]/10">
          <div className="px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-2 rounded-xl bg-white border border-[#0F1D36]/20 text-[#0F1D36] cursor-pointer"
                aria-label="Open navigation menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <p className="text-[11px] text-[#465A7D] font-medium truncate">
                  VIZORA / {activeItem?.label || 'Dashboard'}
                </p>
                <p className="text-sm font-bold text-[#0F1D36] truncate">
                  {selectedCity.name}
                  {selectedCity.region ? `, ${selectedCity.region}` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {/* City Search */}
              <div className="relative hidden sm:block">
                <form onSubmit={handleSearch} className="flex items-center">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#5B6F92] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => {
                        setQuery(e.target.value);
                        if (!e.target.value) setShowDropdown(false);
                      }}
                      onFocus={() => setShowDropdown(true)}
                      placeholder="Search city..."
                      aria-label="Search city for weather data"
                      className="w-44 md:w-56 pl-8 pr-3 py-2 text-xs rounded-xl bg-white border border-[#0F1D36]/20 focus:outline-none focus:border-[#7C6DF2] text-[#0F1D36]"
                    />
                  </div>
                </form>

                {showDropdown && (
                  <div className="absolute right-0 mt-2 w-72 bg-white border-2 border-[#0F1D36] shadow-[4px_4px_0_#0F1D36] rounded-2xl overflow-hidden z-40">
                    <div className="px-3 py-2 border-b border-[#0F1D36]/10 flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-[#465A7D]">
                        {searching
                          ? 'Searching…'
                          : query.trim().length >= 2 && searchResults.length > 0
                          ? 'Search Results'
                          : 'Quick Cities'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowDropdown(false)}
                        className="text-[11px] text-[#5B6F92] hover:text-[#0F1D36] cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                    <div className="max-h-60 overflow-y-auto divide-y divide-[#0F1D36]/6">
                      {(query.trim().length >= 2 && searchResults.length > 0
                        ? searchResults
                        : WINTER_CITY_PRESETS
                      ).map((c) => (
                        <button
                          key={`${c.name}-${c.latitude}`}
                          type="button"
                          onClick={() => pickCity(c)}
                          className="w-full px-3.5 py-2.5 text-left hover:bg-[#F3F8FF] transition-colors cursor-pointer"
                        >
                          <p className="text-xs font-bold text-[#0F1D36]">{c.name}</p>
                          <p className="text-[11px] text-[#465A7D]">
                            {c.region ? `${c.region}, ` : ''}
                            {c.country}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={onRefresh}
                disabled={loading}
                className="sticker-btn bg-white text-[#0F1D36] text-xs font-semibold px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span className="hidden xs:inline">Refresh</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
