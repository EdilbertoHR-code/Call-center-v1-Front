import React, { useState, useEffect } from 'react';
import { 
  Mic, StopCircle, Sparkles, Cpu, MessageSquare, Gift, 
  ArrowRight, Activity, Loader2, Globe, UserCheck, Languages, 
  Settings2, Play, Lock, X, Zap, Terminal, Shield
} from 'lucide-react';
import { Button } from '../../components/ui/Button';

export const ProspectView = ({ onOpenPlans }: { onOpenPlans: () => void }) => {
  // --- CONFIGURACIÓN ---
  const [agentName, setAgentName] = useState("Elena");
  const [role, setRole] = useState("Asistente de Ventas");
  const [language, setLanguage] = useState("es-MX");
  const [voiceId, setVoiceId] = useState("paul");
  const [model, setModel] = useState("gpt-4");
  const [context, setContext] = useState("Eres una asistente amable. Tu meta es agendar una cita.");

  // --- SIMULACIÓN ---
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [showUpsellModal, setShowUpsellModal] = useState(false);
  const [voiceVolume, setVoiceVolume] = useState<number[]>(Array(10).fill(10));
  const [simulatedTranscription, setSimulatedTranscription] = useState("");

  useEffect(() => {
    let interval: any;
    if (isSessionActive) {
      interval = setInterval(() => {
        setVoiceVolume(Array.from({ length: 10 }, () => Math.floor(Math.random() * 75) + 20));
      }, 100);
    } else {
      setVoiceVolume(Array(10).fill(10));
    }
    return () => clearInterval(interval);
  }, [isSessionActive]);

  const handleStartSimulatedDemo = () => {
    setIsConnecting(true);
    setTimeout(() => {
      setIsConnecting(false);
      setIsSessionActive(true);
      setSimulatedTranscription(`Enlace establecido con éxito. Hola, soy ${agentName} de AgentFlow. ¿En qué puedo ayudarte hoy?`);
    }, 1400);
  };

  const handleStopDemo = () => {
    setIsSessionActive(false);
    setIsConnecting(false);
    setSimulatedTranscription("");
    setShowUpsellModal(true); 
  };

  return (
    <div className="w-full min-h-screen bg-white flex flex-col items-center justify-center p-6 font-sans selection:bg-blue-600 selection:text-white">
      
      {/* 1. TOP ANNOUNCEMENT BAR */}
      <div className="w-full max-w-5xl mb-8">
        <div className="bg-slate-900 rounded-3xl p-[1px] shadow-2xl shadow-blue-500/10">
          <div className="bg-slate-900 rounded-[23px] px-6 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Zap size={16} className="text-yellow-400 fill-yellow-400 animate-pulse" />
              <p className="text-xs font-bold text-white uppercase tracking-widest">
                Bienvenida: <span className="text-blue-400">+20 Minutos Extra</span> en tu primer plan
              </p>
            </div>
            <button onClick={onOpenPlans} className="text-xs font-black text-white bg-blue-600 px-5 py-1.5 rounded-full hover:bg-blue-700 transition-all flex items-center gap-2">
              RECLAMAR REGALO <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-5xl w-full grid lg:grid-cols-12 gap-8 items-stretch">
        
        {/* 2. CONFIGURATION PANEL (Laboratory) */}
        <div className="lg:col-span-7 space-y-6 relative">
          <div className="flex items-end justify-between px-2">
            <div>
              <div className="flex items-center gap-2 text-blue-600 mb-2">
                <Shield size={14} />
                <span className="text-xs font-black uppercase tracking-[0.2em]">Sandbox de Pruebas</span>
              </div>
              <h2 className="text-4xl font-black text-slate-900 tracking-tighter">
                Agente <span className="text-blue-600">AgentFlow</span>
              </h2>
            </div>
          </div>

          <div className="bg-slate-50/80 border border-slate-200 rounded-[3rem] p-7 space-y-6 relative overflow-hidden shadow-sm">
            {isSessionActive && (
              <div className="absolute inset-0 z-40 bg-white/40 backdrop-blur-[2px] flex items-center justify-center animate-in fade-in">
                 <div className="bg-white border border-slate-200 px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 scale-110">
                   <div className="w-3 h-3 bg-emerald-500 rounded-full animate-ping" />
                   <span className="text-xs font-black uppercase tracking-widest text-slate-800">Protocolo en Curso</span>
                 </div>
              </div>
            )}

            {/* Identidad de la IA */}
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">Cerebro e Identidad</label>
                  <input value={agentName} onChange={(e)=>setAgentName(e.target.value)} className="w-full bg-white border border-slate-200 rounded-2xl p-3 text-sm font-bold shadow-sm focus:ring-4 focus:ring-blue-500/10 outline-none transition-all" placeholder="Nombre de la IA" />
                  <input value={role} onChange={(e)=>setRole(e.target.value)} className="w-full bg-white border border-slate-200 rounded-2xl p-3 text-sm font-medium shadow-sm focus:ring-4 focus:ring-blue-500/10 outline-none transition-all" placeholder="Rol (Ej: Soporte Técnico)" />
                </div>
              </div>
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">Voz y Localización</label>
                  <select value={language} onChange={(e)=>setLanguage(e.target.value)} className="w-full bg-white border border-slate-200 rounded-2xl p-3 text-sm font-bold shadow-sm outline-none cursor-pointer hover:bg-slate-50 transition-colors">
                    <option value="es-MX">Español (Latam)</option>
                    <option value="en-US">English (US)</option>
                  </select>
                  <select value={voiceId} onChange={(e)=>setVoiceId(e.target.value)} className="w-full bg-white border border-slate-200 rounded-2xl p-3 text-sm font-bold shadow-sm outline-none cursor-pointer hover:bg-slate-50 transition-colors">
                    <option value="paul">🎙️ Paul (Corporativo)</option>
                    <option value="antoni">🎙️ Elena (Natural)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Configuración del Modelo */}
            <div className="space-y-4 pt-2">
              <div className="flex justify-between items-center bg-white border border-slate-200 p-3 rounded-2xl shadow-sm">
                <label className="text-[11px] font-black text-slate-500 uppercase tracking-widest ml-2 flex items-center gap-2">
                  <Cpu size={14} className="text-blue-500"/> Modelo Neuronal
                </label>
                <div className="flex gap-2">
                  {['gpt-4', 'gpt-3.5-turbo'].map((m) => (
                    <button key={m} onClick={()=>setModel(m)} className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase transition-all ${model === m ? 'bg-blue-600 text-white shadow-xl shadow-blue-500/30' : 'text-slate-400 hover:bg-slate-100'}`}>
                      {m === 'gpt-4' ? 'Ultra Pro' : 'Lite Fast'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                  <MessageSquare size={14}/> Instrucciones del Sistema
                </label>
                <textarea value={context} onChange={(e)=>setContext(e.target.value)} rows={3} className="w-full bg-white border border-slate-200 rounded-3xl p-4 text-sm font-medium shadow-inner outline-none focus:border-blue-500 transition-all resize-none leading-relaxed" placeholder="Define el comportamiento exacto de tu IA..." />
              </div>
            </div>
          </div>
        </div>

        {/* 3. SIMULATOR INTERFACE (Dark Core) */}
        <div className="lg:col-span-5 bg-[#0F172A] rounded-[3.5rem] p-8 flex flex-col justify-between relative overflow-hidden border-[8px] border-slate-800 shadow-2xl h-[580px]">
          {/* Luz dinámica superior */}
          <div className={`absolute top-0 left-1/2 -translate-x-1/2 w-full h-2/3 bg-blue-600/30 blur-[120px] transition-opacity duration-1000 ${isSessionActive ? 'opacity-100' : 'opacity-20'}`} />
          
          <div className="z-10 flex justify-between items-center">
            <div className="bg-black/60 backdrop-blur-xl px-4 py-1.5 rounded-full border border-white/10 flex items-center gap-2.5">
              <div className={`w-2 h-2 rounded-full ${isSessionActive ? 'bg-emerald-400 animate-pulse shadow-[0_0_10px_#34d399]' : isConnecting ? 'bg-amber-400 animate-spin' : 'bg-slate-600'}`} />
              <span className="text-[10px] font-black text-white/90 uppercase tracking-[0.2em]">{isConnecting ? 'Linking...' : isSessionActive ? 'Live Streaming' : 'System Ready'}</span>
            </div>
            <Terminal size={18} className="text-white/20" />
          </div>

          <div className="z-10 flex flex-col items-center flex-1 justify-center">
            <div className="relative mb-12 group">
              {isSessionActive && (
                <div className="absolute -inset-10 bg-blue-500/20 rounded-full blur-3xl animate-pulse" />
              )}
              <button 
                onClick={isSessionActive ? handleStopDemo : handleStartSimulatedDemo} 
                disabled={isConnecting} 
                className={`w-24 h-24 rounded-full flex items-center justify-center transition-all duration-500 border-4 border-white/5 relative z-10 ${isSessionActive ? 'bg-rose-500 shadow-[0_0_50px_rgba(244,63,94,0.5)] scale-110 active:scale-95' : 'bg-blue-600 shadow-[0_0_50px_rgba(37,99,235,0.5)] hover:scale-105 active:scale-95'}`}
              >
                {isConnecting ? <Loader2 size={40} className="text-white animate-spin" /> : isSessionActive ? <StopCircle size={40} className="text-white" /> : <Play size={40} className="text-white fill-white ml-1.5" />}
              </button>
            </div>
            
            {/* Visualizador DNA de Voz */}
            <div className="h-10 flex items-center gap-1.5 mb-10">
              {voiceVolume.map((v, i) => (
                <div key={i} className={`w-1.5 rounded-full transition-all duration-100 ${isSessionActive ? 'bg-gradient-to-t from-blue-600 to-blue-300 shadow-[0_0_15px_rgba(37,99,235,0.6)]' : 'bg-white/5'}`} style={{ height: `${Math.max(15, v)}%` }}></div>
              ))}
            </div>

            <div className="text-center px-6 h-16 flex items-center justify-center">
              {isSessionActive ? (
                <p className="text-white text-sm font-medium leading-relaxed italic opacity-95 animate-in slide-in-from-bottom-2">"{simulatedTranscription}"</p>
              ) : (
                <p className="text-white/25 text-[11px] font-black uppercase tracking-[0.2em]">Interacción en espera</p>
              )}
            </div>
          </div>

          <div className="z-10 bg-black/40 backdrop-blur-2xl rounded-3xl p-5 border border-white/5">
             <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-blue-400 mb-2">
               <span className="flex items-center gap-2"><Globe size={12}/> Red Segura (WebRTC)</span>
               <span className="text-emerald-400">120ms</span>
             </div>
             <div className="w-full bg-white/5 h-[3px] rounded-full overflow-hidden">
                <div className={`h-full bg-blue-500 shadow-[0_0_10px_#3b82f6] transition-all duration-1000 ${isSessionActive ? 'w-full' : 'w-1/4'}`} />
             </div>
          </div>
        </div>
      </div>

      {/* 4. UPSELL MODAL (Compacto) */}
     {showUpsellModal && (
  <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300">
    {/* Contenedor principal más estrecho y elegante */}
    <div className="bg-white rounded-[2rem] p-6 max-w-[320px] w-full text-center relative shadow-2xl border border-slate-100 overflow-hidden">
      {/* Línea decorativa superior más fina */}
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-indigo-600"></div>
      
      {/* Icono más pequeño y estilizado */}
      <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-blue-100/50">
        <Sparkles size={24} className="text-blue-600" />
      </div>

      <h3 className="text-xl font-black text-slate-900 mb-1 tracking-tight">¡Prueba lista!</h3>
      <p className="text-[11px] text-slate-500 mb-5 font-medium leading-relaxed px-2">
        Tu agente está configurado. ¿Listo para activarlo con clientes reales?
      </p>
      
      {/* Caja de oferta más refinada (Glassmorphism ligero) */}
      <div className="bg-slate-50 border border-blue-100 rounded-2xl p-3.5 mb-6 flex items-center gap-3 text-left">
        <div className="p-2 bg-blue-600 rounded-xl shadow-md shadow-blue-200">
          <Gift size={20} className="text-white" />
        </div>
        <div className="space-y-0.5">
          <p className="text-[9px] font-black text-blue-600 uppercase tracking-widest">Regalo Activo</p>
          <p className="text-[11px] font-bold text-slate-800 leading-tight">
            Recibe <span className="text-blue-600">+20 MINUTOS</span> gratis hoy.
          </p>
        </div>
      </div>

      {/* Botones más compactos */}
      <div className="flex flex-col gap-2">
        <Button 
          size="sm" 
          onClick={onOpenPlans} 
          className="w-full bg-slate-900 hover:bg-black text-white py-5 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg transition-all hover:-translate-y-0.5 active:scale-95"
        >
          ACTIVAR AHORA <ArrowRight size={14} className="ml-1" />
        </Button>
        
        <button 
          onClick={() => setShowUpsellModal(false)} 
          className="text-[9px] font-bold text-slate-400 hover:text-slate-600 uppercase tracking-[0.15em] py-2 transition-colors"
        >
          Seguir editando
        </button>
      </div>
    </div>
  </div>
)}
    </div>
  );
};