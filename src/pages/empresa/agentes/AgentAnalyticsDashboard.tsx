import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  ArrowLeft, Power, PhoneOutgoing, UserCheck,
  Bot, Activity, CheckCircle2, Frown, Meh, Smile,
  BarChart3, FileText, Users, Search, Plus,
  Edit2, Trash2, X, Database,
  Signal, BrainCircuit, HeartHandshake, PhoneMissed, Hourglass,
  FileSpreadsheet, Upload, ChevronLeft, ChevronRight, AlertTriangle,
  RefreshCw, Loader2,
} from 'lucide-react';
import { api } from '../../../config/api';
import { useUser } from '@clerk/clerk-react';
import { signInWithCustomToken } from 'firebase/auth';
import * as XLSX from 'xlsx';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db, auth } from '../../../firebase';
import { toast } from 'sonner';


const ESTADOS_EXITO = ['Interesado', 'Cliente', 'Llamada Completada', 'Cita Solicitada ✅', 'Cliente colgó', 'IA colgó (Fin natural)', 'contestada'];
const ESTADOS_FALLIDOS = ['No contesta', 'No contestó', 'Rechazo', 'Buzón', 'Buzón de voz', 'Silencio (No habló)', 'Error de conexión', 'Ocupado', 'no contestada', 'cancelado', 'cancelada'];
const ESTADOS_PENDIENTES = ['Pendiente'];
const ESTADOS_ACTIVOS = ['En llamada', 'in-progress', 'ringing'];
const ESTADOS_EDITABLES = [
  'Pendiente', 'No contestó', 'Ocupado', 'Buzón de voz',
  'Silencio (No habló)', 'Error de conexión', 'Máximo reintentos'
];


interface AgentAnalyticsProps {
  agent?: any;
  onBack?: () => void;
  onToggleStatus?: (id: string) => void;
}



const API_BASE_URL = (import.meta as any).env?.VITE_API_URL || '';


