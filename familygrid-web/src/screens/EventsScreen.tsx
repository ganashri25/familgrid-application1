import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native-web';
import { getEvents } from '../services/api';
import { FamilyEvent } from '../types/api';
import { colors, radii, spacing } from '../theme/palette';

interface EventsScreenProps {
  apiBaseUrl: string;
}

export const EventsScreen: React.FC<EventsScreenProps> = ({ apiBaseUrl }) => {
  const [events, setEvents] = useState<FamilyEvent[]>([]);
  const [source, setSource] = useState<string>('unknown');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadEvents = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getEvents(apiBaseUrl);
        setEvents(data.events);
        setSource(data.source);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load events');
      } finally {
        setLoading(false);
      }
    };
    void loadEvents();
  }, [apiBaseUrl]);

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Family Events</Text>
          <Text style={styles.subtitle}>Shared plans, dinners, and reminders.</Text>
        </View>
        <View style={styles.sourcePill}>
          <Text style={styles.sourcePillText}>Source: {source.toUpperCase()}</Text>
        </View>
      </View>

      {loading && <ActivityIndicator size="small" color={colors.teal} />}
      {error && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {events.map((event) => (
        <View key={event.id} style={styles.card}>
          <View style={styles.cardTop}>
            <Text style={styles.eventTitle}>{event.title}</Text>
            {event.location && (
              <View style={styles.locationBadge}>
                <Text style={styles.locationBadgeText}>📍 {event.location}</Text>
              </View>
            )}
          </View>
          <Text style={styles.eventMeta}>
            ◷ {new Date(event.eventDate).toLocaleString()}
          </Text>
          {event.notes && <Text style={styles.notes}>{event.notes}</Text>}
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: spacing.md },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  title: { fontSize: 26, fontWeight: '600', color: colors.navy },
  subtitle: { fontSize: 14, color: colors.textSecondary, marginTop: 2 },
  sourcePill: {
    backgroundColor: colors.mint,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  sourcePillText: { fontSize: 12, fontWeight: '600', color: colors.navy },
  errorBanner: {
    backgroundColor: colors.softCoralBg,
    borderWidth: 1.5,
    borderColor: colors.coral,
    borderRadius: radii.sm,
    padding: spacing.md,
  },
  errorText: { color: colors.navy, fontSize: 14, fontWeight: '600' },
  card: {
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    padding: spacing.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderLeftWidth: 5,
    borderLeftColor: colors.coral,
    gap: spacing.sm,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  eventTitle: { fontSize: 18, fontWeight: '600', color: colors.navy },
  locationBadge: {
    backgroundColor: colors.softMintBg,
    borderWidth: 1,
    borderColor: colors.teal,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  locationBadgeText: { fontSize: 12, fontWeight: '500', color: colors.navy },
  eventMeta: { fontSize: 13, fontWeight: '600', color: colors.teal },
  notes: { fontSize: 14, color: colors.textSecondary, lineHeight: 20 },
});
