import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import {
  CreditCard, Zap, Clock, CheckCircle2, ArrowUpRight,
  AlertCircle, FileText, Download, Bot, ShieldCheck,
  Loader2, Sparkles, XCircle, BadgeCheck,
  Receipt, AlertTriangle, PhoneOutgoing, BarChart3,
  Trash2, HelpCircle, X, ChevronDown, ChevronUp,
  Building2, Crown, ArrowRight, UserPlus, Phone,
  RefreshCw, ArrowLeft, UserCheck
} from 'lucide-react';
import { api } from '../../../config/api';
import { TopUpMinutesModal } from './minutosExtra'

interface PlanLimits {
  maxAgents: number;
  maxMinutes: number;
  maxPhoneNumbers: number;
  maxConcurrentCalls: number;
  planPrice: number;
}

interface UsageGlobal {
  totalMinutesUsed: number;
  totalAgents: number;
  totalPhoneNumbers: number;
  sandboxMinutesUsed: number;
  sandboxMinutesLimit: number;
}

interface AgentBilling {
  id: string;
  name: string;
  phone: string;
  status: string;
  minutesUsed: number;
  callsCompleted: number;
  callsFailed: number;
  totalCalls: number;
  maxConcurrentCalls: number;
  sentimientos: { feliz: number; neutro: number; enojado: number };
}

interface PhoneNumberBilling {
  id: string;
  number: string;
  status: string;
  agentId: string | null;
  agentName: string;
  purchasedAt: string | null;
}

interface Invoice {
  id: string;
  date: string;
  dateISO: string;
  month: number;
  year: number;
  amount: number;
  currency: string;
  type: 'topup_minutes' | 'plan_purchase';
  planId: string | null;
  minutes: number | null;
  stripeSessionId: string | null;
  status: string;
  description: string;
  receiptUrl?: string | null;
}

interface BillingData {
  companyId: string | null;
  companyName: string | null;
  planId: string | null;
  planName: string | null;
  planDetails?: {
    id: string;
    name: string;
    price: number;
    currency: string;
    maxAgents: number;
    maxMinutes: number;
    maxLlamadas: number;
    pricePerExtraMinute: number;
    minTopupMinutes: number;
  } | null;
  subscriptionStatus: string | null;
  nextBillingDate: string | null;
  autoRenewActive: boolean;
  paymentProvider: string | null;
  limits: PlanLimits | null;
  usage: UsageGlobal;
  agents: AgentBilling[];
  phoneNumbers: PhoneNumberBilling[];
  invoices: Invoice[];
  paymentMethod: any | null;
  minutesUsed?: number;
  minutesLimit?: number;
  minutesRemaining?: number;
}

type BillingState = 'loading' | 'no-profile' | 'no-company' | 'no-plan' | 'expired' | 'active' | 'error';



