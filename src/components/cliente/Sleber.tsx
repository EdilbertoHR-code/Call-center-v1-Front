import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Bot, 
  Phone, 
  Users, 
  Settings, 
  LogOut,
  Sparkles,
  BarChart3, // Para Análisis
  FileText,  // Para Reportes
  CreditCard, // Para Facturación (Sugerencia)
  Code2 ,FlaskConical      // Para API/Developers (Sugerencia)
} from 'lucide-react';
import { cn } from '../../lib/utils'; 

// Organizamos el menú en GRUPOS para dar orden visual profesional
const menuGroups = [
  {
    label: "Plataforma",
    items: [
      { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
      { name: 'Mis Agentes', href: '/dashboard/agentes', icon: Bot },
      
      { name: 'Campañas', href: '/dashboard/campaigns', icon: Phone },
    ]
  },
  {
    label: "Inteligencia & Datos", // Aquí agrupamos Análisis y Reportes
    items: [
      { name: 'Análisis', href: '/dashboard/analisis', icon: BarChart3 },
      { name: 'Reportes', href: '/dashboard/reports', icon: FileText },
    ]
  },
  {
    label: "Administración", // Cosas de gestión
    items: [
      { name: 'Prueba', href: '/dashboard/prueba', icon: FlaskConical, },
      { name: 'Facturación', href: '/dashboard/billing', icon: CreditCard }, // ¡Importante para ver costos de llamadas!
      // { name: 'API Keys', href: '/dashboard/developers', icon: Code2 }, // Para devs
      { name: 'Configuración', href: '/dashboard/settings', icon: Settings },
    ]
  }
];

export const Sidebar = () => {
  return (
    <aside className="w-64 h-full flex flex-col bg-white border-r border-brand-blue/10 shadow-sm z-50 overflow-y-auto
      [&::-webkit-scrollbar]:w-1.5
      [&::-webkit-scrollbar-track]:bg-transparent
      [&::-webkit-scrollbar-thumb]:bg-brand-blue/10
      hover:[&::-webkit-scrollbar-thumb]:bg-brand-blue/20
      transition-all"
    >
      
      {/* 1. SECCIÓN DEL LOGO */}
      <div className="h-20 flex-shrink-0 flex items-center px-6 border-b border-brand-blue/5">
        <div className="flex items-center gap-3 group cursor-pointer">
          <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-brand-blue text-white shadow-lg shadow-brand-blue/20 group-hover:scale-105 transition-transform duration-300">
            <Bot size={20} strokeWidth={2.5} />
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-black tracking-tight text-slate-900 leading-none">
              AgentFlow
            </span>
            <span className="text-[10px] font-bold text-brand-blue tracking-widest uppercase mt-0.5">
              Enterprise
            </span>
          </div>
        </div>
      </div>

      {/* 2. NAVEGACIÓN AGRUPADA */}
      <nav className="flex-1 px-4 py-6 space-y-8">
        {menuGroups.map((group, groupIndex) => (
          <div key={groupIndex}>
            {/* Título de la sección */}
            <p className="px-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">
              {group.label}
            </p>
            
            {/* Items del grupo */}
            <div className="space-y-1.5">
              {group.items.map((item) => (
                <NavLink
                  key={item.href}
                  to={item.href}
                  end={item.href === '/dashboard'}
                  className={({ isActive }) => cn(
                    "group relative flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-bold transition-all duration-200",
                    isActive 
                      ? "bg-brand-blue/5 text-brand-blue ring-1 ring-brand-blue/10 shadow-sm" 
                      : "text-slate-500 hover:text-slate-900 hover:bg-slate-50"
                  )}
                >
                  {({ isActive }) => (
                    <>
                      <div className="flex items-center gap-3">
                        <item.icon 
                          size={18} 
                          className={cn(
                            "transition-colors duration-200",
                            isActive ? "text-brand-blue" : "text-slate-400 group-hover:text-slate-600"
                          )} 
                        />
                        <span>{item.name}</span>
                      </div>
                      
                      {isActive && (
                        <div className="w-1.5 h-1.5 rounded-full bg-brand-blue shadow-sm" />
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* 3. SECCIÓN INFERIOR (Usage & Logout) */}
      <div className="p-4 flex-shrink-0 border-t border-brand-blue/5 bg-slate-50/30">
        
        <div className="relative overflow-hidden rounded-2xl bg-white border border-brand-blue/10 p-4 mb-3 shadow-sm group hover:border-brand-blue/20 transition-colors">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-slate-900">
              <Sparkles size={14} className="text-brand-blue fill-brand-blue/20" />
              <span className="text-xs font-black uppercase tracking-wide">Plan Pro</span>
            </div>
            <span className="text-[9px] font-black bg-brand-blue/10 text-brand-blue px-2 py-0.5 rounded-md">
              LIVE
            </span>
          </div>
          
          <div className="w-full bg-slate-100 rounded-full h-1.5 mb-2 overflow-hidden">
            <div className="bg-brand-blue h-1.5 rounded-full w-[75%] shadow-[0_0_8px_rgba(37,99,235,0.3)] animate-pulse"></div>
          </div>
          <div className="flex justify-between items-center text-[10px] font-bold">
            <span className="text-slate-400">Minutos Voz</span>
            <span className="text-slate-700">750 / 1000</span>
          </div>
        </div>

        <button className="flex items-center gap-3 w-full px-4 py-3 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all duration-200 text-xs font-bold uppercase tracking-wider group">
          <LogOut size={16} />
          <span>Cerrar Sesión</span>
        </button>
      </div>
    </aside>
  );
};