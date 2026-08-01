'use client';

import { useState } from 'react';
import { useRequireAuth } from '@/lib/auth-context';
import { useInvalidatePo, useMatch, usePoDocuments, usePoList, useSummary } from '@/lib/hooks';
import { AppShell } from '@/components/AppShell';
import { TabBar, SubTabPills, type MainTab } from '@/components/TabBar';
import { PurchaseOrderView } from '@/components/PurchaseOrderView';
import { FulfillmentView } from '@/components/FulfillmentView';
import { DeliveryView } from '@/components/DeliveryView';
import { SummaryView } from '@/components/SummaryView';
import { UploadModal } from '@/components/UploadModal';

export default function DashboardPage() {
  const { loading, token } = useRequireAuth();
  const { data: poNumbers = [] } = usePoList();
  const [selectedPo, setSelectedPo] = useState<string | null>(null);
  const [tab, setTab] = useState<MainTab>('po');
  const [activeInvoiceId, setActiveInvoiceId] = useState<string | null>(null);
  const [activeGrnId, setActiveGrnId] = useState<string | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const invalidatePo = useInvalidatePo();

  // Derived rather than synced via an effect: falls back to the first PO/
  // invoice/GRN once its list loads, without an extra render pass.
  const effectivePo = selectedPo ?? poNumbers[0] ?? null;

  const { data: match, isLoading: matchLoading } = useMatch(effectivePo);
  const { data: summary } = useSummary(effectivePo);
  const { data: docs } = usePoDocuments(effectivePo);

  if (loading || !token) return null;

  const counts = {
    po: match ? match.documents.po.length : null,
    fulfillment: match ? match.documents.invoices.length : null,
    delivery: match ? match.documents.grns.length : null,
    summary: null,
  };

  const effectiveInvoiceId = activeInvoiceId ?? docs?.invoices[0]?._id ?? null;
  const effectiveGrnId = activeGrnId ?? docs?.grns[0]?._id ?? null;
  const activeInvoice = docs?.invoices.find((d) => d._id === effectiveInvoiceId) || null;
  const activeGrn = docs?.grns.find((d) => d._id === effectiveGrnId) || null;
  const canonicalPo = docs?.po[0] || null;

  return (
    <AppShell>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2">
        <div className="flex items-center gap-2">
          <button className="text-slate-400 hover:text-slate-600" title="Back">
            ←
          </button>
          <label className="text-xs font-medium text-slate-500">PO Number</label>
          <select
            value={effectivePo || ''}
            onChange={(e) => {
              setSelectedPo(e.target.value);
              setActiveInvoiceId(null);
              setActiveGrnId(null);
            }}
            className="rounded-md border border-slate-300 px-2 py-1 text-xs focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            {poNumbers.length === 0 && <option value="">No POs uploaded yet</option>}
            {poNumbers.map((po) => (
              <option key={po} value={po}>
                {po}
              </option>
            ))}
          </select>
        </div>
        <button
          onClick={() => setShowUpload(true)}
          className="rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
        >
          + Upload Document
        </button>
      </header>

      <TabBar active={tab} onChange={setTab} counts={counts} />

      {tab === 'fulfillment' && docs && (
        <SubTabPills
          items={docs.invoices.map((inv) => ({
            id: inv._id,
            label: `Invoice: ${inv.invoiceNumber}`,
            status: 'Raised',
            isDuplicate: inv.isDuplicate,
          }))}
          activeId={effectiveInvoiceId}
          onChange={setActiveInvoiceId}
        />
      )}
      {tab === 'delivery' && docs && (
        <SubTabPills
          items={docs.grns.map((g) => ({
            id: g._id,
            label: `GRN: ${g.grnNumber}`,
            status: 'Raised',
            isDuplicate: g.isDuplicate,
          }))}
          activeId={effectiveGrnId}
          onChange={setActiveGrnId}
        />
      )}

      <main className="flex-1 overflow-y-auto">
        {!effectivePo ? (
          <div className="p-8 text-center text-sm text-slate-400">
            Upload a Purchase Order to get started.
          </div>
        ) : matchLoading || !match ? (
          <div className="p-8 text-center text-sm text-slate-400">Loading…</div>
        ) : tab === 'po' ? (
          <PurchaseOrderView po={canonicalPo} match={match} />
        ) : tab === 'fulfillment' ? (
          <FulfillmentView invoice={activeInvoice} match={match} />
        ) : tab === 'delivery' ? (
          <DeliveryView grn={activeGrn} match={match} />
        ) : summary ? (
          <SummaryView summary={summary} />
        ) : (
          <div className="p-8 text-center text-sm text-slate-400">Loading summary…</div>
        )}
      </main>

      {showUpload && (
        <UploadModal
          onClose={() => setShowUpload(false)}
          onUploaded={(poNumber) => {
            invalidatePo(poNumber);
            setSelectedPo(poNumber);
            setShowUpload(false);
          }}
        />
      )}
    </AppShell>
  );
}
