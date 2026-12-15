// The screens of the app and the details each one needs when it is opened.
// With these written down, a wrong screen name or a missing detail is caught when the app is built,
// not when a customer taps the button.
import type { NavigatorScreenParams, ParamListBase } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { Address, Order } from '../services/api';

/** Navigation as the screens use it: go to a screen by name (also in another tab), push one, replace, go back. */
export type ScreenNavigation = NativeStackNavigationProp<ParamListBase>;

export type ExploreStackParams = {
  ExploreList: { categorySlug?: string; focusSearch?: boolean } | undefined; // a tap on a Home collection tile opens the Shop on that category; the Home search bar opens it with the search box ready to type in
  ProductDetail: { slug: string };
  Reviews: { slug: string; productTitle: string };
  WriteReview: { slug: string; productTitle: string };
};

/** Paying for an online-payment order: the order, and where the customer came from (decides where they go once it is paid) */
export type PaymentParams = { order: Order; from: 'checkout' | 'orders' };

export type CartStackParams = {
  CartView: undefined;
  SelectAddress: undefined;
  AddAddress: { address?: Address } | undefined; // with an address it edits that one
  OrderReview: { addressId: string };
  OrderSuccess: { order: Order }; // the order the API just returned; the screen reads a few fields of it
  Payment: PaymentParams;
};

export type OrdersStackParams = {
  OrdersList: undefined;
  OrderDetail: { orderId: string };
  Payment: PaymentParams;
  ProductDetail: { slug: string };
  Reviews: { slug: string; productTitle: string };
  WriteReview: { slug: string; productTitle: string };
};

export type AccountStackParams = {
  Profile: undefined;
  Wishlist: undefined;
  Addresses: undefined;
  AddAddress: { address?: Address } | undefined;
};

export type TabParams = {
  Home: undefined;
  Shop: NavigatorScreenParams<ExploreStackParams> | undefined;
  Cart: NavigatorScreenParams<CartStackParams> | undefined;
  Orders: NavigatorScreenParams<OrdersStackParams> | undefined;
  Account: NavigatorScreenParams<AccountStackParams> | undefined;
};
