import React, { useState, useCallback, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, useWindowDimensions,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Plus, Pencil, ArrowRight, House, Briefcase, MapPin, Truck } from 'lucide-react-native';
import { useTheme, type ColorPalette, spacing } from '../theme';
import { useTabBarOffset } from '../navigation/useTabBarOffset';
import { getAddresses, type Address } from '../services/api';
import EmptyAddressesArt from '../components/EmptyAddressesArt';
import IkatMotif from '../components/IkatMotif';
import { formatPhone } from '../utils/formatPhone';
import { formatDeliveryRange, DEFAULT_DELIVERY_DAYS } from '../services/deliveryDates';
import type { ScreenNavigation } from '../navigation/types';

interface Props { navigation: ScreenNavigation; }

export default function SelectAddressScreen({ navigation }: Props) {
  const { colors, isDark } = useTheme();
  const tabOffset = useTabBarOffset();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const brand = isDark ? '#D9909F' : colors.primary; // burgundy that stays readable on the dark surfaces
  const { width, height } = useWindowDimensions();
  const artSize = Math.min(230, Math.round(width * 0.58));
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useFocusEffect(useCallback(() => { loadAddresses(); }, []));

  const loadAddresses = async () => {
    try {
      const data = await getAddresses();
      setAddresses(data);
      // coming back from an edit keeps the address that was chosen, if it is still there; otherwise the default one
      setSelected((cur) => (cur && data.some((a) => a.id === cur) ? cur : (data.find((a) => a.isDefault) || data[0])?.id ?? null));
    } catch {}
    setLoading(false);
  };

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>;
  }

  const delivery = formatDeliveryRange(new Date(), DEFAULT_DELIVERY_DAYS.min, DEFAULT_DELIVERY_DAYS.max);

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Title */}
        <Text style={styles.pageTitle} accessibilityRole="header">Delivery Address</Text>
        <Text style={styles.pageSub}>Choose where you'd like your order delivered.</Text>

        {addresses.length === 0 ? (
          <View style={styles.empty}>
            <EmptyAddressesArt
              size={artSize}
              primary={colors.primary}
              accent={colors.accent}
              backdrop={isDark ? 'rgba(181,149,107,0.12)' : 'rgba(232,150,110,0.15)'}
              backdropInner={isDark ? 'rgba(181,149,107,0.10)' : 'rgba(255,238,228,0.9)'}
              cloth={isDark ? '#F2E6D4' : colors.white}
              wall={isDark ? '#2A2421' : '#FFF6EE'}
              leaf={isDark ? '#7A6448' : '#F0C494'}
            />
            <Text style={styles.emptyTitle}>No saved addresses yet</Text>
            <Text style={styles.emptySubtext}>Add a delivery address to continue with your order.</Text>
          </View>
        ) : (
          <>
            <View style={styles.countPill}>
              <Text style={styles.countText}>{addresses.length} saved {addresses.length === 1 ? 'address' : 'addresses'}</Text>
            </View>
            {addresses.map((addr) => {
              const isSelected = selected === addr.id;
              const Icon = addr.label === 'Office' ? Briefcase : addr.label === 'Other' ? MapPin : House;
              const line = [
                [addr.line1, addr.line2, addr.landmark, addr.city, addr.state].filter(Boolean).join(', '),
                addr.pinCode,
              ].filter(Boolean).join(' – ');
              return (
                <TouchableOpacity
                  key={addr.id}
                  style={[styles.addrCard, isSelected && styles.addrCardSelected]}
                  onPress={() => setSelected(addr.id)}
                  activeOpacity={0.85}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`${addr.label || 'Address'}, ${addr.recipientName}`}
                >
                  <View style={styles.addrRow}>
                    <View style={[styles.radio, isSelected && styles.radioActive]}>
                      {isSelected && <View style={styles.radioDot} />}
                    </View>
                    <View style={styles.iconTile}>
                      <Icon size={22} color={brand} strokeWidth={1.6} />
                    </View>
                    <Text style={styles.addrLabel} numberOfLines={1}>{addr.label || 'Address'}</Text>
                    {addr.isDefault && (
                      <View style={styles.defaultBadge}>
                        <Text style={styles.defaultText}>Default</Text>
                      </View>
                    )}
                    <View style={{ flex: 1 }} />
                    <TouchableOpacity
                      style={styles.editBtn}
                      onPress={() => navigation.push('AddAddress', { address: addr })}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 6 }}
                      accessibilityRole="button"
                      accessibilityLabel={`Edit address for ${addr.recipientName}`}
                    >
                      <Pencil size={17} color={brand} strokeWidth={1.75} />
                      <Text style={styles.editText}>Edit</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.addrBody}>
                    <Text style={styles.addrName}>{addr.recipientName}</Text>
                    <Text style={styles.addrPhone}>{formatPhone(addr.recipientPhone)}</Text>
                    <Text style={styles.addrLine}>{line}</Text>
                  </View>

                  <View style={styles.cardDivider} />
                  <View style={styles.deliveryRow}>
                    <View style={styles.truckTile}>
                      <Truck size={24} color={colors.success} strokeWidth={1.5} />
                    </View>
                    <View style={styles.deliveryDivider} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.deliveryLabel}>Estimated delivery</Text>
                      <Text style={styles.deliveryDate}>{delivery}</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </>
        )}

        <TouchableOpacity
          style={addresses.length === 0 ? styles.addBtnPrimary : styles.addBtn}
          onPress={() => navigation.push('AddAddress')}
          accessibilityRole="button"
        >
          <Plus size={20} color={addresses.length === 0 ? colors.white : brand} strokeWidth={2} />
          <Text style={addresses.length === 0 ? styles.addBtnPrimaryText : styles.addBtnText}>Add New Address</Text>
        </TouchableOpacity>

        {selected && addresses.length > 0 && (
          <TouchableOpacity
            style={styles.deliverBtn}
            onPress={() => navigation.navigate('OrderReview', { addressId: selected })}
            activeOpacity={0.85}
            accessibilityRole="button"
          >
            <Text style={styles.deliverBtnText}>Deliver Here</Text>
            <ArrowRight size={20} color={colors.white} strokeWidth={2} />
          </TouchableOpacity>
        )}

        {/* the faint ikat border, running edge to edge under the last button (left out on a short screen) */}
        {(height >= 720 || addresses.length > 0) && (
          <View style={styles.border} pointerEvents="none">
            {Array.from({ length: Math.ceil(width / 44) + 1 }, (_, i) => (
              <IkatMotif key={i} variant={i % 4} size={44} primary={colors.primary} accent={colors.accent} />
            ))}
          </View>
        )}
        <View style={{ height: 24 + tabOffset }} />
      </ScrollView>

    </View>
  );
}

