import React, { useRef, useState, useEffect } from 'react';
import {
  Bot, Headphones, CreditCard,
  UploadCloud, FileText, X, CheckCircle2,
  BookOpen, AlignLeft, FileUp, Users,
  TrendingUp, AlertCircle, ChevronLeft, ChevronRight, Loader2, Database, Sparkles, Zap, Trash2
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../../../config/api'; 

const MOCK_CATEGORIES = [
  { id: 'all',       label: 'Todos'         },
  { id: 'comercial', label: 'Comercial'     },
  { id: 'ops',       label: 'Operaciones'   },
  { id: 'custom',    label: 'Personalizado' },
];

const MOCK_TEMPLATES = [
  {
    id: 'prod_ventas_v1', category: 'comercial',
    name: 'Ejecutivo de Ventas Premium',
    tag: 'Comercial', tagColor: 'emerald', icon: TrendingUp,
    desc: 'Agente experto en prospección. Diseñado para perfilar al cliente y manejar objeciones.',
    placeholder: 'Ejemplo:\n- Somos "Tarjetas ABC".\n- Ofrecemos la tarjeta Oro sin anualidad.\n- Requisito: Ingreso de $15,000 MXN...',
    requirements: ["Tener claro el precio final de tu producto."],
    exampleUrl: null, exampleFileName: null,
    contactFields: [],
    fieldSchema: [
      { key: "nombre_producto", label: "Nombre de tu producto o servicio principal" },
      { key: "precio_y_promociones", label: "Precio base y promociones vigentes" },
      { key: "objetivo_llamada", label: "¿Qué quieres lograr con la llamada?" }
    ]
  }
];

const TAG_COLORS: Record<string, string> = {
  emerald: 'bg-emerald-50 text-emerald-600 border-emerald-200',
  amber:   'bg-amber-50 text-amber-600 border-amber-200',
  blue:    'bg-blue-50 text-blue-600 border-blue-200',
  violet:  'bg-violet-50 text-violet-600 border-violet-200',
  default: 'bg-slate-50 text-slate-600 border-slate-200',
};

const getDynamicIcon = (name: string) => {
  const n = name.toLowerCase();
  if (n.includes('venta') || n.includes('prospecc')) return TrendingUp;
  if (n.includes('cobranza') || n.includes('pago')) return CreditCard;
  if (n.includes('soporte') || n.includes('técnico')) return Headphones;
  if (n.includes('atención') || n.includes('cliente')) return Users;
  return Bot;
};

const getDynamicColor = (category: string) => {
  const c = category.toLowerCase();
  if (c.includes('comercial') || c.includes('venta')) return 'emerald';
  if (c.includes('ops') || c.includes('operacion')) return 'amber';
  if (c.includes('custom') || c.includes('personalizado')) return 'violet';
  return 'blue';
};

interface Step1Props {
  form: any;
  handleInputChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  setForm: React.Dispatch<React.SetStateAction<any>>;
  isEditing?: boolean; 
  setFilesToDelete?: React.Dispatch<React.SetStateAction<string[]>>; // ✨ Recibimos la función de la papelera
}

export const Step1Template: React.FC<Step1Props> = ({ form, handleInputChange, setForm, isEditing, setFilesToDelete }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [templates, setTemplates] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>(MOCK_CATEGORIES);
  const [isLoading, setIsLoading] = useState(true);
  
  const [activeCategory, setActiveCategory] = useState('all');
  const [knowledgeTab, setKnowledgeTab] = useState<'text' | 'files'>('text');
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  const [iaAttempts, setIaAttempts] = useState(0); 
  
  const fileWarnings = form.fileWarnings || {};

  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 4;
  const MAX_CHARS = 10000;
  
  const MAX_FILE_MB = 10; 
  const MAX_TOTAL_MB = 25; 
  const MAX_TOTAL_BYTES = MAX_TOTAL_MB * 1024 * 1024;

  useEffect(() => {
    const fetchDynamicTemplates = async () => {
      try {
        const res = await api.get('/templace/obtenerTemplaceOficial');
        if (res.data && res.data.length > 0) {
          const mappedTemplates = res.data.map((t: any) => ({
            id: t.id,
            category: t.category || 'ops',
            name: t.title || t.name || 'Agente IA',
            tag: t.tag || t.category || 'General',
            tagColor: t.tagColor || getDynamicColor(t.category || ''),
            icon: getDynamicIcon(t.title || t.name || ''),
            desc: t.description || t.desc || 'Plantilla optimizada.',
            placeholder: t.placeholder || 'Escribe los detalles aquí...',
            requirements: t.requirements || [],
            exampleUrl: t.exampleUrl || null,
            exampleFileName: t.exampleFileName || 'Ejemplo.pdf',
            contactFields: t.contactFields || [],
            fieldSchema: t.fieldSchema || [] 
          }));

          const uniqueCats = Array.from(new Set(mappedTemplates.map((t: any) => t.category)));
          const dynamicCategories = [
            { id: 'all', label: 'Todos' },
            ...uniqueCats.map((c: any) => ({ 
              id: c, 
              label: String(c).charAt(0).toUpperCase() + String(c).slice(1) 
            }))
          ];

          setTemplates(mappedTemplates);
          setCategories(dynamicCategories);
        } else {
          setTemplates(MOCK_TEMPLATES);
        }
      } catch (error) {
        toast.error("Error al cargar las plantillas.");
        setTemplates(MOCK_TEMPLATES);
      } finally {
        setIsLoading(false);
      }
    };
    fetchDynamicTemplates();
  }, []);

  const filtered = activeCategory === 'all'
    ? templates
    : templates.filter(t => t.category === activeCategory);

  // ✨ LA MAGIA: Si estamos editando, filtramos el arreglo para que SOLO quede la que ya eligió
  const templatesParaMostrar = isEditing && form.templateId
    ? filtered.filter(t => t.id === form.templateId) 
    : filtered;

  const totalPages = Math.ceil(templatesParaMostrar.length / ITEMS_PER_PAGE);
  const paginatedTemplates = templatesParaMostrar.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  useEffect(() => { setCurrentPage(1); }, [activeCategory]);

  const handleTemplateSelect = (id: string) => {
    if (isEditing) return; // ✨ Bloqueamos el cambio de plantilla si está editando
    const selectedTpl = templates.find(t => t.id === id);
    setForm((p: any) => ({ 
      ...p, 
      templateId: id,
      templateContactFields: selectedTpl?.contactFields || [],
      templateAnswers: p.templateAnswers || {}
    }));
  };

  // ✨ Calculamos el peso SOLO de los archivos nuevos (Files), porque los de Vapi (strings) no ocupan espacio local
  const currentTotalBytes = form.knowledgeFiles?.reduce((acc: number, file: any) => {
      return file instanceof File ? acc + file.size : acc;
  }, 0) || 0;
  
  const currentTotalMB = (currentTotalBytes / (1024 * 1024)).toFixed(2);
  const percentUsed = Math.min(100, (currentTotalBytes / MAX_TOTAL_BYTES) * 100);
  const isNearingLimit = percentUsed > 85;

  const processFiles = async (files: File[]) => {
    const validFiles: File[] = [];
    let bytesAcumuladosTemporales = currentTotalBytes; 

    for (const file of files) {
      const isPDForTXT = file.type === 'application/pdf' || file.type === 'text/plain';
      
      if (!isPDForTXT) { 
        toast.warning(`El archivo "${file.name}" no es PDF ni TXT.`); 
        continue; 
      }
      
      if (file.size > MAX_FILE_MB * 1024 * 1024) { 
        toast.warning(`El archivo "${file.name}" supera el límite individual de ${MAX_FILE_MB}MB.`); 
        continue; 
      }

      if (bytesAcumuladosTemporales + file.size > MAX_TOTAL_BYTES) {
        toast.error(`No hay espacio suficiente. Límite global de ${MAX_TOTAL_MB}MB alcanzado.`);
        break; 
      }

      validFiles.push(file);
      bytesAcumuladosTemporales += file.size; 
    }

    if (validFiles.length === 0) return;

    setForm((p: any) => ({ ...p, knowledgeFiles: [...(p.knowledgeFiles || []), ...validFiles] }));
    toast.success(`${validFiles.length} archivo(s) agregado(s).`);

    const fileToAnalyze = validFiles[0]; 
    const currentTplId = form.templateId;
    const selectedTpl = templates.find(t => t.id === currentTplId);

    if (selectedTpl && selectedTpl.fieldSchema && selectedTpl.fieldSchema.length > 0) {
      if (iaAttempts >= 10) {
        toast.info('Escribe las reglas manualmente (límite de IA alcanzado).');
        return;
      }

      setIaAttempts(prev => prev + 1);
      setIsAnalyzing(true);
      const toastId = toast.loading('🧠 Analizando documento con IA...');

      const formDataObj = new FormData();
      formDataObj.append('file', fileToAnalyze); 
      formDataObj.append('templateId', currentTplId); 

      try {
        const res = await api.post('/openai/analizar-documento', formDataObj, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });

        const { datosExtraidos } = res.data;
        
        let textoFormateado = `\n\n--- INFORMACIÓN EXTRAÍDA DE ${fileToAnalyze.name} ---\n`;
        selectedTpl.fieldSchema.forEach((field: any) => {
          if (datosExtraidos[field.key]) {
            textoFormateado += `🔹 ${field.label}:\n${datosExtraidos[field.key]}\n\n`;
          }
        });

        setForm((prev: any) => {
          const nextWarnings = { ...(prev.fileWarnings || {}) };
          delete nextWarnings[fileToAnalyze.name];

          return {
            ...prev,
            templateAnswers: {
              ...(prev.templateAnswers || {}),
              'texto_base': (prev.templateAnswers?.['texto_base'] || '') + textoFormateado
            },
            fileWarnings: nextWarnings 
          };
        });

        toast.success('✨ ¡Formulario auto-completado!', { id: toastId });
        setKnowledgeTab('text'); 

      } catch (error: any) {
        const mensajeCorto = 'El formato no es legible. Parece una imagen escaneada o no contiene texto útil.';
        toast.warning(`⚠️ Archivo no legible`, { id: toastId, duration: 5000 });
        
        setForm((prev: any) => ({
          ...prev,
          fileWarnings: {
            ...(prev.fileWarnings || {}),
            [fileToAnalyze.name]: mensajeCorto 
          }
        }));
      } finally {
        setIsAnalyzing(false);
      }
    } else {
      toast.error("Esta plantilla no tiene campos para auto-rellenar.");
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    await processFiles(Array.from(e.target.files));
    e.target.value = '';
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (!form.templateId || percentUsed >= 100) return;
    const files = Array.from(e.dataTransfer.files);
    await processFiles(files);
  };

  // ✨ NUEVA LÓGICA DE BORRADO: Soporta archivos viejos (strings) y nuevos (Files)
  const removeFile = (i: number) => {
    setForm((p: any) => {
      const fileToRemove = p.knowledgeFiles[i];
      const nextWarnings = { ...(p.fileWarnings || {}) };

      if (typeof fileToRemove === 'string' && setFilesToDelete) {
        // Es un archivo viejo guardado en Vapi, lo anotamos en la papelera
        setFilesToDelete(prev => [...prev, fileToRemove]);
      } else if (fileToRemove && fileToRemove.name) {
        // Es un archivo nuevo local, solo borramos posibles advertencias
        delete nextWarnings[fileToRemove.name]; 
      }

      return { 
        ...p, 
        knowledgeFiles: p.knowledgeFiles.filter((_: any, idx: number) => idx !== i),
        fileWarnings: nextWarnings
      };
    });
  };

  const selectedTpl = templates.find(t => t.id === form.templateId);
  const currentTextValue = form.templateAnswers?.['texto_base'] || '';
  const currentChars = currentTextValue.length;
  const isOverCharLimit = currentChars > MAX_CHARS;

  return (
    <div className="grid md:grid-cols-[1.2fr_1fr] lg:grid-cols-[1.3fr_1fr] gap-6 animate-in slide-in-from-right-6 duration-300">
      
      {/* COLUMNA IZQUIERDA: PLANTILLAS */}
      {/* ✨ Si está editando, bajamos la opacidad y bloqueamos interacciones */}
      <div className={`space-y-4 flex flex-col h-full w-full overflow-hidden ${isEditing ? 'opacity-60 pointer-events-none' : ''}`}>
        <div className="mt-2">
          <h2 className="text-xl font-black text-slate-900 flex items-center gap-2 tracking-tight">
            <Bot className="text-blue-600" size={24} /> Especialidad
          </h2>
          <p className="text-[11px] text-slate-500 font-medium mt-0.5">
            {isEditing ? 'No puedes cambiar la especialidad al editar.' : 'Elige el comportamiento base de tu agente.'}
          </p>
        </div>

        <div className="w-full relative">
          <div className="flex gap-1.5 p-1.5 bg-slate-100/80 border border-slate-200 rounded-xl overflow-x-auto whitespace-nowrap snap-x snap-mandatory [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
            {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`snap-start px-4 py-2 rounded-lg text-[10px] font-extrabold tracking-widest transition-all duration-300 uppercase flex-shrink-0
                  ${activeCategory === cat.id
                    ? 'bg-white text-blue-600 shadow-sm border border-slate-200/80 scale-100'
                    : 'text-slate-400 hover:text-slate-700 hover:bg-slate-200/50 scale-[0.98]'
                  }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
          <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-white to-transparent pointer-events-none rounded-r-xl" />
        </div>

        <div className="flex-1 flex flex-col min-h-[260px] relative">
          {isLoading ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-blue-500 z-10 bg-white/50 backdrop-blur-sm rounded-2xl">
               <Loader2 size={32} className="animate-spin mb-2" />
               <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Cargando...</span>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 content-start">
                {paginatedTemplates.map(tpl => {
                  const isSelected = form.templateId === tpl.id;
                  const Icon = tpl.icon || Bot;
                  const tagClass = TAG_COLORS[tpl.tagColor] || TAG_COLORS.default;
                  return (
                    <div
                      key={tpl.id}
                      onClick={() => handleTemplateSelect(tpl.id)}
                      className={`relative group text-left p-3.5 rounded-2xl border-2 transition-all duration-200 cursor-pointer bg-white
                        ${isSelected
                          ? 'border-blue-500 bg-blue-50/40 shadow-md ring-2 ring-blue-500/10 scale-[1.01]'
                          : 'border-slate-200 hover:border-blue-300 hover:shadow-sm'
                        }`}
                    >
                      {isSelected && (
                        <div className="absolute top-3.5 right-3.5 text-blue-500 animate-in zoom-in duration-200">
                          <CheckCircle2 size={18} className="fill-blue-100" />
                        </div>
                      )}
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-2.5 transition-all duration-200 shadow-sm
                        ${isSelected ? 'bg-blue-600 text-white shadow-blue-500/30' : 'bg-slate-100 text-slate-500 border border-slate-200'}`}>
                        <Icon size={18} strokeWidth={2.5} />
                      </div>
                      <div className={`inline-flex items-center gap-1 border rounded-full px-2 py-0.5 mb-1.5 ${tagClass}`}>
                        <span className="text-[8px] font-black tracking-widest uppercase">{tpl.tag}</span>
                      </div>
                      <h3 className={`text-sm font-black leading-tight mb-1 ${isSelected ? 'text-blue-900' : 'text-slate-800'}`}>
                        {tpl.name}
                      </h3>
                      <p className="text-[10px] text-slate-500 leading-snug font-medium line-clamp-2">{tpl.desc}</p>
                    </div>
                  );
                })}
              </div>

              {!isEditing && totalPages > 1 && (
                <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-100">
                  <button onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))} disabled={currentPage === 1} className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider text-slate-500 hover:bg-slate-100 disabled:opacity-30">
                    <ChevronLeft size={14} /> Anterior
                  </button>
                  <div className="flex items-center gap-1">
                    {[...Array(totalPages)].map((_, i) => (
                      <div key={i} className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${currentPage === i + 1 ? 'bg-blue-500 w-3' : 'bg-slate-300'}`} />
                    ))}
                  </div>
                  <button onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))} disabled={currentPage === totalPages} className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider text-slate-500 hover:bg-slate-100 disabled:opacity-30">
                    Siguiente <ChevronRight size={14} />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* COLUMNA DERECHA: CONOCIMIENTO */}
      <div className={`transition-all duration-500 h-full ${form.templateId && !isLoading ? 'opacity-100 translate-y-0' : 'opacity-40 pointer-events-none translate-y-2'}`}>
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xl shadow-slate-200/50 flex flex-col h-full min-h-[520px] overflow-hidden relative">

          {/* Header mejorado con gradiente */}
          <div className="relative px-4 py-4 border-b border-slate-100 overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-indigo-600 opacity-[0.06]" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(99,102,241,0.12),transparent_60%)]" />
            <div className="relative flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-blue-500/25">
                  <Database size={16} strokeWidth={2.5} />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900 tracking-tight">
                    Conocimiento del Agente
                  </h3>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                    {selectedTpl ? `Para: ${selectedTpl.name}` : 'Contexto base'}
                  </p>
                </div>
              </div>
              {isAnalyzing && (
                <div className="flex items-center gap-1.5 bg-blue-50 border border-blue-200 rounded-full px-3 py-1">
                  <Loader2 size={10} className="animate-spin text-blue-500" />
                  <span className="text-[9px] font-black text-blue-600 uppercase tracking-widest">Analizando...</span>
                </div>
              )}
            </div>
          </div>

          {/* Tabs rediseñados */}
          <div className="flex border-b border-slate-100 bg-slate-50/50">
            {[
              { id: 'text', label: 'Escribir Reglas', icon: AlignLeft, desc: 'Manual' },
              { id: 'files', label: 'Subir Documento', icon: FileUp, desc: 'PDF / TXT' },
            ].map(tab => {
              const Icon = tab.icon;
              const count = tab.id === 'files' && form.knowledgeFiles?.length ? form.knowledgeFiles.length : null;
              const isActive = knowledgeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setKnowledgeTab(tab.id as 'text' | 'files')}
                  className={`flex-1 flex flex-col items-center justify-center gap-0.5 px-3 py-3 transition-all relative
                    ${isActive ? 'bg-white' : 'hover:bg-white/60'}`}
                >
                  {isActive && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-t-full" />}
                  <div className={`flex items-center gap-1.5 ${isActive ? 'text-blue-600' : 'text-slate-400'}`}>
                    <Icon size={13} strokeWidth={2.5} />
                    <span className={`text-[11px] font-black tracking-wide ${isActive ? 'text-blue-700' : 'text-slate-500'}`}>
                      {tab.label}
                    </span>
                    {count !== null && (
                      <span className="bg-blue-500 text-white text-[8px] font-black w-4 h-4 rounded-full flex items-center justify-center">
                        {count}
                      </span>
                    )}
                  </div>
                  <span className={`text-[8px] font-bold uppercase tracking-widest ${isActive ? 'text-blue-400' : 'text-slate-300'}`}>
                    {tab.desc}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex-1 p-4 flex flex-col bg-white relative">
            
            {/* PESTAÑA: TEXTO */}
            {knowledgeTab === 'text' && (
              <div className="flex-1 flex flex-col animate-in fade-in duration-200 h-full gap-3">
                
                {/* Campos requeridos */}
                <div className="bg-gradient-to-br from-indigo-50 to-blue-50/40 p-3.5 rounded-xl border border-indigo-100/80">
                  <div className="flex items-center justify-between mb-2.5">
                    <div className="flex items-center gap-1.5">
                      <Sparkles size={12} className="text-indigo-500" />
                      <h4 className="text-[11px] font-black text-indigo-900 tracking-tight">Para que la IA funcione, incluye:</h4>
                    </div>
                    {selectedTpl?.exampleUrl && (
                      <a href={selectedTpl.exampleUrl} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1 px-2.5 py-1 bg-white border border-indigo-200 rounded-lg text-[9px] font-bold uppercase tracking-wider text-indigo-600 hover:bg-indigo-600 hover:text-white transition-all shadow-sm">
                        <BookOpen size={9} /> Ejemplo
                      </a>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    {selectedTpl?.fieldSchema?.map((field: any, idx: number) => (
                      <div key={idx} className="flex items-center gap-2">
                        <div className="w-4 h-4 rounded-full bg-indigo-500 flex items-center justify-center shrink-0">
                          <span className="text-white text-[7px] font-black">{idx + 1}</span>
                        </div>
                        <span className="text-[10px] text-indigo-800 font-semibold leading-tight">{field.label}</span>
                      </div>
                    ))}
                    {selectedTpl?.requirements?.map((req: string, idx: number) => (
                      <div key={`req-${idx}`} className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-indigo-300 shrink-0 ml-1" />
                        <span className="text-[10px] text-indigo-700 font-medium leading-tight">{req}</span>
                      </div>
                    ))}
                  </div>
                </div>
                
                {/* TEXTAREA GRANDE */}
                <div className="flex-1 flex flex-col relative min-h-[200px]">
                  <textarea
                    value={form.templateAnswers?.texto_base || ''} // ✨ CARGA LOS DATOS EN EDICIÓN
                    onChange={(e) => {
                      setForm({
                        ...form,
                        templateAnswers: {
                          ...form.templateAnswers,
                          texto_base: e.target.value
                        }
                      });
                    }}
                    disabled={!form.templateId}
                    maxLength={MAX_CHARS}
                    placeholder={selectedTpl?.placeholder || 'Escribe aquí las reglas de negocio de tu agente, o sube un PDF en la pestaña anterior para que se llene automáticamente...'}
                    className={`flex-1 w-full h-full bg-slate-50/80 border rounded-xl p-4 text-[12px] text-slate-700 placeholder:text-slate-350 outline-none focus:bg-white transition-all resize-none leading-relaxed font-medium
                      ${isOverCharLimit
                        ? 'border-red-300 focus:border-red-400 focus:ring-2 focus:ring-red-500/10'
                        : 'border-slate-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-500/10'
                      }`}
                    style={{ minHeight: '200px' }}
                  />
                  {/* Contador de caracteres */}
                  <div className={`absolute bottom-3 right-3 px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider
                    ${currentChars >= MAX_CHARS * 0.9
                      ? 'bg-rose-50 text-rose-500 border border-rose-200'
                      : 'bg-slate-100 text-slate-400'
                    }`}>
                    {currentChars.toLocaleString()} / {MAX_CHARS.toLocaleString()}
                  </div>
                </div>
              </div>
            )}

            {/* PESTAÑA: ARCHIVOS */}
            {knowledgeTab === 'files' && (
              <div className="flex-1 flex flex-col animate-in fade-in duration-200 gap-3">

                {/* Qué busca la IA */}
                <div className="bg-gradient-to-br from-indigo-50 to-blue-50/40 p-3.5 rounded-xl border border-indigo-100/80">
                  <div className="flex items-center gap-1.5 mb-2">
                    <Zap size={12} className="text-indigo-500" />
                    <h4 className="text-[11px] font-black text-indigo-900 tracking-tight">La IA extraerá automáticamente:</h4>
                  </div>
                  <div className="space-y-1.5">
                    {selectedTpl?.fieldSchema?.map((field: any, idx: number) => (
                      <div key={idx} className="flex items-center gap-2">
                        <div className="w-4 h-4 rounded-full bg-indigo-500 flex items-center justify-center shrink-0">
                          <span className="text-white text-[7px] font-black">{idx + 1}</span>
                        </div>
                        <span className="text-[10px] text-indigo-800 font-medium leading-tight">{field.label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Barra de capacidad */}
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-200">
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                      <Database size={9} /> Almacenamiento RAG
                    </span>
                    <span className={`text-[10px] font-black ${isNearingLimit ? 'text-rose-500' : 'text-blue-600'}`}>
                      {currentTotalMB} / {MAX_TOTAL_MB} MB
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-700 rounded-full ${isNearingLimit ? 'bg-gradient-to-r from-orange-400 to-rose-500' : 'bg-gradient-to-r from-blue-500 to-indigo-500'}`}
                      style={{ width: `${percentUsed}%` }}
                    />
                  </div>
                </div>

             {/* ZONA DE DRAG & DROP */}
                <div
                  onDragOver={(e) => { e.preventDefault(); if (form.templateId && percentUsed < 100) setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => form.templateId && percentUsed < 100 && fileInputRef.current?.click()}
                  className={`relative flex-1 border-2 border-dashed rounded-2xl transition-all duration-300 flex flex-col items-center justify-center overflow-hidden min-h-[140px]
                    ${!form.templateId
                      ? 'border-slate-200 bg-slate-50 cursor-not-allowed opacity-60'
                      : percentUsed >= 100
                        ? 'border-rose-200 bg-rose-50/50 cursor-not-allowed' 
                        : isDragging
                          ? 'border-blue-500 bg-blue-50 scale-[1.01] cursor-pointer'
                          : 'border-slate-300 bg-gradient-to-br from-slate-50 to-blue-50/30 hover:border-blue-400 hover:bg-blue-50/50 hover:scale-[1.005] cursor-pointer'
                    }`}
                >
                  {!isDragging && form.templateId && percentUsed < 100 && (
                    <div className="absolute inset-0 opacity-[0.03]"
                      style={{ backgroundImage: 'radial-gradient(circle, #3b82f6 1px, transparent 1px)', backgroundSize: '20px 20px' }}
                    />
                  )}

                  <div className={`relative flex flex-col items-center gap-2 px-6 py-4 text-center transition-all duration-300
                    ${isDragging ? 'scale-110' : ''}`}>
                    
                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg transition-all duration-300
                      ${percentUsed >= 100
                        ? 'bg-white border border-rose-200 text-rose-400 shadow-none' 
                        : isDragging
                          ? 'bg-blue-500 text-white shadow-blue-500/40 scale-110'
                          : 'bg-white border border-slate-200 text-blue-500 shadow-slate-200/80'
                      }`}>
                      {isDragging ? <UploadCloud size={24} className="animate-bounce" /> : percentUsed >= 100 ? <X size={24} /> : <FileUp size={22} />}
                    </div>

                    <div>
                      {percentUsed >= 100 ? (
                        <>
                          <p className="text-sm font-black mb-0.5 text-rose-700">Límite Alcanzado</p>
                          <p className="text-[10px] text-rose-500 font-bold px-2">
                            Has llegado al límite máximo de {MAX_TOTAL_MB}MB. Borra algún archivo para subir nuevos.
                          </p>
                        </>
                      ) : (
                        <>
                          <p className={`text-sm font-black mb-0.5 ${isDragging ? 'text-blue-700' : 'text-slate-800'}`}>
                            {isDragging ? '¡Suelta aquí!' : 'Arrastra tu PDF o TXT'}
                          </p>
                          <p className="text-[10px] text-slate-500 font-medium">
                            o <span className="text-blue-600 font-bold underline underline-offset-2">haz clic para seleccionar</span>
                          </p>
                          {!isDragging && (
                            <div className="flex items-center justify-center gap-2 mt-2">
                              <span className="flex items-center gap-1 bg-red-50 border border-red-200 text-red-600 text-[8px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
                                <FileText size={8} /> PDF
                              </span>
                              <span className="flex items-center gap-1 bg-slate-100 border border-slate-200 text-slate-600 text-[8px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
                                <FileText size={8} /> TXT
                              </span>
                              <span className="text-[8px] text-slate-400 font-medium">Máx {MAX_FILE_MB}MB por archivo</span>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    onChange={handleFileChange}
                    multiple
                    accept=".pdf,.txt"
                    className="hidden"
                    disabled={percentUsed >= 100}
                  />
                </div>

                {/* ✨ LISTA DE ARCHIVOS (SOPORTA NUEVOS Y VIEJOS) */}
                {form.knowledgeFiles?.length > 0 && (
                  <div className="space-y-2 overflow-y-auto max-h-[160px] pr-0.5 mt-4">
                    {form.knowledgeFiles.map((item: any, i: number) => {
                      const isLocalFile = item instanceof File;
                      const fileName = isLocalFile ? item.name : `Documento Previo Cargado ${i + 1}`;
                      const fileSize = isLocalFile ? `${(item.size / 1024 / 1024).toFixed(2)} MB` : 'En Servidor Vapi';
                      const warningMsg = isLocalFile ? fileWarnings[item.name] : null;
                      const isPdf = isLocalFile ? item.type.includes('pdf') : true;

                      return (
                        <div
                          key={i}
                          className={`flex items-start justify-between rounded-xl px-3 py-2.5 group animate-in fade-in slide-in-from-bottom-2 transition-all border
                            ${warningMsg
                              ? 'bg-orange-50 border-orange-200'
                              : 'bg-gradient-to-r from-slate-50 to-blue-50/30 border-slate-200 hover:border-blue-200'
                            }`}
                        >
                          <div className="flex flex-col overflow-hidden w-full pr-2">
                            <div className="flex items-center gap-2.5">
                              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 shadow-sm
                                ${warningMsg
                                  ? 'bg-orange-100 text-orange-600 border border-orange-200'
                                  : isPdf
                                    ? 'bg-red-50 text-red-500 border border-red-100'
                                    : 'bg-slate-100 text-slate-500 border border-slate-200'
                                }`}>
                                {warningMsg ? <AlertCircle size={14} /> : <FileText size={14} />}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className={`text-[11px] font-bold truncate leading-tight ${warningMsg ? 'text-orange-900' : 'text-slate-800'}`}>
                                  {fileName}
                                </p>
                                <p className={`text-[9px] font-bold uppercase tracking-wider mt-0.5 ${warningMsg ? 'text-orange-500' : 'text-slate-400'}`}>
                                  {isPdf ? 'PDF' : 'TXT'} · {fileSize}
                                </p>
                              </div>
                            </div>
                            
                            {warningMsg && (
                              <div className="mt-2.5 bg-orange-100/50 border border-orange-200/80 rounded-lg p-2.5 shadow-sm">
                                <div className="flex items-start gap-1.5 mb-1.5">
                                  <AlertCircle size={14} className="text-orange-500 shrink-0 mt-0.5" />
                                  <p className="text-[10px] font-bold text-orange-800 leading-snug">
                                    {warningMsg}
                                  </p>
                                </div>
                              </div>
                            )}
                          </div>
                          
                          <button
                            onClick={() => removeFile(i)}
                            className={`p-1.5 rounded-lg transition-all shrink-0 mt-0.5
                              ${warningMsg ? 'text-orange-400 hover:text-rose-500 hover:bg-rose-50' : 'text-slate-300 hover:text-rose-500 hover:bg-rose-50'}`}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};