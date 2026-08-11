import React, { useState, useEffect } from 'react';
import {
  ChevronRight, CheckCircle2, ArrowLeft, AlertCircle, ShieldCheck,
  Clock, Mic, Globe, Cpu, MapPin, FileText, XCircle, AlertTriangle
} from 'lucide-react';
import { api } from '../../../config/api';
import type { Agent, FormData } from './types';
import { AgentList } from './AgentList';
import { DeploymentConsole } from './DeploymentConsole';
import { VoiceCloneModal } from './VoiceCloneModal';
import { AgentAnalyticsDashboard } from './AgentAnalyticsDashboard';
import { useUser } from '@clerk/clerk-react';
import { LANGUAGE_GROUPS } from './constants';

import { Step1 } from './Step1';
import { Step2 } from './Step2';
import { Step3 } from './Step3';
import { Step4 } from './Step4';
import { Step5 } from './Step5';
import { Step6 } from './Step6';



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
    name: '',
    role: '',
    modelId: 'gpt-4o',
    prompt: '',
    language: 'es-MX',
    voiceId: '',
    schedule: '',
    startTime: '',
    endTime: '',
    state: '55',
    contactos: [],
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

  const ALL_STEPS = [
    { number: 1, name: 'Información básica', icon: FileText },
    { number: 2, name: 'Modelo IA', icon: Cpu },
    { number: 3, name: 'Voz del agente', icon: Mic },
    { number: 4, name: 'Horario', icon: Clock },
    { number: 5, name: 'Contactos', icon: MapPin },
    { number: 6, name: 'Teléfono', icon: CheckCircle2 },
  ];

  const activeSteps = editingAgentId ? ALL_STEPS.slice(0, 4) : ALL_STEPS;
  const isLastStep = currentStep === activeSteps.length;

  useEffect(() => {
    if (isLoaded && user?.id) {
      fetchAgents(user.id);
    }
  }, [isLoaded, user?.id]);

  const fetchAgents = async (userIdStr: string, isSilentRefresh: boolean = false) => {
    if (!isSilentRefresh) {
      setIsLoadingAgents(true);
    }
    try {
      const res = await api.get(`/agentes?userId=${userIdStr}`);
      setAgents(res.data.data || []);
      if (res.data.canCreateMore !== undefined) setCanCreateAgent(res.data.canCreateMore);
      if (res.data.maxAgents !== undefined) setMaxAgents(res.data.maxAgents);
      if (res.data.currentCount !== undefined) setCurrentAgentsCount(res.data.currentCount);
      console.log("Datos recibidos de agentes ", res.data);
    } catch (error) {
      console.error('Error al cargar agentes:', error);
    } finally {
      if (!isSilentRefresh) {
        setIsLoadingAgents(false);
      }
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
        if (!form.name?.trim()) errors.name = 'El nombre es obligatorio';
        if (!form.role?.trim()) errors.role = 'El rol es obligatorio';
        if (!form.prompt?.trim()) errors.prompt = 'El prompt es obligatorio';
        if (!form.language) errors.language = 'Selecciona un idioma';
        break;
      case 2:
        if (!form.modelId) errors.modelId = 'Selecciona un modelo';
        break;
      case 3:
        if (!form.voiceId) errors.voiceId = 'Selecciona o clona una voz';
        break;
      case 4:
        if (!form.schedule) errors.schedule = 'Selecciona un horario';
        if (form.schedule !== '24/7') {
          if (!form.startTime) errors.startTime = 'Hora de inicio requerida';
          if (!form.endTime) errors.endTime = 'Hora de fin requerida';
          if (form.startTime && form.endTime && form.startTime >= form.endTime) {
            errors.timeRange = 'La hora de inicio debe ser menor que la de fin';
          }
        }
        break;
      case 5:
        if (!form.contactos || form.contactos.length === 0) {
          errors.contactos = 'Debes agregar al menos un contacto';
        }
        break;
      case 6:
        if (!form.state) {
          errors.state = 'Selecciona un estado';
        }
        break;
      default:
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

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    if (name === 'schedule' || name === 'startTime' || name === 'endTime') {
      setFieldErrors((prev) => ({ ...prev, timeRange: '' }));
    }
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


  const handleCancelOperation = () => {
    setShowCancelConfirm(true);
  };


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
  };

  const handleDeploy = async () => {
    if (!isStepValid()) return;
    setView('deploying');
    setDeployProgress(10);
    const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
    try {
      if (editingAgentId) {
        setLogs(['✏️ Guardando nueva configuración del agente...', '⚡ Sincronizando con servidores de Vapi...']);
        setDeployProgress(50);
        const langObj = LANGUAGE_GROUPS.flatMap(g => g.languages).find(l => l.code === form.language);
        const vapiLangCode = langObj ? langObj.vapiCode : form.language;
        const payload = { ...form, languageVapi: vapiLangCode, userId: user?.id };
        await api.put(`/agentes/${editingAgentId}`, payload);
        setDeployProgress(100);
        setLogs(prev => [...prev, '✅ ¡Agente actualizado con éxito! Redirigiendo...']);
      } else {
        setLogs(['🚀 Iniciando secuencia de orquestación...', '📦 Empaquetando configuración del entorno...']);
        await sleep(1500);
        setLogs(prev => [...prev, `📞 Solicitando número virtual en LADA ${form.state}...`]);
        setDeployProgress(35);
        await sleep(1500);
        setLogs(prev => [...prev, `🧠 Compilando Prompt para el modelo ${form.modelId}...`]);
        setDeployProgress(55);
        await sleep(1200);
        setLogs(prev => [...prev, `👥 Sincronizando ${form.contactos?.length || 0} contactos y horarios...`]);
        setDeployProgress(75);
        await sleep(1000);
        setLogs(prev => [...prev, '⚡ Conectando con los servidores centrales de Vapi...']);
        setDeployProgress(85);
        const langObj = LANGUAGE_GROUPS.flatMap(g => g.languages).find(l => l.code === form.language);
        const vapiLangCode = langObj ? langObj.vapiCode : form.language;
        const payload = { ...form, languageVapi: vapiLangCode, userId: user?.id };
        await api.post('/agentes/crear', payload);
        setDeployProgress(100);
        setLogs(prev => [...prev, '✅ ¡Infraestructura desplegada con éxito! Redirigiendo...']);
      }
      if (user?.id) fetchAgents(user.id);
      setTimeout(() => {
        setView('list');
        resetForm();
        setCurrentStep(1);
      }, 2000);
    } catch (error) {
      console.error("Error en despliegue:", error);
      setDeployProgress(100);
      setLogs((prev) => [...prev, '❌ FATAL: Error en la operación. Verifica la consola.']);
      setTimeout(() => {
        setView(editingAgentId ? 'edit' : 'create');
      }, 3500);
    }
  };

  const handleEdit = (agent: Agent) => {
    setEditingAgentId(agent.id);
    setForm({
      name: agent.name,
      role: agent.role || '',
      modelId: agent.modelId || 'gpt-4o',
      prompt: agent.prompt || '',
      language: agent.language,
      voiceId: agent.voiceId || '',
      schedule: agent.schedule || '24/7',
      startTime: agent.startTime || '09:00',
      endTime: agent.endTime || '18:00',
      state: agent.state,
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
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1: return <Step1 {...stepProps} />;
      case 2: return <Step2 {...stepProps} />;
      case 3: return <Step3 {...stepProps} />;
      case 4: return <Step4 {...stepProps} />;
      case 5: return <Step5 {...stepProps} />;
      case 6: return <Step6 {...stepProps} />;
      default: return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100/80 p-4 md:p-8 font-sans antialiased">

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
            const agentesRespaldo = [...agents];
            setAgents((prev) => prev.filter((a) => a.id !== id));
            try {
              const response = await api.delete(`/agentes/${id}?userId=${user?.id}`);
              if (!response.data.success) throw new Error("El servidor no reportó éxito.");
              if (user?.id) {
                setTimeout(() => {
                  fetchAgents(user.id, true);
                  fetchAvailablePhones(user.id);
                }, 500);
              }
            } catch (error) {
              console.error('Error al eliminar el agente:', error);
              alert('Hubo un error al intentar eliminar el agente. Intenta de nuevo.');
              setAgents(agentesRespaldo);
            }
          }}
          onViewDetails={(agent) => { setSelectedAgentForDetail(agent); setView('details'); }}
        />
      )}

      {view === 'deploying' && <DeploymentConsole logs={logs} deployProgress={deployProgress} />}

      {(view === 'create' || view === 'edit') && (
        <div className="max-w-6xl mx-auto animate-in fade-in slide-in-from-bottom-6 duration-500">
          <button
            onClick={handleCancelOperation}
            className="mb-6 flex items-center gap-2 text-slate-400 font-bold text-xs uppercase tracking-wider hover:text-red-500 transition-all group"
          >
            <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
            Cancelar y destruir progreso
          </button>

          <div className="bg-white/90 backdrop-blur-sm border border-white/30 rounded-3xl md:rounded-[3rem] shadow-2xl overflow-hidden flex flex-col min-h-[700px] transition-all">
            <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 p-8 md:p-10 text-white shadow-lg">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <span className="text-blue-400 text-[10px] font-black uppercase tracking-[0.3em] drop-shadow-md">
                    Módulo de Configuración
                  </span>
                  <h1 className="text-2xl md:text-3xl font-black tracking-tighter mt-1 text-white drop-shadow-lg">
                    {editingAgentId ? '✏️ Editar Agente Existente' : '✨ Crear Nuevo Agente IA'}
                  </h1>
                </div>
                <div className="flex items-center gap-3 bg-white/10 p-3 rounded-2xl border border-white/10 backdrop-blur-md shadow-inner">
                  <ShieldCheck className="text-emerald-400" size={20} />
                  <div className="text-left">
                    <p className="text-[10px] font-bold text-slate-300 uppercase">Estado de Validación</p>
                    <p className="text-xs font-bold flex items-center gap-1">
                      {isStepValid() ? (
                        <><CheckCircle2 size={14} className="text-emerald-400" /><span className="text-emerald-400">Paso completado</span></>
                      ) : (
                        <><AlertCircle size={14} className="text-amber-400" /><span className="text-amber-400">Completa los campos</span></>
                      )}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-8 md:px-10 pt-8 pb-6 bg-white border-b border-slate-100">
              <div className="relative flex justify-between items-center">
                <div className="absolute top-5 left-0 w-full h-1 bg-slate-200 rounded-full" />
                <div
                  className="absolute top-5 left-0 h-1 bg-blue-500 rounded-full transition-all duration-300"
                  style={{ width: `${((currentStep - 1) / (activeSteps.length - 1)) * 100}%` }}
                />
                {activeSteps.map((step) => {
                  const isActive = currentStep === step.number;
                  const isCompleted = currentStep > step.number;
                  return (
                    <div key={step.number} className="relative flex flex-col items-center z-10">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold transition-all border-2 
                        ${isActive
                          ? 'bg-blue-600 border-blue-400 text-white scale-110 shadow-lg shadow-blue-200'
                          : isCompleted
                            ? 'bg-emerald-500 border-emerald-400 text-white'
                            : 'bg-white border-slate-200 text-slate-400'}`}
                      >
                        {isCompleted ? <CheckCircle2 size={18} /> : step.number}
                      </div>
                      <span className={`text-[10px] font-bold uppercase mt-2 tracking-wider
                        ${isActive ? 'text-blue-600' : isCompleted ? 'text-emerald-600' : 'text-slate-400'}`}>
                        {step.name}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex-1 p-8 md:p-10 overflow-y-auto bg-slate-50/30">{renderStep()}</div>

            <footer className="p-6 md:p-8 bg-white border-t border-slate-100 flex flex-col sm:flex-row justify-between items-center gap-4">
              <button
                disabled={currentStep === 1}
                onClick={goToPrevStep}
                className="font-bold text-sm uppercase tracking-wider text-slate-400 hover:text-slate-900 disabled:opacity-0 transition-all flex items-center gap-2"
              >
                ← Anterior
              </button>
              <div className="flex flex-col sm:flex-row items-center gap-4">
                {!isStepValid() && (
                  <div className="flex items-center gap-2 text-amber-600 bg-amber-50 px-4 py-2 rounded-full text-xs font-bold animate-pulse shadow-sm">
                    <XCircle size={16} />
                    <span>
                      {fieldErrors.timeRange || fieldErrors.name || fieldErrors.role || fieldErrors.prompt ||
                        fieldErrors.language || fieldErrors.modelId || fieldErrors.voiceId || fieldErrors.schedule ||
                        fieldErrors.startTime || fieldErrors.endTime || fieldErrors.state || 'Campos obligatorios incompletos'}
                    </span>
                  </div>
                )}
                <button
                  onClick={isLastStep ? handleDeploy : goToNextStep}
                  disabled={!isStepValid()}
                  className={`px-8 py-4 rounded-xl font-black text-xs uppercase tracking-widest transition-all flex items-center gap-3 shadow-lg
                    ${isStepValid()
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:scale-105 active:scale-95 hover:shadow-xl'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'}`}
                >
                  {isLastStep ? (editingAgentId ? '💾 Guardar Cambios' : '🚀 Finalizar Despliegue') : 'Siguiente Paso'}
                  <ChevronRight size={18} />
                </button>
              </div>
            </footer>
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

      {view === 'details' && selectedAgentForDetail && (
        <AgentAnalyticsDashboard
          agent={selectedAgentForDetail}
          onBack={() => setView('list')}
        />
      )}


      {showCancelConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden animate-in zoom-in-95 duration-200">


            <div className="p-6 flex flex-col items-center text-center gap-4">
              <div className="w-14 h-14 rounded-full bg-rose-50 border border-rose-100 flex items-center justify-center">
                <AlertTriangle size={26} className="text-rose-500" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 tracking-tight">¿Salir del formulario?</h3>
                <p className="text-sm text-slate-500 mt-1 leading-relaxed">
                  Todo el progreso actual se perderá y no podrá recuperarse.
                </p>
              </div>
            </div>


            <div className="px-6 pb-6 flex gap-3">
              <button
                onClick={() => setShowCancelConfirm(false)}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 transition-all"
              >
                Seguir editando
              </button>
              <button
                onClick={handleConfirmCancel}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-rose-600 hover:bg-rose-700 active:scale-95 transition-all shadow-sm"
              >
                Sí, salir
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default AgentFlowManager;