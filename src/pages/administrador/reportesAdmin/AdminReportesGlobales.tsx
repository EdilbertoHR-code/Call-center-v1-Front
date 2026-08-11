import React, { useState, useEffect } from 'react';
import {
  FileText, FileSpreadsheet, Download, CalendarDays, Filter,
  Building2, FileDown, Loader2, Clock, DollarSign, PieChart,
  Headset, LayoutTemplate, CheckCircle2, Trash2, ChevronDown,
} from 'lucide-react';
import { cn } from '../../../lib/utils';
import { toast } from 'sonner';
import { api } from '../../../config/api';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// Tipos de reporte (sin cambios)
const REPORT_TEMPLATES = [
  {
    id: 'calls_log',
    title: 'Registro Global de Llamadas',
    description: 'Sábana completa con totales de llamadas, minutos y estados por empresa.',
    icon: FileSpreadsheet,
    formats: ['CSV', 'PDF'],
  },
  {
    id: 'billing',
    title: 'Ingresos y Facturación',
    description: 'Resumen financiero de minutos consumidos y cobros por empresa.',
    icon: DollarSign,
    formats: ['CSV', 'PDF'],
  },
  {
    id: 'companies_census',
    title: 'Censo de Empresas Activas',
    description: 'Listado completo de clientes, planes y fecha de registro.',
    icon: Building2,
    formats: ['CSV', 'PDF'],
  },
  {
    id: 'agents_performance',
    title: 'Rendimiento de Agentes IA',
    description: 'Documento gerencial con la tasa de uso por cada empresa.',
    icon: PieChart,
    formats: ['CSV', 'PDF'],
  },
  {
    id: 'support_assignment',
    title: 'Directorio de Clientes Principales',
    description: 'Relación de dueños de empresas, correos y atención asignada.',
    icon: Headset,
    formats: ['CSV', 'PDF'],
  },
  {
    id: 'template_usage',
    title: 'Uso de Plantillas por Agentes',
    description: 'Reporte de qué plantillas de IA son las más utilizadas.',
    icon: LayoutTemplate,
    formats: ['CSV', 'PDF'],
  },
];

interface GeneratedReport {
  id: number;
  templateId: string;
  name: string;
  type: string;
  date: string;
  companyId: string;
  status: 'ready' | 'error';
  title: string;
}

// ✅ INTERFAZ ACTUALIZADA con los campos que el backend ahora envía
interface CompanyData {
  id: string;
  name: string;
  slug: string;
  plan: string;
  status: string;
  mesesActivos: number;
  fechaRegistro: string;
  totalAgents: number;
  totalDeletedAgents: number;      // Agentes eliminados (fantasmas)
  totalCalls: number;
  totalMinutes: number;
  clienteNombre: string;           // Dueño de la empresa
  clienteEmail: string;
  plantillaPredominante: string;   // Plantilla más usada
}

