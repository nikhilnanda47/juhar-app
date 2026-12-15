import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Svg, { Path, Circle, Line } from 'react-native-svg';
import { ArrowRight } from 'lucide-react-native';
import { useTheme, type ColorPalette, spacing } from '../theme';
import IkatMotif from './IkatMotif';

interface Props {
  title?: string;
  body?: string;
  /** shows every saree again (clears the search, the filters and the category) */
  onBrowseAll: () => void;
  collections: { id: string; name: string }[];
  onPickCollection: (id: string) => void;
}

// What the Shop shows when nothing matches: a picture, a way back to everything, and the collections to explore instead.
export default function NoResultsView({
  title = 'No matching sarees found',
  body = 'Try a different search or explore our collections.',
  onBrowseAll,
  collections,
  onPickCollection,
}: Props) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  // two tiles per row, sized from the grid's real width once it is on screen (percentage widths do not draw reliably on the phone)
  const [gridWidth, setGridWidth] = useState(0);
  const tileWidth = gridWidth > 0 ? Math.floor((gridWidth - spacing.gutter - 2) / 2) : 0;

  return (
    <View style={styles.wrap}>
      <View style={styles.art} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Svg width={220} height={190} viewBox="0 0 220 190">
          {/* a soft, uneven patch behind the magnifier */}
          <Path
            d="M62 62 C80 34 134 30 158 58 C182 86 174 134 146 150 C118 166 70 162 54 130 C46 112 50 80 62 62 Z"
            fill={colors.primary}
            opacity={0.1}
          />
          <Circle cx={104} cy={92} r={34} stroke={colors.primary} strokeWidth={7} fill="none" />
          <Line x1={129} y1={118} x2={150} y2={141} stroke={colors.primary} strokeWidth={9} strokeLinecap="round" />
          {/* little sparks above the lens */}
          <Line x1={150} y1={44} x2={155} y2={58} stroke={colors.primary} strokeWidth={4} strokeLinecap="round" />
          <Line x1={162} y1={60} x2={175} y2={52} stroke={colors.primary} strokeWidth={4} strokeLinecap="round" />
          <Line x1={166} y1={78} x2={180} y2={78} stroke={colors.primary} strokeWidth={4} strokeLinecap="round" />
        </Svg>
        <View style={[styles.faint, { left: 30, top: 6 }]}><IkatMotif variant={1} size={40} primary={colors.accent} accent={colors.primary} /></View>
        <View style={[styles.faint, { left: 8, top: 62 }]}><IkatMotif variant={1} size={30} primary={colors.accent} accent={colors.primary} /></View>
        <View style={[styles.faint, { right: 10, top: 112 }]}><IkatMotif variant={1} size={34} primary={colors.accent} accent={colors.primary} /></View>
      </View>

      <Text style={styles.title} accessibilityRole="header">{title}</Text>
      <Text style={styles.body}>{body}</Text>

      <TouchableOpacity style={styles.browseBtn} onPress={onBrowseAll} activeOpacity={0.85} accessibilityRole="button">
        <Text style={styles.browseText}>Browse All Sarees</Text>
        <ArrowRight size={20} color={colors.white} strokeWidth={2} />
      </TouchableOpacity>

      {collections.length > 0 && (
        <>
          <View style={styles.dividerRow}>
            <View style={styles.line} />
            <Text style={styles.dividerTitle} accessibilityRole="header">Explore Collections</Text>
            <View style={styles.line} />
          </View>
          <View style={styles.grid} onLayout={(e) => setGridWidth(e.nativeEvent.layout.width)}>
            {tileWidth > 0 && collections.slice(0, 4).map((c, i) => (
              <TouchableOpacity
                key={c.id}
                style={[styles.tile, { width: tileWidth }]}
                onPress={() => onPickCollection(c.id)}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel={`${c.name} collection`}
              >
                <IkatMotif variant={i} size={34} primary={colors.primary} accent={colors.accent} />
                <Text style={styles.tileName} numberOfLines={1}>{c.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </>
      )}
    </View>
  );
}

const createStyles = (colors: ColorPalette) => StyleSheet.create({
  wrap: { alignItems: 'center', paddingTop: spacing.md },
  art: { width: 220, height: 176 },
  faint: { position: 'absolute', opacity: 0.35 },
  title: { fontFamily: 'NotoSerif-Medium', fontSize: 26, lineHeight: 34, color: colors.textPrimary, textAlign: 'center', letterSpacing: -0.3 },
  body: { fontFamily: 'DMSans-Regular', fontSize: 16, lineHeight: 24, color: colors.textSecondary, textAlign: 'center', marginTop: 8, maxWidth: 290 },
  browseBtn: {
    alignSelf: 'stretch', height: 56, borderRadius: 28, backgroundColor: colors.primary, marginTop: spacing.lg,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
  },
  browseText: { fontFamily: 'DMSans-SemiBold', fontSize: 17, color: colors.white },
  dividerRow: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 36, marginBottom: spacing.md },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerTitle: { fontFamily: 'NotoSerif-Medium', fontSize: 20, color: colors.textPrimary },
  grid: { alignSelf: 'stretch', flexDirection: 'row', flexWrap: 'wrap', gap: spacing.gutter },
  tile: {
    minHeight: 88, borderRadius: 16, borderWidth: 1, borderColor: colors.border,
    backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, paddingHorizontal: 8,
  },
  tileName: { fontFamily: 'NotoSerif-Medium', fontSize: 19, color: colors.textPrimary },
});
