import React, { useState, useEffect, useRef } from 'react';
import {
  Play, Loader2, AlertCircle, ChevronLeft, ChevronRight,
  Bot, VolumeX, Mic, User, CheckCircle2, Sparkles, XCircle,
  Users, UserRound, Lock
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../../../config/api';

const formatVoiceName = (rawName: string) => {
  if (!rawName) return 'Voz';
  return String(rawName)
    .split('-')[0]
    .replace(/_/g, ' ')
    .split(' ')
    .filter(word => word.length > 0)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ') || 'Voz';
};

const formatProvider = (provider: string) => {
  if (!provider) return 'API';
  const p = provider.toLowerCase();
  if (p.includes('eleven')) return '11LABS';
  if (p.includes('play')) return 'PLAY.HT';
  if (p.includes('deep')) return 'DEEPGRAM';
  if (p.includes('open')) return 'OPENAI';
  if (p.includes('azure') || p.includes('microsoft')) return 'AZURE';
  return provider.toUpperCase().substring(0, 8);
};

// ✨ BANDERAS Y PAÍSES ✨
const getCountryInfo = (locale: string) => {
  if (!locale) return '🌐 GLOBAL';
  const loc = String(locale).toLowerCase();
  
  if (loc.includes('global') || loc.includes('multi')) return '🌐 GLOBAL';

  if (loc.includes('mx') || loc === 'es-mx') return '🇲🇽 MÉXICO';
  if (loc === 'es' || loc.includes('es-es')) return '🇪🇸 ESPAÑA';
  if (loc.includes('ar') || loc === 'es-ar') return '🇦🇷 ARGENTINA';
  if (loc.includes('co') || loc === 'es-co') return '🇨🇴 COLOMBIA';
  if (loc.includes('cl') || loc === 'es-cl') return '🇨🇱 CHILE';
  if (loc.includes('pe') || loc === 'es-pe') return '🇵🇪 PERÚ';
  if (loc.includes('ve') || loc === 'es-ve') return '🇻🇪 VENEZUELA';
  if (loc.includes('es-')) return '🌎 ESPAÑOL'; 

  if (loc.includes('us') || loc === 'en-us') return '🇺🇸 EE.UU.';
  if (loc.includes('gb') || loc.includes('uk') || loc === 'en-gb') return '🇬🇧 REINO UNIDO';
  if (loc.includes('ie') || loc === 'en-ie') return '🇮🇪 IRLANDA';
  if (loc.includes('ru') || loc === 'ru-ru') return '🇷🇺 RUSIA';
  if (loc.includes('br') || loc.includes('pt')) return '🇧🇷 BRASIL';

  if (loc === 'en') return '🇺🇸 INGLÉS';

  const fallback = loc.split('-')[1] || loc;
  return `🌐 ${fallback.toUpperCase()}`;
};

const guessGender = (name: string): 'Femenina' | 'Masculina' | null => {
  if (!name) return null;
  const cleanName = name.trim().toLowerCase();
  const lastWord = cleanName.split(' ').pop() || '';

  if (/\b(maria|maría|sofia|sofía|ana|laura|carmen|diana|paola|andrea|luisa|alondra|isabel|elena|paloma)\b/.test(cleanName)) return 'Femenina';
  if (/\b(juan|carlos|pedro|luis|jose|josé|javier|diego|miguel|angel|ángel|hector|héctor|pablo|adam|alex|andrei|agustín|alejandro|antonio|arcas|angus)\b/.test(cleanName)) return 'Masculina';

  const femaleExceptions = ['carmen', 'inés', 'ines', 'luz', 'beatriz', 'raquel', 'marisol', 'abigail', 'rachel', 'sarah'];
  if (femaleExceptions.includes(lastWord)) return 'Femenina';

  if (lastWord.endsWith('a')) return 'Femenina';
  if (lastWord.endsWith('o') || lastWord.endsWith('os') || lastWord.endsWith('us') || lastWord.endsWith('i')) return 'Masculina';

  return null; 
};

// ✨ EXTRACTOR DE GÉNERO INFALIBLE ✨
const extractVoiceGender = (v: any, formattedName: string) => {
  // 1. Buscamos si la API nos lo dice directamente
  const g = String(v.gender || v.genero || v.type || v.labels?.gender || '').toLowerCase();
  if (g.includes('fema') || g.includes('feme') || g === 'f' || g.includes('mujer')) return 'Femenina';
  if (g.includes('male') || g.includes('masc') || g === 'm' || g.includes('hombre')) return 'Masculina';
  
  // 2. Si la API no lo trae (pasa mucho con 11labs), adivinamos por el nombre
  const guessed = guessGender(formattedName);
  if (guessed) return guessed;

  // 3. Fallback
  return 'Femenina'; 
};

interface Step3Props {
  form: any;
  setForm: React.Dispatch<React.SetStateAction<any>>;
  handleInputChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  isPlaying: string | null;
  setIsPlaying: React.Dispatch<React.SetStateAction<string | null>>;
}

export const Step3: React.FC<Step3Props> = ({ form, setForm, handleInputChange, isPlaying, setIsPlaying }) => {
  const [filterGender, setFilterGender] = useState<'TODOS' | 'Mujeres' | 'Hombres'>('TODOS');
  const [voices, setVoices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [nameError, setNameError] = useState<string | null>(null);
  
  // Mostrar 10 para 2 filas de 5 en escritorio
  const itemsPerPage = 10; 
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const predictedGender = guessGender(form.name);

  const fetchVoices = async () => {
    try {
      setLoading(true);
      setError(false);
      const response = await api.get('/vapi/voces');
      
      setVoices(response.data || []);
    

      const initialVoice = response.data?.[0];
      if (!form.voiceId && initialVoice) {
        const initVoiceId = initialVoice.vapi_voiceId || initialVoice.id;
        const initProvider = initialVoice.vapi_provider || initialVoice.vapiProvider || '11labs';
        if (initVoiceId) {
          setForm((prev: any) => ({ ...prev, voiceId: initVoiceId, voiceProvider: initProvider }));
        }
      }
    } catch (error) {
      console.error('❌ Error al cargar voces:', error);
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVoices();
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  // ✨ EL FILTRO MÁGICO ✨
  const filteredVoices = voices.filter(v => {
    if (!v) return false;
    
    const displayName = formatVoiceName(v.name || v.nombre);
    const voiceGender = extractVoiceGender(v, displayName);
    
    if (filterGender === 'Mujeres' && voiceGender !== 'Femenina') return false;
    if (filterGender === 'Hombres' && voiceGender !== 'Masculina') return false;
    
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filteredVoices.length / itemsPerPage));
  const currentVoices = filteredVoices.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  useEffect(() => {
    setCurrentPage(1);
  }, [filterGender]);

  const handlePrevPage = () => setCurrentPage(p => Math.max(p - 1, 1));
  const handleNextPage = () => setCurrentPage(p => Math.min(p + 1, totalPages));

  const togglePlay = (e: React.MouseEvent, voiceId: string, previewUrl: string, isLocked: boolean) => {
    e.stopPropagation();
    if (!previewUrl || isLocked) return;

    if (isPlaying === voiceId) {
      audioRef.current?.pause();
      setIsPlaying(null);
    } else {
      audioRef.current?.pause();
      const newAudio = new Audio(previewUrl);
      newAudio.play().catch(err => console.error('Error reproduciendo audio:', err));
      newAudio.onended = () => setIsPlaying(null);
      audioRef.current = newAudio;
      setIsPlaying(voiceId);
    }
  };

  const validateName = (name: string) => {
    if (!name.trim()) {
      setNameError('El nombre es obligatorio.');
      return;
    }
    if (name.length < 3) {
      setNameError('El nombre debe tener al menos 3 caracteres.');
      return;
    }
    if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑ]/.test(name)) {
      setNameError('El nombre debe comenzar con una letra válida.');
      return;
    }
    setNameError(null);
  };

  const onNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleInputChange(e);
    validateName(e.target.value);
  };

  return (
    <div className="max-w-5xl mx-auto w-full animate-in fade-in slide-in-from-bottom-4 duration-300">
      
      {/* ENCABEZADO */}
      <div className="mb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight inline-flex items-center gap-2">
            <User className="text-blue-600" size={24} />
            Identidad del Agente
          </h2>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Define el nombre y la voz con la que interactuará tu Inteligencia Artificial.
          </p>
        </div>
      </div>

      <div className="space-y-4">
        
        {/* 1. NOMBRE DEL AGENTE */}
        <div className={`bg-gradient-to-br from-blue-50 to-indigo-50/30 border rounded-2xl p-4 sm:p-5 shadow-sm transition-colors duration-300
          ${nameError ? 'border-rose-200 bg-rose-50/30' : 'border-blue-100/50'}`}>
          
          <div className="grid grid-cols-1 gap-4 max-w-xl mx-auto">
            <div>
              <label className="text-[10px] font-black text-blue-900 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                <Sparkles size={14} className="text-blue-500" />
                ¿Cómo se llamará el Asistente? <span className="text-rose-500">*</span>
              </label>
              
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none transition-colors group-focus-within:text-blue-600 text-slate-400">
                  <Bot size={18} />
                </div>
                <input 
                  type="text" 
                  name="name" 
                  value={form.name || ''} 
                  onChange={onNameChange} 
                  onBlur={(e) => validateName(e.target.value)}
                  placeholder="Ej. Sofía, Carlos, Asesor IA..." 
                  className={`w-full bg-white border shadow-sm rounded-xl py-3 pl-11 pr-10 text-sm font-bold text-slate-800 placeholder:font-semibold placeholder:text-slate-400 outline-none transition-all
                    ${nameError 
                      ? 'border-rose-400 focus:ring-4 focus:ring-rose-500/10' 
                      : 'border-slate-200 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10'}`}
                />
                
                {form.name && !nameError && (
                  <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none">
                    <CheckCircle2 size={18} className="text-emerald-500 animate-in zoom-in" />
                  </div>
                )}
                {nameError && (
                  <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none">
                    <XCircle size={18} className="text-rose-500 animate-in zoom-in" />
                  </div>
                )}
              </div>
              
              {nameError && (
                <p className="text-[10px] text-rose-500 mt-2 font-bold flex items-center gap-1 px-1 animate-in slide-in-from-top-1">
                  <AlertCircle size={10} /> {nameError}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* 2. SELECCIÓN DE VOZ */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-lg shadow-slate-200/30 flex flex-col min-h-[420px] overflow-hidden">
          
          <div className="bg-slate-50/80 px-4 sm:px-5 py-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center border border-blue-200/50 shadow-sm">
                <Mic size={16} strokeWidth={2.5} />
              </div>
              <div>
                <h3 className="text-xs font-black text-slate-900 tracking-tight">Catálogo de Voces</h3>
                <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Selecciona un modelo acústico</p>
              </div>
            </div>

            <div className="flex items-center bg-slate-200/60 p-1 rounded-lg">
              {[
                { id: 'TODOS', label: 'Todos', icon: Users },
                { id: 'Mujeres', label: 'Mujeres', icon: UserRound },
                { id: 'Hombres', label: 'Hombres', icon: User }
              ].map((g) => {
                const Icon = g.icon;
                const isSelected = filterGender === g.id;
                return (
                  <button
                    key={g.id}
                    onClick={() => setFilterGender(g.id as any)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[9px] font-black uppercase tracking-wider transition-all
                      ${isSelected 
                        ? 'bg-white shadow-sm text-blue-600' 
                        : 'text-slate-500 hover:text-slate-800'}`}
                  >
                    <Icon size={12} strokeWidth={isSelected ? 3 : 2} />
                    {g.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex-1 p-4 sm:p-5 flex flex-col bg-white relative">
            {loading ? (
               <div className="absolute inset-0 flex flex-col items-center justify-center text-blue-500 z-10 bg-white/80 backdrop-blur-sm">
                 <Loader2 size={28} className="animate-spin mb-2" />
                 <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Cargando voces...</span>
               </div>
            ) : error ? (
              <div className="flex-1 flex flex-col items-center justify-center text-rose-500 bg-rose-50/50 rounded-xl border border-rose-100 p-6 text-center">
                 <AlertCircle size={28} className="mb-2 opacity-50" />
                 <p className="text-xs font-bold text-rose-900">Error de conexión</p>
                 <button onClick={fetchVoices} className="mt-3 text-[10px] font-black uppercase tracking-widest text-white bg-rose-500 px-4 py-2 rounded-lg hover:bg-rose-600 transition-all shadow-sm">
                   Reintentar Conexión
                 </button>
              </div>
            ) : filteredVoices.length === 0 ? (
               <div className="flex-1 flex flex-col items-center justify-center text-slate-400 bg-slate-50 rounded-xl border border-slate-100 p-6 text-center">
                 <VolumeX size={28} className="mb-2 opacity-40" />
                 <p className="text-xs font-bold text-slate-600">No hay voces disponibles</p>
                 <p className="text-[10px] mt-1 font-medium">Prueba cambiando el filtro.</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 flex-1 content-start">
                  {currentVoices.map((voice) => {
                    const safeVoiceId = voice.vapi_voiceId || voice.id;
                    const safeProvider = voice.vapi_provider || voice.vapiProvider || '?';
                    const safePreviewUrl = voice.previewUrl || voice.preview_url;
                    
                    const isSelected = Boolean(form.voiceId) && form.voiceId === safeVoiceId;
                    const isPlayingThis = isPlaying === safeVoiceId;
                    const hasPreview = Boolean(safePreviewUrl);
                    
                    const displayName = formatVoiceName(voice.name || voice.nombre);
                    const genderTag = extractVoiceGender(voice, displayName);
                    const countryTag = getCountryInfo(voice.locale || voice.lang);
                    const providerTag = formatProvider(safeProvider);

                    const isGenderLocked = predictedGender && predictedGender !== genderTag;

                    return (
                      <div 
                        key={safeVoiceId}
                        onClick={() => {
                          if (isGenderLocked) {
                            toast.error(`Conflicto de género`, {
                              description: `Has nombrado al agente "${form.name}", por lo que no puedes asignarle una voz ${genderTag.toLowerCase()}.`
                            });
                            return;
                          }
                          setForm((p: any) => ({ ...p, voiceId: safeVoiceId, voiceProvider: safeProvider }));
                        }}
                        className={`relative flex flex-col items-center justify-center text-center p-4 rounded-2xl border transition-all group h-full
                          ${isGenderLocked 
                            ? 'opacity-40 grayscale-[50%] cursor-not-allowed bg-slate-50 border-slate-200' 
                            : 'cursor-pointer hover:border-blue-300 hover:shadow-sm bg-white'
                          }
                          ${isSelected && !isGenderLocked
                            ? 'border-blue-500 bg-blue-50/40 shadow-md ring-2 ring-blue-500/20' 
                            : 'border-slate-200'
                          }`}
                      >
                        {isSelected && !isGenderLocked && (
                          <div className="absolute top-2 right-2 text-blue-500 animate-in zoom-in duration-200">
                            <CheckCircle2 size={16} className="fill-blue-100 bg-white rounded-full" />
                          </div>
                        )}
                        
                        {isGenderLocked && (
                          <div className="absolute top-2 right-2 text-slate-400">
                            <Lock size={14} />
                          </div>
                        )}

                        <div 
                          onClick={(e) => hasPreview ? togglePlay(e, safeVoiceId, safePreviewUrl, !!isGenderLocked) : e.stopPropagation()}
                          className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 shadow-sm shrink-0 transition-all 
                            ${(!hasPreview || isGenderLocked) ? 'opacity-50 cursor-not-allowed bg-slate-100 text-slate-400' : 'cursor-pointer'}
                            ${isPlayingThis 
                              ? 'bg-blue-600 text-white scale-110 shadow-lg shadow-blue-500/40 ring-4 ring-blue-200' 
                              : hasPreview && !isGenderLocked
                                ? 'bg-slate-50 border border-slate-200 text-slate-500 group-hover:bg-blue-100 group-hover:text-blue-600 group-hover:border-blue-200 group-hover:scale-105' 
                                : ''
                            }`}
                        >
                          {isPlayingThis ? (
                            <div className="flex items-end gap-[2px] h-4">
                              <div className="w-[2px] bg-white animate-eq h-2 rounded-full"></div>
                              <div className="w-[2px] bg-white animate-eq-slow h-4 rounded-full"></div>
                              <div className="w-[2px] bg-white animate-eq-fast h-3 rounded-full"></div>
                            </div>
                          ) : hasPreview && !isGenderLocked ? (
                            <Play size={16} fill="currentColor" className="ml-1" />
                          ) : (
                            <VolumeX size={16} />
                          )}
                        </div>
                        
                        <h3 className={`font-black text-sm w-full truncate px-1 mb-2.5 
                          ${isSelected && !isGenderLocked ? 'text-blue-900' : 'text-slate-800'}`}>
                          {displayName}
                        </h3>
                        
                        {/* ✨ TAGS DISEÑO EXACTO A LA CAPTURA ✨ */}
                        <div className="flex flex-col items-center gap-1.5 w-full">
                          
                          {/* Fila 1: Genero y País */}
                          <div className="flex items-center justify-center gap-1.5 w-full flex-wrap">
                            <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-md border tracking-wider
                              ${genderTag === 'Femenina' 
                                ? 'bg-pink-50 text-pink-600 border-pink-200' 
                                : 'bg-indigo-50 text-indigo-600 border-indigo-200'}`}>
                              {genderTag === 'Femenina' ? 'FEM' : 'MASC'}
                            </span>
                            
                            <span className="text-[9px] font-black uppercase bg-emerald-50 text-emerald-600 border border-emerald-200 px-2 py-0.5 rounded-md tracking-wider flex items-center gap-1 truncate max-w-[90px]" title={countryTag}>
                              {countryTag}
                            </span>
                          </div>

                          {/* Fila 2: Proveedor */}
                          <span className="text-[9px] font-black uppercase bg-slate-50 text-slate-500 border border-slate-200 px-2 py-0.5 rounded-md tracking-wider">
                            {providerTag}
                          </span>

                        </div>
                      </div>
                    );
                  })}
                </div>

                {totalPages > 1 && (
                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                     <button
                      onClick={handlePrevPage}
                      disabled={currentPage === 1}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                    >
                      <ChevronLeft size={14} strokeWidth={3} /> Anterior
                    </button>
                    
                    <div className="flex items-center gap-1.5 hidden sm:flex">
                      {[...Array(totalPages)].map((_, i) => (
                        <div 
                          key={i} 
                          className={`h-1.5 rounded-full transition-all duration-300 ${currentPage === i + 1 ? 'bg-blue-500 w-5' : 'bg-slate-200 w-1.5'}`}
                        />
                      ))}
                    </div>

                    <button
                      onClick={handleNextPage}
                      disabled={currentPage === totalPages}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                    >
                      Siguiente <ChevronRight size={14} strokeWidth={3} />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

      </div>

      <style>{`
        @keyframes eq {
          0%, 100% { height: 6px; }
          50% { height: 16px; }
        }
        .animate-eq { animation: eq 0.6s ease-in-out infinite; }
        .animate-eq-slow { animation: eq 0.8s ease-in-out infinite; }
        .animate-eq-fast { animation: eq 0.4s ease-in-out infinite; }
      `}</style>
    </div>
  );
};