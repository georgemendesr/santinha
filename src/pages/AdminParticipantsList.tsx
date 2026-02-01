
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useRole } from "@/hooks/useRole";
import { MainLayout } from "@/components/layout/MainLayout";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { BackButton } from "@/components/common/BackButton";
import { useQuery } from "@tanstack/react-query";
import { isHttpEnabled } from "@/lib/runtimeFlags";
import { apiGetTickets } from "@/lib/apiClient";
import { localDB } from "@/lib/localDatabase";

const AdminParticipantsList = () => {
  const navigate = useNavigate();
  const { session } = useAuth();
  const { isAdmin } = useRole(session);
  const { eventId } = useParams();
  const http = isHttpEnabled();

  if (!isAdmin) {
    navigate("/");
    return null;
  }

  const { data: participants = [] } = useQuery({
    queryKey: ["admin-participants-list", eventId, session?.user?.id],
    queryFn: async () => {
      // fonte principal: tickets
      if (http && session?.user?.id) {
        try {
          const tickets = await apiGetTickets(session.user.id);
          return (tickets || []).filter((t: any) => !eventId || t.event_id === eventId);
        } catch (e) {
          // fallback
        }
      }
      const { data } = await localDB.tickets.select("*");
      return (data || []).filter((t: any) => !eventId || t.event_id === eventId);
    },
  });

  return (
    <MainLayout>
      <div className="container max-w-7xl mx-auto py-8">
        <div className="flex flex-col gap-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <BackButton to={eventId ? `/admin/eventos/${eventId}` : "/admin"} />
              <h1 className="text-3xl font-bold">Lista de Participantes {eventId ? "(Evento)" : "(Global)"}</h1>
            </div>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Telefone</TableHead>
                <TableHead>Tipo Voucher</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {participants.map((p: any) => (
                <TableRow key={p.id}>
                  <TableCell>{p.participant_name || "-"}</TableCell>
                  <TableCell>{p.participant_email || "-"}</TableCell>
                  <TableCell>-</TableCell>
                  <TableCell>{p.batch_id || "-"}</TableCell>
                  <TableCell>{p.check_in_time ? "Check-in" : "Pendente"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </MainLayout>
  );
};

export default AdminParticipantsList;
