import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  Scale, 
  FileText, 
  Fingerprint, 
  CalendarDays, 
  Clock, 
  AlertTriangle, 
  CheckCircle2,
  RefreshCcw,
  ArrowLeft
} from 'lucide-react';
import { Link } from 'react-router-dom';
// import { api } from '../../../config/api'; // Para cuando conectemos el back

// --- TIPOS DE DATOS ---
type DocumentType = 'Términos y Condiciones' | 'Política de Privacidad' | 'Política de Cookies' | 'Otro Documento Legal';

interface LegalDocument {
  id: string;
  type: DocumentType;
  title: string;
  version: string;
  effectiveDate: string; // Fecha de inicio de vigencia (ISO string)
  expirationDate: string | null; // Fecha de caducidad (ISO string o null si no caduca)
  content: string; // Contenido HTML rico
}

// --- DATOS SIMULADOS (Mock) ---
// Cambia la 'expirationDate' a una fecha pasada (ej. '2023-01-01') para probar la alerta de caducidad
const mockDocument: LegalDocument = {
  id: 'doc_123',
  type: 'Política de Privacidad',
  title: 'Política de Privacidad y Tratamiento de Datos',
  version: 'v2.4.0',
  effectiveDate: '2025-11-15T00:00:00Z',
  expirationDate: null, // Cambia esto a '2024-05-12T00:00:00Z' para ver la animación de caducado
  content: `
    <h2>1. Información que recopilamos</h2>
    <p>En Call Center IA, recopilamos información para brindar mejores servicios a todos nuestros usuarios. La información que recopilamos incluye:</p>
    <ul>
      <li><strong>Información que usted nos proporciona:</strong> Por ejemplo, al crear una cuenta, requerimos información personal como su nombre, dirección de correo electrónico y número de teléfono.</li>
      <li><strong>Información que obtenemos de su uso:</strong> Recopilamos información sobre los servicios que utiliza y cómo los utiliza.</li>
    </ul>
    <h2>2. Cómo utilizamos la información</h2>
    <p>Utilizamos la información que recopilamos de todos nuestros servicios para proporcionarlos, mantenerlos, protegerlos y mejorarlos, así como para desarrollar otros nuevos y proteger a Call Center IA y a nuestros usuarios.</p>
    <h2>3. Transparencia y opciones</h2>
    <p>Nuestro objetivo es ser claros acerca de la información que recopilamos, de modo que pueda tomar decisiones significativas sobre cómo se utiliza.</p>
  `
};