const createStyles = (colors: ColorPalette, isDark = false) => {
  const brand = isDark ? '#D9909F' : colors.primary;
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { paddingHorizontal: spacing.margin, paddingTop: spacing.sm, paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },

  pageTitle: { fontFamily: 'NotoSerif-Medium', fontSize: 26, lineHeight: 34, color: colors.textPrimary, textAlign: 'center', marginTop: spacing.sm },
  pageSub: { fontFamily: 'DMSans-Regular', fontSize: 14, lineHeight: 21, color: colors.textSecondary, textAlign: 'center', marginTop: 6, marginBottom: spacing.lg },
  border: { marginTop: spacing.lg, marginHorizontal: -spacing.margin, height: 44, flexDirection: 'row', overflow: 'hidden', opacity: 0.4 },

  empty: { alignItems: 'center', paddingTop: spacing.md, paddingBottom: spacing.lg },
  emptyTitle: { fontFamily: 'NotoSerif-Medium', fontSize: 22, lineHeight: 29, color: colors.textPrimary, marginTop: spacing.lg, textAlign: 'center' },
  emptySubtext: { fontFamily: 'DMSans-Regular', fontSize: 14, lineHeight: 21, color: colors.textSecondary, marginTop: 8, textAlign: 'center', maxWidth: 340 },

  countPill: {
    alignSelf: 'flex-start', backgroundColor: isDark ? 'rgba(217,144,159,0.14)' : 'rgba(139,58,74,0.09)',
    paddingHorizontal: 16, paddingVertical: 9, borderRadius: 20, marginBottom: spacing.md,
  },
  countText: { fontFamily: 'DMSans-SemiBold', fontSize: 14, color: brand },

  addrCard: {
    backgroundColor: colors.surface, borderRadius: 16, padding: 16, marginBottom: spacing.md,
    borderWidth: 1, borderColor: colors.border,
  },
  addrCardSelected: { borderWidth: 1.5, borderColor: colors.primary },
  addrRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },

  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: colors.borderMedium, justifyContent: 'center', alignItems: 'center' },
  radioActive: { borderColor: colors.primary },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.primary },
  iconTile: {
    width: 40, height: 40, borderRadius: 10, justifyContent: 'center', alignItems: 'center',
    backgroundColor: isDark ? 'rgba(217,144,159,0.14)' : 'rgba(139,58,74,0.09)',
  },
  addrLabel: { flexShrink: 1, fontFamily: 'DMSans-SemiBold', fontSize: 17, color: colors.textPrimary },
  defaultBadge: { backgroundColor: isDark ? 'rgba(181,149,107,0.20)' : 'rgba(232,170,90,0.22)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 14 },
  defaultText: { fontFamily: 'DMSans-Medium', fontSize: 12, color: isDark ? '#E0C49A' : '#8A5A14' },
  editBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  editText: { fontFamily: 'DMSans-Medium', fontSize: 14, color: brand, textDecorationLine: 'underline' },

  addrBody: { marginTop: 12, paddingLeft: 34 },
  addrName: { fontFamily: 'DMSans-SemiBold', fontSize: 16, color: colors.textPrimary },
  addrPhone: { fontFamily: 'DMSans-Regular', fontSize: 14, color: colors.textPrimary, marginTop: 2 },
  addrLine: { fontFamily: 'DMSans-Regular', fontSize: 14, lineHeight: 21, color: colors.textSecondary, marginTop: 8 },

  cardDivider: { height: 1, backgroundColor: colors.border, marginTop: 14, marginBottom: 12 },
  deliveryRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  truckTile: { width: 46, height: 46, borderRadius: 10, backgroundColor: colors.statusDeliveredBg, justifyContent: 'center', alignItems: 'center' },
  deliveryDivider: { width: 1, height: 38, backgroundColor: colors.borderMedium },
  deliveryLabel: { fontFamily: 'DMSans-Regular', fontSize: 13, color: colors.textSecondary },
  deliveryDate: { fontFamily: 'DMSans-Bold', fontSize: 19, color: colors.success, marginTop: 1 },

  addBtn: {
    alignSelf: 'stretch', height: 52, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10,
    borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: isDark ? 'rgba(217,144,159,0.5)' : 'rgba(139,58,74,0.35)',
    marginBottom: spacing.lg,
  },
  addBtnText: { fontFamily: 'DMSans-SemiBold', fontSize: 16, color: brand },
  addBtnPrimary: {
    alignSelf: 'stretch', height: 50, borderRadius: 25, backgroundColor: colors.primary,
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10, marginBottom: spacing.md,
  },
  addBtnPrimaryText: { fontFamily: 'DMSans-SemiBold', fontSize: 14, color: colors.white },

  deliverBtn: {
    alignSelf: 'stretch', height: 52, borderRadius: 26, backgroundColor: colors.primary,
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10,
  },
  deliverBtnText: { fontFamily: 'DMSans-SemiBold', fontSize: 16, color: colors.white },
  });
};
