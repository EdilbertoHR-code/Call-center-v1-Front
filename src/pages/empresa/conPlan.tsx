import React, { useState, useEffect, useCallback } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, BarChart, Bar, Cell, PieChart, Pie
} from 'recharts';
import {
  Phone, ArrowUpRight, ArrowDownRight,
  Activity, PhoneOutgoing, Timer, TrendingUp,
  RefreshCw, Smile, Frown, Meh, Bot, DollarSign,
  BarChart3, Star, CalendarDays, ChevronDown,History
} from 'lucide-react';
import { api } from '../../config/api';
import { useUser } from '@clerk/clerk-react';

interface AgentSummary {
  id: string;
  name: string;
  status: string;
  phone?: string;
  calls: number;
  completadas: number;
  fallidas: number;
  totalContacts: number;
  totalMinutes: number;
  totalSpent: number;
  citas?: number;
  sentimientos: { feliz: number; neutro: number; enojado: number };
}

interface Totales {
  calls: number;
  completadas: number;
  fallidas: number;
  totalContacts: number;
  totalMinutes: number;
  totalSpent: number;
  feliz: number;
  neutro: number;
  enojado: number;
}

interface HourlyPoint {
  time: string;
  calls: number;
  completadas: number;
}

interface RecentLog {
  id: string;
  clientName: string;
  phone: string;
  duration: number;
  status: string;
  sentiment: string;
  date: string;
  time: string;
  citaSolicitada: boolean;
}

interface BillingCycle {
  id: string;
  label: string;
  cycleStart: string;
  cycleEnd: string;
  planName: string;
  agentSnapshots?: Array<{
    agentId: string;
    name: string;
    completadas: number;
    fallidas: number;
    totalSeconds: number;
    totalSpent: number;
    feliz: number;
    neutro: number;
    enojado: number;
  }>;
  totalCalls?: number;
  completadas?: number;
  fallidas?: number;
  minutesUsed?: number;
  feliz?: number;
  neutro?: number;
  enojado?: number;
}

const fmtDur = (s: number) =>
  s > 0 ? `${Math.floor(s / 60)}m ${String(Math.round(s % 60)).padStart(2, '0')}s` : '—';

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('es-MX', {
    style: 'currency', currency: 'MXN',
    minimumFractionDigits: 1, maximumFractionDigits: 1
  }).format(value);

