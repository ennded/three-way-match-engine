'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRequireAuth } from '@/lib/auth-context';
import { api, ApiError } from '@/lib/api';
import type { SkuMaster } from '@/lib/types';
import { AppShell } from '@/components/AppShell';
import { formatCurrency } from '@/lib/format';

type FormState = {
  skuErpCode: string;
  name: string;
  eanCode: string;
  hsnCode: string;
  uom: string;
  agreedRate: string;
  mrp: string;
  priceTolerance: string;
};

const EMPTY_FORM: FormState = {
  skuErpCode: '',
  name: '',
  eanCode: '',
  hsnCode: '',
  uom: '',
  agreedRate: '',
  mrp: '',
  priceTolerance: '0.05',
};

function toPayload(form: FormState) {
  return {
    skuErpCode: form.skuErpCode.trim(),
    name: form.name.trim(),
    eanCode: form.eanCode.trim() || undefined,
    hsnCode: form.hsnCode.trim() || undefined,
    uom: form.uom.trim() || undefined,
    agreedRate: form.agreedRate ? Number(form.agreedRate) : null,
    mrp: form.mrp ? Number(form.mrp) : null,
    priceTolerance: form.priceTolerance ? Number(form.priceTolerance) : 0.05,
  };
}

export default function SkuMasterPage() {
  const { loading, token } = useRequireAuth();
  const queryClient = useQueryClient();
  const { data: skus = [], isLoading } = useQuery({ queryKey: ['sku-master'], queryFn: api.listSkuMasters });

  const [editing, setEditing] = useState<SkuMaster | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);

  const createMutation = useMutation({
    mutationFn: (payload: ReturnType<typeof toPayload>) => api.createSkuMaster(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sku-master'] });
      setShowForm(false);
      setForm(EMPTY_FORM);
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Failed to create record'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ReturnType<typeof toPayload> }) =>
      api.updateSkuMaster(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sku-master'] });
      setShowForm(false);
      setEditing(null);
      setForm(EMPTY_FORM);
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Failed to update record'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteSkuMaster(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['sku-master'] }),
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Failed to delete record'),
  });

  if (loading || !token) return null;

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setError(null);
    setShowForm(true);
  }

  function openEdit(sku: SkuMaster) {
    setEditing(sku);
    setForm({
      skuErpCode: sku.skuErpCode,
      name: sku.name,
      eanCode: sku.eanCode || '',
      hsnCode: sku.hsnCode || '',
      uom: sku.uom || '',
      agreedRate: sku.agreedRate != null ? String(sku.agreedRate) : '',
      mrp: sku.mrp != null ? String(sku.mrp) : '',
      priceTolerance: sku.priceTolerance != null ? String(sku.priceTolerance) : '0.05',
    });
    setError(null);
    setShowForm(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!form.skuErpCode.trim() || !form.name.trim()) {
      setError('ERP Code and Name are required');
      return;
    }
    const payload = toPayload(form);
    if (editing) updateMutation.mutate({ id: editing._id, payload });
    else createMutation.mutate(payload);
  }

  return (
    <AppShell>
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
        <h1 className="text-lg font-semibold text-slate-800">SKU Master</h1>
        <button
          onClick={openCreate}
          className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
        >
          + New SKU
        </button>
      </header>

      <main className="flex-1 overflow-y-auto p-4">
        {isLoading ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  {['ERP Code', 'Name', 'EAN', 'HSN', 'UOM', 'Agreed Rate', 'MRP', 'Tolerance', ''].map((h) => (
                    <th key={h} className="whitespace-nowrap px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {skus.map((sku) => (
                  <tr key={sku._id}>
                    <td className="whitespace-nowrap px-3 py-2 font-mono text-xs text-slate-600">{sku.skuErpCode}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-slate-700">{sku.name}</td>
                    <td className="whitespace-nowrap px-3 py-2 font-mono text-xs text-slate-500">{sku.eanCode || '—'}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-slate-500">{sku.hsnCode || '—'}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-slate-500">{sku.uom || '—'}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-right text-slate-700">{formatCurrency(sku.agreedRate)}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-right text-slate-700">{formatCurrency(sku.mrp)}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-right text-slate-500">
                      {sku.priceTolerance != null ? `${(sku.priceTolerance * 100).toFixed(0)}%` : '—'}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-right">
                      <button onClick={() => openEdit(sku)} className="mr-3 text-indigo-600 hover:underline">
                        Edit
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Delete SKU ${sku.skuErpCode}?`)) deleteMutation.mutate(sku._id);
                        }}
                        className="text-red-600 hover:underline"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
                {skus.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-3 py-6 text-center text-sm text-slate-400">
                      No SKU Master records yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-800">{editing ? 'Edit SKU' : 'New SKU'}</h2>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600">
                ✕
              </button>
            </div>
            <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3">
              <Field label="ERP Code" value={form.skuErpCode} onChange={(v) => setForm({ ...form, skuErpCode: v })} required />
              <Field label="Name" value={form.name} onChange={(v) => setForm({ ...form, name: v })} required />
              <Field label="EAN Code" value={form.eanCode} onChange={(v) => setForm({ ...form, eanCode: v })} />
              <Field label="HSN Code" value={form.hsnCode} onChange={(v) => setForm({ ...form, hsnCode: v })} />
              <Field label="UOM" value={form.uom} onChange={(v) => setForm({ ...form, uom: v })} />
              <Field label="Agreed Rate" value={form.agreedRate} onChange={(v) => setForm({ ...form, agreedRate: v })} type="number" />
              <Field label="MRP" value={form.mrp} onChange={(v) => setForm({ ...form, mrp: v })} type="number" />
              <Field
                label="Price Tolerance (fraction)"
                value={form.priceTolerance}
                onChange={(v) => setForm({ ...form, priceTolerance: v })}
                type="number"
              />

              {error && <p className="col-span-2 text-sm text-red-600">{error}</p>}

              <div className="col-span-2 flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-md border border-slate-300 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
                >
                  {editing ? 'Save Changes' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}

function Field({
  label,
  value,
  onChange,
  type = 'text',
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-600">{label}</label>
      <input
        type={type}
        value={value}
        required={required}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
      />
    </div>
  );
}
