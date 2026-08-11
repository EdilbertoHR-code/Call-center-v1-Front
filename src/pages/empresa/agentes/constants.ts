import React from 'react';
import { Zap, Sparkles, Database, FastForward, BrainCircuit } from 'lucide-react';

export interface AiModel {
  id: string;
  name: string;
  desc: string;
  speed: 'Rápido' | 'Ultra' | 'Preciso';
  icon: React.ComponentType<any>;
  iconProps?: {
    size?: number;
    className?: string;
  };
}



export interface Contacto {
  nombre: string;
  telefono: string;
}

export interface FormData {
  name: string;
  role: string;
  modelId: string;
  prompt: string;
  language: string;
  voiceId: string;
  schedule: string;
  startTime: string;
  endTime: string;
  state: string;
  contactos?: Contacto[]; 
}


export const AI_MODELS = [
  {
    id: 'gpt-4o',
    name: 'GPT-4 Omni',
    desc: 'Equilibrio perfecto. Razonamiento avanzado para ventas.',
    speed: 'Óptimo',
    icon: Zap,
    iconProps: { className: 'text-blue-500' }
  },
  {
    id: 'gpt-4o-mini',
    name: 'GPT-4o Mini',
    desc: 'El más rápido. Ideal para respuestas inmediatas y cortas.',
    speed: 'Ultra',
    icon: FastForward,
    iconProps: { className: 'text-sky-500' }
  },
  {
    id: 'claude-3-5-sonnet-20240620', 
    name: 'Claude 3.5',
    desc: 'Respuestas altamente humanas, empáticas y conversacionales.',
    speed: 'Rápido',
    icon: Sparkles,
    iconProps: { className: 'text-purple-500' }
  },
  {
    id: 'gemini-1.5-pro', 
    name: 'Gemini 1.5 Pro',
    desc: 'Alta capacidad para entender contexto largo o documentos.',
    speed: 'Preciso',
    icon: Database,
    iconProps: { className: 'text-emerald-500' }
  }
];

// Aquí está la solución: agrupamos los idiomas y cambiamos el nombre exportado
export const LANGUAGE_GROUPS = [
  {
    group: "Español",
    languages: [
      { code: 'es-MX', vapiCode: 'es-LATAM', label: 'México', flag: '🇲🇽' },
      { code: 'es-PE', vapiCode: 'es-LATAM', label: 'Perú', flag: '🇵🇪' },
      { code: 'es-ES', vapiCode: 'es',       label: 'España', flag: '🇪🇸' },
      { code: 'es-US', vapiCode: 'es-LATAM', label: 'Estados Unidos', flag: '🇺🇸' },
      { code: 'es-AR', vapiCode: 'es-LATAM', label: 'Argentina', flag: '🇦🇷' },
      { code: 'es-CO', vapiCode: 'es-LATAM', label: 'Colombia', flag: '🇨🇴' },
      { code: 'es-CL', vapiCode: 'es-LATAM', label: 'Chile', flag: '🇨🇱' },
    ]
  },
  {
    group: "Inglés",
    languages: [
      { code: 'en-US', vapiCode: 'en-US', label: 'United States', flag: '🇺🇸' },
      { code: 'en-GB', vapiCode: 'en-GB', label: 'United Kingdom', flag: '🇬🇧' },
      { code: 'en-AU', vapiCode: 'en-AU', label: 'Australia', flag: '🇦🇺' },
      { code: 'en-CA', vapiCode: 'en-CA', label: 'Canada', flag: '🇨🇦' },
      { code: 'en-IN', vapiCode: 'en-IN', label: 'India', flag: '🇮🇳' },
    ]
  },
  {
    group: "Otros Idiomas",
    languages: [
      { code: 'pt-BR', vapiCode: 'pt-BR', label: 'Português (Brasil)', flag: '🇧🇷' },
      { code: 'pt-PT', vapiCode: 'pt-PT', label: 'Português (Portugal)', flag: '🇵🇹' },
      { code: 'fr-FR', vapiCode: 'fr',    label: 'Français (France)', flag: '🇫🇷' },
      { code: 'fr-CA', vapiCode: 'fr-CA', label: 'Français (Canada)', flag: '🇨🇦' },
      { code: 'de-DE', vapiCode: 'de',    label: 'Deutsch (Deutschland)', flag: '🇩🇪' },
      { code: 'it-IT', vapiCode: 'it',    label: 'Italiano (Italia)', flag: '🇮🇹' },
      { code: 'nl-NL', vapiCode: 'nl',    label: 'Nederlands (Nederland)', flag: '🇳🇱' },
      { code: 'pl-PL', vapiCode: 'pl',    label: 'Polski (Polska)', flag: '🇵🇱' },
      { code: 'ru-RU', vapiCode: 'ru',    label: 'Русский (Россия)', flag: '🇷🇺' },
      { code: 'ja-JP', vapiCode: 'ja',    label: '日本語 (Japan)', flag: '🇯🇵' },
      { code: 'ko-KR', vapiCode: 'ko-KR', label: '한국어 (South Korea)', flag: '🇰🇷' },
      { code: 'zh-CN', vapiCode: 'zh-CN', label: '中文 (Mandarin)', flag: '🇨🇳' },
      { code: 'hi-IN', vapiCode: 'hi',    label: 'हिन्दी (India)', flag: '🇮🇳' },
      { code: 'multi', vapiCode: 'multi', label: 'Multilingüe Automático', flag: '🌍' }, 
    ]
  }
];



export const MEXICAN_STATES = [
  { code: 'AGU', label: 'Aguascalientes', lada: '449' },
  { code: 'BCN', label: 'Baja California', lada: '664' },
  { code: 'BCS', label: 'Baja California Sur', lada: '612' },
  { code: 'CAM', label: 'Campeche', lada: '981' },
  { code: 'CDMX', label: 'Ciudad de México', lada: '55' },
  { code: 'CHP', label: 'Chiapas', lada: '961' },
  { code: 'CHH', label: 'Chihuahua', lada: '614' },
  { code: 'COA', label: 'Coahuila', lada: '844' },
  { code: 'COL', label: 'Colima', lada: '312' },
  { code: 'DUR', label: 'Durango', lada: '618' },
  { code: 'GUA', label: 'Guanajuato', lada: '477' },
  { code: 'GRO', label: 'Guerrero', lada: '744' },
  { code: 'HID', label: 'Hidalgo', lada: '771' },
  { code: 'JAL', label: 'Jalisco', lada: '33' },
  { code: 'MEX', label: 'Estado de México', lada: '55' },
  { code: 'MIC', label: 'Michoacán', lada: '443' },
  { code: 'MOR', label: 'Morelos', lada: '777' },
  { code: 'NAY', label: 'Nayarit', lada: '311' },
  { code: 'NLE', label: 'Nuevo León', lada: '81' },
  { code: 'OAX', label: 'Oaxaca', lada: '951' },
  { code: 'PUE', label: 'Puebla', lada: '222' },
  { code: 'QUE', label: 'Querétaro', lada: '442' },
  { code: 'ROO', label: 'Quintana Roo', lada: '998' },
  { code: 'SLP', label: 'San Luis Potosí', lada: '444' },
  { code: 'SIN', label: 'Sinaloa', lada: '667' },
  { code: 'SON', label: 'Sonora', lada: '662' },
  { code: 'TAB', label: 'Tabasco', lada: '993' },
  { code: 'TAM', label: 'Tamaulipas', lada: '833' },
  { code: 'TLA', label: 'Tlaxcala', lada: '246' },
  { code: 'VER', label: 'Veracruz', lada: '229' },
  { code: 'YUC', label: 'Yucatán', lada: '999' },
  { code: 'ZAC', label: 'Zacatecas', lada: '492' }
];