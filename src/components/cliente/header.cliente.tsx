import { useState } from 'react';
import { useNavigate } from 'react-router-dom'; // Importamos el hook de navegación
import {
  Bell,
  Search,
  ChevronDown,
  HelpCircle,
  Menu,
  User,
  LogOut,
  Settings
} from 'lucide-react';
import { cn } from '../../lib/utils';

export const DashboardHeader = ({ onMenuClick }: { onMenuClick?: () => void }) => {
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const navigate = useNavigate(); // Instanciamos la navegación

  // Handlers para navegación limpia
  const goToProfile = () => {
    navigate('/dashboard/perfil');
    setIsProfileOpen(false);
  };

  const goToSettings = () => {
    navigate('/dashboard/settings');
    setIsProfileOpen(false);
  };

  return (
    <div className="flex items-center justify-between w-full gap-4 relative">
      {/* Botón menú hamburguesa (móvil) */}
      <button
        onClick={onMenuClick}
        className="md:hidden p-2 -ml-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
      >
        <Menu size={24} />
      </button>

      {/* Buscador global */}
      <div
        className={cn(
          "hidden sm:flex flex-1 max-w-lg transition-all duration-300 ease-out",
          isSearchFocused ? "max-w-2xl" : "max-w-lg"
        )}
      >
        <div
          className={cn(
            "relative w-full group transition-all duration-300",
            isSearchFocused ? "scale-[1.02]" : ""
          )}
        >
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search
              className={cn(
                "h-4 w-4 transition-colors duration-300",
                isSearchFocused ? "text-blue-600" : "text-slate-400 group-hover:text-blue-500"
              )}
            />
          </div>
          <input
            type="text"
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setIsSearchFocused(false)}
            className={cn(
              "block w-full pl-11 pr-4 py-2.5 rounded-full border text-sm transition-all duration-300 outline-none placeholder:text-slate-400 font-medium",
              isSearchFocused
                ? "border-blue-500 ring-4 ring-blue-200 bg-white shadow-lg shadow-blue-100"
                : "border-slate-200 bg-slate-50/80 hover:bg-white hover:border-blue-300 hover:shadow-sm"
            )}
            placeholder="Buscar campañas, agentes o leads..."
          />
          <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none">
            <span className={cn(
                "hidden lg:inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-medium transition-colors",
                isSearchFocused ? "border-blue-200 bg-blue-50 text-blue-600" : "border-slate-200 bg-slate-50 text-slate-400"
              )}>
              ⌘K
            </span>
          </div>
        </div>
      </div>

      {/* Acciones derecha */}
      <div className="flex items-center gap-2 sm:gap-4 ml-auto">
        <div className="flex items-center gap-1">
          <button className="hidden sm:flex p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-full transition-all duration-200 hover:scale-105 active:scale-95">
            <HelpCircle size={20} />
          </button>
          <button className="relative p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-full transition-all duration-200 hover:scale-105 active:scale-95 group">
            <Bell size={20} />
            <span className="absolute top-2.5 right-2.5 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500 ring-2 ring-white"></span>
            </span>
          </button>
        </div>

        <div className="h-8 w-px bg-slate-200 mx-1 hidden sm:block" />

        {/* Perfil de usuario con Dropdown */}
        <div className="relative">
          <button
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            className={cn(
              "flex items-center gap-3 p-1.5 pr-3 rounded-full transition-all duration-200 border",
              isProfileOpen
                ? "bg-blue-50 border-blue-200 ring-2 ring-blue-100"
                : "bg-white border-transparent hover:border-blue-200 hover:bg-blue-50/50"
            )}
          >
            <div className="relative h-9 w-9 rounded-full bg-gradient-to-tr from-blue-500 to-sky-400 p-[2px] shadow-sm">
              <div className="h-full w-full rounded-full bg-white flex items-center justify-center overflow-hidden">
                <img
                  src="https://api.dicebear.com/7.x/avataaars/svg?seed=Felix"
                  alt="User"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="absolute bottom-0 right-0 h-2.5 w-2.5 bg-green-500 border-2 border-white rounded-full"></div>
            </div>
            <div className="hidden md:block text-left">
              <p className={cn("text-sm font-bold leading-none transition-colors", isProfileOpen ? "text-blue-600" : "text-slate-700")}>
                Carlos R.
              </p>
              <p className="text-[10px] text-slate-400 font-medium mt-0.5">Administrador</p>
            </div>
            <ChevronDown size={14} className={cn("hidden md:block transition-all duration-300", isProfileOpen ? "rotate-180 text-blue-600" : "text-slate-400")} />
          </button>

          {/* Dropdown del perfil */}
          <div
            className={cn(
              "absolute right-0 mt-2 w-56 origin-top-right bg-white rounded-2xl shadow-xl border border-slate-100 ring-1 ring-black/5 transition-all duration-200 z-50 transform",
              isProfileOpen ? "opacity-100 scale-100 translate-y-0" : "opacity-0 scale-95 -translate-y-2 pointer-events-none"
            )}
          >
            <div className="p-2 space-y-1">
              <button 
                onClick={goToProfile}
                className="flex w-full items-center gap-2 px-3 py-2 text-sm font-medium text-slate-600 rounded-xl hover:bg-blue-50 hover:text-blue-600 transition-colors"
              >
                <User size={16} />
                Mi Perfil
              </button>
              <button 
                onClick={goToSettings}
                className="flex w-full items-center gap-2 px-3 py-2 text-sm font-medium text-slate-600 rounded-xl hover:bg-blue-50 hover:text-blue-600 transition-colors"
              >
                <Settings size={16} />
                Configuración
              </button>
              <div className="h-px bg-slate-100 my-1" />
              <button className="flex w-full items-center gap-2 px-3 py-2 text-sm font-medium text-red-500 rounded-xl hover:bg-red-50 transition-colors">
                <LogOut size={16} />
                Cerrar Sesión
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};