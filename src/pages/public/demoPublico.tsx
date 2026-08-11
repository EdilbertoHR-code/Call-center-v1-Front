import { useState, useEffect, useRef } from 'react';
import {
  Sparkles, Cpu, Loader2, Phone, Bot, Headphones,
  Building2, FileText, Volume2,  CheckCircle2,
  Activity,  RefreshCcw, MessageSquare, Mic, Zap
} from 'lucide-react';
import { api } from '../../config/api';
import { toast } from 'sonner';

// ==================== INTERFACES ====================
interface TemplateField {
  key: string;
  label: string;
  placeholder?: string;
  required?: boolean;
}

interface AgentTemplate {
  id: string;
  title: string;
  name?: string;
  desc: string;
  gender: 'mujer' | 'hombre';
  fieldSchema?: TemplateField[];
  contactFields?: TemplateField[];
  icon?: any;
}

interface Voice {
  id: string;
  name: string;
  vapiProvider: string;
  previewUrl: string;
  gender: 'mujer' | 'hombre';
}

// ==================== CONFIGURACIÓN DE PAÍSES ====================
const countryConfig: Record<string, { length: number; placeholder: string; regex: RegExp; errorMsg: string }> = {
  '+52': { length: 10, placeholder: '55 1234 5678', regex: /^[1-9]\d{9}$/, errorMsg: 'Debe tener 10 dígitos.' },
  '+1':  { length: 10, placeholder: '212 555 1234', regex: /^[2-9]\d{9}$/, errorMsg: 'Debe tener 10 dígitos.' },
  '+51': { length: 9,  placeholder: '912 345 678', regex: /^9\d{8}$/, errorMsg: 'Debe iniciar con 9.' },
  '+55': { length: 11, placeholder: '11 91234 5678', regex: /^[1-9]{2}9\d{8}$/, errorMsg: 'Debe iniciar con 9.' },
  '+57': { length: 10, placeholder: '312 345 6789', regex: /^3\d{9}$/, errorMsg: 'Debe iniciar con 3.' },
  '+56': { length: 9,  placeholder: '9 1234 5678', regex: /^9\d{8}$/, errorMsg: 'Debe iniciar con 9.' },
};

const getIconForTemplate = (title: string) => {
  const t = title.toLowerCase();
  if (t.includes('venta') || t.includes('santander')) return Bot;
  if (t.includes('cobra') || t.includes('pago') || t.includes('bbva')) return Headphones;
  if (t.includes('dental') || t.includes('médic') || t.includes('clínica')) return Building2;
  return FileText;
};

// ==================== COMPONENTE DE PERSONAJE ANIMADO ====================
const AnimatedCharacter = ({ status }: { status: string }) => {
  return (
    <div className="relative w-full flex items-center justify-center py-4">
      <div className="relative w-40 h-40 md:w-48 md:h-48 transition-transform duration-700">
        {status === 'success' && (
          <>
            <div className="absolute inset-0 rounded-full border-2 border-blue-400/40 animate-ping" style={{ animationDuration: '2s' }} />
            <div className="absolute inset-0 rounded-full border-2 border-indigo-300/30 animate-ping" style={{ animationDelay: '0.4s', animationDuration: '2s' }} />
            <div className="absolute inset-0 rounded-full border border-blue-200/20 animate-ping" style={{ animationDelay: '0.8s', animationDuration: '2s' }} />
          </>
        )}
        
        <svg width="100%" height="100%" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" className="drop-shadow-xl">
          <g className={status === 'success' ? 'animate-pulse' : ''}>
            <circle cx="100" cy="70" r="30" fill="#1E293B" />
          </g>
          <circle cx="86" cy="65" r="4" fill="white" className={status === 'success' ? 'animate-pulse' : ''} />
          <circle cx="114" cy="65" r="4" fill="white" className={status === 'success' ? 'animate-pulse' : ''} />
          
          {status === 'success' ? (
            <ellipse cx="100" cy="83" rx="8" ry="6" fill="#1E293B" className="animate-pulse" />
          ) : (
            <path d="M92 83 Q100 89 108 83" stroke="#1E293B" strokeWidth="2.5" fill="none" />
          )}
          
          <rect x="74" y="105" width="52" height="62" rx="26" fill="#1E293B" />
          <path d="M126 125 L155 112 L160 128 L138 146" fill="#1E293B" stroke="#1E293B" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          
          <g transform="translate(148, 102)">
            <rect x="0" y="0" width="24" height="40" rx="5" fill="#3B82F6" className={`${status === 'success' ? 'animate-bounce' : ''} shadow-md`} />
            <rect x="3" y="5" width="18" height="12" rx="3" fill="#EFF6FF" />
            <circle cx="12" cy="26" r="2.5" fill="#EFF6FF" />
            {status === 'success' && (
              <>
                <path d="M26 10 L34 10" stroke="#3B82F6" strokeWidth="2.5" className="animate-pulse" />
                <path d="M28 15 L36 15" stroke="#60A5FA" strokeWidth="2" className="animate-pulse" style={{ animationDelay: '0.2s' }} />
                <path d="M26 20 L34 20" stroke="#3B82F6" strokeWidth="2.5" className="animate-pulse" style={{ animationDelay: '0.4s' }} />
              </>
            )}
          </g>
        </svg>
        
        <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap">
          <span className={`text-[11px] font-bold px-3.5 py-1.5 rounded-full shadow-sm transition-colors duration-500 ${
            status === 'success' ? 'bg-blue-100 text-blue-700 border border-blue-200' : 'bg-white text-slate-600 border border-slate-200'
          }`}>
            {status === 'success' ? (
              <span className="flex items-center gap-1.5">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                </span>
                En línea
              </span>
            ) : 'Listo'}
          </span>
        </div>
      </div>
    </div>
  );
};

