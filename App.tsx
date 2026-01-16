import React, { useState } from 'react';
import { Step, UploadedFile, CalculationResult, BomItem, InventoryItem, PlanItem } from './types';
import { StepIndicator } from './components/StepIndicator';
import { FileUploader } from './components/FileUploader';
import { PlanConfigurator } from './components/PlanConfigurator';
import { ResultsDashboard } from './components/ResultsDashboard';
import { parseExcelDate, parseNumber, normalizeId } from './utils/excelHelper';

const App: React.FC = () => {
  const [currentStep, setStep] = useState<Step>(Step.BOM_UPLOAD);
  
  // Data Storage
  const [bomFiles, setBomFiles] = useState<UploadedFile[]>([]);
  const [inventoryFiles, setInventoryFiles] = useState<UploadedFile[]>([]);
  const [planFiles, setPlanFiles] = useState<UploadedFile[]>([]);
  
  // Calculation Results
  const [results, setResults] = useState<CalculationResult[]>([]);

  // ---- Logic Core ----

  const performCalculation = (anchorDateStr: string, startDateStr: string, endDateStr: string) => {
    try {
      const anchorDate = new Date(anchorDateStr);
      const start = new Date(startDateStr);
      const end = new Date(endDateStr);
      // Normalize times to start of day for accurate comparison
      anchorDate.setHours(0,0,0,0);
      start.setHours(0,0,0,0);
      end.setHours(23,59,59,999);

      // 1. Process Plan Data (Matrix Logic)
      const productDemand: Record<string, number> = {}; // ProductID -> Total Qty
      
      planFiles.forEach(file => {
        const dateStartIdx = file.mapping['dateStart'];
        const prodIdx = file.mapping['productId'];
        
        file.data.forEach((row, rowIndex) => {
           const rawProd = row[prodIdx];
           const prodIdStr = normalizeId(rawProd);

           // Filter: "Product Code column has only numbers" (Pure numeric check)
           if (!/^\d+$/.test(prodIdStr)) return;

           // Iterate columns starting from dateStartIdx
           // Logic: colIndex - dateStartIdx = days offset from anchorDate
           for (let c = dateStartIdx; c < row.length; c++) {
               // Check for Total/Sum column to skip
               const colHeader = file.columns.find(col => col.index === c)?.name || '';
               if (['total', 'sum', '合计', '总计', '小计'].some(k => colHeader.toLowerCase().includes(k))) {
                   continue;
               }

               // Calculate date for this column
               const offsetDays = c - dateStartIdx;
               const colDate = new Date(anchorDate);
               colDate.setDate(anchorDate.getDate() + offsetDays);

               // Check if date is within range
               if (colDate >= start && colDate <= end) {
                   const qty = parseNumber(row[c]);
                   if (qty > 0) {
                       if (!productDemand[prodIdStr]) productDemand[prodIdStr] = 0;
                       productDemand[prodIdStr] += qty;
                   }
               }
           }
        });
      });

      console.log("Calculated Product Demand:", productDemand);

      // 2. Process BOM Data: Explode Product Demand into Component Demand
      const componentDemand: Record<string, number> = {}; // ComponentID -> Total Needed

      // Create a lookup for BOM: ParentID -> List of {ChildId, Qty}
      const bomMap: Record<string, { childId: string; qty: number }[]> = {};
      
      bomFiles.forEach(file => {
          const parentIdx = file.mapping['parentId'];
          const childIdx = file.mapping['childId'];
          const qtyIdx = file.mapping['qty'];

          file.data.forEach(row => {
              const pId = normalizeId(row[parentIdx]);
              const cId = normalizeId(row[childIdx]);
              const qty = parseNumber(row[qtyIdx]);

              if (pId && cId) {
                  if (!bomMap[pId]) bomMap[pId] = [];
                  bomMap[pId].push({ childId: cId, qty });
              }
          });
      });

      // Calculate Total Demand: Demand = PlanQty * BomQty
      let matchedProducts = 0;
      Object.entries(productDemand).forEach(([prodId, neededQty]) => {
          const components = bomMap[prodId];
          if (components) {
              matchedProducts++;
              components.forEach(comp => {
                  if (!componentDemand[comp.childId]) componentDemand[comp.childId] = 0;
                  componentDemand[comp.childId] += (comp.qty * neededQty);
              });
          }
      });
      
      console.log(`Matched ${matchedProducts} products with BOM.`);

      // 3. Process Inventory: Sum up stock
      const inventoryMap: Record<string, { qty: number; name: string }> = {};

      inventoryFiles.forEach(file => {
          const idIdx = file.mapping['itemId'];
          const qtyIdx = file.mapping['stockQty'];
          const nameIdx = file.mapping['itemName'];

          file.data.forEach(row => {
              const itemId = normalizeId(row[idIdx]);
              if (!itemId) return;

              const qty = parseNumber(row[qtyIdx]);
              const name = String(row[nameIdx] || '');

              if (!inventoryMap[itemId]) {
                  inventoryMap[itemId] = { qty: 0, name: name };
              }
              inventoryMap[itemId].qty += qty;
              // Update name if current is empty and new is not
              if (!inventoryMap[itemId].name && name) inventoryMap[itemId].name = name;
          });
      });

      // 4. Compare and Generate Results
      const finalResults: CalculationResult[] = [];
      const allItemIds = new Set([...Object.keys(componentDemand), ...Object.keys(inventoryMap)]);

      allItemIds.forEach(id => {
          const demand = componentDemand[id] || 0;
          const stock = inventoryMap[id]?.qty || 0;
          const name = inventoryMap[id]?.name || '未知名称'; 

          if (demand === 0 && stock === 0) return;

          const balance = stock - demand;
          let status: 'SURPLUS' | 'SHORTAGE' | 'BALANCED' = 'BALANCED';
          if (balance < 0) status = 'SHORTAGE';
          if (balance > 0) status = 'SURPLUS';

          finalResults.push({
              childId: id,
              childName: name,
              totalDemand: demand,
              currentStock: stock,
              balance: balance,
              status: status
          });
      });

      setResults(finalResults);
      setStep(Step.CALCULATION);

    } catch (e) {
      console.error("Calculation Error", e);
      alert("计算过程中发生错误，请检查数据格式。");
    }
  };


  // ---- Render Helpers ----

  const renderContent = () => {
    switch (currentStep) {
      case Step.BOM_UPLOAD:
        return (
          <FileUploader 
            title="BOM 表上传"
            description="请上传包含父项编码、子件编码及数量的Excel文件。"
            files={bomFiles}
            setFiles={setBomFiles}
            fields={[
              { key: 'parentId', label: '父项编码', required: true, description: '成品的唯一编码' },
              { key: 'childId', label: '子件编码', required: true, description: '原材料/组件的编码' },
              { key: 'qty', label: '数量', required: true, description: '每个父项所需的子件数量' }
            ]}
            onNext={() => setStep(Step.INVENTORY_UPLOAD)}
          />
        );
      case Step.INVENTORY_UPLOAD:
        return (
          <FileUploader 
            title="库存表上传"
            description="请上传当前库存快照。"
            files={inventoryFiles}
            setFiles={setInventoryFiles}
            fields={[
              { key: 'itemId', label: '物料编码', required: true },
              { key: 'stockQty', label: '库存数量', required: true },
              { key: 'itemName', label: '物料名称', required: true }
            ]}
            onNext={() => setStep(Step.PLAN_UPLOAD)}
          />
        );
      case Step.PLAN_UPLOAD:
        return (
          <div className="space-y-8">
            <FileUploader 
              title="生产计划表上传"
              description="请上传包含排产日期的计划表。"
              files={planFiles}
              setFiles={setPlanFiles}
              fields={[
                { key: 'dateStart', label: '日期开始列', required: true, description: '排产数量开始的第一列' },
                { key: 'productId', label: '成品编码', required: true, description: '需要生产的成品编码' }
              ]}
              onNext={() => {}} // Not used here, button hidden by custom logic below
            />
            
            {planFiles.length > 0 && planFiles.every(f => f.mapping['dateStart'] !== undefined && f.mapping['productId'] !== undefined) && (
               <PlanConfigurator 
                  onCalculate={performCalculation}
                  onBack={() => setStep(Step.INVENTORY_UPLOAD)}
               />
            )}
          </div>
        );
      case Step.CALCULATION:
        return (
          <ResultsDashboard 
            results={results} 
            onReset={() => {
               setResults([]);
               setStep(Step.BOM_UPLOAD);
               setBomFiles([]);
               setInventoryFiles([]);
               setPlanFiles([]);
            }}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      {/* Header */}
      <header className="bg-slate-900 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <h1 className="text-2xl font-bold tracking-tight">🏭 仓库物料统计系统 (WMS Calculator)</h1>
          <p className="text-slate-400 text-sm mt-1">基于BOM、库存和排产计划的智能物料需求计算工具</p>
        </div>
      </header>

      {/* Steps */}
      <StepIndicator currentStep={currentStep} setStep={(s) => {
         // Only allow going back, not forward without validation
         if (s < currentStep) setStep(s);
      }} />

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8 pb-20">
        {renderContent()}
      </main>
      
      <footer className="bg-white border-t border-slate-200 mt-auto py-6 text-center text-slate-400 text-sm">
        <p>&copy; {new Date().getFullYear()} Warehouse Material Calc. Local Processing Only.</p>
      </footer>
    </div>
  );
};

export default App;