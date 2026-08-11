import React, { useEffect, useState, useCallback } from 'react';
import { useLocation, useNavigate, Navigate } from 'react-router-dom';
import {
  Building2, Loader2, ArrowRight, Briefcase,
  RefreshCw, ChevronLeft, ChevronRight, SearchX, ShieldAlert, Copy, Check
} from 'lucide-react';
import { api } from '../config/api';
import { toast } from 'sonner';

interface Company {
  id: string;
  commercialName: string;
  legalName: string;
  status: string;
}

const ITEMS_PER_PAGE = 6;

const getCompanyAccent = (id: string) => {
  const palettes = [
    { bg: 'bg-blue-100',   icon: 'text-blue-600',   border: 'hover:border-blue-400',   shadow: 'hover:shadow-blue-500/10'   },
    { bg: 'bg-indigo-100', icon: 'text-indigo-600', border: 'hover:border-indigo-400', shadow: 'hover:shadow-indigo-500/10' },
    { bg: 'bg-sky-100',    icon: 'text-sky-600',    border: 'hover:border-sky-400',    shadow: 'hover:shadow-sky-500/10'    },
    { bg: 'bg-violet-100', icon: 'text-violet-600', border: 'hover:border-violet-400', shadow: 'hover:shadow-violet-500/10' },
    { bg: 'bg-cyan-100',   icon: 'text-cyan-600',   border: 'hover:border-cyan-400',   shadow: 'hover:shadow-cyan-500/10'   },
    { bg: 'bg-blue-200',   icon: 'text-blue-700',   border: 'hover:border-blue-500',   shadow: 'hover:shadow-blue-600/10'   },
  ];
  return palettes[id.charCodeAt(0) % palettes.length];
};

// ── Mini componente para copiar ID ────────────────────────────────────────────
const CopyId = ({ id }: { id: string }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(id);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <button
      onClick={handleCopy}
      title="Copiar ID completo"
      className="
        flex items-center gap-1.5 px-2.5 py-1 rounded-lg
        bg-slate-100 hover:bg-blue-100
        text-slate-500 hover:text-blue-600
        border border-transparent hover:border-blue-200
        transition-all duration-150 font-mono text-[10px] font-semibold
        active:scale-95
      "
    >
      {copied ? (
        <><Check size={10} className="text-emerald-500 shrink-0" /><span className="text-emerald-600">¡Copiado!</span></>
      ) : (
        <><Copy size={10} className="shrink-0" />{id}</>
      )}
    </button>
  );
};

