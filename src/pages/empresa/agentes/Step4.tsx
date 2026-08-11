import React, { useEffect } from 'react';
import { AlertCircle, Clock, Calendar, CheckCircle2 } from 'lucide-react';

interface Step4Props {
  form: any;
  setForm: (form: any) => void;
  handleInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export const Step4: React.FC<Step4Props> = ({ form, setForm, handleInputChange }) => {
  const isCustomSchedule = form.schedule === 'Custom';
  
  // Valores por defecto si no existen
  const startTime = form.startTime || '09:00';
  const endTime = form.endTime || '18:00';

  // Asegurar que al cambiar a Custom se establezcan valores por defecto
  useEffect(() => {
    if (isCustomSchedule && (!form.startTime || !form.endTime)) {
      setForm({
        ...form,
        startTime: '09:00',
        endTime: '18:00'
      });
    }
  }, [isCustomSchedule, form, setForm]);

  const isTimeValid = (): boolean => {
    if (!isCustomSchedule) return true;
    return startTime < endTime;
  };

  const timeError = !isTimeValid() ? 'La hora de inicio debe ser anterior a la de fin' : null;

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Header más pequeño */}
      <div className="text-center">
       
        <h2 className="text-2xl md:text-3xl font-black text-slate-800 tracking-tight">
          Horario de <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">atención</span>
        </h2>
        <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
          Elige cuándo tu agente estará disponible
        </p>
      </div>

      {/* Tarjeta principal más compacta */}
      <div className="bg-white/80 backdrop-blur-sm border border-slate-200 rounded-2xl p-5 md:p-6 shadow-lg transition-all">
        
        {/* Selector de tipo de horario más pequeño */}
        <div className="flex bg-slate-100 p-1 rounded-xl w-full max-w-[240px] mx-auto mb-5">
          <button
            onClick={() => setForm({ ...form, schedule: '24/7' })}
            className={`flex-1 py-2 px-3 rounded-lg font-bold text-[10px] uppercase tracking-wider transition-all
              ${form.schedule === '24/7'
                ? 'bg-white text-blue-600 shadow-sm scale-105'
                : 'text-slate-500 hover:text-slate-800'
              }`}
          >
            24/7
          </button>
          <button
            onClick={() => setForm({ ...form, schedule: 'Custom' })}
            className={`flex-1 py-2 px-3 rounded-lg font-bold text-[10px] uppercase tracking-wider transition-all
              ${form.schedule === 'Custom'
                ? 'bg-white text-blue-600 shadow-sm scale-105'
                : 'text-slate-500 hover:text-slate-800'
              }`}
          >
            Personalizado
          </button>
        </div>

        {/* Contenido dinámico más compacto */}
        <div className="transition-all duration-300">
          {form.schedule === '24/7' ? (
            <div className="text-center py-3">
              <div className="w-14 h-14 bg-emerald-100 rounded-xl flex items-center justify-center mx-auto mb-2">
                <CheckCircle2 size={24} className="text-emerald-600" />
              </div>
              <h3 className="text-base font-bold text-slate-800 mb-1">Siempre activo</h3>
              <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
                El agente atenderá llamadas 24/7.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="text-center">
                <h3 className="text-sm font-bold text-slate-700 mb-0.5">Define tu horario</h3>
                <p className="text-[10px] text-slate-400">Horas en que el agente estará disponible</p>
              </div>

              {/* Selectores de hora más compactos */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-5">
                {/* Inicio */}
                <div className="w-full sm:w-36">
                  <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Inicio
                  </label>
                  <div className="relative">
                    <input
                      type="time"
                      name="startTime"
                      value={startTime}
                      onChange={handleInputChange}
                      className={`w-full px-3 py-2 bg-slate-50 border rounded-lg text-xs font-semibold text-slate-700 
                        focus:outline-none focus:ring-1 transition-all
                        ${timeError
                          ? 'border-red-300 focus:border-red-500 focus:ring-red-200'
                          : 'border-slate-200 focus:border-blue-400 focus:ring-blue-100'
                        }`}
                    />
                    <Clock size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400" />
                  </div>
                </div>

                {/* Separador simple */}
                <div className="hidden sm:block text-slate-400 font-bold text-xs">→</div>
                <div className="sm:hidden text-slate-400 font-bold text-[10px]">hasta</div>

                {/* Fin */}
                <div className="w-full sm:w-36">
                  <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Fin
                  </label>
                  <div className="relative">
                    <input
                      type="time"
                      name="endTime"
                      value={endTime}
                      onChange={handleInputChange}
                      className={`w-full px-3 py-2 bg-slate-50 border rounded-lg text-xs font-semibold text-slate-700 
                        focus:outline-none focus:ring-1 transition-all
                        ${timeError
                          ? 'border-red-300 focus:border-red-500 focus:ring-red-200'
                          : 'border-slate-200 focus:border-blue-400 focus:ring-blue-100'
                        }`}
                    />
                    <Clock size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400" />
                  </div>
                </div>
              </div>

              {/* Mensaje de error o éxito más pequeño */}
              {timeError ? (
                <div className="flex items-center justify-center gap-1.5 text-red-600 bg-red-50 p-2 rounded-lg">
                  <AlertCircle size={14} />
                  <span className="text-[10px] font-medium">{timeError}</span>
                </div>
              ) : (
                <div className="flex items-center justify-center gap-1.5 text-emerald-600 bg-emerald-50 p-2 rounded-lg">
                  <CheckCircle2 size={14} />
                  <span className="text-[10px] font-medium">
                    {startTime} — {endTime}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

   
      <div className="flex items-center gap-1.5 justify-center text-[9px] text-slate-400">
        <Calendar size={10} />
        <span>Zona horaria del agente: UTC-6</span>
      </div>
    </div>
  );
};