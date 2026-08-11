import React, { useEffect } from 'react';
import { Phone, Activity, MapPin, Globe, ChevronRight, PhoneCall, RefreshCw, PlusCircle, AlertCircle } from 'lucide-react';
import { MEXICAN_STATES } from './constants';

interface Step6Props {
  form: any;
  setForm: React.Dispatch<React.SetStateAction<any>>;
  handleInputChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  availablePhonesCount?: number;
  canCreateNewPhone?: boolean;
  isEditing?: boolean;
}

export const Step6: React.FC<Step6Props> = ({ form, setForm, handleInputChange, availablePhonesCount = 0, canCreateNewPhone = true }) => {
  const selectedState = MEXICAN_STATES.find(s => s.lada === form.state);
  const hasAvailablePhones = availablePhonesCount > 0;

  useEffect(() => {
    if (!hasAvailablePhones) {
      setForm((prev: any) => ({ ...prev, phoneMode: 'new' }));
    } else if (!form.phoneMode) {
      setForm((prev: any) => ({ ...prev, phoneMode: 'new' }));
    }
  }, [hasAvailablePhones]);

  const currentMode = form.phoneMode || 'new';

  return (
    <div className="space-y-8 animate-in slide-in-from-right-8 max-w-4xl mx-auto">
      {/* HEADER */}
      <div className="text-center space-y-2">
        <h2 className="text-3xl md:text-4xl font-bold text-slate-800 tracking-tight">
          Enlace <span className="text-blue-600">Telefónico</span>
        </h2>
        <p className="text-slate-500 text-sm md:text-base">
          {hasAvailablePhones
            ? 'Selecciona cómo deseas asignar el número telefónico para este agente.'
            : 'Configura la región para la nueva línea telefónica de tu agente.'}
        </p>
      </div>

      {/* SELECTOR DE MODO DE NÚMERO (Solo se muestra si hay números para reciclar) */}
      {hasAvailablePhones && (
        <div className="grid sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => setForm((prev: any) => ({ ...prev, phoneMode: 'new' }))}
            disabled={!canCreateNewPhone}
            className={`flex flex-col items-start p-5 rounded-2xl border-2 transition-all duration-300 text-left relative
    ${!canCreateNewPhone
                ? 'border-slate-100 bg-slate-50 opacity-50 cursor-not-allowed'
                : currentMode === 'new'
                  ? 'border-blue-500 bg-blue-50/50 shadow-md scale-[1.02]'
                  : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50'
              }`}
          >
            {!canCreateNewPhone && (
              <div className="absolute top-0 right-0 bg-rose-500 text-white text-[9px] font-black px-3 py-1 rounded-bl-lg uppercase tracking-widest">
                Límite del plan
              </div>
            )}
            <div className="flex items-center justify-between w-full mb-3">
              <div className={`p-2.5 rounded-xl ${currentMode === 'new' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                <PlusCircle size={20} />
              </div>
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center
                ${currentMode === 'new' ? 'border-blue-500' : 'border-slate-300'}`}>
                {currentMode === 'new' && <div className="w-2.5 h-2.5 bg-blue-500 rounded-full" />}
              </div>
            </div>
            <h3 className={`font-black text-lg ${!canCreateNewPhone ? 'text-slate-400' : currentMode === 'new' ? 'text-blue-900' : 'text-slate-700'}`}>
              Asignar Número Nuevo
            </h3>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              {!canCreateNewPhone
                ? 'Ya alcanzaste el límite de números de tu plan. Reutiliza uno disponible.'
                : 'Se generará una nueva línea exclusiva para este agente.'
              }
            </p>
          </button>


          <button
            type="button"
            onClick={() => setForm((prev: any) => ({ ...prev, phoneMode: 'reuse' }))}
            className={`flex flex-col items-start p-5 rounded-2xl border-2 transition-all duration-300 text-left relative overflow-hidden
              ${currentMode === 'reuse'
                ? 'border-emerald-500 bg-emerald-50/50 shadow-md scale-[1.02]'
                : 'border-slate-200 bg-white hover:border-emerald-300 hover:bg-slate-50'}`}
          >
            <div className="absolute top-0 right-0 bg-emerald-500 text-white text-[9px] font-black px-3 py-1 rounded-bl-lg uppercase tracking-widest">
              {availablePhonesCount} Disponible{availablePhonesCount > 1 ? 's' : ''}
            </div>
            <div className="flex items-center justify-between w-full mb-3">
              <div className={`p-2.5 rounded-xl ${currentMode === 'reuse' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                <RefreshCw size={20} />
              </div>
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center
                ${currentMode === 'reuse' ? 'border-emerald-500' : 'border-slate-300'}`}>
                {currentMode === 'reuse' && <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full" />}
              </div>
            </div>
            <h3 className={`font-black text-lg ${currentMode === 'reuse' ? 'text-emerald-900' : 'text-slate-700'}`}>
              Reutilizar Disponible
            </h3>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Asigna un número de un agente eliminado previamente. Evita cargos adicionales.
            </p>
          </button>
        </div>
      )}

      {/* MENSAJE SI NO HAY NÚMEROS (Opcional, para que quede claro) */}
      {!hasAvailablePhones && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-start gap-3">
          <AlertCircle size={18} className="text-blue-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-slate-700">Creación de línea nueva</p>
            <p className="text-xs text-slate-500 mt-0.5">Como no tienes líneas disponibles sin usar, el sistema aprovisionará un número nuevo para este agente basándose en tu selección geográfica.</p>
          </div>
        </div>
      )}

      {/* TARJETA PRINCIPAL (Solo se muestra si elige NUEVO) */}
      <div className={`transition-all duration-500 overflow-hidden ${currentMode === 'new' ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0'}`}>
        <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl md:rounded-3xl p-6 md:p-8 shadow-xl border border-slate-700 relative">
          <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-purple-500/10 rounded-full blur-3xl pointer-events-none"></div>

          <div className="relative z-10 grid md:grid-cols-2 gap-6 md:gap-8">
            <div className="space-y-6">
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-300 uppercase tracking-wider">
                  <Globe size={16} className="text-blue-400" />
                  Zona de cobertura (LADA)
                </label>
                <div className="relative group">
                  <select
                    name="state"
                    value={form.state}
                    onChange={handleInputChange}
                    className="w-full bg-slate-800/80 border-2 border-slate-700 focus:border-blue-500 p-4 rounded-xl font-medium text-white outline-none transition-all appearance-none cursor-pointer hover:border-slate-600 focus:ring-2 focus:ring-blue-500/20"
                  >
                    {MEXICAN_STATES.map(s => (
                      <option key={s.code} value={s.lada} className="bg-slate-800">
                        {s.label} (LADA {s.lada})
                      </option>
                    ))}
                  </select>
                  <ChevronRight className="absolute right-4 top-1/2 -translate-y-1/2 rotate-90 text-slate-400 group-hover:text-slate-300 transition-colors pointer-events-none" size={20} />
                </div>
              </div>

              <div className="bg-slate-800/50 rounded-xl p-5 border border-slate-700 flex gap-4 items-start">
                <div className="p-2 bg-blue-600/20 rounded-lg">
                  <Activity size={20} className="text-blue-400" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-white mb-1">Asignación dinámica</h4>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Al desplegar, el sistema reservará una nueva línea en la región seleccionada.
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-slate-800/60 rounded-xl p-6 border border-slate-700 flex flex-col items-center text-center relative overflow-hidden backdrop-blur-sm">
              <div className="absolute inset-0 bg-gradient-to-t from-blue-500/5 to-transparent pointer-events-none" />

              <div className="relative z-10 flex flex-col items-center">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center mb-4 shadow-lg">
                  <MapPin size={28} className="text-white" />
                </div>

                <p className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-1">
                  Región seleccionada
                </p>

                <p className="text-xl font-bold text-white mb-4">
                  {selectedState?.label || 'No seleccionada'}
                </p>

                <div className="flex items-center gap-2 bg-slate-900/80 px-4 py-2 rounded-full border border-slate-700">
                  <div className="flex gap-1">
                    <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse" />
                    <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse delay-150" />
                    <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse delay-300" />
                  </div>
                  <span className="text-xs font-medium text-blue-400">
                    Número por asignar
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MENSAJE CUANDO ELIGE REUTILIZAR */}
      {hasAvailablePhones && (
        <div className={`transition-all duration-500 overflow-hidden ${currentMode === 'reuse' ? 'max-h-[200px] opacity-100 mt-4' : 'max-h-0 opacity-0 mt-0'}`}>
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6 text-center relative">
            <RefreshCw size={32} className="text-emerald-500 mx-auto mb-3" />
            <h4 className="text-lg font-bold text-emerald-900 mb-1">Reutilización Activa</h4>
            <p className="text-sm text-emerald-700/80 max-w-md mx-auto">
              El sistema vinculará automáticamente uno de tus {availablePhonesCount} números huérfanos a este nuevo agente durante el despliegue.
            </p>
          </div>
        </div>
      )}

      <div className="text-center text-xs text-slate-400 flex items-center justify-center gap-1 mt-6">
        <Phone size={12} />
        <span>Una vez desplegado, el número exacto se mostrará en la tabla de configuración.</span>
      </div>
    </div>
  );
};