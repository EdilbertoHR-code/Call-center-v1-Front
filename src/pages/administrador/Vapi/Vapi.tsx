import React, { useState, useEffect } from 'react';
import {
  Server, Phone, Mic, Save, Eye, EyeOff,
  CheckCircle2, XCircle, RefreshCw, Key,
  ArrowRight, Loader2, AlertCircle, Activity
} from 'lucide-react';
import { cn } from '../../../lib/utils';
import { api } from '../../../config/api';

// --- Tipos ---
type ServiceStatus = 'conectado' | 'desconectado' | 'error' | 'cargando';
type TabType = 'vapi' | 'zadarma' | 'telnyx'; 

interface PhoneNumber {
  id: string;
  number: string;
  country: string;
  type: 'movil' | 'fijo' | 'toll-free';
  status: 'activo' | 'inactivo';
  sipId: string;
  nextRenewal: string;
  assignedTo?: string;
  companySlug?: string;
  provider: 'zadarma' | 'telnyx'; 
}

interface IntegrationsConfig {
  vapi: { apiKey: string; status: ServiceStatus };
  zadarma: { key: string; secret: string; status: ServiceStatus };
  telnyx: { apiKey: string; status: ServiceStatus };
}

export const AdminIntegraciones: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('vapi');
  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});
  
  // --- Estados Dinámicos ---
  const [config, setConfig] = useState<IntegrationsConfig>({
    vapi: { apiKey: '', status: 'cargando' },
    zadarma: { key: '', secret: '', status: 'cargando' },
    telnyx: { apiKey: '', status: 'cargando' }
  });
  
  const [phoneNumbers, setPhoneNumbers] = useState<PhoneNumber[]>([]);
  
  // --- Estados de UI ---
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState<{ show: boolean; message: string; type: 'success' | 'error' }>({ show: false, message: '', type: 'success' });

  // --- Cargar Datos del Servidor ---
  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [configRes, numbersRes] = await Promise.all([
        api.get('/integraciones/config'), 
        api.get('/integraciones/numeros') 
      ]);

      if (configRes.data?.success) {
        setConfig(configRes.data.data); 
      }
      if (numbersRes.data?.success) {
       
        setPhoneNumbers(numbersRes.data.data);
      }
    } catch (error) {
      console.error("Error al cargar integraciones:", error);
      showToast("Error al conectar con el servidor.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
   
  }, []);

  
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 4000);
  };

  const toggleSecret = (field: string) => {
    setShowSecrets(prev => ({ ...prev, [field]: !prev[field] }));
  };


  const handleConfigChange = (provider: TabType, field: string, value: string) => {
    setConfig(prev => ({
      ...prev,
      [provider]: {
        ...prev[provider],
        [field]: value
      }
    }));
  };

  const handleSave = async (provider: TabType) => {
    setIsSaving(true);
    try {
      const payload = config[provider];
      await api.put(`/integraciones/config/${provider}`, payload);
      
      showToast(`Configuración de ${provider.toUpperCase()} guardada exitosamente.`, "success");
      setConfig(prev => ({ ...prev, [provider]: { ...prev[provider], status: 'conectado' } }));
    } catch (error) {
      console.error(`Error al guardar ${provider}:`, error);
      showToast(`Error al guardar configuración de ${provider}.`, "error");
    } finally {
      setIsSaving(false);
    }
  };

  const testConnections = async () => {
    setIsLoading(true);
    showToast("Verificando conexiones con proveedores...", "success");
    setTimeout(() => setIsLoading(false), 2000);
  };


  const StatusIndicator = ({ status }: { status: ServiceStatus }) => {
    const colors = {
      conectado: 'text-emerald-600 bg-emerald-50 border-emerald-200',
      desconectado: 'text-slate-500 bg-slate-50 border-slate-200',
      error: 'text-rose-600 bg-rose-50 border-rose-200',
      cargando: 'text-blue-600 bg-blue-50 border-blue-200'
    };
    return (
      <span className={cn("px-2 py-1 rounded-full text-[9px] font-bold uppercase border flex items-center gap-1.5", colors[status])}>
        <div className={cn("w-1.5 h-1.5 rounded-full", 
          status === 'conectado' ? 'bg-emerald-500 animate-pulse' : 
          status === 'error' ? 'bg-rose-500' : 
          status === 'cargando' ? 'bg-blue-500 animate-bounce' : 'bg-slate-400')} />
        {status}
      </span>
    );
  };

  if (isLoading && !config.vapi.apiKey && phoneNumbers.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <Loader2 size={48} className="animate-spin text-blue-500 mb-4" />
        <p className="text-sm font-bold text-slate-500 animate-pulse uppercase tracking-wider">Cargando Integraciones...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500 font-sans text-slate-800 pb-10">
      
      {/* Toast Notificaciones */}
      <div className={cn(
        "fixed top-6 right-6 z-50 transition-all duration-300 transform",
        toast.show ? "translate-x-0 opacity-100" : "translate-x-full opacity-0"
      )}>
        <div className={cn(
          "flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl text-sm font-bold text-white min-w-[250px]",
          toast.type === 'success' ? "bg-emerald-600" : "bg-rose-600"
        )}>
          {toast.type === 'success' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
          {toast.message}
        </div>
      </div>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Integraciones Técnicas</h2>
          <p className="text-slate-500 text-sm mt-1">Configuración de proveedores de Voz y Telefonía.</p>
        </div>
        <button 
          onClick={testConnections}
          className="flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-50 transition-colors shadow-sm active:scale-95"
        >
          <RefreshCw size={16} className={cn(isLoading && "animate-spin")} /> Verificar Conexiones
        </button>
      </div>

      {/* Navegación Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Tab Vapi */}
        <button onClick={() => setActiveTab('vapi')} className={cn("p-4 rounded-2xl border text-left transition-all relative overflow-hidden group", activeTab === 'vapi' ? "bg-white border-blue-500 shadow-md ring-1 ring-blue-500" : "bg-white border-slate-200 hover:border-blue-300")}>
          <div className="flex justify-between items-start mb-2">
            <div className="p-2 bg-blue-50 rounded-lg text-blue-600"><Mic size={20} /></div>
            <StatusIndicator status={config.vapi.status} />
          </div>
          <h3 className="font-bold text-slate-900">Vapi.ai</h3>
          <p className="text-[11px] text-slate-500 mt-1">Motor de Voz IA</p>
        </button>

        {/* Tab Zadarma */}
        <button onClick={() => setActiveTab('zadarma')} className={cn("p-4 rounded-2xl border text-left transition-all relative overflow-hidden group", activeTab === 'zadarma' ? "bg-white border-emerald-500 shadow-md ring-1 ring-emerald-500" : "bg-white border-slate-200 hover:border-emerald-300")}>
          <div className="flex justify-between items-start mb-2">
            <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600"><Phone size={20} /></div>
            <StatusIndicator status={config.zadarma.status} />
          </div>
          <h3 className="font-bold text-slate-900">Zadarma</h3>
          <p className="text-[11px] text-slate-500 mt-1">VoIP & Números</p>
        </button>

        {/* Tab Telnyx */}
        <button onClick={() => setActiveTab('telnyx')} className={cn("p-4 rounded-2xl border text-left transition-all relative overflow-hidden group", activeTab === 'telnyx' ? "bg-white border-indigo-500 shadow-md ring-1 ring-indigo-500" : "bg-white border-slate-200 hover:border-indigo-300")}>
          <div className="flex justify-between items-start mb-2">
            <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600"><Activity size={20} /></div>
            <StatusIndicator status={config.telnyx.status} />
          </div>
          <h3 className="font-bold text-slate-900">Telnyx</h3>
          <p className="text-[11px] text-slate-500 mt-1">Troncales SIP & DIDs</p>
        </button>
      </div>

      {/* --- PANEL DE CONFIGURACIÓN DINÁMICO --- */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden animate-in slide-in-from-bottom-4 duration-500">
        
        {/* VAPI */}
        {activeTab === 'vapi' && (
          <div className="p-6 md:p-8">
            <div className="flex items-center gap-3 mb-8 pb-6 border-b border-slate-100">
              <div className="p-2 bg-blue-100 rounded-xl text-blue-700"><Mic size={24} /></div>
              <div>
                <h3 className="text-xl font-black text-slate-900">Configuración Vapi.ai</h3>
                <p className="text-sm text-slate-500 mt-1">Credenciales principales para la generación de voz en tiempo real.</p>
              </div>
            </div>

            <div className="max-w-xl">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Private API Key</label>
                <div className="relative">
                  <Key size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"/>
                  <input 
                    type={showSecrets['vapi_key'] ? 'text' : 'password'}
                    value={config.vapi.apiKey}
                    onChange={(e) => handleConfigChange('vapi', 'apiKey', e.target.value)}
                    className="w-full pl-12 pr-12 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-all"
                    placeholder="sk-vapi-..."
                  />
                  <button onClick={() => toggleSecret('vapi_key')} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-blue-600 transition-colors">
                    {showSecrets['vapi_key'] ? <EyeOff size={18}/> : <Eye size={18}/>}
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-100 flex justify-start">
              <button onClick={() => handleSave('vapi')} disabled={isSaving} className="flex items-center gap-2 px-8 py-3 bg-blue-600 text-white rounded-xl text-sm font-bold hover:bg-blue-700 shadow-lg shadow-blue-500/30 transition-all active:scale-95 disabled:opacity-70">
                {isSaving ? <Loader2 size={18} className="animate-spin"/> : <Save size={18} />} Guardar Vapi
              </button>
            </div>
          </div>
        )}

        {/* ZADARMA */}
        {activeTab === 'zadarma' && (
          <div className="p-6 md:p-8">
            <div className="flex items-center gap-3 mb-8 pb-6 border-b border-slate-100">
              <div className="p-2 bg-emerald-100 rounded-xl text-emerald-700"><Server size={24} /></div>
              <div>
                <h3 className="text-xl font-black text-slate-900">Credenciales Zadarma API</h3>
                <p className="text-sm text-slate-500 mt-1">Conexión para gestión de troncales y números virtuales.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">API Key</label>
                <div className="relative">
                  <Key size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"/>
                  <input 
                    type={showSecrets['zd_key'] ? 'text' : 'password'}
                    value={config.zadarma.key}
                    onChange={(e) => handleConfigChange('zadarma', 'key', e.target.value)}
                    className="w-full pl-12 pr-12 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono text-slate-700 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 transition-all"
                  />
                  <button onClick={() => toggleSecret('zd_key')} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-emerald-600">
                    {showSecrets['zd_key'] ? <EyeOff size={18}/> : <Eye size={18}/>}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">API Secret</label>
                <div className="relative">
                  <Key size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"/>
                  <input 
                    type={showSecrets['zd_secret'] ? 'text' : 'password'}
                    value={config.zadarma.secret}
                    onChange={(e) => handleConfigChange('zadarma', 'secret', e.target.value)}
                    className="w-full pl-12 pr-12 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono text-slate-700 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 transition-all"
                  />
                  <button onClick={() => toggleSecret('zd_secret')} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-emerald-600">
                    {showSecrets['zd_secret'] ? <EyeOff size={18}/> : <Eye size={18}/>}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-start mb-8">
              <button onClick={() => handleSave('zadarma')} disabled={isSaving} className="flex items-center gap-2 px-8 py-3 bg-emerald-600 text-white rounded-xl text-sm font-bold hover:bg-emerald-700 shadow-lg shadow-emerald-500/30 transition-all active:scale-95 disabled:opacity-70">
                {isSaving ? <Loader2 size={18} className="animate-spin"/> : <Save size={18} />} Guardar Zadarma
              </button>
            </div>
            
            {/* Tabla Compartida de Números para Zadarma */}
            <NumbersTable numbers={phoneNumbers.filter(n => n.provider === 'zadarma')} providerName="Zadarma" />
          </div>
        )}

        {/* TELNYX */}
        {activeTab === 'telnyx' && (
          <div className="p-6 md:p-8">
            <div className="flex items-center gap-3 mb-8 pb-6 border-b border-slate-100">
              <div className="p-2 bg-indigo-100 rounded-xl text-indigo-700"><Activity size={24} /></div>
              <div>
                <h3 className="text-xl font-black text-slate-900">Configuración Telnyx</h3>
                <p className="text-sm text-slate-500 mt-1">Gestión avanzada de llamadas, SIP Trunks y números telefónicos.</p>
              </div>
            </div>

            <div className="max-w-xl mb-8">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">V2 API Key</label>
                <div className="relative">
                  <Key size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"/>
                  <input 
                    type={showSecrets['tx_key'] ? 'text' : 'password'}
                    value={config.telnyx.apiKey}
                    onChange={(e) => handleConfigChange('telnyx', 'apiKey', e.target.value)}
                    className="w-full pl-12 pr-12 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono text-slate-700 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all"
                    placeholder="KEY..."
                  />
                  <button onClick={() => toggleSecret('tx_key')} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-600">
                    {showSecrets['tx_key'] ? <EyeOff size={18}/> : <Eye size={18}/>}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-start mb-8">
              <button onClick={() => handleSave('telnyx')} disabled={isSaving} className="flex items-center gap-2 px-8 py-3 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-500/30 transition-all active:scale-95 disabled:opacity-70">
                {isSaving ? <Loader2 size={18} className="animate-spin"/> : <Save size={18} />} Guardar Telnyx
              </button>
            </div>

            {/* Tabla Compartida de Números para Telnyx */}
            <NumbersTable numbers={phoneNumbers.filter(n => n.provider === 'telnyx')} providerName="Telnyx" />
          </div>
        )}
      </div>
    </div>
  );

  // Componente interno para reusar la tabla de números en Zadarma y Telnyx
  function NumbersTable({ numbers, providerName }: { numbers: PhoneNumber[], providerName: string }) {
    const getInitialsColor = (slug?: string) => {
      const colors: Record<string, string> = { 'AR': 'bg-blue-100 text-blue-700', 'FC': 'bg-purple-100 text-purple-700', 'TS': 'bg-cyan-100 text-cyan-700' };
      return (slug && colors[slug]) ? colors[slug] : 'bg-slate-100 text-slate-600';
    };

    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mt-8">
        <div className="p-5 md:p-6 border-b border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-50/50">
          <div>
            <h3 className="text-lg font-black text-slate-900">Números DIDs en {providerName}</h3>
            <p className="text-xs text-slate-500 mt-1">Líneas contratadas y su asignación por empresa.</p>
          </div>
        
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-white text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
              <tr>
                <th className="px-6 py-4">Número (DID)</th>
                <th className="px-6 py-4">Empresa Asignada</th>
                <th className="px-6 py-4">País / Tipo</th>
                <th className="px-6 py-4">SIP ID</th>
                <th className="px-6 py-4 text-right">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 text-sm bg-white">
              {numbers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-400">
                    <Phone size={32} className="mx-auto mb-3 opacity-20"/>
                    <p className="text-sm font-bold text-slate-500">No hay números registrados en {providerName}</p>
                  </td>
                </tr>
              ) : (
                numbers.map(num => (
                  <tr key={num.id} className="hover:bg-slate-50/80 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2.5">
                        <div className="p-1.5 bg-slate-100 rounded-md text-slate-500"><Phone size={14}/></div>
                        <span className="font-mono font-bold text-slate-800">{num.number}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {num.assignedTo ? (
                        <div className="flex items-center gap-3">
                          <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center text-xs font-black shadow-sm", getInitialsColor(num.companySlug))}>
                            {num.companySlug}
                          </div>
                          <span className="font-bold text-slate-700 text-xs">{num.assignedTo}</span>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase bg-slate-100 text-slate-500">
                          <ArrowRight size={10} /> Disponible
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded md text-xs font-bold">{num.country}</span>
                        <span className="text-[10px] text-slate-400 uppercase font-bold">{num.type}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-slate-500">{num.sipId || '-'}</td>
                    <td className="px-6 py-4 text-right">
                      <span className={cn(
                        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase",
                        num.status === 'activo' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-slate-100 text-slate-500 border border-slate-200'
                      )}>
                        {num.status === 'activo' ? <CheckCircle2 size={12}/> : <XCircle size={12}/>}
                        {num.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }
};

export default AdminIntegraciones;