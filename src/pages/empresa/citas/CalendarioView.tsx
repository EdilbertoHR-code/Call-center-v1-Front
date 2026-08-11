import { useEffect, useState, useCallback } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import {
  RefreshCw,
  Calendar,
  Clock,
  Info,
  Circle,
  CalendarDays,
  Link as LinkIcon,
  ShieldCheck,
  Zap
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../../../config/api';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';

const EventLegend = () => (
  <div className="flex flex-wrap items-center gap-3 px-1 py-2">
    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
      <Circle size={10} className="fill-slate-400 text-slate-400" />
      Pasados
    </div>
    <div className="flex items-center gap-1.5 text-xs font-semibold text-red-600">
      <span className="relative flex h-2.5 w-2.5">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500" />
      </span>
      En curso
    </div>
    <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-600">
      <Circle size={10} className="fill-blue-500 text-blue-500" />
      Futuros
    </div>
    <span className="text-[10px] text-slate-400 flex items-center gap-1 sm:ml-auto mt-1 sm:mt-0">
      <Info size={12} />
      Toca un evento para detalles
    </span>
  </div>
);

export const CalendarioView = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  
  // 🔥 ESTADO DE CONEXIÓN A GOOGLE
  const [isConnected, setIsConnected] = useState<boolean | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);

  useEffect(() => {
    const checkScreen = () => setIsMobile(window.innerWidth < 640);
    checkScreen();
    window.addEventListener('resize', checkScreen);
    return () => window.removeEventListener('resize', checkScreen);
  }, []);

  const fetchEvents = async (showRefresh = false) => {
    if (showRefresh) setIsRefreshing(true);
    try {
      const response = await api.get('/calendario/eventos');
      setEvents(response.data);
      setIsConnected(true); // ✅ Hay datos = Está conectado
      if (showRefresh) toast.success('Calendario sincronizado');
    } catch (error: any) {
      // 🔥 DETECTAMOS SI EL BACKEND DICE QUE NO HAY TOKEN (Error 404)
      if (error.response && error.response.status === 404) {
        setIsConnected(false); // ❌ No está vinculado
      } else {
        console.error('Error al cargar eventos:', error);
        toast.error('Error al sincronizar con Google Calendar');
      }
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  // 🔥 FUNCIÓN PARA MANDAR A GOOGLE
  const handleConnectCalendar = async () => {
    setIsConnecting(true);
    try {
      const response = await api.get('/calendario/auth-url'); 
      if (response.data.url) {
        window.location.href = response.data.url; 
      }
    } catch (error) {
      toast.error('Ocurrió un error al intentar conectar con Google.');
      setIsConnecting(false);
    }
  };

  const handleEventClick = (info: any) => {
    const descripcion = info.event.extendedProps.description;
    toast(
      <div className="flex flex-col gap-2.5 w-full max-w-[280px] sm:max-w-sm">
        <div className="flex items-start gap-2">
          <div className="mt-0.5 p-1.5 bg-blue-100 rounded-lg shrink-0">
            <CalendarDays size={16} className="text-blue-700" />
          </div>
          <div className="min-w-0">
            <p className="font-bold text-slate-900 text-sm leading-tight break-words">
              {info.event.title}
            </p>
            <div className="flex items-center gap-1 mt-1 text-xs font-medium text-slate-500">
              <Clock size={12} />
              {info.event.start.toLocaleTimeString('es-MX', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </div>
          </div>
        </div>
        {descripcion && (
          <div className="p-3 bg-gradient-to-br from-blue-50 to-slate-50 rounded-xl text-[11px] sm:text-xs text-slate-700 whitespace-pre-wrap border border-blue-100/60 leading-relaxed shadow-sm">
            {descripcion}
          </div>
        )}
      </div>,
      {
        icon: null,
        duration: 10000,
      }
    );
  };

  const getEventClassNames = useCallback((arg: any) => {
    const now = new Date();
    const start = arg.event.start;
    const end = arg.event.end || start;
    if (start < now && end < now) return ['past-event'];
    if (start <= now && end >= now) return ['current-event'];
    if (start > now) return ['future-event'];
    return [];
  }, []);

  const headerToolbar = isMobile
    ? { left: 'prev,next', center: 'title', right: 'today' }
    : { left: 'prev,next today', center: 'title', right: 'dayGridMonth,timeGridWeek,timeGridDay' };

  const initialView = isMobile ? 'timeGridDay' : 'timeGridWeek';

  // 1. ESTADO DE CARGA (Skeletons / Spinners)
  if (loading) {
    return (
      <div className="flex items-center justify-center h-96 bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <LoadingSpinner size="lg" title="Preparando tu agenda" subtitle="Comprobando conexión con Google..." />
      </div>
    );
  }

  // 2. ESTADO DESCONECTADO (Muestra la tarjeta bonita)
  if (isConnected === false) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center transition-all">
        <div className="w-20 h-20 bg-blue-50 rounded-2xl flex items-center justify-center mb-6 ring-8 ring-blue-50/50">
          <CalendarDays size={40} className="text-blue-600" />
        </div>
        <h2 className="text-2xl font-bold text-slate-800 mb-3">Conecta tu Google Calendar</h2>
        <p className="text-slate-500 max-w-md mb-8 leading-relaxed">
          Para que tu Agente de IA pueda agendar citas automáticamente en llamadas, necesitamos permisos para organizar tu disponibilidad.
        </p>
        
        <div className="flex flex-col sm:flex-row gap-4 w-full justify-center max-w-lg mb-8">
          <div className="flex items-center gap-3 bg-slate-50 p-4 rounded-xl border border-slate-100 flex-1 text-left">
            <Zap className="text-amber-500 shrink-0" size={20} />
            <span className="text-sm font-medium text-slate-700">Agendamiento IA en tiempo real</span>
          </div>
          <div className="flex items-center gap-3 bg-slate-50 p-4 rounded-xl border border-slate-100 flex-1 text-left">
            <ShieldCheck className="text-emerald-500 shrink-0" size={20} />
            <span className="text-sm font-medium text-slate-700">Máxima seguridad y privacidad</span>
          </div>
        </div>

        <button
          onClick={handleConnectCalendar}
          disabled={isConnecting}
          className="flex items-center gap-3 px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold shadow-lg shadow-blue-600/20 transition-all active:scale-95 disabled:opacity-70"
        >
          {isConnecting ? (
            <RefreshCw size={20} className="animate-spin" />
          ) : (
            <LinkIcon size={20} />
          )}
          {isConnecting ? 'Conectando con Google...' : 'Vincular mi Calendario'}
        </button>
      </div>
    );
  }

  // 3. ESTADO CONECTADO (Muestra tu calendario chingón)
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden transition-all duration-300 hover:shadow-lg flex flex-col w-full">
      {/* --- Header --- */}
      <div className="relative px-4 sm:px-8 pt-5 pb-3 border-b border-slate-100 bg-gradient-to-b from-slate-50 to-white">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="p-2 sm:p-2.5 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-md shadow-blue-200/50 ring-1 ring-blue-100 shrink-0">
              <Calendar size={20} className="text-white sm:size-22" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-2xl font-bold text-slate-800 tracking-tight truncate">
                Agenda estratégica
              </h2>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="relative flex h-2.5 w-2.5 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                </span>
                <span className="text-xs font-semibold text-slate-500 tracking-wide truncate">
                  Sincronizado en tiempo real
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={() => fetchEvents(true)}
            disabled={isRefreshing}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 text-sm font-semibold text-slate-700 bg-white/90 backdrop-blur-sm border border-slate-200/80 rounded-xl shadow-sm hover:bg-slate-50 hover:border-slate-300 active:scale-95 transition-all disabled:opacity-60 disabled:cursor-not-allowed self-end sm:self-auto"
          >
            <RefreshCw size={16} className={`${isRefreshing ? 'animate-spin text-blue-600' : 'text-slate-500'}`} />
            <span className="hidden sm:inline">
              {isRefreshing ? 'Actualizando...' : 'Recargar'}
            </span>
          </button>
        </div>

        <div className="mt-3 pt-3 border-t border-slate-100">
          <EventLegend />
        </div>
      </div>

      {/* --- Cuerpo del calendario --- */}
      <div className="p-3 sm:p-6 bg-slate-50/30">
        <div className="rounded-xl border border-slate-200 shadow-inner bg-white overflow-hidden">
          <div className="h-[70vh] sm:h-[75vh] lg:h-[80vh] overflow-auto custom-scrollbar relative">
            <div className="min-w-[800px] w-full p-2">
              <FullCalendar
                plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
                initialView={initialView}
                headerToolbar={headerToolbar}
                events={events}
                locale="es"
                allDaySlot={false}
                height="auto"
                eventClick={handleEventClick}
                eventClassNames={getEventClassNames}
                nowIndicator={true}
                expandRows={true}
                stickyHeaderDates={true}
                dayMaxEvents={true}
                eventTimeFormat={{
                  hour: '2-digit',
                  minute: '2-digit',
                  meridiem: false,
                }}
                scrollTime={new Date().toTimeString().slice(0, 5)}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Estilos inyectados */}
      <style>{`
        /* ✨ Scrollbar mejorado para X y Y */
        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
          height: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #f1f5f9;
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }

        .fc .fc-toolbar-title {
          font-size: 1rem !important;
          font-weight: 700 !important;
          color: #0f172a;
          letter-spacing: -0.02em;
        }
        @media (min-width: 640px) {
          .fc .fc-toolbar-title {
            font-size: 1.15rem !important;
          }
        }

        .fc .fc-button {
          background: #ffffff !important;
          border: 1px solid #e2e8f0 !important;
          color: #475569 !important;
          font-weight: 600 !important;
          text-transform: capitalize !important;
          font-size: 0.75rem !important;
          padding: 0.4rem 0.8rem !important;
          border-radius: 0.7rem !important;
          box-shadow: 0 1px 2px rgba(0,0,0,0.03);
          transition: all 0.2s ease;
          white-space: nowrap;
        }
        .fc .fc-button:hover:not(:disabled) {
          background: #f8fafc !important;
          border-color: #cbd5e1 !important;
          color: #1e293b !important;
        }
        .fc .fc-button-active {
          background: #eff6ff !important;
          color: #2563eb !important;
          border-color: #bfdbfe !important;
        }
        .fc .fc-today-button {
          background: #f0fdf4 !important;
          color: #16a34a !important;
          border-color: #bbf7d0 !important;
        }

        .fc-v-event, .fc-h-event, .fc-daygrid-event {
          border: none !important;
          border-radius: 6px !important;
          padding: 3px 5px !important;
          box-shadow: 0 2px 4px rgba(0,0,0,0.05);
          transition: transform 0.15s ease, box-shadow 0.15s ease;
          cursor: pointer;
        }
        .fc-v-event:hover, .fc-h-event:hover, .fc-daygrid-event:hover {
          transform: translateY(-1px) scale(1.01);
          box-shadow: 0 4px 8px -2px rgba(0,0,0,0.1);
        }
        
        .fc-event-main {
          color: white !important;
          font-weight: 600;
          font-size: 0.7rem;
          line-height: 1.3;
        }
        .fc-event-time {
          font-weight: 500;
          opacity: 0.9;
        }

        /* Colores dinámicos */
        .past-event { background: #cbd5e1 !important; }
        .past-event:hover { background: #94a3b8 !important; }
        .current-event { background: #ef4444 !important; animation: pulse-glow 2.5s infinite; }
        .current-event:hover { background: #dc2626 !important; }
        .future-event { background: #3b82f6 !important; }
        .future-event:hover { background: #2563eb !important; }

        @keyframes pulse-glow {
          0%, 100% { box-shadow: 0 0 0 0 rgba(239,68,68,0.35); }
          50% { box-shadow: 0 0 0 4px rgba(239,68,68,0.05); }
        }

        .fc-theme-standard td, .fc-theme-standard th {
          border-color: #e2e8f0;
        }
        .fc-col-header-cell {
          padding: 8px 0;
          background: #f8fafc;
        }
        .fc-col-header-cell-cushion {
          color: #475569;
          font-size: 0.75rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.03em;
        }

        .fc-timegrid-now-indicator-line {
          border-color: #ef4444 !important;
          border-width: 2px;
          opacity: 0.8;
        }
        .fc-timegrid-now-indicator-arrow {
          border-color: #ef4444 !important;
          border-width: 5px;
        }

        @media (max-width: 480px) {
          .fc .fc-toolbar {
            flex-direction: column;
            gap: 8px;
            align-items: stretch;
          }
          .fc .fc-toolbar-title {
            font-size: 0.9rem !important;
            text-align: center;
          }
          .fc .fc-button {
            font-size: 0.7rem !important;
            padding: 0.35rem 0.65rem !important;
          }
        }
      `}</style>
    </div>
  );
};