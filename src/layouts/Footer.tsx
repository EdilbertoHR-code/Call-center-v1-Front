import React from 'react';
import { Link } from 'react-router-dom';
import {
  Bot, Twitter, Linkedin, Github,
  ShieldCheck, Activity, Zap,
  Users, Lock, Globe, Trophy, Rocket, CheckCircle
} from 'lucide-react';

export const PublicFooter = () => (
  <footer className="relative bg-gradient-to-b from-blue-50 via-white to-blue-50 pt-24 pb-8 font-sans overflow-hidden">


    <div className="absolute top-0 left-0 w-full overflow-hidden leading-[0] pointer-events-none">
      <svg className="relative block w-full h-[60px]" preserveAspectRatio="none" viewBox="0 0 1200 120">
        <path d="M0,0V46.29c47.79,22.2,103.59,32.17,158,28,70.36-5.37,136.33-33.31,206.8-37.5C438.64,32.43,512.34,53.67,583,72.05c69.27,18,138.3,24.88,209.4,13.08,36.15-6,69.85-17.84,104.45-29.34C989.49,25,1113-14.29,1200,52.47V0Z"
          fill="#3b82f6" opacity="0.1" />
      </svg>
    </div>


    <div className="absolute inset-0 opacity-5 pointer-events-none"
      style={{ backgroundImage: 'radial-gradient(circle at 20% 30%, #3b82f6 1px, transparent 1px)', backgroundSize: '50px 50px' }}>
    </div>

    <div className="container mx-auto px-6 lg:px-16 relative z-10">

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-16 mb-14">


        <div className="space-y-5">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-600 rounded-xl shadow-md">
              <Bot size={28} className="text-white" />
            </div>
            <span className="text-2xl font-black tracking-tighter text-gray-900 uppercase italic">
              AGENTFLOW
            </span>
          </div>

          <p className="text-black text-base leading-snug font-medium max-w-sm">
            Agentes de voz con conciencia humana que <span className="">razonan, hablan y conectan</span>.
            Escalabilidad total para empresas de alto impacto.
          </p>
          <div className="flex flex-wrap gap-3">
            <span className="flex items-center gap-1 text-xs font-semibold bg-blue-100 py-1 px-3 rounded-full text-gray-800">
              <CheckCircle size={14} className="text-blue-600" /> +40% TASA DE CIERRE
            </span>
            <span className="flex items-center gap-1 text-xs font-semibold bg-blue-100 py-1 px-3 rounded-full text-gray-800">
              <CheckCircle size={14} className="text-blue-600" /> COSTOS -70%
            </span>
          </div>

          <div className="flex gap-3 pt-2">
            {[Twitter, Linkedin, Github].map((Icon, i) => (
              <a key={i} href="#" className="p-2.5 bg-blue-100 rounded-xl text-gray-600 hover:bg-blue-200 hover:text-gray-900 hover:scale-110 transition-all duration-200">
                <Icon size={18} />
              </a>
            ))}
          </div>
        </div>

        {/* Columna 2: Soluciones */}
        <div>
          <h4 className="font-bold mb-6 text-gray-900 uppercase text-xs tracking-[0.15em] flex items-center gap-2">
            <Rocket size={16} className="text-blue-500" /> SOLUCIONES
          </h4>
          <ul className="space-y-3 text-sm text-gray-700 font-medium">
            <li className="flex items-center gap-2 hover:text-gray-900 transition-colors group cursor-pointer">
              <Rocket size={14} className="text-blue-500 group-hover:scale-110 transition-transform" /> Ventas B2B/B2C
            </li>
            <li className="flex items-center gap-2 hover:text-gray-900 transition-colors group cursor-pointer">
              <Activity size={14} className="text-blue-500 group-hover:scale-110 transition-transform" /> Cobranza Inteligente
            </li>
            <li className="flex items-center gap-2 hover:text-gray-900 transition-colors group cursor-pointer">
              <Users size={14} className="text-blue-500 group-hover:scale-110 transition-transform" /> Reclutamiento IA
            </li>
            <li className="flex items-center gap-2 hover:text-gray-900 transition-colors group cursor-pointer">
              <Zap size={14} className="text-blue-500 group-hover:scale-110 transition-transform" /> Atención 24/7
            </li>
          </ul>
        </div>

        {/* Columna 3: Corporativo */}
        <div>
          <h4 className="font-bold mb-6 text-gray-900 uppercase text-xs tracking-[0.15em] flex items-center gap-2">
            <ShieldCheck size={16} className="text-blue-500" /> CORPORATIVO
          </h4>
          <ul className="space-y-3 text-sm text-gray-700 font-medium">
            <li className="flex items-center gap-2 hover:text-gray-900 transition-colors">
              <ShieldCheck size={14} className="text-blue-500" /> Certificación SOC2
            </li>
            <li className="flex items-center gap-2 hover:text-gray-900 transition-colors">
              <Lock size={14} className="text-blue-500" /> Encriptación AES-256
            </li>
            <li className="flex items-center gap-2 hover:text-gray-900 transition-colors">
              <Globe size={14} className="text-blue-500" /> 99.99% Uptime SLA
            </li>
          </ul>
          <div className="mt-6 pt-4 border-t border-blue-200 flex flex-col gap-2 text-sm">
            <Link to="/terminos" className="text-gray-600 hover:text-gray-900 transition-colors hover:translate-x-1 inline-block">Términos Legales</Link>
            <Link to="/privacidad" className="text-gray-600 hover:text-gray-900 transition-colors hover:translate-x-1 inline-block">Privacidad</Link>
          </div>
        </div>

        {/* Columna 4: Status Global (ligero fondo para destacar) */}
        <div className="bg-blue-100/50 backdrop-blur-sm p-6 rounded-3xl border border-blue-200 shadow-sm">
          <h4 className="font-bold mb-4 text-gray-900 flex items-center gap-2 text-xs tracking-wider uppercase">
            <Trophy size={16} className="text-yellow-500" /> STATUS GLOBAL
          </h4>

          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </span>
              <span className="text-xs font-mono text-gray-700">ENGINE: <span className="text-emerald-600 font-bold">ACTIVO</span></span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-white p-2 rounded-lg border border-blue-200">
                <span className="text-gray-500 block">Latencia</span>
                <span className="text-gray-900 font-bold font-mono">~500ms</span>
              </div>
              <div className="bg-white p-2 rounded-lg border border-blue-200">
                <span className="text-gray-500 block">Uptime</span>
                <span className="text-gray-900 font-bold font-mono">99.99%</span>
              </div>
              <div className="bg-white p-2 rounded-lg border border-blue-200 col-span-2 flex justify-between items-center">
                <span className="text-gray-500">Región</span>
                <span className="text-gray-900 font-bold font-mono flex items-center gap-1"><Globe size={12} /> Edge</span>
              </div>
            </div>
          </div>

          <button className="mt-6 w-full bg-gradient-to-r from-blue-600 to-blue-500 text-white text-xs font-black uppercase tracking-wider py-3.5 rounded-xl hover:from-blue-500 hover:to-blue-400 hover:shadow-lg hover:shadow-blue-500/30 active:scale-95 transition-all duration-200">
            Probar demo
          </button>
        </div>
      </div>

      {/* Pie inferior */}
      <div className="pt-6 border-t border-blue-200 flex flex-col md:flex-row justify-between items-center gap-4 text-gray-600 text-xs">
        <p className="font-medium tracking-wider">
          © 2026 AGENTFLOW INC. · TECNOLOGÍA DE VOZ IA.
        </p>
        <div className="flex items-center gap-2 bg-blue-100 px-4 py-2 rounded-full border border-blue-200">
          <Globe size={14} className="text-blue-500" />
          <span className="text-gray-400 ml-1">versión 1.0.0</span>
        </div>
      </div>
    </div>
  </footer>
);

export default PublicFooter;