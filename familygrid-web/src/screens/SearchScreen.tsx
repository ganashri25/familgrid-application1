import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  ActivityIndicator,
} from 'react-native-web';
import { searchAll } from '../services/api';
import { SearchResponse, TabKey } from '../types/api';
import { colors, radii, spacing } from '../theme/palette';

type SearchFilter = 'all' | 'members' | 'brands' | 'sizes' | 'purchases';

interface SearchScreenProps {
  apiBaseUrl: string;
  token: string;
  onNavigate: (tab: TabKey) => void;
}

const FILTERS: { key: SearchFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'members', label: 'Members' },
  { key: 'brands', label: 'Brands' },
  { key: 'sizes', label: 'Sizes' },
  { key: 'purchases', label: 'Purchases' },
];

export const SearchScreen: React.FC<SearchScreenProps> = ({
  apiBaseUrl,
  token,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<SearchFilter>('all');
  const [results, setResults] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runSearch = async (nextQuery = query, nextFilter = filter) => {
    setLoading(true);
    setError(null);
    try {
      const data = await searchAll(apiBaseUrl, nextQuery.trim(), nextFilter, token);
      setResults(data);
    } catch (err) {
      setResults(null);
      setError(err instanceof Error ? err.message : 'Search failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setQuery('');
    setFilter('all');
    setResults(null);
    setError(null);
  };

  const totalResults = results
    ? results.members.length +
      results.brands.length +
      results.sizes.length +
      results.purchases.length
    : 0;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Search & Filter</Text>
      <Text style={styles.subtitle}>
        Search live PostgreSQL data across family members, brands, sizes, and purchases.
      </Text>

      <View style={styles.card}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search members, brands, sizes, or purchases..."
          placeholderTextColor={colors.placeholder}
          value={query}
          onChangeText={setQuery}
        />

        <View style={styles.chipRow}>
          {FILTERS.map((f) => {
            const active = filter === f.key;
            return (
              <Pressable
                key={f.key}
                onPress={() => {
                  setFilter(f.key);
                  void runSearch(query, f.key);
                }}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.actionRow}>
          <Pressable
            style={[styles.button, loading && styles.disabledBtn]}
            disabled={loading}
            onPress={() => runSearch()}
          >
            <Text style={styles.buttonText}>{loading ? 'Searching...' : 'Search'}</Text>
          </Pressable>
          <Pressable style={styles.secondaryButton} onPress={handleClear}>
            <Text style={styles.secondaryButtonText}>Clear Filters</Text>
          </Pressable>
        </View>
      </View>

      {error && (
        <View style={styles.errorBanner}>
          <Text style={styles.bannerText}>{error}</Text>
        </View>
      )}

      {loading && <ActivityIndicator size="small" color={colors.teal} />}

      {!loading && results && totalResults === 0 && (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No matching results found</Text>
          <Text style={styles.emptyText}>Try a different keyword or click Clear Filters.</Text>
        </View>
      )}

      {results && results.members.length > 0 && (
        <View style={styles.group}>
          <Text style={styles.groupTitle}>Family Members ({results.members.length})</Text>
          {results.members.map((m) => (
            <Pressable key={m.id} style={styles.resultCard} onPress={() => onNavigate('members')}>
              <View style={{ flex: 1 }}>
                <Text style={styles.resultTitle}>{m.fullName}</Text>
                <Text style={styles.resultMeta}>
                  {m.relationship}
                  {m.email ? ` • ${m.email}` : ''}
                </Text>
              </View>
              <Text style={styles.openLink}>Open →</Text>
            </Pressable>
          ))}
        </View>
      )}

      {results && results.brands.length > 0 && (
        <View style={styles.group}>
          <Text style={styles.groupTitle}>Brands ({results.brands.length})</Text>
          {results.brands.map((b) => (
            <Pressable key={b.id} style={styles.resultCard} onPress={() => onNavigate('brands')}>
              <View style={{ flex: 1 }}>
                <Text style={styles.resultTitle}>{b.name}</Text>
                <Text style={styles.resultMeta}>
                  {b.category}
                  {b.countryCode ? ` • ${b.countryCode}` : ''}
                </Text>
              </View>
              <Text style={styles.openLink}>Open →</Text>
            </Pressable>
          ))}
        </View>
      )}

      {results && results.sizes.length > 0 && (
        <View style={styles.group}>
          <Text style={styles.groupTitle}>Saved Sizes ({results.sizes.length})</Text>
          {results.sizes.map((s) => (
            <Pressable key={s.id} style={styles.resultCard} onPress={() => onNavigate('sizes')}>
              <View style={{ flex: 1 }}>
                <Text style={styles.resultTitle}>
                  {s.category} • Size {s.sizeLabel}
                </Text>
                <Text style={styles.resultMeta}>
                  {s.fitPreference} fit • {s.confidence}
                </Text>
              </View>
              <Text style={styles.openLink}>Open →</Text>
            </Pressable>
          ))}
        </View>
      )}

      {results && results.purchases.length > 0 && (
        <View style={styles.group}>
          <Text style={styles.groupTitle}>Purchases ({results.purchases.length})</Text>
          {results.purchases.map((p) => (
            <Pressable key={p.id} style={styles.resultCard} onPress={() => onNavigate('purchases')}>
              <View style={{ flex: 1 }}>
                <Text style={styles.resultTitle}>{p.itemName}</Text>
                <Text style={styles.resultMeta}>
                  {p.category}
                  {p.sizeLabel ? ` • Size ${p.sizeLabel}` : ''}
                  {p.price != null ? ` • ${p.currency} ${p.price.toFixed(2)}` : ''}
                  {` • ${p.purchasedAt}`}
                </Text>
              </View>
              <Text style={styles.openLink}>Open →</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: spacing.md },
  title: { fontSize: 26, fontWeight: '600', color: colors.navy },
  subtitle: { fontSize: 14, color: colors.textSecondary },
  card: {
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    padding: spacing.xl,
    gap: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderTopWidth: 4,
    borderTopColor: colors.navy,
  },
  searchInput: {
    borderWidth: 1.5,
    borderColor: colors.teal,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: 11,
    fontSize: 14,
    color: colors.navy,
    backgroundColor: colors.cream,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.cream,
  },
  chipActive: { backgroundColor: colors.navy, borderColor: colors.navy },
  chipText: { fontSize: 12, fontWeight: '500', color: colors.navy },
  chipTextActive: { color: colors.mint, fontWeight: '600' },
  actionRow: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  button: {
    backgroundColor: colors.teal,
    paddingHorizontal: spacing.xl,
    paddingVertical: 10,
    borderRadius: radii.sm,
  },
  disabledBtn: { opacity: 0.65 },
  buttonText: { color: colors.white, fontWeight: '500', fontSize: 14 },
  secondaryButton: {
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.navy,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    borderRadius: radii.sm,
  },
  secondaryButtonText: { color: colors.navy, fontWeight: '500', fontSize: 14 },
  errorBanner: {
    backgroundColor: colors.softCoralBg,
    borderWidth: 1.5,
    borderColor: colors.coral,
    borderRadius: radii.sm,
    padding: spacing.md,
  },
  bannerText: { color: colors.navy, fontSize: 13, fontWeight: '500' },
  emptyCard: {
    backgroundColor: colors.white,
    borderRadius: radii.md,
    padding: spacing.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
  },
  emptyTitle: { color: colors.navy, fontSize: 16, fontWeight: '600' },
  emptyText: { color: colors.textSecondary, fontSize: 13, marginTop: 4 },
  group: { gap: spacing.xs },
  groupTitle: { color: colors.navy, fontSize: 15, fontWeight: '600', marginTop: 4 },
  resultCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.white,
    borderRadius: radii.md,
    padding: spacing.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderLeftWidth: 4,
    borderLeftColor: colors.teal,
  },
  resultTitle: { color: colors.navy, fontSize: 15, fontWeight: '500' },
  resultMeta: { color: colors.textSecondary, fontSize: 13, marginTop: 2 },
  openLink: { color: colors.teal, fontSize: 13, fontWeight: '600' },
});
