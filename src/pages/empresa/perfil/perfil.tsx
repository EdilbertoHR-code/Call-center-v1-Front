import React, { useState, useRef, useEffect } from 'react';
import { useUser, useClerk } from '@clerk/clerk-react';
import {
  User, Building2, ShieldCheck, Lock,
  Camera, MapPin, Briefcase,
  Save, Fingerprint, Globe,
  ShieldAlert, Smartphone, Trash2, Loader2, Check, ArrowRight,
  Mail, Phone, Calendar, Hash, Flag, Clock, Bell,
  DollarSign, FileText, CreditCard, Award, Users,
  Heart, MapPinned, MessageCircle, Headset, LifeBuoy,
  ChevronRight, ExternalLink
} from 'lucide-react';

interface CompanyData {
  legalName: string;
  commercialName: string;
  rfc: string;
  taxAddress: string;
  website: string;
  phone: string;
  industry: string;
  size: '1-10' | '11-50' | '51-200' | '201-500' | '500+';
  fiscalRegime: string;
  email: string;
}

interface PersonalData {
  birthDate: string;
  gender: 'masculino' | 'femenino' | 'otro' | 'prefiero no decirlo';
  mobilePhone: string;
  personalAddress: string;
  emergencyContact: string;
  emergencyPhone: string;
}

