import React, { useState, useEffect } from 'react';
import { useUser } from '@clerk/clerk-react';
import { 
  Building2, FileText, Hash, MapPin, 
  ShieldCheck, Edit3, Save, X, Loader2, Check,
  Zap, AlertCircle, Briefcase, Users as UsersIcon
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from "../../../config/api";

interface CompanyData {
  legalName: string;
  commercialName: string;
  rfc: string;
  taxAddress: string;
  fiscalRegime: string;
  industry: string;
  size: string;
  subscriptionStatus?: string | null;
  creditsBalance?: number;
}

export const CompanyDataSection = () => {
  const { user, isLoaded } = useUser();
  
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const [formData, setFormData] = useState<CompanyData>({
    legalName: '',
    commercialName: '',
    rfc: '',
    taxAddress: '',
    fiscalRegime: '',
    industry: 'Tecnología',
    size: '1-10'
  });

  useEffect(() => {
    const fetchCompanyData = async () => {
      if (!isLoaded || !user) return;
      try {
        const response = await api.get('/users/profile');
        if (response.data && response.data.company) {
          const c = response.data.company;
          setFormData(prev => ({
            ...prev,
            legalName: c.legalName || '',
            commercialName: c.commercialName || '',
            rfc: c.rfc || '',
            taxAddress: c.taxAddress || '',
            fiscalRegime: c.fiscalRegime || '',
            industry: c.industry || 'Tecnología',
            size: c.size || '1-10',
            subscriptionStatus: c.subscriptionStatus || null,
            creditsBalance: c.creditsBalance || 0,
          }));
        }
      } catch (error) {
        console.error("Error al obtener datos fiscales:", error);
      }
    };
    fetchCompanyData();
  }, [isLoaded, user]);

  const validate = () => {
    if (!formData.legalName.trim()) return "La Razón Social es obligatoria.";
    if (formData.rfc.trim()) {
      const rfcRegex = /^[A-Z&Ñ]{3,4}[0-9]{2}(0[1-9]|1[012])(0[1-9]|[12][0-9]|3[01])[A-Z0-9]{2}[0-9A]$/;
      if (!rfcRegex.test(formData.rfc.toUpperCase())) return "El formato del RFC es inválido.";
    }
    if (!formData.taxAddress.trim()) return "El Domicilio Fiscal es obligatorio.";
    return null;
  };

  const handleSave = async () => {
    const error = validate();
    if (error) return toast.error(error);

    try {
      setIsSaving(true);
      await api.put('/users/profile/company', formData);
      setSaveSuccess(true);
      setIsEditing(false);
      window.dispatchEvent(new Event('company-updated'));
      toast.success("Información actualizada");
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      toast.error("Error al guardar cambios");
    } finally {
      setIsSaving(false);
    }
  };

  const inputStyles = `w-full border rounded-2xl p-4 text-sm font-bold transition-all outline-none 
    ${isEditing 
      ? 'bg-white border-emerald-200 focus:ring-4 focus:ring-emerald-500/5 focus:border-emerald-400 shadow-sm' 
      : 'bg-slate-50 border-slate-100 opacity-70 cursor-not-allowed text-slate-500'}`;

  return (
    <section className="bg-white border border-slate-100 rounded-[2.5rem] p-8 shadow-sm">
      
   
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-emerald-50 rounded-2xl text-emerald-600">
            <Building2 size={20} />
          </div>
          <div>
            <h3 className="text-lg font-black text-slate-800 tracking-tight">Datos Fiscales y Empresa</h3>
          {/* Lógica de visualización de suscripción y créditos */}
<div className="flex gap-2 mt-1">
  {formData.subscriptionStatus && formData.subscriptionStatus !== 'trial' ? (
    <>
      {/* Estado para suscripciones pagadas o activas */}
      <span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-tighter border ${
        formData.subscriptionStatus === 'active' 
          ? 'bg-emerald-50 text-emerald-600 border-emerald-100' 
          : 'bg-blue-50 text-blue-600 border-blue-100'
      }`}>
        Suscripción: {formData.subscriptionStatus}
      </span>
      <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-tighter bg-slate-900 text-white flex items-center gap-1">
        <Zap size={8} fill="currentColor" /> {formData.creditsBalance} Créditos
      </span>
    </>
  ) : (
    /* Estado para Trial o sin suscripción activa */
    <span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-tighter border flex items-center gap-1 ${
      formData.subscriptionStatus === 'trial' 
        ? 'bg-amber-50 text-amber-600 border-amber-100' 
        : 'bg-red-50 text-red-500 border-red-100'
    }`}>
      {formData.subscriptionStatus === 'trial' ? (
        <Zap size={10} className="text-amber-500" />
      ) : (
        <AlertCircle size={10} />
      )}
      {formData.subscriptionStatus === 'trial' 
        ? `Sin suscripcion activa` 
        : 'Sin suscripción activa'}
    </span>
  )}
</div>
          </div>
        </div>

        <div className="flex gap-2 w-full sm:w-auto">
          {!isEditing ? (
            <button onClick={() => setIsEditing(true)} className="flex-1 sm:flex-none flex items-center justify-center gap-2 text-[10px] font-black uppercase px-6 py-3 rounded-xl bg-slate-900 text-white hover:bg-emerald-600 transition-all shadow-lg shadow-slate-100">
              <Edit3 size={14} /> Editar Perfil
            </button>
          ) : (
            <div className="flex gap-2 w-full">
              <button onClick={() => setIsEditing(false)} className="flex-1 flex items-center justify-center gap-2 text-[10px] font-black uppercase px-5 py-3 rounded-xl bg-slate-100 text-slate-500 hover:bg-slate-200 transition-all">
                <X size={14} /> Cancelar
              </button>
              <button onClick={handleSave} disabled={isSaving} className="flex-1 flex items-center justify-center gap-2 text-[10px] font-black uppercase px-5 py-3 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200">
                {isSaving ? <Loader2 className="animate-spin" size={14} /> : saveSuccess ? <Check size={14} /> : <Save size={14} />}
                {isSaving ? 'Guardando' : 'Guardar'}
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-6">
        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Razón Social *</label>
            <input
              type="text"
              disabled={!isEditing}
              placeholder="Ej. Nexed Systems S.A. de C.V."
              value={formData.legalName}
              onChange={(e) => setFormData({ ...formData, legalName: e.target.value })}
              className={inputStyles}
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Nombre Comercial</label>
            <input
              type="text"
              disabled={!isEditing}
              placeholder="CALL CENTER IA"
              value={formData.commercialName}
              onChange={(e) => setFormData({ ...formData, commercialName: e.target.value })}
              className={inputStyles}
            />
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">RFC (Opcional)</label>
            <input
              type="text"
              disabled={!isEditing}
              placeholder="XAXX010101000"
              value={formData.rfc}
              onChange={(e) => setFormData({ ...formData, rfc: e.target.value.toUpperCase() })}
              className={`${inputStyles} font-mono`}
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Régimen Fiscal</label>
            <input
              type="text"
              disabled={!isEditing}
              placeholder="Ej. Persona Moral"
              value={formData.fiscalRegime}
              onChange={(e) => setFormData({ ...formData, fiscalRegime: e.target.value })}
              className={inputStyles}
            />
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-1">
              <Briefcase size={12} /> Giro de Negocio
            </label>
            <select
              disabled={!isEditing}
              value={formData.industry}
              onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
              className={inputStyles}
            >
              <option value="Tecnología">Tecnología / Software</option>
              <option value="Servicios">Servicios Profesionales</option>
              <option value="Comercio">Comercio / Retail</option>
              <option value="Finanzas">Finanzas / Fintech</option>
              <option value="Salud">Salud / Medical</option>
              <option value="Educación">Educación</option>
              <option value="Inmobiliaria">Inmobiliaria</option>
              <option value="Otro">Otro</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-1">
              <UsersIcon size={12} /> Tamaño de la Empresa
            </label>
            <select
              disabled={!isEditing}
              value={formData.size}
              onChange={(e) => setFormData({ ...formData, size: e.target.value })}
              className={inputStyles}
            >
              <option value="1-10">1-10 empleados</option>
              <option value="11-50">11-50 empleados</option>
              <option value="51-200">51-200 empleados</option>
              <option value="201-500">201-500 empleados</option>
              <option value="500+">Más de 500 empleados</option>
            </select>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Domicilio Fiscal *</label>
          <input
            type="text"
            disabled={!isEditing}
            placeholder="Calle, número, colonia, CP y ciudad"
            value={formData.taxAddress}
            onChange={(e) => setFormData({ ...formData, taxAddress: e.target.value })}
            className={inputStyles}
          />
        </div>
      </div>
    </section>
  );
};