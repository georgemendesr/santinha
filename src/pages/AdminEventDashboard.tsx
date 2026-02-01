import { useParams, Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useRole } from "@/hooks/useRole";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BackButton } from "@/components/common/BackButton";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, Ticket, Users, TrendingUp, QrCode } from "lucide-react";
import { createResilientQuery, localDB } from "@/lib/localDatabase";
import { isHttpEnabled } from "@/lib/runtimeFlags";
import { apiGetEventByIdOrSlug } from "@/lib/apiClient";
import { useQuery } from "@tanstack/react-query";

const AdminEventDashboard = () => {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { session, loading } = useAuth();
  const { isAdmin, loading: roleLoading } = useRole(session);

  const http = isHttpEnabled();

  const { data: eventData, isLoading } = useQuery({
    queryKey: ["admin-event", eventId],
    queryFn: async () => {
      if (!eventId) return null;
      if (http) {
        try {
          return await apiGetEventByIdOrSlug(eventId);
        } catch (e) {
          // fallback local
        }
      }
      const { data } = await localDB.events.select("*");
      return data.find((e: any) => e.id === eventId || e.slug === eventId) || null;
    },
    enabled: !!eventId,
  });

  if (loading || roleLoading || isLoading) {
    return (
      <MainLayout>
        <div className="container max-w-7xl mx-auto py-4 px-4 sm:py-8">
          <BackButton to="/admin" className="mb-4" />
          <Skeleton className="h-8 w-64" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
          </div>
        </div>
      </MainLayout>
    );
  }

  if (!session || !isAdmin) {
    return (
      <MainLayout>
        <div className="container max-w-7xl mx-auto py-4 px-4 sm:py-8">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Você não tem permissão para acessar esta página. Apenas administradores.
            </AlertDescription>
          </Alert>
        </div>
      </MainLayout>
    );
  }

  if (!eventData) {
    return (
      <MainLayout>
        <div className="container max-w-7xl mx-auto py-4 px-4 sm:py-8">
          <BackButton to="/admin" className="mb-4" />
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>Evento não encontrado.</AlertDescription>
          </Alert>
        </div>
      </MainLayout>
    );
  }

  const eid = eventData.id || eventId;

  return (
    <MainLayout>
      <div className="container max-w-7xl mx-auto py-4 px-4 sm:py-8">
        <BackButton to="/admin" className="mb-4" />
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">Admin do Evento</h1>
            <p className="text-muted-foreground">{eventData.title}</p>
          </div>
          <Button onClick={() => navigate(`/eventos/${eid}/editar`)}>Editar Evento</Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link to={`/admin/eventos/${eid}/lotes`} className="block">
            <Card className="hover:shadow-lg transition-shadow h-full">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Ticket className="h-5 w-5 text-primary" />
                  Lotes
                </CardTitle>
                <CardDescription>Gerencie tipos e lotes de vouchers</CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="outline" className="w-full">Abrir</Button>
              </CardContent>
            </Card>
          </Link>

          <Link to={`/admin/eventos/${eid}/participantes`} className="block">
            <Card className="hover:shadow-lg transition-shadow h-full">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Users className="h-5 w-5 text-primary" />
                  Participantes
                </CardTitle>
                <CardDescription>Listas e compradores do evento</CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="outline" className="w-full">Abrir</Button>
              </CardContent>
            </Card>
          </Link>

          <Link to={`/admin/eventos/${eid}/participantes/vendas`} className="block">
            <Card className="hover:shadow-lg transition-shadow h-full">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <TrendingUp className="h-5 w-5 text-primary" />
                  Vendas
                </CardTitle>
                <CardDescription>Acompanhamento de vendas</CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="outline" className="w-full">Abrir</Button>
              </CardContent>
            </Card>
          </Link>

          <Link to={`/admin/eventos/${eid}/checkins`} className="block">
            <Card className="hover:shadow-lg transition-shadow h-full">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <QrCode className="h-5 w-5 text-primary" />
                  Check-ins
                </CardTitle>
                <CardDescription>Validar e ver presença</CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="outline" className="w-full">Abrir</Button>
              </CardContent>
            </Card>
          </Link>
        </div>
      </div>
    </MainLayout>
  );
};

export default AdminEventDashboard;
