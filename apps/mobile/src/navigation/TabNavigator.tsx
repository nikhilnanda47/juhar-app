import React, { useState, useEffect, useCallback, useRef } from 'react';
import { AccessibilityInfo, Animated, AppState, Easing, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { createBottomTabNavigator, type BottomTabBarButtonProps } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StackActions, getFocusedRouteNameFromRoute } from '@react-navigation/native';
import { Home, Search, ShoppingCart, Package, User } from 'lucide-react-native';
import { useTheme } from '../theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tabBarMetrics, tabBarSideInset, activeTabTint } from '../utils/tabBar';
import GlassTabBarBackground from './GlassTabBarBackground';
import { loadToken, getCart } from '../services/api';
import { getLocalCart, localCartToResponse } from '../services/localCart';
import { onCartChanged } from '../services/cartEvents';
import { startCartRefresh } from '../services/cartRefresh';
import HomeScreen from '../screens/HomeScreen';
import ExploreScreen from '../screens/ExploreScreen';
import ProductDetailScreen from '../screens/ProductDetailScreen';
import ReviewsScreen from '../screens/ReviewsScreen';
import WriteReviewScreen from '../screens/WriteReviewScreen';
import CartScreen from '../screens/CartScreen';
import CheckoutHeader from '../components/CheckoutHeader';
import SelectAddressScreen from '../screens/SelectAddressScreen';
import AddAddressScreen from '../screens/AddAddressScreen';
import OrderReviewScreen from '../screens/OrderReviewScreen';
import OrderSuccessScreen from '../screens/OrderSuccessScreen';
import PaymentScreen from '../screens/PaymentScreen';
import OrdersScreen from '../screens/OrdersScreen';
import OrderDetailScreen from '../screens/OrderDetailScreen';
import ProfileScreen from '../screens/ProfileScreen';
import WishlistScreen from '../screens/WishlistScreen';
import ManageAddressesScreen from '../screens/ManageAddressesScreen';
import type { TabParams, ExploreStackParams, CartStackParams, OrdersStackParams, AccountStackParams } from './types';

const Tab = createBottomTabNavigator<TabParams>();
const ExploreStack = createNativeStackNavigator<ExploreStackParams>();
const CartStack = createNativeStackNavigator<CartStackParams>();
const OrdersStack = createNativeStackNavigator<OrdersStackParams>();
const AccountStack = createNativeStackNavigator<AccountStackParams>();

function ExploreStackScreen() {
  const { colors } = useTheme();
  return (
    <ExploreStack.Navigator screenOptions={{
      headerStyle: { backgroundColor: colors.background },
      headerTintColor: colors.textPrimary,
      headerTitleStyle: { fontFamily: 'DMSans-Medium', fontWeight: '500', fontSize: 16, color: colors.textPrimary },
      headerShadowVisible: false,
      headerBackTitle: '',
    }}>
      <ExploreStack.Screen name="ExploreList" component={ExploreScreen} options={{ headerShown: false }} />
      <ExploreStack.Screen name="ProductDetail" component={ProductDetailScreen} options={{ headerShown: false }} />
      <ExploreStack.Screen name="Reviews" component={ReviewsScreen} options={{ headerTitle: 'Reviews' }} />
      <ExploreStack.Screen name="WriteReview" component={WriteReviewScreen} options={{ headerTitle: 'Write a Review' }} />
    </ExploreStack.Navigator>
  );
}

function CartStackScreen() {
  const { colors } = useTheme();
  return (
    <CartStack.Navigator screenOptions={{
      headerStyle: { backgroundColor: colors.background },
      headerTintColor: colors.textPrimary,
      headerTitleStyle: { fontFamily: 'DMSans-Medium', fontWeight: '500', fontSize: 16, color: colors.textPrimary },
      headerShadowVisible: false,
      headerBackTitle: '',
    }}>
      <CartStack.Screen name="CartView" component={CartScreen} options={{ headerShown: false }} />
      <CartStack.Screen name="SelectAddress" component={SelectAddressScreen} options={{ header: ({ navigation }) => <CheckoutHeader step={1} onBack={navigation.goBack} /> }} />
      <CartStack.Screen name="AddAddress" component={AddAddressScreen} options={{ header: ({ navigation }) => <CheckoutHeader step={1} onBack={navigation.goBack} /> }} />
      <CartStack.Screen name="OrderReview" component={OrderReviewScreen} options={{ header: ({ navigation }) => <CheckoutHeader step={2} onBack={navigation.goBack} /> }} />
      <CartStack.Screen name="Payment" component={PaymentScreen} options={{ headerShown: false, gestureEnabled: false }} />
      <CartStack.Screen name="OrderSuccess" component={OrderSuccessScreen} options={{ headerShown: false }} />
    </CartStack.Navigator>
  );
}

