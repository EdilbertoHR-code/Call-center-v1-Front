import{ useState, useRef, useEffect } from 'react';
import { Play, Pause, ChevronRight, Sparkles, Landmark, CreditCard, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';

// ✨ 1. IMPORTAMOS EL AUDIO DIRECTAMENTE DESDE TU CARPETA ✨
import audioCredito from '../../../public/Vendedor_Credito_Personal.mp3'; 
import audioTarjetas from '../../../public/tarjetas.mp3';
import audioCobranza from '../../../public/cobranza.mp3';        
const FeaturesSection = () => {
  const [activeDemo, setActiveDemo] = useState<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const demos = [
    { 
      id: 1, 
      title: "Crédito Personal", 
      icon: <Landmark className="w-5 h-5" />,
      file: audioCredito,  // ✨ 2. USAMOS LA VARIABLE IMPORTADA AQUÍ ✨
      desc: "Asesora y precalifica a prospectos para préstamos, resolviendo dudas y guiándolos hasta la solicitud."
    },
    { 
      id: 2, 
      title: "Venta de Tarjetas", 
      icon: <CreditCard className="w-5 h-5" />,
      file: audioTarjetas, 
      desc: "Perfilamiento inteligente que recomienda la tarjeta ideal según el estilo de vida y gasto del cliente."
    },
    { 
      id: 3, 
      title: "Cobranza y Negociación", 
      icon: <ShieldAlert className="w-5 h-5" />,
      file: audioCobranza, 
      desc: "Gestiona cuentas en mora con empatía, aplicando descuentos y registrando promesas de pago reales."
    },
  ];

  const handlePlayPause = (demoId: number, audioFile: string) => {
    if (!audioFile) {
        toast.info("Audio de demostración próximamente.");
        return;
    }

    if (activeDemo === demoId) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
      setActiveDemo(null);
    } else {
      if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current.currentTime = 0;
      }
      
      const newAudio = new Audio(audioFile);
      audioRef.current = newAudio;
      
      newAudio.play()
        .then(() => {
          setActiveDemo(demoId);
        })
        .catch((err) => {
          console.error("Error reproduciendo audio:", err);
          toast.error("No se pudo reproducir el archivo de audio.");
          setActiveDemo(null);
        });
      
      newAudio.onended = () => setActiveDemo(null);
    }
  };

  useEffect(() => {
    return () => {
        if (audioRef.current) {
            audioRef.current.pause();
        }
    };
  }, []);

  return (
    <section className="py-24 bg-public-bg relative overflow-hidden">
      <div className="absolute top-0 left-1/4 w-72 h-72 bg-brand-blue/5 blur-[100px] rounded-full pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-64 h-64 bg-brand-lightblue/10 blur-[80px] rounded-full pointer-events-none" />

      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-3xl mx-auto text-center mb-16 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-brand-border shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-brand-blue animate-pulse" />
            <span className="text-[10px] font-bold text-brand-darkblue uppercase tracking-widest text-center">IA Conversacional Financiera</span>
          </div>
          
          <h2 className="text-3xl lg:text-5xl font-black text-public-main tracking-tight leading-tight">
            Escucha a nuestra IA en <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-blue to-brand-darkblue">
              situaciones reales
            </span>
          </h2>
          
          <p className="text-public-muted text-sm lg:text-base max-w-2xl mx-auto">
            Dale play y descubre cómo nuestro motor de voz maneja objeciones, detecta emociones y negocia como un agente experto.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 max-w-6xl mx-auto">
          {demos.map((demo) => (
            <div 
              key={demo.id}
              onClick={() => handlePlayPause(demo.id, demo.file)}
              className={`group relative flex flex-col bg-white rounded-3xl border transition-all duration-500 cursor-pointer overflow-hidden shadow-sm ${
                activeDemo === demo.id 
                  ? 'border-brand-blue ring-4 ring-brand-blue/10 -translate-y-2 shadow-xl' 
                  : 'border-brand-border hover:border-brand-lightblue/50 hover:shadow-md hover:-translate-y-1'
              }`}
            >
              <div className="p-8 space-y-5 flex-1">
                <div className="flex justify-between items-center">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-300 ${
                    activeDemo === demo.id ? 'bg-brand-blue text-white shadow-lg shadow-brand-blue/30 scale-110' : 'bg-brand-bg text-brand-blue group-hover:bg-brand-blue group-hover:text-white'
                  }`}>
                    {demo.icon}
                  </div>
                  <div className="bg-public-bg px-2.5 py-1 rounded-full border border-brand-border text-[9px] font-bold text-public-muted font-mono tracking-wider">
                    DEMO OFICIAL
                  </div>
                </div>

                <div className="space-y-2.5 pt-2">
                  <h3 className="text-xl font-black text-public-main group-hover:text-brand-blue transition-colors tracking-tight">
                    {demo.title}
                  </h3>
                  <p className="text-sm text-public-muted leading-relaxed font-medium">
                    {demo.desc}
                  </p>
                </div>
              </div>

              <div className="px-8 pb-8 mt-auto">
                <div className={`flex items-center justify-center gap-1 h-12 w-full px-4 rounded-2xl border transition-all duration-500 mb-5 ${
                  activeDemo === demo.id ? 'bg-brand-blue/5 border-brand-blue/20' : 'bg-public-bg border-brand-border/50'
                }`}>
                  {[...Array(24)].map((_, i) => (
                    <div 
                      key={i} 
                      className={`w-1 rounded-full transition-all ${
                        activeDemo === demo.id ? 'bg-brand-blue animate-wave' : 'bg-slate-200'
                      }`}
                      style={{
                        height: activeDemo === demo.id ? `${30 + Math.random() * 70}%` : '20%',
                        animationDelay: `${i * 0.08}s`,
                        animationDuration: `${0.4 + Math.random() * 0.5}s`
                      }}
                    />
                  ))}
                </div>

                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 ${
                      activeDemo === demo.id ? 'bg-brand-blue text-white shadow-md shadow-brand-blue/30' : 'bg-brand-bg text-brand-blue group-hover:bg-brand-blue group-hover:text-white'
                    }`}>
                      {activeDemo === demo.id ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-1" />}
                    </div>
                    <span className={`text-xs font-black uppercase tracking-widest ${activeDemo === demo.id ? 'text-brand-blue' : 'text-public-muted'}`}>
                      {activeDemo === demo.id ? 'Reproduciendo' : 'Escuchar Audio'}
                    </span>
                  </div>
                  <ChevronRight className={`w-5 h-5 transition-all duration-300 ${activeDemo === demo.id ? 'translate-x-1 text-brand-blue' : 'text-slate-300 group-hover:text-brand-blue group-hover:translate-x-1'}`} />
                </div>
              </div>

              <div className="absolute bottom-0 left-0 h-1.5 w-full bg-slate-100 overflow-hidden">
                <div className={`h-full bg-gradient-to-r from-brand-blue to-brand-darkblue transition-all duration-[90000ms] ease-linear ${activeDemo === demo.id ? 'w-full' : 'w-0'}`} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        @keyframes wave {
          0%, 100% { transform: scaleY(0.5); }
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