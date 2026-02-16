import React, { useState, useEffect } from 'react';
import { 
  Phone, Zap, BarChart3, Settings2, 
  ArrowRight, Activity, Globe, Bot,
  CheckCircle2, AlertCircle, Clock,
  Users, MessageSquare, TrendingUp,
  Calendar, Download, Edit3, Trash2,
  X, RefreshCw, Copy, Headphones,
  CreditCard, Plus, UserPlus, Shield,
  Mail, Key, MoreVertical
} from 'lucide-react';

// Tipos
interface Agent {
  id: string;
  name: string;
  phone: string;
  status: 'active' | 'paused' | 'error';
  callsToday: number;
  avgDuration: string;
  satisfaction: number;
  voice?: string;
  prompt?: string;
}

interface CallRecord {
  id: string;
  agentId: string;
  phone: string;
  duration: string;
  outcome: 'success' | 'failed' | 'no_answer';
  timestamp: string;
}

interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'operator' | 'viewer';
  avatar?: string;
}

interface Invoice {
  id: string;
  date: string;
  amount: number;
  status: 'paid' | 'pending';
  pdf: string;
}

export const WorkspaceControlCenter = () => {
  // Datos simulados pero realistas
  const [agents, setAgents] = useState<Agent[]>([
    { id: '1', name: 'Elena Ventas', phone: '+52 55 8824 1123', status: 'active', callsToday: 24, avgDuration: '2:45', satisfaction: 4.8, voice: 'Elena (MX)', prompt: 'Ventas de bienes raíces' },
    { id: '2', name: 'Carlos Soporte', phone: '+52 33 4455 6677', status: 'active', callsToday: 18, avgDuration: '3:12', satisfaction: 4.5, voice: 'Carlos (MX)', prompt: 'Soporte técnico' },
    { id: '3', name: 'María Cobranza', phone: '+52 81 9988 7766', status: 'paused', callsToday: 0, avgDuration: '0:00', satisfaction: 0, voice: 'María (MX)', prompt: 'Cobranza' },
  ]);

  const [calls] = useState<CallRecord[]>([
    { id: 'c1', agentId: '1', phone: '+52 55 1234 5678', duration: '2:45', outcome: 'success', timestamp: 'hace 5 min' },
    { id: 'c2', agentId: '1', phone: '+52 55 8765 4321', duration: '1:20', outcome: 'failed', timestamp: 'hace 15 min' },
    { id: 'c3', agentId: '2', phone: '+52 33 9988 7766', duration: '4:10', outcome: 'success', timestamp: 'hace 32 min' },
    { id: 'c4', agentId: '2', phone: '+52 33 1122 3344', duration: '0:45', outcome: 'no_answer', timestamp: 'hace 1 h' },
  ]);

  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([
    { id: 't1', name: 'Ana Pérez', email: 'ana@empresa.com', role: 'admin' },
    { id: 't2', name: 'Luis Gómez', email: 'luis@empresa.com', role: 'operator' },
    { id: 't3', name: 'Sofía Ramírez', email: 'sofia@empresa.com', role: 'viewer' },
  ]);

  const [invoices] = useState<Invoice[]>([
    { id: 'i1', date: '01 Feb 2026', amount: 79, status: 'paid', pdf: '#' },
    { id: 'i2', date: '01 Ene 2026', amount: 79, status: 'paid', pdf: '#' },
  ]);

  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const [showAgentModal, setShowAgentModal] = useState(false);
  const [showPhoneModal, setShowPhoneModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showTeamModal, setShowTeamModal] = useState(false);
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberRole, setNewMemberRole] = useState<'admin' | 'operator' | 'viewer'>('operator');

  // Estadísticas
  const totalCallsToday = agents.reduce((acc, a) => acc + a.callsToday, 0);
  const successRate = ((calls.filter(c => c.outcome === 'success').length / calls.length) * 100).toFixed(1);
  const avgDurationAll = '2:58';

  const addTeamMember = () => {
    if (!newMemberEmail) return;
    const newMember: TeamMember = {
      id: `t${Date.now()}`,
      name: newMemberEmail.split('@')[0],
      email: newMemberEmail,
      role: newMemberRole,
    };
    setTeamMembers([...teamMembers, newMember]);
    setNewMemberEmail('');
    setShowTeamModal(false);
  };

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-8 space-y-8 animate-in fade-in duration-700 font-sans">
      
      {/* Header */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tighter">Workspace</h1>
          <p className="text-slate-500 font-medium mt-1">Centro de control de tus agentes de voz</p>
        </div>
        <div className="flex gap-3">
          <button className="bg-white border border-slate-200 px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-slate-50 flex items-center gap-2">
            <Download size={16} /> Exportar
          </button>
          <button className="bg-blue-600 text-white px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-blue-700 flex items-center gap-2">
            <Settings2 size={16} /> Configurar
          </button>
        </div>
      </header>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Llamadas hoy" value={totalCallsToday.toString()} change="+12%" icon={<Phone className="text-blue-500" />} />
        <KpiCard title="Tasa de éxito" value={`${successRate}%`} change="+5%" icon={<CheckCircle2 className="text-emerald-500" />} />
        <KpiCard title="Duración prom." value={avgDurationAll} change="-0:12" icon={<Clock className="text-amber-500" />} />
        <KpiCard title="Agentes activos" value={agents.filter(a => a.status === 'active').length.toString()} change="0" icon={<Bot className="text-purple-500" />} />
      </div>

      {/* Grid principal */}
      <div className="grid lg:grid-cols-3 gap-8">
        {/* Lista de agentes */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
            <h3 className="text-lg font-black text-slate-800 mb-4 flex items-center gap-2">
              <Bot className="text-blue-600" /> Tus Agentes
            </h3>
            <div className="space-y-3">
              {agents.map(agent => (
                <div key={agent.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl hover:bg-blue-50/50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className={`w-3 h-3 rounded-full ${agent.status === 'active' ? 'bg-emerald-500 animate-pulse' : agent.status === 'paused' ? 'bg-amber-500' : 'bg-rose-500'}`} />
                    <div>
                      <p className="font-black text-slate-800">{agent.name}</p>
                      <p className="text-xs text-slate-400 font-mono">{agent.phone}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="text-center">
                      <p className="text-sm font-black">{agent.callsToday}</p>
                      <p className="text-[9px] text-slate-400 uppercase">llamadas</p>
                    </div>
                    <div className="text-center">
                      <p className="text-sm font-black">{agent.avgDuration}</p>
                      <p className="text-[9px] text-slate-400 uppercase">promedio</p>
                    </div>
                    <button 
                      onClick={() => { setSelectedAgent(agent); setShowAgentModal(true); }}
                      className="p-2 hover:bg-white rounded-lg border border-transparent hover:border-blue-200"
                    >
                      <Settings2 size={16} className="text-slate-400" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Llamadas recientes */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
            <h3 className="text-lg font-black text-slate-800 mb-4 flex items-center gap-2">
              <Activity className="text-blue-600" /> Llamadas Recientes
            </h3>
            <div className="space-y-2">
              {calls.map(call => (
                <div key={call.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${call.outcome === 'success' ? 'bg-emerald-500' : call.outcome === 'failed' ? 'bg-rose-500' : 'bg-amber-500'}`} />
                    <span className="font-mono text-sm">{call.phone}</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xs font-bold text-slate-500">{call.duration}</span>
                    <span className="text-[9px] text-slate-400">{call.timestamp}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Panel lateral */}
        <div className="space-y-6">
          {/* Números telefónicos (Zadarma) */}
          <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl p-6 text-white shadow-xl">
            <h3 className="text-sm font-black uppercase tracking-widest text-blue-400 mb-4 flex items-center gap-2">
              <Phone size={16} /> Números Asignados
            </h3>
            <div className="space-y-3">
              {agents.filter(a => a.status === 'active').map(agent => (
                <div key={agent.id} className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/10">
                  <div>
                    <p className="text-sm font-black">{agent.name}</p>
                    <p className="text-xs font-mono text-blue-300">{agent.phone}</p>
                  </div>
                  <button className="p-2 hover:bg-white/10 rounded-lg">
                    <Copy size={14} className="text-slate-400" />
                  </button>
                </div>
              ))}
              <button 
                onClick={() => setShowPhoneModal(true)}
                className="w-full mt-2 py-3 bg-blue-600 text-white rounded-xl font-black text-xs uppercase tracking-widest hover:bg-blue-700 flex items-center justify-center gap-2"
              >
                <Plus size={14} /> Solicitar nuevo número
              </button>
            </div>
          </div>

          {/* Facturación y método de pago */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
            <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-4">Facturación</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-600">Plan actual</span>
                <span className="text-xs font-black text-blue-600">Negocio Pro</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-600">Próxima factura</span>
                <span className="text-xs font-black">$79.00 · 01 Mar 2026</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-600">Método de pago</span>
                <span className="text-xs font-mono">VISA •••• 8824</span>
              </div>
              <button 
                onClick={() => setShowPaymentModal(true)}
                className="w-full py-3 border-2 border-slate-200 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-slate-50 flex items-center justify-center gap-2"
              >
                <CreditCard size={14} /> Cambiar tarjeta
              </button>
              <div className="pt-2">
                <p className="text-[9px] text-slate-400">Últimas facturas</p>
                {invoices.map(inv => (
                  <div key={inv.id} className="flex justify-between items-center mt-2 text-xs">
                    <span>{inv.date}</span>
                    <span className="font-bold">${inv.amount}</span>
                    <span className="text-[9px] text-emerald-600">Pagado</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Equipo */}
       

          {/* Integraciones */}
         
        </div>
      </div>

      {/* Modal de configuración de agente */}
      {showAgentModal && selectedAgent && (
        <Modal title={`Configurar ${selectedAgent.name}`} onClose={() => setShowAgentModal(false)}>
          <div className="space-y-4">
            <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-xl">
              <Headphones size={24} className="text-blue-600" />
              <div>
                <p className="text-xs font-bold text-slate-400">Voz actual</p>
                <p className="font-black">{selectedAgent.voice || 'Elena (MX)'}</p>
              </div>
            </div>
            <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-xl">
              <MessageSquare size={24} className="text-purple-600" />
              <div>
                <p className="text-xs font-bold text-slate-400">Prompt</p>
                <p className="text-sm">{selectedAgent.prompt || 'Eres un asistente...'}</p>
              </div>
            </div>
            <div className="flex gap-3">
              <button className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-black text-xs uppercase hover:bg-blue-700">Editar</button>
              <button className="flex-1 py-3 border border-slate-200 rounded-xl font-black text-xs uppercase hover:bg-slate-50">
                {selectedAgent.status === 'active' ? 'Pausar' : 'Reanudar'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal de nuevo número */}
      {showPhoneModal && (
        <Modal title="Solicitar nuevo número" onClose={() => setShowPhoneModal(false)}>
          <div className="space-y-4">
            <div>
              <label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Región (LADA)</label>
              <select className="w-full p-4 border border-slate-200 rounded-xl font-bold">
                <option>CDMX (55)</option>
                <option>Jalisco (33)</option>
                <option>Nuevo León (81)</option>
                <option>Querétaro (442)</option>
              </select>
            </div>
            <div>
              <label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Tipo de número</label>
              <select className="w-full p-4 border border-slate-200 rounded-xl font-bold">
                <option>Local (sin costo adicional)</option>
                <option>800 (gratuito para cliente)</option>
              </select>
            </div>
            <button className="w-full py-3 bg-blue-600 text-white rounded-xl font-black text-xs uppercase hover:bg-blue-700">
              Confirmar solicitud
            </button>
            <p className="text-[9px] text-slate-400 text-center">Se asignará un número disponible en 24-48h. Costo: $99 MXN/mes.</p>
          </div>
        </Modal>
      )}

      {/* Modal de cambio de tarjeta */}
      {showPaymentModal && (
        <Modal title="Actualizar método de pago" onClose={() => setShowPaymentModal(false)}>
          <div className="space-y-4">
            <div>
              <label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Número de tarjeta</label>
              <input type="text" placeholder="1234 5678 9012 3456" className="w-full p-4 border border-slate-200 rounded-xl font-bold" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase block mb-1">MM/AA</label>
                <input type="text" placeholder="08/28" className="w-full p-4 border border-slate-200 rounded-xl font-bold" />
              </div>
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase block mb-1">CVC</label>
                <input type="text" placeholder="123" className="w-full p-4 border border-slate-200 rounded-xl font-bold" />
              </div>
            </div>
            <div>
              <label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Nombre en tarjeta</label>
              <input type="text" placeholder="JUAN PÉREZ" className="w-full p-4 border border-slate-200 rounded-xl font-bold" />
            </div>
            <button className="w-full py-3 bg-blue-600 text-white rounded-xl font-black text-xs uppercase hover:bg-blue-700">
              Guardar tarjeta
            </button>
            <p className="text-[9px] text-slate-400 text-center">Tus datos están seguros con Stripe.</p>
          </div>
        </Modal>
      )}

      {/* Modal de invitar miembro */}
      {showTeamModal && (
        <Modal title="Invitar a tu equipo" onClose={() => setShowTeamModal(false)}>
          <div className="space-y-4">
            <div>
              <label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Correo electrónico</label>
              <input 
                type="email" 
                placeholder="ejemplo@empresa.com" 
                value={newMemberEmail}
                onChange={(e) => setNewMemberEmail(e.target.value)}
                className="w-full p-4 border border-slate-200 rounded-xl font-bold" 
              />
            </div>
            <div>
              <label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Rol</label>
              <select 
                value={newMemberRole}
                onChange={(e) => setNewMemberRole(e.target.value as any)}
                className="w-full p-4 border border-slate-200 rounded-xl font-bold"
              >
                <option value="admin">Administrador (puede gestionar todo)</option>
                <option value="operator">Operador (puede ver y usar agentes)</option>
                <option value="viewer">Solo ver (no puede editar)</option>
              </select>
            </div>
            <button 
              onClick={addTeamMember}
              className="w-full py-3 bg-blue-600 text-white rounded-xl font-black text-xs uppercase hover:bg-blue-700"
            >
              Enviar invitación
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
};

// Componente KPI
const KpiCard = ({ title, value, change, icon }: any) => (
  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
    <div className="flex justify-between items-start mb-2">
      <div className="p-2 bg-slate-50 rounded-xl">{icon}</div>
      <span className={`text-[9px] font-black px-2 py-1 rounded-lg ${change.startsWith('+') ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
        {change}
      </span>
    </div>
    <p className="text-[9px] font-black text-slate-400 uppercase">{title}</p>
    <p className="text-xl font-black text-slate-900">{value}</p>
  </div>
);

// Modal reutilizable
const Modal = ({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
    <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl animate-in zoom-in-95">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-xl font-black text-slate-900">{title}</h3>
        <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full">
          <X size={20} className="text-slate-400" />
        </button>
      </div>
      {children}
    </div>
  </div>
);