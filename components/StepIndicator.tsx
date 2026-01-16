import React from 'react';
import { Step } from '../types';
import { Database, Archive, Calendar, Calculator } from 'lucide-react';

interface Props {
  currentStep: Step;
  setStep: (step: Step) => void;
}

export const StepIndicator: React.FC<Props> = ({ currentStep, setStep }) => {
  const steps = [
    { id: Step.BOM_UPLOAD, label: '1. BOM表上传', icon: Database },
    { id: Step.INVENTORY_UPLOAD, label: '2. 库存表上传', icon: Archive },
    { id: Step.PLAN_UPLOAD, label: '3. 计划表上传', icon: Calendar },
    { id: Step.CALCULATION, label: '4. 统计结果', icon: Calculator },
  ];

  return (
    <div className="w-full bg-white shadow-sm border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          {steps.map((step, index) => {
            const isActive = currentStep === step.id;
            const isCompleted = currentStep > step.id;
            const Icon = step.icon;

            return (
              <div 
                key={step.id} 
                className={`flex flex-col items-center flex-1 cursor-pointer transition-colors ${
                  isActive ? 'text-blue-600' : isCompleted ? 'text-green-600' : 'text-slate-400'
                }`}
                onClick={() => isCompleted && setStep(step.id)}
              >
                <div className={`
                  w-10 h-10 rounded-full flex items-center justify-center mb-2 border-2
                  ${isActive ? 'border-blue-600 bg-blue-50' : isCompleted ? 'border-green-600 bg-green-50' : 'border-slate-200 bg-slate-50'}
                `}>
                  <Icon size={20} />
                </div>
                <span className="text-xs font-semibold hidden md:block">{step.label}</span>
                {index < steps.length - 1 && (
                  <div className={`hidden md:block absolute h-0.5 w-full bg-slate-200 -z-10`} style={{left: '50%', width: '100%'}}></div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};