import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  ActivityIndicator,
} from 'react-native-web';
import {
  createSize,
  deleteSize,
  getBrands,
  getMembers,
  getSizes,
  updateSize,
} from '../services/api';
import { Brand, FamilyMember, SavedSize } from '../types/api';
import { colors, radii, spacing } from '../theme/palette';

interface SizesScreenProps {
  apiBaseUrl: string;
  token: string;
}

const CATEGORIES = [
  'tops',
  'bottoms',
  'footwear',
  'outerwear',
  'dresses',
  'accessories',
];
const FIT_OPTIONS = ['slim', 'regular', 'relaxed', 'oversized'];
const CONFIDENCE_OPTIONS = ['estimated', 'tried_on', 'verified'];

export const SizesScreen: React.FC<SizesScreenProps> = ({
  apiBaseUrl,
  token,
}) => {
  const [sizes, setSizes] = useState<SavedSize[]>([]);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [filterMemberId, setFilterMemberId] = useState<string>('all');

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [memberId, setMemberId] = useState('');
  const [brandId, setBrandId] = useState('');
  const [category, setCategory] = useState('tops');
  const [sizeLabel, setSizeLabel] = useState('');
  const [fitPreference, setFitPreference] = useState('regular');
  const [confidence, setConfidence] = useState('verified');
  const [notes, setNotes] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [mRes, bList, sList] = await Promise.all([
        getMembers(apiBaseUrl, token),
        getBrands(apiBaseUrl, token),
        getSizes(apiBaseUrl, token),
      ]);
      setMembers(mRes.members);
      setBrands(bList);
      setSizes(sList);
      if (!memberId && mRes.members.length > 0) setMemberId(mRes.members[0].id);
      if (!brandId && bList.length > 0) setBrandId(bList[0].id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load sizes');
    } finally {
      setLoading(false);
    }
  }, [apiBaseUrl, token, memberId, brandId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const memberName = (id: string) =>
    members.find((m) => m.id === id)?.fullName || id;
  const brandName = (id: string) =>
    brands.find((b) => b.id === id)?.name || id;

  const resetForm = () => {
    setEditingId(null);
    setSizeLabel('');
    setNotes('');
  };

  const startEdit = (item: SavedSize) => {
    setEditingId(item.id);
    setMemberId(item.familyMemberId);
    setBrandId(item.brandId);
    setCategory(item.category);
    setSizeLabel(item.sizeLabel);
    setFitPreference(item.fitPreference);
    setConfidence(item.confidence);
    setNotes(item.notes || '');
    setConfirmDeleteId(null);
    setError(null);
    setSuccess(null);
  };

  const handleSave = async () => {
    setError(null);
    setSuccess(null);
    if (!editingId && !memberId) {
      setError('Please select a family member first.');
      return;
    }
    if (!brandId) {
      setError('Please select a brand first.');
      return;
    }
    if (!sizeLabel.trim()) {
      setError('Size label is required (e.g. M, US 9, 32x30).');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        const updated = await updateSize(
          apiBaseUrl,
          editingId,
          {
            brandId,
            category,
            sizeLabel: sizeLabel.trim(),
            fitPreference,
            confidence,
            notes: notes.trim() || undefined,
          },
          token
        );
        setSizes((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
        setSuccess('Brand size updated in PostgreSQL.');
      } else {
        const created = await createSize(
          apiBaseUrl,
          {
            familyMemberId: memberId,
            brandId,
            category,
            sizeLabel: sizeLabel.trim(),
            fitPreference,
            confidence,
            notes: notes.trim() || undefined,
          },
          token
        );
        setSizes((prev) => [created, ...prev]);
        setSuccess('Brand size saved to PostgreSQL.');
      }
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save size');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    setSuccess(null);
    try {
      await deleteSize(apiBaseUrl, id, token);
      setSizes((prev) => prev.filter((s) => s.id !== id));
      setConfirmDeleteId(null);
      setSuccess('Brand size deleted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete size');
    }
  };

  const visibleSizes =
    filterMemberId === 'all'
      ? sizes
      : sizes.filter((s) => s.familyMemberId === filterMemberId);

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Brand Sizes</Text>
          <Text style={styles.subtitle}>
            Manage brand-specific sizes for every family member.
          </Text>
        </View>
        <Pressable style={styles.secondaryButton} onPress={loadAll}>
          <Text style={styles.secondaryButtonText}>↻ Refresh</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          {editingId ? 'Edit Brand Size' : '+ Add Brand Size'}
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

        <Text style={styles.label}>Family Member *</Text>
        <View style={styles.chipRow}>
          {members.length === 0 ? (
            <Text style={styles.helperText}>Add a member on the Members page first.</Text>
          ) : (
            members.map((m) => (
              <Pressable
                key={m.id}
                disabled={!!editingId}
                onPress={() => setMemberId(m.id)}
                style={[styles.chip, memberId === m.id && styles.chipActive]}
              >
                <Text style={[styles.chipText, memberId === m.id && styles.chipTextActive]}>
                  {m.fullName}
                </Text>
              </Pressable>
            ))
          )}
        </View>

        <Text style={styles.label}>Brand *</Text>
        <View style={styles.chipRow}>
          {brands.length === 0 ? (
            <Text style={styles.helperText}>Add a brand on the Brands page first.</Text>
          ) : (
            brands.map((b) => (
              <Pressable
                key={b.id}
                onPress={() => setBrandId(b.id)}
                style={[styles.chip, brandId === b.id && styles.chipActive]}
              >
                <Text style={[styles.chipText, brandId === b.id && styles.chipTextActive]}>
                  {b.name}
                </Text>
              </Pressable>
            ))
          )}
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

        <View style={styles.formGrid}>
          <View style={styles.field}>
            <Text style={styles.label}>Size Label *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. M, US 9, 32x30"
              placeholderTextColor={colors.placeholder}
              value={sizeLabel}
              onChangeText={setSizeLabel}
            />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Notes (optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. True to size"
              placeholderTextColor={colors.placeholder}
              value={notes}
              onChangeText={setNotes}
            />
          </View>
        </View>

        <Text style={styles.label}>Fit Preference</Text>
        <View style={styles.chipRow}>
          {FIT_OPTIONS.map((f) => (
            <Pressable
              key={f}
              onPress={() => setFitPreference(f)}
              style={[styles.chip, fitPreference === f && styles.chipActive]}
            >
              <Text style={[styles.chipText, fitPreference === f && styles.chipTextActive]}>
                {f}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>Confidence</Text>
        <View style={styles.chipRow}>
          {CONFIDENCE_OPTIONS.map((c) => (
            <Pressable
              key={c}
              onPress={() => setConfidence(c)}
              style={[styles.chip, confidence === c && styles.chipActive]}
            >
              <Text style={[styles.chipText, confidence === c && styles.chipTextActive]}>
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
              {saving ? 'Saving...' : editingId ? 'Update Size' : 'Save Size'}
            </Text>
          </Pressable>
          {editingId && (
            <Pressable style={styles.secondaryButton} onPress={resetForm}>
              <Text style={styles.secondaryButtonText}>Cancel Edit</Text>
            </Pressable>
          )}
        </View>
      </View>

      {members.length > 0 && (
        <View style={styles.chipRow}>
          <Pressable
            onPress={() => setFilterMemberId('all')}
            style={[styles.chip, filterMemberId === 'all' && styles.chipActive]}
          >
            <Text style={[styles.chipText, filterMemberId === 'all' && styles.chipTextActive]}>
              All Members
            </Text>
          </Pressable>
          {members.map((m) => (
            <Pressable
              key={m.id}
              onPress={() => setFilterMemberId(m.id)}
              style={[styles.chip, filterMemberId === m.id && styles.chipActive]}
            >
              <Text style={[styles.chipText, filterMemberId === m.id && styles.chipTextActive]}>
                {m.fullName}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      {loading && <ActivityIndicator size="small" color={colors.teal} />}
      {!loading && visibleSizes.length === 0 && (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No saved sizes yet</Text>
        </View>
      )}

      {visibleSizes.map((s) => {
        const confirming = confirmDeleteId === s.id;
        return (
          <View key={s.id} style={styles.itemCard}>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={styles.itemTitle}>
                {brandName(s.brandId)} • {s.category} • Size {s.sizeLabel}
              </Text>
              <Text style={styles.itemMeta}>
                {memberName(s.familyMemberId)} • {s.fitPreference} fit • {s.confidence}
              </Text>
              {s.notes && <Text style={styles.notes}>{s.notes}</Text>}
            </View>
            {!confirming ? (
              <View style={styles.actionRow}>
                <Pressable style={styles.secondaryButton} onPress={() => startEdit(s)}>
                  <Text style={styles.secondaryButtonText}>Edit</Text>
                </Pressable>
                <Pressable
                  style={styles.deleteButton}
                  onPress={() => setConfirmDeleteId(s.id)}
                >
                  <Text style={styles.deleteText}>Delete</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.actionRow}>
                <Pressable style={styles.confirmYesBtn} onPress={() => handleDelete(s.id)}>
                  <Text style={styles.confirmYesText}>Confirm</Text>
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
  subtitle: { fontSize: 14, color: colors.textSecondary, marginTop: 2 },
  card: {
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    padding: spacing.xl,
    gap: spacing.sm,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderTopWidth: 4,
    borderTopColor: colors.teal,
  },
  cardTitle: { fontSize: 18, fontWeight: '600', color: colors.navy },
  label: { fontSize: 13, fontWeight: '500', color: colors.navy, marginTop: 4 },
  helperText: { fontSize: 13, color: colors.textMuted },
  formGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  field: { flex: 1, minWidth: 200, gap: 4 },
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
    marginTop: spacing.xs,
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
    borderLeftColor: colors.mint,
  },
  itemTitle: { fontSize: 16, fontWeight: '500', color: colors.navy },
  itemMeta: { fontSize: 13, color: colors.teal },
  notes: { fontSize: 13, color: colors.textSecondary },
  deleteButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.coral,
    backgroundColor: colors.softCoralBg,
  },
  deleteText: { color: colors.navy, fontSize: 12, fontWeight: '500' },
  confirmYesBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radii.sm,
    backgroundColor: colors.coral,
  },
  confirmYesText: { color: colors.navy, fontSize: 12, fontWeight: '600' },
});
