import React, { useState, useRef } from 'react';
import { Upload, X, FileSpreadsheet, AlertCircle, CheckCircle, Table as TableIcon, MousePointerClick, Check } from 'lucide-react';
import { UploadedFile, ExcelColumn } from '../types';
import { readExcelFile, detectColumns } from '../utils/excelHelper';

interface FieldDefinition {
  key: string;
  label: string;
  required: boolean;
  description?: string;
  color?: string; // Color for UI highlighting
}

interface Props {
  title: string;
  description: string;
  files: UploadedFile[];
  setFiles: React.Dispatch<React.SetStateAction<UploadedFile[]>>;
  fields: FieldDefinition[];
  onNext: () => void;
}

// Assign default colors if not provided
const DEFAULT_COLORS = ['bg-blue-100 border-blue-300 text-blue-800', 'bg-green-100 border-green-300 text-green-800', 'bg-purple-100 border-purple-300 text-purple-800'];
const DEFAULT_HEADER_COLORS = ['bg-blue-50', 'bg-green-50', 'bg-purple-50'];

export const FileUploader: React.FC<Props> = ({ 
  title, 
  description, 
  files, 
  setFiles, 
  fields,
  onNext 
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Track which field is currently being picked: { fileId, fieldKey }
  const [selectionState, setSelectionState] = useState<{ fileId: string, fieldKey: string } | null>(null);

  // augment fields with colors
  const coloredFields = fields.map((f, i) => ({
      ...f,
      colorClass: f.color || DEFAULT_COLORS[i % DEFAULT_COLORS.length],
      headerClass: DEFAULT_HEADER_COLORS[i % DEFAULT_HEADER_COLORS.length]
  }));

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setLoading(true);
      setError(null);
      try {
        const newFileObj = e.target.files[0];
        const { sheetNames, allSheets, defaultSheet } = await readExcelFile(newFileObj);
        
        const currentData = allSheets[defaultSheet] || [];
        const columns = detectColumns(currentData);

        // Auto-map based on name similarity
        const initialMapping: Record<string, number> = {};
        fields.forEach(field => {
            const match = columns.find(c => c.name.includes(field.label) || field.label.includes(c.name));
            if(match) {
                initialMapping[field.key] = match.index;
            }
        });

        const newUploadedFile: UploadedFile = {
            id: Math.random().toString(36).substr(2, 9),
            name: newFileObj.name,
            sheets: sheetNames,
            selectedSheet: defaultSheet,
            allSheets: allSheets,
            data: currentData,
            columns: columns,
            mapping: initialMapping
        };

        setFiles(prev => [...prev, newUploadedFile]);

      } catch (err) {
        setError('解析Excel文件失败，请检查文件格式。');
        console.error(err);
      } finally {
        setLoading(false);
        if(fileInputRef.current) fileInputRef.current.value = '';
      }
    }
  };

  const removeFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
    if (selectionState?.fileId === id) setSelectionState(null);
  };

  const handleSheetChange = (fileId: string, sheetName: string) => {
      setFiles(prev => prev.map(f => {
          if (f.id !== fileId) return f;
          
          const newData = f.allSheets[sheetName] || [];
          const newColumns = detectColumns(newData);
          
          // Re-run auto-mapping on sheet change
          const newMapping: Record<string, number> = {};
           fields.forEach(field => {
            const match = newColumns.find(c => c.name.includes(field.label) || field.label.includes(c.name));
            if(match) {
                newMapping[field.key] = match.index;
            }
        });

          return { 
              ...f, 
              selectedSheet: sheetName,
              data: newData,
              columns: newColumns,
              mapping: newMapping 
          };
      }));
  };
  
  const updateMapping = (fileId: string, colIndex: number) => {
      if (!selectionState || selectionState.fileId !== fileId) return;

      setFiles(prev => prev.map(f => {
          if (f.id !== fileId) return f;
          return {
              ...f,
              mapping: { ...f.mapping, [selectionState.fieldKey]: colIndex }
          };
      }));
      
      // Auto-advance to next empty required field? 
      // Optional: For now, just clear selection to allow user to review. 
      // Or we can find the next unmapped required field.
      const currentFile = files.find(f => f.id === fileId);
      if (currentFile) {
        const nextField = fields.find(f => f.required && (currentFile.mapping[f.key] === undefined) && f.key !== selectionState.fieldKey);
        if (nextField) {
            setSelectionState({ fileId, fieldKey: nextField.key });
            return;
        }
      }

      setSelectionState(null);
  };

  const toggleSelectionMode = (fileId: string, fieldKey: string) => {
      if (selectionState?.fileId === fileId && selectionState?.fieldKey === fieldKey) {
          setSelectionState(null); // Toggle off
      } else {
          setSelectionState({ fileId, fieldKey });
      }
  };

  const validate = () => {
      if (files.length === 0) return false;
      for(const file of files) {
          for(const field of fields) {
              if (field.required && (file.mapping[field.key] === undefined || file.mapping[field.key] < 0)) {
                  return false;
              }
          }
      }
      return true;
  };

  const formatCellValue = (val: any): string => {
      if (val instanceof Date) {
          return `${val.getFullYear()}/${val.getMonth() + 1}/${val.getDate()}`;
      }
      return val !== undefined && val !== null ? String(val) : '';
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200">
        <div className="flex justify-between items-start mb-6">
            <div>
                <h2 className="text-xl font-bold text-slate-800 mb-2">{title}</h2>
                <p className="text-slate-500">{description}</p>
            </div>
             <div className="flex items-center gap-4">
                <input 
                    type="file" 
                    accept=".xlsx, .xls, .csv" 
                    ref={fileInputRef}
                    onChange={handleFileSelect}
                    className="hidden" 
                />
                <button 
                    onClick={() => fileInputRef.current?.click()}
                    disabled={loading}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 shadow-sm"
                >
                    <Upload size={18} />
                    {loading ? '解析中...' : '添加 Excel 文件'}
                </button>
            </div>
        </div>
        {error && <div className="mb-4 p-3 bg-red-50 text-red-600 rounded-md border border-red-200 flex items-center gap-2"><AlertCircle size={16}/> {error}</div>}

        {/* File List */}
        <div className="space-y-10">
            {files.map((file) => (
                <div key={file.id} className="border border-slate-300 rounded-lg bg-white overflow-hidden shadow-sm">
                    {/* Header */}
                    <div className="bg-slate-50 p-4 border-b border-slate-200 flex justify-between items-center">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-green-100 text-green-700 rounded-lg">
                                <FileSpreadsheet size={20} />
                            </div>
                            <span className="font-semibold text-slate-800">{file.name}</span>
                        </div>
                        <button onClick={() => removeFile(file.id)} className="text-slate-400 hover:text-red-500 transition-colors">
                            <X size={20} />
                        </button>
                    </div>

                    {/* Sheet Tabs */}
                    <div className="flex overflow-x-auto border-b border-slate-200 bg-white">
                        {file.sheets.map(sheet => (
                            <button
                                key={sheet}
                                onClick={() => handleSheetChange(file.id, sheet)}
                                className={`px-4 py-2 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                                    file.selectedSheet === sheet 
                                    ? 'border-blue-500 text-blue-600 bg-blue-50/50' 
                                    : 'border-transparent text-slate-500 hover:bg-slate-50'
                                }`}
                            >
                                {sheet}
                            </button>
                        ))}
                    </div>

                    {/* Mapping Toolbar & Data Preview */}
                    <div className="p-4">
                        {/* Interactive Field Chips */}
                        <div className="mb-4 p-4 bg-slate-50 rounded-lg border border-slate-200">
                             <div className="text-sm font-bold text-slate-700 mb-3 flex items-center gap-2">
                                <MousePointerClick size={16}/> 
                                <span className="text-slate-800">点击下方标签，然后在表格中点击对应列进行绑定：</span>
                             </div>
                             
                             <div className="flex flex-wrap gap-3">
                                 {coloredFields.map(field => {
                                     const mappedColIndex = file.mapping[field.key];
                                     const mappedCol = file.columns.find(c => c.index === mappedColIndex);
                                     const isActive = selectionState?.fileId === file.id && selectionState?.fieldKey === field.key;
                                     const isMapped = mappedCol !== undefined;

                                     return (
                                         <button
                                             key={field.key}
                                             onClick={() => toggleSelectionMode(file.id, field.key)}
                                             className={`
                                                relative flex items-center gap-2 px-3 py-2 rounded-md border text-sm font-medium transition-all
                                                ${isActive 
                                                    ? 'ring-2 ring-offset-1 ring-blue-500 border-blue-500 bg-white shadow-md transform -translate-y-0.5' 
                                                    : isMapped 
                                                        ? `${field.colorClass} bg-opacity-20 border-opacity-50 hover:bg-opacity-30`
                                                        : 'bg-white border-slate-300 text-slate-500 hover:border-slate-400'
                                                }
                                             `}
                                         >
                                             {isMapped && <Check size={14} className="text-current" />}
                                             <span>{field.label} {field.required && '*'}</span>
                                             {isMapped ? (
                                                 <span className="text-xs opacity-70 border-l pl-2 border-current">
                                                     {mappedCol?.name}
                                                 </span>
                                             ) : (
                                                 <span className="text-xs opacity-50 italic border-l pl-2 border-slate-300">未选择</span>
                                             )}
                                             
                                             {/* Active Indicator Pulse */}
                                             {isActive && (
                                                <span className="absolute -top-1 -right-1 flex h-3 w-3">
                                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                                                  <span className="relative inline-flex rounded-full h-3 w-3 bg-blue-500"></span>
                                                </span>
                                             )}
                                         </button>
                                     )
                                 })}
                             </div>
                             {selectionState?.fileId === file.id && (
                                <div className="mt-3 text-xs text-blue-600 animate-pulse flex items-center gap-1">
                                    <MousePointerClick size={12}/> 
                                    正在选择 <strong>{fields.find(f => f.key === selectionState.fieldKey)?.label}</strong> ... 请点击下方表格列头
                                </div>
                             )}
                        </div>

                        {/* Data Table Preview */}
                        <div className={`
                            relative border rounded-md overflow-hidden h-96 flex flex-col transition-colors
                            ${selectionState?.fileId === file.id ? 'border-blue-300 shadow-inner' : 'border-slate-200'}
                        `}>
                             <div className="overflow-auto flex-1">
                                 <table className="w-full text-sm text-left border-collapse relative">
                                     <thead className="sticky top-0 bg-slate-100 z-10 shadow-sm">
                                         <tr>
                                             <th className="p-2 border-b border-r border-slate-200 w-12 text-center text-xs text-slate-400 font-mono bg-slate-50">#</th>
                                             {file.columns.map((col) => {
                                                 const mappedFieldKey = Object.keys(file.mapping).find(key => file.mapping[key] === col.index);
                                                 const fieldDef = coloredFields.find(f => f.key === mappedFieldKey);
                                                 
                                                 const isHoverable = selectionState?.fileId === file.id;
                                                 
                                                 return (
                                                     <th 
                                                        key={col.index} 
                                                        onClick={() => updateMapping(file.id, col.index)}
                                                        className={`
                                                            p-2 border-b border-r border-slate-200 font-medium text-slate-700 min-w-[120px] whitespace-nowrap relative group
                                                            ${fieldDef ? fieldDef.headerClass : 'bg-slate-50'}
                                                            ${isHoverable ? 'cursor-pointer hover:bg-blue-100 hover:text-blue-800' : ''}
                                                        `}
                                                     >
                                                         <div className="flex flex-col gap-1">
                                                            <div className="flex items-center justify-between">
                                                                <span>{col.name}</span>
                                                                {fieldDef && <CheckCircle size={14} className="text-green-600" />}
                                                            </div>
                                                            
                                                            {fieldDef ? (
                                                                <span className={`text-[10px] px-1.5 py-0.5 rounded-full w-fit ${fieldDef.colorClass}`}>
                                                                    {fieldDef.label}
                                                                </span>
                                                            ) : (
                                                                <div className="h-5"></div> /* Spacer to keep alignment */
                                                            )}
                                                         </div>
                                                         
                                                         {/* Hover Overlay for Selection */}
                                                         {isHoverable && (
                                                             <div className="absolute inset-0 bg-blue-500 opacity-0 group-hover:opacity-10 transition-opacity pointer-events-none"></div>
                                                         )}
                                                     </th>
                                                 );
                                             })}
                                         </tr>
                                     </thead>
                                     <tbody>
                                         {file.data.slice(0, 50).map((row, rIdx) => (
                                             <tr key={rIdx} className="hover:bg-slate-50 transition-colors">
                                                 <td className="p-2 border-b border-r border-slate-200 text-center text-xs text-slate-400 font-mono bg-slate-50">{rIdx + 1}</td>
                                                 {file.columns.map((col) => {
                                                      const mappedFieldKey = Object.keys(file.mapping).find(key => file.mapping[key] === col.index);
                                                      const fieldDef = coloredFields.find(f => f.key === mappedFieldKey);
                                                      const cellBg = fieldDef ? fieldDef.headerClass.replace('bg-', 'bg-opacity-30 bg-') : '';

                                                      return (
                                                          <td key={col.index} className={`p-2 border-b border-r border-slate-100 text-slate-600 truncate max-w-[200px] ${cellBg}`}>
                                                              {formatCellValue(row[col.index])}
                                                          </td>
                                                      )
                                                 })}
                                             </tr>
                                         ))}
                                         {file.data.length > 50 && (
                                             <tr>
                                                 <td colSpan={file.columns.length + 1} className="p-4 text-center text-slate-400 text-xs italic bg-slate-50">
                                                     (仅展示前 50 行预览，共 {file.data.length} 行)
                                                 </td>
                                             </tr>
                                         )}
                                         {file.data.length === 0 && (
                                            <tr>
                                                <td colSpan={10} className="p-8 text-center text-slate-400">
                                                    当前工作表无数据
                                                </td>
                                            </tr>
                                         )}
                                     </tbody>
                                 </table>
                             </div>
                        </div>
                    </div>
                </div>
            ))}
        </div>
      </div>

      <div className="flex justify-end pt-4">
         <button
            onClick={onNext}
            disabled={!validate()}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all shadow-md ${
                validate() 
                ? 'bg-blue-600 text-white hover:bg-blue-700 hover:shadow-lg' 
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
         >
             下一步 <CheckCircle size={18} />
         </button>
      </div>
    </div>
  );
};