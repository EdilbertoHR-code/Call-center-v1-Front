import React, { useState, useEffect, useRef } from 'react';
import {
  Bot, Plus, Search, Edit3, Trash2, Save, X, ChevronLeft, ChevronRight,
  Loader2, AlertCircle, CheckCircle2, FileText, Settings,
  MessageSquare, ListChecks, Database, XCircle,
  Upload, LayoutTemplate, Users, BookOpen, Filter, SlidersHorizontal, MoreVertical
} from 'lucide-react';
import { cn } from '../../../lib/utils';
import { api } from '../../../config/api';

interface StructuredOutput {
  [key: string]: { description: string; type: string };
}

interface FieldSchema {
  id?: string;
  key: string;
  label: string;
  type: string;
  content?: string;
  placeholder?: string;
  required?: boolean;
}

interface PreloadedFile {
  name: string;
  url: string;
}

interface AgentTemplate {
  id: string;
  name: string;
  description: string;
  type: 'demo' | 'produccion' | string;
  category: string;
  version: string;
  isActive: boolean;
  allowDocuments: boolean;
  gender: 'hombre' | 'mujer' | string;
  firstMessageBase: string;
  systemPromptBase: string;
  vapiBaseAssistantId: string;
  requirements: string[];
  structuredOutputSchema: StructuredOutput;
  fieldSchema: FieldSchema[];
  contactFields: { key: string; label: string; required: boolean }[];
  preloadedFiles?: PreloadedFile[];
  exampleFileName?: string;
  exampleUrl?: string;
  createdAt?: string;
}

interface SchemaFieldItem {
  id: string;
  key: string;
  description: string;
  type: string;
}

const toStringArray = (val: unknown): string[] => {
  if (!val) return [];
  if (!Array.isArray(val)) return [];
  return val.map(item => (typeof item === 'string' ? item : String(item ?? '')));
};

const cleanStringArray = (arr: unknown[]): string[] =>
  toStringArray(arr).filter(s => s.trim() !== '');