export const AgentAnalyticsDashboard = ({
  agent: initialAgentProps,
  onBack = () => { },
 
}: AgentAnalyticsProps) => {

  const { user } = useUser();
  const [currentAgent, setCurrentAgent] = useState<any>(initialAgentProps || {});
  const [isLoading, setIsLoading] = useState(true);
  const [isFirebaseAuth, setIsFirebaseAuth] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'contacts' | 'reports'>('overview');

  const isActive = currentAgent?.status === 'Online' || currentAgent?.status === 'activo';
  const [currentCallContact, setCurrentCallContact] = useState<any>(null);
  const [currentSentiment, setCurrentSentiment] = useState<'Neutro' | 'Feliz' | 'Enojado'>('Neutro');
  const [liveLog, setLiveLog] = useState<{ time: string; type: string; msg: string }[]>([]);
  const [liveCallsMap, setLiveCallsMap] = useState<Record<string, any>>({}); // phone → contact
  const [contacts, setContacts] = useState<any[]>([]);
  const [contactsTotal, setContactsTotal] = useState(0);
  const [contactsPage, setContactsPage] = useState(1);
  const [contactsTotalPages, setContactsTotalPages] = useState(1);
  const [contactsLoading, setContactsLoading] = useState(false);
  const [dbSection, setDbSection] = useState<'all' | 'pending' | 'active' | 'failed'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const contactsPerPage = 15;

  const [phoneValue, setPhoneValue] = useState('');
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const validatePhone = (phone: string, countryCode: string): string => {
    const digits = phone.replace(/\D/g, '');
    let requiredLength = 10;
    if (countryCode === '+51') requiredLength = 9;
    if (countryCode === '+52') requiredLength = 10;
    if (countryCode === '+1') requiredLength = 10;

    if (digits.length === 0) return '';
    if (digits.length !== requiredLength) {
      const countryName = countryCode === '+52' ? 'México' : countryCode === '+51' ? 'Perú' : 'EE.UU.';
      return `El número debe tener ${requiredLength} dígitos (solo números) para ${countryName}.`;
    }
    return '';
  };
  const [editingContact, setEditingContact] = useState<any>(null);
  const [contactToDelete, setContactToDelete] = useState<string | null>(null);
  const [isDeleteLoading, setIsDeleteLoading] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importData, setImportData] = useState<any[]>([]);

  const [callLogs, setCallLogs] = useState<any[]>([]);
  const [callsTotal, setCallsTotal] = useState(0);
  const [callsPage, setCallsPage] = useState(1);
  const [callsTotalPages, setCallsTotalPages] = useState(1);
  const [callsLoading, setCallsLoading] = useState(false);
  const [callStatusFilter, setCallStatusFilter] = useState('all');
  const [callSearch, setCallSearch] = useState('');
  const [callSearchInput, setCallSearchInput] = useState('');
  const callsPerPage = 15;
  const [overviewRefreshing, setOverviewRefreshing] = useState(false);
  const [isTogglingStatus, setIsTogglingStatus] = useState(false);
  const [phoneError, setPhoneError] = useState<string>('');



  const searchDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const callSearchDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [waveHeights, setWaveHeights] = useState(() => Array(40).fill(15));


  useEffect(() => {
    if (!currentCallContact) {
      setWaveHeights(Array(40).fill(15));
      return;
    }
    const interval = setInterval(() => {
      setWaveHeights(Array(40).fill(0).map(() => 20 + Math.random() * 80));
    }, 150);
    return () => clearInterval(interval);
  }, [currentCallContact]);


  useEffect(() => {
    if (!user?.id) return;

    const requestAndSignIn = async () => {
      try {
        const res = await api.post('/auth/firebase-token');
        await signInWithCustomToken(auth, res.data.token);
      } catch (err) {
        console.error('Error renovando token Firebase:', err);
      }
    };


    const unsubscribeAuth = auth.onAuthStateChanged((firebaseUser) => {
      if (firebaseUser) {
        setIsFirebaseAuth(true);
      } else {
        setIsFirebaseAuth(false);
        requestAndSignIn();
      }
    });

    requestAndSignIn();
    return () => unsubscribeAuth();
  }, [user?.id]);


  const loadOverview = useCallback(async () => {
    if (!isFirebaseAuth || !user?.id || !initialAgentProps?.id) {
      setIsLoading(false);
      return;
    }
    try {
      const res = await api.get(`/agentes/${initialAgentProps.id}/dashboard/overview?userId=${user.id}`);
      if (res.data.success) setCurrentAgent(res.data.data);
    } catch (err) {
      console.error('Error cargando overview:', err);
    } finally {
      setIsLoading(false);
    }
  }, [isFirebaseAuth, user?.id, initialAgentProps?.id]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleRefreshOverview = async () => {
    if (!user?.id || !initialAgentProps?.id) return;
    setOverviewRefreshing(true);
    try {
      const res = await api.get(`/agentes/${initialAgentProps.id}/dashboard/overview?userId=${user.id}`);
      if (res.data.success) setCurrentAgent(res.data.data);
    } catch (err) {
      console.error('Error recargando overview:', err);
    } finally {
      setOverviewRefreshing(false);
    }
  };



  useEffect(() => {
    loadOverview();
  }, [loadOverview]);


  const clearCallTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!isFirebaseAuth || !initialAgentProps?.id) return;
    const qActive = query(
      collection(db, 'CONTACTS'),
      where('agentId', '==', initialAgentProps.id),
      where('status', 'in', ESTADOS_ACTIVOS)
    );

    const unsubscribe = onSnapshot(qActive, (snapshot) => {
      const map: Record<string, any> = {};
      let activeCall: any = null;

      snapshot.forEach((doc) => {
        const d = doc.data();
        const rawPhone = d.phoneNumber || '';
        const normalizedPhone = rawPhone.replace(/\D/g, '').slice(-10);

        const contact = {
          id: doc.id,
          name: d.clientName || 'Sin nombre',
          phone: rawPhone,
          status: d.status,
          sentiment: d.sentiment || null,
        };

        map[rawPhone] = contact;
        map[normalizedPhone] = contact;

      

        if (ESTADOS_ACTIVOS.includes(d.status)) {
          activeCall = contact;
        }
      });

      setLiveCallsMap(map);

      if (activeCall) {

        if (clearCallTimeout.current) {
          clearTimeout(clearCallTimeout.current);
          clearCallTimeout.current = null;
        }
        setCurrentCallContact(activeCall);
        if (activeCall.sentiment) setCurrentSentiment(activeCall.sentiment as any);
      } else {

        if (!clearCallTimeout.current) {
          clearCallTimeout.current = setTimeout(() => {
            setCurrentCallContact(null);
            setCurrentSentiment('Neutro');
            clearCallTimeout.current = null;
          }, 2000);
        }
      }
    }, (error) => {
      console.warn('Firebase onSnapshot error:', error.message);
    });

    return () => {
      unsubscribe();
      if (clearCallTimeout.current) {
        clearTimeout(clearCallTimeout.current);
        clearCallTimeout.current = null;
      }
    };
  }, [isFirebaseAuth, initialAgentProps?.id]);




  useEffect(() => {
    if (!isActive || !currentCallContact) { setLiveLog([]); return; }

    const cleanPhone = currentCallContact.phone.replace(/\D/g, '');
    const roomId = cleanPhone.length >= 10 ? cleanPhone.slice(-10) : cleanPhone;

    const evtSource = new EventSource(`${API_BASE_URL}/agentes/stream-llamadas?room=${roomId}`);

  evtSource.onmessage = (event) => {
  try {
    const data = JSON.parse(event.data);

    if (data.type === 'SYSTEM' && data.msg === 'CALL_ENDED') {
      if (clearCallTimeout.current) clearTimeout(clearCallTimeout.current);
      clearCallTimeout.current = setTimeout(() => {
        setCurrentCallContact(null);
        setCurrentSentiment('Neutro');
        setLiveLog([]);
        clearCallTimeout.current = null;
      }, 1500);
      return;
    }

    setLiveLog(prev => [{
      time: data.time,
      type: data.type === 'IA' ? 'IA (AUDIO)' : 'CLIENTE',
      msg: data.msg,
    }, ...prev].slice(0, 15));
  } catch (_) {}
};

    evtSource.onerror = () => { evtSource.close(); };
    return () => { evtSource.close(); setLiveLog([]); };
  }, [isActive, currentCallContact]);

  const fetchContacts = useCallback(async (page = 1, search = searchTerm, section = dbSection) => {
    if (!user?.id || !initialAgentProps?.id) return;
    setContactsLoading(true);
    try {
      const statusMap: Record<string, string> = {
        pending: 'Pendiente',
        active: 'active',
        failed: 'failed',
        all: 'all',
      };
      const res = await api.get(`/agentes/${initialAgentProps.id}/contactos`, {
        params: {
          userId: user.id,
          page,
          limit: contactsPerPage,
          search: search || undefined,
          section: statusMap[section],
        }
      });
      if (res.data.success) {
        setContacts(res.data.data || []);
        setContactsTotal(res.data.total || 0);
        setContactsPage(res.data.page || 1);
        setContactsTotalPages(res.data.totalPages || 1);
      }
    } catch (err) {
      console.error('Error cargando contactos:', err);
    } finally {
      setContactsLoading(false);
    }
  }, [user?.id, initialAgentProps?.id, searchTerm, dbSection]);
  useEffect(() => {
    if (activeTab === 'contacts') fetchContacts(1, searchTerm, dbSection);
  }, [activeTab, dbSection]);
  useEffect(() => {
    if (activeTab !== 'contacts') return;
    if (searchDebounce.current) clearTimeout(searchDebounce.current);
    searchDebounce.current = setTimeout(() => {
      fetchContacts(1, searchTerm, dbSection);
    }, 400);
    return () => { if (searchDebounce.current) clearTimeout(searchDebounce.current); };
  }, [searchTerm]);


  const fetchReports = useCallback(async (page = 1, search = callSearch, statusF = callStatusFilter) => {
    if (!user?.id || !initialAgentProps?.id) return;
    setCallsLoading(true);
    try {
      const res = await api.get(`/agentes/${initialAgentProps.id}/call-logs`, {
        params: {
          userId: user.id,
          page,
          limit: callsPerPage,
          search: search || undefined,
          status: statusF !== 'all' ? statusF : undefined,
        }
      });
   
      if (res.data.success) {
        setCallLogs(res.data.data || []);
        setCallsTotal(res.data.total || 0);
        setCallsPage(res.data.page || 1);
        setCallsTotalPages(res.data.totalPages || 1);
      }
    } catch (err) {
      console.error('Error cargando reportes:', err);
    } finally {
      setCallsLoading(false);
    }
  }, [user?.id, initialAgentProps?.id]);

  useEffect(() => {
    if (activeTab === 'reports') fetchReports(1, callSearch, callStatusFilter);
  }, [activeTab, callStatusFilter]);


  useEffect(() => {
    if (activeTab !== 'reports') return;
    if (callSearchDebounce.current) clearTimeout(callSearchDebounce.current);
    callSearchDebounce.current = setTimeout(() => {
      setCallSearch(callSearchInput);
      fetchReports(1, callSearchInput, callStatusFilter);
    }, 400);
    return () => { if (callSearchDebounce.current) clearTimeout(callSearchDebounce.current); };
  }, [callSearchInput]);


const handleSaveContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;
    const formData = new FormData(e.target as HTMLFormElement);
    
    const customData: Record<string, any> = {};
    const contactFields = currentAgent.templateContactFields || [];
    
    contactFields.forEach((field: any) => {
       customData[field.key] = formData.get(`custom_${field.key}`) as string || '';
    });

    const contactData = {
      nombre: formData.get('nombre') as string,
      apellido: formData.get('apellido') as string,
      telefono: phoneValue,
      codigoPais: formData.get('codigoPais') as string,
      status: (formData.get('status') as string) || 'Pendiente',
      customData: customData 
    };

    try {
      if (editingContact) {
        await api.put(`/agentes/contactos/${editingContact.id}`, {
          userId: user.id, agentId: currentAgent.id, dataToUpdate: contactData
        });
      } else {
        await api.post(`/agentes/${currentAgent.id}/contactos`, {
          userId: user.id, contactos: [contactData]
        });
      }
      closeModal();
      fetchContacts(contactsPage);
      toast.success(editingContact ? 'Contacto actualizado correctamente' : 'Contacto agregado correctamente');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Error al guardar el contacto.', { duration: 4000 });
    }
  };

  const handleConfirmDelete = async () => {
    if (!contactToDelete || !user?.id) return;
    setIsDeleteLoading(true);
    try {
      await api.delete(`/agentes/contactos/${contactToDelete}?userId=${user.id}&agentId=${currentAgent.id}`);
      setContactToDelete(null);
      fetchContacts(contactsPage);
    } catch (err) {
      console.error('Error eliminando contacto:', err);
    } finally {
      setIsDeleteLoading(false);
    }
  };



  const openEditModal = (contact: any) => {
    let inferredCountry = '+52';
    let cleanPhoneDigits = '';
    if (contact.phone) {
      if (contact.phone.startsWith('+1')) inferredCountry = '+1';
      else if (contact.phone.startsWith('+51')) inferredCountry = '+51';
      else if (contact.phone.startsWith('+52')) inferredCountry = '+52';
      const countryCode = inferredCountry;
      const withoutCode = contact.phone.startsWith(countryCode)
        ? contact.phone.slice(countryCode.length)
        : contact.phone;
      cleanPhoneDigits = withoutCode.replace(/\D/g, '');
    }
    setPhoneValue(cleanPhoneDigits);
    setPhoneError(validatePhone(cleanPhoneDigits, inferredCountry));
    setEditingContact({ ...contact, codigoPais: inferredCountry });
    setIsContactModalOpen(true);
  };


  const closeModal = () => {
    setIsContactModalOpen(false);
    setEditingContact(null);
    setPhoneValue('');
    setPhoneError('');
  };

