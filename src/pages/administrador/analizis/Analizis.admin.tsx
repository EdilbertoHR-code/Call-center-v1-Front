import React, { useState, useEffect } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area, PieChart, Pie, Cell, Legend, LineChart, Line, ComposedChart
} from 'recharts';
import {
  Activity, Calendar, Filter, ArrowUpRight, ArrowDownRight, Clock, Zap,
  DollarSign, TrendingUp, AlertTriangle, Crown, Search, Globe, Smile, Meh,
  Frown, Users, Building2, CreditCard, BarChart3, PieChart as PieChartIcon,
  TrendingDown, Eye, EyeOff, Download, RefreshCw, XCircle, CheckCircle2, Info,
  Loader2
} from 'lucide-react';
import { cn } from '../../../lib/utils';
import { api } from '../../../config/api';

// --- Interfaces TypeScript ---
interface MonthlyMetric { month: string; companies: number; minutes: number; revenue: number; satisfaction: number; }
interface PlanDist { name: string; value: number; color: string; companies: number; }
interface TopCompany { name: string; minutes: number; revenue: number; growth: number; }
interface HourlyData { hour: string; calls: number; }
interface SatisfactionData { name: string; value: number; change: string; }
interface FastestGrowingData { name: string; growth: number; revenue: number; }

interface DashboardData {
  monthlyMetrics: MonthlyMetric[];
  planDistribution: PlanDist[];
  topCompanies: TopCompany[];
  hourlyUsage: HourlyData[];
  satisfactionByPlan: SatisfactionData[];
  fastestGrowing: FastestGrowingData[];
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white p-3 border border-slate-100 rounded-xl shadow-lg z-50 max-w-xs">
        <p className="text-xs font-bold text-slate-500 mb-2 border-b border-slate-100 pb-1">{label}</p>
        {payload.map((entry: any, index: number) => (
          <div key={index} className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color || entry.fill }}></div>
            <p className="text-xs font-medium text-slate-700">
              {entry.name}: <span className="font-bold">{typeof entry.value === 'number' ? entry.value.toLocaleString() : entry.value}</span>
            </p>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export const AdminAnalisisGeneral: React.FC = () => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);


