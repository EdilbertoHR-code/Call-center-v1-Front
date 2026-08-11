import React, { useState, useEffect } from 'react';
import {
  Scale, Plus, Search, Calendar, FileText, Upload, Eye, Trash2,
  Clock, History, AlertTriangle, CheckCircle2, X, ChevronLeft,
  ChevronRight, FileCheck, AlertCircle, Edit3, Download,
  FileSignature, Lock, Globe, Shield, Loader2
} from 'lucide-react';
import { cn } from '../../../lib/utils';
import { api } from '../../../config/api';

// --- Tipos ---
type PolicyStatus = 'activo' | 'programado' | 'vencido' | 'borrador';
type ContentType = 'manual' | 'archivo';
type PolicyType = 'terminos' | 'privacidad' | 'cookies' | 'legal' | 'otros';

interface Policy {
  id: string;
  title: string;
  type: PolicyType;
  typeLabel: string;
  version: string;
  activationDate: string;
  expirationDate: string;
  status: PolicyStatus;
  contentType: ContentType;
  content?: string;
  fileName?: string;
  fileUrl?: string; 
  author: string;
  createdAt: string;
}

interface PolicyHistoryEvent {
  id: string;
  date: string;
  action: string;
  user: string;
  version: string;
}

// Mock historial 
const mockHistory: PolicyHistoryEvent[] = [
  { id: 'h1', date: '2024-02-10 10:00', action: 'Creación del documento', user: 'Ana García', version: 'v1.0' },
  { id: 'h2', date: '2024-02-12 16:30', action: 'Revisión legal aprobada', user: 'Legal Team', version: 'v1.1' },
  { id: 'h3', date: '2024-02-14 09:15', action: 'Publicación programada', user: 'Ana García', version: 'v2.0' },
];

