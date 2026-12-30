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
  createPurchase,
  deletePurchase,
  getBrands,
  getMembers,
  getPurchases,
  updatePurchase,
} from '../services/api';
import { Brand, FamilyMember, Purchase } from '../types/api';
import { colors, radii, spacing } from '../theme/palette';

interface PurchasesScreenProps {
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
  'other',
];
const STATUSES = ['ordered', 'kept', 'returned', 'exchanged', 'gifted'];

export const PurchasesScreen: React.FC<PurchasesScreenProps> = ({
  apiBaseUrl,
  token,
}) => {
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [memberId, setMemberId] = useState('');
  const [brandId, setBrandId] = useState('');
  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState('tops');
  const [sizeLabel, setSizeLabel] = useState('');
  const [price, setPrice] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [purchasedAt, setPurchasedAt] = useState('');
  const [status, setStatus] = useState('kept');
  const [notes, setNotes] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [mRes, bList, pList] = await Promise.all([
        getMembers(apiBaseUrl, token),
        getBrands(apiBaseUrl, token),
        getPurchases(apiBaseUrl, token),
      ]);
      setMembers(mRes.members);
      setBrands(bList);
      setPurchases(pList);
      if (!memberId && mRes.members.length > 0) setMemberId(mRes.members[0].id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load purchases');
    } finally {
      setLoading(false);
    }
  }, [apiBaseUrl, token, memberId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const memberName = (id: string) =>
    members.find((m) => m.id === id)?.fullName || id;
  const brandName = (id?: string | null) =>
    id ? brands.find((b) => b.id === id)?.name || '' : '';

  const resetForm = () => {
    setEditingId(null);
    setBrandId('');
    setItemName('');
    setSizeLabel('');
    setPrice('');
    setPurchasedAt('');
    setNotes('');
    setStatus('kept');
  };

  const startEdit = (p: Purchase) => {
    setEditingId(p.id);
    setMemberId(p.familyMemberId);
    setBrandId(p.brandId || '');
    setItemName(p.itemName);
    setCategory(p.category);
    setSizeLabel(p.sizeLabel || '');
    setPrice(p.price != null ? String(p.price) : '');
    setCurrency(p.currency || 'USD');
    setPurchasedAt(p.purchasedAt || '');
    setStatus(p.status || 'kept');
    setNotes(p.notes || '');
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
    if (!itemName.trim()) {
      setError('Product name is required.');
      return;
    }
    let parsedPrice: number | undefined;
    if (price.trim()) {
      const n = Number(price);
      if (!Number.isFinite(n) || n < 0) {
        setError('Price must be 0 or greater.');
        return;
      }
      parsedPrice = n;
    }
    if (purchasedAt.trim() && !/^\d{4}-\d{2}-\d{2}$/.test(purchasedAt.trim())) {
      setError('Date must be formatted as YYYY-MM-DD.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        brandId: brandId || undefined,
        itemName: itemName.trim(),
        category,
        sizeLabel: sizeLabel.trim() || undefined,
        price: parsedPrice,
        currency: currency.trim().toUpperCase() || 'USD',
        purchasedAt: purchasedAt.trim() || undefined,
        status,
        notes: notes.trim() || undefined,
      };
      if (editingId) {
        const updated = await updatePurchase(apiBaseUrl, editingId, payload, token);
        setPurchases((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        setSuccess('Purchase updated in PostgreSQL.');
      } else {
        const created = await createPurchase(
          apiBaseUrl,
          { familyMemberId: memberId, ...payload },
          token
        );
        setPurchases((prev) => [created, ...prev]);
        setSuccess('Purchase saved to PostgreSQL.');
      }
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save purchase');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    setSuccess(null);
    try {
      await deletePurchase(apiBaseUrl, id, token);
      setPurchases((prev) => prev.filter((p) => p.id !== id));
      if (editingId === id) resetForm();
      setConfirmDeleteId(null);
      setSuccess('Purchase deleted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete purchase');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Purchase History</Text>
          <Text style={styles.subtitle}>
            Track products, brands, sizes, prices, dates, and fit notes in PostgreSQL.
          </Text>
        </View>
        <Pressable style={styles.secondaryButton} onPress={loadAll}>
          <Text style={styles.secondaryButtonText}>↻ Refresh</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          {editingId ? 'Edit Purchase' : '+ Add Purchase'}
        </Text>
        {error && <View style={styles.errorBanner}><Text style={styles.bannerText}>{error}</Text></View>}
        {success && <View style={styles.successBanner}><Text style={styles.bannerText}>{success}</Text></View>}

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

        <Text style={styles.label}>Brand (optional)</Text>
        <View style={styles.chipRow}>
          <Pressable
            onPress={() => setBrandId('')}
            style={[styles.chip, brandId === '' && styles.chipActive]}
          >
            <Text style={[styles.chipText, brandId === '' && styles.chipTextActive]}>None</Text>
          </Pressable>
          {brands.map((b) => (
            <Pressable
              key={b.id}
              onPress={() => setBrandId(b.id)}
              style={[styles.chip, brandId === b.id && styles.chipActive]}
            >
              <Text style={[styles.chipText, brandId === b.id && styles.chipTextActive]}>
                {b.name}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.formGrid}>
          <View style={styles.field}>
            <Text style={styles.label}>Product Name *</Text>
            <TextInput style={styles.input} placeholder="e.g. Pegasus Running Shoes" placeholderTextColor={colors.placeholder} value={itemName} onChangeText={setItemName} />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Size</Text>
            <TextInput style={styles.input} placeholder="e.g. US 9, M" placeholderTextColor={colors.placeholder} value={sizeLabel} onChangeText={setSizeLabel} />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Price</Text>
            <TextInput style={styles.input} placeholder="e.g. 129.99" placeholderTextColor={colors.placeholder} keyboardType="numeric" value={price} onChangeText={setPrice} />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Currency</Text>
            <TextInput style={styles.input} placeholder="USD, INR..." placeholderTextColor={colors.placeholder} value={currency} onChangeText={setCurrency} />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Purchase Date</Text>
            <TextInput style={styles.input} placeholder="YYYY-MM-DD" placeholderTextColor={colors.placeholder} value={purchasedAt} onChangeText={setPurchasedAt} />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Notes (optional)</Text>
            <TextInput style={styles.input} placeholder="e.g. Fits comfortably" placeholderTextColor={colors.placeholder} value={notes} onChangeText={setNotes} />
          </View>
        </View>

        <Text style={styles.label}>Category</Text>
        <View style={styles.chipRow}>
          {CATEGORIES.map((c) => (
            <Pressable key={c} onPress={() => setCategory(c)} style={[styles.chip, category === c && styles.chipActive]}>
              <Text style={[styles.chipText, category === c && styles.chipTextActive]}>{c}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>Status</Text>
        <View style={styles.chipRow}>
          {STATUSES.map((s) => (
            <Pressable key={s} onPress={() => setStatus(s)} style={[styles.chip, status === s && styles.chipActive]}>
              <Text style={[styles.chipText, status === s && styles.chipTextActive]}>{s}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.actionRow}>
          <Pressable style={[styles.button, saving && styles.disabledBtn]} disabled={saving} onPress={handleSave}>
            <Text style={styles.buttonText}>{saving ? 'Saving...' : editingId ? 'Update Purchase' : 'Save Purchase'}</Text>
          </Pressable>
          {editingId && (
            <Pressable style={styles.secondaryButton} onPress={resetForm}>
              <Text style={styles.secondaryButtonText}>Cancel Edit</Text>
            </Pressable>
          )}
        </View>
      </View>

      {loading && <ActivityIndicator size="small" color={colors.teal} />}
      {!loading && purchases.length === 0 && (
        <View style={styles.emptyCard}><Text style={styles.emptyTitle}>No purchases recorded yet</Text></View>
      )}

      {purchases.map((p) => {
        const confirming = confirmDeleteId === p.id;
        const bName = brandName(p.brandId);
        return (
          <View key={p.id} style={styles.itemCard}>
            <View style={{ flex: 1, minWidth: 200, gap: 3 }}>
              <Text style={styles.itemTitle}>
                {p.itemName}
                {bName ? ` (${bName})` : ''}
              </Text>
              <Text style={styles.itemMeta}>
                {memberName(p.familyMemberId)} • {p.category}
                {p.sizeLabel ? ` • Size ${p.sizeLabel}` : ''}
                {p.price != null ? ` • ${p.currency} ${p.price.toFixed(2)}` : ''}
                {` • ${p.purchasedAt}`}
              </Text>
              {p.notes && <Text style={styles.notes}>{p.notes}</Text>}
            </View>
            <View style={styles.statusBadge}>
              <Text style={styles.statusText}>{p.status.toUpperCase()}</Text>
            </View>
            {!confirming ? (
              <View style={styles.actionRow}>
                <Pressable style={styles.secondaryButton} onPress={() => startEdit(p)}>
                  <Text style={styles.secondaryButtonText}>Edit</Text>
                </Pressable>
                <Pressable style={styles.deleteButton} onPress={() => setConfirmDeleteId(p.id)}>
                  <Text style={styles.deleteText}>Delete</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.actionRow}>
                <Pressable style={styles.confirmYesBtn} onPress={() => handleDelete(p.id)}>
                  <Text style={styles.confirmYesText}>Confirm Delete</Text>
                </Pressable>
                <Pressable style={styles.secondaryButton} onPress={() => setConfirmDeleteId(null)}>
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
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: spacing.sm },
  title: { fontSize: 26, fontWeight: '600', color: colors.navy },
  subtitle: { fontSize: 14, color: colors.textSecondary },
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
  field: { flex: 1, minWidth: 180, gap: 4 },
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
  chip: { paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radii.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.cream },
  chipActive: { backgroundColor: colors.navy, borderColor: colors.navy },
  chipText: { fontSize: 12, fontWeight: '500', color: colors.navy },
  chipTextActive: { color: colors.mint, fontWeight: '600' },
  actionRow: { flexDirection: 'row', gap: spacing.xs, flexWrap: 'wrap', alignItems: 'center' },
  button: { backgroundColor: colors.teal, paddingHorizontal: spacing.xl, paddingVertical: 10, borderRadius: radii.sm, marginTop: spacing.xs },
  disabledBtn: { opacity: 0.65 },
  buttonText: { color: colors.white, fontWeight: '500', fontSize: 14 },
  secondaryButton: { backgroundColor: colors.cream, borderWidth: 1.5, borderColor: colors.navy, paddingHorizontal: spacing.md, paddingVertical: 7, borderRadius: radii.sm },
  secondaryButtonText: { color: colors.navy, fontWeight: '500', fontSize: 13 },
  errorBanner: { backgroundColor: colors.softCoralBg, borderWidth: 1.5, borderColor: colors.coral, borderRadius: radii.sm, padding: spacing.md },
  successBanner: { backgroundColor: colors.softMintBg, borderWidth: 1.5, borderColor: colors.teal, borderRadius: radii.sm, padding: spacing.md },
  bannerText: { color: colors.navy, fontSize: 13, fontWeight: '500' },
  emptyCard: { backgroundColor: colors.white, borderRadius: radii.md, padding: spacing.xl, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center' },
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
    borderLeftColor: colors.coral,
  },
  itemTitle: { fontSize: 16, fontWeight: '500', color: colors.navy },
  itemMeta: { fontSize: 13, color: colors.textSecondary },
  notes: { fontSize: 13, color: colors.textMuted },
  statusBadge: { backgroundColor: colors.mint, paddingHorizontal: spacing.md, paddingVertical: 4, borderRadius: radii.pill },
  statusText: { color: colors.navy, fontSize: 11, fontWeight: '600' },
  deleteButton: { paddingHorizontal: spacing.md, paddingVertical: 7, borderRadius: radii.sm, borderWidth: 1, borderColor: colors.coral, backgroundColor: colors.softCoralBg },
  deleteText: { color: colors.navy, fontSize: 12, fontWeight: '500' },
  confirmYesBtn: { paddingHorizontal: spacing.md, paddingVertical: 7, borderRadius: radii.sm, backgroundColor: colors.coral },
  confirmYesText: { color: colors.navy, fontSize: 12, fontWeight: '600' },
});
