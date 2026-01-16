export enum Step {
  BOM_UPLOAD = 0,
  INVENTORY_UPLOAD = 1,
  PLAN_UPLOAD = 2,
  CALCULATION = 3
}

export interface ExcelColumn {
  index: number;
  name: string; // The header name found in row 0 or 1
  sample: string; // A sample value from the first data row
}

export interface UploadedFile {
  id: string;
  name: string;
  sheets: string[];
  selectedSheet: string;
  allSheets: Record<string, any[][]>; // Store data for all sheets
  data: any[][]; // The currently active sheet's data (for backward compatibility/ease of use)
  columns: ExcelColumn[];
  mapping: Record<string, number>; // Maps internal key (e.g. 'parentId') to column index
}

// Final Normalized Data Structures
export interface BomItem {
  parentId: string;
  childId: string;
  qty: number;
}

export interface InventoryItem {
  itemId: string;
  name: string;
  stockQty: number;
}

export interface PlanItem {
  date: Date;
  productId: string;
  planQty: number; // Defaults to 1 if not specified, or aggregated
}

export interface CalculationResult {
  childId: string;
  childName: string; // From Inventory
  totalDemand: number;
  currentStock: number;
  balance: number; // Stock - Demand
  status: 'SURPLUS' | 'SHORTAGE' | 'BALANCED';
}