export const AdminLegales: React.FC = () => {
  const [view, setView] = useState<'list' | 'create' | 'details'>('list');
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [selectedPolicy, setSelectedPolicy] = useState<Policy | null>(null);
  
  // Estados de UI
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState<{ show: boolean; message: string; type: 'success' | 'error' }>({ show: false, message: '', type: 'success' });
  const [searchTerm, setSearchTerm] = useState('');
  
  // Paginación
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  // Formulario y Archivo
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [formData, setFormData] = useState<Partial<Policy>>({
    title: '',
    type: 'terminos',
    typeLabel: 'Términos y Condiciones',
    contentType: 'manual',
    content: '',
    activationDate: new Date().toISOString().split('T')[0], // Por defecto hoy
    expirationDate: ''
  });

  // Estado para errores de validación en fechas
  const [dateErrors, setDateErrors] = useState<{ activation?: string; expiration?: string }>({});

  // --- FORMATEO DE FECHAS (Estilo México: DD de Mes de YYYY) ---
  const formatDateMX = (dateString?: string) => {
    if (!dateString || dateString === '-') return '-';
    try {
      const [year, month, day] = dateString.split('-');
      if (!year || !month || !day) return dateString;
      const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
      return new Intl.DateTimeFormat('es-MX', {
        day: '2-digit',
        month: 'long',
        year: 'numeric'
      }).format(date);
    } catch {
      return dateString;
    }
  };

  // --- 1. OBTENER DATOS (GET) ---
  const fetchPolicies = async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/politicas/politicas'); 
      if (res.data?.success) {
        setPolicies(res.data.data || []);
      }
    } catch (error) {
      console.error("Error al cargar documentos legales:", error);
      showToast("Error al cargar los documentos.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPolicies();
  }, []);

  // --- Helpers ---
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 4000);
  };

  const resetForm = () => {
    setFormData({
      title: '', type: 'terminos', typeLabel: 'Términos y Condiciones',
      contentType: 'manual', content: '', 
      activationDate: new Date().toISOString().split('T')[0], 
      expirationDate: ''
    });
    setSelectedFile(null);
    setDateErrors({});
  };

  // --- VALIDACIÓN ANTES DE GUARDAR ---
  const validateForm = () => {
    const errors: { activation?: string; expiration?: string } = {};
    let isValid = true;

    if (!formData.activationDate) {
      errors.activation = "La fecha de activación es obligatoria.";
      isValid = false;
    }

    if (formData.activationDate && formData.expirationDate) {
      const actDate = new Date(formData.activationDate);
      const expDate = new Date(formData.expirationDate);
      
      if (expDate <= actDate) {
        errors.expiration = "La fecha de vencimiento debe ser posterior a la activación.";
        isValid = false;
      }
    }

    setDateErrors(errors);
    return isValid;
  };

  // --- 2. GUARDAR DATOS (POST) ---
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      showToast("Revisa las fechas del documento.", "error");
      return;
    }

    setIsSaving(true);
    try {
      const selectedType = typeOptions.find(t => t.value === formData.type);
      
      const payload = new FormData();
      payload.append('title', formData.title || 'Sin Título');
      payload.append('type', formData.type || 'terminos');
      payload.append('typeLabel', selectedType?.label || 'Documento');
      payload.append('contentType', formData.contentType || 'manual');
      payload.append('activationDate', formData.activationDate || '');
      if (formData.expirationDate) payload.append('expirationDate', formData.expirationDate);

      // Adjuntar contenido según el tipo
      if (formData.contentType === 'manual') {
        payload.append('content', formData.content || '');
      } else if (selectedFile) {
        payload.append('legalFile', selectedFile); 
      } else {
        showToast("Debes adjuntar un archivo PDF o DOCX.", "error");
        setIsSaving(false);
        return;
      }

      const res = await api.post('/politicas/politicas', payload, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res.data?.success) {
        showToast("Documento guardado y publicado exitosamente.", "success");
        await fetchPolicies(); 
        setView('list');
        resetForm();
      }
    } catch (error) {
      console.error("Error al guardar documento:", error);
      showToast("Ocurrió un error al intentar guardar el documento.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  // --- 3. ELIMINAR DATOS (DELETE) ---
  const handleDelete = async (id: string) => {
    if (window.confirm('¿Estás seguro de eliminar este documento legal de forma permanente?')) {
      try {
        const res = await api.delete(`/politicas/politicas/${id}`);
        if (res.data?.success) {
          showToast("Documento eliminado correctamente.", "success");
          setPolicies(policies.filter(p => p.id !== id));
        }
      } catch (error) {
        console.error("Error al eliminar documento:", error);
        showToast("Error al eliminar el documento.", "error");
      }
    }
  };

  // --- Lógica de UI ---
  const openDetails = (policy: Policy) => {
    setSelectedPolicy(policy);
    setView('details');
  };

  const filteredPolicies = policies.filter(p => 
    p.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
    (p.typeLabel && p.typeLabel.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const totalPages = Math.ceil(filteredPolicies.length / itemsPerPage);
  const paginatedPolicies = filteredPolicies.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const [detailTab, setDetailTab] = useState<'contenido' | 'historial'>('contenido');

  const getStatusBadge = (status: PolicyStatus) => {
    switch (status) {
      case 'activo': return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200"><CheckCircle2 size={10}/> Vigente</span>;
      case 'programado': return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-blue-50 text-blue-700 border border-blue-200"><Clock size={10}/> Programado</span>;
      case 'vencido': return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-rose-50 text-rose-700 border border-rose-200"><AlertTriangle size={10}/> Vencido</span>;
      default: return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-100 text-slate-600 border border-slate-200"><FileText size={10}/> Borrador</span>;
    }
  };

  const getTypeIcon = (type: PolicyType) => {
    switch (type) {
      case 'terminos': return <FileSignature size={16} className="text-indigo-600" />;
      case 'privacidad': return <Lock size={16} className="text-blue-600" />;
      case 'cookies': return <Shield size={16} className="text-amber-600" />;
      case 'legal': return <Scale size={16} className="text-purple-600" />;
      default: return <FileText size={16} className="text-slate-600" />;
    }
  };

  const typeOptions = [
    { value: 'terminos', label: 'Términos y Condiciones', icon: <FileSignature size={14} /> },
    { value: 'privacidad', label: 'Política de Privacidad', icon: <Lock size={14} /> },
    { value: 'cookies', label: 'Política de Cookies', icon: <Shield size={14} /> },
    { value: 'legal', label: 'Otro Documento Legal', icon: <Scale size={14} /> },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-500 font-sans text-slate-800 pb-10">
      
      {/* Toast de Notificaciones */}
      <div className={cn(
        "fixed top-6 right-6 z-50 transition-all duration-300 transform",
        toast.show ? "translate-x-0 opacity-100" : "translate-x-full opacity-0"
      )}>
        <div className={cn(
          "flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl text-sm font-bold text-white min-w-[250px]",
          toast.type === 'success' ? "bg-emerald-600" : "bg-rose-600"
        )}>
          {toast.type === 'success' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
          {toast.message}
        </div>
      </div>

      {/* Header General */}
      {view === 'list' && (
        <div className="flex flex-col gap-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                <Scale className="text-slate-900" size={24}/> Marco Legal
              </h2>
              <p className="text-slate-500 text-sm mt-1">Gestiona términos, políticas y documentos legales.</p>
            </div>
            <button 
              onClick={() => setView('create')}
              className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 transition-all shadow-md active:scale-95"
            >
              <Plus size={18} /> Nuevo Documento
            </button>
          </div>

          {/* Notificación */}
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-start gap-3">
            <AlertCircle className="text-blue-600 flex-shrink-0" size={20} />
            <div>
              <h4 className="text-sm font-bold text-blue-800">Política de Retención de Documentos</h4>
              <p className="text-xs text-blue-700 mt-1">
                Solo se mantienen visibles los <strong>5 documentos más recientes</strong> por seguridad. El sistema archiva automáticamente las versiones antiguas.
              </p>
            </div>
          </div>

          {/* Filtros y búsqueda */}
          <div className="bg-white rounded-2xl border border-slate-200 p-2 flex flex-col sm:flex-row justify-between items-center gap-4 shadow-sm">
            <div className="relative w-full sm:w-72">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Buscar por título o tipo..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-100 placeholder:text-slate-400"
              />
            </div>
            <div className="text-xs text-slate-400 font-medium">
              Mostrando {paginatedPolicies.length} de {filteredPolicies.length} documentos
            </div>
          </div>

          {/* Tabla Dinámica */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <table className="w-full text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-4">Documento</th>
                  <th className="px-6 py-4">Tipo</th>
                  <th className="px-6 py-4">Vigencia</th>
                  <th className="px-6 py-4">Estado</th>
                  <th className="px-6 py-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm relative">
                {isLoading ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-16 text-center">
                      <Loader2 size={32} className="animate-spin text-blue-500 mx-auto mb-3" />
                      <p className="text-sm font-bold text-slate-500">Cargando documentos legales...</p>
                    </td>
                  </tr>
                ) : paginatedPolicies.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-slate-400">
                      <FileCheck size={32} className="mx-auto mb-3 opacity-20"/>
                      <p>No se encontraron documentos.</p>
                    </td>
                  </tr>
                ) : (
                  paginatedPolicies.map((policy) => (
                    <tr key={policy.id} className="hover:bg-slate-50 transition-colors group">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-slate-100 rounded-lg">
                            {getTypeIcon(policy.type)}
                          </div>
                          <div>
                            <p className="font-bold text-slate-800">{policy.title}</p>
                            <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                              <History size={10}/> {policy.version || 'v1.0'} • {policy.author}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded text-xs font-bold border border-slate-200">
                          {policy.typeLabel}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-xs text-slate-600 space-y-1">
                          {/* FECHAS FORMATEADAS */}
                          <div className="flex items-center gap-1.5 capitalize"><Calendar size={12} className="text-emerald-500"/> {formatDateMX(policy.activationDate)}</div>
                          <div className="flex items-center gap-1.5 capitalize"><Calendar size={12} className="text-rose-500"/> {policy.expirationDate ? formatDateMX(policy.expirationDate) : 'Indefinido'}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {getStatusBadge(policy.status)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => openDetails(policy)} className="p-2 hover:bg-white border border-transparent hover:border-slate-200 rounded-lg text-slate-400 hover:text-blue-600 transition-all shadow-sm" title="Ver detalles">
                            <Eye size={16} />
                          </button>
                          <button onClick={() => handleDelete(policy.id)} className="p-2 hover:bg-white border border-transparent hover:border-slate-200 rounded-lg text-slate-400 hover:text-rose-600 transition-all shadow-sm" title="Eliminar">
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            
            {/* Paginación */}
            {totalPages > 1 && (
              <div className="p-4 border-t border-slate-100 flex items-center justify-between">
                <p className="text-xs text-slate-500">
                  Página {currentPage} de {totalPages}
                </p>
                <div className="flex gap-2">
                  <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="p-2 rounded-lg hover:bg-slate-50 disabled:opacity-50">
                    <ChevronLeft size={16}/>
                  </button>
                  <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="p-2 rounded-lg hover:bg-slate-50 disabled:opacity-50">
                    <ChevronRight size={16}/>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* VISTA CREACIÓN */}
      {view === 'create' && (
        <div className="max-w-4xl mx-auto animate-in slide-in-from-bottom-4">
          <button onClick={() => { setView('list'); resetForm(); }} className="flex items-center gap-2 text-slate-500 hover:text-slate-900 font-bold mb-6 transition-colors">
            <ChevronLeft size={20}/> Volver al listado
          </button>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden">
            <div className="p-6 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white">
              <h3 className="text-xl font-black text-slate-900">Redactar Nuevo Documento Legal</h3>
              <p className="text-sm text-slate-500 mt-1">Define los términos, privacidad u otros documentos legales.</p>
            </div>

            <form onSubmit={handleSave} className="p-8 space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1">
                    <FileText size={12} /> Título del Documento
                  </label>
                  <input required value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-all" placeholder="Ej. Términos de Servicio 2024" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1">
                    <Scale size={12} /> Tipo de Documento
                  </label>
                  <select value={formData.type} onChange={(e) => { const selected = typeOptions.find(t => t.value === e.target.value); setFormData({...formData, type: e.target.value as PolicyType, typeLabel: selected?.label}); }} className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-100 focus:border-blue-500 cursor-pointer">
                    {typeOptions.map(opt => ( <option key={opt.value} value={opt.value}>{opt.label}</option> ))}
                  </select>
                </div>
              </div>

              {/* CONTROLES DE FECHA VALIDADOS */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-5 bg-slate-50 rounded-xl border border-slate-100">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-2">
                    <Calendar size={14}/> Fecha de Activación
                  </label>
                  <input 
                    type="date" 
                    required 
                    value={formData.activationDate} 
                    onChange={(e) => {
                      setFormData({...formData, activationDate: e.target.value});
                      setDateErrors(prev => ({...prev, activation: undefined}));
                    }} 
                    className={cn(
                      "w-full px-4 py-2.5 bg-white border rounded-xl text-sm font-medium focus:outline-none focus:ring-2 transition-all",
                      dateErrors.activation ? "border-rose-400 focus:ring-rose-100" : "border-slate-200 focus:ring-blue-100 focus:border-blue-500"
                    )} 
                  />
                  {dateErrors.activation && <p className="text-xs text-rose-500 font-bold mt-1 flex items-center gap-1"><AlertCircle size={12}/> {dateErrors.activation}</p>}
                </div>
                
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-2">
                    <Calendar size={14}/> Fecha de Vencimiento
                  </label>
                  <input 
                    type="date" 
                    // El navegador bloqueará días anteriores a la fecha de activación
                    min={formData.activationDate} 
                    value={formData.expirationDate} 
                    onChange={(e) => {
                      setFormData({...formData, expirationDate: e.target.value});
                      setDateErrors(prev => ({...prev, expiration: undefined}));
                    }} 
                    className={cn(
                      "w-full px-4 py-2.5 bg-white border rounded-xl text-sm font-medium focus:outline-none focus:ring-2 transition-all",
                      dateErrors.expiration ? "border-rose-400 focus:ring-rose-100" : "border-slate-200 focus:ring-blue-100 focus:border-blue-500"
                    )} 
                  />
                  {dateErrors.expiration 
                    ? <p className="text-xs text-rose-500 font-bold mt-1 flex items-center gap-1"><AlertCircle size={12}/> {dateErrors.expiration}</p>
                    : <p className="text-[10px] text-slate-400">Dejar vacío si no tiene vencimiento.</p>
                  }
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1">
                  <Edit3 size={12} /> Contenido del Documento
                </label>
                
                <div className="flex bg-slate-100 p-1 rounded-xl w-fit mb-3">
                  <button type="button" onClick={() => setFormData({...formData, contentType: 'manual'})} className={cn("px-4 py-1.5 rounded-lg text-xs font-bold transition-all", formData.contentType === 'manual' ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700")}>Redacción Manual</button>
                  <button type="button" onClick={() => setFormData({...formData, contentType: 'archivo'})} className={cn("px-4 py-1.5 rounded-lg text-xs font-bold transition-all", formData.contentType === 'archivo' ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700")}>Subir Archivo</button>
                </div>

                {formData.contentType === 'manual' ? (
                  <textarea rows={12} className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-mono leading-relaxed focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-all resize-none" placeholder={`Ejemplo de cláusulas:\n\n1. Aceptación de los Términos...`} value={formData.content} onChange={(e) => setFormData({...formData, content: e.target.value})} />
                ) : (
                  <div className="border-2 border-dashed border-slate-300 rounded-2xl p-10 flex flex-col items-center justify-center text-center hover:bg-slate-50 transition-colors relative group">
                    <Upload size={32} className="text-slate-400 mb-3 group-hover:text-blue-500 transition-colors"/>
                    <p className="text-sm font-bold text-slate-700">Arrastra tu archivo PDF o DOC aquí</p>
                    <p className="text-xs text-slate-400 mt-1">o haz clic para explorar tus archivos</p>
                    <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" accept=".pdf,.doc,.docx" onChange={(e) => { const file = e.target.files?.[0]; if (file) { setSelectedFile(file); setFormData({...formData, fileName: file.name}); } }} />
                    {(formData.fileName || selectedFile) && (
                      <div className="mt-4 px-4 py-2 bg-blue-50 text-blue-700 rounded-lg text-xs font-bold flex items-center gap-2">
                        <FileText size={14}/> {formData.fileName || selectedFile?.name}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="pt-4 flex gap-3">
                <button type="button" disabled={isSaving} onClick={() => { setView('list'); resetForm(); }} className="flex-1 py-3 border border-slate-200 text-slate-600 rounded-xl text-sm font-bold hover:bg-slate-50 transition-all disabled:opacity-50">Cancelar</button>
                <button type="submit" disabled={isSaving} className="flex-1 py-3 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 shadow-lg active:scale-[0.98] transition-all disabled:opacity-70 flex justify-center items-center gap-2">
                  {isSaving && <Loader2 size={16} className="animate-spin" />} Publicar Documento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VISTA DETALLES (DRAWER) */}
      {view === 'details' && selectedPolicy && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-slate-900/20 backdrop-blur-sm transition-opacity" onClick={() => setView('list')} />
          <div className="relative w-full max-w-2xl bg-white shadow-2xl h-full overflow-y-auto animate-in slide-in-from-right duration-300 flex flex-col">
            
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-white sticky top-0 z-10">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xl font-black text-slate-900">{selectedPolicy.title}</h3>
                  <span className="text-xs font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-600">{selectedPolicy.version || 'v1.0'}</span>
                </div>
                <div className="flex items-center gap-3 mt-2">
                  {getStatusBadge(selectedPolicy.status)}
                  <span className="text-xs text-slate-400">• Registrado: {selectedPolicy.createdAt}</span>
                </div>
              </div>
              <button onClick={() => setView('list')} className="p-2 hover:bg-slate-50 rounded-full transition-colors">
                <X size={20} />
              </button>
            </div>

            <div className="border-b border-slate-100 px-6">
              <div className="flex gap-4">
                <button onClick={() => setDetailTab('contenido')} className={cn("px-1 py-3 text-sm font-bold border-b-2 transition-colors", detailTab === 'contenido' ? "border-slate-900 text-slate-900" : "border-transparent text-slate-400 hover:text-slate-600")}>Contenido</button>
                <button onClick={() => setDetailTab('historial')} className={cn("px-1 py-3 text-sm font-bold border-b-2 transition-colors", detailTab === 'historial' ? "border-slate-900 text-slate-900" : "border-transparent text-slate-400 hover:text-slate-600")}>Historial</button>
              </div>
            </div>

            <div className="p-6 flex-1">
              {detailTab === 'contenido' && (
                <div className="space-y-6">
                  {/* FECHAS FORMATEADAS */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                      <p className="text-xs font-bold text-slate-400 uppercase">Activación</p>
                      <p className="font-bold text-slate-800 mt-1 flex items-center gap-2 capitalize"><Calendar size={14}/> {formatDateMX(selectedPolicy.activationDate)}</p>
                    </div>
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                      <p className="text-xs font-bold text-slate-400 uppercase">Vencimiento</p>
                      <p className="font-bold text-slate-800 mt-1 flex items-center gap-2 capitalize"><Clock size={14}/> {selectedPolicy.expirationDate ? formatDateMX(selectedPolicy.expirationDate) : 'Indefinido'}</p>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm font-bold text-slate-900 mb-3">Documento</h4>
                    {selectedPolicy.contentType === 'manual' ? (
                      <div className="prose prose-sm max-w-none text-slate-600 bg-white p-5 border border-slate-100 rounded-xl shadow-sm whitespace-pre-wrap">
                        {selectedPolicy.content || 'Sin contenido registrado.'}
                      </div>
                    ) : (
                      <div className="flex items-center gap-4 p-4 border border-slate-200 rounded-xl bg-slate-50">
                        <div className="p-3 bg-white rounded-lg shadow-sm">
                          <FileText size={24} className="text-blue-600"/>
                        </div>
                        <div>
                          <p className="font-bold text-slate-800 text-sm">{selectedPolicy.fileName || 'Archivo Legal'}</p>
                          <p className="text-xs text-slate-500">Documento Adjunto</p>
                        </div>
                        {selectedPolicy.fileUrl && (
                          <a href={selectedPolicy.fileUrl} target="_blank" rel="noopener noreferrer" className="ml-auto text-xs font-bold text-blue-600 hover:underline flex items-center gap-1">
                            <Download size={14} /> Descargar
                          </a>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="text-xs text-slate-400 border-t border-slate-100 pt-4">
                    <p>Autor: <span className="font-medium text-slate-600">{selectedPolicy.author || 'Super Admin'}</span></p>
                  </div>
                </div>
              )}

              {detailTab === 'historial' && (
                <div className="space-y-6">
                  <h4 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2"><History size={16}/> Registro de cambios (Referencia)</h4>
                  <div className="space-y-4 relative border-l-2 border-slate-100 ml-2">
                    {mockHistory.map((event) => (
                      <div key={event.id} className="relative pl-6">
                        <div className="absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full bg-slate-300 ring-4 ring-white"></div>
                        <div>
                          <p className="text-sm font-bold text-slate-800">{event.action}</p>
                          <p className="text-xs text-slate-500 mt-0.5">{event.date} • por {event.user}</p>
                          <span className="inline-block mt-1 text-[9px] font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-500">{event.version}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminLegales;