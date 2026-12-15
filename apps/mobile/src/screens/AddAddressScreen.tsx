import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Modal, FlatList, Pressable,
  useWindowDimensions, Platform, type KeyboardTypeOptions,
} from 'react-native';
import {
  Check, User, Phone, MapPin, House, Building2, Landmark, Map as MapIcon, Briefcase, ChevronDown, X,
} from 'lucide-react-native';
import { useTheme, type ColorPalette, spacing } from '../theme';
import { useTabBarOffset } from '../navigation/useTabBarOffset';
import { createAddress, updateAddress, checkDelivery, referenceOf, messageOf, type Address } from '../services/api';
import { INDIAN_STATES } from '../services/indianStates';
import ErrorReference from '../components/ErrorReference';
import IkatMotif from '../components/IkatMotif';
import type { ScreenNavigation } from '../navigation/types';

interface Props {
  navigation: ScreenNavigation;
  /** with `address` the screen edits that address; without it, it adds a new one */
  route?: { params?: { address?: Address } };
}

export default function AddAddressScreen({ navigation, route }: Props) {
  const address = route?.params?.address;
  const editing = !!address;
  const { colors, isDark } = useTheme();
  const tabOffset = useTabBarOffset();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const { width } = useWindowDimensions();
  const narrow = width < 360;
  const [statePickerOpen, setStatePickerOpen] = useState(false);
  // does the courier deliver to this PIN code? Asked as soon as six digits are in (and again if they change)
  const [pinStatus, setPinStatus] = useState<'unknown' | 'checking' | 'ok' | 'not_served'>('unknown');
  const pinAsked = useRef('');
  const [recipientName, setRecipientName] = useState(address?.recipientName ?? '');
  const [recipientPhone, setRecipientPhone] = useState((address?.recipientPhone ?? '').replace(/^\+91/, ''));
  const [line1, setLine1] = useState(address?.line1 ?? '');
  const [line2, setLine2] = useState(address?.line2 ?? '');
  const [landmark, setLandmark] = useState(address?.landmark ?? '');
  const [city, setCity] = useState(address?.city ?? '');
  const [district, setDistrict] = useState(address?.district ?? '');
  const [state, setState] = useState(address?.state ?? 'Odisha');
  const [pinCode, setPinCode] = useState(address?.pinCode ?? '');
  const [label, setLabel] = useState(address?.label ?? 'Home');
  const [isDefault, setIsDefault] = useState(address?.isDefault ?? false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [errorRef, setErrorRef] = useState(''); // the API's reference for the failed request

  useEffect(() => {
    if (!/^[1-9][0-9]{5}$/.test(pinCode)) { setPinStatus('unknown'); pinAsked.current = ''; return; }
    pinAsked.current = pinCode;
    setPinStatus('checking');
    checkDelivery(pinCode)
      .then((r) => { if (pinAsked.current === pinCode) setPinStatus(r.serviceable ? 'ok' : 'not_served'); })
      .catch(() => { if (pinAsked.current === pinCode) setPinStatus('unknown'); }); // could not ask: say nothing rather than guess
  }, [pinCode]);

  const problems: string[] = [];
  if (recipientName.length < 2) problems.push('full name');
  if (recipientPhone.length !== 10) problems.push('10-digit phone number');
  else if (!/^[6-9]/.test(recipientPhone)) problems.push('phone number starting with 6, 7, 8 or 9');
  if (line1.length < 5) problems.push('address line 1 (at least 5 characters)');
  if (city.length < 2) problems.push('city');
  if (district.length < 2) problems.push('district');
  if (!/^[1-9][0-9]{5}$/.test(pinCode)) problems.push('6-digit PIN code (cannot start with 0)');
  const isValid = problems.length === 0;
  const started = !!(recipientName || recipientPhone || line1 || city || district || pinCode);

  const handleSave = async () => {
    if (!isValid) return;
    setSaving(true);
    setError(''); setErrorRef('');
    try {
      if (address) {
        // an edit sends the optional fields as they are, so a customer can clear one
        await updateAddress(address.id, {
          recipientName, recipientPhone: '+91' + recipientPhone, line1, line2, landmark,
          city, district, state, pinCode, label, isDefault,
        });
      } else {
        await createAddress({
          recipientName, recipientPhone: '+91' + recipientPhone, line1,
          line2: line2 || undefined, landmark: landmark || undefined,
          city, district, state, pinCode, label, isDefault,
        });
      }
      navigation.goBack();
    } catch (err) {
      setError(messageOf(err, 'Failed to save address'));
      setErrorRef(referenceOf(err));
    } finally {
      setSaving(false);
    }
  };

  const states = INDIAN_STATES.includes(state) || !state ? INDIAN_STATES : [state, ...INDIAN_STATES]; // an older address may hold a state spelled another way

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: 32 + tabOffset }]} keyboardShouldPersistTaps="handled">
        <Text style={styles.pageTitle} accessibilityRole="header">{editing ? 'Edit Address' : 'Add New Address'}</Text>
        <Text style={styles.pageSub}>{editing ? 'Update your delivery details.' : 'Enter your delivery details.'}</Text>

        <Text style={styles.sectionTitle}>Contact Details</Text>
        <Field label="Full Name" required icon={User} value={recipientName} onChangeText={setRecipientName} placeholder="e.g. Priya Mohanty" autoComplete="name" colors={colors} isDark={isDark} />
        <View style={styles.fieldWrap}>
          <Text style={styles.fieldLabel}>Mobile Number <Text style={styles.required}>*</Text></Text>
          <View style={styles.inputBox}>
            <Phone size={20} color={colors.textSecondary} strokeWidth={1.5} />
            <Text style={styles.phonePrefix}>+91</Text>
            <TextInput
              style={styles.input}
              value={recipientPhone}
              onChangeText={(t) => setRecipientPhone(t.replace(/[^0-9]/g, ''))}
              placeholder="98765 43210"
              placeholderTextColor={colors.textTertiary}
              keyboardType="number-pad"
              maxLength={10}
              accessibilityLabel="Mobile number"
            />
          </View>
        </View>

        <View style={styles.divider} />
        <Text style={styles.sectionTitle}>Address Details</Text>

        <View style={styles.fieldWrap}>
          <Text style={styles.fieldLabel}>PIN Code <Text style={styles.required}>*</Text></Text>
          <View style={[styles.pinRow, narrow && { flexDirection: 'column', alignItems: 'stretch' }]}>
            <View style={[styles.inputBox, !narrow && { width: 150 }]}>
              <MapPin size={20} color={colors.textSecondary} strokeWidth={1.5} />
              <TextInput
                style={styles.input}
                value={pinCode}
                onChangeText={(t: string) => setPinCode(t.replace(/[^0-9]/g, ''))}
                placeholder="768001"
                placeholderTextColor={colors.textTertiary}
                keyboardType="number-pad"
                maxLength={6}
                accessibilityLabel="PIN code"
              />
            </View>
            {(pinStatus === 'ok' || pinStatus === 'not_served') && (
              <View style={[styles.pinPill, pinStatus === 'ok' ? styles.pinPillOk : styles.pinPillNo]} accessibilityLiveRegion="polite">
                {pinStatus === 'ok'
                  ? <View style={styles.pinTick}><Check size={12} color={colors.white} strokeWidth={3.5} /></View>
                  : <X size={16} color={colors.error} strokeWidth={2.5} />}
                <Text style={[styles.pinPillText, { color: pinStatus === 'ok' ? colors.statusDeliveredText : colors.error }]} numberOfLines={1}>
                  {pinStatus === 'ok' ? 'Delivery available' : 'Not delivered here yet'}
                </Text>
              </View>
            )}
          </View>
        </View>

        <Field label="Address Line 1" required icon={House} value={line1} onChangeText={setLine1} placeholder="House / Flat No., Building, Street" colors={colors} isDark={isDark} />
        <Field label="Address Line 2" optional icon={Building2} value={line2} onChangeText={setLine2} placeholder="Apartment, Suite, Area" colors={colors} isDark={isDark} />
        <Field label="Landmark" optional icon={MapPin} value={landmark} onChangeText={setLandmark} placeholder="Near Shanti Temple" colors={colors} isDark={isDark} />

        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Field label={narrow ? 'City / Town' : 'City / Town / Village'} required icon={Building2} value={city} onChangeText={setCity} placeholder="Sambalpur" colors={colors} isDark={isDark} />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="District" required icon={MapIcon} value={district} onChangeText={setDistrict} placeholder="Sambalpur" colors={colors} isDark={isDark} />
          </View>
        </View>

        <View style={styles.fieldWrap}>
          <Text style={styles.fieldLabel}>State <Text style={styles.required}>*</Text></Text>
          <TouchableOpacity
            style={styles.inputBox}
            onPress={() => setStatePickerOpen(true)}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={`State: ${state || 'not chosen'}. Tap to change`}
          >
            <Landmark size={20} color={colors.textSecondary} strokeWidth={1.5} />
            <Text style={[styles.input, styles.stateText, !state && { color: colors.textTertiary }]} numberOfLines={1}>{state || 'Choose your state'}</Text>
            <ChevronDown size={20} color={colors.textPrimary} strokeWidth={1.75} />
          </TouchableOpacity>
        </View>

        <View style={styles.divider} />
        <Text style={styles.sectionTitle}>Save Address As</Text>
        <View style={styles.chipRow}>
          {([['Home', House], ['Office', Briefcase], ['Other', MapPin]] as const).map(([l, Icon]) => {
            const on = label === l;
            return (
              <TouchableOpacity
                key={l}
                style={[styles.chip, on && styles.chipActive]}
                onPress={() => setLabel(l)}
                activeOpacity={0.8}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={l}
              >
                {!narrow && <Icon size={18} color={on ? (isDark ? '#D9909F' : colors.primary) : colors.textSecondary} strokeWidth={1.5} />}
                <Text style={[styles.chipText, on && styles.chipTextActive]} numberOfLines={1}>{l}</Text>
                <View style={[styles.radio, on && styles.radioActive]}>{on && <View style={styles.radioDot} />}</View>
              </TouchableOpacity>
            );
          })}
        </View>

        {address?.isDefault ? (
          // the default address stays the default: to change it, make another address the default
          <View style={styles.checkboxRow}>
            <View style={[styles.checkbox, styles.checkboxActive]}>
              <Check size={16} color={colors.white} strokeWidth={3} />
            </View>
            <Text style={styles.checkboxLabel}>This is your default address. To change it, make another address the default.</Text>
          </View>
        ) : (
          <TouchableOpacity style={styles.checkboxRow} onPress={() => setIsDefault(!isDefault)} accessibilityRole="checkbox" accessibilityState={{ checked: isDefault }}>
            <View style={[styles.checkbox, isDefault && styles.checkboxActive]}>
              {isDefault && <Check size={16} color={colors.white} strokeWidth={3} />}
            </View>
            <Text style={styles.checkboxLabel}>Set as default address</Text>
          </TouchableOpacity>
        )}

        {started && !isValid && (
          <Text style={styles.hintText}>Still needed to save: {problems.join(', ')}.</Text>
        )}
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
        <ErrorReference id={errorRef} />
        <TouchableOpacity
          style={[styles.saveBtn, (!isValid || saving) && styles.saveBtnDisabled]}
          onPress={handleSave}
          disabled={!isValid || saving}
          activeOpacity={0.85}
          accessibilityRole="button"
        >
          <Text style={styles.saveBtnText}>{saving ? 'Saving...' : editing ? 'Save Changes' : 'Save Address'}</Text>
        </TouchableOpacity>

        {/* the faint ikat border, running edge to edge under the button */}
        <View style={styles.border} pointerEvents="none">
          {Array.from({ length: Math.ceil(width / 44) + 1 }, (_, i) => (
            <IkatMotif key={i} variant={i % 4} size={44} primary={colors.primary} accent={colors.accent} />
          ))}
        </View>
      </ScrollView>

      {/* State picker */}
      <Modal visible={statePickerOpen} transparent animationType="fade" onRequestClose={() => setStatePickerOpen(false)}>
        <Pressable style={styles.sheetBackdrop} onPress={() => setStatePickerOpen(false)} accessibilityLabel="Close">
          <Pressable style={styles.sheet} onPress={() => {}}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Select State</Text>
              <TouchableOpacity onPress={() => setStatePickerOpen(false)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} accessibilityRole="button" accessibilityLabel="Close">
                <X size={22} color={colors.textPrimary} strokeWidth={1.75} />
              </TouchableOpacity>
            </View>
            <FlatList
              data={states}
              keyExtractor={(item) => item}
              initialNumToRender={40}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.sheetRow}
                  onPress={() => { setState(item); setStatePickerOpen(false); }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: item === state }}
                >
                  <Text style={[styles.sheetRowText, item === state && styles.sheetRowTextOn]}>{item}</Text>
                  {item === state && <Check size={20} color={isDark ? '#D9909F' : colors.primary} strokeWidth={2.5} />}
                </TouchableOpacity>
              )}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

