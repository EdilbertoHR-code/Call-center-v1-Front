import React, { useState } from 'react';
import { 
  FileText, Download, Calendar, 
  Bot, DollarSign, Smile, ArrowRight, 
  FileSpreadsheet, Loader2, CheckCircle2,
  Users, Target, History, ChevronDown, 
  Search, Filter, Briefcase
} from 'lucide-react';

// --- CONFIGURACIÓN DE REPORTES ---
const CLIENT_REPORTS = [
  { 
    id: 'sales-conversion', 
    name: 'Conversión y Ventas', 
    desc: 'Análisis de llamadas que resultaron en citas agendadas o cierres exitosos.', 
    icon: <Target size={18}/>,
    fields: ['Fecha', 'Agente', 'Cliente', 'Resultado', 'Valor']
  },
  { 
    id: 'customer-satisfaction', 
    name: 'Satisfacción del Cliente', 
    desc: 'Resumen detallado del sentimiento y experiencia del usuario (NPS/CSAT).', 
    icon: <Smile size={18}/>,
    fields: ['ID_Llamada', 'Humor', 'Calificación', 'Feedback']
  },
  { 
    id: 'agent-efficiency', 
    name: 'Productividad de Agentes', 
    desc: 'Métricas de rendimiento por cada asistente virtual activo.', 
    icon: <Briefcase size={18}/>,
    fields: ['Asistente', 'Llamadas', 'Minutos', 'Tasa_Cierre']
  },
  { 
    id: 'operational-history', 
    name: 'Historial Operativo', 
    desc: 'Listado completo de todas las interacciones realizadas.', 
    icon: <History size={18}/>,
    fields: ['Fecha_Hora', 'Número', 'Duración', 'Estado']
  },
];

// --- MOCK DE AGENTES ---
const MOCK_AGENTS = [
  { id: 'all', name: 'Todos los Agentes' },
  { id: 'AI-001', name: 'Elena Soporte' },
  { id: 'AI-002', name: 'Antonio Ventas' },
  { id: 'AI-003', name: 'Clara CRM' },
];

