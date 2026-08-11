import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Search, Edit2, Building2, X, Users, Ban,
  PieChart, Trash2, Check, DollarSign, Clock,
  AlertCircle, Loader2, RefreshCw, ChevronLeft, ChevronRight,
  ChevronsLeft, ChevronsRight, Bot, Cpu, AlertTriangle,
  Activity
} from 'lucide-react';
import { cn } from '../../../lib/utils';
import { api } from '../../../config/api';
import { toast } from 'sonner';

type CompanyStatus = 'activo' | 'suspendido' | 'cancelado';

interface Company {
  id: string;
  name: string;
  slug: string;
  legalName: string;
  planId: string | null;
  planName: string;
  status: CompanyStatus;
  agentsCount: number;
  agentsLimit: number;
  staffAssigned: string;
  revenue: number;
  minutesIncluded: number;
  minutesUsed: number;
  currentPeriodEnd: string | null;
  autoRenewActive: boolean;
}

interface AgentConsumption {
  id: string;
  name: string;
  status: string;
  minutesUsed: number;
  minutesIncluded: number;
  excess: number;
  callsCompleted: number;
  callsFailed: number;
  totalCalls: number;
}

interface CompanyConsumption {
  companyId: string;
  companyName: string;
  planName: string;
  totalMinutesIncluded: number;
  totalMinutesUsed: number;
  totalMinutesRemaining: number;
  totalExcess: number;
  agents: AgentConsumption[];
}

interface Plan {
  id: string;
  name: string;
  price: number;
  currency: string;
  maxAgents: number;
  maxMinutes: number;
  maxLlamadas: number;
  pricePerExtraMinute: number;
  minTopupMinutes: number;
  modelType: string;
  features: string[];
  isActive: boolean;
}

interface StaffMember {
  id: string;
  name: string;
}

