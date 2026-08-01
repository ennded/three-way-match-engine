export interface SkuMaster {
  _id: string;
  skuErpCode: string;
  name: string;
  eanCode?: string;
  hsnCode?: string;
  uom?: string;
  agreedRate?: number | null;
  mrp?: number | null;
  priceTolerance?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface DocSourceFile {
  filename: string;
  originalName: string;
  mimeType: string;
}

export interface PoItem {
  itemCode: string;
  description?: string;
  quantity: number;
  skuMaster?: string | null;
}

export interface GrnItem {
  itemCode: string;
  description?: string;
  receivedQuantity: number;
  mrp?: number | null;
  skuMaster?: string | null;
}

export interface InvoiceItem {
  itemCode: string;
  description?: string;
  quantity: number;
  unitRate?: number | null;
  mrp?: number | null;
  skuMaster?: string | null;
}

export interface PurchaseOrderDoc {
  _id: string;
  poNumber: string;
  poDate: string;
  vendorName?: string;
  items: PoItem[];
  sourceFile?: DocSourceFile;
  isDuplicate?: boolean;
  duplicateOf?: string | null;
  createdAt: string;
}

export interface GrnDoc {
  _id: string;
  grnNumber: string;
  poNumber: string;
  grnDate: string;
  items: GrnItem[];
  sourceFile?: DocSourceFile;
  isDuplicate?: boolean;
  duplicateOf?: string | null;
  createdAt: string;
}

export interface InvoiceDoc {
  _id: string;
  invoiceNumber: string;
  poNumber: string;
  invoiceDate: string;
  items: InvoiceItem[];
  sourceFile?: DocSourceFile;
  isDuplicate?: boolean;
  duplicateOf?: string | null;
  createdAt: string;
}

export type DocumentType = 'po' | 'grn' | 'invoice';

export interface DocumentListEntry<T> {
  documentType: DocumentType;
  document: T;
}

export interface MatchItem {
  key: string;
  itemCode: string;
  description?: string;
  resolved: boolean;
  skuMaster: {
    id: string;
    skuErpCode: string;
    eanCode?: string;
    name: string;
    hsnCode?: string;
    uom?: string;
    agreedRate?: number | null;
    mrp?: number | null;
  } | null;
  poQty: number;
  grnQty: number;
  invoiceQty: number;
  invoiceUnitRate?: number | null;
  invoiceMrp?: number | null;
  grnMrp?: number | null;
  reasons: string[];
}

export interface MatchReason {
  code: string;
  message: string;
}

export type MatchStatus = 'insufficient_documents' | 'mismatch' | 'partially_matched' | 'matched';

export interface MatchResult {
  poNumber: string;
  status: MatchStatus;
  reasons: MatchReason[];
  documents: {
    po: { id: string; poNumber: string; poDate: string; vendorName?: string; createdAt: string; isDuplicate?: boolean }[];
    grns: { id: string; grnNumber: string; grnDate: string; createdAt: string; isDuplicate?: boolean }[];
    invoices: { id: string; invoiceNumber: string; invoiceDate: string; createdAt: string; isDuplicate?: boolean }[];
  };
  items: MatchItem[];
}

export interface SummaryRow {
  docType: 'GRN' | 'Invoice';
  docNumber: string;
  date: string;
  receivedQty: number;
  invoicedQty: number;
  amount: number;
  isDuplicate: boolean;
  cumulativeReceivedQty: number;
  cumulativeInvoicedQty: number;
}

export interface SummaryResult {
  poNumber: string;
  status: MatchStatus;
  stats: {
    poAmount: number;
    totalInvoiced: number;
    totalReceived: number;
  };
  rows: SummaryRow[];
  currentStatus: {
    poQty: number;
    receivedQty: number;
    invoicedQty: number;
    pendingQty: number;
    status: MatchStatus;
  };
}

export interface UploadWarning {
  itemCode: string;
  warning: string;
}

export interface UploadResult {
  documentType: DocumentType;
  document: PurchaseOrderDoc | GrnDoc | InvoiceDoc;
  warnings: UploadWarning[];
  duplicate: { isDuplicate: boolean; duplicateOf: string | null; reasonCode: string | null };
}
