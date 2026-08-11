import React, { useState, useEffect } from 'react';
import {
  Building2, Mail, Phone, Globe, MapPin, Save, Plus, Trash2,
  Facebook, Twitter, Instagram, Linkedin, Youtube, Link as LinkIcon,
  CheckCircle2, Camera, Loader2, AlertCircle, Image as ImageIcon
} from 'lucide-react';
import { cn } from '../../../lib/utils';
import { api } from '../../../config/api';

// --- Tipos ---
type SocialPlatform = 'facebook' | 'twitter' | 'instagram' | 'linkedin' | 'youtube' | 'website';

interface SocialLink { id: string; platform: SocialPlatform; url: string; }

interface CompanyProfile {
  platformName: string; legalName: string; supportEmail: string;
  supportPhone: string; websiteUrl: string; address: string;
  description: string; logoUrl: string | null;
}

export const AdminConfiguracion: React.FC = () => {
  // --- Estados de Datos ---
  const [profile, setProfile] = useState<CompanyProfile>({
    platformName: '', legalName: '', supportEmail: '', supportPhone: '',
    websiteUrl: '', address: '', description: '', logoUrl: null
  });
  const [socials, setSocials] = useState<SocialLink[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // --- Estados de UI, Carga y Animaciones ---
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  
  // Estado para validaciones
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  // Estado para la notificación flotante (Toast)
  const [toast, setToast] = useState<{ show: boolean; message: string; type: 'success' | 'error' }>({ 
    show: false, message: '', type: 'success' 
  });

  // --- 1. Cargar Datos ---
  const fetchData = async () => {
    try {
      const res = await api.get('/empresaPrincipal/empresaPrincipal');
      if (res.data?.success && res.data?.data) {
        const d = res.data.data;
        setProfile({
          platformName: d.platformName || '', legalName: d.legalName || '',
          supportEmail: d.supportEmail || '', supportPhone: d.supportPhone || '',
          websiteUrl: d.websiteUrl || '', address: d.address || '',
          description: d.description || '', logoUrl: d.logoUrl || null
        });
        setSocials(d.socialLinks || []);
      }
    } catch (error) {
      console.error("Error al cargar la configuración:", error);
      showToast("Error al conectar con el servidor", "error");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // --- 2. Funciones de UI ---
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 4000);
  };

  const getSocialIcon = (platform: SocialPlatform) => {
    switch (platform) {
      case 'facebook': return <Facebook size={18} />;
      case 'twitter': return <Twitter size={18} />;
      case 'instagram': return <Instagram size={18} />;
      case 'linkedin': return <Linkedin size={18} />;
      case 'youtube': return <Youtube size={18} />;
      default: return <LinkIcon size={18} />;
    }
  };

  // --- 3. Validaciones ---
  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    
    if (!profile.platformName.trim()) newErrors.platformName = "El nombre es obligatorio.";
    
    if (profile.supportEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.supportEmail)) {
      newErrors.supportEmail = "El formato de correo no es válido.";
    }
    
    if (profile.websiteUrl && !/^https?:\/\//.test(profile.websiteUrl)) {
      newErrors.websiteUrl = "La URL debe iniciar con http:// o https://";
    }

    socials.forEach((social, index) => {
      if (social.url && !/^https?:\/\//.test(social.url)) {
        newErrors[`social_${index}`] = "URL inválida (falta https://)";
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // --- 4. Manejo del Logo ---
  const handleLogoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Solo se permiten archivos de imagen (PNG, JPG, WEBP).', 'error');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showToast('La imagen es muy pesada. Máximo 2MB.', 'error');
      return;
    }

    setSelectedFile(file);
    setProfile(prev => ({ ...prev, logoUrl: URL.createObjectURL(file) }));
  };

  const handleRemoveLogo = () => {
    setSelectedFile(null);
    setProfile(prev => ({ ...prev, logoUrl: null }));
  };

  // --- 5. Manejo de Redes Sociales ---
  const addSocial = () => setSocials([...socials, { id: Date.now().toString(), platform: 'website', url: '' }]);
  const updateSocial = (id: string, field: keyof SocialLink, value: string) => setSocials(socials.map(s => s.id === id ? { ...s, [field]: value } : s));
  const removeSocial = (id: string) => {
    setSocials(socials.filter(s => s.id !== id));
    setErrors({}); // Resetea errores al borrar
  };

  // --- 6. GUARDAR EN EL BACKEND ---
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      showToast("Corrige los errores antes de guardar.", "error");
      return;
    }

    setIsSaving(true);
    try {
      const validSocials = socials.filter(s => s.url.trim() !== '');
      
      const formData = new FormData();
      formData.append('platformName', profile.platformName);
      formData.append('legalName', profile.legalName);
      formData.append('supportEmail', profile.supportEmail);
      formData.append('supportPhone', profile.supportPhone);
      formData.append('websiteUrl', profile.websiteUrl);
      formData.append('address', profile.address);
      formData.append('description', profile.description);
      formData.append('socialLinks', JSON.stringify(validSocials));

      if (selectedFile) {
        formData.append('logoFile', selectedFile);
      } else if (profile.logoUrl === null) {
        formData.append('removeLogo', 'true');
      }

      await api.put('/empresaPrincipal/empresaPrincipal', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      // Limpiamos archivo y refrescamos para obtener la URL final desde Firebase
      setSelectedFile(null); 
      await fetchData(); 
      
      showToast("¡Configuración actualizada con éxito!", "success");
    } catch (error) {
      console.error("Error al guardar:", error);
      showToast("Ocurrió un error al intentar guardar.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  // --- PANTALLA DE CARGA INICIAL ---
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh] text-slate-400 space-y-4">
        <Loader2 size={48} className="animate-spin text-blue-500" />
        <p className="font-bold text-sm uppercase tracking-widest animate-pulse">Cargando Plataforma...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans text-slate-800 relative pb-10">
      
      {/* 🔔 SISTEMA DE NOTIFICACIONES (TOAST) ANIMADO */}
      <div className={cn(
        "fixed top-8 right-8 z-50 transition-all duration-500 transform", 
        toast.show ? "translate-y-0 opacity-100 scale-100" : "-translate-y-10 opacity-0 scale-95 pointer-events-none"
      )}>
        <div className={cn(
          "flex items-center gap-3 px-6 py-4 rounded-2xl shadow-2xl font-bold text-sm text-white", 
          toast.type === 'success' ? "bg-emerald-500" : "bg-rose-500"
        )}>
          {toast.type === 'success' ? <CheckCircle2 size={22} className="animate-bounce" /> : <AlertCircle size={22} className="animate-pulse" />}
          {toast.message}
        </div>
      </div>

      {/* 🚀 HEADER CON ANIMACIÓN DE GUARDADO */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 animate-in fade-in slide-in-from-top-4 duration-700">
        <div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tight">Identidad y Plataforma</h2>
          <p className="text-slate-500 text-sm mt-1">Configura la imagen y datos de contacto de tu negocio.</p>
        </div>
        
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="relative overflow-hidden group flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 transition-all shadow-lg hover:shadow-blue-600/30 hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-80 disabled:cursor-not-allowed min-w-[220px]"
        >
          {isSaving ? (
            <>
              <Loader2 size={18} className="animate-spin relative z-10" /> 
              <span className="relative z-10">Actualizando Datos...</span>
              {/* Barra de progreso animada de fondo */}
              <div className="absolute inset-0 bg-blue-700 w-full animate-pulse"></div>
            </>
          ) : (
            <>
              <Save size={18} className="group-hover:scale-110 transition-transform" /> 
              Guardar Cambios
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-6">
        
        {/* 🏢 COLUMNA IZQUIERDA: Identidad */}
        <div className="lg:col-span-2 space-y-8 animate-in fade-in slide-in-from-left-8 duration-700 delay-100 fill-mode-both">
          
          <div className="bg-white border border-slate-200/60 rounded-3xl p-8 shadow-sm hover:shadow-md transition-shadow duration-500">
            <h3 className="font-black text-slate-900 text-xl mb-8 flex items-center gap-2">
              <Building2 size={24} className="text-blue-600"/> Perfil Principal
            </h3>

            <div className="flex flex-col md:flex-row gap-10">
              
              {/* --- ZONA DE LOGO --- */}
              <div className="flex-shrink-0 flex flex-col items-center md:items-start">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-4">Logotipo</p>
                <div className="relative group w-40 h-40">
                  <div className={cn(
                    "w-full h-full rounded-3xl flex items-center justify-center overflow-hidden transition-all duration-300 shadow-sm",
                    selectedFile ? "border-2 border-blue-400 bg-blue-50" : "border-2 border-dashed border-slate-300 bg-slate-50",
                    isSaving && "opacity-50 blur-[2px]"
                  )}>
                    {profile.logoUrl ? (
                      <img 
                        src={profile.logoUrl} 
                        alt="Logo" 
                        className="w-full h-full object-contain p-4 group-hover:scale-110 transition-transform duration-500" 
                        onError={(e) => { e.currentTarget.src = ''; e.currentTarget.className = 'hidden'; }}
                      />
                    ) : (
                      <ImageIcon size={48} className="text-slate-300" />
                    )}
                  </div>
                  
                  {/* Overlay animado para subir foto */}
                  <label className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm flex flex-col items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-all duration-300 cursor-pointer rounded-3xl scale-95 group-hover:scale-100">
                    <Camera size={28} className="mb-2 group-hover:-translate-y-1 transition-transform" />
                    <span className="text-xs font-bold">Cambiar Logo</span>
                    <input type="file" className="hidden" accept="image/png, image/jpeg, image/webp" onChange={handleLogoSelect} disabled={isSaving} />
                  </label>
                </div>
                
                {profile.logoUrl && (
                  <button 
                    onClick={handleRemoveLogo} 
                    disabled={isSaving}
                    className="mt-4 text-xs text-rose-500 hover:text-white font-bold flex items-center justify-center gap-1.5 px-4 py-2 bg-rose-50 hover:bg-rose-500 rounded-xl transition-all duration-300 w-full"
                  >
                    <Trash2 size={14}/> Eliminar Logo
                  </button>
                )}
                {selectedFile && <p className="text-[10px] text-blue-600 font-bold mt-3 bg-blue-50 px-3 py-1 rounded-full animate-pulse">¡Listo para guardar!</p>}
              </div>

              {/* --- FORMULARIO IDENTIDAD --- */}
              <div className="flex-1 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2 group">
                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex justify-between">
                      Nombre Comercial {errors.platformName && <span className="text-rose-500 animate-pulse">{errors.platformName}</span>}
                    </label>
                    <input 
                      value={profile.platformName} 
                      onChange={(e) => { setProfile({...profile, platformName: e.target.value}); setErrors({...errors, platformName: ''}); }} 
                      className={cn(
                        "w-full px-5 py-3.5 bg-slate-50 border rounded-2xl text-sm font-medium transition-all duration-300 focus:bg-white focus:outline-none focus:ring-4", 
                        errors.platformName ? "border-rose-400 focus:ring-rose-100 focus:border-rose-500" : "border-slate-200 focus:ring-blue-100 focus:border-blue-500 group-hover:border-blue-300"
                      )}
                    />
                  </div>
                  <div className="space-y-2 group">
                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Razón Social</label>
                    <input 
                      value={profile.legalName} 
                      onChange={(e) => setProfile({...profile, legalName: e.target.value})} 
                      className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium transition-all duration-300 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 group-hover:border-blue-300"
                    />
                  </div>
                </div>

                <div className="space-y-2 group">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Descripción Breve</label>
                  <textarea 
                    rows={3} 
                    value={profile.description} 
                    onChange={(e) => setProfile({...profile, description: e.target.value})} 
                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium resize-none transition-all duration-300 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 group-hover:border-blue-300"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200/60 rounded-3xl p-8 shadow-sm hover:shadow-md transition-shadow duration-500">
            <h3 className="font-black text-slate-900 text-xl mb-6 flex items-center gap-2">
              <MapPin size={24} className="text-blue-600"/> Contacto Global
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              
              <div className="space-y-2 group">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex justify-between">
                  Correo de Soporte {errors.supportEmail && <span className="text-rose-500 animate-pulse">Inválido</span>}
                </label>
                <div className="relative">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors"><Mail size={20}/></div>
                  <input 
                    type="email" 
                    value={profile.supportEmail} 
                    onChange={(e) => { setProfile({...profile, supportEmail: e.target.value}); setErrors({...errors, supportEmail: ''}); }} 
                    className={cn("w-full pl-12 pr-5 py-3.5 bg-slate-50 border rounded-2xl text-sm font-medium transition-all duration-300 focus:bg-white focus:outline-none focus:ring-4", errors.supportEmail ? "border-rose-400 focus:ring-rose-100" : "border-slate-200 focus:ring-blue-100 focus:border-blue-500 group-hover:border-blue-300")}
                  />
                </div>
              </div>

              <div className="space-y-2 group">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex justify-between">
                  Sitio Web {errors.websiteUrl && <span className="text-rose-500 animate-pulse">Inválido</span>}
                </label>
                <div className="relative">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors"><Globe size={20}/></div>
                  <input 
                    type="url" 
                    value={profile.websiteUrl} 
                    onChange={(e) => { setProfile({...profile, websiteUrl: e.target.value}); setErrors({...errors, websiteUrl: ''}); }} 
                    className={cn("w-full pl-12 pr-5 py-3.5 bg-slate-50 border rounded-2xl text-sm font-medium transition-all duration-300 focus:bg-white focus:outline-none focus:ring-4", errors.websiteUrl ? "border-rose-400 focus:ring-rose-100" : "border-slate-200 focus:ring-blue-100 focus:border-blue-500 group-hover:border-blue-300")}
                  />
                </div>
              </div>

              <div className="space-y-2 group">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Teléfono / WhatsApp</label>
                <div className="relative">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors"><Phone size={20}/></div>
                  <input type="tel" value={profile.supportPhone} onChange={(e) => setProfile({...profile, supportPhone: e.target.value})} className="w-full pl-12 pr-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium transition-all duration-300 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 group-hover:border-blue-300" />
                </div>
              </div>

              <div className="space-y-2 group">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Dirección Física</label>
                <div className="relative">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors"><MapPin size={20}/></div>
                  <input type="text" value={profile.address} onChange={(e) => setProfile({...profile, address: e.target.value})} className="w-full pl-12 pr-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium transition-all duration-300 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 group-hover:border-blue-300" />
                </div>
              </div>

            </div>
          </div>
        </div>

        {/* 🌐 COLUMNA DERECHA: Redes Sociales */}
        <div className="lg:col-span-1 space-y-6 animate-in fade-in slide-in-from-right-8 duration-700 delay-300 fill-mode-both">
          <div className="bg-white border border-slate-200/60 rounded-3xl p-8 shadow-sm hover:shadow-md transition-shadow duration-500 h-full flex flex-col">
            <div className="flex justify-between items-center mb-8">
              <h3 className="font-black text-slate-900 text-xl flex items-center gap-2">
                <LinkIcon size={24} className="text-blue-600"/> Enlaces
              </h3>
              <button 
                onClick={addSocial} 
                disabled={isSaving}
                className="flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-blue-600 text-slate-700 hover:text-white text-xs font-bold rounded-xl transition-all duration-300 active:scale-95 disabled:opacity-50"
              >
                <Plus size={16} /> Añadir
              </button>
            </div>

            <div className="space-y-4 flex-1">
              {socials.length === 0 && (
                <div className="text-center py-16 text-slate-400 border-2 border-dashed border-slate-200 rounded-3xl bg-slate-50/50 flex flex-col items-center justify-center animate-in zoom-in-95 duration-500">
                  <LinkIcon size={40} className="mb-4 opacity-20" />
                  <p className="text-sm font-bold text-slate-500">Aún no hay redes</p>
                  <p className="text-xs mt-2 opacity-60">Haz clic en Añadir para comenzar.</p>
                </div>
              )}
              
              {/* Animación fluida para los items de la lista */}
              <div className="space-y-4 relative">
                {socials.map((social, index) => {
                  const hasError = errors[`social_${index}`];
                  return (
                    <div key={social.id} className={cn("group bg-white border rounded-2xl p-4 transition-all duration-500 hover:shadow-lg animate-in slide-in-from-bottom-2", hasError ? "border-rose-300 shadow-rose-100" : "border-slate-200 hover:border-blue-300")}>
                      <div className="flex gap-3 mb-3">
                        <div className="relative flex-1">
                          <select 
                            value={social.platform} 
                            onChange={(e) => updateSocial(social.id, 'platform', e.target.value)} 
                            className="w-full pl-11 pr-8 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold uppercase text-slate-700 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 transition-all appearance-none cursor-pointer"
                          >
                            <option value="website">Web</option><option value="facebook">Facebook</option>
                            <option value="twitter">X / Twitter</option><option value="instagram">Instagram</option>
                            <option value="linkedin">LinkedIn</option><option value="youtube">YouTube</option>
                          </select>
                          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-600">{getSocialIcon(social.platform)}</div>
                        </div>
                        <button onClick={() => removeSocial(social.id)} className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-400 hover:text-white hover:border-rose-500 hover:bg-rose-500 transition-all active:scale-95">
                          <Trash2 size={18} />
                        </button>
                      </div>
                      <input 
                        type="url" 
                        placeholder="https://tu-perfil.com" 
                        value={social.url} 
                        onChange={(e) => {
                          updateSocial(social.id, 'url', e.target.value);
                          if(hasError) { const n = {...errors}; delete n[`social_${index}`]; setErrors(n); }
                        }} 
                        className={cn("w-full px-4 py-3 bg-slate-50 border rounded-xl text-sm focus:outline-none transition-all duration-300 focus:bg-white", hasError ? "border-rose-400 focus:ring-4 focus:ring-rose-100" : "border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-100")}
                      />
                      {hasError && <p className="text-[10px] text-rose-500 font-bold mt-2 ml-2 animate-pulse">{hasError}</p>}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default AdminConfiguracion;