export const ProfileSettingsView = () => {
  const { user, isLoaded } = useUser();
  const { openUserProfile } = useClerk();

  const [isSaving, setIsSaving] = useState(false);
  const [isSavingPersonal, setIsSavingPersonal] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [personalSaveSuccess, setPersonalSaveSuccess] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Datos de empresa
  const [companyData, setCompanyData] = useState<CompanyData>({
    legalName: 'Nexed Systems S.A. de C.V.',
    commercialName: 'AgentFlow',
    rfc: 'NEX240119HDF',
    taxAddress: 'Av. Ejército Nacional 123, Col. Polanco, CDMX',
    website: 'https://agentflow.ai',
    phone: '+52 55 8824 1123',
    industry: 'Tecnología / IA',
    size: '51-200',
    fiscalRegime: 'Régimen General de Ley',
    email: user?.primaryEmailAddress?.emailAddress || ''
  });

  // Datos personales adicionales
  const [personalData, setPersonalData] = useState<PersonalData>({
    birthDate: '1990-01-15',
    gender: 'masculino',
    mobilePhone: '+52 55 9988 7766',
    personalAddress: 'Calle de las Flores 45, Del Valle, CDMX',
    emergencyContact: 'María Pérez',
    emergencyPhone: '+52 55 1122 3344'
  });

  // Cargar datos guardados (simulado)
  useEffect(() => {
    const savedCompany = localStorage.getItem('agentflow_company');
    if (savedCompany) {
      try {
        setCompanyData(JSON.parse(savedCompany));
      } catch (e) {}
    }
    const savedPersonal = localStorage.getItem('agentflow_personal');
    if (savedPersonal) {
      try {
        setPersonalData(JSON.parse(savedPersonal));
      } catch (e) {}
    }
  }, []);

  const handleAvatarClick = () => fileInputRef.current?.click();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && user) {
      try {
        setImageUploading(true);
        await user.setProfileImage({ file });
      } catch (err) {
        console.error("Error subiendo imagen:", err);
        alert('Error al subir la imagen');
      } finally {
        setImageUploading(false);
      }
    }
  };

  const handleSaveCompany = async () => {
    setIsSaving(true);
    await new Promise(resolve => setTimeout(resolve, 1500));
    localStorage.setItem('agentflow_company', JSON.stringify(companyData));
    setIsSaving(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handleSavePersonal = async () => {
    setIsSavingPersonal(true);
    await new Promise(resolve => setTimeout(resolve, 1500));
    localStorage.setItem('agentflow_personal', JSON.stringify(personalData));
    setIsSavingPersonal(false);
    setPersonalSaveSuccess(true);
    setTimeout(() => setPersonalSaveSuccess(false), 3000);
  };

  if (!isLoaded) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
      <Loader2 className="animate-spin text-blue-600" size={48} />
      <p className="font-black uppercase tracking-widest text-slate-400 text-xs">Cargando perfil...</p>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-10 space-y-10 animate-in fade-in duration-700 font-sans pb-20">
      
      {/* Header con foto de perfil */}
      <header className="relative bg-white border border-slate-100 rounded-[3rem] p-8 shadow-sm overflow-hidden group">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/5 blur-[80px] -mr-32 -mt-32" />
        <div className="relative z-10 flex flex-col md:flex-row items-center gap-8">
          <div className="relative group/avatar">
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              accept="image/*"
              onChange={handleFileChange}
            />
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
              className="absolute -bottom-2 -right-2 p-3 bg-slate-900 text-white rounded-2xl shadow-lg hover:bg-blue-600 transition-all border-4 border-white disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {imageUploading ? <Loader2 className="animate-spin" size={18} /> : <Camera size={18} />}
            </button>
          </div>
          <div className="text-center md:text-left space-y-2">
            <h1 className="text-4xl font-black text-slate-900 tracking-tighter">
              {user?.fullName || 'Usuario'}
            </h1>
            <div className="flex flex-wrap justify-center md:justify-start gap-3">
              <span className="flex items-center gap-2 px-4 py-1.5 bg-blue-50 text-blue-600 rounded-full text-[10px] font-black uppercase tracking-widest border border-blue-100">
                <Briefcase size={12} /> {companyData.commercialName}
              </span>
              <span className="flex items-center gap-2 px-4 py-1.5 bg-slate-50 text-slate-500 rounded-full text-[10px] font-black uppercase tracking-widest border border-slate-100">
                <Mail size={12} /> {user?.primaryEmailAddress?.emailAddress}
              </span>
            </div>
          </div>
        </div>
      </header>

      <div className="grid lg:grid-cols-12 gap-8">
        {/* Columna principal */}
        <div className="lg:col-span-8 space-y-8">
          
          {/* SECCIÓN: DATOS PERSONALES (NUEVA) */}
          <section className="bg-white border border-slate-100 rounded-[2.5rem] p-8 shadow-sm">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-blue-50 rounded-2xl text-blue-600">
                  <User size={20} />
                </div>
                <h3 className="text-lg font-black text-slate-800 tracking-tight">Datos Personales</h3>
              </div>
              <button
                onClick={handleSavePersonal}
                disabled={isSavingPersonal}
                className={`flex items-center gap-2 text-[10px] font-black uppercase px-5 py-2.5 rounded-xl transition-all ${
                  personalSaveSuccess
                    ? 'bg-emerald-500 text-white'
                    : 'bg-blue-50 text-blue-600 hover:bg-blue-100'
                }`}
              >
                {isSavingPersonal ? (
                  <Loader2 className="animate-spin" size={14} />
                ) : personalSaveSuccess ? (
                  <Check size={14} />
                ) : (
                  <Save size={14} />
                )}
                {personalSaveSuccess ? 'Guardado' : isSavingPersonal ? 'Guardando...' : 'Guardar'}
              </button>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                  <Calendar size={12} /> Fecha de nacimiento
                </label>
                <input
                  type="date"
                  value={personalData.birthDate}
                  onChange={(e) => setPersonalData({ ...personalData, birthDate: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold focus:ring-4 focus:ring-blue-500/5 outline-none transition-all"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                  <Heart size={12} /> Género
                </label>
                <select
                  value={personalData.gender}
                  onChange={(e) => setPersonalData({ ...personalData, gender: e.target.value as any })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold focus:ring-4 focus:ring-blue-500/5 outline-none transition-all"
                >
                  <option value="masculino">Masculino</option>
                  <option value="femenino">Femenino</option>
                  <option value="otro">Otro</option>
                  <option value="prefiero no decirlo">Prefiero no decirlo</option>
                </select>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6 mt-4">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                  <Phone size={12} /> Teléfono móvil
                </label>
                <input
                  value={personalData.mobilePhone}
                  onChange={(e) => setPersonalData({ ...personalData, mobilePhone: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold focus:ring-4 focus:ring-blue-500/5 outline-none transition-all"
                  placeholder="+52 55 1234 5678"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                  <MapPinned size={12} /> Dirección personal
                </label>
                <input
                  value={personalData.personalAddress}
                  onChange={(e) => setPersonalData({ ...personalData, personalAddress: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold focus:ring-4 focus:ring-blue-500/5 outline-none transition-all"
                  placeholder="Calle, número, colonia, ciudad"
                />
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6 mt-4">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                  <User size={12} /> Contacto de emergencia
                </label>
                <input
                  value={personalData.emergencyContact}
                  onChange={(e) => setPersonalData({ ...personalData, emergencyContact: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold focus:ring-4 focus:ring-blue-500/5 outline-none transition-all"
                  placeholder="Nombre completo"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                  <Phone size={12} /> Teléfono emergencia
                </label>
                <input
                  value={personalData.emergencyPhone}
                  onChange={(e) => setPersonalData({ ...personalData, emergencyPhone: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold focus:ring-4 focus:ring-blue-500/5 outline-none transition-all"
                  placeholder="+52 55 1234 5678"
                />
              </div>
            </div>
          </section>

          {/* SECCIÓN: DATOS FISCALES Y CORPORATIVOS (existente, pero mejorada) */}
          <section className="bg-white border border-slate-100 rounded-[2.5rem] p-8 shadow-sm">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-emerald-50 rounded-2xl text-emerald-600">
                  <Building2 size={20} />
                </div>
                <h3 className="text-lg font-black text-slate-800 tracking-tight">Datos Fiscales y Corporativos</h3>
              </div>
              <button
                onClick={handleSaveCompany}
                disabled={isSaving}
                className={`flex items-center gap-2 text-[10px] font-black uppercase px-5 py-2.5 rounded-xl transition-all ${
                  saveSuccess
                    ? 'bg-emerald-500 text-white'
                    : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
                }`}
              >
                {isSaving ? (
                  <Loader2 className="animate-spin" size={14} />
                ) : saveSuccess ? (
                  <Check size={14} />
                ) : (
                  <Save size={14} />
                )}
                {saveSuccess ? 'Guardado' : isSaving ? 'Guardando...' : 'Guardar cambios'}
              </button>
            </div>

            <div className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                    <FileText size={12} /> Razón Social
                  </label>
                  <input
                    value={companyData.legalName}
                    onChange={(e) => setCompanyData({ ...companyData, legalName: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold focus:ring-4 focus:ring-emerald-500/5 outline-none transition-all"
                    placeholder="Ej. Nexed Systems S.A. de C.V."
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                    <Award size={12} /> Nombre Comercial
                  </label>
                  <input
                    value={companyData.commercialName}
                    onChange={(e) => setCompanyData({ ...companyData, commercialName: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold focus:ring-4 focus:ring-emerald-500/5 outline-none transition-all"
                    placeholder="AgentFlow"
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                    <Hash size={12} /> RFC
                  </label>
                  <input
                    value={companyData.rfc}
                    onChange={(e) => setCompanyData({ ...companyData, rfc: e.target.value.toUpperCase() })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold font-mono uppercase focus:ring-4 focus:ring-emerald-500/5 outline-none transition-all"
                    placeholder="NEX240119HDF"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                    <Globe size={12} /> Sitio Web
                  </label>
                  <input
                    value={companyData.website}
                    onChange={(e) => setCompanyData({ ...companyData, website: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold focus:ring-4 focus:ring-emerald-500/5 outline-none transition-all"
                    placeholder="https://agentflow.ai"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                  <MapPin size={12} /> Domicilio Fiscal
                </label>
                <input
                  value={companyData.taxAddress}
                  onChange={(e) => setCompanyData({ ...companyData, taxAddress: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold focus:ring-4 focus:ring-emerald-500/5 outline-none transition-all"
                  placeholder="Calle, número, colonia, ciudad, CP"
                />
              </div>

              <div className="grid md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                    <Phone size={12} /> Teléfono
                  </label>
                  <input
                    value={companyData.phone}
                    onChange={(e) => setCompanyData({ ...companyData, phone: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold focus:ring-4 focus:ring-emerald-500/5 outline-none transition-all"
                    placeholder="+52 55 8824 1123"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                    <Flag size={12} /> Giro
                  </label>
                  <select
                    value={companyData.industry}
                    onChange={(e) => setCompanyData({ ...companyData, industry: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold focus:ring-4 focus:ring-emerald-500/5 outline-none transition-all"
                  >
                    <option>Tecnología / IA</option>
                    <option>Fintech</option>
                    <option>Salud</option>
                    <option>Educación</option>
                    <option>Comercio</option>
                    <option>Servicios</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                    <Users size={12} /> Tamaño
                  </label>
                  <select
                    value={companyData.size}
                    onChange={(e) => setCompanyData({ ...companyData, size: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold focus:ring-4 focus:ring-emerald-500/5 outline-none transition-all"
                  >
                    <option value="1-10">1-10 empleados</option>
                    <option value="11-50">11-50 empleados</option>
                    <option value="51-200">51-200 empleados</option>
                    <option value="201-500">201-500 empleados</option>
                    <option value="500+">Más de 500 empleados</option>
                  </select>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                    <CreditCard size={12} /> Régimen Fiscal
                  </label>
                  <input
                    value={companyData.fiscalRegime}
                    onChange={(e) => setCompanyData({ ...companyData, fiscalRegime: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold focus:ring-4 focus:ring-emerald-500/5 outline-none transition-all"
                    placeholder="Régimen General de Ley"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                    <Mail size={12} /> Email de facturación
                  </label>
                  <input
                    type="email"
                    value={companyData.email}
                    onChange={(e) => setCompanyData({ ...companyData, email: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold focus:ring-4 focus:ring-emerald-500/5 outline-none transition-all"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* SECCIÓN: PREFERENCIAS (existente) */}
          <section className="bg-white border border-slate-100 rounded-[2.5rem] p-8 shadow-sm">
            <div className="flex items-center gap-3 mb-8">
              <div className="p-3 bg-blue-50 rounded-2xl text-blue-600">
                <Clock size={20} />
              </div>
              <h3 className="text-lg font-black text-slate-800 tracking-tight">Preferencias de cuenta</h3>
            </div>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                  <Globe size={12} /> Idioma preferido
                </label>
                <select className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold">
                  <option>Español (México)</option>
                  <option>Español (España)</option>
                  <option>English (US)</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                  <Clock size={12} /> Zona horaria
                </label>
                <select className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold">
                  <option>America/Mexico_City (GMT-6)</option>
                  <option>America/New_York (GMT-5)</option>
                  <option>Europe/Madrid (GMT+1)</option>
                </select>
              </div>
            </div>
            <div className="mt-6 flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
              <div className="flex items-center gap-3">
                <Bell size={18} className="text-slate-400" />
                <span className="text-sm font-bold text-slate-700">Recibir notificaciones por correo</span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" defaultChecked className="sr-only peer" />
                <div className="w-11 h-6 bg-slate-200 rounded-full peer peer-checked:bg-blue-600 transition"></div>
                <div className="absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition peer-checked:translate-x-5"></div>
              </label>
            </div>
          </section>
        </div>

        {/* Columna lateral: seguridad, zona crítica, resumen */}
        <div className="lg:col-span-4 space-y-8">
          <section className="bg-slate-900 rounded-[2.5rem] p-8 text-white shadow-2xl relative overflow-hidden">
            <div className="relative z-10 space-y-8">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-white/10 rounded-2xl backdrop-blur-md">
                  <Lock size={20} className="text-blue-400" />
                </div>
                <h3 className="text-lg font-black tracking-tight">Seguridad</h3>
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/10">
                  <div className="flex items-center gap-3">
                    <Smartphone size={18} className="text-slate-400" />
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">MFA (2FA)</p>
                      <p className="text-xs font-bold text-emerald-400">Protegido por Clerk</p>
                    </div>
                  </div>
                  <ShieldCheck size={20} className="text-emerald-500" />
                </div>
                <button
                  onClick={() => openUserProfile()}
                  className="w-full flex items-center justify-between p-5 bg-white/10 hover:bg-blue-600 rounded-2xl transition-all group"
                >
                  <div className="flex items-center gap-3 text-left">
                    <Fingerprint size={20} className="group-hover:text-white" />
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-white/60">Seguridad Pro</p>
                      <p className="text-xs font-black">Gestionar Password & 2FA</p>
                    </div>
                  </div>
                  <ArrowRight size={16} className="group-hover:translate-x-1 transition" />
                </button>
              </div>
            </div>
            <ShieldCheck size={200} className="absolute -right-20 -bottom-20 text-white/5 rotate-12" />
          </section>

          <section className="bg-rose-50 border border-rose-100 rounded-[2.5rem] p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 bg-rose-100 rounded-2xl text-rose-600">
                <ShieldAlert size={20} />
              </div>
              <h3 className="text-sm font-black text-rose-900 uppercase tracking-widest">Zona Crítica</h3>
            </div>
            <p className="text-[11px] text-rose-700 font-medium leading-relaxed mb-6 italic">
              "Eliminar tu cuenta es una acción irreversible que borrará todos tus agentes de voz, configuraciones y datos fiscales."
            </p>
            <button className="w-full py-4 bg-rose-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-rose-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-rose-100 active:scale-95">
              <Trash2 size={16} /> Eliminar Cuenta
            </button>
          </section>

          <section className="bg-white border border-slate-100 rounded-[2.5rem] p-8 shadow-sm">
            <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-4">Resumen</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center p-3 bg-slate-50 rounded-xl">
                <span className="text-xs font-bold">Miembro desde</span>
                <span className="text-xs font-black">{new Date(user?.createdAt || '').toLocaleDateString('es-MX') || 'N/A'}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-slate-50 rounded-xl">
                <span className="text-xs font-bold">Último acceso</span>
                <span className="text-xs font-black">{new Date(user?.lastSignInAt || '').toLocaleDateString('es-MX') || 'N/A'}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-slate-50 rounded-xl">
                <span className="text-xs font-bold">Plan actual</span>
                <span className="text-xs font-black text-blue-600">Negocio Pro</span>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* SECCIÓN ATENCIÓN AL CLIENTE (NUEVA) */}
      <footer className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-[3rem] p-10 text-white shadow-2xl">
        <div className="grid md:grid-cols-4 gap-8 items-start">
          <div className="col-span-1">
            <div className="w-16 h-16 bg-blue-600/20 rounded-2xl flex items-center justify-center mb-4">
              <Headset size={32} className="text-blue-400" />
            </div>
            <h4 className="text-xl font-black tracking-tight">Atención al Cliente</h4>
            <p className="text-sm text-slate-400 mt-2">Estamos aquí para ayudarte 24/7</p>
          </div>
          <div className="col-span-3 grid md:grid-cols-3 gap-6">
           
            <div className="space-y-2">
              <h5 className="text-[10px] font-black uppercase tracking-widest text-blue-400">Correo</h5>
              <p className="text-sm font-medium text-slate-300">soporte@agentflow.ai</p>
              <button className="flex items-center gap-2 text-blue-400 hover:text-blue-300 transition-colors text-xs font-black uppercase">
                <Mail size={14} /> Enviar mensaje
              </button>
            </div>
            <div className="space-y-2">
              <h5 className="text-[10px] font-black uppercase tracking-widest text-blue-400">Teléfono</h5>
              <p className="text-sm font-medium text-slate-300">+52 55 8824 1123</p>
              <button className="flex items-center gap-2 text-blue-400 hover:text-blue-300 transition-colors text-xs font-black uppercase">
                <Phone size={14} /> Llamar ahora
              </button>
            </div>
          </div>
        </div>
       
      </footer>
    </div>
  );
};