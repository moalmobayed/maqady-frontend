export type AdminPaymentMoney = {
  amount: number;
  currency: string;
};

export type AdminPaymentCollector = {
  id: number;
  fullName: string;
};

export type AdminPayment = {
  id: number;
  kind: string;
  purpose: string;
  method: string;
  channel: string;
  status: string;
  failureReason: string | null;
  ledgerStatus: string;
  amount: AdminPaymentMoney;
  refundOfPaymentId: number | null;
  /** A charge's refunds so far; null on a refund row. */
  refundedAmount: AdminPaymentMoney | null;
  /** A charge's counter refunds awaiting pay-out; null on a refund row. */
  pendingRefundAmount: AdminPaymentMoney | null;
  booking: {
    reference: string;
    channel: string;
    contactName: string | null;
  };
  theater: {
    id: number;
    name: string;
  };
  card: Record<string, unknown> | null;
  walletType: string | null;
  receiptReference: string | null;
  collectedBy: AdminPaymentCollector | null;
  paidOutAt: string | null;
  paidOutBy: AdminPaymentCollector | null;
  createdAt: string;
  completedAt: string | null;
  occurredAt: string;
  cinemaDate: string;
  actions: {
    markPaidOut: boolean;
  };
};

export type AdminPaymentsPage = {
  items: AdminPayment[];
  nextCursor: string | null;
  total: number;
};

export type AdminPaymentSummaryLine = {
  gross: AdminPaymentMoney;
  chargeCount: number;
  refunds: AdminPaymentMoney;
  refundCount: number;
  net: AdminPaymentMoney;
};

export type AdminPaymentTheaterReconciliation = {
  online: AdminPaymentMoney;
  cash: AdminPaymentMoney;
  cardTerminal: AdminPaymentMoney;
  refunds: AdminPaymentMoney;
  net: AdminPaymentMoney;
  theater: {
    id: number;
    name: string;
  };
};

export type AdminPaymentsSummary = {
  period: {
    dateFrom: string;
    dateTo: string;
    from: string;
    to: string;
  };
  cinemaDate: string;
  serverTime: string;
  kpis: {
    collectedOnline: AdminPaymentMoney;
    collectedAtCounters: AdminPaymentMoney;
    refunds: AdminPaymentMoney;
    refundRate: number;
    failedToday: number;
  };
  totals: AdminPaymentSummaryLine & {
    refundCount: number;
  };
  byChannel: (AdminPaymentSummaryLine & { channel: string })[];
  byMethod: (AdminPaymentSummaryLine & { method: string })[];
  failed: {
    count: number;
    declinedCount: number;
    cancelledCount: number;
  };
  reconciliation: {
    byTheater: AdminPaymentTheaterReconciliation[];
    totals: {
      online: AdminPaymentMoney;
      cash: AdminPaymentMoney;
      cardTerminal: AdminPaymentMoney;
      refunds: AdminPaymentMoney;
      net: AdminPaymentMoney;
    };
    provider: {
      checkedCount: number;
      ledgerSucceeded: AdminPaymentMoney;
      providerSucceeded: AdminPaymentMoney;
      matched: boolean;
    };
    mismatches: unknown[];
    truncated: boolean;
    consistent: boolean;
  };
};

