import * as XLSX from 'xlsx';

export const readExcelFile = (file: File): Promise<{ sheetNames: string[]; allSheets: Record<string, any[][]>; defaultSheet: string }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary', cellDates: true });
        const sheetNames = workbook.SheetNames;
        const defaultSheet = sheetNames[0];
        
        const allSheets: Record<string, any[][]> = {};
        sheetNames.forEach(name => {
             const worksheet = workbook.Sheets[name];
             // Read as array of arrays
             allSheets[name] = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' }) as any[][];
        });

        resolve({ sheetNames, allSheets, defaultSheet });
      } catch (error) {
        reject(error);
      }
    };
    reader.onerror = (error) => reject(error);
    reader.readAsBinaryString(file);
  });
};

export const detectColumns = (data: any[][]): import('../types').ExcelColumn[] => {
    if (!data || data.length === 0) return [];
    
    // Detect Header Row: Scan first 10 rows, pick the one with most strings
    let headerRowIndex = 0;
    let maxStrings = 0;
    
    for(let i = 0; i < Math.min(data.length, 10); i++) {
        const row = data[i];
        const strCount = row.filter((c: any) => typeof c === 'string' && c.length > 0).length;
        if(strCount > maxStrings) {
            maxStrings = strCount;
            headerRowIndex = i;
        }
    }

    const rawColumns = data[headerRowIndex] || [];
    const sampleRow = data[headerRowIndex + 1] || [];
    
    return rawColumns.map((col: any, idx: number) => ({
        index: idx,
        name: String(col || `Column ${idx + 1}`),
        sample: String(sampleRow[idx] || '')
    }));
};

export const parseExcelDate = (value: any): Date | null => {
  if (!value) return null;
  if (value instanceof Date) return value;
  
  if (typeof value === 'number') {
    return new Date(Math.round((value - 25569) * 86400 * 1000));
  }
  
  const d = new Date(value);
  if (!isNaN(d.getTime())) return d;
  
  return null;
};

export const parseNumber = (value: any): number => {
  if (typeof value === 'number') return value;
  const parsed = parseFloat(value);
  return isNaN(parsed) ? 0 : parsed;
};

export const normalizeId = (value: any): string => {
  if (value === undefined || value === null) return '';
  return String(value).trim();
};