import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  ShieldCheck, Scale, Lock, FileText, 
  ChevronRight,  PhoneOutgoing, ArrowLeft,
  Server, Fingerprint, Activity,
  Copyright, Gavel, Ban, CreditCard, ShieldAlert,
   CalendarDays, RefreshCcw, AlertTriangle
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../../config/api'; 

// --- TIPOS DE DATOS ---
type DocumentType = 'Términos y Condiciones' | 'Política de Privacidad' | 'Política de Cookies' | 'Otro Documento Legal';

interface DocumentSection {
  id: string;
  title: string;
  content: string;
}

interface LegalDocument {
  id: string;
  type: DocumentType;
  title: string;
  version: string;
  effectiveDate: string;
  expirationDate: string | null;
  sections: DocumentSection[]; 
}

// Íconos predefinidos para el índice lateral
const fallbackIcons = [PhoneOutgoing, Ban, Copyright, ShieldAlert, CreditCard, Gavel, Server, Lock];

export const LegalDocumentViewer: React.FC = () => {
  const [document, setDocument] = useState<LegalDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [isExpired, setIsExpired] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const fetchDocument = async () => {
      setLoading(true);
      try {
        let docType = 'terminos'; 
        if (location.pathname.includes('privacidad')) docType = 'privacidad';
        if (location.pathname.includes('cookies')) docType = 'cookies';
        if (location.pathname.includes('legal')) docType = 'otro';

        const res = await api.get(`/footer/legal?type=${docType}`);
        
        if (res.data?.success && res.data?.data) {
          const fetchedDoc = res.data.data;
          setDocument(fetchedDoc);
          
          if (fetchedDoc.expirationDate) {
            const expiration = new Date(fetchedDoc.expirationDate).getTime();
            const now = new Date().getTime();
            setIsExpired(now > expiration);
          } else {
            setIsExpired(false);
          }
        } else {
          setDocument(null);
        }
      } catch (error: any) {
        // 🔥 MAGIA AQUÍ: Atrapamos el 404 silenciosamente para mostrar el diseño formal
        if (error.response && error.response.status === 404) {
          setDocument(null);
        } else {
          console.error("Error cargando documento legal", error);
          toast.error("Ocurrió un error al cargar el documento.");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchDocument();
  }, [location.pathname]);

  const formatDate = (dateString: string) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString('es-MX', {
      year: 'numeric', month: 'short', day: 'numeric'
    }).toUpperCase();
  };

  const getHeaderIcon = (type: DocumentType) => {
    switch (type) {
      case 'Términos y Condiciones': return <Scale size={16} className="text-white" />;
      case 'Política de Privacidad': return <ShieldCheck size={16} className="text-white" />;
      case 'Política de Cookies': return <Fingerprint size={16} className="text-white" />;
      default: return <FileText size={16} className="text-white" />;
    }
  };

  // 1. PANTALLA DE CARGA
  if (loading) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center bg-public-bg">
        <RefreshCcw className="animate-spin mb-4 text-brand-blue" size={40} />
        <p className="font-bold text-public-main text-lg uppercase tracking-widest">Sincronizando Archivo Legal...</p>
      </div>
    );
  }

  // 2. PANTALLA FORMAL DE "DOCUMENTO EN REVISIÓN" (Reemplaza al 404 roto)
  if (!document) {
    return (
      <div className="min-h-[85vh] flex flex-col items-center justify-center bg-public-bg px-6 font-sans">
        <div className="bg-white p-10 md:p-12 rounded-[2rem] border border-slate-200 shadow-2xl max-w-lg w-full flex flex-col items-center text-center relative overflow-hidden animate-in zoom-in-95 duration-500">
          
          {/* Línea decorativa superior */}
          <div className="absolute top-0 left-0 w-full h-2 bg-brand-blue"></div>
          
          {/* Ícono corporativo */}
          <div className="w-20 h-20 bg-blue-50 text-brand-blue rounded-2xl flex items-center justify-center mb-6 border border-blue-100 shadow-inner">
            <FileText size={36} />
          </div>
          
          <h2 className="text-2xl md:text-3xl font-black text-public-main uppercase tracking-tight mb-4">
            Documento en Revisión
          </h2>
          
          <p className="text-public-muted font-medium leading-relaxed mb-8">
            Este documento legal se encuentra actualmente en proceso de redacción o actualización por nuestro equipo jurídico. Por favor, vuelva a consultar esta sección más adelante.
          </p>
          
          <Link 
            to="/" 
            className="bg-brand-blue text-white px-8 py-4 rounded-xl font-black uppercase tracking-widest text-xs hover:bg-blue-600 transition-all active:scale-95 shadow-lg shadow-brand-blue/20 flex items-center gap-3 group"
          >
            <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" /> 
            Regresar al Inicio
          </Link>
          
        </div>
      </div>
    );
  }

  // 3. RENDERIZADO DEL DOCUMENTO NORMAL
  return (
    <div className="flex flex-col min-h-screen bg-public-bg font-sans selection:bg-brand-blue/10 selection:text-brand-darkblue text-public-main">
      
      <main className="flex-grow container mx-auto px-6 py-12 lg:py-20 relative">
        
        {/* MARCA DE AGUA (SI ESTÁ EXPIRADO) */}
        {isExpired && (
          <div className="fixed inset-0 z-0 flex items-center justify-center overflow-hidden pointer-events-none opacity-[0.03] select-none">
            <h2 className="text-[200px] font-black text-rose-900 rotate-[-30deg] whitespace-nowrap">OBSOLETO</h2>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 relative z-10">
          
          {/* ============================================================== */}
          {/* SIDEBAR NAVEGABLE E ÍNDICE DINÁMICO                            */}
          {/* ============================================================== */}
          <aside className="hidden lg:block lg:col-span-3">
            <div className="sticky top-24 space-y-8">
              
              <Link to="/" className="inline-flex items-center gap-2 text-xs font-bold text-public-muted hover:text-brand-blue transition-colors mb-4 uppercase tracking-wider">
                <ArrowLeft size={14} /> Volver al inicio
              </Link>

              <nav className="space-y-2">
                <p className="text-[11px] font-black text-brand-blue uppercase tracking-[0.25em] mb-6 px-3">
                  Índice de Secciones
                </p>
                {document.sections && document.sections.map((section, index) => {
                  const Icon = fallbackIcons[index % fallbackIcons.length]; 
                  return (
                    <a 
                      key={section.id || index}
                      href={`#${section.id}`}
                      className="flex items-center justify-between group p-3 text-sm font-bold text-public-muted hover:text-brand-blue hover:bg-white rounded-xl transition-all border border-transparent hover:border-border"
                    >
                      <div className="flex items-center gap-3 truncate pr-4">
                        <span className="text-brand-lightblue/60 group-hover:text-brand-blue transition-colors shrink-0">
                          <Icon size={16} />
                        </span>
                        <span className="truncate">{section.title}</span>
                      </div>
                      <ChevronRight size={14} className="opacity-0 group-hover:opacity-100 transition-all -translate-x-1 group-hover:translate-x-0 shrink-0" />
                    </a>
                  );
                })}
              </nav>

              <div className="p-6 bg-white rounded-2xl border border-border shadow-sm">
                <div className="flex items-center gap-2 mb-3">
                  <Activity size={16} className="text-success" />
                  <span className="text-xs font-black uppercase tracking-widest text-public-main">Transparencia Total</span>
                </div>
                <p className="text-xs text-public-muted leading-relaxed font-medium">
                  Nos regimos bajo estrictos estándares de privacidad y seguridad para garantizar la protección operativa y de datos de nuestros clientes.
                </p>
              </div>
            </div>
          </aside>

          {/* ============================================================== */}
          {/* CUERPO DEL DOCUMENTO DINÁMICO                                  */}
          {/* ============================================================== */}
          <div className="lg:col-span-9 xl:col-span-8">
            
            {/* ALERTA DE CADUCIDAD */}
            {isExpired && (
              <div className="mb-10 bg-rose-50 border border-rose-200 p-6 rounded-2xl shadow-sm animate-in zoom-in-95 duration-500">
                <div className="flex items-start gap-4">
                  <div className="p-2 bg-rose-100 rounded-full shrink-0">
                    <AlertTriangle size={24} className="text-rose-600" />
                  </div>
                  <div>
                    <h3 className="text-rose-800 font-black text-lg uppercase tracking-tight">Documento sin vigencia legal</h3>
                    <p className="text-rose-600 text-sm mt-1 leading-relaxed font-medium">
                      Esta versión dejó de ser oficial el <strong>{formatDate(document.expirationDate!)}</strong>. 
                      Es altamente probable que hayamos publicado una actualización.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* ENCABEZADO PRINCIPAL DINÁMICO */}
            <section className="mb-16">
              <div className="flex flex-wrap items-center gap-3 mb-6">
                <span className={`text-[10px] font-bold text-white px-3 py-1.5 rounded-full uppercase tracking-widest shadow-md flex items-center gap-1.5 ${isExpired ? 'bg-rose-600 shadow-rose-600/20' : 'bg-brand-blue shadow-brand-blue/20'}`}>
                  {getHeaderIcon(document.type)}
                  {document.type}
                </span>
                
                <span className="text-[10px] font-bold text-public-muted uppercase tracking-widest flex items-center gap-1.5">
                  <CalendarDays size={14}/> VIGENTE DESDE: {formatDate(document.effectiveDate)}
                </span>
                
                <span className="text-[10px] font-bold text-public-muted uppercase tracking-widest border border-border px-2 py-1 rounded-md">
                  VERSIÓN {document.version}
                </span>
              </div>

              {/* Manejo seguro del título */}
              <h1 className={`text-4xl lg:text-5xl font-black tracking-tight mb-6 uppercase italic ${isExpired ? 'text-public-muted line-through decoration-rose-500' : 'text-public-main'}`}>
                {document.title.includes(' ') ? (
                  <>
                    {document.title.split(' ').slice(0, -1).join(' ')}{' '}
                    <span className="text-brand-blue not-italic underline decoration-border decoration-4 underline-offset-8">
                      {document.title.split(' ').slice(-1)}
                    </span>
                  </>
                ) : (
                  <span className="text-brand-blue not-italic underline decoration-border decoration-4 underline-offset-8">
                    {document.title}
                  </span>
                )}
              </h1>
            </section>

            {/* SECCIONES DINÁMICAS (Contenido rico o Archivo PDF) */}
            <div className={`space-y-16 ${isExpired ? 'opacity-80 grayscale-[20%]' : ''}`}>
              {document.sections && document.sections.map((section, index) => {
                const titleParts = section.title.split('. ');
                const sectionNumber = titleParts.length > 1 ? titleParts[0] : `0${index + 1}`;
                const sectionName = titleParts.length > 1 ? titleParts[1] : section.title;

                return (
                  <article key={section.id || index} id={section.id} className="scroll-mt-32 space-y-6">
                    <h2 className="text-2xl font-black text-public-main uppercase tracking-tight flex items-center gap-3">
                      <span className="text-brand-blue">{sectionNumber}.</span> {sectionName}
                    </h2>
                    
                    <div 
                      className="text-base text-public-muted leading-8 space-y-4 font-medium text-justify prose prose-slate max-w-none
                        prose-p:mb-4 prose-ul:list-disc prose-ul:pl-5 prose-li:mb-2 prose-strong:text-public-main prose-strong:font-bold
                        prose-a:text-brand-blue prose-a:font-bold hover:prose-a:text-blue-700"
                      dangerouslySetInnerHTML={{ __html: section.content }}
                    />
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </main>

      <div className="h-24 md:h-32 bg-transparent pointer-events-none" />
    </div>
  );
};

export default LegalDocumentViewer;