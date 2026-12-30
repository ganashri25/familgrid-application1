import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable } from 'react-native-web';
import { colors, radii, spacing } from '../theme/palette';

interface SettingsScreenProps {
  apiBaseUrl: string;
  onChangeApiBaseUrl: (nextUrl: string) => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  apiBaseUrl,
  onChangeApiBaseUrl,
}) => {
  const [draftUrl, setDraftUrl] = useState(apiBaseUrl);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    const cleaned = draftUrl.trim().replace(/\/+$/, '');
    if (!cleaned) return;
    onChangeApiBaseUrl(cleaned);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Settings</Text>
      <Text style={styles.subtitle}>Configure where FamilyGrid Web connects for API data.</Text>

      <View style={styles.card}>
        <Text style={styles.label}>Kotlin Backend Base URL</Text>
        <TextInput
          style={styles.input}
          value={draftUrl}
          onChangeText={setDraftUrl}
          placeholder="http://localhost:8080"
          placeholderTextColor={colors.placeholder}
        />
        <View style={styles.actionRow}>
          <Pressable style={styles.button} onPress={handleSave}>
            <Text style={styles.buttonText}>Save API URL</Text>
          </Pressable>
          {saved && (
            <View style={styles.savedBadge}>
              <Text style={styles.savedText}>✓ Saved!</Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: spacing.md },
  title: { fontSize: 26, fontWeight: '800', color: colors.navy },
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
  label: { fontSize: 15, fontWeight: '800', color: colors.navy },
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
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  button: {
    alignSelf: 'flex-start',
    backgroundColor: colors.teal,
    paddingHorizontal: spacing.xl,
    paddingVertical: 11,
    borderRadius: radii.sm,
  },
  buttonText: { color: colors.white, fontWeight: '700', fontSize: 14 },
  savedBadge: {
    backgroundColor: colors.mint,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  savedText: { color: colors.navy, fontWeight: '800', fontSize: 13 },
});
