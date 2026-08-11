import React, { createContext, useContext, useState } from 'react';
import { LoaderPersonalizado } from '../components/ui/LoaderPersonalizado';


interface LoaderProviderProps {
  children: React.ReactNode; 
}

interface LoaderContextType {
  mostrarCargando: (mensaje?: string) => void;
  ocultarCargando: () => void;
}

const LoaderContext = createContext<LoaderContextType | undefined>(undefined);

export const LoaderProvider = ({ children }: LoaderProviderProps) => {
  const [active, setActive] = useState(false);
  const [mensaje, setMensaje] = useState("Cargando...");

  const mostrarCargando = (msg?: string) => {
    setMensaje(msg || "Cargando...");
    setActive(true);
  };

  const ocultarCargando = () => {
    setActive(false);
  };

  

  return (
    <LoaderContext.Provider value={{ mostrarCargando, ocultarCargando }}>
      {active && (
        <LoaderPersonalizado 
          mensaje={mensaje} 
          pantallaCompleta={true} 
        />
      )}
      {children}
    </LoaderContext.Provider>
  );
};

export const useGlobalLoader = () => {
  const context = useContext(LoaderContext);
  if (!context) {
    throw new Error("useGlobalLoader debe usarse dentro de un LoaderProvider");
  }
  return context;
};