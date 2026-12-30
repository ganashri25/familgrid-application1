import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, ActivityIndicator } from 'react-native-web';
import { createBrand, deleteBrand, getBrands } from '../services/api';
import { Brand } from '../types/api';
import { colors, radii, spacing } from '../theme/palette';

interface BrandsScreenProps {
  apiBaseUrl: string;
  token: string;
}

export const BrandsScreen: React.FC<BrandsScreenProps> = ({ apiBaseUrl, token }) => {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('apparel');
  const [countryCode, setCountryCode] = useState('');

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setBrands(await getBrands(apiBaseUrl, token));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load brands');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [apiBaseUrl, token]);

  const handleAdd = async () => {
    if (!name.trim()) {
      setError('Brand name is required.');
      return;
    }
    setError(null);
    setSuccess(null);
    try {
      await createBrand(
        apiBaseUrl,
        {
          name: name.trim(),
          category: category.trim().toLowerCase() || 'general',
          countryCode: countryCode.trim().toUpperCase() || undefined,
        },
        token
      );
      setName('');
      setCountryCode('');
      setSuccess('Brand saved to PostgreSQL.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add brand');
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    setSuccess(null);
    try {
      await deleteBrand(apiBaseUrl, id, token);
      setSuccess('Brand removed.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete brand');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Brands</Text>
      <Text style={styles.subtitle}>Manage clothing and footwear brands stored in PostgreSQL.</Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>+ Add Brand</Text>
        {error && <View style={styles.errorBanner}><Text style={styles.bannerText}>{error}</Text></View>}
        {success && <View style={styles.successBanner}><Text style={styles.bannerText}>{success}</Text></View>}

        <View style={styles.formGrid}>
          <View style={styles.field}>
            <Text style={styles.label}>Brand Name</Text>
            <TextInput style={styles.input} placeholder="e.g. Nike" placeholderTextColor={colors.placeholder} value={name} onChangeText={setName} />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Category</Text>
            <TextInput style={styles.input} placeholder="apparel, footwear, kids..." placeholderTextColor={colors.placeholder} value={category} onChangeText={setCategory} />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Country Code (optional)</Text>
            <TextInput style={styles.input} placeholder="US, JP, IN..." placeholderTextColor={colors.placeholder} value={countryCode} onChangeText={setCountryCode} />
          </View>
        </View>

        <View style={styles.actionRow}>
          <Pressable style={styles.button} onPress={handleAdd}><Text style={styles.buttonText}>Save Brand</Text></Pressable>
          <Pressable style={styles.secondaryButton} onPress={load}><Text style={styles.secondaryButtonText}>↻ Refresh</Text></Pressable>
        </View>
      </View>

      {loading && <ActivityIndicator size="small" color={colors.teal} />}
      {!loading && brands.length === 0 && (
        <View style={styles.emptyCard}><Text style={styles.emptyTitle}>No brands saved yet</Text></View>
      )}

      {brands.map((b) => (
        <View key={b.id} style={styles.itemCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.itemTitle}>{b.name}</Text>
            <Text style={styles.itemMeta}>{b.category}{b.countryCode ? ` • ${b.countryCode}` : ''}</Text>
          </View>
          <Pressable style={styles.deleteButton} onPress={() => handleDelete(b.id)}>
            <Text style={styles.deleteText}>Delete</Text>
          </Pressable>
        </View>
      ))}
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
    borderTopColor: colors.teal,
  },
  cardTitle: { fontSize: 18, fontWeight: '600', color: colors.navy },
  formGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  field: { flex: 1, minWidth: 180, gap: 4 },
  label: { fontSize: 13, fontWeight: '500', color: colors.navy },
  input: {
    borderWidth: 1.5,
    borderColor: colors.teal,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.navy,
    backgroundColor: colors.cream,
  },
  actionRow: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  button: { backgroundColor: colors.teal, paddingHorizontal: spacing.xl, paddingVertical: 10, borderRadius: radii.sm },
  buttonText: { color: colors.white, fontWeight: '500', fontSize: 14 },
  secondaryButton: { backgroundColor: colors.cream, borderWidth: 1.5, borderColor: colors.navy, paddingHorizontal: spacing.lg, paddingVertical: 10, borderRadius: radii.sm },
  secondaryButtonText: { color: colors.navy, fontWeight: '500', fontSize: 14 },
  errorBanner: { backgroundColor: colors.softCoralBg, borderWidth: 1.5, borderColor: colors.coral, borderRadius: radii.sm, padding: spacing.md },
  successBanner: { backgroundColor: colors.softMintBg, borderWidth: 1.5, borderColor: colors.teal, borderRadius: radii.sm, padding: spacing.md },
  bannerText: { color: colors.navy, fontSize: 13, fontWeight: '500' },
  emptyCard: { backgroundColor: colors.white, borderRadius: radii.md, padding: spacing.xl, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center' },
  emptyTitle: { color: colors.navy, fontSize: 16, fontWeight: '600' },
  itemCard: {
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
  itemTitle: { fontSize: 16, fontWeight: '500', color: colors.navy },
  itemMeta: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  deleteButton: { paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radii.sm, borderWidth: 1, borderColor: colors.coral, backgroundColor: colors.softCoralBg },
  deleteText: { color: colors.navy, fontSize: 12, fontWeight: '500' },
});
