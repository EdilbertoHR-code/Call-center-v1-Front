import React from 'react';
import { 
  ShieldCheck, Scale, Lock, FileText, 
  ChevronRight, AlertCircle, PhoneOutgoing, ArrowLeft,
  Server, Fingerprint, Activity, Zap, 
  Copyright, Gavel, Ban, CreditCard, ShieldAlert,
  Phone
} from 'lucide-react';

export const TermsOfService = () => {
  const sections = [
    { id: 'alcance', title: '1. Alcance: Orquestación Outbound', icon: <PhoneOutgoing size={16} /> },
    { id: 'uso', title: '2. Reglas de Marcación (Compliance)', icon: <Ban size={16} /> },
    { id: 'ip', title: '3. Propiedad Intelectual & Scripts', icon: <Copyright size={16} /> },
    { id: 'seguridad', title: '4. Seguridad VoIP & Grabaciones', icon: <Lock size={16} /> },
    { id: 'responsabilidad', title: '5. Responsabilidad de Campañas', icon: <ShieldAlert size={16} /> },
    { id: 'pagos', title: '6. Facturación por Minuto/IA', icon: <CreditCard size={16} /> },
    { id: 'ley', title: '7. Jurisdicción', icon: <Gavel size={16} /> },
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
                  Marco Legal SaaS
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
                  <Activity size={16} className="text-success" />
                  <span className="text-xs font-black uppercase tracking-widest text-public-main">SLA VOZ 99.9%</span>
                </div>
                <p className="text-xs text-public-muted leading-relaxed font-medium">
                  Garantizamos la disponibilidad de los troncales SIP y los nodos de inferencia de IA para campañas críticas.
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
                  Términos de Uso
                </span>
                <span className="text-[10px] font-bold text-public-muted uppercase tracking-widest">
                  Actualización: Feb 2026
                </span>
              </div>
              <h1 className="text-4xl lg:text-5xl font-black tracking-tight text-public-main mb-6 uppercase italic">
                Condiciones del <span className="text-brand-blue not-italic underline decoration-border decoration-4 underline-offset-8">Servicio</span>
              </h1>
              <p className="text-lg text-public-muted font-medium max-w-3xl leading-relaxed">
                Este acuerdo regula el uso de la plataforma de <strong>Gestión de Campañas Outbound con IA</strong>. Al utilizar nuestra infraestructura serverless para la automatización de llamadas, usted acepta cumplir con las normativas de telecomunicaciones vigentes.
              </p>
            </section>

            <div className="space-y-16">
              
              <article id="alcance" className="scroll-mt-32 space-y-5">
                <h2 className="text-2xl font-black text-public-main uppercase tracking-tight flex items-center gap-3">
                  <span className="text-brand-blue">01.</span> Alcance: Automatización Outbound
                </h2>
                <div className="text-base text-public-muted leading-7 space-y-4 font-medium text-justify">
                  <p>
                    La Plataforma concede al Cliente una licencia para configurar, lanzar y monitorear campañas de llamadas salientes masivas gestionadas por Agentes Virtuales de Voz.
                  </p>
                  <p>
                    El servicio reemplaza la infraestructura tradicional de Contact Center mediante una arquitectura cloud-native que incluye: orquestación de llamadas, detección de contestadoras (AMD), síntesis de voz neuronal (TTS) y reconocimiento de habla (STT) en tiempo real.
                  </p>
                </div>
              </article>

              <article id="uso" className="scroll-mt-32 space-y-5">
                <h2 className="text-2xl font-black text-public-main uppercase tracking-tight flex items-center gap-3">
                  <span className="text-brand-blue">02.</span> Reglas de Marcación (Compliance)
                </h2>
                <div className="bg-white border border-border rounded-2xl p-8 space-y-6 shadow-sm">
                  <p className="text-base text-public-muted font-medium leading-7">
                    Dado la naturaleza automatizada del servicio, el Cliente es estrictamente responsable de cumplir con las regulaciones locales (ej. TCPA, GDPR, LOPD). Queda prohibido:
                  </p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[
                      { t: 'Listas Robinson', d: 'Llamar a números inscritos en listas de exclusión.' },
                      { t: 'Horarios Prohibidos', d: 'Realizar campañas fuera de horarios comerciales legales.' },
                      { t: 'Spoofing', d: 'Falsificar el Caller ID (Identificador de Llamada).' },
                      { t: 'Acoso', d: 'Reintentos excesivos de llamada al mismo contacto.' }
                    ].map((item, i) => (
                      <div key={i} className="flex gap-4 p-4 bg-public-bg rounded-xl border border-border">
                        <Phone size={18} className="text-brand-blue shrink-0 mt-0.5" />
                        <div>
                          <h4 className="text-xs font-black uppercase text-public-main mb-1">{item.t}</h4>
                          <p className="text-sm text-public-muted leading-snug">{item.d}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </article>

              <article id="ip" className="scroll-mt-32 space-y-5">
                <h2 className="text-2xl font-black text-public-main uppercase tracking-tight flex items-center gap-3">
                  <span className="text-brand-blue">03.</span> Propiedad Intelectual
                </h2>
                <p className="text-base text-public-muted leading-7 font-medium text-justify">
                  El Cliente conserva la propiedad total de sus <strong>Bases de Datos de Contactos</strong> y los <strong>Guiones (Scripts) de Venta</strong> configurados. La Plataforma retiene la propiedad de los modelos fundacionales de IA, la arquitectura de telefonía serverless y los algoritmos de optimización de rutas de voz.
                </p>
              </article>

              <article id="seguridad" className="scroll-mt-32 space-y-5">
                <h2 className="text-2xl font-black text-public-main uppercase tracking-tight flex items-center gap-3">
                  <span className="text-brand-blue">04.</span> Seguridad VoIP y Datos
                </h2>
                <div className="bg-obsidian-950 p-8 rounded-2xl border border-obsidian-800 shadow-xl group">
                  <div className="flex items-center gap-2.5 mb-5">
                    <div className="w-2 h-2 bg-brand-lightblue rounded-full animate-pulse" />
                    <span className="text-xs font-black text-brand-lightblue uppercase tracking-widest">Encriptación End-to-End</span>
                  </div>
                  <p className="font-mono text-sm text-slate-300 leading-relaxed mb-5">
                    &gt; SIP TLS & SRTP para tráfico de voz<br />
                    &gt; Anudonimización de grabaciones post-procesamiento<br />
                    &gt; Separación lógica de inquilinos (Multi-tenant isolation)
                  </p>
                  <p className="text-sm text-slate-400 font-medium italic">
                    Garantizamos que el audio de las llamadas no se utiliza para re-entrenar modelos públicos sin consentimiento explícito.
                  </p>
                </div>
              </article>

              <article id="responsabilidad" className="scroll-mt-32 space-y-5">
                <h2 className="text-2xl font-black text-public-main uppercase tracking-tight flex items-center gap-3">
                  <span className="text-brand-blue">05.</span> Responsabilidad de Contenido
                </h2>
                <p className="text-base text-public-muted leading-7 font-medium text-justify">
                  La Plataforma actúa como un proveedor de infraestructura técnica neutral. El Cliente asume la total responsabilidad legal por el contenido de los mensajes emitidos por la IA y la legitimidad de sus bases de datos. Nos reservamos el derecho de suspender cuentas que generen tasas de error (ASR) anómalas o reportes de spam.
                </p>
              </article>

              <article id="pagos" className="scroll-mt-32 space-y-5">
                <h2 className="text-2xl font-black text-public-main uppercase tracking-tight flex items-center gap-3">
                  <span className="text-brand-blue">06.</span> Tarifas y Facturación
                </h2>
                <p className="text-base text-public-muted leading-7 font-medium text-justify">
                  El servicio se factura bajo un modelo híbrido: tarifa base por acceso a la plataforma + consumo variable por minutos de telefonía y tokens de IA utilizados. Los excesos de concurrencia simultánea se facturarán según las tarifas vigentes.
                </p>
              </article>

              {/* --- TARJETA DE CONTACTO (CTA) --- */}
              <div className="bg-white border-2 border-brand-blue/10 rounded-3xl p-10 flex flex-col md:flex-row justify-between items-center gap-8 shadow-lg shadow-brand-blue/5">
                <div className="space-y-3 text-center md:text-left">
                  <h3 className="text-2xl font-black text-public-main uppercase tracking-tight italic">¿Dudas sobre Compliance?</h3>
                  <p className="text-public-muted font-medium text-sm max-w-sm leading-relaxed">
                    Nuestro equipo legal y técnico puede ayudarte a configurar campañas seguras y conformes a la ley.
                  </p>
                </div>
                {/* BOTÓN CON COLOR AZUL VIBRANTE DE LA IMAGEN */}
                <button className="bg-[#007AFF] text-white px-8 py-5 rounded-xl font-black uppercase tracking-widest text-xs hover:bg-[#0062cc] transition-all active:scale-95 shadow-xl shadow-brand-blue/20 flex items-center gap-3 group">
                  Contactar Soporte <ArrowLeft className="rotate-180 group-hover:translate-x-1 transition-transform" size={16} />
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

export default TermsOfService;