  const fetchDashboardData = async () => {
    setIsLoading(true);
    setError(null);
    try {
    
      const res = await api.get('/analisisAdmin/general'); 
      if (res.data?.success) {
        setData(res.data.data);
      } else {
        throw new Error("No se pudo cargar la información.");
      }
    } catch (err) {
      console.error("Error al obtener análisis:", err);
      setError("Error al conectar con el servidor. Intenta recargar la página.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // --- ESTADO DE CARGA Y ERROR ---
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <Loader2 size={48} className="animate-spin text-blue-500 mb-4" />
        <p className="text-sm font-bold text-slate-500 animate-pulse uppercase tracking-wider">Cargando Análisis Global...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <AlertTriangle size={48} className="text-rose-500 mb-4" />
        <p className="text-lg font-bold text-slate-800">{error || "No hay datos disponibles"}</p>
        <button onClick={fetchDashboardData} className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg font-bold text-sm hover:bg-blue-700">
          Reintentar
        </button>
      </div>
    );
  }


  const { monthlyMetrics, planDistribution, topCompanies, hourlyUsage, satisfactionByPlan, fastestGrowing } = data;


  const defaultMetrics = { companies: 0, minutes: 0, revenue: 0, satisfaction: 0 };
  const currentMonth = monthlyMetrics.length > 0 ? monthlyMetrics[monthlyMetrics.length - 1] : defaultMetrics;
  const previousMonth = monthlyMetrics.length > 1 ? monthlyMetrics[monthlyMetrics.length - 2] : currentMonth;

  const totalCompanies = currentMonth.companies;
  const totalMinutes = currentMonth.minutes;
  const totalRevenue = currentMonth.revenue;
  const avgSatisfaction = currentMonth.satisfaction;

  const getGrowth = (current: number, previous: number) => {
    if (previous === 0) return "0.0";
    return (((current - previous) / previous) * 100).toFixed(1);
  };

  const companiesGrowth = getGrowth(currentMonth.companies, previousMonth.companies);
  const minutesGrowth = getGrowth(currentMonth.minutes, previousMonth.minutes);
  const revenueGrowth = getGrowth(currentMonth.revenue, previousMonth.revenue);
  const satisfactionChange = currentMonth.satisfaction - previousMonth.satisfaction;

  return (
    <div className="space-y-6 animate-in fade-in duration-500 font-sans text-slate-800 pb-10">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Activity className="text-blue-600" size={24}/> Análisis Global
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Panorama general de <strong>{totalCompanies.toLocaleString()} empresas activas</strong>.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-50 transition-colors shadow-sm">
            <Calendar size={16} /> Últimos 12 meses <Filter size={14} className="ml-1 opacity-50"/>
          </button>
          <button onClick={fetchDashboardData} className="p-2 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-600 transition-colors">
            <RefreshCw size={18} />
          </button>
          <button className="p-2 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-600 transition-colors">
            <Download size={18} />
          </button>
        </div>
      </div>

      {/* KPIs principales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between h-32 hover:border-blue-300 transition-colors">
          <div className="flex justify-between items-start">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Empresas Activas</p>
            <div className="p-2 bg-blue-50 rounded-lg text-blue-600"><Building2 size={18}/></div>
          </div>
          <div>
            <p className="text-2xl font-black text-slate-900">{totalCompanies.toLocaleString()}</p>
            <p className={cn("text-xs font-bold flex items-center gap-1 mt-1", Number(companiesGrowth) >= 0 ? "text-emerald-600" : "text-rose-600")}>
              {Number(companiesGrowth) >= 0 ? <ArrowUpRight size={12}/> : <ArrowDownRight size={12}/>}
              {Math.abs(Number(companiesGrowth))}%
            </p>
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between h-32 hover:border-indigo-300 transition-colors">
          <div className="flex justify-between items-start">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Minutos Totales</p>
            <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600"><Clock size={18}/></div>
          </div>
          <div>
            {/* CORREGIDO: Muestra el número real con comas */}
            <p className="text-2xl font-black text-slate-900">{totalMinutes.toLocaleString()}</p>
            <p className={cn("text-xs font-bold flex items-center gap-1 mt-1", Number(minutesGrowth) >= 0 ? "text-emerald-600" : "text-rose-600")}>
              {Number(minutesGrowth) >= 0 ? <ArrowUpRight size={12}/> : <ArrowDownRight size={12}/>}
              {Math.abs(Number(minutesGrowth))}%
            </p>
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between h-32 hover:border-emerald-300 transition-colors">
          <div className="flex justify-between items-start">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Ingresos Mensuales</p>
            <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600"><DollarSign size={18}/></div>
          </div>
          <div>
            {/* CORREGIDO: Muestra el número real con comas */}
            <p className="text-2xl font-black text-slate-900">${totalRevenue.toLocaleString()}</p>
            <p className={cn("text-xs font-bold flex items-center gap-1 mt-1", Number(revenueGrowth) >= 0 ? "text-emerald-600" : "text-rose-600")}>
              {Number(revenueGrowth) >= 0 ? <ArrowUpRight size={12}/> : <ArrowDownRight size={12}/>}
              {Math.abs(Number(revenueGrowth))}%
            </p>
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between h-32 hover:border-amber-300 transition-colors">
          <div className="flex justify-between items-start">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Satisfacción</p>
            <div className="p-2 bg-amber-50 rounded-lg text-amber-600"><Smile size={18}/></div>
          </div>
          <div>
            <p className="text-2xl font-black text-slate-900">{avgSatisfaction}%</p>
            <p className={cn("text-xs font-bold flex items-center gap-1 mt-1", satisfactionChange >= 0 ? "text-emerald-600" : "text-rose-600")}>
              {satisfactionChange >= 0 ? <ArrowUpRight size={12}/> : <ArrowDownRight size={12}/>}
              {Math.abs(satisfactionChange)}% vs mes ant.
            </p>
          </div>
        </div>
      </div>

      {/* Gráficas principales */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp size={18} className="text-slate-400"/> Evolución de ingresos y minutos
            </h3>
            <div className="flex gap-3 text-xs">
              <span className="flex items-center gap-1"><span className="w-2 h-2 bg-blue-600 rounded-full"></span> Ingresos</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 bg-indigo-300 rounded-full"></span> Minutos</span>
            </div>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={monthlyMetrics} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} dy={10} />
                {/* CORREGIDO: Formato YAxis exacto */}
                <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} tickFormatter={(value) => `$${value.toLocaleString()}`} />
                <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} tickFormatter={(value) => value.toLocaleString()} />
                <Tooltip content={<CustomTooltip />} />
                <Area yAxisId="left" type="monotone" dataKey="revenue" name="Ingresos" stroke="#2563eb" strokeWidth={2} fill="url(#colorRevenue)" />
                <Line yAxisId="right" type="monotone" dataKey="minutes" name="Minutos" stroke="#818cf8" strokeWidth={2} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col">
          <h3 className="font-bold text-slate-900 mb-2">Distribución por plan</h3>
          <p className="text-xs text-slate-400 mb-4">Empresas por tipo de suscripción</p>
          <div className="flex-1 min-h-[200px] relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={planDistribution}
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                  labelLine={false}
                >
                  {planDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 space-y-2">
            {planDistribution.map((plan) => (
              <div key={plan.name} className="flex justify-between text-xs">
                <span className="text-slate-600">{plan.name}</span>
                <span className="font-bold text-slate-800">{plan.companies.toLocaleString()} empresas</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Fila 3: Uso por hora + Ranking Top 10 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
            <Clock size={18} className="text-slate-400"/> Uso por hora (promedio diario)
          </h3>
          <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={hourlyUsage} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <defs>
                  <linearGradient id="colorHourly" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="hour" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                {/* CORREGIDO: Formato YAxis exacto */}
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8' }} tickFormatter={(value) => value.toLocaleString()} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="calls" name="Llamadas" stroke="#3b82f6" strokeWidth={2} fill="url(#colorHourly)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-slate-400 mt-2">Patrón de actividad registrado en las últimas 24 hrs.</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              <Crown size={18} className="text-amber-500"/> Top 10 empresas por consumo
            </h3>
          </div>
          <div className="space-y-3 max-h-80 overflow-y-auto pr-2">
            {topCompanies.length > 0 ? topCompanies.map((company, index) => (
              <div key={index} className="flex items-center justify-between p-2 border-b border-slate-50 last:border-0">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold text-slate-400 w-5">{index + 1}</span>
                  <div>
                    <p className="text-sm font-bold text-slate-700">{company.name}</p>
                    <p className="text-xs text-slate-400">{company.minutes.toLocaleString()} min</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-slate-800">${company.revenue.toLocaleString()}</p>
                  <p className="text-[10px] text-emerald-600 flex items-center gap-0.5 justify-end">
                    <ArrowUpRight size={10}/> {company.growth}%
                  </p>
                </div>
              </div>
            )) : <p className="text-sm text-slate-500 text-center py-4">No hay datos suficientes.</p>}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Smile size={18} className="text-slate-400"/> Satisfacción por plan
            </h3>
            <div className="space-y-4">
              {satisfactionByPlan.map((plan) => (
                <div key={plan.name}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-slate-600">{plan.name}</span>
                    <span className="font-bold text-slate-800">{plan.value}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div className="bg-blue-600 h-2 rounded-full" style={{ width: `${plan.value}%` }}></div>
                  </div>
                  <p className={cn("text-[10px] mt-1 flex items-center gap-0.5", plan.change.includes('-') ? "text-rose-600" : "text-emerald-600")}>
                    {plan.change.includes('-') ? <ArrowDownRight size={10}/> : <ArrowUpRight size={10}/>} {plan.change} vs mes ant.
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
              <TrendingUp size={18} className="text-emerald-500"/> Mayor crecimiento
            </h3>
            <div className="space-y-3">
              {fastestGrowing.map((company, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-slate-700">{company.name}</p>
                    <p className="text-xs text-slate-400">Ingresos: ${company.revenue.toLocaleString()}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg">
                      +{company.growth}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
            <BarChart3 size={18} className="text-slate-400"/> Proyección trimestral
          </h3>
          <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyMetrics.slice(-3)} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="companies" name="Empresas" stroke="#2563eb" strokeWidth={2} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="revenue" name="Ingresos" stroke="#10b981" strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-slate-400 mt-2">Tendencia basada en los últimos 3 meses activos.</p>
        </div>
      </div>
    </div>
  );
};

export default AdminAnalisisGeneral;