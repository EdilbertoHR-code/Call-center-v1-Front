import React, { useState, useEffect } from 'react';
import { 
  FileText, Download, Calendar, 
  Bot, Smile, ArrowRight, 
  FileSpreadsheet, Loader2, CheckCircle2,
  Users, Target, History, Briefcase, Eye, TableProperties,
  Clock, BarChart3, ChevronRight,ChevronDown
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { api } from '../../../config/api'; 
import { useUser } from '@clerk/clerk-react';

const CLIENT_REPORTS = [
  { 
    id: 'sales-conversion', 
    name: 'Conversión y Ventas', 
    desc: 'Análisis de llamadas que resultaron en citas agendadas o interés alto.', 
    icon: <Target size={18}/>,
  },
  { 
    id: 'customer-satisfaction', 
    name: 'Satisfacción del Cliente', 
    desc: 'Resumen detallado del sentimiento y la experiencia del usuario.', 
    icon: <Smile size={18}/>,
  },
  { 
    id: 'agent-efficiency', 
    name: 'Productividad de Agentes', 
    desc: 'Métricas de rendimiento, duraciones, tiempos y cierres de llamada.', 
    icon: <Briefcase size={18}/>,
  },
  { 
    id: 'operational-history', 
    name: 'Historial Operativo', 
    desc: 'Listado completo de todas las interacciones con todos los detalles.', 
    icon: <History size={18}/>,
  },
];

export const ReportGenerator = () => {
  const { user } = useUser();
  const [selectedReport, setSelectedReport] = useState('sales-conversion');
  const [selectedAgent, setSelectedAgent] = useState('all');
  const [dateRange, setDateRange] = useState('30dias');
  
  const [agentsList, setAgentsList] = useState<{id: string, name: string}[]>([]);
  const [isFetching, setIsFetching] = useState(false);
  
  const [previewData, setPreviewData] = useState<any[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [downloads, setDownloads] = useState<any[]>([]);

  // Estados para métricas rápidas de la vista previa
  const [previewStats, setPreviewStats] = useState({ total: 0, citas: 0, minutos: 0 });

  useEffect(() => {
    const fetchAgents = async () => {
      if (!user?.id) return;
      try {
        const res = await api.get(`/agentes/company/dashboard?userId=${user.id}`);
        if (res.data.success && res.data.agentes) {
          setAgentsList(res.data.agentes.map((a: any) => ({ id: a.id, name: a.name })));
        }
      } catch (error) {
        console.error("Error cargando agentes:", error);
      }
    };
    fetchAgents();
  }, [user?.id]);

  useEffect(() => {
    setPreviewData([]);
    setColumns([]);
    setPreviewStats({ total: 0, citas: 0, minutos: 0 });
  }, [selectedReport, selectedAgent, dateRange]);

  const handleLoadPreview = async () => {
    if (!user?.id) return;
    setIsFetching(true);
    setPreviewData([]);
    
    try {
      const res = await api.get(`/agentes/reportes/exportar`, {
        params: {
          userId: user.id,
          reportType: selectedReport,
          agentId: selectedAgent,
          dateRange: dateRange
        }
      });

      const data = res.data.data;
      if (!data || data.length === 0) {
        alert("No hay datos para exportar con los filtros seleccionados.");
        setIsFetching(false);
        return;
      }

      setPreviewData(data);
      setColumns(Object.keys(data[0]));

      // Calcular estadísticas rápidas
      let sumMinutos = 0;
      let countCitas = 0;
      data.forEach((row: any) => {
        if (row['Duración (Minutos)']) sumMinutos += parseFloat(row['Duración (Minutos)']);
        if ((row['Cita Agendada'] || '').includes('SÍ') || (row['Conversión (Cita)'] || '').includes('SÍ')) countCitas++;
      });

      setPreviewStats({
        total: data.length,
        citas: countCitas,
        minutos: parseFloat(sumMinutos.toFixed(1))
      });

    } catch (error) {
      console.error("Error cargando vista previa:", error);
      alert("Hubo un error al cargar los datos.");
    } finally {
      setIsFetching(false);
    }
  };

  const handleDownloadExcel = () => {
    if (previewData.length === 0) return;

    try {
      const worksheet = XLSX.utils.json_to_sheet(previewData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Reporte_Agentes");

      const colWidths = columns.map(key => ({ wch: Math.max(key.length, 15) + 5 }));
      worksheet['!cols'] = colWidths;

      const agentName = selectedAgent === 'all' ? 'Todos' : agentsList.find(a => a.id === selectedAgent)?.name?.substring(0, 10) || 'Agente';
      const fileName = `Reporte_${selectedReport}_${agentName}_${new Date().getTime().toString().slice(-4)}.xlsx`;

      XLSX.writeFile(workbook, fileName);

      const newFile = {
        id: Date.now(),
        name: fileName,
        date: new Date().toLocaleString('es-MX'),
        details: `${agentName} • ${previewData.length} registros`,
        status: 'Completado'
      };
      setDownloads([newFile, ...downloads]);

    } catch (error) {
      console.error("Error generando Excel:", error);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-6xl mx-auto p-4 md:p-0 mb-10">
      
      {/* 1. SECCIÓN DE FILTROS GLOBALES */}
      <header className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6 relative overflow-hidden">
        <div className="absolute -right-10 -top-10 opacity-5 pointer-events-none">
          <FileSpreadsheet size={150} />
        </div>
        
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <FileSpreadsheet className="text-blue-600" size={24} /> Exportación de Datos
          </h1>
          <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mt-1">Generador de reportes inteligentes en Excel</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 border-t border-slate-100 pt-6 relative z-10">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Filtro por Agente</label>
            <div className="relative group">
              <Bot className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-500" size={16} />
              <select 
                value={selectedAgent}
                onChange={(e) => setSelectedAgent(e.target.value)}
                className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold text-slate-700 outline-none focus:border-blue-400 focus:bg-white transition-all appearance-none cursor-pointer shadow-sm"
              >
                <option value="all">Todos los Agentes Activos</option>
                {agentsList.map(agent => (
                  <option key={agent.id} value={agent.id}>{agent.name}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Rango de Fecha</label>
            <div className="relative group">
              <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-500" size={16} />
              <select 
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold text-slate-700 outline-none focus:border-blue-400 focus:bg-white transition-all appearance-none cursor-pointer shadow-sm"
              >
                <option value="hoy">Llamadas de Hoy</option>
                <option value="7dias">Últimos 7 días</option>
                <option value="30dias">Últimos 30 días</option>
                <option value="todo">Histórico Completo (Todo)</option>
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
            </div>
          </div>
        </div>
      </header>

      {/* 2. GRID DE TIPOS Y ACCIÓN */}
      <div className="grid lg:grid-cols-12 gap-6">
        
        {/* PANEL IZQUIERDO (Tipos de reporte) */}
        <div className="lg:col-span-8 grid md:grid-cols-2 gap-4">
          {CLIENT_REPORTS.map((report) => (
            <button 
              key={report.id}
              onClick={() => setSelectedReport(report.id)}
              className={`p-6 rounded-3xl border-2 text-left transition-all relative overflow-hidden group ${
                selectedReport === report.id 
                  ? 'border-blue-500 bg-blue-50/50 shadow-md transform scale-[1.02]' 
                  : 'border-slate-100 bg-white hover:border-slate-200 hover:shadow-sm'
              }`}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 transition-colors ${
                selectedReport === report.id ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' : 'bg-slate-100 text-slate-500 group-hover:bg-slate-200'
              }`}>
                {report.icon}
              </div>
              <h3 className={`font-black text-base tracking-tight mb-1 ${selectedReport === report.id ? 'text-blue-900' : 'text-slate-800'}`}>
                {report.name}
              </h3>
              <p className="text-xs text-slate-500 font-medium leading-relaxed pr-4">
                {report.desc}
              </p>
              
              {selectedReport === report.id && (
                <div className="absolute right-4 top-1/2 -translate-y-1/2 text-blue-500 opacity-20">
                  <ChevronRight size={60} />
                </div>
              )}
            </button>
          ))}
        </div>

        {/* PANEL DERECHO: GENERADOR Y VISTA PREVIA */}
        <div className="lg:col-span-4 flex flex-col">
          <div className="bg-slate-900 rounded-[2.5rem] p-8 text-white shadow-xl flex flex-col justify-center flex-1 relative overflow-hidden border border-slate-800">
            <div className="absolute -top-10 -right-10 p-8 opacity-5 pointer-events-none"><TableProperties size={180} /></div>
            
            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-6">
                <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
                <h3 className="text-[10px] font-black text-blue-400 uppercase tracking-[0.2em]">Motor de Datos</h3>
              </div>
              
              {isFetching ? (
                <div className="space-y-4 py-8 animate-in zoom-in-95 text-center">
                  <Loader2 className="animate-spin text-blue-500 mx-auto" size={40} />
                  <p className="font-black text-sm uppercase tracking-widest text-slate-300">Extrayendo datos...</p>
                </div>
              ) : previewData.length > 0 ? (
                <div className="space-y-5 py-2 animate-in fade-in">
                  <div className="flex items-start gap-4 bg-slate-800/50 p-4 rounded-2xl border border-slate-700/50">
                    <div className="w-10 h-10 bg-emerald-500/20 rounded-xl flex items-center justify-center text-emerald-400 shrink-0">
                      <CheckCircle2 size={20} />
                    </div>
                    <div>
                      <p className="font-black text-sm text-white">Reporte Generado</p>
                      <p className="text-[11px] text-slate-400 font-medium mt-0.5">Listo para exportación segura</p>
                    </div>
                  </div>

                  {/* Mini Stats pre-descarga */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-slate-800/40 rounded-xl p-3 border border-slate-700/50 text-center">
                      <p className="text-xl font-black text-white">{previewStats.total}</p>
                      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Registros</p>
                    </div>
                    <div className="bg-blue-900/20 rounded-xl p-3 border border-blue-800/30 text-center">
                      <p className="text-xl font-black text-blue-400">{previewStats.citas}</p>
                      <p className="text-[9px] font-bold text-blue-400/70 uppercase tracking-wider">Citas Logradas</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4 py-6 text-center">
                  <div className="w-16 h-16 bg-slate-800 rounded-full mx-auto flex items-center justify-center text-slate-600 mb-2">
                    <BarChart3 size={30} />
                  </div>
                  <p className="font-black text-base text-white">Configura tu Reporte</p>
                  <p className="text-xs text-slate-400 leading-relaxed px-2">
                    Selecciona el tipo de reporte a la izquierda y presiona calcular.
                  </p>
                </div>
              )}
            </div>

            {/* BOTÓN DINÁMICO DE ACCIÓN */}
            <div className="mt-8 relative z-10">
              {!previewData.length ? (
                <button 
                  onClick={handleLoadPreview}
                  disabled={isFetching}
                  className="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl font-black text-[11px] uppercase tracking-widest shadow-lg shadow-blue-900/50 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isFetching ? 'Procesando...' : 'Calcular Muestra'} <ArrowRight size={16} />
                </button>
              ) : (
                <button 
                  onClick={handleDownloadExcel}
                  className="w-full py-4 bg-emerald-500 hover:bg-emerald-400 text-white rounded-2xl font-black text-[11px] uppercase tracking-widest shadow-lg shadow-emerald-900/30 transition-all flex items-center justify-center gap-2 transform hover:-translate-y-0.5"
                >
                  Descargar Excel <Download size={16} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 3. TABLA DE VISTA PREVIA */}
      {previewData.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-[2rem] shadow-sm overflow-hidden animate-in slide-in-from-bottom-4 duration-500">
          <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-wrap justify-between items-center gap-4 bg-slate-50/50">
            <h3 className="font-black text-slate-800 text-sm uppercase tracking-widest flex items-center gap-2">
              <Eye size={16} className="text-blue-500" /> Previsualización de Datos
            </h3>
            <span className="text-[10px] font-bold text-slate-500 uppercase bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-sm">
              Mostrando los primeros {Math.min(previewData.length, 5)} registros
            </span>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse whitespace-nowrap">
              <thead className="bg-slate-50">
                <tr>
                  {columns.map((col, i) => (
                    <th key={i} className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-200">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {previewData.slice(0, 5).map((row, i) => (
                  <tr key={i} className="hover:bg-slate-50/80 transition-colors">
                    {columns.map((col, j) => {
                      const val = row[col];
                      const isEmpty = val === null || val === undefined || val === '-' || val === '';
                      const isSuccess = val?.toString().includes('SÍ ✅') || val?.toString().includes('Completada');
                      const isFail = val?.toString().includes('NO ❌') || val?.toString().includes('Buzón');
                      
                      return (
                        <td key={j} className="px-6 py-4 text-xs font-medium text-slate-700">
                          {isEmpty ? (
                            <span className="text-slate-300">—</span>
                          ) : isSuccess ? (
                            <span className="text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-1 rounded-md font-bold text-[10px]">{val}</span>
                          ) : isFail ? (
                            <span className="text-rose-700 bg-rose-50 border border-rose-100 px-2 py-1 rounded-md font-bold text-[10px]">{val}</span>
                          ) : col.includes('Interés') && val === 'Alto' ? (
                            <span className="text-amber-700 bg-amber-50 border border-amber-100 px-2 py-1 rounded-md font-bold text-[10px]">🔥 ALTO</span>
                          ) : (
                            val.toString().length > 50 ? val.toString().substring(0, 50) + '...' : val.toString()
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {previewData.length > 5 && (
             <div className="p-4 text-center border-t border-slate-100 bg-blue-50/30">
                <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest">
                  + {previewData.length - 5} registros más se incluirán en el archivo de Excel
                </p>
             </div>
          )}
        </div>
      )}

      {/* 4. HISTORIAL DE DESCARGAS */}
      {downloads.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-[2rem] p-6 sm:p-8 shadow-sm animate-in fade-in">
          <div className="flex justify-between items-center mb-6 border-b border-slate-100 pb-4">
            <h3 className="font-black text-slate-800 text-sm uppercase tracking-widest flex items-center gap-2">
              <History size={16} className="text-slate-400" /> Descargas de esta sesión
            </h3>
            <button onClick={() => setDownloads([])} className="text-[10px] font-bold text-slate-400 hover:text-rose-500 transition-colors uppercase tracking-widest px-3 py-1.5 rounded-lg hover:bg-rose-50">
              Limpiar historial
            </button>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {downloads.map((file) => (
              <div key={file.id} className="flex items-center justify-between p-4 rounded-2xl border border-slate-100 bg-slate-50 hover:bg-white hover:border-slate-200 hover:shadow-md transition-all group">
                <div className="flex items-center gap-4 overflow-hidden">
                  <div className="w-10 h-10 rounded-xl bg-white border border-emerald-100 text-emerald-500 flex items-center justify-center shadow-sm shrink-0 group-hover:scale-110 transition-transform">
                    <FileSpreadsheet size={20} />
                  </div>
                  <div className="min-w-0 pr-2">
                    <p className="font-black text-slate-800 text-xs truncate">{file.name}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-tighter whitespace-nowrap">{file.date}</span>
                      <span className="text-[9px] font-black text-blue-500 uppercase tracking-tighter truncate">{file.details}</span>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center justify-center w-6 h-6 bg-emerald-100 text-emerald-600 rounded-full shrink-0">
                  <CheckCircle2 size={12} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
};