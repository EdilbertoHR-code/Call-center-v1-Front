import React, { useState, useRef, useEffect } from 'react';
import { useUser, useClerk } from '@clerk/clerk-react';
import {
  Camera, Briefcase, Mail, Lock, Smartphone, 
  ShieldCheck, Fingerprint, ArrowRight, Headset, Phone, Loader2,
  AlertTriangle, Trash2
} from 'lucide-react';
import { toast } from 'sonner'; 

import { PersonalDataSection } from './PersonalDataSection';
import { CompanyDataSection } from './CompanyDataSection';

import { api } from '../../../config/api';

export const ProfileSettingsView = () => {
  const { user, isLoaded } = useUser();
  const { openUserProfile } = useClerk();
  const [imageUploading, setImageUploading] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [planStatus, setPlanStatus] = useState<string>('trial');
  const [isLoading, setIsLoading] = useState(true);
  const [rolAdm, setRolAdm] = useState("");

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const response = await api.get('/users/profile');
        ("Datos obtenidos de perfil de usuarios ", response.data);
        setRolAdm(response.data.rol || "");
        if (response.data?.company) {
          setPlanStatus(response.data.company.subscriptionStatus || 'trial');
        }
      } catch (error) {
        console.error("Error al cargar configuración:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleAvatarClick = () => fileInputRef.current?.click();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && user) {
      try {
        setImageUploading(true);
        await user.setProfileImage({ file });
        toast.success("Foto de perfil actualizada");
      } catch (err) {
        console.error("Error subiendo imagen:", err);
        toast.error("No se pudo subir la imagen");
      } finally {
        setImageUploading(false);
      }
    }
  };

  if (!isLoaded) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
      <Loader2 className="animate-spin text-blue-600" size={48} />
      <p className="font-black uppercase tracking-widest text-slate-400 text-xs">Sincronizando perfil...</p>
    </div>
  );

  const isSuperAdmin = rolAdm === 'superAdmin';

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-10 space-y-10 animate-in fade-in duration-700 font-sans pb-20">

      {/* ── Header / Avatar ── */}
      <header className="relative bg-white border border-slate-100 rounded-[3rem] p-8 shadow-sm overflow-hidden group">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/5 blur-[80px] -mr-32 -mt-32" />
        <div className="relative z-10 flex flex-col md:flex-row items-center gap-8">
          <div className="relative group/avatar">
            <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileChange} />
            <div className="h-32 w-32 rounded-[2.5rem] bg-gradient-to-tr from-blue-600 to-sky-400 p-[3px] shadow-xl transition-transform group-hover/avatar:scale-105 duration-500">
              <div className="h-full w-full rounded-[2.3rem] bg-white overflow-hidden flex items-center justify-center">
                {imageUploading ? (
                  <Loader2 className="animate-spin text-blue-600" size={32} />
                ) : (
                  <img src={user?.imageUrl} alt="Avatar" className="h-full w-full object-cover" />
                )}
              </div>
            </div>
            <button
              onClick={handleAvatarClick}
              disabled={imageUploading}
              className="absolute -bottom-2 -right-2 p-3 bg-slate-900 text-white rounded-2xl shadow-lg hover:bg-blue-600 transition-all border-4 border-white disabled:opacity-50 active:scale-90"
            >
              {imageUploading ? <Loader2 className="animate-spin" size={18} /> : <Camera size={18} />}
            </button>
          </div>
          <div className="text-center md:text-left space-y-2">
            <h1 className="text-4xl font-black text-slate-900 tracking-tighter">{user?.fullName || 'Usuario'}</h1>
            <div className="flex flex-wrap justify-center md:justify-start gap-3">
              <span className="flex items-center gap-2 px-4 py-1.5 bg-blue-50 text-blue-600 rounded-full text-[10px] font-black uppercase tracking-widest border border-blue-100">
                <Briefcase size={12} /> Call Center IA
              </span>
              <span className="flex items-center gap-2 px-4 py-1.5 bg-slate-50 text-slate-500 rounded-full text-[10px] font-black uppercase tracking-widest border border-slate-100">
                <Mail size={12} /> {user?.primaryEmailAddress?.emailAddress}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* ── Grid principal ── */}
      <div className="grid lg:grid-cols-12 gap-8">

        {/* Columna izquierda — solo para no-superAdmin */}
        {!isSuperAdmin && (
          <div className="lg:col-span-8 space-y-8">
            <PersonalDataSection />
            <CompanyDataSection />
          </div>
        )}

        {/* Columna derecha — Seguridad siempre visible + Resumen solo para no-superAdmin */}
        <div className={`${isSuperAdmin ? 'lg:col-span-12 max-w-lg' : 'lg:col-span-4'} space-y-8`}>

          {/* Seguridad — siempre visible */}
          <section className="bg-slate-900 rounded-[2.5rem] p-8 text-white shadow-2xl relative overflow-hidden group/card">
            <div className="relative z-10 space-y-8">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-white/10 rounded-2xl backdrop-blur-md border border-white/5">
                  <Lock size={20} className="text-blue-400" />
                </div>
                <h3 className="text-xl font-black tracking-tight text-white">Seguridad</h3>
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-white/[0.03] rounded-2xl border border-white/10 backdrop-blur-sm">
                  <div className="flex items-center gap-3">
                    <Smartphone size={18} className="text-slate-500" />
                    <div>
                      <p className="text-[11px] font-black uppercase tracking-[0.1em] text-slate-500 mb-0.5">MFA (2FA)</p>
                      <p className="text-xs font-bold text-emerald-400">Protegido por Clerk</p>
                    </div>
                  </div>
                  <ShieldCheck size={20} className="text-emerald-500/80" />
                </div>
                <button
                  onClick={() => openUserProfile()}
                  className="w-full flex items-center justify-between p-5 bg-white/10 hover:bg-blue-600 rounded-2xl transition-all duration-300 group/btn"
                >
                  <div className="flex items-center gap-4 text-left">
                    <Fingerprint size={22} className="text-white/80 group-hover/btn:scale-110 transition-transform" />
                    <div>
                      <p className="text-[11px] font-black uppercase tracking-[0.12em] text-white/50 mb-0.5">Seguridad Pro</p>
                      <p className="text-sm font-black text-white">Gestionar Password</p>
                    </div>
                  </div>
                  <ArrowRight size={18} className="text-white/40 group-hover/btn:translate-x-1 transition-all" />
                </button>
              </div>
            </div>
          </section>

          {/* Resumen de cuenta — solo para no-superAdmin */}
          {!isSuperAdmin && (
            <section className="bg-white border border-slate-100 rounded-[2.5rem] p-8 shadow-sm">
              <div className="flex items-center gap-2 mb-6">
                <div className="h-1 w-4 bg-blue-600 rounded-full" />
                <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.15em]">Resumen de cuenta</h3>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between items-center p-4 bg-blue-50/30 rounded-2xl border border-blue-50/50">
                  <span className="text-[13px] font-bold text-blue-900/60">Plan actual</span>
                  <div className="flex items-center gap-2">
                    <div className={`h-1.5 w-1.5 rounded-full animate-pulse ${planStatus === 'trial' ? 'bg-slate-400' : 'bg-blue-600'}`} />
                    <span className="text-xs font-black text-blue-600 uppercase tracking-tighter">
                      {planStatus === 'trial' ? 'Sin suscripción' : planStatus}
                    </span>
                  </div>
                </div>
              </div>
            </section>
          )}

        </div>
      </div>

      {/* ── Footer soporte ── */}
        {!isSuperAdmin && (
      <footer className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-[3rem] p-10 text-white shadow-2xl">
        <div className="grid md:grid-cols-4 gap-8 items-start">
          <div className="col-span-1">
            <div className="w-16 h-16 bg-blue-600/20 rounded-2xl flex items-center justify-center mb-4 border border-blue-400/10">
              <Headset size={32} className="text-blue-400" />
            </div>
            <h4 className="text-xl font-black tracking-tight text-white leading-none">Atención al Cliente</h4>
            <p className="text-sm text-slate-400 mt-3 font-medium">Estamos aquí para ayudarte 24/7</p>
          </div>
          <div className="col-span-3 grid md:grid-cols-2 gap-6">
            <div className="space-y-1">
              <h5 className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-400">Correo Electrónico</h5>
              <p className="text-lg font-bold text-white">soporte@callcenteria.ai</p>
              <button className="flex items-center gap-2 text-blue-400 hover:text-blue-300 transition-colors text-[10px] font-black uppercase tracking-widest mt-2">
                <Mail size={14} /> Enviar mensaje
              </button>
            </div>
            <div className="space-y-1">
              <h5 className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-400">Teléfono Directo</h5>
              <p className="text-lg font-bold text-white">+52 55 8824 1123</p>
              <button className="flex items-center gap-2 text-blue-400 hover:text-blue-300 transition-colors text-[10px] font-black uppercase tracking-widest mt-2">
                <Phone size={14} /> Llamar ahora
              </button>
            </div>
          </div>
        </div>
      </footer>
       )}

      {/* ── Modal eliminar cuenta ── */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full animate-in zoom-in-95 duration-200 overflow-hidden">
            <div className="p-8">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 shrink-0 rounded-full bg-rose-50 border border-rose-100 flex items-center justify-center">
                  <AlertTriangle size={26} className="text-rose-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-xl font-black text-slate-900 tracking-tight">Eliminar cuenta permanentemente</h3>
                  <p className="text-sm text-slate-500 mt-2 leading-relaxed">
                    Estás a punto de eliminar tu cuenta <span className="font-bold text-slate-700">{user?.primaryEmailAddress?.emailAddress}</span>. Esta acción es <span className="font-bold text-rose-600">irreversible</span> y eliminará permanentemente:
                  </p>
                  <ul className="mt-4 space-y-2">
                    {[
                      'Tu cuenta de usuario y todos tus datos personales',
                      'La empresa y su configuración completa',
                      'Todos los agentes de IA creados',
                      'Todas las campañas y listas de contactos',
                      'Perderás acceso total a esta cuenta',
                    ].map(item => (
                      <li key={item} className="flex items-center gap-2.5 text-sm text-slate-600">
                        <span className="w-2 h-2 rounded-full bg-rose-400 shrink-0" />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-5 p-3 bg-amber-50 border border-amber-200 rounded-xl">
                    <p className="text-xs text-amber-700 font-bold">Esta acción no se puede deshacer. Una vez eliminada, no podrás recuperar ningún dato.</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="bg-slate-50 border-t border-slate-100 px-8 py-5 flex justify-end gap-3">
              <button
                onClick={() => setShowDeleteModal(false)}
                disabled={isDeleting}
                className="px-5 py-2.5 text-sm font-bold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-all disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                onClick={async () => {
                  try {
                    setIsDeleting(true);
                    await user?.delete();
                  } catch (err) {
                    console.error('Error eliminando cuenta:', err);
                    toast.error('No se pudo eliminar la cuenta. Intenta de nuevo.');
                    setIsDeleting(false);
                  }
                }}
                disabled={isDeleting}
                className="px-5 py-2.5 text-sm font-bold text-white bg-rose-600 rounded-xl hover:bg-rose-700 active:scale-95 transition-all shadow-sm disabled:opacity-50 flex items-center gap-2"
              >
                {isDeleting ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                {isDeleting ? 'Eliminando...' : 'Sí, Eliminar mi cuenta'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};