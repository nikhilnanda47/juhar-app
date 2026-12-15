/** What the payments module needs from a payment gateway. Razorpay is the real one; the mock stands in on a developer's computer. */
export interface CreateGatewayOrderInput {
  amountPaise: number;
  currency: string;
  /** Our own reference (the order number), shown on the gateway dashboard. */
  receipt: string;
}

export interface GatewayOrder {
  providerOrderId: string;
  amountPaise: number;
  currency: string;
}

export interface PaymentGateway {
  readonly name: 'razorpay' | 'mock';
  /** Safe to send to the browser or app (the key ID, never the secret). */
  readonly publicKeyId: string;
  createOrder(input: CreateGatewayOrderInput): Promise<GatewayOrder>;
  /** Checks the signature the checkout hands back after a payment: HMAC-SHA256 of "order_id|payment_id" with the key secret. */
  verifyPaymentSignature(providerOrderId: string, providerPaymentId: string, signature: string): boolean;
  /** Checks the signature on a webhook call: HMAC-SHA256 of the raw request body with the webhook secret. */
  verifyWebhookSignature(rawBody: Buffer, signature: string): boolean;
}

export const PAYMENT_GATEWAY = Symbol('PAYMENT_GATEWAY');

/** The gateway refused or could not be reached; the customer is told to try again. */
export class GatewayError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
    this.name = 'GatewayError';
  }
}
