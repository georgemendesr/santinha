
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
import { apiGetOrder } from "@/lib/apiClient";
import { localDB } from "@/lib/localDatabase";

const AdminParticipantsSales = () => {
  const navigate = useNavigate();
  const { session } = useAuth();
  const { isAdmin } = useRole(session);
  const { eventId } = useParams();
  const http = isHttpEnabled();

  if (!isAdmin) {
    navigate("/");
    return null;
  }

  // Para o mock local, derivamos "vendas" das orders/tickets locais
  const { data: sales = [] } = useQuery({
    queryKey: ["admin-sales", eventId],
    queryFn: async () => {
      // Não temos endpoint de listagem de orders por evento no HTTP mock inicial
      // então apenas usamos localDB por enquanto
      const tickets = (await localDB.tickets.select("*")).data || [];
      const filtered = tickets.filter((t: any) => !eventId || t.event_id === eventId);
      // Agrupar por order_id
      const byOrder: Record<string, any[]> = {};
      for (const t of filtered) {
        byOrder[t.order_id] = byOrder[t.order_id] || [];
        byOrder[t.order_id].push(t);
      }
      return Object.entries(byOrder).map(([orderId, items]) => ({
        orderId,
        buyer: items[0]?.participant_name || "-",
        email: items[0]?.participant_email || "-",
        phone: "-",
        qty: items.length,
        total: 0,
        created_at: items[0]?.created_at,
        status: "paid",
      }));
    },
  });

  return (
    <MainLayout>
      <div className="container max-w-7xl mx-auto py-8">
        <div className="flex flex-col gap-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <BackButton to={eventId ? `/admin/eventos/${eventId}` : "/admin"} />
              <h1 className="text-3xl font-bold">Vendas {eventId ? "(Evento)" : "(Global)"}</h1>
            </div>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Comprador</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Telefone</TableHead>
                <TableHead>Qtd. Vouchers</TableHead>
                <TableHead>Valor Total</TableHead>
                <TableHead>Data Compra</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sales.map((s: any) => (
                <TableRow key={s.orderId}>
                  <TableCell>{s.buyer}</TableCell>
                  <TableCell>{s.email}</TableCell>
                  <TableCell>{s.phone}</TableCell>
                  <TableCell>{s.qty}</TableCell>
                  <TableCell>{s.total ? `R$ ${Number(s.total).toFixed(2)}` : '-'}</TableCell>
                  <TableCell>{s.created_at ? new Date(s.created_at).toLocaleString('pt-BR') : '-'}</TableCell>
                  <TableCell>{s.status}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </MainLayout>
  );
};

export default AdminParticipantsSales;
