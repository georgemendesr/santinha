import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import Index from "./pages/Index";
import EventDetails from "./pages/EventDetails";
import MyTickets from "./pages/MyTickets";
import Profile from "./pages/Profile";
import Checkout from "./pages/Checkout";
import CheckoutFinish from "./pages/CheckoutFinish";
import CheckoutLegacyRedirect from "./pages/CheckoutLegacyRedirect";
import PaymentStatus from "./pages/PaymentStatus";
import Fidelity from "./pages/Fidelity";
import Auth from "./pages/Auth";
import Events from "./pages/Events";
import CreateEvent from "./pages/CreateEvent";
import EditEvent from "./pages/EditEvent";
import DuplicateEvent from "./pages/DuplicateEvent";
import Admin from "./pages/Admin";
import AdminUsers from "./pages/AdminUsers";
import AdminBatches from "./pages/AdminBatches";
import AdminParticipants from "./pages/AdminParticipants";
import AdminParticipantsList from "./pages/AdminParticipantsList";
import AdminParticipantsSales from "./pages/AdminParticipantsSales";
import AdminFinanceiro from "./pages/AdminFinanceiro";
import AdminReports from "./pages/AdminReports";
import AdminVouchers from "./pages/AdminVouchers";
import AdminRewards from "./pages/AdminRewards";
import AdminEventCheckins from "./pages/AdminEventCheckins";
import AdminEventDashboard from "./pages/AdminEventDashboard";
import Referrals from "./pages/Referrals";
import Rewards from "./pages/Rewards";
import ValidateVoucher from "./pages/ValidateVoucher";
import Vouchers from "./pages/Vouchers";
import TestingDashboard from "./pages/TestingDashboard";
import NotFound from "./pages/NotFound";
import Indique from "./pages/Indique";
import DevTools from "./pages/DevTools";
import SmokeTest from "./pages/SmokeTest";
import { SmokeTestDashboard } from "./components/testing/SmokeTestDashboard";

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <Toaster />
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/eventos" element={<Events />} />
              <Route path="/evento/:id" element={<EventDetails />} /> {/* id pode ser slug ou UUID */}
              <Route path="/eventos/criar" element={<CreateEvent />} />
              <Route path="/eventos/:id/editar" element={<EditEvent />} />
              <Route path="/eventos/:id/duplicar" element={<DuplicateEvent />} />
              
              {/* Nova rota para vouchers */}
              <Route path="/meus-vouchers" element={<MyTickets />} />
              
              {/* Redirecionamento para compatibilidade */}
              <Route path="/meus-ingressos" element={<Navigate to="/meus-vouchers" replace />} />
              <Route path="/my-tickets" element={<Navigate to="/meus-vouchers" replace />} />
              
              <Route path="/perfil" element={<Profile />} />
              {/* Compat: URLs antigas /checkout?event=... */}
              <Route path="/checkout" element={<CheckoutLegacyRedirect />} />
              <Route path="/checkout/:eventId" element={<Checkout />} />
              <Route path="/checkout-finish" element={<CheckoutFinish />} />
              <Route path="/payment-status" element={<PaymentStatus />} />
              <Route path="/fidelidade" element={<Fidelity />} />
              <Route path="/recompensas" element={<Rewards />} />
              <Route path="/indicacoes" element={<Referrals />} />
              <Route path="/indique" element={<Indique />} />
              
              {/* Nova rota para validação */}
              <Route path="/validar-voucher" element={<ValidateVoucher />} />
              
              {/* Redirecionamento para compatibilidade */}
              <Route path="/validar-ingresso" element={<Navigate to="/validar-voucher" replace />} />
              <Route path="/validate-ticket" element={<Navigate to="/validar-voucher" replace />} />
              <Route path="/vouchers" element={<Vouchers />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/admin/usuarios" element={<AdminUsers />} />
              {/* Admin por evento */}
              <Route path="/admin/eventos/:eventId" element={<AdminEventDashboard />} />
              <Route path="/admin/eventos/:eventId/lotes" element={<AdminBatches />} />
              <Route path="/admin/eventos/:eventId/participantes" element={<AdminParticipants />} />
              <Route path="/admin/eventos/:eventId/participantes/lista" element={<AdminParticipantsList />} />
              <Route path="/admin/eventos/:eventId/participantes/vendas" element={<AdminParticipantsSales />} />
              {/* Rotas antigas para compatibilidade (podem ser removidas depois) */}
              <Route path="/admin/lotes" element={<AdminBatches />} />
              <Route path="/admin/participantes" element={<AdminParticipants />} />
              <Route path="/admin/participantes/lista" element={<AdminParticipantsList />} />
              <Route path="/admin/participantes/vendas" element={<AdminParticipantsSales />} />
              <Route path="/admin/financeiro" element={<AdminFinanceiro />} />
              <Route path="/admin/relatorios" element={<AdminReports />} />
              <Route path="/admin/vouchers" element={<AdminVouchers />} />
              <Route path="/admin/recompensas" element={<AdminRewards />} />
              <Route path="/admin/eventos/:eventId/checkins" element={<AdminEventCheckins />} />
              <Route path="/admin/dev-tools" element={<DevTools />} />
              <Route path="/admin/smoke" element={<SmokeTest />} />
              <Route path="/smoke-test" element={<SmokeTestDashboard />} />
              <Route path="/testing" element={<TestingDashboard />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
