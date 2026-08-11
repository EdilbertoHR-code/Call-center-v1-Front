import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, Menu, User, Shield } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useLogout } from '../ui/useLogout';
import { useUser } from '@clerk/clerk-react';

interface SuperAdminHeaderProps {
  onMenuClick?: () => void;
}

export const SuperAdminHeader = ({ onMenuClick }: SuperAdminHeaderProps) => {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const { user, isLoaded } = useUser();
  const { handleLogout } = useLogout();
  const navigate = useNavigate();

  if (!isLoaded) return null;

  return (
    <div className="flex items-center justify-between w-full gap-4 relative">
      <button
        onClick={onMenuClick}
        className="md:hidden p-2 -ml-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
      >
        <Menu size={24} />
      </button>

      {/* Badge Super Administrador */}
      <div className="hidden sm:flex flex-1 items-center">
        <div className="flex items-center gap-1.5 bg-rose-50 border border-blue-200 px-3 py-1.5 rounded-full">
          <Shield size={12} className="text-blue-500" />
          <span className="text-[11px] font-black text-blue-600 uppercase tracking-wider">
            Super Administrador
          </span>
        </div>
      </div>

      {/* Perfil — mismo diseño que DashboardHeader */}
      <div className="flex items-center gap-2 sm:gap-4 ml-auto">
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
                  src={user?.imageUrl}
                  alt="Perfil"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="absolute bottom-0 right-0 h-2.5 w-2.5 border-2 border-white rounded-full bg-green-500" />
            </div>
            <div className="hidden md:block text-left">
              <p className={cn("text-sm font-bold leading-none transition-colors", isProfileOpen ? "text-blue-600" : "text-slate-700")}>
                {user?.firstName}
              </p>
              <p className="text-[10px] font-medium mt-0.5 text-blue-500">Super Admin</p>
            </div>
            <ChevronDown
              size={14}
              className={cn(
                "hidden md:block transition-all duration-300",
                isProfileOpen ? "rotate-180 text-blue-600" : "text-slate-400"
              )}
            />
          </button>

          <div
            className={cn(
              "absolute right-0 mt-2 w-60 origin-top-right bg-white rounded-2xl shadow-xl border border-slate-100 ring-1 ring-black/5 transition-all duration-200 z-50 transform",
              isProfileOpen
                ? "opacity-100 scale-100 translate-y-0"
                : "opacity-0 scale-95 -translate-y-2 pointer-events-none"
            )}
          >
            <div className="p-2 space-y-1">
              <button
                onClick={() => { setIsProfileOpen(false); navigate('/admin/perfil'); }}
                className="flex w-full items-center gap-2 px-3 py-2 text-sm font-medium text-slate-600 rounded-xl hover:bg-blue-50 hover:text-blue-600 transition-colors"
              >
                <User size={16} />
                Mi Perfil
              </button>

              <div className="h-px bg-slate-100 my-1" />

              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-2 px-3 py-2 text-sm font-medium text-red-500 rounded-xl hover:bg-red-50 transition-colors"
              >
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