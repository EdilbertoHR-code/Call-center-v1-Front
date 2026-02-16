import { 
  UserPlus, 
  Settings2, 
  PhoneForwarded, 
  Activity, 
  ChevronRight 
} from 'lucide-react';


export const DeploymentFlow = () => {
  const steps = [
    {
      id: '01',
      title: 'Identidad Digital',
      desc: 'Autenticación empresarial segura vía Clerk para control de acceso total.',
      icon: UserPlus,
      tech: 'Clerk Auth'
    },
    {
      id: '02',
      title: 'Configuración del Agente',
      desc: 'Inyección de prompts y lógica de negociación en el núcleo de Vapi.',
      icon: Settings2,
      tech: 'Vapi AI Core'
    },
    {
      id: '03',
      title: 'Enrutamiento de Voz',
      desc: 'Conexión instantánea a la red global de Zadarma mediante SIP Trunking.',
      icon: PhoneForwarded,
      tech: 'Zadarma VOIP'
    },
    {
      id: '04',
      title: 'Despliegue y Control',
      desc: 'Monitoreo de latencia y ROI en tiempo real sincronizado con Firebase.',
      icon: Activity,
      tech: 'Firebase Cloud'
    }
  ];

  return (
    <section className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-8 md:px-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-6">
          <div className="max-w-2xl">
            <h2 className="text-[10px] font-black uppercase tracking-[0.4em] text-brand-teal mb-4">Metodología de Ingeniería</h2>
            <p className="text-4xl md:text-5xl font-black text-obsidian-950 tracking-tighter uppercase leading-none">
              Del Registro al <br />Despliegue Masivo.
            </p>
          </div>
          <p className="text-slate-500 font-medium max-w-xs text-sm leading-relaxed">
            Arquitectura optimizada para reducir la fricción técnica y maximizar el ahorro operativo inmediato.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 relative">
          {/* Línea conectora decorativa (Solo en Desktop) */}
          <div className="hidden lg:block absolute top-1/2 left-0 w-full h-px bg-slate-100 -z-10" />

          {steps.map((step, index) => (
            <div key={step.id} className="group relative bg-slate-50 border border-slate-100 p-8 rounded-[32px] transition-all hover:bg-white hover:shadow-2xl hover:shadow-indigo-500/5 hover:-translate-y-1">
              <div className="flex justify-between items-start mb-12">
                <span className="text-4xl font-black text-slate-200 group-hover:text-brand-teal/20 transition-colors">{step.id}</span>
                <div className="p-3 bg-white rounded-2xl shadow-sm text-brand-teal group-hover:bg-brand-teal group-hover:text-white transition-all">
                  <step.icon size={24} />
                </div>
              </div>

              <h3 className="text-sm font-black text-obsidian-950 uppercase tracking-tight mb-3">{step.title}</h3>
              <p className="text-xs text-slate-500 leading-relaxed mb-6 h-12">
                {step.desc}
              </p>

              <div className="flex items-center justify-between pt-4 border-t border-slate-200/50">
                <span className="text-[9px] font-black uppercase tracking-widest text-brand-copper">{step.tech}</span>
                {index !== steps.length - 1 && (
                  <ChevronRight size={14} className="text-slate-300 hidden lg:block" />
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};