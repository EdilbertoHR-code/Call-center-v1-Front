import { createRoot } from 'react-dom/client'
import { ClerkProvider } from '@clerk/clerk-react'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'sonner' 
import './index.css'
import { HelmetProvider } from 'react-helmet-async';
import App from './App.tsx'
import { esES } from '@clerk/localizations'


const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY

if (!PUBLISHABLE_KEY) {
  throw new Error("ERROR: Falta VITE_CLERK_PUBLISHABLE_KEY en tu archivo .env")
}

createRoot(document.getElementById('root')!).render(
  <HelmetProvider>
    <ClerkProvider 
      publishableKey={PUBLISHABLE_KEY}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      afterSignOutUrl="/sign-in"

      localization={esES} 
      appearance={{
        variables: { 
          colorPrimary: '#2563EB',          
          colorBackground: '#ffffff', 
          colorText: '#0F172A',             
          colorTextSecondary: '#64748B',     
          colorInputBackground: '#F8FAFC',   
          colorInputText: '#0F172A',
          borderRadius: '0.75rem',    
        },
        elements: {
          card: 'shadow-xl border border-border rounded-2xl bg-white',
          formButtonPrimary: 
            'bg-gradient-to-r from-brand-blue to-brand-lightblue hover:from-brand-darkblue hover:to-brand-blue text-white font-black uppercase tracking-widest text-xs shadow-lg shadow-brand-blue/30 transition-all duration-200',
          footerActionLink: 'text-brand-blue hover:text-brand-darkblue font-bold underline-offset-4 hover:underline',
          socialButtonsBlockButton: 'border border-border hover:border-brand-blue hover:bg-brand-blue/5 transition-colors',
          formFieldInput: 'border-border focus:border-brand-blue focus:ring-brand-blue/20',
        }
      }}
    >
     
     <BrowserRouter>
        <App />
        <Toaster 
          richColors 
          theme="light" 
          position="top-right"
          closeButton
          toastOptions={{
            style: {
              background: '#ffffff',
              border: '1px solid #E0E7FF', 
              color: '#0F172A',
              borderRadius: '1rem',
              fontFamily: 'Inter, sans-serif'
            },
          }}
        />
      </BrowserRouter>
     
    </ClerkProvider>
    </HelmetProvider>
 
)