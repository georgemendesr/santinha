// src/copy.ts
// Vocabulário centralizado para Santa Hora - Vouchers

export const brand = 'Santa Hora';
export const nounSing = 'voucher';
export const nounPlur = 'vouchers';
export const ctaBuy = 'Comprar voucher';
export const myVouchersTitle = 'Meus vouchers';
export const voucherNote = 'Apresente o QR Code do voucher e troque pela pulseira na portaria.';
export const seoDesc = 'Venda exclusiva neste site. Receba seu voucher e troque por pulseira na portaria.';

// Textos específicos para páginas
export const pageTexts = {
  home: {
    title: `${brand} — Vouchers oficiais`,
    subtitle: `Venda exclusiva neste site. ${voucherNote}`,
  },
  events: {
    title: `Próximos eventos — ${brand}`,
    subtitle: `Vouchers oficiais. ${voucherNote}`,
  },
  eventDetail: {
    titlePrefix: 'Vouchers: ',
    ctaButton: ctaBuy,
    note: voucherNote,
  },
  myVouchers: {
    title: myVouchersTitle,
    emptyState: 'Você ainda não possui vouchers.',
    columns: {
      voucher: 'Voucher',
      event: 'Evento',
      date: 'Data',
      qr: 'QR do voucher',
      used: 'Usado',
    },
  },
  validation: {
    title: 'Validar voucher',
    scanLabel: 'Escanear QR do voucher',
    codeLabel: 'Código do voucher',
  },
  payment: {
    processing: 'Pagamento do voucher em processamento',
    confirmed: 'Pagamento do voucher confirmado',
    rejected: 'Pagamento do voucher recusado',
    postPaymentNote: voucherNote,
  },
  email: {
    subject: `Seu voucher ${brand}`,
    body: `Apresente o QR Code do voucher e troque pela pulseira na portaria.`,
  },
  seo: {
    homeTitle: `${brand} — Vouchers oficiais`,
    eventsTitle: `Próximos Eventos — ${brand}`,
    eventDetailTitle: (eventTitle: string) => `Vouchers: ${eventTitle} — ${brand}`,
    description: seoDesc,
  },
};

// Funções utilitárias
export const formatVoucherCount = (count: number): string => {
  return count === 1 ? `1 ${nounSing}` : `${count} ${nounPlur}`;
};

export const getVoucherLabel = (isPlural: boolean = false): string => {
  return isPlural ? nounPlur : nounSing;
};
