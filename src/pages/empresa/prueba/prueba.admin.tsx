import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Mic, StopCircle, Sparkles, Cpu, MessageSquare, 
  ArrowRight, Activity, Loader2, Globe, Save, 
  Settings2, Play, Lock, Zap, Terminal, Shield,
  History, CheckCircle2, FlaskConical, AlertTriangle,
  Volume2, FastForward, RefreshCw, XCircle
} from 'lucide-react';

export const ClientSandboxConsole = () => {
  // --- STATE: CONFIGURACIÓN ---
  const [config, setConfig] = useState({
    name: "Elena",
    role: "Ejecutivo Premium",
    voice: "antoni",
    model: "gpt-4-turbo",
    context: "Eres una asistente de alta gama para clientes exclusivos de Nexed..."
  });

  // --- STATE: CRÉDITOS (simulan los minutos del plan) ---
  const [credits, setCredits] = useState({ used: 5.42, total: 20 }); // total = 20 minutos del plan
  const [showOutOfCredits, setShowOutOfCredits] = useState(false);

  // --- STATE: SESIÓN Y CONSUMO ---
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [logs, setLogs] = useState([
    { time: new Date().toLocaleTimeString(), msg: 'Sandbox Kernel v2.4 initialized.' }
  ]);
  const [volume, setVolume] = useState(Array(12).fill(15));

  // --- REFS: MEMORY MANAGEMENT ---
  const intervalRef = useRef(null);
  const creditIntervalRef = useRef(null);

  // --- LOGIC: VISUALIZADOR Y LOGS ---
  const stopSimulation = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (creditIntervalRef.current) clearInterval(creditIntervalRef.current);
    
    intervalRef.current = null;
    creditIntervalRef.current = null;
    
    setIsSessionActive(false);
    setIsConnecting(false);
    setVolume(Array(12).fill(15));
    
    setLogs(prev => [{ 
      time: new Date().toLocaleTimeString(), 
      msg: 'Sesión finalizada. Recursos liberados.' 
    }, ...prev].slice(0, 5));
  }, []);

  const startSimulation = useCallback(() => {
    // Verificar si hay créditos suficientes
    if (credits.used >= credits.total) {
      setShowOutOfCredits(true);
      return;
    }

    setIsConnecting(true);
    
    // Simulación de "Handshake" de red
    setTimeout(() => {
      setIsConnecting(false);
      setIsSessionActive(true);
      
      setLogs(prev => [{ 
        time: new Date().toLocaleTimeString(), 
        msg: `Enlace establecido con ${config.model} exitosamente.` 
      }, ...prev]);

      // Intervalo para animación de volumen (80ms para fluidez)
      intervalRef.current = setInterval(() => {
        setVolume(Array.from({ length: 12 }, () => Math.floor(Math.random() * 75) + 25));
        
        // Simular logs aleatorios de procesamiento
        if (Math.random() > 0.95) {
          setLogs(prev => [{ 
            time: new Date().toLocaleTimeString(), 
            msg: 'Analizando intención del usuario...' 
          }, ...prev].slice(0, 5));
        }
      }, 80);

      // Consumo de créditos (simula gasto de segundos reales)
      creditIntervalRef.current = setInterval(() => {
        setCredits(prev => {
          const newUsed = prev.used + 0.01;
          if (newUsed >= prev.total) {
            // Se acabaron los créditos, detener simulación
            stopSimulation();
            setShowOutOfCredits(true);
            return { ...prev, used: prev.total };
          }
          return { ...prev, used: newUsed };
        });
      }, 1000);

    }, 1200);
  }, [config.model, credits.used, credits.total, stopSimulation]);

  // Clean up total al desmontar
  useEffect(() => {
    return () => stopSimulation();
  }, [stopSimulation]);

  const creditPercentage = (credits.used / credits.total) * 100;
  const remainingCredits = credits.total - credits.used;

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-8 animate-in fade-in duration-700 font-sans">
      
      {/* HEADER: CREDIT MONITOR */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-white border border-slate-100 p-8 rounded-[2.5rem] shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-blue-600 mb-2">
            <FlaskConical size={18} />
            <span className="text-[10px] font-black uppercase tracking-[0.3em]">Ambiente de Entrenamiento</span>
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tighter leading-none">
            Consola <span className="text-blue-600">Sandbox</span>
          </h1>
        </div>

        <div className="bg-slate-50 border border-slate-100 p-5 rounded-3xl min-w-[320px]">
          <div className="flex justify-between items-end mb-3">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Créditos del Plan (Mensual)</p>
            <p className="text-sm font-black text-slate-900">{credits.used.toFixed(2)} / {credits.total} min</p>
          </div>
          <div className="w-full bg-white h-2 rounded-full overflow-hidden border border-slate-200">
            <div 
              className={`h-full transition-all duration-300 ${creditPercentage > 85 ? 'bg-rose-500' : 'bg-blue-600'}`} 
              style={{ width: `${creditPercentage}%` }} 
            />
          </div>
          <div className="flex justify-between items-center mt-2">
            <p className="text-[9px] text-slate-400 font-bold flex items-center gap-1 uppercase tracking-tighter">
              <CheckCircle2 size={10} className="text-emerald-500" /> Renovación en 14 días
            </p>
            <p className="text-[9px] font-bold text-slate-500">
              Restantes: <span className="text-slate-900">{remainingCredits.toFixed(2)} min</span>
            </p>
          </div>
        </div>
      </header>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        
        {/* COL IZQUIERDA: CONFIG & DEBUG */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-slate-100 rounded-[3rem] p-8 shadow-sm">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
                  <Settings2 size={20} />
                </div>
                <h3 className="text-lg font-black text-slate-800">Parámetros Técnicos</h3>
              </div>
              <button className="text-[10px] font-black text-blue-600 uppercase flex items-center gap-2 hover:bg-blue-50 px-4 py-2 rounded-xl transition-all">
                <Save size={14} /> Guardar Draft
              </button>
            </div>

            <div className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Identidad de la IA</label>
                  <input 
                    value={config.name} 
                    onChange={(e) => setConfig({...config, name: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-4 text-sm font-bold focus:ring-4 focus:ring-blue-500/5 outline-none transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Motor de Inferencia</label>
                  <select className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-4 text-sm font-bold outline-none appearance-none">
                    <option>GPT-4o (Standard)</option>
                    <option>GPT-4-Turbo (Advanced)</option>
                    <option>Llama-3-70b (Fast)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">System Prompt (Contexto)</label>
                <textarea 
                  rows={4}
                  value={config.context}
                  onChange={(e) => setConfig({...config, context: e.target.value})}
                  className="w-full bg-slate-50 border border-slate-100 rounded-3xl p-5 text-sm font-medium leading-relaxed focus:bg-white transition-all outline-none resize-none"
                />
              </div>
            </div>
          </div>

          {/* TERMINAL DE DEBUG REAL-TIME */}
          <div className="bg-[#0F172A] rounded-[2.5rem] p-6 font-mono overflow-hidden shadow-2xl">
             <div className="flex items-center justify-between mb-4 border-b border-white/5 pb-4">
               <div className="flex items-center gap-2">
                 <Terminal size={14} className="text-emerald-400" />
                 <span className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">System Logs</span>
               </div>
               <div className="flex gap-1">
                  <div className="w-2 h-2 rounded-full bg-rose-500/20" />
                  <div className="w-2 h-2 rounded-full bg-amber-500/20" />
                  <div className="w-2 h-2 rounded-full bg-emerald-500/20" />
               </div>
             </div>
             <div className="space-y-2 min-h-[100px]">
                {logs.map((log, i) => (
                  <div key={i} className="text-[11px] flex gap-3 animate-in slide-in-from-left-4 duration-300">
                    <span className="text-slate-600 shrink-0">{log.time}</span>
                    <span className="text-emerald-400/90 tracking-tight leading-relaxed">{log.msg}</span>
                  </div>
                ))}
             </div>
          </div>
        </div>

        {/* COL DERECHA: EL SIMULADOR */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#0F172A] rounded-[4rem] p-10 h-[640px] relative overflow-hidden border-[8px] border-slate-800 shadow-2xl flex flex-col justify-between">
            <div className={`absolute -top-20 left-1/2 -translate-x-1/2 w-[350px] h-[350px] bg-blue-600/10 blur-[100px] transition-opacity duration-1000 ${isSessionActive ? 'opacity-100' : 'opacity-0'}`} />

            <div className="relative z-10 flex flex-col items-center">
              <div className="bg-white/5 backdrop-blur-md border border-white/10 px-5 py-2.5 rounded-full mb-16">
                <p className="text-[9px] font-black text-white/70 uppercase tracking-[0.3em] flex items-center gap-2">
                  <Activity size={14} className={isSessionActive ? 'text-emerald-400 animate-pulse' : 'text-slate-600'} />
                  {isConnecting ? 'Establishing Link...' : isSessionActive ? 'Voice Stream Live' : 'Ready for Testing'}
                </p>
              </div>

              {/* BOTÓN DINÁMICO */}
              <div className="relative group mb-16">
                {isSessionActive && (
                  <div className="absolute -inset-12 bg-blue-500/10 rounded-full blur-3xl animate-pulse" />
                )}
                <button 
                  onClick={isSessionActive ? stopSimulation : startSimulation}
                  disabled={isConnecting || (!isSessionActive && remainingCredits <= 0)}
                  className={`w-32 h-32 rounded-full flex items-center justify-center transition-all duration-500 border-4 border-white/5 relative z-10 ${
                    isConnecting || (!isSessionActive && remainingCredits <= 0)
                      ? 'bg-slate-700 cursor-not-allowed opacity-50'
                      : isSessionActive 
                        ? 'bg-rose-500 shadow-[0_0_60px_rgba(244,63,94,0.3)] hover:scale-105 active:scale-90' 
                        : 'bg-blue-600 shadow-[0_0_60px_rgba(37,99,235,0.3)] hover:scale-105 active:scale-90'
                  }`}
                >
                  {isConnecting ? (
                    <Loader2 size={48} className="text-white animate-spin" />
                  ) : isSessionActive ? (
                    <StopCircle size={48} className="text-white" />
                  ) : remainingCredits <= 0 ? (
                    <XCircle size={48} className="text-white" />
                  ) : (
                    <Play size={48} className="text-white fill-white ml-2" />
                  )}
                </button>
              </div>

              {/* VISUALIZADOR DE ONDA */}
              <div className="flex items-end gap-2 h-20 mb-4">
                {volume.map((v, i) => (
                  <div 
                    key={i} 
                    className={`w-2.5 rounded-full transition-all duration-100 ${
                      isSessionActive 
                        ? 'bg-gradient-to-t from-blue-600 via-blue-400 to-blue-200 shadow-[0_0_15px_rgba(37,99,235,0.4)]' 
                        : 'bg-white/5'
                    }`} 
                    style={{ height: `${v}%` }}
                  />
                ))}
              </div>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                {isSessionActive ? 'Escuchando voz...' : remainingCredits <= 0 ? 'Sin créditos disponibles' : 'Micrófono Inactivo'}
              </p>
            </div>

            {/* SPECS TÉCNICOS */}
            <div className="relative z-10 grid grid-cols-2 gap-4">
               <div className="bg-white/5 border border-white/5 p-5 rounded-[2rem] backdrop-blur-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <Globe size={12} className="text-blue-400" />
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Latencia</span>
                  </div>
                  <p className="text-sm font-black text-white">142ms <span className="text-[9px] text-emerald-500 ml-1">Ultra-Low</span></p>
               </div>
               <div className="bg-white/5 border border-white/5 p-5 rounded-[2rem] backdrop-blur-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <Shield size={12} className="text-emerald-400" />
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Security</span>
                  </div>
                  <p className="text-sm font-black text-white">Encrypted</p>
               </div>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL DE CRÉDITOS AGOTADOS */}
      {showOutOfCredits && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-[2rem] max-w-md w-full p-8 shadow-2xl animate-in zoom-in-95">
            <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertTriangle size={32} className="text-amber-600" />
            </div>
            <h3 className="text-xl font-black text-slate-900 text-center mb-2">Créditos agotados</h3>
            <p className="text-sm text-slate-500 text-center mb-8">
              Has alcanzado el límite de {credits.total} minutos de tu plan mensual. 
              Puedes esperar a la renovación automática en 14 días o adquirir un plan superior para más minutos.
            </p>
            <div className="flex gap-3">
              <button 
                onClick={() => setShowOutOfCredits(false)}
                className="flex-1 py-3 border border-slate-200 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-slate-50"
              >
                Cerrar
              </button>
              <button className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-black text-xs uppercase tracking-widest hover:bg-blue-700">
                Ver Planes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};