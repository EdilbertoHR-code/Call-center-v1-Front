import React, { useState, useEffect } from 'react';
import {
  ChevronRight, CheckCircle2, ArrowLeft, AlertCircle, ShieldCheck,
  FileText, User, Users, AlertTriangle
} from 'lucide-react';
import { api } from '../../../config/api';
import type { Agent, FormData } from './types';
import { AgentList } from './AgentList';
import { DeploymentConsole } from './DeploymentConsole';
import { VoiceCloneModal } from './VoiceCloneModal';
import { AgentAnalyticsDashboard } from './AgentAnalyticsDashboard';
import { useUser } from '@clerk/clerk-react';
import { toast } from 'sonner';

import { Step1Template } from './Step1';
import { Step3 as StepVoice } from './Step3';
import { Step5 as StepContacts } from './Step5';
import { Step6 as StepPhone } from './Step6';

export const AgentFlowManager = () => {
  const [view, setView] = useState<'list' | 'create' | 'deploying' | 'edit' | 'details'>('list');
  const [currentStep, setCurrentStep] = useState(1);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [isLoadingAgents, setIsLoadingAgents] = useState(true);
  const [selectedAgentForDetail, setSelectedAgentForDetail] = useState<Agent | null>(null);
  const [availablePhonesCount, setAvailablePhonesCount] = useState<number>(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [canCreateNewPhone, setCanCreateNewPhone] = useState<boolean>(true);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);

  const { user, isLoaded } = useUser();

  const initialFormState: FormData = {
    templateId: '',       
    name: '',          
    templateAnswers: {}, 
    knowledgeFiles: [], 
    fileWarnings: {}, 
    phoneMode: 'new',
    state: '55', 
    countryCode: '+52',
    phone: '',
    voiceId: '',  
    voiceProvider: '',
    contactos: [] 
  };

  const [form, setForm] = useState<FormData>(initialFormState);
  const [logs, setLogs] = useState<string[]>([]);
  const [deployProgress, setDeployProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState<string | null>(null);
  const [editingAgentId, setEditingAgentId] = useState<string | null>(null);
  const [showVoiceModal, setShowVoiceModal] = useState(false);
  const [customVoiceFile, setCustomVoiceFile] = useState<File | null>(null);
  const [customVoiceName, setCustomVoiceName] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ [key: string]: string }>({});
  const [canCreateAgent, setCanCreateAgent] = useState<boolean>(true);
  const [maxAgents, setMaxAgents] = useState<number>(1);
  const [currentAgentsCount, setCurrentAgentsCount] = useState<number>(0);

  const [filesToDelete, setFilesToDelete] = useState<string[]>([]);

  const ALL_STEPS = [
    { number: 1, name: 'Especialidad', icon: FileText },
    { number: 2, name: 'Identidad', icon: User },
    { number: 3, name: 'Contactos', icon: Users },
    { number: 4, name: 'Línea', icon: CheckCircle2 },
  ];

  const activeSteps = editingAgentId ? ALL_STEPS.slice(0, 2) : ALL_STEPS;
  const isLastStep = currentStep === activeSteps.length;

  useEffect(() => {
    if (isLoaded && user?.id) {
      fetchAgents(user.id);
    }
  }, [isLoaded, user?.id]);

  const fetchAgents = async (userIdStr: string, isSilentRefresh: boolean = false) => {
    if (!isSilentRefresh) setIsLoadingAgents(true);
    try {
      const res = await api.get(`/agentes?userId=${userIdStr}`);
      setAgents(res.data.data || []);
    
      if (res.data.canCreateMore !== undefined) setCanCreateAgent(res.data.canCreateMore);
      if (res.data.maxAgents !== undefined) setMaxAgents(res.data.maxAgents);
      if (res.data.currentCount !== undefined) setCurrentAgentsCount(res.data.currentCount);
    } catch (error) {
      console.error('Error al cargar agentes:', error);
    } finally {
      if (!isSilentRefresh) setIsLoadingAgents(false);
    }
  };

  const fetchAvailablePhones = async (userIdStr: string) => {
    try {
      const res = await api.get(`/agentes/check-phones?userId=${userIdStr}`);
      setAvailablePhonesCount(res.data.availableCount || 0);
      setCanCreateNewPhone(res.data.canCreateNew ?? true);
    } catch (error) {
      console.error("Error comprobando teléfonos:", error);
    }
  };

  useEffect(() => {
    if (view === 'create' && user?.id) {
      fetchAvailablePhones(user.id);
    }
  }, [view, user?.id]);

  const validateStep = (step: number): { isValid: boolean; errors: { [key: string]: string } } => {
    const errors: { [key: string]: string } = {};
    switch (step) {
      case 1:
        if (!form.templateId) errors.templateId = 'Selecciona una especialidad.';
        const textoEscrito = Object.values(form.templateAnswers || {}).join('').trim();
        const tieneArchivos = form.knowledgeFiles && form.knowledgeFiles.length > 0;
        if (textoEscrito.length < 20 && !tieneArchivos) {
          errors.templateAnswers = 'Escribe al menos 20 caracteres o sube un documento PDF/TXT con tus reglas de negocio.';
        }
        break;
      case 2:
        if (!form.name?.trim() || form.name.length < 3) errors.name = 'Nombre inválido.';
        if (!form.voiceId) errors.voiceId = 'Selecciona una voz.';
        break;
      case 3:
        if (!form.contactos || form.contactos.length === 0) errors.contactos = 'Carga al menos un prospecto.';
        break;
      case 4:
        if (form.phoneMode === 'new' && !form.state) {
          errors.state = 'Selecciona una zona de cobertura.';
        }
        break;
    }
    return { isValid: Object.keys(errors).length === 0, errors };
  };

  const handleRefresh = async () => {
    if (!user?.id) return;
    setIsRefreshing(true);
    await fetchAgents(user.id, true);
    setIsRefreshing(false);
  };

  const isStepValid = () => validateStep(currentStep).isValid;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const goToNextStep = () => {
    const { isValid, errors } = validateStep(currentStep);
    if (isValid) {
      setCurrentStep((prev) => prev + 1);
      setFieldErrors({});
    } else {
      setFieldErrors(errors);
    }
  };

  const goToPrevStep = () => {
    setCurrentStep((prev) => prev - 1);
    setFieldErrors({});
  };

  const handleCancelOperation = () => setShowCancelConfirm(true);

  const handleConfirmCancel = () => {
    setShowCancelConfirm(false);
    resetForm();
    setView('list');
    setCurrentStep(1);
  };

  const resetForm = () => {
    setForm(initialFormState);
    setEditingAgentId(null);
    setFieldErrors({});
    setFilesToDelete([]); 
  };

const handleDeploy = async () => {
    if (!isStepValid()) return;
    setView('deploying');
    setDeployProgress(10);
    const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
    
    try {
      const payloadData = {
        userId: user?.id,
        templateId: form.templateId,
        name: form.name,
        templateAnswers: form.templateAnswers,
        voiceId: form.voiceId,
        voiceProvider: form.voiceProvider,
        contactos: form.contactos,
        phoneMode: form.phoneMode,
        state: form.state,
        countryCode: form.countryCode,
        phone: form.phone,
        filesToDelete: filesToDelete, 
      };
      
      const formData = new FormData();
      formData.append('payload', JSON.stringify(payloadData));
      
      // 🚨 ASEGÚRATE DE QUE DICE 'knowledgeFiles' AQUÍ
      if (form.knowledgeFiles && form.knowledgeFiles.length > 0) {
        form.knowledgeFiles.forEach((file: any) => {
          if (file instanceof File) {
             formData.append('knowledgeFiles', file); 
          }
        });
      }

      // ✨ ESTA ES LA CLAVE: Forzar el Content-Type para asegurar el envío de binarios
      const requestConfig = {
        headers: {
          'Content-Type': 'multipart/form-data',
        }
      };

      if (editingAgentId) {
        setLogs(['✏️ Guardando cambios...', '⚡ Sincronizando con el servidor...']);
        setDeployProgress(50);
      
    
        await api.put(`/agentes/${editingAgentId}`, formData, requestConfig);
        
        setDeployProgress(100);
        setLogs(prev => [...prev, '✅ Actualización completada.']);
      } else {
        setLogs(['🚀 Iniciando orquestación...', '📦 Preparando identidad y reglas...']);
        await sleep(1000);
        
        if (form.knowledgeFiles.length > 0) {
          setDeployProgress(25);
          setLogs(prev => [...prev, `📄 Subiendo documentos para entrenamiento RAG...`]);
          await sleep(1500);
        }

        setDeployProgress(50);
        setLogs(prev => [...prev, `📞 Solicitando línea telefónica (LADA ${form.state})...`]);
        await sleep(1500);
        
        setDeployProgress(85);
        setLogs(prev => [...prev, '⚡ Finalizando despliegue en clúster central...']);
        
        // ✨ Le pasamos la configuración del header aquí
        await api.post('/agentes/crear', formData, requestConfig);
        
        setDeployProgress(100);
        setLogs(prev => [...prev, '✅ ¡Agente desplegado con éxito!']);
      }

      if (user?.id) fetchAgents(user.id);
      setTimeout(() => {
        setView('list');
        resetForm();
        setCurrentStep(1);
      }, 2500);

    } catch (error) {
      console.error("Error en despliegue:", error);
      setDeployProgress(100);
      setLogs((prev) => [...prev, '❌ FATAL: Error en el servidor al procesar el agente.']);
      setTimeout(() => setView(editingAgentId ? 'edit' : 'create'), 3500);
    }
  };

  const handleEdit = (agent: Agent) => {
    setEditingAgentId(agent.id);
    setFilesToDelete([]); 

    setForm({
      ...initialFormState,
      templateId: agent.templateId || '',
      name: agent.name || '',
      templateAnswers: (agent as any).customVariables || (agent as any).templateAnswers || {}, // ✨ Leemos las reglas de customVariables
      knowledgeFiles: (agent as any).knowledgeFiles || [], 
      voiceId: agent.voiceId || '',
      voiceProvider: agent.voiceProvider || '',
      contactos: [], 
      phoneMode: 'reuse',
      state: '55',
      countryCode: '+52',
      phone: agent.phone || '',
    });
    setView('edit');
    setCurrentStep(1);
  };

  const stepProps = {
    form,
    handleInputChange,
    isPlaying,
    setIsPlaying,
    setForm,
    setShowVoiceModal,
    fieldErrors,
    availablePhonesCount,
    canCreateNewPhone,
    isEditing: !!editingAgentId,
    setFilesToDelete
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1: return <Step1Template {...stepProps} />; 
      case 2: return <StepVoice {...stepProps} />;
      case 3: return <StepContacts {...stepProps} />;
      case 4: return <StepPhone {...stepProps} />;
      default: return null;
    }
  };

  
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100/80 p-2 md:p-4 font-sans antialiased">
      
      {view === 'list' && (
        <AgentList
          agents={agents}
          isLoading={isLoadingAgents}
          canCreateAgent={canCreateAgent}
          maxAgents={maxAgents}
          currentAgentsCount={currentAgentsCount}
          onRefresh={handleRefresh}
          isRefreshing={isRefreshing}
          onNewAgent={() => { resetForm(); setView('create'); }}
          onEdit={handleEdit}
          onDelete={async (id) => {
            const backup = [...agents];
            setAgents(prev => prev.filter(a => a.id !== id));
            try {
              await api.delete(`/agentes/${id}?userId=${user?.id}`);
              if (user?.id) fetchAgents(user.id, true);
            } catch (error) {
              setAgents(backup);
              toast.error('Error al intentar eliminar el agente.');
            }
          }}
          onViewDetails={(agent) => { setSelectedAgentForDetail(agent); setView('details'); }}
        />
      )}

      {view === 'deploying' && <DeploymentConsole logs={logs} deployProgress={deployProgress} />}

      {(view === 'create' || view === 'edit') && (
        <div className="max-w-4xl mx-auto animate-in fade-in slide-in-from-bottom-6 duration-500">
          <button
            onClick={handleCancelOperation}
            className="mb-2 flex items-center gap-1.5 text-slate-500 font-semibold text-[10px] uppercase tracking-wider hover:text-rose-600 transition-all group"
          >
            <ArrowLeft size={12} className="group-hover:-translate-x-1 transition-transform" />
            Cancelar y salir
          </button>

          <div className="bg-white/90 backdrop-blur-sm border border-white/40 rounded-2xl shadow-xl overflow-hidden flex flex-col transition-all">
            
          
            <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 px-4 py-3 md:px-6 md:py-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-blue-300 text-[9px] font-black uppercase tracking-widest">
                    Módulo de Despliegue
                  </span>
                  <h1 className="text-base md:text-xl font-black tracking-tight text-white drop-shadow-sm">
                    {editingAgentId ? '✏️ Editar Agente' : '✨ Crear Nuevo Agente'}
                  </h1>
                </div>
                <div className="flex items-center gap-2 bg-white/20 px-2.5 py-1.5 rounded-lg border border-white/30 backdrop-blur-sm">
                  <ShieldCheck className={isStepValid() ? "text-emerald-300" : "text-amber-300"} size={14} />
                  <div className="text-left">
                    <p className="text-[8px] font-bold text-slate-200 uppercase">Validación</p>
                    <p className="text-[10px] font-bold leading-tight text-white">
                      {isStepValid() ? '✅ Todo listo' : '⚠️ Pendiente'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

         
            <div className="px-4 pt-3 pb-2 bg-white border-b border-slate-100">
              <div className="relative flex justify-between items-center">
            
                <div className="absolute top-1/2 left-0 w-full h-0.5 -translate-y-1/2 bg-slate-100 rounded-full" />
                  
                <div
                  className="absolute top-1/2 left-0 h-0.5 -translate-y-1/2 bg-blue-500 transition-all duration-300 rounded-full"
                  style={{ width: `${((currentStep - 1) / (activeSteps.length - 1)) * 100}%` }}
                />
                {activeSteps.map((step) => {
                  const isActive = currentStep === step.number;
                  const isCompleted = currentStep > step.number;
                  return (
                    <div key={step.number} className="relative flex flex-col items-center z-10">
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center font-bold transition-all border text-xs shadow-sm
                        ${isActive ? 'bg-blue-600 border-blue-600 text-white scale-105 shadow-blue-200'
                          : isCompleted ? 'bg-emerald-500 border-emerald-400 text-white'
                          : 'bg-white border-slate-200 text-slate-500'}`}>
                        {isCompleted ? <CheckCircle2 size={14} /> : step.number}
                      </div>
                      <span className={`text-[9px] font-bold uppercase mt-1.5 tracking-wide hidden sm:block
                        ${isActive ? 'text-blue-700' : isCompleted ? 'text-emerald-700' : 'text-slate-500'}`}>
                        {step.name}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

           
            <div className="flex-1 p-3 md:p-5 bg-slate-50/50">
              {renderStep()}
            </div>

          
            <footer className="p-3 md:p-4 bg-white border-t border-slate-100 flex justify-between items-center gap-3">
              <button
                disabled={currentStep === 1}
                onClick={goToPrevStep}
                className="font-bold text-[10px] uppercase tracking-wider text-slate-500 hover:text-slate-800 disabled:opacity-0 transition-all flex items-center gap-1"
              >
                <ArrowLeft size={12} /> Anterior
              </button>
              
              <button
                onClick={isLastStep ? handleDeploy : goToNextStep}
                disabled={!isStepValid()}
                className={`w-full sm:w-auto px-5 py-2 rounded-lg font-black text-[10px] uppercase tracking-widest transition-all flex items-center justify-center gap-2 shadow-sm
                  ${isStepValid()
                    ? 'bg-blue-600 text-white hover:bg-blue-700 active:scale-[0.98]'
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'}`}
              >
                {isLastStep ? (editingAgentId ? '💾 Guardar' : '🚀 Desplegar') : 'Siguiente'}
                <ChevronRight size={12} />
              </button>
            </footer>
          </div>
        </div>
      )}

      {view === 'details' && selectedAgentForDetail && (
        <AgentAnalyticsDashboard agent={selectedAgentForDetail} onBack={() => setView('list')} />
      )}

      {showCancelConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl max-w-xs w-full p-5 text-center animate-in zoom-in-95">
            <AlertTriangle size={40} className="text-rose-500 mx-auto mb-3" />
            <h3 className="text-base font-black text-slate-900">¿Abandonar configuración?</h3>
            <p className="text-xs text-slate-500 mt-2 mb-5 font-medium">Perderás todo el progreso.</p>
            <div className="flex gap-2">
              <button onClick={() => setShowCancelConfirm(false)} className="flex-1 py-2 rounded-lg text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 transition">Volver</button>
              <button onClick={handleConfirmCancel} className="flex-1 py-2 rounded-lg text-xs font-bold bg-rose-600 text-white shadow-sm hover:bg-rose-700 transition">Sí, salir</button>
            </div>
          </div>
        </div>
      )}

      <VoiceCloneModal
        show={showVoiceModal}
        onClose={() => setShowVoiceModal(false)}
        customVoiceName={customVoiceName}
        setCustomVoiceName={setCustomVoiceName}
        customVoiceFile={customVoiceFile}
        setCustomVoiceFile={setCustomVoiceFile}
        onSave={() => setShowVoiceModal(false)}
      />

    </div>
  );
};

export default AgentFlowManager;