// ==================== COMPONENTE DE TRANSCRIPCIÓN MEJORADO ====================
const TranscriptPanel = ({ messages }: { messages: { sender: 'user' | 'agent'; text: string }[] }) => {
  const bottomRef = useRef<HTMLDivElement>(null);
  
  // Scrolleo suave y controlado: Solo scrollea cuando hay nuevos mensajes, no en cada letra.
  useEffect(() => {
    if (bottomRef.current) {
        // Usa block: 'nearest' para no ser tan agresivo con la vista.
        bottomRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messages.length]); // <-- Dependencia en el largo, no en el contenido en sí.

  return (
    <div className="bg-white/90 backdrop-blur-md rounded-2xl border border-slate-200 h-56 flex flex-col shadow-sm overflow-hidden">
      <div className="p-2.5 border-b border-slate-100 flex items-center gap-2 bg-gradient-to-r from-blue-50/50 to-transparent">
        <MessageSquare size={14} className="text-blue-500" />
        <span className="text-[10px] font-black text-slate-600 uppercase tracking-wider">Transcripción en vivo</span>
        {messages.length > 0 && (
          <span className="ml-auto text-[9px] font-bold text-blue-600 bg-blue-100 px-2 py-0.5 rounded-full">
            {messages.length} msgs
          </span>
        )}
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5 custom-scrollbar scroll-smooth">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-400 text-xs gap-2">
            <div className="p-2 bg-slate-50 rounded-full">
              <Mic size={18} className="opacity-40 animate-pulse text-blue-500" />
            </div>
            <span className="font-medium">Esperando conversación...</span>
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-2 duration-200`}>
              <div className={`max-w-[85%] px-3 py-2 rounded-xl text-xs shadow-sm font-medium leading-relaxed ${
                msg.sender === 'user' 
                  ? 'bg-blue-600 text-white rounded-br-sm' 
                  : 'bg-slate-50 text-slate-700 rounded-bl-sm border border-slate-200'
              }`}>
                {msg.text}
              </div>
            </div>
          ))
        )}
        <div ref={bottomRef} className="h-2" />
      </div>
    </div>
  );
};

// ==================== COMPONENTE PRINCIPAL ====================
export const ExpoDemo = () => {
  const [templates, setTemplates] = useState<AgentTemplate[]>([]);
  const [voices, setVoices] = useState<Voice[]>([]);
  const [isLoadingInitial, setIsLoadingInitial] = useState(true);

  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [selectedVoice, setSelectedVoice] = useState<Voice | null>(null);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [countryCode, setCountryCode] = useState('+52');

  const [dynamicValues, setDynamicValues] = useState<Record<string, string>>({});
  const [isCalling, setIsCalling] = useState(false);
  const [callStatus, setCallStatus] = useState<'idle' | 'calling' | 'ringing' | 'success' | 'ended' | 'error'>('idle');
  
  const [transcript, setTranscript] = useState<{ sender: 'user' | 'agent'; text: string }[]>([]);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const autoResetTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const currentTemplate = templates.find(t => t.id === selectedTemplateId) || null;
  const availableVoices = voices.filter(v => v.gender === currentTemplate?.gender);

  const currentCountry = countryConfig[countryCode] || countryConfig['+52'];
  const requiredLength = currentCountry.length;
  const isPhoneValid = currentCountry.regex.test(phone);
  
  const isFormValid = !!(selectedTemplateId && firstName && lastName && isPhoneValid && selectedVoice);

  const countryOptions = [
    { code: '+52', label: '🇲🇽 +52' },
    { code: '+1',  label: '🇺🇸 +1' },
    { code: '+51', label: '🇵🇪 +51' },
    { code: '+57', label: '🇨🇴 +57' },
    { code: '+56', label: '🇨🇱 +56' },
  ];

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [resTemplates, resVoices] = await Promise.all([
          api.get('/templace/obtenerTemplaceP'),
          api.get('vapi/vocesDemoP')
        ]);

        if (resTemplates.data?.length > 0) {
          const formatted = resTemplates.data.map((t: any) => ({ ...t, icon: getIconForTemplate(t.title || t.name) }));
          setTemplates(formatted);
          setSelectedTemplateId(formatted[0].id);
        }
        if (resVoices.data?.length > 0) setVoices(resVoices.data);
      } catch (err) {
        toast.error("Error al sincronizar con el servidor.");
      } finally {
        setIsLoadingInitial(false);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    if (currentTemplate && voices.length > 0) {
      setDynamicValues({});
      const filteredVoices = voices.filter(v => v.gender === currentTemplate.gender);
      setSelectedVoice(filteredVoices.length > 0 ? filteredVoices[0] : null);
    }
  }, [selectedTemplateId, currentTemplate?.gender, voices]);

  useEffect(() => {
    setPhone((prev) => prev.length > requiredLength ? prev.slice(0, requiredLength) : prev);
  }, [countryCode, requiredLength]);

 
  useEffect(() => {
    let eventSource: EventSource | null = null;
    if (callStatus === 'ringing' || callStatus === 'success') {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';
      const roomPhone = phone.replace(/\D/g, '').slice(-10);
      eventSource = new EventSource(`${apiUrl}/agentes/stream?room=${roomPhone}`);
      
      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          
          if (data.type === 'SYSTEM' && data.msg === 'CALL_ENDED') {
            setCallStatus('ended');
            toast.info('Llamada finalizada correctamente.');
            eventSource?.close();
            return;
          }

          const isMessage = data.type === 'MESSAGE' || data.type === 'IA' || data.type === 'CLIENTE';
          if (isMessage) {
            const textToSave = data.text || data.msg;
            const senderToSave = (data.role === 'agent' || data.type === 'IA') ? 'agent' : 'user';
            
            if (textToSave && textToSave.trim() !== '') {
                setTranscript(prev => {
                    if (prev.length === 0) {
                        return [{ sender: senderToSave, text: textToSave }];
                    }
                    
                    const copy = [...prev];
                    const lastMsg = copy[copy.length - 1];
                    
                  
                    if (lastMsg.sender === senderToSave) {
                        lastMsg.text = textToSave;
                    } else {
          
                        copy.push({ sender: senderToSave, text: textToSave });
                    }
                    return copy;
                });
            }
          }
        } catch (e) {
          console.error("Error parseando SSE:", e);
        }
      };

      eventSource.onerror = (err) => console.error("Error en SSE:", err);
    }
    
    return () => { if (eventSource) eventSource.close(); };
  }, [callStatus, phone]);

  useEffect(() => {
    if (callStatus === 'ended') {
      autoResetTimeoutRef.current = setTimeout(() => {
        resetDemo();
      }, 4000);
    }
    return () => {
      if (autoResetTimeoutRef.current) clearTimeout(autoResetTimeoutRef.current);
    };
  }, [callStatus]);

  const playVoicePreview = (url: string) => {
    if (!url) return toast.error("Sin audio de prueba.");
    if (audioRef.current) { audioRef.current.pause(); audioRef.current.currentTime = 0; }
    const audio = new Audio(url);
    audioRef.current = audio;
    audio.play().catch(e => console.error(e));
  };

  const handleStartExpoCall = async () => {
    if (!isPhoneValid) return toast.error(`Número inválido para ${countryCode}.`);
    const missingFields = currentTemplate?.contactFields?.filter(f => f.required && !dynamicValues[f.key]?.trim()) || [];
    if (missingFields.length > 0) return toast.error(`Completa: ${missingFields.map(f => f.label).join(', ')}`);

    setIsCalling(true);
    setCallStatus('calling');
    setTranscript([]);
    try {
      await api.post(`/agentes/sandbox/llamar/publico`, {
        templateId: selectedTemplateId,
        voiceId: selectedVoice?.id,
        voiceProvider: selectedVoice?.vapiProvider,
        contactName: `${firstName.trim()} ${lastName.trim()}`,
        contactPhone: phone,
        countryCode: countryCode,
        customVariables: dynamicValues
      });
      setCallStatus('ringing');
      setTimeout(() => setCallStatus('success'), 1500);
    } catch (err: any) {
      setCallStatus('error');
      toast.error(err.response?.data?.error || "Error al conectar.");
    } finally { setIsCalling(false); }
  };

  const resetDemo = () => {
    setCallStatus('idle');
    setPhone('');
    setDynamicValues({});
    setTranscript([]);
    if (autoResetTimeoutRef.current) clearTimeout(autoResetTimeoutRef.current);
  };

  if (isLoadingInitial) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center pt-16">
        <Loader2 size={36} className="animate-spin text-blue-600 mb-2" />
        <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Cargando...</span>
      </div>
    );
  }

  return (
    <>
      <style>{`
        @keyframes float { 0% { transform: translateY(0px); } 50% { transform: translateY(-8px); } 100% { transform: translateY(0px); } }
        @keyframes shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
        .animate-float { animation: float 4s ease-in-out infinite; }
        .animate-float-delayed { animation: float 5s ease-in-out 2s infinite; }
        .glass-panel { background: rgba(255, 255, 255, 0.7); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); border: 1px solid rgba(255, 255, 255, 0.5); }
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
        .shimmer-effect { background: linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent); background-size: 200% 100%; animation: shimmer 2.5s infinite linear; }
      `}</style>

      <div className="w-full min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/20 to-indigo-50/30 font-sans text-slate-800 relative overflow-hidden pt-24 lg:pt-28 pb-12">
        
        <div className="absolute top-[10%] left-[-5%] w-[400px] h-[400px] bg-blue-400/10 blur-[100px] rounded-full animate-float pointer-events-none" />
        <div className="absolute bottom-[0%] right-[-5%] w-[450px] h-[450px] bg-emerald-400/10 blur-[100px] rounded-full animate-float-delayed pointer-events-none" />

        <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6">
          
          {/* ================= VISTA DE LLAMADA ACTIVA ================= */}
          {(callStatus === 'success' || callStatus === 'ringing' || callStatus === 'ended') ? (
            <div className="flex flex-col lg:flex-row gap-5 animate-in fade-in zoom-in-95 duration-500 max-w-4xl mx-auto">
              
              <div className="lg:w-1/2 glass-panel rounded-[1.5rem] p-6 flex flex-col items-center justify-center shadow-lg transition-all hover:shadow-xl">
                <AnimatedCharacter status={callStatus} />
                <h2 className="text-2xl font-black text-slate-900 mt-4 mb-2 bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent text-center">
                  {callStatus === 'ended' ? 'Llamada finalizada' : 'Llamada en progreso'}
                </h2>
                <p className="text-xs text-slate-500 text-center max-w-[250px] leading-relaxed font-medium">
                  {callStatus === 'ended' 
                    ? 'Preparando los sistemas para una nueva demostración...' 
                    : 'Contesta el teléfono y activa el altavoz para hablar con la IA.'}
                </p>
                
                {callStatus === 'ended' && (
                  <button onClick={resetDemo} className="mt-6 group px-5 py-2.5 bg-white hover:bg-slate-50 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm border border-slate-200 transition-all hover:shadow-md hover:-translate-y-0.5 active:translate-y-0">
                    <RefreshCcw size={14} className="group-hover:rotate-180 transition-transform duration-500 text-blue-600" /> 
                    Nueva demostración
                  </button>
                )}
                
                {callStatus === 'ringing' && (
                  <div className="mt-5 flex items-center gap-2 text-xs text-blue-700 bg-blue-50/80 border border-blue-100 px-4 py-2 rounded-full shadow-sm">
                    <Loader2 size={14} className="animate-spin" />
                    <span className="font-bold tracking-wide">Llamando...</span>
                  </div>
                )}
              </div>
              
              <div className="lg:w-1/2 glass-panel rounded-[1.5rem] p-5 flex flex-col shadow-lg min-h-[380px]">
                <h3 className="text-sm font-black text-slate-800 mb-4 flex items-center gap-2 tracking-tight">
                  <Activity size={16} className="text-blue-600" />
                  Monitor de Actividad
                  {callStatus === 'success' && <Zap size={14} className="text-amber-500 ml-auto animate-pulse" />}
                </h3>
                
                <div className="flex-1 min-h-0">
                  <TranscriptPanel messages={transcript} />
                </div>
                
                {callStatus === 'ended' && (
                  <div className="mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-center gap-2 animate-in slide-in-from-top-2">
                    <CheckCircle2 size={16} className="text-emerald-600" />
                    <span className="text-xs font-bold text-emerald-800">Interacción completada</span>
                  </div>
                )}
              </div>
            </div>

          ) : (

            /* ================= INTERFAZ DE CONFIGURACIÓN ================= */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 animate-in fade-in slide-in-from-bottom-8 duration-700">
              
              <div className="lg:col-span-7 flex flex-col gap-5">
                
                <div className="glass-panel rounded-3xl p-5 md:p-6 shadow-lg">
                  <div className="flex items-center gap-2.5 mb-4">
                    <Cpu size={18} className="text-blue-500" />
                    <h2 className="text-xs font-black uppercase tracking-wider text-slate-700">Casos de Uso Inteligentes</h2>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[340px] overflow-y-auto pr-1.5 custom-scrollbar">
                    {templates.map((t) => {
                      const isSelected = selectedTemplateId === t.id;
                      const Icon = t.icon;
                      return (
                        <div
                          key={t.id}
                          onClick={() => setSelectedTemplateId(t.id)}
                          className={`p-3.5 rounded-2xl border-2 transition-all duration-200 cursor-pointer group hover:-translate-y-0.5 ${
                            isSelected 
                              ? 'border-blue-500 bg-blue-50/70 shadow-sm' 
                              : 'border-slate-200/70 bg-white/60 hover:bg-white hover:border-slate-300'
                          }`}
                        >
                          <div className="flex gap-3 items-center">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors duration-300 ${isSelected ? 'bg-blue-600 text-white shadow-md' : 'bg-slate-100 text-slate-500 group-hover:text-blue-600'}`}>
                              <Icon size={18} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <h3 className={`text-xs font-black truncate tracking-tight ${isSelected ? 'text-blue-900' : 'text-slate-800'}`}>{t.title || t.name}</h3>
                              <p className="text-[10px] text-slate-500 line-clamp-2 leading-tight mt-0.5 font-medium">{t.desc}</p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="glass-panel rounded-3xl p-5 md:p-6 shadow-lg">
                  <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <Volume2 size={14} /> Motor de Voz
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {availableVoices.map((voice) => (
                      <button
                        key={voice.id}
                        type="button"
                        onClick={() => { setSelectedVoice(voice); playVoicePreview(voice.previewUrl); }}
                        className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all duration-200 flex items-center gap-1.5 border hover:-translate-y-px ${
                          selectedVoice?.id === voice.id 
                            ? 'bg-indigo-600 text-white border-indigo-500 shadow-md shadow-indigo-500/20' 
                            : 'bg-white/80 text-slate-600 border-slate-200 hover:bg-white hover:border-slate-300 hover:shadow-sm'
                        }`}
                      >
                        <Volume2 size={12} className={selectedVoice?.id === voice.id ? 'animate-pulse' : ''} /> {voice.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col h-full animate-in fade-in slide-in-from-bottom-8 duration-700 delay-100">
                <div className="glass-panel rounded-3xl p-6 md:p-7 shadow-lg flex flex-col h-full">
                  <div className="mb-6">
                    <h2 className="text-xl font-black text-slate-900 tracking-tight">Parámetros de Prueba</h2>
                    <p className="text-xs text-slate-500 font-medium mt-1">Ingresa tus datos para inyectar contexto a la IA.</p>
                  </div>
                  
                  <div className="space-y-4 flex-1">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest pl-1">Nombre</label>
                        <input 
                          value={firstName} 
                          onChange={e => setFirstName(e.target.value)} 
                          className="w-full px-4 py-3 bg-white/70 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 outline-none transition-all placeholder:text-slate-400"
                          placeholder="Ej. Roberto" 
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest pl-1">Apellido</label>
                        <input 
                          value={lastName} 
                          onChange={e => setLastName(e.target.value)}
                          className="w-full px-4 py-3 bg-white/70 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 outline-none transition-all placeholder:text-slate-400"
                          placeholder="Ej. Gómez" 
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest pl-1">Número Celular</label>
                      <div className={`flex rounded-xl border bg-white/70 overflow-hidden transition-all ${phone && !isPhoneValid ? 'border-red-400 ring-2 ring-red-100' : 'border-slate-200 focus-within:bg-white focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/10'}`}>
                        <select 
                          value={countryCode} 
                          onChange={e => { setCountryCode(e.target.value); setPhone(''); }} 
                          className="bg-transparent px-3 py-3 text-xs font-bold text-slate-700 border-r border-slate-200 outline-none cursor-pointer"
                        >
                          {countryOptions.map(opt => <option key={opt.code} value={opt.code}>{opt.label}</option>)}
                        </select>
                        <input 
                          type="tel" 
                          value={phone} 
                          onChange={e => setPhone(e.target.value.replace(/\D/g, ''))}
                          className="w-full px-4 py-3 bg-transparent text-sm font-mono font-bold text-slate-900 outline-none placeholder:text-slate-400 tracking-wider"
                          placeholder={currentCountry.placeholder} 
                        />
                      </div>
                    </div>

                    {currentTemplate?.contactFields && currentTemplate.contactFields.length > 0 && (
                      <div className="pt-4 border-t border-slate-200/80 animate-in fade-in duration-500">
                        <label className="text-[10px] font-black text-blue-600 uppercase tracking-widest flex items-center gap-1.5 mb-3 pl-1">
                          <Sparkles size={12}/> Variables del Escenario
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {currentTemplate.contactFields.map(field => {
                            const isNum = /(saldo|monto|precio|cantidad|limitecredito)/i.test(`${field.key} ${field.label}`);
                            const inputType = isNum ? "number" : "text";
                            return (
                              <div key={field.key} className="space-y-1.5 relative">
                                <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest truncate block pl-1">{field.label}</label>
                                <div className="relative">
                                  {isNum && <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">$</span>}
                                  <input 
                                    type={inputType} 
                                    value={dynamicValues[field.key] || ''} 
                                    onChange={e => setDynamicValues({ ...dynamicValues, [field.key]: e.target.value })}
                                    className={`w-full py-3 bg-white/70 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 outline-none transition-all placeholder:text-slate-400 ${isNum ? 'pl-7 pr-3' : 'px-4'}`}
                                    placeholder={field.placeholder || "Definir valor..."} 
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="pt-6 mt-auto">
                      <button 
                        onClick={handleStartExpoCall} 
                        disabled={!isFormValid || isCalling}
                        className={`w-full h-12 rounded-xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all duration-300 relative overflow-hidden group
                          ${isFormValid && !isCalling 
                            ? 'bg-slate-900 hover:bg-blue-600 text-white shadow-lg shadow-slate-900/20 hover:shadow-xl hover:scale-[1.02] active:scale-[0.98]' 
                            : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                        }`}
                      >
                        {isFormValid && !isCalling && <div className="absolute inset-0 w-full h-full shimmer-effect opacity-50" />}
                        {isCalling ? (
                          <><Loader2 size={16} className="animate-spin" /> Conectando Sistemas...</>
                        ) : (
                          <><Phone size={14} className="group-hover:animate-bounce" /> Lanzar Demostración</>
                        )}
                      </button>
                    </div>

                  </div>
                </div>
              </div>

            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default ExpoDemo;