function OrdersStackScreen() {
  const { colors } = useTheme();
  return (
    <OrdersStack.Navigator screenOptions={{
      headerStyle: { backgroundColor: colors.background },
      headerTintColor: colors.textPrimary,
      headerTitleStyle: { fontFamily: 'DMSans-Medium', fontWeight: '500', fontSize: 16, color: colors.textPrimary },
      headerShadowVisible: false,
      headerBackTitle: '',
    }}>
      <OrdersStack.Screen name="OrdersList" component={OrdersScreen} options={{ headerShown: false }} />
      <OrdersStack.Screen name="OrderDetail" component={OrderDetailScreen} options={{ header: ({ navigation }) => <CheckoutHeader onBack={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('OrdersList'))} /> }} />
      <OrdersStack.Screen name="Payment" component={PaymentScreen} options={{ headerShown: false, gestureEnabled: false }} />
      <OrdersStack.Screen name="ProductDetail" component={ProductDetailScreen} options={{ headerShown: false }} />
      <OrdersStack.Screen name="Reviews" component={ReviewsScreen} options={{ headerTitle: 'Reviews' }} />
      <OrdersStack.Screen name="WriteReview" component={WriteReviewScreen} options={{ headerTitle: 'Write a Review' }} />
    </OrdersStack.Navigator>
  );
}

function AccountStackScreen() {
  const { colors } = useTheme();
  return (
    <AccountStack.Navigator screenOptions={{
      headerStyle: { backgroundColor: colors.background },
      headerTintColor: colors.textPrimary,
      headerTitleStyle: { fontFamily: 'DMSans-Medium', fontWeight: '500', fontSize: 16, color: colors.textPrimary },
      headerShadowVisible: false,
      headerBackTitle: '',
    }}>
      <AccountStack.Screen name="Profile" component={ProfileScreen} options={{ headerShown: false }} />
      <AccountStack.Screen name="Wishlist" component={WishlistScreen} options={{ headerShown: false }} />
      <AccountStack.Screen name="Addresses" component={ManageAddressesScreen} options={{ headerTitle: 'My Addresses' }} />
      <AccountStack.Screen name="AddAddress" component={AddAddressScreen} options={{ header: ({ navigation }) => <CheckoutHeader onBack={navigation.goBack} /> }} />
    </AccountStack.Navigator>
  );
}

// One tab of the floating bar: the icon and label sit on a soft rounded pill that is tinted when the tab is active.
// Switching tabs animates: the pill grows in under the new tab and fades out under the old one, and the new tab's icon
// gives a small bounce. With "Reduce motion" on, the change is instant.
function PillTabButton({ tint, ...props }: BottomTabBarButtonProps & { tint: string }) {
  const selected = !!props['aria-selected'];
  const progress = useRef(new Animated.Value(selected ? 1 : 0)).current;
  const bounce = useRef(new Animated.Value(1)).current;
  const first = useRef(true);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled?.()
      .then((on) => { if (alive) setReduceMotion(on); })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', setReduceMotion);
    return () => { alive = false; sub?.remove(); };
  }, []);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (reduceMotion) {
      progress.setValue(selected ? 1 : 0);
      return;
    }
    Animated.timing(progress, {
      toValue: selected ? 1 : 0,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
    if (selected) {
      bounce.setValue(0.82);
      Animated.spring(bounce, { toValue: 1, friction: 4, tension: 160, useNativeDriver: true }).start();
    }
  }, [selected, reduceMotion, progress, bounce]);

  return (
    <Pressable
      onPress={props.onPress}
      onLongPress={props.onLongPress ?? undefined}
      testID={props.testID}
      role={props.role}
      aria-label={props['aria-label']}
      aria-selected={selected}
      style={[
        props.style,
        { justifyContent: 'center', alignItems: 'center', marginVertical: 6, marginHorizontal: 2, borderRadius: 24 },
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            borderRadius: 24,
            backgroundColor: tint,
            opacity: progress,
            transform: [{ scaleX: progress.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }],
          },
        ]}
      />
      <Animated.View style={{ alignItems: 'center', justifyContent: 'center', transform: [{ scale: bounce }] }}>
        {props.children}
      </Animated.View>
    </Pressable>
  );
}

