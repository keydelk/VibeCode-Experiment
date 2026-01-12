
export enum CostCategory {
  BASE_COMPENSATION = 'Base Compensation',
  ALLOWANCES = 'Allowances',
  RELOCATION = 'Relocation',
  TAX_COSTS = 'Tax Costs',
  OTHER = 'Other'
}

export interface EstimateLineItem {
  category: CostCategory;
  name: string;
  estimatedAmount: number;
  actualAmount: number;
}

export interface InvoiceItem {
  id: string;
  rawName: string;
  amount: number;
  matchedEstimateName: string | null;
  matchConfidence?: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  vendor: string;
  date: string;
  items: InvoiceItem[];
}

export interface Assignment {
  id: string; // Assignment Identifier
  assigneeName: string;
  homeCountry: string;
  hostCountry: string;
  currency: string;
  status: 'Active' | 'Completed' | 'Pending';
  estimates: EstimateLineItem[];
  invoices: Invoice[];
}

export interface MappingResponse {
  matchedEstimateName: string;
  confidence: number;
  reasoning: string;
}
