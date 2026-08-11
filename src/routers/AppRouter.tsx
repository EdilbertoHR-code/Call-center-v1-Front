import { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { SignIn, SignUp, SignedIn, SignedOut, RedirectToSignIn } from '@clerk/clerk-react';


import { VerificarAcceso } from '../auth/VerificarAcceso';
import { ProtectorRoles } from '../auth/ProtectorRoles';
import { PublicRouteProtector } from '../auth/PublicRouteProtector';

import { usePageTracking } from '../hooks/usePageTracking';

import { AutoSEO } from '../shared/AutoSEO';

// Layouts
const PublicLayout = lazy(() => import('../layouts/PublicLayout').then(m => ({ default: m.PublicLayout })));


const DashboardLayout = lazy(() => import('../layouts/DashboardLayout'));
const AdminLayout = lazy(() => import('../layouts/AdminLayaout'));

// Páginas Públicas
const Home = lazy(() => import('../pages/public/Home'));
const Terms = lazy(() => import('../components/public/Terminos'));
const ExpoDemo = lazy(() => import('../pages/public/demoPublico'));


const SeleccionarEmpresa = lazy(() => import('./SeleccionarEmpresa').then(m => ({ default: m.SeleccionarEmpresa })));
const DashboardIndex = lazy(() => import('../components/cliente/DashboardIndex').then(m => ({ default: m.DashboardIndex })));
const AgentFlowManager = lazy(() => import('../pages/empresa/agentes/Agentes').then(m => ({ default: m.AgentFlowManager })));
const AgentAnalyticsDashboard = lazy(() => import('../pages/empresa/agentes/AgentAnalyticsDashboard').then(m => ({ default: m.AgentAnalyticsDashboard })));
const AgentAnalyticsDashboards = lazy(() => import('../pages/empresa/analisis/analisis').then(m => ({ default: m.AgentAnalyticsDashboards })));
const ReportGenerator = lazy(() => import('../pages/empresa/reportes/reportes').then(m => ({ default: m.ReportGenerator })));
const ClientBillingPro = lazy(() => import('../pages/empresa/billing/billing').then(m => ({ default: m.ClientBillingPro })));
const ClientSandboxConsole = lazy(() => import('../pages/empresa/prueba/prueba.admin').then(m => ({ default: m.ClientSandboxConsole })));
const ProfileSettingsView = lazy(() => import('../pages/empresa/perfil/perfil').then(m => ({ default: m.ProfileSettingsView })));
const CitasAgendadas = lazy(() => import('../pages/empresa/citas/citas').then(m => ({ default: m.CitasAgendadas })));


const SuperAdminHome = lazy(() => import('../pages/administrador/Home.admin'));
const AdminUsuarios = lazy(() => import('../pages/administrador/adminUsers/AdminUsers'));
const AdminEmpresas = lazy(() => import('../pages/administrador/adminEmpresas/AdminEmpresas'));
const AdminPagos = lazy(() => import('../pages/administrador/pagos/Pagos'));
const AdminMetodosPago = lazy(() => import('../pages/administrador/tarjetas/Trejtas.admin'));
const AdminIntegraciones = lazy(() => import('../pages/administrador/Vapi/Vapi'));
const AdminReportesLlamadas = lazy(() => import('../pages/administrador/tarjetas/total'));
const AdminConfiguracion = lazy(() => import('../pages/administrador/datosEmpresa/DatosEmpresa'));
const AdminLegales = lazy(() => import('../pages/administrador/politicas/Politicas.admin'));
const AdminAnalisisGeneral = lazy(() => import('../pages/administrador/analizis/Analizis.admin'));
const AdminTemplates = lazy(() => import('../pages/administrador/tenplaces/tenplaces'));
const AdminReportesGlobales = lazy(() => import('../pages/administrador/reportesAdmin/AdminReportesGlobales'));


// ==============================================================================
// SPINNER DE CARGA GLOBAL
// ==============================================================================
const GlobalLoader = () => (
  <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 font-sans">
    <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mb-4"></div>
    <p className="text-sm font-bold text-slate-500 uppercase tracking-widest animate-pulse">
      Conectando...
    </p>
  </div>
);


export const AppRouter = () => {
  usePageTracking();
  return (
   
    <Suspense fallback={<GlobalLoader />}>
      <AutoSEO />
      <Routes>
        
        {/* RUTAS PÚBLICAS */}
        <Route path="/" element={
          <PublicRouteProtector>
            <PublicLayout><Home /></PublicLayout>
          </PublicRouteProtector>
        } />
        <Route path="/demo" element={
          <PublicRouteProtector>
            <PublicLayout><ExpoDemo /></PublicLayout>
          </PublicRouteProtector>
        } />

        <Route path="/sign-in/*" element={
          <PublicRouteProtector>
            <PublicLayout>
              <div className="flex justify-center py-20">
                <SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" forceRedirectUrl="/verificar-acceso" />
              </div>
            </PublicLayout>
          </PublicRouteProtector>
        } />

        <Route path="/sign-up/*" element={
          <PublicRouteProtector>
            <PublicLayout>
              <div className="flex justify-center py-20">
                <SignUp routing="path" path="/sign-up" signInUrl="/sign-in" forceRedirectUrl="/verificar-acceso" />
              </div>
            </PublicLayout>
          </PublicRouteProtector>
        } />

       
        <Route path="/terminos" element={<PublicLayout><Terms /></PublicLayout>} />
        <Route path="/privacidad" element={<PublicLayout><Terms /></PublicLayout>} />
        <Route path="/cookies" element={<PublicLayout><Terms /></PublicLayout>} />
        <Route path="/legal" element={<PublicLayout><Terms /></PublicLayout>} />


        <Route path="/verificar-acceso" element={<VerificarAcceso />} />
        
        <Route path="/seleccionar-empresa" element={
          <>
            <SignedIn><SeleccionarEmpresa /></SignedIn>
            <SignedOut><RedirectToSignIn redirectUrl="/sign-in" /></SignedOut>
          </>
        } />

        {/* ============================================================== */}
        {/* RUTAS DEL DASHBOARD (CLIENTE)                                  */}
        {/* ============================================================== */}
        <Route path="/dashboard" element={
          <>
            <SignedIn>
              <ProtectorRoles rolesPermitidos={['cliente', 'atención al cliente']}>
                <DashboardLayout />
              </ProtectorRoles>
            </SignedIn>
            <SignedOut>
              <RedirectToSignIn redirectUrl="/sign-in" />
            </SignedOut>
          </>
        }>
          <Route index element={<DashboardIndex />} />
          <Route path="agentes" element={<AgentFlowManager />} />
          <Route path="agenda" element={<CitasAgendadas />} />
          <Route path="analisis" element={<AgentAnalyticsDashboards />} />
          <Route path="reports" element={<ReportGenerator />} />
          <Route path="billing" element={<ClientBillingPro />} />
          <Route path="prueba" element={<ClientSandboxConsole />} />
          <Route path="perfil" element={<ProfileSettingsView />} />
          <Route path="campaigns" element={<AgentAnalyticsDashboard />} />
        </Route>

        {/* ============================================================== */}
        {/* RUTAS DE ADMINISTRACIÓN (SUPERADMIN)                           */}
        {/* ============================================================== */}
        <Route path="/Admin" element={
          <>
            <SignedIn>
              <ProtectorRoles rolesPermitidos={['superAdmin']}>
                <AdminLayout />
              </ProtectorRoles>
            </SignedIn>
            <SignedOut>
              <RedirectToSignIn redirectUrl="/sign-in" />
            </SignedOut>
          </>
        }>
          <Route index element={<SuperAdminHome />} />
          <Route path="perfil" element={<ProfileSettingsView />} />
          <Route path="usuarios" element={<AdminUsuarios />} />
          <Route path="empresas" element={<AdminEmpresas />} />
          <Route path="pagos" element={<AdminPagos />} />
          <Route path="tarjetas" element={<AdminMetodosPago />} />
          <Route path="integraciones" element={<AdminIntegraciones />} />
          <Route path="total" element={<AdminReportesLlamadas />} />
          <Route path="reportes" element={<AdminReportesGlobales />} />
          <Route path="datosEmpresa" element={<AdminConfiguracion />} />
          <Route path="legales" element={<AdminLegales />} />
          <Route path="analisis" element={<AdminAnalisisGeneral />} />
          <Route path="templates" element={<AdminTemplates />} />
        </Route>

        {/* REDIRECCIÓN POR DEFECTO */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
};