const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = new Uint8Array(ev.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json<Record<string, any>>(sheet, { defval: '' });
        
        if (!jsonData.length) {
          toast.warning('El archivo está vacío.');
          return;
        }

        const normalize = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
        const headers = Object.keys(jsonData[0]).map(normalize);
        
       
        let missing = ['nombre', 'apellido', 'telefono'].filter(c => !headers.includes(c));
      
        const contactFields = currentAgent.templateContactFields || [];
        contactFields.forEach((field: any) => {
            if (field.required && !headers.includes(normalize(field.key))) {
                missing.push(field.key);
            }
        });

        if (missing.length) {
          toast.error(`Faltan columnas requeridas: ${missing.join(', ')}`);
          e.target.value = '';
          return;
        }

        const mappedData = jsonData.map(row => {
            const rawRow: any = {};
            Object.keys(row).forEach(k => rawRow[normalize(k)] = row[k]);

           
            const customData: Record<string, any> = {};
            contactFields.forEach((f: any) => {
                customData[f.key] = rawRow[normalize(f.key)] || '';
            });

            return {
                nombre: rawRow['nombre'],
                apellido: rawRow['apellido'],
                telefono: String(rawRow['telefono']),
                codigoPais: rawRow['codigo_pais'] || rawRow['codigopais'] || '',
                customData: customData 
            };
        });

        setImportData(mappedData);
      } catch (_) {
        toast.error('Error al leer el archivo.');
        e.target.value = '';
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleImportConfirm = async () => {
    if (!importData.length || !user?.id) return;
    const defaultCountry = (document.getElementById('defaultCountry') as HTMLSelectElement).value;
    const contactosConPais = importData.map(contacto => ({
      ...contacto,
      codigoPais: contacto.codigo_pais || contacto.codigoPais || defaultCountry,
    }));
    try {
      await api.post(`/agentes/${currentAgent.id}/contactos`, {
        userId: user.id,
        contactos: contactosConPais
      });
      setIsImportModalOpen(false);
      setImportData([]);
      fetchContacts(1);
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Error al importar.');
    }
  };

  const handleExportCalls = async () => {
    try {

      const res = await api.get(`/agentes/${initialAgentProps.id}/call-logs`, {
        params: {
          userId: user?.id,
          page: 1,
          limit: 99999,
          status: callStatusFilter !== 'all' ? callStatusFilter : undefined,
          search: callSearch || undefined,
        }
      });
      const all = res.data.data || [];
      const headers = ['Fecha', 'Hora', 'Cliente', 'Teléfono', 'Estado', '¿Cita?', 'Resumen', 'Duración'];
      const rows = all.map((c: any) => [
        c.date, c.time, `"${c.clientName}"`, c.phone, c.status,
        c.citaSolicitada ? 'SI' : 'NO',
        `"${(c.citaResumen || '').replace(/"/g, '""')}"`,
        c.duration > 0 ? `${Math.floor(c.duration / 60)}m ${String(Math.round(c.duration % 60)).padStart(2, '0')}s` : '-',
      ])
      const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
      const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `reporte_${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Error exportando:', err);
    }
  };


const handleDownloadTemplate = () => {
    let headers = ['nombre', 'apellido', 'telefono', 'codigo_pais'];
    let exampleRow = ['Juan', 'Pérez', '5512345678', '+52'];
    const contactFields = currentAgent.templateContactFields || [];
    contactFields.forEach((field: any) => {
        headers.push(field.key); 
        exampleRow.push(`Ej: ${field.label}`); 
    });

    const data = [headers, exampleRow];
    const ws = XLSX.utils.aoa_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Plantilla_Contactos');
    XLSX.writeFile(wb, 'plantilla_contactos.xlsx');
  };

  const handleToggleStatus = async () => {
    if (!user?.id || !currentAgent.id) return;
    setIsTogglingStatus(true);
    try {
      const res = await api.patch(`/agentes/${currentAgent.id}/toggle-status`, {
        userId: user.id
      });
      if (res.data.success) {
        setCurrentAgent((prev: any) => ({
          ...prev,
          status: res.data.newStatus === 'activo' ? 'Online' : 'Offline'
        }));
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Error al cambiar el estado.');
    } finally {
      setIsTogglingStatus(false);
    }
  }


  const activityData = currentAgent.kpis?.graficaActividad || {
    data: Array(7).fill({ label: '', total: 0, completadas: 0, fallidas: 0 }), maxCalls: 1
  };
  const sentimentData = currentAgent.kpis?.sentimientos || { feliz: 0, neutro: 0, enojado: 0, total: 1 };


  if (isLoading) return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-4">
      <Activity className="w-12 h-12 text-sky-500 animate-spin" />
      <p className="text-slate-500 font-bold text-sm uppercase tracking-widest animate-pulse">Sincronizando Dashboard...</p>
    </div>
  );


  return (
    <div className="min-h-screen bg-slate-50/50 p-4 md:p-2 animate-in fade-in duration-300 font-sans">
      <div className="max-w-7xl mx-auto space-y-5">


        <header className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">

           
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={onBack}
                className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-500 rounded-xl transition-colors shrink-0"
              >
                <ArrowLeft size={18} />
              </button>

              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-base font-black text-slate-900 tracking-tight truncate">
                    {currentAgent.name}
                  </h1>
                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase border flex items-center gap-1 shrink-0
            ${isActive
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
                    {currentAgent.status}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                    {currentAgent.phone}
                  </span>
                  <span className="text-[9px] font-bold text-sky-600 bg-sky-50 px-2 py-0.5 rounded-full border border-sky-100 flex items-center gap-1">
                    <Bot size={9} /> {currentAgent.model}
                  </span>
                </div>
              </div>
            </div>

           
            <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap justify-end">

              {(initialAgentProps?.subscriptionStatus === 'limit_reached' ||
                initialAgentProps?.subscriptionStatus === 'expired') && (
                  <div className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold shrink-0
          ${initialAgentProps?.subscriptionStatus === 'limit_reached'
                      ? 'bg-amber-50 border-amber-200 text-amber-700'
                      : 'bg-rose-50 border-rose-200 text-rose-700'}`}>
                    <span className="text-sm leading-none">
                      {initialAgentProps?.subscriptionStatus === 'limit_reached' ? '⏱️' : '📅'}
                    </span>
                    <span className="hidden sm:inline">
                      {initialAgentProps?.subscriptionStatus === 'limit_reached'
                        ? 'Minutos agotados'
                        : 'Plan vencido'}
                    </span>
                    <button
                      onClick={onBack}
                      className={`ml-1 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wide transition-all
              ${initialAgentProps?.subscriptionStatus === 'limit_reached'
                          ? 'bg-amber-500 hover:bg-amber-600 text-white'
                          : 'bg-rose-500 hover:bg-rose-600 text-white'}`}>
                      Renovar
                    </button>
                  </div>
                )}

              <button
                onClick={handleToggleStatus}
                disabled={
                  isTogglingStatus ||
                  initialAgentProps?.subscriptionStatus === 'limit_reached' ||
                  initialAgentProps?.subscriptionStatus === 'expired'
                }
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wide transition-all shadow-sm active:scale-95 shrink-0
          disabled:cursor-not-allowed disabled:saturate-0 disabled:opacity-50
          ${isActive
                    ? 'bg-white border-2 border-rose-200 text-rose-500 hover:bg-rose-50 hover:shadow-rose-100 hover:shadow-md'
                    : initialAgentProps?.subscriptionStatus === 'limit_reached'
                      ? 'bg-amber-50 border-2 border-amber-200 text-amber-600'
                      : initialAgentProps?.subscriptionStatus === 'expired'
                        ? 'bg-rose-50 border-2 border-rose-200 text-rose-500'
                        : 'bg-slate-900 text-white hover:bg-slate-700 hover:shadow-md border-2 border-transparent'}`}
              >
                {isTogglingStatus ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : initialAgentProps?.subscriptionStatus === 'limit_reached' ? (
                  <span className="text-sm leading-none">⏱️</span>
                ) : initialAgentProps?.subscriptionStatus === 'expired' ? (
                  <span className="text-sm leading-none">📅</span>
                ) : (
                  <Power size={14} strokeWidth={2.5} />
                )}
                {isTogglingStatus
                  ? 'Procesando...'
                  : initialAgentProps?.subscriptionStatus === 'limit_reached'
                    ? 'Sin minutos'
                    : initialAgentProps?.subscriptionStatus === 'expired'
                      ? 'Plan vencido'
                      : isActive ? 'Apagar' : 'Activar'}
              </button>
            </div>
          </div>
        </header>
        <div className="flex border-b border-slate-200 overflow-x-auto bg-white rounded-t-xl">
          <TabButton label="Monitor" active={activeTab === 'overview'} onClick={() => setActiveTab('overview')} icon={<Activity size={15} />} />
          <TabButton label="Contactos" active={activeTab === 'contacts'} onClick={() => setActiveTab('contacts')} icon={<Database size={15} />} badge={contactsTotal > 0 ? contactsTotal : undefined} />
          <TabButton label="Reportes" active={activeTab === 'reports'} onClick={() => setActiveTab('reports')} icon={<FileText size={15} />} />
        </div>


        {activeTab === 'overview' && (
          <div className="space-y-5 animate-in fade-in slide-in-from-bottom-2">

            <div className="flex justify-end">
              <button
                onClick={handleRefreshOverview}
                disabled={overviewRefreshing}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 hover:border-sky-200 hover:text-sky-600 transition-all shadow-sm"
              >
                <RefreshCw size={13} className={overviewRefreshing ? 'animate-spin text-sky-500' : ''} />
                {overviewRefreshing ? 'Actualizando...' : 'Actualizar'}
              </button>
            </div>

            <div className="grid lg:grid-cols-3 gap-5">

            
              <div className="lg:col-span-2 space-y-5">

              
                <div className="bg-[#0f172a] rounded-2xl p-6 text-white shadow-xl relative overflow-hidden flex flex-col justify-between min-h-[320px] border border-slate-800">
                  <div className="absolute top-0 right-0 p-6 opacity-5"><BrainCircuit size={180} /></div>

                  <div className="relative z-10 flex justify-between items-start flex-wrap gap-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`w-2 h-2 rounded-full ${currentCallContact ? 'bg-emerald-400 animate-pulse shadow-[0_0_6px] shadow-emerald-400' : 'bg-slate-600'}`}></span>
                        <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400">Monitor de Conversación</h3>
                      </div>
                      <p className="text-xs text-slate-500 font-mono">
                        {currentCallContact ? `Hablando con ${currentCallContact.name}` : 'En espera de llamada...'}
                      </p>
                    </div>
                    <div className={`px-3 py-2 rounded-xl border flex items-center gap-2 transition-all duration-500
                      ${!currentCallContact
                        ? 'opacity-40 bg-slate-800 border-slate-700 text-slate-500'
                        : currentSentiment === 'Enojado' ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                          : currentSentiment === 'Feliz' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                            : 'bg-sky-500/10 border-sky-500/30 text-sky-400'}`}
                    >
                      {currentSentiment === 'Enojado' && <Frown size={18} />}
                      {currentSentiment === 'Feliz' && <Smile size={18} />}
                      {currentSentiment === 'Neutro' && <Meh size={18} />}
                      <div>
                        <p className="text-[8px] font-black uppercase opacity-60">Sentimiento</p>
                        <p className="text-xs font-black uppercase">{currentCallContact ? currentSentiment : 'INACTIVO'}</p>
                      </div>
                    </div>
                  </div>

                  <div className="relative z-10 my-5 flex items-end justify-center gap-0.5 h-12">
                    {waveHeights.map((h, i) => (
                      <div key={i}
                        className={`w-1 rounded-full transition-all duration-150 ${currentCallContact ? 'bg-emerald-400' : 'bg-slate-700'}`}
                        style={{ height: `${h}%` }}
                      />
                    ))}
                  </div>

                

                </div>

              
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            
                  <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                    <div className="flex justify-between items-center mb-5">
                      <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                        <BarChart3 size={15} className="text-sky-500" /> Últimos 7 días
                      </h3>
                      <div className="flex items-center gap-3">
                        <span className="flex items-center gap-1 text-[10px] font-bold text-slate-500"><span className="w-2 h-2 rounded-full bg-sky-500 inline-block"></span>Éxito</span>
                        <span className="flex items-center gap-1 text-[10px] font-bold text-slate-500"><span className="w-2 h-2 rounded-full bg-slate-200 inline-block"></span>Fallida</span>
                      </div>
                    </div>
                    <div className="h-28 flex items-end gap-1.5">
                      {activityData.data.map((h: any, i: number) => {
                        const pctE = activityData.maxCalls > 0 ? (h.completadas / activityData.maxCalls) * 100 : 0;
                        const pctF = activityData.maxCalls > 0 ? (h.fallidas / activityData.maxCalls) * 100 : 0;
                        return (
                          <div key={i} className="flex-1 flex flex-col gap-0.5 h-full justify-end group relative">
                            <div className="opacity-0 group-hover:opacity-100 absolute -top-12 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[10px] px-2 py-1.5 rounded-lg shadow-xl z-20 pointer-events-none whitespace-nowrap">
                              <p className="font-bold">{h.total} total</p>
                              <p className="text-sky-400">✓ {h.completadas}</p>
                              <p className="text-slate-400">✗ {h.fallidas}</p>
                            </div>
                            <div className="w-full bg-sky-500 rounded-t-sm" style={{ height: `${pctE}%` }}></div>
                            <div className="w-full bg-slate-200 rounded-b-sm" style={{ height: `${pctF}%` }}></div>
                            {h.total === 0 && <div className="w-full bg-slate-100 h-1 rounded-full"></div>}
                          </div>
                        );
                      })}
                    </div>
                    <div className="flex justify-between mt-3 text-[9px] text-slate-400 font-bold uppercase">
                      {activityData.data.map((d: any, i: number) => (<span key={i} className="flex-1 text-center">{d.label}</span>))}
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
                    <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2 mb-4">
                      <HeartHandshake size={15} className="text-rose-500" /> Sentimiento Global
                    </h3>
                    <div className="space-y-4">
                      {[
                        { label: 'Satisfechos', key: 'feliz', color: 'bg-emerald-500', text: 'text-emerald-600', icon: <Smile size={13} /> },
                        { label: 'Neutros', key: 'neutro', color: 'bg-sky-400', text: 'text-sky-600', icon: <Meh size={13} /> },
                        { label: 'Molestos', key: 'enojado', color: 'bg-rose-400', text: 'text-rose-600', icon: <Frown size={13} /> },
                      ].map(({ label, key, color, text, icon }) => {
                        const val = sentimentData[key] || 0;
                        const pct = sentimentData.total > 0 ? (val / sentimentData.total) * 100 : 0;
                        return (
                          <div key={key}>
                            <div className="flex justify-between text-xs font-bold mb-1.5">
                              <span className={`${text} flex items-center gap-1`}>{icon}{label}</span>
                              <span className="text-slate-600">{pct.toFixed(0)}% <span className="text-slate-400 font-normal">({val})</span></span>
                            </div>
                            <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                              <div className={`${color} h-1.5 rounded-full transition-all duration-700`} style={{ width: `${pct}%` }}></div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

             
              <div className="space-y-5">
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                  <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 border-b border-slate-100 pb-2">Configuración</h3>
                  <div className="space-y-2.5">
                    <ConfigRow label="Modelo" value={currentAgent.model} />
                    <ConfigRow label="Voz" value={currentAgent.voiceId} />
                    <ConfigRow label="Teléfono" value={currentAgent.phone} />
                    <ConfigRow label="Horario" value={currentAgent.schedule} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <KpiCard title="Contactos" value={currentAgent.kpis?.totalContacts || 0} icon={<Users size={15} />} />
                  <KpiCard title="En llamada" value={currentCallContact ? 1 : 0} icon={<Signal size={15} />} color="text-emerald-600" />
                  <KpiCard title="Completadas" value={currentAgent.kpis?.completadas || 0} icon={<CheckCircle2 size={15} />} color="text-sky-600" />
                  <KpiCard title="Fallidas" value={currentAgent.kpis?.fallidas || 0} icon={<PhoneMissed size={15} />} color="text-rose-600" />
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'contacts' && (
          <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
            {currentCallContact && (
              <div className="bg-emerald-50 border border-emerald-200 border-l-4 border-l-emerald-500 rounded-xl p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-3 h-3 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_8px] shadow-emerald-400"></span>
                  <div>
                    <p className="text-[10px] font-black text-emerald-800 uppercase tracking-widest">Llamada activa ahora</p>
                    <p className="font-bold text-slate-900">{currentCallContact.name}</p>
                    <p className="text-xs text-slate-500 font-mono">{currentCallContact.phone}</p>
                  </div>
                </div>
                <span className="text-xs font-black uppercase text-emerald-700 bg-white px-3 py-1.5 rounded-lg border border-emerald-200 animate-bounce">
                  Hablando...
                </span>
              </div>
            )}

            <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col sm:flex-row justify-between items-center gap-3 shadow-sm">
              <div className="flex flex-wrap gap-1.5">
                {(['all', 'pending', 'active', 'failed'] as const).map(s => (
                  <button key={s} onClick={() => setDbSection(s)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5
                      ${dbSection === s
                        ? s === 'all' ? 'bg-slate-900 text-white'
                          : s === 'pending' ? 'bg-amber-100 text-amber-700'
                            : s === 'active' ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-rose-100 text-rose-700'
                        : 'text-slate-500 hover:bg-slate-50'}`}
                  >
                    {s === 'pending' && <Hourglass size={11} />}
                    {s === 'active' && <CheckCircle2 size={11} />}
                    {s === 'failed' && <PhoneMissed size={11} />}
                    {{ all: 'Todos', pending: 'Pendientes', active: 'Activos', failed: 'Fallidos' }[s]}
                  </button>
                ))}
              </div>
              <div className="relative w-full sm:w-56">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  placeholder="Buscar nombre o teléfono..."
                  className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100 transition-all"
                />
              </div>
            </div>

        
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-center gap-3 bg-slate-50/40">
                <div className="flex items-center gap-2">
                  <div className="bg-sky-100 p-1.5 rounded-lg text-sky-600"><Users size={16} /></div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm">Contactos de la Campaña</h3>
                    <p className="text-[10px] text-slate-500 uppercase tracking-wider font-medium">
                      {contactsTotal.toLocaleString()} registros totales
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => fetchContacts(contactsPage)} className="p-2 bg-white border border-slate-200 rounded-lg text-slate-500 hover:text-sky-600 hover:border-sky-200 transition-all" title="Actualizar">
                    <RefreshCw size={14} className={contactsLoading ? 'animate-spin' : ''} />
                  </button>
                  <button onClick={() => setIsImportModalOpen(true)} className="px-3 py-2 bg-white border border-slate-200 text-slate-600 rounded-lg text-xs font-bold flex items-center gap-1.5 hover:bg-slate-50 transition-colors">
                    <Upload size={13} /> Importar
                  </button>
                  <button onClick={() => { setEditingContact(null); setIsContactModalOpen(true); }} className="px-3 py-2 bg-slate-900 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 hover:bg-slate-800 transition-all active:scale-95">
                    <Plus size={13} /> Nuevo
                  </button>
                </div>
              </div>

              {contactsLoading ? (
                <div className="flex items-center justify-center py-20 gap-3 text-slate-400">
                  <Loader2 size={20} className="animate-spin text-sky-500" />
                  <span className="text-sm font-medium">Cargando contactos...</span>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[640px]">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        {['Cliente', 'Estado', 'Análisis IA', 'Última interacción', ''].map(h => (
                          <th key={h} className="px-5 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {contacts.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-5 py-16 text-center">
                            <div className="flex flex-col items-center gap-2 opacity-40">
                              <Database size={36} className="text-slate-300" />
                              <p className="text-sm font-bold text-slate-500">Sin contactos en esta categoría</p>
                            </div>
                          </td>
                        </tr>
                      ) : contacts.map(contact => {
                      
                        const rawContactPhone = (contact.phone || '').replace(/\D/g, '').slice(-10);
                        const isLive = !!(liveCallsMap[contact.phone] || liveCallsMap[rawContactPhone]);
                        return (
                          <tr key={contact.id} className={`transition-colors ${isLive ? 'bg-emerald-50/40 border-l-2 border-l-emerald-400' : 'hover:bg-slate-50/60'}`}>
                            <td className="px-5 py-3">
                              <div className="flex items-center gap-2">
                                {isLive && <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse shrink-0"></span>}
                                <div>
                                  <p className="font-bold text-slate-800 text-sm">{contact.name}</p>
                                  <p className="text-xs text-slate-400 font-mono">{contact.phone}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-5 py-3">
                              <div className="flex items-center gap-2 flex-wrap">
                                <StatusBadge status={isLive ? 'En llamada' : contact.status} />
                              </div>
                            </td>
                            <td className="px-5 py-3">
                              <SentimentBadge sentiment={contact.sentiment} status={contact.status} />
                            </td>
                            <td className="px-5 py-3 text-xs text-slate-500">{contact.lastContact || '-'}</td>
                            <td className="px-5 py-3 text-right">
                              <div className="flex justify-end gap-1.5">
                                <button
                                  onClick={() => openEditModal(contact)}
                                  disabled={isLive || !ESTADOS_EDITABLES.includes(contact.status)}
                                  title={!ESTADOS_EDITABLES.includes(contact.status) ? 'No se puede editar este contacto' : 'Editar'}
                                  className="p-1.5 hover:bg-white rounded-lg border border-transparent hover:border-slate-200 text-slate-400 hover:text-sky-600 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                                >
                                  <Edit2 size={13} />
                                </button>
                                <button onClick={() => setContactToDelete(contact.id)} disabled={isLive} className="p-1.5 hover:bg-white rounded-lg border border-transparent hover:border-slate-200 text-slate-400 hover:text-rose-600 disabled:opacity-30 transition-all">
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
              {contactsTotalPages > 1 && (
                <div className="flex items-center justify-between px-5 py-3.5 border-t border-slate-100 bg-slate-50/40">
                  <p className="text-xs text-slate-500">
                    Página <span className="font-bold text-slate-800">{contactsPage}</span> de {contactsTotalPages}
                    <span className="ml-2 text-slate-400">({contactsTotal.toLocaleString()} total)</span>
                  </p>
                  <div className="flex gap-1.5">
                    <button onClick={() => { const p = Math.max(contactsPage - 1, 1); setContactsPage(p); fetchContacts(p); }} disabled={contactsPage === 1} className="p-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-30 transition-colors">
                      <ChevronLeft size={14} />
                    </button>
                    {Array.from({ length: Math.min(5, contactsTotalPages) }, (_, i) => {
                      const start = Math.max(1, Math.min(contactsPage - 2, contactsTotalPages - 4));
                      const pg = start + i;
                      return (
                        <button key={pg} onClick={() => { setContactsPage(pg); fetchContacts(pg); }}
                          className={`w-8 h-8 rounded-lg text-xs font-bold transition-all
                            ${contactsPage === pg ? 'bg-sky-500 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                        >{pg}</button>
                      );
                    })}
                    <button onClick={() => { const p = Math.min(contactsPage + 1, contactsTotalPages); setContactsPage(p); fetchContacts(p); }} disabled={contactsPage === contactsTotalPages} className="p-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-30 transition-colors">
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'reports' && (
          <div className="space-y-5 animate-in fade-in slide-in-from-bottom-2">

          
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
              <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                <PhoneOutgoing size={15} className="text-sky-500" /> Historial de Llamadas
                <span className="text-xs font-normal text-slate-400">({callsTotal.toLocaleString()} registros)</span>
              </h3>
              <div className="flex flex-wrap gap-2">
                <div className="relative">
                  <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    value={callSearchInput}
                    onChange={e => setCallSearchInput(e.target.value)}
                    placeholder="Buscar teléfono o nombre..."
                    className="pl-8 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-xs w-52 outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100 transition-all"
                  />
                </div>
                <select value={callStatusFilter} onChange={e => { setCallStatusFilter(e.target.value); fetchReports(1, callSearch, e.target.value); }}
                  className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-600 outline-none focus:border-sky-400"
                >
                  <option value="all">Todas</option>
                  <option value="Cita Solicitada ✅">🎯 Solo Citas</option>
                  <option value="Llamada Completada">✅ Completadas</option>
                  <option value="No contestó">❌ No contestaron</option>
                  <option value="Buzón de voz">📢 Buzón</option>
                </select>
              </div>
            </div>

         
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 bg-slate-50/40 flex justify-between items-center">
                <h4 className="font-bold text-slate-800 text-sm">Detalle de Llamadas</h4>
                <button onClick={() => fetchReports(callsPage)} className="p-2 bg-white border border-slate-200 rounded-lg text-slate-500 hover:text-sky-600 hover:border-sky-200 transition-all">
                  <RefreshCw size={13} className={callsLoading ? 'animate-spin' : ''} />
                </button>
              </div>

              {callsLoading ? (
                <div className="flex items-center justify-center py-20 gap-3 text-slate-400">
                  <Loader2 size={20} className="animate-spin text-sky-500" />
                  <span className="text-sm font-medium">Cargando reportes...</span>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[760px]">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        {['Fecha/Hora', 'Contacto', 'Duración', 'Estado', 'Detalle', 'Sentimiento'].map(h => (
                          <th key={h} className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {callLogs.length === 0 ? (
                        <tr><td colSpan={6} className="px-4 py-16 text-center text-slate-400 text-sm">Sin llamadas con los filtros actuales.</td></tr>
                      ) : callLogs.map(call => (
                        <tr key={call.id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-4 py-3">
                            <p className="font-bold text-slate-700 text-xs">{call.date}</p>
                            <p className="text-[10px] text-slate-400">{call.time}</p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-bold text-sm">{call.clientName}</p>
                            <p className="font-mono text-xs text-slate-500">{call.phone}</p>
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-slate-600">
                            {call.duration > 0 ? `${Math.floor(call.duration / 60)}m ${String(Math.round(call.duration % 60)).padStart(2, '0')}s` : '-'}
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase inline-flex items-center gap-1
                  ${call.status === 'Cita Solicitada ✅' ? 'bg-emerald-500 text-white'
                                : ESTADOS_EXITO.includes(call.status) ? 'bg-emerald-100 text-emerald-700'
                                  : ESTADOS_FALLIDOS.includes(call.status) ? 'bg-rose-100 text-rose-700'
                                    : 'bg-amber-100 text-amber-700'}`}
                            >
                              {call.status}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            {call.citaSolicitada
                              ? <div className="bg-sky-50 border border-sky-100 p-2 rounded-lg text-xs">
                                <strong className="text-sky-700 block mb-0.5">Motivo:</strong>
                                <span className="text-slate-600 line-clamp-2">{call.citaResumen || 'Sin especificar'}</span>
                              </div>
                              : <span className="text-xs text-slate-400 italic">—</span>
                            }
                          </td>
                          <td className="px-4 py-3">
                            {call.sentiment === 'Feliz'
                              ? <span className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg border border-emerald-100 w-fit">
                                <Smile size={11} /> Feliz
                              </span>
                              : call.sentiment === 'Enojado'
                                ? <span className="flex items-center gap-1.5 text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-1 rounded-lg border border-rose-100 w-fit">
                                  <Frown size={11} /> Enojado
                                </span>
                                : <span className="flex items-center gap-1.5 text-[10px] font-bold text-sky-500 bg-sky-50 px-2 py-1 rounded-lg border border-sky-100 w-fit">
                                  <Meh size={11} /> Neutro
                                </span>
                            }
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Paginación reportes */}
              {callsTotalPages > 1 && (
                <div className="flex items-center justify-between px-5 py-3.5 border-t border-slate-100 bg-slate-50/40">
                  <p className="text-xs text-slate-500">
                    Página <span className="font-bold text-slate-800">{callsPage}</span> de {callsTotalPages}
                  </p>
                  <div className="flex gap-1.5">
                    <button onClick={() => { const p = Math.max(callsPage - 1, 1); setCallsPage(p); fetchReports(p); }} disabled={callsPage === 1} className="p-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-30">
                      <ChevronLeft size={14} />
                    </button>
                    {Array.from({ length: Math.min(5, callsTotalPages) }, (_, i) => {
                      const start = Math.max(1, Math.min(callsPage - 2, callsTotalPages - 4));
                      const pg = start + i;
                      return (
                        <button key={pg} onClick={() => { setCallsPage(pg); fetchReports(pg); }}
                          className={`w-8 h-8 rounded-lg text-xs font-bold transition-all
                ${callsPage === pg ? 'bg-sky-500 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                        >{pg}</button>
                      );
                    })}
                    <button onClick={() => { const p = Math.min(callsPage + 1, callsTotalPages); setCallsPage(p); fetchReports(p); }} disabled={callsPage === callsTotalPages} className="p-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-30">
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              )}
            </div>
            {/* Exportar */}
            <div className="bg-slate-900 rounded-2xl p-6 text-white shadow-lg relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-5"><FileSpreadsheet size={100} /></div>
              <h4 className="font-bold text-base mb-1">Exportar Reporte</h4>
              <p className="text-slate-400 text-xs mb-5">Descarga todos los registros con los filtros activos en formato CSV.</p>
              <button onClick={handleExportCalls} className="py-2.5 px-5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs transition-colors shadow-lg shadow-emerald-900/40 flex items-center gap-2">
                <FileSpreadsheet size={14} /> Descargar CSV completo
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Modal: Agregar / Editar contacto ──────────────────────────────── */}
      {isContactModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-xl p-7 shadow-2xl relative animate-in zoom-in-95">
            <button onClick={closeModal} className="absolute top-4 right-4 p-2 bg-slate-50 rounded-full text-slate-400 hover:text-slate-600 transition-colors">
              <X size={18} />
            </button>
            <h3 className="text-lg font-black text-slate-900 mb-0.5">{editingContact ? 'Editar Contacto' : 'Nuevo Contacto'}</h3>
            <p className="text-xs text-slate-500 mb-5">{editingContact ? 'Actualiza los datos del cliente.' : 'Agrega un nuevo prospecto a la campaña.'}</p>
            <form onSubmit={handleSaveContact} className="space-y-4">


              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Nombre y Apellido */}
                {[
                  { name: 'nombre', label: 'Nombre', req: true, placeholder: 'Juan' },
                  { name: 'apellido', label: 'Apellido', req: true, placeholder: 'Pérez' },
                ].map(f => (
                  <div key={f.name}>
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">
                      {f.label} {f.req && <span className="text-rose-500">*</span>}
                    </label>
                    <input
                      name={f.name}
                      type="text"
                      required={f.req}
                      placeholder={f.placeholder}
                      defaultValue={editingContact?.[f.name] || (f.name === 'nombre' ? editingContact?.name?.split(' ')[0] : f.name === 'apellido' ? editingContact?.name?.substring(editingContact.name.indexOf(' ') + 1) : '')}
                      className="w-full bg-slate-50 border border-slate-200 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-800 focus:ring-2 focus:ring-sky-100 focus:border-sky-400 outline-none transition-all"
                    />
                  </div>
                ))}

                {/* Teléfono controlado con validación */}
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">
                    Teléfono <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="5512345678"
                    value={phoneValue}
                    onChange={(e) => {
                      const raw = e.target.value;
                      const digitsOnly = raw.replace(/\D/g, '');
                      const selectedCountry = (document.querySelector('select[name="codigoPais"]') as HTMLSelectElement)?.value || '+52';
                      const error = validatePhone(digitsOnly, selectedCountry);
                      setPhoneError(error);
                      setPhoneValue(digitsOnly);
                    }}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-800 focus:ring-2 focus:ring-sky-100 focus:border-sky-400 outline-none transition-all"
                  />
                  {phoneError && (
                    <p className="text-rose-500 text-[10px] font-bold mt-1">{phoneError}</p>
                  )}
                </div>

            
               
               {/* Selector de país */}
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">
                    País <span className="text-rose-500">*</span>
                  </label>
                  <select
                    name="codigoPais"
                    defaultValue={editingContact?.codigoPais || '+52'}
                    onChange={(e) => {
                      const newCountry = e.target.value;
                      const error = validatePhone(phoneValue, newCountry);
                      setPhoneError(error);
                    }}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-800 focus:ring-2 focus:ring-sky-100 focus:border-sky-400 outline-none transition-all"
                  >
                    <option value="+52">🇲🇽 México (+52)</option>
                    <option value="+51">🇵🇪 Perú (+51)</option>
                    <option value="+1">🇺🇸 Estados Unidos (+1)</option>
                  </select>
                </div>
              </div> {/* <-- Cierra el grid principal de datos base */}

           
          {/* ✨ AQUI PINTAMOS LOS CAMPOS DINÁMICOS DE LA PLANTILLA */}
              {currentAgent.templateContactFields && currentAgent.templateContactFields.length > 0 && (
                <div className="pt-4 mt-2 border-t border-slate-100">
                   <h4 className="text-xs font-black text-slate-800 mb-3">Datos Específicos de la Campaña</h4>
                   <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                     {currentAgent.templateContactFields.map((field: any) => {
                        
                        let valorPrevio = '';
                        if (editingContact) {
                            if (editingContact.customData && editingContact.customData[field.key] !== undefined) {
                                valorPrevio = editingContact.customData[field.key];
                            } 
                            else if (editingContact[field.key] !== undefined) {
                                valorPrevio = editingContact[field.key];
                            }
                        }

                        // 🧠 LÓGICA INTELIGENTE PARA DETERMINAR EL TIPO DE INPUT
                        const keyLower = field.key.toLowerCase();
                        const labelLower = (field.label || '').toLowerCase();
                        let inputType = "text";
                        let stepAttribute = undefined;
                        
                        if (keyLower.includes('fecha') || labelLower.includes('fecha') || keyLower.includes('date')) {
                            inputType = "date";
                        } else if (
                            keyLower.includes('monto') || 
                            keyLower.includes('saldo') || 
                            keyLower.includes('limite') || 
                            keyLower.includes('precio') ||
                            labelLower.includes('monto')
                        ) {
                            inputType = "number";
                            stepAttribute = "0.01"; // Permite decimales para dinero
                        } else if (keyLower.includes('hora') || labelLower.includes('hora')) {
                            inputType = "time";
                        }

                        return (
                          <div key={field.key}>
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">
                              {field.label} {field.required && <span className="text-rose-500">*</span>}
                            </label>
                            <input
                              name={`custom_${field.key}`}
                              type={inputType}
                              step={stepAttribute}
                              required={field.required}
                              placeholder={inputType === 'date' ? '' : `Ej. Valor para ${field.label || field.key}`}
                              defaultValue={valorPrevio} 
                              className="w-full bg-slate-50 border border-slate-200 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-800 focus:ring-2 focus:ring-sky-100 focus:border-sky-400 outline-none transition-all shadow-sm"
                            />
                          </div>
                        );
                     })}
                   </div>
                </div>
              )}



              {editingContact && (
                <div className="pt-3 border-t border-slate-100">
                  <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
                    <RefreshCw size={14} className="text-amber-600 shrink-0" />
                    <p className="text-xs font-bold text-amber-700">
                      Al guardar, este contacto volverá a la cola de llamadas automáticamente.
                    </p>
                  </div>
                </div>
              )}
              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={!!phoneError}
                  className="bg-sky-500 hover:bg-sky-600 text-white px-6 py-2.5 rounded-xl font-bold text-sm transition-all shadow-md shadow-sky-200 flex items-center gap-2 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <UserCheck size={16} />
                  {editingContact ? 'Guardar cambios' : 'Añadir contacto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal: Confirmar eliminar contacto ────────────────────────────── */}
      {contactToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 flex flex-col items-center text-center gap-4">
              <div className="w-14 h-14 rounded-full bg-rose-50 border border-rose-100 flex items-center justify-center">
                <AlertTriangle size={24} className="text-rose-500" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">¿Eliminar contacto?</h3>
                <p className="text-sm text-slate-500 mt-1">Esta acción es permanente y no se puede deshacer.</p>
              </div>
            </div>
            <div className="px-6 pb-6 flex gap-3">
              <button onClick={() => setContactToDelete(null)} disabled={isDeleteLoading}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 transition-all disabled:opacity-50">
                Cancelar
              </button>
              <button onClick={handleConfirmDelete} disabled={isDeleteLoading}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-rose-600 hover:bg-rose-700 transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-50">
                {isDeleteLoading ? <Loader2 size={15} className="animate-spin" /> : null}
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal: Importar Excel ──────────────────────────────────────────── */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-xl p-6 shadow-2xl relative animate-in zoom-in-95">
            <button onClick={() => setIsImportModalOpen(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"><X size={18} /></button>
           
           <h3 className="text-lg font-black text-slate-900 mb-1">Importar Contactos</h3>
            <p className="text-xs text-slate-500 mb-4">Sube un archivo <strong>.xlsx</strong> o <strong>.csv</strong> con la estructura correcta para esta campaña.</p>

            {/* Botón para descargar plantilla */}
            <div className="mb-4 flex justify-between items-center">
              <div>
                <p className="text-xs font-medium text-slate-700">
                  📄 Columnas requeridas:
                </p>
                <div className="mt-1 text-[10px] text-slate-500 bg-slate-50 p-2 rounded border border-slate-200">
                  {/* ✨ Dibujamos los requeridos base + los requeridos de la plantilla */}
                  <code>
                    nombre, apellido, telefono
                    {currentAgent.templateContactFields?.map((f: any) => 
                      f.required ? `, ${f.key}` : ''
                    )}
                  </code>
                </div>
                <p className="text-[10px] text-slate-400 mt-1">
                  * La columna <strong>codigo_pais</strong> es opcional (usa el selector de país por defecto si falta).
                  {currentAgent.templateContactFields?.map((f: any) => 
                      !f.required ? `\n* La columna ${f.key} es opcional.` : ''
                  )}
                </p>
              </div>
              <button
                onClick={handleDownloadTemplate}
                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors shrink-0 ml-4"
              >
                <FileSpreadsheet size={13} />
                Descargar plantilla
              </button>
            </div>



            <input type="file" accept=".csv,.xlsx,.xls" onChange={handleFileUpload}
              className="block w-full text-sm text-slate-500 mb-4 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200"
            />
            <div className="mb-4">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">
                País por defecto (si no está en el archivo)
              </label>
              <select
                id="defaultCountry"
                className="w-full bg-slate-50 border border-slate-200 px-3 py-2.5 rounded-xl text-sm font-medium"
              >
                <option value="+52">🇲🇽 México (+52)</option>
                <option value="+51">🇵🇪 Perú (+51)</option>
                <option value="+1">🇺🇸 Estados Unidos (+1)</option>
              </select>
            </div>
            {importData.length > 0 && (
              <div className="mb-4 border border-slate-200 rounded-xl overflow-hidden">
                <div className="bg-slate-50 px-3 py-2 text-xs font-bold text-slate-600 border-b border-slate-200">
                  Vista previa — {importData.length} registros
                </div>
                <div className="overflow-auto max-h-48">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 sticky top-0">
                      <tr>{Object.keys(importData[0]).map(k => (<th key={k} className="px-3 py-1.5 text-left font-bold text-slate-500 uppercase text-[9px] tracking-widest">{k}</th>))}</tr>
                    </thead>
                    <tbody>
                      {importData.slice(0, 5).map((row, i) => (
                        <tr key={i} className="border-t border-slate-100">
                          {Object.values(row).map((v: any, j) => (<td key={j} className="px-3 py-1.5 text-slate-600">{v}</td>))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {importData.length > 5 && <p className="text-center text-[10px] text-slate-400 py-2">... y {importData.length - 5} más</p>}
                </div>
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button onClick={() => setIsImportModalOpen(false)} className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-50">Cancelar</button>
              <button onClick={handleImportConfirm} disabled={!importData.length}
                className="px-4 py-2 bg-sky-500 hover:bg-sky-600 text-white rounded-lg text-xs font-bold disabled:opacity-50 transition-colors flex items-center gap-1.5">
                <Upload size={13} /> Importar {importData.length > 0 ? `${importData.length} registros` : ''}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};


const TabButton = ({ label, active, onClick, icon, badge }: any) => (
  <button onClick={onClick} className={`flex items-center gap-2 px-5 py-3.5 text-xs font-bold uppercase tracking-wide border-b-2 transition-all whitespace-nowrap relative
    ${active ? 'border-sky-500 text-sky-600 bg-sky-50/50' : 'border-transparent text-slate-400 hover:text-slate-600 hover:bg-slate-50'}`}>
    {icon} {label}
    {badge !== undefined && (
      <span className="ml-1 bg-slate-200 text-slate-600 text-[9px] font-black px-1.5 py-0.5 rounded-full">
        {badge > 9999 ? '9999+' : badge}
      </span>
    )}
  </button>
);

const KpiCard = ({ title, value, icon, color, sub }: any) => (
  <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-start justify-between hover:border-sky-200 transition-colors">
    <div>
      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">{title}</p>
      <h4 className="text-2xl font-black text-slate-900">{value}</h4>
      {sub && <span className="text-xs text-slate-400">{sub}</span>}
    </div>
    <div className={`p-2.5 rounded-xl ${color ? `bg-${color.split('-')[1]}-50 ${color}` : 'bg-slate-100 text-slate-500'}`}>{icon}</div>
  </div>
);

const ConfigRow = ({ label, value }: any) => (
  <div className="flex justify-between items-center text-xs pb-2 border-b border-slate-50 last:border-0 last:pb-0">
    <span className="text-slate-500">{label}</span>
    <span className="font-bold text-slate-800 truncate max-w-[140px]">{value || '—'}</span>
  </div>
);

const StatusBadge = ({ status }: { status: string }) => {
  const s =
    ESTADOS_ACTIVOS.includes(status) ? 'bg-sky-100 text-sky-700 border-sky-200 animate-pulse' :
      ESTADOS_EXITO.includes(status) ? 'bg-emerald-100 text-emerald-700 border-emerald-200' :
        ESTADOS_FALLIDOS.includes(status) ? 'bg-rose-50 text-rose-600 border-rose-200' :
          ESTADOS_PENDIENTES.includes(status) ? 'bg-amber-50 text-amber-600 border-amber-200' :
            'bg-slate-100 text-slate-600 border-slate-200';
  return <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase border ${s}`}>{status}</span>;
};

const SentimentBadge = ({ sentiment, status }: { sentiment: string | null; status: string }) => {
  if (ESTADOS_PENDIENTES.includes(status)) return <span className="flex items-center gap-1 text-[10px] font-bold text-slate-400 bg-slate-50 px-2 py-1 rounded border border-slate-100"><Hourglass size={11} /> En espera</span>;
  if (ESTADOS_FALLIDOS.includes(status)) return <span className="flex items-center gap-1 text-[10px] font-bold text-slate-400 bg-slate-50 px-2 py-1 rounded border border-slate-100"><PhoneMissed size={11} /> Sin contacto</span>;
  if (sentiment === 'Enojado') return <span className="flex items-center gap-1 text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-1 rounded border border-rose-100"><Frown size={11} /> Enojado</span>;
  if (sentiment === 'Feliz') return <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded border border-emerald-100"><Smile size={11} /> Feliz</span>;
  return <span className="flex items-center gap-1 text-[10px] font-bold text-sky-500 bg-sky-50 px-2 py-1 rounded border border-sky-100"><Meh size={11} /> Neutro</span>;
};  