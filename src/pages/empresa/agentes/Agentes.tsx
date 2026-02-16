import React, { useState, useEffect } from 'react';
import { 
  Cpu, MessageSquare, Mic, Globe, Settings2, Sparkles, 
  ChevronRight, Wand2, ShieldCheck, CheckCircle2, Plus, 
  ArrowLeft, Zap, BrainCircuit, Fingerprint, 
  Timer, Bot, Waves, Activity, Terminal,
  Phone, FileSpreadsheet, PlayCircle, Volume2, Eye,
  MapPin, Database, Trash2, Edit3, Loader2, Clock, X
} from 'lucide-react';

import { AgentAnalyticsDashboard } from './AgentAnalyticsDashboard'; // Asegúrate que la ruta sea correcta

// --- CONFIGURACIÓN ---
const MEXICAN_STATES = [
  { code: '55', label: 'CDMX' },
  { code: '33', label: 'Jalisco' },
  { code: '81', label: 'Nuevo León' },
  { code: '442', label: 'Querétaro' },
  { code: '222', label: 'Puebla' },
  { code: '999', label: 'Yucatán' }
];

const LANGUAGE_LIST = [
  { code: 'es-MX', label: 'Español (México)', flag: '🇲🇽' },
  { code: 'es-ES', label: 'Español (España)', flag: '🇪🇸' },
  { code: 'en-US', label: 'English (USA)', flag: '🇺🇸' },
  { code: 'pt-BR', label: 'Português (Brasil)', flag: '🇧🇷' },
];

const VOICE_CATALOG = [
  { id: 'paul', name: 'Paul', type: 'Masculino', mood: 'Corporativo', lang: 'MX' },
  { id: 'elena', name: 'Elena', type: 'Femenino', mood: 'Cálida', lang: 'MX' },
  { id: 'antonio', name: 'Antonio', type: 'Masculino', mood: 'Formal', lang: 'ES' },
  { id: 'sofia', name: 'Sofía', type: 'Femenino', mood: 'Juvenil', lang: 'ES' },
  { id: 'marcus', name: 'Marcus', type: 'Masculino', mood: 'Enérgico', lang: 'US' },
  { id: 'clara', name: 'Clara', type: 'Femenino', mood: 'Ejecutiva', lang: 'MX' },
];

interface AiModel {
  id: string;
  name: string;
  desc: string; 
  speed: 'Rápido' | 'Ultra' | 'Preciso';
  icon: React.ReactNode;
}

const AI_MODELS: AiModel[] = [
  { 
    id: 'gpt-4o', 
    name: 'GPT-4 Omni', 
    desc: 'Máximo razonamiento y lógica para tareas complejas.', 
    speed: 'Rápido', 
    icon: <Zap size={20} /> 
  },
  { 
    id: 'claude-3-5', 
    name: 'Claude 3.5 Sonnet', 
    desc: 'Voz más humana, empática y natural.', 
    speed: 'Ultra', 
    icon: <Sparkles size={20} /> 
  },
  { 
    id: 'gemini-1-5', 
    name: 'Gemini 1.5 Pro', 
    desc: 'Ideal para gestionar grandes bases de datos y archivos.', 
    speed: 'Preciso', 
    icon: <Database size={20} /> 
  }
];

interface Agent {
  id: string;
  name: string;
  role: string; // Añadido
  status: string;
  calls: number;
  model: string;
  modelId: string;
  phone: string;
  voiceId: string;
  language: string;
  prompt: string;
  schedule: string;
  startTime: string;
  endTime: string;
  state: string;
}

