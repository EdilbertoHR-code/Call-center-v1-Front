import React, { useState, useRef, useEffect } from 'react';
import { Globe, Terminal, Wand2, ChevronRight, Asterisk, Info, Check, Zap, MessageSquare, Loader2, Sparkles } from 'lucide-react';
import { LANGUAGE_GROUPS } from './constants';
import { api } from '../../../config/api';
import { toast } from 'sonner';



interface Step1Props {
  form: any;
  handleInputChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  setForm: React.Dispatch<React.SetStateAction<any>>;
}


export const Step1: React.FC<Step1Props> = ({ form, handleInputChange, setForm }) => {
  const [isLangOpen, setIsLangOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  
 
  const [ideaText, setIdeaText] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const promptLength = form.prompt?.length || 0;
  const maxLength = 8000;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsLangOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedLang = LANGUAGE_GROUPS.flatMap(g => g.languages).find(l => l.code === form.language) || LANGUAGE_GROUPS[0].languages[0];

  const handleLanguageSelect = (code: string) => {
    setForm((prev: any) => ({ ...prev, language: code }));
    setIsLangOpen(false);
  };



  const handleGeneratePrompt = async () => {
    const text = ideaText.trim();

    if (text.length < 10) {
      toast.warning('Tu idea es muy corta. Por favor da más detalles.');
      return;
    }

    const hasMultipleWords = text.split(/\s+/).length >= 2;
    const isGibberish = /^(.)\1+$/.test(text.replace(/\s+/g, ''));

    if (!hasMultipleWords || isGibberish) {
      toast.warning("Escribe una idea válida. Ejemplo: 'Un agente para cobrar deudas'.");
      return;
    }
    
    setIsGenerating(true);
    const toastId = toast.loading('Generando prompt con IA...');

    try {
      const res = await api.post('/openai/generate-prompt', {
        userIdea: text
      });
      
      if (res.data && res.data.generatedPrompt) {
        setForm((prev: any) => ({ 
          ...prev, 
          prompt: res.data.generatedPrompt 
        }));
        setIdeaText('');
        toast.success('¡Prompt generado exitosamente!', { id: toastId });
      }
    } catch (error: any) {
      console.error("Error al generar el prompt:", error);
      const errorMessage = error.response?.data?.error || 'Error al generar el prompt. Intenta de nuevo.';
      toast.error(errorMessage, { id: toastId });
    } finally {
      setIsGenerating(false);
    }
  };

  const isNativeLanguage = form.language?.startsWith('es') || form.language?.startsWith('en');

  return (
    <div className="grid lg:grid-cols-2 gap-6 animate-in slide-in-from-right-6 duration-300">

    
      <div className="space-y-5">
        <div>
          <h2 className="text-xl font-black text-slate-800 tracking-tight leading-tight">
            Identidad del{' '}
            <span className="text-sky-500">Agente</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">Define cómo se llamará, su rol y el idioma que usará.</p>
        </div>

     
        <div className="space-y-1.5">
          <label className="flex items-center gap-1 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
            Nombre del Agente
            <Asterisk size={9} className="text-rose-400" strokeWidth={3} />
          </label>
          <input
            type="text"
            name="name"
            value={form.name}
            onChange={handleInputChange}
            required
            className="w-full bg-white border border-slate-200 focus:border-sky-400 focus:ring-3 focus:ring-sky-100 px-4 py-3 rounded-xl font-semibold text-slate-800 outline-none transition-all placeholder:text-slate-300 text-sm"
            placeholder="Ej. Sofía CRM"
          />
        </div>

    
        <div className="space-y-1.5">
          <label className="flex items-center gap-1 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
            Rol Operativo
            <Asterisk size={9} className="text-rose-400" strokeWidth={3} />
          </label>
          <input
            type="text"
            name="role"
            value={form.role}
            onChange={handleInputChange}
            required
            className="w-full bg-white border border-slate-200 focus:border-sky-400 focus:ring-3 focus:ring-sky-100 px-4 py-3 rounded-xl font-semibold text-slate-800 outline-none transition-all placeholder:text-slate-300 text-sm"
            placeholder="Ej. Ventas Inmobiliarias, Soporte Técnico..."
          />
        </div>

      
        <div className="space-y-1.5">
          <label className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
            <MessageSquare size={11} className="text-sky-400" />
            Mensaje Inicial
            <Asterisk size={9} className="text-rose-400" strokeWidth={3} />
          </label>
          <input
            type="text"
            name="firstMessage"
            value={form.firstMessage || ''}
            onChange={handleInputChange}
            required
            className="w-full bg-white border border-slate-200 focus:border-sky-400 focus:ring-3 focus:ring-sky-100 px-4 py-3 rounded-xl font-semibold text-slate-800 outline-none transition-all placeholder:text-slate-300 text-sm"
            placeholder="Ej. ¡Hola! Soy Sofía, ¿en qué te puedo ayudar?"
          />
          <p className="text-[10px] text-slate-400 leading-relaxed">
            Lo primero que dirá el agente al contestar. Escríbelo en el idioma de destino.
          </p>
        </div>

       
        <div className="space-y-1.5 relative" ref={dropdownRef}>
          <label className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
            <Globe size={11} className="text-sky-400" />
            Región Lingüística
            <Asterisk size={9} className="text-rose-400" strokeWidth={3} />
          </label>

          <button
            type="button"
            onClick={() => setIsLangOpen(!isLangOpen)}
            className={`w-full flex items-center justify-between bg-white border px-4 py-3 rounded-xl font-semibold outline-none transition-all text-sm
              ${isLangOpen
                ? 'border-sky-400 ring-3 ring-sky-100 text-slate-900'
                : 'border-slate-200 text-slate-700 hover:border-sky-300'}`}
          >
            <span className="flex items-center gap-2">
              <span className="text-lg leading-none">{selectedLang.flag}</span>
              <span>{selectedLang.label}</span>
            </span>
            <ChevronRight
              size={16}
              className={`text-slate-400 transition-transform duration-200 ${isLangOpen ? '-rotate-90' : 'rotate-90'}`}
            />
          </button>

      
          <div className={`flex items-start gap-2.5 px-3 py-2.5 rounded-lg border text-xs transition-colors
            ${isNativeLanguage ? 'bg-emerald-50 border-emerald-100' : 'bg-sky-50 border-sky-100'}`}
          >
            <Zap size={13} className={`shrink-0 mt-0.5 ${isNativeLanguage ? 'text-emerald-500' : 'text-sky-500'}`} />
            <div>
              <strong className={`block mb-0.5 text-[11px] ${isNativeLanguage ? 'text-emerald-700' : 'text-sky-700'}`}>
                {isNativeLanguage ? 'Locutores Nativos Disponibles' : 'Motores Políglotas Activados'}
              </strong>
              <span className={`leading-relaxed ${isNativeLanguage ? 'text-emerald-600/80' : 'text-sky-600/80'}`}>
                {isNativeLanguage
                  ? 'Este idioma cuenta con catálogo de voces con acento regional específico.'
                  : 'Para este idioma se usarán motores neuronales globales de adaptación automática.'}
              </span>
            </div>
          </div>

        
          {isLangOpen && (
            <div className="absolute z-50 w-full mt-1 bg-white border border-slate-100 rounded-xl shadow-xl max-h-64 overflow-y-auto p-1.5 animate-in fade-in slide-in-from-top-2 duration-150">
              {LANGUAGE_GROUPS.map((group, index) => (
                <div key={index} className="mb-1 last:mb-0">
                  <div className="px-3 py-1.5 text-[9px] font-black uppercase tracking-widest text-slate-400 bg-slate-50 rounded-lg mb-0.5">
                    {group.group}
                  </div>
                  <div className="space-y-0.5">
                    {group.languages.map(lang => (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => handleLanguageSelect(lang.code)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors
                          ${form.language === lang.code
                            ? 'bg-sky-50 text-sky-700 font-bold'
                            : 'text-slate-700 hover:bg-slate-50 font-medium'}`}
                      >
                        <span className="flex items-center gap-2">
                          <span className="text-base leading-none">{lang.flag}</span>
                          {lang.label}
                        </span>
                        {form.language === lang.code && <Check size={14} className="text-sky-500" />}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

     
      <div className="flex flex-col bg-slate-900 rounded-2xl overflow-hidden border border-slate-700/60 shadow-lg min-h-[420px]">

   
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-700/60 bg-slate-800/80">
          <div className="flex items-center gap-2">
        
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80"></span>
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80"></span>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80"></span>
            <span className="ml-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <Terminal size={12} className="text-sky-400" />
              Contexto del Agente
            </span>
            <Asterisk size={9} className="text-rose-400 ml-0.5" strokeWidth={3} />
          </div>

          <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1.5">
            <span className="relative flex h-1.5 w-1.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
            </span>
            EN LÍNEA
          </span>
        </div>

   
        <div className="bg-slate-800/60 border-b border-slate-700/60 p-4">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles size={14} className="text-amber-400" />
            <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">Generador Mágico de IA</span>
          </div>
          <div className="flex gap-2">
            <input 
              type="text" 
              value={ideaText}
              onChange={(e) => setIdeaText(e.target.value)}
              placeholder="Ej: Un agente rudo para cobrar deudas vencidas..."
              disabled={isGenerating}
              onKeyDown={(e) => e.key === 'Enter' && handleGeneratePrompt()}
              className="flex-1 bg-slate-900/50 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder:text-slate-500 outline-none focus:border-sky-500 transition-all disabled:opacity-50"
            />
            <button 
              onClick={handleGeneratePrompt}
              disabled={isGenerating || !ideaText.trim()}
              className="bg-sky-600 hover:bg-sky-500 text-white px-4 py-2 rounded-lg text-xs font-bold transition-all disabled:bg-slate-700 disabled:text-slate-400 flex items-center gap-2"
            >
              {isGenerating ? <Loader2 size={14} className="animate-spin" /> : 'Generar'}
            </button>
          </div>
        </div>

      
        <textarea
          name="prompt"
          value={form.prompt}
          onChange={handleInputChange}
          required
          spellCheck={false}
          maxLength={maxLength}
          className="flex-1 w-full resize-none font-mono text-xs leading-relaxed outline-none text-slate-300 placeholder:text-slate-600 bg-transparent px-5 py-4 transition-colors"
          placeholder={`# OBJETIVO\nAgendar una cita para mostrar un departamento.\n\n# TONO\nProfesional, empático y persuasivo.\n\n# REGLAS\n1. Respuestas cortas (voz).\n2. Si menciona precio alto, ofrece financiamiento.`}
        />

       
        <div className="flex items-center justify-between px-5 py-3 border-t border-slate-700/60 bg-slate-800/50">
          <span className={`text-[10px] font-mono transition-colors
            ${promptLength > maxLength * 0.9 ? 'text-amber-400' : 'text-slate-600'}`}
          >
            {promptLength} <span className="text-slate-700">/ {maxLength}</span>
          </span>
          <div className="flex items-center gap-2">
            <div className="h-1 w-24 bg-slate-700 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  promptLength > maxLength * 0.9 ? 'bg-amber-400' : 'bg-sky-500'
                }`}
                style={{ width: `${Math.min((promptLength / maxLength) * 100, 100)}%` }}
              />
            </div>
            <Wand2 size={13} className="text-slate-600" />
          </div>
        </div>
      </div>

    </div>
  );
};