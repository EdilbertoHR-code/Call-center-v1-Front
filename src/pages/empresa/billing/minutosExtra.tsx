import React, { useState, useEffect } from 'react';
import {
  X, Zap, Clock, CreditCard, AlertTriangle, ArrowRight, Minus, Plus, Loader2
} from 'lucide-react';
import { api } from '../../../config/api';

interface TopUpMinutesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  companyId: string;
  minutesRemaining: number;
  minutesLimit: number;
  pricePerExtraMinute: number;
  minTopupMinutes: number; 
  currency?: string;
}

// Redujimos los pasos porque la redirección a Stripe reemplaza el "done"
type Step = 'select' | 'confirm' | 'redirecting' | 'error';

export const TopUpMinutesModal: React.FC<TopUpMinutesModalProps> = ({
  isOpen, onClose, onSuccess,
  companyId, minutesRemaining, minutesLimit,
  pricePerExtraMinute, minTopupMinutes, currency = 'MXN', 
}) => {
  const [step, setStep]           = useState<Step>('select');
  const [customMin, setCustomMin] = useState(1);
  const [errorMsg, setErrorMsg]   = useState('');

  const maxCompra = minTopupMinutes > 0 ? minTopupMinutes : 500; 

  useEffect(() => {
    if (isOpen) {
      setStep('select');
      setCustomMin(1); 
      setErrorMsg('');
    }
  }, [isOpen]);

  const fmtCurrency = (val: number, curr: string) =>
    new Intl.NumberFormat('es-MX', {
      style: 'currency', currency: curr,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val);

  const fmt = (val: number) => fmtCurrency(val, currency);

  const minutesToBuy   = customMin;
  const totalPagar     = parseFloat((minutesToBuy * pricePerExtraMinute).toFixed(2));
  
  const canProceed     = minutesToBuy >= 1;
  const minutesDespues = minutesRemaining + minutesToBuy;

  const pctUsed = minutesLimit > 0
    ? Math.min(((minutesLimit - minutesRemaining) / minutesLimit) * 100, 100)
    : 0;

  const isAgotado = minutesRemaining <= 0;
  const isCritico = !isAgotado && minutesRemaining < minutesLimit * 0.2;
  const stepValue = 1;

  const handleMinus = () => setCustomMin(prev => Math.max(1, prev - stepValue));
  const handlePlus = () => setCustomMin(prev => Math.min(maxCompra, prev + stepValue));

  // ── Confirmar compra (Crea sesión en Backend y redirige a Stripe) ──────────
  const handleConfirm = async () => {
    if (!canProceed) return;
    setStep('redirecting');
    
    try {
      const res = await api.post('/billing/create-topup-session', {
        companyId,
        minutes: minutesToBuy,
        amount: totalPagar,
        currency: currency,
      });

      if (res.data && res.data.url) {
        // En lugar de mostrar un "check" verde, saltamos a la página del banco
        window.location.href = res.data.url; 
      } else {
        throw new Error('No se recibió la URL de pago');
      }
      
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err?.response?.data?.error || 'Error al iniciar el pago con Stripe. Intenta de nuevo.');
      setStep('error');
    }
  };

  const handleClose = () => {
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm">
      <div
        className="bg-white w-full sm:max-w-[360px] rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col"
        style={{ maxHeight: '90vh' }}
      >
        
        {/* ENCABEZADO AZUL */}
        <div
          className="shrink-0 px-5 pt-4 pb-3"
          style={{ background: 'linear-gradient(135deg, #1d4ed8 0%, #2563eb 60%, #3b82f6 100%)' }}
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center">
                <Zap size={16} className="text-white" />
              </div>
              <div>
                <p className="font-bold text-white text-sm leading-tight">Agregar minutos</p>
                <p className="text-blue-200 text-[10px] mt-0.5">Pago seguro vía Stripe</p>
              </div>
            </div>
            {step !== 'redirecting' && (
              <button
                onClick={handleClose}
                className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
              >
                <X size={14} className="text-white" />
              </button>
            )}
          </div>

          {(step === 'select' || step === 'confirm') && (
            <div className="bg-white/10 border border-white/20 rounded-xl px-3 py-2 space-y-1.5">
              <div className="flex justify-between items-center">
                <span className="text-blue-100 text-[11px] flex items-center gap-1">
                  <Clock size={10} /> Restantes hoy
                </span>
                <span className={`text-[11px] font-bold ${
                  isAgotado ? 'text-rose-300' : isCritico ? 'text-amber-300' : 'text-white'
                }`}>
                  {minutesRemaining.toLocaleString()} / {minutesLimit.toLocaleString()}
                </span>
              </div>
              <div className="h-1 bg-white/20 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${
                    isAgotado ? 'bg-rose-400' : isCritico ? 'bg-amber-300' : 'bg-white'
                  }`}
                  style={{ width: `${pctUsed}%` }}
                />
              </div>
            </div>
          )}
        </div>

        <div className="overflow-y-auto flex-1">
          
          {/* PASO 1: SELECCIONAR MINUTOS */}
          {step === 'select' && (
            <div className="p-4 space-y-4">
              <div className="bg-[#f0f7ff] rounded-2xl border border-blue-100 p-4">
                <div className="flex items-center justify-between mb-4">
                  <button
                    onClick={handleMinus}
                    disabled={customMin <= 1}
                    className="w-10 h-10 bg-white rounded-xl border border-blue-200 flex items-center justify-center hover:bg-blue-50 text-blue-600 shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Minus size={18} />
                  </button>
                  <div className="text-center">
                    <p className="text-3xl font-black text-[#1d4ed8]">{customMin.toLocaleString()}</p>
                    <p className="text-xs font-medium text-blue-500 mt-0.5">minutos</p>
                  </div>
                  <button
                    onClick={handlePlus}
                    disabled={customMin >= maxCompra}
                    className="w-10 h-10 bg-white rounded-xl border border-blue-200 flex items-center justify-center hover:bg-blue-50 text-blue-600 shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Plus size={18} />
                  </button>
                </div>

                <input
                  type="range"
                  min={1}
                  max={maxCompra}
                  step={stepValue}
                  value={customMin}
                  onChange={e => setCustomMin(Number(e.target.value))}
                  className="w-full accent-blue-600 h-1.5 bg-blue-200 rounded-lg appearance-none cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-medium text-blue-400 mt-2">
                  <span>1 min</span>
                  <span>{maxCompra.toLocaleString()} min máx</span>
                </div>

                <div className="mt-4 pt-3 border-t border-blue-200 flex justify-between items-center">
                  <span className="text-xs text-[#1d4ed8]">
                    {customMin.toLocaleString()} × {currency} {pricePerExtraMinute.toFixed(2)}
                  </span>
                  <span className="text-lg font-black text-[#1d4ed8]">
                    {fmt(totalPagar)}
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-slate-900 text-sm font-bold">Total a pagar</span>
                  <span className="text-xl font-black text-slate-900">{fmt(totalPagar)}</span>
                </div>

                <button
                  onClick={() => canProceed && setStep('confirm')}
                  disabled={!canProceed}
                  className={`w-full py-3 rounded-xl text-sm font-bold tracking-wide transition-all flex items-center justify-center gap-2
                    ${canProceed
                      ? 'text-white hover:opacity-90 active:scale-[0.98] shadow-md shadow-blue-200'
                      : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    }`}
                  style={canProceed ? { background: 'linear-gradient(135deg, #1d4ed8, #3b82f6)' } : {}}
                >
                  Continuar <ArrowRight size={15} />
                </button>
              </div>
            </div>
          )}

          {/* PASO 2: RESUMEN ANTES DE SALTAR A STRIPE */}
          {step === 'confirm' && (
            <div className="p-4 space-y-4">
              <div className="text-center">
                <p className="font-bold text-slate-900">Confirmar compra</p>
                <p className="text-xs text-slate-400 mt-0.5">Serás redirigido a la pasarela de pago segura</p>
              </div>

              <div className="bg-slate-50 rounded-2xl border border-slate-200 overflow-hidden text-sm">
                <div className="px-4 py-3 border-b border-slate-100 flex justify-between items-center">
                  <span className="text-slate-500">Minutos a comprar</span>
                  <span className="font-bold text-slate-900">{minutesToBuy.toLocaleString()} min</span>
                </div>
                <div className="px-4 py-3 border-b border-slate-100 flex justify-between items-center">
                  <span className="text-slate-500">Saldo proyectado</span>
                  <span className="font-bold text-blue-600">{minutesDespues.toLocaleString()} min</span>
                </div>
                <div
                  className="flex justify-between px-4 py-3"
                  style={{ background: 'linear-gradient(135deg, #1d4ed8, #3b82f6)' }}
                >
                  <span className="font-bold text-white">Total a pagar</span>
                  <span className="font-bold text-white text-base">{fmt(totalPagar)}</span>
                </div>
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => setStep('select')}
                  className="flex-1 py-3 border-2 border-slate-200 rounded-xl text-sm font-semibold hover:bg-slate-50 transition-all text-slate-600"
                >
                  Atrás
                </button>
                <button
                  onClick={handleConfirm}
                  className="flex-1 py-3 text-white rounded-xl text-sm font-bold hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 shadow-md shadow-blue-200"
                  style={{ background: '#059669' }} // Verde para dar confianza
                >
                  <CreditCard size={15} /> Pagar {fmt(totalPagar)}
                </button>
              </div>
            </div>
          )}

          {/* PASO 3: REDIRIGIENDO (Pantalla de carga mientras Stripe genera el link) */}
          {step === 'redirecting' && (
            <div className="p-10 text-center space-y-4">
              <Loader2 size={40} className="animate-spin text-blue-600 mx-auto" />
              <div>
                <p className="font-bold text-slate-900">Conectando con Stripe...</p>
                <p className="text-xs text-slate-400 mt-1">Preparando entorno seguro de pago</p>
              </div>
            </div>
          )}

          {/* PASO 4: ERROR DE CONEXIÓN */}
          {step === 'error' && (
            <div className="p-6 text-center space-y-4">
              <div className="w-14 h-14 bg-rose-100 rounded-full flex items-center justify-center mx-auto">
                <AlertTriangle size={28} className="text-rose-600" />
              </div>
              <div>
                <p className="font-bold text-slate-900">Algo salió mal</p>
                <p className="text-xs text-slate-500 mt-1">{errorMsg}</p>
              </div>
              <div className="flex gap-2 mt-2">
                <button
                  onClick={handleClose}
                  className="flex-1 py-3 border-2 border-slate-200 rounded-xl text-sm font-semibold hover:bg-slate-50 transition-all text-slate-600"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => setStep('confirm')}
                  className="flex-1 py-3 text-white rounded-xl text-sm font-bold hover:opacity-90 transition-all"
                  style={{ background: 'linear-gradient(135deg, #1d4ed8, #3b82f6)' }}
                >
                  Reintentar
                </button>
              </div>
            </div>
          )}

        </div>
        <div className="h-4 shrink-0" />
      </div>
    </div>
  );
};

export default TopUpMinutesModal;