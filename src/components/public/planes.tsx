import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles, Cpu, Loader2, Phone, Bot, Headphones,
  Building2, FileText, Volume2, CheckCircle2,
  Activity, Globe, RefreshCcw, MessageSquare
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
    <div className="relative w-full flex items-center justify-center py-2">
      <div className="relative w-40 h-40 md:w-48 md:h-48">
        {status === 'success' && (
          <>
            <div className="absolute inset-0 rounded-full border-2 border-blue-400/30 animate-ping" />
            <div className="absolute inset-0 rounded-full border border-blue-300/20 animate-ping" style={{ animationDelay: '0.3s' }} />
          </>
        )}
        
        <svg width="100%" height="100%" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" className="drop-shadow-xl">
          <circle cx="100" cy="70" r="28" fill="#1E293B" />
          <circle cx="88" cy="65" r="3.5" fill="white" className={status === 'success' ? 'animate-pulse' : ''} />
          <circle cx="112" cy="65" r="3.5" fill="white" className={status === 'success' ? 'animate-pulse' : ''} />
          
          {status === 'success' ? (
            <ellipse cx="100" cy="80" rx="7" ry="5" fill="#1E293B" className="animate-pulse" />
          ) : (
            <path d="M93 80 Q100 85 107 80" stroke="#1E293B" strokeWidth="2" fill="none" />
          )}
          
          <rect x="77" y="103" width="46" height="55" rx="23" fill="#1E293B" />
          <path d="M123 120 L148 112 L152 126 L133 138" fill="#1E293B" stroke="#1E293B" strokeWidth="5" strokeLinecap="round" />
          
          <g transform="translate(143, 102)">
            <rect x="0" y="0" width="22" height="36" rx="4" fill="#3B82F6" className={status === 'success' ? 'animate-bounce' : ''} />
            <rect x="2.5" y="4" width="17" height="10" rx="2" fill="#EFF6FF" />
            <circle cx="11" cy="22" r="2" fill="#EFF6FF" />
            {status === 'success' && (
              <>
                <path d="M24 8 L29 8" stroke="#3B82F6" strokeWidth="2" className="animate-pulse" />
                <path d="M26 12 L31 12" stroke="#3B82F6" strokeWidth="2" className="animate-pulse" style={{ animationDelay: '0.15s' }} />
                <path d="M24 16 L29 16" stroke="#3B82F6" strokeWidth="2" className="animate-pulse" style={{ animationDelay: '0.3s' }} />
              </>
            )}
          </g>
        </svg>
        
        <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap">
          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
            status === 'success' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-600'
          }`}>
            {status === 'success' ? 'Hablando...' : 'Listo'}
          </span>
        </div>
      </div>
    </div>
  );
};

// ==================== COMPONENTE DE TRANSCRIPCIÓN ====================
const TranscriptPanel = ({ messages }: { messages: { sender: 'user' | 'agent'; text: string }[] }) => {
  const bottomRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="bg-white/80 backdrop-blur-xl rounded-xl border border-slate-200/60 h-48 md:h-56 flex flex-col">
      <div className="p-2 border-b border-slate-200/80 flex items-center gap-1.5">
        <MessageSquare size={14} className="text-blue-500" />
        <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Transcripción</span>
      </div>
      <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
        {messages.length === 0 ? (
          <div className="h-full flex items-center justify-center text-slate-400 text-xs">
            La conversación aparecerá aquí...
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] px-2.5 py-1.5 rounded-xl text-xs ${
                msg.sender === 'user' 
                  ? 'bg-blue-600 text-white rounded-br-sm' 
                  : 'bg-slate-100 text-slate-800 rounded-bl-sm'
              }`}>
                {msg.text}
              </div>
            </div>
          ))
        )}
        <div ref={bottomRef} />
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

  // Cargar datos iniciales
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

  // Auto-selección de voz según género del template
  useEffect(() => {
    if (currentTemplate && voices.length > 0) {
      setDynamicValues({});
      const filteredVoices = voices.filter(v => v.gender === currentTemplate.gender);
      setSelectedVoice(filteredVoices.length > 0 ? filteredVoices[0] : null);
    }
  }, [selectedTemplateId, currentTemplate?.gender, voices]);

  // Limitar longitud del teléfono
  useEffect(() => {
    setPhone((prev) => prev.length > requiredLength ? prev.slice(0, requiredLength) : prev);
  }, [countryCode, requiredLength]);

  // WebSocket para transcripción y fin de llamada
  useEffect(() => {
    let eventSource: EventSource | null = null;
    if (callStatus === 'ringing' || callStatus === 'success') {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';
      eventSource = new EventSource(`${apiUrl}/agentes/stream?room=${phone}`);
      
      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'SYSTEM' && data.msg === 'CALL_ENDED') {
            setCallStatus('ended');
            toast.info('Llamada finalizada correctamente.');
            eventSource?.close();
          }
          if (data.type === 'MESSAGE' && data.text) {
            setTranscript(prev => [...prev, {
              sender: data.role === 'agent' ? 'agent' : 'user',
              text: data.text
            }]);
          }
        } catch (e) {}
      };
    }
    return () => { if (eventSource) eventSource.close(); };
  }, [callStatus, phone]);

  // Auto-reset después de 3 segundos en estado 'ended'
  useEffect(() => {
    if (callStatus === 'ended') {
      autoResetTimeoutRef.current = setTimeout(() => {
        resetDemo();
      }, 3000);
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
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 size={40} className="animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <>
      <style>{`
        @keyframes float { 0% { transform: translateY(0px); } 50% { transform: translateY(-10px); } 100% { transform: translateY(0px); } }
        .animate-float { animation: float 4s ease-in-out infinite; }
        .glass-panel { background: rgba(255, 255, 255, 0.7); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); border: 1px solid rgba(255, 255, 255, 0.5); }
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: #f1f5f9; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
      `}</style>

      <div className="w-full min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/20 to-indigo-50/30 font-sans text-slate-800 relative overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[600px] h-[600px] bg-blue-400/10 blur-[100px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-emerald-400/10 blur-[100px] rounded-full" />

        {/* HEADER */}
        <header className="relative z-20 border-b border-slate-200/40 bg-white/40 backdrop-blur-xl">
          <div className="max-w-[1400px] mx-auto px-4 py-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="bg-gradient-to-br from-blue-600 to-indigo-600 p-1.5 rounded-lg text-white">
                <Globe size={18} />
              </div>
              <h1 className="text-lg font-black text-slate-900">AgentFlow <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">Live</span></h1>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1 bg-emerald-50/80 border border-emerald-200 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] font-black text-emerald-700 uppercase tracking-wider">En línea</span>
            </div>
          </div>
        </header>

        <div className="relative z-10 max-w-[1400px] mx-auto px-4 py-4">
          
          {/* VISTA DE LLAMADA ACTIVA */}
          {(callStatus === 'success' || callStatus === 'ringing' || callStatus === 'ended') ? (
            <div className="flex flex-col lg:flex-row gap-4 animate-in fade-in zoom-in-95 duration-300">
              <div className="lg:w-1/2 glass-panel rounded-2xl p-4 flex flex-col items-center">
                <AnimatedCharacter status={callStatus} />
                <h2 className="text-xl font-black text-slate-900 mt-2 mb-1">
                  {callStatus === 'ended' ? 'Llamada finalizada' : 'Agente en línea'}
                </h2>
                <p className="text-xs text-slate-600 text-center max-w-xs">
                  {callStatus === 'ended' 
                    ? 'Volviendo a la configuración en unos segundos...' 
                    : 'El agente está hablando contigo. No cierres esta ventana.'}
                </p>
                {callStatus === 'ended' && (
                  <button onClick={resetDemo} className="mt-4 group px-4 py-1.5 bg-white hover:bg-slate-50 text-slate-800 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm border border-slate-200">
                    <RefreshCcw size={12} className="group-hover:rotate-180 transition-transform duration-500 text-blue-600" /> 
                    Nueva prueba ahora
                  </button>
                )}
              </div>
              
              <div className="lg:w-1/2 glass-panel rounded-2xl p-3 flex flex-col">
                <h3 className="text-sm font-black text-slate-800 mb-2 flex items-center gap-1.5">
                  <Activity size={14} className="text-blue-500" />
                  Conversación en tiempo real
                </h3>
                <TranscriptPanel messages={transcript} />
                {callStatus === 'ended' && (
                  <div className="mt-2 p-2 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-1.5">
                    <CheckCircle2 size={14} className="text-emerald-600" />
                    <span className="text-xs font-medium text-emerald-800">Llamada completada exitosamente</span>
                  </div>
                )}
              </div>
            </div>
          ) : (

            /* Interfaz de configuración */
            <div className="grid lg:grid-cols-12 gap-4 animate-in fade-in slide-in-from-bottom-4 duration-300">
              
              {/* COLUMNA IZQUIERDA: Agentes (3 columnas) y Voz */}
              <div className="lg:col-span-7 space-y-3">
                <div className="glass-panel rounded-2xl p-4">
                  <div className="flex items-center gap-1.5 mb-2">
                    <Cpu size={14} className="text-blue-500" />
                    <h2 className="text-xs font-black uppercase tracking-wider text-slate-500">Modelos Disponibles</h2>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-[320px] overflow-y-auto pr-1 custom-scrollbar">
                    {templates.map((t) => {
                      const isSelected = selectedTemplateId === t.id;
                      const Icon = t.icon;
                      return (
                        <div
                          key={t.id}
                          onClick={() => setSelectedTemplateId(t.id)}
                          className={`p-2.5 rounded-lg border transition-all cursor-pointer ${
                            isSelected ? 'border-blue-500 bg-blue-50/80 shadow-sm' : 'border-slate-200/60 bg-white/50 hover:bg-white hover:border-slate-300'
                          }`}
                        >
                          <div className="flex gap-2 items-center">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${isSelected ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-500'}`}>
                              <Icon size={16} />
                            </div>
                            <div className="min-w-0">
                              <h3 className={`text-xs font-bold truncate ${isSelected ? 'text-blue-900' : 'text-slate-800'}`}>{t.title || t.name}</h3>
                              <p className="text-[10px] text-slate-500 line-clamp-1">{t.desc}</p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="glass-panel rounded-2xl p-4">
                  <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">Motor de Voz</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {availableVoices.map((voice) => (
                      <button
                        key={voice.id}
                        type="button"
                        onClick={() => { setSelectedVoice(voice); playVoicePreview(voice.previewUrl); }}
                        className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition-all flex items-center gap-1 border ${
                          selectedVoice?.id === voice.id ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm' : 'bg-white/80 text-slate-600 border-slate-200 hover:bg-white'
                        }`}
                      >
                        <Volume2 size={10} /> {voice.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* COLUMNA DERECHA: Formulario */}
              <div className="lg:col-span-5">
                <div className="glass-panel rounded-2xl p-5">
                  <h2 className="text-base font-black text-slate-900 mb-4">Datos de la Demostración</h2>
                  
                  <div className="space-y-3">
                    {/* Formulario (sin cambios) */}
                    {/* ... */}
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