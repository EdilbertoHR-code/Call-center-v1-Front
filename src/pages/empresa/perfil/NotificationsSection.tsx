import React, { useState, useEffect } from 'react';
import { Bell, ShieldCheck, X, Check, Loader2, MailCheck } from 'lucide-react';
import { toast } from 'sonner';
import { api } from "../../../config/api";

export const NotificationsSection = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEnabled, setIsEnabled] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);

 

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const response = await api.get('/users/profile');
        if (response.data?.personal) {
          setIsEnabled(!!response.data.personal.emailNotifications);
        }
      } catch (error) {
        console.error("Error al cargar configuración:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleToggleClick = () => {
    if (!isEnabled) {
      setIsModalOpen(true);
    } else {
      updateNotificationSettings(false);
    }
  };

  const updateNotificationSettings = async (value: boolean) => {
    try {
      setIsUpdating(true);
      
    
      await api.put('/users/profile/personal', {
        emailNotifications: value
      });

      setIsEnabled(value);
      setIsModalOpen(false);
      toast.success(value ? "Alertas activadas" : "Alertas desactivadas", {
        icon: value ? <Check className="text-emerald-500" /> : <Bell className="text-slate-400" />
      });
    } catch (error) {
      toast.error("Error de conexión");
    } finally {
      setIsUpdating(false);
    }
  };

  if (isLoading) {
    return (
      <div className="h-24 flex items-center justify-center bg-slate-50/50 rounded-[2rem] border border-dashed border-slate-200">
        <Loader2 className="animate-spin text-slate-300" size={20} />
      </div>
    );
  }

  return (
    <>
      <section className="bg-white border border-slate-100 rounded-[2.5rem] p-8 shadow-sm transition-all hover:shadow-md">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6 p-2">
          <div className="flex items-center gap-5">
            <div className={`relative p-4 rounded-[1.5rem] transition-all duration-500 ${isEnabled ? 'bg-blue-600 text-white shadow-lg shadow-blue-100' : 'bg-slate-100 text-slate-400'}`}>
              <Bell size={24} className={isEnabled ? 'animate-bounce' : ''} />
              {isEnabled && (
                <span className="absolute -top-1 -right-1 flex h-4 w-4">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-4 w-4 bg-blue-500 border-2 border-white"></span>
                </span>
              )}
            </div>
            <div>
              <h4 className="text-base font-black text-slate-800 tracking-tight">Notificaciones Inteligentes</h4>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Alertas críticas de agentes y créditos</p>
            </div>
          </div>

          <button 
            onClick={handleToggleClick}
            disabled={isUpdating}
            className={`group relative inline-flex h-9 w-16 items-center rounded-full transition-all duration-500 focus:outline-none ${isEnabled ? 'bg-blue-600' : 'bg-slate-200'}`}
          >
            <span className={`inline-block h-7 w-7 transform rounded-full bg-white shadow-lg transition-all duration-500 ease-in-out ${isEnabled ? 'translate-x-8' : 'translate-x-1'}`}>
              {isUpdating && <Loader2 size={12} className="animate-spin text-blue-600 m-auto mt-2" />}
            </span>
          </button>
        </div>
      </section>

      {/* MODAL REDISEÑADO: MÁS LIMPIO Y CONTEXTUAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/10 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-md rounded-[3rem] overflow-hidden shadow-[0_32px_64px_-12px_rgba(0,0,0,0.1)] border border-slate-100 animate-in zoom-in-95 slide-in-from-bottom-8 duration-500">
            <div className="relative p-10 flex flex-col items-center text-center">
              {/* Botón cerrar modal */}
              <button 
                onClick={() => setIsModalOpen(false)}
                className="absolute top-8 right-8 p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-full transition-colors"
              >
                <X size={20} />
              </button>

              <div className="w-20 h-20 bg-blue-50 text-blue-600 rounded-[2rem] flex items-center justify-center mb-8 rotate-3 shadow-inner">
                <MailCheck size={36} />
              </div>
              
              <h3 className="text-2xl font-black text-slate-800 mb-3 tracking-tight">¡Mantente al tanto!</h3>
              <p className="text-sm text-slate-500 font-medium leading-relaxed mb-10 px-4">
                ¿Quieres recibir alertas por correo cuando tus agentes de IA detecten una oportunidad o tu saldo de créditos sea bajo? Prometemos no enviarte spam.
              </p>

              <div className="grid grid-cols-2 gap-4 w-full">
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="px-6 py-4 rounded-2xl text-[11px] font-black uppercase text-slate-500 bg-slate-100 hover:bg-slate-200 transition-all active:scale-95"
                >
                  Después
                </button>
                <button
                  onClick={() => updateNotificationSettings(true)}
                  disabled={isUpdating}
                  className="px-6 py-4 rounded-2xl text-[11px] font-black uppercase text-white bg-slate-900 hover:bg-blue-600 shadow-xl shadow-slate-200 transition-all active:scale-95 flex items-center justify-center gap-2"
                >
                  {isUpdating ? <Loader2 className="animate-spin" size={14} /> : <Check size={14} />}
                  Activar ahora
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};