// ── Componente principal ──────────────────────────────────────────────────────
export const SeleccionarEmpresa = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const empresasAsignadas = location.state?.empresasAsignadas;

  const [empresas,     setEmpresas]     = useState<Company[]>([]);
  const [isLoading,    setIsLoading]    = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectingId,  setSelectingId]  = useState<string | null>(null);
  const [currentPage,  setCurrentPage]  = useState(1);

  const fetchEmpresas = useCallback(async (quiet = false) => {
    if (!empresasAsignadas) return;
    quiet ? setIsRefreshing(true) : setIsLoading(true);
    try {
      const res = await api.get('/userAdmin/companies');
      if (res.data.success) {
        let lista: Company[] = res.data.data;
        if (empresasAsignadas !== 'all') {
          lista = lista.filter((e) => empresasAsignadas.includes(e.id));
        }
        lista = lista.filter((e) => e.status === 'active' || e.status === 'trial');
        setEmpresas(lista);
        setCurrentPage(1);
        if (quiet) toast.success('Lista actualizada');
      }
    } catch {
      toast.error('Error al cargar los espacios de trabajo');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [empresasAsignadas]);

  useEffect(() => { fetchEmpresas(); }, [fetchEmpresas]);

  if (!empresasAsignadas) return <Navigate to="/verificar-acceso" replace />;

  const handleSelectCompany = async (companyId: string) => {
    setSelectingId(companyId);
    try {
      await api.patch('/userAdmin/seleccionar-empresa', { companyId });
      localStorage.setItem('activeCompanyId', companyId);
      navigate('/dashboard', { replace: true });
    } catch {
      toast.error('Error al entrar a la empresa.');
      setSelectingId(null);
    }
  };

  const totalPages = Math.ceil(empresas.length / ITEMS_PER_PAGE);
  const paginated  = empresas.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex flex-col items-center justify-center p-4 sm:p-6">

      {/* Decoración de fondo */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-[30rem] h-[30rem] bg-blue-300/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -right-40 w-[30rem] h-[30rem] bg-indigo-300/20 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-2xl">

        {/* ── Card ─────────────────────────────────────────────────────────── */}
        <div className="bg-white rounded-3xl shadow-2xl shadow-blue-200/60 border border-blue-100 overflow-hidden">

          {/* Header azul */}
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 sm:px-8 pt-8 pb-7">
            <div className="flex items-center justify-between gap-4">

              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white/15 rounded-2xl flex items-center justify-center shrink-0 ring-1 ring-white/25">
                  <Building2 size={24} className="text-white" />
                </div>
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                    Espacios de trabajo
                  </h1>
                  <p className="text-blue-200 text-sm mt-0.5">
                    {isLoading
                      ? 'Cargando...'
                      : empresas.length > 0
                        ? `${empresas.length} empresa${empresas.length !== 1 ? 's' : ''} disponible${empresas.length !== 1 ? 's' : ''}`
                        : 'Sin empresas activas'}
                  </p>
                </div>
              </div>

              {/* Botón recargar */}
              <button
                onClick={() => fetchEmpresas(true)}
                disabled={isRefreshing || isLoading}
                title="Recargar lista"
                className="
                  flex items-center gap-2 px-3.5 py-2 rounded-xl
                  bg-white/15 hover:bg-white/25 text-white
                  border border-white/20 hover:border-white/40
                  text-xs font-semibold transition-all duration-200
                  active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed shrink-0
                "
              >
                <RefreshCw size={14} className={isRefreshing ? 'animate-spin' : ''} />
                <span className="hidden sm:inline">
                  {isRefreshing ? 'Actualizando...' : 'Recargar'}
                </span>
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="p-5 sm:p-7">

            {/* ── Loading ── */}
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3">
                <Loader2 className="animate-spin text-blue-500" size={38} />
                <p className="text-sm text-slate-500 font-medium">Cargando tus espacios...</p>
              </div>

            ) : empresas.length === 0 ? (
              /* ── Empty ── */
              <div className="flex flex-col items-center justify-center py-14 gap-3 text-center">
                <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mb-1">
                  <SearchX size={28} className="text-blue-300" />
                </div>
                <p className="font-semibold text-slate-700">Sin empresas activas</p>
                <p className="text-sm text-slate-400 max-w-xs">
                  No tienes ninguna empresa activa asignada. Contacta con tu administrador.
                </p>
                <button
                  onClick={() => fetchEmpresas(true)}
                  className="mt-2 flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors active:scale-95"
                >
                  <RefreshCw size={14} />
                  Reintentar
                </button>
              </div>

            ) : (
              <>
                {/* ── Grid 2 columnas ── */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {paginated.map((empresa, i) => {
                    const accent      = getCompanyAccent(empresa.id);
                    const isSelecting = selectingId === empresa.id;
                    const isBlocked   = !!selectingId && !isSelecting;
                    const initials    = (empresa.commercialName || empresa.legalName || '?')
                      .split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase();

                    return (
                      <div
                        key={empresa.id}
                        style={{ animationDelay: `${i * 55}ms` }}
                        className={`
                          group relative rounded-2xl border border-slate-200 bg-white
                          ${accent.border} ${accent.shadow}
                          hover:shadow-lg transition-all duration-200
                          ${isBlocked ? 'opacity-40 pointer-events-none' : ''}
                          animate-in fade-in slide-in-from-bottom-2 duration-300
                        `}
                      >
                        {/* Botón principal — nombre + flecha */}
                        <button
                          onClick={() => handleSelectCompany(empresa.id)}
                          disabled={!!selectingId}
                          className="w-full flex items-center gap-3.5 px-4 pt-4 pb-2 text-left focus:outline-none"
                        >
                          {/* Iniciales */}
                          <div className={`
                            w-11 h-11 rounded-xl flex items-center justify-center
                            font-bold text-sm shrink-0
                            group-hover:scale-105 transition-transform duration-200
                            ${accent.bg} ${accent.icon}
                          `}>
                            {isSelecting
                              ? <Loader2 size={18} className="animate-spin" />
                              : initials || <Briefcase size={18} />
                            }
                          </div>

                          {/* Nombre y estado */}
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-slate-800 text-sm leading-tight truncate">
                              {empresa.commercialName || empresa.legalName || 'Sin nombre'}
                            </p>
                            {empresa.commercialName && empresa.legalName &&
                              empresa.commercialName !== empresa.legalName && (
                              <p className="text-xs text-slate-400 truncate mt-0.5">
                                {empresa.legalName}
                              </p>
                            )}
                            <span className={`
                              inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold
                              ${empresa.status === 'active'
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-amber-100 text-amber-700'}
                            `}>
                              <span className={`w-1.5 h-1.5 rounded-full ${empresa.status === 'active' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                              {empresa.status === 'active' ? 'Activa' : 'Trial'}
                            </span>
                          </div>

                          {/* Flecha */}
                          <div className="
                            w-8 h-8 rounded-full flex items-center justify-center shrink-0
                            bg-slate-100 text-slate-400
                            group-hover:bg-blue-600 group-hover:text-white
                            transition-all duration-200 group-hover:translate-x-0.5
                          ">
                            <ArrowRight size={14} />
                          </div>
                        </button>

                        {/* ── ID visible con botón copiar ── */}
                        <div className="flex items-center gap-2 px-4 pb-4 pt-1.5 border-t border-dashed border-slate-100 mt-2">
                          <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wide shrink-0">
                            ID:
                          </span>
                          <CopyId id={empresa.id} />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* ── Paginación ── */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between mt-5 pt-4 border-t border-slate-100">
                    <p className="text-xs text-slate-400">
                      Pág.{' '}
                      <span className="font-semibold text-slate-600">{currentPage}</span>
                      {' '}/ {totalPages}
                      {' '}·{' '}
                      <span className="font-semibold text-blue-600">{empresas.length}</span> empresas
                    </p>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                        className="w-8 h-8 rounded-lg flex items-center justify-center bg-slate-100 hover:bg-blue-100 hover:text-blue-600 text-slate-500 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                      >
                        <ChevronLeft size={15} />
                      </button>

                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                        <button
                          key={n}
                          onClick={() => setCurrentPage(n)}
                          className={`
                            w-8 h-8 rounded-lg text-xs font-bold transition-all duration-150
                            ${n === currentPage
                              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/25 scale-105'
                              : 'bg-slate-100 hover:bg-blue-100 hover:text-blue-600 text-slate-500'}
                          `}
                        >
                          {n}
                        </button>
                      ))}

                      <button
                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                        disabled={currentPage === totalPages}
                        className="w-8 h-8 rounded-lg flex items-center justify-center bg-slate-100 hover:bg-blue-100 hover:text-blue-600 text-slate-500 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                      >
                        <ChevronRight size={15} />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-center gap-1.5 mt-5">
          <ShieldAlert size={12} className="text-blue-400" />
          <p className="text-xs text-slate-400">
            Solo puedes acceder a los espacios donde tienes permisos activos.
          </p>
        </div>
      </div>
    </div>
  );
};