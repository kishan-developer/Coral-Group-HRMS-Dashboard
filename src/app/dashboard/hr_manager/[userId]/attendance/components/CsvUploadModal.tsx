'use client';

import { useRef, useState } from 'react';
import Modal from '@/components/ui/Modal/Modal';
import Button from '@/components/ui/Button/Button';
import apiCall from '@/lib/api';
import { Check, Download, FileSpreadsheet, Loader2, Upload, XCircle } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

type ImportMode = 'records' | 'machine';

interface ImportError {
  row: number;
  identifier?: string;
  reason: string;
}

interface ImportResult {
  totalRows: number;
  imported: number;
  updated: number;
  skipped: number;
  errors: ImportError[];
}

const MODE_INFO: Record<ImportMode, { label: string; desc: string; columns: string }> = {
  records: {
    label: 'Attendance records',
    desc: 'One row per employee per day — prepared by manager/HR.',
    columns: 'employeeId, date, punchIn, punchOut, status, notes',
  },
  machine: {
    label: 'Machine punch log',
    desc: 'Raw punches exported from a biometric/attendance machine. First punch becomes check-in, last punch check-out.',
    columns: 'User ID, Date, Time, InOut (or a single DateTime column)',
  },
};

export default function CsvUploadModal({ isOpen, onClose }: Props) {
  const [mode, setMode] = useState<ImportMode>('records');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const baseInput =
    'w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]/50';

  const reset = () => {
    setFile(null);
    setResult(null);
    setError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleDownloadTemplate = async () => {
    setDownloading(true);
    try {
      const res = await apiCall(`/attendance/import/template?mode=${mode}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `attendance-import-${mode}-template.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError('Failed to download template');
    } finally {
      setDownloading(false);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    setError('');
    setResult(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('mode', mode);

      const res = await apiCall('/attendance/import', { method: 'POST', body: formData });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Upload failed');
      }
      setResult(json.data as ImportResult);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Import Attendance CSV">
      {result ? (
        <div className="space-y-4">
          <div className="py-4 flex flex-col items-center gap-3">
            <div className="h-12 w-12 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
              <Check className="h-6 w-6 text-green-600 dark:text-green-400" />
            </div>
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-50">Import complete</p>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-lg bg-zinc-50 dark:bg-zinc-800/50 p-3">
              <p className="text-xl font-bold text-green-600 dark:text-green-400">{result.imported}</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Created</p>
            </div>
            <div className="rounded-lg bg-zinc-50 dark:bg-zinc-800/50 p-3">
              <p className="text-xl font-bold text-blue-600 dark:text-blue-400">{result.updated}</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Updated</p>
            </div>
            <div className="rounded-lg bg-zinc-50 dark:bg-zinc-800/50 p-3">
              <p className="text-xl font-bold text-amber-600 dark:text-amber-400">{result.skipped}</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Skipped</p>
            </div>
          </div>
          {result.errors.length > 0 && (
            <div className="max-h-48 overflow-y-auto rounded-lg border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-200 dark:divide-zinc-800">
              {result.errors.map((e, i) => (
                <div key={i} className="flex items-start gap-2 px-3 py-2 text-xs">
                  <XCircle className="h-3.5 w-3.5 text-red-500 shrink-0 mt-0.5" />
                  <span className="text-zinc-600 dark:text-zinc-300">
                    {e.row > 0 ? `Row ${e.row}: ` : ''}
                    {e.identifier ? `[${e.identifier}] ` : ''}
                    {e.reason}
                  </span>
                </div>
              ))}
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" size="sm" onClick={reset}>Upload another</Button>
            <Button type="button" variant="primary" size="sm" onClick={handleClose}>Done</Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">CSV format</label>
            <select value={mode} onChange={(e) => setMode(e.target.value as ImportMode)} className={baseInput}>
              <option value="records">{MODE_INFO.records.label}</option>
              <option value="machine">{MODE_INFO.machine.label}</option>
            </select>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1.5">{MODE_INFO[mode].desc}</p>
            <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-0.5 font-mono">{MODE_INFO[mode].columns}</p>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">CSV file</label>
            <label className="flex items-center gap-3 rounded-lg border border-dashed border-zinc-300 dark:border-zinc-700 px-4 py-6 cursor-pointer hover:border-[#94cb3d] transition-colors">
              <FileSpreadsheet className="h-5 w-5 text-zinc-400 shrink-0" />
              <span className="text-sm text-zinc-600 dark:text-zinc-300 truncate">
                {file ? file.name : 'Choose a .csv file'}
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>

          {error && (
            <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
          )}

          <div className="flex items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={handleDownloadTemplate}
              disabled={downloading}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94cb3d] hover:underline disabled:opacity-50"
            >
              {downloading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
              Download template
            </button>
            <div className="flex gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={handleClose}>Cancel</Button>
              <Button type="button" variant="primary" size="sm" onClick={handleUpload} disabled={!file || uploading}>
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                {uploading ? 'Importing…' : 'Upload'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