const usePlans = () => {
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api.get('/billing/planes')
      .then(r => setPlans(r.data.data || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);
  return { plans, loading };
};

const useBillingData = (userId?: string) => {
  const [state, setState] = useState<BillingState>('loading');
  const [data, setData] = useState<BillingData | null>(null);
  const [error, setError] = useState<string | null>(null);


  const load = useCallback(async () => {
    if (!userId) return;
    setState('loading');
    setError(null);
    try {
      const res = await api.get(`/billing/status?userId=${userId}`);
      const d: BillingData = res.data.data;
      setData(d);

      if (!d.companyId) setState('no-company');
      else if (!d.planId) setState('no-plan');
      else if (['expired', 'canceled'].includes(d.subscriptionStatus ?? '')) setState('expired');
      else setState('active');
    } catch (err: any) {
      if (err?.response?.status === 404) setState('no-company');
      else { setError('No se pudo cargar la información de facturación.'); setState('error'); }
    }
  }, [userId]);

  useEffect(() => { load(); }, [load]);
  return { state, data, error, refetch: load };
};



const LoadingView = () => (
  <div className="flex items-center justify-center min-h-[70vh]">
    <div className="text-center space-y-4">
      <div className="relative w-16 h-16 mx-auto">
        <div className="absolute inset-0 rounded-full border-4 border-slate-100" />
        <div className="absolute inset-0 rounded-full border-4 border-blue-600 border-t-transparent animate-spin" />
        <div className="absolute inset-2 rounded-full bg-blue-50 flex items-center justify-center">
          <CreditCard size={16} className="text-blue-600" />
        </div>
      </div>
      <p className="text-sm font-medium text-slate-600">Cargando facturación...</p>
    </div>
  </div>
);


const NoProfileView = ({ navigate }: { navigate: (p: string) => void }) => (
  <div className="max-w-md mx-auto px-4 py-20 animate-in fade-in duration-500">
    <div className="text-center space-y-6">
      <div className="w-20 h-20 bg-amber-50 border-2 border-amber-100 rounded-2xl flex items-center justify-center mx-auto">
        <UserCheck size={32} className="text-amber-500" />
      </div>
      <h2 className="text-2xl font-bold text-slate-900">Completa tu perfil</h2>
      <p className="text-sm text-slate-400">Necesitas completar tu perfil de usuario para acceder a la facturación.</p>
      <button onClick={() => navigate('/dashboard/perfil')} className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition-all shadow-md">
        <UserPlus size={18} /> Ir a mi perfil <ArrowRight size={16} />
      </button>
    </div>
  </div>
);


const NoCompanyView = ({ navigate }: { navigate: (p: string) => void }) => (
  <div className="max-w-md mx-auto px-4 py-16 animate-in fade-in duration-500">
    <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-lg space-y-6">
      <div className="flex items-center gap-4">
        <div className="w-14 h-14 bg-blue-600 rounded-xl flex items-center justify-center shadow-md">
          <Building2 size={24} className="text-white" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900">Registra tu empresa</h2>
          <p className="text-sm text-slate-400">Paso previo obligatorio</p>
        </div>
      </div>
      <div className="space-y-2">
        {[
          { n: 1, label: 'Registra datos de tu empresa' },
          { n: 2, label: 'Elige y activa tu plan' },
          { n: 3, label: 'Despliega agentes y automatiza' },
        ].map(s => (
          <div key={s.n} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
            <div className="w-7 h-7 bg-blue-600 text-white rounded-lg flex items-center justify-center font-bold text-xs shrink-0">{s.n}</div>
            <span className="text-sm font-medium text-slate-600">{s.label}</span>
          </div>
        ))}
      </div>
      <button onClick={() => navigate('/dashboard/perfil')} className="w-full py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition-all shadow-md flex items-center justify-center gap-2">
        <UserPlus size={18} /> Registrar empresa <ArrowRight size={16} />
      </button>
    </div>
  </div>
);


const ExpiredView = ({ onRenew }: { onRenew: () => void }) => (
  <div className="max-w-lg mx-auto px-4 py-20 animate-in fade-in duration-500">
    <div className="relative overflow-hidden bg-gradient-to-br from-rose-500 to-orange-500 rounded-2xl p-10 text-white text-center shadow-2xl">
      <div className="absolute -right-8 -top-8 opacity-10"><AlertTriangle size={160} /></div>
      <div className="relative z-10 space-y-5">
        <div className="w-16 h-16 bg-white/20 rounded-xl flex items-center justify-center mx-auto">
          <AlertTriangle size={32} className="text-white" />
        </div>
        <h2 className="text-3xl font-bold">Plan Vencido</h2>
        <p className="text-white/80 text-sm">Tu suscripción expiró. Renueva para reactivar tus agentes.</p>
        <button onClick={onRenew} className="inline-flex items-center gap-2 px-6 py-3 bg-white text-rose-600 rounded-xl font-medium hover:bg-rose-50 transition-all shadow-xl">
          <Crown size={18} /> Renovar ahora
        </button>
      </div>
    </div>
  </div>
);



const UsageBar = ({ label, used, limit, displayLimit, colorClass, icon, warnAt = 80 }: {
  label: string; used: number; limit: number;
  displayLimit: string; colorClass: string; icon: React.ReactNode;
  warnAt?: number;
}) => {
  const pct = limit > 0 ? Math.min((used / limit) * 100, 100) : 0;
  const hot = pct >= warnAt;
  return (
    <div className="group relative overflow-hidden rounded-xl bg-white border border-slate-100 p-4 hover:border-blue-200 hover:shadow-sm transition-all">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-slate-400">{icon}</span>
          <span className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</span>
        </div>
        {hot && <span className="text-xs font-medium text-rose-500 bg-rose-50 px-2 py-0.5 rounded-full">LÍMITE</span>}
      </div>
      <p className="text-xl font-bold text-slate-900 mb-2">
        {used % 1 !== 0 ? used.toFixed(1) : used}
        <span className="text-xs text-slate-300 font-normal ml-1">/ {displayLimit}</span>
      </p>
      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-1000 ease-out ${hot ? 'bg-rose-500' : colorClass}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};

// ─── HELP MODAL ───────────────────────────────────────────────────────────────
const HelpModal = ({ onClose }: { onClose: () => void }) => {
  const [open, setOpen] = useState<string | null>(null);
  const items = [
    {
      id: 'plan',
      title: '¿Cómo funciona mi suscripción?',
      icon: <Crown size={18} className="text-blue-500" />,
      body: 'Cada plan incluye una cantidad de minutos mensuales, agentes IA y llamadas simultáneas. El cobro se realiza de forma automática cada mes (ciclo de 30 días) usando el método de pago que hayas registrado en Stripe. Puedes cambiar de plan en cualquier momento y el cobro se ajusta proporcionalmente.',
      steps: [
        'Cada mes se renueva automáticamente tu plan',
        'Recibirás un recibo por correo electrónico tras cada pago',
        'El panel de facturación muestra tu consumo en tiempo real',
        'Puedes agregar minutos extra en cualquier momento si tu plan se queda corto'
      ]
    },
    {
      id: 'minutes',
      title: 'Minutos extra y límites',
      icon: <Zap size={18} className="text-amber-500" />,
      body: 'Si tu plan incluye 1000 minutos al mes y los superas, los agentes se pausan automáticamente para evitar cargos inesperados. Sin embargo, puedes comprar minutos extra (paquetes) que se suman al saldo actual. Una vez comprados, los minutos se acreditan al instante y los agentes se reactivan sin necesidad de intervención.',
      steps: [
        'Desde el panel de facturación haz clic en "Agregar minutos"',
        'Elige la cantidad que necesitas (mínimo 500 minutos)',
        'Completa el pago seguro con Stripe',
        'Los minutos se reflejan en el acto y los agentes continúan su trabajo'
      ]
    },
    {
      id: 'sandbox',
      title: 'Modo Sandbox / Demo',
      icon: <Sparkles size={18} className="text-purple-500" />,
      body: 'Si aún no has comprado un plan, puedes probar la plataforma con el modo sandbox. Dispondrás de 10 minutos de prueba, una llamada real incluida y acceso a todas las funcionalidades sin límite de agentes. Al consumir los minutos o la llamada real, la demo se bloquea y deberás adquirir un plan para continuar.',
      steps: [
        'Registra tu empresa y accede al dashboard',
        'Prueba la creación de agentes y llamadas',
        'Al usar los minutos de prueba, recibirás notificaciones',
        'Cuando se agoten, el sistema te invitará a contratar un plan'
      ]
    },
    {
      id: 'cancel',
      title: 'Cancelar o reactivar suscripción',
      icon: <Trash2 size={18} className="text-rose-500" />,
      body: 'Puedes desactivar la renovación automática en cualquier momento. El servicio seguirá activo hasta el final del período facturado. Si cambias de opinión, puedes reactivar el cobro automático desde el mismo panel sin necesidad de volver a ingresar datos de pago.',
      steps: [
        'Ve a "Cobro Automático" en el panel de facturación',
        'Clic en "Cancelar" (desactivar renovación) o "Reactivar"',
        'Si cancelas, confirma la razón (opcional)',
        'Recibirás un correo de confirmación con la nueva fecha de expiración'
      ]
    },
    {
      id: 'changePlan',
      title: 'Cambiar de plan',
      icon: <ArrowUpRight size={18} className="text-blue-500" />,
      body: 'Puedes cambiar a un plan superior o inferior en cualquier momento. El costo se ajusta de forma prorrateada: si pasas a un plan más caro, se te cobra la diferencia proporcional al tiempo restante. Si bajas de plan, se te acredita saldo a favor para futuros pagos.',
      steps: [
        'Haz clic en "Ver Planes"',
        'Selecciona el plan que deseas',
        'Confirma el cambio',
        'Se generará un recibo ajustado y el nuevo plan se activa al instante'
      ]
    },
    {
      id: 'payment',
      title: 'Métodos de pago y facturación',
      icon: <CreditCard size={18} className="text-green-500" />,
      body: 'Aceptamos tarjetas de crédito/débito VISA, Mastercard y AMEX a través de Stripe. Todos los datos bancarios se manejan de forma encriptada; no almacenamos números completos. Cada pago genera un recibo descargable en PDF y también se puede exportar un historial en CSV desde el panel.',
      steps: [
        'Desde el panel de facturación ve a "Método de Pago"',
        'Agrega o actualiza tu tarjeta',
        'El sistema guarda los datos de forma segura con Stripe',
        'Cada transacción genera un recibo que puedes descargar'
      ]
    }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-xl w-full max-h-[88vh] overflow-hidden shadow-2xl flex flex-col animate-in zoom-in-95 duration-300">
        <div className="flex items-center justify-between px-7 py-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-50 rounded-2xl flex items-center justify-center">
              <HelpCircle size={20} className="text-blue-600" />
            </div>
            <h2 className="text-lg font-black text-slate-900">Centro de Ayuda</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
            <X size={18} className="text-slate-400" />
          </button>
        </div>
        <div className="overflow-y-auto flex-1 p-6 space-y-2">
          {items.map(item => (
            <div key={item.id} className="border border-slate-100 rounded-2xl overflow-hidden hover:border-blue-200 transition-colors">
              <button
                onClick={() => setOpen(open === item.id ? null : item.id)}
                className="w-full px-5 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-slate-100 rounded-xl flex items-center justify-center shrink-0">
                    {item.icon}
                  </div>
                  <span className="font-black text-slate-800 text-sm text-left">{item.title}</span>
                </div>
                {open === item.id ? (
                  <ChevronUp size={16} className="text-slate-400 shrink-0" />
                ) : (
                  <ChevronDown size={16} className="text-slate-400 shrink-0" />
                )}
              </button>
              {open === item.id && (
                <div className="px-5 pb-5 space-y-3 border-t border-slate-100 bg-slate-50/60">
                  <p className="text-sm text-slate-600 pt-3 leading-relaxed">{item.body}</p>
                  <ol className="space-y-1.5">
                    {item.steps.map((s, idx) => (
                      <li key={idx} className="flex items-center gap-2.5 text-sm">
                        <span className="w-5 h-5 bg-blue-100 text-blue-600 rounded-full text-[10px] font-black flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <span className="text-slate-600">{s}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="px-6 py-4 border-t border-slate-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2.5 bg-blue-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-blue-700 transition-all"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};


// ─── CANCEL MODAL ─────────────────────────────────────────────────────────────
const CancelModal = ({
  isOpen, onClose, nextBillingDate, onConfirm
}: {
  isOpen: boolean; onClose: () => void;
  nextBillingDate: string | null; onConfirm: () => Promise<void>;
}) => {
  const [step, setStep] = useState<'form' | 'done'>('form');
  const [reason, setReason] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  if (!isOpen) return null;

  const handleCancel = async () => {
    setIsProcessing(true);
    await onConfirm();
    setIsProcessing(false);
    setStep('done');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-sm w-full p-8 shadow-2xl animate-in zoom-in-95 duration-300">
        {step === 'form' ? (
          <div className="space-y-5">
            <div className="w-14 h-14 bg-amber-100 rounded-2xl flex items-center justify-center mx-auto">
              <AlertTriangle size={28} className="text-amber-600" />
            </div>
            <div className="text-center">
              <h3 className="text-lg font-black text-slate-900">¿Desactivar cobro automático?</h3>
              {nextBillingDate && (
                <p className="text-sm text-slate-400 mt-1">
                  Tendrás servicio activo hasta el <span className="font-black text-slate-700">{nextBillingDate}</span>
                </p>
              )}
            </div>
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1.5">Motivo (Opcional)</label>
              <select value={reason} onChange={e => setReason(e.target.value)} className="w-full p-3.5 border border-slate-200 rounded-xl font-bold text-sm outline-none focus:border-blue-400 transition-colors">
                <option value="">Selecciona una razón...</option>
                <option value="precio">Precio muy alto</option>
                <option value="no_uso">No lo estoy usando</option>
                <option value="otro">Otro</option>
              </select>
            </div>
            <div className="flex gap-2">
              <button onClick={onClose} disabled={isProcessing} className="flex-1 py-3 border border-slate-200 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-slate-50 transition-all disabled:opacity-50">
                Mantener
              </button>
              <button onClick={handleCancel} disabled={isProcessing} className="flex-1 py-3 bg-rose-600 text-white rounded-xl font-black text-xs uppercase tracking-widest hover:bg-rose-700 transition-all flex justify-center items-center gap-2 disabled:opacity-70">
                {isProcessing ? <Loader2 size={14} className="animate-spin" /> : 'Desactivar'}
              </button>
            </div>
          </div>
        ) : (
          <div className="text-center space-y-4 py-4">
            <div className="w-14 h-14 bg-emerald-100 rounded-2xl flex items-center justify-center mx-auto">
              <CheckCircle2 size={28} className="text-emerald-600" />
            </div>
            <div>
              <p className="font-black text-slate-900">Suscripción Desactivada</p>
              <p className="text-sm text-slate-400 mt-1">Ya no se te cobrará el próximo mes. Podrás reactivarla cuando quieras.</p>
            </div>
            <button onClick={() => { setStep('form'); setReason(''); onClose(); }} className="px-7 py-3 w-full bg-blue-600 text-white rounded-xl font-black text-xs uppercase tracking-widest hover:bg-blue-700 transition-all">
              Entendido
            </button>
          </div>
        )}
      </div>
    </div>
  );
};





const InvoicesPanel = ({ invoices }: { invoices: Invoice[] }) => {
  const [filterYear, setFilterYear] = useState<number | 'all'>('all');
  const [filterMonth, setFilterMonth] = useState<number | 'all'>('all');

  const years = [...new Set(invoices.map(i => i.year))].sort((a, b) => b - a);

  const MONTHS = [
    { v: 1, l: 'Enero' }, { v: 2, l: 'Febrero' }, { v: 3, l: 'Marzo' },
    { v: 4, l: 'Abril' }, { v: 5, l: 'Mayo' }, { v: 6, l: 'Junio' },
    { v: 7, l: 'Julio' }, { v: 8, l: 'Agosto' }, { v: 9, l: 'Septiembre' },
    { v: 10, l: 'Octubre' }, { v: 11, l: 'Noviembre' }, { v: 12, l: 'Diciembre' },
  ];

  const filtered = invoices.filter(inv => {
    if (filterYear !== 'all' && inv.year !== filterYear) return false;
    if (filterMonth !== 'all' && inv.month !== filterMonth) return false;
    return true;
  });

  const total = filtered.reduce((acc, inv) => acc + (inv.amount || 0), 0);
  const currency = filtered[0]?.currency || 'USD';

  const handleDownloadCSV = () => {
    const headers = ['Fecha', 'Descripción', 'Tipo', 'Monto', 'Moneda', 'Estado'];
    const rows = filtered.map(inv => [
      `"${inv.date}"`,
      `"${inv.description}"`,
      `"${inv.type === 'topup_minutes' ? 'Minutos Extra' : 'Plan Mensual'}"`,
      inv.amount.toFixed(2),
      inv.currency,
      '"Completado"',
    ]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const yLabel = filterYear !== 'all' ? String(filterYear) : 'todos';
    const mLabel = filterMonth !== 'all' ? String(filterMonth).padStart(2, '0') : 'todos';
    a.download = `recibos_${yLabel}_${mLabel}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-4">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center">
            <Receipt size={16} className="text-blue-600" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800">Recibos de Pago</h3>
            <p className="text-[10px] text-slate-400">{invoices.length} transacción{invoices.length !== 1 ? 'es' : ''}</p>
          </div>
        </div>
        {filtered.length > 0 && (
          <button
            onClick={handleDownloadCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-[11px] font-semibold transition-all"
          >
            <Download size={12} /> Exportar
          </button>
        )}
      </div>

      {/* Filtros */}
      {invoices.length > 0 && (
        <div className="flex gap-2">
          <select
            value={filterYear}
            onChange={e => setFilterYear(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            className="flex-1 text-[11px] border border-slate-200 rounded-lg px-2.5 py-2 outline-none focus:border-blue-400 bg-white font-medium text-slate-600 cursor-pointer"
          >
            <option value="all">Todos los años</option>
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <select
            value={filterMonth}
            onChange={e => setFilterMonth(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            className="flex-1 text-[11px] border border-slate-200 rounded-lg px-2.5 py-2 outline-none focus:border-blue-400 bg-white font-medium text-slate-600 cursor-pointer"
          >
            <option value="all">Todos los meses</option>
            {MONTHS.map(m => <option key={m.v} value={m.v}>{m.l}</option>)}
          </select>
        </div>
      )}

      {/* Lista */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 text-center border-2 border-dashed border-slate-100 rounded-xl">
          <div className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center mb-3">
            <FileText size={22} className="text-slate-300" />
          </div>
          <p className="text-sm font-semibold text-slate-400">
            {invoices.length === 0 ? 'Sin recibos aún' : 'Sin resultados'}
          </p>
          <p className="text-[11px] text-slate-300 mt-0.5">
            {invoices.length === 0 ? 'Aparecerán aquí tras tu primer pago' : 'Intenta con otro filtro'}
          </p>
        </div>
      ) : (
        <div className="space-y-2 max-h-72 overflow-y-auto pr-0.5">
          {filtered.map(inv => (
            <div
              key={inv.id}
              className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 hover:border-blue-100 hover:bg-blue-50/30 transition-all"
            >
              {/* Icono */}
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${inv.type === 'topup_minutes' ? 'bg-amber-50 text-amber-500' : 'bg-blue-50 text-blue-500'
                }`}>
                {inv.type === 'topup_minutes' ? <Zap size={15} /> : <Crown size={15} />}
              </div>

              {/* Descripción + fecha */}
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-slate-700 truncate">
                  {inv.description}
                </p>
                <p className="text-[10px] text-slate-400 truncate">{inv.date}</p>
              </div>

              {/* Monto */}
              <div className="text-right shrink-0 ml-auto">
                <p className="text-sm font-bold text-slate-800 whitespace-nowrap">
                  ${inv.amount.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                </p>
                <p className="text-[9px] text-slate-400 uppercase tracking-wide">{inv.currency}</p>
              </div>

              {/* Badge */}
              <span className="hidden sm:flex items-center gap-1 text-[10px] font-semibold text-emerald-600 bg-emerald-50 border border-emerald-100 px-2 py-1 rounded-full shrink-0 whitespace-nowrap">
                <CheckCircle2 size={10} /> Pagado
              </span>

              {/* Recibo */}
              {inv.receiptUrl ? (
                <a href={inv.receiptUrl} target="_blank" rel="noopener noreferrer"
                  className="w-7 h-7 flex items-center justify-center rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50 text-slate-400 hover:text-blue-600 transition-all shrink-0">
                  <FileText size={13} />
                </a>
              ) : (
                <div className="w-7 h-7 shrink-0" />
              )}
            </div>
          ))}
        </div>
      )}

      {/* Footer total */}
      {filtered.length > 0 && (
        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <span className="text-[11px] text-slate-400 font-medium">
            {filtered.length} recibo{filtered.length !== 1 ? 's' : ''}
          </span>
          <div className="flex items-baseline gap-1">
            <span className="text-xs text-slate-400 font-medium">Total</span>
            <span className="text-base font-bold text-slate-800">
              ${total.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            <span className="text-[10px] font-semibold text-slate-400">{currency}</span>
          </div>
        </div>
      )}
    </div>
  );
};



// ─── DOWNGRADE MODAL ─────────────────────────────────────────────────────────
const DowngradeModal = ({
  isOpen, onClose, debeEliminar, nuevoLimite, agentesActivos, onGoToAgents,
}: {
  isOpen: boolean; onClose: () => void;
  debeEliminar: number; nuevoLimite: number;
  agentesActivos: number; onGoToAgents: () => void;
}) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-sm w-full p-8 shadow-2xl animate-in zoom-in-95 duration-300 space-y-5">
        <div className="w-14 h-14 bg-amber-100 rounded-2xl flex items-center justify-center mx-auto">
          <AlertTriangle size={28} className="text-amber-600" />
        </div>
        <div className="text-center">
          <h3 className="text-lg font-black text-slate-900">Agentes de más</h3>
          <p className="text-sm text-slate-500 mt-2 leading-relaxed">
            Tienes <span className="font-bold text-slate-800">{agentesActivos}</span> agente(s) creados
            pero este plan solo permite <span className="font-bold text-slate-800">{nuevoLimite}</span>.
          </p>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-600">Agentes actuales</span>
            <span className="font-bold text-slate-800">{agentesActivos}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-600">Límite del nuevo plan</span>
            <span className="font-bold text-slate-800">{nuevoLimite}</span>
          </div>
          <div className="h-px bg-amber-200" />
          <div className="flex items-center justify-between text-sm">
            <span className="text-amber-700 font-semibold">Debes eliminar</span>
            <span className="font-black text-amber-700">{debeEliminar} agente(s)</span>
          </div>
        </div>
        <p className="text-xs text-slate-400 text-center leading-relaxed">
          Ve a la sección de Agentes, elimina los que ya no necesitas y vuelve aquí para completar el cambio de plan.
        </p>
        <div className="flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 py-3 border border-slate-200 rounded-xl text-xs font-black uppercase tracking-widest text-slate-600 hover:bg-slate-50 transition-all"
          >
            Cancelar
          </button>
          <button
            onClick={onGoToAgents}
            className="flex-1 py-3 bg-blue-600 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-blue-700 transition-all flex items-center justify-center gap-2"
          >
            <Bot size={14} /> Ir a Agentes
          </button>
        </div>
      </div>
    </div>
  );
};


// ─── PLANS VIEW ───────────────────────────────────────────────────────────────
const PlansView = ({ currentPlanId, onBack, billingData }: {
  currentPlanId?: string | null;
  onBack?: () => void;
  billingData?: BillingData | null;
}) => {
  const navigate = useNavigate();
  const { plans, loading } = usePlans();



  const minutesUsed = billingData?.minutesUsed ?? 0;
  const minutesLimit = billingData?.minutesLimit ?? 0;
  const minutesRemaining = billingData?.minutesRemaining ?? 0;
  const pctMinutes = minutesLimit > 0 ? Math.min((minutesUsed / minutesLimit) * 100, 100) : 0;
  const isHot = pctMinutes >= 60;
  const isMaxed = pctMinutes >= 100;


  const statusMap: Record<string, { label: string; cls: string; dot: string }> = {
    active: { label: 'Activo', cls: 'text-emerald-600 bg-emerald-50 border-emerald-200', dot: 'bg-emerald-500' },
    past_due: { label: 'Pago pendiente', cls: 'text-amber-600 bg-amber-50 border-amber-200', dot: 'bg-amber-500' },
    trialing: { label: 'En prueba', cls: 'text-blue-600 bg-blue-50 border-blue-200', dot: 'bg-blue-500' },
    expired: { label: 'Expirado', cls: 'text-rose-600 bg-rose-50 border-rose-200', dot: 'bg-rose-500' },
    canceled: { label: 'Cancelado', cls: 'text-rose-600 bg-rose-50 border-rose-200', dot: 'bg-rose-500' },
  };
  const currentStatus = billingData?.subscriptionStatus ?? 'active';
  const badgeInfo = statusMap[currentStatus] ?? statusMap.active;
  const isExpired = ['expired', 'canceled', 'past_due'].includes(currentStatus);
  const [showTopUp, setShowTopUp] = useState(false);
  const [processingPlan, setProcessingPlan] = useState<string | null>(null);
  const [showDowngrade, setShowDowngrade] = useState(false);
  const [downgradeInfo, setDowngradeInfo] = useState<{
    debeEliminar: number;
    nuevoLimite: number;
    agentesActivos: number;
  } | null>(null);

  const handleBuyPlan = async (planId: string) => {
    if (!billingData?.companyId) return alert("Falta registrar la empresa");
    setProcessingPlan(planId);
    try {
      const res = await api.post('/billing/create-plan-session', {
        companyId: billingData.companyId,
        planId,
      });
      if (res.data?.url) window.location.href = res.data.url;
    } catch (error: any) {
      if (error?.response?.data?.code === 'TOO_MANY_AGENTS') {
        const { debeEliminar, nuevoLimite, agentesActivos } = error.response.data;
        setDowngradeInfo({ debeEliminar, nuevoLimite, agentesActivos });
        setShowDowngrade(true);
      } else {
        alert("Error al iniciar la compra del plan");
      }
      setProcessingPlan(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-10 animate-in slide-in-from-bottom-6 duration-500">
      <header className="relative flex flex-col items-center text-center py-6 gap-3">
        {onBack && (
          <button onClick={onBack} className="absolute left-0 top-6 inline-flex items-center gap-1.5 text-[11px] font-black text-slate-400 uppercase tracking-widest hover:text-blue-600 transition-colors">
            <ArrowLeft size={13} /> Volver
          </button>
        )}
        <h1 className="text-3xl font-black text-slate-900 tracking-tighter leading-none">Planes & Consumo</h1>
      </header>

      {currentPlanId && billingData && minutesLimit > 0 && (
        <div className="relative overflow-hidden rounded-2xl border-2 border-slate-200 bg-white shadow-lg">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-500" />
          <div className="p-8">
            <div className="flex flex-col lg:flex-row justify-between gap-8">

              {/* LADO IZQUIERDO: Nombre del plan y estado */}
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-md">
                    <Crown size={18} className="text-white" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 font-medium">Plan actual</p>
                    <p className="text-xl font-bold text-slate-900">{billingData.planDetails?.name ?? billingData.planName ?? '—'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 mt-3 flex-wrap">
                  <span className={`text-xs font-medium px-3 py-1 rounded-full border flex items-center gap-1 ${badgeInfo.cls}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${badgeInfo.dot}`} /> {badgeInfo.label}
                  </span>
                  {billingData?.nextBillingDate && (
                    <span className="text-xs text-slate-400 bg-slate-100 px-3 py-1 rounded-full">
                      {isExpired ? 'Expiró el:' : 'Próx. cobro:'} {billingData.nextBillingDate}
                    </span>
                  )}
                </div>
              </div>

              {/* LADO DERECHO: Estadísticas O Mensaje de Expirado */}
              {isExpired ? (
                // ✅ SI ESTÁ EXPIRADO: Mostramos este mensaje y OCULTAMOS los minutos
                <div className="flex-1 max-w-md bg-rose-50 border border-rose-100 rounded-2xl p-5 flex items-start gap-4 shadow-sm">
                  <div className="p-2 bg-rose-100 rounded-xl text-rose-600 mt-0.5 shrink-0">
                    <AlertTriangle size={20} />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-rose-900 mb-1">Tu plan ha expirado</h4>
                    <p className="text-xs text-rose-700 leading-relaxed">
                      El ciclo de facturación ha terminado. Elige uno de los planes disponibles a continuación para reactivar tus agentes IA y obtener nuevos minutos.
                    </p>
                  </div>
                </div>
              ) : (
                // 🟢 SI ESTÁ ACTIVO: Mostramos los minutos normales
                <div className="flex gap-8 items-center flex-wrap">
                  {[
                    { label: 'Usados', value: minutesUsed.toFixed(1), unit: 'min', color: isHot ? 'text-rose-600' : 'text-blue-600' },
                    { label: 'Límite', value: minutesLimit.toLocaleString(), unit: 'min', color: 'text-slate-900' },
                    { label: 'Restantes', value: minutesRemaining.toFixed(1), unit: 'min', color: minutesRemaining < minutesLimit * 0.1 ? 'text-rose-600' : 'text-emerald-600' },
                  ].map((item, i, arr) => (
                    <React.Fragment key={item.label}>
                      <div className="text-center min-w-[80px]">
                        <p className={`text-3xl font-bold tracking-tight ${item.color}`}>{item.value}</p>
                        <p className="text-xs text-slate-400 font-medium mt-1">{item.label}</p>
                        <p className="text-xs text-slate-300">{item.unit}</p>
                      </div>
                      {i < arr.length - 1 && <div className="w-px h-12 bg-slate-200 hidden sm:block" />}
                    </React.Fragment>
                  ))}
                </div>
              )}
            </div>

            {/* BARRA DE PROGRESO INFERIOR: Solo se muestra si NO está expirado */}
            {!isExpired && (
              <div className="mt-6">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium text-slate-500">Consumo de minutos</span>
                  <span className={`text-sm font-medium ${isHot ? 'text-rose-500' : 'text-slate-400'}`}>{pctMinutes.toFixed(1)}%</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-1000 ease-out ${pctMinutes >= 80 ? 'bg-gradient-to-r from-rose-500 to-orange-500'
                      : pctMinutes >= 60 ? 'bg-gradient-to-r from-amber-400 to-orange-400'
                        : 'bg-gradient-to-r from-blue-500 to-violet-500'
                      }`}
                    style={{ width: `${pctMinutes}%` }}
                  />
                </div>
                {isMaxed ? (
                  <div className="mt-3 space-y-2">
                    <p className="text-sm text-rose-600 font-semibold flex items-center gap-1">
                      <AlertTriangle size={14} /> ¡Límite alcanzado! Tus agentes han sido pausados
                    </p>
                    <div className="bg-rose-50 border border-rose-200 rounded-xl px-4 py-2.5 flex items-start gap-2">
                      <span className="mt-0.5">🛑</span>
                      <p className="text-xs text-rose-700 leading-relaxed">
                        <span className="font-semibold">Agrega minutos extra</span> para reactivar tus agentes y retomar las llamadas de inmediato.
                      </p>
                    </div>
                  </div>
                ) : isHot ? (
                  <div className="mt-3 space-y-2">
                    <p className="text-sm text-rose-500 font-medium flex items-center gap-1">
                      <AlertTriangle size={14} /> Estás cerca del límite — considera adquirir minutos extra
                    </p>
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5 flex items-start gap-2">
                      <span className="text-emerald-500 mt-0.5">🤝</span>
                      <p className="text-xs text-emerald-700 leading-relaxed">
                        <span className="font-semibold">Sin cortes garantizados.</span> Si una llamada activa llega al límite, nosotros absorbemos esos segundos — tus clientes nunca escuchan un corte inesperado.
                      </p>
                    </div>
                  </div>
                ) : null}

                {/* Botón de recarga de minutos (solo si no está expirado) */}
                {minutesRemaining < minutesLimit * 0.2 && (
                  <button onClick={() => setShowTopUp(true)} className="mt-4 flex items-center gap-2 px-5 py-2.5 bg-amber-500 text-white rounded-xl text-sm font-semibold hover:bg-amber-600 transition-all shadow-md">
                    <Zap size={16} /> Agregar minutos
                  </button>
                )}
              </div>
            )}
          </div>
          <TopUpMinutesModal
            isOpen={showTopUp}
            onClose={() => setShowTopUp(false)}
            onSuccess={() => setShowTopUp(false)}
            companyId={billingData?.companyId ?? ''}
            pricePerExtraMinute={billingData?.planDetails?.pricePerExtraMinute ?? 0.5}
            minTopupMinutes={billingData?.planDetails?.minTopupMinutes ?? 500}
            minutesRemaining={minutesRemaining}
            minutesLimit={minutesLimit}
            currency={billingData?.planDetails?.currency ?? 'USD'}
          />
        </div>
      )}

      <div>
        <div className="flex items-center gap-3 mb-6">
          <div className="flex-1 h-px bg-slate-200" />
          <p className="text-sm font-medium text-slate-400">Planes disponibles</p>
          <div className="flex-1 h-px bg-slate-200" />
        </div>
        {loading ? (
          <div className="flex items-center justify-center py-16 gap-3">
            <Loader2 size={24} className="animate-spin text-blue-500" />
            <span className="text-sm text-slate-400">Cargando planes...</span>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {plans.map((plan, i) => {
              const isCurrent = plan.id === currentPlanId;
              // 👇 NUEVO: Verificamos si es tu plan actual Y además está activo
              const isCurrentlyActive = isCurrent && !isExpired;

              const isPopular = i === Math.floor(plans.length / 2);
              const isProcessing = processingPlan === plan.id;

              return (
                <div
                  key={plan.id}
                  className={`relative bg-white rounded-2xl border-2 p-6 flex flex-col transition-all duration-300
                    ${isCurrentlyActive ? 'border-emerald-400 shadow-lg'
                      : isPopular ? 'border-blue-400 shadow-md'
                        : 'border-slate-200 shadow-sm hover:border-blue-200 hover:shadow-md'}`}
                >
                  {/* Etiqueta Verde: Solo si lo tienes comprado Y está activo */}
                  {isCurrentlyActive && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-emerald-500 text-white text-xs font-semibold px-4 py-1 rounded-full flex items-center gap-1 shadow-md">
                      <BadgeCheck size={14} /> Plan Actual
                    </div>
                  )}

                  {/* Etiqueta Gris: Si es tu plan, pero ya caducó */}
                  {!isCurrentlyActive && isCurrent && isExpired && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-slate-500 text-white text-xs font-semibold px-4 py-1 rounded-full flex items-center gap-1 shadow-md">
                      <Clock size={14} /> Plan Anterior
                    </div>
                  )}

                  {/* Etiqueta Azul: Para el plan más popular (si no es el tuyo) */}
                  {!isCurrent && isPopular && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-blue-600 text-white text-xs font-semibold px-4 py-1 rounded-full flex items-center gap-1 shadow-md">
                      <Sparkles size={14} /> Más popular
                    </div>
                  )}

                  <div className="mt-4 mb-6">
                    <p className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-2">{plan.name}</p>
                    <div className="flex items-baseline gap-1 mb-1">
                      <span className="text-3xl font-bold text-slate-900">${plan.price.toLocaleString()}</span>
                      <span className="text-sm text-slate-400">/mes</span>
                    </div>
                  </div>

                  <div className="space-y-3 flex-1">
                    {[
                      { icon: <Bot size={14} className="text-blue-500" />, label: `${plan.maxAgents} Agente${plan.maxAgents > 1 ? 's' : ''} IA` },
                      { icon: <Clock size={14} className="text-emerald-500" />, label: `${plan.maxMinutes.toLocaleString()} minutos / mes` },
                      { icon: <PhoneOutgoing size={14} className="text-violet-500" />, label: `${plan.maxLlamadas} llamada${plan.maxLlamadas > 1 ? 's' : ''} simultánea${plan.maxLlamadas > 1 ? 's' : ''}` },
                      { icon: <ShieldCheck size={14} className="text-sky-500" />, label: 'Panel de analíticas incluido' },
                    ].map(f => (
                      <div key={f.label} className="flex items-center gap-3">
                        <div className="w-6 h-6 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0">{f.icon}</div>
                        <span className="text-sm text-slate-600">{f.label}</span>
                      </div>
                    ))}
                  </div>

                  {/* 👇 BOTÓN ACTUALIZADO 👇 */}
                  <button
                    disabled={isCurrentlyActive || processingPlan !== null}
                    onClick={() => handleBuyPlan(plan.id)}
                    className={`mt-6 py-3 rounded-xl text-center text-sm font-semibold transition-all flex items-center justify-center gap-2
                      ${isCurrentlyActive
                        ? 'bg-emerald-50 text-emerald-600 cursor-default border border-emerald-200'
                        : isProcessing
                          ? 'bg-blue-100 text-blue-500 cursor-not-allowed'
                          : processingPlan !== null
                            ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                            : 'bg-blue-600 text-white shadow-md hover:bg-blue-700 active:scale-95'}`}
                  >
                    {isCurrentlyActive ? (
                      <><BadgeCheck size={16} /> Tu Plan Actual</>
                    ) : isProcessing ? (
                      <><Loader2 size={16} className="animate-spin" /> Procesando...</>
                    ) : isCurrent && isExpired ? (
                      /* Si es el plan que tenía pero ya caducó, le decimos "Renovar" */
                      'Renovar Plan'
                    ) : (
                      'Adquirir Plan'
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <DowngradeModal
        isOpen={showDowngrade}
        onClose={() => setShowDowngrade(false)}
        debeEliminar={downgradeInfo?.debeEliminar ?? 0}
        nuevoLimite={downgradeInfo?.nuevoLimite ?? 0}
        agentesActivos={downgradeInfo?.agentesActivos ?? 0}
        onGoToAgents={() => {
          setShowDowngrade(false);
          navigate('/dashboard/agentes');
        }}
      />
    </div>
  );
};



// ─── ACTIVE BILLING VIEW ─────────────────────────────────────────────────────
const ActiveBillingView = ({ data, onChangePlan, refetch }: {
  data: BillingData; onChangePlan: () => void; refetch: () => void;
}) => {
  const [showCancel, setShowCancel] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [isToggling, setIsToggling] = useState(false);

  const limits: PlanLimits = data.limits ?? {
    maxAgents: 1, maxMinutes: 300, maxPhoneNumbers: 1, maxConcurrentCalls: 1, planPrice: 0,
  };

  const handleToggleAutoRenew = async (active: boolean) => {
    setIsToggling(true);
    try {
      await api.post('/billing/toggle-auto-renew', { companyId: data.companyId, active });
      refetch();
    } catch (error) {
      console.error(error);
      alert("Error al cambiar la configuración de cobro.");
    } finally {
      setIsToggling(false);
    }
  };

  const statusMap: Record<string, { label: string; cls: string; dot: string }> = {
    active: { label: 'Al día', cls: 'text-emerald-600 bg-emerald-50 border-emerald-200', dot: 'bg-emerald-500' },
    past_due: { label: 'Pago pendiente', cls: 'text-amber-600 bg-amber-50 border-amber-200', dot: 'bg-amber-500' },
    trialing: { label: 'En prueba', cls: 'text-blue-600 bg-blue-50 border-blue-200', dot: 'bg-blue-500' },
    expired: { label: 'Expirado', cls: 'text-rose-600 bg-rose-50 border-rose-200', dot: 'bg-rose-500' },
    canceled: { label: 'Cancelado', cls: 'text-rose-600 bg-rose-50 border-rose-200', dot: 'bg-rose-500' },
  };
  const ss = statusMap[data.subscriptionStatus ?? 'active'] ?? statusMap['active'];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-12 space-y-8 animate-in fade-in duration-500">

      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pt-4">
        <div>
          <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider mb-1">Panel de facturación</p>
          <h1 className="text-3xl md:text-4xl font-bold text-slate-900 tracking-tight">Facturación</h1>
          <p className="text-sm text-slate-500 mt-1 flex items-center gap-2">
            <ShieldCheck size={16} className="text-blue-500" />
            {data.companyName ?? 'Tu empresa'} · Pagos seguros vía Stripe
          </p>
        </div>
        <div className="flex flex-wrap gap-2 w-full md:w-auto">
          <button onClick={() => setShowHelp(true)} className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 text-slate-600 rounded-xl text-sm font-medium hover:bg-slate-50 hover:border-slate-300 transition-all shadow-sm">
            <HelpCircle size={18} /> Ayuda
          </button>
          <button onClick={refetch} className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium hover:bg-slate-50 hover:border-slate-300 transition-all shadow-sm" title="Actualizar">
            <RefreshCw size={18} />
          </button>
          <button onClick={onChangePlan} className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 transition-all shadow-md shadow-blue-200">
            Ver Planes <ArrowUpRight size={18} />
          </button>
        </div>
      </div>

      {/* Grid principal */}
      <div className="grid lg:grid-cols-12 gap-6">

        {/* Columna izquierda */}
        <div className="lg:col-span-8 space-y-6">

          {/* Resumen del plan */}
          <div className="relative overflow-hidden bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-all">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-blue-500" />
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <span className="bg-blue-600 text-white px-3 py-1 rounded-full text-xs font-semibold">{data.planName ?? 'Plan activo'}</span>
                  <span className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full border ${ss.cls}`}>
                    <span className={`w-2 h-2 rounded-full ${ss.dot}`} /> {ss.label}
                  </span>
                </div>
                <p className="text-2xl font-bold text-slate-900">{data.planDetails?.name ?? data.planName}</p>
                {data.nextBillingDate && <p className="text-sm text-slate-500 mt-1">Próximo cobro: {data.nextBillingDate}</p>}
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-2xl font-bold text-slate-900">{data.agents.reduce((a, ag) => a + ag.totalCalls, 0)}</p>
                  <p className="text-xs text-slate-500">Llamadas</p>
                </div>
                <div className="w-px h-10 bg-slate-200" />
                <div className="text-right">
                  <p className="text-2xl font-bold text-slate-900">{data.usage.totalMinutesUsed.toFixed(1)}</p>
                  <p className="text-xs text-slate-500">Min usados</p>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <UsageBar label="Minutos" used={data.usage.totalMinutesUsed} limit={limits.maxMinutes} displayLimit={limits.maxMinutes.toLocaleString()} colorClass="bg-blue-600" icon={<PhoneOutgoing size={18} />} warnAt={80} />
              <UsageBar label="Agentes" used={data.usage.totalAgents} limit={limits.maxAgents} displayLimit={String(limits.maxAgents)} colorClass="bg-violet-500" icon={<Bot size={18} />} warnAt={100} />
              <UsageBar label="Números" used={data.usage.totalPhoneNumbers} limit={limits.maxPhoneNumbers} displayLimit={String(limits.maxPhoneNumbers)} colorClass="bg-emerald-500" icon={<Phone size={18} />} warnAt={100} />
              <UsageBar label="Sandbox" used={data.usage.sandboxMinutesUsed} limit={data.usage.sandboxMinutesLimit} displayLimit={`${data.usage.sandboxMinutesLimit} min`} colorClass="bg-amber-500" icon={<Zap size={18} />} warnAt={80} />
            </div>
          </div>

          {/* Consumo por agente */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-all">
            <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-semibold text-slate-700 flex items-center gap-2">
                <BarChart3 size={20} className="text-blue-500" /> Consumo por Agente Activo
              </h4>
              <span className="text-xs text-slate-500 bg-slate-50 px-3 py-1 rounded-full">Máx. {limits.maxConcurrentCalls} simultáneas</span>
            </div>
            {data.agents.length === 0 ? (
              <div className="py-12 text-center">
                <Bot size={48} className="text-slate-200 mx-auto mb-3" />
                <p className="text-sm text-slate-400">Sin agentes creados aún.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {data.agents.map(agent => (
                  <div key={agent.id} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center gap-4 hover:bg-slate-50/50 transition-colors">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${agent.status === 'activo' ? 'bg-blue-100' : 'bg-slate-100'}`}>
                        <Bot size={20} className={agent.status === 'activo' ? 'text-blue-600' : 'text-slate-400'} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-slate-800">{agent.name}</span>
                          <span className={`text-xs px-2 py-0.5 rounded-full ${agent.status === 'activo' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                            {agent.status === 'activo' ? 'Activo' : 'Inactivo'}
                          </span>
                        </div>
                        <p className="text-sm text-slate-400 font-mono truncate">{agent.phone || '—'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 sm:gap-6 flex-wrap sm:flex-nowrap">
                      <div className="text-right min-w-[70px]">
                        <p className="font-semibold text-slate-800">{agent.minutesUsed}<span className="text-xs text-slate-400 ml-0.5">min</span></p>
                        <p className="text-xs text-slate-400">Minutos</p>
                      </div>
                      <div className="text-right min-w-[70px]">
                        <p className="font-semibold text-slate-800">{agent.totalCalls}</p>
                        <p className="text-xs text-slate-400">Llamadas</p>
                      </div>
                      <div className="flex gap-2">
                        <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded">✓{agent.callsCompleted}</span>
                        <span className="text-xs font-medium text-rose-600 bg-rose-50 px-2 py-1 rounded">✗{agent.callsFailed}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Cobro automático */}
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-slate-900 rounded-2xl px-6 py-5 text-white shadow-md">
            <div className="flex items-center gap-4">
              <div className={`p-3 rounded-xl ${data.autoRenewActive ? 'bg-blue-500/20 text-blue-400' : 'bg-rose-500/20 text-rose-400'}`}>
                {data.autoRenewActive ? <Clock size={24} /> : <XCircle size={24} />}
              </div>
              <div>
                <p className="font-semibold">Cobro Automático</p>
                {data.nextBillingDate && (
                  <p className="text-sm text-slate-400">
                    {data.autoRenewActive ? 'Próxima fecha:' : 'Activo hasta:'} {data.nextBillingDate}
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-slate-400">{data.autoRenewActive ? 'Activado' : 'Desactivado'}</span>
              {data.autoRenewActive ? (
                <button onClick={() => setShowCancel(true)} className="bg-white/10 hover:bg-white/20 border border-white/10 px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2">
                  <Trash2 size={18} /> Cancelar
                </button>
              ) : (
                <button onClick={() => handleToggleAutoRenew(true)} disabled={isToggling} className="bg-emerald-600 hover:bg-emerald-500 px-4 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 disabled:opacity-50">
                  {isToggling ? <Loader2 size={16} className="animate-spin" /> : <Zap size={16} />}
                  Reactivar Cobro
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Columna derecha */}
        <div className="lg:col-span-4 space-y-6">


          {/* ✅ RECIBOS — InvoicesPanel completo */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-all">
            <InvoicesPanel invoices={data.invoices} />
          </div>

        </div>
      </div>

      {/* Modales */}
      {showHelp && <HelpModal onClose={() => setShowHelp(false)} />}
      <CancelModal
        isOpen={showCancel}
        onClose={() => setShowCancel(false)}
        nextBillingDate={data.nextBillingDate}
        onConfirm={() => handleToggleAutoRenew(false)}
      />
    </div>
  );
};

// ─── SUCCESS MODAL ────────────────────────────────────────────────────────────
const SuccessModal = ({ isOpen, onClose, type }: {
  isOpen: boolean; onClose: () => void; type: 'plan' | 'minutes' | null;
}) => {
  if (!isOpen) return null;
  const isPlan = type === 'plan';
  const title = isPlan ? "¡Suscripción Exitosa!" : "¡Felicidades!";
  const message = isPlan
    ? "Tu nuevo plan ha sido activado. Ya puedes disfrutar de todos los beneficios."
    : "Tus minutos extra han sido adquiridos y acreditados a tu cuenta con éxito.";
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-sm w-full p-8 shadow-2xl animate-in zoom-in-95 duration-300 text-center space-y-5">
        <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto">
          <CheckCircle2 size={40} className="text-emerald-600" />
        </div>
        <div>
          <h3 className="text-2xl font-black text-slate-900">{title}</h3>
          <p className="text-slate-500 mt-2 leading-relaxed">{message}</p>
        </div>
        <button onClick={onClose} className="w-full py-3.5 bg-emerald-600 text-white rounded-xl font-bold text-sm hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200">
          ¡Excelente!
        </button>
      </div>
    </div>
  );
};

// ─── ROOT EXPORT ──────────────────────────────────────────────────────────────
export const ClientBillingPro = () => {
  const navigate = useNavigate();
  const { user, isLoaded } = useUser();
  const [showPlans, setShowPlans] = useState(false);
  const [verifyingPayment, setVerifyingPayment] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [paymentType, setPaymentType] = useState<'plan' | 'minutes' | null>(null);

  const userId: string | undefined = isLoaded && user?.id ? user.id : undefined;
  const { state, data, error, refetch } = useBillingData(userId);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const success = params.get('success');
    const canceled = params.get('canceled');
    const type = params.get('type') as 'plan' | 'minutes' | null;

    if (success === 'true') {
      setVerifyingPayment(true);
      setTimeout(() => {
        refetch();
        setVerifyingPayment(false);
        setPaymentType(type);
        setPaymentSuccess(true);
      }, 2000);
      window.history.replaceState({}, document.title, window.location.pathname);
    }
    if (canceled === 'true') {
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [refetch]);

  if (!isLoaded || verifyingPayment) return <LoadingView />;
  if (!user || !user.id) return <NoProfileView navigate={navigate} />;
  if (state === 'loading') return <LoadingView />;
  if (state === 'no-company') return <NoCompanyView navigate={navigate} />;

  if (state === 'no-plan' || showPlans) {
    return (
      <div className="p-3 sm:p-6">
        <PlansView
          currentPlanId={data?.planId}
          onBack={state === 'active' && showPlans ? () => setShowPlans(false) : undefined}
          billingData={data}
        />
      </div>
    );
  }

  if (state === 'expired') return <ExpiredView onRenew={() => setShowPlans(true)} />;


  if (state === 'error' || !data) {
    return (
      <div className="max-w-md mx-auto py-20 px-4 text-center space-y-5">
        <div className="w-14 h-14 bg-rose-50 rounded-2xl flex items-center justify-center mx-auto">
          <AlertCircle size={26} className="text-rose-500" />
        </div>
        <div>
          <p className="font-black text-slate-900">Error al cargar</p>
          <p className="text-sm text-slate-400 mt-1">{error ?? 'Intenta de nuevo.'}</p>
        </div>
        <button onClick={refetch} className="inline-flex items-center gap-2 px-7 py-3 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-blue-700 transition-all">
          <RefreshCw size={14} /> Reintentar
        </button>
      </div>
    );
  }

  return (
    <div className="p-3 sm:p-6">
      <ActiveBillingView data={data} onChangePlan={() => setShowPlans(true)} refetch={refetch} />
      <SuccessModal isOpen={paymentSuccess} onClose={() => setPaymentSuccess(false)} type={paymentType} />
    </div>
  );
};

export default ClientBillingPro;