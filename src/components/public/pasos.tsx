import React, { useState } from 'react';
import { UserPlus, Layout, CreditCard, Database, Rocket, ArrowRight, ShieldCheck, Sparkles, Zap, MessageSquareQuote } from 'lucide-react';

const StepSection = ({ isLoggedIn = false }: { isLoggedIn?: boolean }) => {
  const [hoveredStep, setHoveredStep] = useState<number | null>(null);

  const steps = [
    {
      id: "01",
      title: "Registro Base",
      desc: "Crea tu perfil en segundos y accede al laboratorio de configuración de AgentFlow.",
      icon: <UserPlus className="w-6 h-6" />,
    },
    {
      id: "02",
      title: "Simulación Web",
      desc: "Diseña tu agente y pruébalo en vivo desde tu navegador. Sin tarjetas, sin costo.",
      icon: <MessageSquareQuote className="w-6 h-6" />, // Icono de conversación web
    },
    {
      id: "03",
      title: "Activación + Bono",
      desc: "Elige un plan y recibe +20 min de regalo para tus primeras llamadas reales.",
      icon: <CreditCard className="w-6 h-6" />,
    },
    {
      id: "04",
      title: "Carga de Datos",
      desc: "Importa tus prospectos en CSV y asigna tu nuevo número empresarial.",
      icon: <Database className="w-6 h-6" />,
    },
    {
      id: "05",
      title: "Despliegue",
      desc: "Lanza tu operación. Tu IA comenzará a llamar con fluidez humana al instante.",
      icon: <Rocket className="w-6 h-6" />,
    }
  ];

  return (
    <section className="relative py-24 bg-slate-950 overflow-hidden font-sans">
      {/* CAPA TÉCNICA: GRID Y LUCES AMBIENTALES */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-[0.08] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)]"></div>
      
      {/* Destellos de marca */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-600/10 blur-[130px] rounded-full pointer-events-none"></div>

      <div className="container mx-auto px-4 relative z-10">
        
        {/* HEADER */}
        <div className="max-w-4xl mx-auto text-center mb-24 space-y-4">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-600/10 border border-blue-600/20 backdrop-blur-md">
            <Sparkles className="w-4 h-4 text-blue-400 animate-pulse" />
            <span className="text-[10px] font-bold text-blue-400 uppercase tracking-[0.2em]">Flujo de Implementación</span>
          </div>
          <h3 className="text-4xl md:text-6xl font-black text-white tracking-tight leading-none">
            De cero a llamadas reales <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-blue-400 to-emerald-400">
              en cuestión de minutos
            </span>
          </h3>
          <p className="text-slate-400 text-lg lg:text-xl max-w-2xl mx-auto font-medium leading-relaxed">
            Diseña tu agente gratis, pruébalo en la web y lánzalo al mundo con un bono de bienvenida exclusivo.
          </p>
        </div>

        {/* FLUJO DE PASOS */}
        <div className="relative grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-12 lg:gap-6">
          
          {/* LÍNEA DE ENERGÍA */}
          <div className="hidden lg:block absolute top-14 left-[10%] right-[10%] h-[1px] bg-slate-900 shadow-inner">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-blue-600 to-transparent animate-data-flow"></div>
          </div>

          {steps.map((step, i) => (
            <div 
              key={i} 
              onMouseEnter={() => setHoveredStep(i)}
              onMouseLeave={() => setHoveredStep(null)}
              className="group relative flex flex-col items-center text-center space-y-6 transition-all duration-500"
            >
              <div className="relative z-10">
                <div className={`w-28 h-28 rounded-3xl bg-slate-950 border transition-all duration-700 flex items-center justify-center shadow-2xl
                  ${hoveredStep === i 
                    ? 'border-blue-600 shadow-blue-600/20 -translate-y-3 scale-110' 
                    : 'border-slate-800'
                  }
                `}>
                  <div className={`transition-all duration-500 ${
                    hoveredStep === i ? 'text-white' : 'text-slate-500'
                  }`}>
                    {step.icon}
                  </div>
                  
                  {/* Badge de Step ID */}
                  <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-[11px] font-black text-blue-500 group-hover:border-blue-500 transition-all shadow-lg">
                    {step.id}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 px-2 relative z-10">
                <h4 className={`text-xl font-black tracking-tight transition-colors duration-300 ${
                  hoveredStep === i ? 'text-white' : 'text-slate-200'
                }`}>
                  {step.title}
                </h4>
                <p className="text-slate-500 text-[13px] leading-relaxed max-w-[190px] mx-auto group-hover:text-slate-300 transition-colors">
                  {step.desc}
                </p>
              </div>

              {i < 4 && (
                <div className="lg:hidden text-slate-800 py-6">
                  <ArrowRight className="w-8 h-8 rotate-90 opacity-10" />
                </div>
              )}
            </div>
          ))}
        </div>

        {/* CTA ÁREA */}
        <div className="mt-28 text-center">
          <div className="inline-block relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 via-blue-400 to-emerald-400 rounded-full blur opacity-20 group-hover:opacity-60 transition duration-1000"></div>
            
            <button className="relative px-14 py-5 rounded-full bg-blue-600 text-white font-black text-base transition-all transform hover:scale-105 active:scale-95 flex items-center justify-center gap-4 shadow-2xl hover:bg-blue-700">
              {isLoggedIn ? "Ir a mi Panel de Control" : "Crear mi Agente Gratis"}
              <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
                <Zap className="w-5 h-5 fill-current text-blue-200" />
              </div>
            </button>
          </div>
          
          {!isLoggedIn && (
            <div className="mt-10 space-y-3">
              <p className="text-slate-400 text-xs font-bold uppercase tracking-[0.25em] flex items-center justify-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                Bono de +20 minutos incluido al activar
              </p>
              <p className="text-slate-600 text-[10px] max-w-sm mx-auto leading-relaxed italic">
                * La simulación web es ilimitada y gratuita. El bono de minutos se aplica automáticamente en tu primera contratación de cualquier plan.
              </p>
            </div>
          )}
        </div>

      </div>

      <style>{`
        @keyframes data-flow {
          0% { transform: translateX(-100%); opacity: 0; }
          20% { opacity: 1; }
          80% { opacity: 1; }
          100% { transform: translateX(100%); opacity: 0; }
        }
        .animate-data-flow {
          animation: data-flow 4s infinite cubic-bezier(0.4, 0, 0.2, 1);
          width: 35%;
          height: 100%;
          background: linear-gradient(90deg, transparent, #2563EB, #60A5FA, transparent);
        }
      `}</style>
    </section>
  );
};

export default StepSection;