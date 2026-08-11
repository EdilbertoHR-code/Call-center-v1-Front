import React, { useState } from 'react';
import {
  Search,
  Filter,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Eye,
  Download,
  X,
  Activity,
  MapPin,
  Monitor,
  Clock,
  User,
  FileJson,
  Lock,
  Database,
  Globe,
  Terminal,
  Ban
} from 'lucide-react';
import { cn } from '../../../lib/utils';

// --- 1. Tipos Avanzados ---

type RiskLevel = 'bajo' | 'medio' | 'alto' | 'critico';
type EventStatus = 'bloqueado' | 'exitoso' | 'fallido';
type EventCategory = 'auth' | 'database' | 'system' | 'network';

interface AuditLog {
  id: string;
  timestamp: string; // ISO String para ordenamiento real
  actor: {
    id: string;
    name: string;
    email: string;
    role: string;
    avatar?: string;
  };
  event: {
    category: EventCategory;
    action: string;
    target: string; // Qué intentó tocar (ej: "Tabla Usuarios", "Login")
    status: EventStatus;
  };
  context: {
    ip: string;
    location: string;
    userAgent: string;
    riskScore: number; // 0-100
    riskLevel: RiskLevel;
  };
  metadata: Record<string, any>; // Datos técnicos flexibles (JSON)
}

// --- 2. Datos Simulados (Escenarios de Seguridad Reales) ---
const initialLogs: AuditLog[] = [
  {
    id: 'evt-8821',
    timestamp: '2024-02-17T14:32:00',
    actor: { id: 'u-guest', name: 'Desconocido', email: 'bot@net.ru', role: 'Guest' },
    event: { category: 'auth', action: 'Fuerza Bruta (Login)', target: '/auth/login', status: 'bloqueado' },
    context: { ip: '45.11.22.99', location: 'Moscow, RU', userAgent: 'Python-urllib/3.8', riskScore: 95, riskLevel: 'critico' },
    metadata: { attempts: 50, duration: '10s', payload: '{ user: "admin", pass: "****" }' }
  },
  {
    id: 'evt-8820',
    timestamp: '2024-02-17T12:15:00',
    actor: { id: 'u-3', name: 'María López', email: 'maria@agentflow.io', role: 'Operador' },
    event: { category: 'database', action: 'Inyección SQL', target: 'Búsqueda de Clientes', status: 'bloqueado' },
    context: { ip: '192.168.1.45', location: 'CDMX, MX', userAgent: 'Mozilla/5.0 (Windows NT 10.0)', riskScore: 88, riskLevel: 'alto' },
    metadata: { query: "SELECT * FROM users WHERE '1'='1'", input_field: "search_bar" }
  },
  {
    id: 'evt-8819',
    timestamp: '2024-02-17T10:00:00',
    actor: { id: 'u-1', name: 'Ana García', email: 'ana@agentflow.io', role: 'Admin' },
    event: { category: 'system', action: 'Cambio Configuración API', target: 'Configuración Pasarelas', status: 'exitoso' },
    context: { ip: '189.20.10.1', location: 'Monterrey, MX', userAgent: 'Mozilla/5.0 (Macintosh)', riskScore: 40, riskLevel: 'medio' },
    metadata: { change: { field: "stripe_secret_key", old: "***a4f", new: "***9b2" } }
  },
  {
    id: 'evt-8818',
    timestamp: '2024-02-17T09:45:00',
    actor: { id: 'u-2', name: 'Carlos Ruiz', email: 'carlos@agentflow.io', role: 'Soporte' },
    event: { category: 'database', action: 'Eliminación Masiva', target: 'Historial de Logs', status: 'fallido' },
    context: { ip: '10.0.0.5', location: 'Oficina Central', userAgent: 'Chrome/120.0', riskScore: 75, riskLevel: 'alto' },
    metadata: { error: "Insufficient Permissions", rows_affected: 0 }
  },
  {
    id: 'evt-8817',
    timestamp: '2024-02-17T08:30:00',
    actor: { id: 'u-1', name: 'Ana García', email: 'ana@agentflow.io', role: 'Admin' },
    event: { category: 'auth', action: 'Inicio de Sesión', target: 'Dashboard', status: 'exitoso' },
    context: { ip: '189.20.10.1', location: 'Monterrey, MX', userAgent: 'Mozilla/5.0 (Macintosh)', riskScore: 10, riskLevel: 'bajo' },
    metadata: { method: "2FA", provider: "google" }
  },
];

