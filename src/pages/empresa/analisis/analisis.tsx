import React, { useState, useEffect } from 'react';
import { 
  BarChart3, Users, PhoneOutgoing, Clock, UserCheck, 
  Search, ArrowLeft, Play, FileText, TrendingUp, 
  MessageSquare, Bot, AlertCircle, Download, X,
  PhoneMissed, Hourglass, Smile, Frown, Meh, Globe, Smartphone
} from 'lucide-react';

// --- TIPADOS ---
interface Message {
  role: 'agent' | 'user';
  text: string;
  time: string;
}

interface Contact {
  id: string;
  name: string;
  phone: string;
  sentiment: 'Feliz' | 'Neutro' | 'Enojado' | 'En Espera' | 'Sin Contacto';
  crmStatus: 'PENDIENTE' | 'INTERESADO' | 'CLIENTE' | 'NO CONTESTA' | 'RECHAZO';
  risk: 'Bajo' | 'Medio' | 'Alto';
  lastInteraction: string;
  duration: string;
  transcript?: Message[];
  recordingUrl?: string; // Vapi/Zadarma proporcionan esto
}

interface Agent {
  id: string;
  name: string;
  calls: number;
  efficiency: string;
  satisfaction: string;
  contacts: Contact[];
}

// --- DATOS ESTÁTICOS DE PRUEBA ---
const MOCK_AGENTS: Agent[] = [
  {
    id: 'AI-001',
    name: 'Elena Soporte',
    calls: 523,
    efficiency: '96%',
    satisfaction: '4.8',
    contacts: [
      { id: 'c1', name: 'Carlos Fuentes', phone: '+52 55 1234 5678', sentiment: 'En Espera', crmStatus: 'PENDIENTE', risk: 'Bajo', lastInteraction: '-', duration: '0:00' },
      { 
        id: 'c2', name: 'Ana Morales', phone: '+52 33 9876 5432', sentiment: 'Feliz', crmStatus: 'INTERESADO', risk: 'Medio', lastInteraction: '14:20 PM', duration: '2:45',
        recordingUrl: 'https://vapi-public.s3.amazonaws.com/demo.mp3',
        transcript: [
          { role: 'agent', text: 'Hola Ana, hablo de AgentFlow, ¿cómo estás?', time: '0:01' },
          { role: 'user', text: 'Hola, muy bien gracias, me interesa el servicio.', time: '0:05' },
          { role: 'agent', text: 'Perfecto, ¿te gustaría agendar una demo?', time: '0:12' }
        ] 
      },
      { id: 'c3', name: 'Jorge Ruiz', phone: '+52 442 555 6666', sentiment: 'Sin Contacto', crmStatus: 'NO CONTESTA', risk: 'Alto', lastInteraction: '10 Oct', duration: '0:00' },
    ]
  },
  { id: 'AI-002', name: 'Antonio Ventas', calls: 445, efficiency: '94%', satisfaction: '4.7', contacts: [] },
  { id: 'AI-003', name: 'Clara IA', calls: 387, efficiency: '89%', satisfaction: '4.4', contacts: [] },
];

