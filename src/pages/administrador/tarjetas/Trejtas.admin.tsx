import React, { useState, useEffect } from 'react';
import {
  ExternalLink,
  DollarSign,
  Activity,
  Info,
  CheckCircle2,
  Landmark,
  UserCircle,
  ShieldCheck,
  TrendingUp,
  Wallet,
  CalendarDays,
  Building,
  RefreshCcw,
  ArrowUpRight,
  PieChart as PieChartIcon
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../../../config/api';


import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';


interface StripeAnalytics {
  balance: {
    availableUSD: number;
    pendingUSD: number;
  };
  metrics: {
    grossVolumeUSD: number;
    stripeFeesUSD: number;
    netVolumeUSD: number;
  };
  destinationBank: {
    bankName: string;
    last4: string;
    currency: string;
    routingNumber?: string;
  };
  recentPayouts: Array<{
    id: string;
    amountMXN: number;
    status: 'paid' | 'pending' | 'failed';
    arrivalDate: string;
  }>;
  monthlyRevenue: Array<{
    month: string;
    ingresosUSD: number;
  }>;
}

export const AdminMetodosPago: React.FC = () => {
  const [data, setData] = useState<StripeAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Tasa de cambio de referencia para proyecciones visuales. 
  // Nota: Stripe aplica la tasa real exacta el día del depósito.
  const exchangeRate = 17.50;

  // 🔥 LLAMADA DINÁMICA A TU BACKEND 🔥
  useEffect(() => {
    const fetchFinances = async () => {
      setLoading(true);
      try {
        // Asegúrate de que esta ruta sea la correcta en tu backend
        const res = await api.get('/billing/stripe-analytics');
        
        if (res.data?.success) {
          setData(res.data.data);
        } else {
          toast.error("No se pudo obtener la información de Stripe.");
        }
      } catch (error) {
        console.error("Error al obtener analytics de Stripe:", error);
        toast.error("Error al sincronizar con la pasarela.");
      } finally {
        setLoading(false);
      }
    };

    fetchFinances();
  }, []);

  // --- Helpers de Formateo ---
  const formatUSD = (value: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
  const formatMXN = (value: number) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(value);
  
  const formatDate = (dateString: string) => {
    if (!dateString) return '---';
    return new Date(dateString).toLocaleDateString('es-MX', {
      weekday: 'short', day: '2-digit', month: 'short'
    }).toUpperCase();
  };

  // PANTALLA DE CARGA
  if (loading || !data) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center bg-slate-50/50 rounded-3xl">
        <RefreshCcw className="animate-spin mb-4 text-blue-600" size={40} />
        <p className="font-bold text-slate-700 text-lg">Conectando con Stripe...</p>
        <p className="text-sm text-slate-500">Recuperando balances y tipo de cambio en tiempo real.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500 font-sans text-slate-800 max-w-[1400px] mx-auto pb-12">
      {/* ============================================================== */}
      {/* 1. HEADER SUAVE (fondo azul muy claro)                         */}
      {/* ============================================================== */}
      <div className="relative bg-gradient-to-br from-blue-50 via-white to-blue-50/30 rounded-3xl border border-blue-100 shadow-sm overflow-hidden">
        {/* Decoración de fondo sutil */}
        <div className="absolute -right-10 -top-10 w-40 h-40 bg-blue-200/20 rounded-full blur-2xl pointer-events-none"></div>
        <div className="absolute -left-10 -bottom-10 w-40 h-40 bg-blue-100/30 rounded-full blur-2xl pointer-events-none"></div>

        <div className="relative z-10 p-8 md:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3 mb-2">
              <span className="bg-blue-100/70 text-blue-700 border border-blue-200 px-3 py-1 rounded-full text-xs font-bold tracking-widest flex items-center gap-2">
                <ShieldCheck size={14}/> CONEXIÓN ENCRIPTADA
              </span>
            </div>
            <h1 className="text-3xl md:text-4xl font-black text-slate-800 tracking-tight">Centro de Recepción de Pagos</h1>
            <p className="text-slate-500 text-sm max-w-xl leading-relaxed">
              Tus planes se cobran en <b className="text-blue-700">Dólares (USD)</b>. Stripe convierte y deposita automáticamente en tu cuenta bancaria local.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="bg-blue-50 p-4 rounded-2xl border border-blue-100 w-full sm:w-auto">
              <p className="text-[10px] text-blue-500 font-bold uppercase tracking-widest mb-1">Tasa de Conversión (Aprox)</p>
              <div className="flex items-center gap-3 text-slate-800">
                <span className="font-bold">1 USD</span>
                <RefreshCcw size={14} className="text-blue-400"/>
                <span className="font-black text-blue-700">{formatMXN(exchangeRate)} MXN</span>
              </div>
            </div>

            <a
              href="https://dashboard.stripe.com/"
              target="_blank"
              rel="noreferrer"
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-4 bg-blue-600 text-white rounded-xl text-sm font-bold hover:bg-blue-700 transition-all shadow-sm active:scale-95 whitespace-nowrap"
            >
              Ir a Stripe <ExternalLink size={18} />
            </a>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 2. KPI CARDS (Dinámicos)                                       */}
      {/* ============================================================== */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Ingresos Brutos */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all group">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-xl border border-blue-100 group-hover:scale-105 transition-transform">
              <TrendingUp size={24} />
            </div>
            <Activity className="text-slate-300" size={20}/>
          </div>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Volumen Bruto</p>
          <h3 className="text-2xl font-black text-slate-800">{formatUSD(data.metrics?.grossVolumeUSD || 0)}</h3>
          <p className="text-xs font-bold text-slate-500 mt-2 flex items-center gap-1 bg-slate-50 p-2 rounded-lg w-max">
            ≈ {formatMXN((data.metrics?.grossVolumeUSD || 0) * exchangeRate)}
          </p>
        </div>

        {/* Comisiones */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all group">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-rose-50 text-rose-500 rounded-xl border border-rose-100 group-hover:scale-105 transition-transform">
              <PieChartIcon size={24} />
            </div>
          </div>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Comisiones (Stripe API)</p>
          <h3 className="text-2xl font-black text-slate-800">{formatUSD(data.metrics?.stripeFeesUSD || 0)}</h3>
          <p className="text-xs font-bold text-rose-500 mt-2 flex items-center gap-1 bg-rose-50 p-2 rounded-lg w-max">
            - {formatMXN((data.metrics?.stripeFeesUSD || 0) * exchangeRate)}
          </p>
        </div>

        {/* Ingreso Neto */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all group">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl border border-emerald-100 group-hover:scale-105 transition-transform">
              <DollarSign size={24} />
            </div>
          </div>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Volumen Neto</p>
          <h3 className="text-2xl font-black text-emerald-600">{formatUSD(data.metrics?.netVolumeUSD || 0)}</h3>
          <p className="text-xs font-bold text-emerald-700 mt-2 flex items-center gap-1 bg-emerald-50 p-2 rounded-lg w-max">
            ≈ {formatMXN((data.metrics?.netVolumeUSD || 0) * exchangeRate)}
          </p>
        </div>

        {/* Balance Disponible */}
        <div className="bg-blue-50 p-6 rounded-2xl border border-blue-100 shadow-sm group relative overflow-hidden">
          <div className="absolute right-0 top-0 w-32 h-32 bg-blue-100/40 rounded-full blur-2xl pointer-events-none"></div>
          <div className="flex justify-between items-start mb-4 relative z-10">
            <div className="p-3 bg-white text-blue-600 rounded-xl border border-blue-100 group-hover:scale-105 transition-transform shadow-sm">
              <Wallet size={24} />
            </div>
          </div>
          <p className="text-xs font-bold text-blue-600 uppercase tracking-widest mb-1 relative z-10">Listo para Transferir</p>
          <h3 className="text-3xl font-black text-blue-900 relative z-10">{formatUSD(data.balance?.availableUSD || 0)}</h3>
          <div className="mt-3 pt-3 border-t border-blue-200 relative z-10">
            <p className="text-[11px] text-blue-600 flex justify-between">
              <span>En tránsito</span>
              <span className="font-bold">{formatUSD(data.balance?.pendingUSD || 0)}</span>
            </p>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 3. GRÁFICOS Y CUENTA DESTINO (Dinámicos)                       */}
      {/* ============================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Gráfico de Ingresos */}
        <div className="lg:col-span-2 bg-white p-6 md:p-8 rounded-2xl border border-slate-100 shadow-sm flex flex-col">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h3 className="text-lg font-black text-slate-800">Ingresos Históricos (USD)</h3>
              <p className="text-sm text-slate-500">Crecimiento mensual de la plataforma.</p>
            </div>
            <div className="p-2 bg-blue-50 rounded-xl border border-blue-100">
              <TrendingUp size={20} className="text-blue-500"/>
            </div>
          </div>

          <div className="flex-1 min-h-[300px] w-full">
            {data.monthlyRevenue && data.monthlyRevenue.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.monthlyRevenue} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} tickFormatter={(val) => `$${val}`} />
                  <Tooltip
                    cursor={{ fill: '#f1f5f9' }}
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.05)' }}
                    formatter={(value: any) => [formatUSD(Number(value)), 'Ingresos Brutos']}
                  />
                  <Bar dataKey="ingresosUSD" fill="#3b82f6" radius={[6, 6, 6, 6]} barSize={40} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400 text-sm font-bold">
                Aún no hay datos suficientes para graficar.
              </div>
            )}
          </div>
        </div>

        {/* Cuenta Receptora + Flujo */}
        <div className="lg:col-span-1 space-y-6 flex flex-col">
          {/* Tarjeta Banco Destino */}
          <div className="bg-gradient-to-br from-blue-50 to-white rounded-2xl border border-blue-100 p-6 shadow-sm relative overflow-hidden">
            <div className="absolute -right-6 -bottom-6 w-24 h-24 bg-blue-100/60 rounded-full blur-xl pointer-events-none"></div>
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2.5 bg-white rounded-xl border border-blue-100 shadow-sm"><Building size={20} className="text-blue-600"/></div>
                <div>
                  <p className="text-[10px] font-bold text-blue-500 uppercase tracking-widest">Cuenta Receptora</p>
                  <h3 className="font-bold text-slate-800 text-lg">{data.destinationBank?.bankName || 'Sin configurar'}</h3>
                </div>
              </div>

              <div className="bg-white/80 rounded-2xl p-4 border border-blue-100 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-slate-500">Terminación</span>
                  <span className="font-mono text-sm font-bold text-slate-700">**** {data.destinationBank?.last4 || '----'}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-slate-500">Moneda de Depósito</span>
                  <span className="font-bold text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-md">
                    {data.destinationBank?.currency ? data.destinationBank.currency.toUpperCase() : 'MXN'}
                  </span>
                </div>
                {data.destinationBank?.routingNumber && (
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-slate-500">Ruteo/CLABE</span>
                    <span className="font-mono text-xs text-slate-500">{data.destinationBank.routingNumber}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Diagrama del Flujo */}
          <div className="bg-white rounded-2xl border border-slate-100 p-6 flex-1 shadow-sm">
            <h3 className="font-black text-slate-800 mb-6 flex items-center gap-2">
              <Info className="text-blue-500" size={20}/> Flujo del Dinero
            </h3>
            <div className="relative pl-6 space-y-6 border-l-2 border-dashed border-slate-200 ml-4 pb-2">
              <div className="relative">
                <div className="absolute -left-[35px] top-0 w-8 h-8 rounded-full bg-blue-50 border-4 border-white flex items-center justify-center shadow-sm">
                  <UserCircle size={14} className="text-blue-600"/>
                </div>
                <h4 className="text-sm font-bold text-slate-800">1. Cobro en USD</h4>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">El cliente paga en Dólares. Stripe retiene el saldo de forma segura.</p>
              </div>
              <div className="relative">
                <div className="absolute -left-[35px] top-0 w-8 h-8 rounded-full bg-blue-50 border-4 border-white flex items-center justify-center shadow-sm">
                  <RefreshCcw size={14} className="text-blue-600"/>
                </div>
                <h4 className="text-sm font-bold text-slate-800">2. Conversión a MXN</h4>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">Al procesar el Payout, Stripe convierte a Pesos al tipo de cambio del día.</p>
              </div>
              <div className="relative">
                <div className="absolute -left-[35px] top-0 w-8 h-8 rounded-full bg-emerald-50 border-4 border-white flex items-center justify-center shadow-sm">
                  <Landmark size={14} className="text-emerald-600"/>
                </div>
                <h4 className="text-sm font-bold text-slate-800">3. Depósito SPEI</h4>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">El saldo entra automáticamente a tu cuenta bancaria.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 4. TABLA DE PAYOUTS DINÁMICA                                   */}
      {/* ============================================================== */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden mt-6">
        <div className="p-6 md:p-8 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
              <Landmark className="text-blue-500" size={20}/> Historial de Payouts (MXN)
            </h3>
            <p className="text-sm text-slate-500 mt-1">Liquidaciones que Stripe ha enviado a tu banco local.</p>
          </div>
          <a href="https://dashboard.stripe.com/payouts" target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm font-bold text-blue-600 hover:text-blue-800 bg-blue-50 px-4 py-2 rounded-xl transition-colors">
            Ver recibos <ArrowUpRight size={16}/>
          </a>
        </div>

        <div className="flex-1 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/60">
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Liquidación Neta</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Fecha Estimada</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">Estatus Bancario</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {!data.recentPayouts || data.recentPayouts.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-16 text-center">
                    <Activity className="mx-auto text-slate-300 mb-3" size={32} />
                    <p className="text-sm font-bold text-slate-500">Sin depósitos recientes</p>
                  </td>
                </tr>
              ) : (
                data.recentPayouts.map((payout) => (
                  <tr key={payout.id} className="hover:bg-blue-50/40 transition-colors group">
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100">
                          <DollarSign size={18} />
                        </div>
                        <div>
                          <p className="text-base font-black text-slate-800">{formatMXN(payout.amountMXN)}</p>
                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Deposita en {data.destinationBank?.last4 || '****'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-2 text-sm text-slate-600 font-medium">
                        <CalendarDays size={16} className="text-slate-400"/>
                        {formatDate(payout.arrivalDate)}
                      </div>
                    </td>
                    <td className="px-6 py-5 text-right">
                      {payout.status === 'paid' ? (
                        <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 text-xs font-bold px-3 py-1.5 rounded-full border border-emerald-100 shadow-sm">
                          <CheckCircle2 size={14}/> TRANSFERIDO
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-700 text-xs font-bold px-3 py-1.5 rounded-full border border-amber-100 shadow-sm">
                          <RefreshCcw size={14} className="animate-spin"/> EN PROCESO
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminMetodosPago;