import type { DataStatus } from '../lib/types';

const STATUS_LABEL: Record<DataStatus, string> = {
  live: 'Live API',
  forecast: 'Forecast',
  historical: 'Historical Dataset',
  experimental_ml: 'Experimental ML',
  unavailable: 'Data Not Available',
};

export function DataMeta({
  source,
  timestamp,
  unit,
  status,
  className = '',
}: {
  source: string;
  timestamp?: string | null;
  unit?: string;
  status: DataStatus;
  className?: string;
}) {
  const shortTime = timestamp
    ? timestamp.replace('T', ' ').slice(0, 16)
    : 'Timestamp unavailable';

  return (
    <div
      className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] leading-snug text-[#465A7D] font-mono tabular-nums ${className}`}
    >
      <span>{STATUS_LABEL[status]}</span>
      <span aria-hidden="true">·</span>
      <span className="truncate max-w-[200px]" title={source}>
        {source}
      </span>
      {unit ? (
        <>
          <span aria-hidden="true">·</span>
          <span>{unit}</span>
        </>
      ) : null}
      <span aria-hidden="true">·</span>
      <span>{shortTime}</span>
    </div>
  );
}

export function StatusText({
  label,
  color = '#0F1D36',
}: {
  label: string;
  color?: string;
}) {
  return (
    <span className="text-xs font-semibold tracking-tight" style={{ color }}>
      {label}
    </span>
  );
}
