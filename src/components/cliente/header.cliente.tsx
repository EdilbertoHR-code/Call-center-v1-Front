import { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Menu,
  User,
  LogOut,
  Crown,
  AlertTriangle,
  RefreshCw,
  Sparkles
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { useLogout } from '../ui/useLogout';
import { useUser } from '@clerk/clerk-react';
import { api } from '../../config/api';

type PlanState = 'loading' | 'none' | 'active' | 'expired';

interface CompanyData {
  subscriptionStatus?: string;
  commercialName?: string;
  planId?: string | null;
}

export const DashboardHeader = ({ onMenuClick }: { onMenuClick?: () => void }) => {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [company, setCompany] = useState<CompanyData | null>(null);
  const [planState, setPlanState] = useState<PlanState>('loading');
  const [userRole, setUserRole] = useState<string>('cliente');

  const { user, isLoaded } = useUser();
  const { handleLogout } = useLogout();
  const navigate = useNavigate();

  const fetchProfile = useCallback(() => {
    const activeCompanyId = localStorage.getItem('activeCompanyId');
    api.get('/users/profile/validar', {
      params: { companyId: activeCompanyId }
    }).then(res => {
      const c = res.data?.company;
      const r = res.data?.user?.rol;
      setCompany(c);
      if (r) setUserRole(r);
      if (!c) {
        setPlanState('none');
      } else if (c.planId !== null && c.planId !== undefined) {
        setPlanState('active');
      } else if (c.subscriptionStatus === 'expired' || c.subscriptionStatus === 'cancelled') {
        setPlanState('expired');
      } else {
        setPlanState('none');
      }
    }).catch(() => setPlanState('none'));
  }, []);

  useEffect(() => {
    if (!isLoaded || !user) return;
    fetchProfile();
  }, [isLoaded, user, fetchProfile]);

  useEffect(() => {
    const handler = () => fetchProfile();
    window.addEventListener('company-updated', handler);
    return () => window.removeEventListener('company-updated', handler);
  }, [fetchProfile]);

  const hasPlan = planState === 'active';
  const isExpired = planState === 'expired';
  const noPlan = planState === 'none';

  const roleLabel = useMemo(() => {
    if (userRole === 'atención al cliente') {
      return `Soporte - ${company?.commercialName || 'Empresa'}`;
    }
    if (noPlan) return 'Sin plan';
    if (isExpired) return 'Plan vencido';
    if (company?.subscriptionStatus === 'trial') return 'Prueba gratuita';
    return 'Administrador';
  }, [noPlan, isExpired, company, userRole]);

  const roleBadgeColor = useMemo(() => {
    if (userRole === 'atención al cliente') return 'text-indigo-600 font-bold';
    if (noPlan) return 'text-slate-400';
    if (isExpired) return 'text-rose-400';
    if (company?.subscriptionStatus === 'trial') return 'text-amber-500';
    return 'text-emerald-500';
  }, [noPlan, isExpired, company, userRole]);

  if (!isLoaded) return null;

  return (
    <div className="flex items-center justify-between w-full gap-4 relative">

      {/* Botón menú móvil */}
      <button
        onClick={onMenuClick}
        className="md:hidden p-2 -ml-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
      >
        <Menu size={24} />
      </button>

      {/* ── CENTRO: solo muestra algo útil según el estado ── */}

      {/* Estado: plan activo → mensaje de bienvenida sutil */}
      {hasPlan && (
        <div className="hidden sm:flex flex-1 items-center justify-center">
          <div className="flex items-center gap-2 px-4 py-1.5 bg-emerald-50 border border-emerald-100 rounded-full">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[11px] font-semibold text-emerald-600">
              Plataforma activa
            </span>
            {company?.subscriptionStatus === 'trial' && (
              <span className="ml-1 text-[10px] font-bold text-amber-500 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-full">
                PRUEBA
              </span>
            )}
          </div>
        </div>
      )}

      {/* Estado: sin plan → CTA llamativo */}
      {noPlan && (
        <div className="hidden sm:flex flex-1 items-center justify-center">
          <button
            onClick={() => navigate('/dashboard/billing')}
            className="relative flex items-center gap-2.5 px-5 py-2.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white text-xs font-bold rounded-full shadow-lg shadow-indigo-300 hover:shadow-xl hover:shadow-indigo-400 hover:scale-105 active:scale-95 transition-all duration-200 overflow-hidden group"
          >
            {/* Shimmer */}
            <span className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />
            <Crown size={14} className="shrink-0" />
            <span>
              Tu cuenta está limitada —{' '}
              <span className="underline underline-offset-2 decoration-white/60">
                Activa tu plan ahora
              </span>
            </span>
            <Sparkles size={13} className="shrink-0 opacity-80" />
          </button>
        </div>
      )}

      {/* Estado: plan vencido → CTA urgente en rojo */}
      {isExpired && (
        <div className="hidden sm:flex flex-1 items-center justify-center">
          <button
            onClick={() => navigate('/dashboard/billing')}
            className="relative flex items-center gap-2.5 px-5 py-2.5 bg-gradient-to-r from-rose-500 via-rose-600 to-red-600 text-white text-xs font-bold rounded-full shadow-lg shadow-rose-300 hover:shadow-xl hover:shadow-rose-400 hover:scale-105 active:scale-95 transition-all duration-200 overflow-hidden group"
          >
            {/* Shimmer */}
            <span className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />
            <AlertTriangle size={14} className="shrink-0" />
            <span>
              Tu plan venció —{' '}
              <span className="underline underline-offset-2 decoration-white/60">
                Renuévalo aquí
              </span>
            </span>
            <RefreshCw size={13} className="shrink-0 opacity-80" />
          </button>
        </div>
      )}

      {/* ── DERECHA: perfil ── */}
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
              <div className={cn(
                "absolute bottom-0 right-0 h-2.5 w-2.5 border-2 border-white rounded-full",
                hasPlan ? "bg-emerald-500" : isExpired ? "bg-rose-500" : "bg-slate-400"
              )} />
            </div>
            <div className="hidden md:block text-left">
              <p className={cn(
                "text-sm font-bold leading-none transition-colors",
                isProfileOpen ? "text-blue-600" : "text-slate-700"
              )}>
                {user?.firstName}
              </p>
              <p className={cn("text-[10px] font-medium mt-0.5", roleBadgeColor)}>
                {roleLabel}
              </p>
            </div>
            <ChevronDown
              size={14}
              className={cn(
                "hidden md:block transition-all duration-300",
                isProfileOpen ? "rotate-180 text-blue-600" : "text-slate-400"
              )}
            />
          </button>

          {/* Dropdown */}
          <div
            className={cn(
              "absolute right-0 mt-2 w-60 origin-top-right bg-white rounded-2xl shadow-xl border border-slate-100 ring-1 ring-black/5 transition-all duration-200 z-50 transform",
              isProfileOpen
                ? "opacity-100 scale-100 translate-y-0"
                : "opacity-0 scale-95 -translate-y-2 pointer-events-none"
            )}
          >
            <div className="p-2 space-y-1">
              {(noPlan || isExpired) && userRole !== 'atención al cliente' && (
                <>
                  <button
                    onClick={() => { setIsProfileOpen(false); navigate('/dashboard/billing'); }}
                    className={cn(
                      "flex w-full items-center gap-2 px-3 py-2.5 text-sm font-semibold rounded-xl transition-all",
                      isExpired
                        ? "text-rose-600 bg-rose-50 border border-rose-200 hover:bg-rose-100"
                        : "text-blue-600 bg-blue-50 border border-blue-200 hover:bg-blue-100 hover:text-blue-700"
                    )}
                  >
                    {isExpired ? <RefreshCw size={16} /> : <Crown size={16} />}
                    {noPlan ? 'Activar plan' : 'Renovar plan'}
                  </button>
                  <div className="h-px bg-slate-100 my-1" />
                </>
              )}

              <Link
                to="/dashboard/perfil"
                onClick={() => setIsProfileOpen(false)}
                className="flex w-full items-center gap-2 px-3 py-2 text-sm font-medium text-slate-600 rounded-xl hover:bg-blue-50 hover:text-blue-600 transition-colors"
              >
                <User size={16} />
                Mi Perfil
              </Link>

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