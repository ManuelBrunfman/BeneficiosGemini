
import React, { useEffect, useState } from 'react';
import { ScrapedBenefit } from '../types';
import { BenefitCard } from './BenefitCard';
import { Download, Plus, RefreshCw, UploadCloud } from 'lucide-react';
import { deleteBenefitsCollection, uploadBenefitsToFirestore } from '../services/firestoreUpload';
import { getFirebaseAuth } from '../services/firebaseClient';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, type User } from 'firebase/auth';

interface AnalysisViewProps {
  initialData: ScrapedBenefit[];
  onReset: () => void;
}

export const AnalysisView: React.FC<AnalysisViewProps> = ({ initialData, onReset }) => {
  const [benefits, setBenefits] = useState<ScrapedBenefit[]>(initialData);
  const [uploadState, setUploadState] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');
  const [uploadMessage, setUploadMessage] = useState<string | null>(null);
  const [deleteState, setDeleteState] = useState<'idle' | 'deleting' | 'success' | 'error'>('idle');
  const [deleteMessage, setDeleteMessage] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authWorking, setAuthWorking] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');

  useEffect(() => {
    const auth = getFirebaseAuth();
    const unsub = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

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

  const handleUpload = async () => {
    setDeleteMessage(null);
    if (!authReady) {
      setUploadState('error');
      setUploadMessage('Esperando estado de sesion. Intenta de nuevo en unos segundos.');
      return;
    }
    if (!authUser) {
      setUploadState('error');
      setUploadMessage('Inicia sesion para poder subir beneficios.');
      return;
    }
    if (benefits.length === 0) {
      setUploadState('error');
      setUploadMessage('No hay beneficios para subir.');
      return;
    }
    setUploadState('uploading');
    setUploadMessage(null);
    try {
      const result = await uploadBenefitsToFirestore(benefits);
      setUploadState('success');
      setUploadMessage(`Subidos: ${result.uploaded}. Omitidos: ${result.skipped}.`);
    } catch (err: any) {
      setUploadState('error');
      setUploadMessage(err?.message || 'Error al subir a Firebase.');
    }
  };

  const handleDeleteCollection = async () => {
    setUploadMessage(null);
    if (!authReady) {
      setDeleteState('error');
      setDeleteMessage('Esperando estado de sesion. Intenta de nuevo en unos segundos.');
      return;
    }
    if (!authUser) {
      setDeleteState('error');
      setDeleteMessage('Inicia sesion para poder borrar beneficios.');
      return;
    }
    const confirmed = window.confirm('Esta accion borra toda la coleccion de beneficios. Continuar?');
    if (!confirmed) return;
    setDeleteState('deleting');
    setDeleteMessage(null);
    try {
      const result = await deleteBenefitsCollection();
      setDeleteState('success');
      setDeleteMessage(`Coleccion borrada. Documentos eliminados: ${result.deleted}.`);
    } catch (err: any) {
      setDeleteState('error');
      setDeleteMessage(err?.message || 'Error al borrar la coleccion.');
    }
  };

  const handleSignIn = async (event?: React.FormEvent) => {
    event?.preventDefault();
    if (!authEmail.trim() || !authPassword) {
      setAuthError('Completa email y contrasena.');
      return;
    }
    setAuthWorking(true);
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(getFirebaseAuth(), authEmail.trim(), authPassword);
      setAuthPassword('');
    } catch (err: any) {
      setAuthError(err?.message || 'Error al iniciar sesion.');
    } finally {
      setAuthWorking(false);
    }
  };

  const handleSignOut = async () => {
    setAuthWorking(true);
    setAuthError(null);
    try {
      await signOut(getFirebaseAuth());
    } catch (err: any) {
      setAuthError(err?.message || 'Error al cerrar sesion.');
    } finally {
      setAuthWorking(false);
    }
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
            <button
                onClick={handleUpload}
                disabled={uploadState === 'uploading'}
                className={`flex items-center gap-2 text-sm font-semibold px-4 py-2 rounded-lg shadow-sm transition-all ${
                  uploadState === 'uploading'
                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    : 'bg-emerald-600 text-white hover:bg-emerald-700'
                }`}
            >
                <UploadCloud className="w-4 h-4" /> {uploadState === 'uploading' ? 'Subiendo...' : 'Subir a Firebase'}
            </button>
            <button
                onClick={handleDeleteCollection}
                disabled={deleteState === 'deleting'}
                className={`flex items-center gap-2 text-sm font-semibold px-4 py-2 rounded-lg shadow-sm transition-all ${
                  deleteState === 'deleting'
                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    : 'bg-rose-600 text-white hover:bg-rose-700'
                }`}
            >
                Borrar coleccion
            </button>
            <button onClick={onReset} className="flex items-center gap-2 text-slate-500 text-sm font-medium px-4 py-2 hover:text-slate-800">
                <RefreshCw className="w-4 h-4" /> Reiniciar
            </button>
        </div>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex flex-wrap items-center gap-3 justify-between">
        {!authReady ? (
          <div className="text-xs text-slate-500">Verificando sesion...</div>
        ) : authUser ? (
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
            <span className="font-semibold text-slate-800">Sesion activa</span>
            <span>{authUser.email || 'Sin email'}</span>
            <span className="font-mono text-[10px] bg-slate-100 px-2 py-1 rounded">UID: {authUser.uid}</span>
            <button
              onClick={handleSignOut}
              disabled={authWorking}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              Cerrar sesion
            </button>
          </div>
        ) : (
          <form onSubmit={handleSignIn} className="flex flex-wrap items-center gap-2">
            <input
              type="email"
              placeholder="Email"
              value={authEmail}
              onChange={(e) => setAuthEmail(e.target.value)}
              className="text-xs border border-slate-200 rounded px-3 py-2 bg-white shadow-sm"
              autoComplete="email"
            />
            <input
              type="password"
              placeholder="Contrasena"
              value={authPassword}
              onChange={(e) => setAuthPassword(e.target.value)}
              className="text-xs border border-slate-200 rounded px-3 py-2 bg-white shadow-sm"
              autoComplete="current-password"
            />
            <button
              type="submit"
              disabled={authWorking}
              className={`text-xs font-semibold px-3 py-2 rounded ${
                authWorking ? 'bg-slate-200 text-slate-400' : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              Entrar
            </button>
          </form>
        )}
        {authError && <div className="text-xs text-rose-600">{authError}</div>}
      </div>
      {uploadMessage && (
        <div
          className={`text-xs px-3 py-2 rounded-lg border ${
            uploadState === 'error'
              ? 'bg-rose-50 text-rose-700 border-rose-200'
              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
          }`}
        >
          {uploadMessage}
        </div>
      )}
      {deleteMessage && (
        <div
          className={`text-xs px-3 py-2 rounded-lg border ${
            deleteState === 'error'
              ? 'bg-rose-50 text-rose-700 border-rose-200'
              : 'bg-amber-50 text-amber-700 border-amber-200'
          }`}
        >
          {deleteMessage}
        </div>
      )}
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
