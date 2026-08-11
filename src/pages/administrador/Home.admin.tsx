import React, { useState, useEffect, useCallback } from 'react';
import {
  Users, Phone, DollarSign, Activity, TrendingUp,
  FileText, CreditCard, Radio, ListChecks,
  ArrowRight, Building2, Smile, Meh, Frown,
  RefreshCw, Loader2, CheckCircle2, XCircle,
  Calendar, Bot, AlertCircle, AlertTriangle,
  Zap, ShieldCheck, TrendingDown, BarChart3,
  Clock, Eye, ChevronDown, ChevronRight, PieChart
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { useUser } from '@clerk/clerk-react';
import { api } from '../../config/api';

interface Stats {
  totalUsers: number; totalAgentes: number; activeAgents: number;
  totalCalls: number; completadas: number; fallidas: number;
  monthlyRevenue: number; tasaExito: number;
}
interface Sentiments { feliz: number; neutro: number; enojado: number; totalRegistros: number; }
interface WeekDay   { label: string; total: number; completadas: number; fallidas: number; }
interface Company   { id: string; name: string; used: number; total: number; percentage: number; status: string; planName: string; }
interface Activity  { id: string; user: string; action: string; time: string; type: string; }
interface Meta      { dateFrom: string | null; dateTo: string | null; earliestDate: string | null; currentMonth: string; isAllTime: boolean; }

interface DashData {
  stats: Stats; sentiments: Sentiments;
  weeklyPerformance: WeekDay[]; companyConsumption: Company[];
  recentActivity: Activity[]; meta: Meta;
}

const getProgressColor = (pct: number) =>
  pct >= 90 ? 'bg-rose-500' : pct >= 70 ? 'bg-amber-400' : 'bg-emerald-500';

const relativeTime = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'hace unos segundos';
  if (m < 60) return `hace ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `hace ${h}h`;
  return `hace ${Math.floor(h / 24)}d`;
};

const fmtMoney = (n: number) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }).format(n);

// Componente de KPI card mejorado
const KpiCard = ({ title, value, sub, icon, color, trend }: {
  title: string; value: string | number; sub?: string;
  icon: React.ReactNode; color: string; trend?: { value: number; positive: boolean };
}) => (
  <div className={`bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md hover:border-slate-300 transition-all group ${color}`}>
    <div className="flex justify-between items-start mb-3">
      <div className={`p-2.5 rounded-xl ${
        color.includes('blue') ? 'bg-blue-50 text-blue-600' :
        color.includes('emerald') ? 'bg-emerald-50 text-emerald-600' :
        color.includes('violet') ? 'bg-violet-50 text-violet-600' :
        'bg-amber-50 text-amber-600'
      }`}>
        {icon}
      </div>
      {trend && (
        <div className={`flex items-center gap-1 text-xs font-bold ${trend.positive ? 'text-emerald-600' : 'text-rose-600'} bg-white px-2 py-1 rounded-full shadow-sm`}>
          {trend.positive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
          {trend.value}%
        </div>
      )}
    </div>
    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">{title}</p>
    <p className="text-2xl font-black text-slate-900">{value}</p>
    {sub && <p className="text-[10px] text-slate-400 mt-1">{sub}</p>}
  </div>
);

export const SuperAdminHome: React.FC = () => {
  const { user } = useUser();
  const [data, setData] = useState<DashData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // Filtros simplificados: solo "todo" o "personalizado"
  const [isAllTime, setIsAllTime] = useState(false);
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [filterError, setFilterError] = useState('');
  const [showCustom, setShowCustom] = useState(false);

  // Fecha actual fijada al montar para evitar renders innecesarios
  const [now] = useState(() => new Date());

  const greeting = now.getHours() < 12 ? 'Buenos días' : now.getHours() < 19 ? 'Buenas tardes' : 'Buenas noches';
  const todayDateStr = now.toLocaleDateString('es-MX', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  const fetchData = useCallback(async (all?: boolean, from?: string, to?: string) => {
    if (!user?.id) return;
    try {
      const params: Record<string, string> = { userId: user.id };
      if (all) params.all = 'true';
      else if (from && to) { params.from = from; params.to = to; }
      const res = await api.get('/superAdm/superadmin/stats', { params });
      if (res.data.success) {
        setData(res.data);
        if (res.data.meta.dateFrom && res.data.meta.dateTo) {
          setCustomFrom(res.data.meta.dateFrom);
          setCustomTo(res.data.meta.dateTo);
        }
      }
    } catch (err) {
      console.error(err);
      setError('No se pudo cargar el panel.');
    }
  }, [user?.id]);

  useEffect(() => {
    setLoading(true);
    fetchData(false).finally(() => setLoading(false));
  }, [fetchData]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchData(isAllTime, customFrom, customTo);
    setRefreshing(false);
  };

  const applyFilter = () => {
    if (!isAllTime) {
      if (!customFrom || !customTo) {
        setFilterError('Selecciona ambas fechas');
        return;
      }
      if (customFrom > customTo) {
        setFilterError('"Desde" no puede ser mayor que "Hasta"');
        return;
      }
      const earliest = data?.meta.earliestDate;
      if (earliest && customFrom < earliest) {
        setFilterError(`Rango mínimo: ${earliest}`);
        return;
      }
      if (customTo > (data?.meta.currentMonth || '')) {
        setFilterError('No puedes seleccionar un mes futuro');
        return;
      }
      setFilterError('');
    }
    setLoading(true);
    fetchData(isAllTime, customFrom, customTo).finally(() => setLoading(false));
  };

  const toggleAllTime = () => {
    setIsAllTime(!isAllTime);
    setFilterError('');
  };

  if (loading) return (
    <div className="min-h-[400px] flex flex-col items-center justify-center gap-3">
      <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
      <p className="text-slate-400 text-xs font-bold uppercase tracking-widest animate-pulse">Cargando panel...</p>
    </div>
  );

  if (error) return (
    <div className="min-h-[300px] flex flex-col items-center justify-center gap-3">
      <AlertCircle className="text-rose-400" size={36} />
      <p className="text-slate-500 text-sm">{error}</p>
    </div>
  );

  const { stats, sentiments, weeklyPerformance, companyConsumption, recentActivity, meta } = data!;
  const maxCalls = Math.max(...weeklyPerformance.map(d => d.total), 1);

  const empresasEnRiesgo = companyConsumption.filter(c => c.percentage >= 70).sort((a, b) => b.percentage - a.percentage);
  const empresasSanas    = companyConsumption.filter(c => c.percentage < 70);
  const totalEmpresas    = companyConsumption.length;

  // Datos para gráfico de sentimientos (circular)
  const sentimentTotal = sentiments.feliz + sentiments.neutro + sentiments.enojado;
  const felizDeg = sentimentTotal ? (sentiments.feliz / sentimentTotal) * 360 : 0;
  const neutroDeg = sentimentTotal ? (sentiments.neutro / sentimentTotal) * 360 : 0;
  const enojadoDeg = sentimentTotal ? (sentiments.enojado / sentimentTotal) * 360 : 0;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">

      {/* Header con fecha y saludo */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            {greeting}, <span className="text-blue-600">Super Admin</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
            <Clock size={12} /> {todayDateStr}
          </p>
        </div>
        <button onClick={handleRefresh}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 shadow-sm transition-all">
          <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} /> Actualizar
        </button>
      </div>

      {/* Filtro simplificado */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100 flex flex-wrap items-center gap-2">
          <Calendar size={13} className="text-slate-400" />
          <span className="text-xs font-black text-slate-500 uppercase tracking-wider">Período de análisis</span>
          {meta.isAllTime && (
            <span className="ml-auto text-[10px] font-bold text-blue-600 bg-blue-50 border border-blue-100 px-2.5 py-0.5 rounded-full">
              Todo el historial
            </span>
          )}
          {!meta.isAllTime && meta.dateFrom && (
            <span className="ml-auto text-[10px] font-bold text-slate-500 bg-slate-50 border border-slate-100 px-2.5 py-0.5 rounded-full">
              {meta.dateFrom} → {meta.dateTo}
            </span>
          )}
        </div>
        <div className="px-5 py-4 flex flex-wrap items-end gap-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <div className="relative w-8 h-5">
              <input
                type="checkbox"
                checked={isAllTime}
                onChange={toggleAllTime}
                className="sr-only peer"
              />
              <div className="w-8 h-5 bg-slate-200 peer-checked:bg-blue-500 rounded-full transition-colors" />
              <div className="absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow-sm transition-transform peer-checked:translate-x-3" />
            </div>
            <span className="text-xs font-bold text-slate-600">Todo el tiempo</span>
          </label>

          {!isAllTime && (
            <div className="flex flex-wrap items-end gap-3 animate-in slide-in-from-left-2">
              <div className="flex flex-col gap-1">
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Desde</label>
                <input
                  type="month"
                  value={customFrom}
                  min={meta.earliestDate || '2020-01'}
                  max={customTo || meta.currentMonth}
                  onChange={e => { setCustomFrom(e.target.value); setFilterError(''); }}
                  className={`text-xs border rounded-lg px-3 py-2 focus:outline-none focus:border-blue-400 bg-slate-50 transition-colors ${filterError ? 'border-rose-300' : 'border-slate-200'}`}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Hasta</label>
                <input
                  type="month"
                  value={customTo}
                  min={customFrom || meta.earliestDate || '2020-01'}
                  max={meta.currentMonth}
                  onChange={e => { setCustomTo(e.target.value); setFilterError(''); }}
                  className={`text-xs border rounded-lg px-3 py-2 focus:outline-none focus:border-blue-400 bg-slate-50 transition-colors ${filterError ? 'border-rose-300' : 'border-slate-200'}`}
                />
              </div>
              <button
                onClick={applyFilter}
                className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-black hover:bg-blue-700 transition-colors shadow-sm"
              >
                Aplicar
              </button>
              {filterError && (
                <p className="text-[10px] font-bold text-rose-500 flex items-center gap-1">
                  <AlertCircle size={10} /> {filterError}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* KPI Cards mejorados */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Usuarios totales"
          value={stats.totalUsers.toLocaleString()}
          sub="registrados"
          icon={<Users size={18} />}
          color="border-slate-200 hover:border-blue-200"
          trend={{ value: 12, positive: true }}
        />
        <KpiCard
          title="Agentes activos"
          value={stats.activeAgents.toLocaleString()}
          sub={`de ${stats.totalAgentes} agentes`}
          icon={<Bot size={18} />}
          color="border-slate-200 hover:border-emerald-200"
          trend={{ value: 8, positive: true }}
        />
        <KpiCard
          title="Llamadas totales"
          value={stats.totalCalls.toLocaleString()}
          sub={`${stats.tasaExito}% éxito`}
          icon={<Phone size={18} />}
          color="border-slate-200 hover:border-violet-200"
          trend={{ value: stats.tasaExito, positive: stats.tasaExito >= 50 }}
        />
        <KpiCard
          title="Ingresos estimados"
          value={fmtMoney(stats.monthlyRevenue)}
          sub="planes activos"
          icon={<DollarSign size={18} />}
          color="border-slate-200 hover:border-amber-200"
          trend={{ value: 5, positive: true }}
        />
      </div>

      {/* Sección de gráficas: tendencias + sentimientos */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Tendencia semanal */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex justify-between items-center mb-5">
            <h3 className="text-sm font-black text-slate-800 flex items-center gap-2">
              <BarChart3 size={14} className="text-blue-500" /> Rendimiento últimos 7 días
            </h3>
            <div className="flex items-center gap-3 text-[10px] font-bold">
              <span className="flex items-center gap-1"><span className="w-2 h-2 bg-blue-500 rounded-full" /> Totales</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 bg-emerald-400 rounded-full" /> Exitosas</span>
            </div>
          </div>
          <div className="h-44 flex items-end gap-1.5">
            {weeklyPerformance.map((day, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1 group">
                <div className="w-full flex flex-col items-center gap-0.5 relative">
                  <div className="bg-blue-100 rounded-t-lg w-full transition-all"
                    style={{ height: `${Math.max(8, (day.total / maxCalls) * 140)}px` }}>
                    <div className="bg-blue-500 rounded-t-lg w-full transition-all"
                      style={{ height: `${Math.max(0, (day.completadas / maxCalls) * 140)}px` }} />
                  </div>
                  {day.total > 0 && (
                    <div className="opacity-0 group-hover:opacity-100 absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-[9px] font-bold px-2 py-1 rounded whitespace-nowrap z-10">
                      {day.total} llamadas · {day.completadas} completadas
                    </div>
                  )}
                </div>
                <span className="text-[9px] font-bold text-slate-400 capitalize">{day.label}</span>
              </div>
            ))}
          </div>
          {weeklyPerformance.every(d => d.total === 0) && (
            <p className="text-center text-xs text-slate-400 mt-2">Sin llamadas en los últimos 7 días</p>
          )}
        </div>

        {/* Gráfico de sentimientos con dona */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h3 className="text-sm font-black text-slate-800 mb-4 flex items-center gap-2">
            <PieChart size={14} className="text-rose-400" /> Sentimiento global
          </h3>
          {sentimentTotal === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">Sin datos en este período</p>
          ) : (
            <div className="flex flex-col items-center">
              {/* Dona SVG */}
              <div className="relative w-36 h-36 mb-4">
                <svg viewBox="0 0 100 100" className="transform -rotate-90 w-full h-full">
                  <circle cx="50" cy="50" r="40" fill="white" stroke="#e2e8f0" strokeWidth="12" />
                  <circle
                    cx="50" cy="50" r="40" fill="none"
                    stroke="#10b981" strokeWidth="12"
                    strokeDasharray={`${(felizDeg / 360) * (2 * Math.PI * 40)} ${2 * Math.PI * 40}`}
                    strokeLinecap="round"
                  />
                  <circle
                    cx="50" cy="50" r="40" fill="none"
                    stroke="#f97316" strokeWidth="12"
                    strokeDasharray={`${(neutroDeg / 360) * (2 * Math.PI * 40)} ${2 * Math.PI * 40}`}
                    strokeDashoffset={`-${(felizDeg / 360) * (2 * Math.PI * 40)}`}
                    strokeLinecap="round"
                  />
                  <circle
                    cx="50" cy="50" r="40" fill="none"
                    stroke="#ef4444" strokeWidth="12"
                    strokeDasharray={`${(enojadoDeg / 360) * (2 * Math.PI * 40)} ${2 * Math.PI * 40}`}
                    strokeDashoffset={`-${((felizDeg + neutroDeg) / 360) * (2 * Math.PI * 40)}`}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-xl font-black text-slate-800">{sentimentTotal}</span>
                </div>
              </div>
              <div className="flex flex-wrap justify-center gap-3 text-xs font-bold">
                <div className="flex items-center gap-1.5"><span className="w-3 h-3 bg-emerald-500 rounded-full" /> Feliz {sentiments.feliz}%</div>
                <div className="flex items-center gap-1.5"><span className="w-3 h-3 bg-amber-500 rounded-full" /> Neutro {sentiments.neutro}%</div>
                <div className="flex items-center gap-1.5"><span className="w-3 h-3 bg-rose-500 rounded-full" /> Molesto {sentiments.enojado}%</div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Consumo por empresa (barras horizontales) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex justify-between items-center mb-5 flex-wrap gap-2">
          <h3 className="text-sm font-black text-slate-800 flex items-center gap-2">
            <Building2 size={14} className="text-blue-500" /> Consumo por empresa
          </h3>
          <span className="text-[10px] text-slate-400 font-bold bg-slate-50 px-2.5 py-1 rounded-full border border-slate-100">
            Minutos de voz
          </span>
        </div>
        {companyConsumption.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-8">No hay empresas con plan activo</p>
        ) : (
          <div className="space-y-4">
            {companyConsumption.map(c => (
              <div key={c.id}>
                <div className="flex justify-between items-center mb-1.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-bold text-sm text-slate-800 truncate">{c.name}</span>
                    <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full shrink-0 ${
                      c.status === 'active' ? 'bg-emerald-100 text-emerald-700'
                      : c.status === 'limit_reached' ? 'bg-rose-100 text-rose-600'
                      : 'bg-slate-100 text-slate-500'
                    }`}>{c.planName}</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-500 shrink-0 ml-2">
                    {c.used}/{c.total} min
                    <span className={`ml-1 font-black ${c.percentage >= 90 ? 'text-rose-500' : c.percentage >= 70 ? 'text-amber-500' : 'text-emerald-600'}`}>
                      ({c.percentage}%)
                    </span>
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                  <div
                    className={`${getProgressColor(c.percentage)} h-2 rounded-full transition-all duration-700`}
                    style={{ width: `${c.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Actividad reciente y alertas en columnas */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Actividad reciente */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-sm font-black text-slate-800 flex items-center gap-2">
              <Activity size={14} className="text-violet-500" /> Actividad reciente
            </h3>
            <span className="text-[10px] text-slate-400">últimas acciones</span>
          </div>
          {recentActivity.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">Sin actividad reciente</p>
          ) : (
            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {recentActivity.map((a) => (
                <div key={a.id} className="flex items-start gap-2.5 pb-3 border-b border-slate-50 last:border-0 last:pb-0">
                  <div className={cn('p-2 rounded-xl shrink-0',
                    a.type === 'agent'   ? 'bg-blue-100 text-blue-600' :
                    a.type === 'company' ? 'bg-violet-100 text-violet-600' :
                    a.type === 'call'    ? 'bg-emerald-100 text-emerald-600' :
                    'bg-slate-100 text-slate-500'
                  )}>
                    {a.type === 'agent'   && <Bot size={12} />}
                    {a.type === 'company' && <Building2 size={12} />}
                    {a.type === 'call'    && <Phone size={12} />}
                    {a.type === 'report'  && <FileText size={12} />}
                    {a.type === 'log'     && <ListChecks size={12} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-slate-700 leading-snug">
                      <span className="font-bold">{a.user}</span> {a.action}
                    </p>
                    <p className="text-[9px] text-slate-400 mt-0.5">{relativeTime(a.time)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Alertas de límite */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-black text-slate-800 flex items-center gap-2">
              <AlertTriangle size={14} className="text-amber-500" /> Alertas de límite
            </h3>
            <span className="text-[10px] font-bold text-slate-400 bg-slate-50 px-2 py-0.5 rounded-full border border-slate-100">
              {empresasEnRiesgo.length} empresa{empresasEnRiesgo.length !== 1 ? 's' : ''}
            </span>
          </div>
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {empresasEnRiesgo.length === 0 ? (
              <div className="flex flex-col items-center py-6 text-center">
                <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center mb-2">
                  <ShieldCheck size={18} className="text-emerald-500" />
                </div>
                <p className="text-xs font-bold text-slate-500">Todo en orden</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Ninguna empresa cerca del límite</p>
              </div>
            ) : empresasEnRiesgo.map(c => (
              <div key={c.id} className={`flex items-center gap-3 p-3 rounded-xl border ${
                c.percentage >= 90 ? 'bg-rose-50 border-rose-100' : 'bg-amber-50 border-amber-100'
              }`}>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  c.percentage >= 90 ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-600'
                }`}>
                  {c.percentage >= 90 ? <Zap size={14} /> : <AlertTriangle size={14} />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-slate-800 truncate">{c.name}</p>
                  <p className={`text-[10px] font-semibold ${c.percentage >= 90 ? 'text-rose-600' : 'text-amber-600'}`}>
                    {c.percentage}% consumido · {c.used}/{c.total} min
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Stats secundarias mejoradas */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Completadas',   val: stats.completadas,    icon: <CheckCircle2 size={15} />, color: 'bg-emerald-50 text-emerald-600' },
          { label: 'Fallidas',      val: stats.fallidas,       icon: <XCircle size={15} />,      color: 'bg-rose-50 text-rose-500' },
          { label: 'Tasa de éxito', val: `${stats.tasaExito}%`, icon: <TrendingUp size={15} />,  color: 'bg-blue-50 text-blue-600' },
          { label: 'Total agentes', val: stats.totalAgentes,   icon: <Bot size={15} />,          color: 'bg-violet-50 text-violet-600' },
        ].map(({ label, val, icon, color }) => (
          <div key={label} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center gap-3">
            <div className={`p-2 rounded-xl ${color}`}>{icon}</div>
            <div>
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">{label}</p>
              <p className="text-lg font-black text-slate-900">{typeof val === 'number' ? val.toLocaleString() : val}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Sección inferior con salud y resumen */}
      <div className="grid lg:grid-cols-3 gap-6">

        {/* Salud de la plataforma */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h3 className="text-sm font-black text-slate-800 mb-4 flex items-center gap-2">
            <BarChart3 size={14} className="text-blue-500" /> Salud de la plataforma
          </h3>
          <div className="space-y-4">
            {[
              {
                label: 'Tasa de éxito global',
                value: `${stats.tasaExito}%`,
                pct: stats.tasaExito,
                good: stats.tasaExito >= 60,
                icon: <TrendingUp size={13} />,
              },
              {
                label: 'Agentes activos',
                value: `${stats.activeAgents}/${stats.totalAgentes}`,
                pct: stats.totalAgentes > 0 ? Math.round((stats.activeAgents / stats.totalAgentes) * 100) : 0,
                good: stats.activeAgents > 0,
                icon: <Bot size={13} />,
              },
              {
                label: 'Empresas estables',
                value: `${empresasSanas.length}/${totalEmpresas}`,
                pct: totalEmpresas > 0 ? Math.round((empresasSanas.length / totalEmpresas) * 100) : 100,
                good: empresasEnRiesgo.length === 0,
                icon: <Building2 size={13} />,
              },
              {
                label: 'Sentimiento positivo',
                value: `${sentiments.feliz}%`,
                pct: sentiments.feliz,
                good: sentiments.feliz >= 50,
                icon: <Smile size={13} />,
              },
            ].map(({ label, value, pct, good, icon }) => (
              <div key={label}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className={`text-xs font-semibold flex items-center gap-1.5 ${good ? 'text-slate-600' : 'text-rose-500'}`}>
                    {icon} {label}
                  </span>
                  <span className={`text-xs font-black ${good ? 'text-slate-800' : 'text-rose-600'}`}>{value}</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-1.5">
                  <div
                    className={`h-1.5 rounded-full transition-all duration-700 ${
                      pct >= 70 ? 'bg-emerald-500' : pct >= 40 ? 'bg-amber-400' : 'bg-rose-500'
                    }`}
                    style={{ width: `${Math.min(pct, 100)}%` }}
                  />
                </div>
              </div>
            ))}

            <div className="pt-3 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Revenue mensual</span>
                <span className="text-sm font-black text-slate-800">{fmtMoney(stats.monthlyRevenue)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Resumen ejecutivo */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h3 className="text-sm font-black text-slate-800 mb-4 flex items-center gap-2">
            <FileText size={14} className="text-violet-500" /> Resumen ejecutivo
          </h3>
          <div className="space-y-3">
            {[
              { label: 'Llamadas completadas', val: stats.completadas.toLocaleString(), icon: <CheckCircle2 size={13} className="text-emerald-500" /> },
              { label: 'Llamadas fallidas',    val: stats.fallidas.toLocaleString(),    icon: <XCircle size={13} className="text-rose-500" /> },
              { label: 'Total usuarios',       val: stats.totalUsers.toLocaleString(),  icon: <Users size={13} className="text-blue-500" /> },
              { label: 'Agentes desplegados',  val: stats.totalAgentes.toLocaleString(), icon: <Bot size={13} className="text-violet-500" /> },
              { label: 'Empresas con plan',    val: totalEmpresas.toLocaleString(),     icon: <Building2 size={13} className="text-amber-500" /> },
            ].map(({ label, val, icon }) => (
              <div key={label} className="flex items-center justify-between py-1.5 border-b border-slate-50 last:border-0">
                <span className="text-xs text-slate-500 flex items-center gap-2">{icon}{label}</span>
                <span className="text-xs font-black text-slate-800">{val}</span>
              </div>
            ))}
          </div>
          <div className="pt-2 mt-2">
            <div className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold ${
              stats.tasaExito >= 70
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                : stats.tasaExito >= 40
                ? 'bg-amber-50 text-amber-700 border border-amber-100'
                : 'bg-rose-50 text-rose-700 border border-rose-100'
            }`}>
              {stats.tasaExito >= 70 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
              {stats.tasaExito >= 70
                ? 'Plataforma en buen estado'
                : stats.tasaExito >= 40
                ? 'Rendimiento moderado'
                : 'Rendimiento por debajo del objetivo'}
            </div>
          </div>
        </div>

        {/* Estadísticas rápidas (nuevo) */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h3 className="text-sm font-black text-slate-800 mb-4 flex items-center gap-2">
            <Zap size={14} className="text-amber-500" /> Datos clave
          </h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-xs text-slate-500 flex items-center gap-2"><Phone size={12} /> Llamadas por agente</span>
              <span className="text-sm font-black text-slate-800">
                {stats.totalAgentes > 0 ? (stats.totalCalls / stats.totalAgentes).toFixed(1) : '0'}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-slate-500 flex items-center gap-2"><TrendingUp size={12} /> Conversión</span>
              <span className="text-sm font-black text-slate-800">{stats.tasaExito}%</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-slate-500 flex items-center gap-2"><DollarSign size={12} /> Ingreso por empresa</span>
              <span className="text-sm font-black text-slate-800">
                {totalEmpresas > 0 ? fmtMoney(stats.monthlyRevenue / totalEmpresas) : fmtMoney(0)}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-slate-500 flex items-center gap-2"><Clock size={12} /> Llamadas hoy</span>
              <span className="text-sm font-black text-slate-800">{stats.totalCalls}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SuperAdminHome;