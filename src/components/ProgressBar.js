import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, radius, shadows } from '../styles/theme';

const ProgressBar = ({ progress = 0, color = colors.primary, trackColor, height = 12, style }) => {
  const clamped = Math.max(0, Math.min(1, progress));
  return (
    <View
      style={[
        styles.track,
        { height },
        trackColor ? { backgroundColor: trackColor, borderTopColor: 'rgba(255,255,255,0.2)', borderLeftColor: 'rgba(255,255,255,0.2)' } : null,
        style,
      ]}
    >
      {clamped > 0 ? (
        <View style={[styles.fill, { width: `${clamped * 100}%`, backgroundColor: color }]}>
          <View style={styles.shine} />
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  track: {
    ...shadows.inset,
    width: '100%',
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.pill,
    paddingTop: 2,
    paddingHorizontal: 5,
  },
  shine: {
    height: 3,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.4)',
    width: '88%',
    alignSelf: 'center',
  },
});

export default ProgressBar;
