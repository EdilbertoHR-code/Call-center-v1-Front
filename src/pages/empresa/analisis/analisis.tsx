import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  Users, PhoneOutgoing, TrendingUp, MessageSquare, Bot, Download, X,
  Smile, Frown, Meh, ArrowLeft, RefreshCw, Loader2, CheckCircle2,
  Phone, Activity, Volume2, CalendarCheck, FileText, Clock, ChevronDown,
  Filter, History, Calendar, ArrowUpRight, AlertCircle, Target, UserCheck,
  BarChart2, PhoneCall, PhoneOff, Zap,ChevronLeft,ChevronRight
} from 'lucide-react';
import { api } from '../../../config/api';
import { useUser } from '@clerk/clerk-react';

interface AgentSummary {
  id: string; name: string; status: string; phone?: string;
  calls: number; completadas: number; fallidas: number;
  totalContacts: number; totalMinutes: number; totalSpent: number;
  sentimientos: { feliz: number; neutro: number; enojado: number };
  citas?: number;
  isDeleted?: boolean;
}
interface Totales {
  calls: number; completadas: number; fallidas: number;
  totalContacts: number; feliz: number; neutro: number; enojado: number;
}
interface CallLog {
  id: string; date: string; time: string; phone: string;
  clientName: string; duration: number; status: string; cost: number;
  sentiment: string; citaSolicitada: boolean; citaResumen: string;
  diaPreferidoCita?: string; nivelInteres?: string;
}
interface TranscriptMsg { role: 'agent' | 'user'; text: string; }
interface CallLogDetalle {
  id: string; clientName: string; phoneNumber: string;
  durationSeconds: number; status: string; sentiment: string;
  citaSolicitada: boolean; citaResumen: string; summary: string;
  transcript: TranscriptMsg[]; recordingUrl: string | null;
  cost: number; nivelInteres: string; diaPreferidoCita: string; createdAt: string | null;
}
interface BillingCycle {
  id: string; label: string; isParcial: boolean;
  planName: string; newPlanName?: string;
  minutesUsed: number; totalCalls: number;
  completadas: number; fallidas: number;
  cycleStart: string; cycleEnd: string;
}

const ESTADOS_EXITO = ['Interesado', 'Cliente', 'Llamada Completada', 'Cita Solicitada ✅', 'Cliente colgó', 'IA colgó (Fin natural)', 'Cliente   '];
const ESTADOS_FALLIDOS = ['No contesta', 'No contestó', 'Rechazo', 'Buzón', 'Buzón de voz', 'Silencio (No habló)', 'Error de conexión', 'Ocupado'];
const fmtDur = (s: number) => `${Math.floor(s / 60)}m ${String(Math.round(s % 60)).padStart(2, '0')}s`;

type PeriodValue = 'current' | 'last' | 'custom' | string;

const KpiCard = ({ title, value, icon, color, loading = false }: any) => {
  const colors: Record<string, string> = {
    sky: 'bg-sky-50 text-sky-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    rose: 'bg-rose-50 text-rose-600',
    violet: 'bg-violet-50 text-violet-600',
    amber: 'bg-amber-50 text-amber-600',
    orange: 'bg-orange-50 text-orange-600'
  };

  if (loading) {
    return (
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm animate-pulse">
        <div className="h-4 bg-slate-200 rounded w-20 mb-3"></div>
        <div className="h-8 bg-slate-300 rounded w-16"></div>
      </div>
    );
  }

  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-start justify-between hover:border-sky-200 hover:shadow-md transition-all group">
      <div>
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">{title}</p>
        <h4 className="text-3xl font-black text-slate-800 tracking-tight">{value}</h4>
      </div>
      <div className={`p-3 rounded-xl transition-colors ${colors[color] || 'bg-slate-100 text-slate-500'}`}>
        {icon}
      </div>
    </div>
  );
};

const SentimentBadge = ({ sentiment }: { sentiment: string }) => {
  if (sentiment === 'Feliz') return <span className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-600 whitespace-nowrap bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100"><Smile size={12} /> Satisfecho</span>;
  if (sentiment === 'Enojado') return <span className="flex items-center gap-1.5 text-[11px] font-bold text-rose-600 whitespace-nowrap bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-100"><Frown size={12} /> Molesto</span>;
  if (sentiment === 'Neutro') return <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 whitespace-nowrap bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200"><Meh size={12} /> Neutro</span>;
  return <span className="text-slate-300 text-xs">—</span>;
};

const InterestBadge = ({ level }: { level?: string }) => {
  if (!level || level === 'Sin especificar' || level === 'Sin interés') return <span className="text-slate-400 text-[10px] font-bold bg-slate-100 px-2 py-1 rounded-md">BAJO / NULO</span>;
  if (level === 'Medio') return <span className="text-amber-600 text-[10px] font-bold bg-amber-50 border border-amber-100 px-2 py-1 rounded-md uppercase">MEDIO</span>;
  if (level === 'Alto') return <span className="text-sky-600 text-[10px] font-bold bg-sky-50 border border-sky-100 px-2 py-1 rounded-md uppercase">ALTO 🔥</span>;
  return <span className="text-slate-400 text-[10px] font-bold bg-slate-100 px-2 py-1 rounded-md">{level}</span>;
};

const TableSkeleton = ({ rows = 5, columns = 6 }) => (
  <div className="animate-pulse">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="flex items-center border-b border-slate-100 py-4 px-5 gap-4">
        {Array.from({ length: columns }).map((_, j) => (
          <div key={j} className="flex-1 min-w-[100px]">
            <div className="h-4 bg-slate-200 rounded"></div>
          </div>
        ))}
      </div>
    ))}
  </div>
);

const EmptyState = ({ icon: Icon, message, submessage }: { icon: React.ElementType; message: string; submessage?: string }) => (
  <div className="flex flex-col items-center py-16 px-4 text-center">
    <Icon size={48} className="text-slate-300 mb-4" />
    <p className="text-base font-bold text-slate-500">{message}</p>
    {submessage && <p className="text-sm text-slate-400 mt-1">{submessage}</p>}
  </div>
);

