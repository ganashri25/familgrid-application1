import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator } from 'react-native-web';
import { getHealth } from '../services/api';
import { HealthResponse } from '../types/api';
import { colors, radii, spacing } from '../theme/palette';

interface HomeScreenProps {
  apiBaseUrl: string;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({ apiBaseUrl }) => {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkConnection = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getHealth(apiBaseUrl);
      setHealth(data);
    } catch (err) {
      setHealth(null);
      setError(err instanceof Error ? err.message : 'Unable to reach backend');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void checkConnection();
  }, [apiBaseUrl]);

  return (
    <View style={styles.container}>
      <View style={styles.heroBanner}>
        <Text style={styles.heroEyebrow}>FAMILYGRID HUB</Text>
        <Text style={styles.title}>Welcome to FamilyGrid Web</Text>
        <Text style={styles.subtitle}>
          Manage your family members, upcoming events, and backend connection in one clear place.
        </Text>
      </View>

      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Backend & Database Status</Text>
          <View
            style={[
              styles.badge,
              health
                ? health.database === 'connected'
                  ? styles.badgeSuccess
                  : styles.badgeWarn
                : error
                  ? styles.badgeError
                  : styles.badgeNeutral,
            ]}
          >
            <Text style={styles.badgeText}>
              {health
                ? health.database === 'connected'
                  ? 'ALL CONNECTED'
                  : 'FALLBACK MODE'
                : error
                  ? 'OFFLINE'
                  : 'CHECKING'}
            </Text>
          </View>
        </View>

        <View style={styles.metaBox}>
          <Text style={styles.metaLabel}>API URL</Text>
          <Text style={styles.metaValue}>{apiBaseUrl}</Text>
        </View>

        {loading && <ActivityIndicator size="small" color={colors.teal} />}

        {!loading && health && (
          <View style={styles.statusBlock}>
            <Text style={styles.okText}>● Backend: {health.status.toUpperCase()}</Text>
            <Text
              style={
                health.database === 'connected' ? styles.okText : styles.warnText
              }
            >
              ● Database: {health.database.toUpperCase()}
            </Text>
            <Text style={styles.message}>{health.message}</Text>
          </View>
        )}

        {!loading && error && (
          <View style={styles.statusBlock}>
            <Text style={styles.errorText}>● Backend unreachable</Text>
            <Text style={styles.message}>
              Start the Kotlin backend on port 8080, then click Refresh Status. ({error})
            </Text>
          </View>
        )}

        <Pressable style={styles.button} onPress={checkConnection}>
          <Text style={styles.buttonText}>↻  Refresh Status</Text>
        </Pressable>
      </View>

      <View style={styles.paletteStrip}>
        <Text style={styles.paletteTitle}>Active Design System</Text>
        <View style={styles.swatchRow}>
          {[
            { name: 'Navy', hex: colors.navy, text: colors.cream },
            { name: 'Teal', hex: colors.teal, text: colors.white },
            { name: 'Mint', hex: colors.mint, text: colors.navy },
            { name: 'Cream', hex: colors.cream, text: colors.navy },
            { name: 'Coral', hex: colors.coral, text: colors.navy },
          ].map((item) => (
            <View
              key={item.name}
              style={[
                styles.swatch,
                {
                  backgroundColor: item.hex,
                  borderColor: item.hex === colors.cream ? colors.navy : item.hex,
                },
              ]}
            >
              <Text style={[styles.swatchLabel, { color: item.text }]}>{item.name}</Text>
              <Text style={[styles.swatchHex, { color: item.text }]}>{item.hex}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: spacing.lg },
  heroBanner: {
    backgroundColor: colors.navy,
    borderRadius: radii.lg,
    padding: spacing.xl,
    gap: spacing.sm,
    borderLeftWidth: 6,
    borderLeftColor: colors.coral,
  },
  heroEyebrow: {
    color: colors.mint,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  title: { fontSize: 26, fontWeight: '800', color: colors.cream },
  subtitle: { fontSize: 15, color: colors.cream, lineHeight: 22, opacity: 0.92 },
  card: {
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    padding: spacing.xl,
    gap: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderTopWidth: 4,
    borderTopColor: colors.teal,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  cardTitle: { fontSize: 18, fontWeight: '800', color: colors.navy },
  badge: {
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  badgeSuccess: { backgroundColor: colors.mint },
  badgeWarn: { backgroundColor: colors.coral },
  badgeError: { backgroundColor: colors.coral },
  badgeNeutral: { backgroundColor: colors.softNavyBg },
  badgeText: { color: colors.navy, fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  metaBox: {
    backgroundColor: colors.cream,
    borderRadius: radii.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  metaLabel: { fontSize: 11, fontWeight: '800', color: colors.teal, letterSpacing: 0.8 },
  metaValue: { fontSize: 14, fontWeight: '600', color: colors.navy, marginTop: 2 },
  statusBlock: { gap: 6, marginVertical: 2 },
  okText: { fontSize: 15, fontWeight: '800', color: colors.teal },
  warnText: { fontSize: 15, fontWeight: '800', color: '#B45309' },
  errorText: { fontSize: 15, fontWeight: '800', color: '#B91C1C' },
  message: { fontSize: 14, color: colors.textSecondary, lineHeight: 20 },
  button: {
    alignSelf: 'flex-start',
    backgroundColor: colors.teal,
    paddingHorizontal: spacing.xl,
    paddingVertical: 11,
    borderRadius: radii.sm,
    marginTop: 4,
  },
  buttonText: { color: colors.white, fontWeight: '700', fontSize: 14 },
  paletteStrip: {
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    padding: spacing.lg,
    gap: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  paletteTitle: { fontSize: 14, fontWeight: '800', color: colors.navy },
  swatchRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  swatch: {
    minWidth: 96,
    flex: 1,
    borderRadius: radii.sm,
    padding: spacing.md,
    borderWidth: 1.5,
  },
  swatchLabel: { fontSize: 13, fontWeight: '800' },
  swatchHex: { fontSize: 11, fontWeight: '600', marginTop: 2 },
});
