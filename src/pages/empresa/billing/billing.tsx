import React, { useState } from 'react';
import { 
  CreditCard, Zap, Users, Clock, CheckCircle2, 
  ArrowUpRight, Calendar, AlertCircle, FileText,
  Download, Bot, Plus, ShieldCheck, ArrowLeft, 
  Loader2, Sparkles, XCircle, CreditCard as CardIcon,
  BadgeCheck, Settings2, Receipt, AlertTriangle,
  Phone, PhoneOutgoing, BarChart3, Trash2, HelpCircle,
  X, Info, ChevronDown, ChevronUp, MessageCircle,
  ThumbsUp, ThumbsDown, Frown, Smile, Meh
} from 'lucide-react';

// --- CONFIGURACIÓN DE PLANES ---
const AVAILABLE_PLANS = [
  {
    name: "Plan Emprendedor",
    price: "39",
    desc: "La base ideal para automatizar tus primeras campañas.",
    features: ["1 Agente IA acento MX", "1 Número Local", "300 Minutos", "Soporte vía Email"],
    agentLimit: 1,
    minuteLimit: 300,
    color: "blue"
  },
  {
    name: "Plan Negocio Pro",
    price: "79",
    desc: "Fuerza de trabajo digital para ventas y cobranza a gran escala.",
    features: ["3 Agentes IA", "3 Números Locales", "1,000 Minutos", "Webhooks Avanzados & API"],
    agentLimit: 3,
    minuteLimit: 1000,
    color: "blue",
    popular: true
  },
  {
    name: "Plan Corporativo",
    price: "Custom",
    desc: "Solución a la medida con despliegue masivo y soporte dedicado.",
    features: ["Agentes Ilimitados", "Tarifa Elástica", "SLA 99.9%", "Soporte 24/7 VIP"],
    agentLimit: Infinity,
    minuteLimit: Infinity,
    color: "slate"
  }
];

// --- DATOS SIMULADOS DE AGENTES Y CONSUMO ---
const MOCK_AGENTS = [
  { id: 1, name: 'Elena Soporte', minutesUsed: 245, phone: '+52 55 1234 5678', status: 'Activo' },
  { id: 2, name: 'Carlos Ventas', minutesUsed: 535, phone: '+52 33 9876 5432', status: 'Activo' },
];

