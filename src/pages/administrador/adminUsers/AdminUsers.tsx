import React, { useState, useEffect } from 'react';
import {
  Search,
  Plus,
  Edit2,
  Lock,
  Unlock,
  Building2,
  X,
  CheckCircle,
  XCircle,
  Headset,
  User,
  Mail,
  Key,
  Loader2,
  AlertCircle,
  Trash2
} from 'lucide-react';
import { cn } from '../../../lib/utils';
import { api } from '../../../config/api';
import { toast } from 'sonner';

type UserRole = 'atención al cliente';
type UserStatus = 'activo' | 'desactivado'; 

interface StaffUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  assignedCompanies: string[] | 'all';
  password?: string;
}

interface CompanyItem {
  id: string;
  name: string;
  status: string;
}

export const AdminUsuarios: React.FC = () => {
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [availableCompanies, setAvailableCompanies] = useState<CompanyItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [isDeletingId, setIsDeletingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<UserStatus | 'all'>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCompanyModalOpen, setIsCompanyModalOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<StaffUser | null>(null);
  const [editingUser, setEditingUser] = useState<StaffUser | null>(null);
  const [companySelectionUser, setCompanySelectionUser] = useState<StaffUser | null>(null);
  const [selectedCompanies, setSelectedCompanies] = useState<string[]>([]);
  const [accessAll, setAccessAll] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: 'atención al cliente' as UserRole,
    password: '',
    status: 'activo' as UserStatus,
  });

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const resStaff = await api.get('/userAdmin/staff');
        if (resStaff.data.success) setUsers(resStaff.data.data);
        const resComp = await api.get('/userAdmin/companies');
        if (resComp.data.success) {
          setAvailableCompanies(resComp.data.data.map((c: any) => {
            const isCompanyActive = c.status === 'active' || c.status === 'trial';
            return {
              id: c.id,
              name: c.commercialName || c.legalName || 'Empresa',
              status: isCompanyActive ? 'Activa' : 'Inactiva'
            };
          }));
        }
      } catch (error: any) {
        toast.error("No se pudieron cargar los datos", { description: error.response?.data?.error || error.message });
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          user.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || user.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleNewUser = () => {
    setEditingUser(null);
    setErrorMessage(null);
    setFormData({ name: '', email: '', role: 'atención al cliente', password: '', status: 'activo' });
    setIsModalOpen(true);
  };

  const handleEditUser = (user: StaffUser) => {
    setEditingUser(user);
    setErrorMessage(null);
    // Carga los datos actuales del usuario al formulario para editar
    setFormData({ name: user.name, email: user.email, role: 'atención al cliente', password: '', status: user.status });
    setIsModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorMessage(null);
    
    const payload = { ...formData, role: 'atención al cliente' };

    try {
      if (editingUser) {
        await api.patch(`/userAdmin/staff/${editingUser.id}`, payload);
        setUsers(users.map(u => u.id === editingUser.id ? {
          ...u, name: formData.name, email: formData.email, status: formData.status
        } : u));
        toast.success("Usuario actualizado correctamente");
      } else {
        const response = await api.post('/userAdmin/staff', payload);
        const newUser: StaffUser = {
          id: response.data.user.id,
          name: formData.name,
          email: formData.email,
          role: 'atención al cliente',
          status: formData.status,
          assignedCompanies: [],
        };
        setUsers([...users, newUser]);
        toast.success("Personal de atención creado");
      }
      setIsModalOpen(false);
    } catch (error: any) {
      let rawError = error.response?.data?.error || error.message || 'Error desconocido';
      if (rawError.includes('Password has been found in an online data breach')) {
        setErrorMessage('La contraseña es muy insegura (ya ha sido filtrada en internet). Usa una más compleja.');
      } else if (rawError.includes('Password must be at least')) {
        setErrorMessage('La contraseña debe tener al menos 8 caracteres.');
      } else if (rawError.includes('Email address has already been taken')) {
        setErrorMessage('Este correo ya está registrado en el sistema.');
      } else {
        setErrorMessage(rawError);
      }
      toast.error("Error al guardar", { description: "Revisa el formulario para más detalles." });
    } finally {
      setIsSaving(false);
    }
  };

  const toggleUserStatus = async (user: StaffUser) => {
    setProcessingId(user.id);
    const newStatus = user.status === 'activo' ? 'desactivado' : 'activo';
    try {
      await api.patch(`/userAdmin/staff/${user.id}`, { status: newStatus });
      setUsers(users.map(u => u.id === user.id ? { ...u, status: newStatus } : u));
      toast.success(`Acceso ${newStatus === 'activo' ? 'permitido' : 'desactivado'} para ${user.name}`);
    } catch (error: any) {
      toast.error("Error al cambiar estado", { description: error.message });
    } finally {
      setProcessingId(null);
    }
  };

  const openCompanyModal = (user: StaffUser) => {
    setCompanySelectionUser(user);
    if (user.assignedCompanies === 'all') {
      setAccessAll(true);
      setSelectedCompanies([]);
    } else {
      setAccessAll(false);
      setSelectedCompanies(user.assignedCompanies as string[]);
    }
    setIsCompanyModalOpen(true);
  };

  const handleSaveCompanies = async () => {
    if (!companySelectionUser) return;
    setIsSaving(true);
    const newAssigned = accessAll ? 'all' : selectedCompanies;
    try {
      await api.patch(`/userAdmin/staff/${companySelectionUser.id}`, { assignedCompanies: newAssigned });
      setUsers(users.map(u => u.id === companySelectionUser.id ? { ...u, assignedCompanies: newAssigned } : u));
      setIsCompanyModalOpen(false);
      setCompanySelectionUser(null);
      toast.success("Accesos a empresas actualizados");
    } catch (error: any) {
      toast.error("Error al guardar empresas", { description: error.message });
    } finally {
      setIsSaving(false);
    }
  };

  const toggleCompany = (companyId: string) => {
    setSelectedCompanies(prev =>
      prev.includes(companyId) ? prev.filter(c => c !== companyId) : [...prev, companyId]
    );
  };

  const handleDeleteUser = async () => {
    if (!userToDelete) return;
    setIsDeletingId(userToDelete.id);
    try {
      await api.delete(`/userAdmin/staff/${userToDelete.id}`);
      setUsers(users.filter(u => u.id !== userToDelete.id));
      setUserToDelete(null);
      toast.success(`Usuario ${userToDelete.name} eliminado del sistema`);
    } catch (error: any) {
      toast.error("Error al eliminar usuario", { description: error.message });
    } finally {
      setIsDeletingId(null);
    }
  };

  const RoleIcon = () => <Headset size={16} className="text-blue-600" />;

  // 🔥 La clase "capitalize" asegura que la primera letra se vea en mayúscula visualmente
  const StatusBadge = ({ status }: { status: UserStatus }) => (
    <span className={cn(
      "px-3 py-1.5 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 w-fit border capitalize",
      status === 'activo' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'
    )}>
      {status === 'activo' ? <CheckCircle size={14} className="stroke-[2.5]" /> : <Lock size={14} className="stroke-[2.5]" />}
      {status}
    </span>
  );

  if (isLoading) {
    return <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin text-blue-600" size={32} /></div>;
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500 font-sans text-slate-800">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Personal de Atención</h2>
          <p className="text-slate-500 text-sm mt-1">Administra tu equipo de soporte y sus accesos a empresas.</p>
        </div>
        <button onClick={handleNewUser} className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-bold hover:bg-blue-700 transition-all shadow-md shadow-blue-600/20 active:scale-95">
          <Plus size={18} /> Nuevo Personal
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
        <div className="relative w-full lg:w-72">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input type="text" placeholder="Buscar por nombre o correo..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-all placeholder:text-slate-400" />
        </div>
        <div className="flex flex-wrap gap-3">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as UserStatus | 'all')} className="px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-medium bg-white text-slate-600 focus:outline-none focus:border-blue-500 cursor-pointer hover:border-slate-300 transition-colors">
            <option value="all">Todos los estados</option>
            <option value="activo">Activo</option>
            <option value="desactivado">Desactivado</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            <tr>
              <th className="px-6 py-4">Usuario</th>
              <th className="px-6 py-4">Rol</th>
              <th className="px-6 py-4">Estado</th>
              <th className="px-6 py-4">Acceso Empresas</th>
              <th className="px-6 py-4 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {filteredUsers.length > 0 ? (
              filteredUsers.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50/80 transition-colors group">
                  <td className="px-6 py-4">
                    <div>
                      <p className="font-bold text-slate-800">{user.name}</p>
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5"><Mail size={10} /> {user.email}</p>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-slate-600 font-medium capitalize"><Headset size={16} className="text-blue-600" /><span>{user.role}</span></div>
                  </td>
                  <td className="px-6 py-4"><StatusBadge status={user.status} /></td>
                  <td className="px-6 py-4 text-slate-500">
                    {user.assignedCompanies === 'all' ? (
                      <span className="inline-flex items-center gap-1.5 px-2 py-1 bg-blue-50 text-blue-700 rounded-md text-xs font-bold border border-blue-100"><Building2 size={12} /> Acceso Total</span>
                    ) : user.assignedCompanies.length === 0 ? (
                      <span className="text-slate-400 italic text-xs">Sin asignar</span>
                    ) : (
                      <span className="font-medium">{user.assignedCompanies.length} Empresas</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => handleEditUser(user)} disabled={processingId !== null || isDeletingId !== null} className="p-2 hover:bg-white border border-transparent hover:border-slate-200 rounded-lg text-slate-400 hover:text-blue-600 transition-all shadow-sm hover:shadow disabled:opacity-50" title="Editar datos">
                        <Edit2 size={16} />
                      </button>
                      <button onClick={() => toggleUserStatus(user)} disabled={processingId !== null || isDeletingId !== null} className={cn("p-2 hover:bg-white border border-transparent hover:border-slate-200 rounded-lg transition-all shadow-sm hover:shadow disabled:opacity-50", user.status === 'activo' ? "text-slate-400 hover:text-orange-500" : "text-slate-400 hover:text-emerald-600")} title={user.status === 'activo' ? 'Desactivar acceso' : 'Activar acceso'}>
                        {processingId === user.id ? <Loader2 size={16} className="animate-spin text-blue-500" /> : (user.status === 'activo' ? <Lock size={16} /> : <Unlock size={16} />)}
                      </button>
                      <button onClick={() => openCompanyModal(user)} disabled={processingId !== null || isDeletingId !== null} className="p-2 hover:bg-white border border-transparent hover:border-slate-200 rounded-lg text-slate-400 hover:text-purple-600 transition-all shadow-sm hover:shadow disabled:opacity-50" title="Gestionar empresas">
                        <Building2 size={16} />
                      </button>
                      <button onClick={() => setUserToDelete(user)} disabled={processingId !== null || isDeletingId !== null} className="p-2 hover:bg-white border border-transparent hover:border-slate-200 rounded-lg text-slate-400 hover:text-red-600 transition-all shadow-sm hover:shadow disabled:opacity-50" title="Eliminar usuario">
                        {isDeletingId === user.id ? <Loader2 size={16} className="animate-spin text-red-500" /> : <Trash2 size={16} />}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-slate-400">
                  <div className="flex flex-col items-center gap-2"><User size={32} className="opacity-20" /><p>No se encontraron usuarios.</p></div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Create/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl relative animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-white rounded-t-2xl">
              <div>
                <h3 className="text-lg font-black text-slate-900">{editingUser ? 'Editar Personal' : 'Nuevo Personal'}</h3>
                <p className="text-xs text-slate-500 mt-0.5">Atención al cliente.</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-50 rounded-full text-slate-400 hover:text-slate-600 transition-colors"><X size={20} /></button>
            </div>
            <form onSubmit={handleSaveUser} className="p-6 space-y-5">
              {errorMessage && (
                <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl text-sm font-medium flex items-start gap-2.5 animate-in slide-in-from-top-2 duration-300">
                  <AlertCircle className="shrink-0 mt-0.5 text-rose-500" size={18} />
                  <p className="leading-snug">{errorMessage}</p>
                </div>
              )}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Nombre Completo</label>
                <div className="relative">
                  <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input type="text" required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-all placeholder:text-slate-400" placeholder="Ej. Sofia Martínez" />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Correo Electrónico</label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input type="email" required value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-all placeholder:text-slate-400" placeholder="usuario@empresa.com" disabled={!!editingUser} />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{editingUser ? "Restablecer Contraseña (Opcional)" : "Contraseña Temporal"}</label>
                <div className="relative">
                  <Key size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input type="password" required={!editingUser} value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-all placeholder:text-slate-400" placeholder={editingUser ? "Dejar vacío para mantener actual" : "••••••••"} />
                </div>
              </div>
              
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Estado Inicial</label>
                {/* 🔥 Selector visualizado en mayúscula pero el valor mandado es minúscula */}
                <select value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value as UserStatus })} className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 cursor-pointer">
                  <option value="activo">Activo</option>
                  <option value="desactivado">Desactivado</option>
                </select>
              </div>

              <div className="pt-2">
                <button type="submit" disabled={isSaving} className="flex justify-center items-center gap-2 w-full bg-slate-900 text-white py-3.5 rounded-xl text-sm font-bold hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/20 active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed">
                  {isSaving && <Loader2 className="animate-spin" size={18} />}
                  {isSaving ? 'Guardando...' : (editingUser ? 'Guardar Cambios' : 'Crear Usuario')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Companies Modal */}
      {isCompanyModalOpen && companySelectionUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl relative animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <div>
                <h3 className="text-lg font-black text-slate-900">Asignar Empresas</h3>
                <p className="text-xs text-slate-500 mt-0.5">Acceso para {companySelectionUser.name}</p>
              </div>
              <button onClick={() => setIsCompanyModalOpen(false)} className="p-2 hover:bg-slate-50 rounded-full text-slate-400 hover:text-slate-600 transition-colors"><X size={20} /></button>
            </div>
            <div className="p-6">
              <div className="mb-4">
                <label className="flex items-center gap-3 p-3.5 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50 transition-colors group">
                  <input type="checkbox" checked={accessAll} onChange={(e) => { setAccessAll(e.target.checked); if (e.target.checked) setSelectedCompanies([]); }} className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4 border-slate-300" />
                  <div>
                    <span className="font-bold text-slate-800 text-sm block group-hover:text-blue-700">Acceso Global</span>
                    <span className="text-xs text-slate-500">Permitir acceso a todas las empresas presentes y futuras.</span>
                  </div>
                </label>
              </div>
              {!accessAll && (
                <div className="space-y-2 max-h-60 overflow-y-auto border border-slate-100 rounded-xl p-2 bg-slate-50/50">
                  {availableCompanies.map(company => (
                    <label key={company.id} className="flex items-center justify-between p-2.5 rounded-lg hover:bg-white hover:shadow-sm cursor-pointer transition-all border border-transparent hover:border-slate-100 group">
                      <div className="flex items-center gap-3">
                        <input type="checkbox" checked={selectedCompanies.includes(company.id)} onChange={() => toggleCompany(company.id)} className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4 border-slate-300" />
                        <span className="text-sm font-medium text-slate-700">{company.name}</span>
                      </div>
                      <span className={cn("text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider border", company.status === 'Activa' ? "bg-emerald-50 text-emerald-600 border-emerald-100" : "bg-slate-100 text-slate-500 border-slate-200")}>
                        {company.status}
                      </span>
                    </label>
                  ))}
                  {availableCompanies.length === 0 && <p className="text-center text-xs text-slate-400 p-2">No hay empresas registradas.</p>}
                </div>
              )}
              <div className="flex gap-3 mt-6 pt-2">
                <button onClick={() => setIsCompanyModalOpen(false)} className="flex-1 px-4 py-3 border border-slate-200 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-50 transition-colors">Cancelar</button>
                <button onClick={handleSaveCompanies} disabled={isSaving} className="flex justify-center items-center gap-2 flex-1 px-4 py-3 bg-blue-600 text-white rounded-xl text-sm font-bold hover:bg-blue-700 transition-colors shadow-md shadow-blue-600/20 disabled:opacity-70 disabled:cursor-not-allowed">
                  {isSaving && <Loader2 className="animate-spin" size={18} />}
                  {isSaving ? 'Guardando...' : 'Confirmar Acceso'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {userToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl relative animate-in zoom-in-95 duration-200 p-6 text-center">
            <div className="mx-auto w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-4">
              <AlertCircle className="text-red-600" size={24} />
            </div>
            <h3 className="text-lg font-black text-slate-900 mb-2">¿Eliminar a {userToDelete.name}?</h3>
            <p className="text-sm text-slate-500 mb-6">Esta acción es permanente y eliminará su acceso al sistema y su cuenta en Clerk. No se puede deshacer.</p>
            <div className="flex gap-3">
              <button onClick={() => setUserToDelete(null)} className="flex-1 px-4 py-3 border border-slate-200 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-50 transition-colors">Cancelar</button>
              <button onClick={handleDeleteUser} disabled={isDeletingId !== null} className="flex justify-center items-center gap-2 flex-1 px-4 py-3 bg-red-600 text-white rounded-xl text-sm font-bold hover:bg-red-700 transition-colors shadow-md shadow-red-600/20 disabled:opacity-70">
                {isDeletingId === userToDelete.id && <Loader2 className="animate-spin" size={18} />}
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUsuarios;