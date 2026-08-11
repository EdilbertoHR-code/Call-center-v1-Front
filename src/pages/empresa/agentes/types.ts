import type { ReactNode } from 'react';

// --- Interfaces de Soporte ---

export interface AiModel {
  id: string;
  name: string;
  desc: string;
  speed: 'Rápido' | 'Ultra' | 'Preciso';
  icon: ReactNode;
}

export interface MexicanState {
  code: string;
  label: string;
  lada: string; 
}

export interface Language {
  code: string;
  label: string;
  flag: string;
}

export interface Contacto {
  nombre: string;
  apellido: string;
  telefono: string;
  codigoPais: string;  
  customData?: Record<string, string>; 
}


export interface Agent {
  id: string;
  name: string;
  status: 'active' | 'inactive' | 'training' | 'online' | 'offline' | 'pausado' | 'eliminado';
  model?: string;
  modelId?: string;
  language?: string;
  state?: string; 
  createdAt?: any;
  lastActive?: string;
  conversations?: number;
  satisfaction?: number;
  role?: string;
  phone?: string; 
  calls?: number;
  voiceId?: string;
  voiceProvider?: string;

  schedule?: string;
  startTime?: string;
  endTime?: string;
  pausedReason?: string | null;
  subscriptionStatus?: string | null;
  templateId?: string;
  phoneMode?: 'new' | 'reuse';
  contactos?: Contacto[];
  countryCode?: string; 
  templateAnswers?: { [key: string]: string }; 
}



export interface FormData {
  templateId: string;
  templateAnswers: { [key: string]: string }; 
  knowledgeFiles: File[]; 
  
  name: string;
  voiceId: string;
  voiceProvider: string;

  contactos: Contacto[];  
  fileWarnings: {},
  phoneMode: string; 
  state: string; 
  countryCode: string; 
  phone: string; 
}