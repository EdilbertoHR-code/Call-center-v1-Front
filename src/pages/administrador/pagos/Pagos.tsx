import React, { useState, useEffect, useCallback } from 'react';
import {
  Search, Filter, DollarSign, Calendar, CreditCard, CheckCircle2,
  XCircle, AlertCircle, Download, Eye, Building2, X, FileText,
  Wallet, ArrowUpRight, RefreshCcw, Loader2, ChevronLeft, ChevronRight
} from 'lucide-react';
import { cn } from '../../../lib/utils';
import { api } from '../../../config/api'; // Ajusta la ruta a tu instancia de Axios

// --- Tipos ---
type PaymentStatus = 'exitoso' | 'fallido' | 'reembolsado';
type Gateway = 'stripe' | 'mercadopago' | 'crypto';

interface Transaction {
  id: string;
  invoiceId: string;
  companyId: string;
  companyName: string;
  companySlug: string;
  plan: string;
  amount: number;
  currency: string;
  date: string;
  time: string;
  status: PaymentStatus;
  gateway: Gateway;
  gatewayRef: string;
  methodDetails: string;
}

interface PagosStats {
  totalRevenue: number;
  successfulCount: number;
  failedCount: number;
}

export const AdminPagos: React.FC = () => {
  // --- Estados Principales ---
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [stats, setStats] = useState<PagosStats>({ totalRevenue: 0, successfulCount: 0, failedCount: 0 });
  
  // --- Estados de Filtros y Paginación ---
  const [searchTerm, setSearchTerm] = useState('');
  const [gatewayFilter, setGatewayFilter] = useState<Gateway | 'all'>('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  
  // --- Estados de UI ---
  const [isLoading, setIsLoading] = useState(true);
  
  // --- Estados del Drawer (Historial) ---
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isDrawerLoading, setIsDrawerLoading] = useState(false);
  const [selectedCompanyHistory, setSelectedCompanyHistory] = useState<Transaction[]>([]);
  const [currentCompanyInfo, setCurrentCompanyInfo] = useState<Transaction | null>(null);

  // ==========================================
  // 1. CARGAR DATOS PRINCIPALES (Tabla y KPIs)
  // ==========================================
  const fetchTransactions = useCallback(async () => {
    setIsLoading(true);
    try {
      // Mandamos los filtros y la página actual a tu backend
      const res = await api.get('/historialPagos/', {
        params: {
          page,
          limit: 10,
          search: searchTerm,
          gateway: gatewayFilter !== 'all' ? gatewayFilter : undefined
        }
      });
      
      if (res.data?.success) {
        setTransactions(res.data.data.transactions || []);
        setStats(res.data.data.stats || { totalRevenue: 0, successfulCount: 0, failedCount: 0 });
        setTotalPages(res.data.data.totalPages || 1);
      }
    } catch (error) {
      console.error("Error al cargar pagos:", error);
    } finally {
      setIsLoading(false);
    }
  }, [page, searchTerm, gatewayFilter]);

  // Efecto Debounce: Espera 500ms después de que el usuario deje de escribir para buscar
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchTransactions();
    }, 500);
    return () => clearTimeout(delayDebounceFn);
  }, [fetchTransactions]);

  // Si cambia el término de búsqueda o el filtro, regresamos a la página 1
  const handleSearchChange = (val: string) => {
    setSearchTerm(val);
    setPage(1);
  };

  const handleGatewayChange = (val: Gateway | 'all') => {
    setGatewayFilter(val);
    setPage(1);
  };

  // ==========================================
  // 2. CARGAR HISTORIAL DEL DRAWER
  // ==========================================
  const openCompanyHistory = async (transaction: Transaction) => {
    setCurrentCompanyInfo(transaction); // Usamos los datos de la transacción para el encabezado
    setIsDrawerOpen(true);
    setIsDrawerLoading(true);
    
    try {
      // Llamamos al backend por el historial de esta empresa
      const res = await api.get(`/historialPagos/empresa/${transaction.companyId}`);
      if (res.data?.success) {
        setSelectedCompanyHistory(res.data.data || []);
      }
    } catch (error) {
      console.error("Error al cargar historial de la empresa:", error);
    } finally {
      setIsDrawerLoading(false);
    }
  };

  // --- Helpers Visuales ---
  const getStatusBadge = (status: PaymentStatus) => {
    switch (status) {
      case 'exitoso': return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200"><CheckCircle2 size={10} /> Pagado</span>;
      case 'fallido': return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-rose-50 text-rose-700 border border-rose-200"><XCircle size={10} /> Fallido</span>;
      case 'reembolsado': return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-100 text-slate-600 border border-slate-200"><RefreshCcw size={10} /> Reembolso</span>;
    }
  };

  const getGatewayBadge = (gateway: Gateway) => {
    switch (gateway) {
      case 'stripe': return <span className="flex items-center gap-1.5 text-xs font-bold text-[#635BFF]"><span className="w-2 h-2 rounded-full bg-[#635BFF]"></span>Stripe</span>;
      case 'mercadopago': return <span className="flex items-center gap-1.5 text-xs font-bold text-[#009EE3]"><span className="w-2 h-2 rounded-full bg-[#009EE3]"></span>Mercado Pago</span>;
      case 'crypto': return <span className="flex items-center gap-1.5 text-xs font-bold text-[#F7931A]"><span className="w-2 h-2 rounded-full bg-[#F7931A]"></span>Cripto</span>;
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 font-sans text-slate-800">
      
      {/* Header & Stats */}
      <div className="flex flex-col gap-6">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Finanzas & Facturación</h2>
            <p className="text-slate-500 text-sm mt-1">Monitoreo de ingresos en tiempo real.</p>
          </div>
          <button className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-50 transition-colors shadow-sm">
            <Download size={16} /> Reporte Contable
          </button>
        </div>

        {/* Tarjetas KPI (Alimentadas por 'stats' del backend) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between h-32">
            <div className="flex justify-between items-start">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Ingresos Netos (USD)</p>
              <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600"><DollarSign size={18} /></div>
            </div>
            <div>
              <p className="text-3xl font-black text-slate-900">
                ${stats.totalRevenue.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </p>
              <p className="text-xs text-emerald-600 font-bold flex items-center gap-1 mt-1"><ArrowUpRight size={12}/> Dinámico mensual</p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between h-32">
            <div className="flex justify-between items-start">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Transacciones Exitosas</p>
              <div className="p-2 bg-blue-50 rounded-lg text-blue-600"><CheckCircle2 size={18} /></div>
            </div>
            <div>
              <p className="text-3xl font-black text-slate-900">{stats.successfulCount}</p>
              <p className="text-xs text-slate-400 mt-1">Total acumulado</p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between h-32">
            <div className="flex justify-between items-start">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Pagos Rechazados</p>
              <div className="p-2 bg-rose-50 rounded-lg text-rose-600"><AlertCircle size={18} /></div>
            </div>
            <div>
              <p className="text-3xl font-black text-slate-900">{stats.failedCount}</p>
              {stats.failedCount > 0 && <p className="text-xs text-rose-600 font-bold mt-1">Requiere atención</p>}
            </div>
          </div>
        </div>
      </div>

      {/* Controles de Tabla */}
      <div className="bg-white rounded-2xl border border-slate-200 p-2 flex flex-col md:flex-row justify-between items-center gap-2 shadow-sm">
        <div className="relative w-full md:w-96">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar transacción, ID o empresa..."
            value={searchTerm}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-transparent hover:border-slate-200 focus:border-blue-500 rounded-xl text-sm font-medium text-slate-700 focus:outline-none placeholder:text-slate-400 transition-all"
          />
        </div>
        <div className="flex gap-2 w-full md:w-auto overflow-x-auto">
          <button onClick={() => handleGatewayChange('all')} className={cn("px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-colors border", gatewayFilter === 'all' ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50")}>Todas</button>
          <button onClick={() => handleGatewayChange('stripe')} className={cn("px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-colors border", gatewayFilter === 'stripe' ? "bg-[#635BFF] text-white border-[#635BFF]" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50")}>Stripe</button>
          <button onClick={() => handleGatewayChange('mercadopago')} className={cn("px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-colors border", gatewayFilter === 'mercadopago' ? "bg-[#009EE3] text-white border-[#009EE3]" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50")}>Mercado Pago</button>
          <button onClick={() => handleGatewayChange('crypto')} className={cn("px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-colors border", gatewayFilter === 'crypto' ? "bg-[#F7931A] text-white border-[#F7931A]" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50")}>Cripto</button>
        </div>
      </div>

      {/* Tabla Principal */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-6 py-4">Fecha</th>
                <th className="px-6 py-4">Empresa</th>
                <th className="px-6 py-4">Plan / Servicio</th>
                <th className="px-6 py-4">Monto</th>
                <th className="px-6 py-4">Pasarela</th>
                <th className="px-6 py-4">Estado</th>
                <th className="px-6 py-4 text-right">Historial</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm relative min-h-[200px]">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-20 text-center">
                    <Loader2 size={32} className="animate-spin text-blue-500 mx-auto mb-2" />
                    <p className="text-slate-400 font-bold text-xs uppercase tracking-wider">Cargando transacciones...</p>
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-16 text-center text-slate-400">
                    <FileText size={48} className="mx-auto mb-3 opacity-20"/>
                    <p>No se encontraron transacciones con estos filtros.</p>
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/80 transition-colors group">
                    <td className="px-6 py-4">
                      <p className="font-bold text-slate-800 text-xs">{tx.date}</p>
                      <p className="text-slate-400 text-[10px] mt-0.5">{tx.time}</p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center text-xs font-black border border-slate-200 shrink-0">
                          {tx.companySlug}
                        </div>
                        <div>
                          <p className="font-bold text-slate-700 text-xs truncate max-w-[150px]">{tx.companyName}</p>
                          <p className="text-[10px] text-slate-400 font-mono">{tx.invoiceId}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-slate-600 font-medium text-xs">{tx.plan}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-bold text-slate-900">{tx.amount.toFixed(2)} <span className="text-[10px] text-slate-400">{tx.currency}</span></span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        {getGatewayBadge(tx.gateway)}
                        <span className="text-[10px] text-slate-400 font-mono truncate max-w-[100px]">{tx.methodDetails}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {getStatusBadge(tx.status)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={() => openCompanyHistory(tx)}
                        className="p-2 hover:bg-white border border-transparent hover:border-slate-200 rounded-lg text-slate-400 hover:text-blue-600 transition-all shadow-sm"
                        title="Ver historial de la empresa"
                      >
                        <Eye size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        
        {/* Controles de Paginación */}
        {!isLoading && totalPages > 1 && (
          <div className="bg-slate-50 border-t border-slate-200 px-6 py-3 flex items-center justify-between">
            <p className="text-xs text-slate-500 font-medium">Página {page} de {totalPages}</p>
            <div className="flex gap-2">
              <button 
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-100 transition-colors"
              >
                <ChevronLeft size={16} />
              </button>
              <button 
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-100 transition-colors"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* --- DRAWER DE HISTORIAL DE EMPRESA --- */}
      {isDrawerOpen && currentCompanyInfo && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-slate-900/20 backdrop-blur-sm transition-opacity" onClick={() => setIsDrawerOpen(false)} />
          
          <div className="relative w-full max-w-xl bg-white shadow-2xl h-full overflow-y-auto animate-in slide-in-from-right duration-300 flex flex-col">
            
            {/* Header del Drawer */}
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-white sticky top-0 z-10">
              <div>
                <h3 className="text-xl font-black text-slate-900">{currentCompanyInfo.companyName}</h3>
                <p className="text-xs text-slate-500">Historial financiero completo</p>
              </div>
              <button onClick={() => setIsDrawerOpen(false)} className="p-2 hover:bg-slate-50 rounded-full text-slate-400 transition-colors">
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-8 flex-1">
              
              {/* Resumen del Cliente */}
              <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-sm font-bold text-slate-800">Método de Pago Principal</h4>
                  {getGatewayBadge(currentCompanyInfo.gateway)}
                </div>
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-white rounded-xl shadow-sm border border-slate-100 text-slate-700">
                    {currentCompanyInfo.gateway === 'crypto' ? <Wallet size={24}/> : <CreditCard size={24}/>}
                  </div>
                  <div>
                    <p className="font-mono text-sm font-bold text-slate-700">{currentCompanyInfo.methodDetails}</p>
                    <p className="text-xs text-slate-400">Última actualización: {currentCompanyInfo.date}</p>
                  </div>
                </div>
              </div>

              {/* Timeline de Pagos */}
              <div>
                <h4 className="text-sm font-bold text-slate-800 mb-6 flex items-center gap-2">
                  <FileText size={16} className="text-slate-400"/> Historial de Transacciones
                </h4>
                
                {isDrawerLoading ? (
                  <div className="flex flex-col items-center justify-center py-10">
                    <Loader2 size={32} className="animate-spin text-blue-500 mb-2" />
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Cargando recibos...</p>
                  </div>
                ) : selectedCompanyHistory.length === 0 ? (
                  <p className="text-sm text-slate-500 text-center py-10 border-2 border-dashed border-slate-100 rounded-xl">
                    No se encontró historial para esta empresa.
                  </p>
                ) : (
                  <div className="relative border-l-2 border-slate-100 ml-3 space-y-8 pb-4">
                    {selectedCompanyHistory.map((hist) => (
                      <div key={hist.id} className="relative pl-8">
                        <div className={cn(
                          "absolute -left-[9px] top-0 w-4 h-4 rounded-full border-2 border-white shadow-sm",
                          hist.status === 'exitoso' ? "bg-emerald-500" : hist.status === 'fallido' ? "bg-rose-500" : "bg-slate-400"
                        )}></div>

                        <div className="flex justify-between items-start group">
                          <div>
                            <p className="text-sm font-bold text-slate-800 flex items-center gap-2">
                              {hist.plan}
                              {hist.status === 'fallido' && <span className="text-[9px] bg-rose-100 text-rose-700 px-1.5 py-0.5 rounded font-bold uppercase">Fallido</span>}
                              {hist.status === 'reembolsado' && <span className="text-[9px] bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded font-bold uppercase">Reembolso</span>}
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5">{hist.date} • {hist.time}</p>
                            <p className="text-[10px] text-slate-400 font-mono mt-1">Ref: {hist.gatewayRef}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-black text-slate-900">{hist.amount.toFixed(2)} <span className="text-[10px] text-slate-400 font-normal">{hist.currency}</span></p>
                            {/* {hist.status === 'exitoso' && (
                              <button className="text-[10px] font-bold text-blue-600 hover:text-blue-800 mt-1 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 justify-end w-full">
                                Descargar <Download size={10}/>
                              </button>
                            )} */}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default AdminPagos;