import React from 'react';
import { X, Mic } from 'lucide-react';

interface VoiceCloneModalProps {
  show: boolean;
  onClose: () => void;
  customVoiceName: string;
  setCustomVoiceName: (name: string) => void;
  customVoiceFile: File | null;
  setCustomVoiceFile: (file: File | null) => void;
  onSave: () => void;
}

export const VoiceCloneModal: React.FC<VoiceCloneModalProps> = ({
  show,
  onClose,
  customVoiceName,
  setCustomVoiceName,
  customVoiceFile,
  setCustomVoiceFile,
  onSave
}) => {
  if (!show) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setCustomVoiceFile(e.target.files[0]);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-[2.5rem] max-w-md w-full p-8 shadow-2xl relative animate-in zoom-in-95">
        <button
          onClick={onClose}
          className="absolute top-6 right-6 text-slate-400 hover:text-slate-600"
        >
          <X size={20} />
        </button>
        <h3 className="text-2xl font-black text-slate-900 mb-6">Clonar mi voz</h3>
        <div className="space-y-6">
          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Nombre de la voz</label>
            <input
              type="text"
              value={customVoiceName}
              onChange={(e) => setCustomVoiceName(e.target.value)}
              placeholder="Ej. Mi voz"
              className="w-full bg-slate-50 border-2 border-slate-200 p-4 rounded-xl font-bold outline-none focus:border-blue-400"
            />
          </div>
          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Archivo de audio (30s recomendado)</label>
            <div className="border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center hover:border-blue-300 transition-colors">
              <input
                type="file"
                accept="audio/*"
                onChange={handleFileChange}
                className="hidden"
                id="voice-upload"
              />
              <label htmlFor="voice-upload" className="cursor-pointer flex flex-col items-center gap-2">
                <Mic size={32} className="text-slate-400" />
                <span className="text-sm font-bold text-slate-600">
                  {customVoiceFile ? customVoiceFile.name : 'Haz clic para subir'}
                </span>
                <span className="text-[9px] text-slate-400">MP3, WAV, M4A</span>
              </label>
            </div>
          </div>
          <button
            onClick={onSave}
            disabled={!customVoiceName || !customVoiceFile}
            className="w-full bg-blue-600 text-white py-4 rounded-xl font-black text-sm uppercase tracking-widest hover:bg-blue-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Guardar voz
          </button>
        </div>
      </div>
    </div>
  );
};