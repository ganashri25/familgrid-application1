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
  createMeasurement,
  deleteMeasurement,
  getMeasurements,
  getMembers,
  updateMeasurement,
} from '../services/api';
import { FamilyMember, Measurement } from '../types/api';
import { colors, radii, spacing } from '../theme/palette';

interface MeasurementsScreenProps {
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
  'general',
];
const UNITS = ['cm', 'in', 'kg', 'lb', 'mm'];
const SOURCES = ['manual', 'tailor', 'store', 'estimated'];

export const MeasurementsScreen: React.FC<MeasurementsScreenProps> = ({
  apiBaseUrl,
  token,
}) => {
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filterMemberId, setFilterMemberId] = useState<string>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [category, setCategory] = useState('tops');
  const [measurementType, setMeasurementType] = useState('');
  const [value, setValue] = useState('');
  const [unit, setUnit] = useState('cm');
  const [source, setSource] = useState('manual');
  const [notes, setNotes] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [mRes, list] = await Promise.all([
        getMembers(apiBaseUrl, token),
        getMeasurements(apiBaseUrl, token),
      ]);
      setMembers(mRes.members);
      setMeasurements(list);
      if (!selectedMemberId && mRes.members.length > 0) {
        setSelectedMemberId(mRes.members[0].id);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load measurements'
      );
    } finally {
      setLoading(false);
    }
  }, [apiBaseUrl, token, selectedMemberId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const memberNameById = (id: string) =>
    members.find((m) => m.id === id)?.fullName || id;

  const resetForm = () => {
    setEditingId(null);
    setMeasurementType('');
    setValue('');
    setNotes('');
  };

  const startEdit = (item: Measurement) => {
    setEditingId(item.id);
    setSelectedMemberId(item.familyMemberId);
    setCategory(item.category);
    setMeasurementType(item.measurementType);
    setValue(String(item.value));
    setUnit(item.unit);
    setSource(item.source);
    setNotes(item.notes || '');
    setConfirmDeleteId(null);
    setError(null);
    setSuccess(null);
  };

  const handleAdd = async () => {
    setError(null);
    setSuccess(null);

    if (!editingId && !selectedMemberId.trim()) {
      setError('Please select a family member first.');
      return;
    }
    if (!measurementType.trim()) {
      setError('Measurement type is required (e.g. chest, waist, foot_length).');
      return;
    }
    const numericValue = Number(value);
    if (!Number.isFinite(numericValue) || numericValue <= 0) {
      setError('Measurement value must be a positive number.');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        const updated = await updateMeasurement(
          apiBaseUrl,
          editingId,
          {
            category,
            measurementType: measurementType.trim(),
            value: numericValue,
            unit,
            source,
            notes: notes.trim() || undefined,
          },
          token
        );
        setMeasurements((prev) =>
          prev.map((m) => (m.id === updated.id ? updated : m))
        );
        setSuccess('Measurement updated in PostgreSQL.');
      } else {
        const created = await createMeasurement(
          apiBaseUrl,
          {
            familyMemberId: selectedMemberId.trim(),
            category,
            measurementType: measurementType.trim(),
            value: numericValue,
            unit,
            source,
            notes: notes.trim() || undefined,
          },
          token
        );
        setMeasurements((prev) => [created, ...prev]);
        setSuccess('Measurement saved to PostgreSQL.');
      }
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save measurement');
    } finally {
      setSaving(false);
    }
  };

  const visibleMeasurements =
    filterMemberId === 'all'
      ? measurements
      : measurements.filter((m) => m.familyMemberId === filterMemberId);

  const handleDelete = async (id: string) => {
    setError(null);
    setSuccess(null);
    try {
      await deleteMeasurement(apiBaseUrl, id, token);
      setMeasurements((prev) => prev.filter((item) => item.id !== id));
      setConfirmDeleteId(null);
      setSuccess('Measurement deleted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete measurement');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Measurements</Text>
          <Text style={styles.subtitle}>
            Track body, clothing, and footwear measurements for every family member.
          </Text>
        </View>
        <Pressable style={styles.secondaryButton} onPress={loadData}>
          <Text style={styles.secondaryButtonText}>↻ Refresh</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          {editingId ? 'Edit Measurement' : '+ Add Measurement'}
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
        {members.length === 0 ? (
          <TextInput
            style={styles.input}
            placeholder="Member UUID (add a member first on Members page)"
            placeholderTextColor={colors.placeholder}
            value={selectedMemberId}
            onChangeText={setSelectedMemberId}
          />
        ) : (
          <View style={styles.chipRow}>
            {members.map((m) => {
              const active = selectedMemberId === m.id;
              return (
                <Pressable
                  key={m.id}
                  onPress={() => setSelectedMemberId(m.id)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {m.fullName}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}

        <Text style={styles.label}>Category</Text>
        <View style={styles.chipRow}>
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <Pressable
                key={cat}
                onPress={() => setCategory(cat)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {cat}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.formGrid}>
          <View style={styles.field}>
            <Text style={styles.label}>Measurement Type *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. chest, waist, foot_length"
              placeholderTextColor={colors.placeholder}
              value={measurementType}
              onChangeText={setMeasurementType}
            />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Value *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 96.5"
              placeholderTextColor={colors.placeholder}
              keyboardType="numeric"
              value={value}
              onChangeText={setValue}
            />
          </View>
        </View>

        <Text style={styles.label}>Unit</Text>
        <View style={styles.chipRow}>
          {UNITS.map((u) => {
            const active = unit === u;
            return (
              <Pressable
                key={u}
                onPress={() => setUnit(u)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {u}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.label}>Source</Text>
        <View style={styles.chipRow}>
          {SOURCES.map((s) => {
            const active = source === s;
            return (
              <Pressable
                key={s}
                onPress={() => setSource(s)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {s}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.label}>Notes (optional)</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Measured wearing athletic socks"
          placeholderTextColor={colors.placeholder}
          value={notes}
          onChangeText={setNotes}
        />

        <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
          <Pressable
            style={[styles.button, saving && styles.disabledBtn]}
            disabled={saving}
            onPress={handleAdd}
          >
            <Text style={styles.buttonText}>
              {saving
                ? 'Saving...'
                : editingId
                  ? 'Update Measurement'
                  : 'Save Measurement'}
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
            <Text
              style={[
                styles.chipText,
                filterMemberId === 'all' && styles.chipTextActive,
              ]}
            >
              All Members
            </Text>
          </Pressable>
          {members.map((m) => (
            <Pressable
              key={m.id}
              onPress={() => setFilterMemberId(m.id)}
              style={[styles.chip, filterMemberId === m.id && styles.chipActive]}
            >
              <Text
                style={[
                  styles.chipText,
                  filterMemberId === m.id && styles.chipTextActive,
                ]}
              >
                {m.fullName}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      {loading && <ActivityIndicator size="small" color={colors.teal} />}

      {!loading && visibleMeasurements.length === 0 && (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No measurements recorded yet</Text>
          <Text style={styles.emptyText}>
            Add a measurement above to save it to PostgreSQL.
          </Text>
        </View>
      )}

      {visibleMeasurements.map((item) => {
        const confirming = confirmDeleteId === item.id;
        return (
          <View key={item.id} style={styles.itemCard}>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={styles.itemTitle}>
                {item.measurementType}: {item.value} {item.unit}
              </Text>
              <Text style={styles.itemMeta}>
                {memberNameById(item.familyMemberId)} • {item.category} • {item.source}
              </Text>
              {item.notes && <Text style={styles.notes}>{item.notes}</Text>}
            </View>

            {!confirming ? (
              <View style={{ flexDirection: 'row', gap: spacing.xs }}>
                <Pressable
                  style={styles.secondaryButton}
                  onPress={() => startEdit(item)}
                >
                  <Text style={styles.secondaryButtonText}>Edit</Text>
                </Pressable>
                <Pressable
                  style={styles.deleteButton}
                  onPress={() => setConfirmDeleteId(item.id)}
                >
                  <Text style={styles.deleteText}>Delete</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.confirmRow}>
                <Pressable
                  style={styles.confirmYesBtn}
                  onPress={() => handleDelete(item.id)}
                >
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
  chipActive: {
    backgroundColor: colors.navy,
    borderColor: colors.navy,
  },
  chipText: { fontSize: 12, fontWeight: '500', color: colors.navy },
  chipTextActive: { color: colors.mint, fontWeight: '600' },
  button: {
    alignSelf: 'flex-start',
    backgroundColor: colors.teal,
    paddingHorizontal: spacing.xl,
    paddingVertical: 10,
    borderRadius: radii.sm,
    marginTop: spacing.sm,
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
  emptyText: { color: colors.textSecondary, fontSize: 13, marginTop: 4 },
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
  itemMeta: { fontSize: 13, color: colors.textSecondary },
  notes: { fontSize: 13, color: colors.textMuted },
  deleteButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.coral,
    backgroundColor: colors.softCoralBg,
  },
  deleteText: { color: colors.navy, fontSize: 12, fontWeight: '500' },
  confirmRow: { flexDirection: 'row', gap: spacing.xs, alignItems: 'center' },
  confirmYesBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radii.sm,
    backgroundColor: colors.coral,
  },
  confirmYesText: { color: colors.navy, fontSize: 12, fontWeight: '600' },
});
