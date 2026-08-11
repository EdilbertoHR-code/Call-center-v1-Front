import { useState, useEffect, useCallback } from 'react';
import { useUser } from '@clerk/clerk-react';
import { Loader2 } from 'lucide-react';
import { api } from '../../config/api';
import { ProspectView } from '../../pages/empresa/sinPlan';
import ConPlan from '../../pages/empresa/conPlan';
import PlanCaducado from '../../pages/empresa/plancaducado';

type DashboardState = 'loading' | 'no-plan' | 'active' | 'expired';

export const DashboardIndex = () => {
  const { user, isLoaded } = useUser();
  const [state, setState] = useState<DashboardState>('loading');

const fetchProfile = useCallback(() => {
    const activeCompanyId = localStorage.getItem('activeCompanyId');

    api.get('/users/profile/validar', {
        params: activeCompanyId ? { companyId: activeCompanyId } : {}
        // ↑ si no hay valor, no mandamos nada y el backend usa el companyId del usuario
    }).then(res => {
        const company = res.data?.company;
        const userCompanyId = res.data?.user?.companyId;

       
        if (activeCompanyId && userCompanyId && activeCompanyId === userCompanyId) {
            localStorage.removeItem('activeCompanyId');
        }

       

        if (!company || company.planId === null || company.planId === undefined) {
            setState('no-plan');
        } else if (company.subscriptionStatus === 'expired' || company.subscriptionStatus === 'cancelled') {
            setState('expired');
        } else {
            setState('active');
        }
    }).catch(() => setState('no-plan'));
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

  if (state === 'loading') {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Loader2 className="animate-spin text-blue-600 mx-auto mb-4" size={40} />
          <p className="font-black text-slate-900 uppercase tracking-widest text-xs">Cargando...</p>
        </div>
      </div>
    );
  }

  if (state === 'expired') return <PlanCaducado />;
  if (state === 'active') return <ConPlan />;
  return <ProspectView />;
};

export default DashboardIndex;