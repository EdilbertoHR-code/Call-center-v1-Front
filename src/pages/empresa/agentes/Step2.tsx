import React, { useState, useEffect } from 'react';
import * as Icons from 'lucide-react';
import { BrainCircuit, Check, Loader2, AlertCircle, Zap, ChevronDown } from 'lucide-react';
import { api } from '../../../config/api';

interface Step2Props {
  form: any;
  setForm: React.Dispatch<React.SetStateAction<any>>;
}

export const Step2: React.FC<Step2Props> = ({ form, setForm }) => {
  const [modelosDisponibles, setModelosDisponibles] = useState<any[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorBackend, setErrorBackend] = useState(false);

  useEffect(() => {
    const cargarModelos = async () => {
      try {
        setCargando(true);
        setErrorBackend(false);
        const respuesta = await api.get('/modelos');
        const data = respuesta.data;
        setModelosDisponibles(data);

      
        if (!form.modelId && data.length > 0) {
          const m = data[0];
          setForm((prev: any) => ({ 
            ...prev, 
            modelId: m.id,
            modelProvider: m.provider || 'openai',
            vapiModelName: m.vapiModelName || m.id
          }));
        }
      } catch (error) {
        console.error('Error cargando modelos:', error);
        setErrorBackend(true);
      } finally {
        setCargando(false);
      }
    };

    cargarModelos();
  }, []);

  const modeloSeleccionado = modelosDisponibles.find((m) => m.id === form.modelId);

  const SelectedIcon =
    modeloSeleccionado && Icons[modeloSeleccionado.iconName as keyof typeof Icons]
      ? (Icons[modeloSeleccionado.iconName as keyof typeof Icons] as React.ElementType)
      : BrainCircuit;

  const handleModelChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const idSeleccionado = e.target.value;
    const m = modelosDisponibles.find(model => model.id === idSeleccionado);
    
    if (m) {
      setForm((prev: any) => ({ 
        ...prev, 
        modelId: idSeleccionado,
        modelProvider: m.provider || 'openai',
        vapiModelName: m.vapiModelName || idSeleccionado
      }));
    }
  };

  return (
    <div className="grid lg:grid-cols-2 gap-6 md:gap-10 animate-in slide-in-from-right-8 h-full">
      {/* Columna Izquierda: Selector */}
      <div className="space-y-6 md:space-y-8 flex flex-col h-full">
        <div>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-900 tracking-tighter">
            Cerebro del{' '}
            <span className="text-blue-600 relative">
              Agente
              <span className="absolute -bottom-1 left-0 w-full h-1 bg-blue-200 rounded-full"></span>
            </span>
          </h2>
          <p className="text-sm text-slate-500 mt-3 font-medium">
            Elige el modelo de IA que usará tu agente.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="modelo-select" className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Modelo activo
          </label>

          {cargando ? (
            <div className="flex items-center gap-2 p-3 border border-slate-200 rounded-xl bg-slate-50">
              <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />
              <span className="text-sm text-slate-500">Cargando modelos...</span>
            </div>
          ) : errorBackend ? (
            <div className="flex items-center gap-2 p-3 border border-red-200 rounded-xl bg-red-50">
              <AlertCircle className="w-4 h-4 text-red-500" />
              <span className="text-sm text-red-600">Error al cargar</span>
            </div>
          ) : (
            <div className="relative">
              <select
                id="modelo-select"
                value={form.modelId || ''}
                onChange={handleModelChange}
                className="w-full appearance-none bg-white border-2 border-slate-200 rounded-xl px-4 py-3 pr-10 text-slate-700 font-medium focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all cursor-pointer"
              >
                {modelosDisponibles.map((model) => (
                  <option key={model.id} value={model.id}>
                    {model.name} — {model.speed}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
            </div>
          )}

          {modeloSeleccionado && !cargando && !errorBackend && (
            <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
              <Check size={14} className="text-blue-600" />
              <span>
                Proveedor: <span className="font-bold text-slate-700 uppercase">{modeloSeleccionado.provider || 'OpenAI'}</span>
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Columna Derecha: Especificaciones */}
      <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl md:rounded-[2rem] p-6 md:p-8 text-white flex flex-col shadow-xl border border-slate-700 h-full">
        <div className="flex items-center justify-between mb-6">
          <span className="text-[10px] font-black text-blue-400 uppercase tracking-widest flex items-center gap-2">
            <BrainCircuit size={14} />
            Especificaciones
          </span>
          <Zap size={14} className="text-yellow-400" />
        </div>

        {modeloSeleccionado ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center space-y-6">
            <div className={`w-28 h-28 rounded-full bg-slate-800 border-4 border-slate-700 flex items-center justify-center shadow-2xl relative ${modeloSeleccionado.colorClass}`}>
              <SelectedIcon size={48} />
            </div>

            <div className="space-y-3">
              <h3 className="text-2xl font-bold text-white">{modeloSeleccionado.name}</h3>
              <span className="inline-block bg-blue-500/20 text-blue-300 border border-blue-500/30 px-3 py-1 rounded-full text-xs font-bold tracking-widest uppercase">
                Velocidad: {modeloSeleccionado.speed}
              </span>
              <p className="text-sm text-slate-400 max-w-sm mx-auto leading-relaxed mt-4">
                {modeloSeleccionado.desc}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center text-slate-500 text-sm">
            Selecciona un modelo para ver sus detalles.
          </div>
        )}
      </div>
    </div>
  );
};