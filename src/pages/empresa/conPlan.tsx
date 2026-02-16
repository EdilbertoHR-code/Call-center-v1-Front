import React from 'react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  BarChart, Bar, Cell, PieChart, Pie 
} from 'recharts';
import { 
  Phone, Users, Zap, Clock, ArrowUpRight, ArrowDownRight, 
  Activity, CheckCircle2, AlertCircle, BarChart3, Download,
  PhoneOutgoing, PhoneMissed, Timer, TrendingUp, Filter, MoreHorizontal
} from 'lucide-react';

// --- DATOS (MOCK DATA) ---

const trafficStats = [
  { label: 'Llamadas Totales', value: '1,842', trend: '+12%', icon: Phone, delay: '0' },
  { label: 'Minutos Consumidos', value: '5,420', trend: '+8.5%', icon: Timer, delay: '100' },
  { label: 'Salientes', value: '850', trend: '+22%', icon: PhoneOutgoing, delay: '200' },
  { label: 'Perdidas', value: '42', trend: '-5%', isGood: true, icon: PhoneMissed, delay: '300' },
];

const qualityMetrics = [
  { label: 'Resolución Auto', value: '94.2%', icon: Zap },
  { label: 'AHT Promedio', value: '1m 42s', icon: Clock },
  { label: 'Agentes Online', value: '24/30', icon: Users },
];

const volumeData = [
  { time: '09:00', calls: 40, resolved: 35 },
  { time: '10:00', calls: 85, resolved: 78 },
  { time: '11:00', calls: 120, resolved: 110 },
  { time: '12:00', calls: 95, resolved: 88 },
  { time: '13:00', calls: 60, resolved: 55 },
  { time: '14:00', calls: 110, resolved: 102 },
  { time: '15:00', calls: 145, resolved: 130 },
];

const sentimentData = [
  { name: 'Positivo', value: 65, color: '#3b82f6' }, 
  { name: 'Neutral', value: 25, color: '#94a3b8' },  
  { name: 'Negativo', value: 10, color: '#fca5a5' }, 
];

const reasonsData = [
  { name: 'Facturación', value: 45 },
  { name: 'Soporte', value: 30 },
  { name: 'Ventas', value: 15 },
  { name: 'Otros', value: 10 },
];

const agents = [
  { id: 'AI-01', name: 'Sarah Ventas', status: 'active', calls: 142, efficiency: 98 },
  { id: 'AI-02', name: 'Mike Soporte', status: 'busy', calls: 89, efficiency: 92 },
  { id: 'AI-03', name: 'Ana Factura', status: 'active', calls: 64, efficiency: 88 },
  { id: 'AI-04', name: 'Bot Retención', status: 'offline', calls: 0, efficiency: 0 },
];

const recentCalls = [
  { id: 1, user: 'María G.', type: 'in', duration: '3:24', status: 'completed', sentiment: 'pos' },
  { id: 2, user: 'Carlos L.', type: 'out', duration: '1:15', status: 'ongoing', sentiment: 'neu' },
  { id: 3, user: 'Tech SA', type: 'in', duration: '0:45', status: 'missed', sentiment: 'neg' },
  { id: 4, user: 'Ana M.', type: 'in', duration: '5:10', status: 'completed', sentiment: 'pos' },
];

// --- COMPONENTES UI ---

