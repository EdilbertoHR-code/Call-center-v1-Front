import { useState, useEffect, useRef } from 'react';
import {
  Sparkles, Cpu, ArrowRight, Loader2,
  Phone, Bot, Headphones, Zap,
  CheckCircle, Clock, PhoneOff, Building2,
  FileText, Volume2, XCircle, CheckCircle2, User
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import { api } from '../../config/api';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { toast } from 'sonner';

interface SandboxStatus {
  usedCalls: number;
  totalCalls: number;
  remainingCalls: number;
  canCall: boolean;
}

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

const countryConfig: Record<string, { length: number; placeholder: string; regex: RegExp; errorMsg: string }> = {
  '+52': { 
    length: 10, placeholder: '55 1234 5678', 
    regex: /^[1-9]\d{9}$/, 
    errorMsg: 'Debe tener 10 dígitos y no iniciar con 0.' 
  },
  '+1':  { 
    length: 10, placeholder: '212 555 1234', 
    regex: /^[2-9]\d{9}$/, 
    errorMsg: 'Debe tener 10 dígitos y no iniciar con 0 o 1.' 
  },
  '+51': { 
    length: 9,  placeholder: '912 345 678', 
    regex: /^9\d{8}$/, 
    errorMsg: 'Debe tener 9 dígitos e iniciar obligatoriamente con 9.' 
  },
  '+55': { 
    length: 11, placeholder: '11 91234 5678', 
    regex: /^[1-9]{2}9\d{8}$/, 
    errorMsg: 'Debe tener 11 dígitos y el celular debe iniciar con 9.' 
  },
  '+57': { 
    length: 10, placeholder: '312 345 6789', 
    regex: /^3\d{9}$/, 
    errorMsg: 'Debe tener 10 dígitos e iniciar obligatoriamente con 3.' 
  },
  '+56': { 
    length: 9,  placeholder: '9 1234 5678', 
    regex: /^9\d{8}$/, 
    errorMsg: 'Debe tener 9 dígitos e iniciar obligatoriamente con 9.' 
  },
};

const getIconForTemplate = (title: string) => {
  const t = title.toLowerCase();
  if (t.includes('venta') || t.includes('santander')) return Bot;
  if (t.includes('cobra') || t.includes('pago') || t.includes('bbva')) return Headphones;
  if (t.includes('dental') || t.includes('médic') || t.includes('clínica')) return Building2;
  return FileText;
};

export const ProspectView = ({ onOpenPlans }: { onOpenPlans?: () => void }) => {
  const navigate = useNavigate();
  const { user, isLoaded } = useUser();
  const handleOpenPlans = onOpenPlans ?? (() => navigate('/dashboard/billing'));

  const [templates, setTemplates] = useState<AgentTemplate[]>([]);
  const [voices, setVoices] = useState<Voice[]>([]);
  const [isLoadingInitial, setIsLoadingInitial] = useState(true);
  const [sandboxStatus, setSandboxStatus] = useState<SandboxStatus | null>(null);

  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [selectedVoice, setSelectedVoice] = useState<Voice | null>(null);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [countryCode, setCountryCode] = useState('+52');

  const [dynamicValues, setDynamicValues] = useState<Record<string, string>>({});
  const [isCalling, setIsCalling] = useState(false);
  const [callStatus, setCallStatus] = useState<'idle' | 'calling' | 'ringing' | 'success' | 'ended' | 'error'>('idle');
  const [showOutOfCredits, setShowOutOfCredits] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const currentTemplate = templates.find(t => t.id === selectedTemplateId) || null;
  const availableVoices = voices.filter(v => v.gender === currentTemplate?.gender);

  const currentCountry = countryConfig[countryCode] || countryConfig['+52'];
  const requiredLength = currentCountry.length;
  const isPhoneValid = currentCountry.regex.test(phone);
  
  // Validación estricta global
  const isFormValid = !!(selectedTemplateId && firstName && lastName && isPhoneValid && selectedVoice);

  const countryOptions = [
    { code: '+52', label: '🇲🇽 +52 (MX)' },
    { code: '+1',  label: '🇺🇸 +1 (US/CA)' },
    { code: '+51', label: '🇵🇪 +51 (PE)' },
    { code: '+55', label: '🇧🇷 +55 (BR)' },
    { code: '+57', label: '🇨🇴 +57 (CO)' },
    { code: '+56', label: '🇨🇱 +56 (CL)' },
  ];

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [resTemplates, resVoices] = await Promise.all([
          api.get('/templace/obtenerTemplace'),
          api.get('vapi/vocesDemo')
        ]);

        if (resTemplates.data?.length > 0) {
          const formatted = resTemplates.data.map((t: any) => ({
            ...t,
            icon: getIconForTemplate(t.title || t.name)
          }));
          setTemplates(formatted);
          setSelectedTemplateId(formatted[0].id);
        }

        if (resVoices.data?.length > 0) {
          setVoices(resVoices.data);
        }
      } catch (err) {
        toast.error("Error al sincronizar datos del servidor.");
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
      if (filteredVoices.length > 0) {
        setSelectedVoice(filteredVoices[0]);
      } else {
        setSelectedVoice(null);
      }
    }
  }, [selectedTemplateId, currentTemplate?.gender, voices]);

  useEffect(() => {
    setPhone((prev) => {
      const max = requiredLength;
      return prev.length > max ? prev.slice(0, max) : prev;
    });
  }, [countryCode, requiredLength]);

  useEffect(() => {
    if (!isLoaded || !user?.id) return;
    api.get(`/agentes/sandbox/status?userId=${user.id}`)
      .then((res) => {
        setSandboxStatus(res.data);
        if (res.data && !res.data.canCall) setCallStatus('ended');
      })
      .catch((e) => console.error(e));
  }, [isLoaded, user?.id]);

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
            toast.info('La llamada ha finalizado.');
            setTimeout(() => setShowOutOfCredits(true), 1500);
            eventSource?.close();
          }
        } catch (e) { console.error('Error parseando stream:', e); }
      };
    }
    return () => { if (eventSource) eventSource.close(); };
  }, [callStatus, phone]);

  const playVoicePreview = (url: string) => {
    if (!url) {
      toast.error("Esta voz no tiene un audio de prueba disponible.");
      return;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    const audio = new Audio(url);
    audioRef.current = audio;
    audio.play().catch(e => {
      console.error("Error al reproducir audio", e);
      toast.error("No se pudo reproducir el audio.");
    });
  };

  const handleStartRealCall = async () => {
    if (!sandboxStatus?.canCall) { setShowOutOfCredits(true); return; }
    
    if (!isPhoneValid) {
      toast.error(`Número inválido para ${countryCode}. ${currentCountry.errorMsg}`);
      return;
    }

    const missingFields = currentTemplate?.contactFields?.filter(f => f.required && !dynamicValues[f.key]?.trim()) || [];
    if (missingFields.length > 0) {
      toast.error(`Completa los datos requeridos: ${missingFields.map(f => f.label).join(', ')}`);
      return;
    }

    setIsCalling(true);
    setCallStatus('calling');
    try {
      await api.post(`/agentes/sandbox/llamar?userId=${user?.id}`, {
        templateId: selectedTemplateId,
        voiceId: selectedVoice?.id,
        voiceProvider: selectedVoice?.vapiProvider,
        contactName: `${firstName.trim()} ${lastName.trim()}`,
        contactPhone: phone,        
        countryCode: countryCode,  
        customVariables: dynamicValues 
      });
      setCallStatus('ringing');
      await new Promise(r => setTimeout(r, 1600));
      setCallStatus('success');
      toast.success('¡Llamada en curso!');
      if (sandboxStatus) setSandboxStatus({ ...sandboxStatus, canCall: false, usedCalls: 1, remainingCalls: 0 });
    } catch (err: any) {
      setCallStatus('error');
      toast.error(err.response?.data?.error || "Error al conectar la llamada.");
    } finally { setIsCalling(false); }
  };

  if (isLoadingInitial) {
    return <LoadingSpinner variant="default" size="lg" title="Sincronizando con Call Center IA..." />;
  }

  const hasUsedCall = callStatus === 'ended' || !sandboxStatus?.canCall;

  return (
    <div className="w-full min-h-screen bg-[#F8FAFC] pb-12 font-sans text-slate-900">
      {/* BANNER STATUS */}
      <div className="bg-slate-900 text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="bg-blue-500/20 text-blue-400 border border-blue-500/30 px-2.5 py-0.5 rounded-full text-[0.65rem] font-bold tracking-widest flex items-center gap-1.5 uppercase">
              <Zap size={12} /> Sandbox Activo
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-bold">
            <Clock size={12} className="text-slate-400" />
            <span className="text-slate-400 hidden sm:inline">Créditos de prueba:</span>
            <span className={hasUsedCall ? 'text-rose-400' : 'text-emerald-400'}>
              {hasUsedCall ? '0/1' : '1/1'}
            </span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 pt-8 pb-4">
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
          Prueba tu <span className="text-blue-600">Agente IA</span>
        </h1>
        <p className="mt-1 text-slate-500 text-sm font-medium">
          Selecciona una plantilla y experimenta una llamada real en vivo.
        </p>
      </div>

      <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* COLUMNA IZQUIERDA: catálogo de agentes + voces */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 p-6">
            <h2 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-5 flex items-center gap-2">
              <Cpu size={14} /> 1. Selección de Agente Base
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[460px] overflow-y-auto pr-2 custom-scrollbar">
              {templates.map((t) => {
                const isSelected = selectedTemplateId === t.id;
                const Icon = t.icon;
                return (
                  <div
                    key={t.id}
                    onClick={() => !hasUsedCall && callStatus !== 'success' && setSelectedTemplateId(t.id)}
                    /* ✨ CAMBIOS AQUÍ: p-4 en lugar de p-5 para hacerla más compacta */
                    className={`relative p-4 rounded-xl border transition-all cursor-pointer ${
                      isSelected ? 'border-blue-500 bg-blue-50/40 shadow-sm ring-1 ring-blue-500/20' : 'border-slate-200 hover:border-slate-300 bg-white'
                    } ${hasUsedCall ? 'opacity-50 grayscale cursor-not-allowed' : ''}`}
                  >
                    <div className="flex gap-3 items-start">
                      {/* ✨ CAMBIOS AQUÍ: Icono un poco más pequeño (18px) y padding (p-2) */}
                      <div className={`p-2 rounded-xl shrink-0 transition-colors ${isSelected ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                        <Icon size={18} />
                      </div>
                      <div className="flex-1 min-w-0 pr-5">
                        <h3 className="font-bold text-sm text-slate-800 leading-tight">{t.title || t.name}</h3>
                        {/* ✨ CAMBIOS AQUÍ: Texto más pequeño (11px), menos margen (mt-1) y cortado en 2 líneas (line-clamp-2) */}
                        <p className="text-[11px] text-slate-500 mt-1 leading-snug line-clamp-2">{t.desc}</p>
                      </div>
                    </div>
                    {isSelected && (
                      /* ✨ CAMBIOS AQUÍ: Ajuste en la posición del check */
                      <div className="absolute top-3 right-3 text-blue-500 bg-white rounded-full">
                        <CheckCircle size={18} className="fill-blue-50" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* SECCIÓN VOCES */}
            <div className="mt-8 pt-6 border-t border-slate-100">
              <label className="flex items-center justify-between text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">
                <span><Volume2 size={12} className="inline mr-1" /> Motor de Voz ({currentTemplate?.gender === 'mujer' ? 'Femenino' : 'Masculino'})</span>
                <span className="normal-case text-slate-400 font-medium">Clic para escuchar</span>
              </label>

              {availableVoices.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {availableVoices.map((voice) => {
                    const isVoiceSelected = selectedVoice?.id === voice.id;
                    return (
                      <div
                        key={voice.id}
                        onClick={() => {
                          if (callStatus === 'success' || hasUsedCall) return;
                          setSelectedVoice(voice);
                          playVoicePreview(voice.previewUrl);
                        }}
                        className={`relative px-3 py-2.5 rounded-lg border flex items-center gap-2 cursor-pointer transition-all duration-200 ${
                          isVoiceSelected
                            ? 'border-blue-500 bg-blue-50 text-blue-700 font-bold'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 font-medium'
                        } ${hasUsedCall || callStatus === 'success' ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        <div className="flex-1 min-w-0 text-center">
                          <p className="text-xs truncate" title={voice.name}>{voice.name}</p>
                        </div>
                        {isVoiceSelected && <CheckCircle size={14} className="absolute right-2 text-blue-500 shrink-0" />}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-xs text-slate-500 italic p-4 border border-dashed rounded-lg bg-slate-50 text-center">
                  Cargando voces disponibles...
                </div>
              )}
            </div>
          </div>
        </div>

        {/* COLUMNA DERECHA: Formulario */}
        <div className="lg:col-span-4">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 overflow-hidden flex flex-col h-full sticky top-4">
            <div className="p-6 flex-1 overflow-y-auto custom-scrollbar">
              
              {/* Información Base */}
              <div className="mb-6">
                <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                  <User size={14} /> 2. Datos del Prospecto
                </h3>
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="space-y-1.5">
                    <label className="text-[9px] font-bold text-slate-500 ml-1">NOMBRE</label>
                    <input 
                      value={firstName} 
                      onChange={e => setFirstName(e.target.value)} 
                      disabled={callStatus === 'success' || hasUsedCall} 
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:bg-white focus:border-blue-400 focus:ring-2 focus:ring-blue-100 outline-none transition-all" 
                      placeholder="Ej. Juan" 
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[9px] font-bold text-slate-500 ml-1">APELLIDO</label>
                    <input 
                      value={lastName} 
                      onChange={e => setLastName(e.target.value)} 
                      disabled={callStatus === 'success' || hasUsedCall} 
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:bg-white focus:border-blue-400 focus:ring-2 focus:ring-blue-100 outline-none transition-all" 
                      placeholder="Ej. Pérez" 
                    />
                  </div>
                </div>
                
                <div className="space-y-1.5">
                  <label className="text-[9px] font-bold text-slate-500 ml-1 flex justify-between">
                    TELÉFONO DE PRUEBA 
                    {phone && !isPhoneValid && <span className="text-red-500 lowercase font-medium flex items-center gap-1"><XCircle size={10}/>Inválido</span>}
                  </label>
                  <div className={`flex rounded-xl border bg-slate-50 overflow-hidden focus-within:ring-2 transition-all ${
                      phone.length > 0 
                        ? isPhoneValid 
                          ? 'border-emerald-300 ring-emerald-100 focus-within:ring-emerald-100 bg-emerald-50/30' 
                          : 'border-red-300 ring-red-100 focus-within:ring-red-100 bg-red-50/30'
                        : 'border-slate-200 focus-within:ring-blue-100 focus-within:border-blue-400'
                    }`}>
                    <select
                      value={countryCode}
                      onChange={e => { setCountryCode(e.target.value); setPhone(''); }}
                      disabled={callStatus === 'success' || hasUsedCall}
                      className="bg-transparent px-2 py-2.5 text-xs font-bold border-r border-slate-200 outline-none cursor-pointer rounded-l-xl"
                    >
                      {countryOptions.map(opt => (
                        <option key={opt.code} value={opt.code}>{opt.code}</option>
                      ))}
                    </select>
                    <input
                      value={phone}
                      onChange={e => setPhone(e.target.value.replace(/\D/g, ''))}
                      maxLength={requiredLength}
                      disabled={callStatus === 'success' || hasUsedCall}
                      className="w-full px-3 py-2.5 bg-transparent text-sm font-mono font-bold outline-none rounded-r-xl placeholder:font-sans placeholder:font-medium placeholder:text-slate-400"
                      placeholder={currentCountry.placeholder}
                    />
                    {phone.length > 0 && isPhoneValid && (
                      <div className="flex items-center pr-3"><CheckCircle2 size={18} className="text-emerald-500" /></div>
                    )}
                  </div>
                </div>
              </div>

              {/* Campos Dinámicos */}
              {currentTemplate?.contactFields && currentTemplate.contactFields.length > 0 && (
                <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                  <h3 className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-4 flex items-center gap-2 bg-blue-50/50 p-2.5 rounded-lg border border-blue-100">
                    <Sparkles size={14} className="text-blue-500" /> Contexto Específico
                  </h3>
            
                  <div className="grid grid-cols-1 gap-y-4">
                    {currentTemplate.contactFields.map((field) => {
                      const textToCheck = `${field.key} ${field.label}`.toLowerCase();
                      let inputType = "text";
                      let inputStep = undefined;

                      if (/(saldo|monto|precio|cantidad|descuento|pago|costo|total|deuda|limitecredito|credito)/i.test(textToCheck)) {
                        inputType = "number"; inputStep = "any"; 
                      } else if (/(fecha|date|dia|día|vencimiento)/i.test(textToCheck)) {
                        inputType = "date";
                      } else if (/(correo|email)/i.test(textToCheck)) {
                        inputType = "email";
                      }

                      return (
                        <div key={field.key} className="relative space-y-1.5">
                          <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block ml-1 truncate" title={field.label}>
                            {field.label} {field.required && <span className="text-blue-500">*</span>}
                          </label>
                          
                          <div className="relative">
                            {inputType === 'number' && (
                              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">$</div>
                            )}
                            <input
                              type={inputType}
                              step={inputStep}
                              value={dynamicValues[field.key] || ''}
                              onChange={(e) => setDynamicValues({ ...dynamicValues, [field.key]: e.target.value })}
                              disabled={callStatus === 'success' || hasUsedCall}
                              className={`w-full py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:bg-white focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all placeholder:font-normal placeholder:text-slate-400
                                ${inputType === 'number' ? 'pl-7 pr-3' : 'px-3'} 
                              `}
                              placeholder={inputType === 'date' ? '' : (field.placeholder || `Ej. ${field.label}`)}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* ACTION FOOTER */}
            <div className="p-5 bg-slate-50 border-t border-slate-200 shrink-0">
              {callStatus === 'success' ? (
                <div className="bg-emerald-600 rounded-2xl p-5 text-center text-white shadow-lg shadow-emerald-200/50 animate-in zoom-in-95">
                  <Phone size={28} className="mx-auto mb-2 animate-bounce opacity-90" />
                  <h4 className="font-black text-sm uppercase">Llamada en Curso</h4>
                  <p className="text-emerald-100 text-[10px] font-bold tracking-widest mt-1">ATENDIENDO LLAMADA...</p>
                </div>
              ) : hasUsedCall ? (
                <div className="bg-white rounded-2xl p-5 text-center border border-slate-200 shadow-sm animate-in fade-in">
                  <h4 className="font-black text-slate-800 text-sm mb-1">Prueba Finalizada</h4>
                  <p className="text-slate-500 text-xs mb-4 leading-snug">Adquiere un plan para desbloquear la automatización completa.</p>
                  <button onClick={handleOpenPlans} className="w-full py-3 bg-slate-900 text-white font-bold rounded-xl flex items-center justify-center gap-2 text-sm hover:bg-black hover:shadow-md transition-all">
                    Ver Planes <ArrowRight size={14} />
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleStartRealCall}
                  disabled={!isFormValid || isCalling}
                  className={`relative w-full py-4 font-black text-sm rounded-2xl flex items-center justify-center gap-2 transition-all overflow-hidden group 
                    ${isFormValid && !isCalling
                      ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-200 active:scale-[0.98]'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    }`}
                >
                  {isFormValid && !isCalling && (
                    <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:animate-[shimmer_1.5s_infinite]"></div>
                  )}
                  {isCalling ? <><Loader2 size={18} className="animate-spin" /> Conectando...</> : <><Phone size={18} /> Iniciar Llamada de Prueba</>}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* OVERLAY FIN DE CRÉDITOS */}
      {showOutOfCredits && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl max-w-sm w-full shadow-2xl overflow-hidden animate-in zoom-in-95 border border-white/20 p-8 text-center">
            <div className="w-16 h-16 mx-auto bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/30 mb-6 rotate-3">
              <Sparkles size={28} className="text-white" />
            </div>
            <h3 className="text-xl font-black text-slate-900 mb-2">¡Prueba Finalizada!</h3>
            <p className="text-sm text-slate-500 mb-8 leading-relaxed px-2 font-medium">
              Has experimentado el poder de nuestra IA. Activa un plan hoy para automatizar todo tu flujo de llamadas.
            </p>
            <div className="space-y-3">
              <button onClick={handleOpenPlans} className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all active:scale-95 text-sm">
                Ver Planes y Precios
              </button>
              <button onClick={() => setShowOutOfCredits(false)} className="w-full py-2 text-xs font-bold text-slate-400 hover:text-slate-600 transition-all">
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};