// --- COMPONENTE MODAL DE AYUDA MEJORADO ---
const HelpModal = ({ onClose }: { onClose: () => void }) => {
  const [expanded, setExpanded] = useState<string | null>(null);

  const helpItems = [
    {
      id: 'cancel',
      icon: <Trash2 className="text-rose-500" size={24} />,
      title: '¿Cómo cancelar mi suscripción?',
      content: 'Puedes cancelar la renovación automática en cualquier momento desde la sección "Cobro Automático". Al cancelar, tu servicio seguirá activo hasta el final del período facturado actual. No se realizarán más cargos después de esa fecha. Si cambias de opinión, puedes reactivar la suscripción antes de que termine el período.',
      steps: ['Ve a "Cobro Automático"', 'Haz clic en "Cancelar"', 'Confirma la cancelación', 'Recibirás un email de confirmación']
    },
    {
      id: 'change',
      icon: <ArrowUpRight className="text-blue-500" size={24} />,
      title: 'Cambiar de plan',
      content: 'Puedes cambiar a un plan superior o inferior en cualquier momento. El cambio será inmediato y el cobro se ajustará de forma proporcional al tiempo restante en tu ciclo de facturación actual.',
      steps: ['Haz clic en "Cambiar Plan"', 'Selecciona el nuevo plan', 'Confirma el cambio', 'Tu factura se ajustará automáticamente']
    },
    {
      id: 'payment',
      icon: <CreditCard className="text-purple-500" size={24} />,
      title: 'Métodos de pago',
      content: 'Aceptamos tarjetas de crédito/débito VISA, Mastercard y American Express a través de Stripe. Todos los datos son procesados de forma segura y no almacenamos información sensible.',
      steps: ['Ve a "Método de Pago"', 'Haz clic en "Actualizar Datos"', 'Ingresa tu nueva tarjeta', 'Los cambios se guardan automáticamente']
    },
    {
      id: 'reactivate',
      icon: <Zap className="text-amber-500" size={24} />,
      title: 'Reactivar después de cancelar',
      content: 'Si cancelaste y luego decides reactivar, simplemente ve a la sección "Cobro Automático" y haz clic en "Reactivar". Tu servicio se restablecerá y podrás seguir usando tus agentes sin pérdida de datos.',
      steps: ['Ve a "Cobro Automático"', 'Haz clic en "Reactivar"', 'Confirma la reactivación', 'El próximo cobro se programará']
    }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-[2.5rem] max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl animate-in slide-in-from-bottom-4 duration-500">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-slate-100 p-6 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600">
              <HelpCircle size={28} />
            </div>
            <h2 className="text-2xl font-black text-slate-900">Centro de Ayuda</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
            <X size={24} className="text-slate-400" />
          </button>
        </div>

        {/* Contenido */}
        <div className="p-8 space-y-4">
          {helpItems.map(item => (
            <div key={item.id} className="border border-slate-200 rounded-2xl overflow-hidden transition-all hover:shadow-md">
              <button
                onClick={() => setExpanded(expanded === item.id ? null : item.id)}
                className="w-full p-5 flex items-center justify-between bg-white hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center">
                    {item.icon}
                  </div>
                  <span className="font-black text-slate-800 text-left">{item.title}</span>
                </div>
                {expanded === item.id ? <ChevronUp size={20} className="text-slate-400" /> : <ChevronDown size={20} className="text-slate-400" />}
              </button>
              {expanded === item.id && (
                <div className="p-5 pt-0 border-t border-slate-100 bg-slate-50/50">
                  <p className="text-sm text-slate-600 mb-4">{item.content}</p>
                  <div className="bg-white p-4 rounded-xl border border-slate-200">
                    <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3">Pasos a seguir:</p>
                    <ol className="space-y-2">
                      {item.steps.map((step, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-sm">
                          <span className="w-5 h-5 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-[10px] font-black flex-shrink-0 mt-0.5">{idx+1}</span>
                          <span className="text-slate-700">{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              )}
            </div>
          ))}

          {/* Sección de feedback */}
          <div className="mt-8 p-6 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl border border-blue-100">
            <h4 className="font-black text-slate-800 text-sm mb-3 flex items-center gap-2">
              <MessageCircle size={18} className="text-blue-600" /> ¿Te fue útil esta información?
            </h4>
            <div className="flex gap-3">
              <button className="flex-1 bg-white py-3 rounded-xl border border-slate-200 font-black text-xs uppercase tracking-widest hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-600 transition-all flex items-center justify-center gap-2">
                <ThumbsUp size={16} /> Sí
              </button>
              <button className="flex-1 bg-white py-3 rounded-xl border border-slate-200 font-black text-xs uppercase tracking-widest hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600 transition-all flex items-center justify-center gap-2">
                <ThumbsDown size={16} /> No
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-white border-t border-slate-100 p-6 flex justify-end">
          <button
            onClick={onClose}
            className="px-8 py-3 bg-blue-600 text-white rounded-xl font-black text-xs uppercase tracking-widest hover:bg-blue-700 transition-all"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};

// --- MODAL DE CANCELACIÓN MEJORADO (con pasos y razones) ---
const CancelModal = ({ 
  isOpen, 
  onClose, 
  onConfirm,
  nextBilling,
  step,
  setStep
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  onConfirm: () => void;
  nextBilling: string;
  step: 'confirming' | 'cancelling' | 'cancelled' | 'idle';
  setStep: (step: 'confirming' | 'cancelling' | 'cancelled' | 'idle') => void;
}) => {
  const [reason, setReason] = useState('');
  const [feedback, setFeedback] = useState('');
  const [showFeedback, setShowFeedback] = useState(false);

  if (!isOpen) return null;

  const handleConfirm = () => {
    if (step === 'confirming' && reason) {
      setStep('cancelling');
      // Simular envío de feedback
      setTimeout(() => {
        onConfirm();
      }, 1500);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-[2rem] max-w-md w-full p-8 shadow-2xl animate-in zoom-in-95">
        {step === 'confirming' && (
          <>
            <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertTriangle size={32} className="text-amber-600" />
            </div>
            <h3 className="text-xl font-black text-slate-900 text-center mb-2">¿Cancelar renovación automática?</h3>
            <p className="text-sm text-slate-500 text-center mb-6">
              Tu suscripción seguirá activa hasta el <span className="font-black text-slate-700">{nextBilling}</span>. Después de esa fecha, no se renovará y tus agentes se desactivarán.
            </p>

            <div className="mb-6">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">
                ¿Por qué deseas cancelar? (opcional pero ayuda)
              </label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full p-4 border border-slate-200 rounded-xl font-bold text-sm outline-none focus:border-blue-400"
              >
                <option value="">Selecciona una razón...</option>
                <option value="precio">Precio muy alto</option>
                <option value="no_uso">No lo estoy usando</option>
                <option value="funcionalidades">Faltan funcionalidades</option>
                <option value="soporte">Problemas con el soporte</option>
                <option value="otro">Otro</option>
              </select>
            </div>

            {reason === 'otro' && (
              <div className="mb-6 animate-in slide-in-from-top-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">
                  Cuéntanos más
                </label>
                <textarea
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  rows={3}
                  className="w-full p-4 border border-slate-200 rounded-xl font-bold text-sm outline-none focus:border-blue-400"
                  placeholder="Tu opinión nos ayuda a mejorar..."
                />
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="flex-1 py-3 border border-slate-200 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-slate-50"
              >
                No, mantener
              </button>
              <button
                onClick={handleConfirm}
                disabled={!reason}
                className="flex-1 py-3 bg-rose-600 text-white rounded-xl font-black text-xs uppercase tracking-widest hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                Sí, cancelar
              </button>
            </div>
          </>
        )}

        {step === 'cancelling' && (
          <div className="text-center py-8">
            <Loader2 className="animate-spin text-rose-600 mx-auto mb-4" size={48} />
            <p className="font-black text-slate-900">Procesando cancelación...</p>
            <p className="text-xs text-slate-500 mt-2">Esto tomará unos segundos</p>
          </div>
        )}

        {step === 'cancelled' && (
          <div className="text-center py-8">
            <CheckCircle2 size={48} className="text-emerald-500 mx-auto mb-4" />
            <p className="font-black text-slate-900">Renovación cancelada</p>
            <p className="text-sm text-slate-500 mt-2">No se te harán cargos adicionales. Te enviaremos un email de confirmación.</p>
            <button
              onClick={onClose}
              className="mt-6 px-6 py-3 bg-blue-600 text-white rounded-xl font-black text-xs uppercase tracking-widest hover:bg-blue-700"
            >
              Cerrar
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// --- COMPONENTE PRINCIPAL ---
export const ClientBillingPro = () => {
  const [showPlans, setShowPlans] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [autoRenew, setAutoRenew] = useState(true);
  const [activePlan, setActivePlan] = useState("Plan Negocio Pro");
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [cancelStep, setCancelStep] = useState<'idle' | 'confirming' | 'cancelling' | 'cancelled'>('idle');
  const [showHelp, setShowHelp] = useState(false);

  // Simulación de compra
  const handleUpgrade = (planName: string) => {
    if (planName === activePlan) return;
    setIsProcessing(true);
    setTimeout(() => {
      setActivePlan(planName);
      setIsProcessing(false);
      setShowPlans(false);
      alert(`¡Plan actualizado con éxito a ${planName}!`);
    }, 2000);
  };

  // Datos del cliente
  const currentPlan = AVAILABLE_PLANS.find(p => p.name === activePlan) || AVAILABLE_PLANS[1];
  const clientData = {
    planId: "AF-PRO-8824",
    status: "Activo",
    nextBilling: "01 Mar, 2026",
    price: 79,
    minutes: { used: 780, total: currentPlan.minuteLimit === Infinity ? 99999 : currentPlan.minuteLimit },
    agents: { created: MOCK_AGENTS.length, limit: currentPlan.agentLimit === Infinity ? 999 : currentPlan.agentLimit },
    card: { brand: "VISA", last4: "8824", expiry: "08/28" }
  };

  const minPercentage = (clientData.minutes.used / clientData.minutes.total) * 100;
  const agentPercentage = (clientData.agents.created / clientData.agents.limit) * 100;

  // Lógica de cancelación
  const initiateCancel = () => {
    setCancelStep('confirming');
    setShowCancelConfirm(true);
  };

  const confirmCancel = () => {
    setCancelStep('cancelling');
    setTimeout(() => {
      setAutoRenew(false);
      setCancelStep('cancelled');
      // No cerramos automáticamente, dejamos que el usuario cierre con el botón
    }, 1500);
  };

  const closeCancelModal = () => {
    setShowCancelConfirm(false);
    setCancelStep('idle');
  };

  // --- VISTA 1: DASHBOARD DE FACTURACIÓN ---
  if (!showPlans) {
    return (
      <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500 p-2 pb-20">
        
        {/* HEADER */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h1 className="text-4xl font-black text-slate-900 tracking-tighter">Facturación</h1>
            <p className="text-slate-400 font-bold text-[10px] uppercase tracking-[0.2em] mt-2 flex items-center gap-2">
              <ShieldCheck size={14} className="text-blue-500"/> Suscripción Protegida por Stripe
            </p>
          </div>
          <div className="flex gap-3">
            <button 
              onClick={() => setShowHelp(true)}
              className="bg-white border border-slate-200 text-slate-600 px-6 py-3 rounded-2xl font-black text-xs uppercase hover:bg-slate-50 transition-all shadow-sm flex items-center gap-2"
            >
              <HelpCircle size={16} /> Ayuda
            </button>
            <button 
              onClick={() => setShowPlans(true)} 
              className="bg-blue-600 text-white px-8 py-3 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-blue-700 shadow-xl shadow-blue-100 flex items-center gap-2 transition-all active:scale-95"
            >
              Cambiar Plan <ArrowUpRight size={16} />
            </button>
          </div>
        </header>

        <div className="grid lg:grid-cols-12 gap-8">
          {/* SECCIÓN PRINCIPAL */}
          <div className="lg:col-span-8 space-y-8">
            
            {/* CARD DE PLAN ACTUAL */}
            <div className="bg-white border-2 border-slate-100 rounded-[3rem] p-10 shadow-xl shadow-slate-100/50 relative overflow-hidden group hover:shadow-2xl transition-all duration-300">
              <div className="absolute -right-4 -top-4 p-8 text-blue-600 opacity-[0.03] group-hover:rotate-12 group-hover:scale-110 transition-transform duration-700">
                <Zap size={200} />
              </div>
              
              <div className="relative z-10">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="bg-blue-600 text-white px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest">
                      {activePlan}
                    </span>
                    <h2 className="text-5xl font-black text-slate-900 mt-6 tracking-tighter leading-none">
                      ${clientData.price}.00<span className="text-xl text-slate-300 ml-2">/mes</span>
                    </h2>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Estado</p>
                    <p className="text-sm font-black text-emerald-500 flex items-center gap-2">
                       <BadgeCheck size={16}/> Sincronizado
                    </p>
                  </div>
                </div>

                <div className="mt-12 grid grid-cols-2 gap-4">
                  {/* Minutos */}
                  <div className="p-6 bg-slate-50 rounded-[2rem] border border-slate-100 hover:border-blue-200 transition-all hover:shadow-md">
                    <div className="flex justify-between items-center mb-3">
                      <p className="text-xs font-black text-slate-900 uppercase tracking-widest">Minutos</p>
                      <PhoneOutgoing size={18} className="text-blue-500" />
                    </div>
                    <p className="text-3xl font-black text-slate-900">
                      {clientData.minutes.used} <span className="text-sm text-slate-400">/ {clientData.minutes.total === 99999 ? '∞' : clientData.minutes.total}</span>
                    </p>
                    <div className="w-full bg-white h-2 rounded-full overflow-hidden mt-3 border border-slate-200">
                      <div 
                        className={`h-full rounded-full transition-all duration-1000 ${minPercentage > 80 ? 'bg-rose-500' : 'bg-blue-600'}`} 
                        style={{ width: `${Math.min(minPercentage, 100)}%` }} 
                      />
                    </div>
                  </div>
                  {/* Agentes */}
                  <div className="p-6 bg-slate-50 rounded-[2rem] border border-slate-100 hover:border-purple-200 transition-all hover:shadow-md">
                    <div className="flex justify-between items-center mb-3">
                      <p className="text-xs font-black text-slate-900 uppercase tracking-widest">Agentes</p>
                      <Bot size={18} className="text-purple-500" />
                    </div>
                    <p className="text-3xl font-black text-slate-900">
                      {clientData.agents.created} <span className="text-sm text-slate-400">/ {clientData.agents.limit === 999 ? '∞' : clientData.agents.limit}</span>
                    </p>
                    <div className="w-full bg-white h-2 rounded-full overflow-hidden mt-3 border border-slate-200">
                      <div 
                        className="h-full rounded-full bg-purple-500 transition-all duration-1000" 
                        style={{ width: `${Math.min(agentPercentage, 100)}%` }} 
                      />
                    </div>
                  </div>
                </div>

                {/* Resumen por agente */}
                <div className="mt-8 p-6 bg-slate-50 rounded-[2rem] border border-slate-100 hover:border-blue-200 transition-all hover:shadow-md">
                  <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <BarChart3 size={16} className="text-blue-500" /> Consumo por Agente
                  </h4>
                  <div className="space-y-3">
                    {MOCK_AGENTS.map(agent => (
                      <div key={agent.id} className="flex items-center justify-between p-3 bg-white rounded-xl border border-slate-100 hover:border-blue-200 transition-all hover:shadow-sm">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600">
                            <Bot size={16} />
                          </div>
                          <div>
                            <p className="font-black text-slate-800 text-sm">{agent.name}</p>
                            <p className="text-[9px] text-slate-400 font-mono">{agent.phone}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-black text-slate-900">{agent.minutesUsed} min</p>
                          <p className="text-[8px] text-slate-400 uppercase">usados</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* GESTIÓN DE AUTO-RENOVACIÓN */}
            <div className="bg-slate-900 rounded-[2.5rem] p-8 text-white flex flex-col md:flex-row justify-between items-center gap-6 shadow-2xl hover:shadow-3xl transition-all duration-300">
              <div className="flex items-center gap-4">
                <div className={`p-4 rounded-2xl transition-colors ${autoRenew ? 'bg-blue-600/20 text-blue-400' : 'bg-rose-600/20 text-rose-400'}`}>
                  {autoRenew ? <Clock size={24}/> : <XCircle size={24}/>}
                </div>
                <div>
                  <h4 className="font-black text-lg">Cobro Automático</h4>
                  <p className="text-slate-400 text-xs font-medium">Próxima fecha: {clientData.nextBilling}</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">{autoRenew ? 'Activado' : 'Cancelado'}</span>
                {autoRenew ? (
                  <button 
                    onClick={initiateCancel}
                    className="bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all border border-white/10 flex items-center gap-1.5"
                    title="Cancelar renovación automática"
                  >
                    <Trash2 size={12} /> Cancelar
                  </button>
                ) : (
                  <button 
                    onClick={() => setAutoRenew(true)}
                    className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all"
                  >
                    Reactivar
                  </button>
                )}
              </div>
            </div>

          </div>

          {/* COLUMNA LATERAL (PAYMENT & INVOICES) */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* MODO DE PAGO MASKED */}
            <div className="bg-white border border-slate-200 rounded-[2.5rem] p-8 shadow-sm hover:shadow-md transition-all">
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-8">Método de Pago</h3>
              <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-100 mb-6">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-12 h-8 bg-slate-900 rounded-lg flex items-center justify-center text-white font-black italic text-[9px]">{clientData.card.brand}</div>
                  <div>
                    <p className="font-black text-sm tracking-widest text-slate-800">•••• {clientData.card.last4}</p>
                    <p className="text-[9px] font-bold text-slate-400 uppercase">Exp: {clientData.card.expiry}</p>
                  </div>
                </div>
                <button className="w-full py-3 bg-white border border-slate-200 text-slate-600 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-50 hover:border-blue-200 hover:text-blue-600 transition-all">
                  Actualizar Datos
                </button>
              </div>
              <p className="text-[9px] text-slate-400 font-medium text-center">Tus datos están encriptados por Stripe. AgentFlow no almacena números de tarjeta completos.</p>
            </div>

            {/* HISTORIAL DE DESCARGAS */}
            <div className="bg-white border border-slate-200 rounded-[2.5rem] p-8 shadow-sm hover:shadow-md transition-all">
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
                <Receipt size={14} /> Recibos de Pago
              </h3>
              <div className="space-y-2">
                {[1, 2].map(i => (
                  <div key={i} className="flex justify-between items-center p-4 bg-slate-50/50 rounded-2xl hover:bg-slate-100 transition-all cursor-pointer group">
                    <div className="flex items-center gap-3">
                      <Download size={16} className="text-slate-400 group-hover:text-blue-600" />
                      <p className="text-[10px] font-black text-slate-700">Recibo_0{i}_2026.pdf</p>
                    </div>
                    <span className="text-[10px] font-bold text-slate-400">$79.00</span>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>

        {/* MODAL DE AYUDA MEJORADO */}
        {showHelp && <HelpModal onClose={() => setShowHelp(false)} />}

        {/* MODAL DE CANCELACIÓN MEJORADO */}
        <CancelModal
          isOpen={showCancelConfirm}
          onClose={closeCancelModal}
          onConfirm={confirmCancel}
          nextBilling={clientData.nextBilling}
          step={cancelStep}
          setStep={setCancelStep}
        />
      </div>
    );
  }

  // --- VISTA 2: ACTUALIZAR PLAN ---
  return (
    <div className="max-w-6xl mx-auto space-y-10 animate-in slide-in-from-bottom-8 duration-700 p-2 pb-20">
      <header className="text-center space-y-4">
        <button 
          onClick={() => setShowPlans(false)} 
          disabled={isProcessing}
          className="mx-auto flex items-center gap-2 text-slate-400 font-black text-[10px] uppercase tracking-widest hover:text-blue-600 transition-colors"
        >
          <ArrowLeft size={16} /> Volver a mi cuenta
        </button>
        <h1 className="text-5xl font-black text-slate-900 tracking-tighter leading-none">Impulsa tu <span className="text-blue-600">Crecimiento</span></h1>
        <p className="text-slate-500 font-medium italic">Selecciona la infraestructura de IA que mejor se adapte a tu volumen actual.</p>
      </header>

      {isProcessing && (
        <div className="fixed inset-0 z-50 bg-white/80 backdrop-blur-md flex flex-col items-center justify-center animate-in fade-in">
          <Loader2 className="text-blue-600 animate-spin mb-4" size={48} />
          <h3 className="text-xl font-black text-slate-900 uppercase tracking-widest">Procesando Pago Seguro...</h3>
          <p className="text-slate-500 text-sm font-bold mt-2">Conectando con la pasarela de Stripe</p>
        </div>
      )}

      <div className="grid md:grid-cols-3 gap-8 items-start">
        {AVAILABLE_PLANS.map((plan) => (
          <div key={plan.name} className={`bg-white p-8 rounded-[3.5rem] border-2 transition-all relative overflow-hidden flex flex-col min-h-[640px] hover:scale-105 duration-300 ${plan.popular ? 'border-blue-600 shadow-[0_20px_50px_rgba(37,99,235,0.15)] scale-105 z-10' : 'border-slate-100 shadow-sm hover:border-blue-200 hover:shadow-xl'}`}>
            {plan.popular && (
              <div className="absolute top-0 left-0 w-full bg-blue-600 text-white text-[9px] font-black uppercase py-2 tracking-[0.4em] flex items-center justify-center gap-2">
                <Sparkles size={12} fill="white"/> Selección Recomendada
              </div>
            )}
            
            <div className="mt-6">
              <h3 className="text-xl font-black text-slate-900">{plan.name}</h3>
              <div className="flex items-baseline mt-6 mb-6">
                <span className="text-5xl font-black text-slate-900 tracking-tighter">{plan.price === 'Custom' ? 'Custom' : `$${plan.price}`}</span>
                {plan.price !== 'Custom' && <span className="text-slate-400 font-bold ml-2 tracking-widest">/MES</span>}
              </div>
              <p className="text-xs text-slate-400 font-bold leading-relaxed border-l-4 border-blue-500 pl-4 py-2">
                {plan.desc}
              </p>
            </div>

            <div className="mt-12 space-y-5 flex-1">
              {plan.features.map(f => (
                <div key={f} className="flex items-center gap-3 group">
                  <div className="w-6 h-6 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                    <CheckCircle2 size={14} strokeWidth={3}/>
                  </div>
                  <span className="text-[11px] font-black text-slate-700 uppercase tracking-tight">{f}</span>
                </div>
              ))}
            </div>

            <button 
              onClick={() => handleUpgrade(plan.name)}
              className={`w-full py-5 rounded-[2rem] font-black text-[10px] uppercase tracking-[0.2em] mt-12 transition-all shadow-xl ${
                plan.name === activePlan 
                ? 'bg-emerald-500 text-white cursor-default shadow-emerald-200' 
                : 'bg-blue-600 text-white hover:bg-blue-700 shadow-blue-200 active:scale-95'
              }`}
            >
              {plan.name === activePlan ? (
                <span className="flex items-center justify-center gap-2"><BadgeCheck size={16}/> Plan Actual</span>
              ) : (
                `Suscribirme al ${plan.name.split(' ')[1]}`
              )}
            </button>
          </div>
        ))}
      </div>

      <footer className="bg-slate-50 p-8 rounded-[3rem] border border-slate-200 text-center max-w-2xl mx-auto shadow-inner hover:shadow-md transition-all">
        <h4 className="font-black text-slate-900 text-sm uppercase tracking-widest flex items-center justify-center gap-2 mb-2">
           <Settings2 size={16} className="text-blue-600"/> Personalización Enterprise
        </h4>
        <p className="text-[11px] text-slate-500 font-medium italic">
          Si tu empresa requiere más de 10,000 minutos o despliegues en servidores dedicados (On-Premise), contacta a nuestro equipo de ingeniería VIP.
        </p>
      </footer>
    </div>
  );
};

export default ClientBillingPro;