import React, { useEffect, useState } from 'react';
import { Image, type ImageSourcePropType, type ImageStyle, type StyleProp } from 'react-native';

/**
 * A picture from the media bucket with a built-in placeholder behind it: the bucket's picture when there is an address
 * for it, and the placeholder that ships inside the app when there is none or the picture cannot be loaded, so the
 * space is never empty (see services/siteMedia.ts).
 */
export default function BucketPhoto({ remoteUrl, fallback, style, alt }: {
  remoteUrl: string | null;
  fallback: ImageSourcePropType;
  style?: StyleProp<ImageStyle>;
  alt: string;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [remoteUrl]); // a new address gets a fresh try
  const source = remoteUrl && !failed ? { uri: remoteUrl } : fallback;
  return (
    <Image
      source={source}
      style={style}
      resizeMode="cover"
      accessibilityLabel={alt}
      accessible
      onError={() => { if (remoteUrl) setFailed(true); }}
    />
  );
}
