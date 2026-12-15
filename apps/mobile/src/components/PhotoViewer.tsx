import React, { useEffect, useRef, useState } from 'react';
import { Image, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { photoToShow } from '../services/siteMedia';

interface Props {
  visible: boolean;
  photos: { id: string; url: string; altText?: string | null }[];
  startIndex: number;
  title: string;
  onClose: () => void;
}

// A saree's photos full screen: swipe through them whole (nothing cropped), with a count and a close button.
// what a ScrollView's ref gives back (scrollTo and friends)
type ScrollViewHandle = React.ComponentProps<typeof ScrollView> extends { ref?: React.Ref<infer T> } ? T : never;

export default function PhotoViewer({ visible, photos, startIndex, title, onClose }: Props) {
  const { width, height } = useWindowDimensions();
  const top = useSafeAreaInsets().top;
  const scroll = useRef<ScrollViewHandle>(null);
  const [index, setIndex] = useState(startIndex);

  // Opens on the photo that was showing
  useEffect(() => {
    if (!visible) return;
    setIndex(startIndex);
    const t = setTimeout(() => scroll.current?.scrollTo({ x: startIndex * width, animated: false }), 0);
    return () => clearTimeout(t);
  }, [visible, startIndex, width]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.backdrop}>
        <ScrollView
          ref={scroll}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        >
          {photos.map((p, i) => (
            <View key={p.id} style={{ width, height, justifyContent: 'center' }}>
              <Image
                source={{ uri: photoToShow(p.url, process.env.EXPO_PUBLIC_MEDIA_URL) ?? p.url }}
                style={{ width, height: height * 0.8 }}
                resizeMode="contain"
                accessible
                accessibilityLabel={p.altText || `${title}, photo ${i + 1} of ${photos.length}`}
              />
            </View>
          ))}
        </ScrollView>
        <View style={[styles.header, { paddingTop: top + 12 }]} pointerEvents="box-none">
          <Text style={styles.count}>{photos.length > 0 ? `${Math.min(index, photos.length - 1) + 1} / ${photos.length}` : ''}</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn} accessibilityRole="button" accessibilityLabel="Close photos" hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <X size={24} color="#FFFFFF" strokeWidth={2} />
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#000' },
  header: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16 },
  count: { fontFamily: 'DMSans-Medium', fontSize: 15, color: '#FFFFFF' },
  closeBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
});