export type AdminPaymentApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPositiveId(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function isNullablePositiveId(value: unknown): value is number | null {
  return value === null || isPositiveId(value);
}

function isText(value: unknown): value is string {
  return typeof value === "string" && Boolean(value.trim());
}

function isNullableText(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

function isDate(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

function isNullableDate(value: unknown): value is string | null {
  return value === null || isDate(value);
}

function isMoney(value: unknown): value is AdminPaymentMoney {
  return (
    isRecord(value) &&
    typeof value.amount === "number" &&
    Number.isSafeInteger(value.amount) &&
    value.amount >= 0 &&
    typeof value.currency === "string" &&
    /^[A-Z]{3}$/.test(value.currency)
  );
}

/** A signed amount: a refund row's `amount` is negative. */
function isSignedMoney(value: unknown): value is AdminPaymentMoney {
  return (
    isRecord(value) &&
    typeof value.amount === "number" &&
    Number.isSafeInteger(value.amount) &&
    typeof value.currency === "string" &&
    /^[A-Z]{3}$/.test(value.currency)
  );
}

function isNullableMoney(value: unknown): value is AdminPaymentMoney | null {
  return value === null || isMoney(value);
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function isDateOnly(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(`${value}T00:00:00Z`))
  );
}

function isSummaryLine(value: unknown): value is AdminPaymentSummaryLine {
  return (
    isRecord(value) &&
    isMoney(value.gross) &&
    isCount(value.chargeCount) &&
    isMoney(value.refunds) &&
    isCount(value.refundCount) &&
    isMoney(value.net)
  );
}

function isTheaterReconciliation(
  value: unknown,
): value is AdminPaymentTheaterReconciliation {
  return (
    isRecord(value) &&
    isMoney(value.online) &&
    isMoney(value.cash) &&
    isMoney(value.cardTerminal) &&
    isMoney(value.refunds) &&
    isMoney(value.net) &&
    isRecord(value.theater) &&
    isPositiveId(value.theater.id) &&
    isText(value.theater.name)
  );
}

function isCollector(value: unknown): value is AdminPaymentCollector {
  return (
    isRecord(value) &&
    isPositiveId(value.id) &&
    isText(value.fullName)
  );
}

function isNullableCollector(
  value: unknown,
): value is AdminPaymentCollector | null {
  return value === null || isCollector(value);
}

export function isAdminPayment(value: unknown): value is AdminPayment {
  return (
    isRecord(value) &&
    isPositiveId(value.id) &&
    isText(value.kind) &&
    isText(value.purpose) &&
    isText(value.method) &&
    isText(value.channel) &&
    isText(value.status) &&
    isNullableText(value.failureReason) &&
    isText(value.ledgerStatus) &&
    isSignedMoney(value.amount) &&
    isNullablePositiveId(value.refundOfPaymentId) &&
    isNullableMoney(value.refundedAmount) &&
    isNullableMoney(value.pendingRefundAmount) &&
    isRecord(value.booking) &&
    isText(value.booking.reference) &&
    isText(value.booking.channel) &&
    isNullableText(value.booking.contactName) &&
    isRecord(value.theater) &&
    isPositiveId(value.theater.id) &&
    isText(value.theater.name) &&
    (value.card === null || isRecord(value.card)) &&
    isNullableText(value.walletType) &&
    isNullableText(value.receiptReference) &&
    isNullableCollector(value.collectedBy) &&
    isNullableDate(value.paidOutAt) &&
    isNullableCollector(value.paidOutBy) &&
    isDate(value.createdAt) &&
    isNullableDate(value.completedAt) &&
    isDate(value.occurredAt) &&
    typeof value.cinemaDate === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value.cinemaDate) &&
    Number.isFinite(Date.parse(`${value.cinemaDate}T00:00:00Z`)) &&
    isRecord(value.actions) &&
    typeof value.actions.markPaidOut === "boolean"
  );
}

export function isAdminPaymentsPage(
  value: unknown,
): value is AdminPaymentsPage {
  return (
    isRecord(value) &&
    Array.isArray(value.items) &&
    value.items.every(isAdminPayment) &&
    (value.nextCursor === null || isText(value.nextCursor)) &&
    typeof value.total === "number" &&
    Number.isSafeInteger(value.total) &&
    value.total >= value.items.length
  );
}

export function isAdminPaymentsSummary(
  value: unknown,
): value is AdminPaymentsSummary {
  return (
    isRecord(value) &&
    isRecord(value.period) &&
    isDateOnly(value.period.dateFrom) &&
    isDateOnly(value.period.dateTo) &&
    isDate(value.period.from) &&
    isDate(value.period.to) &&
    isDateOnly(value.cinemaDate) &&
    isDate(value.serverTime) &&
    isRecord(value.kpis) &&
    isMoney(value.kpis.collectedOnline) &&
    isMoney(value.kpis.collectedAtCounters) &&
    isMoney(value.kpis.refunds) &&
    typeof value.kpis.refundRate === "number" &&
    Number.isFinite(value.kpis.refundRate) &&
    value.kpis.refundRate >= 0 &&
    isCount(value.kpis.failedToday) &&
    isRecord(value.totals) &&
    isSummaryLine(value.totals) &&
    isCount(value.totals.refundCount) &&
    Array.isArray(value.byChannel) &&
    value.byChannel.every(
      (item) =>
        isRecord(item) &&
        isText(item.channel) &&
        isSummaryLine(item),
    ) &&
    Array.isArray(value.byMethod) &&
    value.byMethod.every(
      (item) =>
        isRecord(item) &&
        isText(item.method) &&
        isSummaryLine(item),
    ) &&
    isRecord(value.failed) &&
    isCount(value.failed.count) &&
    isCount(value.failed.declinedCount) &&
    isCount(value.failed.cancelledCount) &&
    isRecord(value.reconciliation) &&
    Array.isArray(value.reconciliation.byTheater) &&
    value.reconciliation.byTheater.every(isTheaterReconciliation) &&
    isRecord(value.reconciliation.totals) &&
    isMoney(value.reconciliation.totals.online) &&
    isMoney(value.reconciliation.totals.cash) &&
    isMoney(value.reconciliation.totals.cardTerminal) &&
    isMoney(value.reconciliation.totals.refunds) &&
    isMoney(value.reconciliation.totals.net) &&
    isRecord(value.reconciliation.provider) &&
    isCount(value.reconciliation.provider.checkedCount) &&
    isMoney(value.reconciliation.provider.ledgerSucceeded) &&
    isMoney(value.reconciliation.provider.providerSucceeded) &&
    typeof value.reconciliation.provider.matched === "boolean" &&
    Array.isArray(value.reconciliation.mismatches) &&
    typeof value.reconciliation.truncated === "boolean" &&
    typeof value.reconciliation.consistent === "boolean"
  );
}
