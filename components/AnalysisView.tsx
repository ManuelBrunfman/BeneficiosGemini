
import React, { useState } from 'react';
import { ScrapedBenefit } from '../types';
import { BenefitCard } from './BenefitCard';
import { Download, Plus, RefreshCw } from 'lucide-react';

interface AnalysisViewProps {
  initialData: ScrapedBenefit[];
  onReset: () => void;
}

export const AnalysisView: React.FC<AnalysisViewProps> = ({ initialData, onReset }) => {
  const [benefits, setBenefits] = useState<ScrapedBenefit[]>(initialData);

  const handleUpdate = (index: number, updated: ScrapedBenefit) => {
    const newBenefits = [...benefits];
    newBenefits[index] = updated;
    setBenefits(newBenefits);
  };

  const handleDelete = (index: number) => {
    setBenefits(benefits.filter((_, i) => i !== index));
  };

  const handleAdd = () => {
    setBenefits([{
      id: `manual-${Date.now()}`,
      title: "Nuevo Beneficio",
      url: "https://",
      imageUrl: "",
      category: "Servicios",
      province: "Nacional / Todo el país",
      city: ""
    }, ...benefits]);
  };

  const downloadJSON = () => {
    const jsonString = JSON.stringify(benefits, null, 2);
    const blob = new Blob([jsonString], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "beneficios.json";
    link.click();
  };

  return (
    <div className="max-w-7xl mx-auto pb-20 space-y-6 animate-fade-in">
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 sticky top-0 z-30 flex flex-wrap gap-4 items-center justify-between">
        <div className="flex items-center gap-4">
            <h2 className="text-lg font-bold text-slate-800">Encontrados: {benefits.length}</h2>
            <button onClick={handleAdd} className="flex items-center gap-1.5 text-sm font-medium text-indigo-600 bg-indigo-50 px-3 py-1.5 rounded-lg hover:bg-indigo-100 transition-colors">
                <Plus className="w-4 h-4" /> Agregar
            </button>
        </div>
        <div className="flex items-center gap-3">
             <button onClick={downloadJSON} className="flex items-center gap-2 bg-slate-900 text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-slate-800 shadow-sm transition-all">
                <Download className="w-4 h-4" /> Descargar JSON
            </button>
            <button onClick={onReset} className="flex items-center gap-2 text-slate-500 text-sm font-medium px-4 py-2 hover:text-slate-800">
                <RefreshCw className="w-4 h-4" /> Reiniciar
            </button>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {benefits.map((benefit, index) => (
            <BenefitCard 
                key={benefit.id + index}
                benefit={benefit}
                onChange={(updated) => handleUpdate(index, updated)}
                onDelete={() => handleDelete(index)}
            />
        ))}
      </div>
    </div>
  );
};
