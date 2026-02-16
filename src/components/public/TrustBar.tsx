import React from 'react';
import { FileSpreadsheet, Globe, Webhook, PhoneForwarded, Lock, CheckCircle2 } from 'lucide-react';

const TrustBar = () => {
  const features = [
    { 
      icon: FileSpreadsheet, 
      label: 'CSV Import', 
      desc: 'Bulk Data',
      color: 'text-emerald-600', 
      hoverBorder: 'group-hover:border-emerald-200',
      hoverBg: 'group-hover:bg-emerald-50/50'
    },
    { 
      icon: PhoneForwarded, 
      label: 'SIP Trunking', 
      desc: 'VoIP Ready',
      color: 'text-blue-600', 
      hoverBorder: 'group-hover:border-blue-200',
      hoverBg: 'group-hover:bg-blue-50/50'
    },
    { 
      icon: Globe, 
      label: 'REST API', 
      desc: 'Open Standard',
      color: 'text-purple-600', 
      hoverBorder: 'group-hover:border-purple-200',
      hoverBg: 'group-hover:bg-purple-50/50'
    },
    { 
      icon: Webhook, 
      label: 'Webhooks', 
      desc: 'Real-time',
      color: 'text-orange-600', 
      hoverBorder: 'group-hover:border-orange-200',
      hoverBg: 'group-hover:bg-orange-50/50'
    },
    { 
      icon: Lock, 
      label: 'TLS Secured', 
      desc: 'Encrypted',
      color: 'text-slate-600', 
      hoverBorder: 'group-hover:border-slate-300',
      hoverBg: 'group-hover:bg-slate-50/50'
    },
  ];

  return (
    <section className="relative py-14 bg-white border-y border-gray-100 overflow-hidden">
      
      {/* 1. Fondo Técnico "Invisible" (Tech Grid) 
          Esto le da textura sin ensuciar el diseño. */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute inset-0 opacity-[0.03]" 
             style={{ 
               backgroundImage: 'linear-gradient(#000 1px, transparent 1px), linear-gradient(90deg, #000 1px, transparent 1px)', 
               backgroundSize: '40px 40px' 
             }} 
        />
        {/* Desvanecimiento en los bordes para que se integre suavemente */}
        <div className="absolute inset-0 bg-gradient-to-b from-white via-transparent to-white" />
      </div>

      <div className="container mx-auto px-4 relative z-10">
        
        {/* Título Minimalista */}
        <div className="flex flex-col items-center justify-center mb-10">
          <span className="bg-gray-50 text-gray-500 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border border-gray-100 mb-2">
            Compatibilidad Universal
          </span>
          <h2 className="text-xl md:text-2xl font-semibold text-gray-900 tracking-tight">
            Integrado con tu ecosistema
          </h2>
        </div>

        {/* Grid de Tarjetas Limpias */}
        <div className="flex flex-wrap justify-center gap-4">
          {features.map((item, index) => {
            const Icon = item.icon;
            return (
              <div 
                key={index}
                className={`
                  group relative flex items-center gap-4 px-6 py-3
                  bg-white rounded-xl border border-gray-100
                  transition-all duration-300 ease-out
                  hover:shadow-lg hover:-translate-y-1 hover:shadow-gray-200/50
                  ${item.hoverBorder} ${item.hoverBg}
                  cursor-default select-none
                  w-full sm:w-auto min-w-[200px]
                `}
              >
                {/* Contenedor del Icono con fondo suave */}
                <div className={`
                  flex items-center justify-center w-10 h-10 rounded-lg
                  bg-gray-50 group-hover:bg-white border border-gray-100
                  transition-colors duration-300 shadow-sm
                `}>
                  <Icon className={`w-5 h-5 transition-colors duration-300 ${item.color}`} strokeWidth={1.5} />
                </div>
                
                {/* Textos */}
                <div className="flex flex-col">
                  <span className="text-sm font-bold text-gray-700 group-hover:text-gray-900">
                    {item.label}
                  </span>
                  <div className="flex items-center gap-1">
                    <CheckCircle2 className={`w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 ${item.color}`} />
                    <span className="text-xs font-medium text-gray-400 group-hover:text-gray-500 transition-colors">
                      {item.desc}
                    </span>
                  </div>
                </div>

                {/* Indicador sutil de color en el borde izquierdo (Opcional, detalle premium) */}
                <div className={`absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-0 group-hover:h-1/2 rounded-r-full transition-all duration-300 ${item.color.replace('text', 'bg')}`} />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default TrustBar;