import React, { useState, useEffect } from 'react';
import { 
  ArrowLeft, Power, PhoneOutgoing, Clock, UserCheck, 
  Bot, Activity, CheckCircle2, TrendingUp, Frown, Meh, Smile,
  BarChart3, FileText, Users, Search, Plus, Download,
  Filter, Edit2, Trash2, Save, X, AlertCircle, Database, Zap,
  Signal, DollarSign, BrainCircuit, HeartHandshake, PhoneMissed, Hourglass,
  Server, Wifi, Calendar, FileSpreadsheet, FileJson, FileCog,
  Info, AlertTriangle, Bug, Upload, ChevronLeft, ChevronRight
} from 'lucide-react';

// --- 1. DATOS DEL AGENTE ---
const DEFAULT_AGENT = {
  id: 'static-001',
  name: 'Agente Demo',
  role: 'Ventas y Soporte',
  status: 'Online',
  phone: '+52 55 1234 0000',
  calls: 85,
  model: 'GPT-4o',
  voiceId: 'Elena-V2',
  state: '55 (CDMX)',
  schedule: 'Lun-Vie 09:00 - 18:00',
  prompt: 'Eres un asistente experto en ventas inmobiliarias...'
};

// --- 2. DATOS DE CONTACTOS ---
const INITIAL_CONTACTS = [
  { id: 1, name: 'Carlos Fuentes', phone: '+52 55 1234 5678', status: 'Pendiente', lastContact: '-', sentiment: null, risk: 'Bajo' },
  { id: 2, name: 'Ana Morales', phone: '+52 33 9876 5432', status: 'Interesado', lastContact: '14:20 PM', sentiment: 'Feliz', risk: 'Medio' },
  { id: 3, name: 'Tecnologías SA', phone: '+52 81 1122 3344', status: 'Cliente', lastContact: 'Ayer', sentiment: 'Feliz', risk: 'Bajo' },
  { id: 4, name: 'Jorge Ruiz', phone: '+52 442 555 6666', status: 'No contesta', lastContact: '10 Oct', sentiment: null, risk: 'Alto' },
  { id: 5, name: 'Luisa Medina', phone: '+52 999 888 7777', status: 'Rechazo', lastContact: 'Hace 5 min', sentiment: 'Enojado', risk: 'Alto' },
  { id: 6, name: 'Pedro Pascal', phone: '+52 664 111 2222', status: 'Interesado', lastContact: 'Hoy 09:00', sentiment: 'Neutro', risk: 'Bajo' },
  { id: 7, name: 'Mario Bross', phone: '+52 55 9999 0000', status: 'Pendiente', lastContact: '-', sentiment: null, risk: 'Bajo' },
  { id: 8, name: 'Lucia Méndez', phone: '+52 33 1111 2222', status: 'Buzón', lastContact: 'Hace 1h', sentiment: null, risk: 'Medio' },
  // Más contactos de ejemplo para probar paginación...
  { id: 9, name: 'Cliente 9', phone: '+52 111 222 3333', status: 'Pendiente', lastContact: '-', sentiment: null, risk: 'Bajo' },
  { id: 10, name: 'Cliente 10', phone: '+52 111 222 3334', status: 'Interesado', lastContact: 'Hoy', sentiment: 'Feliz', risk: 'Bajo' },
  { id: 11, name: 'Cliente 11', phone: '+52 111 222 3335', status: 'Cliente', lastContact: 'Ayer', sentiment: 'Feliz', risk: 'Bajo' },
  { id: 12, name: 'Cliente 12', phone: '+52 111 222 3336', status: 'No contesta', lastContact: '10 Oct', sentiment: null, risk: 'Medio' },
  { id: 13, name: 'Cliente 13', phone: '+52 111 222 3337', status: 'Rechazo', lastContact: 'Hace 2h', sentiment: 'Enojado', risk: 'Alto' },
  { id: 14, name: 'Cliente 14', phone: '+52 111 222 3338', status: 'Buzón', lastContact: 'Hace 3h', sentiment: null, risk: 'Medio' },
  { id: 15, name: 'Cliente 15', phone: '+52 111 222 3339', status: 'Pendiente', lastContact: '-', sentiment: null, risk: 'Bajo' },
  { id: 16, name: 'Cliente 16', phone: '+52 111 222 3340', status: 'Interesado', lastContact: 'Hoy', sentiment: 'Neutro', risk: 'Bajo' },
  { id: 17, name: 'Cliente 17', phone: '+52 111 222 3341', status: 'Cliente', lastContact: 'Ayer', sentiment: 'Feliz', risk: 'Bajo' },
  { id: 18, name: 'Cliente 18', phone: '+52 111 222 3342', status: 'No contesta', lastContact: '5 Oct', sentiment: null, risk: 'Medio' },
  { id: 19, name: 'Cliente 19', phone: '+52 111 222 3343', status: 'Rechazo', lastContact: 'Hace 1d', sentiment: 'Neutro', risk: 'Medio' },
  { id: 20, name: 'Cliente 20', phone: '+52 111 222 3344', status: 'Buzón', lastContact: 'Hace 2d', sentiment: null, risk: 'Bajo' },
  { id: 21, name: 'Cliente 21', phone: '+52 111 222 3345', status: 'Pendiente', lastContact: '-', sentiment: null, risk: 'Bajo' },
  { id: 22, name: 'Cliente 22', phone: '+52 111 222 3346', status: 'Interesado', lastContact: 'Hoy', sentiment: 'Feliz', risk: 'Bajo' },
];

// --- 3. DATOS DE REPORTES Y LOGS ---
const REPORT_FILES = [
  { id: 1, name: 'Resumen_Mensual_Octubre.pdf', size: '2.4 MB', type: 'PDF', date: '01 Nov, 2023', source: 'Billing' },
  { id: 2, name: 'Call_Logs_Export.csv', size: '15 MB', type: 'CSV', date: '15 Oct, 2023', source: 'Database' },
  { id: 3, name: 'Latency_Report.json', size: '0.5 MB', type: 'JSON', date: '10 Oct, 2023', source: 'System' },
  { id: 4, name: 'Sentiment_Analysis_Oct.xlsx', size: '3.1 MB', type: 'XLSX', date: '05 Nov, 2023', source: 'Billing' },
  { id: 5, name: 'System_Health_Logs.csv', size: '8.2 MB', type: 'CSV', date: '02 Nov, 2023', source: 'System' },
];

