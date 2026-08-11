import React, { useState } from 'react';
import { Bot, Eye, Edit3, Trash2, Plus, ChevronLeft, ChevronRight, Globe2, AlertTriangle, RefreshCw, AlertCircle, ShieldCheck } from 'lucide-react';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import type { Agent } from './types';
import { LANGUAGE_GROUPS } from './constants';
import { CalendarIntegration } from './CalendarIntegration';

interface AgentListProps {
  agents: Agent[];
  isLoading?: boolean;
  onNewAgent: () => void;
  onEdit: (agent: Agent) => void;
  onDelete: (id: string) => void;
  onViewDetails: (agent: Agent) => void;
  currentPage?: number;
  totalPages?: number;
  onPageChange?: (page: number) => void;
  canCreateAgent?: boolean;
  maxAgents?: number;
  currentAgentsCount?: number;
  onRefresh?: () => void;
  isRefreshing?: boolean;
 
}

const thinScrollbarStyle = `
  .thin-scrollbar::-webkit-scrollbar { height: 4px; }
  .thin-scrollbar::-webkit-scrollbar-track { background: transparent; }
  .thin-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 999px; }
  .thin-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
`;

export const AgentList: React.FC<AgentListProps> = ({
  agents,
  isLoading = false,
  onNewAgent,
  onEdit,
  onDelete,
  onViewDetails,
  canCreateAgent = true,
  maxAgents = 1,
  currentAgentsCount = 0,
  currentPage = 1,
  totalPages = 1,
  onPageChange,
  onRefresh,
  isRefreshing = false,
  
}) => {
  const [confirmDelete, setConfirmDelete] = useState<Agent | null>(null);


  const getLanguageDetails = (code?: string) => {
    const safeCode = code || 'es'; 
    const lang = LANGUAGE_GROUPS.flatMap(g => g.languages).find(l => l.code === safeCode);
    return lang ? { flag: lang.flag, label: lang.label } : { flag: '🌐', label: safeCode.toUpperCase() };
  };

  return (
    <div className="max-w-8xl mx-auto space-y-4 animate-in fade-in duration-700">
      <style>{thinScrollbarStyle}</style>

      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tighter leading-tight">
            CALL CENTER IA
          </h1>
          <p className="text-slate-400 font-bold text-[10px] uppercase tracking-widest mt-0.5">
            Infraestructura de IA Voz & Datos
          </p>
        </div>

        <div className="relative flex flex-col sm:flex-row items-end sm:items-center gap-4">
         
           
         
          <button
            onClick={onRefresh}
            disabled={isRefreshing}
            className="p-2 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-blue-600 hover:border-blue-200 transition-all shadow-sm disabled:opacity-50"
            title="Recargar agentes"
          >
            <RefreshCw size={16} className={isRefreshing ? 'animate-spin text-blue-500' : ''} />
          </button>

          <div className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold border transition-colors
            ${canCreateAgent ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
            <ShieldCheck size={16} />
            <span>Agentes: {currentAgentsCount} / {maxAgents}</span>
          </div>

          <button
            onClick={onNewAgent}
            disabled={!canCreateAgent}
            className={`px-4 py-2 text-sm rounded-lg font-bold flex items-center gap-2 transition-all shadow-sm
              ${canCreateAgent
                ? 'bg-blue-600 text-white hover:bg-blue-700 hover:shadow-md hover:-translate-y-0.5 active:scale-95'
                : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'}`}
          >
            <span className="text-base">✨</span>
            Nuevo Agente
          </button>
        </div>

        {!canCreateAgent && (
          <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-8 fade-in duration-500">
            <div className="bg-slate-900 border border-slate-800 shadow-2xl rounded-2xl p-4 flex items-start gap-3 max-w-sm ring-1 ring-white/10">
              <div className="bg-rose-500/20 p-2 rounded-full text-rose-400 shrink-0 mt-0.5">
                <AlertCircle size={20} />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-bold text-white">Límite de plan alcanzado</span>
                <span className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Has utilizado {currentAgentsCount} de {maxAgents} espacios disponibles. Elimina un agente para liberar espacio.
                </span>
              </div>
            </div>
          </div>
        )}
      </header>

      
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        {isLoading ? (
          <LoadingSpinner
            variant="agents"
            size="md"
            title="Cargando infraestructura"
            subtitle="Sincronizando agentes activos..."
          />
        ) : agents.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center justify-center bg-slate-50/50">
            <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center text-blue-300 mb-4 border border-blue-100">
              <Bot size={32} />
            </div>
            <h3 className="text-lg font-black text-slate-700 mb-1">Sin agentes activos</h3>
            <p className="text-sm text-slate-500 mb-6 max-w-sm">
              No tienes ningún agente de inteligencia artificial configurado en tu empresa aún.
            </p>
            <button onClick={onNewAgent} className="text-blue-600 font-bold text-sm hover:underline flex items-center gap-1">
              <Plus size={16} /> Crear mi primer agente
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto thin-scrollbar">
            <table className="w-full min-w-[800px] text-left border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200/80">
                <tr>
                  <th className="p-4 pl-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Identidad & Motor</th>
                  <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Rol Operativo</th>
                  <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Enlace Telefónico</th>
                  <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Estado</th>
                  <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Interacciones</th>
                  <th className="p-4 pr-6 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Mantenimiento</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {agents.map(agent => {
                
                  const langInfo        = getLanguageDetails(agent.language);
                  const isOnline        = agent.status === 'online';
                  const isPaused        = agent.status === 'pausado';
                  const isLimitReached  = isPaused && agent.pausedReason === 'limite_minutos';
                  const isPlanExpired   = isPaused && agent.pausedReason === 'plan_expirado';

                  return (
                    <tr
                      key={agent.id}
                      className={`transition-colors group
                        ${isLimitReached ? 'bg-amber-50/40 hover:bg-amber-50/60'
                          : isPlanExpired ? 'bg-rose-50/40 hover:bg-rose-50/60'
                          : 'hover:bg-blue-50/40'}`}
                    >

                    
                      <td className="p-4 pl-6">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-sm border transition-colors
                            ${isOnline        ? 'bg-blue-50 text-blue-600 border-blue-100'
                              : isLimitReached ? 'bg-amber-50 text-amber-500 border-amber-200'
                              : isPlanExpired  ? 'bg-rose-50 text-rose-500 border-rose-200'
                              : isPaused       ? 'bg-slate-50 text-slate-400 border-slate-200'
                              :                  'bg-slate-50 text-slate-400 border-slate-200'}`}
                          >
                            <Bot size={20} />
                          </div>
                          <div>
                            <p className="font-black text-slate-800 tracking-tight text-sm mb-0.5">{agent.name}</p>
                            <div className="flex items-center gap-2">
                              <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                                {agent.model}
                              </span>
                              <span className="flex items-center gap-1 text-[10px] text-slate-500 font-medium" title={langInfo.label}>
                                <span className="text-xs leading-none">{langInfo.flag}</span>
                                <span className="truncate max-w-[80px] hidden sm:inline-block">{langInfo.label}</span>
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>

                   
                      <td className="p-4">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white shadow-sm">
                          <div className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-blue-500' : 'bg-slate-300'}`}></div>
                          <span className="text-[10px] font-black text-slate-700 uppercase tracking-wider">
                            {agent.role || "General"}
                          </span>
                        </div>
                      </td>

                     
                      <td className="p-4">
                        <div className="font-mono text-xs text-slate-600 font-bold tracking-tighter bg-slate-50 px-2 py-1 rounded inline-block border border-slate-100">
                          {agent.phone || "Pendiente"}
                        </div>
                      </td>

                 
                      <td className="p-4 text-center">
                        <div className="inline-flex flex-col items-center gap-1.5">

                         
                          <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border shadow-sm flex items-center gap-1.5
                            ${isOnline        ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                              : isLimitReached ? 'bg-amber-50 text-amber-600 border-amber-200'
                              : isPlanExpired  ? 'bg-rose-50 text-rose-600 border-rose-200'
                              : isPaused       ? 'bg-slate-100 text-slate-500 border-slate-200'
                              :                  'bg-slate-100 text-slate-500 border-slate-200'}`}
                          >
                            {isOnline        && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>}
                            {isLimitReached  && <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>}
                            {isPlanExpired   && <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span>}
                            {isPaused && !isLimitReached && !isPlanExpired && (
                              <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                            )}
                            {isOnline    ? 'En Línea'
                              : isPaused ? 'Pausado'
                              :            'Desconectado'}
                          </span>

                          
                          {isLimitReached && (
                            <div className="flex items-start gap-1 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1.5 max-w-[175px]">
                              <span className="text-[11px] shrink-0 mt-0.5">⏱️</span>
                              <span className="text-[9px] font-bold text-amber-700 leading-tight">
                                Límite de minutos del plan alcanzado. No se realizarán más llamadas hasta renovar.
                              </span>
                            </div>
                          )}

                          
                          {isPlanExpired && (
                            <div className="flex items-start gap-1 bg-rose-50 border border-rose-200 rounded-lg px-2 py-1.5 max-w-[175px]">
                              <span className="text-[11px] shrink-0 mt-0.5">📅</span>
                              <span className="text-[9px] font-bold text-rose-700 leading-tight">
                                Plan vencido. Renueva tu suscripción para continuar.
                              </span>
                            </div>
                          )}

                         
                          {isOnline && (
                            <div className="relative group/tooltip w-full flex justify-center">
                              <div className="absolute bottom-full mb-2 opacity-0 group-hover/tooltip:opacity-100 transition-opacity pointer-events-none z-10 flex flex-col items-center">
                                <div className="bg-slate-800 text-white text-[10px] font-medium px-3 py-1.5 rounded-lg shadow-xl whitespace-nowrap flex items-center gap-1.5">
                                  <Globe2 size={12} className="text-blue-300" />
                                  Operando en: <span className="font-bold">{langInfo.label}</span>
                                </div>
                                <div className="w-2 h-2 bg-slate-800 rotate-45 -mt-1"></div>
                              </div>
                            </div>
                          )}
                        </div>
                      </td>

                    
                      <td className="p-4 text-center">
                        <span className="font-black text-slate-700 text-sm bg-slate-50 w-8 h-8 rounded-lg inline-flex items-center justify-center border border-slate-100">
                          {agent.calls || 0}
                        </span>
                      </td>

                    
                      <td className="p-4 pr-6 text-right">
                        <div className="flex justify-end gap-1.5 opacity-40 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => onEdit(agent)}
                            className="p-2 bg-white rounded-lg border border-slate-200 text-slate-500 hover:text-blue-600 hover:border-blue-200 hover:shadow-sm transition-all"
                            title="Configurar Parámetros"
                          >
                            <Edit3 size={16} />
                          </button>
                          <button
                            onClick={() => onViewDetails(agent)}
                            className="p-2 bg-white rounded-lg border border-slate-200 text-slate-500 hover:text-indigo-600 hover:border-indigo-200 hover:shadow-sm transition-all"
                            title="Monitor de Actividad"
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            onClick={() => setConfirmDelete(agent)}
                            className="p-2 bg-white rounded-lg border border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 hover:shadow-sm transition-all"
                            title="Destruir Instancia"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

    
      {agents.length > 0 && totalPages > 1 && onPageChange && (
        <div className="flex items-center justify-between bg-white border border-slate-200 p-4 rounded-xl shadow-sm">
          <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">
            Página <span className="text-slate-900">{currentPage}</span> de {totalPages}
          </p>
          <div className="flex gap-1.5">
            <button
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-30 disabled:pointer-events-none transition"
            >
              <ChevronLeft size={16} strokeWidth={3} />
            </button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const start = totalPages <= 5 ? 1 : Math.max(1, Math.min(currentPage - 2, totalPages - 4));
              const pageNum = start + i;
              return (
                <button
                  key={pageNum}
                  onClick={() => onPageChange(pageNum)}
                  className={`w-9 h-9 rounded-lg text-xs font-black transition
                    ${currentPage === pageNum
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-200'
                      : 'border border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                >
                  {pageNum}
                </button>
              );
            })}
            <button
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-30 disabled:pointer-events-none transition"
            >
              <ChevronRight size={16} strokeWidth={3} />
            </button>
          </div>
        </div>
      )}

     
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full animate-in zoom-in-95 duration-200 overflow-hidden">
            <div className="p-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 shrink-0 rounded-full bg-rose-50 border border-rose-100 flex items-center justify-center">
                  <AlertTriangle size={22} className="text-rose-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-black text-slate-900 tracking-tight">Eliminar Agente</h3>
                  <p className="text-sm text-slate-500 mt-1 leading-relaxed">
                    Estás a punto de eliminar a{' '}
                    <span className="font-bold text-slate-700">{confirmDelete.name}</span>.
                    Esta acción eliminará permanentemente:
                  </p>
                  <ul className="mt-3 space-y-1.5">
                    {[
                      'El agente y toda su configuración',
                      'La lista completa de contactos asociados',
                      'Las campañas vinculadas al agente',
                    ].map(item => (
                      <li key={item} className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-400 shrink-0"></span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
            <div className="bg-slate-50 border-t border-slate-100 px-6 py-4 flex justify-end gap-3">
              <button
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 text-sm font-bold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-all"
              >
                Cancelar
              </button>
              <button
                onClick={() => { onDelete(confirmDelete.id); setConfirmDelete(null); }}
                className="px-4 py-2 text-sm font-bold text-white bg-rose-600 rounded-xl hover:bg-rose-700 active:scale-95 transition-all shadow-sm"
              >
                Sí, Eliminar
              </button>
            </div>
          </div>
        </div>
      )}


       <CalendarIntegration  />
    </div>
  );
};