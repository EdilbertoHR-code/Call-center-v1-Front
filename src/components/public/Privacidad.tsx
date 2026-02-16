import React from 'react';
import { 
  ShieldCheck, Eye, Lock, FileText, 
  ChevronRight, Database, Globe, ArrowLeft,
  Server, Fingerprint, Activity, Zap, 
  UserCheck, Mic, FileAudio, Trash2
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const PrivacyPolicy = () => {
  const sections = [
    { id: 'recopilacion', title: '1. Datos Recopilados (Voz/PII)', icon: <Database size={16} /> },
    { id: 'uso-ia', title: '2. Procesamiento de Voz & IA', icon: <Mic size={16} /> },
    { id: 'compartir', title: '3. Terceros y Carriers', icon: <Globe size={16} /> },
    { id: 'retencion', title: '4. Retención de Audio', icon: <Server size={16} /> },
    { id: 'derechos', title: '5. Derechos ARCO / GDPR', icon: <UserCheck size={16} /> },
    { id: 'cookies', title: '6. Cookies y Rastreo', icon: <Eye size={16} /> },
    { id: 'eliminacion', title: '7. Eliminación de Datos', icon: <Trash2 size={16} /> },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-public-bg font-sans selection:bg-brand-blue/10 selection:text-brand-darkblue text-public-main">
      
      <main className="flex-grow container mx-auto px-6 py-12 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
          
          {/* SIDEBAR NAVEGABLE */}
          <aside className="hidden lg:block lg:col-span-3">
            <div className="sticky top-24 space-y-8">
              <nav className="space-y-2">
                <p className="text-[11px] font-black text-brand-blue uppercase tracking-[0.25em] mb-6 px-3">
                  Privacidad y Datos
                </p>
                {sections.map((section) => (
                  <a 
                    key={section.id}
                    href={`#${section.id}`}
                    className="flex items-center justify-between group p-3 text-sm font-bold text-public-muted hover:text-brand-blue hover:bg-white rounded-xl transition-all border border-transparent hover:border-border"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-brand-lightblue/60 group-hover:text-brand-blue transition-colors">
                        {section.icon}
                      </span>
                      {section.title}
                    </div>
                    <ChevronRight size={14} className="opacity-0 group-hover:opacity-100 transition-all -translate-x-1 group-hover:translate-x-0" />
                  </a>
                ))}
              </nav>

              <div className="p-6 bg-white rounded-2xl border border-border shadow-sm">
                <div className="flex items-center gap-2 mb-3">
                  <ShieldCheck size={16} className="text-success" />
                  <span className="text-xs font-black uppercase tracking-widest text-public-main">ISO 27001</span>
                </div>
                <p className="text-xs text-public-muted leading-relaxed font-medium">
                  Nuestra infraestructura cumple con los estándares internacionales de seguridad de la información y gestión de riesgos.
                </p>
              </div>
            </div>
          </aside>

          {/* CUERPO DEL DOCUMENTO */}
          <div className="lg:col-span-9 xl:col-span-8">
            
            {/* ENCABEZADO PRINCIPAL */}
            <section className="mb-16">
              <div className="flex items-center gap-3 mb-6">
                <span className="text-[10px] font-bold text-white bg-brand-blue px-3 py-1 rounded-full uppercase tracking-widest shadow-md shadow-brand-blue/20">
                  Protección de Datos
                </span>
                <span className="text-[10px] font-bold text-public-muted uppercase tracking-widest">
                  Vigencia: Feb 2026
                </span>
              </div>
              <h1 className="text-4xl lg:text-5xl font-black tracking-tight text-public-main mb-6 uppercase italic">
                Política de <span className="text-brand-blue not-italic underline decoration-border decoration-4 underline-offset-8">Privacidad</span>
              </h1>
              <p className="text-lg text-public-muted font-medium max-w-3xl leading-relaxed">
                Su confianza es nuestra prioridad. Este documento detalla cómo nuestra plataforma de <strong>Inteligencia Artificial Conversacional</strong> recopila, procesa, encripta y elimina los datos sensibles de sus campañas de voz.
              </p>
            </section>

            <div className="space-y-16">
              
              <article id="recopilacion" className="scroll-mt-32 space-y-5">
                <h2 className="text-2xl font-black text-public-main uppercase tracking-tight flex items-center gap-3">
                  <span className="text-brand-blue">01.</span> Recopilación de Datos (PII)
                </h2>
                <div className="text-base text-public-muted leading-7 space-y-4 font-medium text-justify">
                  <p>
                    Para la ejecución de campañas automatizadas, actuamos como <strong>Encargados del Tratamiento (Data Processors)</strong>. Recopilamos y procesamos temporalmente:
                  </p>
                  <ul className="list-disc pl-5 space-y-2 marker:text-brand-blue">
                    <li><strong>Bases de Datos Telefónicas:</strong> Números de teléfono, nombres y metadatos cargados por el cliente (CSV/API).</li>
                    <li><strong>Datos Biométricos de Voz:</strong> Grabaciones de audio de las interacciones entre la IA y el usuario final.</li>
                    <li><strong>Transcripciones:</strong> Texto convertido (Speech-to-Text) para análisis de sentimiento y control de calidad.</li>
                  </ul>
                </div>
              </article>

              <article id="uso-ia" className="scroll-mt-32 space-y-5">
                <h2 className="text-2xl font-black text-public-main uppercase tracking-tight flex items-center gap-3">
                  <span className="text-brand-blue">02.</span> Procesamiento de Voz e IA
                </h2>
                <div className="bg-white border border-border rounded-2xl p-8 space-y-6 shadow-sm">
                  <p className="text-base text-public-muted font-medium leading-7">
                    Utilizamos modelos de Procesamiento de Lenguaje Natural (NLP) para generar respuestas. La privacidad en este proceso es crítica:
                  </p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[
                      { t: 'Inferencia Efímera', d: 'El audio se procesa en memoria RAM y no se almacena para entrenamiento.' },
                      { t: 'Anonimización', d: 'Eliminación automática de datos sensibles (PCI/PII) en transcripciones.' },
                      { t: 'No-Entrenamiento', d: 'Sus datos NO se usan para entrenar modelos públicos de terceros.' },
                      { t: 'Síntesis TTS', d: 'Las voces generadas son sintéticas y no corresponden a personas reales sin consentimiento.' }
                    ].map((item, i) => (
                      <div key={i} className="flex gap-4 p-4 bg-public-bg rounded-xl border border-border">
                        <FileAudio size={18} className="text-brand-blue shrink-0 mt-0.5" />
                        <div>
                          <h4 className="text-xs font-black uppercase text-public-main mb-1">{item.t}</h4>
                          <p className="text-sm text-public-muted leading-snug">{item.d}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </article>

              <article id="compartir" className="scroll-mt-32 space-y-5">
                <h2 className="text-2xl font-black text-public-main uppercase tracking-tight flex items-center gap-3">
                  <span className="text-brand-blue">03.</span> Compartición con Terceros
                </h2>
                <p className="text-base text-public-muted leading-7 font-medium text-justify">
                  Para completar las llamadas, es técnicamente necesario transmitir la señal de audio a través de <strong>Proveedores de Telecomunicaciones (Carriers)</strong> y redes PSTN. Estos proveedores están obligados por ley a proteger el secreto de las comunicaciones. No vendemos ni alquilamos sus listas de contactos a agencias de marketing externas.
                </p>
              </article>

              <article id="retencion" className="scroll-mt-32 space-y-5">
                <h2 className="text-2xl font-black text-public-main uppercase tracking-tight flex items-center gap-3">
                  <span className="text-brand-blue">04.</span> Cifrado y Retención
                </h2>
                <div className="bg-obsidian-950 p-8 rounded-2xl border border-obsidian-800 shadow-xl group">
                  <div className="flex items-center gap-2.5 mb-5">
                    <div className="w-2 h-2 bg-brand-lightblue rounded-full animate-pulse" />
                    <span className="text-xs font-black text-brand-lightblue uppercase tracking-widest">Bóveda de Datos Segura</span>
                  </div>
                  <p className="font-mono text-sm text-slate-300 leading-relaxed mb-5">
                    &gt; RETENCIÓN CONFIGURABLE: 30 a 90 días<br />
                    &gt; ELIMINACIÓN SEGURA: DoD 5220.22-M<br />
                    &gt; CIFRADO EN REPOSO: AES-256
                  </p>
                  <p className="text-sm text-slate-400 font-medium italic">
                    Las grabaciones se almacenan en buckets privados y firmados, accesibles solo mediante autenticación fuerte (MFA) por parte del cliente.
                  </p>
                </div>
              </article>

              <article id="derechos" className="scroll-mt-32 space-y-5">
                <h2 className="text-2xl font-black text-public-main uppercase tracking-tight flex items-center gap-3">
                  <span className="text-brand-blue">05.</span> Derechos del Usuario (ARCO)
                </h2>
                <p className="text-base text-public-muted leading-7 font-medium text-justify">
                  Como procesador de datos, proporcionamos herramientas para que usted (el Controlador) pueda responder a las solicitudes de derechos ARCO (Acceso, Rectificación, Cancelación y Oposición) de sus usuarios finales. Esto incluye funcionalidades de "Derecho al Olvido" para eliminar un número telefónico de todas las listas de llamadas futuras (Blacklist global).
                </p>
              </article>

              <article id="eliminacion" className="scroll-mt-32 space-y-5">
                <h2 className="text-2xl font-black text-public-main uppercase tracking-tight flex items-center gap-3">
                  <span className="text-brand-blue">07.</span> Eliminación de Cuenta
                </h2>
                <p className="text-base text-public-muted leading-7 font-medium text-justify">
                  Al finalizar el servicio, el Cliente puede solicitar el <strong>borrado criptográfico</strong> de todos sus datos. Nos reservamos el derecho de mantener registros mínimos de facturación y logs de auditoría técnica por el tiempo exigido por la ley fiscal vigente.
                </p>
              </article>

              {/* --- TARJETA DE CONTACTO (CTA) --- */}
              <div className="bg-white border-2 border-brand-blue/10 rounded-3xl p-10 flex flex-col md:flex-row justify-between items-center gap-8 shadow-lg shadow-brand-blue/5">
                <div className="space-y-3 text-center md:text-left">
                  <h3 className="text-2xl font-black text-public-main uppercase tracking-tight italic">¿Solicitud de Datos?</h3>
                  <p className="text-public-muted font-medium text-sm max-w-sm leading-relaxed">
                    Contacte a nuestro Delegado de Protección de Datos (DPO) para ejercer derechos o reportar incidentes.
                  </p>
                </div>
                {/* BOTÓN CON EL COLOR AZUL VIBRANTE SOLICITADO */}
                <button className="bg-[#007AFF] text-white px-8 py-5 rounded-xl font-black uppercase tracking-widest text-xs hover:bg-[#0062cc] transition-all active:scale-95 shadow-xl shadow-brand-blue/20 flex items-center gap-3 group">
                  Contactar al DPO <ArrowLeft className="rotate-180 group-hover:translate-x-1 transition-transform" size={16} />
                </button>
              </div>

            </div>
          </div>
        </div>
      </main>

      <div className="h-24 md:h-32 bg-transparent pointer-events-none" />
      
    </div>
  );
};

export default PrivacyPolicy;