const StatusBadge = ({ status }: { status: string }) => {
  const styles: any = {
    active: 'text-blue-700 bg-blue-50/80 ring-1 ring-blue-600/10',
    busy: 'text-amber-700 bg-amber-50/80 ring-1 ring-amber-600/10',
    offline: 'text-slate-500 bg-slate-50/80 ring-1 ring-slate-600/10',
    completed: 'text-slate-600 bg-slate-100/80 ring-1 ring-slate-600/10',
    ongoing: 'text-blue-600 bg-white ring-1 ring-blue-200 animate-pulse',
    missed: 'text-red-600 bg-red-50/80 ring-1 ring-red-600/10',
  };
  const labels: any = {
    active: 'Online', busy: 'Ocupado', offline: 'Offline',
    completed: 'Finalizada', ongoing: 'En curso', missed: 'Perdida'
  };
  return (
    <span className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all hover:brightness-95 ${styles[status] || styles.offline}`}>
      {labels[status] || status}
    </span>
  );
};

// --- DASHBOARD ---

export default function CleanDashboard() {
  return (
    <div className="min-h-screen bg-slate-50/50 p-6 md:p-8 font-sans text-slate-800 flex flex-col gap-6 animate-in fade-in duration-700">
      
      {/* HEADER */}
      <header className="flex justify-between items-center pb-2 border-b border-slate-200/60">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard</h1>
          <p className="text-slate-500 text-sm mt-0.5">Vista general operativa • <span className="text-blue-600 font-medium">Tiempo Real</span></p>
        </div>
       
      </header>

      {/* KPI GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {trafficStats.map((stat, index) => (
          <div 
            key={index} 
            className="bg-white p-5 rounded-2xl border border-slate-200/60 shadow-[0_2px_4px_rgba(0,0,0,0.02)] hover:shadow-[0_8px_16px_rgba(0,0,0,0.04)] hover:-translate-y-1 transition-all duration-300"
            style={{ animationDelay: `${stat.delay}ms` }}
          >
            <div className="flex justify-between items-start mb-3">
              <div className="text-slate-400 p-2 bg-slate-50 rounded-lg group-hover:text-blue-500 transition-colors">
                <stat.icon size={20} />
              </div>
              <span className={`flex items-center text-[11px] font-bold px-2 py-1 rounded-full ${stat.isGood || !stat.label.includes('Perdidas') ? 'text-emerald-600 bg-emerald-50/50' : 'text-emerald-600 bg-emerald-50/50'}`}>
                <TrendingUp size={12} className="mr-1" /> {stat.trend}
              </span>
            </div>
            <div>
              <h3 className="text-3xl font-bold text-slate-900 tracking-tight">{stat.value}</h3>
              <p className="text-slate-500 text-[11px] font-bold uppercase tracking-wide mt-1">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* SECCIÓN CENTRAL */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* GRÁFICO PRINCIPAL */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200/60 shadow-sm hover:shadow-md transition-shadow duration-300 flex flex-col">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
            <div>
              <h3 className="font-bold text-base text-slate-900">Volumen de Tráfico</h3>
              <p className="text-xs text-slate-400 mt-0.5">Últimas 8 horas vs Promedio</p>
            </div>
            <div className="flex gap-4">
               {qualityMetrics.map((qm, i) => (
                 <div key={i} className="text-right pl-4 border-l border-slate-100 first:border-0 first:pl-0">
                    <p className="text-[10px] text-slate-400 font-bold uppercase">{qm.label}</p>
                    <p className="text-sm font-bold text-slate-700">{qm.value}</p>
                 </div>
               ))}
            </div>
          </div>
          
          <div className="flex-1 min-h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={volumeData}>
                <defs>
                  <linearGradient id="colorCalls" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{fontSize: 11, fill: '#94a3b8', fontWeight: 500}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 11, fill: '#94a3b8', fontWeight: 500}} />
                <Tooltip 
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', fontSize: '12px' }} 
                  cursor={{stroke: '#cbd5e1', strokeWidth: 1, strokeDasharray: '4 4'}}
                />
                <Area type="monotone" dataKey="calls" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorCalls)" animationDuration={1500} />
                <Area type="monotone" dataKey="resolved" stroke="#10b981" strokeWidth={3} strokeDasharray="3 3" fill="transparent" animationDuration={1500} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* COLUMNA LATERAL */}
        <div className="flex flex-col gap-6">
          
          {/* Sentimiento */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-sm hover:shadow-md transition-shadow duration-300 flex-1 flex flex-col justify-center relative">
             <div className="absolute top-5 left-5 flex justify-between w-full pr-10">
                 <h3 className="font-bold text-sm text-slate-900">Sentimiento</h3>
                 <MoreHorizontal size={16} className="text-slate-300 cursor-pointer hover:text-slate-500" />
             </div>
             <div className="flex items-center justify-between mt-6">
                <div className="h-[110px] w-[110px] relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie 
                        data={sentimentData} 
                        innerRadius={38} 
                        outerRadius={50} 
                        paddingAngle={5} 
                        dataKey="value" 
                        cornerRadius={3} 
                        stroke="none"
                        animationBegin={200}
                        animationDuration={1000}
                      >
                        {sentimentData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center animate-in zoom-in duration-500 delay-300">
                     <span className="text-xl font-bold text-slate-800">90%</span>
                  </div>
                </div>
                <div className="space-y-2.5 text-[11px]">
                  {sentimentData.map((s, i) => (
                    <div key={i} className="flex items-center gap-2.5">
                      <div className="w-2.5 h-2.5 rounded-full ring-2 ring-white shadow-sm" style={{background: s.color}}></div>
                      <span className="text-slate-500 w-14 font-medium">{s.name}</span>
                      <span className="font-bold text-slate-700">{s.value}%</span>
                    </div>
                  ))}
                </div>
             </div>
          </div>

          {/* Motivos */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-sm hover:shadow-md transition-shadow duration-300 flex-1">
             <h3 className="font-bold text-sm text-slate-900 mb-4">Motivos Principales</h3>
             <div className="h-[110px]">
                <ResponsiveContainer width="100%" height="100%">
                   <BarChart layout="vertical" data={reasonsData} margin={{left: 0, right: 10, bottom: 0}} barSize={8}>
                      <XAxis type="number" hide />
                      <YAxis dataKey="name" type="category" width={70} tick={{fontSize: 10, fill: '#64748b', fontWeight: 600}} axisLine={false} tickLine={false} />
                      <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{fontSize: '11px', borderRadius: '6px', border:'none', boxShadow:'0 4px 6px -1px rgba(0,0,0,0.1)'}} />
                      <Bar dataKey="value" radius={[0, 4, 4, 0]} animationDuration={1200}>
                         {reasonsData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={index === 0 ? '#3b82f6' : '#cbd5e1'} />
                         ))}
                      </Bar>
                   </BarChart>
                </ResponsiveContainer>
             </div>
          </div>

        </div>
      </div>

      {/* TABLAS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* AGENTES */}
        <div className="bg-white rounded-2xl border border-slate-200/60 shadow-sm hover:shadow-md transition-shadow duration-300 overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
            <h3 className="font-bold text-sm text-slate-900">Agentes Activos</h3>
            <span className="text-[10px] font-bold text-slate-400 bg-slate-50 px-2 py-1 rounded-md">4 / 30</span>
          </div>
          <div className="p-2">
            {agents.map((agent) => (
              <div key={agent.id} className="flex items-center justify-between p-3 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer group">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center text-[10px] font-bold ring-2 ring-white shadow-sm group-hover:scale-110 transition-transform">
                    {agent.name.charAt(0)}
                  </div>
                  <div>
                    <h4 className="text-[12px] font-bold text-slate-700">{agent.name}</h4>
                    <p className="text-[10px] text-slate-400">{agent.id}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${agent.efficiency > 90 ? 'bg-emerald-500' : 'bg-amber-400'}`} style={{ width: `${agent.efficiency}%` }}></div>
                  </div>
                  <StatusBadge status={agent.status} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* FEED */}
        <div className="bg-white rounded-2xl border border-slate-200/60 shadow-sm hover:shadow-md transition-shadow duration-300 overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
             <h3 className="font-bold text-sm text-slate-900">Actividad Reciente</h3>
             <div className="flex items-center gap-1.5 bg-emerald-50 px-2 py-1 rounded-full border border-emerald-100">
               <span className="relative flex h-1.5 w-1.5">
                 <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                 <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
               </span>
               <span className="text-[9px] font-bold text-emerald-700 uppercase tracking-wide">Live</span>
             </div>
          </div>
          <div className="p-2">
            {recentCalls.map((call) => (
              <div key={call.id} className="flex items-center justify-between p-3 hover:bg-slate-50 rounded-xl transition-colors group">
                <div className="flex items-center gap-3">
                  <div className={`p-1.5 rounded-lg ${call.type === 'in' ? 'bg-slate-100 text-slate-500' : 'bg-white border border-slate-200 text-slate-400'}`}>
                    {call.type === 'in' ? <ArrowDownRight size={14} /> : <ArrowUpRight size={14} />}
                  </div>
                  <div>
                    <h4 className="text-[12px] font-bold text-slate-700">{call.user}</h4>
                    <p className="text-[10px] text-slate-400 font-medium">{call.duration}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                   {call.sentiment === 'pos' && <CheckCircle2 size={14} className="text-emerald-500" />}
                   {call.sentiment === 'neg' && <AlertCircle size={14} className="text-rose-400" />}
                   <StatusBadge status={call.status} />
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}