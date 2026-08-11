import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  CalendarCheck, Clock, Phone, User,
  RefreshCw, Loader2, CalendarDays, Sparkles,
  ArrowUpRight, MessageSquare, X, Filter,
  ChevronDown, ChevronLeft, ChevronRight, History
} from 'lucide-react';
import { api } from '../../../config/api';
import { useUser } from '@clerk/clerk-react';

import { CalendarioView } from './CalendarioView';

interface Cita {
  id: string;
  clientName: string;
  phone: string;
  agentName: string;
  agentId: string;
  citaResumen: string;
  diaPreferidoCita: string;
  nivelInteres: string;
  sentiment: string;
  date: string;
  time: string;
  status: string;
  rawDate: Date; // ✨ Añadimos un objeto Date real para cálculos
}

interface MesOption {
  value: string;  
  label: string;   
}

interface Plan {
  id: string;
  name: string;
}

const INTERES_CONFIG: Record<string, { color: string; bg: string; dot: string }> = {
  'Alto':        { color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200', dot: 'bg-emerald-500' },
  'Medio':       { color: 'text-amber-700',   bg: 'bg-amber-50 border-amber-200',     dot: 'bg-amber-400'  },
  'Bajo':        { color: 'text-slate-600',   bg: 'bg-slate-50 border-slate-200',     dot: 'bg-slate-400'  },
  'Sin interés': { color: 'text-rose-600',    bg: 'bg-rose-50 border-rose-200',       dot: 'bg-rose-400'   },
};

const ITEMS_PER_PAGE = 9; // Máximo de citas por página

export const CitasAgendadas = () => {
  const { user } = useUser();
  const [citas, setCitas]                   = useState<Cita[]>([]);
  const [loading, setLoading]               = useState(true);
  const [selected, setSelected]             = useState<Cita | null>(null);
  const [mesesDisponibles, setMeses]        = useState<MesOption[]>([]);
  const [planes, setPlanes]                 = useState<Plan[]>([]);
  const [filtroMes, setFiltroMes]           = useState('');
  const [filtroPlan, setFiltroPlan]         = useState('');
  const [filtroInteres, setFiltroInteres]   = useState('');
  const [showFilters, setShowFilters]       = useState(false);
  
  // ✨ NUEVOS ESTADOS: Tabs y Paginación
  const [activeTab, setActiveTab]           = useState<'proximas' | 'pasadas'>('proximas');
  const [currentPage, setCurrentPage]       = useState(1);

  useEffect(() => {
   api.get('/billing/planes')
     .then(r => {
       if (r.data?.data) {
         setPlanes(r.data.data.map((p: any) => ({ id: p.id, name: p.name })));
       }
     });
  }, []);

  const load = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const res = await api.get(`/agentes/company/dashboard?userId=${user.id}`);
      if (!res.data.success) return;

      const agentes: any[] = res.data.agentes || [];

      const promises = agentes.map(agent =>
        api.get(`/agentes/${agent.id}/call-logs`, {
          params: {
            userId: user.id,
            page: 1,
            limit: 999, // Traemos un lote grande y paginamos localmente
            status: 'Cita Solicitada ✅',
            ...(filtroMes  ? { mes: filtroMes }   : {}),
            ...(filtroPlan ? { planId: filtroPlan } : {}),
          }
        }).then(r => {
          if (r.data.mesesDisponibles?.length && mesesDisponibles.length === 0) {
            setMeses(r.data.mesesDisponibles);
          }
          return (r.data.data || []).map((log: any) => {
             // Tratamos de armar una fecha válida a partir del log.date ("vie., 10 may. 2026")
             // Para comparar, usaremos su timestamp aproximado.
             const parseDate = new Date(`${log.date.split(',')[1] || log.date} ${log.time}`);
             return {
                ...log,
                agentName: agent.name,
                agentId: agent.id,
                rawDate: isNaN(parseDate.getTime()) ? new Date() : parseDate
             };
          });
        })
      );

      const results = await Promise.all(promises);
      const todas = results.flat().sort((a, b) => b.rawDate.getTime() - a.rawDate.getTime());
      
      setCitas(todas);
      setCurrentPage(1); // Reiniciar paginación al cargar
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [user?.id, filtroMes, filtroPlan]);

  useEffect(() => { load(); }, [load]);

  // ✨ LÓGICA DE FILTRADO, SEPARACIÓN (HOY vs PASADO) Y PAGINACIÓN
  const { paginatedCitas, totalPages, currentListLength } = useMemo(() => {
    // 1. Filtrar por nivel de interés
    let baseList = filtroInteres ? citas.filter(c => c.nivelInteres === filtroInteres) : citas;

    // 2. Separar Pasadas vs Próximas
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0); // Inicio del día actual

    const pasadas: Cita[] = [];
    const proximas: Cita[] = [];

    baseList.forEach(cita => {
        // En una app real de citas, evaluarías 'cita.diaPreferidoCita'. 
        // Como aquí no tenemos formato estricto ahí, usaremos la fecha en la que SE HIZO la llamada (rawDate)
        // para ejemplificar. Idealmente, compararías contra la fecha agendada.
        if (cita.rawDate < hoy) {
            pasadas.push(cita);
        } else {
            proximas.push(cita);
        }
    });

    const listToDisplay = activeTab === 'proximas' ? proximas : pasadas;
    
    // 3. Paginar
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    const paginated = listToDisplay.slice(start, start + ITEMS_PER_PAGE);

    return {
        paginatedCitas: paginated,
        totalPages: Math.ceil(listToDisplay.length / ITEMS_PER_PAGE) || 1,
        currentListLength: listToDisplay.length
    };
  }, [citas, filtroInteres, activeTab, currentPage]);


  // Resetea a la pag 1 si cambia el tab
  useEffect(() => { setCurrentPage(1); }, [activeTab]);

  const tieneDia = (c: Cita) =>
    c.diaPreferidoCita && c.diaPreferidoCita !== 'No especificó' && c.diaPreferidoCita.trim() !== '';

  const hayFiltrosActivos = filtroMes || filtroPlan || filtroInteres;

  const limpiarFiltros = () => {
    setFiltroMes(''); setFiltroPlan(''); setFiltroInteres('');
  };

  if (loading) return (
    <div className="min-h-[400px] flex flex-col items-center justify-center gap-3">
      <Loader2 className="w-10 h-10 text-violet-500 animate-spin" />
      <p className="text-slate-400 text-sm font-bold uppercase tracking-widest animate-pulse">Cargando citas...</p>
    </div>
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-500">

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <div className="w-8 h-8 rounded-xl bg-violet-100 flex items-center justify-center">
              <CalendarCheck size={16} className="text-violet-600" />
            </div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Citas Agendadas</h2>
          </div>
          <p className="text-xs text-slate-400 ml-10">
            Prospectos que solicitaron ser contactados •{' '}
            <span className="font-bold text-violet-600">{citas.length} registros totales</span>
            {hayFiltrosActivos && (
              <button onClick={limpiarFiltros} className="ml-2 text-rose-500 hover:underline font-bold">
                · Limpiar filtros
              </button>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowFilters(v => !v)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-all shadow-sm ${
              hayFiltrosActivos ? 'bg-violet-600 text-white border-violet-600 hover:bg-violet-700' : 'bg-white text-slate-600 border-slate-200 hover:border-violet-200 hover:text-violet-600'
            }`}
          >
            <Filter size={13} /> Filtros
            {hayFiltrosActivos && (
              <span className="bg-white text-violet-600 rounded-full w-4 h-4 text-[9px] flex items-center justify-center font-black">
                {[filtroMes, filtroPlan, filtroInteres].filter(Boolean).length}
              </span>
            )}
            <ChevronDown size={12} className={`transition-transform ${showFilters ? 'rotate-180' : ''}`} />
          </button>
          <button
            onClick={load}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 hover:border-violet-200 hover:text-violet-600 transition-all shadow-sm"
          >
            <RefreshCw size={13} /> Actualizar
          </button>
        </div>
      </div>

      {/* ── Panel de filtros ── */}
      {showFilters && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm animate-in slide-in-from-top-2 duration-200">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-1.5">
            <Filter size={10} /> Filtrar por
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Mes</label>
              <select value={filtroMes} onChange={e => setFiltroMes(e.target.value)} className="w-full text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:border-violet-300 focus:ring-1 focus:ring-violet-100 appearance-none cursor-pointer">
                <option value="">Todos los meses</option>
                {mesesDisponibles.map(m => (<option key={m.value} value={m.value}>{m.label}</option>))}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Nivel de interés</label>
              <select value={filtroInteres} onChange={e => setFiltroInteres(e.target.value)} className="w-full text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:border-violet-300 focus:ring-1 focus:ring-violet-100 appearance-none cursor-pointer">
                <option value="">Todos</option>
                <option value="Alto">🟢 Alto</option>
                <option value="Medio">🟡 Medio</option>
                <option value="Bajo">⚪ Bajo</option>
                <option value="Sin interés">🔴 Sin interés</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* ✨ ── TABS: Próximas vs Pasadas ── */}
      <div className="flex border-b border-slate-200 bg-transparent">
         <button 
           onClick={() => setActiveTab('proximas')} 
           className={`px-5 py-3 text-xs font-black uppercase tracking-widest transition-all border-b-2 flex items-center gap-2 ${activeTab === 'proximas' ? 'border-violet-600 text-violet-700 bg-white rounded-t-xl' : 'border-transparent text-slate-400 hover:text-slate-600 hover:bg-white/50 rounded-t-xl'}`}
         >
           <CalendarDays size={14} /> Citas Nuevas
         </button>
         <button 
           onClick={() => setActiveTab('pasadas')} 
           className={`px-5 py-3 text-xs font-black uppercase tracking-widest transition-all border-b-2 flex items-center gap-2 ${activeTab === 'pasadas' ? 'border-slate-800 text-slate-800 bg-white rounded-t-xl' : 'border-transparent text-slate-400 hover:text-slate-600 hover:bg-white/50 rounded-t-xl'}`}
         >
           <History size={14} /> Historial
         </button>
      </div>

      {/* ── Lista Paginada ── */}
      <div className="min-h-[400px]">
        {paginatedCitas.length === 0 ? (
            <div className="bg-white border border-dashed border-slate-200 rounded-2xl py-20 flex flex-col items-center gap-3 opacity-50">
            <CalendarDays size={40} className="text-slate-300" />
            <p className="font-bold text-slate-500">No hay citas en esta pestaña</p>
            <p className="text-xs text-slate-400">Aún no hay registros que coincidan.</p>
            </div>
        ) : (
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {paginatedCitas.map((cita, i) => {
                const interes = INTERES_CONFIG[cita.nivelInteres] || INTERES_CONFIG['Bajo'];
                const hasDia  = tieneDia(cita);
                const isPast = activeTab === 'pasadas';

                return (
                <div
                    key={cita.id}
                    onClick={() => setSelected(cita)}
                    className={`bg-white border border-slate-200 rounded-2xl p-5 shadow-sm cursor-pointer transition-all group relative overflow-hidden ${isPast ? 'grayscale-[0.3] opacity-90 hover:opacity-100 hover:border-slate-400' : 'hover:shadow-md hover:border-violet-200'}`}
                >
                    {!isPast && <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-violet-400 via-sky-400 to-emerald-400 opacity-0 group-hover:opacity-100 transition-opacity" />}

                    {/* Nombre */}
                    <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${isPast ? 'bg-slate-100 text-slate-500' : 'bg-violet-100 text-violet-600'}`}>
                        <User size={16} />
                        </div>
                        <div className="min-w-0">
                        <p className={`font-black text-sm truncate ${isPast ? 'text-slate-600 line-through decoration-slate-300' : 'text-slate-900'}`}>{cita.clientName}</p>
                        <p className="font-mono text-[10px] text-slate-400 truncate">{cita.phone}</p>
                        </div>
                    </div>
                    <ArrowUpRight size={15} className={`shrink-0 mt-1 transition-colors ${isPast ? 'text-slate-300 group-hover:text-slate-500' : 'text-slate-300 group-hover:text-violet-500'}`} />
                    </div>

                    {/* Interés + agente */}
                    <div className="flex items-center gap-2 mb-3 flex-wrap">
                    <span className={`flex items-center gap-1.5 text-[10px] font-bold px-2 py-1 rounded-lg border ${isPast ? 'bg-slate-50 border-slate-200 text-slate-500' : `${interes.bg} ${interes.color}`}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${isPast ? 'bg-slate-400' : interes.dot}`} />
                        Interés {cita.nivelInteres || '—'}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400 bg-slate-50 border border-slate-100 px-2 py-1 rounded-lg">
                        🤖 {cita.agentName}
                    </span>
                    </div>

                    {/* Día preferido */}
                    {hasDia && (
                    <div className={`flex items-center gap-2 rounded-xl px-3 py-2 mb-3 border ${isPast ? 'bg-slate-50 border-slate-100' : 'bg-sky-50 border-sky-100'}`}>
                        <CalendarDays size={13} className={`shrink-0 ${isPast ? 'text-slate-400' : 'text-sky-500'}`} />
                        <div>
                        <p className={`text-[9px] font-bold uppercase tracking-wider ${isPast ? 'text-slate-400' : 'text-sky-500'}`}>Día preferido</p>
                        <p className={`text-xs font-bold ${isPast ? 'text-slate-500' : 'text-slate-700'}`}>{cita.diaPreferidoCita}</p>
                        </div>
                    </div>
                    )}

                    {/* Resumen */}
                    {cita.citaResumen && (
                    <p className="text-[11px] text-slate-500 leading-relaxed line-clamp-2 mb-3 italic">
                        "{cita.citaResumen}"
                    </p>
                    )}

                    {/* Footer */}
                    <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                    <div className="flex items-center gap-1 text-[10px] text-slate-400">
                        <Clock size={10} /> {cita.date} · {cita.time}
                    </div>
                    <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border flex items-center gap-1 ${isPast ? 'text-slate-500 bg-slate-50 border-slate-200' : 'text-violet-500 bg-violet-50 border-violet-100'}`}>
                        {isPast ? <History size={9} /> : <Sparkles size={9} />}
                        {isPast ? 'Terminada' : 'Cita'}
                    </span>
                    </div>
                </div>
                );
            })}
            </div>
        )}
      </div>

      {/* ✨ ── Controles de Paginación ── */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-6 py-4 bg-white border border-slate-200 rounded-2xl shadow-sm">
            <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">
               Página <span className="text-slate-800">{currentPage}</span> de {totalPages}
            </p>
            <div className="flex gap-2">
                <button 
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))} 
                  disabled={currentPage === 1}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 disabled:opacity-30 disabled:hover:bg-white transition-all text-xs font-bold flex items-center gap-2"
                >
                  <ChevronLeft size={14} /> Anterior
                </button>
                <button 
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} 
                  disabled={currentPage === totalPages}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 disabled:opacity-30 disabled:hover:bg-white transition-all text-xs font-bold flex items-center gap-2"
                >
                  Siguiente <ChevronRight size={14} />
                </button>
            </div>
        </div>
      )}


      <CalendarioView></CalendarioView>

      {/* ── Modal detalle ── */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-200 overflow-hidden">
            <div className="bg-gradient-to-br from-violet-500 to-sky-500 p-6 text-white relative">
              <button onClick={() => setSelected(null)} className="absolute top-4 right-4 p-1.5 bg-white/20 hover:bg-white/30 rounded-lg transition-colors">
                <X size={16} />
              </button>
              <div className="flex items-center gap-3 mb-1">
                <div className="w-11 h-11 rounded-xl bg-white/20 flex items-center justify-center">
                  <User size={20} />
                </div>
                <div>
                  <h3 className="font-black text-lg leading-tight">{selected.clientName}</h3>
                  <p className="text-white/70 font-mono text-xs">{selected.phone}</p>
                </div>
              </div>
            </div>
            <div className="p-5 space-y-4">
              {tieneDia(selected) && (
                <div className="bg-sky-50 border-2 border-sky-200 rounded-xl p-4 flex items-center gap-3">
                  <div className="w-10 h-10 bg-sky-100 rounded-xl flex items-center justify-center shrink-0">
                    <CalendarDays size={20} className="text-sky-600" />
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-sky-500 uppercase tracking-wider">Prefiere ser contactado</p>
                    <p className="font-black text-slate-800 text-base">{selected.diaPreferidoCita}</p>
                  </div>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-50 rounded-xl p-3 text-center">
                  <p className="text-[9px] font-bold text-slate-400 uppercase mb-1">Nivel Interés</p>
                  <p className={`font-black text-sm ${INTERES_CONFIG[selected.nivelInteres]?.color || 'text-slate-600'}`}>{selected.nivelInteres || '—'}</p>
                </div>
                <div className="bg-slate-50 rounded-xl p-3 text-center">
                  <p className="text-[9px] font-bold text-slate-400 uppercase mb-1">Agente IA</p>
                  <p className="font-black text-sm text-slate-700 truncate">{selected.agentName}</p>
                </div>
              </div>
              {selected.citaResumen && (
                <div className="bg-violet-50 border border-violet-100 rounded-xl p-4">
                  <p className="text-[10px] font-black text-violet-600 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <MessageSquare size={11} /> Motivo / Resumen IA
                  </p>
                  <p className="text-sm text-slate-700 leading-relaxed">{selected.citaResumen}</p>
                </div>
              )}
              <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-100">
                <span className="flex items-center gap-1"><Clock size={11} /> {selected.date} · {selected.time}</span>
                <span className="flex items-center gap-1"><Phone size={11} /> Llevada a cabo el</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};