export const LegalDocumentViewer: React.FC = () => {
  const [document, setDocument] = useState<LegalDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    // Simulación de llamada a la API
    const fetchDocument = async () => {
      setLoading(true);
      try {
        // En el futuro: const res = await api.get(`/legal/${documentId}`);
        setTimeout(() => {
          const fetchedDoc = mockDocument;
          setDataAndValidate(fetchedDoc);
          setLoading(false);
        }, 1000);
      } catch (error) {
        console.error("Error cargando documento legal", error);
        setLoading(false);
      }
    };

    fetchDocument();
  }, []);

  // Función para validar si la fecha actual ya superó la fecha de expiración
  const setDataAndValidate = (doc: LegalDocument) => {
    setDocument(doc);
    if (doc.expirationDate) {
      const expiration = new Date(doc.expirationDate).getTime();
      const now = new Date().getTime();
      setIsExpired(now > expiration);
    } else {
      setIsExpired(false);
    }
  };

  // Helper para el ícono según el tipo de documento
  const getDocumentIcon = (type: DocumentType) => {
    switch (type) {
      case 'Términos y Condiciones': return <Scale size={32} className="text-blue-600" />;
      case 'Política de Privacidad': return <ShieldCheck size={32} className="text-emerald-600" />;
      case 'Política de Cookies': return <Fingerprint size={32} className="text-amber-600" />;
      default: return <FileText size={32} className="text-slate-600" />;
    }
  };

  // Helper para el color de fondo del ícono
  const getIconBackground = (type: DocumentType) => {
    switch (type) {
      case 'Términos y Condiciones': return 'bg-blue-100 border-blue-200';
      case 'Política de Privacidad': return 'bg-emerald-100 border-emerald-200';
      case 'Política de Cookies': return 'bg-amber-100 border-amber-200';
      default: return 'bg-slate-100 border-slate-200';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-MX', {
      year: 'numeric', month: 'long', day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center bg-slate-50/50">
        <RefreshCcw className="animate-spin mb-4 text-blue-600" size={40} />
        <p className="font-bold text-slate-700 text-lg">Cargando documento legal...</p>
      </div>
    );
  }

  if (!document) return null;

  return (
    <div className="min-h-screen bg-slate-50/50 py-12 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-4xl mx-auto animate-in fade-in slide-in-from-bottom-8 duration-700">
        
        {/* Botón de regreso */}
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-blue-600 transition-colors mb-8">
          <ArrowLeft size={16} /> Volver al inicio
        </Link>

        {/* ALERTA DE CADUCIDAD (Solo se muestra si isExpired es true) */}
        {isExpired && (
          <div className="mb-8 bg-rose-50 border-l-4 border-rose-500 p-6 rounded-r-2xl shadow-sm animate-in zoom-in-95 duration-500">
            <div className="flex items-start gap-4">
              <div className="p-2 bg-rose-100 rounded-full shrink-0">
                <AlertTriangle size={24} className="text-rose-600" />
              </div>
              <div>
                <h3 className="text-rose-800 font-black text-lg">Documento Caducado</h3>
                <p className="text-rose-600 text-sm mt-1 leading-relaxed">
                  Este documento dejó de tener validez oficial el <strong>{formatDate(document.expirationDate!)}</strong>. 
                  Es posible que exista una versión más reciente. Por favor, contacta a soporte si tienes dudas.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* CONTENEDOR PRINCIPAL DEL DOCUMENTO */}
        <div className={`bg-white rounded-3xl border shadow-xl overflow-hidden transition-colors duration-300 ${isExpired ? 'border-rose-200' : 'border-slate-200'}`}>
          
          {/* Cabecera del Documento */}
          <div className="p-8 md:p-12 border-b border-slate-100 bg-slate-50/30">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 mb-8">
              
              <div className="flex items-center gap-5">
                <div className={`p-4 rounded-2xl border shadow-sm ${getIconBackground(document.type)}`}>
                  {getDocumentIcon(document.type)}
                </div>
                <div>
                  <p className="text-xs font-black uppercase tracking-widest text-slate-400 mb-1">{document.type}</p>
                  <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight leading-tight">
                    {document.title}
                  </h1>
                </div>
              </div>

              {/* Badge de Estatus */}
              <div className="shrink-0">
                {isExpired ? (
                  <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-100 text-rose-700 text-sm font-bold border border-rose-200 shadow-sm">
                    <AlertTriangle size={16} /> NO VIGENTE
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-100 text-emerald-700 text-sm font-bold border border-emerald-200 shadow-sm">
                    <CheckCircle2 size={16} /> VIGENTE
                  </span>
                )}
              </div>
            </div>

            {/* Metadatos (Fechas y Versión) */}
            <div className="flex flex-wrap gap-4 md:gap-8 bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-slate-50 text-slate-400 rounded-lg"><Clock size={16} /></div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-400">Versión</p>
                  <p className="text-sm font-bold text-slate-700">{document.version}</p>
                </div>
              </div>
              
              <div className="hidden md:block w-px bg-slate-100"></div>
              
              <div className="flex items-center gap-3">
                <div className="p-2 bg-slate-50 text-slate-400 rounded-lg"><CalendarDays size={16} /></div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-400">Entrada en vigor</p>
                  <p className="text-sm font-bold text-slate-700">{formatDate(document.effectiveDate)}</p>
                </div>
              </div>

              {document.expirationDate && (
                <>
                  <div className="hidden md:block w-px bg-slate-100"></div>
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-slate-50 text-slate-400 rounded-lg"><AlertTriangle size={16} className={isExpired ? 'text-rose-500' : ''} /></div>
                    <div>
                      <p className="text-[10px] uppercase font-bold text-slate-400">Caducidad</p>
                      <p className={`text-sm font-bold ${isExpired ? 'text-rose-600' : 'text-slate-700'}`}>
                        {formatDate(document.expirationDate)}
                      </p>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Cuerpo del Documento (HTML Renderizado) */}
          <div className="p-8 md:p-12 relative">
            
            {/* Marca de agua si está expirado para evitar uso legal indebido */}
            {isExpired && (
              <div className="absolute inset-0 z-0 flex items-center justify-center overflow-hidden pointer-events-none opacity-[0.03]">
                <h2 className="text-[150px] font-black text-rose-900 rotate-[-30deg] whitespace-nowrap">OBSOLETO</h2>
              </div>
            )}

            {/* Aquí inyectamos el HTML que viene de la base de datos */}
            <div 
              className={`relative z-10 prose prose-slate prose-blue max-w-none 
                prose-headings:font-black prose-headings:tracking-tight prose-headings:text-slate-900
                prose-h2:text-xl prose-h2:mt-10 prose-h2:mb-4 prose-h2:pb-2 prose-h2:border-b prose-h2:border-slate-100
                prose-p:text-slate-600 prose-p:leading-relaxed prose-p:mb-6
                prose-li:text-slate-600 prose-li:mb-2
                prose-strong:text-slate-800
                ${isExpired ? 'opacity-70 grayscale-[30%]' : ''}`}
              dangerouslySetInnerHTML={{ __html: document.content }}
            />
          </div>

        </div>

        {/* Footer del visor */}
        <div className="mt-8 text-center">
          <p className="text-xs text-slate-400">
            Este documento fue generado digitalmente. Para dudas legales, comunícate a soporte.
          </p>
        </div>

      </div>
    </div>
  );
};

export default LegalDocumentViewer;