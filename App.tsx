import React, { useState, useRef } from 'react';
import { Sparkles, X, Loader2, Link, Globe, ArrowRight, Database, AlertCircle, Camera, Code, PlusCircle } from 'lucide-react';
import { analyzeBenefits } from './services/geminiService';
import { AnalysisView } from './components/AnalysisView';
import { UsersAdminSection } from './components/UsersAdminSection';
import { ScrapedBenefit } from './types';

type Tab = 'url' | 'text' | 'image';

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('url');
  
  // Inputs
  const [urlInput, setUrlInput] = useState('');
  const [inputText, setInputText] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  
  // State
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<ScrapedBenefit[] | null>(null);
  const [benefitsDraft, setBenefitsDraft] = useState<ScrapedBenefit[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [lastTabUsed, setLastTabUsed] = useState<Tab>('url');
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError("File size too large. Please upload an image under 5MB.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
        setError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyze = async () => {
    let hasContent = false;
    if (activeTab === 'url' && urlInput.trim()) hasContent = true;
    if (activeTab === 'text' && inputText.trim()) hasContent = true;
    if (activeTab === 'image' && selectedImage) hasContent = true;

    if (!hasContent) {
      setError("Please provide input for the selected tab.");
      return;
    }

    setIsLoading(true);
    setError(null);
    setLastTabUsed(activeTab);

    try {
      const payload = {
        url: activeTab === 'url' ? urlInput : undefined,
        text: activeTab === 'text' ? inputText : undefined,
        imageBase64: activeTab === 'image' ? (selectedImage || undefined) : undefined
      };

      const data = await analyzeBenefits(payload);
      
      if (data.length === 0) {
        throw new Error("No benefits found. If using URL, try 'Text / HTML Source' mode or 'Image / OCR' mode.");
      }

      setBenefitsDraft(data);
      setResult(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Scraping failed.");
    } finally {
      setIsLoading(false);
    }
  };

  const loadLaBancaria = () => {
    setActiveTab('url');
    setUrlInput('https://labancaria.org/beneficios/');
    setError(null);
  };

  const loadTurismoBancaria = () => {
    setActiveTab('url');
    setUrlInput('https://www.instagram.com/turismobancaria/');
    setError(null);
  };

  const startManualEntry = () => {
    setResult(benefitsDraft);
    setError(null);
  };

  const reset = () => {
    setResult(null);
    setError(null);
  };

  if (result) {
    return (
      <div className="min-h-screen bg-slate-50 p-4 md:p-8">
        <nav className="max-w-7xl mx-auto mb-8 flex justify-between items-center">
          <div className="flex items-center gap-2 font-bold text-xl text-indigo-600 cursor-pointer" onClick={reset}>
            <Database className="w-6 h-6" />
            <span>ScraperTool</span>
          </div>
          <button onClick={reset} className="text-sm font-medium text-slate-500 hover:text-slate-800">
            &larr; Back to Scraper
          </button>
        </nav>
        <AnalysisView initialData={result} onDataChange={setBenefitsDraft} onReset={reset} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900">
      {/* Navbar */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-xl text-indigo-600">
            <Database className="w-6 h-6" />
            <span>ScraperTool</span>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 py-12 flex flex-col">
        <div className="text-center mb-10">
          <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 tracking-tight mb-4">
            AI Benefit Scraper & Cleaner
          </h1>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            Extract structured data (JSON) from websites like "La Bancaria", HTML source code, or screenshots.
          </p>
        </div>

        {/* Featured Preset */}
        <div className="mb-8 flex flex-wrap justify-center gap-3">
          <button 
            onClick={loadLaBancaria}
            className="group relative bg-white pl-4 pr-10 py-3 rounded-full shadow-sm border border-indigo-100 hover:border-indigo-300 hover:shadow-md transition-all flex items-center gap-3"
          >
            <span className="bg-indigo-100 text-indigo-700 p-1.5 rounded-full">
              <Globe className="w-4 h-4" />
            </span>
            <div className="text-left">
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wide">Quick Start</p>
              <p className="text-sm font-bold text-slate-900">Scrape "La Bancaria"</p>
            </div>
            <ArrowRight className="absolute right-4 w-4 h-4 text-slate-300 group-hover:text-indigo-600 transition-colors" />
          </button>
          <button
            onClick={loadTurismoBancaria}
            className="group relative bg-white pl-4 pr-10 py-3 rounded-full shadow-sm border border-rose-100 hover:border-rose-300 hover:shadow-md transition-all flex items-center gap-3"
          >
            <span className="bg-rose-100 text-rose-700 p-1.5 rounded-full">
              <Globe className="w-4 h-4" />
            </span>
            <div className="text-left">
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wide">Quick Start</p>
              <p className="text-sm font-bold text-slate-900">Turismo Bancaria</p>
            </div>
            <ArrowRight className="absolute right-4 w-4 h-4 text-slate-300 group-hover:text-rose-600 transition-colors" />
          </button>
          <button
            onClick={startManualEntry}
            className="group relative bg-white pl-4 pr-10 py-3 rounded-full shadow-sm border border-emerald-100 hover:border-emerald-300 hover:shadow-md transition-all flex items-center gap-3"
          >
            <span className="bg-emerald-100 text-emerald-700 p-1.5 rounded-full">
              <PlusCircle className="w-4 h-4" />
            </span>
            <div className="text-left">
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wide">Manual</p>
              <p className="text-sm font-bold text-slate-900">Agregar beneficios</p>
            </div>
            <ArrowRight className="absolute right-4 w-4 h-4 text-slate-300 group-hover:text-emerald-600 transition-colors" />
          </button>
        </div>

        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
          
          {/* Tabs */}
          <div className="flex border-b border-slate-200 bg-slate-50/50">
            <button
              onClick={() => setActiveTab('url')}
              className={`flex-1 py-4 text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                activeTab === 'url' ? 'bg-white text-indigo-600 border-t-2 border-t-indigo-600 border-b-white -mb-px' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Link className="w-4 h-4" />
              URL Scraper
            </button>
            <button
              onClick={() => setActiveTab('text')}
              className={`flex-1 py-4 text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                activeTab === 'text' ? 'bg-white text-indigo-600 border-t-2 border-t-indigo-600 border-b-white -mb-px' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Code className="w-4 h-4" />
              Text / HTML Source
            </button>
            <button
              onClick={() => setActiveTab('image')}
              className={`flex-1 py-4 text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                activeTab === 'image' ? 'bg-white text-indigo-600 border-t-2 border-t-indigo-600 border-b-white -mb-px' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Camera className="w-4 h-4" />
              Image / OCR
            </button>
          </div>

          <div className="p-6 md:p-8 min-h-[250px] flex flex-col justify-center">
            
            {/* URL Input */}
            {activeTab === 'url' && (
              <div className="space-y-4 animate-fade-in">
                <label className="block text-sm font-medium text-slate-700">
                  Target Website
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Globe className="h-5 w-5 text-slate-400" />
                  </div>
                  <input
                    type="url"
                    className="block w-full pl-10 pr-4 py-3 border-slate-200 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm shadow-sm"
                    placeholder="https://labancaria.org/beneficios/"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                  />
                </div>
                {urlInput.includes('labancaria.org') && (
                    <div className="bg-amber-50 text-amber-800 text-xs p-3 rounded-lg flex items-start gap-2 border border-amber-200">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <div>
                            <span className="font-bold block mb-1">Local snapshot enabled</span>
                            This URL is parsed directly from the saved La Bancaria benefits page, without Google Search.
                        </div>
                    </div>
                )}
                {urlInput.toLowerCase().includes('instagram.com/turismobancaria') && (
                    <div className="bg-rose-50 text-rose-800 text-xs p-3 rounded-lg flex items-start gap-2 border border-rose-200">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <div>
                            <span className="font-bold block mb-1">Instagram scraping blocked</span>
                            This profile cannot be scraped directly, so the app will use the La Bancaria benefits page snapshot that links to Turismo Bancaria.
                        </div>
                    </div>
                )}
              </div>
            )}

            {/* Text Input */}
            {activeTab === 'text' && (
              <div className="space-y-2 animate-fade-in">
                <div className="flex justify-between items-center mb-1">
                   <label className="block text-sm font-medium text-slate-700">
                      Paste content
                   </label>
                   <span className="text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded">Supports HTML Source Code</span>
                </div>
                <textarea
                  className="w-full h-[600px] p-4 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all resize-none text-slate-800 placeholder:text-slate-400 font-mono text-xs leading-relaxed"
                  placeholder={`Paste the HTML here. Ensure you copy the <div class="portfolio-wrap"> or <div class="portfolio-items"> container for best results.`}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                />
              </div>
            )}

            {/* Image Input */}
            {activeTab === 'image' && (
              <div 
                onClick={() => fileInputRef.current?.click()}
                className={`animate-fade-in border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center cursor-pointer transition-all h-48 ${selectedImage ? 'border-indigo-500 bg-indigo-50' : 'border-slate-300 hover:border-indigo-400 hover:bg-slate-50'}`}
              >
                <input 
                  type="file" 
                  className="hidden" 
                  ref={fileInputRef} 
                  accept="image/*"
                  onChange={handleImageUpload} 
                />
                
                {selectedImage ? (
                  <div className="relative w-full flex flex-col items-center">
                    <img src={selectedImage} alt="Preview" className="h-32 object-contain rounded-lg shadow-sm" />
                    <button 
                      onClick={(e) => { e.stopPropagation(); setSelectedImage(null); }}
                      className="absolute -top-2 -right-2 bg-rose-500 text-white p-1 rounded-full shadow-md hover:bg-rose-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                    <p className="mt-2 text-sm text-indigo-700 font-medium">Image loaded</p>
                  </div>
                ) : (
                  <div className="text-center">
                    <div className="mx-auto bg-indigo-100 w-10 h-10 rounded-full flex items-center justify-center mb-3 text-indigo-600">
                      <Camera className="w-5 h-5" />
                    </div>
                    <p className="text-sm font-medium text-slate-900">Upload screenshot for OCR</p>
                    <p className="text-xs text-slate-400 mt-1">Good for scraping visual grids</p>
                  </div>
                )}
              </div>
            )}

            {error && (
              <div className="mt-4 bg-rose-50 border border-rose-100 text-rose-600 p-4 rounded-lg text-sm flex items-start gap-2 animate-in slide-in-from-top-2">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <div>
                    <span className="font-bold block mb-1">Scraping Issue</span> 
                    {error}
                </div>
              </div>
            )}
          </div>
          
          <div className="bg-slate-50 p-6 border-t border-slate-100">
             <button
              onClick={handleAnalyze}
              disabled={isLoading}
              className={`w-full py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-2 shadow-lg transition-all ${
                isLoading
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  : 'bg-slate-900 text-white hover:bg-slate-800 hover:shadow-xl hover:-translate-y-0.5'
              }`}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  {activeTab === 'url' ? 'Searching & Scraping...' : 'Processing...'}
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5 text-indigo-300" />
                  {activeTab === 'url' ? 'Search for Benefits' : (activeTab === 'text' ? 'Parse Text/HTML' : 'Run OCR on Image')}
                </>
              )}
            </button>
          </div>
        </div>

        <UsersAdminSection />

        <p className="text-center text-slate-400 text-sm mt-8">
          Powered by Gemini 2.5 Flash + Local HTML Parsing.
        </p>
      </main>
    </div>
  );
}

export default App;
