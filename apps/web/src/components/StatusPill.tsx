import { Package, Truck, CheckCircle2, XCircle, RotateCcw, type LucideIcon } from 'lucide-react';

export const STATUS_LABELS: Record<string, string> = {
  placed: 'Order Placed', confirmed: 'Confirmed', dispatched: 'Dispatched', shipped: 'Shipped',
  delivered: 'Delivered', cancelled: 'Cancelled',
};
export const titleCase = (status: string) => status.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
export const ACTIVE_STATUSES = ['placed', 'confirmed', 'dispatched', 'shipped'];

const STYLES: Record<string, { cls: string; Icon: LucideIcon }> = {
  placed: { cls: 'bg-status-packed-bg text-status-packed-text', Icon: Package },
  confirmed: { cls: 'bg-primary/10 text-brand', Icon: Package },
  dispatched: { cls: 'bg-status-confirmed-bg text-status-confirmed-text', Icon: Package },
  shipped: { cls: 'bg-[#E3F0FB] text-[#1565C0] dark:bg-[#1E2A38] dark:text-[#7FB4E8]', Icon: Truck },
  delivered: { cls: 'bg-status-delivered-bg text-status-delivered-text', Icon: CheckCircle2 },
  cancelled: { cls: 'bg-status-cancelled-bg text-status-cancelled-text', Icon: XCircle },
};

// The coloured pill with an icon that shows an order's status (Orders list and Order Details). Same colours as the app.
export default function StatusPill({ status, className = '' }: { status: string; className?: string }) {
  const { cls, Icon } = STYLES[status] ?? { cls: 'bg-surface-container-high text-brand', Icon: RotateCcw };
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-sans text-label-md font-semibold whitespace-nowrap ${cls} ${className}`}>
      <Icon size={16} strokeWidth={1.8} />
      {STATUS_LABELS[status] ?? titleCase(status)}
    </span>
  );
}