const PeriodSelector = ({ value, onChange, cycles }: { value: PeriodValue; onChange: (v: PeriodValue, from?: string, to?: string) => void; cycles: BillingCycle[]; }) => {
  const [open, setOpen] = useState(false);
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [rangeError, setRangeError] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, []);

  const currentLabel = () => {
    if (value === 'current') return 'Ciclo actual';
    if (value === 'last') return 'Mes pasado';
    if (value === 'custom') return 'Rango personalizado';
    const c = cycles.find(c => c.id === value);
    return c ? c.label : 'Período';
  };

  const handleApplyCustomRange = () => {
    if (!customFrom || !customTo) {
      setRangeError('Selecciona ambas fechas');
      return;
    }
    if (customFrom > customTo) {
      setRangeError('La fecha "desde" no puede ser mayor que "hasta"');
      return;
    }
    setRangeError('');
    onChange('custom', customFrom, customTo);
    setOpen(false);
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        onClick={() => setOpen(v => !v)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:border-sky-200 hover:text-sky-600 transition-all shadow-sm"
      >
        <Calendar size={14} className="text-slate-400" />
        {currentLabel()}
        <ChevronDown size={14} className={`transition-transform text-slate-400 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-72 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden animate-in slide-in-from-top-2 duration-150">
          <div className="p-2 border-b border-slate-100">
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-2 py-1.5">Período rápido</p>
            {[
              { v: 'current', label: '📅 Ciclo actual', desc: 'Desde inicio del ciclo de pago' },
              { v: 'last', label: '🗓 Mes pasado', desc: 'Del 1 al último día del mes anterior' }
            ].map(opt => (
              <button
                key={opt.v}
                onClick={() => { onChange(opt.v as PeriodValue); setOpen(false); }}
                className={`w-full text-left px-3 py-2.5 rounded-xl transition-all ${value === opt.v ? 'bg-sky-50 text-sky-700' : 'hover:bg-slate-50 text-slate-700'}`}
              >
                <p className="text-xs font-bold">{opt.label}</p>
                <p className="text-[10px] text-slate-400">{opt.desc}</p>
              </button>
            ))}
          </div>

          {cycles.length > 0 && (
            <div className="p-2 border-b border-slate-100">
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-2 py-1.5 flex items-center gap-1.5">
                <History size={9} /> Historial de ciclos
              </p>
              <div className="max-h-40 overflow-y-auto space-y-1">
                {cycles.map(cycle => (
                  <button
                    key={cycle.id}
                    onClick={() => { onChange(cycle.id); setOpen(false); }}
                    className={`w-full text-left px-3 py-2 rounded-xl transition-all ${value === cycle.id ? 'bg-sky-50 text-sky-700' : 'hover:bg-slate-50 text-slate-700'}`}
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold">{cycle.label}</p>
                      {cycle.isParcial && <span className="text-[8px] font-black bg-amber-100 text-amber-600 px-1.5 py-0.5 rounded-full">Parcial</span>}
                    </div>
                    <p className="text-[10px] text-slate-400">{cycle.planName} · {cycle.totalCalls} llamadas</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="p-3">
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Rango personalizado</p>
            <div className="grid grid-cols-2 gap-2 mb-2">
              <div>
                <label htmlFor="custom-from" className="text-[9px] font-bold text-slate-400 block mb-1">Desde</label>
                <input
                  id="custom-from"
                  type="date"
                  value={customFrom}
                  max={customTo || undefined}
                  onChange={e => { setCustomFrom(e.target.value); setRangeError(''); }}
                  className={`w-full text-[10px] border rounded-lg px-2 py-1.5 focus:outline-none transition-colors ${rangeError ? 'border-rose-300 focus:border-rose-400' : 'border-slate-200 focus:border-sky-300'}`}
                />
              </div>
              <div>
                <label htmlFor="custom-to" className="text-[9px] font-bold text-slate-400 block mb-1">Hasta</label>
                <input
                  id="custom-to"
                  type="date"
                  value={customTo}
                  min={customFrom || undefined}
                  onChange={e => { setCustomTo(e.target.value); setRangeError(''); }}
                  className={`w-full text-[10px] border rounded-lg px-2 py-1.5 focus:outline-none transition-colors ${rangeError ? 'border-rose-300 focus:border-rose-400' : 'border-slate-200 focus:border-sky-300'}`}
                />
              </div>
            </div>
            {rangeError && (
              <p className="text-[9px] font-bold text-rose-500 mb-2 flex items-center gap-1">
                <AlertCircle size={9} /> {rangeError}
              </p>
            )}
            <button
              onClick={handleApplyCustomRange}
              className="w-full py-1.5 bg-sky-600 text-white rounded-lg text-[10px] font-black disabled:opacity-30 hover:bg-sky-700 transition-colors"
            >
              Aplicar rango
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export const AgentAnalyticsDashboards = () => {
  const { user } = useUser();

  const [agentes, setAgentes] = useState<AgentSummary[]>([]);
  const [totales, setTotales] = useState<Totales | null>(null);
  const [loadingGlobal, setLoadingGlobal] = useState(true);

  const [period, setPeriod] = useState<PeriodValue>('current');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  const [labelDateFrom, setLabelDateFrom] = useState<string>('');
  const [labelDateTo, setLabelDateTo] = useState<string>('');

  const [cycles, setCycles] = useState<BillingCycle[]>([]);
  const [selectedCycle, setSelectedCycle] = useState<BillingCycle | null>(null);

  const [view, setView] = useState<'global' | 'agent-detail'>('global');
  const [selectedAgent, setSelectedAgent] = useState<AgentSummary | null>(null);


  const [deletedAgentsPage, setDeletedAgentsPage] = useState(1);
  const deletedAgentsPerPage = 3;

  const [callLogs, setCallLogs] = useState<CallLog[]>([]);
  const [callsTotal, setCallsTotal] = useState(0);
  const [callsPage, setCallsPage] = useState(1);
  const [callsTotalPages, setCallsTotalPages] = useState(1);
  const [loadingLogs, setLoadingLogs] = useState(false);

  // ✅ CAMBIO: Solo 3 filtros — sin "Citas"
  const [callStatusFilter, setCallStatusFilter] = useState('all');

  const [kpisFiltrados, setKpisFiltrados] = useState<{
    calls: number; completadas: number; fallidas: number; citas: number;
    totalMinutes: number; feliz: number; neutro: number; enojado: number;
  } | null>(null);

  const [selectedLogId, setSelectedLogId] = useState<string | null>(null);
  const [logDetalle, setLogDetalle] = useState<CallLogDetalle | null>(null);
  const [loadingDetalle, setLoadingDetalle] = useState(false);
  const [transcriptTab, setTranscriptTab] = useState<'transcript' | 'resumen'>('transcript');

  const loadCycles = useCallback(async () => {
    if (!user?.id) return;
    try {
      const res = await api.get(`/billing/cycles?userId=${user.id}`);
      if (res.data.success) setCycles(res.data.cycles || []);
    } catch (error) {
      console.error('Error al cargar ciclos:', error);
    }
  }, [user?.id]);

  useEffect(() => { loadCycles(); }, [loadCycles]);

  const loadDashboard = useCallback(async (p = period, cf = customFrom, ct = customTo) => {
    if (!user?.id) return;
    setLoadingGlobal(true);
    const isCycleId = p !== 'current' && p !== 'last' && p !== 'custom';
    try {
      let params: Record<string, string> = { userId: user.id };
      if (isCycleId) {
        const cycle = cycles.find(c => c.id === p);
        if (cycle) {
          params.period = 'custom';
          params.from = cycle.cycleStart.slice(0, 10);
          params.to = cycle.cycleEnd.slice(0, 10);
          setSelectedCycle(cycle);
        } else { params.period = 'current'; setSelectedCycle(null); }
      } else {
        params.period = p;
        if (p === 'custom') {
          if (!cf || !ct || cf > ct) { setLoadingGlobal(false); return; }
          params.from = cf; params.to = ct;
        }
        setSelectedCycle(null);
      }
      const res = await api.get('/agentes/company/dashboardTest', { params });
      if (res.data.success) {
        setAgentes(res.data.agentes || []);
        setTotales(res.data.totales || null);
        if (res.data.dateFrom) setLabelDateFrom(res.data.dateFrom);
        if (res.data.dateTo) setLabelDateTo(res.data.dateTo);
      }
    } catch (err) {
      console.error('Error al cargar dashboard:', err);
    } finally {
      setLoadingGlobal(false);
    }
  }, [user?.id, period, customFrom, customTo, cycles]);

  const loadCallLogs = useCallback(async (page = 1, p = period, cf = customFrom, ct = customTo, status = callStatusFilter) => {
    if (!user?.id || !selectedAgent?.id) return;
    setLoadingLogs(true);
    try {
      const params: Record<string, any> = { userId: user.id, page, limit: 15, period: p };
      if (status !== 'all') params.status = status;
      if (p === 'custom') {
        if (!cf || !ct || cf > ct) { setLoadingLogs(false); return; }
        params.from = cf;
        params.to = ct;
      }
      const res = await api.get(`/agentes/${selectedAgent.id}/historial-completo`, { params });
      if (res.data.success) {
        setCallLogs(res.data.data || []);
        setCallsTotal(res.data.total || 0);
        setCallsPage(res.data.page || 1);
        setCallsTotalPages(res.data.totalPages || 1);
        if (res.data.totalesFiltrados) setKpisFiltrados(res.data.totalesFiltrados);
      }
    } catch (err) {
      console.error('Error al cargar historial:', err);
    } finally {
      setLoadingLogs(false);
    }
  }, [user?.id, selectedAgent?.id, period, customFrom, customTo, callStatusFilter]);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  useEffect(() => {
    if (view === 'agent-detail' && selectedAgent) loadCallLogs(1);
  }, [view, selectedAgent, loadCallLogs]);

  const handleOpenAgent = (agent: AgentSummary) => {
    setCallStatusFilter('all');
    setSelectedAgent(agent);
    setCallLogs([]);
    setCallsPage(1);
    setKpisFiltrados(null);
    setView('agent-detail');
  };

  const handleBack = () => {
    setCallStatusFilter('all');
    setView('global');
    setSelectedAgent(null);
    setCallLogs([]);
    setKpisFiltrados(null);
  };

  const handlePeriodChange = (v: PeriodValue, from?: string, to?: string) => {
    setPeriod(v);
    if (from) setCustomFrom(from);
    if (to) setCustomTo(to);
    if (view === 'global') {
      loadDashboard(v, from || customFrom, to || customTo);
    } else {
      loadCallLogs(1, v, from || customFrom, to || customTo);
    }
  };

  const handleOpenDetalle = useCallback(async (logId: string) => {
    if (!user?.id) return;
    setSelectedLogId(logId);
    setLogDetalle(null);
    setLoadingDetalle(true);
    setTranscriptTab('transcript');
    try {
      const res = await api.get(`/agentes/call-logs/${logId}/detalle?userId=${user.id}`);
      if (res.data.success) setLogDetalle(res.data.data);
    } catch (err) {
      console.error('Error al cargar detalle:', err);
    } finally {
      setLoadingDetalle(false);
    }
  }, [user?.id]);

  const handleExport = async () => {
    if (!user?.id || !selectedAgent?.id) return;
    try {
      const params: Record<string, any> = { userId: user.id, page: 1, limit: 99999, period };
      if (period === 'custom') {
        if (!customFrom || !customTo || customFrom > customTo) { alert('Rango de fechas inválido'); return; }
        params.from = customFrom; params.to = customTo;
      }
      const res = await api.get(`/agentes/${selectedAgent.id}/historial-completo`, { params });
      const all: CallLog[] = res.data.data || [];
      const headers = ['Fecha', 'Hora', 'Cliente', 'Teléfono', 'Estado', 'Sentimiento', 'Cita?', 'Día preferido', 'Resumen', 'Duración(s)', 'Nivel Interés'];
      const rows = all.map(c => [c.date, c.time, `"${c.clientName}"`, c.phone, c.status, c.sentiment, c.citaSolicitada ? 'SI' : 'NO', `"${c.diaPreferidoCita || ''}"`, `"${(c.citaResumen || '').replace(/"/g, '""')}"`, c.duration, c.nivelInteres]);
      const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
      const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `reporte_${selectedAgent.name}_${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Error al exportar:', err);
    }
  };

  const handleDownloadTxt = (d: CallLogDetalle) => {
    const lines = d.transcript.map(m => `${m.role === 'agent' ? '[IA]' : '[Cliente]'}: ${m.text}`).join('\n');
    const content = `TRANSCRIPCIÓN — ${d.clientName} (${d.phoneNumber})\nFecha: ${d.createdAt || '-'}\nDuración: ${fmtDur(d.durationSeconds)}\nEstado: ${d.status}\nSentimiento: ${d.sentiment}\n\n─────────────────\n${lines}\n─────────────────\n\nRESUMEN IA:\n${d.summary}`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transcripcion_${d.clientName}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const tasaExito = useMemo(() => {
    return totales && totales.calls > 0 ? ((totales.completadas / totales.calls) * 100).toFixed(1) : '0.0';
  }, [totales]);

  const satisfaccionGlobal = useMemo(() => {
    const totalSentimientos = (totales?.feliz || 0) + (totales?.neutro || 0) + (totales?.enojado || 0);
    return totalSentimientos > 0 ? ((totales!.feliz / totalSentimientos) * 5).toFixed(1) : '0.0';
  }, [totales]);

  if (loadingGlobal && view === 'global') {
    return (
      <div className="min-h-[400px] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-10 h-10 text-sky-500 animate-spin" />
        <p className="text-slate-400 text-sm font-bold uppercase tracking-widest animate-pulse">Cargando datos...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">

      {/* ── VISTA GLOBAL ── */}
      {view === 'global' && (
        <>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">Análisis de Rendimiento</h2>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <p className="text-xs text-slate-400">Resumen global de todos tus agentes</p>
                {labelDateFrom && labelDateTo && (
                  <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-md bg-purple-100 text-purple-800 border border-purple-200">
                    {labelDateFrom} — {labelDateTo}
                  </span>
                )}
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <PeriodSelector value={period} onChange={handlePeriodChange} cycles={cycles} />
              <button
                onClick={() => loadDashboard()}
                className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-xl font-bold text-xs uppercase tracking-widest shadow-sm hover:bg-slate-50 transition-all text-slate-600"
                aria-label="Actualizar datos"
              >
                <RefreshCw size={14} className={loadingGlobal ? 'animate-spin text-sky-500' : ''} />
                Actualizar
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
            <KpiCard title="Llamadas Totales" value={totales?.calls.toLocaleString() || '0'} icon={<PhoneOutgoing size={18} className="text-sky-500" />} color="sky" />
            <KpiCard title="Tasa de Éxito" value={`${tasaExito}%`} icon={<TrendingUp size={18} className="text-emerald-500" />} color="emerald" />
            <KpiCard title="Contactos" value={totales?.totalContacts.toLocaleString() || '0'} icon={<Users size={18} className="text-violet-500" />} color="violet" />
            <KpiCard title="Satisfacción" value={`${satisfaccionGlobal}/5`} icon={<Smile size={18} className="text-amber-500" />} color="amber" />
          </div>
{/* ── Lista de Agentes (ancho completo) ── */}
          {(() => {
            // ✨ SEPARAMOS EN DOS LISTAS
            const agentesActivos = agentes.filter(a => a.status !== 'eliminado' && !a.isDeleted);
            const agentesEliminados = agentes.filter(a => a.status === 'eliminado' || a.isDeleted);

            return (
              <div className="space-y-6">
                
                {/* 🟢 CAJA 1: AGENTES ACTIVOS / PAUSADOS (IGUAL QUE ANTES) */}
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                  <div className="flex justify-between items-center mb-5">
                    <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                      <Bot size={14} /> Rendimiento por Agente
                    </h3>
                    <span className="text-[9px] font-bold text-slate-300">CLIC PARA VER DETALLE →</span>
                  </div>

                  {agentesActivos.length === 0 ? (
                    <EmptyState icon={Bot} message="Sin datos en este período" submessage="No hay agentes activos con actividad en las fechas seleccionadas." />
                  ) : (
                    <div className="space-y-4">
                      {agentesActivos.map((agent, idx) => {
                        const pctExito = agent.calls > 0 ? ((agent.completadas / agent.calls) * 100).toFixed(0) : '0';
                        return (
                          <div
                            key={agent.id}
                            onClick={() => handleOpenAgent(agent)}
                            className="bg-white border border-slate-100 rounded-2xl p-4 hover:border-sky-300 hover:shadow-md transition-all cursor-pointer group relative overflow-hidden"
                          >
                            <div className={`absolute left-0 top-0 bottom-0 w-1 ${agent.status === 'activo' ? 'bg-emerald-400' : 'bg-slate-300'}`} />
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pl-2">
                              <div className="flex items-center gap-4">
                                <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 font-black text-sm border border-slate-100 group-hover:bg-sky-50 group-hover:text-sky-600 transition-colors shrink-0">
                                  {String(idx + 1).padStart(2, '0')}
                                </div>
                                <div>
                                  <h4 className="font-black text-slate-800 text-base leading-tight group-hover:text-sky-700 transition-colors">{agent.name}</h4>
                                  <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                                    <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-md ${agent.status === 'activo' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                                      {agent.status === 'activo' ? '● Activo' : '○ Pausado'}
                                    </span>
                                    {agent.phone && agent.phone !== 'Sin asignar' && (
                                      <span className="flex items-center gap-1 text-[10px] text-slate-500 font-mono">
                                        <PhoneCall size={10} className="text-slate-300" /> {agent.phone}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-5 md:gap-8 self-end sm:self-auto w-full sm:w-auto border-t sm:border-t-0 border-slate-100 pt-3 sm:pt-0 mt-2 sm:mt-0">
                                <div className="text-center">
                                  <p className="text-sm font-black text-slate-800">{agent.calls}</p>
                                  <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Llamadas</p>
                                </div>
                                <div className="text-center">
                                  <p className="text-sm font-black text-sky-600">{pctExito}%</p>
                                  <p className="text-[9px] text-sky-400 font-bold uppercase tracking-wider">Éxito</p>
                                </div>
                                <div className="text-center">
                                  <p className="text-sm font-black text-slate-800">{agent.totalContacts}</p>
                                  <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Contactos</p>
                                </div>
                                <div className="text-center">
                                  <p className="text-sm font-black text-emerald-600">{agent.citas ?? 0}</p>
                                  <p className="text-[9px] text-emerald-400 font-bold uppercase tracking-wider">Citas</p>
                                </div>
                                <div className="hidden md:block w-8 text-right">
                                  <ArrowUpRight size={18} className="text-slate-300 group-hover:text-sky-500 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1 inline-block" />
                                </div>
                              </div>
                            </div>
                            <div className="mt-3 pl-2 flex gap-2 flex-wrap">
                              <span className="flex items-center gap-1.5 bg-slate-50 border border-slate-100 rounded-md px-2.5 py-1 text-[10px] font-bold text-slate-500">
                                <Clock size={11} className="text-slate-400" /> {agent.totalMinutes.toFixed(1)} min consumidos
                              </span>
                              <span className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-100 rounded-md px-2.5 py-1 text-[10px] font-bold text-emerald-700">
                                <CalendarCheck size={11} /> {agent.citas ?? 0} citas generadas
                              </span>
                            </div>
                            <div className="absolute bottom-0 left-0 w-full h-1 bg-slate-50">
                              <div className="h-full bg-sky-400 transition-all duration-1000" style={{ width: `${pctExito}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 🔴 CAJA 2: AGENTES ELIMINADOS (NUEVA SECCIÓN CON PAGINACIÓN) */}
                {agentesEliminados.length > 0 && (
                  <div className="bg-slate-50 border border-slate-200/60 rounded-2xl p-6 shadow-inner mt-6 relative">
                    <div className="flex flex-col sm:flex-row sm:justify-between items-start sm:items-center gap-3 mb-5">
                      <div>
                        <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                          <History size={14} /> Historial de Agentes Eliminados
                        </h3>
                        <span className="text-[9px] font-bold text-slate-400 mt-1 block sm:inline">REGISTROS ANTIGUOS</span>
                      </div>
                      
                      {/* ✨ CONTROLES DE PAGINACIÓN */}
                      {agentesEliminados.length > deletedAgentsPerPage && (
                        <div className="flex items-center gap-2 shrink-0 bg-white px-2 py-1 rounded-xl border border-slate-200 shadow-sm">
                          <button 
                            onClick={() => setDeletedAgentsPage(p => Math.max(1, p - 1))}
                            disabled={deletedAgentsPage === 1}
                            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30 disabled:hover:bg-transparent transition-all"
                          >
                            <ChevronLeft size={16} />
                          </button>
                          <span className="text-[10px] font-bold text-slate-500 min-w-[50px] text-center">
                            {deletedAgentsPage} / {Math.ceil(agentesEliminados.length / deletedAgentsPerPage)}
                          </span>
                          <button 
                            onClick={() => setDeletedAgentsPage(p => Math.min(Math.ceil(agentesEliminados.length / deletedAgentsPerPage), p + 1))}
                            disabled={deletedAgentsPage === Math.ceil(agentesEliminados.length / deletedAgentsPerPage)}
                            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30 disabled:hover:bg-transparent transition-all"
                          >
                            <ChevronRight size={16} />
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="space-y-4 opacity-80 hover:opacity-100 transition-opacity duration-300">
                      {/* ✨ LÓGICA DE CORTE: Solo mapeamos los correspondientes a la página actual */}
                      {agentesEliminados
                        .slice((deletedAgentsPage - 1) * deletedAgentsPerPage, deletedAgentsPage * deletedAgentsPerPage)
                        .map((agent) => {
                        const pctExito = agent.calls > 0 ? ((agent.completadas / agent.calls) * 100).toFixed(0) : '0';
                        return (
                          <div
                            key={agent.id}
                            onClick={() => handleOpenAgent(agent)}
                            className="bg-white border border-rose-100 rounded-2xl p-4 hover:border-rose-300 hover:shadow-sm transition-all cursor-pointer group relative overflow-hidden grayscale-[0.3]"
                          >
                            <div className="absolute left-0 top-0 bottom-0 w-1 bg-rose-300" />
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pl-2">
                              <div className="flex items-center gap-4">
                                <div className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center text-rose-400 font-black text-sm border border-rose-100 group-hover:bg-rose-100 transition-colors shrink-0">
                                  <PhoneOff size={16} />
                                </div>
                                <div>
                                  <h4 className="font-black text-slate-600 text-base leading-tight group-hover:text-rose-700 line-through decoration-rose-300/50 transition-colors">{agent.name}</h4>
                                  <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                                    <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-md bg-rose-50 text-rose-600 border border-rose-100">
                                      🗑️ Eliminado
                                    </span>
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-5 md:gap-8 self-end sm:self-auto w-full sm:w-auto border-t sm:border-t-0 border-slate-100 pt-3 sm:pt-0 mt-2 sm:mt-0">
                                <div className="text-center">
                                  <p className="text-sm font-black text-slate-500">{agent.calls}</p>
                                  <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Llamadas</p>
                                </div>
                                <div className="text-center">
                                  <p className="text-sm font-black text-slate-500">{pctExito}%</p>
                                  <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Éxito</p>
                                </div>
                                <div className="hidden md:block w-8 text-right">
                                  <ArrowUpRight size={18} className="text-rose-300 group-hover:text-rose-500 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1 inline-block" />
                                </div>
                              </div>
                            </div>
                            <div className="mt-3 pl-2 flex gap-2 flex-wrap">
                              <span className="flex items-center gap-1.5 bg-slate-50 border border-slate-100 rounded-md px-2.5 py-1 text-[10px] font-bold text-slate-500">
                                <Clock size={11} className="text-slate-400" /> {agent.totalMinutes.toFixed(1)} min consumidos
                              </span>
                              <span className="flex items-center gap-1.5 bg-slate-50 border border-slate-100 rounded-md px-2.5 py-1 text-[10px] font-bold text-slate-500">
                                <CalendarCheck size={11} /> {agent.citas ?? 0} citas generadas
                              </span>
                            </div>
                            <div className="absolute bottom-0 left-0 w-full h-1 bg-slate-50">
                              <div className="h-full bg-slate-300 transition-all duration-1000" style={{ width: `${pctExito}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
             



              </div>
            );
          })()}

          {/* ── Panel Sentimiento debajo de agentes (ancho completo) ── */}
          {totales && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
              <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-5 flex items-center gap-2">
                <Activity size={14} /> Sentimiento Global
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Barras de sentimiento */}
                <div className="lg:col-span-2 space-y-5">
                  {[
                    { label: 'Satisfechos', val: totales.feliz, color: 'bg-emerald-500', text: 'text-emerald-700', icon: <Smile size={15} /> },
                    { label: 'Neutros', val: totales.neutro, color: 'bg-amber-400', text: 'text-amber-700', icon: <Meh size={15} /> },
                    { label: 'Molestos', val: totales.enojado, color: 'bg-rose-500', text: 'text-rose-700', icon: <Frown size={15} /> },
                  ].map(({ label, val, color, text, icon }) => {
                    const total = (totales.feliz + totales.neutro + totales.enojado) || 1;
                    const pct = ((val / total) * 100).toFixed(0);
                    return (
                      <div key={label}>
                        <div className="flex justify-between items-center mb-1.5">
                          <span className={`text-xs font-bold flex items-center gap-1.5 ${text}`}>{icon}{label}</span>
                          <span className="text-xs font-black text-slate-700">{pct}% <span className="font-normal text-slate-400">({val})</span></span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                          <div className={`${color} h-full rounded-full transition-all duration-700`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
                {/* Resumen compacto */}
                <div className="grid grid-cols-2 gap-3 content-start">
                  <div className="bg-emerald-50 rounded-xl p-4 text-center border border-emerald-100">
                    <p className="text-2xl font-black text-emerald-700">{totales.completadas}</p>
                    <p className="text-[9px] font-bold text-emerald-600 uppercase tracking-wider mt-1">Completadas</p>
                  </div>
                  <div className="bg-rose-50 rounded-xl p-4 text-center border border-rose-100">
                    <p className="text-2xl font-black text-rose-600">{totales.fallidas}</p>
                    <p className="text-[9px] font-bold text-rose-500 uppercase tracking-wider mt-1">Fallidas</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* ── VISTA DETALLE AGENTE ── */}
      {view === 'agent-detail' && selectedAgent && (
        <div className="animate-in slide-in-from-right-4 duration-300 space-y-5">
          <header className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex items-center gap-4">
              <button onClick={handleBack} className="p-3 bg-slate-100 hover:bg-slate-200 text-slate-500 rounded-xl transition-colors shadow-sm" aria-label="Volver">
                <ArrowLeft size={18} />
              </button>
              <div>
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
                    <Bot size={22} />
                  </div>
                  <div>


                    <h2 className="text-2xl font-black text-slate-900 leading-tight">
                      {selectedAgent.name}
                    </h2>
                    <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                      {/* ✨ AQUI DETECTAMOS SI ESTÁ ELIMINADO PARA PONER LA ETIQUETA ROJA */}
                      <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-md ${
                        selectedAgent.status === 'eliminado' || selectedAgent.isDeleted ? 'bg-rose-100 text-rose-700 border border-rose-200' :
                        selectedAgent.status === 'activo' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                      }`}>
                        {selectedAgent.status === 'eliminado' || selectedAgent.isDeleted ? '🗑️ Eliminado (Historial)' : selectedAgent.status === 'activo' ? '● Activo' : '○ Pausado'}
                      </span>
                      
                      <span className="text-[11px] text-slate-500 font-medium flex items-center gap-1">
                        <BarChart2 size={12} /> {(kpisFiltrados?.calls ?? 0).toLocaleString()} llamadas filtradas
                      </span>
                    </div>

                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-end sm:items-center gap-3">
              {labelDateFrom && labelDateTo && (
                <span className="text-[10px] font-black uppercase px-3 py-2 rounded-lg bg-purple-50 text-purple-700 border border-purple-200 flex items-center gap-1.5">
                  <Calendar size={12} />{labelDateFrom} — {labelDateTo}
                </span>
              )}
              <div className="flex gap-2 w-full sm:w-auto">
                <PeriodSelector value={period} onChange={handlePeriodChange} cycles={cycles} />
                <button onClick={() => loadCallLogs(1)} className="p-2.5 bg-white border border-slate-200 rounded-xl text-slate-500 hover:text-sky-600 hover:border-sky-200 transition-all shadow-sm" aria-label="Actualizar">
                  <RefreshCw size={15} className={loadingLogs ? 'animate-spin text-sky-500' : ''} />
                </button>
                <button onClick={handleExport} className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-all shadow-md">
                  <Download size={14} /> CSV
                </button>
              </div>
            </div>
          </header>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard title="Llamadas" value={(kpisFiltrados?.calls ?? 0).toString()} icon={<Phone size={18} className="text-sky-500" />} color="sky" />
            <KpiCard title="Completadas" value={(kpisFiltrados?.completadas ?? 0).toString()} icon={<CheckCircle2 size={18} className="text-emerald-500" />} color="emerald" />
            <KpiCard title="Minutos Usados" value={`${(kpisFiltrados?.totalMinutes ?? 0).toFixed(1)}m`} icon={<Clock size={18} className="text-orange-500" />} color="orange" />
            <KpiCard title="Citas Agendadas" value={(kpisFiltrados?.citas ?? 0).toString()} icon={<CalendarCheck size={18} className="text-violet-500" />} color="violet" />
          </div>

          {/* ── Filtros + Tabla (ancho completo) ── */}
          <div className="space-y-4">
            {/* ✅ CAMBIO: Solo 3 filtros — sin Citas */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center gap-2 overflow-x-auto">
              <span className="text-[10px] font-black text-slate-400 flex items-center gap-1 uppercase tracking-widest mr-2 shrink-0">
                <Filter size={12} /> Filtro:
              </span>
              {[
                { val: 'all', label: 'Todas las llamadas', color: 'default' },
                { val: 'completadas', label: '✅ Completadas' },
                { val: 'fallidas', label: '❌ No contestaron' },
              ].map(f => (
                <button
                  key={f.val}
                  onClick={() => {
                    setCallStatusFilter(f.val);
                    loadCallLogs(1, period, customFrom, customTo, f.val);
                  }}
                  className={`px-5 py-2 rounded-xl text-[11px] font-bold transition-all whitespace-nowrap border ${callStatusFilter === f.val
                      ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Tabla */}
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
              {loadingLogs ? (
                <TableSkeleton rows={5} columns={6} />
              ) : callLogs.length === 0 ? (
                <EmptyState icon={PhoneOff} message="No hay registros con este filtro" submessage="Prueba cambiando el período o el filtro de estado." />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[800px]">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        {['Fecha / Hora', 'Contacto', 'Duración', 'Estado', 'Interés', 'Acciones'].map(h => (
                          <th key={h} className="px-5 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {callLogs.map(log => (
                        <tr key={log.id} className="hover:bg-slate-50/80 transition-colors group">
                          <td className="px-5 py-4 whitespace-nowrap">
                            <p className="font-bold text-slate-700 text-xs">{log.date}</p>
                            <p className="text-[10px] text-slate-400 font-medium">{log.time}</p>
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 border border-slate-200 shrink-0">
                                <UserCheck size={14} />
                              </div>
                              <div>
                                <p className="font-bold text-sm text-slate-800">{log.clientName}</p>
                                <p className="font-mono text-[10px] text-slate-500">{log.phone}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap font-mono text-xs text-slate-600 font-medium">
                            <div className="flex items-center gap-1.5">
                              <Clock size={13} className="text-slate-400" />
                              {log.duration > 0 ? fmtDur(log.duration) : '—'}
                            </div>
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap">
                            <div className="flex flex-col gap-1.5 items-start">
                              <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold ${log.status === 'Cita Solicitada ✅'
                                  ? 'bg-emerald-500 text-white shadow-sm'
                                  : ESTADOS_EXITO.includes(log.status)
                                    ? 'bg-emerald-50 border border-emerald-200 text-emerald-700'
                                    : ESTADOS_FALLIDOS.includes(log.status)
                                      ? 'bg-rose-50 border border-rose-200 text-rose-600'
                                      : 'bg-amber-50 border border-amber-200 text-amber-700'
                                }`}>
                                {log.status}
                              </span>
                              {log.citaSolicitada && log.diaPreferidoCita && log.diaPreferidoCita !== 'No especificó' && (
                                <p className="text-[9px] font-bold text-emerald-600 flex items-center gap-1">
                                  <CalendarCheck size={10} /> {log.diaPreferidoCita}
                                </p>
                              )}
                            </div>
                          </td>
                          <td className="px-5 py-4"><InterestBadge level={log.nivelInteres} /></td>
                          <td className="px-5 py-4">
                            <button
                              onClick={() => handleOpenDetalle(log.id)}
                              className="px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl text-[11px] font-bold hover:border-sky-300 hover:text-sky-700 hover:bg-sky-50 transition-all flex items-center gap-1.5 shadow-sm"
                            >
                              <MessageSquare size={13} /> Ver Detalle
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {callsTotalPages > 1 && (
                <div className="flex flex-col sm:flex-row items-center justify-between px-6 py-4 border-t border-slate-100 bg-slate-50 gap-3">
                  <p className="text-xs text-slate-500 font-medium order-2 sm:order-1">
                    Página <span className="font-black text-slate-800">{callsPage}</span> de {callsTotalPages}
                    <span className="mx-2 text-slate-300">|</span> {callsTotal} registros
                  </p>
                  <div className="flex gap-2 order-1 sm:order-2">
                    <button onClick={() => { const p = Math.max(callsPage - 1, 1); setCallsPage(p); loadCallLogs(p); }} disabled={callsPage === 1} className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold disabled:opacity-40 hover:bg-slate-100 transition-colors shadow-sm">Anterior</button>
                    <button onClick={() => { const p = Math.min(callsPage + 1, callsTotalPages); setCallsPage(p); loadCallLogs(p); }} disabled={callsPage === callsTotalPages} className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold disabled:opacity-40 hover:bg-slate-100 transition-colors shadow-sm">Siguiente</button>
                  </div>
                </div>
              )}
            </div>

            {/* ✅ CAMBIO: Análisis del Período — DEBAJO de la tabla, ancho completo */}
            {kpisFiltrados && (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-6 flex items-center gap-2">
                  <Activity size={14} /> Análisis del Período
                </h3>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Tasa de conversión */}
                  <div className="bg-gradient-to-br from-sky-50 to-blue-50 rounded-2xl p-6 text-center border border-sky-100 shadow-inner flex flex-col items-center justify-center">
                    <p className="text-[10px] font-black text-sky-600 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                      <Target size={13} /> Tasa de Conversión
                    </p>
                    <p className="text-5xl font-black text-sky-900 tracking-tighter">
                      {kpisFiltrados.calls > 0 ? ((kpisFiltrados.completadas / kpisFiltrados.calls) * 100).toFixed(1) : '0.0'}%
                    </p>
                    <p className="text-[10px] text-sky-600/80 mt-2 font-bold uppercase tracking-wider">
                      Llamadas con resultado exitoso
                    </p>
                  </div>

                  {/* Sentimiento */}
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Sentimiento del Cliente</p>
                    <div className="space-y-4">
                      {[
                        { label: 'Satisfechos', val: kpisFiltrados.feliz ?? 0, color: 'bg-emerald-500', text: 'text-emerald-700', icon: <Smile size={15} /> },
                        { label: 'Neutros', val: kpisFiltrados.neutro ?? 0, color: 'bg-amber-400', text: 'text-amber-700', icon: <Meh size={15} /> },
                        { label: 'Molestos', val: kpisFiltrados.enojado ?? 0, color: 'bg-rose-500', text: 'text-rose-700', icon: <Frown size={15} /> },
                      ].map(({ label, val, color, text, icon }) => {
                        const totalSentiments = (kpisFiltrados.feliz ?? 0) + (kpisFiltrados.neutro ?? 0) + (kpisFiltrados.enojado ?? 0) || 1;
                        const pct = ((val / totalSentiments) * 100).toFixed(0);
                        return (
                          <div key={label}>
                            <div className="flex justify-between items-center mb-1.5">
                              <span className={`text-sm font-bold flex items-center gap-2 ${text}`}>{icon}{label}</span>
                              <span className="text-sm font-black text-slate-800">{pct}% <span className="font-medium text-slate-400 ml-1 text-xs">({val})</span></span>
                            </div>
                            <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                              <div className={`${color} h-full rounded-full transition-all duration-1000 ease-out`} style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── MODAL DETALLE LLAMADA ── */}
      {selectedLogId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => { setSelectedLogId(null); setLogDetalle(null); }}
          onKeyDown={(e) => e.key === 'Escape' && setSelectedLogId(null)}
          role="dialog" aria-modal="true" aria-label="Detalle de la llamada"
        >
          <div
            className="bg-white rounded-3xl w-full max-w-3xl shadow-2xl flex flex-col animate-in zoom-in-95 duration-300 overflow-hidden"
            style={{ maxHeight: '90vh' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center shrink-0 bg-slate-50">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-400 shadow-sm">
                  <PhoneOutgoing size={20} className="text-sky-500" />
                </div>
                <div>
                  {loadingDetalle ? (
                    <div className="space-y-2 animate-pulse">
                      <div className="h-5 bg-slate-200 rounded w-40" />
                      <div className="h-3 bg-slate-100 rounded w-24" />
                    </div>
                  ) : logDetalle ? (
                    <>
                      <h3 className="font-black text-slate-900 text-lg leading-none">{logDetalle.clientName}</h3>
                      <p className="text-xs text-slate-500 font-mono mt-1">{logDetalle.phoneNumber}</p>
                    </>
                  ) : null}
                </div>
              </div>
              <button onClick={() => { setSelectedLogId(null); setLogDetalle(null); }} className="w-10 h-10 flex items-center justify-center hover:bg-slate-200 rounded-full text-slate-400 transition-colors bg-white border border-slate-200 shadow-sm" aria-label="Cerrar">
                <X size={18} />
              </button>
            </div>

            {loadingDetalle ? (
              <div className="flex-1 flex flex-col items-center justify-center py-24 gap-4">
                <Loader2 size={32} className="animate-spin text-sky-500" />
                <span className="text-sm text-slate-500 font-bold uppercase tracking-widest">Analizando grabación...</span>
              </div>
            ) : logDetalle ? (
              <div className="flex flex-col flex-1 min-h-0 overflow-hidden bg-slate-50/30">
                <div className="px-6 py-4 border-b border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0 bg-white">
                  {[
                    { label: 'Duración', val: fmtDur(logDetalle.durationSeconds), icon: <Clock size={14} /> },
                    { label: 'Sentimiento', val: logDetalle.sentiment || '—', icon: <Activity size={14} /> },
                    { label: 'Estado', val: logDetalle.status, icon: <CheckCircle2 size={14} /> },
                    { label: 'Interés', val: logDetalle.nivelInteres || '—', icon: <Target size={14} /> },
                  ].map(({ label, val, icon }) => (
                    <div key={label} className="bg-slate-50 rounded-xl p-3 border border-slate-100 flex flex-col justify-center items-center text-center">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest flex items-center justify-center gap-1.5 mb-1.5">{icon} {label}</p>
                      <p className="font-black text-slate-800 text-sm truncate w-full" title={val}>{val}</p>
                    </div>
                  ))}
                </div>

                {logDetalle.recordingUrl && (
                  <div className="px-6 py-4 border-b border-slate-100 bg-white shrink-0">
                    <div className="flex items-center gap-4 bg-slate-900 rounded-2xl p-2 pr-4 shadow-inner">
                      <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-sky-400 shrink-0">
                        <Volume2 size={18} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <audio controls src={logDetalle.recordingUrl} className="w-full h-8 outline-none" />
                      </div>
                      <a href={logDetalle.recordingUrl} download className="w-10 h-10 bg-slate-800 hover:bg-slate-700 rounded-xl flex items-center justify-center text-white transition-colors shrink-0 border border-slate-700" aria-label="Descargar grabación">
                        <Download size={16} />
                      </a>
                    </div>
                  </div>
                )}

                <div className="px-6 py-3 flex gap-2 shrink-0 border-b border-slate-100 bg-white justify-center">
                  {(['transcript', 'resumen'] as const).map(tab => (
                    <button key={tab} onClick={() => setTranscriptTab(tab)} className={`flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-black uppercase tracking-wider transition-all ${transcriptTab === tab ? 'bg-sky-100 text-sky-700 shadow-sm' : 'bg-white text-slate-500 hover:bg-slate-100 border border-slate-200'}`}>
                      {tab === 'transcript' ? <><MessageSquare size={14} /> Diálogo Real</> : <><FileText size={14} /> Resumen de IA</>}
                    </button>
                  ))}
                </div>

                <div className="flex-1 overflow-y-auto p-6">
                  {transcriptTab === 'transcript' ? (
                    logDetalle.transcript.length === 0 ? (
                      <EmptyState icon={MessageSquare} message="Transcripción no disponible" submessage="Esta llamada no tiene transcripción." />
                    ) : (
                      <div className="space-y-6 max-w-2xl mx-auto pb-4">
                        {logDetalle.transcript.map((msg, i) => (
                          <div key={i} className={`flex ${msg.role === 'agent' ? 'justify-start' : 'justify-end'}`}>
                            <div className={`max-w-[85%] px-5 py-4 rounded-2xl shadow-sm ${msg.role === 'agent' ? 'bg-white border border-slate-200 rounded-tl-none' : 'bg-blue-600 text-white rounded-tr-none'}`}>
                              <div className={`flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest mb-2 ${msg.role === 'agent' ? 'text-slate-400' : 'text-blue-200'}`}>
                                {msg.role === 'agent' ? <Bot size={12} className="text-sky-500" /> : <Users size={12} />}
                                {msg.role === 'agent' ? 'Agente IA' : 'Cliente'}
                              </div>
                              <p className={`text-[15px] leading-relaxed ${msg.role === 'agent' ? 'text-slate-700' : 'text-white'}`}>{msg.text}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )
                  ) : (
                    <div className="max-w-2xl mx-auto space-y-6 pb-4">
                      {logDetalle.citaSolicitada && (
                        <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200 rounded-2xl p-6 relative overflow-hidden shadow-sm">
                          <div className="absolute -right-4 -bottom-4 opacity-10"><CalendarCheck size={120} /></div>
                          <div className="relative z-10">
                            <p className="text-[10px] font-black text-emerald-700 uppercase tracking-widest mb-3 flex items-center gap-2"><Target size={16} /> Objetivo Logrado: Cita Agendada</p>
                            <p className="text-base text-emerald-900 font-medium leading-relaxed">{logDetalle.citaResumen || 'El cliente aceptó ser contactado.'}</p>
                            {logDetalle.diaPreferidoCita && logDetalle.diaPreferidoCita !== 'No especificó' && (
                              <div className="mt-5 inline-flex items-center gap-2 bg-white px-4 py-2 rounded-xl border border-emerald-100 text-xs font-black text-emerald-700 shadow-sm">
                                📅 Preferencia indicada: {logDetalle.diaPreferidoCita}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-1.5"><Bot size={14} /> Análisis General de la Llamada</p>
                        <p className="text-[15px] text-slate-700 leading-loose">{translateSummary(logDetalle.summary)}</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="px-6 py-4 border-t border-slate-200 flex justify-between items-center shrink-0 bg-slate-50">
                  <button onClick={() => handleDownloadTxt(logDetalle)} className="flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:border-slate-300 hover:bg-slate-50 transition-colors shadow-sm">
                    <FileText size={15} /> Exportar TXT
                  </button>
                  <button onClick={() => { setSelectedLogId(null); setLogDetalle(null); }} className="px-8 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-slate-800 transition-colors shadow-md">
                    Cerrar
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center py-12 text-slate-400 text-sm">Error de carga.</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

function translateSummary(text: string): string {
  if (!text) return 'No se generó resumen para esta llamada.';
  return text
    .replace(/\bThe AI\b/gi, 'La IA').replace(/\bThe assistant\b/gi, 'El asistente')
    .replace(/\bthe client\b/gi, 'el cliente').replace(/\bThe client\b/gi, 'El cliente')
    .replace(/\bthe customer\b/gi, 'el cliente').replace(/\bThe customer\b/gi, 'El cliente')
    .replace(/\binitiated a call\b/gi, 'inició una llamada').replace(/\bended the call\b/gi, 'terminó la llamada')
    .replace(/\bhung up\b/gi, 'colgó').replace(/\bappointment\b/gi, 'cita')
    .replace(/\bspecialist\b/gi, 'especialista').replace(/\bfollowing day\b/gi, 'día siguiente')
    .replace(/\btomorrow\b/gi, 'mañana').replace(/\bconfirmed\b/gi, 'confirmó')
    .replace(/\brequested\b/gi, 'solicitó').replace(/\bregistered\b/gi, 'registró')
    .replace(/\binterested\b/gi, 'interesado').replace(/\bexplained\b/gi, 'explicó')
    .replace(/\bagree[d]?\b/gi, 'aceptó').replace(/\bimmediately\b/gi, 'de inmediato')
    .replace(/\bsoon\b/gi, 'pronto').replace(/\bcontact\b/gi, 'contactar')
    .replace(/\bservice[s]?\b/gi, 'servicio(s)').replace(/\binformation\b/gi, 'información');
}

export default AgentAnalyticsDashboards;