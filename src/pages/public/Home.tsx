import React, { useState } from 'react';
import { ChevronDown, MessageCircle, ShieldCheck, ArrowRight } from 'lucide-react';
import { useEffect } from 'react';
// Componentes del Pipeline
import HeroSection from '../../components/public/Hero';
import TrustBar from '../../components/public/TrustBar';
import AudioDemo from '../../components/public/audio';
import FeaturesGrid from '../../components/public/caracteristicas';
import StepSection from '../../components/public/pasos';
import PricingSection from '../../components/public/planes';
import { useLocation } from 'react-router-dom';


const AgentFlowHome = () => {
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const location = useLocation();

  useEffect(() => {   
  
    if (location.hash === '#planes') {
      setTimeout(() => {
        const section = document.getElementById('planes');
        if (section) {
          section.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
    }
  }, [location]);

  const faqs = [
    { 
      q: "¿La IA realmente suena como un humano?", 
      a: "Sí. Implementamos motores de NLP neurales que procesan el lenguaje en milisegundos, permitiendo pausas naturales, entonación variable y manejo de interrupciones en tiempo real." 
    },
    { 
      q: "¿Es seguro el proceso de activación de 7 días?", 
      a: "Totalmente. Utilizamos encriptación de grado bancario para la validación de identidad. No se realiza ningún cargo durante el periodo de cortesía si decides ajustar tu plan." 
    },
    { 
      q: "¿Qué tan rápido es el despliegue masivo?", 
      a: "Siguiendo nuestro flujo de 5 pasos, puedes pasar del registro al primer marcado de miles de llamadas en menos de 5 minutos, gracias a nuestra arquitectura serverless." 
    }
  ];

  return (
    <div className="font-sans text-public-main bg-white selection:bg-brand-blue selection:text-white overflow-x-hidden">
      
     
      <div className="bg-obsidian-950">
        <HeroSection />
   
          <TrustBar />
       
      </div>

    
      <section className="bg-public-bg py-20 border-b border-brand-blue/5">
        <AudioDemo />
      </section>

     
      <section className="bg-white py-2">
        <FeaturesGrid />
      </section>

     
      <section className="bg-obsidian-950 py-2">
        <StepSection />
      </section>

    
     {/* <section id="planes" className="bg-public-bg py-2 scroll-mt-32">
        <PricingSection />
      </section> */}

     
      <section className="py-2 bg-white border-t border-border">
        <div className="container mx-auto px-4 max-w-3xl">
          
          <div className="text-center mb-16 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-blue/10 border border-brand-blue/20">
              <MessageCircle className="w-3.5 h-3.5 text-brand-blue" />
              <span className="text-[10px] font-bold text-brand-blue uppercase tracking-widest">Soporte Directo</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-black text-public-main tracking-tight">
              Preguntas <span className="text-brand-blue">Frecuentes</span>
            </h2>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, i) => (
              <div 
                key={i}
                className={`border rounded-2xl overflow-hidden transition-all duration-300 ${
                  openFaq === i 
                    ? 'border-brand-blue bg-white shadow-lg ring-1 ring-brand-blue/20' 
                    : 'border-border bg-white hover:border-brand-lightblue/50'
                }`}
              >
                <button 
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full flex justify-between items-center p-6 text-left"
                >
                  <span className={`font-bold text-base md:text-lg transition-colors ${openFaq === i ? 'text-brand-blue' : 'text-public-main'}`}>
                    {faq.q}
                  </span>
                  <div className={`p-1 rounded-full transition-transform duration-300 ${openFaq === i ? 'rotate-180 bg-brand-blue/10 text-brand-blue' : 'text-slate-400'}`}>
                    <ChevronDown className="w-5 h-5" />
                  </div>
                </button>
                
                <div 
                  className={`overflow-hidden transition-all duration-500 ease-in-out ${
                    openFaq === i ? 'max-h-48 opacity-100' : 'max-h-0 opacity-0'
                  }`}
                >
                  <div className="px-6 pb-6 pt-0 text-public-muted text-sm leading-relaxed border-t border-transparent">
                    {faq.a}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* CIERRE FINAL */}
         

        </div>
      </section>
    </div>
  );
};

export default AgentFlowHome;