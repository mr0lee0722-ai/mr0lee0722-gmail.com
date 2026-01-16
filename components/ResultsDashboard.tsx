import React, { useState } from 'react';
import { CalculationResult } from '../types';
import { Download, Search, AlertTriangle, CheckCircle, Package } from 'lucide-react';
import * as XLSX from 'xlsx';

interface Props {
  results: CalculationResult[];
  onReset: () => void;
}

export const ResultsDashboard: React.FC<Props> = ({ results, onReset }) => {
  const [filter, setFilter] = useState<'ALL' | 'SHORTAGE' | 'SURPLUS'>('ALL');
  const [search, setSearch] = useState('');

  const filteredResults = results.filter(r => {
    const matchesSearch = r.childId.toLowerCase().includes(search.toLowerCase()) || 
                          r.childName.toLowerCase().includes(search.toLowerCase());
    if (!matchesSearch) return false;
    
    if (filter === 'SHORTAGE') return r.status === 'SHORTAGE';
    if (filter === 'SURPLUS') return r.status === 'SURPLUS';
    return true;
  });

  const exportToExcel = () => {
    const ws = XLSX.utils.json_to_sheet(results.map(r => ({
      '子件编码': r.childId,
      '物料名称': r.childName,
      '总需求量': r.totalDemand,
      '当前库存': r.currentStock,
      '盈亏数量': r.balance,
      '状态': r.status === 'SHORTAGE' ? '缺料' : r.status === 'SURPLUS' ? '盈余' : '平衡'
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "统计结果");
    XLSX.writeFile(wb, "仓库物料统计报告.xlsx");
  };

  const totalShortageTypes = results.filter(r => r.status === 'SHORTAGE').length;
  const totalShortageQty = results.reduce((acc, r) => r.status === 'SHORTAGE' ? acc + Math.abs(r.balance) : acc, 0);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-lg shadow-sm border border-slate-200 flex items-center gap-4">
           <div className="p-3 bg-red-100 text-red-600 rounded-full">
             <AlertTriangle size={24} />
           </div>
           <div>
             <div className="text-sm text-slate-500">缺料种类</div>
             <div className="text-2xl font-bold text-slate-800">{totalShortageTypes} <span className="text-sm font-normal text-slate-400">项</span></div>
           </div>
        </div>
        <div className="bg-white p-5 rounded-lg shadow-sm border border-slate-200 flex items-center gap-4">
           <div className="p-3 bg-orange-100 text-orange-600 rounded-full">
             <Package size={24} />
           </div>
           <div>
             <div className="text-sm text-slate-500">总缺货数量</div>
             <div className="text-2xl font-bold text-slate-800">{totalShortageQty.toLocaleString()}</div>
           </div>
        </div>
        <div className="bg-white p-5 rounded-lg shadow-sm border border-slate-200 flex items-center gap-4">
           <div className="p-3 bg-blue-100 text-blue-600 rounded-full">
             <CheckCircle size={24} />
           </div>
           <div>
             <div className="text-sm text-slate-500">总物料项数</div>
             <div className="text-2xl font-bold text-slate-800">{results.length}</div>
           </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-200 flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-2 w-full md:w-auto">
          <button 
            onClick={() => setFilter('ALL')}
            className={`px-4 py-2 rounded-md text-sm font-medium ${filter === 'ALL' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            全部
          </button>
          <button 
            onClick={() => setFilter('SHORTAGE')}
            className={`px-4 py-2 rounded-md text-sm font-medium ${filter === 'SHORTAGE' ? 'bg-red-600 text-white' : 'bg-red-50 text-red-600 hover:bg-red-100'}`}
          >
            仅看缺料
          </button>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
           <div className="relative flex-1 md:w-64">
             <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
             <input 
               type="text" 
               placeholder="搜索物料编码或名称..." 
               value={search}
               onChange={(e) => setSearch(e.target.value)}
               className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
             />
           </div>
           <button 
             onClick={exportToExcel}
             className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors text-sm font-medium"
           >
             <Download size={16} /> 导出
           </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 font-medium border-b border-slate-200">
              <tr>
                <th className="px-6 py-3">子件编码</th>
                <th className="px-6 py-3">物料名称</th>
                <th className="px-6 py-3 text-right">总需求量</th>
                <th className="px-6 py-3 text-right">当前库存</th>
                <th className="px-6 py-3 text-right">盈亏数量</th>
                <th className="px-6 py-3 text-center">状态</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredResults.length > 0 ? (
                filteredResults.map((row, idx) => (
                  <tr key={`${row.childId}-${idx}`} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-3 font-medium text-slate-800">{row.childId}</td>
                    <td className="px-6 py-3 text-slate-600">{row.childName || '-'}</td>
                    <td className="px-6 py-3 text-right text-slate-600">{row.totalDemand.toLocaleString()}</td>
                    <td className="px-6 py-3 text-right text-slate-600">{row.currentStock.toLocaleString()}</td>
                    <td className={`px-6 py-3 text-right font-bold ${row.balance < 0 ? 'text-red-600' : 'text-green-600'}`}>
                      {row.balance > 0 ? '+' : ''}{row.balance.toLocaleString()}
                    </td>
                    <td className="px-6 py-3 text-center">
                       <span className={`inline-block px-2 py-1 rounded-full text-xs font-semibold ${
                         row.status === 'SHORTAGE' ? 'bg-red-100 text-red-700' :
                         row.status === 'SURPLUS' ? 'bg-green-100 text-green-700' :
                         'bg-slate-100 text-slate-600'
                       }`}>
                         {row.status === 'SHORTAGE' ? '缺料' : row.status === 'SURPLUS' ? '盈余' : '平衡'}
                       </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                    没有找到符合条件的数据
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex justify-start">
         <button onClick={onReset} className="px-4 py-2 text-slate-500 hover:text-slate-700 underline text-sm">
           重新开始
         </button>
      </div>
    </div>
  );
};