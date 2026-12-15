import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/** The three values Razorpay's checkout hands back after a payment. Snake case on purpose: they are Razorpay's own field names. */
export class VerifyPaymentDto {
  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(100)
  razorpay_order_id!: string;

  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(100)
  razorpay_payment_id!: string;

  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(200)
  razorpay_signature!: string;
}
