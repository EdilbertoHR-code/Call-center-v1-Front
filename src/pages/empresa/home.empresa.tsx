import { useState } from 'react';
import { 
  PhoneIncoming, Bot, Zap, Clock, BarChart3, TrendingDown, ArrowUpRight, 
  ArrowDownRight, ShieldCheck, Headphones, Globe, Lock, Play, CreditCard, 
  CheckCircle2, AlertCircle, PhoneOutgoing, PhoneMissed, ChevronRight
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { cn } from '../../lib/utils';

// Tipado para la lógica de acceso
type UserAccessState = 'paid_customer' | 'returning_no_plan';

const callHistoryData = [
  { name: 'Lun', calls: 400 }, { name: 'Mar', calls: 300 }, { name: 'Mie', calls: 600 },
  { name: 'Jue', calls: 800 }, { name: 'Vie', calls: 500 }, { name: 'Sab', calls: 900 }, { name: 'Dom', calls: 1247 },
];

export default function DashboardHome() {
  // Simulamos que el usuario es recurrente pero NO tiene plan activo
  const [access] = useState<UserAccessState>('returning_no_plan');

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6 bg-slate-50/50 min-h-screen font-sans">
      
      {/* =================================================================================
          ESCENARIO: CLIENTE RECURRENTE SIN PLAN (Bloqueo y Reactivación)
          ================================================================================= */}
      {access === 'returning_no_plan' && (
        <div className="relative overflow-hidden rounded-[2rem] bg-white border border-blue-100 p-8 shadow-xl shadow-blue-900/5 animate-in fade-in zoom-in-95 duration-500">
          <div className="absolute top-0 right-0 w-64 h-64 bg-blue-50 rounded-full blur-3xl -z-10 opacity-60"></div>
          
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-100 text-amber-600">
                <AlertCircle size={14} />
                <span className="text-[10px] font-black uppercase tracking-widest">Suscripción Inactiva</span>
              </div>
              <h2 className="text-4xl font-black text-slate-900 leading-tight tracking-tight">
                ¡Qué bueno verte <br/> de nuevo, <span className="text-blue-600">Socio!</span>
              </h2>
              <p className="text-slate-500 text-lg leading-relaxed font-medium">
                Tu infraestructura de agentes e historial está protegida. Selecciona un plan para reactivar tus números locales y el procesamiento NLP.
              </p>
              <div className="flex flex-wrap gap-4 justify-center lg:justify-start">
                <button className="px-8 py-4 bg-blue-600 text-white font-black rounded-2xl shadow-lg shadow-blue-600/20 hover:bg-blue-700 transition-all flex items-center gap-2 active:scale-95">
                  <CreditCard size={18} /> Reactivar Mi Plan
                </button>
                <button className="px-8 py-4 bg-white text-slate-600 border border-slate-200 font-bold rounded-2xl hover:bg-slate-50 transition-all active:scale-95">
                  Contactar Soporte
                </button>
              </div>
            </div>

            {/* Simulación visual compacta de lo que recuperará */}
            <div className="bg-slate-900 rounded-[2rem] p-6 shadow-2xl space-y-4 border border-slate-800 opacity-80 scale-95 pointer-events-none">
               <div className="flex justify-between items-center border-b border-white/5 pb-4">
                  <span className="text-white font-bold text-xs uppercase opacity-40 tracking-widest">Backup de Sistema</span>
                  <Lock size={16} className="text-blue-500" />
               </div>
               <div className="space-y-2">
                  <div className="h-10 bg-white/5 rounded-xl flex items-center px-4 justify-between">
                     <span className="text-blue-200 text-xs font-bold">Historial de Leads</span>
                     <span className="text-[10px] font-black bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded">GUARDADO</span>
                  </div>
                  <div className="h-10 bg-white/5 rounded-xl flex items-center px-4 justify-between">
                     <span className="text-blue-200 text-xs font-bold">Ajustes de Voz IA</span>
                     <span className="text-[10px] font-black bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded">MODO STANDBY</span>
                  </div>
               </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================================
          DASHBOARD PRINCIPAL (Solo visible o desbloqueado para Paid Customers)
          ================================================================================= */}
      <div className={cn("space-y-6", access === 'returning_no_plan' && "opacity-30 blur-sm pointer-events-none grayscale select-none")}>
        
        {/* HEADER */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Consola de Operaciones</h2>
            <p className="text-slate-500 text-sm font-medium">Control de infraestructura Serverless en tiempo real.</p>
          </div>
          <div className="flex gap-3">
            <div className="bg-white border border-slate-200 px-4 py-2 rounded-xl flex items-center gap-3 shadow-sm">
               <Globe className="text-blue-600" size={16} />
               <span className="text-[10px] font-black text-slate-700 uppercase tracking-widest">Región: MX-CENTRO</span>
            </div>
          </div>
        </header>

        {/* MÉTRICAS COMPACTAS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Llamadas Hoy', val: '1,247', trend: '+12%', up: true, Icon: PhoneIncoming, color: 'text-blue-600 bg-blue-50' },
            { label: 'Resolución IA', val: '89.4%', trend: '+3%', up: true, Icon: Zap, color: 'text-emerald-600 bg-emerald-50' },
            { label: 'Minutos Plan', val: '840 / 1000', trend: '84% Uso', up: false, Icon: Clock, color: 'text-orange-600 bg-orange-50' },
            { label: 'Ahorro Nómina', val: '$840 USD', trend: '94% ROI', up: true, Icon: TrendingDown, color: 'text-purple-600 bg-purple-50' },
          ].map((s, i) => (
            <div key={i} className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm group hover:border-blue-200 transition-all">
              <div className="flex justify-between items-start mb-3">
                <div className={cn("p-2.5 rounded-xl transition-transform group-hover:scale-110", s.color)}>
                  <s.Icon size={18} />
                </div>
                <span className={cn("text-[9px] font-black px-2 py-0.5 rounded-full", s.up ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-600")}>
                  {s.trend}
                </span>
              </div>
              <p className="text-2xl font-black text-slate-900 tracking-tighter">{s.val}</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        {/* ÁREA CENTRAL: GRÁFICA Y STATUS */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-[2rem] p-6 shadow-sm">
            <div className="flex justify-between items-center mb-6 px-2">
              <h3 className="font-black text-slate-900 flex items-center gap-2 uppercase text-xs tracking-widest">
                <BarChart3 className="text-blue-600" size={16} /> Volumen de Llamadas
              </h3>
              <div className="flex gap-2">
                <button className="text-[10px] font-black px-3 py-1 bg-slate-100 rounded-lg text-slate-600">7D</button>
                <button className="text-[10px] font-black px-3 py-1 text-slate-400">30D</button>
              </div>
            </div>
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={callHistoryData}>
                  <defs>
                    <linearGradient id="colCalls" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 700, fill: '#94a3b8'}} dy={10} />
                  <YAxis hide />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', fontSize: '12px' }} />
                  <Area type="monotone" dataKey="calls" stroke="#2563eb" strokeWidth={3} fillOpacity={1} fill="url(#colCalls)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-[2rem] p-6 shadow-sm overflow-hidden">
            <div className="flex justify-between items-center mb-6">
               <h3 className="font-black text-slate-900 text-xs uppercase tracking-widest">Estado de Agentes</h3>
               <span className="text-[10px] font-black bg-blue-50 text-blue-600 px-3 py-1 rounded-full">4 ACTIVOS</span>
            </div>
            <div className="space-y-3">
              {[
                { name: 'Ventas IA', calls: 23, eff: '94%', status: 'activo' },
                { name: 'Soporte IA', calls: 18, eff: '91%', status: 'activo' },
                { name: 'Cobranza IA', calls: 15, eff: '88%', status: 'pausa' },
                { name: 'General IA', calls: 31, eff: '96%', status: 'activo' },
              ].map((agent, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-slate-50/50 border border-slate-100 rounded-2xl hover:bg-white hover:border-blue-200 transition-all group">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-white rounded-xl border border-slate-200 flex items-center justify-center text-blue-600 shadow-sm transition-transform group-hover:rotate-12">
                      <Bot size={16} />
                    </div>
                    <div>
                      <p className="text-xs font-black text-slate-900">{agent.name}</p>
                      <p className="text-[9px] font-bold text-slate-400 uppercase">{agent.eff} eficiencia</p>
                    </div>
                  </div>
                  <div className={cn(
                    "text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md",
                    agent.status === 'activo' ? "bg-emerald-100 text-emerald-600" : "bg-slate-200 text-slate-500"
                  )}>
                    {agent.status}
                  </div>
                </div>
              ))}
            </div>
            <button className="w-full mt-6 py-3 text-[10px] font-black text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-xl transition-all uppercase tracking-widest">
              Administrar IA
            </button>
          </div>
        </div>

        {/* TABLA DE LLAMADAS RECIENTES */}
        <div className="bg-white border border-slate-200 rounded-[2rem] p-6 shadow-sm">
          <div className="flex justify-between items-center mb-6">
             <h3 className="font-black text-slate-900 text-xs uppercase tracking-widest">Logs de Telefonía</h3>
             <button className="flex items-center gap-1 text-[10px] font-black text-slate-400 hover:text-blue-600 uppercase tracking-widest">
               Ver reporte completo <ChevronRight size={14} />
             </button>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                  <th className="pb-4">Contacto</th>
                  <th className="pb-4">Duración</th>
                  <th className="pb-4">Agente IA</th>
                  <th className="pb-4 text-right">Resultado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {[
                  { user: 'María González', dur: '3:24', ai: 'VENTAS', status: 'completada', color: 'emerald' },
                  { user: 'Carlos López', dur: '1:15', ai: 'SOPORTE', status: 'en curso', color: 'blue' },
                  { user: 'Ana Martín', dur: '2:45', ai: 'GENERAL', status: 'completada', color: 'emerald' },
                  { user: 'Pedro Ruiz', dur: '0:00', ai: 'GENERAL', status: 'perdida', color: 'red' },
                ].map((call, i) => (
                  <tr key={i} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="py-4">
                      <p className="text-xs font-black text-slate-900">{call.user}</p>
                    </td>
                    <td className="py-4 text-xs font-bold text-slate-500">{call.dur}</td>
                    <td className="py-4">
                      <span className="text-[9px] font-black bg-slate-100 px-2 py-1 rounded-lg text-slate-600 uppercase tracking-tighter">{call.ai}</span>
                    </td>
                    <td className="py-4 text-right">
                      <span className={cn(
                        "text-[8px] font-black uppercase tracking-widest px-2 py-1 rounded-full",
                        call.status === 'completada' && "bg-emerald-100 text-emerald-600",
                        call.status === 'en curso' && "bg-blue-100 text-blue-600 animate-pulse",
                        call.status === 'perdida' && "bg-red-100 text-red-600"
                      )}>
                        {call.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}