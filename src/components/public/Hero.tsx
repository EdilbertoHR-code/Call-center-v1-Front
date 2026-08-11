import React, { useState, useEffect, useRef } from "react";
import {
   Play,
   Phone,
   Pause,
   Trophy,
   ArrowRight,
   CheckCircle2,
   Mic,
   Clock,
   Volume2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import llamadaAudio from "../../assets/audio/merged-audio (1).mp3";


const TypingText = () => {
   const words = ["Llaman en frío", "Conversan natural", "Trabajan 24/7"];
   const [index, setIndex] = useState(0);
   const [subIndex, setSubIndex] = useState(0);
   const [reverse, setReverse] = useState(false);
   const [blink, setBlink] = useState(true);

   useEffect(() => {
      const timeout2 = setTimeout(() => setBlink((prev) => !prev), 500);
      return () => clearTimeout(timeout2);
   }, []);

   useEffect(() => {
      if (subIndex === words[index].length + 1 && !reverse) {
         setReverse(true);
         return;
      }
      if (subIndex === 0 && reverse) {
         setReverse(false);
         setIndex((prev) => (prev + 1) % words.length);
         return;
      }
      const timeout = setTimeout(() => {
         setSubIndex((prev) => prev + (reverse ? -1 : 1));
      }, reverse ? 75 : subIndex === words[index].length ? 2000 : 100);
      return () => clearTimeout(timeout);
   }, [subIndex, index, reverse, words]);

   return (
      <span className="relative inline-block text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-blue-800">
         {words[index].substring(0, subIndex)}
         <span
            className={`absolute -right-1 top-0 bottom-0 w-[3px] bg-blue-600 ${blink ? "opacity-100" : "opacity-0"
               }`}
         />
      </span>
   );
};


const HeroSection: React.FC = () => {
   const [isPlaying, setIsPlaying] = useState(false);
   const [callDuration, setCallDuration] = useState(0);
   const [audioReady, setAudioReady] = useState(false);

   const audioRef = useRef<HTMLAudioElement | null>(null);
   const canvasRef = useRef<HTMLCanvasElement | null>(null);
   const analyserRef = useRef<AnalyserNode | null>(null);
   const animationRef = useRef<number | null>(null);
   const timerRef = useRef<number | null>(null);
   const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);
   const audioContextRef = useRef<AudioContext | null>(null);
   const navigate = useNavigate();


   useEffect(() => {
      audioRef.current = new Audio(llamadaAudio);
      audioRef.current.loop = false;
      audioRef.current.preload = "auto";

      const handleCanPlay = () => setAudioReady(true);
      audioRef.current.addEventListener("canplaythrough", handleCanPlay);

      return () => {
         if (audioRef.current) {
            audioRef.current.removeEventListener("canplaythrough", handleCanPlay);
            audioRef.current.pause();
            audioRef.current = null;
         }
         if (sourceRef.current) {
            sourceRef.current.disconnect();
            sourceRef.current = null;
         }
         if (analyserRef.current) {
            analyserRef.current.disconnect();
            analyserRef.current = null;
         }
         if (audioContextRef.current) {
            audioContextRef.current.close();
            audioContextRef.current = null;
         }
         if (animationRef.current) {
            cancelAnimationFrame(animationRef.current);
            animationRef.current = null;
         }
         if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
         }
      };
   }, []);


   useEffect(() => {
      if (!isPlaying || !audioRef.current || !canvasRef.current || !audioReady)
         return;

      const setupAudioAnalyser = async () => {
         try {
            if (!audioContextRef.current) {
               audioContextRef.current = new (window.AudioContext ||
                  (window as any).webkitAudioContext)();
               await audioContextRef.current.resume();
            }

            const audioContext = audioContextRef.current;

            if (!analyserRef.current) {
               analyserRef.current = audioContext.createAnalyser();
               // Aumentamos fftSize para tener más puntos y una curva más suave
               analyserRef.current.fftSize = 2048;
            }

            if (!sourceRef.current) {
               sourceRef.current = audioContext.createMediaElementSource(
                  audioRef.current!
               );
               sourceRef.current.connect(analyserRef.current);
               analyserRef.current.connect(audioContext.destination);
            }

            const canvas = canvasRef.current!;
            const ctx = canvas.getContext("2d")!;
            const bufferLength = analyserRef.current.frequencyBinCount;
            const dataArray = new Uint8Array(bufferLength);

            const draw = () => {
               if (!isPlaying) return;
               animationRef.current = requestAnimationFrame(draw);

               // Usamos getByteTimeDomainData para obtener la forma de onda (WAVEFORM)
               analyserRef.current!.getByteTimeDomainData(dataArray);

               ctx.clearRect(0, 0, canvas.width, canvas.height);

               // Configuración de la línea de la onda
               ctx.lineWidth = 3;
               // Gradiente para la onda
               const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
               gradient.addColorStop(0, "#3b82f6"); // Azul
               gradient.addColorStop(0.5, "#10b981"); // Esmeralda al centro
               gradient.addColorStop(1, "#3b82f6"); // Azul
               ctx.strokeStyle = gradient;

               ctx.beginPath();

               const sliceWidth = (canvas.width * 1.0) / bufferLength;
               let x = 0;

               for (let i = 0; i < bufferLength; i++) {
                  const v = dataArray[i] / 128.0; // 128 es el centro (silencio)
                  const y = (v * canvas.height) / 2;

                  if (i === 0) {
                     ctx.moveTo(x, y);
                  } else {
                     // Suavizado simple usando lineTo (con fftSize alto se ve curvo)
                     ctx.lineTo(x, y);
                  }

                  x += sliceWidth;
               }

               ctx.lineTo(canvas.width, canvas.height / 2);
               ctx.stroke();
            };

            draw();
         } catch (error) {
            console.error("Error al configurar analizador de audio:", error);
         }
      };

      setupAudioAnalyser();

      return () => {
         if (animationRef.current) {
            cancelAnimationFrame(animationRef.current);
            animationRef.current = null;
         }
      };
   }, [isPlaying, audioReady]);


   useEffect(() => {
      if (isPlaying) {
         timerRef.current = window.setInterval(() => {
            setCallDuration((prev) => prev + 1);
         }, 1000);
      } else {
         if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
         }
      }
      return () => {
         if (timerRef.current) clearInterval(timerRef.current);
      };
   }, [isPlaying]);

   const togglePlay = async () => {
      if (!audioRef.current || !audioReady) return;

      if (isPlaying) {
         audioRef.current.pause();
         setIsPlaying(false);
      } else {
         try {
            if (audioRef.current.ended) {
               audioRef.current.currentTime = 0;
               setCallDuration(0);
            }

            if (audioContextRef.current?.state === "suspended") {
               await audioContextRef.current.resume();
            }

            await audioRef.current.play();
            setIsPlaying(true);
         } catch (e) {
            console.error("Error al reproducir:", e);
         }
      }
   };

   const formatDuration = (seconds: number) => {
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      return `${mins.toString().padStart(2, "0")}:${secs
         .toString()
         .padStart(2, "0")}`;
   };

   return (
      <section className="relative w-full min-h-screen bg-gradient-to-br from-indigo-50 via-white to-blue-50 font-sans overflow-hidden flex items-center pt-20 pb-10 md:pt-24 md:pb-0">


         <div className="absolute inset-0 z-0 pointer-events-none">
            <div
               className="absolute inset-0 opacity-10"
               style={{
                  backgroundImage: `
              linear-gradient(to right, #2563eb 1px, transparent 1px),
              linear-gradient(to bottom, #2563eb 1px, transparent 1px)
            `,
                  backgroundSize: "60px 60px",
               }}
            />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-blue-200 rounded-full blur-[120px] opacity-20" />
         </div>

         <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="grid lg:grid-cols-2 gap-8 lg:gap-16 items-center">

               <div className="text-center lg:text-left order-2 lg:order-1 mt-10 lg:mt-0">
                  <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-blue-100 shadow-sm mb-6">
                     <Trophy className="w-4 h-4 text-amber-500" />
                     <span className="text-[10px] sm:text-xs font-bold text-blue-900 tracking-widest uppercase">
                        #1 Plataforma de IA Conversacional
                     </span>
                  </div>

                  <h1 className="text-2xl sm:text-3xl md:text-3xl lg:text-3xl xl:text-6xl font-black text-gray-900 leading-tight">
                     Automatiza tus <br />
                     llamadas con <br />
                     agentes IA que <br />
                     <TypingText />
                  </h1>

                  <p className="text-base sm:text-lg text-gray-600 max-w-lg mx-auto lg:mx-0 mt-6 leading-relaxed">
                     Haz miles de llamadas al mismo tiempo. Tu IA conversa naturalmente 24/7 sin contratar más personal.
                  </p>

                  <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start items-center mt-8">
                     {/* Botón Principal */}
                     <button
                        onClick={() => navigate('/sign-in')} 
                        className="group relative px-8 py-4 bg-blue-600 hover:bg-blue-700 rounded-full text-white font-bold text-sm tracking-wide shadow-lg shadow-blue-600/30 transition-all flex items-center gap-2 transform hover:scale-105 active:scale-95 w-full sm:w-auto"
                     >
                        CREAR MI AGENTE GRATIS
                        <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                     </button>

                     {/* Info de Bono y Confianza */}
                     <div className="flex flex-col items-start gap-1">
                        <div className="flex items-center gap-2 text-sm font-bold text-gray-700">
                           <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                           <span>Prueba en Web sin costo</span>
                        </div>
                        <p className="text-[10px] text-gray-400 font-medium ml-7 leading-none italic">
                           +20 min de regalo al activar cualquier plan
                        </p>
                     </div>
                  </div>
                  {/* Social Proof simple */}
                  <div className="flex items-center gap-4 justify-center lg:justify-start mt-8 text-sm text-gray-500">
                     <div className="flex -space-x-2">
                        {[1, 2, 3, 4].map((i) => (
                           <img
                              key={i}
                              src={`https://i.pravatar.cc/32?img=${i}`}
                              alt="avatar"
                              className="w-8 h-8 rounded-full border-2 border-white"
                           />
                        ))}
                     </div>
                     <span>+500 empresas confían</span>
                  </div>
               </div>

               <div className="relative h-[500px] sm:h-[550px] w-full order-1 lg:order-2 flex items-center justify-center">
                  {/* Tarjeta del agente (superior izquierda) */}
                  <div className="absolute top-0 left-0 md:left-5 z-20 animate-[float_6s_ease-in-out_infinite]">
                     <div className="bg-white/90 backdrop-blur-sm border border-white/80 rounded-2xl p-4 shadow-xl w-48 sm:w-52">
                        <div className="relative flex flex-col items-center">
                           <div className="relative">
                              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 p-1">
                                 <img
                                    src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&q=80"
                                    alt="Sofia IA"
                                    className="w-full h-full rounded-full border-2 border-white object-cover"
                                 />
                              </div>
                              {isPlaying && (
                                 <div className="absolute -bottom-1 -right-1 bg-emerald-500 text-white text-[10px] px-2 py-0.5 rounded-full flex items-center gap-1 shadow-lg">
                                    <Mic className="w-3 h-3" />
                                    <span>Hablando</span>
                                 </div>
                              )}
                           </div>
                           <h3 className="font-bold text-gray-800 text-sm mt-2">
                              Sifia <span className="text-blue-600"></span>
                           </h3>
                           <p className="text-gray-500 text-xs">+52 8900-9293</p>
                           <div className="flex gap-2 mt-3">
                              <button
                                 onClick={togglePlay}
                                 disabled={!audioReady}
                                 className={`w-10 h-10 rounded-full flex items-center justify-center shadow-md transition-all ${audioReady
                                    ? "bg-emerald-500 hover:bg-emerald-600 text-white cursor-pointer"
                                    : "bg-gray-300 text-gray-500 cursor-not-allowed"
                                    }`}
                              >
                                 {isPlaying ? (
                                    <Pause className="w-4 h-4" />
                                 ) : (
                                    <Play className="w-4 h-4 ml-0.5" />
                                 )}
                              </button>
                              <div className="w-10 h-10 rounded-full bg-red-500 text-white flex items-center justify-center opacity-50 cursor-not-allowed">
                                 <Phone className="w-4 h-4 rotate-[135deg]" />
                              </div>
                           </div>
                        </div>
                     </div>
                  </div>

                  {/* Centro: visualización de ONDAS en canvas */}
                  <div className="absolute inset-0 flex items-center justify-center">
                     <canvas
                        ref={canvasRef}
                        width={600}
                        height={150}
                        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl h-32 sm:h-40 pointer-events-none rounded-lg z-10"
                     />

                     {/* Botón central Play/Pause */}
                     <button
                        onClick={togglePlay}
                        disabled={!audioReady}
                        className={`relative w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 shadow-xl flex items-center justify-center z-30 border-4 border-white transition-all transform hover:scale-105 active:scale-95 ${!audioReady ? "opacity-50 cursor-not-allowed" : ""
                           }`}
                     >
                        {isPlaying ? (
                           <Volume2 className="w-8 h-8 sm:w-10 sm:h-10 text-white" />
                        ) : (
                           <Play className="w-8 h-8 sm:w-10 sm:h-10 text-white ml-1 sm:ml-1.5" />
                        )}

                        {isPlaying && (
                           <>
                              <div className="absolute inset-0 rounded-full border border-blue-400/50 animate-ping" />
                              <div className="absolute -inset-4 rounded-full border border-blue-300/20 animate-pulse" />
                           </>
                        )}
                     </button>
                  </div>

                  {/* Tarjeta de detalles (inferior derecha) */}
                  <div className="absolute bottom-5 right-0 md:right-5 z-20 animate-[float_7s_ease-in-out_infinite] animation-delay-2000">
                     <div className="bg-white/90 backdrop-blur-sm border border-white/80 rounded-2xl p-4 sm:p-5 shadow-xl w-56 sm:w-64">
                        <div className="flex justify-between items-center mb-3">
                           <span className="text-xs font-bold text-gray-700 uppercase">
                              Llamada activa
                           </span>
                           <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${isPlaying
                                 ? "bg-emerald-100 text-emerald-700"
                                 : "bg-gray-100 text-gray-600"
                                 }`}
                           >
                              <span
                                 className={`w-1.5 h-1.5 rounded-full ${isPlaying ? "bg-emerald-500 animate-pulse" : "bg-gray-400"
                                    }`}
                              />
                              {isPlaying ? "EN CURSO" : "PAUSADA"}
                           </span>
                        </div>

                        <div className="flex items-center gap-3 mb-4 bg-gray-50 p-3 rounded-xl">
                           <Clock className="w-5 h-5 text-blue-600" />
                           <div>
                              <p className="text-xs text-gray-500">Duración</p>
                              <p className="text-lg font-mono font-bold text-gray-800">
                                 {formatDuration(callDuration)}
                              </p>
                           </div>
                        </div>

                        <div className="space-y-2">
                           <div className="flex justify-between text-xs">
                              <span className="text-gray-500">Calidad de voz</span>
                              <span className="text-emerald-600 font-medium">
                                 Excelente
                              </span>
                           </div>
                           <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                              <div className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 w-[95%] rounded-full" />
                           </div>
                        </div>

                        <div className="flex items-center gap-3 pt-4 mt-2 border-t border-gray-100">
                           <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-600 border border-blue-200">
                              IA
                           </div>
                           <div className="text-xs text-gray-500">
                              Agente conversacional
                           </div>
                        </div>
                     </div>
                  </div>
               </div>
            </div>
         </div>

         <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
      `}</style>
      </section>
   );
};

export default HeroSection;