import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Building2,
  Users,
  Phone,
  ArrowLeft,
  Search,
  Calendar,
  Clock,
  Play,
  Pause,
  Download,
  Bot,
  User,
  MessageSquare,
  CheckCircle2,
  XCircle,
  Smartphone,
  ChevronRight,
  ChevronLeft, // ✨ Importamos ChevronLeft para la paginación
  FileText,
  Loader2,
  ChevronDown,
  Copy,
  AlertCircle,
  Filter,
  CalendarDays,
  Crown
} from 'lucide-react';
import { cn } from '../../../lib/utils';
import { api } from '../../../config/api';

// --- 1. Tipos de Datos ---
type ViewState = 'companies' | 'agents' | 'calls' | 'detail';

interface Company {
  id: string;
  name: string;
  slug: string;
  plan: string;
  mesesActivos?: number;
  fechaRegistro?: string;
  totalAgents: number;
  totalCalls: number;
  totalMinutes: number;
}

interface Agent {
  id: string;
  companyId: string;
  name: string;
  role: string;
  status: string;
  isDeleted?: boolean;
  totalCalls: number;
  avgDuration: string;
}

interface Call {
  id: string;
  agentId: string;
  customerPhone: string;
  date: string;
  time: string;
  duration: string;
  status: string;
  sentiment: string;
  summary: string;
  recordingUrl: string | null;
  transcript: { role: 'agent' | 'user'; text: string; time?: string }[];
}