export const AdminAuditoria: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>(initialLogs);
  const [searchTerm, setSearchTerm] = useState('');
  const [riskFilter, setRiskFilter] = useState<RiskLevel | 'all'>('all');
  
  // Drawer
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);

  // Filtros
  const filteredLogs = logs.filter(log => {
    const term = searchTerm.toLowerCase();
    const matchesSearch = log.actor.name.toLowerCase().includes(term) || 
                          log.event.action.toLowerCase().includes(term) ||
                          log.context.ip.includes(term) ||
                          log.id.includes(term);
    const matchesRisk = riskFilter === 'all' || log.context.riskLevel === riskFilter;
    return matchesSearch && matchesRisk;
  });

  // Estadísticas Rápidas
  const criticalCount = logs.filter(l => l.context.riskLevel === 'critico').length;
  const blockedCount = logs.filter(l => l.event.status === 'bloqueado').length;

  // Helpers Visuales
  const getRiskBadge = (risk: RiskLevel) => {
    switch (risk) {
      case 'critico': return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-rose-950 text-rose-400 border border-rose-800"><ShieldAlert size={10}/> Crítico</span>;
      case 'alto': return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-rose-100 text-rose-700 border border-rose-200"><AlertTriangle size={10}/> Alto</span>;
      case 'medio': return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-amber-100 text-amber-700 border border-amber-200"><Activity size={10}/> Medio</span>;
      case 'bajo': return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-slate-100 text-slate-600 border border-slate-200"><ShieldCheck size={10}/> Bajo</span>;
    }
  };

  const getStatusIndicator = (status: EventStatus) => {
    switch (status) {
      case 'bloqueado': return <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-100 flex items-center gap-1"><Ban size={10}/> Bloqueado</span>;
      case 'exitoso': return <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100 flex items-center gap-1"><ShieldCheck size={10}/> Exitoso</span>;
      case 'fallido': return <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">Fallido</span>;
    }
  };

  const getCategoryIcon = (category: EventCategory) => {
    switch (category) {
      case 'auth': return <Lock size={16} className="text-slate-500" />;
      case 'database': return <Database size={16} className="text-blue-500" />;
      case 'system': return <Terminal size={16} className="text-purple-500" />;
      case 'network': return <Globe size={16} className="text-emerald-500" />;
    }
  };

  const openDetails = (log: AuditLog) => {
    setSelectedLog(log);
    setIsDrawerOpen(true);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 font-sans text-slate-800">
      
      {/* Header */}
      <div className="flex flex-col gap-6">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <Activity className="text-blue-600" size={24}/> Centro de Auditoría
            </h2>
            <p className="text-slate-500 text-sm mt-1">Supervisión forense y registro de actividades del sistema.</p>
          </div>
          <button className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-50 transition-colors shadow-sm">
            <Download size={16} /> Descargar Logs (CSV)
          </button>
        </div>

        {/* Tarjetas KPI */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Eventos (24h)</p>
              <p className="text-2xl font-black text-slate-900 mt-1">{logs.length}</p>
            </div>
            <div className="p-3 bg-blue-50 rounded-xl text-blue-600"><Terminal size={20} /></div>
          </div>
          
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Amenazas Críticas</p>
              <p className="text-2xl font-black text-rose-600 mt-1">{criticalCount}</p>
            </div>
            <div className="p-3 bg-rose-50 rounded-xl text-rose-600"><AlertTriangle size={20} /></div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Intentos Bloqueados</p>
              <p className="text-2xl font-black text-slate-900 mt-1">{blockedCount}</p>
            </div>
            <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600"><ShieldCheck size={20} /></div>
          </div>
        </div>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-2xl border border-slate-200 p-2 flex flex-col md:flex-row justify-between items-center gap-2 shadow-sm">
        <div className="relative w-full md:w-96">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar ID, IP, Usuario o Acción..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-transparent hover:border-slate-200 focus:border-blue-500 rounded-xl text-sm font-medium text-slate-700 focus:outline-none placeholder:text-slate-400 transition-all"
          />
        </div>
        <div className="flex gap-2 w-full md:w-auto">
          <select
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value as RiskLevel | 'all')}
            className="px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-600 focus:outline-none focus:border-blue-500 cursor-pointer hover:bg-slate-50 transition-colors"
          >
            <option value="all">Todos los Riesgos</option>
            <option value="bajo">Bajo</option>
            <option value="medio">Medio</option>
            <option value="alto">Alto</option>
            <option value="critico">Crítico</option>
          </select>
        </div>
      </div>

      {/* Tabla de Auditoría */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            <tr>
              <th className="px-6 py-4">Evento / ID</th>
              <th className="px-6 py-4">Actor</th>
              <th className="px-6 py-4">Acción</th>
              <th className="px-6 py-4">Origen</th>
              <th className="px-6 py-4">Riesgo</th>
              <th className="px-6 py-4 text-right">Detalles</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {filteredLogs.length > 0 ? (
              filteredLogs.map((log) => (
                <tr key={log.id} className={cn(
                  "transition-colors group",
                  log.context.riskLevel === 'critico' ? "bg-rose-50/20 hover:bg-rose-50/40" : "hover:bg-slate-50"
                )}>
                  {/* Columna ID y Fecha */}
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="font-mono text-xs font-bold text-slate-700">{log.id}</span>
                      <span className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                        <Clock size={10}/> {new Date(log.timestamp).toLocaleString()}
                      </span>
                    </div>
                  </td>

                  {/* Columna Actor */}
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 border border-slate-200">
                        {log.actor.role === 'Guest' ? <Globe size={14}/> : <User size={14}/>}
                      </div>
                      <div>
                        <p className="font-bold text-slate-800 text-xs">{log.actor.name}</p>
                        <p className="text-[10px] text-slate-500">{log.actor.email}</p>
                      </div>
                    </div>
                  </td>

                  {/* Columna Acción */}
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      {getCategoryIcon(log.event.category)}
                      <div>
                        <p className="font-medium text-slate-700 text-xs">{log.event.action}</p>
                        <div className="mt-1">{getStatusIndicator(log.event.status)}</div>
                      </div>
                    </div>
                  </td>

                  {/* Columna Origen (IP) */}
                  <td className="px-6 py-4">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-1.5 text-xs font-mono text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded w-fit">
                        <Monitor size={10} className="text-slate-400"/> {log.context.ip}
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                        <MapPin size={10} className="text-slate-400"/> {log.context.location}
                      </div>
                    </div>
                  </td>

                  {/* Columna Riesgo */}
                  <td className="px-6 py-4">
                    <div className="flex flex-col gap-1 items-start">
                      {getRiskBadge(log.context.riskLevel)}
                      <span className="text-[9px] font-bold text-slate-400 ml-1">Score: {log.context.riskScore}/100</span>
                    </div>
                  </td>

                  {/* Botón Detalles */}
                  <td className="px-6 py-4 text-right">
                    <button 
                      onClick={() => openDetails(log)}
                      className="p-2 hover:bg-white border border-transparent hover:border-slate-200 rounded-lg text-slate-400 hover:text-blue-600 transition-all shadow-sm"
                    >
                      <Eye size={16} />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                  <div className="flex flex-col items-center gap-2">
                    <ShieldCheck size={32} className="opacity-20"/>
                    <p>No se encontraron eventos de seguridad.</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* --- DRAWER FORENSE (DETALLES TÉCNICOS) --- */}
      {isDrawerOpen && selectedLog && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-slate-900/20 backdrop-blur-sm transition-opacity" onClick={() => setIsDrawerOpen(false)} />
          
          <div className="relative w-full max-w-xl bg-white shadow-2xl h-full overflow-y-auto animate-in slide-in-from-right duration-300 flex flex-col">
            
            {/* Header Drawer */}
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-white sticky top-0 z-10">
              <div className="flex items-center gap-3">
                <div className={cn("p-2.5 rounded-xl border", 
                  selectedLog.context.riskLevel === 'critico' ? "bg-rose-50 border-rose-100 text-rose-600" : "bg-slate-50 border-slate-100 text-slate-600")}>
                  <ShieldAlert size={24}/>
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900">Reporte Forense</h3>
                  <p className="text-xs text-slate-500 font-mono">Evento ID: {selectedLog.id}</p>
                </div>
              </div>
              <button onClick={() => setIsDrawerOpen(false)} className="p-2 hover:bg-slate-50 rounded-full text-slate-400 transition-colors">
                <X size={20} />
              </button>
            </div>

            <div className="p-8 space-y-8">
              
              {/* Sección Principal */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Acción Registrada</p>
                  <p className="font-bold text-slate-800 text-sm">{selectedLog.event.action}</p>
                  <p className="text-xs text-slate-500 mt-1">Target: <span className="font-mono bg-white px-1 rounded border border-slate-200">{selectedLog.event.target}</span></p>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Resultado</p>
                  <div className="mt-1">{getStatusIndicator(selectedLog.event.status)}</div>
                  <div className="mt-2">{getRiskBadge(selectedLog.context.riskLevel)}</div>
                </div>
              </div>

              {/* Huella Digital */}
              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 border-b border-slate-100 pb-2">Huella Digital (Fingerprint)</h4>
                <div className="space-y-3">
                  <div className="flex justify-between items-center py-2 border-b border-slate-50">
                    <span className="text-sm text-slate-600 flex items-center gap-2"><Globe size={14}/> IP Address</span>
                    <span className="font-mono text-sm font-bold text-slate-800 bg-slate-100 px-2 py-1 rounded">{selectedLog.context.ip}</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-slate-50">
                    <span className="text-sm text-slate-600 flex items-center gap-2"><MapPin size={14}/> Geolocalización</span>
                    <span className="text-sm font-bold text-slate-800">{selectedLog.context.location}</span>
                  </div>
                  <div className="py-2">
                    <span className="text-sm text-slate-600 flex items-center gap-2 mb-1"><Monitor size={14}/> User Agent</span>
                    <p className="text-xs font-mono text-slate-500 break-all bg-slate-50 p-2 rounded border border-slate-100">
                      {selectedLog.context.userAgent}
                    </p>
                  </div>
                </div>
              </div>

              {/* RAW DATA (JSON) - Para los expertos */}
              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
                  <FileJson size={14}/> Metadata Técnica (JSON)
                </h4>
                <div className="bg-slate-900 rounded-xl p-4 overflow-hidden relative group">
                  <div className="absolute top-2 right-2 flex gap-1">
                    <div className="w-2.5 h-2.5 rounded-full bg-rose-500"></div>
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-500"></div>
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-500"></div>
                  </div>
                  <pre className="text-[10px] font-mono text-emerald-400 overflow-x-auto pt-4">
                    {JSON.stringify(selectedLog.metadata, null, 2)}
                  </pre>
                </div>
              </div>

              {/* Info Actor */}
              <div className="bg-blue-50 rounded-xl p-4 border border-blue-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-blue-600 font-bold border border-blue-100">
                    <User size={18}/>
                  </div>
                  <div>
                    <p className="font-bold text-slate-800 text-sm">Actor: {selectedLog.actor.name}</p>
                    <p className="text-xs text-blue-600">{selectedLog.actor.email}</p>
                  </div>
                </div>
                {selectedLog.context.riskLevel === 'critico' && (
                  <button className="px-3 py-1.5 bg-white border border-rose-200 text-rose-600 text-xs font-bold rounded-lg hover:bg-rose-50 transition-colors">
                    Bloquear IP
                  </button>
                )}
              </div>

            </div>

            {/* Footer */}
            <div className="p-6 border-t border-slate-100 bg-slate-50 mt-auto">
              <button className="w-full py-3 bg-white border border-slate-200 text-slate-700 rounded-xl text-sm font-bold hover:bg-slate-100 transition-all shadow-sm flex items-center justify-center gap-2">
                <Download size={16}/> Descargar Evidencia
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default AdminAuditoria;