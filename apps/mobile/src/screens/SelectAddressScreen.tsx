import React, { useState, useCallback, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, useWindowDimensions,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Plus, Phone, Pencil, ShieldCheck, ArrowRight, Leaf } from 'lucide-react-native';
import { useTheme, type ColorPalette, spacing, borderRadius } from '../theme';
import { useTabBarOffset } from '../navigation/useTabBarOffset';
import { getAddresses, type Address } from '../services/api';
import EmptyAddressesArt from '../components/EmptyAddressesArt';
import IkatMotif from '../components/IkatMotif';
import type { ScreenNavigation } from '../navigation/types';

interface Props { navigation: ScreenNavigation; }

export default function SelectAddressScreen({ navigation }: Props) {
  const { colors, isDark } = useTheme();
  const tabOffset = useTabBarOffset();
  const styles = useMemo(() => createStyles(colors), [colors]);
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
      const def = data.find((a) => a.isDefault) || data[0];
      if (def) setSelected(def.id);
    } catch {}
    setLoading(false);
  };

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>;
  }

  const selectedAddr = addresses.find((a) => a.id === selected);

  return (
    <View style={styles.container}>
      {/* a faint ikat border along the bottom of the empty screen (left out on a short screen, where it would cross the button) */}
      {addresses.length === 0 && height >= 720 && (
        <View style={[styles.border, { bottom: tabOffset + 4 }]} pointerEvents="none">
          {Array.from({ length: Math.ceil(width / 44) + 1 }, (_, i) => (
            <IkatMotif key={i} variant={i % 4} size={44} primary={colors.primary} accent={colors.accent} />
          ))}
        </View>
      )}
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
          addresses.map((addr) => {
            const isSelected = selected === addr.id;
            return (
              <TouchableOpacity
                key={addr.id}
                style={[styles.addrCard, isSelected && styles.addrCardSelected]}
                onPress={() => setSelected(addr.id)}
                activeOpacity={0.85}
              >
                <View style={styles.addrRow}>
                  <View style={[styles.radio, isSelected && styles.radioActive]}>
                    {isSelected && <View style={styles.radioDot} />}
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.labelRow}>
                      <Text style={styles.addrLabel}>{addr.label || 'Address'}</Text>
                      {addr.isDefault && (
                        <View style={styles.defaultBadge}>
                          <Text style={styles.defaultText}>Default</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.addrName}>{addr.recipientName}</Text>
                    <Text style={styles.addrLine}>
                      {[addr.line1, addr.line2, addr.landmark].filter(Boolean).join(', ')}
                    </Text>
                    <Text style={styles.addrLine}>
                      {addr.city}, {addr.state}, {addr.pinCode}
                    </Text>
                    <View style={styles.phoneRow}>
                      <Phone size={14} color={colors.textTertiary} strokeWidth={1.5} />
                      <Text style={styles.phoneText}>{addr.recipientPhone}</Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    style={styles.editBtn}
                    onPress={() => navigation.push('AddAddress', { address: addr })}
                    accessibilityLabel={`Edit address for ${addr.recipientName}`}
                  >
                    <Pencil size={16} color={colors.textTertiary} strokeWidth={1.5} />
                  </TouchableOpacity>
                </View>

                <View style={styles.deliveryStrip}>
                  <View style={styles.deliveryStripLeft}>
                    <Leaf size={14} color={colors.accent} strokeWidth={2} />
                    <Text style={styles.deliveryStripText} numberOfLines={1}>Cotton muslin wrapped dispatch</Text>
                  </View>
                  <Text style={styles.deliveryEst}>Est. 5-7 Days</Text>
                </View>
              </TouchableOpacity>
            );
          })
        )}

        <TouchableOpacity
          style={addresses.length === 0 ? styles.addBtnPrimary : styles.addBtn}
          onPress={() => navigation.push('AddAddress')}
          accessibilityRole="button"
        >
          <Plus size={20} color={addresses.length === 0 ? colors.white : colors.primary} strokeWidth={2} />
          <Text style={addresses.length === 0 ? styles.addBtnPrimaryText : styles.addBtnText}>Add New Address</Text>
        </TouchableOpacity>

        {addresses.length > 0 && <View style={styles.assuranceNote}>
          <ShieldCheck size={20} color={colors.accent} strokeWidth={1.5} />
          <View style={{ flex: 1 }}>
            <Text style={styles.assuranceTitle}>Handcrafted Saree Packaging</Text>
            <Text style={styles.assuranceSub}>
              Each Sambalpuri weave arrives inside a signature unbleached kora cloth cover with its certified weaver provenance card.
            </Text>
          </View>
        </View>}

        <View style={{ height: 100 + tabOffset }} />
      </ScrollView>

      {selected && (
        <View style={[styles.stickyBar, { bottom: tabOffset, paddingBottom: 14 }]}>
          <View style={styles.stickyInfo}>
            <Text style={styles.stickyLabel}>
              Deliver to: <Text style={styles.stickyValue}>{selectedAddr?.label || 'Address'} ({selectedAddr?.pinCode})</Text>
            </Text>
          </View>
          <TouchableOpacity
            style={styles.deliverBtn}
            onPress={() => navigation.navigate('OrderReview', { addressId: selected })}
            accessibilityRole="button"
          >
            <Text style={styles.deliverBtnText}>Deliver Here</Text>
            <ArrowRight size={18} color={colors.white} strokeWidth={2} />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const createStyles = (colors: ColorPalette) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { paddingHorizontal: spacing.margin, paddingTop: spacing.sm, paddingBottom: 140 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },

  pageTitle: { fontFamily: 'NotoSerif-Medium', fontSize: 26, lineHeight: 34, color: colors.textPrimary, textAlign: 'center', marginTop: spacing.sm },
  pageSub: { fontFamily: 'DMSans-Regular', fontSize: 14, lineHeight: 21, color: colors.textSecondary, textAlign: 'center', marginTop: 6, marginBottom: spacing.lg },
  border: { position: 'absolute', left: 0, right: 0, height: 44, flexDirection: 'row', overflow: 'hidden', opacity: 0.16 },

  empty: { alignItems: 'center', paddingTop: spacing.md, paddingBottom: spacing.lg },
  emptyTitle: { fontFamily: 'NotoSerif-Medium', fontSize: 22, lineHeight: 29, color: colors.textPrimary, marginTop: spacing.lg, textAlign: 'center' },
  emptySubtext: { fontFamily: 'DMSans-Regular', fontSize: 14, lineHeight: 21, color: colors.textSecondary, marginTop: 8, textAlign: 'center', maxWidth: 340 },

  addrCard: {
    backgroundColor: colors.surface, borderRadius: borderRadius.md, padding: spacing.md,
    marginBottom: spacing.md,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 3, elevation: 1,
  },
  addrCardSelected: {},
  addrRow: { flexDirection: 'row', gap: 12 },

  radio: {
    width: 20, height: 20, borderRadius: 10, borderWidth: 2,
    borderColor: colors.borderMedium, justifyContent: 'center', alignItems: 'center',
    marginTop: 2,
  },
  radioActive: { borderColor: colors.primary },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },

  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  addrLabel: { fontFamily: 'DMSans-SemiBold', fontSize: 16, color: colors.textPrimary, letterSpacing: -0.2 },
  defaultBadge: {
    backgroundColor: colors.statusDeliveredBg, paddingHorizontal: 8, paddingVertical: 2, borderRadius: borderRadius.full,
  },
  defaultText: { fontFamily: 'DMSans-SemiBold', fontSize: 11, color: colors.statusDeliveredText, letterSpacing: 0.8, textTransform: 'uppercase' },

  addrName: { fontFamily: 'DMSans-Medium', fontSize: 14, color: colors.textPrimary, marginBottom: 4 },
  addrLine: { fontFamily: 'DMSans-Regular', fontSize: 14, color: colors.textSecondary, lineHeight: 22 },
  phoneRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  phoneText: { fontFamily: 'DMSans-Regular', fontSize: 12, color: colors.textSecondary },

  editBtn: { padding: 4 },

  deliveryStrip: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginTop: 14, paddingTop: 10, paddingHorizontal: 10, paddingVertical: 6,
    backgroundColor: colors.surfaceAlt, borderRadius: 8,
  },
  deliveryStripLeft: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  deliveryStripText: { fontFamily: 'DMSans-SemiBold', fontSize: 11, color: colors.textSecondary, letterSpacing: 0.3 },
  deliveryEst: { flexShrink: 0, marginLeft: 8, fontFamily: 'DMSans-SemiBold', fontSize: 11, color: colors.primary },

  addBtn: {
    width: '100%', height: 48, flexDirection: 'row',
    justifyContent: 'center', alignItems: 'center', gap: 8,
    backgroundColor: colors.surfaceAlt, borderRadius: 8,
    marginBottom: spacing.md,
  },
  addBtnPrimary: {
    alignSelf: 'stretch', height: 50, borderRadius: 25, backgroundColor: colors.primary,
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10, marginBottom: spacing.md,
  },
  addBtnPrimaryText: { fontFamily: 'DMSans-SemiBold', fontSize: 14, color: colors.white },
  addBtnText: { fontFamily: 'DMSans-SemiBold', fontSize: 16, color: colors.primary, letterSpacing: -0.2 },

  assuranceNote: {
    flexDirection: 'row', gap: 12, padding: spacing.md,
    backgroundColor: colors.surfaceAlt, borderRadius: borderRadius.md,
  },
  assuranceTitle: { fontFamily: 'DMSans-SemiBold', fontSize: 13, color: colors.textPrimary, letterSpacing: 0.2 },
  assuranceSub: { fontFamily: 'DMSans-Regular', fontSize: 12, color: colors.textSecondary, marginTop: 2, lineHeight: 18 },

  stickyBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: colors.stickyBar,
    paddingHorizontal: spacing.margin, paddingTop: 10, paddingBottom: 28,
    shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.04, shadowRadius: 16, elevation: 5,
  },
  stickyInfo: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: 8, paddingHorizontal: 4,
  },
  stickyLabel: { fontFamily: 'DMSans-Regular', fontSize: 12, color: colors.textSecondary },
  stickyValue: { fontFamily: 'DMSans-Medium', fontSize: 12, color: colors.textPrimary },
  deliverBtn: {
    width: '100%', height: 50, borderRadius: 25,
    backgroundColor: colors.primary, flexDirection: 'row',
    justifyContent: 'center', alignItems: 'center', gap: 8,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 3, elevation: 1,
  },
  deliverBtnText: { fontFamily: 'DMSans-SemiBold', fontSize: 16, color: colors.white, letterSpacing: -0.2 },
});
