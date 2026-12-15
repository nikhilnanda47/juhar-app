import { Logger } from '@nestjs/common';
import {
  CreateGatewayOrderInput, GatewayError, GatewayOrder, PaymentGateway,
} from './payment-gateway';
import { paymentSignaturePayload, signatureMatches } from './signature';

const RAZORPAY_ORDERS_URL = 'https://api.razorpay.com/v1/orders';

/**
 * Razorpay "Standard Checkout". The server creates a Razorpay order for the amount, the customer pays inside
 * Razorpay's checkout, and the result is verified here with the key secret. Plain HTTPS calls: no SDK needed.
 */
export class RazorpayGateway implements PaymentGateway {
  readonly name = 'razorpay' as const;
  private readonly logger = new Logger(RazorpayGateway.name);

  constructor(
    private readonly keyId: string,
    private readonly keySecret: string,
    private readonly webhookSecret: string = '',
    private readonly fetchFn: typeof fetch = fetch,
  ) {}

  get publicKeyId(): string {
    return this.keyId;
  }

  async createOrder(input: CreateGatewayOrderInput): Promise<GatewayOrder> {
    let res: Response;
    try {
      res = await this.fetchFn(RAZORPAY_ORDERS_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Basic ${Buffer.from(`${this.keyId}:${this.keySecret}`).toString('base64')}`,
        },
        body: JSON.stringify({
          amount: input.amountPaise,
          currency: input.currency,
          receipt: input.receipt.slice(0, 40), // Razorpay allows 40 characters
        }),
        signal: AbortSignal.timeout(15000),
      });
    } catch (err) {
      this.logger.error(`Razorpay could not be reached: ${(err as Error).message}`);
      throw new GatewayError('Razorpay could not be reached');
    }

    const body = (await res.json().catch(() => ({}))) as {
      id?: string; amount?: number; currency?: string; error?: { description?: string; code?: string };
    };
    if (!res.ok || !body.id) {
      // The description never contains our credentials; the key secret is not logged anywhere
      const reason = body.error?.description ?? `HTTP ${res.status}`;
      this.logger.error(`Razorpay refused to create the order (${res.status}): ${reason}`);
      throw new GatewayError(reason, res.status);
    }
    return { providerOrderId: body.id, amountPaise: body.amount ?? input.amountPaise, currency: body.currency ?? input.currency };
  }

  verifyPaymentSignature(providerOrderId: string, providerPaymentId: string, signature: string): boolean {
    return signatureMatches(this.keySecret, paymentSignaturePayload(providerOrderId, providerPaymentId), signature);
  }

  verifyWebhookSignature(rawBody: Buffer, signature: string): boolean {
    if (!this.webhookSecret) return false; // no secret set, so webhooks are not accepted at all
    return signatureMatches(this.webhookSecret, rawBody, signature);
  }
}