export const AdminGeneradorReportes = () => {
  const [selectedTemplate, setSelectedTemplate] = useState(REPORT_TEMPLATES[0].id);
  const [selectedFormat, setSelectedFormat] = useState('CSV');
  const [dateRange, setDateRange] = useState('this_month');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [selectedCompany, setSelectedCompany] = useState('all');

  const [companies, setCompanies] = useState<CompanyData[]>([]);
  const [loadingCompanies, setLoadingCompanies] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [history, setHistory] = useState<GeneratedReport[]>([]);

  useEffect(() => {
    const fetchCompanies = async () => {
      setLoadingCompanies(true);
      try {
        const res = await api.get('/reportes/companies');
        if (res.data?.success) setCompanies(res.data.data);
      } catch (error) {
        console.error('Error al obtener empresas:', error);
        toast.error('Error al conectar con la base de datos');
      } finally {
        setLoadingCompanies(false);
      }
    };
    fetchCompanies();
  }, []);

  const activeTemplate = REPORT_TEMPLATES.find((t) => t.id === selectedTemplate);

  const handleGenerate = () => {
    if (!activeTemplate) return;
    setIsGenerating(true);
    setTimeout(() => {
      const newReport: GeneratedReport = {
        id: Date.now(),
        templateId: selectedTemplate,
        name: `REPORTE_${activeTemplate.id.toUpperCase()}_${new Date().getTime().toString().slice(-4)}.${selectedFormat.toLowerCase()}`,
        type: selectedFormat,
        date: new Date().toLocaleString('es-MX', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        }),
        companyId: selectedCompany,
        status: 'ready',
        title: activeTemplate.title,
      };
      setHistory([newReport, ...history]);
      setIsGenerating(false);
      toast.success('Reporte generado exitosamente');
    }, 1200);
  };

  const handleDeleteReport = (id: number) => {
    setHistory((prev) => prev.filter((r) => r.id !== id));
    toast.success('Reporte eliminado del historial');
  };

  // Función para generar PDF de forma segura (actualizada con los nuevos campos)
  const generatePDF = (report: GeneratedReport, data: CompanyData[]) => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text(report.title.toUpperCase(), 14, 20);
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Fecha de generación: ${report.date}`, 14, 28);

    let head: string[] = [];
    let body: string[][] = [];

    switch (report.templateId) {
      case 'billing':
        head = ['Empresa', 'Plan', 'Minutos Totales', 'Llamadas', 'Estimado USD'];
        body = data.map((c) => [
          c.name,
          c.plan,
          `${c.totalMinutes.toFixed(1)} min`,
          String(c.totalCalls),
          `$ ${(c.totalMinutes * 0.05).toFixed(2)}`,
        ]);
        break;

      case 'support_assignment':
        head = ['Empresa', 'Dueño / Contacto', 'Email', 'Status'];
        body = data.map((c) => [c.name, c.clienteNombre, c.clienteEmail, c.status]);
        break;

      case 'template_usage':
        head = ['Empresa', 'Plan', 'Plantilla Principal', 'Agentes'];
        body = data.map((c) => [c.name, c.plan, c.plantillaPredominante, String(c.totalAgents)]);
        break;

      // 🔥 NUEVOS CAMPOS en calls_log y agents_performance
      case 'calls_log':
        head = ['Empresa', 'Plan', 'Llamadas', 'Minutos', 'Agentes Activos', 'Agentes Eliminados'];
        body = data.map((c) => [
          c.name,
          c.plan,
          String(c.totalCalls),
          `${c.totalMinutes.toFixed(1)} min`,
          String(c.totalAgents),
          String(c.totalDeletedAgents),   // 👈 agentes que no existen ya
        ]);
        break;

      case 'agents_performance':
        head = ['Empresa', 'Agentes Activos', 'Agentes Eliminados', 'Llamadas Totales', 'Plantilla Predominante'];
        body = data.map((c) => [
          c.name,
          String(c.totalAgents),
          String(c.totalDeletedAgents),
          String(c.totalCalls),
          c.plantillaPredominante,
        ]);
        break;

      // companies_census y el default mantienen lo mismo pero ya con posibilidad de incluir más columnas si deseas
      default:
        head = ['Empresa', 'Plan', 'Meses Activo', 'Agentes', 'Llamadas', 'Minutos'];
        body = data.map((c) => [
          c.name,
          c.plan,
          String(c.mesesActivos),
          String(c.totalAgents),
          String(c.totalCalls),
          String(c.totalMinutes.toFixed(1)),
        ]);
    }

    autoTable(doc, {
      startY: 35,
      head: [head],
      body: body,
      theme: 'grid',
      headStyles: { fillColor: [37, 99, 235] },
      styles: { fontSize: 8, cellPadding: 3 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });

    doc.save(report.name);
    toast.success('Descarga PDF completada');
  };

  // Descarga (CSV o PDF) también actualizada
  const handleDownload = (report: GeneratedReport) => {
    try {
      const dataToExport =
        report.companyId === 'all'
          ? companies
          : companies.filter((c) => c.id === report.companyId);

      if (dataToExport.length === 0) {
        toast.error('No hay datos para exportar');
        return;
      }

      if (report.type === 'CSV') {
        let content = '';
        // -----------------------------------------------------------------
        // LÓGICA CSV ACTUALIZADA (incluye totalDeletedAgents, plantilla, etc.)
        // -----------------------------------------------------------------
        if (report.templateId === 'billing') {
          content = 'Empresa,Plan,Minutos Usados,Llamadas,Costo Est.(USD)\n';
          dataToExport.forEach((c) => {
            content += `"${c.name}",${c.plan},${c.totalMinutes.toFixed(1)},${c.totalCalls},${(c.totalMinutes * 0.05).toFixed(2)}\n`;
          });
        } else if (report.templateId === 'support_assignment') {
          content = 'Empresa,Status,Dueño/Contacto,Email de Contacto,Meses Activos\n';
          dataToExport.forEach((c) => {
            content += `"${c.name}",${c.status},"${c.clienteNombre}","${c.clienteEmail}",${c.mesesActivos}\n`;
          });
        } else if (report.templateId === 'template_usage') {
          content = 'Empresa,Plantilla mas Usada,Total Agentes,Total Llamadas\n';
          dataToExport.forEach((c) => {
            content += `"${c.name}","${c.plantillaPredominante}",${c.totalAgents},${c.totalCalls}\n`;
          });
        } else if (report.templateId === 'calls_log') {
          content = 'Empresa,Plan,Llamadas,Minutos,Agentes Activos,Agentes Eliminados\n';
          dataToExport.forEach((c) => {
            content += `"${c.name}",${c.plan},${c.totalCalls},${c.totalMinutes.toFixed(1)},${c.totalAgents},${c.totalDeletedAgents}\n`;
          });
        } else if (report.templateId === 'agents_performance') {
          content = 'Empresa,Agentes Activos,Agentes Eliminados,Llamadas,Plantilla Predominante\n';
          dataToExport.forEach((c) => {
            content += `"${c.name}",${c.totalAgents},${c.totalDeletedAgents},${c.totalCalls},"${c.plantillaPredominante}"\n`;
          });
        } else {
          // companies_census u otros
          content = 'ID,Empresa,Plan,Registro,Agentes,Llamadas,Minutos\n';
          dataToExport.forEach((c) => {
            content += `${c.id},"${c.name}",${c.plan},"${c.fechaRegistro}",${c.totalAgents},${c.totalCalls},${c.totalMinutes.toFixed(1)}\n`;
          });
        }

        const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = report.name;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        toast.success('Descarga CSV completada');
      } else if (report.type === 'PDF') {
        generatePDF(report, dataToExport);
      }
    } catch (e) {
      console.error(e);
      toast.error('Error al generar la descarga');
    }
  };

  const handleDateRangeChange = (value: string) => {
    setDateRange(value);
    if (value !== 'custom') {
      setCustomStart('');
      setCustomEnd('');
    }
  };

  const CompaniesSkeleton = () => (
    <div className="animate-pulse space-y-3">
      {[...Array(4)].map((_, i) => (
        <div key={i} className="h-10 bg-slate-200 rounded-xl w-full" />
      ))}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50/50 p-3 sm:p-6 lg:p-8">
      <div className="max-w-[1400px] mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Centro de Reportes
            </h1>
            <p className="text-sm text-slate-500">
              Genera documentos oficiales de facturación, uso y clientes.
            </p>
          </div>
          <div className="hidden sm:flex w-12 h-12 bg-blue-600 text-white rounded-2xl items-center justify-center shadow-lg shadow-blue-200">
            <FileDown size={24} />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Panel izquierdo: Configuración */}
          <div className="lg:col-span-4 xl:col-span-4 space-y-5">
            <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-sm">
              <div className="flex items-center gap-2 mb-6">
                <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
                  <Filter size={18} />
                </div>
                <h3 className="font-bold text-slate-800">Parámetros</h3>
              </div>

              <div className="space-y-5">
                {/* Plantilla */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase ml-1 tracking-wider">
                    Tipo de Reporte
                  </label>
                  <div className="grid gap-2 max-h-[320px] overflow-y-auto pr-1 custom-scrollbar">
                    {REPORT_TEMPLATES.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => {
                          setSelectedTemplate(t.id);
                          setSelectedFormat(t.formats[0]);
                        }}
                        className={cn(
                          'flex items-start gap-3 p-3 rounded-2xl border transition-all text-left group',
                          selectedTemplate === t.id
                            ? 'bg-blue-600 border-blue-600 shadow-md shadow-blue-100'
                            : 'bg-white border-slate-100 hover:border-blue-200'
                        )}
                      >
                        <div
                          className={cn(
                            'p-2 rounded-xl',
                            selectedTemplate === t.id
                              ? 'bg-white/20 text-white'
                              : 'bg-slate-50 text-slate-400 group-hover:text-blue-500'
                          )}
                        >
                          <t.icon size={18} />
                        </div>
                        <div>
                          <p
                            className={cn(
                              'text-sm font-bold',
                              selectedTemplate === t.id ? 'text-white' : 'text-slate-700'
                            )}
                          >
                            {t.title}
                          </p>
                          <p
                            className={cn(
                              'text-[10px] leading-tight mt-0.5',
                              selectedTemplate === t.id ? 'text-blue-100' : 'text-slate-400'
                            )}
                          >
                            {t.description}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Rango de fechas */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase ml-1 tracking-wider">
                    Periodo
                  </label>
                  <div className="relative">
                    <CalendarDays className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <select
                      value={dateRange}
                      onChange={(e) => handleDateRangeChange(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 bg-slate-50 border-none rounded-2xl text-sm font-semibold text-slate-700 focus:ring-2 focus:ring-blue-500 transition-all outline-none appearance-none"
                    >
                      <option value="today">Hoy</option>
                      <option value="this_week">Esta semana</option>
                      <option value="this_month">Este mes</option>
                      <option value="last_month">Mes pasado</option>
                      <option value="custom">Personalizado</option>
                    </select>
                    <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                  </div>
                  {dateRange === 'custom' && (
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 block mb-1">Desde</label>
                        <input
                          type="date"
                          value={customStart}
                          onChange={(e) => setCustomStart(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 border-none rounded-xl text-xs font-semibold text-slate-700 focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 block mb-1">Hasta</label>
                        <input
                          type="date"
                          value={customEnd}
                          onChange={(e) => setCustomEnd(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 border-none rounded-xl text-xs font-semibold text-slate-700 focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Cliente */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase ml-1 tracking-wider">
                    Cliente
                  </label>
                  <div className="relative">
                    <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    {loadingCompanies ? (
                      <CompaniesSkeleton />
                    ) : (
                      <select
                        value={selectedCompany}
                        onChange={(e) => setSelectedCompany(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 bg-slate-50 border-none rounded-2xl text-sm font-semibold text-slate-700 focus:ring-2 focus:ring-blue-500 transition-all outline-none appearance-none"
                      >
                        <option value="all">Todas las empresas</option>
                        {companies.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>

                {/* Formato */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase ml-1 tracking-wider">
                    Formato
                  </label>
                  <div className="flex gap-2">
                    {activeTemplate?.formats.map((f) => (
                      <button
                        key={f}
                        onClick={() => setSelectedFormat(f)}
                        className={cn(
                          'flex-1 py-3 rounded-2xl text-xs font-bold border transition-all flex items-center justify-center gap-2',
                          selectedFormat === f
                            ? 'bg-slate-900 text-white border-slate-900 shadow-lg'
                            : 'bg-white text-slate-500 border-slate-100 hover:bg-slate-50'
                        )}
                      >
                        {f === 'CSV' ? <FileSpreadsheet size={14} /> : <FileText size={14} />} {f}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Botón generar */}
                <button
                  onClick={handleGenerate}
                  disabled={isGenerating || loadingCompanies}
                  className="w-full py-4 bg-blue-600 text-white rounded-2xl font-bold text-sm flex items-center justify-center gap-2 hover:bg-blue-700 disabled:opacity-50 transition-all shadow-lg shadow-blue-200 mt-4 active:scale-[0.98]"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="animate-spin" size={20} />
                      Procesando...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={20} />
                      Generar y Guardar
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Panel derecho: Historial */}
          <div className="lg:col-span-8 xl:col-span-8">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden h-full flex flex-col min-h-[600px]">
              <div className="p-5 sm:p-6 border-b border-slate-50 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="text-slate-400" size={18} />
                  <h3 className="font-bold text-slate-800">Historial de Reportes</h3>
                </div>
                {history.length > 0 && (
                  <span className="text-xs font-semibold text-slate-400 bg-slate-100 px-2 py-1 rounded-full">
                    {history.length} {history.length === 1 ? 'reporte' : 'reportes'}
                  </span>
                )}
              </div>

              {/* Vista escritorio: tabla */}
              <div className="hidden md:block flex-1 overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50/50">
                    <tr>
                      <th className="px-6 py-4 text-left text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                        Documento
                      </th>
                      <th className="px-6 py-4 text-left text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                        Fecha
                      </th>
                      <th className="px-6 py-4 text-right text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                        Acciones
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {history.map((report) => (
                      <tr key={report.id} className="hover:bg-blue-50/30 transition-colors group">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-4">
                            <div
                              className={cn(
                                'w-10 h-10 rounded-2xl flex items-center justify-center shadow-sm',
                                report.type === 'PDF'
                                  ? 'bg-red-50 text-red-500'
                                  : 'bg-emerald-50 text-emerald-500'
                              )}
                            >
                              {report.type === 'PDF' ? <FileText size={18} /> : <FileSpreadsheet size={18} />}
                            </div>
                            <div>
                              <p className="text-sm font-bold text-slate-700">{report.name}</p>
                              <p className="text-[10px] text-slate-400 font-medium uppercase">
                                {report.templateId.replace('_', ' ')}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2 text-slate-500">
                            <CalendarDays size={14} />
                            <span className="text-xs font-semibold">{report.date}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleDownload(report)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-200 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-900 hover:text-white hover:border-slate-900 transition-all shadow-sm"
                            >
                              <Download size={14} /> Descargar
                            </button>
                            <button
                              onClick={() => handleDeleteReport(report.id)}
                              className="p-2 text-slate-400 hover:text-red-500 transition-colors rounded-xl hover:bg-red-50"
                              title="Eliminar del historial"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {history.length === 0 && (
                      <tr>
                        <td colSpan={3} className="py-32">
                          <div className="flex flex-col items-center justify-center opacity-40">
                            <FileDown size={48} className="text-slate-300 mb-4" />
                            <p className="text-sm font-bold text-slate-400">No hay reportes listos</p>
                            <p className="text-xs text-slate-400">Usa el panel izquierdo para comenzar</p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Vista móvil: tarjetas */}
              <div className="md:hidden flex-1 overflow-y-auto p-4 space-y-3">
                {history.length > 0 ? (
                  history.map((report) => (
                    <div key={report.id} className="bg-slate-50 rounded-2xl p-4 flex flex-col gap-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div
                            className={cn(
                              'w-10 h-10 rounded-xl flex items-center justify-center',
                              report.type === 'PDF'
                                ? 'bg-red-100 text-red-600'
                                : 'bg-emerald-100 text-emerald-600'
                            )}
                          >
                            {report.type === 'PDF' ? <FileText size={18} /> : <FileSpreadsheet size={18} />}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-slate-800">{report.name}</p>
                            <p className="text-[10px] text-slate-500 uppercase font-medium">
                              {report.templateId.replace('_', ' ')}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => handleDeleteReport(report.id)}
                          className="text-slate-400 hover:text-red-500"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                        <CalendarDays size={14} />
                        {report.date}
                      </div>
                      <button
                        onClick={() => handleDownload(report)}
                        className="w-full py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-900 hover:text-white transition-all flex items-center justify-center gap-2 shadow-sm"
                      >
                        <Download size={16} /> Descargar {report.type}
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="flex flex-col items-center justify-center py-20 opacity-40">
                    <FileDown size={48} className="text-slate-300 mb-4" />
                    <p className="text-sm font-bold text-slate-400">No hay reportes listos</p>
                    <p className="text-xs text-slate-400">Usa el panel izquierdo para comenzar</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 5px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #cbd5e1; }
      `}</style>
    </div>
  );
};

export default AdminGeneradorReportes;