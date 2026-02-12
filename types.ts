
export type ElementType = 'text' | 'image' | 'table' | 'divider' | 'signature';

export interface InvoiceElement {
  id: string;
  type: ElementType;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  width?: number; // percentage
  height?: number; // percentage
  content: any;
  style?: {
    fontSize?: number;
    fontWeight?: string;
    color?: string;
    textAlign?: 'left' | 'center' | 'right';
  };
}

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  price: number;
  priceSec?: number; // Manual secondary currency price per unit
}

export interface TableContent {
  items: InvoiceItem[];
  showTotal: boolean;
  taxRate: number;
  enableDualCurrency?: boolean;
  secondaryCurrency?: string;
  exchangeRate?: number;
}

export interface InvoiceData {
  elements: InvoiceElement[];
  currency: string;
  taxRate: number;
}
