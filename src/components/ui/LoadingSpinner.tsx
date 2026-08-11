import React from 'react';
import { Loader2, Bot, Database } from 'lucide-react';
import { cn } from '../../lib/utils';

type SpinnerSize = 'sm' | 'md' | 'lg';
type SpinnerVariant = 'default' | 'agents' | 'data' | 'minimal';

interface LoadingSpinnerProps {
  size?: SpinnerSize;
  variant?: SpinnerVariant;
  title?: string;
  subtitle?: string;
  className?: string;
}

const sizeConfig = {
  sm: { container: 'p-8 gap-3', ring: 'w-12 h-12', icon: 20, ping: '-inset-2', bar: 'w-32', titleClass: 'text-xs', subtitleClass: 'text-[9px]' },
  md: { container: 'p-16 gap-5', ring: 'w-20 h-20', icon: 32, ping: '-inset-3', bar: 'w-48', titleClass: 'text-sm', subtitleClass: 'text-[10px]' },
  lg: { container: 'p-20 gap-6', ring: 'w-28 h-28', icon: 44, ping: '-inset-4', bar: 'w-56', titleClass: 'text-base', subtitleClass: 'text-[11px]' },
};

const variantConfig = {
  default:  { icon: Loader2,  color: 'text-blue-600',    ringBorder: 'border-slate-100',   pingColor: 'border-blue-200/40',  barFrom: 'from-blue-500',  barTo: 'to-indigo-500' },
  agents:   { icon: Bot,      color: 'text-blue-600',    ringBorder: 'border-blue-100',     pingColor: 'border-blue-300/30',  barFrom: 'from-blue-500',  barTo: 'to-cyan-500' },
  data:     { icon: Database,  color: 'text-emerald-600', ringBorder: 'border-emerald-100',  pingColor: 'border-emerald-200/40', barFrom: 'from-emerald-500', barTo: 'to-teal-500' },
  minimal:  { icon: Loader2,  color: 'text-slate-500',   ringBorder: 'border-slate-200',    pingColor: 'border-slate-300/30', barFrom: 'from-slate-400', barTo: 'to-slate-500' },
};

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'md',
  variant = 'default',
  title = 'Cargando',
  subtitle = 'Por favor espera...',
  className,
}) => {
  const s = sizeConfig[size];
  const v = variantConfig[variant];
  const IconComponent = v.icon;

  return (
    <div className={cn('flex flex-col items-center justify-center animate-in fade-in duration-500', s.container, className)}>
      <div className="relative">
        <div className={cn('rounded-full border-[3px] flex items-center justify-center', s.ring, v.ringBorder)}>
          <IconComponent size={s.icon} className={cn(v.color, 'animate-spin')} />
        </div>
        <div className={cn('absolute rounded-full border-2 animate-ping', s.ping, v.pingColor)} />
      </div>

      <div className="text-center space-y-1">
        <p className={cn('font-black text-slate-700 tracking-tight', s.titleClass)}>{title}</p>
        <p className={cn('font-bold text-slate-400 uppercase tracking-widest', s.subtitleClass)}>{subtitle}</p>
      </div>

      <div className={cn('h-1 bg-slate-100 rounded-full overflow-hidden', s.bar)}>
        <div className={cn('h-full w-2/3 bg-gradient-to-r rounded-full animate-pulse', v.barFrom, v.barTo)} />
      </div>
    </div>
  );
};