interface FieldProps {
  label: string;
  icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  keyboardType?: KeyboardTypeOptions;
  autoComplete?: 'name';
  required?: boolean;
  optional?: boolean;
  colors: ColorPalette;
  isDark: boolean;
}

function Field({ label, icon: Icon, value, onChangeText, placeholder, keyboardType, autoComplete, required, optional, colors, isDark }: FieldProps) {
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>
        {label}
        {required && <Text style={styles.required}> *</Text>}
        {optional && <Text style={styles.optionalText}> (optional)</Text>}
      </Text>
      <View style={styles.inputBox}>
        <Icon size={20} color={colors.textSecondary} strokeWidth={1.5} />
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textTertiary}
          keyboardType={keyboardType}
          autoComplete={autoComplete}
          accessibilityLabel={label}
        />
      </View>
    </View>
  );
}

const createStyles = (colors: ColorPalette, isDark = false) => {
  const brand = isDark ? '#D9909F' : colors.primary; // burgundy that stays readable on the dark surfaces
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { paddingHorizontal: spacing.margin, paddingTop: spacing.sm },

  pageTitle: { fontFamily: 'NotoSerif-Medium', fontSize: 26, lineHeight: 34, color: colors.textPrimary },
  pageSub: { fontFamily: 'DMSans-Regular', fontSize: 14, lineHeight: 21, color: colors.textSecondary, marginTop: 2, marginBottom: spacing.md },
  sectionTitle: { fontFamily: 'NotoSerif-Medium', fontSize: 19, lineHeight: 26, color: colors.textPrimary, marginTop: spacing.sm, marginBottom: 12 },
  divider: { height: 1, backgroundColor: colors.border, marginTop: 4, marginBottom: spacing.sm },

  fieldWrap: { marginBottom: 14 },
  fieldLabel: { fontFamily: 'DMSans-SemiBold', fontSize: 14, color: colors.textPrimary, marginBottom: 6 },
  required: { fontFamily: 'DMSans-SemiBold', color: brand },
  optionalText: { fontFamily: 'DMSans-Regular', fontSize: 13, color: colors.textSecondary },
  inputBox: {
    height: 50, backgroundColor: colors.surface, borderRadius: 12, borderWidth: 1, borderColor: colors.borderMedium,
    paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10,
  },
  input: { flex: 1, minWidth: 0, fontFamily: 'DMSans-Regular', fontSize: 15, color: colors.textPrimary, height: 48, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}) },
  stateText: { lineHeight: 48, color: colors.textPrimary },
  phonePrefix: { fontFamily: 'DMSans-Medium', fontSize: 15, color: colors.textPrimary, marginLeft: -2 },

  pinRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pinPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 18, flexShrink: 1, alignSelf: 'flex-start' },
  pinPillOk: { backgroundColor: colors.statusDeliveredBg },
  pinPillNo: { backgroundColor: isDark ? 'rgba(220,100,100,0.14)' : 'rgba(196,74,74,0.10)' },
  pinTick: { width: 18, height: 18, borderRadius: 9, backgroundColor: colors.success, justifyContent: 'center', alignItems: 'center' },
  pinPillText: { fontFamily: 'DMSans-Medium', fontSize: 13, flexShrink: 1 },

  row: { flexDirection: 'row', gap: 12 },

  chipRow: { flexDirection: 'row', gap: 8, marginBottom: spacing.md },
  chip: {
    flex: 1, height: 52, borderRadius: 12, borderWidth: 1, borderColor: colors.borderMedium, backgroundColor: colors.surface,
    paddingHorizontal: 9, flexDirection: 'row', alignItems: 'center', gap: 5,
  },
  chipActive: { borderColor: colors.primary, backgroundColor: isDark ? 'rgba(217,144,159,0.10)' : 'rgba(139,58,74,0.07)' },
  chipText: { flex: 1, fontFamily: 'DMSans-Medium', fontSize: 13.5, color: colors.textPrimary },
  chipTextActive: { fontFamily: 'DMSans-SemiBold' },
  radio: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: colors.borderMedium, justifyContent: 'center', alignItems: 'center' },
  radioActive: { borderColor: colors.primary },
  radioDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },

  checkboxRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4, marginBottom: spacing.md },
  checkbox: {
    width: 26, height: 26, borderRadius: 7, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.borderMedium,
    justifyContent: 'center', alignItems: 'center',
  },
  checkboxActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  checkboxLabel: { flex: 1, fontFamily: 'DMSans-Regular', fontSize: 15, color: colors.textPrimary },

  saveBtn: {
    alignSelf: 'stretch', height: 52, borderRadius: 26, backgroundColor: colors.primary,
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8,
  },
  saveBtnDisabled: { opacity: 0.4 },
  saveBtnText: { fontFamily: 'DMSans-SemiBold', fontSize: 16, color: colors.white },
  hintText: { fontFamily: 'DMSans-Regular', fontSize: 12.5, lineHeight: 18, color: colors.textSecondary, marginBottom: 10 },
  errorText: { fontFamily: 'DMSans-Regular', fontSize: 13, color: colors.error, marginBottom: 8 },
  border: { marginTop: spacing.lg, marginHorizontal: -spacing.margin, flexDirection: 'row', opacity: 0.4, overflow: 'hidden', height: 44 },

  // State picker
  sheetBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: { maxHeight: '75%', backgroundColor: colors.background, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingTop: 16, paddingBottom: 12 },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.margin, paddingBottom: 10 },
  sheetTitle: { fontFamily: 'NotoSerif-Medium', fontSize: 19, color: colors.textPrimary },
  sheetRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 48, paddingHorizontal: spacing.margin,
    borderTopWidth: 1, borderTopColor: colors.border,
  },
  sheetRowText: { flex: 1, fontFamily: 'DMSans-Regular', fontSize: 15, color: colors.textPrimary },
  sheetRowTextOn: { fontFamily: 'DMSans-SemiBold', color: brand },
  });
};
