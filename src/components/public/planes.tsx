import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ShieldCheck, ArrowRight, Sparkles, Globe, Zap, Headset, Phone, Mail, Link2, Users, Bot, TrendingDown, Clock, BarChart3, Infinity } from 'lucide-react';

const PricingSection = () => {
 
const plans = [
    {
      name: "Plan Emprendedor", // Nombre claro para quien va empezando
      price: "39", 
      desc: "La base ideal para automatizar tus primeras campañas de contacto.",
      features: [
        "1 Agente IA con acento mexicano",
        "1 Número Local (CDMX, MTY, GDL...)",
        "300 Minutos de procesamiento", 
        "Webhooks de Integración CRM",
        "Bono: +20 min de Bienvenida",
        "Soporte técnico vía Email"
      ],
      highlight: false,
      cta: "Seleccionar Plan",
      link: "/sign-up"
    },
    {
      name: "Plan Negocio Pro", // El nombre "Negocio" genera confianza en PyMEs
      price: "79", 
      desc: "Fuerza de trabajo digital para ventas y cobranza a gran escala.",
      features: [
        "3 Agentes IA Independientes",
        "3 Números Locales (1 por Agente)",
        "1,000 Minutos de procesamiento", 
        "Webhooks Avanzados & API",
        "Bono: +50 min de Bienvenida",
        "Soporte vía Email y Llamada"
      ],
      highlight: true,
      cta: "Seleccionar Plan",
      link: "/sign-up"
    },
    {
      name: "Plan Corporativo", // Nombre de alto nivel para empresas grandes
      price: "Custom", 
      desc: "Solución a la medida con despliegue masivo y soporte dedicado.",
      features: [
        "Agentes IA Ilimitados",
        "Números Locales Ilimitados",
        "Tarifa Elástica (Consumo real)",
        "SLA de Disponibilidad 99.9%",
        "SIP Trunking Dedicado",
        "Soporte 24/7 con Ingeniero VIP"
      ],
      highlight: false,
      cta: "Contactar a Ventas",
      link: "https://wa.me/TUNUMERO"
    }
  ];
  
  return (
    <section className="py-24 bg-slate-50 relative overflow-hidden font-sans">
      <div className="absolute top-0 right-0 w-1/3 h-1/3 bg-blue-600/5 blur-[120px] rounded-full pointer-events-none" />
      
      <div className="container mx-auto px-4 relative z-10">
        
        {/* CABECERA */}
        <div className="max-w-4xl mx-auto text-center mb-20 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-slate-200 shadow-sm">
            <Globe className="w-3.5 h-3.5 text-blue-600" />
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
              Infraestructura Serverless · Análisis de ROI Industrial
            </span>
          </div>
          <h2 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight leading-none text-balance">
            Despliega una Fuerza de Trabajo <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-blue-800 italic">
              Digitalmente Superior
            </span>
          </h2>
        </div>

        {/* GRID DE PLANES */}
        <div className="grid lg:grid-cols-3 gap-8 max-w-7xl mx-auto items-stretch mb-32">
          {plans.map((plan, i) => (
            <div key={i} className={`relative p-10 rounded-4xl transition-all duration-500 flex flex-col ${plan.highlight ? 'bg-white shadow-[0_32px_64px_-12px_rgba(37,99,235,0.18)] scale-105 border-2 border-blue-600 z-10' : 'bg-white/80 backdrop-blur-sm border border-slate-200 hover:border-blue-400 hover:shadow-xl'}`}>
              {plan.highlight && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-blue-600 text-white px-5 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest shadow-lg flex items-center gap-2 text-nowrap">
                  <Sparkles size={12} />
                  Máxima Eficiencia Operativa
                </div>
              )}
              
              <div className="mb-10">
                <h3 className={`text-xl font-bold mb-3 ${plan.highlight ? 'text-blue-600' : 'text-slate-900'}`}>{plan.name}</h3>
                <div className="flex items-baseline gap-1 mb-4">
                  {plan.price !== "Custom" && <span className="text-2xl font-black text-slate-900">$</span>}
                  <span className="text-5xl font-black text-slate-900">{plan.price}</span>
                  {plan.price !== "Custom" && <span className="text-base font-semibold text-slate-400 tracking-tight">/ mes</span>}
                </div>
                <p className="text-sm font-medium leading-relaxed text-slate-500 italic">{plan.desc}</p>
              </div>

              <div className="space-y-6 mb-12 flex-1">
                <ul className="space-y-4">
                  {plan.features.map((feature, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <div className="mt-1">
                        {feature.includes("Ilimitados") || feature.includes("Infinity") ? <Infinity className="w-4 h-4 text-blue-600" /> : 
                         feature.includes("Minutos") ? <Zap className="w-4 h-4 text-orange-500" /> : 
                         <CheckCircle2 className={`w-4 h-4 ${plan.highlight ? 'text-blue-600' : 'text-emerald-500'}`} />}
                      </div>
                      <span className="text-sm font-semibold text-slate-700">{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link to={plan.link} className={`w-full py-5 rounded-2xl font-black text-sm transition-all flex items-center justify-center gap-3 group shadow-md ${plan.highlight ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-slate-100 text-blue-600 hover:bg-blue-600 hover:text-white'}`}>
                {plan.cta}
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          ))}
        </div>

        {/* ANALÍTICA DE EFICIENCIA OPERATIVA SUPERIOR */}
        <div className="max-w-5xl mx-auto mt-20">
          <div className="text-center mb-16">
            <h3 className="text-4xl font-black text-slate-900 flex items-center justify-center gap-3">
              <BarChart3 className="text-blue-600" />
              Rendimiento: Humano vs. AgentFlow IA
            </h3>
            <p className="text-slate-500 font-medium mt-2">¿Por qué la IA de AgentFlow es la mejor inversión para tu Call Center?</p>
          </div>

          <div className="grid lg:grid-cols-2 gap-12">
            {/* CARD HUMANO */}
            <div className="bg-white border border-slate-200 p-10 rounded-5xl shadow-sm relative overflow-hidden group">
              <div className="flex items-center gap-4 mb-8">
                <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-600 shadow-inner">
                  <Users />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-xl">1 Agente Humano</h4>
                  <p className="text-[10px] text-slate-400 uppercase font-black tracking-[0.2em]">Techo Físico Operativo</p>
                </div>
              </div>

              <div className="space-y-6">
                <div className="flex justify-between items-end border-b border-slate-100 pb-4">
                  <span className="text-sm font-bold text-slate-500">Capacidad Máxima (Minutos)</span>
                  <span className="text-2xl font-black text-slate-900">~1,200 min</span>
                </div>
                <div className="flex justify-between items-end border-b border-slate-100 pb-4">
                  <span className="text-sm font-bold text-slate-500">Llamadas Simultáneas</span>
                  <span className="text-2xl font-black text-slate-900">1</span>
                </div>
                <div className="flex justify-between items-end border-b border-slate-100 pb-4">
                  <span className="text-sm font-bold text-slate-500">Costo Mensual (Nómina MX)</span>
                  <div className="text-right">
                    <span className="block text-2xl font-black text-red-500">$620 USD</span>
                    <span className="text-[10px] text-slate-400">Incluye IMSS e Infraestructura</span>
                  </div>
                </div>
              </div>
            </div>

            {/* CARD IA */}
            <div className="bg-slate-900 p-10 rounded-5xl shadow-2xl shadow-blue-900/40 relative overflow-hidden group border-2 border-blue-600/30">
              <div className="absolute -top-10 -right-10 w-40 h-40 bg-blue-600/10 blur-[80px]" />
              
              <div className="flex items-center gap-4 mb-8 relative z-10">
                <div className="w-14 h-14 bg-blue-600/20 rounded-2xl flex items-center justify-center text-blue-400 shadow-inner border border-blue-600/30">
                  <Bot size={28} />
                </div>
                <div>
                  <h4 className="font-bold text-white text-xl">1 Agente AgentFlow</h4>
                  <p className="text-[10px] text-blue-400 uppercase font-black tracking-[0.2em]">Potencial de Escala Global</p>
                </div>
              </div>

              <div className="space-y-6 relative z-10">
                <div className="flex justify-between items-end border-b border-white/5 pb-4">
                  <span className="text-sm font-bold text-slate-400">Capacidad Máxima (Minutos)</span>
                  <span className="text-2xl font-black text-emerald-400">Ilimitada*</span>
                </div>
                <div className="flex justify-between items-end border-b border-white/5 pb-4">
                  <span className="text-sm font-bold text-slate-400">Llamadas Simultáneas</span>
                  <span className="text-2xl font-black text-emerald-400">Sin Límite</span>
                </div>
                <div className="flex justify-between items-end border-b border-white/5 pb-4">
                  <span className="text-sm font-bold text-slate-400">Inversión Mensual</span>
                  <div className="text-right">
                    <span className="block text-2xl font-black text-emerald-400">$39 USD</span>
                    <span className="text-[10px] text-emerald-300/50">Plan Outbound Starter</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-12 bg-white border border-slate-200 p-8 rounded-4xl flex flex-col md:flex-row items-center justify-between gap-6 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600">
                <TrendingDown />
              </div>
              <p className="text-slate-700 font-bold max-w-lg">
                <span className="text-emerald-600">ROI Inmediato:</span> Automatizar con AgentFlow reduce tus costos de contacto en un <span className="text-emerald-600 font-black">94.7%</span> frente a la contratación tradicional.
              </p>
            </div>
            <Link to="/sign-up" className="px-8 py-3 bg-slate-900 text-white rounded-xl font-bold hover:bg-blue-600 transition-all flex items-center gap-2">
              Empezar Ahora <ArrowRight size={16}/>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PricingSection;