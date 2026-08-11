import React from 'react';
import { Loader2 } from 'lucide-react';

interface DeploymentConsoleProps {
  logs: string[];
  deployProgress: number;
}

export const DeploymentConsole: React.FC<DeploymentConsoleProps> = ({ logs, deployProgress }) => {
  return (
    <div className="max-w-3xl mx-auto h-[70vh] flex flex-col justify-center animate-in zoom-in-95 duration-500">
      <div className="bg-[#0f172a] rounded-[2.5rem] border-[12px] border-slate-800 shadow-2xl p-8 font-mono relative overflow-hidden">
        <div className="flex gap-2 mb-6 border-b border-slate-700 pb-4">
          <div className="w-3 h-3 bg-rose-500 rounded-full" />
          <div className="w-3 h-3 bg-amber-500 rounded-full" />
          <div className="w-3 h-3 bg-emerald-500 rounded-full" />
          <span className="text-slate-500 text-[10px] ml-4 uppercase tracking-widest font-black">AgentFlow Cloud</span>
        </div>

        <div className="space-y-2 h-64 overflow-y-auto custom-scrollbar">
          {logs.map((log, i) => (
            <div key={i} className="flex gap-3 animate-in slide-in-from-left-2">
              <span className="text-emerald-500">✓</span>
              <p className="text-blue-200 text-xs leading-relaxed">{log}</p>
            </div>
          ))}
          {deployProgress < 100 && (
            <div className="flex gap-3 items-center">
              <Loader2 className="animate-spin text-blue-500" size={12} />
              <p className="text-slate-500 text-xs animate-pulse italic">Procesando...</p>
            </div>
          )}
        </div>

        <div className="mt-8 space-y-3">
          <div className="flex justify-between text-[10px] font-black text-blue-500 tracking-[0.2em]">
            <span>DESPLIEGUE EN CURSO</span>
            <span>{Math.round(deployProgress)}%</span>
          </div>
          <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden border border-slate-700">
            <div className="h-full bg-blue-600 transition-all duration-700 shadow-[0_0_15px_rgba(37,99,235,0.5)]" style={{ width: `${deployProgress}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
};