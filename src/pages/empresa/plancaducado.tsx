import React from 'react';
import {
    AreaChart, Area, ResponsiveContainer
} from 'recharts';
import {
    Phone, Users, Zap, Clock, Lock,
    PhoneOutgoing, PhoneMissed, Timer, ShieldCheck, Sparkles, CalendarClock, AlertCircle
} from 'lucide-react';

// IMPORTACIÓN CORRECTA DE TU COMPONENTE BUTTON
// Asumiendo que este dashboard está en una carpeta paralela a 'ui'
import { Button } from '../../components/ui/Button';

// --- DATOS VISUALES (Fondo) ---
const volumeData = Array.from({ length: 15 }, (_, i) => ({
    name: i, calls: 40 + Math.random() * 50, resolved: 30 + Math.random() * 40
}));

// --- COMPONENTES DEL FONDO ---
const BackgroundCard = ({ children, className }: any) => (
    <div className={`bg-white p-5 rounded-2xl border border-slate-200/60 shadow-sm ${className}`}>
        {children}
    </div>
);

export default function PremiumLockedDashboard() {
    // Calculamos la fecha límite (simulada: hoy + 30 días)
    const today = new Date();
    const deadline = new Date(today.setDate(today.getDate() + 30));
    const deadlineString = deadline.toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });

    return (
        <div className="relative min-h-screen bg-slate-50 font-sans overflow-hidden selection:bg-none">

            {/* ================================================================================== */}
            {/* CAPA 1: FONDO BORROSO (El "Escaparate") */}
            {/* ================================================================================== */}
            <div className="p-6 md:p-8 flex flex-col gap-6 filter blur-[5px] opacity-70 pointer-events-none select-none scale-[1.02] transform">

                {/* Header Falso */}
                <header className="flex justify-between items-center pb-2 border-b border-slate-200">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
                        <p className="text-slate-500 text-sm">Vista general operativa</p>
                    </div>
                    {/* Usamos un div simple aquí porque está borroso */}
                    <div className="bg-blue-600 text-white px-4 py-2 rounded-xl text-xs font-bold">Exportar</div>
                </header>

                {/* Grid de KPIs Borrosos */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
                    {[
                        { l: 'Llamadas', v: '1,842', i: Phone },
                        { l: 'Minutos', v: '5,420', i: Timer },
                        { l: 'Salientes', v: '850', i: PhoneOutgoing },
                        { l: 'Perdidas', v: '42', i: PhoneMissed }
                    ].map((k, i) => (
                        <BackgroundCard key={i}>
                            <div className="flex justify-between mb-3">
                                <k.i className="text-slate-400" size={20} />
                                <span className="bg-slate-100 text-slate-500 text-[10px] px-2 py-1 rounded-full">--%</span>
                            </div>
                            <h3 className="text-3xl font-bold text-slate-900">{k.v}</h3>
                            <p className="text-xs text-slate-400 font-bold uppercase">{k.l}</p>
                        </BackgroundCard>
                    ))}
                </div>

                {/* Gráficos Borrosos */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1">
                    <BackgroundCard className="lg:col-span-2 flex flex-col">
                        <div className="flex-1 opacity-50">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={volumeData}>
                                    <Area type="monotone" dataKey="calls" stroke="#3b82f6" fill="#bfdbfe" strokeWidth={4} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </BackgroundCard>
                    <BackgroundCard className="flex items-center justify-center">
                        <div className="w-40 h-40 rounded-full border-[16px] border-slate-100"></div>
                    </BackgroundCard>
                </div>
            </div>

            {/* ================================================================================== */}
            {/* CAPA 2: MODAL DE REACTIVACIÓN (Aquí está la magia) */}
            {/* ================================================================================== */}
            <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-slate-900/20 backdrop-blur-[2px]">

                <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-white p-8 max-w-lg w-full mx-4 text-center animate-in zoom-in-95 duration-500 relative">

                    {/* Badge de Estado Superior */}
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-slate-800 text-white px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest shadow-lg flex items-center gap-2 border border-slate-700">
                        <Lock size={12} /> Acceso en Pausa
                    </div>

                    <div className="mt-2 mb-6">
                        <h2 className="text-2xl font-black text-slate-900 mb-2">¡Tus agentes siguen aquí!</h2>
                        <p className="text-slate-500 text-sm leading-relaxed px-4">
                            Tu suscripción ha finalizado, pero hemos guardado todo tu historial y configuraciones de forma segura.
                        </p>
                    </div>

                    {/* Tarjeta de Estatus + AVISO DE RETENCIÓN */}
                    <div className="bg-slate-50 border border-slate-100 rounded-2xl overflow-hidden mb-6 text-left shadow-inner">
                        {/* Fila de Datos */}
                        <div className="flex divide-x divide-slate-200 p-4 border-b border-slate-200 bg-white/50">
                            <div className="flex-1 text-center">
                                <div className="text-[10px] text-slate-400 font-bold uppercase mb-1">Historial</div>
                                <div className="text-sm font-black text-slate-800 flex items-center justify-center gap-1">
                                    <ShieldCheck size={14} className="text-emerald-500" /> Seguro
                                </div>
                            </div>
                            <div className="flex-1 text-center">
                                <div className="text-[10px] text-slate-400 font-bold uppercase mb-1">Agentes</div>
                                <div className="text-sm font-black text-slate-800 flex items-center justify-center gap-1">
                                    <Clock size={14} className="text-amber-500" /> En espera
                                </div>
                            </div>
                        </div>

                        {/* AVISO DE RETENCIÓN DE NÚMERO (El Gancho) */}
                        <div className="p-4 bg-blue-50/80 flex gap-3 items-start border-t border-blue-100">
                            <div className="p-2 bg-white rounded-lg shadow-sm text-blue-600 mt-0.5 border border-blue-100">
                                <CalendarClock size={18} />
                            </div>
                            <div>
                                <h4 className="text-xs font-bold text-slate-800 mb-1">Reserva de Número Telefónico</h4>
                                <p className="text-[11px] text-slate-600 leading-snug">
                                    Mantenemos tu número reservado exclusivamente para ti hasta el <span className="font-black text-blue-700">{deadlineString}</span>.
                                    Reactiva antes de esa fecha para conservarlo.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* ACCIONES PRINCIPALES */}
                    <div className="space-y-4">

                        {/* USO DE TU COMPONENTE BUTTON PERSONALIZADO */}
                        {/* Sobrescribimos estilos para hacerlo grande y llamativo */}
                        <Button
                            size="lg"
                            className="w-full bg-blue-600 hover:bg-blue-700 text-white py-7 rounded-xl text-sm font-bold shadow-xl shadow-blue-200/50 flex items-center justify-center gap-2 transition-all hover:-translate-y-1 hover:shadow-2xl hover:shadow-blue-300/50"
                        >
                            <Sparkles size={18} className="text-yellow-300 fill-yellow-300" />
                            Reactivar y Conservar Número
                        </Button>

                        <p className="text-[10px] text-slate-400 font-medium hover:text-slate-600 cursor-pointer transition-colors flex items-center justify-center gap-1">
                            <AlertCircle size={12} /> ¿Tienes dudas sobre tu facturación? <span className="underline decoration-slate-300 underline-offset-2">Contactar soporte</span>
                        </p>
                    </div>

                </div>
            </div>

        </div>
    );
}