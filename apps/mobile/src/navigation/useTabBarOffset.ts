import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tabBarFootprint } from '../utils/tabBar';

// The space the floating tab bar takes at the bottom of the screen. Add it under a screen's last item, and use it as
// the `bottom` of a sticky bar, so nothing ends up hidden behind the bar.
export function useTabBarOffset(): number {
  return tabBarFootprint(useSafeAreaInsets().bottom);
}
