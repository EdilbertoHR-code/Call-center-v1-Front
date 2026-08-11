import { useState, useEffect } from 'react';
import { Link} from 'react-router-dom';
import { 
  Menu, X, ArrowRight, ChevronDown, 
  TrendingUp, Phone, 
  Bot, BarChart3, Globe, ShieldCheck,Sparkles
} from 'lucide-react';
import {api} from '../config/api'


import { Button } from '../components/ui/Button'; 

export const PublicHeader = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [appConfig, setAppConfig] = useState({
    title: 'CALL CENTER IA', 
    logoUrl: null as string | null 
  });


  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);


  useEffect(() => {
    const fetchBranding = async () => {
      try {
        const res = await api.get('/header/branding'); 
        if (res.data?.success && res.data?.data) {
          setAppConfig({
            title: res.data.data.title || 'CALL CENTER IA',
            logoUrl: res.data.data.logoUrl || null
          });
        }
      } catch (error) {
        console.warn('⚠️ No se pudo obtener el branding del backend, usando defaults.');
      }
    };
    fetchBranding();
  }, []);



 
  const navSections = [
    {
      title: 'Plataforma',
      links: [
        { 
          name: 'Neural Voice Engine', 
          icon: Bot, 
          desc: 'IA conversacional con latencia <500ms' 
        },
        { 
          name: 'Infraestructura Global', 
          icon: Globe, 
          desc: 'Escalabilidad elástica y SIP Trunking' 
        },
        { 
          name: 'Seguridad & Compliance', 
          icon: ShieldCheck, 
          desc: 'Encriptación AES-256 y SOC2 Ready' 
        }
      ]
    },
    {
      title: 'Soluciones',
      links: [
        { 
          name: 'Ventas Outbound', 
          icon: Phone, 
          desc: 'Prospección y calificación masiva' 
        },
        { 
          name: 'Cobranza Inteligente', 
          icon: TrendingUp, 
          desc: 'Recuperación de cartera y negociación' 
        },
        { 
          name: 'Analítica de Llamadas', 
          icon: BarChart3, 
          desc: 'Sentiment analysis y reportes en vivo' 
        }
      ]
    }
  ];


  return (
    <>
      <nav 
        className={`fixed top-0 z-[100] w-full transition-all duration-300 ${
          scrolled 
            ? 'bg-white/95 border-b border-slate-200 backdrop-blur-xl py-3 shadow-sm' 
            : 'bg-transparent py-5'
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 md:px-12">
          
          {/* --- LOGO --- */}
        <Link to="/" className="flex items-center gap-3 group z-[120]">
            <div className="relative">
              {/* 🔥 CORRECCIÓN AQUÍ: Pinta la imagen si existe, si no, pinta el Bot */}
              <div className="flex h-10 w-10 overflow-hidden items-center justify-center rounded-xl bg-blue-600 shadow-lg shadow-blue-600/20 transition-all group-hover:scale-105">
                {appConfig.logoUrl ? (
                  <img src={appConfig.logoUrl} alt="Logo" className="h-full w-full object-cover" />
                ) : (
                  <Bot className="text-white" size={22} strokeWidth={2.5} />
                )}
              </div>
              <div className="absolute -right-1 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-white">
                <div className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
              </div>
            </div>
            <div className="flex flex-col">
              {/* 🔥 CORRECCIÓN AQUÍ: Pinta el título dinámico */}
              <span className={`text-xl font-black uppercase tracking-tighter leading-none ${scrolled ? 'text-slate-900' : 'text-slate-900'}`}>
                {appConfig.title}
              </span>
              <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-blue-600 mt-0.5">
                Enterprise AI
              </span>
            </div>
          </Link>

          {/* --- DESKTOP NAV --- */}
          <div className="hidden lg:flex lg:items-center lg:gap-8">
            
            {/* Links de Navegación */}
            <div className="flex items-center gap-8">
              {navSections.map((section) => (
                <div key={section.title} className="group relative py-4">
                  <button className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-slate-500 hover:text-blue-600 transition-colors bg-transparent border-none p-0 cursor-pointer">
                    {section.title} <ChevronDown size={12} className="transition-transform group-hover:rotate-180" />
                  </button>
                  
                  {/* Dropdown Menu */}
                  <div className="absolute left-1/2 -translate-x-1/2 top-full w-80 pt-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 transform group-hover:translate-y-0 translate-y-2">
                    <div className="rounded-2xl border border-slate-100 bg-white p-2 shadow-xl ring-1 ring-black/5 overflow-hidden">
                      {section.links.map((link) => (
                        <Link key={link.name} to="#" className="flex items-start gap-4 rounded-xl p-3 hover:bg-slate-50 transition-colors group/item">
                          <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 group-hover/item:bg-blue-600 group-hover/item:text-white transition-colors">
                            <link.icon size={16} />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-slate-800">{link.name}</p>
                            <p className="text-xs text-slate-500 leading-snug mt-0.5">{link.desc}</p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            <Link 
                to="/demo" 
                className="text-[11px] font-black uppercase tracking-widest text-blue-600 hover:text-indigo-600 transition-colors flex items-center gap-1"
              >
                <Sparkles size={14} /> DEMO EN VIVO
              </Link>
            </div>

            <div className="h-6 w-px bg-slate-200 mx-2" />
            
            {/* Botones de Acción */}
            <div className="flex items-center gap-3">
              <Link to="/sign-in">
                <Button variant="ghost" className="text-[11px] font-bold uppercase tracking-widest text-slate-600 hover:text-blue-600">
                   Ingresar
                </Button>
              </Link>
              
              <Link to="/sign-up">
                <Button 
                  className="bg-gradient-to-r from-blue-600 to-blue-400 hover:from-blue-700 hover:to-blue-600 text-white border-none shadow-blue-500/30 rounded-xl px-6 py-5 text-[10px] font-black uppercase tracking-[0.15em]"
                >
                  Prueba Gratis <ArrowRight size={14} className="ml-2" />
                </Button>
              </Link>
            </div>
          </div>

          {/* --- MOBILE TRIGGER --- */}
          <button 
            className="lg:hidden p-2 text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            onClick={() => setIsMenuOpen(true)}
          >
            <Menu size={24} />
          </button>
        </div>
      </nav>

      {/* --- SIDEBAR MÓVIL --- */}
      <div 
        className={`fixed inset-0 z-[150] lg:hidden transition-all duration-300 ${
          isMenuOpen ? 'visible' : 'invisible'
        }`}
      >
        <div 
          className={`absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300 ${
            isMenuOpen ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={() => setIsMenuOpen(false)}
        />
        
        <div className={`absolute right-0 top-0 h-full w-[300px] bg-white shadow-2xl transition-transform duration-300 ease-out flex flex-col ${
          isMenuOpen ? 'translate-x-0' : 'translate-x-full'
        }`}>
          
          <div className="p-6 flex items-center justify-between border-b border-slate-100">
             <span className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">Menú</span>
             <button 
               onClick={() => setIsMenuOpen(false)} 
               className="p-2 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors"
             >
               <X size={20} />
             </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-8">
            {navSections.map((section) => (
              <div key={section.title} className="space-y-4">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-600 pl-1">
                  {section.title}
                </p>
                <div className="space-y-2">
                  {section.links.map((link) => (
                    <Link 
                      key={link.name} 
                      to="#" 
                      className="flex items-center gap-3 rounded-xl p-3 hover:bg-slate-50 transition-colors group"
                      onClick={() => setIsMenuOpen(false)}
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                        <link.icon size={18} />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-800">{link.name}</p>
                        <p className="text-[10px] text-slate-500 font-medium mt-0.5">{link.desc}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="p-6 bg-slate-50 border-t border-slate-100 space-y-3">
             {/* <Link to="/sign-in" className="block" onClick={() => setIsMenuOpen(false)}>
               <Button variant="outline" className="w-full justify-center bg-white border-slate-200 text-slate-700 hover:bg-slate-50 py-6 rounded-xl text-xs font-bold uppercase tracking-wider">
                 Ingresar
               </Button>
             </Link> */}
             
             {/* <Link to="/sign-up" className="block" onClick={() => setIsMenuOpen(false)}>
               <Button 
                 className="w-full justify-center bg-gradient-to-r from-blue-600 to-blue-400 hover:from-blue-700 hover:to-blue-600 text-white border-none shadow-lg shadow-blue-600/20 py-6 rounded-xl text-xs font-black uppercase tracking-wider"
               >
                 Prueba Gratis
               </Button>
             </Link> */}
          </div>

        </div>
      </div>
    </>
  );
};