import { useState } from 'react';
import { Upload, FileSpreadsheet, Trash2, CheckCircle2, AlertTriangle } from 'lucide-react';
import { parseExcelDataset } from '../lib/excelParser';
import type { DatasetReport, WorkspaceDiscovery } from '../lib/types';

export function DatasetsView({
  datasets,
  onSetDataset,
  onRemoveDataset,
  discovery,
}: {
  datasets: (DatasetReport | null)[];
  onSetDataset: (slotIndex: number, report: DatasetReport) => void;
  onRemoveDataset: (slotIndex: number) => void;
  discovery: WorkspaceDiscovery | null;
}) {
  const [selectedSlot, setSelectedSlot] = useState<number>(0);
  const [parsingSlot, setParsingSlot] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadedCount = datasets.filter(Boolean).length;
  const activeReport = datasets[selectedSlot] || datasets.find(Boolean) || null;

  async function handleFileChange(slotIndex: number, file: File | null) {
    if (!file) return;
    setErrorMsg(null);
    setParsingSlot(slotIndex);
    try {
      const report = await parseExcelDataset(file, slotIndex);
      onSetDataset(slotIndex, report);
      setSelectedSlot(slotIndex);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `Could not parse ${file.name}: ${err.message}`
          : `Could not parse ${file.name}. Ensure it is a valid .xlsx, .xls, or .csv file.`
      );
    } finally {
      setParsingSlot(null);
    }
  }

  return (
    <div className="space-y-6">
      <section className="sticker-card rounded-[2rem] bg-gradient-to-br from-[#E3FBF4] via-[#F4F8FF] to-[#EFEBFF] p-6 sm:p-7">
        <p className="text-xs font-bold text-[#0B6E5B]">Dataset Management · SheetJS + Pandas Ready</p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#0F1D36] mt-1 tracking-tight">
          Three Excel Dataset Slots
        </h1>
        <p className="text-sm text-[#314466] mt-2 max-w-3xl leading-relaxed">
          Attach up to three real Excel (.xlsx, .xls) or CSV datasets here. VIZORA inspects columns,
          data types, missing values, duplicates, and timestamps without modifying your original
          file, and links recognized environmental fields straight to Analytics &amp; ML.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-[#314466]">
          <span>Loaded slots: {loadedCount}/3</span>
          <span aria-hidden="true">·</span>
          <span>
            Pre-attached workspace files:{' '}
            {discovery ? discovery.discoveredDatasetFiles.length : 'Checking…'}
          </span>
        </div>
      </section>

      {discovery && discovery.discoveredDatasetFiles.length === 0 && loadedCount === 0 && (
        <div className="rounded-2xl border-2 border-[#8A5A00] bg-[#FFF5DA] p-4 flex items-start gap-3 text-sm text-[#5B3B00]">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <strong>No Excel files were bundled in the starter workspace.</strong> Rather than
            substituting fake spreadsheets, VIZORA leaves all three slots honestly empty until you
            drop your real Excel files below.
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-2xl border-2 border-[#A61B38] bg-[#FFE6EC] p-4 text-sm text-[#6E1226]">
          {errorMsg}
        </div>
      )}

      {/* 3 Dataset Upload / Status Slots */}
      <section className="grid md:grid-cols-3 gap-5">
        {[0, 1, 2].map((slotIdx) => {
          const report = datasets[slotIdx];
          const isSelected = activeReport?.slotIndex === slotIdx;
          const isParsing = parsingSlot === slotIdx;

          return (
            <div
              key={slotIdx}
              className={`rounded-3xl p-5 flex flex-col justify-between gap-4 border-2 transition-all ${
                report
                  ? isSelected
                    ? 'bg-white border-[#0F1D36] shadow-[5px_5px_0_#0F1D36]'
                    : 'bg-white border-[#0F1D36]/25 hover:border-[#0F1D36]'
                  : 'bg-[#F8FBFF] border-dashed border-[#0F1D36]/25'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#465A7D]">Dataset Slot {slotIdx + 1}</span>
                  {report ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0B6E5B]">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {report.status}
                    </span>
                  ) : (
                    <span className="text-[11px] font-mono text-[#5B6F92]">Data Not Available</span>
                  )}
                </div>

                {report ? (
                  <div className="mt-3 space-y-2">
                    <div className="flex items-start gap-2.5">
                      <FileSpreadsheet className="w-5 h-5 text-[#0F9D82] shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#0F1D36] truncate" title={report.filename}>
                          {report.filename}
                        </p>
                        <p className="text-[11px] font-mono tabular-nums text-[#465A7D]">
                          {report.rowCount.toLocaleString()} rows · {report.columnCount} cols
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 text-[11px] font-mono tabular-nums text-[#314466]">
                      <div className="bg-[#F3F8FF] rounded-xl p-2">
                        <p className="text-[#5B6F92]">Missing Cells</p>
                        <p className="font-bold text-[#0F1D36]">
                          {report.missingTotalCells.toLocaleString()}
                        </p>
                      </div>
                      <div className="bg-[#F3F8FF] rounded-xl p-2">
                        <p className="text-[#5B6F92]">Duplicates</p>
                        <p className="font-bold text-[#0F1D36]">
                          {report.duplicateCount.toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 py-6 text-center">
                    <FileSpreadsheet className="w-8 h-8 text-[#5B6F92]/60 mx-auto" />
                    <p className="text-xs font-medium text-[#465A7D] mt-2">
                      Upload .xlsx, .xls, or .csv file
                    </p>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                {report && (
                  <button
                    type="button"
                    onClick={() => setSelectedSlot(slotIdx)}
                    className="flex-1 py-2 px-3 rounded-xl text-xs font-bold bg-[#EFEBFF] text-[#0F1D36] border border-[#0F1D36]/20 hover:border-[#0F1D36] cursor-pointer"
                  >
                    Inspect
                  </button>
                )}

                <label className="flex-1 sticker-btn py-2 px-3 rounded-xl text-xs font-bold bg-white text-[#0F1D36] inline-flex items-center justify-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  {isParsing ? 'Parsing…' : report ? 'Replace' : 'Upload File'}
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0] || null;
                      e.target.value = '';
                      void handleFileChange(slotIdx, f);
                    }}
                  />
                </label>

                {report && (
                  <button
                    type="button"
                    onClick={() => onRemoveDataset(slotIdx)}
                    aria-label={`Remove dataset ${report.filename}`}
                    className="p-2 rounded-xl border border-[#0F1D36]/15 text-[#A61B38] hover:bg-[#FFE6EC] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </section>

      {/* Detailed Report for Selected Dataset */}
      {activeReport && (
        <section className="space-y-5">
          <div className="sticker-card-soft rounded-3xl p-6 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#0F1D36]">
                  {activeReport.filename}
                </h2>
                <p className="text-xs font-mono tabular-nums text-[#465A7D] mt-0.5">
                  Sheet: {activeReport.activeSheet} · Valid timestamps:{' '}
                  {activeReport.validTimestampCount} · Invalid timestamps:{' '}
                  {activeReport.invalidTimestampCount} · Mapped metrics:{' '}
                  {activeReport.mappedMetrics.length > 0
                    ? activeReport.mappedMetrics.join(', ')
                    : 'None auto-matched'}
                </p>
              </div>
            </div>

            <h3 className="font-display text-base font-bold text-[#0F1D36] mb-3">
              Column Schema &amp; Missing-Value Summary
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[640px]">
                <thead>
                  <tr className="border-b border-[#0F1D36]/12 text-[11px] font-bold text-[#465A7D]">
                    <th className="py-2 pr-4">Column Name</th>
                    <th className="py-2 px-4">Type</th>
                    <th className="py-2 px-4 text-right">Missing</th>
                    <th className="py-2 px-4">Mapped Field</th>
                    <th className="py-2 pl-4">Sample Values</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0F1D36]/8 text-xs">
                  {activeReport.columns.map((col) => (
                    <tr key={col.name} className="hover:bg-[#F3F8FF]/60">
                      <td className="py-2 pr-4 font-semibold text-[#0F1D36]">{col.name}</td>
                      <td className="py-2 px-4 font-mono text-[#465A7D]">{col.inferredType}</td>
                      <td className="py-2 px-4 text-right font-mono tabular-nums">
                        {col.missingCount} ({col.missingPct}%)
                      </td>
                      <td className="py-2 px-4 font-mono text-[#5A4AE3]">
                        {col.mappedTo || '—'}
                      </td>
                      <td className="py-2 pl-4 text-[#465A7D] truncate max-w-[260px]">
                        {col.sampleValues.length > 0 ? col.sampleValues.join(' · ') : 'Empty'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="sticker-card-soft rounded-3xl p-6 bg-white">
            <h3 className="font-display text-base font-bold text-[#0F1D36] mb-3">
              Original File Preview (First {activeReport.previewRows.length} Rows)
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[680px]">
                <thead>
                  <tr className="border-b border-[#0F1D36]/12 text-[11px] font-bold text-[#465A7D]">
                    {activeReport.columns.slice(0, 10).map((col) => (
                      <th key={col.name} className="py-2 pr-4 whitespace-nowrap">
                        {col.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0F1D36]/8 text-xs font-mono tabular-nums">
                  {activeReport.previewRows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-[#F3F8FF]/60">
                      {activeReport.columns.slice(0, 10).map((col) => (
                        <td
                          key={col.name}
                          className="py-2 pr-4 text-[#314466] whitespace-nowrap max-w-[180px] truncate"
                        >
                          {row[col.name] !== null && row[col.name] !== undefined && row[col.name] !== ''
                            ? String(row[col.name])
                            : 'Data Not Available'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