const StatusBadge = ({ status }: { status: string }) => {
  const map: Record<string, { cls: string; label: string }> = {
    activo: { cls: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20', label: 'Activo' },
    pausado: { cls: 'bg-slate-100 text-slate-600 ring-1 ring-slate-400/20', label: 'Pausado' },
    'Llamada Completada': { cls: 'bg-blue-50 text-blue-700 ring-1 ring-blue-600/20', label: 'Completada' },
    'En llamada': { cls: 'bg-amber-50 text-amber-700 ring-1 ring-amber-500/30 animate-pulse', label: 'En curso' },
    'Cita Solicitada ✅': { cls: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20', label: 'Cita ✅' },
    'No contestó': { cls: 'bg-rose-50 text-rose-700 ring-1 ring-rose-600/20', label: 'No contestó' },
    'Buzón de voz': { cls: 'bg-purple-50 text-purple-700 ring-1 ring-purple-600/20', label: 'Buzón' },
  };
  const found = map[status];
  if (found) return <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${found.cls}`}>{found.label}</span>;
  return <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 ring-1 ring-slate-400/20">{status}</span>;
};

const SentimentIcon = ({ s }: { s: string }) => {
  if (s === 'Feliz') return <Smile size={14} className="text-emerald-500" />;
  if (s === 'Enojado') return <Frown size={14} className="text-rose-500" />;
  return <Meh size={14} className="text-slate-400" />;
};

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white/90 backdrop-blur-sm px-4 py-3 rounded-xl shadow-lg border border-slate-200 text-xs font-medium">
        <p className="text-slate-600 mb-1 font-semibold">{label}</p>
        {payload.map((entry: any, index: number) => (
          <p key={index} style={{ color: entry.color }} className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
            {entry.name}: {entry.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

const DashboardSkeleton = () => (
  <div className="min-h-screen bg-slate-50 p-6 md:p-8 animate-pulse">
    <div className="flex justify-between items-center pb-6">
      <div className="h-8 w-48 bg-slate-200 rounded-lg" />
      <div className="h-10 w-28 bg-slate-200 rounded-xl" />
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
      {[...Array(4)].map((_, i) => <div key={i} className="h-32 bg-slate-200 rounded-2xl" />)}
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {[...Array(4)].map((_, i) => <div key={i} className="h-72 bg-slate-200 rounded-2xl" />)}
    </div>
  </div>
);

type PeriodOption = 'current' | 'last' | string;

interface PeriodSelectorProps {
  value: PeriodOption;
  onChange: (p: PeriodOption, from?: string, to?: string) => void;
  cycles: BillingCycle[];
  accountCreatedAt?: string;
}

const PeriodSelector: React.FC<PeriodSelectorProps> = ({ value, onChange, cycles, accountCreatedAt }) => {
  const [open, setOpen] = useState(false);

  const accountAgeDays = accountCreatedAt
    ? Math.floor((Date.now() - new Date(accountCreatedAt).getTime()) / (1000 * 60 * 60 * 24))
    : 0;
  const showLastMonth = accountAgeDays >= 30 || cycles.length > 0;
  const hasHistory = showLastMonth || cycles.length > 0;

  const currentLabel = () => {
    if (value === 'current') return 'Mes actual';
    const found = cycles.find(c => c.id === value);
    return found ? found.label : 'Personalizado';
  };

  if (!hasHistory) return null;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium shadow-sm hover:shadow-md transition-all"
      >
        <CalendarDays size={14} className="text-slate-400" />
        <span>{currentLabel()}</span>
        <ChevronDown size={14} className={`text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-52 bg-white rounded-xl border border-slate-100 shadow-xl z-50 p-1.5">
          <button
            onClick={() => { onChange('current'); setOpen(false); }}
            className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${value === 'current' ? 'bg-blue-50 text-blue-700 font-semibold' : 'text-slate-700 hover:bg-slate-50'}`}
          >
            Mes actual
          </button>

        
          {cycles.length > 0 && (
            <>
              <div className="px-3 py-1.5 text-[9px] font-black uppercase tracking-widest text-slate-400 bg-slate-50 rounded-lg my-1">
                Ciclos anteriores
              </div>
              {cycles.map(c => (
                <button
                  key={c.id}
                  onClick={() => { onChange(c.id, c.cycleStart, c.cycleEnd); setOpen(false); }}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${value === c.id ? 'bg-blue-50 text-blue-700 font-semibold' : 'text-slate-700 hover:bg-slate-50'}`}
                >
                  <span>{c.label}</span>
                  <span className="text-[10px] text-slate-400 ml-2">{c.planName}</span>
                </button>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default function CleanDashboard() {
  const { user } = useUser();

  const [agentes, setAgentes] = useState<AgentSummary[]>([]);
  const [totales, setTotales] = useState<Totales | null>(null);
  const [hourly, setHourly] = useState<HourlyPoint[]>([]);
  const [recentLogs, setRecentLogs] = useState<RecentLog[]>([]);
  const [cycles, setCycles] = useState<BillingCycle[]>([]);
  const [loading, setLoading] = useState(true);
  const [chartsReady, setChartsReady] = useState(false);

  const accountCreatedAt = user?.createdAt ? new Date(user.createdAt).toISOString() : undefined;
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodOption>('current');
  const [periodDates, setPeriodDates] = useState<{ from?: string; to?: string }>({});

  useEffect(() => {
    const frame = requestAnimationFrame(() => setChartsReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const loadCycles = useCallback( async () => {
    if (!user?.id) return;
    try {
      const res = await api.get(`/billing/cycles?userId=${user.id}`);
      if (res.data.success) setCycles(res.data.data || []);
    } catch { }
  }, [user?.id]);

  const loadDashboard = useCallback(async (period: PeriodOption, from?: string, to?: string) => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const isCycleSnapshot = period !== 'current' && period !== 'last' && cycles.length > 0;

      if (isCycleSnapshot) {
        const cycle = cycles.find(c => c.id === period);
        if (cycle && cycle.agentSnapshots) {
          const agentesFromCycle: AgentSummary[] = cycle.agentSnapshots.map(s => ({
            id: s.agentId,
            name: s.name,
            status: 'pausado',
            calls: (s.completadas || 0) + (s.fallidas || 0),
            completadas: s.completadas || 0,
            fallidas: s.fallidas || 0,
            totalContacts: 0,
            totalMinutes: parseFloat(((s.totalSeconds || 0) / 60).toFixed(1)),
            totalSpent: s.totalSpent || 0,
            sentimientos: { feliz: s.feliz || 0, neutro: s.neutro || 0, enojado: s.enojado || 0 },
          }));

          const totalesFromCycle: Totales = {
            calls: cycle.totalCalls || 0,
            completadas: cycle.completadas || 0,
            fallidas: cycle.fallidas || 0,
            totalContacts: 0,
            totalMinutes: cycle.minutesUsed || 0,
            totalSpent: 0,
            feliz: cycle.feliz || 0,
            neutro: cycle.neutro || 0,
            enojado: cycle.enojado || 0,
          };

          setAgentes(agentesFromCycle);
          setTotales(totalesFromCycle);
          setHourly([]);
          setRecentLogs([]);
          setLoading(false);
          return;
        }
      }

      let params = `userId=${user.id}&period=${period}`;
      if (period === 'custom' && from && to) params += `&from=${from}&to=${to}`;

      const dash = await api.get(`/agentes/company/dashboard?${params}`);

      if (dash.data.success) {
        const ags: AgentSummary[] = dash.data.agentes || [];

        const tot: Totales = {
          ...dash.data.totales,
          totalSpent: ags.reduce((a, g) => a + (g.totalSpent || 0), 0),
        };
       

        setAgentes(ags);  
        setTotales(tot);

        if (period === 'current') {
          try {
            const hr = await api.get(`/agentes/company/hourly?userId=${user.id}`);
            if (hr.data.success) setHourly(hr.data.data || []);
          } catch { setHourly([]); }

          const withCalls = ags.find(a => a.calls > 0);
          if (withCalls) {
            const logs = await api.get(`/agentes/${withCalls.id}/call-logs`, {
              params: { userId: user.id, page: 1, limit: 20 }
            });
            if (logs.data.success) setRecentLogs(logs.data.data || []);
          }
        } else {
          setHourly([]);
          setRecentLogs([]);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [user?.id, cycles]);

  useEffect(() => {
    loadCycles();
  }, [loadCycles]);

  useEffect(() => {
    loadDashboard(selectedPeriod, periodDates.from, periodDates.to);
  }, [selectedPeriod, periodDates, loadDashboard]);

  const handlePeriodChange = (period: PeriodOption, from?: string, to?: string) => {
    setSelectedPeriod(period);
    setPeriodDates({ from, to });
  };

  const tasaExito = totales && totales.calls > 0
    ? ((totales.completadas / totales.calls) * 100).toFixed(1) : '0.0';

  const totalSentimiento = (totales?.feliz ?? 0) + (totales?.neutro ?? 0) + (totales?.enojado ?? 0) || 1;
  const pctFeliz = Math.round(((totales?.feliz ?? 0) / totalSentimiento) * 100);
  const pctNeutro = Math.round(((totales?.neutro ?? 0) / totalSentimiento) * 100);
  const pctEnojado = Math.round(((totales?.enojado ?? 0) / totalSentimiento) * 100);

  const sentimentData = [
    { name: 'Positivo', value: pctFeliz, count: totales?.feliz ?? 0, color: '#10b981' },
    { name: 'Neutral', value: pctNeutro, count: totales?.neutro ?? 0, color: '#94a3b8' },
    { name: 'Negativo', value: pctEnojado, count: totales?.enojado ?? 0, color: '#f43f5e' },
  ];

  const statusCounts = recentLogs.reduce((acc, log) => {
    acc[log.status] = (acc[log.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const callStatusData = [
    { name: 'Completadas', value: totales?.completadas ?? 0, color: '#3b82f6' },
    { name: 'Fallidas', value: totales?.fallidas ?? 0, color: '#f43f5e' },
    { name: 'Buzón', value: statusCounts['Buzón de voz'] || 0, color: '#a855f7' },
    { name: 'No contestó', value: statusCounts['No contestó'] || 0, color: '#f97316' },
  ].filter(item => item.value > 0);

  const agentPerformance = agentes
    .map(agent => ({
      name: agent.name.length > 10 ? agent.name.substring(0, 8) + '…' : agent.name,
      llamadas: agent.calls,
      completadas: agent.completadas,
      efectividad: agent.calls > 0 ? Math.round((agent.completadas / agent.calls) * 100) : 0,
    }))
    .filter(a => a.llamadas > 0)
    .sort((a, b) => b.llamadas - a.llamadas)
    .slice(0, 5);

  const agentSentiment = agentes
    .map(agent => ({
      name: agent.name.length > 10 ? agent.name.substring(0, 8) + '…' : agent.name,
      feliz: agent.sentimientos?.feliz || 0,
      neutro: agent.sentimientos?.neutro || 0,
      enojado: agent.sentimientos?.enojado || 0,
    }))
    .filter(a => a.feliz + a.neutro + a.enojado > 0)
    .slice(0, 5);

  const duracionPromedio = totales && totales.completadas > 0
    ? (totales.totalMinutes / totales.completadas).toFixed(1) : '0';
  const ahorroEstimado = (totales?.totalMinutes ?? 0) * 4;
  const agentesActivos = agentes.filter(a => a.status === 'activo').length;

  const trafficStats = [
    { label: 'Llamadas Totales', value: (totales?.calls ?? 0).toLocaleString(), icon: Phone, trend: `${tasaExito}% éxito`, trendUp: true },
    { label: 'Minutos Consumidos', value: (totales?.totalMinutes ?? 0).toFixed(1), icon: Timer, trend: `${duracionPromedio} min/llamada`, trendUp: false },
    { label: 'Completadas', value: (totales?.completadas ?? 0).toLocaleString(), icon: PhoneOutgoing, trend: `${tasaExito}% tasa`, trendUp: true },
    { label: 'Ahorro Estimado', value: formatCurrency(ahorroEstimado), icon: DollarSign, trend: 'vs Call Center', trendUp: true },
  ];

  const isHistorical = selectedPeriod !== 'current';

  const cycleLabel = cycles.find(c => c.id === selectedPeriod)?.label;
  const historicalLabel = selectedPeriod === 'last'
    ? 'del mes pasado'
    : cycleLabel
      ? `de ${cycleLabel}`
      : '';

  if (loading) return <DashboardSkeleton />;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 p-4 md:p-8 font-sans text-slate-800">

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-slate-900 to-slate-600 bg-clip-text text-transparent">
            Panel de Control
          </h1>
          <div className="text-slate-500 text-sm mt-1 flex items-center gap-2">
            {/* ✨ TEXTO ACTUALIZADO Y TOOLTIP DE INFORMACIÓN ✨ */}
            <span className="flex items-center gap-1.5">
              Rendimiento de agentes <b>activos</b>
              <span className="group relative cursor-help flex items-center justify-center w-4 h-4 bg-slate-200 rounded-full text-[10px] font-bold text-slate-500 hover:bg-sky-100 hover:text-sky-600 transition-colors">
                <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-56 p-2.5 bg-slate-800 text-white text-[11px] rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all shadow-xl pointer-events-none text-center leading-relaxed z-50">
                  Las métricas principales (Llamadas, Tasa de Éxito, Ahorro) solo contabilizan la actividad de los agentes actuales que <b>no han sido eliminados</b>.
                  <div className="absolute left-1/2 -translate-x-1/2 top-full w-2 h-2 bg-slate-800 rotate-45 -mt-1"></div>
                </div>
              </span>
            </span>
            
            <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
            
            {isHistorical
              ? <span className="text-amber-600 font-medium flex items-center gap-1"><History size={14}/> Vista histórica</span>
              : <span className="text-emerald-600 font-medium flex items-center gap-1"><Activity size={14} /> {agentesActivos} agentes en operación</span>
            }
          </div>
        </div>


        <div className="flex items-center gap-3">
          <PeriodSelector
            value={selectedPeriod}
            onChange={handlePeriodChange}
            cycles={cycles}
            accountCreatedAt={accountCreatedAt}
          />
          {!isHistorical && (
            <button
              onClick={() => loadDashboard('current')}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              Actualizar
            </button>
          )}
        </div>
      </div>

      {isHistorical && (
        <div className="mb-6 px-4 py-3 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-800 flex items-center gap-2">
          <CalendarDays size={16} className="shrink-0" />
          <span>
            Estás viendo datos históricos {historicalLabel}.
            Los KPIs reflejan únicamente ese periodo.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        {trafficStats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div
              key={index}
              className="group bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
            >
              <div className="flex justify-between items-start mb-3">
                <div className="p-2.5 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 text-blue-600 group-hover:scale-110 transition-transform">
                  <Icon size={20} />
                </div>
                <span className={`flex items-center gap-1 text-[11px] font-bold px-2 py-1 rounded-full ${stat.trendUp ? 'text-emerald-600 bg-emerald-50' : 'text-slate-500 bg-slate-100'}`}>
                  {stat.trendUp ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                  {stat.trend}
                </span>
              </div>
              <h3 className="text-2xl font-bold text-slate-900 tracking-tight">{stat.value}</h3>
              <p className="text-slate-500 text-xs font-medium uppercase tracking-wide mt-1">{stat.label}</p>
            </div>
          );
        })}
      </div>

      {!isHistorical && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-all">
            <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
              <div>
                <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                  <Activity size={18} className="text-blue-500" />
                  Volumen de llamadas
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">Distribución por hora del día</p>
              </div>
            </div>
            <div className="h-64">
              {hourly.length > 0 && chartsReady ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={hourly} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorCalls" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15} />
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748b' }} dy={8} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Area type="monotone" dataKey="calls" stroke="#3b82f6" strokeWidth={2.5} fill="url(#colorCalls)" animationDuration={1500} />
                    <Area type="monotone" dataKey="completadas" stroke="#10b981" strokeWidth={2.5} strokeDasharray="4 4" fill="transparent" animationDuration={1500} />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-300">
                  <BarChart3 size={40} />
                </div>
              )}
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-all">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Smile size={16} className="text-amber-500" />
                Sentimiento
              </h3>
            </div>
            <div className="flex items-center justify-between">
              <div className="relative w-28 h-28">
                {chartsReady && (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={sentimentData} innerRadius={28} outerRadius={40} paddingAngle={4} dataKey="value" cornerRadius={4} stroke="none" animationBegin={200} animationDuration={1200}>
                        {sentimentData.map((entry, index) => <Cell key={index} fill={entry.color} />)}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                )}
                <div className="absolute inset-0 flex items-center justify-center flex-col pointer-events-none">
                  <span className="text-lg font-bold text-slate-800">
                    {(totales?.feliz ?? 0) + (totales?.neutro ?? 0) + (totales?.enojado ?? 0)}
                  </span>
                  <span className="text-[8px] text-slate-400">total</span>
                </div>
              </div>
              <div className="space-y-2 min-w-[100px]">
                {sentimentData.map((item, i) => (
                  <div key={i} className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="text-xs text-slate-600">{item.name}</span>
                    </div>
                    <span className="text-xs font-semibold text-slate-800">{item.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {isHistorical && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
            <h3 className="font-bold text-sm text-slate-900 mb-4 flex items-center gap-2">
              <Smile size={16} className="text-amber-500" />
              Sentimiento del periodo
            </h3>
            <div className="space-y-3">
              {sentimentData.map((item, i) => (
                <div key={i}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-600">{item.name}</span>
                    <span className="font-semibold">{item.count} ({item.value}%)</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-700" style={{ width: `${item.value}%`, backgroundColor: item.color }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
            <h3 className="font-bold text-sm text-slate-900 mb-4 flex items-center gap-2">
              <BarChart3 size={16} className="text-purple-500" />
              Resultados del periodo
            </h3>
            <div className="space-y-4">
              {[
                { name: 'Completadas', value: totales?.completadas ?? 0, color: '#3b82f6' },
                { name: 'Fallidas', value: totales?.fallidas ?? 0, color: '#f43f5e' },
              ].map(item => (
                <div key={item.name}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-600">{item.name}</span>
                    <span className="font-semibold">{item.value}</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${(item.value / Math.max(totales?.calls ?? 1, 1)) * 100}%`, backgroundColor: item.color }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
            <h3 className="font-bold text-sm text-slate-900 mb-4 flex items-center gap-2">
              <TrendingUp size={16} className="text-emerald-500" />
              Resumen del ciclo
            </h3>
            <div className="space-y-3">
              {[
                { label: 'Total llamadas', value: (totales?.calls ?? 0).toString() },
                { label: 'Minutos consumidos', value: `${(totales?.totalMinutes ?? 0).toFixed(1)} min` },
                { label: 'Tasa de éxito', value: `${tasaExito}%` },
              ].map(item => (
                <div key={item.label} className="flex justify-between text-sm">
                  <span className="text-slate-500">{item.label}</span>
                  <span className="font-semibold text-slate-800">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {agentPerformance.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
            <h3 className="font-bold text-sm text-slate-900 mb-4 flex items-center gap-2">
              <TrendingUp size={16} className="text-emerald-500" />
              Top agentes por llamadas
            </h3>
            <div className="h-64">
              {chartsReady && (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={agentPerformance} layout="vertical" margin={{ left: 20, right: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                    <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                    <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#64748b' }} width={60} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="llamadas" fill="#3b82f6" radius={[0, 4, 4, 0]} barSize={8} />
                    <Bar dataKey="completadas" fill="#10b981" radius={[0, 4, 4, 0]} barSize={8} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {agentSentiment.length > 0 && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
              <h3 className="font-bold text-sm text-slate-900 mb-4 flex items-center gap-2">
                <Star size={16} className="text-amber-500" />
                Sentimiento por agente
              </h3>
              <div className="h-64">
                {chartsReady && (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={agentSentiment} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar dataKey="feliz" stackId="a" fill="#10b981" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="neutro" stackId="a" fill="#94a3b8" />
                      <Bar dataKey="enojado" stackId="a" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-slate-50 to-white">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Bot size={16} className="text-blue-600" />
              Agentes {isHistorical && <span className="text-slate-400 font-normal">(historial)</span>}
            </h3>
          </div>
          <div className="p-2 max-h-96 overflow-y-auto">
            {agentes.length === 0 ? (
              <div className="flex flex-col items-center py-10 text-slate-400">
                <Bot size={32} />
                <p className="text-sm font-medium mt-2">No hay agentes</p>
              </div>
            ) : agentes.map((agent, idx) => {
              const efectividad = agent.calls > 0 ? Math.round((agent.completadas / agent.calls) * 100) : 0;
              return (
                <div key={agent.id} className="flex items-center justify-between p-3 hover:bg-slate-50 rounded-xl transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center text-xs font-bold shadow-sm">
                      {idx + 1}
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-semibold text-slate-800 truncate">{agent.name}</h4>
                      <p className="text-xs text-slate-400 truncate">
                        {agent.calls} llamadas · {agent.totalMinutes.toFixed(1)} min
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <div className="hidden md:block w-16">
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${efectividad > 70 ? 'bg-emerald-500' : efectividad > 40 ? 'bg-amber-500' : 'bg-rose-500'}`} style={{ width: `${efectividad}%` }} />
                      </div>
                      <p className="text-[9px] text-slate-400 text-right mt-0.5">{efectividad}%</p>
                    </div>
                    {!isHistorical && <StatusBadge status={agent.status} />}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-slate-50 to-white">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <PhoneOutgoing size={16} className="text-emerald-600" />
              {isHistorical ? 'Distribución de estados' : 'Actividad reciente'}
            </h3>
          </div>
          <div className="p-2 max-h-96 overflow-y-auto">
            {isHistorical ? (
              <div className="p-4 space-y-3">
                {callStatusData.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-8">Sin datos en este periodo</p>
                ) : callStatusData.map((item, i) => (
                  <div key={i}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-600">{item.name}</span>
                      <span className="font-semibold">{item.value}</span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${(item.value / Math.max(totales?.calls ?? 1, 1)) * 100}%`, backgroundColor: item.color }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              recentLogs.length === 0 ? (
                <div className="flex flex-col items-center py-10 text-slate-400">
                  <Phone size={32} />
                  <p className="text-sm font-medium mt-2">Sin llamadas recientes</p>
                </div>
              ) : recentLogs.slice(0, 6).map(log => (
                <div key={log.id} className="flex items-center justify-between p-3 hover:bg-slate-50 rounded-xl transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2 rounded-lg bg-slate-100 text-slate-500">
                      <PhoneOutgoing size={14} />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-semibold text-slate-800 truncate">{log.clientName}</h4>
                      <p className="text-xs text-slate-400 font-mono truncate">{log.phone} · {fmtDur(log.duration)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <SentimentIcon s={log.sentiment} />
                    <StatusBadge status={log.status} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {totales && (
        <div className="mt-8 pt-6 border-t border-slate-200 text-xs text-slate-400 flex flex-wrap gap-6 justify-center">
          <span>💡 Ahorro estimado: {formatCurrency(ahorroEstimado)}</span>
          <span>⏱️ Minutos: {totales.totalMinutes.toFixed(1)} min</span>
          <span>📞 Contactos: {totales.totalContacts}</span>
          <span>😊 Positivo: {totales.feliz}</span>
        </div>
      )}
    </div>
  );
}