import  { useState } from 'react';
import { useNavigate } from "react-router-dom";
import { User, Users, FileText, CheckCircle2, ArrowRight, Sparkles, Zap } from 'lucide-react';

const StepSection = ({ isLoggedIn = false }: { isLoggedIn?: boolean }) => {
  const [hoveredStep, setHoveredStep] = useState<number | null>(null);
  const navigate = useNavigate();

  // ✨ PASOS REALES DE TU APLICACIÓN ✨
  const steps = [
    {
      id: "01",
      title: "Especialidad",
      desc: "Elige el molde cognitivo de tu IA (Ventas, Cobranza, Citas) y enséñale las reglas exactas de tu negocio.",
      icon: <FileText className="w-6 h-6" />,
    },
    {
      id: "02",
      title: "Identidad",
      desc: "Dale un nombre a tu agente y selecciona entre docenas de voces neuronales con acento local y emociones.",
      icon: <User className="w-6 h-6" />,
    },
    {
      id: "03",
      title: "Contactos",
      desc: "Sube tu base de datos o lista de prospectos. La IA inyectará esta información en tiempo real durante la llamada.",
      icon: <Users className="w-6 h-6" />,
    },
    {
      id: "04",
      title: "Línea & Despliegue",
      desc: "Asigna un número telefónico empresarial (LADA local) y enciende el interruptor. Tu IA empezará a llamar al instante.",
      icon: <CheckCircle2 className="w-6 h-6" />,
    }
  ];

  return (
    <section className="relative py-24 bg-slate-950 overflow-hidden font-sans">
      {/* CAPA TÉCNICA: GRID Y LUCES AMBIENTALES */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-[0.08] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)]"></div>
      
      {/* Destellos de marca */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-600/10 blur-[130px] rounded-full pointer-events-none"></div>
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-emerald-600/10 blur-[130px] rounded-full pointer-events-none"></div>

      <div className="container mx-auto px-4 relative z-10">
        
        {/* HEADER */}
        <div className="max-w-4xl mx-auto text-center mb-24 space-y-4">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-600/10 border border-blue-600/20 backdrop-blur-md">
            <Sparkles className="w-4 h-4 text-blue-400 animate-pulse" />
            <span className="text-[10px] font-bold text-blue-400 uppercase tracking-[0.2em]">Configuración en 4 Pasos</span>
          </div>
          <h3 className="text-4xl md:text-5xl lg:text-6xl font-black text-white tracking-tight leading-tight">
            De cero a llamadas masivas <br className="hidden md:block"/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-500 via-blue-400 to-emerald-400">
              en menos de 5 minutos
            </span>
          </h3>
          <p className="text-slate-400 text-lg lg:text-xl max-w-2xl mx-auto font-medium leading-relaxed mt-4">
            Nuestra consola de despliegue está diseñada para que cualquier persona, sin saber programar, pueda orquestar un Call Center de IA.
          </p>
        </div>

        {/* FLUJO DE PASOS (Ajustado a 4 columnas en Desktop) */}
        <div className="relative grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 lg:gap-8 max-w-6xl mx-auto">
          
          {/* LÍNEA DE ENERGÍA (Desktop) */}
          <div className="hidden lg:block absolute top-14 left-[12%] right-[12%] h-[2px] bg-slate-800/50 shadow-inner rounded-full overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-blue-500 to-transparent animate-data-flow"></div>
          </div>

          {steps.map((step, i) => (
            <div 
              key={i} 
              onMouseEnter={() => setHoveredStep(i)}
              onMouseLeave={() => setHoveredStep(null)}
              className="group relative flex flex-col items-center text-center space-y-6 transition-all duration-500"
            >
              <div className="relative z-10">
                <div className={`w-28 h-28 rounded-[2rem] bg-[#0B0F19] border transition-all duration-500 flex items-center justify-center shadow-2xl relative overflow-hidden
                  ${hoveredStep === i 
                    ? 'border-blue-500 shadow-[0_0_40px_rgba(59,130,246,0.3)] -translate-y-2 scale-105' 
                    : 'border-slate-800 hover:border-slate-700'
                  }
                `}>
                  {/* Resplandor interno en hover */}
                  {hoveredStep === i && (
                    <div className="absolute inset-0 bg-blue-500/10 blur-xl animate-pulse"></div>
                  )}

                  <div className={`relative z-10 transition-all duration-500 ${
                    hoveredStep === i ? 'text-white scale-110' : 'text-slate-500'
                  }`}>
                    {step.icon}
                  </div>
                  
                  {/* Badge de Step ID */}
                  <div className={`absolute bottom-2 right-2 w-8 h-8 rounded-xl bg-slate-900 border flex items-center justify-center text-[10px] font-black transition-all shadow-lg
                    ${hoveredStep === i ? 'border-blue-500 text-blue-400' : 'border-slate-800 text-slate-600'}`}>
                    {step.id}
                  </div>
                </div>
              </div>

              <div className="space-y-3 px-2 relative z-10">
                <h4 className={`text-xl font-black tracking-tight transition-colors duration-300 ${
                  hoveredStep === i ? 'text-white' : 'text-slate-200'
                }`}>
                  {step.title}
                </h4>
                <p className="text-slate-500 text-[13px] leading-relaxed max-w-[220px] mx-auto group-hover:text-slate-300 transition-colors">
                  {step.desc}
                </p>
              </div>

              {/* Flecha indicadora en móvil */}
              {i < 3 && (
                <div className="lg:hidden text-slate-800 py-4">
                  <ArrowRight className="w-8 h-8 rotate-90 opacity-20" />
                </div>
              )}
            </div>
          ))}
        </div>

        {/* CTA ÁREA */}
        <div className="mt-28 text-center">
          <div className="inline-block relative group">
            {/* Brillo del botón */}
            <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 via-blue-400 to-emerald-400 rounded-full blur opacity-30 group-hover:opacity-70 transition duration-1000"></div>
            
            <button 
              className="relative px-10 md:px-14 py-5 rounded-full bg-slate-900 text-white font-black text-sm md:text-base transition-all transform hover:scale-105 active:scale-95 flex items-center justify-center gap-4 shadow-2xl border border-white/10 hover:border-white/20"
              onClick={() => navigate('/sign-in')}
            >
              {isLoggedIn ? "Ir a mi Consola de Despliegue" : "Crear mi Primer Agente"}
              <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center shadow-inner">
                <Zap className="w-4 h-4 text-white" />
              </div>
            </button>
          </div>
          
        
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
          animation: data-flow 3s infinite cubic-bezier(0.4, 0, 0.2, 1);
          width: 40%;
          height: 100%;
          background: linear-gradient(90deg, transparent, #3B82F6, #60A5FA, transparent);
        }
      `}</style>
    </section>
  );
};

export default StepSection;