export const AgentAnalyticsDashboards = () => {
  const [view, setView] = useState<'global' | 'agent-detail'>('global');
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);

  // --- LÓGICA DE NAVEGACIÓN ---
  const handleOpenAgent = (agent: Agent) => {
    setSelectedAgent(agent);
    setView('agent-detail');
  };

  const handleBack = () => {
    setView('global');
    setSelectedAgent(null);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      
      {/* VISTA GLOBAL (KPIs y Ranking) */}
      {view === 'global' && (
        <>
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Análisis de Rendimiento</h2>
            <button className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl font-bold text-xs uppercase tracking-widest shadow-sm hover:bg-slate-50 transition-all">
              <Download size={16}/> Exportar Reporte
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <KpiCard title="Llamadas Totales" value="12,547" change="+15.3%" icon={<PhoneOutgoing className="text-blue-500" />} />
            <KpiCard title="Tasa de Resolución" value="94.2%" change="+2.1%" icon={<TrendingUp className="text-emerald-500" />} />
            <KpiCard title="Tiempo Promedio" value="2:18" change="-0:24" icon={<Clock className="text-orange-500" />} />
            <KpiCard title="Satisfacción" value="4.7/5" change="+0.3" icon={<UserCheck className="text-purple-500" />} />
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-[2rem] p-6 shadow-sm">
              <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-6">Rendimiento por Agente</h3>
              <div className="space-y-3">
                {MOCK_AGENTS.map((agent) => (
                  <div 
                    key={agent.id} 
                    onClick={() => handleOpenAgent(agent)}
                    className="flex items-center justify-between p-4 rounded-2xl hover:bg-blue-50/50 cursor-pointer border border-transparent hover:border-blue-100 transition-all group"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-xs">{agent.id.split('-')[1]}</div>
                      <span className="font-black text-slate-700 group-hover:text-blue-600">{agent.name}</span>
                    </div>
                    <div className="flex gap-6 text-center">
                      <div><p className="text-xs font-black">{agent.calls}</p><p className="text-[9px] text-slate-400 font-bold uppercase">Llamadas</p></div>
                      <div><p className="text-xs font-black">{agent.efficiency}</p><p className="text-[9px] text-slate-400 font-bold uppercase">Eficiencia</p></div>
                      <div><p className="text-xs font-black text-purple-600">{agent.satisfaction}</p><p className="text-[9px] text-slate-400 font-bold uppercase">CSAT</p></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-[2rem] p-6 shadow-sm">
              <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-6">Tendencias Semanales</h3>
              <div className="space-y-4">
                {['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'].map((day, i) => (
                  <div key={day} className="flex justify-between items-center pb-2 border-b border-slate-50 last:border-0">
                    <span className="text-sm font-bold text-slate-600">{day}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-black">{(1847 + i * 100).toLocaleString()}</span>
                      <span className="text-[9px] font-black text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">+{12+i}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* VISTA DETALLE DE AGENTE (CONTACTOS) */}
      {view === 'agent-detail' && selectedAgent && (
        <div className="animate-in slide-in-from-right-4 duration-500 space-y-6">
          <header className="flex items-center gap-4">
            <button onClick={handleBack} className="p-2.5 bg-white border border-slate-200 rounded-xl text-slate-400 hover:text-blue-600 shadow-sm transition-all"><ArrowLeft size={20}/></button>
            <div>
              <h2 className="text-2xl font-black text-slate-900 leading-none">Contactos de {selectedAgent.name}</h2>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Base de Datos Firebase • Sincronizado</p>
            </div>
          </header>

          <div className="bg-white border border-slate-200 rounded-[2.5rem] shadow-sm overflow-hidden">
            <table className="w-full text-left">
              <thead className="bg-slate-50 border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                <tr>
                  <th className="p-6">Contacto</th>
                  <th className="p-6">Humor Final</th>
                  <th className="p-6">Estado CRM</th>
                  <th className="p-6">Riesgo</th>
                  <th className="p-6">Última Interacción</th>
                  <th className="p-6 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {selectedAgent.contacts.map((contact) => (
                  <tr key={contact.id} className="hover:bg-blue-50/20 transition-colors group">
                    <td className="p-6">
                      <div className="font-bold text-slate-800">{contact.name}</div>
                      <div className="text-xs text-slate-400 font-mono">{contact.phone}</div>
                    </td>
                    <td className="p-6"><SentimentBadge sentiment={contact.sentiment} status={contact.crmStatus} /></td>
                    <td className="p-6"><span className={`px-2.5 py-1 rounded-lg text-[10px] font-black border ${getCRMStyle(contact.crmStatus)}`}>{contact.crmStatus}</span></td>
                    <td className="p-6"><span className={`text-[10px] font-bold ${contact.risk === 'Alto' ? 'text-rose-500' : 'text-slate-400'}`}>{contact.risk}</span></td>
                    <td className="p-6 text-sm text-slate-500 font-medium">{contact.lastInteraction}</td>
                    <td className="p-6 text-right">
                      {/* Solo mostrar botón si hubo conversación (duración > 0) */}
                      {contact.duration !== '0:00' && (
                        <button 
                          onClick={() => setSelectedContact(contact)}
                          className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-black shadow-lg shadow-blue-200 hover:bg-blue-700 transition-all flex items-center gap-2 ml-auto active:scale-95"
                        >
                          <MessageSquare size={14}/> Transcripción
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL DE CONVERSACIÓN (Vapi Transcript) */}
      {selectedContact && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-[2.5rem] w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh]">
            <header className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center text-white shadow-lg"><Bot size={24}/></div>
                <div>
                  <h3 className="font-black text-slate-900">{selectedContact.name}</h3>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Llamada Finalizada • {selectedContact.duration}</p>
                </div>
              </div>
              <button onClick={() => setSelectedContact(null)} className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-400 hover:text-slate-800"><X size={24}/></button>
            </header>

            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/30 custom-scrollbar">
              {/* Audio Player (Placeholder para recordingUrl de Vapi/Zadarma) */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200 flex items-center gap-4 shadow-sm mb-6">
                <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600"><Play size={20} fill="currentColor"/></div>
                <div className="flex-1 h-1 bg-slate-100 rounded-full relative overflow-hidden">
                  <div className="absolute left-0 top-0 h-full w-1/3 bg-blue-600"></div>
                </div>
                <span className="text-[10px] font-black font-mono">Grabación.mp3</span>
              </div>

              {selectedContact.transcript?.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'agent' ? 'justify-start' : 'justify-end'}`}>
                  <div className={`max-w-[80%] p-4 rounded-2xl text-sm font-bold shadow-sm ${msg.role === 'agent' ? 'bg-blue-600 text-white rounded-tl-none' : 'bg-white text-slate-700 border border-slate-100 rounded-tr-none'}`}>
                    <p>{msg.text}</p>
                    <p className={`text-[9px] mt-2 opacity-50 ${msg.role === 'agent' ? 'text-blue-100' : 'text-slate-400'}`}>{msg.time}</p>
                  </div>
                </div>
              ))}
            </div>

            <footer className="p-6 border-t border-slate-100 bg-slate-50 flex justify-end">
              <button onClick={() => setSelectedContact(null)} className="px-6 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-black uppercase tracking-widest active:scale-95 transition-all">Cerrar</button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
};

// --- COMPONENTES AUXILIARES ---

const KpiCard = ({ title, value, change, icon }: any) => (
  <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm">
    <div className="flex justify-between items-start mb-4">
      <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">{icon}</div>
      <span className={`text-[10px] font-black px-2 py-1 rounded-lg ${change.includes('+') ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
        {change}
      </span>
    </div>
    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{title}</p>
    <p className="text-2xl font-black text-slate-900 tracking-tight">{value}</p>
  </div>
);

const SentimentBadge = ({ sentiment }: any) => {
  const styles: any = {
    Feliz: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    Neutro: 'bg-blue-50 text-blue-600 border-blue-100',
    Enojado: 'bg-rose-50 text-rose-600 border-rose-100',
    'En Espera': 'bg-amber-50 text-amber-600 border-amber-100',
    'Sin Contacto': 'bg-slate-50 text-slate-400 border-slate-200'
  };
  const icon = sentiment === 'Feliz' ? '😊' : sentiment === 'Enojado' ? '😡' : sentiment === 'Neutro' ? '😐' : '⏳';
  
  return (
    <span className={`px-3 py-1 rounded-lg text-[10px] font-black border flex items-center w-fit gap-1.5 ${styles[sentiment]}`}>
      {icon} {sentiment}
    </span>
  );
};

const getCRMStyle = (status: string) => {
  switch(status) {
    case 'PENDIENTE': return 'bg-amber-50 text-amber-600 border-amber-200';
    case 'INTERESADO': return 'bg-emerald-50 text-emerald-600 border-emerald-200';
    case 'CLIENTE': return 'bg-blue-50 text-blue-600 border-blue-200';
    default: return 'bg-rose-50 text-rose-600 border-rose-200';
  }
};