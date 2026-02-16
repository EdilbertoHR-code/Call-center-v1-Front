import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, ChevronRight, Sparkles, Wand2, ShieldCheck, Zap } from 'lucide-react';

const FeaturesSection = () => {
  const [activeDemo, setActiveDemo] = useState<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const demos = [
    { 
      id: 1, 
      title: "Ventas Proactivas", 
      icon: <Zap className="w-5 h-5" />,
      file: "/audio/ventas-outbound.mp3",
      desc: "Negocia y maneja objeciones detectando el momento exacto para cerrar o transferir."
    },
    { 
      id: 2, 
      title: "Cobranza Empática", 
      icon: <ShieldCheck className="w-5 h-5" />,
      file: "/audio/cobranza-empatica.mp3", 
      desc: "Mantiene la calma en situaciones tensas para asegurar promesas de pago reales."
    },
    { 
      id: 3, 
      title: "Logística Inteligente", 
      icon: <Wand2 className="w-5 h-5" />,
      file: "/audio/logistica-pro.mp3", 
      desc: "Coordina entregas y resuelve problemas de ruta adaptándose al cliente."
    },
  ];

  const handlePlayPause = (demoId: number, audioFile: string) => {
    if (activeDemo === demoId) {
      audioRef.current?.pause();
      setActiveDemo(null);
    } else {
      if (audioRef.current) audioRef.current.pause();
      audioRef.current = new Audio(audioFile);
      audioRef.current.play().catch(() => console.log("Clic para activar audio"));
      setActiveDemo(demoId);
      audioRef.current.onended = () => setActiveDemo(null);
    }
  };

  useEffect(() => {
    return () => audioRef.current?.pause();
  }, []);

  return (
    <section className="py-1 bg-public-bg relative overflow-hidden">
      <div className="absolute top-0 left-1/4 w-72 h-72 bg-brand-blue/5 blur-[100px] rounded-full pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-64 h-64 bg-brand-lightblue/10 blur-[80px] rounded-full pointer-events-none" />

      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-3xl mx-auto text-center mb-12 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-brand-border shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-brand-blue animate-pulse" />
            <span className="text-[10px] font-bold text-brand-darkblue uppercase tracking-widest text-center">IA Conversacional</span>
          </div>
          
          <h2 className="text-3xl lg:text-5xl font-black text-public-main tracking-tight leading-tight">
            Un motor de voz para <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-blue to-brand-darkblue">
              cualquier rol digital
            </span>
          </h2>
          
          <p className="text-public-muted text-sm lg:text-base max-w-2xl mx-auto">
            Nuestro motor de **NLP** entiende interrupciones y contexto, logrando una fluidez humana que rompe el molde de los bots tradicionales.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {demos.map((demo) => (
            <div 
              key={demo.id}
              onClick={() => handlePlayPause(demo.id, demo.file)}
              className={`group relative flex flex-col bg-white rounded-3xl border transition-all duration-500 cursor-pointer overflow-hidden shadow-sm ${
                activeDemo === demo.id 
                  ? 'border-brand-blue ring-4 ring-brand-blue/5 -translate-y-1' 
                  : 'border-brand-border hover:border-brand-lightblue/50 hover:shadow-md'
              }`}
            >
              <div className="p-6 space-y-4 flex-1">
                <div className="flex justify-between items-center">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                    activeDemo === demo.id ? 'bg-brand-blue text-white shadow-lg' : 'bg-brand-bg text-brand-blue'
                  }`}>
                    {demo.icon}
                  </div>
                  <div className="bg-public-bg px-2 py-0.5 rounded-full border border-brand-border text-[9px] font-bold text-public-muted font-mono">
                    PRO MODEL
                  </div>
                </div>

                <div className="space-y-2">
                  <h3 className="text-lg font-bold text-public-main group-hover:text-brand-blue transition-colors">
                    {demo.title}
                  </h3>
                  <p className="text-xs text-public-muted leading-relaxed">
                    {demo.desc}
                  </p>
                </div>
              </div>

              {/* Visualizador con Movimiento Dinámico */}
              <div className="px-6 pb-6 mt-auto">
                <div className={`flex items-center justify-center gap-0.5 h-10 w-full px-4 rounded-xl border transition-all duration-500 mb-4 ${
                  activeDemo === demo.id ? 'bg-brand-blue/5 border-brand-blue/20' : 'bg-public-bg border-brand-border/50'
                }`}>
                  {[...Array(18)].map((_, i) => (
                    <div 
                      key={i} 
                      className={`w-1 rounded-full transition-all ${
                        activeDemo === demo.id ? 'bg-brand-blue animate-wave' : 'bg-slate-200'
                      }`}
                      style={{
                        height: activeDemo === demo.id ? `${30 + Math.random() * 70}%` : '20%',
                        animationDelay: `${i * 0.1}s`,
                        animationDuration: `${0.4 + Math.random() * 0.4}s`
                      }}
                    />
                  ))}
                </div>

                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                      activeDemo === demo.id ? 'bg-brand-blue text-white' : 'bg-brand-bg text-brand-blue group-hover:bg-brand-blue group-hover:text-white'
                    }`}>
                      {activeDemo === demo.id ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
                    </div>
                    <span className={`text-[10px] font-bold uppercase tracking-widest ${activeDemo === demo.id ? 'text-brand-blue' : 'text-public-muted'}`}>
                      {activeDemo === demo.id ? 'Reproduciendo...' : 'Escuchar Demo'}
                    </span>
                  </div>
                  <ChevronRight className={`w-4 h-4 transition-all ${activeDemo === demo.id ? 'translate-x-1 text-brand-blue' : 'text-slate-300'}`} />
                </div>
              </div>

              <div className="absolute bottom-0 left-0 h-1 w-full bg-slate-100 overflow-hidden">
                <div className={`h-full bg-brand-blue transition-all duration-[18000ms] ease-linear ${activeDemo === demo.id ? 'w-full' : 'w-0'}`} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        @keyframes wave {
          0%, 100% { transform: scaleY(1); }
          50% { transform: scaleY(1.5); }
        }
        .animate-wave {
          animation: wave 0.5s ease-in-out infinite;
        }
      `}</style>
    </section>
  );
};

export default FeaturesSection;