export default function TabNavigator() {
  const { colors, isDark } = useTheme();
  const tabBar = tabBarMetrics(useSafeAreaInsets().bottom);
  const sideInset = tabBarSideInset(useWindowDimensions().width);
  const [cartCount, setCartCount] = useState(0);
  const latestRefresh = useRef(0);

  const refreshCartCount = useCallback(async () => {
    // If two refreshes overlap, only the newest one may update the badge
    const id = ++latestRefresh.current;
    let count = 0;
    try {
      const hasToken = await loadToken();
      if (hasToken) {
        count = (await getCart()).itemCount;
      } else {
        count = localCartToResponse(await getLocalCart()).itemCount;
      }
    } catch {
      try {
        count = localCartToResponse(await getLocalCart()).itemCount;
      } catch { count = 0; }
    }
    if (id === latestRefresh.current) setCartCount(count);
  }, []);

  // Refresh once now, then only when the cart changes, the app returns to the foreground,
  // or every 5 minutes while it is open (instead of every 3 seconds)
  useEffect(() => {
    refreshCartCount();
    return startCartRefresh({
      refresh: refreshCartCount,
      subscribe: onCartChanged,
      onForeground: (listener) => {
        const subscription = AppState.addEventListener('change', (state) => {
          if (state === 'active') listener();
        });
        return () => subscription.remove();
      },
      isActive: () => AppState.currentState === 'active',
    });
  }, [refreshCartCount]);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused }) => {
          const color = focused ? colors.primary : colors.textTertiary;
          const iconSize = 22;
          const sw = focused ? 2.5 : 1.5;
          if (route.name === 'Home') return <Home size={iconSize} color={color} strokeWidth={sw} />;
          if (route.name === 'Shop') return <Search size={iconSize} color={color} strokeWidth={sw} />;
          if (route.name === 'Cart') return <ShoppingCart size={iconSize} color={color} strokeWidth={sw} />;
          if (route.name === 'Orders') return <Package size={iconSize} color={color} strokeWidth={sw} />;
          if (route.name === 'Account') return <User size={iconSize} color={color} strokeWidth={sw} />;
          return null;
        },
        // The screens slide a little in the direction of the tab you pick, instead of switching instantly
        animation: 'shift',
        // the floating bar steps out of the way while a keyboard is open (it would otherwise sit under or on top of it)
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textTertiary,
        tabBarButton: (props) => <PillTabButton {...props} tint={activeTabTint(colors.primary, isDark)} />,
        // A floating glass bar, drawn over the screens so what they scroll shows through it. Each screen leaves room for
        // it under its last item (see useTabBarOffset).
        tabBarBackground: () => <GlassTabBarBackground />,
        // While Razorpay's checkout is open the bar is hidden: it would sit on top of the checkout's Pay button
        tabBarStyle: getFocusedRouteNameFromRoute(route) === 'Payment' ? { display: 'none' } : {
          position: 'absolute',
          // start/end, not left/right: the library's own bar style sets start/end: 0, which on a phone wins over left/right
          // and would stretch the bar edge to edge.
          start: sideInset,
          end: sideInset,
          bottom: tabBar.marginBottom,
          backgroundColor: 'transparent',
          borderTopWidth: 0,
          height: tabBar.height,
          borderRadius: tabBar.borderRadius,
          paddingTop: 0,
          paddingBottom: 0,
          paddingHorizontal: 6,
        },
        tabBarItemStyle: { flex: 1 },
        tabBarLabelStyle: {
          fontFamily: 'DMSans-Medium',
          fontSize: 10,
          fontWeight: '500',
        },
        headerShown: false,
      })}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        listeners={({ navigation }) => ({
          tabPress: (e) => { e.preventDefault(); navigation.navigate('Home'); },
        })}
      />
      <Tab.Screen
        name="Shop"
        component={ExploreStackScreen}
        listeners={({ navigation }) => ({
          tabPress: (e) => { e.preventDefault(); navigation.navigate('Shop', { screen: 'ExploreList' }); },
        })}
      />
      <Tab.Screen
        name="Cart"
        component={CartStackScreen}
        options={{
          tabBarBadge: cartCount > 0 ? cartCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: colors.primary,
            color: colors.white,
            fontFamily: 'DMSans-Bold',
            fontSize: 10,
            minWidth: 18,
            height: 18,
            lineHeight: 18,
            borderRadius: 9,
          },
        }}
        listeners={({ navigation }) => ({
          tabPress: (e) => { e.preventDefault(); navigation.navigate('Cart', { screen: 'CartView' }); },
        })}
      />
      <Tab.Screen
        name="Orders"
        component={OrdersStackScreen}
        listeners={({ navigation }) => ({
          tabPress: (e) => {
            e.preventDefault();
            // Pop the Orders stack back to its root before switching to it,
            // so a ProductDetail pushed from OrderDetail doesn't persist across tab switches.
            const state = navigation.getState();
            const ordersRoute = state?.routes?.find((r: { name: string; state?: { key?: string; routes?: unknown[] } }) => r.name === 'Orders');
            // only when there is a screen to go back to: popping a stack that is already at its first screen is not handled
            // by any navigator and shows a development warning
            if (ordersRoute?.state?.key && (ordersRoute.state.routes?.length ?? 0) > 1) {
              navigation.dispatch({ ...StackActions.popToTop(), target: ordersRoute.state.key });
            }
            navigation.navigate('Orders');
          },
        })}
      />
      <Tab.Screen
        name="Account"
        component={AccountStackScreen}
        listeners={({ navigation }) => ({
          tabPress: (e) => { e.preventDefault(); navigation.navigate('Account', { screen: 'Profile' }); },
        })}
      />
    </Tab.Navigator>
  );
}