// --- Componentes Auxiliares ---
const StatusBadge: React.FC<{ status: string; type: 'success' | 'failed' | 'voicemail' | 'neutral' }> = ({ status, type }) => {
  const config = {
    success: { icon: CheckCircle2, bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', dot: 'bg-emerald-500' },
    failed: { icon: XCircle, bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200', dot: 'bg-red-500' },
    voicemail: { icon: Smartphone, bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', dot: 'bg-amber-500' },
    neutral: { icon: AlertCircle, bg: 'bg-slate-50', text: 'text-slate-600', border: 'border-slate-200', dot: 'bg-slate-400' },
  };
  
  const { icon: Icon, bg, text, border, dot } = config[type];
  
  return (
    <span className={cn("inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border", bg, text, border)}>
      <span className={cn("w-1.5 h-1.5 rounded-full", dot)} />
      <Icon size={12} />
      {status}
    </span>
  );
};

const EmptyState: React.FC<{ icon: React.ElementType; title: string; description?: string }> = ({ icon: Icon, title, description }) => (
  <div className="flex flex-col items-center justify-center py-20 px-4">
    <div className="w-16 h-16 rounded-2xl bg-blue-50 flex items-center justify-center mb-4">
      <Icon size={28} className="text-blue-500" />
    </div>
    <h3 className="text-sm font-semibold text-slate-700 mb-1">{title}</h3>
    {description && <p className="text-xs text-slate-400 text-center max-w-md">{description}</p>}
  </div>
);

export const AdminReportesLlamadas: React.FC = () => {
  // --- Estados de Navegación ---
  const [view, setView] = useState<ViewState>('companies');
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const [selectedCall, setSelectedCall] = useState<Call | null>(null);
  
  // --- Estados Dinámicos ---
  const [companies, setCompanies] = useState<Company[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [calls, setCalls] = useState<Call[]>([]);
  const [loading, setLoading] = useState(true);

  // --- Estados UI y Filtros ---
  const [searchTerm, setSearchTerm] = useState('');
  const [planFilter, setPlanFilter] = useState('all'); 
  const [monthsFilter, setMonthsFilter] = useState('all'); 
  const [statusFilter, setStatusFilter] = useState('all'); 
  const [showDeletedAgents, setShowDeletedAgents] = useState(false); 
  const [isPlaying, setIsPlaying] = useState(false);
  const [expandedCallId, setExpandedCallId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // ✨ Estado para la Paginación
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // ==========================================
  // --- PETICIONES A LA API ---
  // ==========================================

  const fetchCompanies = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (planFilter !== 'all') params.append('plan', planFilter);
      if (monthsFilter !== 'all') params.append('meses', monthsFilter);

      const res = await api.get(`/reporteLlamadas/companies?${params.toString()}`); 
      if (res.data?.success) setCompanies(res.data.data);
    } catch (err) {
      console.error('Error al cargar las empresas:', err);
    } finally {
      setLoading(false);
    }
  }, [planFilter, monthsFilter]);

  useEffect(() => {
    if (view === 'companies') fetchCompanies();
  }, [view, fetchCompanies]);

  const fetchAgents = async (companyId: string) => {
    setLoading(true);
    try {
      const res = await api.get(`/reporteLlamadas/companies/${companyId}/agents`);
      if (res.data?.success) setAgents(res.data.data);
    } catch (err) {
      console.error('Error al cargar los agentes:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCalls = async (agentId: string) => {
    setLoading(true);
    try {
      const res = await api.get(`/reporteLlamadas/agents/${agentId}/calls`);
      if (res.data?.success) setCalls(res.data.data);
    } catch (err) {
      console.error('Error al cargar el historial:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCallDetail = async (callId: string) => {
    setLoading(true);
    try {
      const res = await api.get(`/reporteLlamadas/calls/${callId}/detail`);
      if (res.data?.success) setSelectedCall(res.data.data);
    } catch (err) {
      console.error('Error al cargar detalle:', err);
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // --- HELPERS DE NAVEGACIÓN ---
  // ==========================================
  
  const goToAgents = (company: Company) => {
    setSelectedCompany(company);
    setView('agents');
    setSearchTerm('');
    setStatusFilter('all');
    setShowDeletedAgents(false);
    setCurrentPage(1); // ✨ Resetear página
    fetchAgents(company.id);
  };

  const goToCalls = (agent: Agent) => {
    setSelectedAgent(agent);
    setView('calls');
    setSearchTerm('');
    setStatusFilter('all');
    setCurrentPage(1); // ✨ Resetear página
    fetchCalls(agent.id);
  };

  const goToDetail = (call: Call) => {
    setView('detail');
    fetchCallDetail(call.id);
  };

  const goBack = () => {
    if (view === 'detail') {
      setView('calls');
      setSelectedCall(null);
    } else if (view === 'calls') {
      setView('agents');
      setSelectedAgent(null);
    } else if (view === 'agents') {
      setView('companies');
      setSelectedCompany(null);
    }
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  };

  // Resetear la página a 1 si se busca o se cambia el filtro de estado
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter]);

  // ==========================================
  // --- HELPERS DE AUDIO Y DESCARGA ---
  // ==========================================

  const togglePlayAudio = () => {
    if (!audioRef.current) return;
    if (isPlaying) audioRef.current.pause();
    else audioRef.current.play();
    setIsPlaying(!isPlaying);
  };

  const downloadTranscript = (call: Call) => {
    if (!call.transcript || call.transcript.length === 0) return;
    const content = call.transcript.map(msg => `[${msg.time || '-'}] ${msg.role === 'agent' ? 'Asistente IA' : 'Cliente'}: ${msg.text}`).join('\n\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transcripcion_${call.customerPhone}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getCallType = (status: string): 'success' | 'failed' | 'voicemail' | 'neutral' => {
    if (['Interesado', 'Cliente', 'Llamada Completada', 'Cita Solicitada ✅', 'Cliente colgó', 'IA colgó (Fin natural)', 'contestada'].includes(status)) return 'success';
    if (['No contesta', 'No contestó', 'Rechazo', 'Silencio (No habló)', 'Error de conexión', 'Ocupado'].includes(status)) return 'failed';
    if (['Buzón', 'Buzón de voz'].includes(status)) return 'voicemail';
    return 'neutral';
  };

  // ==========================================
  // --- VISTAS RENDERIZADAS ---
  // ==========================================

  const renderCompanies = () => {
    const filteredCompanies = companies.filter(c => 
      c.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (!loading && filteredCompanies.length === 0) {
      return <EmptyState icon={Building2} title="No se encontraron empresas" description="Intenta ajustar los filtros o términos de búsqueda" />;
    }

    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
        {filteredCompanies.map(company => (
          <button
            key={company.id} 
            onClick={() => goToAgents(company)}
            className="group relative bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 text-left transition-all duration-200 hover:border-blue-300 hover:shadow-lg hover:shadow-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2 flex flex-col h-full"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-sm shadow-sm shadow-blue-200 shrink-0">
                {company.slug}
              </div>
              <div className="flex flex-col items-end gap-1.5">
                <span className="px-2.5 py-1 bg-amber-50 text-amber-700 rounded-lg text-[10px] font-bold uppercase tracking-wider border border-amber-200/60 flex items-center gap-1 shadow-sm">
                  <Crown size={10} />
                  {company.plan}
                </span>
                <span className="text-[10px] font-medium text-slate-400 flex items-center gap-1 bg-slate-50 px-2 py-0.5 rounded-md border border-slate-100">
                  <CalendarDays size={10} />
                  {company.mesesActivos && company.mesesActivos > 0 ? `${company.mesesActivos} meses` : 'Nuevo'}
                </span>
              </div>
            </div>
            
            <h3 className="text-sm font-semibold text-slate-800 mb-1 group-hover:text-blue-600 transition-colors line-clamp-1">
              {company.name}
            </h3>
            <p className="text-[10px] text-slate-400 mb-4 font-medium">Desde {company.fechaRegistro || 'Desconocida'}</p>
            
            <div className="grid grid-cols-3 gap-2 mt-auto">
              <div className="text-center p-2.5 rounded-xl bg-slate-50 border border-slate-100 group-hover:border-blue-100 transition-colors">
                <Users size={14} className="mx-auto mb-1 text-blue-500" />
                <p className="text-lg sm:text-xl font-bold text-slate-800">{company.totalAgents}</p>
                <p className="text-[10px] font-medium text-slate-400 uppercase">Agentes</p>
              </div>
              <div className="text-center p-2.5 rounded-xl bg-slate-50 border border-slate-100 group-hover:border-blue-100 transition-colors">
                <Phone size={14} className="mx-auto mb-1 text-blue-500" />
                <p className="text-lg sm:text-xl font-bold text-slate-800">{company.totalCalls.toLocaleString()}</p>
                <p className="text-[10px] font-medium text-slate-400 uppercase">Llamadas</p>
              </div>
              <div className="text-center p-2.5 rounded-xl bg-slate-50 border border-slate-100 group-hover:border-blue-100 transition-colors">
                <Clock size={14} className="mx-auto mb-1 text-blue-500" />
                <p className="text-lg sm:text-xl font-bold text-slate-800">{company.totalMinutes.toLocaleString()}</p>
                <p className="text-[10px] font-medium text-slate-400 uppercase">Min</p>
              </div>
            </div>

            <div className="absolute bottom-0 left-0 right-0 h-1 bg-blue-500 rounded-b-2xl scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-300" />
          </button>
        ))}
      </div>
    );
  };

  const renderAgents = () => {
    const filteredAgents = agents.filter(a => a.name.toLowerCase().includes(searchTerm.toLowerCase()));
    const activeAgents = filteredAgents.filter(a => !a.isDeleted && a.status !== 'eliminado');
    const deletedAgents = filteredAgents.filter(a => a.isDeleted || a.status === 'eliminado');

    if (!loading && filteredAgents.length === 0) {
      return <EmptyState icon={Bot} title="No hay agentes en esta empresa" description="No se encontraron agentes registrados" />;
    }

    return (
      <div className="flex flex-col gap-8">
        {activeAgents.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
            {activeAgents.map(agent => (
              <button key={agent.id} onClick={() => goToCalls(agent)} className="group relative bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 text-left transition-all duration-200 hover:border-blue-300 hover:shadow-lg hover:shadow-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2">
                <div className="absolute top-5 right-5">
                  <span className={cn("w-2.5 h-2.5 rounded-full ring-2 ring-white", agent.status === 'activo' ? 'bg-emerald-500' : 'bg-slate-300')} />
                </div>
                <div className="flex items-center gap-3 mb-5">
                  <div className={cn("w-11 h-11 rounded-xl flex items-center justify-center shadow-sm", agent.status === 'activo' ? 'bg-blue-600 text-white shadow-blue-200' : 'bg-slate-100 text-slate-400')}>
                    <Bot size={20} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-slate-800 truncate group-hover:text-blue-600 transition-colors">{agent.name}</h3>
                    <p className="text-xs text-slate-500 truncate">{agent.role}</p>
                  </div>
                </div>
                <div className="space-y-3 pt-4 border-t border-slate-100">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-slate-500 flex items-center gap-1.5">
                      <span className={cn("w-1.5 h-1.5 rounded-full", agent.status === 'activo' ? 'bg-emerald-500' : 'bg-slate-300')} /> Estado
                    </span>
                    <span className={cn("text-xs font-semibold", agent.status === 'activo' ? 'text-emerald-600' : 'text-slate-400')}>{agent.status}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-slate-500">Llamadas</span>
                    <span className="text-xs font-semibold text-slate-800 font-mono">{agent.totalCalls}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-slate-500">Duración prom.</span>
                    <span className="text-xs font-semibold text-slate-800 font-mono">{agent.avgDuration}</span>
                  </div>
                </div>
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-blue-500 rounded-b-2xl scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-300" />
              </button>
            ))}
          </div>
        )}

        {deletedAgents.length > 0 && (
          <div className="bg-slate-50 border border-slate-200/60 rounded-2xl overflow-hidden">
            <button onClick={() => setShowDeletedAgents(!showDeletedAgents)} className="w-full flex items-center justify-between p-4 bg-white/50 hover:bg-slate-100/50 transition-colors">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-slate-200 flex items-center justify-center">
                  <User size={16} className="text-slate-500" />
                </div>
                <div className="text-left">
                  <p className="text-sm font-semibold text-slate-700">Historial de Agentes Eliminados</p>
                  <p className="text-xs text-slate-500">{deletedAgents.length} agentes encontrados</p>
                </div>
              </div>
              <ChevronDown size={20} className={cn("text-slate-400 transition-transform duration-300", showDeletedAgents && "rotate-180")} />
            </button>
            {showDeletedAgents && (
              <div className="p-4 sm:p-5 border-t border-slate-200/60 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {deletedAgents.map(agent => (
                  <button key={agent.id} onClick={() => goToCalls(agent)} className="group relative bg-white border border-slate-200 rounded-xl p-4 text-left opacity-80 hover:opacity-100 grayscale hover:grayscale-0 transition-all duration-300 hover:shadow-md">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-400 flex items-center justify-center">
                        <Bot size={18} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-slate-700 truncate line-through decoration-slate-300">{agent.name}</h3>
                        <p className="text-xs text-red-500 font-medium truncate">Eliminado</p>
                      </div>
                    </div>
                    <div className="space-y-2 pt-3 border-t border-slate-100">
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-slate-500">Total Histórico</span>
                        <span className="text-xs font-semibold text-slate-600 font-mono">{agent.totalCalls} llamadas</span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  // 3. VISTA LISTA DE LLAMADAS (Paginada)
  const renderCalls = () => {
    // 1. Filtrar los datos
    const filteredCalls = calls.filter(c => {
      const matchSearch = c.customerPhone.includes(searchTerm);
      const type = getCallType(c.status);
      const matchStatus = statusFilter === 'all' || type === statusFilter;
      return matchSearch && matchStatus;
    });

    // ✨ 2. Paginación
    const totalPages = Math.ceil(filteredCalls.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const currentCalls = filteredCalls.slice(startIndex, startIndex + itemsPerPage);

    if (!loading && filteredCalls.length === 0) {
      return <EmptyState icon={Phone} title="No hay llamadas registradas" description="Intenta cambiar los filtros o los términos de búsqueda" />;
    }

    return (
      <div className="flex flex-col gap-4">
        {/* Mobile: Cards */}
        <div className="block lg:hidden space-y-3">
          {currentCalls.map(call => {
            const callType = getCallType(call.status);
            const isExpanded = expandedCallId === call.id;
            return (
              <div key={call.id} className="bg-white border border-slate-200 rounded-2xl overflow-hidden transition-all hover:border-blue-200">
                <button onClick={() => setExpandedCallId(isExpanded ? null : call.id)} className="w-full p-4 text-left">
                  <div className="flex items-center justify-between mb-3">
                    <StatusBadge status={callType === 'success' ? 'Exitosa' : callType === 'failed' ? 'Fallida' : callType === 'voicemail' ? 'Buzón' : call.status} type={callType} />
                    <div className={cn("transition-transform duration-200", isExpanded && "rotate-180")}><ChevronDown size={16} className="text-slate-400" /></div>
                  </div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Calendar size={12} className="text-blue-400" /><span>{call.date}</span><span className="text-slate-300">•</span><Clock size={12} className="text-blue-400" /><span>{call.time}</span>
                    </div>
                    <span className="text-xs font-mono font-medium text-slate-600">{call.duration}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone size={12} className="text-blue-400" /><span className="text-sm font-mono font-medium text-slate-700">{call.customerPhone}</span>
                  </div>
                  {call.sentiment && (
                    <div className="mt-2">
                      <span className={cn(
                        "inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-md",
                        call.sentiment === 'Feliz' && 'bg-emerald-50 text-emerald-700',
                        call.sentiment === 'Neutro' && 'bg-slate-100 text-slate-600',
                        call.sentiment === 'Enojado' && 'bg-red-50 text-red-700'
                      )}>
                        {call.sentiment === 'Feliz' && '😊'}
                        {call.sentiment === 'Neutro' && '😐'}
                        {call.sentiment === 'Enojado' && '😠'}
                        {call.sentiment}
                      </span>
                    </div>
                  )}
                </button>
                {isExpanded && (
                  <div className="px-4 pb-4 border-t border-slate-100">
                    <button onClick={() => goToDetail(call)} className="w-full mt-3 flex items-center justify-center gap-2 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 transition-colors shadow-sm shadow-blue-200">
                      Ver detalles <ChevronRight size={14} />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Desktop: Table */}
        <div className="hidden lg:block bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80">
                  <th className="text-left px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Estado</th>
                  <th className="text-left px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Fecha / Hora</th>
                  <th className="text-left px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Cliente</th>
                  <th className="text-left px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Duración</th>
                  <th className="text-left px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Sentimiento</th>
                  <th className="text-right px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {currentCalls.map(call => {
                  const callType = getCallType(call.status);
                  return (
                    <tr key={call.id} className="hover:bg-blue-50/30 transition-colors group">
                      <td className="px-6 py-4"><StatusBadge status={callType === 'success' ? 'Exitosa' : callType === 'failed' ? 'Fallida' : callType === 'voicemail' ? 'Buzón' : call.status} type={callType} /></td>
                      <td className="px-6 py-4"><div className="flex items-center gap-2"><Calendar size={14} className="text-blue-400 flex-shrink-0" /><div><p className="text-sm font-medium text-slate-800">{call.date}</p><p className="text-xs text-slate-400">{call.time}</p></div></div></td>
                      <td className="px-6 py-4"><div className="flex items-center gap-2"><Phone size={14} className="text-blue-400 flex-shrink-0" /><span className="text-sm font-mono text-slate-700">{call.customerPhone}</span></div></td>
                      <td className="px-6 py-4"><div className="flex items-center gap-2"><Clock size={14} className="text-blue-400 flex-shrink-0" /><span className="text-sm font-mono font-medium text-slate-700">{call.duration}</span></div></td>
                      <td className="px-6 py-4">
                        {call.sentiment && (
                          <span className={cn(
                            "inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-lg",
                            call.sentiment === 'Feliz' && 'bg-emerald-50 text-emerald-700 border border-emerald-100',
                            call.sentiment === 'Neutro' && 'bg-slate-100 text-slate-600 border border-slate-200',
                            call.sentiment === 'Enojado' && 'bg-red-50 text-red-700 border border-red-100'
                          )}>
                            {call.sentiment === 'Feliz' && '😊'}
                            {call.sentiment === 'Neutro' && '😐'}
                            {call.sentiment === 'Enojado' && '😠'}
                            {call.sentiment}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right"><button onClick={() => goToDetail(call)} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors">Detalles <ChevronRight size={13} /></button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* ✨ Controles de Paginación */}
        {totalPages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-4 py-3 bg-white border border-slate-200 rounded-xl shadow-sm">
            <span className="text-sm text-slate-500 font-medium text-center sm:text-left">
              Mostrando <span className="font-semibold text-slate-700">{startIndex + 1}</span> a <span className="font-semibold text-slate-700">{Math.min(startIndex + itemsPerPage, filteredCalls.length)}</span> de <span className="font-semibold text-slate-700">{filteredCalls.length}</span> llamadas
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="flex items-center gap-1 px-3 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft size={16} /> Anterior
              </button>
              <div className="px-3 py-2 text-sm font-semibold text-slate-700 bg-slate-50 rounded-lg border border-slate-200 min-w-[3rem] text-center">
                {currentPage}
              </div>
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="flex items-center gap-1 px-3 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Siguiente <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderDetail = () => {
    if (!selectedCall) return null;

    const callType = getCallType(selectedCall.status);

    return (
      <div className="grid lg:grid-cols-3 gap-5 lg:h-[calc(100vh-200px)]">
        {selectedCall.recordingUrl && (
          <audio ref={audioRef} src={selectedCall.recordingUrl} onEnded={() => setIsPlaying(false)} preload="metadata" />
        )}

        <div className="lg:col-span-1 flex flex-col gap-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-base font-semibold text-slate-800">Resumen de Llamada</h3>
              <StatusBadge status={
                callType === 'success' ? 'Exitosa' : callType === 'failed' ? 'Fallida' : callType === 'voicemail' ? 'Buzón' : selectedCall.status
              } type={callType} />
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between py-3 px-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-xs text-slate-500">ID Llamada</span>
                <span className="text-xs font-mono font-medium text-slate-700 truncate max-w-[140px]" title={selectedCall.id}>
                  {selectedCall.id.slice(0, 12)}...
                </span>
              </div>
              <div className="flex items-center justify-between py-3 px-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-xs text-slate-500">Cliente</span>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-medium text-slate-700">{selectedCall.customerPhone}</span>
                  <button onClick={() => navigator.clipboard.writeText(selectedCall.customerPhone)} className="p-1.5 hover:bg-blue-50 rounded-lg transition-colors group/btn" title="Copiar número">
                    <Copy size={12} className="text-slate-400 group-hover/btn:text-blue-500 transition-colors" />
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between py-3 px-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-xs text-slate-500">Duración</span>
                <span className="text-xs font-mono font-medium text-slate-700">{selectedCall.duration}</span>
              </div>
              <div className="flex items-center justify-between py-3 px-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-xs text-slate-500">Sentimiento</span>
                <span className={cn(
                  "text-xs font-semibold",
                  selectedCall.sentiment === 'Feliz' && 'text-emerald-600',
                  selectedCall.sentiment === 'Neutro' && 'text-slate-600',
                  selectedCall.sentiment === 'Enojado' && 'text-red-600'
                )}>
                  {selectedCall.sentiment === 'Feliz' && '😊 '}
                  {selectedCall.sentiment === 'Neutro' && '😐 '}
                  {selectedCall.sentiment === 'Enojado' && '😠 '}
                  {selectedCall.sentiment}
                </span>
              </div>
              <div className="p-4 bg-blue-50 rounded-xl border border-blue-100">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-5 h-5 rounded-lg bg-blue-600 flex items-center justify-center">
                    <MessageSquare size={12} className="text-white" />
                  </div>
                  <span className="text-xs font-semibold text-blue-700 uppercase tracking-wider">Análisis IA</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed max-h-32 overflow-y-auto">
                  {selectedCall.summary}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-slate-900 rounded-2xl p-5 sm:p-6 shadow-lg">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <span className={cn("w-2 h-2 rounded-full", isPlaying ? 'bg-blue-400 animate-pulse' : 'bg-slate-600')} />
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                  {selectedCall.recordingUrl ? 'Grabación' : 'Sin audio'}
                </span>
              </div>
              {selectedCall.recordingUrl && (
                <div className="flex items-center gap-1">
                  <button onClick={() => downloadTranscript(selectedCall)} className="text-xs text-slate-400 hover:text-blue-400 flex items-center gap-1.5 font-medium px-2.5 py-1.5 rounded-lg hover:bg-slate-800 transition-colors">
                    <FileText size={12}/> TXT
                  </button>
                  <a href={selectedCall.recordingUrl} target="_blank" rel="noreferrer" className="text-xs text-slate-400 hover:text-blue-400 flex items-center gap-1.5 font-medium px-2.5 py-1.5 rounded-lg hover:bg-slate-800 transition-colors">
                    <Download size={12}/> MP3
                  </a>
                </div>
              )}
            </div>
            
            {selectedCall.recordingUrl ? (
              <>
                <div className="flex items-center gap-0.5 h-12 mb-6 bg-slate-800/50 rounded-xl p-3">
                  {[...Array(45)].map((_, i) => (
                    <div 
                      key={i} 
                      className="flex-1 rounded-full transition-all duration-300"
                      style={{ 
                        height: `${30 + Math.sin(i * 0.3) * 50 + Math.random() * 20}%`,
                        backgroundColor: isPlaying ? `hsl(217, 91%, ${60 + Math.sin(i * 0.5) * 20}%)` : '#475569'
                      }}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-4">
                  <button 
                    onClick={togglePlayAudio}
                    className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center hover:bg-blue-400 transition-colors flex-shrink-0 shadow-lg shadow-blue-500/25"
                  >
                    {isPlaying ? <Pause size={18} className="text-white" /> : <Play size={18} className="text-white ml-0.5" />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="w-full h-1.5 bg-slate-700 rounded-full overflow-hidden">
                      <div className={cn("h-full bg-blue-500 rounded-full transition-all duration-1000", isPlaying ? "animate-progress" : "w-0")} />
                    </div>
                    <div className="flex justify-between mt-2 text-[10px] text-slate-500 font-mono">
                      <span>{isPlaying ? '▶ Reproduciendo...' : '❚❚ Pausado'}</span>
                      <span>{selectedCall.duration}</span>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-center py-10">
                <div className="text-center">
                  <Phone size={32} className="mx-auto mb-3 text-slate-600" />
                  <p className="text-xs text-slate-500">Grabación no disponible</p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl flex flex-col overflow-hidden shadow-sm min-h-[400px] lg:min-h-0">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-white">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center">
                <MessageSquare size={16} className="text-blue-600" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-800">Transcripción</h3>
                <p className="text-[10px] text-slate-400">Generada automáticamente</p>
              </div>
            </div>
            <button onClick={() => downloadTranscript(selectedCall)} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors">
              <Download size={12} />
              <span className="hidden sm:inline">Descargar</span>
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-slate-50/30">
            {selectedCall.transcript && selectedCall.transcript.length > 0 ? (
              selectedCall.transcript.map((msg, idx) => (
                <div 
                  key={idx} 
                  className={cn(
                    "flex gap-2.5 sm:gap-3 animate-in slide-in-from-bottom-2 duration-300",
                    msg.role === 'agent' ? "" : "flex-row-reverse"
                  )}
                  style={{ animationDelay: `${idx * 50}ms` }}
                >
                  <div className={cn(
                    "w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm",
                    msg.role === 'agent' ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-500'
                  )}>
                    {msg.role === 'agent' ? <Bot size={15}/> : <User size={15}/>}
                  </div>
                  <div className={cn(
                    "max-w-[75%] sm:max-w-[70%]",
                    msg.role === 'agent' ? "" : "flex flex-col items-end"
                  )}>
                    <div className={cn(
                      "px-4 py-3 rounded-2xl text-xs sm:text-sm leading-relaxed",
                      msg.role === 'agent' ? 'bg-white text-slate-700 rounded-tl-sm border border-slate-200 shadow-sm' : 'bg-blue-600 text-white rounded-tr-sm shadow-sm shadow-blue-200'
                    )}>
                      <p>{msg.text}</p>
                    </div>
                    {msg.time && (
                      <span className={cn("text-[10px] mt-1.5 px-1 font-mono", msg.role === 'agent' ? 'text-slate-400' : 'text-blue-300')}>
                        {msg.time}
                      </span>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <EmptyState icon={MessageSquare} title="Sin transcripción" description="No hay datos de conversación disponibles para esta llamada" />
            )}
          </div>
          <div className="px-5 py-3 border-t border-slate-100 bg-white">
            <p className="text-[10px] text-slate-400 text-center">
              {selectedCall.transcript?.length || 0} mensajes • Transcripción automática por IA
            </p>
          </div>
        </div>
      </div>
    );
  };

  // ==========================================
  // --- RENDER PRINCIPAL ---
  // ==========================================

  return (
    <div className="min-h-screen bg-slate-50/50">
      <style>{`
        @keyframes progress { from { width: 0%; } to { width: 100%; } }
        .animate-progress { animation: progress 3s ease-in-out infinite; }
        @keyframes slide-in-from-bottom-2 { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        .animate-in { animation: fade-in 0.3s ease-out; }
        @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
        .custom-scrollbar::-webkit-scrollbar { width: 5px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 3px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
      `}</style>

      <div className="space-y-4 sm:space-y-6 max-w-[1600px] mx-auto p-3 sm:p-5 lg:p-6">
        
        {/* Header Principal con Filtros */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            
            <div className="flex items-center gap-2 min-w-0">
              {view !== 'companies' && (
                <button onClick={goBack} className="p-2 hover:bg-blue-50 rounded-xl text-slate-500 hover:text-blue-600 transition-colors flex-shrink-0">
                  <ArrowLeft size={18} />
                </button>
              )}
              
              <div className="min-w-0">
                <nav className="flex items-center gap-1.5 text-xs mb-1.5 flex-wrap">
                  <button 
                    onClick={() => { setView('companies'); setSelectedCompany(null); setSelectedAgent(null); setSelectedCall(null); }}
                    className={cn("font-semibold transition-colors truncate max-w-[120px] sm:max-w-none", view === 'companies' ? "text-blue-600" : "text-slate-500 hover:text-blue-600")}
                  >
                    Empresas
                  </button>
                  {selectedCompany && (
                    <>
                      <ChevronRight size={12} className="text-slate-300 flex-shrink-0" />
                      <button 
                        onClick={() => goToAgents(selectedCompany)}
                        className={cn("font-semibold transition-colors truncate max-w-[120px] sm:max-w-none", view === 'agents' ? "text-blue-600" : "text-slate-500 hover:text-blue-600")}
                      >
                        {selectedCompany.name}
                      </button>
                    </>
                  )}
                  {selectedAgent && (
                    <>
                      <ChevronRight size={12} className="text-slate-300 flex-shrink-0" />
                      <button 
                        onClick={() => goToCalls(selectedAgent)}
                        className={cn("font-semibold transition-colors truncate max-w-[120px] sm:max-w-none", view === 'calls' ? "text-blue-600" : "text-slate-500 hover:text-blue-600")}
                      >
                        {selectedAgent.name}
                      </button>
                    </>
                  )}
                  {selectedCall && (
                    <>
                      <ChevronRight size={12} className="text-slate-300 flex-shrink-0" />
                      <span className="font-semibold text-slate-800 truncate">Detalle</span>
                    </>
                  )}
                </nav>
                
                <h1 className="text-lg sm:text-xl lg:text-2xl font-bold text-slate-900 tracking-tight">
                  {view === 'companies' && 'Directorio de Empresas'}
                  {view === 'agents' && 'Agentes en Operación'}
                  {view === 'calls' && 'Historial de Llamadas'}
                  {view === 'detail' && 'Auditoría de Conversación'}
                </h1>
              </div>
            </div>

            {/* Controles de Búsqueda y NUEVOS FILTROS */}
            {view !== 'detail' && (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                
                {/* FILTROS PARA EMPRESAS */}
                {view === 'companies' && (
                  <>
                    <div className="relative">
                      <Filter size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-500" />
                      <select
                        value={planFilter}
                        onChange={(e) => setPlanFilter(e.target.value)}
                        className="w-full sm:w-auto appearance-none pl-10 pr-8 py-2.5 bg-blue-50/50 border border-blue-200/60 rounded-xl text-sm font-semibold text-blue-700 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all cursor-pointer"
                      >
                        <option value="all">Todos los planes</option>
                        <option value="Basico">Plan Básico</option>
                        <option value="Pro">Plan Pro</option>
                        <option value="Premium">Plan Premium</option>
                      </select>
                      <ChevronDown size={14} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-blue-500 pointer-events-none" />
                    </div>

                    <div className="relative">
                      <CalendarDays size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                      <select
                        value={monthsFilter}
                        onChange={(e) => setMonthsFilter(e.target.value)}
                        className="w-full sm:w-auto appearance-none pl-10 pr-8 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-700 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all cursor-pointer"
                      >
                        <option value="all">Antigüedad: Todas</option>
                        <option value="1">1+ Meses</option>
                        <option value="3">3+ Meses</option>
                        <option value="6">6+ Meses</option>
                        <option value="12">1+ Año</option>
                      </select>
                      <ChevronDown size={14} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    </div>
                  </>
                )}

                {/* FILTROS PARA LLAMADAS */}
                {view === 'calls' && (
                  <div className="relative">
                    <Filter size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="w-full sm:w-auto appearance-none pl-10 pr-8 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-600 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all cursor-pointer"
                    >
                      <option value="all">Todos los estados</option>
                      <option value="success">Llamada Exitosa</option>
                      <option value="failed">Llamada Fallida</option>
                      <option value="voicemail">Buzón de Voz</option>
                    </select>
                    <ChevronDown size={14} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  </div>
                )}

                <div className="relative w-full sm:w-64 lg:w-72 flex-shrink-0">
                  <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder={view === 'companies' ? "Buscar empresa..." : view === 'agents' ? "Buscar agente..." : "Buscar teléfono..."}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium placeholder:text-slate-400 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all shadow-sm"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 bg-white rounded-2xl border border-slate-200">
            <Loader2 size={36} className="animate-spin text-blue-500 mb-4" />
            <p className="text-sm font-medium text-slate-500">Cargando datos...</p>
          </div>
        ) : (
          <div className="animate-in fade-in duration-300">
            {view === 'companies' && renderCompanies()}
            {view === 'agents' && renderAgents()}
            {view === 'calls' && renderCalls()}
            {view === 'detail' && renderDetail()}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminReportesLlamadas;