import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Vapi from '@vapi-ai/web';
import { api } from '../../../config/api';
import { useUser } from '@clerk/clerk-react';
import { 
  StopCircle, Play, Activity, Loader2, Terminal, 
  FlaskConical, AlertTriangle, Globe, Volume2, MessageSquare, 
  Cpu, User, ShieldCheck, Languages
} from 'lucide-react';

const vapi = new Vapi(import.meta.env.VITE_VAPI_PUBLIC_KEY);

const SUPPORTED_LANGUAGES = [
  { label: 'Español (MX)', value: 'es-MX' }, { label: 'Español (ES)', value: 'es-ES' },
  { label: 'English (US)', value: 'en-US' }, { label: 'Français (FR)', value: 'fr-FR' },
  { label: 'Italiano (IT)', value: 'it-IT' }, { label: '日本語 (JP)', value: 'ja-JP' }
];

const PRESET_VOICES = [
  { label: 'Elliot (Profesional)', val: 'Elliot', prov: 'vapi' },
  { label: 'Savannah (Amigable)', val: 'Savannah', prov: 'vapi' },
  { label: 'Alloy (Neutral)', val: 'alloy', prov: 'openai' },
  { label: 'Nova (Suave)', val: 'nova', prov: 'openai' },
];

export const ClientSandboxConsole = () => {
  const { user } = useUser();
  const [credits, setCredits] = useState({ used: 0, total: 10, remaining: 0 });
  
  const [config, setConfig] = useState({ 
    name: "", 
    model: "gpt-4o", 
    language: "", 
    voiceId: "", 
    voiceProvider: "", 
    prompt: "" 
  });

  const isFormComplete = useMemo(() => 
    config.name.trim() !== "" && 
    config.language !== "" && 
    config.voiceId !== "" && 
    config.prompt.trim().length > 5
  , [config]);

  const [isSessionActive, setIsSessionActive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [logs, setLogs] = useState([{ time: '00:00:00', msg: 'Esperando configuración del Kernel...' }]);
  const [volume, setVolume] = useState(Array(12).fill(10));

  const isControlsDisabled = isSessionActive || isConnecting || (credits.used > 0 && credits.remaining <= 0);

  const configNameRef = useRef(config.name);
  configNameRef.current = config.name;

  const addLog = useCallback((msg: string) => {
    setLogs(prev => [{ time: new Date().toLocaleTimeString(), msg }, ...prev].slice(0, 4));
  }, []);

  const fetchCredits = useCallback(async () => {
    if (!user?.id) return;
    try {
      const res = await api.get(`/agentes/sandbox/status?userId=${user.id}`);
      setCredits({ 
        used: parseFloat(res.data.usedMinutes), 
        total: res.data.totalMinutes, 
        remaining: parseFloat(res.data.remainingMinutes) 
      });
    } catch (e) { 
      console.error("Sync Error"); 
    }
  }, [user?.id]);

  const fetchCreditsRef = useRef(fetchCredits);
  fetchCreditsRef.current = fetchCredits;

  useEffect(() => { fetchCredits(); }, [fetchCredits]);

  const outOfCredits = credits.used > 0 && credits.remaining <= 0;

  useEffect(() => {
    const onCallStart = () => { 
      setIsConnecting(false); 
      setIsSessionActive(true); 
      addLog(`Enlace WebRTC activo: ${configNameRef.current}`); 
    };

    const onCallEnd = () => { 
      setIsSessionActive(false); 
      setVolume(Array(12).fill(10)); 
      addLog("Llamada finalizada. Agente efímero destruido.");
      addLog("Sincronizando créditos...");
      let attempts = 0;
      const poll = setInterval(async () => {
        attempts++;
        await fetchCreditsRef.current();
        if (attempts >= 5) clearInterval(poll);
      }, 2000);
    };

    const onVolume = (l: number) => {
      setVolume(Array.from({ length: 12 }, () => Math.floor(l * 100) + 12));
    };

    const onError = (e: any) => { 
      console.error("VAPI ERROR:", e);
      addLog("Error de red. Intenta nuevamente."); 
      setIsConnecting(false); 
    };

    vapi.on('call-start', onCallStart);
    vapi.on('call-end', onCallEnd);
    vapi.on('volume-level', onVolume);
    vapi.on('error', onError);
    
    return () => {
      vapi.off('call-start', onCallStart);
      vapi.off('call-end', onCallEnd);
      vapi.off('volume-level', onVolume);
      vapi.off('error', onError);
    };
  }, [addLog]);

  
  const startSimulation = async () => {
    if (!isFormComplete) return;
    if (credits.remaining <= 0) return;

    setIsConnecting(true);
    addLog(`Solicitando compilación segura al servidor...`);

    try {
  
      const response = await api.post(`/agentes/sandbox/crear?userId=${user?.id}`, {
        name: config.name,
        prompt: config.prompt,
        language: config.language,
        voiceId: config.voiceId,
        voiceProvider: config.voiceProvider,
        modelId: config.model
      });

      const tempAssistantId = response.data.assistantId;
      addLog(`Entorno compilado [ID: ${tempAssistantId.slice(0, 5)}...]. Conectando voz...`);

    
      await vapi.start(tempAssistantId);

    } catch (err: any) {
      console.error("Error lanzando Sandbox:", err);
      const errorMsg = err.response?.data?.error || "Fallo al conectar con el servidor.";
      addLog(`❌ Error: ${errorMsg}`);
      setIsConnecting(false);
    }
  };

  const stopSimulation = () => {
      addLog("Deteniendo simulación...");
      vapi.stop();
  };

  return (
    <div className="max-w-5xl mx-auto p-4 space-y-4 animate-in fade-in duration-500 font-sans">
      
      {/* HEADER COMPACTO */}
      <header className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white border border-slate-100 p-5 rounded-[1.5rem] shadow-sm">
        <div className="text-center sm:text-left">
          <div className="flex items-center gap-2 text-blue-600 font-black uppercase text-[8px] tracking-[0.2em] mb-1">
            <FlaskConical size={12} /> Sandbox Engine v2.6
          </div>
          <h1 className="text-xl font-black text-slate-900 tracking-tighter">Configurar Agente <span className="text-blue-600">Efímero</span></h1>
        </div>
        <div className="bg-slate-50 border border-slate-100 p-3 rounded-xl min-w-[260px]">
          <div className="flex justify-between items-end mb-1.5 px-1">
            <p className="text-[8px] font-black text-slate-400 uppercase">Tokens Disponibles</p>
            <p className="text-[10px] font-black text-slate-900">{credits.remaining.toFixed(2)} min</p>
          </div>
          <div className="w-full bg-white h-1.5 rounded-full overflow-hidden border border-slate-200">
            <div className={`h-full transition-all duration-1000 ${credits.remaining < 2 ? 'bg-blue-500' : 'bg-blue-600'}`} style={{ width: `${(credits.remaining / credits.total) * 100}%` }} />
          </div>
        </div>
      </header>

      {outOfCredits && (
        <div className="bg-blue-50 border border-blue-200/60 rounded-2xl p-5 flex items-center gap-4">
          <div className="w-10 h-10 shrink-0 rounded-full bg-blue-100 border border-blue-200/60 flex items-center justify-center">
            <AlertTriangle size={18} className="text-blue-500" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[10px] font-black text-slate-800 uppercase tracking-wider">Créditos agotados</p>
            <p className="text-[9px] text-slate-500 mt-0.5">Consumiste tus {credits.total} min de prueba. Adquiere un plan para seguir usando el sandbox.</p>
          </div>
          <button className="shrink-0 px-5 py-2.5 bg-blue-600 text-white rounded-xl font-black uppercase text-[8px] tracking-[0.15em] shadow-sm hover:bg-blue-700 hover:scale-[1.02] active:scale-[0.98] transition-all">
            Ver Planes
          </button>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-4">
        {/* CONFIGURACIÓN */}
        <div className="lg:col-span-7 space-y-4">
          <div className={`bg-white border border-slate-100 rounded-[2rem] p-6 shadow-sm transition-all duration-300 ${isControlsDisabled ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}>
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="space-y-1">
                <label className="text-[9px] font-black text-slate-400 uppercase ml-1 flex items-center gap-1"><User size={10}/> Nombre</label>
                <input 
                  disabled={isControlsDisabled}
                  placeholder="Ej. Elena Sales" 
                  value={config.name} 
                  onChange={(e) => setConfig({...config, name: e.target.value})} 
                  className="w-full bg-slate-50 border border-slate-100 rounded-xl p-3 text-xs font-bold outline-none focus:ring-2 focus:ring-blue-500/10 transition-all disabled:cursor-not-allowed" 
                />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-black text-slate-400 uppercase ml-1 flex items-center gap-1"><Languages size={10}/> Idioma</label>
                <select 
                  disabled={isControlsDisabled}
                  value={config.language} 
                  onChange={(e) => setConfig({...config, language: e.target.value})} 
                  className="w-full bg-slate-50 border border-slate-100 rounded-xl p-3 text-xs font-bold outline-none cursor-pointer disabled:cursor-not-allowed"
                >
                  <option value="">Seleccionar...</option>
                  {SUPPORTED_LANGUAGES.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
                </select>
              </div>
            </div>
            
            <div className="space-y-3">
              <label className="text-[9px] font-black text-slate-400 uppercase ml-1 flex items-center gap-1"><Volume2 size={10}/> Perfil de Voz</label>
              <div className="grid grid-cols-4 gap-2">
                {PRESET_VOICES.map(v => (
                  <button 
                    key={v.val} 
                    disabled={isControlsDisabled}
                    onClick={() => setConfig({...config, voiceId: v.val, voiceProvider: v.prov})} 
                    className={`p-2 rounded-xl border text-center transition-all disabled:cursor-not-allowed ${config.voiceId === v.val ? 'border-blue-600 bg-blue-50' : 'border-slate-100 bg-slate-50 hover:bg-white'}`}
                  >
                    <p className="text-[10px] font-black text-slate-800 leading-none">{v.label}</p>
                    <p className="text-[7px] text-slate-400 uppercase mt-1">{v.prov}</p>
                  </button>
                ))}
              </div>
              <div className="space-y-1 pt-2">
                <label className="text-[9px] font-black text-slate-400 uppercase ml-1 flex items-center gap-1"><MessageSquare size={10}/> System Prompt</label>
                <textarea 
                  disabled={isControlsDisabled}
                  rows={3} 
                  value={config.prompt} 
                  onChange={(e) => setConfig({...config, prompt: e.target.value})} 
                  className="w-full bg-slate-50 border border-slate-100 rounded-xl p-4 text-xs font-medium resize-none outline-none focus:bg-white transition-all disabled:cursor-not-allowed" 
                  placeholder="Instrucciones detalladas de personalidad..." 
                />
              </div>
            </div>
          </div>

          <div className="bg-[#0F172A] rounded-2xl p-4 font-mono shadow-xl border border-white/5">
            <div className="flex items-center gap-2 text-emerald-400 mb-2 border-b border-white/5 pb-2">
              <Terminal size={12} /> <span className="text-[8px] font-bold uppercase tracking-widest">Kernel Output</span>
            </div>
            <div className="space-y-1">
              {logs.map((log, i) => (
                <div key={i} className="text-[9px] flex gap-3"><span className="text-slate-600">[{log.time}]</span><span className={`${log.msg.includes('❌') ? 'text-rose-400' : 'text-emerald-400/80'}`}>{log.msg}</span></div>
              ))}
            </div>
          </div>
        </div>

        {/* SIMULADOR COMPACTO */}
        <div className="lg:col-span-5">
          <div className="bg-[#0F172A] rounded-[2.5rem] h-[480px] relative overflow-hidden border-[8px] border-slate-800 shadow-2xl flex flex-col items-center justify-between py-10">
            <div className={`absolute inset-0 bg-blue-600/5 transition-opacity duration-1000 ${isSessionActive ? 'opacity-100' : 'opacity-0'}`} />
            
            <div className="bg-white/5 backdrop-blur-xl border border-white/10 px-4 py-2 rounded-full z-10">
                <p className="text-[8px] font-black text-white/90 uppercase tracking-[0.2em] flex items-center gap-2">
                  <Activity size={12} className={isSessionActive ? 'text-emerald-400 animate-pulse' : 'text-slate-600'} />
                  {isConnecting ? 'CONECTANDO...' : isSessionActive ? `LIVE: ${config.name}` : 'SISTEMA LISTO'}
                </p>
            </div>

            <button 
              onClick={isSessionActive ? stopSimulation : startSimulation} 
              disabled={isConnecting || (!isFormComplete && !isSessionActive) || (credits.remaining <= 0 && !isSessionActive)} 
              className={`w-32 h-32 rounded-full flex items-center justify-center transition-all duration-500 relative z-10 border-4 border-white/5 ${
                isSessionActive ? 'bg-rose-500 shadow-[0_0_50px_rgba(244,63,94,0.4)] hover:bg-rose-600' : isFormComplete ? 'bg-blue-600 shadow-[0_0_50px_rgba(37,99,235,0.4)] hover:scale-105 active:scale-95' : 'bg-slate-800'
              }`}
            >
              {isConnecting ? <Loader2 size={48} className="text-white animate-spin" /> : 
               isSessionActive ? <StopCircle size={48} className="text-white" /> : 
               !isFormComplete ? <ShieldCheck size={48} className="text-slate-600" /> : <Play size={48} className="text-white fill-white ml-2" />}
            </button>

            <div className="flex items-end gap-1 h-12 relative z-10">
              {volume.map((v, i) => (
                <div key={i} className={`w-2 rounded-full transition-all duration-75 ${isSessionActive ? 'bg-blue-400 shadow-[0_0_10px_rgba(96,165,250,0.5)]' : 'bg-white/5'}`} style={{ height: `${v}%` }} />
              ))}
            </div>
            
            <div className="flex justify-between w-full px-10 text-[8px] font-black text-slate-500 uppercase tracking-widest relative z-10 border-t border-white/5 pt-4">
              <span className="flex items-center gap-1"><Globe size={10}/> {config.language || '--'}</span>
              <span className="flex items-center gap-1"><Cpu size={10}/> {config.model}</span>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
};