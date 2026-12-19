import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Image as ImageIcon,
  Info,
  Loader2,
  LockKeyhole,
  Pencil,
  ScanLine,
  ShieldCheck,
  Trash2,
  UploadCloud,
  WifiOff,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { DiagnosisPicker } from '../../components/DiagnosisPicker';
import { downloadExcelTemplate, parseTabularFile } from '../../lib/excel';
import {
  applyMappingToRow,
  createImportRow,
  toEncounterPayload,
} from '../../lib/importRows';
import {
  createQueueItem,
  enqueueItems,
  flushQueue,
} from '../../lib/offline';
import {
  parseOcrTextFallback,
  runOcrOnImage,
  type OcrProgress,
} from '../../lib/ocr';
import type {
  Facility,
  ImportRow,
  Icd11Entry,
  MetaResponse,
} from '../../types';

interface ImportStudioPanelProps {
  facility: Facility;
  meta: MetaResponse | null;
  online: boolean;
  onCommitted: (notice: {
    message: string;
    tone: 'success' | 'info' | 'error';
  }) => void;
  onGoSync: () => void;
}

interface ParseSummary {
  kind: 'spreadsheet' | 'ocr';
  label: string;
  sheetName?: string;
  headerRow?: number;
  skippedRows?: number;
  confidence?: number;
  headerFound?: boolean;
  method?: string;
}

