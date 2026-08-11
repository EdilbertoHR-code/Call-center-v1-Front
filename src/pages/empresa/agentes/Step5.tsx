import React, { useState, useRef } from 'react';
import {
  FileSpreadsheet, UserPlus, UploadCloud, Trash2, AlertCircle,
  Users, CheckCircle, Loader2, ChevronLeft, ChevronRight,
  Edit2, Check, CheckCircle2, Download, Database,
  Calendar, Clock, DollarSign, Mail, AlignLeft, ChevronDown, Info
} from 'lucide-react';
import * as Papa from 'papaparse';
import * as XLSX from 'xlsx';

export interface Contacto {
  nombre: string;
  apellido: string;
  telefono: string;
  codigoPais: string;
  customData: Record<string, string>;
}

const countryConfig: Record<string, {
  length: number; flag: string; name: string; code: string;
  placeholder: string; regex: RegExp; errorMsg: string;
}> = {
  '+52': { length: 10, flag: '🇲🇽', name: 'México',         code: '+52', placeholder: '55 1234 5678',  regex: /^[1-9]\d{9}$/,     errorMsg: '10 dígitos, sin iniciar con 0.' },
  '+1':  { length: 10, flag: '🇺🇸', name: 'Estados Unidos', code: '+1',  placeholder: '212 555 1234',  regex: /^[2-9]\d{9}$/,     errorMsg: '10 dígitos, sin iniciar con 0 ó 1.' },
  '+51': { length: 9,  flag: '🇵🇪', name: 'Perú',           code: '+51', placeholder: '912 345 678',   regex: /^9\d{8}$/,         errorMsg: '9 dígitos, debe iniciar con 9.' },
  '+55': { length: 11, flag: '🇧🇷', name: 'Brasil',         code: '+55', placeholder: '11 91234 5678', regex: /^[1-9]{2}9\d{8}$/, errorMsg: '11 dígitos, celular inicia con 9.' },
  '+57': { length: 10, flag: '🇨🇴', name: 'Colombia',       code: '+57', placeholder: '312 345 6789',  regex: /^3\d{9}$/,         errorMsg: '10 dígitos, debe iniciar con 3.' },
  '+56': { length: 9,  flag: '🇨🇱', name: 'Chile',          code: '+56', placeholder: '9 1234 5678',   regex: /^9\d{8}$/,         errorMsg: '9 dígitos, debe iniciar con 9.' },
};

interface Step5Props {
  form: any;
  setForm: React.Dispatch<React.SetStateAction<any>>;
  isEditing?: boolean;
}

const getSmartFieldProps = (key: string) => {
  const k = key.toLowerCase();
  if (k.includes('fecha')) return { type: 'date', icon: Calendar, placeholder: 'dd/mm/aaaa', prefix: '' };
  if (k.includes('hora')) return { type: 'time', icon: Clock, placeholder: '--:--', prefix: '' };
  if (k.includes('saldo') || k.includes('monto') || k.includes('pago') || k.includes('deuda') || k.includes('precio'))
    return { type: 'number', icon: DollarSign, placeholder: '0.00', prefix: '$' };
  if (k.includes('correo') || k.includes('email')) return { type: 'email', icon: Mail, placeholder: 'ejemplo@correo.com', prefix: '' };
  return { type: 'text', icon: AlignLeft, placeholder: 'Escribe aquí...', prefix: '' };
};


