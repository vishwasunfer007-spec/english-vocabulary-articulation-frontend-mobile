import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, radius } from '../styles/theme';

const ProgressBar = ({ progress = 0, color = colors.primary, height = 14, style }) => {
  const clamped = Math.max(0, Math.min(1, progress));
  return (
    <View style={[styles.track, { height }, style]}>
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
    width: '100%',
    backgroundColor: colors.border,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.pill,
    paddingTop: 3,
    paddingHorizontal: 6,
  },
  shine: {
    height: 3,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.35)',
    width: '90%',
    alignSelf: 'center',
  },
});

export default ProgressBar;