export function ImportStudioPanel({
  facility,
  meta,
  online,
  onCommitted,
  onGoSync,
}: ImportStudioPanelProps) {
  const tabularInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [source, setSource] = useState<'excel' | 'csv' | 'ocr'>('excel');
  const [parseSummary, setParseSummary] = useState<ParseSummary | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<OcrProgress | null>(null);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [rawText, setRawText] = useState('');
  const [editedTranscript, setEditedTranscript] = useState('');
  const [mappingRowId, setMappingRowId] = useState<string | null>(null);
  const [mappingEntry, setMappingEntry] = useState<Icd11Entry | null>(null);
  const [mappingText, setMappingText] = useState('');

  useEffect(() => {
    return () => {
      if (imageUrl) URL.revokeObjectURL(imageUrl);
    };
  }, [imageUrl]);

  const readyCount = rows.filter((row) => row.issues.length === 0).length;
  const reviewCount = rows.length - readyCount;
  const selectedRows = rows.filter(
    (row) => row.includeInImport && row.issues.length === 0 && row.icd11Code,
  );
  const selectedCount = selectedRows.length;
  const mappingRow = rows.find((row) => row.id === mappingRowId) ?? null;

  const clearPreview = () => {
    setRows([]);
    setParseSummary(null);
    setProgress(null);
    setError('');
    setRawText('');
    setEditedTranscript('');
    setImageUrl(null);
    setMappingRowId(null);
  };

  const processFile = async (file: File) => {
    setError('');
    setRows([]);
    setParseSummary(null);
    setRawText('');
    setEditedTranscript('');
    setImageUrl(null);
    setBusy(true);

    if (file.type.startsWith('image/')) {
      const previewUrl = URL.createObjectURL(file);
      setImageUrl(previewUrl);
      setProgress({
        stage: 'preparing',
        progress: 0.04,
        label: 'Preparing image for OCR',
      });
      try {
        const result = await runOcrOnImage(file, facility, setProgress);
        setSource('ocr');
        setRows(result.rows);
        setRawText(result.rawText);
        setEditedTranscript(result.rawText);
        setParseSummary({
          kind: 'ocr',
          label: 'Scanned register · processed on this device',
          confidence: result.confidence,
          headerFound: result.headerFound,
          method: result.method,
        });
        if (!result.headerFound && result.rawText.trim()) {
          setError(
            'OCR read the image, but could not identify a full header row. Edit the transcript below or upload a clearer picture with the header visible.',
          );
        } else if (result.headerFound && result.rows.length === 0) {
          setError(
            'The header was found, but no encounter rows were recognised. Check the transcript below or retake the photo.',
          );
        }
      } catch (ocrError) {
        setError(
          ocrError instanceof Error
            ? ocrError.message
            : 'OCR could not process this image.',
        );
      } finally {
        setBusy(false);
      }
      return;
    }

    const lower = file.name.toLowerCase();
    if (!/\.(xlsx|xls|csv)$/.test(lower)) {
      setError(
        'Choose an .xlsx, .xls or .csv file, or a PNG/JPG/WEBP/BMP image of a printed sheet.',
      );
      setBusy(false);
      return;
    }

    setProgress({
      stage: 'reading',
      progress: 0.4,
      label: 'Reading workbook and validating rows',
    });
    try {
      const result = await parseTabularFile(file, facility);
      setSource(result.fileType);
      setRows(result.rows);
      setParseSummary({
        kind: 'spreadsheet',
        label: 'Workbook parsed on this device',
        sheetName: result.sheetName,
        headerRow: result.headerRowNumber,
        skippedRows: result.skippedRows,
      });
      setProgress({
        stage: 'done',
        progress: 1,
        label: `${result.rows.length} row${result.rows.length === 1 ? '' : 's'} ready for review`,
      });
    } catch (parseError) {
      setError(
        parseError instanceof Error
          ? parseError.message
          : 'The spreadsheet could not be parsed.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleFileInput = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) void processFile(file);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void processFile(file);
  };

  const processSampleScan = async () => {
    setError('');
    try {
      const response = await fetch('/toplam-sample-register.png');
      if (!response.ok) throw new Error('The sample scan could not be loaded.');
      const blob = await response.blob();
      const file = new File([blob], 'toplam-sample-register.png', {
        type: 'image/png',
      });
      await processFile(file);
    } catch {
      setError('The synthetic sample scan could not be loaded.');
    }
  };

  const toggleAll = (checked: boolean) => {
    setRows((current) =>
      current.map((row) =>
        row.issues.length === 0
          ? { ...row, includeInImport: checked, include: checked }
          : row,
      ),
    );
  };

  const toggleRow = (id: string) => {
    setRows((current) =>
      current.map((row) =>
        row.id === id && row.issues.length === 0
          ? {
              ...row,
              includeInImport: !row.includeInImport,
              include: !row.includeInImport,
            }
          : row,
      ),
    );
  };

  const openMapping = (row: ImportRow) => {
    setMappingRowId(row.id);
    setMappingEntry(
      row.icd11Code
        ? {
            code: row.icd11Code,
            title: row.icd11Title,
            shortTitle: row.icd11Title,
            chapter: '',
            synonyms: [],
          }
        : null,
    );
    setMappingText(row.diseaseText);
  };

  const applyMapping = () => {
    if (!mappingRow || !mappingEntry) return;
    setRows((current) =>
      current.map((row) =>
        row.id === mappingRow.id
          ? applyMappingToRow(row, mappingEntry.code, mappingEntry.title)
          : row,
      ),
    );
    setMappingRowId(null);
    setMappingEntry(null);
  };

  const reparseTranscript = () => {
    const fallback = parseOcrTextFallback(editedTranscript);
    if (!fallback.headerFound) {
      setError(
        'The edited transcript still does not contain a recognisable header row. Keep column names such as Hospital No, Patient Name, Sex, Age, State, LGA, Disease and Encounter Date.',
      );
      return;
    }
    const parsedRows = fallback.rawRows.map((raw) =>
      createImportRow(raw, facility, 'ocr'),
    );
    setRows(parsedRows);
    setRawText(editedTranscript);
    setParseSummary((current) =>
      current
        ? {
            ...current,
            headerFound: parsedRows.length > 0,
            method: 'edited-text',
          }
        : current,
    );
    if (!parsedRows.length) {
      setError(
        'The transcript header was found, but no complete rows could be reconstructed. Check that cells are separated by tabs or two or more spaces.',
      );
    } else {
      setError('');
    }
  };

  const commitImport = async () => {
    if (!selectedRows.length) return;
    setBusy(true);
    setError('');
    const queueSource = source === 'ocr' ? 'ocr_scan' : source;
    const fileLabel =
      source === 'ocr'
        ? 'Scanned register (OCR)'
        : source === 'csv'
          ? 'CSV batch upload'
          : 'Spreadsheet batch upload';
    try {
      const queueItems = selectedRows.map((row) =>
        createQueueItem(
          facility.id,
          queueSource,
          `${fileLabel} · ${row.hospitalNumber}`,
          toEncounterPayload(row, queueSource),
        ),
      );
      await enqueueItems(queueItems);

      let notice: { message: string; tone: 'success' | 'info' | 'error' };
      try {
        const syncResult = await flushQueue(facility.id, {
          source: queueSource,
          fileLabel,
          totalRows: selectedRows.length,
          mappedRows: selectedRows.length,
        });
        if (syncResult.skippedOffline || syncResult.pending > 0) {
          notice = {
            tone: 'info',
            message: online
              ? `${selectedRows.length} rows are queued on this device and waiting for the sync server.`
              : `${selectedRows.length} rows are safely stored offline. They will sync automatically when the connection returns.`,
          };
        } else if (syncResult.rejected > 0) {
          notice = {
            tone: 'error',
            message: `${syncResult.accepted} rows synced. ${syncResult.rejected} need attention in Sync Centre before they can be counted.`,
          };
        } else {
          notice = {
            tone: 'success',
            message: `${syncResult.accepted} rows imported, normalised to ICD-11, and added to the aggregate.`,
          };
        }
      } catch {
        notice = {
          tone: 'info',
          message: `${selectedRows.length} rows are queued safely on this device. The sync server was unreachable and will be retried.`,
        };
      }
      onCommitted(notice);
      clearPreview();
    } catch (commitError) {
      setError(
        commitError instanceof Error
          ? commitError.message
          : 'The rows could not be saved.',
      );
    } finally {
      setBusy(false);
    }
  };

  const summaryChips = useMemo(
    () => [
      { label: 'Rows found', value: rows.length, tone: 'neutral' },
      { label: 'Ready', value: readyCount, tone: 'good' },
      { label: 'Needs review', value: reviewCount, tone: reviewCount ? 'warn' : 'neutral' },
    ],
    [rows.length, readyCount, reviewCount],
  );

  return (
    <div className="panel-page import-page">
      <div className="panel-heading-row">
        <div>
          <span className="eyebrow">Batch intake</span>
          <h2>Import spreadsheets & printed registers</h2>
          <p>
            Upload the Toplam Excel schema, an existing CSV, or a photo of a
            printed spreadsheet. Every diagnosis is mapped to ICD-11 before commit.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() =>
            void downloadExcelTemplate(facility, meta ?? { icd11: [] })
          }
        >
          <Download size={15} />
          Download Excel schema
        </button>
      </div>

      <div className="import-info-grid">
        <article className="import-info-card">
          <span className="import-info-icon"><FileSpreadsheet size={20} /></span>
          <div>
            <strong>Structured workbook schema v{meta?.excelSchemaVersion ?? '1.0'}</strong>
            <p>
              <code>PatientEncounters</code> holds one row per encounter. Reference
              sheets include all Nigerian states and LGAs plus the ICD-11 catalog.
            </p>
          </div>
        </article>
        <article className="import-info-card import-info-card--green">
          <span className="import-info-icon"><ScanLine size={20} /></span>
          <div>
            <strong>OCR runs locally in this browser</strong>
            <p>
              Printed-sheet images are never uploaded. Enhancer, English language
              model and table reconstruction all run on this device.
            </p>
          </div>
        </article>
      </div>

      {error && (
        <div className="inline-error inline-error--warn" role="alert">
          <AlertTriangle size={18} />
          <div>
            <strong>Import needs attention</strong>
            <p>{error}</p>
          </div>
          {rows.length === 0 && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={clearPreview}>
              Start over
            </button>
          )}
        </div>
      )}

      {busy && (
        <section className="processing-card">
          <div className="processing-card-main">
            <span className="processing-icon">
              {source === 'ocr' ? (
                <ScanLine size={23} />
              ) : (
                <FileSpreadsheet size={23} />
              )}
            </span>
            <div>
              <strong>{progress?.label ?? 'Processing file'}</strong>
              <span>
                {progress?.stage === 'loading'
                  ? 'First OCR run warms the offline language model.'
                  : 'Rows are validated locally; nothing is committed yet.'}
              </span>
            </div>
            <span className="processing-percent">
              {Math.round((progress?.progress ?? 0.05) * 100)}%
            </span>
          </div>
          <div className="progress-track">
            <span style={{ width: `${Math.max(4, (progress?.progress ?? 0.05) * 100)}%` }} />
          </div>
          <div className="processing-foot">
            <Loader2 size={15} className="spin" />
            Keep this tab open while the local OCR engine works.
          </div>
        </section>
      )}

      {!busy && rows.length === 0 && (
        <section className="upload-section">
          <div
            className={`dropzone ${dragging ? 'is-dragging' : ''}`}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
          >
            <span className="dropzone-icon"><UploadCloud size={28} /></span>
            <h3>Drop an Excel sheet or a printed-register image</h3>
            <p>
              We inspect the header row, reconstruct columns, validate Nigerian
              locations, and show every row for review before anything is saved.
            </p>
            <div className="dropzone-actions">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => tabularInputRef.current?.click()}
              >
                <FileSpreadsheet size={15} />
                Choose Excel or CSV
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => imageInputRef.current?.click()}
              >
                <ImageIcon size={15} />
                Choose printed-sheet image
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => cameraInputRef.current?.click()}
              >
                <Camera size={15} />
                Use camera
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => void processSampleScan()}
              >
                <ScanLine size={15} />
                Try synthetic sample
              </button>
            </div>
            <div className="dropzone-formats">
              <span>XLSX</span>
              <span>XLS</span>
              <span>CSV</span>
              <span>PNG</span>
              <span>JPG</span>
              <span>WEBP</span>
              <span>BMP</span>
            </div>
            <input
              ref={tabularInputRef}
              className="visually-hidden"
              type="file"
              accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
              onChange={handleFileInput}
            />
            <input
              ref={imageInputRef}
              className="visually-hidden"
              type="file"
              accept="image/png,image/jpeg,image/webp,image/bmp"
              onChange={handleFileInput}
            />
            <input
              ref={cameraInputRef}
              className="visually-hidden"
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileInput}
            />
          </div>

          <div className="ocr-tips-card">
            <div className="ocr-tips-head">
              <ScanLine size={18} />
              <strong>For a clean OCR read</strong>
            </div>
            <div className="ocr-tips-grid">
              <span><Check size={14} /> Keep the header row visible</span>
              <span><Check size={14} /> Photograph straight from above</span>
              <span><Check size={14} /> Avoid shadows and glare</span>
              <span><Check size={14} /> Keep all columns on one page</span>
            </div>
          </div>
        </section>
      )}

      {imageUrl && !busy && (
        <div className="ocr-image-preview">
          <img src={imageUrl} alt="Uploaded printed register preview" />
          <div>
            <strong>Local image preview</strong>
            <span>The image stays in this browser tab and is never uploaded.</span>
          </div>
          {parseSummary?.confidence !== undefined && (
            <span className="ocr-confidence">
              OCR confidence {parseSummary.confidence}%
            </span>
          )}
        </div>
      )}

      {rows.length > 0 && parseSummary && (
        <section className="import-review">
          <div className="review-summary-bar">
            <div className="review-summary-title">
              <span className="review-summary-icon">
                {source === 'ocr' ? <ScanLine size={18} /> : <FileSpreadsheet size={18} />}
              </span>
              <div>
                <strong>{parseSummary.label}</strong>
                <span>
                  {parseSummary.kind === 'ocr'
                    ? `Reconstructed via ${parseSummary.method ?? 'local OCR'}`
                    : `Sheet “${parseSummary.sheetName}” · header row ${parseSummary.headerRow}`}
                </span>
              </div>
            </div>
            <div className="review-summary-chips">
              {summaryChips.map((chip) => (
                <span className={`summary-chip summary-chip--${chip.tone}`} key={chip.label}>
                  <strong>{chip.value}</strong> {chip.label}
                </span>
              ))}
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={clearPreview}
            >
              <X size={15} />
              Close
            </button>
          </div>

          <div className="review-toolbar">
            <label className="check-label">
              <input
                type="checkbox"
                checked={readyCount > 0 && selectedCount === readyCount}
                onChange={(event) => toggleAll(event.target.checked)}
                disabled={readyCount === 0}
              />
              Select all valid rows
            </label>
            <span className="review-toolbar-note">
              {reviewCount > 0
                ? `${reviewCount} row${reviewCount === 1 ? '' : 's'} need corrections before they can be included.`
                : 'All rows passed local validation.'}
            </span>
          </div>

          <div className="table-scroll import-table-scroll">
            <table className="data-table import-table">
              <thead>
                <tr>
                  <th className="checkbox-col" aria-label="Include" />
                  <th>Row</th>
                  <th>Patient</th>
                  <th>Age / sex</th>
                  <th>Location</th>
                  <th>Reported diagnosis</th>
                  <th>ICD-11 mapping</th>
                  <th>Prescription</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.id}
                    className={
                      row.issues.length
                        ? 'row-needs-review'
                        : row.includeInImport
                          ? ''
                          : 'row-excluded'
                    }
                  >
                    <td className="checkbox-col">
                      <input
                        type="checkbox"
                        checked={row.includeInImport}
                        disabled={row.issues.length > 0}
                        onChange={() => toggleRow(row.id)}
                        aria-label={`Include row ${row.rowNumber}`}
                      />
                    </td>
                    <td className="row-number-cell">{row.rowNumber}</td>
                    <td>
                      <strong>{row.patientName || <span className="muted">Missing</span>}</strong>
                      <small className="table-subline">
                        {row.hospitalNumber || 'No hospital number'}
                      </small>
                    </td>
                    <td>
                      {row.ageYears !== null ? `${row.ageYears} yrs` : <span className="muted">Missing age</span>}
                      <small className="table-subline">{row.sex === 'unknown' ? 'Sex missing' : row.sex}</small>
                    </td>
                    <td>
                      {row.lgaName || <span className="muted">No LGA</span>}
                      <small className="table-subline">{row.stateName || 'No state'}</small>
                    </td>
                    <td>
                      <strong>{row.diseaseText || <span className="muted">Missing</span>}</strong>
                      <small className="table-subline">{row.encounterDate || 'No encounter date'}</small>
                    </td>
                    <td>
                      {row.icd11Code ? (
                        <div className="mapped-cell">
                          <div>
                            <code className="icd-chip">{row.icd11Code}</code>
                            <span>{row.icd11Title}</span>
                          </div>
                          <button
                            type="button"
                            className="map-edit-button"
                            onClick={() => openMapping(row)}
                          >
                            <Pencil size={13} />
                            Change
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-secondary btn-xs"
                          onClick={() => openMapping(row)}
                        >
                          <Pencil size={13} />
                          Map ICD-11
                        </button>
                      )}
                    </td>
                    <td>
                      {row.noMedication ? (
                        <span className="muted">No medicine issued</span>
                      ) : row.medications.length ? (
                        <>
                          <strong>{row.medications[0].medicationName}</strong>
                          <small className="table-subline">
                            {row.medications.length > 1
                              ? `+${row.medications.length - 1} more · `
                              : ''}
                            {row.medications[0].dose} · {row.medications[0].frequency}
                          </small>
                        </>
                      ) : (
                        <span className="muted">Not recorded</span>
                      )}
                    </td>
                    <td>
                      {row.issues.length === 0 ? (
                        <div className="row-status row-status--ready">
                          <CheckCircle2 size={15} />
                          Ready
                        </div>
                      ) : (
                        <div className="row-status row-status--review">
                          <XCircle size={15} />
                          Review
                        </div>
                      )}
                      {row.issues.map((issue) => (
                        <small className="row-issue" key={issue}>{issue}</small>
                      ))}
                      {row.warnings.map((warning) => (
                        <small className="row-warning" key={warning}>{warning}</small>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {source === 'ocr' && rawText && (
            <details className="ocr-transcript">
              <summary>
                <span><ScanLine size={15} /> Review or correct OCR transcript</span>
                <ChevronRight size={15} />
              </summary>
              <p>
                If a header or row was misread, edit the transcript below. Keep
                columns separated by tabs or two or more spaces, then re-parse.
              </p>
              <textarea
                value={editedTranscript}
                onChange={(event) => setEditedTranscript(event.target.value)}
                rows={9}
                spellCheck={false}
                aria-label="OCR transcript"
              />
              <button type="button" className="btn btn-secondary btn-sm" onClick={reparseTranscript}>
                Re-parse edited transcript
              </button>
            </details>
          )}

          <div className="commit-bar">
            <div className="commit-bar-copy">
              <ShieldCheck size={17} />
              <span>
                <strong>{selectedCount} row{selectedCount === 1 ? '' : 's'} selected.</strong>{' '}
                Rows are saved locally first, then synced with unique IDs to prevent
                duplicate counts.
              </span>
            </div>
            <div className="commit-bar-actions">
              <button type="button" className="btn btn-ghost btn-sm" onClick={clearPreview}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={selectedCount === 0 || busy}
                onClick={commitImport}
              >
                {busy ? <Loader2 size={16} className="spin" /> : <UploadCloud size={16} />}
                Commit {selectedCount} row{selectedCount === 1 ? '' : 's'}
              </button>
            </div>
          </div>
        </section>
      )}

      {source === 'ocr' && rawText && rows.length === 0 && !busy && (
        <details className="ocr-transcript ocr-transcript--standalone" open>
          <summary>
            <span><ScanLine size={15} /> OCR transcript</span>
            <ChevronRight size={15} />
          </summary>
          <p>
            Correct any misread headers or cells, keep the table rows separated by
            spaces, then re-parse.
          </p>
          <textarea
            value={editedTranscript}
            onChange={(event) => setEditedTranscript(event.target.value)}
            rows={12}
            spellCheck={false}
          />
          <button type="button" className="btn btn-secondary btn-sm" onClick={reparseTranscript}>
            Re-parse edited transcript
          </button>
        </details>
      )}

      {meta?.supportedImports && (
        <div className="import-footnote">
          <LockKeyhole size={14} />
          <span>
            Files are parsed in this browser. Only structured rows enter the offline
            queue and facility database. Offline images are not sent to a third party.
          </span>
          {!online && (
            <button type="button" className="text-link" onClick={onGoSync}>
              <WifiOff size={13} /> View offline queue
            </button>
          )}
        </div>
      )}

      {mappingRow && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setMappingRowId(null);
          }}
        >
          <div className="mapping-modal" role="dialog" aria-modal="true" aria-labelledby="mapping-title">
            <div className="mapping-modal-head">
              <div>
                <span className="eyebrow">ICD-11 review</span>
                <h3 id="mapping-title">Map “{mappingRow.diseaseText}”</h3>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={() => setMappingRowId(null)}
                aria-label="Close mapping dialog"
              >
                <X size={18} />
              </button>
            </div>
            <div className="mapping-modal-context">
              <span>Row {mappingRow.rowNumber}</span>
              <span>{mappingRow.patientName}</span>
              <span>{mappingRow.lgaName}, {mappingRow.stateName}</span>
            </div>
            <DiagnosisPicker
              label="Search the ICD-11 catalog"
              value={mappingEntry?.code ?? ''}
              originalText={mappingRow.diseaseText}
              onChange={(entry, typedText) => {
                setMappingEntry(entry);
                setMappingText(typedText);
              }}
              placeholder="Search by local term, disease name or ICD-11 code…"
              clearable={false}
            />
            <p className="mapping-modal-help">
              The original text “{mappingRow.diseaseText}” stays attached to the
              encounter for audit. Only the chosen ICD-11 code enters aggregates.
            </p>
            <div className="mapping-modal-actions">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setMappingRowId(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={!mappingEntry}
                onClick={applyMapping}
              >
                <Check size={15} />
                Apply ICD-11 mapping
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
