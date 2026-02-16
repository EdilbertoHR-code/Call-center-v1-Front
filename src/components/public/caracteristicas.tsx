import React from 'react';
import { Zap, BarChart3, Cpu, Globe2, PhoneCall, ShieldCheck } from 'lucide-react';

const FeaturesGrid = () => {
  const features = [
    { 
      icon: <Cpu className="w-6 h-6" />, 
      title: "NLP de Humano a Humano", 
      desc: "Nuestro motor procesa el lenguaje natural para entender contexto, tono e interrupciones, logrando una fluidez idéntica a la humana." 
    },
    { 
      icon: <Zap className="w-6 h-6" />, 
      title: "Latencia < 500ms", 
      desc: "Gracias al procesamiento en el borde (Edge), la IA responde al instante. Sin silencios incómodos ni retrasos robóticos." 
    },
    { 
      icon: <Globe2 className="w-6 h-6" />, 
      title: "Escalabilidad Masiva", 
      desc: "Realiza desde una hasta 10,000 llamadas salientes de forma simultánea. Tu capacidad de contacto ahora es infinita." 
    },
    { 
      icon: <BarChart3 className="w-6 h-6" />, 
      title: "Analítica en Tiempo Real", 
      desc: "Visualiza conversiones, duración y transcripciones al momento. Todo el feedback de tus clientes estructurado en dashboards." 
    }
  ];

  return (
    <section className="py-20 lg:py-32 bg-white relative overflow-hidden">
      {/* Decoración sutil de fondo */}
      <div className="absolute top-0 left-0 w-full h-full bg-[linear-gradient(to_right,#2563EB05_1px,transparent_1px),linear-gradient(to_bottom,#2563EB05_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]"></div>

      <div className="container mx-auto px-4 relative z-10">
        
        {/* Encabezado con el Badge solicitado */}
        <div className="max-w-3xl mb-16 lg:mb-24 text-center lg:text-left space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-blue/10 border border-brand-blue/20">
            <span className="text-[10px] font-bold text-brand-blue uppercase tracking-widest">
              Características
            </span>
          </div>
          <h2 className="text-4xl lg:text-5xl font-black text-public-main tracking-tight leading-tight">
            Todo lo que necesitas para <br className="hidden sm:block" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-blue to-brand-darkblue">
              escalar tu operación
            </span>
          </h2>
          <p className="text-lg text-public-muted max-w-2xl leading-relaxed font-medium">
            Una infraestructura robusta diseñada para lanzamientos masivos, impulsada por inteligencia conversacional de última generación.
          </p>
        </div>

        {/* Grid Responsivo: 1 col (móvil), 2 col (tablet), 4 col (desktop) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {features.map((feat, i) => (
            <div 
              key={i} 
              className="group p-8 rounded-3xl bg-public-bg hover:bg-white border border-transparent hover:border-brand-border hover:shadow-2xl hover:shadow-brand-blue/5 transition-all duration-500 transform hover:-translate-y-2"
            >
              {/* Contenedor del Icono */}
              <div className="w-14 h-14 rounded-2xl bg-white shadow-sm border border-brand-border flex items-center justify-center text-brand-blue mb-6 group-hover:bg-brand-blue group-hover:text-white group-hover:scale-110 group-hover:rotate-3 transition-all duration-500">
                {feat.icon}
              </div>
              
              <h3 className="text-xl font-bold text-public-main mb-3 group-hover:text-brand-blue transition-colors">
                {feat.title}
              </h3>
              
              <p className="text-public-muted text-sm leading-relaxed font-medium">
                {feat.desc}
              </p>

              {/* Detalle visual inferior */}
              <div className="mt-6 flex items-center gap-2">
                <div className="h-1 w-8 rounded-full bg-brand-blue/20 group-hover:w-16 group-hover:bg-brand-blue transition-all duration-500"></div>
                <ShieldCheck className="w-4 h-4 text-brand-emerald opacity-0 group-hover:opacity-100 transition-opacity delay-100" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesGrid;