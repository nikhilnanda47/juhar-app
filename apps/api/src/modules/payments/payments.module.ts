import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InventoryModule } from '../inventory/inventory.module';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { PAYMENT_GATEWAY } from './gateway/payment-gateway';
import { RazorpayGateway } from './gateway/razorpay.gateway';
import { MockGateway } from './gateway/mock.gateway';
import { resolvePaymentGateway } from '../../config/payment-config';

@Module({
  imports: [InventoryModule],
  controllers: [PaymentsController],
  providers: [
    PaymentsService,
    {
      provide: PAYMENT_GATEWAY,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        if (resolvePaymentGateway({ PAYMENT_GATEWAY: config.get('PAYMENT_GATEWAY') }) === 'razorpay') {
          return new RazorpayGateway(
            config.get<string>('RAZORPAY_KEY_ID', '').trim(),
            config.get<string>('RAZORPAY_KEY_SECRET', '').trim(),
            config.get<string>('RAZORPAY_WEBHOOK_SECRET', '').trim(),
          );
        }
        return new MockGateway();
      },
    },
  ],
  exports: [PaymentsService],
})
export class PaymentsModule {}
