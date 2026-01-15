
import React from 'react';
import { ScrapedBenefit, CATEGORIES, PROVINCES } from '../types';
import { Trash2, ExternalLink, Image as ImageIcon, MapPin, Tag, Building2 } from 'lucide-react';

interface BenefitCardProps {
  benefit: ScrapedBenefit;
  onChange: (updated: ScrapedBenefit) => void;
  onDelete: () => void;
}

export const BenefitCard: React.FC<BenefitCardProps> = ({ benefit, onChange, onDelete }) => {
  
  const handleChange = (field: keyof ScrapedBenefit, value: string) => {
    onChange({ ...benefit, [field]: value });
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-4 flex flex-col sm:flex-row gap-4 group hover:border-indigo-300 transition-all">
      
      {/* Columna de Imagen */}
      <div className="shrink-0 flex flex-col gap-2">
        <div className="w-full sm:w-48 h-48 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden relative">
            {benefit.imageUrl ? (
                <img src={benefit.imageUrl} alt="Preview" className="w-full h-full object-cover" />
            ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-300">
                    <ImageIcon className="w-12 h-12" />
                </div>
            )}
        </div>
        <input 
            type="text"
            placeholder="URL de la imagen"
            value={benefit.imageUrl}
            onChange={(e) => handleChange('imageUrl', e.target.value)}
            className="w-full text-[10px] text-slate-600 border border-slate-200 rounded px-2 py-1.5 focus:border-indigo-500 bg-white shadow-sm"
        />
      </div>

      {/* Columna de Información */}
      <div className="flex-1 space-y-3 min-w-0">
        <div className="flex justify-between items-start gap-2">
            <div className="flex-1">
                <label className="block text-[10px] font-bold text-slate-400 mb-0.5 uppercase tracking-wider">Título del Beneficio</label>
                <input 
                    type="text" 
                    value={benefit.title} 
                    onChange={(e) => handleChange('title', e.target.value)}
                    className="w-full text-base font-bold text-slate-900 border-b border-dashed border-slate-300 focus:border-indigo-500 px-0 py-1 bg-transparent placeholder:text-slate-300 focus:outline-none"
                    placeholder="Nombre del comercio"
                />
            </div>
            <button 
                onClick={onDelete} 
                className="text-slate-300 hover:text-rose-500 transition-colors p-1 hover:bg-rose-50 rounded-lg"
                title="Eliminar beneficio"
            >
                <Trash2 className="w-5 h-5" />
            </button>
        </div>
        
        {/* URL del Beneficio */}
        <div>
            <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase flex items-center gap-1 tracking-wider">
                <ExternalLink className="w-3 h-3" /> Enlace del Beneficio
            </label>
            <div className="flex gap-2">
                <input 
                    type="text"
                    value={benefit.url}
                    onChange={(e) => handleChange('url', e.target.value)}
                    className="flex-1 text-xs text-indigo-700 border border-slate-200 rounded-lg px-3 py-2 focus:border-indigo-500 bg-white shadow-sm font-medium"
                    placeholder="https://..."
                />
                <a href={benefit.url} target="_blank" rel="noreferrer" className="p-2 bg-slate-50 border border-slate-200 rounded-lg hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 text-slate-500 transition-all">
                    <ExternalLink className="w-4 h-4" />
                </a>
            </div>
        </div>

        {/* Categoría, Ciudad y Provincia */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase flex items-center gap-1 tracking-wider">
                    <Tag className="w-3 h-3" /> Categoría
                </label>
                <select 
                    value={benefit.category}
                    onChange={(e) => handleChange('category', e.target.value)}
                    className="w-full text-xs font-bold text-slate-800 border border-slate-200 rounded-lg px-2 py-2 focus:border-indigo-500 bg-white shadow-sm cursor-pointer hover:border-slate-300"
                >
                    {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                </select>
            </div>

            <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase flex items-center gap-1 tracking-wider">
                    <Building2 className="w-3 h-3" /> Ciudad
                </label>
                <input 
                    type="text"
                    placeholder="Ej: Villa Gesell"
                    value={benefit.city}
                    onChange={(e) => handleChange('city', e.target.value)}
                    className="w-full text-xs font-bold text-slate-800 border border-slate-200 rounded-lg px-3 py-2 focus:border-indigo-500 bg-white shadow-sm placeholder:text-slate-300"
                />
            </div>

            <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase flex items-center gap-1 tracking-wider">
                    <MapPin className="w-3 h-3" /> Provincia
                </label>
                <select 
                    value={benefit.province}
                    onChange={(e) => handleChange('province', e.target.value)}
                    className="w-full text-xs font-bold text-slate-800 border border-slate-200 rounded-lg px-2 py-2 focus:border-indigo-500 bg-white shadow-sm cursor-pointer hover:border-slate-300"
                >
                    {PROVINCES.map(prov => <option key={prov} value={prov}>{prov}</option>)}
                </select>
            </div>
        </div>

        {/* Footer de la tarjeta con ID */}
        <div className="pt-1">
             <div className="text-[9px] font-mono text-slate-400 truncate bg-slate-50 px-2 py-1 rounded border border-slate-100 inline-block max-w-full">
                ID: {benefit.id}
             </div>
        </div>
      </div>
    </div>
  );
};
