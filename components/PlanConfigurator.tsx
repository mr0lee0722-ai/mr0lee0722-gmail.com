import React, { useState } from 'react';
import { Play } from 'lucide-react';

interface Props {
  onCalculate: (anchorDate: string, startDate: string, endDate: string) => void;
  onBack: () => void;
}

export const PlanConfigurator: React.FC<Props> = ({ onCalculate, onBack }) => {
  const today = new Date().toISOString().split('T')[0];
  const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  // anchorDate: The date corresponding to the first selected column in the Plan file
  const [anchorDate, setAnchorDate] = useState(today);
  
  // Statistic Range
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(nextMonth);

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in bg-white p-8 rounded-lg shadow-md border border-slate-200 mt-8">
      <div className="text-center mb-8">
         <h2 className="text-2xl font-bold text-slate-800">统计配置</h2>
         <p className="text-slate-500 mt-2">请配置计划表的日期基准及统计范围</p>
      </div>

      <div className="bg-amber-50 p-4 rounded-md border border-amber-200 mb-6">
          <h3 className="font-bold text-amber-800 text-sm mb-2">📅 计划表日期基准 (Anchor)</h3>
          <p className="text-xs text-amber-700 mb-3">
              由于Excel格式各异，请指定您在计划表中选择的<b>“日期开始”那一列</b>对应的是哪一天。<br/>
              系统将从此列开始，假设后续每一列代表连续的下一天 (忽略表头日期)。
          </p>
          <div className="flex items-center gap-3">
              <label className="text-sm font-medium text-amber-900 whitespace-nowrap">第一列日期:</label>
              <input 
                type="date" 
                value={anchorDate}
                onChange={(e) => setAnchorDate(e.target.value)}
                className="flex-1 px-3 py-2 border border-amber-300 rounded-md focus:ring-2 focus:ring-amber-500 focus:outline-none bg-white"
              />
          </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">统计开始日期</label>
          <input 
            type="date" 
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full px-4 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">统计结束日期</label>
          <input 
            type="date" 
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full px-4 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="bg-blue-50 p-4 rounded-md text-sm text-blue-800 mt-4">
        <strong>注意:</strong> 系统将仅统计“成品编码”为纯数字的行。如果计划表包含“合计”列，请确保其表头包含“合计”或“Total”字样以便自动排除。
      </div>

      <div className="flex justify-between items-center pt-6 mt-4 border-t border-slate-100">
        <button 
           onClick={onBack}
           className="px-6 py-2 text-slate-600 hover:bg-slate-100 rounded-md transition-colors"
        >
            返回上一步
        </button>
        <button 
           onClick={() => onCalculate(anchorDate, startDate, endDate)}
           className="flex items-center gap-2 px-8 py-3 bg-blue-600 text-white rounded-lg shadow-lg hover:bg-blue-700 hover:shadow-xl transition-all font-bold"
        >
            <Play size={20} /> 开始统计
        </button>
      </div>
    </div>
  );
};