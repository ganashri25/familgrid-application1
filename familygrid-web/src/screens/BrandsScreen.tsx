import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  ActivityIndicator,
} from 'react-native-web';
import { createBrand, deleteBrand, getBrands, updateBrand } from '../services/api';
import { Brand } from '../types/api';
import { colors, radii, spacing } from '../theme/palette';

interface BrandsScreenProps {
  apiBaseUrl: string;
  token: string;
}

const CATEGORIES = ['apparel', 'footwear', 'sportswear', 'kids', 'luxury', 'general'];

export const BrandsScreen: React.FC<BrandsScreenProps> = ({ apiBaseUrl, token }) => {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('apparel');
  const [countryCode, setCountryCode] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setBrands(await getBrands(apiBaseUrl, token));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load brands');
    } finally {
      setLoading(false);
    }
  }, [apiBaseUrl, token]);

  useEffect(() => {
    void load();
  }, [load]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setCategory('apparel');
    setCountryCode('');
    setWebsiteUrl('');
  };

  const startEdit = (b: Brand) => {
    setEditingId(b.id);
    setName(b.name);
    setCategory(b.category || 'general');
    setCountryCode(b.countryCode || '');
    setWebsiteUrl(b.websiteUrl || '');
    setConfirmDeleteId(null);
    setError(null);
    setSuccess(null);
  };

  const handleSave = async () => {
    setError(null);
    setSuccess(null);
    if (!name.trim()) {
      setError('Brand name is required.');
      return;
    }
    const cc = countryCode.trim().toUpperCase();
    if (cc && !/^[A-Z]{2}$/.test(cc)) {
      setError('Country code must be 2 letters (e.g. US, JP, IN).');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        category: category.trim().toLowerCase() || 'general',
        countryCode: cc || undefined,
        websiteUrl: websiteUrl.trim() || undefined,
      };
      if (editingId) {
        const updated = await updateBrand(apiBaseUrl, editingId, payload, token);
        setBrands((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
        setSuccess(`Updated ${updated.name}.`);
      } else {
        const created = await createBrand(apiBaseUrl, payload, token);
        setBrands((prev) => [...prev, created]);
        setSuccess(`Saved ${created.name} to PostgreSQL.`);
      }
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save brand');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async (brand: Brand) => {
    setError(null);
    setSuccess(null);
    try {
      await deleteBrand(apiBaseUrl, brand.id, token);
      setBrands((prev) => prev.filter((b) => b.id !== brand.id));
      if (editingId === brand.id) resetForm();
      setConfirmDeleteId(null);
      setSuccess(`Deleted ${brand.name}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete brand');
    }
  };

  const filteredBrands = brands.filter((b) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      b.name.toLowerCase().includes(q) ||
      b.category.toLowerCase().includes(q) ||
      (b.countryCode?.toLowerCase().includes(q) ?? false)
    );
  });

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Brands</Text>
          <Text style={styles.subtitle}>
            Add, edit, search, and delete clothing & footwear brands in PostgreSQL.
          </Text>
        </View>
        <Pressable style={styles.secondaryButton} onPress={load}>
          <Text style={styles.secondaryButtonText}>↻ Refresh</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          {editingId ? 'Edit Brand' : '+ Add Brand'}
        </Text>
        {error && (
          <View style={styles.errorBanner}>
            <Text style={styles.bannerText}>{error}</Text>
          </View>
        )}
        {success && (
          <View style={styles.successBanner}>
            <Text style={styles.bannerText}>{success}</Text>
          </View>
        )}

        <View style={styles.formGrid}>
          <View style={styles.field}>
            <Text style={styles.label}>Brand Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Nike"
              placeholderTextColor={colors.placeholder}
              value={name}
              onChangeText={setName}
            />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Country Code (optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="US, JP, IN..."
              placeholderTextColor={colors.placeholder}
              value={countryCode}
              onChangeText={setCountryCode}
            />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Website URL (optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="https://www.nike.com"
              placeholderTextColor={colors.placeholder}
              autoCapitalize="none"
              value={websiteUrl}
              onChangeText={setWebsiteUrl}
            />
          </View>
        </View>

        <Text style={styles.label}>Category</Text>
        <View style={styles.chipRow}>
          {CATEGORIES.map((c) => (
            <Pressable
              key={c}
              onPress={() => setCategory(c)}
              style={[styles.chip, category === c && styles.chipActive]}
            >
              <Text style={[styles.chipText, category === c && styles.chipTextActive]}>
                {c}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.actionRow}>
          <Pressable
            style={[styles.button, saving && styles.disabledBtn]}
            disabled={saving}
            onPress={handleSave}
          >
            <Text style={styles.buttonText}>
              {saving ? 'Saving...' : editingId ? 'Update Brand' : 'Save Brand'}
            </Text>
          </Pressable>
          {editingId && (
            <Pressable style={styles.secondaryButton} onPress={resetForm}>
              <Text style={styles.secondaryButtonText}>Cancel Edit</Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* Search bar */}
      <TextInput
        style={styles.searchInput}
        placeholder="Search brands by name, category, or country..."
        placeholderTextColor={colors.placeholder}
        value={searchQuery}
        onChangeText={setSearchQuery}
      />

      {loading && <ActivityIndicator size="small" color={colors.teal} />}
      {!loading && filteredBrands.length === 0 && (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>
            {searchQuery.trim() ? 'No matching brands found' : 'No brands saved yet'}
          </Text>
        </View>
      )}

      {filteredBrands.map((b) => {
        const confirming = confirmDeleteId === b.id;
        return (
          <View key={b.id} style={styles.itemCard}>
            <View style={{ flex: 1, minWidth: 180 }}>
              <Text style={styles.itemTitle}>{b.name}</Text>
              <Text style={styles.itemMeta}>
                {b.category}
                {b.countryCode ? ` • ${b.countryCode}` : ''}
                {b.websiteUrl ? ` • ${b.websiteUrl}` : ''}
              </Text>
            </View>
            {!confirming ? (
              <View style={styles.actionRow}>
                <Pressable style={styles.secondaryButton} onPress={() => startEdit(b)}>
                  <Text style={styles.secondaryButtonText}>Edit</Text>
                </Pressable>
                <Pressable
                  style={styles.deleteButton}
                  onPress={() => setConfirmDeleteId(b.id)}
                >
                  <Text style={styles.deleteText}>Delete</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.actionRow}>
                <Text style={styles.confirmPrompt}>Permanently delete {b.name}?</Text>
                <Pressable
                  style={styles.confirmYesBtn}
                  onPress={() => handleConfirmDelete(b)}
                >
                  <Text style={styles.confirmYesText}>Confirm Delete</Text>
                </Pressable>
                <Pressable
                  style={styles.secondaryButton}
                  onPress={() => setConfirmDeleteId(null)}
                >
                  <Text style={styles.secondaryButtonText}>Cancel</Text>
                </Pressable>
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: spacing.md },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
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
  searchInput: {
    borderWidth: 1.5,
    borderColor: colors.navy,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.navy,
    backgroundColor: colors.white,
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
  actionRow: { flexDirection: 'row', gap: spacing.xs, flexWrap: 'wrap', alignItems: 'center' },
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
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radii.sm,
  },
  secondaryButtonText: { color: colors.navy, fontWeight: '500', fontSize: 13 },
  errorBanner: {
    backgroundColor: colors.softCoralBg,
    borderWidth: 1.5,
    borderColor: colors.coral,
    borderRadius: radii.sm,
    padding: spacing.md,
  },
  successBanner: {
    backgroundColor: colors.softMintBg,
    borderWidth: 1.5,
    borderColor: colors.teal,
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
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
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
  deleteButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.coral,
    backgroundColor: colors.softCoralBg,
  },
  deleteText: { color: colors.navy, fontSize: 12, fontWeight: '500' },
  confirmPrompt: { color: colors.navy, fontSize: 12, fontWeight: '600' },
  confirmYesBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radii.sm,
    backgroundColor: colors.coral,
  },
  confirmYesText: { color: colors.navy, fontSize: 12, fontWeight: '600' },
});
