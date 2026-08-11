import { Outlet } from "react-router-dom";
import { Sidebar } from "../components/admin/Slider.admin"; 
import {SuperAdminHeader} from "../components/admin/header.admin"
import { useState } from "react";




export default function AdminLayout() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <>
   
    <div className="flex h-screen bg-[#F8FAFC] text-slate-900 overflow-hidden font-sans selection:bg-brand-blue/20 selection:text-brand-darkblue relative">
      
      {/* 1. FONDO DE CUADRÍCULA (GRID) */}
      <div className="absolute inset-0 pointer-events-none z-0 opacity-40" 
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(37, 99, 235, 0.05) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(37, 99, 235, 0.05) 1px, transparent 1px)
          `,
          backgroundSize: '40px 40px'
        }}
      />

      {/* 2. SIDEBAR (Escritorio) */}
      <div className="hidden md:block h-full flex-shrink-0 z-20 shadow-xl shadow-brand-blue/5">
        <Sidebar />
      </div>

      {/* 3. SIDEBAR MÓVIL (Overlay) */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          {/* Fondo oscuro al abrir menú */}
          <div 
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm transition-opacity"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          {/* El Sidebar mismo */}
          <div className="relative w-64 h-full bg-white shadow-2xl animate-in slide-in-from-left duration-300">
            <Sidebar />
          </div>
        </div>
      )}
      
      {/* 4. CONTENIDO PRINCIPAL */}
      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        
        {/* HEADER: Sin borde inferior duro, flotando sobre el grid */}
        <header className="flex-shrink-0 h-20 flex items-center px-4 md:px-8 z-20 sticky top-0">
          <div className="w-full bg-white/70 backdrop-blur-xl border border-white/50 shadow-sm rounded-2xl px-4 md:px-6 py-2 transition-all hover:shadow-md hover:bg-white/80">
            {/* Pasamos la función para abrir el menú móvil */}
            <SuperAdminHeader onMenuClick={() => setIsMobileMenuOpen(true)} />
          </div>
        </header>
        
        {/* ÁREA DE TRABAJO */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8 scroll-smooth custom-scrollbar">
          <div className="max-w-7xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-700">
            <Outlet /> 
          </div>
        </main>

      </div>
    </div>
    </>
  );
}