export const AgentFlowManager = () => {
  const [view, setView] = useState<'list' | 'create' | 'deploying' | 'edit'>('list');
  const [currentStep, setCurrentStep] = useState(1);
  const [agents, setAgents] = useState<Agent[]>([
    { 
      id: '1', 
      name: 'Elena Soporte', 
      role: 'Soporte Técnico',
      status: 'Online', 
      calls: 142, 
      model: 'GPT-4o', 
      modelId: 'gpt-4o',
      phone: '+52 55 1234 5678',
      voiceId: 'elena',
      language: 'es-MX',
      prompt: 'Eres una asistente amable para soporte técnico.',
      schedule: '24/7',
      startTime: '09:00',
      endTime: '18:00',
      state: '55'
    }
  ]);
  
  const [selectedAgentForDetail, setSelectedAgentForDetail] = useState<Agent | null>(null);
  const [showAgentDetail, setShowAgentDetail] = useState(false);

  const [form, setForm] = useState({
    name: "",
    role: "",
    modelId: "gpt-4o",
    prompt: "",
    language: "es-MX",
    voiceId: "paul",
    schedule: "24/7",
    startTime: "09:00",
    endTime: "18:00",
    state: "55",
    phoneNumber: "",
    contactFile: null as File | null,
  });

  const [logs, setLogs] = useState<string[]>([]);
  const [deployProgress, setDeployProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState<string | null>(null);
  const [editingAgentId, setEditingAgentId] = useState<string | null>(null);
  const [showVoiceModal, setShowVoiceModal] = useState(false);
  const [customVoiceFile, setCustomVoiceFile] = useState<File | null>(null);
  const [customVoiceName, setCustomVoiceName] = useState('');

  // Efecto para detener la animación de voz después de 2 segundos
  useEffect(() => {
    if (isPlaying) {
      const timer = setTimeout(() => setIsPlaying(null), 2000);
      return () => clearTimeout(timer);
    }
  }, [isPlaying]);

  // Generar número automáticamente cuando cambia la región
  useEffect(() => {
    const generatePhoneNumber = () => {
      const lada = form.state;
      const number = Math.floor(10000000 + Math.random() * 90000000);
      return `+52 ${lada} ${number}`;
    };
    setForm(prev => ({ ...prev, phoneNumber: generatePhoneNumber() }));
  }, [form.state]);

  // --- LÓGICA DE DESPLIEGUE (CONSOLA) ---
  const handleDeploy = () => {
    setView('deploying');
    const messages = [
      "Iniciando protocolo de enlace con Zadaram API...",
      `Reservando número virtual en LADA ${form.state}...`,
      "Sincronizando modelo " + form.modelId.toUpperCase() + "...",
      "Configurando entorno de voz: " + form.voiceId.toUpperCase() + "...",
      "Inyectando System Prompt y restricciones...",
      "Estableciendo túnel WebRTC seguro...",
      "Nodo desplegado con éxito en la red."
    ];

    messages.forEach((msg, i) => {
      setTimeout(() => {
        setLogs(prev => [...prev, `[SYSTEM]: ${msg}`]);
        setDeployProgress(((i + 1) / messages.length) * 100);
        if (i === messages.length - 1) {
          setTimeout(() => {
            finalizeAgent();
          }, 1500);
        }
      }, i * 900);
    });
  };

  const finalizeAgent = () => {
    if (editingAgentId) {
      // Actualizar agente existente
      setAgents(prev => prev.map(agent => 
        agent.id === editingAgentId ? {
          ...agent,
          name: form.name || "Agente Zadaram",
          role: form.role,
          model: AI_MODELS.find(m => m.id === form.modelId)?.name || form.modelId,
          modelId: form.modelId,
          phone: form.phoneNumber,
          voiceId: form.voiceId,
          language: form.language,
          prompt: form.prompt,
          schedule: form.schedule,
          startTime: form.startTime,
          endTime: form.endTime,
          state: form.state,
        } : agent
      ));
    } else {
      // Crear nuevo agente
      const newAgent: Agent = {
        id: Math.random().toString(36).substr(2, 9),
        name: form.name || "Agente Zadaram",
        role: form.role,
        status: 'Online',
        calls: 0,
        model: AI_MODELS.find(m => m.id === form.modelId)?.name || form.modelId,
        modelId: form.modelId,
        phone: form.phoneNumber,
        voiceId: form.voiceId,
        language: form.language,
        prompt: form.prompt,
        schedule: form.schedule,
        startTime: form.startTime,
        endTime: form.endTime,
        state: form.state,
      };
      setAgents([newAgent, ...agents]);
    }
    setView('list');
    setCurrentStep(1);
    setLogs([]);
    setDeployProgress(0);
    setEditingAgentId(null);
    resetForm();
  };

  const resetForm = () => {
    setForm({
      name: "",
      role: "",
      modelId: "gpt-4o",
      prompt: "",
      language: "es-MX",
      voiceId: "paul",
      schedule: "24/7",
      startTime: "09:00",
      endTime: "18:00",
      state: "55",
      phoneNumber: "",
      contactFile: null,
    });
    setCustomVoiceFile(null);
    setCustomVoiceName('');
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleEdit = (agent: Agent) => {
    setEditingAgentId(agent.id);
    setForm({
      name: agent.name,
      role: agent.role,
      modelId: agent.modelId,
      prompt: agent.prompt,
      language: agent.language,
      voiceId: agent.voiceId,
      schedule: agent.schedule,
      startTime: agent.startTime,
      endTime: agent.endTime,
      state: agent.state,
      phoneNumber: agent.phone,
      contactFile: null,
    });
    setView('edit');
    setCurrentStep(1);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('¿Estás seguro de eliminar este agente?')) {
      setAgents(prev => prev.filter(agent => agent.id !== id));
    }
  };

  const handleCustomVoiceUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setCustomVoiceFile(e.target.files[0]);
    }
  };

  const handleCustomVoiceSave = () => {
    // Aquí iría la lógica para procesar la voz clonada
    // Por ahora simulamos asignando una voz personalizada
    const customVoiceId = 'custom_' + Date.now();
    alert('Voz personalizada configurada (simulación)');
    setForm({ ...form, voiceId: customVoiceId });
    setShowVoiceModal(false);
    setCustomVoiceFile(null);
    setCustomVoiceName('');
  };

  // --- VISTA: LISTA DE AGENTES ---
  const AgentList = () => (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-700">
      <header className="flex justify-between items-end">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tighter">AgentFlow</h1>
          <p className="text-slate-400 font-bold text-xs uppercase tracking-widest mt-1">Infraestructura de IA Voz & Datos</p>
        </div>
        <button 
          onClick={() => { resetForm(); setView('create'); }} 
          className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-2xl font-black flex items-center gap-2 transition-all shadow-xl shadow-blue-100 active:scale-95"
        >
          <Plus size={20} /> NUEVO AGENTE
        </button>
      </header>

      <div className="bg-white border border-slate-200 rounded-[2.5rem] shadow-sm overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr>
              <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Identidad</th>
              <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Rol / Función</th>
              <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Enlace Telefónico</th>
              <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Estado</th>
              <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Llamadas</th>
              <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {agents.map(agent => (
              <tr key={agent.id} className="hover:bg-blue-50/30 transition-colors group">
                <td className="p-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center text-blue-600 shadow-sm">
                      <Bot size={20} />
                    </div>
                    <div>
                      <p className="font-black text-slate-800 tracking-tight text-sm">{agent.name}</p>
                      <p className="text-[9px] font-bold text-slate-400 uppercase">{agent.model}</p>
                    </div>
                  </div>
                </td>
                <td className="p-6">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-100 bg-slate-50">
                    <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
                    <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wide">
                      {agent.role || "General"}
                    </span>
                  </div>
                </td>
                <td className="p-6 font-mono text-xs text-slate-500 font-bold tracking-tighter">
                  {agent.phone}
                </td>
                <td className="p-6">
                  <span className="bg-emerald-100 text-emerald-600 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border border-emerald-200 shadow-sm">
                    Activo
                  </span>
                </td>
                <td className="p-6 text-center font-black text-slate-700 text-sm">
                  {agent.calls}
                </td>
                <td className="p-6 text-right">
                  <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={() => handleEdit(agent)} 
                      className="p-2 hover:bg-white rounded-lg border border-transparent hover:border-slate-200 text-slate-400 hover:text-blue-600 transition-all"
                      aria-label="Editar"
                    >
                      <Edit3 size={16}/>
                    </button>
                    <button 
                      onClick={() => { setSelectedAgentForDetail(agent); setShowAgentDetail(true); }} 
                      className="p-2 hover:bg-white rounded-lg border border-transparent hover:border-blue-200 text-slate-400 hover:text-blue-600 transition-all shadow-sm" 
                      title="Ver Análisis"
                    >
                      <Eye size={16}/>
                    </button>
                    <button 
                      onClick={() => handleDelete(agent.id)} 
                      className="p-2 hover:bg-white rounded-lg border border-transparent hover:border-rose-200 text-slate-400 hover:text-rose-600 transition-all"
                      aria-label="Eliminar"
                    >
                      <Trash2 size={16}/>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  // --- VISTA: CONSOLA DE DESPLIEGUE ---
  const DeploymentConsole = () => (
    <div className="max-w-3xl mx-auto h-[70vh] flex flex-col justify-center animate-in zoom-in-95 duration-500">
      <div className="bg-[#0f172a] rounded-[2.5rem] border-[12px] border-slate-800 shadow-2xl p-8 font-mono relative overflow-hidden">
        <div className="flex gap-2 mb-6 border-b border-slate-700 pb-4">
          <div className="w-3 h-3 bg-rose-500 rounded-full"/>
          <div className="w-3 h-3 bg-amber-500 rounded-full"/>
          <div className="w-3 h-3 bg-emerald-500 rounded-full"/>
          <span className="text-slate-500 text-[10px] ml-4 uppercase tracking-widest font-black">Zadaram Cloud Deployment v1.0</span>
        </div>
        
        <div className="space-y-2 h-64 overflow-y-auto custom-scrollbar">
          {logs.map((log, i) => (
            <div key={i} className="flex gap-3 animate-in slide-in-from-left-2">
              <span className="text-emerald-500">✓</span>
              <p className="text-blue-200 text-xs leading-relaxed">{log}</p>
            </div>
          ))}
          <div className="flex gap-3 items-center">
            <Loader2 className="animate-spin text-blue-500" size={12} />
            <p className="text-slate-500 text-xs animate-pulse italic underline decoration-blue-900">Compilando parámetros finales...</p>
          </div>
        </div>

        <div className="mt-8 space-y-3">
          <div className="flex justify-between text-[10px] font-black text-blue-500 tracking-[0.2em]">
            <span>DESPLIEGUE EN CURSO</span>
            <span>{Math.round(deployProgress)}%</span>
          </div>
          <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden border border-slate-700">
            <div className="h-full bg-blue-600 transition-all duration-700 shadow-[0_0_15px_rgba(37,99,235,0.5)]" style={{width: `${deployProgress}%`}} />
          </div>
        </div>
      </div>
    </div>
  );

  // --- MODAL PARA CLONAR VOZ ---
  const VoiceCloneModal = () => {
    if (!showVoiceModal) return null;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
        <div className="bg-white rounded-[2.5rem] max-w-md w-full p-8 shadow-2xl relative animate-in zoom-in-95">
          <button 
            onClick={() => setShowVoiceModal(false)} 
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
                  onChange={handleCustomVoiceUpload}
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
              onClick={handleCustomVoiceSave}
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

  // --- MODAL DE DETALLES DEL AGENTE ---
  const AgentDetailModal = () => {
    if (!showAgentDetail || !selectedAgentForDetail) return null;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
        <div className="bg-white rounded-[2.5rem] max-w-4xl w-full max-h-[90vh] overflow-y-auto p-8 shadow-2xl relative animate-in zoom-in-95">
          <button 
            onClick={() => setShowAgentDetail(false)} 
            className="absolute top-6 right-6 text-slate-400 hover:text-slate-600 z-10"
          >
            <X size={24} />
          </button>
          <AgentAnalyticsDashboard agent={selectedAgentForDetail} onClose={() => setShowAgentDetail(false)} />
        </div>
      </div>
    );
  };

  // --- VISTA: CREACIÓN/EDICIÓN (WIZARD) ---
  const CreateWizard = () => {
    const isEditMode = view === 'edit';
    const buttonText = isEditMode ? 'GUARDAR CAMBIOS' : (currentStep === 6 ? 'DESPLEGAR AHORA' : 'Continuar');

    return (
      <div className="max-w-5xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-700">
        <button 
          onClick={() => setView('list')} 
          className="mb-8 flex items-center gap-2 text-slate-400 font-black text-[10px] uppercase tracking-widest hover:text-blue-600 transition-colors"
        >
          <ArrowLeft size={16} /> Cancelar Operación
        </button>

        <div className="bg-white border border-slate-100 rounded-[3.5rem] p-12 shadow-2xl min-h-[720px] flex flex-col relative overflow-hidden">
          {/* STEPPER HEADER */}
          <div className="flex justify-between mb-12 relative px-10">
            <div className="absolute top-5 left-0 w-full h-[2px] bg-slate-100 -z-10" />
            {[1,2,3,4,5,6].map(s => (
              <div 
                key={s} 
                className={`w-10 h-10 rounded-2xl flex items-center justify-center font-black transition-all border-2 
                  ${currentStep >= s ? 'bg-blue-600 border-blue-400 text-white shadow-xl shadow-blue-100' : 'bg-white border-slate-100 text-slate-200'}`}
              >
                {currentStep > s ? <CheckCircle2 size={20}/> : s}
              </div>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
            {/* PASO 1: IDENTIDAD */}
            {currentStep === 1 && (
              <div className="grid lg:grid-cols-2 gap-12 animate-in slide-in-from-right-8">
                <div className="space-y-8">
                  <h2 className="text-4xl font-black text-slate-900 tracking-tighter">
                    Identidad del <span className="text-blue-600 underline decoration-blue-100">Agente</span>
                  </h2>
                  
                  <div className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">
                        Nombre del Nodo
                      </label>
                      <input 
                        name="name" 
                        value={form.name} 
                        onChange={handleInputChange} 
                        className="w-full bg-slate-50 border-2 border-slate-100 focus:border-blue-400 focus:bg-white p-5 rounded-2xl font-bold outline-none transition-all shadow-inner" 
                        placeholder="Ej. Sofia CRM" 
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                        Rol Operativo
                      </label>
                      <input 
                        name="role" 
                        value={form.role} 
                        onChange={handleInputChange} 
                        className="w-full bg-slate-50 border-2 border-slate-100 focus:border-blue-400 focus:bg-white p-5 rounded-2xl font-bold outline-none transition-all shadow-inner" 
                        placeholder="Ej. Ventas Inmobiliarias, Atención al Cliente..." 
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1 flex items-center gap-2">
                        <Globe size={12} className="text-blue-500" /> Región Lingüística
                      </label>
                      <div className="relative group">
                        <select 
                          name="language" 
                          value={form.language} 
                          onChange={handleInputChange} 
                          className="w-full bg-slate-50 border-2 border-slate-100 focus:border-blue-400 focus:bg-white p-5 rounded-2xl font-bold outline-none transition-all appearance-none cursor-pointer text-slate-700 shadow-inner"
                        >
                          {[...LANGUAGE_LIST]
                            .sort((a, b) => a.label.localeCompare(b.label))
                            .map(lang => (
                              <option key={lang.code} value={lang.code}>
                                {lang.flag} {lang.label}
                              </option>
                            ))}
                        </select>
                        <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 group-focus-within:text-blue-500 transition-colors">
                          <ChevronRight size={18} className="rotate-90" />
                        </div>
                      </div>
                      <p className="text-[9px] text-slate-400 font-medium italic ml-1">
                        * Esto define el acento y la comprensión regional del agente.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-900 rounded-[2.5rem] p-8 text-white flex flex-col shadow-2xl border-4 border-slate-800 h-fit">
                  <span className="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <Terminal size={14}/> System Prompt
                  </span>
                  <textarea 
                    name="prompt" 
                    value={form.prompt} 
                    onChange={handleInputChange} 
                    className="bg-transparent h-64 resize-none font-mono text-sm leading-relaxed outline-none text-blue-100 custom-scrollbar" 
                    placeholder="> Define el comportamiento aquí..." 
                  />
                  <div className="mt-4 pt-4 border-t border-slate-800 flex justify-between items-center opacity-50">
                    <span className="text-[9px] font-mono">KERNEL_MODE: STABLE</span>
                    <Wand2 size={12} />
                  </div>
                </div>
              </div>
            )}

            {/* PASO 2: CEREBRO */}
            {currentStep === 2 && (
              <div className="space-y-10 animate-in zoom-in-95 max-w-2xl mx-auto">
                <div className="text-center space-y-2">
                  <h2 className="text-4xl font-black tracking-tighter text-slate-900">
                    Motor <span className="text-blue-600 italic">Cognitivo</span>
                  </h2>
                  <p className="text-slate-400 font-medium italic text-sm">
                    Selecciona la potencia de procesamiento para este nodo.
                  </p>
                </div>

                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1 flex items-center gap-2">
                      <BrainCircuit size={12} className="text-blue-500" /> Cerebro del Sistema
                    </label>
                    <div className="relative group">
                      <select 
                        name="modelId" 
                        value={form.modelId} 
                        onChange={handleInputChange} 
                        className="w-full bg-slate-50 border-2 border-slate-100 focus:border-blue-400 focus:bg-white p-5 rounded-3xl font-bold outline-none transition-all appearance-none cursor-pointer text-slate-800 shadow-inner text-lg"
                      >
                        {AI_MODELS.map(m => (
                          <option key={m.id} value={m.id}>
                            {m.name} {m.id === 'gpt-4o' ? '(Recomendado)' : ''}
                          </option>
                        ))}
                      </select>
                      <div className="absolute right-6 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 group-focus-within:text-blue-500 transition-colors">
                        <ChevronRight size={20} className="rotate-90" />
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-900 rounded-[2.5rem] p-8 text-white relative overflow-hidden shadow-2xl border-4 border-slate-800 animate-in fade-in slide-in-from-top-4 duration-500">
                    <Zap className="absolute -top-6 -right-6 w-32 h-32 text-white/5 -rotate-12" />
                    
                    <div className="relative z-10 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-3 bg-blue-600 rounded-2xl shadow-lg shadow-blue-500/20">
                            {AI_MODELS.find(m => m.id === form.modelId)?.icon}
                          </div>
                          <div>
                            <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest leading-none">Modelo Activo</p>
                            <h4 className="text-xl font-black tracking-tight mt-1">
                              {AI_MODELS.find(m => m.id === form.modelId)?.name}
                            </h4>
                          </div>
                        </div>
                        <div className="px-3 py-1 bg-white/10 rounded-lg border border-white/10 text-[9px] font-black uppercase tracking-widest">
                          {AI_MODELS.find(m => m.id === form.modelId)?.speed}
                        </div>
                      </div>

                      <p className="text-blue-100/70 text-sm leading-relaxed font-medium italic border-l-2 border-blue-500 pl-4">
                        "{AI_MODELS.find(m => m.id === form.modelId)?.desc}"
                      </p>

                      <div className="pt-4 border-t border-white/5 flex gap-6">
                        <div className="space-y-1">
                          <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Latencia</p>
                          <p className="text-[10px] font-bold text-emerald-400">OPTIMIZADA</p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Token Limit</p>
                          <p className="text-[10px] font-bold text-blue-400">128K CONTEXT</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* PASO 3: VOCES */}
            {currentStep === 3 && (
              <div className="space-y-8 animate-in fade-in slide-in-from-right-8 duration-500">
                <div className="text-center space-y-2">
                  <h2 className="text-4xl font-black tracking-tighter text-slate-900">
                    Banco de <span className="text-blue-600 italic">Voces IA</span>
                  </h2>
                  <p className="text-slate-400 font-medium italic">Selecciona el timbre y personalidad de tu agente.</p>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 max-w-5xl mx-auto">
                  {VOICE_CATALOG.map((v) => {
                    const isActive = form.voiceId === v.id;
                    const isPlayingThis = isPlaying === v.id;

                    return (
                      <button 
                        key={v.id} 
                        onClick={() => setForm({...form, voiceId: v.id})} 
                        className={`group relative p-5 rounded-[2.5rem] border-2 transition-all flex flex-col gap-3 text-left
                          ${isActive ? 'border-blue-600 bg-blue-50 shadow-xl scale-[1.02]' : 'border-slate-100 bg-white hover:border-slate-200'}`}
                      >
                        <div className="flex justify-between items-start">
                          <div 
                            onClick={(e) => { e.stopPropagation(); setIsPlaying(isPlayingThis ? null : v.id); }}
                            className={`w-10 h-10 rounded-2xl flex items-center justify-center transition-all shadow-sm cursor-pointer
                              ${isPlayingThis ? 'bg-blue-600 text-white animate-pulse' : 'bg-slate-50 text-blue-600 group-hover:bg-blue-100'}`}
                          >
                            {isPlayingThis ? <Volume2 size={16} /> : <PlayCircle size={20} />}
                          </div>
                          <div className={`px-2 py-0.5 rounded-md text-[8px] font-black uppercase tracking-widest ${isActive ? 'bg-blue-200 text-blue-700' : 'bg-slate-100 text-slate-400'}`}>
                            {v.lang}
                          </div>
                        </div>

                        <div>
                          <p className="font-black text-slate-900 text-base leading-none">{v.name}</p>
                          <p className="text-[9px] font-bold text-slate-400 uppercase mt-1">{v.type} • {v.mood}</p>
                        </div>

                        {/* Barras de onda animadas más pequeñas */}
                        <div className={`h-6 flex items-center gap-0.5 px-1 transition-opacity duration-300 ${isPlayingThis ? 'opacity-100' : 'opacity-0'}`}>
                          {[1, 2, 3, 4, 5, 6].map((bar) => (
                            <div 
                              key={bar} 
                              className="w-0.5 bg-blue-500 rounded-full animate-wave" 
                              style={{ 
                                height: `${Math.random() * 60 + 20}%`,
                                animationDelay: `${bar * 0.1}s` 
                              }} 
                            />
                          ))}
                        </div>

                        {isActive && (
                          <div className="absolute top-3 right-3 text-blue-600">
                            <CheckCircle2 size={16} />
                          </div>
                        )}
                      </button>
                    );
                  })}

                  {/* Voz personalizada - abre modal */}
                  <button 
                    onClick={() => setShowVoiceModal(true)}
                    className="group relative p-5 rounded-[2.5rem] border-2 border-dashed border-slate-200 bg-slate-50/50 hover:bg-blue-50/50 hover:border-blue-200 transition-all flex flex-col items-center justify-center gap-2 text-center min-h-[160px]"
                  >
                    <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center text-slate-400 group-hover:text-blue-600 shadow-sm transition-colors">
                      <Mic size={24} />
                    </div>
                    <div>
                      <p className="font-black text-slate-800 text-xs uppercase tracking-tighter">Clonar mi voz</p>
                      <p className="text-[9px] text-slate-400 font-medium">Sube una muestra de 30s</p>
                    </div>
                    <div className="absolute top-2 right-2">
                      <Sparkles size={14} className="text-amber-400" />
                    </div>
                  </button>
                </div>
              </div>
            )}

            {/* PASO 4: HORARIO */}
            {currentStep === 4 && (
              <div className="space-y-8 animate-in zoom-in-95 text-center max-w-2xl mx-auto">
                <h2 className="text-4xl font-black text-slate-900 tracking-tighter">Disponibilidad <span className="text-blue-600">Horaria</span></h2>
                <div className="bg-white border border-slate-100 rounded-[2.5rem] p-10 shadow-xl">
                  <div className="flex justify-center gap-4 mb-8">
                    <button
                      onClick={() => setForm({...form, schedule: "24/7"})}
                      className={`px-8 py-4 rounded-2xl font-black text-sm uppercase tracking-widest transition-all ${
                        form.schedule === "24/7" 
                          ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' 
                          : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                      }`}
                    >
                      24/7
                    </button>
                    <button
                      onClick={() => setForm({...form, schedule: "Custom"})}
                      className={`px-8 py-4 rounded-2xl font-black text-sm uppercase tracking-widest transition-all ${
                        form.schedule === "Custom" 
                          ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' 
                          : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                      }`}
                    >
                      Personalizado
                    </button>
                  </div>

                  {form.schedule === "Custom" && (
                    <div className="flex items-center justify-center gap-4 animate-in slide-in-from-top-2">
                      <div>
                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-2">Inicio</label>
                        <input
                          type="time"
                          name="startTime"
                          value={form.startTime}
                          onChange={handleInputChange}
                          className="bg-slate-50 border-2 border-slate-200 p-4 rounded-xl font-bold text-slate-700 focus:border-blue-400 outline-none"
                        />
                      </div>
                      <span className="text-slate-300 font-black">→</span>
                      <div>
                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-2">Fin</label>
                        <input
                          type="time"
                          name="endTime"
                          value={form.endTime}
                          onChange={handleInputChange}
                          className="bg-slate-50 border-2 border-slate-200 p-4 rounded-xl font-bold text-slate-700 focus:border-blue-400 outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* PASO 5: CARGA DE DATOS (CSV) */}
            {currentStep === 5 && (
              <div className="space-y-8 animate-in zoom-in-95 text-center flex flex-col items-center">
                <h2 className="text-4xl font-black text-slate-900 tracking-tighter">Carga de <span className="text-blue-600">Contactos</span></h2>
                <div className="w-full max-w-xl border-4 border-dashed border-slate-100 rounded-[3rem] p-16 bg-slate-50 hover:bg-blue-50/50 hover:border-blue-200 transition-all cursor-pointer group">
                  <FileSpreadsheet className="text-slate-300 group-hover:text-blue-600 group-hover:rotate-6 transition-all mx-auto mb-4" size={48} />
                  <p className="text-sm font-black text-slate-800 uppercase tracking-widest">Arrastra tu Base CSV</p>
                  <p className="text-xs text-slate-400 mt-2 italic font-medium">Compatible con Excel y Google Sheets</p>
                </div>
              </div>
            )}

            {currentStep === 6 && (
              <div className="space-y-10 animate-in slide-in-from-right-8 max-w-4xl mx-auto">
                <div className="text-center space-y-2">
                  <h2 className="text-4xl font-black tracking-tighter text-slate-900">
                    Enlace <span className="text-blue-600 italic">Zadaram Cloud</span>
                  </h2>
                  <p className="text-slate-400 font-medium italic">
                    Configura la región de operación para tu agente.
                  </p>
                </div>

                <div className="grid md:grid-cols-2 gap-8 bg-slate-900 rounded-[3rem] p-10 text-white shadow-2xl relative overflow-hidden border-4 border-slate-800">
                  <Phone className="absolute -bottom-10 -right-10 text-white/5 w-64 h-64" />
                  
                  {/* LADO IZQUIERDO: SELECTOR DE LADA */}
                  <div className="text-left space-y-6 relative z-10">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-blue-400 uppercase tracking-widest ml-1">
                        Zona de Cobertura (LADA)
                      </label>
                      <div className="relative group">
                        <select 
                          name="state" 
                          value={form.state} 
                          onChange={handleInputChange} 
                          className="w-full bg-slate-800 border-2 border-slate-700 focus:border-blue-500 p-5 rounded-2xl font-bold outline-none transition-all appearance-none cursor-pointer text-blue-100 shadow-inner text-lg"
                        >
                          {MEXICAN_STATES.map(s => (
                            <option key={s.code} value={s.code}>
                              {s.label} ({s.code})
                            </option>
                          ))}
                        </select>
                        <ChevronRight className="absolute right-5 top-1/2 -translate-y-1/2 rotate-90 text-slate-500 pointer-events-none" size={24} />
                      </div>
                    </div>
                    
                    <div className="p-5 bg-blue-600/10 rounded-2xl border border-blue-500/20 flex gap-4 items-start">
                      <Activity size={20} className="text-blue-400 mt-1 shrink-0" />
                      <div>
                        <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-1">
                          Asignación Dinámica
                        </p>
                        <p className="text-xs text-blue-200/80 leading-relaxed">
                          El sistema buscará y reservará automáticamente una línea disponible en la región seleccionada al iniciar el despliegue.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* LADO DERECHO: TARJETA DE ESTADO (SIN NÚMERO) */}
                  <div className="flex flex-col items-center justify-center bg-slate-800/50 rounded-[2.5rem] p-8 border-2 border-dashed border-slate-700 relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-transparent pointer-events-none" />
                    
                    <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mb-6 shadow-lg border border-slate-700">
                      <MapPin size={28} className="text-emerald-500" />
                    </div>
                    
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
                      Región Seleccionada
                    </p>
                    
                    <p className="text-2xl font-black text-white tracking-tight mb-6">
                      {MEXICAN_STATES.find(s => s.code === form.state)?.label}
                    </p>

                    <div className="flex items-center gap-2 bg-slate-900 px-4 py-2 rounded-xl border border-slate-700">
                      <div className="flex gap-1">
                        <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse" />
                        <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse delay-75" />
                        <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse delay-150" />
                      </div>
                      <span className="text-[9px] font-black text-blue-400 uppercase tracking-widest">
                        Esperando Despliegue
                      </span>
                    </div>
                  </div>
                </div>

                {/* RESUMEN FINAL */}
                <div className="bg-white border border-slate-200 rounded-[2.5rem] p-10 text-left shadow-xl relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-10 opacity-[0.02] pointer-events-none">
                    <Settings2 size={160} />
                  </div>
                  
                  <div className="flex items-center justify-between mb-8 border-b border-slate-100 pb-6">
                    <h3 className="text-xl font-black text-slate-900 flex items-center gap-2">
                      <ShieldCheck size={24} className="text-blue-600" />
                      Resumen Técnico
                    </h3>
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest bg-slate-50 px-3 py-1 rounded-lg border border-slate-100">
                      Ready to Deploy
                    </span>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-y-8 gap-x-6 relative z-10 font-bold">
                    <div className="space-y-1">
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Agente</span>
                      <p className="text-slate-800 text-sm truncate">{form.name || 'Sin Nombre'}</p>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Motor</span>
                      <p className="text-blue-600 uppercase text-sm">{form.modelId}</p>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Voz</span>
                      <p className="text-slate-800 capitalize text-sm">{form.voiceId}</p>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Región</span>
                      <p className="text-emerald-600 text-sm">
                        {MEXICAN_STATES.find(s => s.code === form.state)?.label} ({form.state})
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <footer className="mt-auto pt-10 flex justify-between items-center border-t border-slate-50">
            <button 
              disabled={currentStep === 1} 
              onClick={() => setCurrentStep(prev => prev - 1)} 
              className="font-black text-[10px] uppercase tracking-widest text-slate-400 hover:text-slate-900 disabled:opacity-0 transition-all px-4 py-2 hover:bg-slate-50 rounded-xl"
            >
              ← Regresar
            </button>
            <button 
              onClick={currentStep === 6 ? handleDeploy : () => setCurrentStep(prev => prev + 1)} 
              className="px-12 py-6 rounded-2xl font-black text-[11px] uppercase tracking-[0.3em] transition-all flex items-center gap-2 shadow-2xl bg-blue-600 text-white hover:bg-blue-700"
            >
              {buttonText}
              <ChevronRight size={18} />
            </button>
          </footer>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#FDFDFD] p-8 font-sans selection:bg-blue-100">
      {view === 'list' && <AgentList />}
      {view === 'deploying' && <DeploymentConsole />}
      {(view === 'create' || view === 'edit') && <CreateWizard />}
      <VoiceCloneModal />
      <AgentDetailModal />
    </div>
  );
};