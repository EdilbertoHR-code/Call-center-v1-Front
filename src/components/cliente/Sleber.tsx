import { useState, useEffect, useCallback } from 'react';
import { NavLink, useNavigate } from 'react-router-dom'; 
import { useClerk, useUser } from '@clerk/clerk-react';
import { 
  LayoutDashboard, 
  Bot, 
  BarChart3,
  Zap,
  Rocket, 
  FileText,  
  CreditCard, 
  FlaskConical,
  Lock,
  Crown,
  AlertTriangle,
  Calendar,
  LogOut,
  Clock
} from 'lucide-react';
import { cn } from '../../lib/utils'; 
import { api } from '../../config/api';

type PlanState = 'loading' | 'none' | 'active' | 'expired';

const menuGroups = [
  {
    label: "Plataforma",
    items: [
      { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, alwaysVisible: true },
      { name: 'Mis Agentes', href: '/dashboard/agentes', icon: Bot, alwaysVisible: false },
      { name: 'Agenda', href: '/dashboard/agenda', icon: Calendar, alwaysVisible: false },
    ]
  },
  {
    label: "Inteligencia & Datos",
    items: [
      { name: 'Análisis', href: '/dashboard/analisis', icon: BarChart3, alwaysVisible: false },
      { name: 'Reportes', href: '/dashboard/reports', icon: FileText, alwaysVisible: false },
    ]
  },
  {
    label: "Administración", 
    items: [
      { name: 'Prueba', href: '/dashboard/prueba', icon: FlaskConical, alwaysVisible: false },
      { name: 'Facturación', href: '/dashboard/billing', icon: CreditCard, alwaysVisible: true },
    ]
  }
];

