import React, { useState, useEffect } from 'react';
import { useUser } from '@clerk/clerk-react';
import { 
  User, Calendar, Heart, Phone, MapPinned, 
  Edit3, Save, X, Loader2, Check 
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from "../../../config/api";

interface PersonalData {
  birthDate: string;
  gender: 'masculino' | 'femenino' | 'otro' | 'prefiero no decirlo';
  mobilePhone: string;
  personalAddress: string;
}

export const PersonalDataSection = () => {
  const { user, isLoaded } = useUser();
  
  const today = new Date().toISOString().split('T')[0];
  const minDate = "1924-01-01";

  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const [formData, setFormData] = useState<PersonalData>({
    birthDate: '',
    gender: 'prefiero no decirlo',
    mobilePhone: '',
    personalAddress: ''
  });

  useEffect(() => {
    const fetchProfileData = async () => {
      if (!isLoaded || !user) return;
      
      try {
        const response = await api.get('/users/profile');
        
        if (response.data && response.data.personal) {
          setFormData(response.data.personal);
        }
      } catch (error) {
        console.error("Error al obtener perfil:", error);
      }
    };

    fetchProfileData();
  }, [isLoaded, user]);

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, ''); 
    if (value.length <= 10) {
      setFormData(prev => ({ ...prev, mobilePhone: value }));
    }
  };

  const validate = () => {
    if (!formData.birthDate) return "La fecha de nacimiento es obligatoria.";
    if (formData.birthDate < minDate || formData.birthDate > today) return "La fecha ingresada no es válida.";
    if (formData.mobilePhone.length !== 10) return "El teléfono debe tener exactamente 10 dígitos.";
    if (!formData.personalAddress.trim() || formData.personalAddress.length < 5) return "Ingresa una dirección válida.";
    return null;
  };

  const handleSave = async () => {
    const error = validate();
    if (error) return toast.error(error);

    try {
      setIsSaving(true);

      await api.put('/users/profile/personal', formData);

      setSaveSuccess(true);
      setIsEditing(false);
      toast.success("¡Datos personales sincronizados!");
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      toast.error("Error de conexión con el servidor");
    } finally {
      setIsSaving(false);
    }
  };

  const inputStyles = `w-full border rounded-2xl p-4 text-sm font-bold transition-all outline-none 
    ${isEditing 
      ? 'bg-white border-blue-200 focus:ring-4 focus:ring-blue-500/5 focus:border-blue-400 shadow-sm' 
      : 'bg-slate-50 border-slate-100 opacity-70 cursor-not-allowed text-slate-500'}`;

  return (
    <section className="bg-white border border-slate-100 rounded-[2.5rem] p-8 shadow-sm animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-blue-50 rounded-2xl text-blue-600">
            <User size={20} />
          </div>
          <div>
            <h3 className="text-lg font-black text-slate-800 tracking-tight">Datos Personales</h3>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Información de contacto privada</p>
          </div>
        </div>

        <div className="flex gap-2 w-full sm:w-auto">
          {!isEditing ? (
            <button
              onClick={() => setIsEditing(true)}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 text-[10px] font-black uppercase px-6 py-3 rounded-xl bg-slate-900 text-white hover:bg-blue-600 transition-all shadow-lg shadow-slate-100"
            >
              <Edit3 size={14} /> Editar Perfil
            </button>
          ) : (
            <div className="flex gap-2 w-full">
              <button
                onClick={() => setIsEditing(false)}
                className="flex-1 flex items-center justify-center gap-2 text-[10px] font-black uppercase px-5 py-3 rounded-xl bg-slate-100 text-slate-500 hover:bg-slate-200 transition-all"
              >
                <X size={14} /> Cancelar
              </button>
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="flex-1 flex items-center justify-center gap-2 text-[10px] font-black uppercase px-5 py-3 rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition-all shadow-lg shadow-blue-200"
              >
                {isSaving ? <Loader2 className="animate-spin" size={14} /> : saveSuccess ? <Check size={14} /> : <Save size={14} />}
                {isSaving ? 'Guardando' : 'Guardar'}
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-1">
            <Calendar size={12} /> Fecha de nacimiento
          </label>
          <input
            type="date"
            disabled={!isEditing}
            max={today}
            min={minDate}
            value={formData.birthDate}
            onChange={(e) => setFormData(prev => ({ ...prev, birthDate: e.target.value }))}
            className={inputStyles}
          />
        </div>

        <div className="space-y-2">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-1">
            <Heart size={12} /> Género
          </label>
          <select
            disabled={!isEditing}
            value={formData.gender}
            onChange={(e) => setFormData(prev => ({ ...prev, gender: e.target.value as any }))}
            className={inputStyles}
          >
            <option value="masculino">Masculino</option>
            <option value="femenino">Femenino</option>
            <option value="otro">Otro</option>
            <option value="prefiero no decirlo">Prefiero no decirlo</option>
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-1">
            <Phone size={12} /> Teléfono móvil
          </label>
          <div className="relative">
            <input
              type="text"
              disabled={!isEditing}
              placeholder="5512345678"
              value={formData.mobilePhone}
              onChange={handlePhoneChange}
              className={inputStyles}
            />
            {isEditing && (
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-300">
                    {formData.mobilePhone.length}/10
                </span>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-1">
            <MapPinned size={12} /> Dirección de residencia
          </label>
          <input
            type="text"
            disabled={!isEditing}
            placeholder="Ej. Av. Reforma 123, CDMX"
            value={formData.personalAddress}
            onChange={(e) => setFormData(prev => ({ ...prev, personalAddress: e.target.value }))}
            className={inputStyles}
          />
        </div>
      </div>
    </section>
  );
};