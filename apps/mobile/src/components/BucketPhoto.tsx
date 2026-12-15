import React, { useEffect, useState } from 'react';
import { Image, View, type ImageStyle, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../theme';

/**
 * A picture from the media bucket (see services/siteMedia.ts). While there is no address for it, or when it cannot be
 * loaded, a soft placeholder box takes its place, so the space is never empty and never a broken-image icon.
 */
export default function BucketPhoto({ remoteUrl, style, alt }: {
  remoteUrl: string | null;
  style?: StyleProp<ImageStyle>;
  alt: string;
}) {
  const { colors } = useTheme();
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [remoteUrl]); // a new address gets a fresh try

  if (!remoteUrl || failed) {
    return <View style={[style as StyleProp<ViewStyle>, { backgroundColor: colors.placeholder }]} />;
  }
  return (
    <Image
      source={{ uri: remoteUrl }}
      style={style}
      resizeMode="cover"
      accessibilityLabel={alt}
      accessible
      onError={() => setFailed(true)}
    />
  );
}
