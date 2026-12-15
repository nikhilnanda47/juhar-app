import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, useWindowDimensions,
} from 'react-native';
import { Check, X, MoreHorizontal } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, type ColorPalette, spacing } from '../theme';
import PriceRangeSlider from './PriceRangeSlider';
import type { ProductFilterOptions } from '../services/api';
import { NO_FILTERS, type ShopFilters } from '../services/shopList';
import { swatchColor, swatchIsLight } from '../services/colorSwatch';
import { filterToSlider, priceLabel, priceSliderRange, sliderToFilter } from '../services/priceSlider';

interface Props {
  visible: boolean;
  onClose: () => void;
  /** the filters in use now: the sheet starts from these each time it opens */
  filters: ShopFilters;
  /** what can be chosen (fabrics, weaves, colours, price range); null until it has loaded */
  options: ProductFilterOptions | null;
  onApply: (filters: ShopFilters) => void;
  /** how many sarees a choice of filters would show, so the button can say "Show 56 Sarees" */
  countFor: (filters: ShopFilters) => Promise<number>;
}

const COLOUR_COLUMNS = 6;
const SHEET_PADDING = 20;

// The bottom sheet where a customer narrows the Shop: fabric, weave, colour and price.
export default function ShopFilterSheet({ visible, onClose, filters, options, onApply, countFor }: Props) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const bottomInset = useSafeAreaInsets().bottom;
  const [draft, setDraft] = useState<ShopFilters>(filters);
  const [dragging, setDragging] = useState(false);
  const [count, setCount] = useState<number | null>(null);
  const countRequest = useRef(0);

  // Each time the sheet opens it starts from the filters in use
  useEffect(() => { if (visible) setDraft(filters); }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  // The button's count follows the choices (after a short pause, so dragging the slider does not ask for every step)
  useEffect(() => {
    if (!visible) return;
    const mine = ++countRequest.current;
    const timer = setTimeout(() => {
      countFor(draft)
        .then((n) => { if (mine === countRequest.current) setCount(n); })
        .catch(() => { if (mine === countRequest.current) setCount(null); });
    }, 250);
    return () => clearTimeout(timer);
  }, [visible, draft, countFor]);

  const range = priceSliderRange(options?.minPricePaise, options?.maxPricePaise);
  const slider = range ? filterToSlider(draft, range) : null;
  const colourWidth = Math.floor((windowWidth - SHEET_PADDING * 2) / COLOUR_COLUMNS);
  const nothingMatches = count === 0;

  // tick or untick one value: any number of values of a group can be on at once
  const pick = (key: 'fabric' | 'weaveMethod' | 'color', value: string) =>
    setDraft((d) => ({ ...d, [key]: d[key].includes(value) ? d[key].filter((v) => v !== value) : [...d[key], value] }));

  const checkList = (key: 'fabric' | 'weaveMethod', label: string, values: string[]) => values.length > 0 && (
    <View style={styles.section}>
      <Text style={styles.sectionTitle} accessibilityRole="header">{label}</Text>
      <View style={styles.checkWrap}>
        {values.map((v) => {
          const on = draft[key].includes(v);
          return (
            <TouchableOpacity
              key={v}
              style={styles.checkItem}
              onPress={() => pick(key, v)}
              activeOpacity={0.7}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              accessibilityLabel={`${label} ${v}`}
            >
              <View style={[styles.checkBox, on && styles.checkBoxOn]}>
                {on && <Check size={16} color={colors.white} strokeWidth={3} />}
              </View>
              <Text style={styles.checkLabel}>{v}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={onClose} accessibilityLabel="Close filters" />
        <View style={[styles.sheet, { maxHeight: Math.round(windowHeight * 0.9), paddingBottom: Math.max(bottomInset, 12) + 8 }]}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title} accessibilityRole="header">Filters</Text>
            <View style={styles.headerRight}>
              <TouchableOpacity onPress={() => setDraft(NO_FILTERS)} accessibilityRole="button" hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Text style={styles.clearLink}>Clear all</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={onClose} accessibilityLabel="Close filters" hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <X size={26} color={colors.primary} strokeWidth={1.75} />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView scrollEnabled={!dragging} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: spacing.sm }}>
            {checkList('fabric', 'Fabric', options?.fabrics ?? [])}
            {checkList('weaveMethod', 'Weave', options?.weaveMethods ?? [])}

            {(options?.colors.length ?? 0) > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle} accessibilityRole="header">Colour</Text>
                <View style={styles.colourGrid}>
                  {options!.colors.map((name) => {
                    const hex = swatchColor(name);
                    const on = draft.color.includes(name);
                    return (
                      <TouchableOpacity
                        key={name}
                        style={[styles.colourItem, { width: colourWidth }]}
                        onPress={() => pick('color', name)}
                        activeOpacity={0.7}
                        accessibilityRole="button"
                        accessibilityState={{ selected: on }}
                        accessibilityLabel={`Colour ${name}`}
                      >
                        <View style={[styles.swatchRing, on && { borderColor: colors.primary }]}>
                          <View style={[styles.swatch, { backgroundColor: hex ?? colors.surface }]}>
                            {on && hex && <Check size={18} color={swatchIsLight(hex) ? '#222222' : '#FFFFFF'} strokeWidth={3} />}
                            {!hex && <MoreHorizontal size={18} color={on ? colors.primary : colors.textSecondary} strokeWidth={2.5} />}
                          </View>
                        </View>
                        <Text style={[styles.colourLabel, on && styles.colourLabelOn]} numberOfLines={2}>{name}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {range && slider && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle} accessibilityRole="header">Price Range</Text>
                <PriceRangeSlider
                  range={range}
                  low={slider.low}
                  high={slider.high}
                  onChange={(low, high) => setDraft((d) => ({ ...d, ...sliderToFilter(low, high, range) }))}
                  onDragging={setDragging}
                />
                <View style={styles.priceLabels}>
                  <Text style={styles.priceLabel}>{priceLabel(slider.low, range, false)}</Text>
                  <Text style={styles.priceLabel}>{priceLabel(slider.high, range, true)}</Text>
                </View>
              </View>
            )}
            <View style={styles.section}>
              <Text style={styles.sectionTitle} accessibilityRole="header">Availability</Text>
              <TouchableOpacity
                style={styles.checkItem}
                onPress={() => setDraft((d) => ({ ...d, inStock: !d.inStock }))}
                activeOpacity={0.7}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: draft.inStock }}
                accessibilityLabel="In stock only"
              >
                <View style={[styles.checkBox, draft.inStock && styles.checkBoxOn]}>
                  {draft.inStock && <Check size={16} color={colors.white} strokeWidth={3} />}
                </View>
                <Text style={styles.checkLabel}>In stock only</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>

          <View style={styles.actions}>
            <TouchableOpacity style={styles.clearBtn} onPress={() => setDraft(NO_FILTERS)} accessibilityRole="button">
              <Text style={styles.clearBtnText}>Clear all</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.applyBtn, nothingMatches && { opacity: 0.5 }]}
              onPress={() => { onApply(draft); onClose(); }}
              disabled={nothingMatches}
              accessibilityRole="button"
            >
              <Text style={styles.applyBtnText}>
                {count === null ? 'Show Sarees' : nothingMatches ? 'No sarees match' : `Show ${count} ${count === 1 ? 'Saree' : 'Sarees'}`}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (colors: ColorPalette) => StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: SHEET_PADDING,
    paddingTop: 10,
  },
  handle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: colors.borderMedium, marginBottom: 14 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 12 },
  title: { fontFamily: 'NotoSerif-Medium', fontSize: 28, lineHeight: 36, color: colors.textPrimary, letterSpacing: -0.3 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  clearLink: { fontFamily: 'DMSans-SemiBold', fontSize: 15, color: colors.primary },

  section: { paddingVertical: 16, borderTopWidth: 1, borderTopColor: colors.border },
  sectionTitle: { fontFamily: 'NotoSerif-Medium', fontSize: 20, lineHeight: 26, color: colors.textPrimary, marginBottom: 14 },

  checkWrap: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 24, rowGap: 14 },
  checkItem: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 28 },
  checkBox: {
    width: 26, height: 26, borderRadius: 7, borderWidth: 1.5, borderColor: colors.textTertiary,
    alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface,
  },
  checkBoxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  checkLabel: { fontFamily: 'DMSans-Regular', fontSize: 16, color: colors.textPrimary },

  colourGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 14, marginHorizontal: -2 },
  colourItem: { alignItems: 'center', gap: 6 },
  swatchRing: { width: 52, height: 52, borderRadius: 26, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  swatch: {
    width: 42, height: 42, borderRadius: 21, borderWidth: 1, borderColor: colors.borderMedium,
    alignItems: 'center', justifyContent: 'center',
  },
  colourLabel: { fontFamily: 'DMSans-Regular', fontSize: 13, lineHeight: 16, color: colors.textPrimary, textAlign: 'center' },
  colourLabelOn: { fontFamily: 'DMSans-SemiBold', color: colors.primary },

  priceLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  priceLabel: { fontFamily: 'DMSans-Regular', fontSize: 16, color: colors.textPrimary },

  actions: { flexDirection: 'row', gap: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border },
  clearBtn: {
    flex: 1, height: 54, borderRadius: 27, borderWidth: 1.5, borderColor: colors.primary,
    alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface,
  },
  clearBtnText: { fontFamily: 'DMSans-SemiBold', fontSize: 16, color: colors.primary },
  applyBtn: { flex: 1.4, height: 54, borderRadius: 27, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  applyBtnText: { fontFamily: 'DMSans-SemiBold', fontSize: 16, color: colors.white },
});