export const ReportGenerator = () => {
  const [selectedReport, setSelectedReport] = useState('sales-conversion');
  const [selectedAgent, setSelectedAgent] = useState('all');
  const [dateRange, setDateRange] = useState('Ultimos 30 días');
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [downloads, setDownloads] = useState<any[]>([]);

  const handleGenerate = () => {
    setIsGenerating(true);
    setProgress(0);
    
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          const agentName = MOCK_AGENTS.find(a => a.id === selectedAgent)?.name;
          const newFile = {
            id: Date.now(),
            name: `Reporte_${selectedReport.split('-')[0]}_${agentName?.replace(' ', '_')}_${new Date().getTime().toString().slice(-4)}.xlsx`,
            date: new Date().toLocaleDateString(),
            details: `${agentName} • ${dateRange}`,
            size: '1.4 MB',
            status: 'Completado'
          };
          setDownloads([newFile, ...downloads]);
          setIsGenerating(false);
          return 100;
        }
        return prev + 10;
      });
    }, 150);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-6xl mx-auto p-4 md:p-0">
      
      {/* 1. SECCIÓN DE FILTROS GLOBALES */}
      <header className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <FileSpreadsheet className="text-blue-600" size={24} /> Generador de Reportes
            </h1>
            <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mt-1">Configura los parámetros de exportación</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-slate-50 pt-6">
          {/* Filtro de Agente */}
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Seleccionar Agente</label>
            <div className="relative group">
              <Users className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
              <select 
                value={selectedAgent}
                onChange={(e) => setSelectedAgent(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-blue-500 appearance-none cursor-pointer"
              >
                {MOCK_AGENTS.map(agent => (
                  <option key={agent.id} value={agent.id}>{agent.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Filtro de Fecha */}
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Rango de Fecha</label>
            <div className="relative group">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
              <select 
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-blue-500 appearance-none cursor-pointer"
              >
                <option>Hoy</option>
                <option>Últimos 7 días</option>
                <option>Ultimos 30 días</option>
                <option>Año Fiscal 2026</option>
              </select>
            </div>
          </div>

          {/* Estado de Plan (Informativo pequeño) */}
          <div className="hidden md:flex items-center justify-end">
            <div className="bg-blue-50 border border-blue-100 p-3 rounded-2xl flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-blue-600 shadow-sm">
                <Bot size={16} />
              </div>
              <div>
                <p className="text-[10px] font-black text-blue-800 uppercase tracking-tighter leading-none">Capacidad IA</p>
                <p className="text-[9px] font-bold text-blue-600 mt-1">Sincronizado con Firebase</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* 2. GRID DE TIPOS Y ACCIÓN */}
      <div className="grid lg:grid-cols-12 gap-6">
        
        {/* PANEL IZQUIERDO: TIPOS DE REPORTE */}
        <div className="lg:col-span-8 grid md:grid-cols-2 gap-4">
          {CLIENT_REPORTS.map((report) => (
            <button 
              key={report.id}
              onClick={() => setSelectedReport(report.id)}
              className={`p-5 rounded-3xl border-2 text-left transition-all relative group ${
                selectedReport === report.id 
                  ? 'border-blue-600 bg-blue-50/30 shadow-md' 
                  : 'border-slate-100 bg-white hover:border-slate-200 shadow-sm'
              }`}
            >
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center mb-3 ${
                selectedReport === report.id ? 'bg-blue-600 text-white shadow-lg' : 'bg-slate-50 text-slate-500'
              }`}>
                {report.icon}
              </div>
              <h3 className="font-bold text-slate-900 text-sm tracking-tight">{report.name}</h3>
              <p className="text-[11px] text-slate-400 font-medium leading-relaxed mt-1">{report.desc}</p>
              
              <div className="flex flex-wrap gap-1 mt-4 opacity-40">
                {report.fields.map(f => (
                  <span key={f} className="text-[7px] font-black bg-slate-200 px-1.5 py-0.5 rounded uppercase text-slate-600">
                    {f}
                  </span>
                ))}
              </div>
            </button>
          ))}
        </div>

        {/* PANEL DERECHO: GENERADOR */}
        <div className="lg:col-span-4">
          <div className="bg-slate-900 rounded-[2.5rem] p-8 text-white shadow-2xl flex flex-col justify-between h-full relative overflow-hidden border border-slate-800">
            <div className="absolute top-0 right-0 p-8 opacity-5"><FileText size={120} /></div>
            
            <div className="relative z-10 text-center">
              <h3 className="text-[9px] font-black text-blue-400 uppercase tracking-[0.3em] mb-10">Data Engine v2.0</h3>
              
              {isGenerating ? (
                <div className="space-y-4 py-4 animate-in zoom-in-95">
                  <Loader2 className="animate-spin text-blue-500 mx-auto" size={40} />
                  <div>
                    <p className="font-black text-sm uppercase tracking-widest">Generando .XLSX</p>
                    <p className="text-[10px] text-slate-500 mt-1 font-mono uppercase tracking-widest">{progress}% Completado</p>
                  </div>
                  <div className="w-full bg-white/5 h-1 rounded-full overflow-hidden mt-6">
                    <div className="h-full bg-blue-500 transition-all duration-300" style={{ width: `${progress}%` }} />
                  </div>
                </div>
              ) : (
                <div className="space-y-4 py-4">
                  <div className="w-12 h-12 bg-blue-600/20 rounded-2xl mx-auto flex items-center justify-center text-blue-500 border border-blue-500/20">
                    <Download size={24} />
                  </div>
                  <p className="font-black text-sm uppercase tracking-widest">Listo para Exportar</p>
                  <p className="text-[10px] text-slate-500 leading-relaxed px-6">
                    Los datos serán procesados y empaquetados en un archivo de Excel compatible.
                  </p>
                </div>
              )}
            </div>

            <button 
              onClick={handleGenerate}
              disabled={isGenerating}
              className="w-full py-4 mt-8 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl shadow-blue-900/40 transition-all flex items-center justify-center gap-2 relative z-10 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
            >
              {isGenerating ? 'Compilando...' : 'Descargar Reporte Excel'} <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* 3. HISTORIAL DE REPORTE */}
      <div className="bg-white border border-slate-200 rounded-[2.5rem] p-8 shadow-sm">
        <div className="flex justify-between items-center mb-8 border-b border-slate-50 pb-4">
          <h3 className="font-black text-slate-800 text-sm uppercase tracking-widest flex items-center gap-2">
            <History size={16} className="text-slate-400" /> Descargas Recientes
          </h3>
          <button className="text-[10px] font-bold text-slate-400 hover:text-rose-500 transition-colors uppercase tracking-widest">Limpiar todo</button>
        </div>

        <div className="space-y-3">
          {downloads.length > 0 ? (
            downloads.map((file) => (
              <div key={file.id} className="flex items-center justify-between p-4 rounded-2xl border border-slate-50 bg-slate-50/50 hover:bg-white hover:shadow-xl hover:shadow-slate-200/50 transition-all group animate-in slide-in-from-top-2">
                <div className="flex items-center gap-5">
                  <div className="w-10 h-10 rounded-xl bg-white border border-slate-100 text-emerald-600 flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                    <FileSpreadsheet size={20} />
                  </div>
                  <div>
                    <p className="font-black text-slate-800 text-xs">{file.name}</p>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">{file.date}</span>
                      <span className="text-[9px] font-black text-blue-500 uppercase tracking-tighter">{file.details}</span>
                      <span className="text-[9px] font-black text-slate-300 uppercase tracking-tighter">{file.size}</span>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-700 rounded-lg text-[8px] font-black uppercase">
                    <CheckCircle2 size={10} /> {file.status}
                  </div>
                  <button className="p-3 bg-white border border-slate-200 text-blue-600 rounded-xl hover:bg-blue-600 hover:text-white transition-all shadow-sm active:scale-90">
                    <Download size={18} />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="py-20 text-center flex flex-col items-center justify-center border-2 border-dashed border-slate-50 rounded-[2.5rem] bg-slate-50/30">
               <FileText size={32} className="text-slate-200 mb-3" />
               <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">No hay archivos para descargar</p>
            </div>
          )}
        </div>
      </div>

    </div>
  );
};