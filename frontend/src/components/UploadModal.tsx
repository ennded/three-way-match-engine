'use client';

import { useState } from 'react';
import { api, ApiError } from '@/lib/api';
import type { DocumentType, UploadWarning } from '@/lib/types';

type Stage = 'idle' | 'uploading' | 'parsing' | 'done' | 'error';

export function UploadModal({
  onClose,
  onUploaded,
}: {
  onClose: () => void;
  onUploaded: (poNumber: string) => void;
}) {
  const [documentType, setDocumentType] = useState<DocumentType>('po');
  const [file, setFile] = useState<File | null>(null);
  const [stage, setStage] = useState<Stage>('idle');
  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<UploadWarning[]>([]);
  const [duplicateMessage, setDuplicateMessage] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setError(null);
    setWarnings([]);
    setDuplicateMessage(null);
    setStage('uploading');
    try {
      setTimeout(() => setStage((s) => (s === 'uploading' ? 'parsing' : s)), 400);
      const result = await api.uploadDocument(documentType, file);
      setStage('done');
      setWarnings(result.warnings);
      if (result.duplicate.isDuplicate) {
        setDuplicateMessage(`This ${documentType.toUpperCase()} looks like a duplicate (${result.duplicate.reasonCode}). It was stored anyway.`);
      }
      const poNumber =
        documentType === 'po'
          ? (result.document as { poNumber: string }).poNumber
          : (result.document as { poNumber: string }).poNumber;
      onUploaded(poNumber);
    } catch (err) {
      setStage('error');
      if (err instanceof ApiError) {
        setError(typeof err.details === 'string' ? `${err.message}: ${err.details}` : err.message);
      } else {
        setError('Upload failed');
      }
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-800">Upload Document</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">Document Type</label>
            <select
              value={documentType}
              onChange={(e) => setDocumentType(e.target.value as DocumentType)}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="po">Purchase Order</option>
              <option value="grn">GRN</option>
              <option value="invoice">Invoice</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">File (PDF or image)</label>
            <input
              type="file"
              accept="application/pdf,image/*"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="mt-1 w-full text-sm text-slate-600"
            />
          </div>

          {stage === 'uploading' && <p className="text-sm text-indigo-600">Uploading file…</p>}
          {stage === 'parsing' && <p className="text-sm text-indigo-600">Parsing with Gemini and resolving SKU Master…</p>}
          {stage === 'done' && <p className="text-sm text-emerald-600">Uploaded and processed successfully.</p>}
          {duplicateMessage && <p className="text-sm text-amber-600">{duplicateMessage}</p>}
          {warnings.length > 0 && (
            <div className="rounded-md border border-amber-300 bg-amber-50 p-2 text-xs text-amber-700">
              {warnings.length} item(s) could not be mapped to a SKU Master record.
            </div>
          )}
          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-300 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50"
            >
              {stage === 'done' ? 'Close' : 'Cancel'}
            </button>
            {stage !== 'done' && (
              <button
                type="submit"
                disabled={!file || stage === 'uploading' || stage === 'parsing'}
                className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                Upload
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
