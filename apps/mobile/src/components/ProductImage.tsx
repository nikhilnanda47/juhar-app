import React, { useEffect, useState } from 'react';
import { Image, StyleSheet } from 'react-native';
import { placeholderPhotoUrl } from '../services/siteMedia';

const STAND_IN = placeholderPhotoUrl(process.env.EXPO_PUBLIC_MEDIA_URL);

/**
 * A saree photo that fills its box. The box needs a shape (an aspect ratio or a size), `overflow: 'hidden'` and its
 * placeholder colour, which shows until the photo arrives. When there is no photo (yet) or it cannot be loaded, the
 * stand-in picture (the first Home banner, see siteMedia.ts) is shown; if that cannot be loaded either, the placeholder
 * colour stays, so a missing photo never leaves a broken-image icon.
 */
export default function ProductImage({ uri, alt }: { uri?: string | null; alt: string }) {
  const [failed, setFailed] = useState(false);
  const [standInFailed, setStandInFailed] = useState(false);
  useEffect(() => setFailed(false), [uri]); // a new address gets a fresh try

  const showStandIn = !uri || failed;
  const source = showStandIn ? (standInFailed ? null : STAND_IN) : uri;
  if (!source) return null;
  return (
    <Image
      source={{ uri: source }}
      style={StyleSheet.absoluteFill}
      resizeMode="cover"
      accessibilityLabel={alt}
      accessible
      onError={() => (showStandIn ? setStandInFailed(true) : setFailed(true))}
    />
  );
}
