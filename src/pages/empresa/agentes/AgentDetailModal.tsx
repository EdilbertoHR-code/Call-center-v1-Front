import React from 'react';
import { X } from 'lucide-react';
import { AgentAnalyticsDashboard } from './AgentAnalyticsDashboard'; // ajusta la ruta
import type { Agent } from './types';

interface AgentDetailModalProps {
  show: boolean;
  agent: Agent | null;
  onClose: () => void;
}

export const AgentDetailModal: React.FC<AgentDetailModalProps> = ({ show, agent, onClose }) => {
  if (!show || !agent) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-[2.5rem] max-w-4xl w-full max-h-[90vh] overflow-y-auto p-8 shadow-2xl relative animate-in zoom-in-95">
        <button
          onClick={onClose}
          className="absolute top-6 right-6 text-slate-400 hover:text-slate-600 z-10"
        >
          <X size={24} />
        </button>
        <AgentAnalyticsDashboard agent={agent} onBack={onClose} />
      </div>
    </div>
  );
};