import { PhoneCall, Activity, TrendingUp, Wifi, BarChart3, Clock } from 'lucide-react';

const activeCalls = [
  { id: 101, agent: 'Ventas #01', status: 'Cerrando Trato', time: '02:14', sentiment: 'positive', amount: '$450' },
  { id: 102, agent: 'Cobranza #45', status: 'Promesa de Pago', time: '01:05', sentiment: 'neutral', amount: '$120' },
  { id: 103, agent: 'Soporte #12', status: 'Resolviendo Ticket', time: '03:30', sentiment: 'positive', amount: '-' },
  { id: 104, agent: 'Ventas #05', status: 'Agendando Cita', time: '00:45', sentiment: 'positive', amount: '$890' },
  { id: 105, agent: 'Cobranza #99', status: 'Manejando Objeción', time: '01:58', sentiment: 'warning', amount: '$50' },
];

export const ActiveCallsMarquee = () => {
  return (
    // CONTENEDOR PRINCIPAL: Estilo "Caja Negra" Premium
    <div className="relative w-full h-[550px] lg:h-[650px] bg-[#0B1120] rounded-[32px] shadow-2xl shadow-indigo-500/20 border border-slate-800 overflow-hidden flex flex-col group transition-all duration-500 hover:shadow-indigo-500/30">
      
      {/* --- HEADER: Estilo Terminal --- */}
      <div className="bg-slate-900/80 backdrop-blur-md p-6 border-b border-white/5 flex justify-between items-center z-20 relative">
        {/* Glow Effect en el header */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1/2 h-1 bg-indigo-500 blur-sm opacity-50" />
        
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="relative flex h-2 w-2">
               <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
               <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-400">Live Neural Feed</p>
          </div>
          <h3 className="text-white font-bold text-lg tracking-tight flex items-center gap-2">
            856 <span className="text-slate-500 font-medium text-sm">Agentes Activos</span>
          </h3>
        </div>
        
        {/* Badge de Actividad */}
        <div className="flex items-center gap-2 px-3 py-1.5 bg-white/5 rounded-lg border border-white/10">
          <Activity size={16} className="text-emerald-400" />
          <span className="text-[10px] font-mono text-emerald-400">99.9% UPTIME</span>
        </div>
      </div>

      {/* --- CUERPO: Scroll Infinito --- */}
      <div className="flex-1 overflow-hidden relative bg-[#0B1120]">
         {/* Máscaras de desvanecimiento (Fades) */}
         <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#0B1120] to-transparent z-10 pointer-events-none" />
         <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#0B1120] to-transparent z-10 pointer-events-none" />

         {/* Animación CSS Inline */}
         <div className="animate-marquee-vertical px-6 py-6 space-y-4">
            {/* Multiplicamos el array x4 para fluidez total */}
            {[...activeCalls, ...activeCalls, ...activeCalls, ...activeCalls].map((call, idx) => (
              
              // TARJETA INDIVIDUAL
              <div 
                key={`${call.id}-${idx}`} 
                className="group/card relative bg-slate-800/30 backdrop-blur-sm p-4 rounded-2xl border border-white/5 flex items-center gap-4 hover:bg-slate-800/60 hover:border-indigo-500/30 transition-all duration-300 cursor-default"
              >
                 {/* Barra lateral de estado (Color coding) */}
                 <div className={`absolute left-0 top-4 bottom-4 w-1 rounded-r-full ${
                    call.sentiment === 'positive' ? 'bg-emerald-500' : 
                    call.sentiment === 'warning' ? 'bg-amber-500' : 'bg-indigo-500'
                 }`} />

                 {/* Icono Avatar */}
                 <div className={`w-10 h-10 ml-2 rounded-xl flex items-center justify-center shrink-0 border border-white/5 ${
                    call.sentiment === 'positive' ? 'bg-emerald-500/10 text-emerald-400' : 
                    call.sentiment === 'warning' ? 'bg-amber-500/10 text-amber-400' : 
                    'bg-indigo-500/10 text-indigo-400'
                 }`}>
                   <PhoneCall size={18} />
                 </div>

                 {/* Info Principal */}
                 <div className="flex-1 min-w-0">
                   <div className="flex justify-between items-center mb-1">
                     <p className="text-xs font-bold text-slate-200 group-hover/card:text-white transition-colors">{call.agent}</p>
                     <div className="flex items-center gap-1.5 bg-black/20 px-2 py-0.5 rounded text-[10px] font-mono text-slate-400 border border-white/5">
                        <Clock size={10} />
                        {call.time}
                     </div>
                   </div>
                   
                   <div className="flex justify-between items-center">
                      <p className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5">
                        <span className={`w-1.5 h-1.5 rounded-full ${
                            call.sentiment === 'positive' ? 'bg-emerald-500' : 
                            call.sentiment === 'warning' ? 'bg-amber-500' : 'bg-indigo-500'
                        } shadow-[0_0_8px_currentColor] opacity-70`}></span>
                        {call.status}
                      </p>
                      
                      {call.amount !== '-' && (
                        <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1">
                           <TrendingUp size={12} /> {call.amount}
                        </span>
                      )}
                   </div>
                 </div>

                 {/* Onda de Audio Decorativa (Solo visible en pantallas grandes) */}
                 <div className="hidden sm:flex gap-0.5 h-5 items-center opacity-20 group-hover/card:opacity-60 transition-opacity">
                   {[40, 70, 30, 80, 50, 90, 40, 60].map((h, i) => (
                     <div key={i} 
                          className={`w-0.5 rounded-full ${call.sentiment === 'positive' ? 'bg-emerald-400' : 'bg-indigo-400'} animate-pulse`} 
                          style={{ 
                              height: `${h}%`, 
                              animationDelay: `${i * 0.1}s`,
                              animationDuration: '1.5s'
                          }} 
                     />
                   ))}
                 </div>
              </div>
            ))}
         </div>
      </div>

      {/* --- FOOTER: Status Bar --- */}
      <div className="bg-[#0B1120] p-4 border-t border-white/5 z-20 flex justify-between items-center text-[10px] font-mono text-slate-500">
         <div className="flex items-center gap-4">
             <span className="flex items-center gap-1.5">
                <Wifi size={12} className="text-emerald-500" />
                NETWORK: STABLE
             </span>
             <span className="hidden sm:inline">LATENCY: 24ms</span>
         </div>
         <div className="flex items-center gap-1.5 text-indigo-400">
            <BarChart3 size={12} />
            PROCESSING
         </div>
      </div>

      {/* ESTILOS DE ANIMACIÓN */}
      <style>{`
        @keyframes marquee-vertical {
          0% { transform: translateY(0); }
          100% { transform: translateY(-25%); } /* 25% porque cuadruplicamos los datos */
        }
        .animate-marquee-vertical {
          animation: marquee-vertical 45s linear infinite; /* Velocidad lenta y elegante */
        }
        .animate-marquee-vertical:hover {
          animation-play-state: paused;
        }
      `}</style>
    </div>
  );
};