import {
  BadRequestException, ConflictException, Inject, Injectable, InternalServerErrorException, Logger,
  NotFoundException, ServiceUnavailableException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { OrderStatus, PaymentMode, PaymentStatus } from '@juhar/shared';
import { PrismaService } from '../../prisma/prisma.service';
import { InventoryService } from '../inventory/inventory.service';
import { onlinePaymentsEnabled } from '../../config/payment-config';
import { asJson } from '../../common/audit/json';
import { GatewayError, PAYMENT_GATEWAY, PaymentGateway } from './gateway/payment-gateway';
import { MockGateway } from './gateway/mock.gateway';
import { VerifyPaymentDto } from './dto';

interface RazorpayWebhookEvent {
  event?: string;
  created_at?: number;
  payload?: { payment?: { entity?: { id?: string; order_id?: string; method?: string; error_description?: string } } };
}

/** Razorpay will not create an order below ₹1 */
export const MIN_ONLINE_AMOUNT_PAISE = 100;

/** An order can be paid for while it is still placed and unpaid */
const PAYABLE_STATUSES: string[] = [PaymentStatus.PENDING, PaymentStatus.INITIATED, PaymentStatus.FAILED];

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly inventory: InventoryService,
    @Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGateway,
  ) {}

  /** Whether the apps should offer "Pay online" at all. */
  isEnabled(): boolean {
    return onlinePaymentsEnabled(process.env);
  }

  getPublicConfig() {
    return { enabled: this.isEnabled(), gateway: this.gateway.name, keyId: this.isEnabled() ? this.gateway.publicKeyId : null };
  }

  /**
   * Start (or resume) paying for an order: makes a Razorpay order for the order total and returns what the checkout
   * needs to open. The amount always comes from our own order, never from the customer's device.
   */
  async initiate(userId: string, orderId: string) {
    const order = await this.prisma.order.findFirst({ where: { id: orderId, userId } });
    if (!order) throw new NotFoundException('ORDER_NOT_FOUND');
    if (order.paymentMode !== PaymentMode.UPI) throw new BadRequestException('NOT_AN_ONLINE_PAYMENT_ORDER');
    if (order.paymentStatus === PaymentStatus.SUCCESS) throw new ConflictException('ORDER_ALREADY_PAID');
    if (order.status !== OrderStatus.PLACED || !PAYABLE_STATUSES.includes(order.paymentStatus)) {
      throw new ConflictException('ORDER_NOT_PAYABLE');
    }
    if (!this.isEnabled()) throw new ServiceUnavailableException('ONLINE_PAYMENTS_NOT_AVAILABLE');
    if (order.totalPaise < MIN_ONLINE_AMOUNT_PAISE) throw new BadRequestException('AMOUNT_TOO_LOW');

    // The stock is held for 30 minutes. After that the hold is released (and the order cancelled), so do not take money for it.
    const stillHeld = await this.prisma.inventoryReservation.count({
      where: { orderId, status: 'held', expiresAt: { gt: new Date() } },
    });
    if (stillHeld === 0) throw new ConflictException('PAYMENT_WINDOW_EXPIRED');

    // Another try on the same order reuses the gateway order, so the customer is never charged twice for one order
    const open = await this.prisma.payment.findFirst({
      where: { orderId, gateway: this.gateway.name, status: 'initiated', amountPaise: order.totalPaise },
      orderBy: { createdAt: 'desc' },
    });
    let providerOrderId = open?.providerOrderId ?? null;

    if (!providerOrderId) {
      try {
        const created = await this.gateway.createOrder({
          amountPaise: order.totalPaise, currency: 'INR', receipt: order.publicNumber,
        });
        providerOrderId = created.providerOrderId;
      } catch (err) {
        // Whatever the gateway said (wrong keys, outage), the customer gets a plain "try again"; details are in the log
        this.logger.error(`could not create a payment order for ${order.publicNumber}: ${(err as Error).message}`);
        if (err instanceof GatewayError) throw new InternalServerErrorException('PAYMENT_GATEWAY_ERROR');
        throw err;
      }
      await this.prisma.$transaction([
        this.prisma.payment.create({
          data: {
            orderId, gateway: this.gateway.name, providerOrderId, amountPaise: order.totalPaise,
            currency: 'INR', status: 'initiated',
          },
        }),
        this.prisma.order.update({ where: { id: orderId }, data: { paymentStatus: PaymentStatus.INITIATED } }),
      ]);
      this.logger.log(`payment started for order ${order.publicNumber} amount=${order.totalPaise} paise gateway=${this.gateway.name}`);
    }

    const response: {
      orderId: string; razorpayOrderId: string; amountPaise: number; currency: string; keyId: string;
      gateway: string; publicNumber: string; mockPayment?: ReturnType<MockGateway['simulatePayment']>;
    } = {
      orderId, razorpayOrderId: providerOrderId, amountPaise: order.totalPaise, currency: 'INR',
      keyId: this.gateway.publicKeyId, gateway: this.gateway.name, publicNumber: order.publicNumber,
    };
    // The fake gateway has no checkout window; it hands the app a ready-made "payment" so the flow can be tried end to end
    if (this.gateway instanceof MockGateway) response.mockPayment = this.gateway.simulatePayment(providerOrderId);
    return response;
  }

  /**
   * The customer's device says "paid". It is believed only if the signature proves Razorpay said so,
   * and the order is marked paid on the server, never because the app asked for it.
   */
  async verify(userId: string, dto: VerifyPaymentDto) {
    const { razorpay_order_id: providerOrderId, razorpay_payment_id: providerPaymentId, razorpay_signature: signature } = dto;
    if (!this.gateway.verifyPaymentSignature(providerOrderId, providerPaymentId, signature)) {
      this.logger.warn(`payment signature did not match for gateway order ${providerOrderId} user=${userId}`);
      throw new BadRequestException('INVALID_PAYMENT_SIGNATURE');
    }

    const payment = await this.prisma.payment.findFirst({
      where: { providerOrderId, order: { userId } },
      orderBy: { createdAt: 'desc' },
    });
    if (!payment) throw new NotFoundException('PAYMENT_NOT_FOUND');

    const order = await this.markPaid(payment.id, providerPaymentId);
    return {
      orderId: order.id, publicNumber: order.publicNumber, paymentStatus: order.paymentStatus, status: order.status,
    };
  }

  /**
   * Records a successful payment (from the customer's device or from Razorpay's webhook, whichever arrives first;
   * the second one finds it done and changes nothing). Takes the held stock for good.
   */
  async markPaid(paymentId: string, providerPaymentId: string, method?: string) {
    return this.prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUniqueOrThrow({ where: { id: paymentId }, include: { order: true } });
      if (payment.status === 'success') return payment.order; // already recorded

      await tx.payment.update({
        where: { id: paymentId },
        data: {
          status: 'success', providerPaymentId, paidAt: new Date(), failureReason: null,
          ...(method ? { method } : {}),
        },
      });

      let order = payment.order;
      if (order.status === OrderStatus.CANCELLED) {
        // The money arrived after the order was cancelled (for example the 30 minutes ran out while the customer was
        // paying). The stock is gone, so the money is to be given back
        order = await tx.order.update({ where: { id: order.id }, data: { paymentStatus: PaymentStatus.REFUND_PENDING } });
        this.logger.warn(`payment ${providerPaymentId} arrived for the cancelled order ${order.publicNumber}: marked for refund`);
      } else {
        await this.inventory.commitOrderReservations(tx, order.id);
        order = await tx.order.update({ where: { id: order.id }, data: { paymentStatus: PaymentStatus.SUCCESS } });
        this.logger.log(`order ${order.publicNumber} paid online payment=${providerPaymentId}`);
      }
      return order;
    });
  }

  /** A failed attempt. The order stays open (the stock hold keeps running) so the customer can try again. */
  async markFailed(providerOrderId: string, providerPaymentId: string | undefined, reason: string) {
    const payment = await this.prisma.payment.findFirst({
      where: { providerOrderId }, orderBy: { createdAt: 'desc' }, include: { order: true },
    });
    if (!payment || payment.status === 'success') return;
    await this.prisma.$transaction([
      this.prisma.payment.update({
        where: { id: payment.id },
        data: { status: 'failed', providerPaymentId: providerPaymentId ?? payment.providerPaymentId, failureReason: reason.slice(0, 255) },
      }),
      // A failed try does not overwrite a payment that already went through for the same order
      this.prisma.order.updateMany({
        where: { id: payment.orderId, paymentStatus: { in: [PaymentStatus.PENDING, PaymentStatus.INITIATED] } },
        data: { paymentStatus: PaymentStatus.FAILED },
      }),
    ]);
  }

  /**
   * Razorpay's server-to-server call. It is the backup for a customer who paid and then lost signal or closed the app
   * before the app could say so. Checked by signature, and each event is handled once.
   */
  async handleWebhook(rawBody: Buffer | undefined, signature: string | undefined, eventId: string | undefined) {
    if (!rawBody || !signature || !this.gateway.verifyWebhookSignature(rawBody, signature)) {
      this.logger.warn('webhook refused: signature missing or wrong');
      throw new BadRequestException('INVALID_WEBHOOK_SIGNATURE');
    }

    let event: RazorpayWebhookEvent;
    try {
      event = JSON.parse(rawBody.toString('utf8'));
    } catch {
      throw new BadRequestException('INVALID_WEBHOOK_BODY');
    }
    const type = String(event?.event ?? '');
    const providerEventId = eventId || `${type}:${event?.payload?.payment?.entity?.id ?? event?.created_at ?? ''}`;

    try {
      await this.prisma.webhookEvent.create({
        data: { provider: this.gateway.name, providerEventId, eventType: type, payload: asJson(event) as Prisma.InputJsonValue, status: 'received' },
      });
    } catch (err) {
      if ((err as { code?: string }).code === 'P2002') return { received: true, duplicate: true }; // already handled
      throw err;
    }

    try {
      const entity = event?.payload?.payment?.entity;
      const providerOrderId: string | undefined = entity?.order_id;
      if (providerOrderId && (type === 'payment.captured' || type === 'order.paid')) {
        const payment = await this.prisma.payment.findFirst({ where: { providerOrderId }, orderBy: { createdAt: 'desc' } });
        if (payment && entity?.id) await this.markPaid(payment.id, entity.id, entity.method);
      } else if (providerOrderId && type === 'payment.failed') {
        await this.markFailed(providerOrderId, entity?.id, entity?.error_description ?? 'Payment failed');
      }
      await this.prisma.webhookEvent.update({
        where: { providerEventId }, data: { status: 'processed', processedAt: new Date() },
      });
    } catch (err) {
      await this.prisma.webhookEvent.update({
        where: { providerEventId }, data: { status: 'failed', errorMessage: (err as Error).message.slice(0, 500) },
      }).catch(() => undefined);
      throw err; // a 500 makes Razorpay send it again later
    }
    return { received: true };
  }
}
