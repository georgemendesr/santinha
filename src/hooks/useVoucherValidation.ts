
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { isOffline, localDB } from '@/lib/localDatabase';
import { isHttpEnabled } from '@/lib/runtimeFlags';
import { apiValidateTicket } from '@/lib/apiClient';

interface ValidatedTicket {
  id: string;
  event: {
    id: string;
    title: string;
    date: string;
    time: string;
    location: string;
    status: string;
  };
  user: {
    name: string;
    email: string;
  };
  check_in_time: string;
  status: 'validated' | 'used';
}

interface ValidationResult {
  success: boolean;
  message?: string;
  error?: string;
  ticket?: ValidatedTicket;
}

export const useVoucherValidation = () => {
  const [isValidating, setIsValidating] = useState(false);
  const [lastValidatedTicket, setLastValidatedTicket] = useState<ValidatedTicket | null>(null);

  const validateVoucher = async (qrCode: string): Promise<ValidationResult> => {
    setIsValidating(true);
    
    try {
      console.log('Validating ticket with QR code:', qrCode);
      
      // 1) OFFLINE: validar no banco local
      if (isOffline()) {
        const { data } = await localDB.tickets.select('*');
        const list = (data as any[]) || [];
        const t = list.find((t: any) => t.qr_code === qrCode);
        if (!t) {
          toast.error('Voucher não encontrado');
          return { success: false, error: 'Voucher não encontrado' };
        }
        if (t.check_in_time) {
          toast.error('Voucher já utilizado');
          return { success: false, error: 'Voucher já utilizado', ticket: t };
        }
        t.check_in_time = new Date().toISOString();
        setLastValidatedTicket(t);
        toast.success('Check-in realizado com sucesso');
        return { success: true, message: 'Check-in realizado com sucesso', ticket: t };
      }

      // 2) HTTP API habilitada
      if (isHttpEnabled()) {
        try {
          await apiValidateTicket(qrCode);
          // Não recebemos o ticket completo aqui, apenas ok; em um passo posterior podemos buscar o ticket
          toast.success('Check-in realizado com sucesso');
          return { success: true, message: 'Check-in realizado com sucesso' };
        } catch (e: any) {
          toast.error(e.message || 'Erro ao validar voucher');
          return { success: false, error: e.message };
        }
      }

      // 3) Fallback para função do Supabase (se ainda estiver ativa)
      const { data, error } = await supabase.functions.invoke('validate-ticket', {
        body: { 
          qr_code: qrCode,
          validator_user_id: (await supabase.auth.getUser()).data.user?.id
        }
      });

      if (error) {
        console.error('Error calling validate-ticket function:', error);
        toast.error('Erro ao validar voucher');
        return { success: false, error: error.message };
      }

      if (data.success) {
        setLastValidatedTicket(data.ticket);
        toast.success(data.message);
        return { success: true, message: data.message, ticket: data.ticket };
      } else {
        toast.error(data.error);
        if (data.ticket) {
          setLastValidatedTicket(data.ticket);
        }
        return { success: false, error: data.error, ticket: data.ticket };
      }

    } catch (error: any) {
      console.error('Error in validateVoucher:', error);
      toast.error('Erro ao validar voucher');
      return { success: false, error: error.message };
    } finally {
      setIsValidating(false);
    }
  };

  const clearLastValidation = () => {
    setLastValidatedTicket(null);
  };

  return {
    validateVoucher,
    isValidating,
    lastValidatedTicket,
    clearLastValidation
  };
};