const CountrySelector: React.FC<{ value: string; onChange: (v: string) => void; }> = ({ value, onChange }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = countryConfig[value] || countryConfig['+52'];

  React.useEffect(() => {
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  return (
    <div ref={ref} className="relative h-full">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1.5 px-3 h-full font-bold text-slate-700 hover:bg-slate-100/80 transition-colors rounded-l-xl focus:outline-none whitespace-nowrap"
      >
        <span className="text-base leading-none">{current.flag}</span>
        <span className="text-[13px] tabular-nums hidden sm:inline-block">{current.code}</span>
        <ChevronDown size={11} className={`text-slate-400 transition-transform duration-150 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="absolute top-[calc(100%+6px)] left-0 z-50 bg-white border border-slate-200 rounded-2xl shadow-2xl shadow-slate-200/60 overflow-hidden w-48 animate-in fade-in zoom-in-95 duration-100">
          {Object.entries(countryConfig).map(([code, cfg]) => (
            <button
              key={code}
              type="button"
              onClick={() => { onChange(code); setOpen(false); }}
              className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left hover:bg-blue-50 transition-colors ${code === value ? 'bg-blue-50/60' : ''}`}
            >
              <span className="text-base shrink-0">{cfg.flag}</span>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-bold text-slate-700 truncate">{cfg.name}</p>
                <p className="text-[10px] text-slate-400 font-mono">{cfg.code} · {cfg.length} d</p>
              </div>
              {code === value && <CheckCircle2 size={13} className="text-blue-500 shrink-0" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};


const PhoneInput: React.FC<{
  codigo: string; telefono: string; onCodigoChange: (v: string) => void;
  onTelefonoChange: (v: string) => void; isValid: boolean;
}> = ({ codigo, telefono, onTelefonoChange, onCodigoChange, isValid }) => {
  const cfg = countryConfig[codigo] || countryConfig['+52'];
  const hasValue = telefono.length > 0;
  const isError = hasValue && !cfg.regex.test(telefono);
  const isFull = telefono.length >= cfg.length;

  return (
    <div className={`flex rounded-xl border border-slate-200 bg-slate-50 overflow-visible transition-all duration-200 focus-within:bg-white focus-within:shadow-sm
      ${isValid ? 'border-emerald-300 focus-within:ring-2 focus-within:ring-emerald-100' : isError ? 'border-rose-300 focus-within:ring-2 focus-within:ring-rose-100' : 'focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100'}`}>
      <div className="border-r border-slate-200 shrink-0 h-[42px]">
        <CountrySelector value={codigo} onChange={(v) => { onCodigoChange(v); onTelefonoChange(''); }} />
      </div>
      <div className="flex-1 flex items-center min-w-0">
        <input
          type="tel" inputMode="numeric" value={telefono} maxLength={cfg.length}
          onChange={e => onTelefonoChange(e.target.value.replace(/\D/g, '').slice(0, cfg.length))}
          placeholder={cfg.placeholder}
          className="w-full h-[42px] bg-transparent px-3 text-sm font-mono font-bold text-slate-800 placeholder:text-slate-400 placeholder:font-normal outline-none"
        />
        <div className="flex items-center gap-1.5 pr-3 shrink-0">
          {hasValue && !isValid && <span className={`text-[10px] font-bold tabular-nums hidden sm:inline-block ${isFull ? 'text-rose-400' : 'text-slate-400'}`}>{telefono.length}/{cfg.length}</span>}
          {isValid && <CheckCircle2 size={16} className="text-emerald-500 animate-in zoom-in duration-150" />}
          {isError && <AlertCircle size={16} className="text-rose-400 animate-in zoom-in duration-150" />}
        </div>
      </div>
    </div>
  );
};


export const Step5: React.FC<Step5Props> = ({ form, setForm, isEditing }) => {
  const [modo, setModo] = useState<'ARCHIVO' | 'MANUAL'>('ARCHIVO');
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  const [exito, setExito] = useState<string | null>(null);

  const [omitidosDup, setOmitidosDup] = useState(0);
  const [omitidosInc, setOmitidosInc] = useState(0);

  const dynamicFields: any[] = form.templateContactFields || [];

  const [nombreManual, setNombreManual] = useState('');
  const [apellidoManual, setApellidoManual] = useState('');
  const [telefonoManual, setTelefonoManual] = useState('');
  const [codigoPaisManual, setCodigoPaisManual] = useState('+52');
  const [customDataManual, setCustomDataManual] = useState<Record<string, string>>({});

  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [editNombre, setEditNombre] = useState('');
  const [editApellido, setEditApellido] = useState('');
  const [editTelefono, setEditTelefono] = useState('');
  const [editCodigo, setEditCodigo] = useState('+52');
  const [editCustom, setEditCustom] = useState<Record<string, string>>({});

  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 8; 

  const fileInputRef = useRef<HTMLInputElement>(null);
  const contactosActuales: Contacto[] = form.contactos || [];

  const cfgManual = countryConfig[codigoPaisManual] || countryConfig['+52'];
  const isPhoneValidManual = telefonoManual.length > 0 && cfgManual.regex.test(telefonoManual);

  const esDuplicado = (tel: string, codigo: string, excluir?: number): boolean =>
    contactosActuales.some((c, i) => c.telefono === tel.replace(/\D/g, '') && c.codigoPais === codigo && i !== excluir);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null); setExito(null); setOmitidosDup(0); setOmitidosInc(0); setCargando(true);
    const ext = file.name.split('.').pop()?.toLowerCase();

    try {
      let resultado = { validos: [] as Contacto[], incompletos: 0 };
      
      if (ext === 'csv') resultado = await procesarCSV(file);
      else if (ext === 'xlsx' || ext === 'xls') resultado = await procesarExcel(file);
      else throw new Error('Formato no soportado. Usa .csv, .xlsx o .xls');

      const { validos, incompletos } = resultado;
      const unicos = validos.filter(c => !esDuplicado(c.telefono, c.codigoPais));
      const duplicadosCount = validos.length - unicos.length;
      
      setOmitidosInc(incompletos);
      setOmitidosDup(duplicadosCount);

      if (unicos.length === 0) {
        setError(`No se cargó ningún contacto válido. Revisa que el archivo contenga las columnas requeridas completas y no haya duplicados.`);
      } else {
        setForm((p: any) => ({ ...p, contactos: [...(p.contactos || []), ...unicos] }));
        setExito(`${unicos.length} contactos cargados exitosamente.`);
      }
    } catch (err: any) {
      setError(err.message || 'Error al procesar el archivo.');
    } finally {
      setCargando(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDownloadTemplate = () => {
    const headers = ['nombre', 'apellido', 'telefono', 'codigo_pais', ...dynamicFields.map((f: any) => f.key)];
    const exampleRow = ['Juan', 'Pérez', '5512345678', '+52'];
    dynamicFields.forEach((f: any) => {
      const { type } = getSmartFieldProps(f.key);
      if (type === 'date') exampleRow.push('2026-12-31');
      else if (type === 'time') exampleRow.push('14:30');
      else if (type === 'number') exampleRow.push('1500.50');
      else exampleRow.push(`Dato para ${f.label}`);
    });
    const ws = XLSX.utils.aoa_to_sheet([headers, exampleRow]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Plantilla_Contactos');
    XLSX.writeFile(wb, 'plantilla_contactos.xlsx');
  };

  const procesarCSV = (file: File): Promise<{validos: Contacto[], incompletos: number}> =>
    new Promise((resolve, reject) => {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: ({ data }) => {
          try {
            let incompletos = 0;
            const validos = (data as any[])
              .map((row): Contacto | null => {
                const keys = Object.keys(row);
                const getVal = (k: string) => {
                  const found = keys.find(key => key.toLowerCase().trim() === k.toLowerCase().trim());
                  return found ? String(row[found] || '').trim() : '';
                };

                const nombre = getVal('nombre');
                const apellido = getVal('apellido');
                const telRaw = getVal('telefono') || getVal('teléfono');
                const rawPais = getVal('codigo_pais') || getVal('pais');
                const codigoPais = countryConfig[rawPais] ? rawPais : '+52';
                const telefono = telRaw.replace(/\D/g, '');
                const cfg = countryConfig[codigoPais] || countryConfig['+52'];

                if (!nombre || !apellido || !cfg.regex.test(telefono)) { incompletos++; return null; }

                const customData: Record<string, string> = {};
                let tieneTodosDin = true;
               for (const f of dynamicFields) {
                  let val = getVal(f.key);
                  
                  // MAGIA: Si es una fecha y viene en formato YYYY-MM-DD, lo volteamos a DD/MM/YYYY
                  if (val && f.key.toLowerCase().includes('fecha')) {
                    if (/^\d{4}-\d{2}-\d{2}/.test(val)) {
                      const parts = val.split('T')[0].split('-');
                      val = `${parts[2]}/${parts[1]}/${parts[0]}`;
                    } else if (/^\d{4}\/\d{2}\/\d{2}/.test(val)) {
                      const parts = val.split(' ')[0].split('/');
                      val = `${parts[2]}/${parts[1]}/${parts[0]}`;
                    }
                  }

                  if (!val) { tieneTodosDin = false; break; }
                  customData[f.key] = val;
                }
                if (!tieneTodosDin) { incompletos++; return null; }

                return { nombre, apellido, telefono, codigoPais, customData };
              }).filter((c: Contacto | null): c is Contacto => c !== null);
              
            resolve({ validos, incompletos });
          } catch (err) { reject(err); }
        },
        error: (err: any) => reject(err),
      });
    });

  const procesarExcel = async (file: File): Promise<{validos: Contacto[], incompletos: number}> => {
    const data = await file.arrayBuffer();
    const workbook = XLSX.read(data);
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 }) as any[][];

    if (rows.length < 2) throw new Error('El archivo Excel está vacío.');

    const headers = rows[0].map((h: any) => String(h || '').toLowerCase().trim());
    const idx = (k: string) => headers.indexOf(k.toLowerCase());
    const nomIdx = idx('nombre');
    const apIdx = idx('apellido');
    const telIdx = headers.findIndex(h => h === 'telefono' || h === 'teléfono');
    const paisIdx = headers.findIndex(h => h === 'codigo_pais' || h === 'pais');

    if (nomIdx === -1 || apIdx === -1 || telIdx === -1)
      throw new Error("Faltan columnas obligatorias (nombre, apellido, telefono) en el archivo.");

    const validos: Contacto[] = [];
    let incompletos = 0;

    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      if (!row?.length) continue;

      const nombre = String(row[nomIdx] || '').trim();
      const apellido = String(row[apIdx] || '').trim();
      const telRaw = String(row[telIdx] || '').trim();
      const rawPais = paisIdx !== -1 ? String(row[paisIdx] || '').trim() : '';
      const codigoPais = countryConfig[rawPais] ? rawPais : '+52';
      const telefono = telRaw.replace(/\D/g, '');
      const cfg = countryConfig[codigoPais] || countryConfig['+52'];

      if (!nombre || !apellido || !cfg.regex.test(telefono)) { incompletos++; continue; }

      const customData: Record<string, string> = {};
      let tieneTodosDin = true;
    for (const f of dynamicFields) {
        const fi = idx(f.key);
        let rawVal = fi !== -1 ? row[fi] : '';
        let val = '';

        if (rawVal !== undefined && rawVal !== null && rawVal !== '') {
            // MAGIA: Si el nombre del campo incluye "fecha"
            if (f.key.toLowerCase().includes('fecha')) {
                // Si Excel lo mandó como un número serial (Ej. 46112)
                if (typeof rawVal === 'number') {
                    // Fórmula para convertir número serial de Excel a Fecha real
                    const date = new Date(Math.round((rawVal - 25569) * 86400 * 1000));
                    const dia = date.getUTCDate().toString().padStart(2, '0');
                    const mes = (date.getUTCMonth() + 1).toString().padStart(2, '0');
                    const anio = date.getUTCFullYear();
                    val = `${dia}/${mes}/${anio}`;
                } else {
                    // Si ya es texto pero viene como YYYY-MM-DD
                    val = String(rawVal).trim();
                    if (/^\d{4}-\d{2}-\d{2}/.test(val)) {
                        const parts = val.split('T')[0].split('-');
                        val = `${parts[2]}/${parts[1]}/${parts[0]}`;
                    }
                }
            } else {
                val = String(rawVal).trim();
            }
        }

        if (!val) { tieneTodosDin = false; break; }
        customData[f.key] = val;
      }
      if (!tieneTodosDin) { incompletos++; continue; }

      validos.push({ nombre, apellido, telefono, codigoPais, customData });
    }
    return { validos, incompletos };
  };

  const agregarManual = (e: React.FormEvent) => {
    e.preventDefault(); setError(null);
    if (!nombreManual.trim()) return setError('El nombre es obligatorio.');
    if (!apellidoManual.trim()) return setError('El apellido es obligatorio.');
    if (!telefonoManual.trim()) return setError('El teléfono es obligatorio.');

    for (const f of dynamicFields) {
      if (!customDataManual[f.key]?.trim()) return setError(`El campo "${f.label}" es obligatorio.`);
    }

    const tel = telefonoManual.trim().replace(/\D/g, '');
    const cfg = countryConfig[codigoPaisManual];

    if (!cfg.regex.test(tel)) return setError(cfg.errorMsg);
    if (esDuplicado(tel, codigoPaisManual)) return setError('Este número ya está en la lista.');

    setForm((p: any) => ({
      ...p, contactos: [...(p.contactos || []), {
        nombre: nombreManual.trim(), apellido: apellidoManual.trim(),
        telefono: tel, codigoPais: codigoPaisManual, customData: { ...customDataManual }
      }]
    }));

    setNombreManual(''); setApellidoManual(''); setTelefonoManual('');
    setCodigoPaisManual('+52'); setCustomDataManual({});
    setExito('Contacto añadido correctamente.');
    setTimeout(() => setExito(null), 3000);
  };

  const eliminarContacto = (index: number) => {
    setForm((p: any) => ({ ...p, contactos: p.contactos.filter((_: any, i: number) => i !== index) }));
    if (editIndex === index) setEditIndex(null);
  };

  const iniciarEdicion = (index: number, c: Contacto) => {
    setEditIndex(index); setEditNombre(c.nombre); setEditApellido(c.apellido);
    setEditTelefono(c.telefono); setEditCodigo(c.codigoPais || '+52'); setEditCustom(c.customData || {});
  };

  const cancelarEdicion = () => { setEditIndex(null); setEditCustom({}); };

  const guardarEdicion = (index: number) => {
    setError(null);
    const tel = editTelefono.trim().replace(/\D/g, '');
    const cfg = countryConfig[editCodigo];
    
    if (!editNombre.trim() || !editApellido.trim() || !editTelefono.trim()) 
      return setError('Nombre, Apellido y Teléfono son obligatorios.');
    for (const f of dynamicFields) {
      if (!editCustom[f.key]?.trim()) return setError(`Falta el dato: ${f.label}`);
    }
    if (!cfg.regex.test(tel)) return setError(cfg.errorMsg);
    if (esDuplicado(tel, editCodigo, index)) return setError('Este número ya existe.');

    const updated = [...contactosActuales];
    updated[index] = { nombre: editNombre.trim(), apellido: editApellido.trim(), telefono: tel, codigoPais: editCodigo, customData: { ...editCustom } };
    setForm((p: any) => ({ ...p, contactos: updated }));
    cancelarEdicion();
  };

  const totalPages = Math.ceil(contactosActuales.length / ITEMS_PER_PAGE);
  const indexOfLast = currentPage * ITEMS_PER_PAGE;
  const indexOfFirst = indexOfLast - ITEMS_PER_PAGE;
  const currentContacts = contactosActuales.slice(indexOfFirst, indexOfLast);
  const goToPage = (p: number) => setCurrentPage(Math.max(1, Math.min(p, totalPages)));

  return (
    <div className="flex flex-col h-full animate-in slide-in-from-right-6 space-y-6 pb-10">

      {/* Header Limpio */}
      <div className="text-center space-y-1.5 mt-2">
        <h2 className="text-2xl font-black text-slate-900 tracking-tight">
          Base de <span className="text-blue-600">Prospectos</span>
        </h2>
        <p className="text-slate-500 text-[13px] font-medium">
          Sube tu lista de contactos en formato CSV o agrégalos manualmente.
        </p>
      </div>

      {/* Toggle Archivo / Manual */}
      <div className="flex justify-center px-4">
        <div className="bg-slate-100/80 p-1 rounded-xl flex gap-1 border border-slate-200/60 w-full max-w-[320px]">
          {(['ARCHIVO', 'MANUAL'] as const).map((m) => (
            <button
              key={m}
              onClick={() => { setModo(m); setError(null); setExito(null); setOmitidosInc(0); setOmitidosDup(0); }}
              className={`flex-1 flex justify-center items-center gap-2 py-2 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all duration-300
                ${modo === m ? 'bg-white shadow-sm text-blue-600 border border-slate-200/50' : 'text-slate-500 hover:text-slate-700'}`}
            >
              {m === 'ARCHIVO' ? <FileSpreadsheet size={14} /> : <UserPlus size={14} />}
              <span>{m === 'ARCHIVO' ? 'Archivo' : 'Manual'}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Panel principal de carga */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm mx-2 md:mx-0">
        
        {modo === 'ARCHIVO' ? (
          <div className="flex flex-col items-center">
            {/* Info de columnas (Sutil) */}
            <div className="mb-5 w-full bg-slate-50 border border-slate-100 rounded-xl p-3.5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div className="flex-1">
                <p className="text-[11px] font-bold text-slate-600 mb-1.5 flex items-center gap-1.5 uppercase tracking-wider">
                  <Database size={12} className="text-slate-400" /> Columnas del Archivo
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {['nombre', 'apellido', 'telefono', 'codigo_pais', ...dynamicFields.map(f => f.key)].map(col => (
                    <span key={col} className="text-[10px] bg-white border border-slate-200 text-slate-500 px-2 py-0.5 rounded-md font-mono">{col}</span>
                  ))}
                </div>
              </div>
              <button onClick={handleDownloadTemplate} className="w-full md:w-auto px-4 py-2 bg-white border border-slate-200 rounded-lg text-[11px] font-bold text-slate-600 hover:text-blue-600 hover:border-blue-200 transition-all flex justify-center items-center gap-1.5">
                <Download size={12} /> Bajar Plantilla
              </button>
            </div>

            <input type="file" accept=".csv,.xlsx,.xls" className="hidden" ref={fileInputRef} onChange={handleFileUpload} disabled={cargando} />

            <div onClick={() => !cargando && fileInputRef.current?.click()} className={`w-full border-2 border-dashed rounded-2xl p-8 text-center transition-all duration-300 cursor-pointer flex flex-col items-center justify-center min-h-[160px] ${cargando ? 'bg-slate-50 border-slate-200 cursor-wait' : 'border-slate-200 bg-slate-50 hover:bg-blue-50/50 hover:border-blue-400'}`}>
              {cargando ? (
                <div className="flex flex-col items-center gap-3 animate-in fade-in">
                  <Loader2 size={24} className="text-blue-500 animate-spin" />
                  <p className="text-[11px] font-bold text-slate-600">Validando datos...</p>
                </div>
              ) : (
                <div className="flex flex-col items-center animate-in fade-in zoom-in-95">
                  <div className="w-12 h-12 bg-white rounded-xl shadow-sm border border-slate-100 flex items-center justify-center mb-3 text-blue-500">
                    <UploadCloud size={24} strokeWidth={2} />
                  </div>
                  <p className="text-sm font-black text-slate-800">Cargar Archivo CSV/Excel</p>
                  <p className="text-[10px] text-slate-400 mt-1.5 max-w-xs leading-relaxed px-4">
                    Arrastra tu archivo aquí. Las filas incompletas se omitirán automáticamente.
                  </p>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* ── MODO MANUAL ───────────────────────────────────────────────── */
          <form onSubmit={agregarManual} className="space-y-4 max-w-2xl mx-auto">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Nombre *</label>
                <input type="text" value={nombreManual} onChange={e => setNombreManual(e.target.value)} placeholder="Ej. Carlos" className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-lg text-sm focus:border-blue-400 outline-none transition-all" required />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Apellido *</label>
                <input type="text" value={apellidoManual} onChange={e => setApellidoManual(e.target.value)} placeholder="Ej. Slim" className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-lg text-sm focus:border-blue-400 outline-none transition-all" required />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Teléfono Móvil *</label>
                <PhoneInput codigo={codigoPaisManual} telefono={telefonoManual} onCodigoChange={setCodigoPaisManual} onTelefonoChange={setTelefonoManual} isValid={isPhoneValidManual} />
              </div>

              {dynamicFields.length > 0 && (
                <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 mt-1 border-t border-slate-100">
                  {dynamicFields.map((field: any) => {
                    const { type, icon: Icon, placeholder, prefix } = getSmartFieldProps(field.key);
                    return (
                      <div key={field.key}>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 line-clamp-1" title={field.label}>
                          {field.label} *
                        </label>
                        <div className="relative flex items-center">
                          <span className="absolute left-3 text-slate-400 pointer-events-none"><Icon size={14} /></span>
                          {prefix && <span className="absolute left-8 text-slate-500 font-bold text-sm pointer-events-none">{prefix}</span>}
                          <input type={type} step={type === 'number' ? 'any' : undefined} value={customDataManual[field.key] || ''} onChange={e => setCustomDataManual({ ...customDataManual, [field.key]: e.target.value })} placeholder={placeholder} required className={`w-full py-2.5 pr-3 bg-white border border-slate-200 rounded-lg text-sm focus:border-blue-400 outline-none transition-all ${prefix ? 'pl-12' : 'pl-9'}`} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex justify-end pt-3">
              <button type="submit" disabled={!isPhoneValidManual} className={`px-6 py-2.5 font-bold text-[11px] uppercase tracking-widest rounded-lg transition-all flex items-center gap-2
                ${isPhoneValidManual ? 'bg-slate-900 text-white hover:bg-slate-800' : 'bg-slate-100 text-slate-400 cursor-not-allowed'}`}>
                <UserPlus size={14} /> Añadir
              </button>
            </div>
          </form>
        )}

        {/* Mensajes de feedback limpios */}
        {error && <div className="mt-4 flex items-center gap-2 text-rose-600 bg-rose-50 px-4 py-2.5 rounded-lg text-[11px] font-bold animate-in shake"><AlertCircle size={14} /> {error}</div>}
        {(exito || omitidosInc > 0 || omitidosDup > 0) && (
          <div className="mt-4 flex flex-wrap gap-2 animate-in fade-in">
            {exito && <div className="flex items-center gap-1.5 text-emerald-700 bg-emerald-50 px-3 py-2 rounded-lg text-[10px] font-bold"><CheckCircle size={13} /> {exito}</div>}
            {omitidosInc > 0 && <div className="flex items-center gap-1.5 text-amber-700 bg-amber-50 px-3 py-2 rounded-lg text-[10px] font-bold"><Info size={13} /> {omitidosInc} incompletos omitidos.</div>}
            {omitidosDup > 0 && <div className="flex items-center gap-1.5 text-slate-600 bg-slate-50 px-3 py-2 rounded-lg text-[10px] font-bold"><Users size={13} /> {omitidosDup} duplicados omitidos.</div>}
          </div>
        )}
      </div>

      {/* ── TABLA DE CONTACTOS PROFESIONAL ─────────────────────────────────── */}
      {contactosActuales.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm mx-2 md:mx-0 overflow-hidden flex flex-col">
          {/* Header Tabla */}
          <div className="bg-slate-50 border-b border-slate-200 px-5 py-3 flex justify-between items-center">
            <h3 className="text-[12px] font-black text-slate-800 uppercase tracking-widest">
              Directorio Activo <span className="bg-slate-200 text-slate-600 px-2 py-0.5 rounded-md ml-2">{contactosActuales.length}</span>
            </h3>
          </div>

          {/* Cuerpo Tabla (Desktop) / Tarjetas compactas (Móvil) */}
          <div className="divide-y divide-slate-100 overflow-x-auto">
            {currentContacts.map((contacto, i) => {
              const globalIndex = indexOfFirst + i;
              const isEditingThis = editIndex === globalIndex;
              const cfgRow = countryConfig[contacto.codigoPais || '+52'] || countryConfig['+52'];

              if (isEditingThis) {
                return (
                  <div key={globalIndex} className="p-4 bg-slate-50 animate-in fade-in">
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 mb-3">
                      <input type="text" value={editNombre} onChange={e => setEditNombre(e.target.value)} placeholder="Nombre" className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-[12px] focus:border-blue-400 outline-none" />
                      <input type="text" value={editApellido} onChange={e => setEditApellido(e.target.value)} placeholder="Apellido" className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-[12px] focus:border-blue-400 outline-none" />
                      <div className="sm:col-span-2 md:col-span-2">
                        <PhoneInput codigo={editCodigo} telefono={editTelefono} onCodigoChange={setEditCodigo} onTelefonoChange={setEditTelefono} isValid={editTelefono.length > 0 && (countryConfig[editCodigo] || countryConfig['+52']).regex.test(editTelefono)} />
                      </div>
                      {dynamicFields.map((f: any) => (
                        <div key={f.key} className="relative flex items-center md:col-span-2">
                           <input type={getSmartFieldProps(f.key).type} value={editCustom[f.key] || ''} onChange={e => setEditCustom({ ...editCustom, [f.key]: e.target.value })} placeholder={f.label} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-[12px] focus:border-blue-400 outline-none" />
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-end gap-2">
                      <button onClick={cancelarEdicion} className="px-3 py-1.5 bg-white border border-slate-200 text-slate-500 text-[10px] font-bold uppercase rounded-md hover:bg-slate-50">Cancelar</button>
                      <button onClick={() => guardarEdicion(globalIndex)} className="px-3 py-1.5 bg-blue-600 text-white text-[10px] font-bold uppercase rounded-md hover:bg-blue-700">Guardar</button>
                    </div>
                  </div>
                );
              }

              return (
                <div key={globalIndex} className="p-3 md:px-5 md:py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-slate-50/50 transition-colors group">
                  
                  {/* Info Principal */}
                  <div className="flex items-center gap-3 min-w-[200px]">
                    <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-bold text-[10px] shrink-0 border border-slate-200">
                      {contacto.nombre[0]}{contacto.apellido?.[0] || ''}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold text-slate-800 truncate">{contacto.nombre} {contacto.apellido}</p>
                      <p className="text-[11px] text-slate-500 font-mono mt-0.5">{cfgRow.flag} {contacto.codigoPais} {contacto.telefono}</p>
                    </div>
                  </div>

                  {/* Datos Dinámicos (Tabla estilo flex) */}
                  <div className="flex-1 flex flex-wrap gap-2 md:justify-end pr-2">
                    {Object.entries(contacto.customData || {}).map(([k, v]) => (
                      <div key={k} className="bg-white border border-slate-200 px-2.5 py-1 rounded-md flex flex-col justify-center max-w-[140px]">
                        <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest truncate">{k.replace(/_/g, ' ')}</span>
                        <span className="text-[11px] font-medium text-slate-700 truncate">{String(v)}</span>
                      </div>
                    ))}
                  </div>

                  {/* Acciones */}
                  <div className="flex gap-1 md:opacity-0 md:group-hover:opacity-100 transition-opacity shrink-0 border-t md:border-none pt-2 md:pt-0 border-slate-100 w-full md:w-auto justify-end">
                    <button onClick={() => iniciarEdicion(globalIndex, contacto)} className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"><Edit2 size={14} /></button>
                    <button onClick={() => eliminarContacto(globalIndex)} className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-md transition-colors"><Trash2 size={14} /></button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Paginación */}
          {totalPages > 1 && (
            <div className="bg-slate-50 border-t border-slate-200 px-4 py-2.5 flex justify-between items-center">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                Pág {currentPage} de {totalPages}
              </span>
              <div className="flex gap-1">
                <button onClick={() => goToPage(currentPage - 1)} disabled={currentPage === 1} className="p-1.5 bg-white border border-slate-200 rounded-md disabled:opacity-50 hover:bg-slate-100"><ChevronLeft size={14} /></button>
                <button onClick={() => goToPage(currentPage + 1)} disabled={currentPage === totalPages} className="p-1.5 bg-white border border-slate-200 rounded-md disabled:opacity-50 hover:bg-slate-100"><ChevronRight size={14} /></button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};