export const Sidebar = () => {
  const navigate = useNavigate();
  const { signOut } = useClerk();
  const { user, isLoaded } = useUser();
  
  const [planState, setPlanState] = useState<PlanState>('loading');
  const [creditsBalance, setCreditsBalance] = useState(0);
  const [creditsLimit, setCreditsLimit] = useState(0);
  const [planName, setPlanName] = useState<string>('');

  const fetchProfile = useCallback(() => {
    const activeCompanyId = localStorage.getItem('activeCompanyId');
    api.get('/users/profile', {
      params: { companyId: activeCompanyId }
    }).then(res => {
      
      if (res.data?.isNewUser || !res.data?.company) {
        setPlanState('none');
        return;
      }

      const c = res.data.company;
     
      
      if (!c.planId) {
        setPlanState('none');
        return;
      }

      if (c.subscriptionStatus === 'expired' || c.subscriptionStatus === 'canceled') {
        setPlanState('expired');
        setPlanName(c.planName || 'Plan Vencido');
        setCreditsBalance(c.creditsBalance || 0);
        setCreditsLimit(c.creditsLimit || 0);
        return;
      }

      setPlanState('active');
      setPlanName(c.planName || 'Plan Activo');
      setCreditsBalance(c.creditsBalance || 0);
      setCreditsLimit(c.creditsLimit || 0);
      
    }).catch(() => setPlanState('none'));
  }, []);

  useEffect(() => {
    if (!isLoaded || !user) return;
    fetchProfile();
  }, [isLoaded, user, fetchProfile]);


  useEffect(() => {
    const handler = () => fetchProfile();
    window.addEventListener('company-updated', handler);
    const interval = setInterval(() => {
        if (planState === 'active') {
             fetchProfile();
        }
    }, 30000); 

    return () => {
        window.removeEventListener('company-updated', handler);
        clearInterval(interval);
    };
  }, [fetchProfile, planState]);

  
  const hasPlan = planState === 'active';
  const isExpired = planState === 'expired';
  const noPlan = planState === 'none';

  
  const handleLogout = async () => {
    try {
      localStorage.removeItem('activeCompanyId');
      
      await signOut();
      
      navigate('/', { replace: true });
    } catch (error) {
      console.error("Error al cerrar sesión:", error);
    }
  };

  
  const rawPercent = creditsLimit > 0 ? (creditsBalance / creditsLimit) * 100 : 0;
  const usagePercent = Math.max(0, Math.min(rawPercent, 100)); 
  const isNearLimit = usagePercent >= 85;

  return (
    <aside className="w-64 h-full flex flex-col bg-white border-r border-brand-blue/10 shadow-sm z-50 overflow-y-auto
      [&::-webkit-scrollbar]:w-1.5
      [&::-webkit-scrollbar-track]:bg-transparent
      [&::-webkit-scrollbar-thumb]:bg-brand-blue/10
      hover:[&::-webkit-scrollbar-thumb]:bg-brand-blue/20
      transition-all"
    >
      <div className="h-20 flex-shrink-0 flex items-center px-6 border-b border-brand-blue/5">
        <div className="flex items-center gap-3 group cursor-pointer" onClick={() => navigate('/dashboard')}>
          <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-brand-blue text-white shadow-lg shadow-brand-blue/20 group-hover:scale-105 transition-transform duration-300">
            <Bot size={20} strokeWidth={2.5} />
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-black tracking-tight text-slate-900 leading-none">
              CALL CENTER IA  
            </span>
            <span className="text-[10px] font-bold text-brand-blue tracking-widest uppercase mt-0.5">
              Enterprise
            </span>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-4 py-6 space-y-8">
        {menuGroups.map((group, groupIndex) => {
        
          const visibleItems = noPlan
            ? group.items.filter(i => i.alwaysVisible)
            : group.items;

          if (visibleItems.length === 0) return null;

          return (
            <div key={groupIndex}>
              <p className="px-4 text-[10px] font-black uppercase tracking-[0.2em] mb-3 text-slate-400">
                {group.label}
              </p>

              <div className="space-y-1.5">
                {visibleItems.map((item) => {
              
                  const isLocked = isExpired && !item.alwaysVisible;

                  if (isLocked) {
                    return (
                      <div
                        key={`locked-${item.href}`}
                        className="group relative flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-bold text-slate-400 cursor-not-allowed select-none bg-slate-50/50 border border-transparent"
                      >
                        <div className="flex items-center gap-3">
                          <item.icon size={18} className="text-slate-300" />
                          <span className="text-slate-400">{item.name}</span>
                        </div>
                        <Lock size={13} className="text-slate-300" />
                      </div>
                    );
                  }

                  return (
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
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="p-4 flex-shrink-0 border-t border-brand-blue/5 bg-slate-50/30">
        
        {planState === 'loading' && (
          <div className="flex justify-center p-4">
             <div className="w-5 h-5 rounded-full border-2 border-slate-200 border-t-blue-500 animate-spin"/>
          </div>
        )}

      
        {hasPlan && (
          <div className="relative overflow-hidden rounded-2xl bg-white border border-brand-blue/10 p-4 mb-3 shadow-sm group hover:border-brand-blue/20 transition-all">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-1.5 text-slate-900">
                <Crown size={14} className="text-amber-500" />
                <span className="text-[11px] font-black uppercase tracking-wide">{planName}</span>
              </div>
              <span className="text-[8px] font-black bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-md flex items-center gap-1">
                <span className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse"/> LIVE
              </span>
            </div>
            
            <div className="w-full bg-slate-100 rounded-full h-1.5 mb-2 overflow-hidden">
              <div
                className={cn("h-full rounded-full transition-all duration-1000 ease-out", isNearLimit ? "bg-rose-500" : "bg-brand-blue shadow-[0_0_8px_rgba(37,99,235,0.3)]")}
                style={{ width: `${usagePercent}%` }}
              />
            </div>
            
            <div className="flex justify-between items-center mt-2">
              <div className="flex items-center gap-1 text-[10px] font-bold text-slate-500">
                <Clock size={11} className="text-slate-400"/> Consumo
              </div>
              <span className={cn("text-[10px] font-black", isNearLimit ? "text-rose-600" : "text-slate-700")}>
                {creditsBalance} / {creditsLimit} <span className="font-medium text-slate-400">min</span>
              </span>
            </div>
          </div>
        )}
        
        {isExpired && (
          <div className="relative overflow-hidden rounded-2xl bg-rose-50 border border-rose-200 p-4 mb-3 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle size={14} className="text-rose-500" />
              <span className="text-[11px] font-black uppercase tracking-wide text-rose-700">Plan Inactivo</span>
            </div>
            <p className="text-[10px] font-bold text-rose-600/80 leading-relaxed mb-3">
              Has alcanzado tu límite o el mes ha expirado. Renueva para reactivar.
            </p>
            <button
              onClick={() => navigate('/dashboard/billing')}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 text-[10px] font-black uppercase tracking-wide bg-rose-600 text-white rounded-xl hover:bg-rose-700 transition-colors shadow-md shadow-rose-200"
            >
              <Crown size={12} /> Renovar plan
            </button>
          </div>
        )}

      
      {noPlan && (
  <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 via-blue-600 to-blue-800 p-5 mb-4 shadow-lg shadow-blue-500/30 group">
    
    {/* Ícono de fondo (Rayo de energía) */}
    <div className="absolute -top-6 -right-4 text-white/5 rotate-12 group-hover:scale-110 transition-transform duration-500 pointer-events-none">
      <Zap size={95} strokeWidth={1.5} />
    </div>

    <div className="relative z-10">
      {/* Título de pura acción */}
      <div className="flex items-center gap-2 mb-1.5">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20 backdrop-blur-md shadow-inner">
          <Rocket size={13} className="text-white" />
        </span>
        <span className="text-sm font-black tracking-wide text-white">
          Empieza a operar
        </span>
      </div>

      {/* Subtítulo: 3 pasos, 0 mentiras */}
      <p className="text-xs font-medium text-blue-100 mb-4 max-w-[90%] leading-snug">
        Elige un plan. Asigna tus números. Pon a la IA a vender por ti.
      </p>

      {/* Botón directo */}
      <button
        onClick={() => navigate('/dashboard/billing')}
        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-[11px] font-black uppercase tracking-wider text-blue-700 bg-white rounded-xl hover:bg-blue-50 hover:scale-[1.02] transition-all duration-200 shadow-md active:scale-95"
      >
        Ver planes
      </button>
    </div>
  </div>
)}
        <button 
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-4 py-3 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all duration-200 text-xs font-bold uppercase tracking-wider group mt-2"
        >
          <LogOut size={16} className="group-hover:translate-x-1 transition-transform duration-300" />
          <span>Cerrar Sesión</span>
        </button>
      </div>
    </aside>
  );
};