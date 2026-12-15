import { randomBytes } from 'crypto';
import {
  CreateGatewayOrderInput, GatewayOrder, PaymentGateway,
} from './payment-gateway';
import { hmacSha256Hex, paymentSignaturePayload, signatureMatches } from './signature';

/** Signing secret of the fake gateway. Public on purpose: it only exists for development, and the payments module refuses to use the mock on a live API. */
export const MOCK_GATEWAY_SECRET = 'juhar_mock_gateway_secret';

/** A pretend gateway for a developer's computer and automated tests: no network, and "payments" are signed with a known secret. */
export class MockGateway implements PaymentGateway {
  readonly name = 'mock' as const;
  readonly publicKeyId = 'rzp_test_mock';

  async createOrder(input: CreateGatewayOrderInput): Promise<GatewayOrder> {
    return {
      providerOrderId: `order_mock_${randomBytes(6).toString('hex')}`,
      amountPaise: input.amountPaise,
      currency: input.currency,
    };
  }

  verifyPaymentSignature(providerOrderId: string, providerPaymentId: string, signature: string): boolean {
    return signatureMatches(MOCK_GATEWAY_SECRET, paymentSignaturePayload(providerOrderId, providerPaymentId), signature);
  }

  verifyWebhookSignature(rawBody: Buffer, signature: string): boolean {
    return signatureMatches(MOCK_GATEWAY_SECRET, rawBody, signature);
  }

  /** What a successful fake payment would hand back. */
  simulatePayment(providerOrderId: string) {
    const paymentId = `pay_mock_${randomBytes(6).toString('hex')}`;
    return {
      razorpay_order_id: providerOrderId,
      razorpay_payment_id: paymentId,
      razorpay_signature: hmacSha256Hex(MOCK_GATEWAY_SECRET, paymentSignaturePayload(providerOrderId, paymentId)),
    };
  }
}