const MODEL_OPTIONS = [
  { value: 'gpt-4o-mini',             label: 'GPT-4o Mini',            provider: 'OpenAI' },
  { value: 'gpt-4o',                  label: 'GPT-4o',                 provider: 'OpenAI' },
  { value: 'claude-3-5-sonnet-20241022', label: 'Claude 3.5 Sonnet',   provider: 'Anthropic' },
  { value: 'gemini-1.5-flash',        label: 'Gemini 1.5 Flash',       provider: 'Google' },
  { value: 'gemini-1.5-pro',          label: 'Gemini 1.5 Pro',         provider: 'Google' },
  { value: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B',          provider: 'Groq' },
  { value: 'llama3-8b-8192',          label: 'Llama 3 8B',             provider: 'Groq' },
];

const slugColor = (slug: string) => {
  const palette = [
    'bg-blue-100 text-blue-700', 'bg-purple-100 text-purple-700',
    'bg-cyan-100 text-cyan-700', 'bg-emerald-100 text-emerald-700',
    'bg-amber-100 text-amber-700', 'bg-rose-100 text-rose-700',
    'bg-indigo-100 text-indigo-700',
  ];
  let hash = 0;
  for (let i = 0; i < slug.length; i++) hash = slug.charCodeAt(i) + ((hash << 5) - hash);
  return palette[Math.abs(hash) % palette.length];
};

const planBadgeStyle = (planName: string) => {
  const lower = planName.toLowerCase();
  if (lower.includes('enterprise')) return 'bg-purple-50 text-purple-700 border-purple-200';
  if (lower.includes('pro') || lower.includes('negocio')) return 'bg-slate-100 text-slate-700 border-slate-200';
  if (lower.includes('personalizado')) return 'bg-amber-50 text-amber-700 border-amber-200';
  return 'bg-white text-slate-500 border-slate-200';
};

const normalizeStatus = (raw: string): CompanyStatus => {
  if (raw === 'active' || raw === 'trial') return 'activo';
  if (raw === 'suspended') return 'suspendido';
  if (raw === 'canceled' || raw === 'expired') return 'cancelado';
  return raw as CompanyStatus;
};

const Spinner = ({ size = 16, className = '' }: { size?: number; className?: string }) => (
  <Loader2 size={size} className={cn('animate-spin text-blue-600', className)} />
);

const emptyPlanForm = (): Omit<Plan, 'id'> => ({
  name: '', price: 99, currency: 'USD',
  maxAgents: 3, maxMinutes: 1000, maxLlamadas: 1,
  pricePerExtraMinute: 0, minTopupMinutes: 500,
  modelType: 'gpt-4o-mini', features: [], isActive: true,
});

export const AdminEmpresas: React.FC = () => {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [loadingCompanies, setLoadingCompanies] = useState(true);
  const [loadingPlans, setLoadingPlans] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'directorio' | 'planes' | 'consumo'>('directorio');

  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [savingCompany, setSavingCompany] = useState(false);
  const [formData, setFormData] = useState({
    name: '', planId: '', status: 'activo' as CompanyStatus,
    staffId: '', agentsLimit: 1, minutesIncluded: 300, basePrice: 39,
  });
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerConsumption, setDrawerConsumption] = useState<CompanyConsumption | null>(null);
  const [loadingDrawer, setLoadingDrawer] = useState(false);
  const [drawerMinutes, setDrawerMinutes] = useState(0);
  const [drawerPrice, setDrawerPrice] = useState(0);


  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
  const [savingPlan, setSavingPlan] = useState(false);
  const [planForm, setPlanForm] = useState<Omit<Plan, 'id'>>(emptyPlanForm());
  const [featureInput, setFeatureInput] = useState('');

  const [deletingPlanId, setDeletingPlanId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<{ planId: string; msg: string; companies: string } | null>(null);

  const [togglingId, setTogglingId] = useState<string | null>(null);

  const [allConsumption, setAllConsumption] = useState<CompanyConsumption[]>([]);
  const [loadingConsumption, setLoadingConsumption] = useState(false);
  const consumptionLoadedRef = useRef(false);

  const fetchCompanies = useCallback(async () => {
    setLoadingCompanies(true);
    try {
      const res = await api.get('/empresaAdmin/companies');
    
      if (res.data?.success) {
        setCompanies(res.data.data.map((c: any) => ({ ...c, status: normalizeStatus(c.status) })));
      } else {
        setError(res.data?.error || 'Error al cargar empresas.');
      }
    } catch {
      setError('No se pudo conectar con el servidor.');
    } finally {
      setLoadingCompanies(false);
    }
  }, []);

  const fetchPlans = useCallback(async () => {
    setLoadingPlans(true);
    try {
      const res = await api.get('/empresaAdmin/planes');
     
      if (res.data?.success) setPlans(res.data.data);
    } catch {
      /* silent */
    } finally {
      setLoadingPlans(false);
    }
  }, []);

  const fetchStaff = useCallback(async () => {
    try {
      const res = await api.get('/userAdmin/staff');
     
      if (res.data?.success) {
        setStaffList([
          { id: '', name: 'Sin asignar' },
          ...res.data.data.map((s: any) => ({ id: s.id, name: s.name })),
        ]);
      }
    } catch {
      setStaffList([{ id: '', name: 'Sin asignar' }]);
    }
  }, []);

  useEffect(() => {
    fetchCompanies();
    fetchPlans();
    fetchStaff();
  }, [fetchCompanies, fetchPlans, fetchStaff]);

  useEffect(() => { setCurrentPage(1); }, [searchTerm]);

  // ── Consumo: carga cuando entra a la pestaña ──
  const fetchAllConsumption = useCallback(async (forceReload = false) => {
    if (!forceReload && consumptionLoadedRef.current) return;
    if (companies.length === 0) return;

    setLoadingConsumption(true);
    try {
      const active = companies.filter(c => c.status === 'activo');
      const results = await Promise.all(
        active.map(c =>
          api.get(`/empresaAdmin/companies/${c.id}/consumption`)
            .then(r => r.data?.data ?? null)
            .catch(() => null)
        )
      );
      setAllConsumption(results.filter(Boolean));
  
      consumptionLoadedRef.current = true;
    } catch {
    
    } finally {
      setLoadingConsumption(false);
    }
  }, [companies]);

  useEffect(() => {
    if (activeTab === 'consumo' && companies.length > 0) {
      fetchAllConsumption();
    }
  }, [activeTab, companies, fetchAllConsumption]);

  const handleReloadConsumption = () => {
    consumptionLoadedRef.current = false;
    setAllConsumption([]);
    fetchAllConsumption(true);
  };

  // ── Paginación ───────────────────────────
  const filteredCompanies = useMemo(() =>
    companies.filter(c =>
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.staffAssigned.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.planName.toLowerCase().includes(searchTerm.toLowerCase())
    ), [companies, searchTerm]);

  const totalPages = Math.ceil(filteredCompanies.length / rowsPerPage);
  const paginatedCompanies = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return filteredCompanies.slice(start, start + rowsPerPage);
  }, [filteredCompanies, currentPage, rowsPerPage]);

  const goToPage = (p: number) => setCurrentPage(Math.max(1, Math.min(p, totalPages)));

  // ── Stats planes ─────────────────────────
  const planStats = useMemo(() =>
    plans.map(plan => ({
      name: plan.name,
      count: companies.filter(c => c.planId === plan.id).length,
      revenue: companies.filter(c => c.planId === plan.id).reduce((a, c) => a + c.revenue, 0),
      color: planBadgeStyle(plan.name),
    })), [plans, companies]);

  // ── Empresa ──────────────────────────────
  const handleEditCompany = (company: Company, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setEditingCompany(company);

    // ✨ EL TRUCO ESTÁ AQUÍ: Buscamos el ID real basado en el nombre que aparece en la tabla
    const staffEncontrado = staffList.find(s => s.name === company.staffAssigned);
    const staffIdReal = staffEncontrado ? staffEncontrado.id : '';

    setFormData({
      name: company.name, 
      planId: company.planId || '',
      status: company.status, 
      staffId: staffIdReal, // Asignamos el ID encontrado al select
      agentsLimit: company.agentsLimit,
      minutesIncluded: company.minutesIncluded,
      basePrice: company.revenue,
    });
    setIsModalOpen(true);
  };

  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCompany) return;
    setSavingCompany(true);
    
    try {
      const res = await api.put(`/empresaAdmin/companies/${editingCompany.id}`, {
        name: formData.name, 
        status: formData.status,
        agentsLimit: formData.agentsLimit,
        minutesIncluded: formData.minutesIncluded, 
        basePrice: formData.basePrice,
        staffId: formData.staffId || undefined,
      });
      
      if (res.data?.success) {
        setIsModalOpen(false); // Cierra el modal
        await fetchCompanies(); // Recarga la tabla
        if (activeTab === 'consumo') handleReloadConsumption();
        
        // ✅ TOAST DE ÉXITO AQUÍ
        toast.success('Empresa editada correctamente.');
      } else {
        toast.error(res.data?.error || 'Error al guardar los cambios.');
      }
    } catch {
      toast.error('Error de conexión al guardar.');
    } finally {
      setSavingCompany(false);
    }
  };

  const handleToggleStatus = async (company: Company, e: React.MouseEvent) => {
    e.stopPropagation();
    const newStatus: CompanyStatus = company.status === 'activo' ? 'suspendido' : 'activo';
    setTogglingId(company.id);
    
    // Actualización optimista en la UI
    setCompanies(prev => prev.map(c => c.id === company.id ? { ...c, status: newStatus } : c));
    
    try {
      const res = await api.patch(`/empresaAdmin/companies/${company.id}/status`, { status: newStatus });
      if (res.data?.success) {
        // ✅ TOAST DE ÉXITO AQUÍ
        toast.success(`La empresa ha sido ${newStatus === 'activo' ? 'activada' : 'suspendida'}.`);
      } else {
        // Revertir estado en la UI si el servidor falla
        setCompanies(prev => prev.map(c => c.id === company.id ? { ...c, status: company.status } : c));
        toast.error(res.data?.error || 'Error al cambiar estado.');
      }
    } catch {
      // Revertir estado en la UI si hay error de red
      setCompanies(prev => prev.map(c => c.id === company.id ? { ...c, status: company.status } : c));
      toast.error('Error de conexión al cambiar el estado.');
    } finally {
      setTogglingId(null);
    }
  };

  // ── Drawer ───────────────────────────────
  const openDrawer = async (company: Company) => {
    setSelectedCompany(company);
    setDrawerMinutes(company.minutesIncluded);
    setDrawerPrice(company.revenue);
    setDrawerConsumption(null);
    setIsDrawerOpen(true);
    setLoadingDrawer(true);
    try {
      const res = await api.get(`/empresaAdmin/companies/${company.id}/consumption`);
   
      if (res.data?.success) setDrawerConsumption(res.data.data);
     
    } finally {
      setLoadingDrawer(false);
    }
  };



  const openCreatePlan = () => {
    setEditingPlan(null);
    setPlanForm(emptyPlanForm());
    setFeatureInput('');
    setDeleteError(null);
    setIsPlanModalOpen(true);
  };

  const openEditPlan = (plan: Plan) => {
    setEditingPlan(plan);
    setPlanForm({
      name: plan.name, price: plan.price, currency: plan.currency,
      maxAgents: plan.maxAgents, maxMinutes: plan.maxMinutes,
      maxLlamadas: plan.maxLlamadas, pricePerExtraMinute: plan.pricePerExtraMinute,
      minTopupMinutes: plan.minTopupMinutes, modelType: plan.modelType || 'gpt-4o-mini',
      features: plan.features, isActive: plan.isActive,
    });
    setFeatureInput(plan.features.join('\n'));
    setDeleteError(null);
    setIsPlanModalOpen(true);
  };

  const handleSavePlan = async () => {
    if (!planForm.name.trim()) { alert('El nombre del plan es requerido.'); return; }
    setSavingPlan(true);
    try {
      const features = featureInput.split('\n').map(f => f.trim()).filter(Boolean);
      const body = { ...planForm, features };
      const res = editingPlan
        ? await api.put(`/empresaAdmin/plans/${editingPlan.id}`, body)
        : await api.post('/empresaAdmin/plans', body);
      if (res.data?.success) {
        setIsPlanModalOpen(false);
        await fetchPlans();
      } else {
        alert(res.data?.error || 'Error al guardar el plan.');
      }
    } finally {
      setSavingPlan(false);
    }
  };

  const handleDeletePlan = async (plan: Plan) => {
    setDeleteError(null);
    setDeletingPlanId(plan.id);
    try {
      const res = await api.delete(`/empresaAdmin/plans/${plan.id}`);
      if (res.data?.success) {
        await fetchPlans();
      } else if (res.data?.code === 'PLAN_IN_USE') {
        setDeleteError({ planId: plan.id, msg: res.data.error, companies: res.data.companies });
      } else {
        alert(res.data?.error || 'Error al eliminar.');
      }
    } catch {
      alert('Error de conexión al eliminar.');
    } finally {
      setDeletingPlanId(null);
    }
  };

  const handleAddFeature = () => {
    const lines = featureInput.split('\n').map(f => f.trim()).filter(Boolean);
    setPlanForm(prev => ({ ...prev, features: lines }));
  };

  // ─────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────
  return (
    <div className="space-y-6 animate-in fade-in duration-500 font-sans text-slate-800">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Clientes & Planes</h2>
          <p className="text-slate-500 text-sm mt-1">Administra empresas suscritas y sus configuraciones.</p>
        </div>
        <button
          onClick={fetchCompanies}
          className="flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-xl text-sm font-bold text-slate-500 hover:bg-slate-50 transition-all"
        >
          <RefreshCw size={14} />
          Actualizar
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl px-4 py-3 text-sm">
          <AlertCircle size={16} className="flex-shrink-0" />
          <span>{error}</span>
          <button onClick={() => setError(null)} className="ml-auto"><X size={14} /></button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 bg-white p-1 rounded-xl border border-slate-200 w-fit">
        {(['directorio', 'planes', 'consumo'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              'px-4 py-2 rounded-lg text-xs font-bold transition-all capitalize',
              activeTab === tab ? 'bg-blue-50 text-blue-600' : 'text-slate-500 hover:text-slate-700'
            )}
          >
            {tab === 'directorio' ? 'Directorio' : tab === 'planes' ? 'Planes' : 'Consumo'}
          </button>
        ))}
      </div>

      {/* ── DIRECTORIO ── */}
      {activeTab === 'directorio' && (
        <div className="space-y-5 animate-in slide-in-from-bottom-2 fade-in duration-300">
          
          {/* Barra de Búsqueda y Filtros */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-3 flex flex-wrap items-center justify-between gap-3 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.05)]">
            <div className="relative w-full md:w-80 group">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
              <input
                type="text"
                placeholder="Buscar empresa, plan o staff..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50/50 hover:bg-slate-50 border border-slate-200/60 rounded-xl text-[13px] font-medium text-slate-700 focus:outline-none focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all placeholder:text-slate-400"
              />
            </div>
          </div>

          {/* Tabla */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.04)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left min-w-[850px] border-collapse">
                <thead className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-4 pl-8 rounded-tl-2xl">Empresa</th>
                    <th className="px-6 py-4">Plan</th>
                    <th className="px-6 py-4">Estado</th>
                    <th className="px-6 py-4">Agentes</th>
                    <th className="px-6 py-4">Staff</th>
                    <th className="px-6 py-4">Ingresos</th>
                    <th className="px-6 py-4 text-right pr-8 rounded-tr-2xl">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100/80 text-[13px]">
                  {loadingCompanies ? (
                    <tr>
                      <td colSpan={7} className="py-24 text-center">
                        <Spinner size={28} className="mx-auto text-blue-500" />
                        <p className="text-slate-400 text-sm mt-4 font-medium animate-pulse">Cargando directorio...</p>
                      </td>
                    </tr>
                  ) : paginatedCompanies.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-24 text-center text-slate-400">
                        <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-100">
                          <Building2 size={32} className="text-slate-300" />
                        </div>
                        <p className="font-medium text-slate-500">No se encontraron empresas.</p>
                        <p className="text-xs mt-1">Intenta con otros términos de búsqueda.</p>
                      </td>
                    </tr>
                  ) : paginatedCompanies.map(company => (
                    <tr
                      key={company.id}
                      className="hover:bg-slate-50/60 transition-colors group cursor-pointer"
                      onClick={() => openDrawer(company)}
                    >
                      <td className="px-6 py-4 pl-8">
                        <div className="flex items-center gap-4">
                          <div className={cn(
                            'w-11 h-11 rounded-2xl flex items-center justify-center text-sm font-black tracking-tighter shadow-sm ring-1 ring-black/5', 
                            slugColor(company.slug)
                          )}>
                            {company.slug}
                          </div>
                          <div>
                            <p className="font-extrabold text-slate-900 group-hover:text-blue-600 transition-colors">{company.name}</p>
                            {company.legalName && company.legalName !== company.name && (
                              <p className="text-[11px] font-medium text-slate-400 mt-0.5">{company.legalName}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={cn('px-3 py-1.5 rounded-lg text-[11px] font-bold border shadow-sm', planBadgeStyle(company.planName))}>
                          {company.planName}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {/* Nuevo estilo de Badge de Estado con "puntito" */}
                        <div className={cn(
                          'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ring-1 ring-inset',
                          company.status === 'activo' 
                            ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' 
                            : 'bg-rose-50 text-rose-700 ring-rose-600/20'
                        )}>
                          <span className={cn("w-1.5 h-1.5 rounded-full", company.status === 'activo' ? 'bg-emerald-500' : 'bg-rose-500')}></span>
                          {company.status}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5 font-mono text-sm font-bold">
                          <span className={company.agentsCount >= company.agentsLimit ? 'text-amber-600' : 'text-slate-700'}>
                            {company.agentsCount}
                          </span>
                          <span className="text-slate-300">/</span>
                          <span className="text-slate-400">{company.agentsLimit}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 border border-slate-200">
                            <Users size={12} />
                          </div>
                          <span className={cn('text-[13px] font-medium', company.staffAssigned === 'Sin asignar' ? 'text-slate-400 italic' : 'text-slate-700')}>
                            {company.staffAssigned}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-extrabold text-slate-900 bg-slate-100/50 px-2 py-1 rounded-md">
                          ${company.revenue}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right pr-8" onClick={e => e.stopPropagation()}>
                        <div className="flex justify-end gap-1.5 opacity-60 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={e => handleEditCompany(company, e)}
                            className="p-2 hover:bg-blue-50 border border-transparent hover:border-blue-100 rounded-xl text-slate-400 hover:text-blue-600 transition-all"
                            title="Editar empresa"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            onClick={e => handleToggleStatus(company, e)}
                            disabled={togglingId === company.id}
                            className={cn(
                              "p-2 border border-transparent rounded-xl transition-all disabled:opacity-50",
                              company.status === 'activo' 
                                ? "hover:bg-rose-50 hover:border-rose-100 text-slate-400 hover:text-rose-600"
                                : "hover:bg-emerald-50 hover:border-emerald-100 text-slate-400 hover:text-emerald-600"
                            )}
                            title={company.status === 'activo' ? 'Suspender empresa' : 'Activar empresa'}
                          >
                            {togglingId === company.id ? <Spinner size={16} /> : (company.status === 'activo' ? <Ban size={16} /> : <Check size={16} />)}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Paginación */}
            {filteredCompanies.length > 0 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-6 py-4 border-t border-slate-100 bg-white">
                <div className="flex items-center gap-3 text-[13px] text-slate-500">
                  <span className="font-medium">Mostrar</span>
                  <select
                    value={rowsPerPage}
                    onChange={e => { setRowsPerPage(Number(e.target.value)); setCurrentPage(1); }}
                    className="border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer transition-colors"
                  >
                    {[10, 20, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}
                  </select>
                  <span className="hidden sm:inline font-medium">
                    (Mostrando {(currentPage - 1) * rowsPerPage + 1} – {Math.min(currentPage * rowsPerPage, filteredCompanies.length)} de <span className="font-bold text-slate-800">{filteredCompanies.length}</span>)
                  </span>
                </div>
                
                <div className="flex items-center gap-1 bg-slate-50/50 p-1 rounded-xl border border-slate-200/60">
                  <button onClick={() => setCurrentPage(1)} disabled={currentPage === 1} className="p-1.5 rounded-lg text-slate-400 hover:bg-white hover:text-slate-800 hover:shadow-sm disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:shadow-none transition-all">
                    <ChevronsLeft size={16} />
                  </button>
                  <button onClick={() => goToPage(currentPage - 1)} disabled={currentPage === 1} className="p-1.5 rounded-lg text-slate-400 hover:bg-white hover:text-slate-800 hover:shadow-sm disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:shadow-none transition-all">
                    <ChevronLeft size={16} />
                  </button>
                  
                  <div className="px-3 py-1 text-[13px] font-bold text-slate-700 min-w-[5rem] text-center">
                    {currentPage} / {totalPages || 1}
                  </div>
                  
                  <button onClick={() => goToPage(currentPage + 1)} disabled={currentPage === totalPages} className="p-1.5 rounded-lg text-slate-400 hover:bg-white hover:text-slate-800 hover:shadow-sm disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:shadow-none transition-all">
                    <ChevronRight size={16} />
                  </button>
                  <button onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages} className="p-1.5 rounded-lg text-slate-400 hover:bg-white hover:text-slate-800 hover:shadow-sm disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:shadow-none transition-all">
                    <ChevronsRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      {/* ── PLANES ── */}
      {activeTab === 'planes' && (
        <div className="space-y-6">
          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {loadingPlans
              ? Array.from({ length: 3 }).map((_, i) => <div key={i} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm animate-pulse h-28" />)
              : planStats.filter(s => s.count > 0).map(stat => (
                <div key={stat.name} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                  <div className="flex justify-between items-start mb-3">
                    <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center border', stat.color)}>
                      <PieChart size={18} />
                    </div>
                    <span className="text-xs font-bold text-slate-400">{stat.count} empresa{stat.count !== 1 ? 's' : ''}</span>
                  </div>
                  <h4 className="font-bold text-slate-800">{stat.name}</h4>
                  <p className="text-2xl font-black text-slate-900 mt-1">${stat.revenue}</p>
                  <p className="text-xs text-slate-400 mt-1">ingresos mensuales</p>
                </div>
              ))}
          </div>

          {/* Lista planes */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-800">Planes disponibles</h3>
              {loadingPlans && <Spinner />}
            </div>
            <div className="space-y-3">
              {plans.map(plan => {
                const isDeleting = deletingPlanId === plan.id;
                const thisDeleteError = deleteError?.planId === plan.id ? deleteError : null;
                const modelLabel = MODEL_OPTIONS.find(m => m.value === plan.modelType)?.label || plan.modelType;
                const companiesCount = companies.filter(c => c.planId === plan.id).length;

                return (
                  <div key={plan.id} className="border border-slate-100 rounded-xl hover:bg-slate-50/50 transition-colors">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between p-4 gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-bold text-slate-800">{plan.name}</p>
                          {!plan.isActive && (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-400 border border-slate-200">inactivo</span>
                          )}
                          {companiesCount > 0 && (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-blue-600 border border-blue-100">
                              {companiesCount} empresa{companiesCount !== 1 ? 's' : ''}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-3 mt-2 text-xs text-slate-500">
                          <span className="flex items-center gap-1"><Clock size={11} />{plan.maxMinutes.toLocaleString()} min</span>
                          <span className="flex items-center gap-1"><Users size={11} />{plan.maxAgents} agente{plan.maxAgents !== 1 ? 's' : ''}</span>
                          <span className="flex items-center gap-1"><DollarSign size={11} />${plan.price}/mes</span>
                          <span className="flex items-center gap-1"><Cpu size={11} />{modelLabel}</span>
                        </div>
                        {plan.features.length > 0 && (
                          <ul className="mt-2 space-y-0.5">
                            {plan.features.map((f, i) => (
                              <li key={i} className="text-xs text-slate-600 flex items-start gap-1.5">
                                <Check size={11} className="text-blue-600 mt-0.5 flex-shrink-0" />
                                <span>{f}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                      <div className="flex gap-2 flex-shrink-0">
                        <button
                          onClick={() => openEditPlan(plan)}
                          className="p-2 hover:bg-white border border-transparent hover:border-slate-200 rounded-lg text-slate-400 hover:text-blue-600 transition-all"
                          title="Editar plan"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => handleDeletePlan(plan)}
                          disabled={isDeleting}
                          className="p-2 hover:bg-white border border-transparent hover:border-slate-200 rounded-lg text-slate-400 hover:text-rose-600 transition-all disabled:opacity-50"
                          title="Eliminar plan"
                        >
                          {isDeleting ? <Spinner size={16} /> : <Trash2 size={16} />}
                        </button>
                      </div>
                    </div>

                    {/* Error de eliminación inline */}
                    {thisDeleteError && (
                      <div className="mx-4 mb-4 flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2.5 text-xs text-amber-800">
                        <AlertTriangle size={14} className="flex-shrink-0 mt-0.5 text-amber-500" />
                        <div>
                          <p className="font-bold">No se puede eliminar</p>
                          <p className="mt-0.5">{thisDeleteError.companies}</p>
                        </div>
                        <button onClick={() => setDeleteError(null)} className="ml-auto text-amber-400 hover:text-amber-600"><X size={12} /></button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <button
              onClick={openCreatePlan}
              className="mt-4 w-full py-2 border border-dashed border-slate-300 rounded-xl text-sm font-bold text-slate-500 hover:bg-slate-50 transition-colors"
            >
              + Crear plan personalizado
            </button>
          </div>
        </div>
      )}

      {/* ── CONSUMO ── */}
      {activeTab === 'consumo' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-slate-800">Consumo mensual por empresa</h3>
              <button
                onClick={handleReloadConsumption}
                disabled={loadingConsumption}
                className="flex items-center gap-1.5 text-xs text-blue-600 hover:underline disabled:opacity-50"
              >
                {loadingConsumption ? <Spinner size={12} /> : <RefreshCw size={12} />}
                Recargar
              </button>
            </div>
            {loadingConsumption ? (
              <div className="h-40 flex items-center justify-center gap-2 text-slate-400 text-sm">
                <Spinner size={20} />
                <span>Cargando consumo...</span>
              </div>
            ) : allConsumption.length === 0 ? (
              <div className="h-40 flex flex-col items-center justify-center text-slate-400">
                <Activity size={32} className="mb-2 opacity-30" />
                <p className="text-sm">No hay datos de consumo disponibles.</p>
                <button onClick={handleReloadConsumption} className="mt-2 text-xs text-blue-600 hover:underline">Intentar de nuevo</button>
              </div>
            ) : (
            <div className="h-56 flex items-end gap-4 overflow-x-auto pb-6 pt-10 border-b border-slate-100">
              {allConsumption.map(c => {
                const max = Math.max(...allConsumption.map(x => x.totalMinutesUsed), 100);
                const pct = (c.totalMinutesUsed / max) * 100;
                const overLimit = c.totalMinutesUsed > c.totalMinutesIncluded;
                
                return (
                  <div key={c.companyId} className="flex-1 flex flex-col justify-end items-center gap-2 min-w-[60px] max-w-[100px] h-full group">
                    
                    <div className="relative w-full flex flex-col justify-end h-full">
                      <div
                        className={cn(
                          'rounded-t-md w-full transition-all duration-500 ease-out shadow-sm relative', 
                          overLimit ? 'bg-rose-500' : 'bg-blue-500'
                        )}
                        style={{ height: `${Math.max(pct, 5)}%` }}
                      >
                        <div className="opacity-0 group-hover:opacity-100 absolute -top-10 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-[10px] px-2 py-1 rounded whitespace-nowrap z-10 transition-opacity flex flex-col items-center pointer-events-none">
                          <span className="font-bold">{c.totalMinutesUsed} min</span>
                          <span className="text-slate-400">de {c.totalMinutesIncluded}</span>
                          <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-slate-800 rotate-45"></div>
                        </div>
                      </div>
                    </div>
                    
                    <span className="text-[11px] font-black text-slate-500 text-center truncate w-full" title={c.companyName}>
                      {c.companyName.substring(0, 3).toUpperCase()}
                    </span>
                  </div>
                );
              })}
            </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm overflow-x-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-800">Consumo por agente</h3>
              {!loadingConsumption && allConsumption.length > 0 && (
                <span className="text-xs text-slate-400">{allConsumption.flatMap(c => c.agents).length} agentes activos</span>
              )}
            </div>
            {loadingConsumption ? (
              <div className="py-8 flex justify-center"><Spinner size={24} /></div>
            ) : (
              <table className="w-full text-left min-w-[600px]">
                <thead className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  <tr>
                    <th className="pb-3">Empresa</th>
                    <th className="pb-3">Agente</th>
                    <th className="pb-3">Estado</th>
                    <th className="pb-3">Min. usados</th>
                    <th className="pb-3">Incluidos</th>
                    <th className="pb-3">Excedente</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 text-sm">
                  {allConsumption.flatMap(c =>
                    c.agents.map(agent => (
                      <tr key={`${c.companyId}-${agent.id}`} className="hover:bg-slate-50">
                        <td className="py-2.5 font-medium text-slate-700">{c.companyName}</td>
                        <td className="py-2.5 text-slate-600">{agent.name}</td>
                        <td className="py-2.5">
                          <span className={cn(
                            'px-2 py-0.5 rounded-full text-[10px] font-bold',
                            agent.status === 'activo' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-400'
                          )}>
                            {agent.status}
                          </span>
                        </td>
                        <td className="py-2.5 font-mono text-slate-700">{agent.minutesUsed}</td>
                        <td className="py-2.5 font-mono text-slate-500">{agent.minutesIncluded}</td>
                        <td className="py-2.5 font-mono">
                          {agent.excess > 0
                            ? <span className="text-amber-600 font-bold">+{agent.excess}</span>
                            : <span className="text-slate-300">—</span>
                          }
                        </td>
                      </tr>
                    ))
                  )}
                  {allConsumption.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-400 text-sm">No hay datos disponibles.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* ── MODAL EDITAR EMPRESA ── */}
      {isModalOpen && editingCompany && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/20 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center sticky top-0 bg-white">
              <div>
                <h3 className="text-lg font-black text-slate-900">Editar Empresa</h3>
                <p className="text-xs text-slate-500 mt-0.5">{editingCompany.name}</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-50 rounded-full text-slate-400">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSaveCompany} className="p-6 space-y-5">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Nombre comercial</label>
                <div className="relative">
                  <Building2 size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    required value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Asignar staff</label>
                  <div className="relative">
                    <Users size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <select
                      value={formData.staffId}
                      onChange={e => setFormData({ ...formData, staffId: e.target.value })}
                      className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 appearance-none cursor-pointer"
                    >
                      {staffList.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Límite agentes</label>
                  <input
                    type="number" min="1" value={formData.agentsLimit}
                    onChange={e => setFormData({ ...formData, agentsLimit: parseInt(e.target.value) })}
                    className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>
              </div>
            
              <button
                type="submit" disabled={savingCompany}
                className="w-full bg-blue-600 text-white py-3.5 rounded-xl text-sm font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/20 active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {savingCompany ? <><Spinner size={14} className="text-white" /> Guardando...</> : 'Guardar cambios'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ── DRAWER EMPRESA ── */}
      {isDrawerOpen && selectedCompany && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-slate-900/20 backdrop-blur-sm" onClick={() => setIsDrawerOpen(false)} />
          <div className="relative w-full max-w-full sm:max-w-2xl bg-white shadow-2xl h-full overflow-y-auto animate-in slide-in-from-right duration-300">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center sticky top-0 bg-white z-10">
              <div>
                <h3 className="text-xl font-black text-slate-900">{selectedCompany.name}</h3>
                <p className="text-xs text-slate-400 mt-0.5">{selectedCompany.planName}</p>
              </div>
              <button onClick={() => setIsDrawerOpen(false)} className="p-2 hover:bg-slate-50 rounded-full"><X size={20} /></button>
            </div>
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { label: 'Plan', value: selectedCompany.planName },
                  { label: 'Estado', value: selectedCompany.status, colored: true },
                  { label: 'Staff asignado', value: selectedCompany.staffAssigned },
                  { label: 'Ingresos mensuales', value: `$${selectedCompany.revenue}` },
                ].map(item => (
                  <div key={item.label} className="p-4 bg-slate-50 rounded-xl">
                    <p className="text-xs text-slate-400">{item.label}</p>
                    <p className={cn('font-bold text-lg capitalize', item.colored && (selectedCompany.status === 'activo' ? 'text-blue-600' : 'text-rose-600'))}>
                      {item.value}
                    </p>
                  </div>
                ))}
                {selectedCompany.currentPeriodEnd && (
                  <div className="p-4 bg-slate-50 rounded-xl col-span-2">
                    <p className="text-xs text-slate-400">Próxima renovación</p>
                    <p className="font-bold">{new Date(selectedCompany.currentPeriodEnd).toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
                  </div>
                )}
              </div>

              {/* Configuración editable */}
              <div className="border-t border-slate-100 pt-4">
                <h4 className="font-bold text-slate-800 mb-4">Configuración del plan</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                    <p className="text-xs text-slate-400 mb-2">Minutos incluidos</p>
                    <input
                      type="number" min="0" value={drawerMinutes}
                      onChange={e => setDrawerMinutes(parseInt(e.target.value) || 0)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm font-bold text-slate-800 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    />
                  </div>
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                    <p className="text-xs text-slate-400 mb-2">Precio mensual ($)</p>
                    <input
                      type="number" step="0.01" min="0" value={drawerPrice}
                      onChange={e => setDrawerPrice(parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm font-bold text-slate-800 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    />
                  </div>
                </div>
              
              </div>

              {/* Consumo agentes */}
              <div className="border-t border-slate-100 pt-4">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-bold text-slate-800">Agentes de la empresa</h4>
                  {drawerConsumption && (
                    <span className="text-sm font-medium text-slate-600">
                      {drawerConsumption.totalMinutesUsed} / {drawerConsumption.totalMinutesIncluded} min
                    </span>
                  )}
                </div>
                {loadingDrawer ? (
                  <div className="py-8 flex justify-center"><Spinner size={20} /></div>
                ) : drawerConsumption ? (
                  <>
                    <div className="mb-4">
                      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div
                          className={cn('h-2 rounded-full transition-all', drawerConsumption.totalMinutesUsed > drawerConsumption.totalMinutesIncluded ? 'bg-rose-400' : 'bg-blue-600')}
                          style={{ width: `${Math.min(100, (drawerConsumption.totalMinutesUsed / Math.max(drawerConsumption.totalMinutesIncluded, 1)) * 100)}%` }}
                        />
                      </div>
                      {drawerConsumption.totalExcess > 0 && (
                        <p className="text-xs text-amber-600 font-bold mt-1">Excedente: +{drawerConsumption.totalExcess} min</p>
                      )}
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left min-w-[500px]">
                        <thead className="text-[10px] font-bold text-slate-400 uppercase">
                          <tr>
                            <th className="pb-2">Agente</th>
                            <th className="pb-2">Estado</th>
                            <th className="pb-2">Min. usados</th>
                            <th className="pb-2">Llamadas</th>
                            <th className="pb-2">Excedente</th>
                          </tr>
                        </thead>
                        <tbody>
                          {drawerConsumption.agents.map(agent => (
                            <tr key={agent.id} className="border-b border-slate-50">
                              <td className="py-2.5 font-medium text-slate-700">{agent.name}</td>
                              <td className="py-2.5">
                                <span className={cn('px-2 py-0.5 rounded-full text-[10px] font-bold', agent.status === 'activo' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-400')}>
                                  {agent.status}
                                </span>
                              </td>
                              <td className="py-2.5 font-mono text-slate-700">{agent.minutesUsed}</td>
                              <td className="py-2.5 font-mono text-slate-500">{agent.totalCalls}</td>
                              <td className="py-2.5 font-mono">
                                {agent.excess > 0 ? <span className="text-amber-600 font-bold">+{agent.excess}</span> : <span className="text-slate-300">—</span>}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot className="border-t border-slate-200">
                          <tr>
                            <td className="pt-3 font-bold text-slate-700" colSpan={2}>Total</td>
                            <td className="pt-3 font-bold text-slate-700 font-mono">{drawerConsumption.totalMinutesUsed}</td>
                            <td className="pt-3 font-mono text-slate-500">{drawerConsumption.agents.reduce((a, ag) => a + ag.totalCalls, 0)}</td>
                            <td className="pt-3 font-mono font-bold text-amber-600">{drawerConsumption.totalExcess > 0 ? `+${drawerConsumption.totalExcess}` : '—'}</td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-slate-400 text-center py-6">No hay agentes registrados.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL CREAR/EDITAR PLAN ── */}
      {isPlanModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/20 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center sticky top-0 bg-white">
              <h3 className="text-lg font-black text-slate-900">
                {editingPlan ? 'Editar Plan' : 'Crear Plan Personalizado'}
              </h3>
              <button onClick={() => setIsPlanModalOpen(false)} className="p-2 hover:bg-slate-50 rounded-full text-slate-400">
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Nombre */}
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Nombre del plan *</label>
                <input
                  type="text" value={planForm.name}
                  onChange={e => setPlanForm({ ...planForm, name: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  placeholder="Ej. Plan Premium"
                />
              </div>

              {/* Minutos y Agentes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Minutos incluidos *</label>
                  <div className="relative">
                    <Clock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input type="number" value={planForm.maxMinutes}
                      onChange={e => setPlanForm({ ...planForm, maxMinutes: parseInt(e.target.value) || 0 })}
                      className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Límite agentes *</label>
                  <div className="relative">
                    <Users size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input type="number" value={planForm.maxAgents}
                      onChange={e => setPlanForm({ ...planForm, maxAgents: parseInt(e.target.value) || 1 })}
                      className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Precio */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Precio mensual ($) *</label>
                  <div className="relative">
                    <DollarSign size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input type="number" step="0.01" value={planForm.price}
                      onChange={e => setPlanForm({ ...planForm, price: parseFloat(e.target.value) || 0 })}
                      className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">$/min extra</label>
                  <div className="relative">
                    <DollarSign size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input type="number" step="0.001" value={planForm.pricePerExtraMinute}
                      onChange={e => setPlanForm({ ...planForm, pricePerExtraMinute: parseFloat(e.target.value) || 0 })}
                      className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Modelo de IA — NUEVO CAMPO */}
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase mb-1 block flex items-center gap-1.5">
                  <Cpu size={12} />
                  Modelo de IA incluido
                </label>
                <div className="relative">
                  <Bot size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <select
                    value={planForm.modelType}
                    onChange={e => setPlanForm({ ...planForm, modelType: e.target.value })}
                    className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 appearance-none cursor-pointer"
                  >
                    {MODEL_OPTIONS.map(m => (
                      <option key={m.value} value={m.value}>
                        {m.label} ({m.provider})
                      </option>
                    ))}
                  </select>
                </div>
                <p className="text-[10px] text-slate-400 mt-1">
                  Modelo que usarán los agentes de los clientes con este plan.
                </p>
              </div>

              {/* Llamadas concurrentes */}
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Llamadas concurrentes</label>
                <input
                  type="number" min="1" value={planForm.maxLlamadas}
                  onChange={e => setPlanForm({ ...planForm, maxLlamadas: parseInt(e.target.value) || 1 })}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              {/* Toggle activo */}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setPlanForm({ ...planForm, isActive: !planForm.isActive })}
                  className={cn('w-10 h-6 rounded-full transition-all relative', planForm.isActive ? 'bg-blue-600' : 'bg-slate-200')}
                >
                  <span className={cn('absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all', planForm.isActive ? 'left-5' : 'left-1')} />
                </button>
                <span className="text-sm font-medium text-slate-700">Plan activo (visible para clientes)</span>
              </div>

              {/* Características */}
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Características (una por línea)</label>
                <textarea
                  rows={4} value={featureInput}
                  onChange={e => setFeatureInput(e.target.value)}
                  onBlur={handleAddFeature}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono text-sm resize-none"
                  placeholder={"300 minutos incluidos\nSoporte 24/7\nDashboard avanzado"}
                />
                <p className="text-xs text-slate-400 mt-1">Se actualizan al salir del campo.</p>
              </div>

              {planForm.features.length > 0 && (
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                  <p className="text-xs font-bold text-slate-500 mb-2">Vista previa:</p>
                  <ul className="space-y-1">
                    {planForm.features.map((f, i) => (
                      <li key={i} className="text-xs text-slate-700 flex items-start gap-1.5">
                        <Check size={12} className="text-blue-600 mt-0.5 flex-shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="pt-2">
                <button
                  onClick={handleSavePlan}
                  disabled={savingPlan || !planForm.name.trim()}
                  className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/20 active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {savingPlan
                    ? <><Spinner size={14} className="text-white" /> Guardando...</>
                    : editingPlan ? 'Guardar cambios' : 'Crear plan'
                  }
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminEmpresas;