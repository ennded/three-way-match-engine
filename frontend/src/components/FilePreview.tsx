'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export function FilePreview({ documentId, fileName }: { documentId: string | null; fileName?: string }) {
  const [state, setState] = useState<{ blobUrl: string; mimeType: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [zoom, setZoom] = useState(100);

  useEffect(() => {
    if (!documentId) return;
    let revoke: string | null = null;

    api
      .fetchFileBlob(documentId)
      .then((result) => {
        revoke = result.blobUrl;
        setState(result);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load preview'));

    return () => {
      if (revoke) URL.revokeObjectURL(revoke);
    };
  }, [documentId]);

  if (!documentId) {
    return (
      <div className="flex h-full min-h-[320px] items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-sm text-slate-400">
        No source file available for preview
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-full min-h-[320px] items-center justify-center rounded-lg border border-dashed border-red-300 bg-red-50 text-sm text-red-500">
        {error}
      </div>
    );
  }

  const isImage = state?.mimeType.startsWith('image/');
  const isPdf = state?.mimeType === 'application/pdf';

  return (
    <div className="flex h-full flex-col rounded-lg border border-slate-200 bg-white">
      <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2">
        <span className="truncate text-xs font-medium text-slate-500">{fileName || 'Original document'}</span>
        <div className="flex items-center gap-1 text-xs">
          <button
            onClick={() => setZoom((z) => Math.max(40, z - 10))}
            className="rounded border border-slate-300 px-2 py-0.5 hover:bg-slate-50"
          >
            −
          </button>
          <span className="w-10 text-center text-slate-500">{zoom}%</span>
          <button
            onClick={() => setZoom((z) => Math.min(200, z + 10))}
            className="rounded border border-slate-300 px-2 py-0.5 hover:bg-slate-50"
          >
            +
          </button>
        </div>
      </div>
      <div className="flex-1 overflow-auto p-2">
        {!state ? (
          <div className="flex h-full min-h-[280px] items-center justify-center text-sm text-slate-400">
            Loading preview…
          </div>
        ) : isPdf ? (
          <iframe
            src={state.blobUrl}
            title="document preview"
            className="h-full min-h-[420px] w-full origin-top-left border-0"
            style={{ width: `${zoom}%`, height: `${(420 * zoom) / 100}px` }}
          />
        ) : isImage ? (
          <img
            src={state.blobUrl}
            alt="document preview"
            style={{ width: `${zoom}%` }}
            className="mx-auto"
          />
        ) : (
          <div className="flex h-full min-h-[280px] items-center justify-center text-sm text-slate-400">
            Preview isn&apos;t available for this file type.{' '}
            <a href={state.blobUrl} target="_blank" rel="noreferrer" className="ml-1 text-indigo-600 underline">
              Open file
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
