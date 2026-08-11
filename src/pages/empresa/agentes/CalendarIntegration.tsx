import React, { useState, useEffect } from 'react';
import { CalendarX, Loader2, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../../config/api';

/* SVG oficial de Google Calendar */
const GoogleCalendarIcon = ({ size = 22 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <rect x="1.5" y="3.5" width="21" height="18" rx="3.5" fill="white" stroke="#4285F4" strokeWidth="1.8" />
    <path d="M1.5 9.5H22.5" stroke="#4285F4" strokeWidth="1.8" />
    <rect x="1.5" y="3.5" width="8" height="2" rx="1" fill="#EA4335" />
    <rect x="10" y="3.5" width="6" height="2" fill="#FBBC04" />
    <rect x="16.5" y="3.5" width="6" height="2" rx="1" fill="#34A853" />
    <text x="12" y="19" textAnchor="middle" fill="#4285F4" fontSize="8.5" fontWeight="800" fontFamily="Arial, sans-serif">
      31
    </text>
  </svg>
);

export const CalendarIntegration: React.FC = () => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [isLoadingStatus, setIsLoadingStatus] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    const verifyStatus = async () => {
      try {
        const response = await api.get('/calendario/status');
        setIsConnected(response.data.isConnected);
      } catch (err) {
        console.error('Error verificando conexión de calendario');
      } finally {
        setIsLoadingStatus(false);
      }
    };

    if (searchParams.get('calendar') === 'success') {
      setIsConnected(true);
      toast.success('Google Calendar vinculado correctamente');
      searchParams.delete('calendar');
      setSearchParams(searchParams);
      setIsLoadingStatus(false);
    } else {
      verifyStatus();
    }
  }, [searchParams, setSearchParams]);

  const handleConnect = async () => {
    setIsProcessing(true);
    try {
      const response = await api.get(`/calendario/auth-url`);
      if (response.data?.url) window.location.href = response.data.url;
    } catch (error) {
      toast.error('Error al conectar con Google');
      setIsProcessing(false);
    }
  };

  const handleDisconnect = async () => {
    if (!window.confirm('¿Desactivar sincronización con Google Calendar?')) return;
    setIsProcessing(true);
    try {
      await api.delete(`/calendario/disconnect`);
      setIsConnected(false);
      toast.success('Sincronización desactivada');
    } catch (error) {
      toast.error('Error al desactivar');
    } finally {
      setIsProcessing(false);
    }
  };

  // Carga inicial
  if (isLoadingStatus) {
    return (
      <div className="w-8 h-8 bg-slate-100 rounded-lg animate-pulse" />
    );
  }

  return (
    <div className="w-full max-w-[220px] bg-white border border-slate-100 rounded-xl p-3 shadow-sm">
      {/* Título del apartado */}
      <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 mb-2 block">
        Integraciones
      </span>

      {/* Solo el icono de Google Calendar */}
      <div className="relative group/cal inline-block">
        {/* Puente invisible: extiende el área de hover hasta cubrir el tooltip */}
        <div className="absolute inset-0 bottom-[-60px] z-10 pointer-events-auto" />

        {/* Icono único */}
        <div className="relative z-20 p-1 rounded-lg cursor-default group-hover/cal:bg-slate-100 transition-colors">
          <GoogleCalendarIcon size={24} />
        </div>

        {/* Tooltip que aparece al hover sin desaparecer */}
        <div
          className="absolute left-0 top-full mt-2 z-20 w-60 opacity-0 invisible group-hover/cal:opacity-100 group-hover/cal:visible transition-all duration-200 pointer-events-none group-hover/cal:pointer-events-auto"
        >
          <div className="bg-white border border-slate-200 rounded-xl shadow-lg p-4">
            <div className="flex items-center gap-2 mb-3">
              <GoogleCalendarIcon size={20} />
              <div>
                <span className="text-sm font-bold text-slate-800 block">Google Calendar</span>
                <span className={`text-[10px] font-extrabold uppercase ${isConnected ? 'text-emerald-600' : 'text-slate-400'}`}>
                  {isConnected ? 'Activo' : 'Inactivo'}
                </span>
              </div>
            </div>
            <p className="text-xs text-slate-500 mb-3">
              {isConnected
                ? 'Tu IA agenda citas automáticamente en tu calendario.'
                : 'Permite que la IA reserve citas por ti sincronizando tu calendario.'}
            </p>
            {isConnected ? (
              <button
                onClick={handleDisconnect}
                disabled={isProcessing}
                className="flex items-center justify-center gap-1.5 w-full py-1.5 px-3 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors disabled:opacity-50"
              >
                {isProcessing ? <Loader2 size={12} className="animate-spin" /> : <CalendarX size={12} />}
                Desvincular
              </button>
            ) : (
              <button
                onClick={handleConnect}
                disabled={isProcessing}
                className="flex items-center justify-center gap-1.5 w-full py-1.5 px-3 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50"
              >
                {isProcessing ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle2 size={12} />}
                Conectar
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};