const LOG_ENTRIES = [
  { level: 'INFO', message: 'Llamada entrante', timestamp: '10:32:45', source: 'sistema' },
  { level: 'WARN', message: 'Tiempo de espera elevado', timestamp: '10:31:22', source: 'sistema' },
  { level: 'ERROR', message: 'Error en base de datos', timestamp: '10:30:10', source: 'db' },
  { level: 'INFO', message: 'Llamada con Ana Morales finalizada', timestamp: '10:29:05', source: 'agente' },
  { level: 'INFO', message: 'Sentimiento detectado: Feliz', timestamp: '10:27:15', source: 'ia' },
];

interface AgentAnalyticsProps {
  agent?: any;
  onBack?: () => void;
  onToggleStatus?: (id: string) => void;
}

export const AgentAnalyticsDashboard = ({ 
  agent, 
  onBack = () => {}, 
  onToggleStatus = () => {} 
}: AgentAnalyticsProps) => {
  
  const currentAgent = agent || DEFAULT_AGENT;
  const isActive = currentAgent.status === 'Online';

  // --- ESTADOS INTERNOS ---
  const [activeTab, setActiveTab] = useState<'overview' | 'contacts' | 'reports'>('overview');
  const [dbSection, setDbSection] = useState<'all' | 'pending' | 'active' | 'failed'>('all');
  const [contacts, setContacts] = useState(INITIAL_CONTACTS);
  const [searchTerm, setSearchTerm] = useState('');
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<any>(null);
  const [currentCallContact, setCurrentCallContact] = useState<any>(null);
  
  // Estados para filtros de reportes
  const [reportSearch, setReportSearch] = useState('');
  const [reportTypeFilter, setReportTypeFilter] = useState<string>('all');
  const [reportSourceFilter, setReportSourceFilter] = useState<string>('all');
  
  // Estados para logs
  const [logLevelFilter, setLogLevelFilter] = useState<string>('all');
  const [logSearch, setLogSearch] = useState('');
  
  // Estado para importar CSV
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importData, setImportData] = useState<any[]>([]);
  const [importRaw, setImportRaw] = useState('');

  // Estados de paginación
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  // Simulación en Vivo
  const [liveLog, setLiveLog] = useState<{time: string, type: string, msg: string}[]>([]);
  const [currentSentiment, setCurrentSentiment] = useState<'Neutro' | 'Feliz' | 'Enojado'>('Neutro');

  // SIMULADOR DE ACTIVIDAD EN VIVO (sin referencias técnicas)
  useEffect(() => {
    if (!isActive) return;
    const interval = setInterval(() => {
      const sentiments: ('Neutro' | 'Feliz' | 'Enojado')[] = ['Neutro', 'Feliz', 'Enojado'];
      const randomSentiment = sentiments[Math.floor(Math.random() * sentiments.length)];
      
      // Seleccionar un contacto aleatorio para simular llamada
      if (contacts.length > 0) {
        const randomIndex = Math.floor(Math.random() * contacts.length);
        const randomContact = contacts[randomIndex];
        setCurrentCallContact(randomContact);
      }

      const messages = [
        { type: 'AUDIO', msg: 'Usuario hablando' },
        { type: 'IA', msg: 'Procesando respuesta...' },
        { type: 'SENTIMIENTO', msg: `Análisis: ${randomSentiment}` },
        { type: 'SISTEMA', msg: 'Actualizando base de datos' },
      ];
      
      const randomEvent = messages[Math.floor(Math.random() * messages.length)];
      if (randomEvent.type === 'SENTIMIENTO') setCurrentSentiment(randomSentiment);

      const newLog = { 
        time: new Date().toLocaleTimeString('en-US', { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" }), 
        type: randomEvent.type, 
        msg: randomEvent.msg 
      };
      setLiveLog(prev => [newLog, ...prev].slice(0, 8));
    }, 5000);
    return () => clearInterval(interval);
  }, [isActive, contacts]);

  // --- LÓGICA DE FILTRADO DE SECCIONES ---
  const getFilteredContacts = () => {
    let filtered = contacts.filter(c => 
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) || c.phone.includes(searchTerm)
    );

    if (dbSection === 'pending') {
      filtered = filtered.filter(c => c.status === 'Pendiente');
    } else if (dbSection === 'active') {
      filtered = filtered.filter(c => c.status === 'Interesado' || c.status === 'Cliente');
    } else if (dbSection === 'failed') {
      filtered = filtered.filter(c => c.status === 'No contesta' || c.status === 'Rechazo' || c.status === 'Buzón');
    }
    return filtered;
  };

  const currentContacts = getFilteredContacts();

  // Paginación
  const totalPages = Math.ceil(currentContacts.length / itemsPerPage);
  const paginatedContacts = currentContacts.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Reiniciar página cuando cambian filtros o búsqueda
  useEffect(() => {
    setCurrentPage(1);
  }, [dbSection, searchTerm]);

  // Reiniciar página cuando se agregan o eliminan contactos (para evitar páginas inválidas)
  useEffect(() => {
    setCurrentPage(1);
  }, [contacts.length]);

  // Filtrado de reportes
  const getFilteredReports = () => {
    return REPORT_FILES.filter(file => {
      const matchesSearch = file.name.toLowerCase().includes(reportSearch.toLowerCase());
      const matchesType = reportTypeFilter === 'all' || file.type === reportTypeFilter;
      const matchesSource = reportSourceFilter === 'all' || file.source === reportSourceFilter;
      return matchesSearch && matchesType && matchesSource;
    });
  };

  const filteredReports = getFilteredReports();

  // Filtrado de logs
  const getFilteredLogs = () => {
    return LOG_ENTRIES.filter(log => {
      const matchesLevel = logLevelFilter === 'all' || log.level === logLevelFilter;
      const matchesSearch = log.message.toLowerCase().includes(logSearch.toLowerCase()) || log.source.includes(logSearch.toLowerCase());
      return matchesLevel && matchesSearch;
    });
  };

  const filteredLogs = getFilteredLogs();

  // --- CRUD CONTACTOS ---
  const handleSaveContact = (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.target as HTMLFormElement);
    const status = formData.get('status') as string;
    let sentiment = formData.get('sentiment') as string | null;
    
    // Si el estado no admite humor, forzar null
    if (status === 'Pendiente' || status === 'No contesta' || status === 'Buzón') {
      sentiment = null;
    }

    const newContact = {
      id: editingContact ? editingContact.id : Date.now(),
      name: formData.get('name') as string,
      phone: formData.get('phone') as string,
      status: status,
      sentiment: sentiment,
      risk: 'Bajo',
      lastContact: editingContact ? editingContact.lastContact : '-'
    };

    if (editingContact) {
      setContacts(contacts.map(c => c.id === newContact.id ? { ...c, ...newContact } : c));
    } else {
      setContacts([...contacts, newContact]);
    }
    closeModal();
  };

  const deleteContact = (id: number) => {
    if(window.confirm('¿Eliminar registro permanentemente?')) setContacts(contacts.filter(c => c.id !== id));
  };

  const openEditModal = (contact: any) => { 
    setEditingContact(contact); 
    setIsContactModalOpen(true); 
  };
  
  const closeModal = () => { 
    setIsContactModalOpen(false); 
    setEditingContact(null); 
  };

  // --- IMPORTAR CSV ---
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const csv = event.target?.result as string;
      setImportRaw(csv);
      
      // Parseo simple: asumimos que la primera fila son encabezados
      const lines = csv.split('\n').filter(line => line.trim() !== '');
      const headers = lines[0].split(',').map(h => h.trim());
      
      const data = [];
      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',').map(v => v.trim());
        if (values.length === headers.length) {
          const obj: any = {};
          headers.forEach((header, index) => {
            obj[header] = values[index];
          });
          data.push(obj);
        }
      }
      setImportData(data);
    };
    reader.readAsText(file);
  };

  const handleImportConfirm = () => {
    // Convertir los datos importados al formato de contacto
    const newContacts = importData.map((item, index) => ({
      id: Date.now() + index,
      name: item.nombre || item.name || 'Sin nombre',
      phone: item.telefono || item.phone || '',
      status: item.estado || item.status || 'Pendiente',
      sentiment: item.sentimiento || item.sentiment || null,
      risk: item.riesgo || item.risk || 'Bajo',
      lastContact: item.ultimo_contacto || item.lastContact || '-'
    }));
    setContacts([...contacts, ...newContacts]);
    setIsImportModalOpen(false);
    setImportData([]);
    setImportRaw('');
  };

  // --- CONTADORES ---
  const getCounts = () => {
    const pending = contacts.filter(c => c.status === 'Pendiente').length;
    const active = contacts.filter(c => c.status === 'Interesado' || c.status === 'Cliente').length;
    const failed = contacts.filter(c => c.status === 'No contesta' || c.status === 'Rechazo' || c.status === 'Buzón').length;
    return { pending, active, failed, all: contacts.length };
  };
  const counts = getCounts();

  // --- RENDERIZADO DE FILAS ---
  const renderContactRow = (contact: any) => (
    <tr 
      key={contact.id} 
      className={`hover:bg-blue-50/30 transition-colors ${currentCallContact?.id === contact.id ? 'bg-blue-50/50 border-l-4 border-l-blue-500' : ''}`}
    >
      <td className="px-6 py-3">
        <div className="flex items-center gap-2">
          {currentCallContact?.id === contact.id && (
            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" title="En llamada ahora"></span>
          )}
          <div>
            <div className="font-bold text-slate-800">{contact.name}</div>
            <div className="text-xs text-slate-400 font-mono">{contact.phone}</div>
          </div>
        </div>
      </td>
      <td className="px-6 py-3">
        <div className="flex items-center gap-2">
          <StatusBadge status={contact.status} />
          {currentCallContact?.id === contact.id && (
            <span className="text-[8px] font-bold uppercase bg-blue-100 text-blue-600 px-1.5 py-0.5 rounded-full border border-blue-200">
              En llamada
            </span>
          )}
        </div>
      </td>
      <td className="px-6 py-3">
        <SentimentBadge sentiment={contact.sentiment} status={contact.status} />
      </td>
      <td className="px-6 py-3 text-xs text-slate-500">
        {contact.lastContact}
        {currentCallContact?.id === contact.id && (
          <span className="ml-2 text-[8px] text-green-600">(ahora)</span>
        )}
      </td>
      <td className="px-6 py-3 text-right">
        <div className="flex justify-end gap-2">
          <button 
            onClick={() => openEditModal(contact)} 
            className="p-1.5 hover:bg-white rounded border border-transparent hover:border-slate-200 text-slate-400 hover:text-blue-600"
            disabled={currentCallContact?.id === contact.id}
          >
            <Edit2 size={14} className={currentCallContact?.id === contact.id ? 'opacity-30' : ''} />
          </button>
          <button 
            onClick={() => deleteContact(contact.id)} 
            className="p-1.5 hover:bg-white rounded border border-transparent hover:border-slate-200 text-slate-400 hover:text-rose-600"
            disabled={currentCallContact?.id === contact.id}
          >
            <Trash2 size={14} className={currentCallContact?.id === contact.id ? 'opacity-30' : ''} />
          </button>
        </div>
      </td>
    </tr>
  );

  const GroupHeader = ({ title, count, icon, color }: any) => (
    <tr className="bg-slate-50/80">
      <td colSpan={5} className="px-6 py-2 text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <span className={`p-1 rounded-md bg-${color}-100 text-${color}-600`}>{icon}</span>
          <span>{title}</span>
          <span className="ml-2 text-slate-400 font-mono text-[10px]">{count} registros</span>
        </div>
      </td>
    </tr>
  );

  const renderContactsByGroup = () => {
    // Para la vista 'all', usamos los contactos paginados pero agrupados
    const pendingContacts = paginatedContacts.filter(c => c.status === 'Pendiente');
    const activeContacts = paginatedContacts.filter(c => c.status === 'Interesado' || c.status === 'Cliente');
    const failedContacts = paginatedContacts.filter(c => c.status === 'No contesta' || c.status === 'Rechazo' || c.status === 'Buzón');

    return (
      <>
        {pendingContacts.length > 0 && (
          <GroupHeader title="Por Gestionar" count={pendingContacts.length} icon={<Hourglass size={14} />} color="amber" />
        )}
        {pendingContacts.map(contact => renderContactRow(contact))}

        {activeContacts.length > 0 && (
          <GroupHeader title="Conversaciones" count={activeContacts.length} icon={<CheckCircle2 size={14} />} color="emerald" />
        )}
        {activeContacts.map(contact => renderContactRow(contact))}

        {failedContacts.length > 0 && (
          <GroupHeader title="Fallidas" count={failedContacts.length} icon={<PhoneMissed size={14} />} color="rose" />
        )}
        {failedContacts.map(contact => renderContactRow(contact))}
      </>
    );
  };

  // --- EXPORTAR REPORTE ---
  const handleExport = (format: 'xlsx' | 'csv') => {
    const data = [
      ['Fecha', 'Llamadas', 'Duración Promedio', 'Sentimiento Positivo'],
      ['2024-11-01', '45', '2:30', '78%'],
      ['2024-11-02', '52', '2:45', '82%'],
      ['2024-11-03', '38', '2:15', '75%'],
    ];
    
    let content = format === 'csv' 
      ? data.map(row => row.join(',')).join('\n')
      : data.map(row => row.join('\t')).join('\n');
    
    const blob = new Blob([content], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reporte_${new Date().toISOString().slice(0,10)}.${format === 'xlsx' ? 'xlsx' : 'csv'}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-50/50 p-4 md:p-6 animate-in fade-in duration-300 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* --- HEADER PRINCIPAL --- */}
        <header className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-4 w-full md:w-auto">
            <button onClick={onBack} className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-500 rounded-xl transition-colors">
              <ArrowLeft size={20} />
            </button>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">{currentAgent.name}</h1>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide border flex items-center gap-1.5 ${isActive ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                  <span className={`w-2 h-2 rounded-full ${isActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
                  {currentAgent.status}
                </span>
              </div>
              <div className="flex items-center gap-3 mt-1.5">
                <span className="text-xs font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">{currentAgent.phone}</span>
                <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100 flex items-center gap-1">
                  <Bot size={10} /> {currentAgent.model}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto">
            <button 
              onClick={() => onToggleStatus(currentAgent.id)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wide transition-all shadow-sm active:scale-95 ${isActive ? 'bg-white border-2 border-rose-100 text-rose-500 hover:bg-rose-50' : 'bg-slate-900 text-white hover:bg-slate-800'}`}
            >
              <Power size={16} strokeWidth={2.5} /> {isActive ? 'OFFLINE' : 'ONLINE'}
            </button>
          </div>
        </header>

        {/* --- NAVEGACIÓN TABS --- */}
        <div className="flex border-b border-slate-200 overflow-x-auto">
          <TabButton label="Monitor de Actividad" active={activeTab === 'overview'} onClick={() => setActiveTab('overview')} icon={<Activity size={16}/>} />
          <TabButton label="Base de Datos" active={activeTab === 'contacts'} onClick={() => setActiveTab('contacts')} icon={<Database size={16}/>} />
          <TabButton label="Reportes & Logs" active={activeTab === 'reports'} onClick={() => setActiveTab('reports')} icon={<FileText size={16}/>} />
        </div>

        {/* --- CONTENIDO: MONITOR EN VIVO & ACTIVIDAD --- */}
        {activeTab === 'overview' && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
            
            <div className="grid lg:grid-cols-3 gap-6">
              
              {/* COLUMNA IZQUIERDA: MONITOR EN VIVO */}
              <div className="lg:col-span-2 space-y-6">
                
                {/* Panel Oscuro: Monitor en Vivo (sin referencias técnicas) */}
                <div className="bg-[#0f172a] rounded-2xl p-6 text-white shadow-xl relative overflow-hidden flex flex-col justify-between min-h-[340px] border border-slate-800">
                  <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 pointer-events-none"></div>
                  <div className="absolute top-0 right-0 p-6 opacity-5"><BrainCircuit size={200} /></div>

                  {/* Header Monitor */}
                  <div className="relative z-10 flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`w-2 h-2 rounded-full animate-pulse shadow-[0_0_8px] ${
                          currentSentiment === 'Enojado' ? 'bg-rose-500 shadow-rose-500' :
                          currentSentiment === 'Feliz' ? 'bg-emerald-400 shadow-emerald-400' :
                          'bg-blue-400 shadow-blue-400'
                        }`}></span>
                        <h3 className="text-sm font-bold uppercase tracking-widest text-slate-300">
                          Monitor de Conversación
                        </h3>
                      </div>
                      <p className="text-xs text-slate-400 font-mono">Sesión activa</p>
                    </div>
                    
                    {/* BADGE DE SENTIMIENTO DINÁMICO */}
                    <div className={`px-4 py-2 rounded-xl border backdrop-blur-md flex items-center gap-3 transition-all duration-500 ${
                      currentSentiment === 'Enojado' ? 'bg-rose-500/10 border-rose-500/30 text-rose-400' :
                      currentSentiment === 'Feliz' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' :
                      'bg-blue-500/10 border-blue-500/30 text-blue-400'
                    }`}>
                      {currentSentiment === 'Enojado' && <Frown size={20} />}
                      {currentSentiment === 'Feliz' && <Smile size={20} />}
                      {currentSentiment === 'Neutro' && <Meh size={20} />}
                      <div className="flex flex-col">
                        <span className="text-[8px] font-black uppercase opacity-70">IA Sentiment</span>
                        <span className="text-xs font-black uppercase tracking-wide">{currentSentiment}</span>
                      </div>
                    </div>
                  </div>

                  {/* Onda de Audio Reactiva */}
                  <div className="relative z-10 my-6 flex items-center justify-center gap-1 h-14">
                    {[...Array(35)].map((_, i) => (
                      <div key={i} 
                        className={`w-1 rounded-full transition-all duration-300 ${
                          currentSentiment === 'Enojado' ? 'bg-rose-500' : 
                          currentSentiment === 'Feliz' ? 'bg-emerald-400' : 'bg-blue-500'
                        }`} 
                        style={{ 
                          height: isActive ? `${Math.random() * 100}%` : '10%',
                          animation: isActive ? `pulse 0.5s ease-in-out infinite ${i * 0.05}s` : 'none'
                        }} 
                      />
                    ))}
                  </div>

                  {/* Logs de Actividad (sin nombres técnicos) */}
                  <div className="relative z-10 bg-black/40 rounded-xl border border-white/5 p-3 h-32 overflow-hidden font-mono text-[10px] leading-relaxed">
                    <div className="flex justify-between text-slate-500 mb-2 uppercase font-bold tracking-wider px-1">
                      <span>Actividad Reciente</span>
                      <span>LOG</span>
                    </div>
                    <div className="flex flex-col-reverse gap-1">
                      {liveLog.map((log, i) => (
                        <div key={i} className="flex gap-3 text-slate-300 border-b border-white/5 pb-1 last:border-0">
                          <span className="text-slate-600 w-14">{log.time}</span>
                          <span className={`w-20 font-bold ${log.type === 'SENTIMIENTO' ? 'text-amber-400' : log.type === 'AUDIO' ? 'text-emerald-400' : 'text-blue-400'}`}>{log.type}</span>
                          <span className="truncate opacity-80">{log.msg}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Gráfico de Actividad */}
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                      <BarChart3 size={16} className="text-blue-600"/> Volumen de Llamadas
                    </h3>
                    <div className="flex items-center gap-2">
                        <span className="flex items-center gap-1 text-[10px] font-bold text-slate-500"><div className="w-2 h-2 rounded-full bg-blue-500"></div> Completadas</span>
                        <span className="flex items-center gap-1 text-[10px] font-bold text-slate-500"><div className="w-2 h-2 rounded-full bg-slate-200"></div> Perdidas</span>
                    </div>
                  </div>
                  
                  <div className="h-32 flex items-end gap-2">
                    {[65, 45, 80, 50, 90, 70, 85].map((h, i) => (
                      <div key={i} className="flex-1 flex flex-col gap-1 h-full justify-end group">
                        <div className="w-full bg-blue-500 rounded-sm hover:opacity-80 transition-all relative" style={{height: `${h}%`}}>
                             <div className="opacity-0 group-hover:opacity-100 absolute -top-6 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-[9px] px-1.5 py-0.5 rounded whitespace-nowrap">{h} calls</div>
                        </div>
                        <div className="w-full bg-slate-200 rounded-sm" style={{height: `${100-h}%`, maxHeight: '30%'}}></div>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between mt-2 text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                      <span>Lun</span><span>Mar</span><span>Mié</span><span>Jue</span><span>Vie</span><span>Sáb</span><span>Dom</span>
                  </div>
                </div>
              </div>

              {/* COLUMNA DERECHA: KPIs & INFO DEL AGENTE */}
              <div className="space-y-6">
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3 border-b border-slate-100 pb-2">Configuración del Agente</h3>
                  <div className="space-y-3">
                    <ConfigRow label="Modelo" value={currentAgent.model} />
                    <ConfigRow label="Voz" value={currentAgent.voiceId} />
                    <ConfigRow label="Teléfono" value={currentAgent.phone} />
                    <ConfigRow label="Horario" value={currentAgent.schedule} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <KpiCard title="Llamadas" value={currentAgent.calls} trend="+12%" icon={<PhoneOutgoing size={16}/>} />
                  <KpiCard title="Conexión" value="98%" trend="+1%" icon={<Signal size={16}/>} color="text-blue-600" />
                  <KpiCard title="Abandono" value="8%" trend="-2%" icon={<PhoneMissed size={16}/>} color="text-rose-600" />
                  <KpiCard title="Promedio" value="2m" icon={<Clock size={16}/>} color="text-amber-500" />
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <HeartHandshake size={14}/> Satisfacción (CSAT)
                  </h3>
                  <div className="space-y-4">
                    <div className="flex justify-between text-xs font-bold text-slate-700 mb-1"><span className="flex items-center gap-1"><Smile size={12} className="text-emerald-500"/> Positivo</span><span>65%</span></div>
                    <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mb-3"><div className="bg-emerald-500 h-full w-[65%]"></div></div>
                    <div className="flex justify-between text-xs font-bold text-slate-700 mb-1"><span className="flex items-center gap-1"><Frown size={12} className="text-rose-500"/> Negativo</span><span>10%</span></div>
                    <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden"><div className="bg-rose-500 h-full w-[10%]"></div></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* --- CONTENIDO: BASE DE DATOS POR SECCIONES (con importación CSV) --- */}
        {activeTab === 'contacts' && (
          <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
            
            {/* PANEL DE LLAMADA ACTUAL */}
            {currentCallContact && (
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <div>
                    <p className="text-xs font-bold text-blue-800 uppercase tracking-wider">Llamada en curso</p>
                    <p className="font-bold text-slate-800">{currentCallContact.name}</p>
                    <p className="text-xs text-slate-500">{currentCallContact.phone}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs bg-white px-2 py-1 rounded-full border border-blue-200 text-blue-600">
                    {currentCallContact.status}
                  </span>
                  <span className={`text-xs font-bold px-2 py-1 rounded-full ${
                    currentSentiment === 'Feliz' ? 'bg-emerald-100 text-emerald-700' :
                    currentSentiment === 'Enojado' ? 'bg-rose-100 text-rose-700' :
                    'bg-slate-100 text-slate-600'
                  }`}>
                    {currentSentiment}
                  </span>
                </div>
              </div>
            )}

            {/* BARRA DE FILTROS */}
            <div className="bg-white border border-slate-200 p-2 rounded-xl flex flex-wrap gap-1 w-fit shadow-sm">
              <button onClick={() => setDbSection('all')} className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors ${dbSection === 'all' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-50'}`}>
                Todos ({counts.all})
              </button>
              <button onClick={() => setDbSection('pending')} className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors flex items-center gap-2 ${dbSection === 'pending' ? 'bg-amber-100 text-amber-700' : 'text-slate-500 hover:bg-slate-50'}`}>
                <Hourglass size={12}/> Por Gestionar ({counts.pending})
              </button>
              <button onClick={() => setDbSection('active')} className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors flex items-center gap-2 ${dbSection === 'active' ? 'bg-emerald-100 text-emerald-700' : 'text-slate-500 hover:bg-slate-50'}`}>
                <CheckCircle2 size={12}/> Conversaciones ({counts.active})
              </button>
              <button onClick={() => setDbSection('failed')} className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors flex items-center gap-2 ${dbSection === 'failed' ? 'bg-rose-100 text-rose-700' : 'text-slate-500 hover:bg-slate-50'}`}>
                <PhoneMissed size={12}/> Fallidas ({counts.failed})
              </button>
            </div>

            {/* TABLA PRINCIPAL CON BOTONES DE IMPORTAR Y NUEVO */}
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-4 bg-slate-50/50">
                <div className="flex items-center gap-2">
                  <div className="bg-amber-100 p-1.5 rounded-lg text-amber-600"><Database size={18}/></div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm">Base de Datos</h3>
                    <p className="text-[10px] text-slate-500">{currentContacts.length} Registros</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <div className="relative w-full sm:w-64">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input 
                      type="text" 
                      placeholder="Buscar por nombre o teléfono..." 
                      value={searchTerm} 
                      onChange={(e) => setSearchTerm(e.target.value)} 
                      className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-blue-500"
                    />
                  </div>
                  <button 
                    onClick={() => setIsImportModalOpen(true)} 
                    className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-xs font-bold flex items-center gap-2 hover:bg-emerald-700 shadow-sm"
                  >
                    <Upload size={14} /> Importar CSV
                  </button>
                  <button 
                    onClick={() => { setEditingContact(null); setIsContactModalOpen(true); }} 
                    className="px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-bold flex items-center gap-2 hover:bg-slate-800 shadow-sm"
                  >
                    <Plus size={14} /> Nuevo
                  </button>
                </div>
              </div>

              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50 text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                  <tr>
                    <th className="px-6 py-3 border-b border-slate-200">Contacto</th>
                    <th className="px-6 py-3 border-b border-slate-200">Estado / Llamada</th>
                    <th className="px-6 py-3 border-b border-slate-200">Humor</th>
                    <th className="px-6 py-3 border-b border-slate-200">Último Contacto</th>
                    <th className="px-6 py-3 border-b border-slate-200 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="text-sm text-slate-700">
                  {currentContacts.length > 0 ? (
                    dbSection === 'all' ? renderContactsByGroup() : paginatedContacts.map(contact => renderContactRow(contact))
                  ) : (
                    <tr><td colSpan={5} className="px-6 py-12 text-center text-slate-400 text-sm">No hay registros en esta sección.</td></tr>
                  )}
                </tbody>
              </table>

              {/* PAGINACIÓN */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between px-6 py-3 border-t border-slate-200 bg-slate-50/50">
                  <p className="text-xs text-slate-500">
                    Mostrando {(currentPage - 1) * itemsPerPage + 1} - {Math.min(currentPage * itemsPerPage, currentContacts.length)} de {currentContacts.length} contactos
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                      disabled={currentPage === 1}
                      className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <span className="px-3 py-2 text-xs font-bold text-slate-700">
                      Página {currentPage} de {totalPages}
                    </span>
                    <button
                      onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                      disabled={currentPage === totalPages}
                      className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* --- CONTENIDO: REPORTES Y LOGS CON FILTROS --- */}
        {activeTab === 'reports' && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
            {/* Filtros de Reportes */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
                <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <FileText size={16} className="text-blue-600"/> Archivos Generados
                </h3>
                <div className="flex flex-wrap gap-3">
                  <div className="relative">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Buscar archivo..."
                      value={reportSearch}
                      onChange={(e) => setReportSearch(e.target.value)}
                      className="pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium w-48"
                    />
                  </div>
                  <select
                    value={reportTypeFilter}
                    onChange={(e) => setReportTypeFilter(e.target.value)}
                    className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium"
                  >
                    <option value="all">Todos los tipos</option>
                    <option value="PDF">PDF</option>
                    <option value="CSV">CSV</option>
                    <option value="JSON">JSON</option>
                    <option value="XLSX">XLSX</option>
                  </select>
                  <select
                    value={reportSourceFilter}
                    onChange={(e) => setReportSourceFilter(e.target.value)}
                    className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium"
                  >
                    <option value="all">Todas las fuentes</option>
                    <option value="Billing">Billing</option>
                    <option value="Database">Database</option>
                    <option value="System">System</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Lista de Reportes */}
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
              {filteredReports.length > 0 ? (
                filteredReports.map((file) => (
                  <div key={file.id} className="flex items-center justify-between p-5 border-b border-slate-50 last:border-0 hover:bg-slate-50 transition-colors group">
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-xs font-black ${
                        file.type === 'PDF' ? 'bg-rose-100 text-rose-600' : 
                        file.type === 'JSON' ? 'bg-amber-50 text-amber-600' : 
                        file.type === 'CSV' ? 'bg-emerald-50 text-emerald-600' :
                        'bg-blue-50 text-blue-600'
                      }`}>
                        {file.type === 'PDF' && <FileText size={18} />}
                        {file.type === 'JSON' && <FileJson size={18} />}
                        {file.type === 'CSV' && <FileCog size={18} />}
                        {file.type === 'XLSX' && <FileSpreadsheet size={18} />}
                      </div>
                      <div>
                        <p className="font-bold text-slate-700 text-sm group-hover:text-blue-600 transition-colors">{file.name}</p>
                        <p className="text-xs text-slate-400 mt-0.5 flex gap-2">
                          <span>{file.date}</span> • <span>{file.size}</span> • <span className="font-semibold text-slate-500">{file.source}</span>
                        </p>
                      </div>
                    </div>
                    <button className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all border border-transparent hover:border-blue-100">
                      <Download size={18} />
                    </button>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-slate-400">No se encontraron archivos con esos filtros.</div>
              )}
            </div>

            {/* Panel de Logs con Filtros */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between mb-4">
                <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <Activity size={16} className="text-blue-600"/> Logs del Sistema
                </h3>
                <div className="flex flex-wrap gap-3">
                  <div className="relative">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Buscar en logs..."
                      value={logSearch}
                      onChange={(e) => setLogSearch(e.target.value)}
                      className="pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium w-48"
                    />
                  </div>
                  <select
                    value={logLevelFilter}
                    onChange={(e) => setLogLevelFilter(e.target.value)}
                    className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium"
                  >
                    <option value="all">Todos los niveles</option>
                    <option value="INFO">INFO</option>
                    <option value="WARN">WARN</option>
                    <option value="ERROR">ERROR</option>
                  </select>
                </div>
              </div>
              <div className="bg-slate-50 rounded-xl p-4 font-mono text-xs max-h-80 overflow-y-auto">
                {filteredLogs.length > 0 ? (
                  filteredLogs.map((log, idx) => (
                    <div key={idx} className="flex gap-3 py-1 border-b border-slate-200/50 last:border-0">
                      <span className="text-slate-400 w-16">{log.timestamp}</span>
                      <span className={`w-14 font-bold ${
                        log.level === 'ERROR' ? 'text-rose-600' :
                        log.level === 'WARN' ? 'text-amber-600' :
                        'text-emerald-600'
                      }`}>{log.level}</span>
                      <span className="text-slate-700">{log.message}</span>
                      <span className="text-slate-400 ml-auto text-[9px] uppercase">{log.source}</span>
                    </div>
                  ))
                ) : (
                  <div className="text-center text-slate-400 py-4">No hay logs que coincidan.</div>
                )}
              </div>
            </div>

            {/* Exportar Reporte */}
            <div className="bg-slate-900 rounded-2xl p-6 text-white shadow-lg relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-10"><FileSpreadsheet size={120} /></div>
              <div>
                <h4 className="font-bold text-lg mb-1">Exportar Data</h4>
                <p className="text-slate-400 text-xs mb-6">Genera reportes de KPIs en formato Excel o CSV.</p>
                <div className="flex gap-3 relative z-10">
                  <button
                    onClick={() => handleExport('xlsx')}
                    className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs transition-colors shadow-lg shadow-emerald-900/50 flex items-center justify-center gap-2"
                  >
                    <FileSpreadsheet size={14} /> EXCEL (.xlsx)
                  </button>
                  <button
                    onClick={() => handleExport('csv')}
                    className="flex-1 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs transition-colors shadow-lg shadow-blue-900/50 flex items-center justify-center gap-2"
                  >
                    <FileCog size={14} /> CSV
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* MODAL AGREGAR/EDITAR CONTACTO (CORREGIDO) */}
      {isContactModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl relative animate-in zoom-in-95">
            <button onClick={closeModal} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"><X size={20}/></button>
            <h3 className="text-xl font-black text-slate-900 mb-6">{editingContact ? 'Editar Registro' : 'Nuevo Registro'}</h3>
            
            {/* Usamos una función autoejecutable para tener estado local dentro del modal */}
            {(() => {
              // Estado local para el status seleccionado
              const [selectedStatus, setSelectedStatus] = useState(editingContact?.status || 'Pendiente');
              
              const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
                setSelectedStatus(e.target.value);
              };

              return (
                <form onSubmit={handleSaveContact} className="space-y-4">
                  <input 
                    name="name" 
                    defaultValue={editingContact?.name} 
                    required 
                    placeholder="Nombre completo" 
                    className="w-full border p-3 rounded-lg text-sm focus:ring-2 focus:ring-blue-200 outline-none"
                  />
                  <input 
                    name="phone" 
                    defaultValue={editingContact?.phone} 
                    required 
                    placeholder="Teléfono (ej. +52 55 1234 5678)" 
                    className="w-full border p-3 rounded-lg text-sm focus:ring-2 focus:ring-blue-200 outline-none"
                  />
                  
                  <div className="grid grid-cols-2 gap-4">
                    <select 
                      name="status" 
                      value={selectedStatus}
                      onChange={handleStatusChange}
                      className="w-full border p-3 rounded-lg text-sm focus:ring-2 focus:ring-blue-200 outline-none"
                    >
                      <option value="Pendiente">📌 Pendiente</option>
                      <option value="Interesado">💚 Interesado</option>
                      <option value="Cliente">🏆 Cliente</option>
                      <option value="No contesta">📞 No contesta</option>
                      <option value="Buzón">📢 Buzón</option>
                      <option value="Rechazo">❌ Rechazo</option>
                    </select>

                    {/* Campo de humor: solo visible si el estado implica interacción */}
                    {selectedStatus !== 'Pendiente' && 
                     selectedStatus !== 'No contesta' && 
                     selectedStatus !== 'Buzón' && (
                      
                      <select 
                        name="sentiment" 
                        defaultValue={editingContact?.sentiment || 'Neutro'} 
                        className="w-full border p-3 rounded-lg text-sm focus:ring-2 focus:ring-blue-200 outline-none"
                      >
                        {/* Opciones según el estado */}
                        {selectedStatus === 'Rechazo' ? (
                          // Para rechazo, solo opciones negativas/neutras
                          <>
                            <option value="Neutro">😐 Neutro</option>
                            <option value="Enojado">😠 Enojado</option>
                          </>
                        ) : (
                          // Para Interesado/Cliente, todas las opciones
                          <>
                            <option value="Feliz">😊 Feliz</option>
                            <option value="Neutro">😐 Neutro</option>
                            <option value="Enojado">😠 Enojado</option>
                          </>
                        )}
                      </select>
                    )}
                  </div>

                  {/* Mensaje informativo cuando el humor está oculto */}
                  {(selectedStatus === 'Pendiente' || 
                    selectedStatus === 'No contesta' || 
                    selectedStatus === 'Buzón') && (
                    <div className="text-xs text-slate-500 bg-slate-50 p-2 rounded-lg flex items-center gap-2">
                      <Info size={14} className="text-blue-500" />
                      <span>
                        {selectedStatus === 'Pendiente' && 'No se registra humor hasta que haya una conversación.'}
                        {selectedStatus === 'No contesta' && 'No hubo contacto, no se puede evaluar humor.'}
                        {selectedStatus === 'Buzón' && 'Se dejó mensaje, pero sin interacción directa.'}
                      </span>
                    </div>
                  )}

                  <button 
                    type="submit" 
                    className="w-full bg-slate-900 text-white py-3 rounded-xl font-bold text-sm hover:bg-slate-800 transition-colors"
                  >
                    {editingContact?.id ? 'Actualizar' : 'Guardar'} Contacto
                  </button>
                </form>
              );
            })()}
          </div>
        </div>
      )}

      {/* MODAL IMPORTAR CSV */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-2xl p-6 shadow-2xl relative animate-in zoom-in-95">
            <button onClick={() => setIsImportModalOpen(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"><X size={20}/></button>
            <h3 className="text-xl font-black text-slate-900 mb-6">Importar Contactos desde CSV</h3>
            
            <div className="mb-4">
              <label className="block text-xs font-bold text-slate-500 mb-2">Seleccionar archivo CSV</label>
              <input 
                type="file" 
                accept=".csv" 
                onChange={handleFileUpload}
                className="block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200"
              />
              <p className="text-[10px] text-slate-400 mt-1">Formato esperado: nombre, teléfono, estado, sentimiento, último_contacto (opcional)</p>
            </div>

            {importData.length > 0 && (
              <div className="mb-4">
                <h4 className="text-sm font-bold text-slate-700 mb-2">Vista previa ({importData.length} registros)</h4>
                <div className="max-h-60 overflow-y-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50">
                      <tr>
                        {Object.keys(importData[0]).map(key => (
                          <th key={key} className="px-2 py-1 text-left uppercase text-[8px] font-bold text-slate-500">{key}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {importData.slice(0, 5).map((item, idx) => (
                        <tr key={idx} className="border-t border-slate-100">
                          {Object.values(item).map((val: any, i) => (
                            <td key={i} className="px-2 py-1 text-slate-600">{val}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {importData.length > 5 && (
                    <p className="text-center text-[8px] text-slate-400 py-1">... y {importData.length - 5} más</p>
                  )}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button 
                onClick={() => setIsImportModalOpen(false)} 
                className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button 
                onClick={handleImportConfirm} 
                disabled={importData.length === 0}
                className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Importar {importData.length} contactos
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// --- SUBCOMPONENTES ESTILIZADOS ---

const TabButton = ({ label, active, onClick, icon }: any) => (
  <button onClick={onClick} className={`flex items-center gap-2 px-6 py-4 text-xs font-bold uppercase tracking-wide border-b-2 transition-all whitespace-nowrap ${active ? 'border-blue-600 text-blue-600 bg-blue-50/50' : 'border-transparent text-slate-400 hover:text-slate-600 hover:bg-slate-50'}`}>{icon} {label}</button>
);

const KpiCard = ({ title, value, trend, icon, color, sub }: any) => (
  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-start justify-between cursor-default hover:border-blue-200 transition-colors">
    <div>
      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{title}</p>
      <div className="flex items-baseline gap-1"><h4 className="text-2xl font-black text-slate-900">{value}</h4>{sub && <span className="text-xs font-bold text-slate-400">{sub}</span>}</div>
      {trend && <p className={`text-[10px] font-bold mt-1 ${trend.includes('+') ? 'text-emerald-600' : 'text-rose-500'}`}>{trend} vs periodo ant.</p>}
    </div>
    <div className={`p-3 rounded-xl ${color ? `bg-${color.split('-')[1]}-50 ${color}` : 'bg-slate-100 text-slate-500'}`}>{icon}</div>
  </div>
);

const ConfigRow = ({ label, value }: any) => (
  <div className="flex justify-between items-center text-xs border-b border-slate-50 pb-2 last:border-0"><span className="text-slate-500 font-medium">{label}</span><span className="font-bold text-slate-800">{value}</span></div>
);

const StatusBadge = ({ status }: { status: string }) => {
  let styles = "bg-slate-100 text-slate-600 border-slate-200";
  if (status === 'Interesado' || status === 'Cliente') styles = "bg-emerald-100 text-emerald-700 border-emerald-200";
  if (status === 'No contesta' || status === 'Rechazo' || status === 'Buzón') styles = "bg-rose-50 text-rose-600 border-rose-200";
  if (status === 'Pendiente') styles = "bg-amber-50 text-amber-600 border-amber-200";
  return <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase border ${styles}`}>{status}</span>;
};

const SentimentBadge = ({ sentiment, status }: { sentiment: string | null, status: string }) => {
  if (status === 'Pendiente') return <span className="flex items-center gap-1 text-[10px] font-bold text-slate-400 bg-slate-50 px-2 py-1 rounded border border-slate-100"><Hourglass size={12}/> En Espera</span>;
  if (status === 'No contesta' || status === 'Buzón') return <span className="flex items-center gap-1 text-[10px] font-bold text-slate-400 bg-slate-50 px-2 py-1 rounded border border-slate-100"><PhoneMissed size={12}/> Sin Contacto</span>;
  if (sentiment === 'Enojado') return <span className="flex items-center gap-1 text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-1 rounded border border-rose-100"><Frown size={12}/> Enojado</span>;
  if (sentiment === 'Feliz') return <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded border border-emerald-100"><Smile size={12}/> Feliz</span>;
  return <span className="flex items-center gap-1 text-[10px] font-bold text-blue-500 bg-blue-50 px-2 py-1 rounded border border-blue-100"><Meh size={12}/> Neutro</span>;
};