export const AdminTemplates: React.FC = () => {
  const [view, setView] = useState<'list' | 'form'>('list');
  const [templates, setTemplates] = useState<AgentTemplate[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [toast, setToast] = useState<{ show: boolean; message: string; type: 'success' | 'error' }>({
    show: false, message: '', type: 'success'
  });

  // ✨ Estado de Errores Visuales
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [filterType, setFilterType] = useState<'todos' | 'demo' | 'produccion'>('todos');
  const [filterStatus, setFilterStatus] = useState<'todos' | 'activo' | 'inactivo'>('todos');

  const [isFilterMenuOpen, setIsFilterMenuOpen] = useState(false);
  const filterMenuRef = useRef<HTMLDivElement>(null);

  const [openActionMenu, setOpenActionMenu] = useState<string | null>(null);
  const actionMenuRef = useRef<HTMLDivElement>(null);

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const [formData, setFormData] = useState<Partial<AgentTemplate>>({
    type: 'demo', gender: 'hombre', isActive: true, allowDocuments: false,
    version: 'v1.0', requirements: [''], contactFields: [{ key: '', label: '', required: false }], preloadedFiles: [],
    vapiBaseAssistantId: ''
  });
  const [schemaFields, setSchemaFields] = useState<SchemaFieldItem[]>([]);
  const [uiFields, setUiFields] = useState<FieldSchema[]>([]);

  const [trainingFiles, setTrainingFiles] = useState<File[]>([]);
  const [selectedExampleFile, setSelectedExampleFile] = useState<File | null>(null);

  const [existingVapiIds, setExistingVapiIds] = useState<{ id: string, name: string }[]>([]);

  const fetchVapiIds = async () => {
    try {
      const res = await api.get('/templaceAdmin/vapi-ids');
      if (res.data?.success) {
        setExistingVapiIds(res.data.data || []);
      }
    } catch (error) {
      console.error('Error al cargar Vapi IDs:', error);
    }
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (filterMenuRef.current && !filterMenuRef.current.contains(event.target as Node)) {
        setIsFilterMenuOpen(false);
      }
      if (actionMenuRef.current && !actionMenuRef.current.contains(event.target as Node)) {
        setOpenActionMenu(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchTerm), 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const fetchTemplates = async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/templaceAdmin/');
      if (res.data?.success) {
        setTemplates(res.data.data || []);
      }
    } catch (error) {
      console.error('Error al cargar plantillas:', error);
      showToast('Error al cargar las plantillas.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
    fetchVapiIds();
  }, []);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 4000);
  };

  const handleEdit = async (template: AgentTemplate) => {
    setIsSaving(false);
    setErrors({});
    try {
      const res = await api.get(`/templaceAdmin/${template.id}`);

      if (res.data?.success) {
        const fullTemplate = res.data.data;

        setFormData({
          ...fullTemplate,
          requirements: toStringArray(fullTemplate.requirements),
          contactFields: Array.isArray(fullTemplate.contactFields) ? fullTemplate.contactFields : [],
        });

        if (fullTemplate.structuredOutputSchema) {
          setSchemaFields(
            Object.entries(fullTemplate.structuredOutputSchema).map(([key, val]: any) => ({
              id: Math.random().toString(36),
              key,
              description: val.description ?? '',
              type: val.type ?? 'string',
            }))
          );
        } else {
          setSchemaFields([]);
        }

        if (Array.isArray(fullTemplate.fieldSchema)) {
          setUiFields(fullTemplate.fieldSchema.map((f: any) => ({ ...f, id: Math.random().toString(36) })));
        } else {
          setUiFields([]);
        }

        setTrainingFiles([]);
        setSelectedExampleFile(null);
        setView('form');
      }
    } catch (error) {
      console.error("Error al descargar detalles de la plantilla:", error);
      showToast('Error al descargar los detalles completos de la plantilla.', 'error');
    }
  };

  const handleAddNew = () => {
    setErrors({});
    setFormData({
      type: 'demo', category: '', gender: 'hombre', isActive: true, allowDocuments: false,
      version: 'v1.0', requirements: [''], contactFields: [{ key: '', label: '', required: false }],
      exampleFileName: '', exampleUrl: '', preloadedFiles: [],
      vapiBaseAssistantId: ''
    });
    setSchemaFields([{ id: Math.random().toString(36), key: '', description: '', type: 'string' }]);
    setUiFields([]);
    setTrainingFiles([]);
    setSelectedExampleFile(null);
    setView('form');
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('⚠️ ¿Seguro que deseas eliminar esta plantilla? Los agentes que la usen podrían fallar.')) return;
    try {
      await api.delete(`/templaceAdmin/${id}`);
      setTemplates(prev => prev.filter(t => t.id !== id));
      showToast('Plantilla eliminada correctamente.', 'success');
      setOpenActionMenu(null);
    } catch (error) {
      showToast('Error al eliminar. Puede que esté en uso por algún agente.', 'error');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const cleanRequirements = cleanStringArray(formData.requirements || []);
      const cleanContactFields = (formData.contactFields || []).filter(cf => cf.key && cf.key.trim() !== '');
      const validSchemaFields = schemaFields.filter(f => f.key.trim() !== '');
      const validUiFields = uiFields.filter(f => f.key.trim() !== '');

      // ✨ 1. RECOLECTAR TODOS LOS ERRORES A LA VEZ
      const newErrors: Record<string, string> = {};

      if (!formData.name?.trim()) newErrors.name = 'Requerido';
      if (!formData.category?.trim()) newErrors.category = 'Requerido';
      if (!formData.description?.trim()) newErrors.description = 'Requerido';
      if (!formData.firstMessageBase?.trim()) newErrors.firstMessageBase = 'Requerido';
      if (!formData.systemPromptBase?.trim()) newErrors.systemPromptBase = 'Requerido';

     if (Object.keys(newErrors).length > 0) {
        setErrors(newErrors);
        showToast('Faltan campos obligatorios. Revisa las áreas marcadas en rojo.', 'error');
        setIsSaving(false);
        return;
      }

      setErrors({});

      if (cleanRequirements.length === 0) {
        showToast('Debes agregar al menos 1 Requisito válido.', 'error');
        setIsSaving(false);
        return;
      }

      if (validSchemaFields.length === 0) {
        showToast('Debes definir al menos 1 campo en el Esquema de Salida.', 'error');
        setIsSaving(false);
        return;
      }
      if (formData.type === 'produccion' && validUiFields.length === 0) {
        showToast('Para Producción, es obligatorio agregar al menos un campo en el Constructor de UI.', 'error');
        setIsSaving(false);
        return;
      }


    

      const cleanUiFields = uiFields.map(({ id, ...rest }) => rest);
      const structuredOutput: StructuredOutput = {};
      validSchemaFields.forEach(field => {
        structuredOutput[field.key.trim()] = { description: field.description ?? '', type: field.type ?? 'string' };
      });

      const payload = new FormData();
      payload.append('name', formData.name || '');
      payload.append('description', formData.description || '');

      payload.append('type', formData.type || 'demo');
      payload.append('category', formData.category || 'general');
      payload.append('version', formData.version || 'v1.0');
      payload.append('isActive', String(formData.isActive ?? true));
      payload.append('allowDocuments', String(formData.allowDocuments ?? false));
      payload.append('gender', formData.gender || 'hombre');
      payload.append('firstMessageBase', formData.firstMessageBase || '');
      payload.append('systemPromptBase', formData.systemPromptBase || '');

      payload.append('exampleFileName', formData.exampleFileName || '');
      payload.append('exampleUrl', formData.exampleUrl || '');

      payload.append('vapiBaseAssistantId', formData.vapiBaseAssistantId || '');

      payload.append('requirements', JSON.stringify(cleanRequirements));
      payload.append('contactFields', JSON.stringify(cleanContactFields));
      payload.append('structuredOutputSchema', JSON.stringify(structuredOutput));
      payload.append('fieldSchema', JSON.stringify(cleanUiFields));
      payload.append('preloadedFilesExisting', JSON.stringify(formData.preloadedFiles || []));

      trainingFiles.forEach(file => payload.append('trainingFiles', file));

      if (formData.type === 'produccion' && selectedExampleFile) {
        payload.append('exampleFile', selectedExampleFile);
      }

      if (formData.id) {
        await api.put(`/templaceAdmin/${formData.id}`, payload, { headers: { 'Content-Type': 'multipart/form-data' } });
        showToast('Plantilla actualizada exitosamente.', 'success');
      } else {
        await api.post('/templaceAdmin/', payload, { headers: { 'Content-Type': 'multipart/form-data' } });
        showToast('Plantilla creada exitosamente.', 'success');
      }

      await fetchTemplates();
      await fetchVapiIds();
      setView('list');
    } catch (error) {
      console.error('Error guardando plantilla:', error);
      showToast('Error al guardar la plantilla. Revisa la consola.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const updateRequirement = (i: number, val: string) => {
    const n = [...toStringArray(formData.requirements)];
    n[i] = val;
    setFormData({ ...formData, requirements: n });
  };

  const addRequirement = () => setFormData({ ...formData, requirements: [...toStringArray(formData.requirements), ''] });
  const removeRequirement = (i: number) => setFormData({ ...formData, requirements: toStringArray(formData.requirements).filter((_, idx) => idx !== i) });

  const updateContactFieldObj = (index: number, key: 'key' | 'label' | 'required', value: any) => {
    const newFields = [...(formData.contactFields || [])];
    newFields[index] = { ...newFields[index], [key]: value };
    setFormData({ ...formData, contactFields: newFields });
  };

  const addContactFieldObj = () => {
    setFormData({
      ...formData,
      contactFields: [...(formData.contactFields || []), { key: '', label: '', required: false }]
    });
  };

  const removeContactFieldObj = (index: number) => {
    setFormData({
      ...formData,
      contactFields: (formData.contactFields || []).filter((_, idx) => idx !== index)
    });
  };

  const updateSchemaField = (id: string, key: keyof SchemaFieldItem, value: string) =>
    setSchemaFields(prev => prev.map(f => f.id === id ? { ...f, [key]: value } : f));
  const addSchemaField = () => setSchemaFields(prev => [...prev, { id: Math.random().toString(36), key: '', description: '', type: 'string' }]);
  const removeSchemaField = (id: string) => setSchemaFields(prev => prev.filter(f => f.id !== id));

  const updateUiField = (id: string | undefined, key: keyof FieldSchema, value: unknown) => {
    if (!id) return;
    setUiFields(prev => prev.map(f => f.id === id ? { ...f, [key]: value } : f));
  };
  const addUiField = () => setUiFields(prev => [...prev, { id: Math.random().toString(36), key: '', label: '', type: 'text', required: true }]);
  const removeUiField = (id: string | undefined) => {
    if (!id) return;
    setUiFields(prev => prev.filter(f => f.id !== id));
  };

  const removeExistingPreloadedFile = (index: number) => {
    const n = [...(formData.preloadedFiles || [])];
    n.splice(index, 1);
    setFormData({ ...formData, preloadedFiles: n });
  };
  const removeTrainingFile = (index: number) =>
    setTrainingFiles(prev => prev.filter((_, i) => i !== index));

  const hasActiveFilters = searchTerm !== '' || filterType !== 'todos' || filterStatus !== 'todos';

  const filteredTemplates = React.useMemo(() => {
    return templates.filter(t => {
      const searchLower = debouncedSearch.toLowerCase();
      const matchesSearch =
        t.name?.toLowerCase().includes(searchLower) ||
        t.category?.toLowerCase().includes(searchLower);

      const matchesType = filterType === 'todos' || t.type === filterType;

      const matchesStatus =
        filterStatus === 'todos' ||
        (filterStatus === 'activo' && t.isActive) ||
        (filterStatus === 'inactivo' && !t.isActive);

      return matchesSearch && matchesType && matchesStatus;
    });
  }, [templates, debouncedSearch, filterType, filterStatus]);

  const totalPages = Math.ceil(filteredTemplates.length / itemsPerPage);
  const paginatedTemplates = filteredTemplates.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, filterType, filterStatus]);

  const clearAllFilters = () => {
    setSearchTerm('');
    setDebouncedSearch('');
    setFilterType('todos');
    setFilterStatus('todos');
    setIsFilterMenuOpen(false);
  };

  return (
    <div className="space-y-4 sm:space-y-6 animate-in fade-in duration-500 font-sans text-slate-800 pb-10 px-2 sm:px-0">

  {/* TOAST */}
      <div className={cn('fixed top-4 sm:top-6 right-4 sm:right-6 z-50 transition-all duration-300 transform',
        toast.show ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0')}>
        <div className={cn('flex items-center gap-3 px-4 sm:px-5 py-3 sm:py-3.5 rounded-2xl shadow-2xl text-sm font-bold text-white w-[calc(100vw-2rem)] sm:min-w-[260px] max-w-md',
          toast.type === 'success' ? 'bg-emerald-600' : 'bg-rose-600')}>
          {toast.type === 'success' ? <CheckCircle2 size={20} className="flex-shrink-0" /> : <AlertCircle size={20} className="flex-shrink-0" />}
          {/* ✨ Le quitamos el "truncate" y dejamos que el texto fluya */}
          <span className="leading-tight">{toast.message}</span>
        </div>
      </div>

      {/* ══════════════ VISTA LISTA ══════════════ */}
      {view === 'list' && (
        <div className="flex flex-col gap-4 sm:gap-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-0">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                <Bot className="text-blue-600" size={20} /> Plantillas de Agentes
              </h2>
              <p className="text-slate-500 text-xs sm:text-sm mt-1">Gestiona las plantillas base para despliegues Demo y Producción.</p>
            </div>
            <button onClick={handleAddNew}
              className="flex items-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 bg-slate-900 text-white rounded-xl text-xs sm:text-sm font-bold hover:bg-slate-800 transition-all shadow-md active:scale-95 w-full sm:w-auto justify-center">
              <Plus size={16} /> Nueva Plantilla
            </button>
          </div>

          <div className="bg-white rounded-xl sm:rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 p-2 sm:p-3">
              <div className="relative flex-1">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Buscar plantilla..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 sm:pl-10 pr-4 py-2 sm:py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-300 placeholder:text-slate-400 transition-all"
                />
              </div>

              <div className="flex items-center gap-2">
                <div className="relative" ref={filterMenuRef}>
                  <button
                    onClick={() => setIsFilterMenuOpen(!isFilterMenuOpen)}
                    className={cn(
                      'flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all border whitespace-nowrap',
                      hasActiveFilters
                        ? 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:border-slate-300'
                    )}
                  >
                    <SlidersHorizontal size={14} className={hasActiveFilters ? 'text-blue-600' : 'text-slate-400'} />
                    <span className="hidden sm:inline">Filtros</span>
                    {hasActiveFilters && (
                      <span className="flex items-center justify-center w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-blue-600 text-white text-[10px] font-bold">
                        {[
                          filterType !== 'todos' ? 1 : 0,
                          filterStatus !== 'todos' ? 1 : 0,
                          searchTerm !== '' ? 1 : 0
                        ].reduce((a, b) => a + b, 0)}
                      </span>
                    )}
                  </button>

                  {isFilterMenuOpen && (
                    <div className="absolute right-0 top-full mt-2 w-[calc(100vw-2rem)] sm:w-80 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 p-4 sm:p-5 space-y-4 sm:space-y-5 animate-in slide-in-from-top-2 fade-in duration-200">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                          <Filter size={16} className="text-slate-600" />
                          Filtros
                        </h3>
                        {hasActiveFilters && (
                          <button
                            onClick={clearAllFilters}
                            className="text-xs font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-2 py-1 rounded-lg transition-colors"
                          >
                            Limpiar todo
                          </button>
                        )}
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Tipo de Plantilla</label>
                        <div className="grid grid-cols-3 gap-2">
                          <button
                            onClick={() => setFilterType('todos')}
                            className={cn(
                              'px-2 sm:px-3 py-2 rounded-lg text-xs font-bold transition-all border',
                              filterType === 'todos'
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                            )}
                          >
                            Todos
                          </button>
                          <button
                            onClick={() => setFilterType('demo')}
                            className={cn(
                              'px-2 sm:px-3 py-2 rounded-lg text-xs font-bold transition-all border flex items-center justify-center gap-1',
                              filterType === 'demo'
                                ? 'bg-purple-600 text-white border-purple-600'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-purple-50 hover:border-purple-200'
                            )}
                          >
                            <Bot size={12} />
                            Demo
                          </button>
                          <button
                            onClick={() => setFilterType('produccion')}
                            className={cn(
                              'px-2 sm:px-3 py-2 rounded-lg text-xs font-bold transition-all border flex items-center justify-center gap-1',
                              filterType === 'produccion'
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-emerald-50 hover:border-emerald-200'
                            )}
                          >
                            <CheckCircle2 size={12} />
                            Prod
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Estado</label>
                        <div className="grid grid-cols-3 gap-2">
                          <button
                            onClick={() => setFilterStatus('todos')}
                            className={cn(
                              'px-2 sm:px-3 py-2 rounded-lg text-xs font-bold transition-all border',
                              filterStatus === 'todos'
                                ? 'bg-slate-800 text-white border-slate-800'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                            )}
                          >
                            Todos
                          </button>
                          <button
                            onClick={() => setFilterStatus('activo')}
                            className={cn(
                              'px-2 sm:px-3 py-2 rounded-lg text-xs font-bold transition-all border flex items-center justify-center gap-1',
                              filterStatus === 'activo'
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-emerald-50'
                            )}
                          >
                            <CheckCircle2 size={12} />
                            Activos
                          </button>
                          <button
                            onClick={() => setFilterStatus('inactivo')}
                            className={cn(
                              'px-2 sm:px-3 py-2 rounded-lg text-xs font-bold transition-all border flex items-center justify-center gap-1',
                              filterStatus === 'inactivo'
                                ? 'bg-slate-600 text-white border-slate-600'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                            )}
                          >
                            <XCircle size={12} />
                            Inactivos
                          </button>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-100">
                        <p className="text-[11px] text-slate-500">
                          <span className="font-bold text-slate-700">{filteredTemplates.length}</span> resultado{filteredTemplates.length !== 1 ? 's' : ''}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {hasActiveFilters && (
                  <div className="hidden lg:flex items-center gap-2">
                    {filterType !== 'todos' && (
                      <span className={cn(
                        'inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold',
                        filterType === 'demo'
                          ? 'bg-purple-50 text-purple-700 border border-purple-200'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      )}>
                        {filterType === 'demo' ? 'Demo' : 'Prod'}
                        <button onClick={() => setFilterType('todos')} className="hover:bg-white/50 rounded p-0.5">
                          <X size={10} />
                        </button>
                      </span>
                    )}
                    {filterStatus !== 'todos' && (
                      <span className={cn(
                        'inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold border',
                        filterStatus === 'activo'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      )}>
                        {filterStatus === 'activo' ? 'Activos' : 'Inactivos'}
                        <button onClick={() => setFilterStatus('todos')} className="hover:bg-white/50 rounded p-0.5">
                          <X size={10} />
                        </button>
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="hidden md:block bg-white rounded-xl sm:rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left min-w-[800px]">
                <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-4 sm:px-6 py-3 sm:py-4">Plantilla</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4">Tipo & Categoría</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4">Vapi Assistant ID</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4">Estado</th>
                    <th className="px-4 sm:px-6 py-3 sm:py-4 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {isLoading ? (
                    <tr><td colSpan={5} className="px-6 py-16 text-center">
                      <Loader2 size={32} className="animate-spin text-blue-500 mx-auto mb-3" />
                      <p className="text-sm font-bold text-slate-500">Cargando plantillas...</p>
                    </td></tr>
                  ) : paginatedTemplates.length === 0 ? (
                    <tr><td colSpan={5} className="px-6 py-12 text-center">
                      {hasActiveFilters ? (
                        <>
                          <Filter size={32} className="mx-auto mb-3 text-slate-300" />
                          <p className="text-sm font-medium text-slate-500">No se encontraron plantillas con estos filtros</p>
                          <button onClick={clearAllFilters} className="mt-3 text-xs font-bold text-blue-600 hover:underline">
                            Limpiar todos los filtros
                          </button>
                        </>
                      ) : (
                        <>
                          <Database size={32} className="mx-auto mb-3 opacity-20" />
                          <p className="text-sm font-medium text-slate-500">No hay plantillas disponibles</p>
                          <button onClick={handleAddNew} className="mt-3 text-xs font-bold text-blue-600 hover:underline">
                            Crear primera plantilla
                          </button>
                        </>
                      )}
                    </td></tr>
                  ) : paginatedTemplates.map((template) => (
                    <tr key={template.id} className="hover:bg-slate-50 transition-colors group">
                      <td className="px-4 sm:px-6 py-3 sm:py-4">
                        <div className="flex items-center gap-3">
                          <div className={cn('p-2 rounded-lg flex-shrink-0',
                            template.type === 'demo'
                              ? 'bg-purple-100 text-purple-600'
                              : 'bg-emerald-100 text-emerald-600'
                          )}>
                            <Bot size={18} />
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-800 truncate">{template.name}</p>
                            <p className="text-xs text-slate-500 mt-0.5">{template.version || 'v1.0'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 sm:px-6 py-3 sm:py-4">
                        <div className="flex items-center gap-2">
                          <span className={cn('px-2 py-1 rounded text-[10px] font-bold uppercase border whitespace-nowrap',
                            template.type === 'demo'
                              ? 'bg-purple-50 border-purple-200 text-purple-700'
                              : 'bg-emerald-50 border-emerald-200 text-emerald-700')}>
                            {template.type}
                          </span>
                          <span className="text-xs font-bold text-slate-500 capitalize truncate">{template.category}</span>
                        </div>
                      </td>
                      <td className="px-4 sm:px-6 py-3 sm:py-4">
                        <span className="bg-slate-50 px-2 py-1 rounded border border-slate-100 font-mono text-[10px] text-slate-500">
                          {template.vapiBaseAssistantId}
                        </span>
                      </td>
                      <td className="px-4 sm:px-6 py-3 sm:py-4">
                        {template.isActive
                          ? <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap"><CheckCircle2 size={10} /> Activo</span>
                          : <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-100 text-slate-600 border border-slate-200 whitespace-nowrap"><XCircle size={10} /> Inactivo</span>}
                      </td>
                      <td className="px-4 sm:px-6 py-3 sm:py-4 text-right">
                        <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => handleEdit(template)}
                            className="p-2 hover:bg-white border border-transparent hover:border-slate-200 rounded-lg text-slate-400 hover:text-blue-600 transition-all shadow-sm"
                            title="Editar plantilla">
                            <Edit3 size={16} />
                          </button>
                          <button onClick={() => handleDelete(template.id)}
                            className="p-2 hover:bg-white border border-transparent hover:border-slate-200 rounded-lg text-slate-400 hover:text-rose-600 transition-all shadow-sm"
                            title="Eliminar plantilla">
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="p-4 border-t border-slate-100 flex items-center justify-between bg-slate-50/50">
                <p className="text-xs text-slate-500 font-medium">
                  Página {currentPage} de {totalPages} · {filteredTemplates.length} resultados
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="p-2 rounded-lg hover:bg-white border border-transparent hover:border-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="p-2 rounded-lg hover:bg-white border border-transparent hover:border-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="md:hidden space-y-3">
            {isLoading ? (
              <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
                <Loader2 size={32} className="animate-spin text-blue-500 mx-auto mb-3" />
                <p className="text-sm font-bold text-slate-500">Cargando plantillas...</p>
              </div>
            ) : paginatedTemplates.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
                {hasActiveFilters ? (
                  <>
                    <Filter size={32} className="mx-auto mb-3 text-slate-300" />
                    <p className="text-sm font-medium text-slate-500">No se encontraron plantillas</p>
                    <button onClick={clearAllFilters} className="mt-3 text-xs font-bold text-blue-600 hover:underline">
                      Limpiar filtros
                    </button>
                  </>
                ) : (
                  <>
                    <Database size={32} className="mx-auto mb-3 opacity-20" />
                    <p className="text-sm font-medium text-slate-500">No hay plantillas disponibles</p>
                    <button onClick={handleAddNew} className="mt-3 text-xs font-bold text-blue-600 hover:underline">
                      Crear primera plantilla
                    </button>
                  </>
                )}
              </div>
            ) : (
              <>
                {paginatedTemplates.map((template) => (
                  <div key={template.id} className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={cn('p-2 rounded-lg flex-shrink-0',
                          template.type === 'demo'
                            ? 'bg-purple-100 text-purple-600'
                            : 'bg-emerald-100 text-emerald-600'
                        )}>
                          <Bot size={18} />
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-slate-800 text-sm truncate">{template.name}</p>
                          <p className="text-xs text-slate-500">{template.version || 'v1.0'}</p>
                        </div>
                      </div>

                      <div className="relative flex-shrink-0" ref={openActionMenu === template.id ? actionMenuRef : undefined}>
                        <button
                          onClick={() => setOpenActionMenu(openActionMenu === template.id ? null : template.id)}
                          className="p-2 hover:bg-slate-100 rounded-lg text-slate-400 transition-colors"
                        >
                          <MoreVertical size={16} />
                        </button>

                        {openActionMenu === template.id && (
                          <div className="absolute right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg z-50 py-1 w-40 animate-in slide-in-from-top-2 fade-in duration-200">
                            <button
                              onClick={() => { handleEdit(template); setOpenActionMenu(null); }}
                              className="w-full px-4 py-2.5 text-left text-xs font-bold text-slate-700 hover:bg-blue-50 hover:text-blue-600 flex items-center gap-2 transition-colors"
                            >
                              <Edit3 size={14} /> Editar
                            </button>
                            <button
                              onClick={() => handleDelete(template.id)}
                              className="w-full px-4 py-2.5 text-left text-xs font-bold text-slate-700 hover:bg-rose-50 hover:text-rose-600 flex items-center gap-2 transition-colors"
                            >
                              <Trash2 size={14} /> Eliminar
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">Tipo & Categoría</p>
                        <div className="flex items-center gap-2">
                          <span className={cn('px-2 py-0.5 rounded text-[10px] font-bold uppercase border',
                            template.type === 'demo'
                              ? 'bg-purple-50 border-purple-200 text-purple-700'
                              : 'bg-emerald-50 border-emerald-200 text-emerald-700')}>
                            {template.type}
                          </span>
                          <span className="font-bold text-slate-600 capitalize truncate">{template.category}</span>
                        </div>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">Estado</p>
                        {template.isActive
                          ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200"><CheckCircle2 size={10} /> Activo</span>
                          : <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-100 text-slate-600 border border-slate-200"><XCircle size={10} /> Inactivo</span>}
                      </div>
                    </div>

                    <div>
                      <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">Vapi Assistant ID</p>
                      <span className="bg-slate-50 px-2 py-1 rounded border border-slate-100 font-mono text-[10px] text-slate-500 block truncate">
                        {template.vapiBaseAssistantId}
                      </span>
                    </div>
                  </div>
                ))}

                {totalPages > 1 && (
                  <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between">
                    <button
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-1"
                    >
                      <ChevronLeft size={14} /> Anterior
                    </button>
                    <p className="text-xs text-slate-500 font-medium">
                      {currentPage} / {totalPages}
                    </p>
                    <button
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-1"
                    >
                      Siguiente <ChevronRight size={14} />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* ══════════════ VISTA FORMULARIO ══════════════ */}
      {view === 'form' && (
        <div className="max-w-5xl mx-auto animate-in slide-in-from-bottom-4">
          <button onClick={() => setView('list')}
            className="flex items-center gap-2 text-slate-500 hover:text-slate-900 font-bold mb-4 sm:mb-6 transition-colors text-sm">
            <ChevronLeft size={18} /> Volver al listado
          </button>

          <div className="bg-white rounded-xl sm:rounded-2xl border border-slate-200 shadow-lg overflow-hidden">

            <div className="p-4 sm:p-6 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
              <div>
                <h3 className="text-lg sm:text-xl font-black text-slate-900">
                  {formData.id ? 'Editar Plantilla' : 'Nueva Plantilla de Agente'}
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-xl">
                  Configura el comportamiento, prompt y datos de extracción del Agente.
                </p>
              </div>

              <div className="flex items-center gap-4 w-full lg:w-auto bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
                <label className="flex items-center justify-between sm:justify-start gap-4 cursor-pointer group w-full">
                  <div>
                    <span className="text-[11px] sm:text-xs font-black text-slate-700 uppercase block group-hover:text-emerald-600 transition-colors">
                      Estado Público
                    </span>
                    <span className="text-[9px] text-slate-400 block max-w-[140px] leading-tight mt-0.5">
                      {formData.isActive ? 'Disponible para ser usada por agentes.' : 'Oculta temporalmente del sistema.'}
                    </span>
                  </div>
                  <div className="relative flex-shrink-0">
                    <input type="checkbox" className="sr-only" checked={formData.isActive}
                      onChange={e => setFormData({ ...formData, isActive: e.target.checked })} />
                    <div className={cn('w-10 h-5 rounded-full transition-colors shadow-inner', formData.isActive ? 'bg-emerald-500' : 'bg-slate-200')}>
                      <div className={cn('w-3.5 h-3.5 bg-white rounded-full absolute top-0.5 shadow-sm transition-transform', formData.isActive ? 'translate-x-5' : 'translate-x-1')} />
                    </div>
                  </div>
                </label>
              </div>
            </div>

            <form noValidate onSubmit={handleSave} className={cn(
              "p-4 sm:p-8 space-y-6 sm:space-y-10 transition-all duration-500",
              isSaving && "opacity-60 pointer-events-none select-none blur-[1px] grayscale-[20%]"
            )}>
              {/* ── Sección 1: Info General ── */}
              <div className="space-y-3 sm:space-y-4">
                <h4 className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-widest flex items-center gap-2 border-b pb-2">
                  <Settings size={14} /> Info General
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
                  <div className="sm:col-span-2 md:col-span-2 space-y-1 sm:space-y-1.5">
                    <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase">Nombre Público *</label>
                    <input required value={formData.name || ''}
                      onChange={e => {
                        setFormData({ ...formData, name: e.target.value });
                        if (errors.name) setErrors({ ...errors, name: '' }); // Quita el rojo al escribir
                      }}
                      className={cn(
                        "w-full px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-medium outline-none transition-all",
                        errors.name ? "bg-rose-50 border-rose-500 border-2 text-rose-700 placeholder:text-rose-300" : "bg-slate-50 border border-slate-200 focus:ring-2 focus:ring-blue-100"
                      )}
                      placeholder="Ej: Agente Consultor BDR" />
                    {/* Esto muestra el texto "Requerido" en rojo abajo */}
                    {errors.name && <span className="text-[10px] text-rose-500 font-bold mt-1 block">{errors.name}</span>}



                  </div>

                  <div className="space-y-1 sm:space-y-1.5">
                    <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase">Categoría *</label>
                    <select required value={formData.category || ''}
                      onChange={e => {
                        setFormData({ ...formData, category: e.target.value });
                        if (errors.category) setErrors({ ...errors, category: '' });
                      }}
                      className={cn(
                        "w-full px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-medium focus:ring-2 focus:ring-blue-100 outline-none transition-all",
                        errors.category ? "bg-rose-50 border-rose-500 border-2 text-rose-700" : "bg-slate-50 border border-slate-200"
                      )}>
                      <option value="" disabled>Selecciona una categoría...</option>
                      <option value="ventas">Ventas</option>
                      <option value="cobranza">Cobranza</option>
                      <option value="atencion_cliente">Atención al Cliente</option>
                      <option value="soporte_tecnico">Soporte Técnico</option>
                      <option value="tecnologia_ti">Tecnología / TI</option>
                      <option value="agendamiento">Agendamiento de Citas</option>
                      <option value="recursos_humanos">Recursos Humanos</option>
                      <option value="encuestas">Encuestas y Calidad</option>
                      <option value="marketing_leads">Marketing y Leads</option>
                      <option value="logistica_envios">Logística y Envíos</option>
                      <option value="salud_medicina">Salud y Sector Médico</option>
                      <option value="educacion">Educación y E-learning</option>
                      <option value="finanzas_seguros">Finanzas y Seguros</option>
                      <option value="otro">Otro</option>
                    </select>
                    {errors.category && <span className="text-[10px] text-rose-500 font-bold mt-1 block">{errors.category}</span>}
                  </div>
                  <div className="space-y-1 sm:space-y-1.5">
                    <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase">Tipo de Plantilla</label>
                    <select
                      value={formData.type}
                      onChange={e => {
                        const newType = e.target.value;
                        setFormData({
                          ...formData,
                          type: newType,
                          allowDocuments: newType === 'produccion'
                        });
                      }}
                      className="w-full px-3 sm:px-4 py-2 sm:py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium focus:ring-2 focus:ring-blue-100 outline-none"
                    >
                      <option value="demo">Demo</option>
                      <option value="produccion">Producción</option>
                    </select>
                  </div>

                  <div className="space-y-1 sm:space-y-1.5">
                    <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase">Voz / Género</label>
                    <select value={formData.gender} onChange={e => setFormData({ ...formData, gender: e.target.value })}
                      className="w-full px-3 sm:px-4 py-2 sm:py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium focus:ring-2 focus:ring-blue-100 outline-none">
                      <option value="hombre">Hombre</option>
                      <option value="mujer">Mujer</option>
                    </select>
                  </div>

                </div>
                <div className="space-y-1 sm:space-y-1.5">
                  <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase">Descripción Breve</label>
                  <textarea rows={2} value={formData.description || ''}
                    onChange={e => {
                      setFormData({ ...formData, description: e.target.value });
                      if (errors.description) setErrors({ ...errors, description: '' });
                    }}
                    className={cn(
                      "w-full px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-medium focus:ring-2 focus:ring-blue-100 outline-none resize-none transition-all",
                      errors.description ? "bg-rose-50 border-rose-500 border-2 text-rose-700 placeholder:text-rose-300" : "bg-slate-50 border border-slate-200"
                    )}
                    placeholder="Describe qué hace este agente..." />
                  {errors.description && <span className="text-[10px] text-rose-500 font-bold mt-1 block">{errors.description}</span>}
                </div>
              </div>

              {/* ── Sección 2: Configuración VAPI ── */}
              <div className="space-y-3 sm:space-y-4">
                <h4 className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-widest flex items-center gap-2 border-b pb-2">
                  <MessageSquare size={14} /> Cerebro y Comportamiento (Vapi)
                </h4>

                <div className="space-y-1 sm:space-y-1.5 pt-2">
                  <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase">Cascarón en VAPI (Cerebro Base)</label>



                  <select
                    // ✨ AHORA SE BLOQUEA SI ESTAMOS EDITANDO
                    disabled={!!formData.id}
                    value={
                      existingVapiIds.some(v => v.id === formData.vapiBaseAssistantId)
                        ? formData.vapiBaseAssistantId
                        : (formData.vapiBaseAssistantId ? 'custom' : '')
                    }
                    onChange={e => {
                      const val = e.target.value;
                      if (val !== 'custom') {
                        setFormData({ ...formData, vapiBaseAssistantId: val });
                      }
                    }}
                    // ✨ CAMBIA DE COLOR Y CURSOR SI ESTÁ DESHABILITADO
                    className={cn(
                      "w-full px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-medium outline-none transition-colors",
                      formData.id
                        ? "bg-slate-100 border border-slate-200 text-slate-500 cursor-not-allowed opacity-80"
                        : "bg-slate-50 border border-slate-200 focus:ring-2 focus:ring-blue-100 cursor-pointer"
                    )}
                  >
                    <option value="" className="font-bold text-blue-600">✨ Crear NUEVO cascarón automáticamente</option>

                    {existingVapiIds.length > 0 && (
                      <optgroup label="Reutilizar Cascarón Existente:">
                        {existingVapiIds.map((vapi) => (
                          <option key={vapi.id} value={vapi.id}>
                            Reutilizar de: {vapi.name} ({vapi.id.substring(0, 8)}...)
                          </option>
                        ))}
                      </optgroup>
                    )}

                    {formData.vapiBaseAssistantId && !existingVapiIds.some(v => v.id === formData.vapiBaseAssistantId) && (
                      <option value="custom">ID Actual: {formData.vapiBaseAssistantId.substring(0, 8)}...</option>
                    )}
                  </select>

                  {/* ✨ EL TEXTO DE ABAJO TAMBIÉN CAMBIA DEPENDIENDO DEL MODO */}
                  {formData.id ? (
                    <p className="text-[10px] text-amber-600 font-bold mt-1 flex items-center gap-1">
                      <AlertCircle size={10} /> Por seguridad, el cascarón base no se puede cambiar al editar.
                    </p>
                  ) : (
                    <p className="text-[10px] text-slate-400 mt-1">Selecciona "Crear NUEVO" si quieres que se genere uno automático en Vapi.</p>
                  )}

                </div>




                <div className="bg-blue-50/50 border border-blue-100 rounded-xl p-3 sm:p-4 text-xs text-blue-800 mt-4">
                  <div className="flex gap-2">
                    <AlertCircle size={16} className="text-blue-500 flex-shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-bold">Uso de Variables Dinámicas</p>
                      <p className="opacity-90 leading-relaxed">
                        Puedes personalizar el saludo o el prompt usando llaves <code className="bg-white px-1 py-0.5 rounded font-bold text-blue-600 shadow-sm">{'{variable}'}</code>.
                        El sistema reemplazará automáticamente estas llaves por los datos reales del cliente antes de iniciar la llamada.
                      </p>
                      <p className="opacity-90 leading-relaxed">
                        <strong>Ejemplo de saludo:</strong> <em>"Buenas tardes {'{nombre}'}, le llamo de {'{empresa}'}..."</em>
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-1 sm:space-y-1.5 pt-2">
                  <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase">Mensaje de Saludo Inicial *</label>
                  <input required value={formData.firstMessageBase || ''}
                    onChange={e => {
                      setFormData({ ...formData, firstMessageBase: e.target.value });
                      if (errors.firstMessageBase) setErrors({ ...errors, firstMessageBase: '' });
                    }}
                    className={cn(
                      "w-full px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-medium focus:ring-2 focus:ring-blue-100 outline-none transition-all",
                      errors.firstMessageBase ? "bg-rose-50 border-rose-500 border-2 text-rose-700 placeholder:text-rose-300" : "bg-slate-50 border border-slate-200"
                    )}
                    placeholder="Ej: Hola {nombre}, ¿cómo te encuentras hoy?" />
                  {errors.firstMessageBase && <span className="text-[10px] text-rose-500 font-bold mt-1 block">{errors.firstMessageBase}</span>}
                </div>

                <div className="space-y-1 sm:space-y-1.5">
                  <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase">System Prompt *</label>
                  <textarea required rows={6} value={formData.systemPromptBase || ''}
                    onChange={e => {
                      setFormData({ ...formData, systemPromptBase: e.target.value });
                      if (errors.systemPromptBase) setErrors({ ...errors, systemPromptBase: '' });
                    }}
                    className={cn(
                      "w-full px-3 sm:px-4 py-2 sm:py-3 rounded-xl text-[10px] sm:text-xs font-mono focus:ring-2 focus:ring-blue-100 outline-none resize-none leading-relaxed transition-all",
                      errors.systemPromptBase ? "bg-rose-50 border-rose-500 border-2 text-rose-700 placeholder:text-rose-300" : "bg-slate-50 border border-slate-200"
                    )}
                    placeholder="PERSONA: Eres un asistente experto hablando con {nombre} para ofrecerle un descuento del {descuento}%..." />
                  {errors.systemPromptBase && <span className="text-[10px] text-rose-500 font-bold mt-1 block">{errors.systemPromptBase}</span>}
                </div>
              </div>

              {/* ── Sección 3: Arrays Dinámicos ── */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
                <div className="space-y-3 sm:space-y-4">
                  <h4 className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-widest flex items-center gap-2 border-b pb-2">
                    <ListChecks size={14} /> Requisitos
                  </h4>
                  <div className="space-y-2">
                    {toStringArray(formData.requirements).map((req, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <input value={req} onChange={e => updateRequirement(index, e.target.value)}
                          className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:border-blue-400 outline-none"
                          placeholder={`Requisito ${index + 1}`} />
                        <button type="button" onClick={() => removeRequirement(index)}
                          className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg"><Trash2 size={14} /></button>
                      </div>
                    ))}
                    <button type="button" onClick={addRequirement}
                      className="text-[10px] font-bold text-blue-600 hover:underline flex items-center gap-1 mt-2">+ Añadir Regla</button>
                  </div>
                </div>

                <div className="space-y-3 sm:space-y-4">
                  <h4 className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-widest flex items-center gap-2 border-b pb-2">
                    <Users size={14} /> Campos de Contacto
                  </h4>
                  <div className="bg-slate-50/50 border border-slate-200 rounded-xl p-3 sm:p-4">
                    <p className="text-[10px] sm:text-xs text-slate-500 mb-3 font-medium">Define la estructura de los datos de contacto que se pedirán.</p>

                    <div className="hidden sm:grid grid-cols-12 gap-2 mb-2 px-2 text-[10px] font-bold text-slate-400 uppercase">
                      <div className="col-span-4">Key (Sistema)</div>
                      <div className="col-span-6">Label (Para el Cliente)</div>
                      <div className="col-span-2 text-center">Requerido</div>
                    </div>

                    {(formData.contactFields || []).map((cf, index) => (
                      <div key={index} className="grid grid-cols-1 sm:grid-cols-12 gap-2 mb-3 sm:mb-2 bg-white p-3 sm:p-0 rounded-lg sm:rounded-none border sm:border-0 border-slate-200 relative group">

                        <button type="button" onClick={() => removeContactFieldObj(index)}
                          className="sm:hidden absolute top-2 right-2 p-1 text-slate-400 hover:text-rose-500 bg-slate-50 rounded">
                          <Trash2 size={12} />
                        </button>

                        <div className="sm:col-span-4 space-y-1 sm:space-y-0">
                          <label className="sm:hidden text-[10px] font-bold text-slate-400 uppercase">Key</label>
                          <input value={cf.key} onChange={e => updateContactFieldObj(index, 'key', e.target.value)}
                            className="w-full px-3 py-2 sm:py-1.5 bg-white border border-slate-200 rounded text-xs font-mono outline-none focus:border-blue-400"
                            placeholder="ej: LimiteCredito" />
                        </div>

                        <div className="sm:col-span-6 space-y-1 sm:space-y-0">
                          <label className="sm:hidden text-[10px] font-bold text-slate-400 uppercase">Label</label>
                          <input value={cf.label} onChange={e => updateContactFieldObj(index, 'label', e.target.value)}
                            className="w-full px-3 py-2 sm:py-1.5 bg-white border border-slate-200 rounded text-xs outline-none focus:border-blue-400"
                            placeholder="Ej. Límite de Crédito (Monto)" />
                        </div>

                        <div className="sm:col-span-2 flex items-center justify-between sm:justify-center gap-2 pt-2 sm:pt-0">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input type="checkbox" checked={cf.required || false}
                              onChange={e => updateContactFieldObj(index, 'required', e.target.checked)}
                              className="rounded text-blue-600 focus:ring-blue-500 w-3.5 h-3.5" />
                            <span className="sm:hidden text-[10px] font-bold text-slate-600 uppercase">Requerido</span>
                          </label>

                          <button type="button" onClick={() => removeContactFieldObj(index)}
                            className="hidden sm:flex p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg ml-2 transition-colors">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                    <button type="button" onClick={addContactFieldObj}
                      className="text-[10px] font-bold text-blue-600 hover:underline flex items-center gap-1 mt-3 ml-1">
                      <Plus size={12} /> Añadir Campo
                    </button>
                  </div>
                </div>
              </div>

              {/* ── Sección 4: Structured Output Schema ── */}
              <div className="space-y-3 sm:space-y-4">
                <h4 className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-widest flex items-center gap-2 border-b pb-2">
                  <Database size={14} /> Esquema de Salida
                </h4>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 sm:p-4 overflow-x-auto">
                  <div className="hidden sm:grid grid-cols-12 gap-2 mb-2 px-2 text-[10px] font-bold text-slate-500 uppercase">
                    <div className="col-span-3">Key</div>
                    <div className="col-span-6">Descripción</div>
                    <div className="col-span-2">Tipo</div>
                    <div className="col-span-1" />
                  </div>
                  {schemaFields.map((field) => (
                    <div key={field.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 mb-3 sm:mb-2 bg-white p-3 sm:p-0 rounded-lg sm:rounded-none border sm:border-0 border-slate-200">
                      <div className="sm:col-span-3">
                        <label className="sm:hidden text-[10px] font-bold text-slate-500 uppercase mb-1 block">Key</label>
                        <input value={field.key} onChange={e => updateSchemaField(field.id, 'key', e.target.value)}
                          className="w-full px-3 py-2 sm:py-1.5 bg-white border border-slate-200 rounded text-xs font-mono outline-none"
                          placeholder="ej: interes_venta" />
                      </div>
                      <div className="sm:col-span-6">
                        <label className="sm:hidden text-[10px] font-bold text-slate-500 uppercase mb-1 block">Descripción</label>
                        <input value={field.description} onChange={e => updateSchemaField(field.id, 'description', e.target.value)}
                          className="w-full px-3 py-2 sm:py-1.5 bg-white border border-slate-200 rounded text-xs outline-none"
                          placeholder="TRUE si el cliente..." />
                      </div>
                      <div className="sm:col-span-2 flex gap-2">
                        <div className="flex-1">
                          <label className="sm:hidden text-[10px] font-bold text-slate-500 uppercase mb-1 block">Tipo</label>
                          <select value={field.type} onChange={e => updateSchemaField(field.id, 'type', e.target.value)}
                            className="w-full px-2 py-2 sm:py-1.5 bg-white border border-slate-200 rounded text-xs outline-none">
                            <option value="string">string</option>
                            <option value="boolean">boolean</option>
                            <option value="number">number</option>
                          </select>
                        </div>
                        <button type="button" onClick={() => removeSchemaField(field.id)}
                          className="sm:col-span-1 flex items-end pb-2 sm:pb-0 sm:items-center sm:justify-center">
                          <span className="p-2 sm:p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg block"><Trash2 size={14} /></span>
                        </button>
                      </div>
                    </div>
                  ))}
                  <button type="button" onClick={addSchemaField}
                    className="text-[10px] font-bold text-blue-600 hover:underline flex items-center gap-1 mt-2 ml-2">+ Añadir Variable</button>
                </div>
              </div>

              {/* ── Sección 5: Field Schema (UI Builder) ── */}
              <div className="space-y-3 sm:space-y-4">
                <h4 className="text-xs sm:text-sm font-black text-emerald-700 uppercase tracking-widest flex items-center gap-2 border-b border-emerald-100 pb-2">
                  <LayoutTemplate size={14} /> Constructor de UI
                  {formData.type === 'produccion' ? (
                    <span className="ml-auto bg-rose-100 text-rose-700 px-2 py-0.5 rounded text-[9px] font-bold tracking-normal uppercase shadow-sm">Obligatorio</span>
                  ) : (
                    <span className="ml-auto bg-slate-200 text-slate-600 px-2 py-0.5 rounded text-[9px] font-bold tracking-normal uppercase shadow-sm">Opcional</span>
                  )}
                </h4>

                <div className="bg-emerald-50/50 border border-emerald-200 rounded-xl p-3 sm:p-4 transition-all duration-500">
                  <p className="text-[10px] sm:text-xs text-emerald-800 mb-3 sm:mb-4 font-medium">
                    {formData.type === 'produccion'
                      ? 'Define las reglas de negocio y adjunta un documento de ejemplo para esta plantilla.'
                      : 'Campos visuales que verá el cliente (Opcional para demos).'}
                  </p>

                  {uiFields.map((field) => (
                    <div key={field.id} className="mb-3 sm:mb-4 bg-white p-3 sm:p-4 border border-emerald-100 rounded-xl shadow-sm relative animate-in fade-in slide-in-from-bottom-2 duration-300">
                      <button type="button" onClick={() => removeUiField(field.id)}
                        className="absolute top-3 right-3 p-1.5 text-slate-400 hover:text-rose-500 bg-slate-50 hover:bg-rose-50 rounded-md transition-colors z-10">
                        <Trash2 size={14} />
                      </button>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 pr-8 sm:pr-0">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-500 uppercase">Key</label>
                          <input value={field.key} onChange={e => updateUiField(field.id, 'key', e.target.value)}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs font-mono outline-none focus:border-emerald-400 transition-colors"
                            placeholder="ej: banco_nombre" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-500 uppercase">Label</label>
                          <input value={field.label} onChange={e => updateUiField(field.id, 'label', e.target.value)}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs outline-none focus:border-emerald-400 transition-colors"
                            placeholder="Nombre del Banco" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-500 uppercase">Tipo</label>
                          <select value={field.type} onChange={e => updateUiField(field.id, 'type', e.target.value)}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs outline-none focus:border-emerald-400 transition-colors">
                            <option value="text">Texto Corto</option>
                            <option value="textarea">Texto Largo</option>
                            <option value="info_block">Bloque Info</option>
                          </select>
                        </div>
                      </div>

                      <div className="mt-3">
                        {field.type === 'info_block' ? (
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-500 uppercase">Contenido</label>
                            <textarea rows={2} value={field.content || ''} onChange={e => updateUiField(field.id, 'content', e.target.value)}
                              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs outline-none focus:border-emerald-400 resize-none transition-colors"
                              placeholder="Explicación..." />
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-slate-500 uppercase">Placeholder</label>
                              <input value={field.placeholder || ''} onChange={e => updateUiField(field.id, 'placeholder', e.target.value)}
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs outline-none focus:border-emerald-400 transition-colors"
                                placeholder="Ej. Escribe aquí..." />
                            </div>
                            <div className="flex items-center gap-2 pt-4">
                              <input type="checkbox" id={`req-${field.id}`} checked={field.required || false}
                                onChange={e => updateUiField(field.id, 'required', e.target.checked)}
                                className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 transition-transform active:scale-90" />
                              <label htmlFor={`req-${field.id}`} className="text-[10px] font-bold text-slate-600 cursor-pointer hover:text-emerald-700 transition-colors">Obligatorio</label>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  <button type="button" onClick={addUiField}
                    className="text-[10px] font-bold text-emerald-700 hover:bg-emerald-100/50 px-2 py-1 rounded transition-colors flex items-center gap-1 mt-2">
                    <Plus size={12} /> Añadir Campo UI
                  </button>

                  {formData.type === 'produccion' && (
                    <div className="mt-6 pt-5 border-t border-emerald-200/60 animate-in fade-in slide-in-from-top-4 duration-500">
                      <h5 className="text-[11px] sm:text-xs font-black text-emerald-800 uppercase mb-3 flex items-center gap-2">
                        <FileText size={14} className="text-emerald-600" /> Archivo de Ejemplo (Base de Conocimiento)
                      </h5>
                      <div className="flex flex-col md:flex-row items-stretch gap-4">
                        <div className="flex-1 relative group bg-white border-2 border-dashed border-emerald-300 rounded-xl p-4 sm:p-6 flex flex-col items-center justify-center text-center cursor-pointer hover:border-emerald-500 hover:bg-emerald-50/50 transition-all duration-300 overflow-hidden">
                          <div className="absolute inset-0 bg-emerald-400/5 opacity-0 group-hover:opacity-100 transition-opacity animate-pulse" />
                          <Upload size={28} className="text-emerald-400 mb-2 group-hover:-translate-y-1.5 transition-transform duration-300" />
                          <p className="text-xs font-bold text-slate-700 group-hover:text-emerald-700 transition-colors">Haz clic para subir un archivo de ejemplo</p>
                          <p className="text-[10px] text-slate-400 mt-1">Solo PDF, DOC o DOCX</p>
                          <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" accept=".pdf,.doc,.docx"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) { setSelectedExampleFile(file); setFormData({ ...formData, exampleFileName: file.name }); }
                            }}
                          />
                        </div>

                        <div className="md:w-1/3 flex flex-col justify-center bg-white border border-slate-200 p-4 rounded-xl shadow-sm hover:shadow-md transition-shadow">
                          <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Archivo Seleccionado</p>
                          {(formData.exampleFileName || selectedExampleFile) ? (
                            <div className="flex items-center gap-3 animate-in fade-in zoom-in duration-300">
                              <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg">
                                <FileText size={18} />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-bold text-slate-800 truncate" title={selectedExampleFile?.name || formData.exampleFileName}>
                                  {selectedExampleFile?.name || formData.exampleFileName}
                                </p>
                                <p className="text-[9px] text-emerald-600 font-bold mt-0.5">Cargado correctamente</p>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2 text-slate-400 opacity-70">
                              <XCircle size={14} />
                              <p className="text-[11px] italic font-medium">Ningún archivo subido</p>
                            </div>
                          )}
                        </div>

                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* ── Sección 6: Archivos de Entrenamiento ── */}
              <div className="space-y-3 sm:space-y-4">
                <h4 className="text-xs sm:text-sm font-black text-indigo-700 uppercase tracking-widest flex items-center gap-2 border-b border-indigo-100 pb-2">
                  <BookOpen size={14} /> Entrenamiento
                </h4>
                <div className="bg-indigo-50/50 p-4 sm:p-6 rounded-xl border border-indigo-100">
                  <p className="text-[10px] sm:text-xs text-indigo-800 mb-3 sm:mb-4 font-medium">Sube documentos para contexto adicional.</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                    <div className="border-2 border-dashed border-indigo-200 rounded-xl p-4 flex flex-col items-center justify-center text-center hover:bg-white transition-colors relative group cursor-pointer bg-white min-h-[100px]">
                      <Upload size={20} className="text-indigo-400 mb-2 group-hover:text-indigo-600 transition-colors" />
                      <p className="text-[10px] sm:text-xs font-bold text-slate-700">Añadir Archivo</p>
                      <p className="text-[10px] text-slate-400 mt-1">PDF, DOC, DOCX</p>
                      <input type="file" multiple accept=".pdf,.doc,.docx" className="absolute inset-0 opacity-0 cursor-pointer"
                        onChange={(e) => { if (e.target.files) setTrainingFiles(prev => [...prev, ...Array.from(e.target.files!)]); }} />
                    </div>
                    <div className="space-y-2">
                      <p className="text-[10px] font-bold text-slate-500 uppercase">Archivos:</p>
                      {(formData.preloadedFiles || []).map((file, index) => (
                        <div key={`exist-${index}`} className="flex items-center justify-between px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs">
                          <span className="flex items-center gap-2 truncate font-medium text-slate-600">
                            <FileText size={14} className="text-indigo-500 flex-shrink-0" /> {file.name}
                          </span>
                          <button type="button" onClick={() => removeExistingPreloadedFile(index)} className="text-slate-400 hover:text-rose-500"><X size={14} /></button>
                        </div>
                      ))}
                      {trainingFiles.map((file, index) => (
                        <div key={`new-${index}`} className="flex items-center justify-between px-3 py-2 bg-indigo-50 border border-indigo-100 rounded-lg text-xs">
                          <span className="flex items-center gap-2 truncate font-bold text-indigo-700">
                            <FileText size={14} className="flex-shrink-0" /> {file.name}
                            <span className="text-[9px] bg-indigo-200 text-indigo-800 px-1.5 rounded">NUEVO</span>
                          </span>
                          <button type="button" onClick={() => removeTrainingFile(index)} className="text-slate-400 hover:text-rose-500"><X size={14} /></button>
                        </div>
                      ))}
                      {(formData.preloadedFiles?.length === 0 && trainingFiles.length === 0) && (
                        <p className="text-[10px] text-slate-400 italic">No hay archivos.</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* ── Botones Rediseñados y Animados ── */}
              <div className="pt-4 sm:pt-6 border-t border-slate-100 flex flex-col sm:flex-row justify-end gap-3 sm:gap-4">

                <button type="button" disabled={isSaving} onClick={() => setView('list')}
                  className="px-6 py-2 sm:py-2.5 border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-50 transition-all disabled:opacity-50 order-2 sm:order-1 active:scale-95">
                  Cancelar
                </button>

                <button type="submit" disabled={isSaving}
                  className={cn(
                    "relative overflow-hidden py-2 sm:py-2.5 rounded-xl text-xs font-bold shadow-md active:scale-95 transition-all duration-300 flex justify-center items-center order-1 sm:order-2",
                    isSaving
                      ? "bg-blue-600 text-white w-full sm:w-36 cursor-wait"
                      : "bg-slate-900 hover:bg-slate-800 text-white w-full sm:w-44"
                  )}
                >
                  {isSaving && <div className="absolute inset-0 bg-white/20 animate-pulse" />}

                  {isSaving ? (
                    <div className="flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2 duration-300">
                      <Loader2 size={14} className="animate-spin" />
                      <span>Guardando</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 animate-in fade-in zoom-in duration-300">
                      <Save size={14} />
                      <span>Guardar Plantilla</span>
                    </div>
                  )}
                </button>

              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminTemplates;