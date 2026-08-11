
import { NavLink,useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Bot,
 
 
  LogOut,
  BarChart3,
 
  CreditCard,
  Shield,
  Receipt,
  Webhook,
  Radio,

  Building2,
  
  UserCog,
 
  Briefcase,
  Scale,
} from 'lucide-react';
import { useClerk } from '@clerk/clerk-react';


import { cn } from '../../lib/utils';



const menuGroups = [
  {
    label: "Plataforma",
    items: [
      { name: "Dashboard", href: "/admin", icon: LayoutDashboard, exact: true },
      { name: "Usuarios Internos", href: "/admin/usuarios", icon: UserCog },
      { name: "Empresas Clientes", href: "/admin/empresas", icon: Building2 },
      { name: "Plantillas de Agentes", href: "/admin/templates", icon: Bot },
      { name: "Administracion de Llamadas", href: "/admin/total", icon: Radio },
      { name: "Reportes", href: "/admin/reportes", icon: BarChart3 }
    ],
  },
  {
    label: "Administración Global",
    items: [
      { name: "Datos de la Empresa", href: "/admin/datosEmpresa", icon: Briefcase }, // Nuevo: Identidad corporativa
      { name: "Administrador de Tarjetas", href: "/admin/tarjetas", icon: CreditCard },
      { name: "Facturación", href: "/admin/pagos", icon: Receipt },
      { name: "Integraciones API", href: "/admin/integraciones", icon: Webhook }, // Cambiado a Webhook para diferenciar de Settings
    ],
  },
  {
    label: "Legal & Seguridad",
    items: [
      { name: "Políticas y Términos", href: "/admin/legales", icon: Scale }, // Nuevo: Sección legal
      // { name: "Auditoría Forense", href: "/admin/auditoria", icon: ShieldCheck },
    ],
  },
  {
    label: "Análisis",
    items: [
      { name: "Análisis General", href: "/admin/analisis", icon: BarChart3 },
    ],
  },
];

export const Sidebar = () => {
 const { signOut } = useClerk();
   const navigate = useNavigate();

   const handleLogout = async () => {
    try {
      localStorage.removeItem('activeCompanyId');
      
      await signOut();
      
      navigate('/', { replace: true });
    } catch (error) {
      console.error("Error al cerrar sesión:", error);
    }
  };

  return (
    <aside className="w-64 h-full flex flex-col bg-white border-r border-brand-blue/10 shadow-sm z-50 overflow-y-auto
      [&::-webkit-scrollbar]:w-1.5
      [&::-webkit-scrollbar-track]:bg-transparent
      [&::-webkit-scrollbar-thumb]:bg-brand-blue/10
      hover:[&::-webkit-scrollbar-thumb]:bg-brand-blue/20
      transition-all"
    >
      {/* LOGO */}
      <div className="h-20 flex-shrink-0 flex items-center px-6 border-b border-brand-blue/5">
        <div className="flex items-center gap-3 group cursor-pointer">
          <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-brand-blue text-white shadow-lg shadow-brand-blue/20 group-hover:scale-105 transition-transform duration-300">
            <Shield size={20} strokeWidth={2.5} />
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-black tracking-tight text-slate-900 leading-none">
              CALL CENTER IA
            </span>
            <span className="text-[10px] font-bold text-brand-blue tracking-widest uppercase mt-0.5">
              Super Admin
            </span>
          </div>
        </div>
      </div>

      {/* NAVEGACIÓN */}
      <nav className="flex-1 px-4 py-6 space-y-8">
        {menuGroups.map((group, groupIndex) => (
          <div key={groupIndex}>
            <p className="px-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">
              {group.label}
            </p>
            <div className="space-y-1.5">
              {group.items.map((item) => (
                <NavLink
                  key={item.href}
                  to={item.href}
                  // --- AQUÍ ESTÁ LA CORRECCIÓN ---
                  // 'end' asegura que /admin no se marque cuando estás en /admin/usuarios
                  end={item.href === '/admin'} 
                  className={({ isActive }) => cn(
                    "group relative flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-bold transition-all duration-200 outline-none",
                    isActive
                      ? "bg-brand-blue/5 text-brand-blue ring-1 ring-brand-blue/10 shadow-sm" // Estilo Activo
                      : "text-slate-500 hover:text-slate-900 hover:bg-slate-50" // Estilo Inactivo
                  )}
                >
                  {({ isActive }) => (
                    <>
                      <item.icon
                        size={18}
                        className={cn(
                          "transition-colors duration-200",
                          isActive ? "text-brand-blue" : "text-slate-400 group-hover:text-slate-600"
                        )}
                      />
                      <span className="flex-1 truncate">{item.name}</span>
                      
                      {/* Indicador visual activo (Punto a la derecha) */}
                      {isActive && (
                        <div className="w-1.5 h-1.5 rounded-full bg-brand-blue shadow-sm animate-in zoom-in" />
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* SECCIÓN INFERIOR - SOLO CIERRE DE SESIÓN */}
      <div className="p-4 flex-shrink-0 border-t border-brand-blue/5">
       <button 
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-4 py-3 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all duration-200 text-xs font-bold uppercase tracking-wider group mt-2"
        >
          <LogOut size={16} className="group-hover:translate-x-1 transition-transform duration-300" />
          <span>Cerrar Sesión</span>
        </button>
        {/* Versión del sistema */}
        <p className="text-[9px] text-slate-300 text-center mt-2">v2.4.0 • Super Admin</p>
      </div>
    </aside>
  );
};