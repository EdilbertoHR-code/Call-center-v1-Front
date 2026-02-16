import { Routes, Route, Navigate } from 'react-router-dom';
import { SignIn, SignUp, SignedIn, SignedOut } from '@clerk/clerk-react';
import { PublicLayout } from '../layouts/PublicLayout';
import DashboardLayout from '../layouts/DashboardLayout';
import Home from '../pages/public/Home';
import PrivacyPolicy from '../components/public/Privacidad';
import Terms from '../components/public/Terminos';
import DashboardHome from '../pages/empresa/home.empresa';
import ConPlan from '../pages/empresa/conPlan';
import Plancaducado from '../pages/empresa/plancaducado';
import {ProspectView}  from '../pages/empresa/sinPlan';
import {AgentFlowManager} from '../pages/empresa/agentes/Agentes';
import {AgentAnalyticsDashboard} from '../pages/empresa/agentes/AgentAnalyticsDashboard';
import {AgentAnalyticsDashboards} from '../pages/empresa/analisis/analisis';
import {ReportGenerator} from '../pages/empresa/reportes/reportes';
import {ClientBillingPro} from '../pages/empresa/billing/billing';
import {ClientSandboxConsole} from '../pages/empresa/prueba/prueba.admin';
import {WorkspaceControlCenter } from '../pages/empresa/configuracion/configuracion';
import {ProfileSettingsView} from '../pages/empresa/perfil/perfil';

const Placeholder = ({ name }: { name: string }) => (
  <div className="p-8 bg-surface border border-border rounded-2xl">
    <h2 className="text-2xl font-bold text-white">Próximamente: {name}</h2>
    <p className="text-text-muted mt-2">Estamos trabajando en esta sección de AgentFlow.</p>
  </div>
);

export const AppRouter = () => {
  return (
    <Routes>
   
      <Route path="/" element={
        <PublicLayout>
          <Home />
        </PublicLayout>
      } />

       <Route path="/terminos" element={
        <PublicLayout>
          <Terms />
        </PublicLayout>
      } />

       <Route path="/privacidad" element={
        <PublicLayout>
          <PrivacyPolicy />
        </PublicLayout>
      } />



      

      <Route path="/sign-in/*" element={
        <PublicLayout>
          <div className="flex justify-center py-20">
            <SignIn 
              routing="path" 
              path="/sign-in" 
              signUpUrl="/sign-up"
              forceRedirectUrl="/dashboard" 
            />
          </div>
        </PublicLayout>
      } />

      <Route path="/sign-up/*" element={
        <PublicLayout>
          <div className="flex justify-center py-20">
            <SignUp 
              routing="path" 
              path="/sign-up" 
              signInUrl="/sign-in"
              forceRedirectUrl="/dashboard"
            />
          </div>
        </PublicLayout>
      } />

      {/* ==========================================
          2. RUTAS PRIVADAS (Panel de Control)
          ========================================== */}
    <Route path="/dashboard" element={<DashboardLayout />}>
        <Route index element={<ConPlan />} />
        <Route path="agentes" element={<AgentFlowManager/>} />
         <Route path="analisis" element={<AgentAnalyticsDashboards/>} />
          <Route path="reports" element={<ReportGenerator/>} />
          <Route path="billing" element={<ClientBillingPro/>} />
          <Route path="prueba" element={<ClientSandboxConsole/>} />
         <Route path="perfil" element={<ProfileSettingsView/>} />
        <Route path="campaigns" element={<AgentAnalyticsDashboard/>} />
        <Route path="settings" element={<WorkspaceControlCenter  />} />
      </Route>


      {/* Redirección global si la URL no existe */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};