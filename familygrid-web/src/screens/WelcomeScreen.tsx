import React from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native-web';
import { colors, radii, spacing } from '../theme/palette';

interface WelcomeScreenProps {
  onGetStarted: () => void;
  onLogin: () => void;
}

const HIGHLIGHTS = [
  { title: 'Family Members', desc: 'Keep everyone’s profiles organized together.' },
  { title: 'Brand Sizes', desc: 'Remember exact fits across every favorite brand.' },
  { title: 'Measurements', desc: 'Save up-to-date sizes for shoes and clothing.' },
  { title: 'Purchases & Notes', desc: 'Track what worked and avoid wrong sizes.' },
];

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  onGetStarted,
  onLogin,
}) => {
  return (
    <ScrollView contentContainerStyle={styles.scrollContent}>
      <View style={styles.container}>
        {/* Top bar */}
        <View style={styles.topBar}>
          <View style={styles.logoRow}>
            <View style={styles.logoMark}>
              <View style={styles.logoGrid}>
                <View style={[styles.gridDot, { backgroundColor: colors.navy }]} />
                <View style={[styles.gridDot, { backgroundColor: colors.mint }]} />
                <View style={[styles.gridDot, { backgroundColor: colors.cream }]} />
                <View style={[styles.gridDot, { backgroundColor: colors.navy }]} />
              </View>
            </View>
            <View style={styles.wordmarkWrap}>
              <Text style={styles.brandName}>FamilyGrid</Text>
              <Text style={styles.brandTag}>Smart family sizing & care</Text>
            </View>
          </View>

          <Pressable style={styles.headerLoginBtn} onPress={onLogin}>
            <Text style={styles.headerLoginText}>Login</Text>
          </Pressable>
        </View>

        {/* Hero section */}
        <View style={styles.heroCard}>
          <View style={styles.eyebrowPill}>
            <Text style={styles.eyebrowText}>ONE PLACE FOR YOUR WHOLE FAMILY</Text>
          </View>

          <Text style={styles.heroTitle}>
            Every size, measurement, and family note — always within reach.
          </Text>

          <Text style={styles.heroDescription}>
            FamilyGrid helps you organize family member profiles, body measurements,
            brand-specific sizes, purchase history, and fit notes securely with your
            own account. No more guessing sizes while shopping.
          </Text>

          <View style={styles.ctaRow}>
            <Pressable style={styles.primaryBtn} onPress={onGetStarted}>
              <Text style={styles.primaryBtnText}>Get Started</Text>
            </Pressable>
            <Pressable style={styles.secondaryBtn} onPress={onLogin}>
              <Text style={styles.secondaryBtnText}>Login to Account</Text>
            </Pressable>
          </View>
        </View>

        {/* Highlights grid */}
        <View style={styles.grid}>
          {HIGHLIGHTS.map((item) => (
            <View key={item.title} style={styles.featureCard}>
              <View style={styles.featureDot} />
              <Text style={styles.featureTitle}>{item.title}</Text>
              <Text style={styles.featureDesc}>{item.desc}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.footer}>
          FamilyGrid • Securely powered by Kotlin & PostgreSQL
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    backgroundColor: colors.cream,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    width: '100%',
    maxWidth: 1040,
    gap: spacing.xl,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flexShrink: 1,
  },
  logoMark: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    backgroundColor: colors.coral,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoGrid: {
    width: 24,
    height: 24,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    alignContent: 'center',
    justifyContent: 'center',
  },
  gridDot: {
    width: 9,
    height: 9,
    borderRadius: 3,
  },
  wordmarkWrap: {
    flexShrink: 1,
  },
  brandName: {
    color: colors.navy,
    fontSize: 22,
    fontWeight: '600',
    lineHeight: 26,
  },
  brandTag: {
    color: colors.teal,
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 16,
  },
  headerLoginBtn: {
    paddingHorizontal: spacing.xl,
    paddingVertical: 10,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.navy,
    backgroundColor: colors.white,
  },
  headerLoginText: {
    color: colors.navy,
    fontSize: 14,
    fontWeight: '600',
  },
  heroCard: {
    backgroundColor: colors.navy,
    borderRadius: radii.lg,
    padding: spacing.xxl,
    gap: spacing.lg,
    borderLeftWidth: 6,
    borderLeftColor: colors.coral,
  },
  eyebrowPill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.mint,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  eyebrowText: {
    color: colors.navy,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.6,
  },
  heroTitle: {
    color: colors.cream,
    fontSize: 32,
    fontWeight: '600',
    lineHeight: 40,
    flexShrink: 1,
  },
  heroDescription: {
    color: colors.cream,
    fontSize: 15,
    fontWeight: '400',
    lineHeight: 24,
    maxWidth: 740,
    flexShrink: 1,
  },
  ctaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    paddingTop: spacing.xs,
  },
  primaryBtn: {
    backgroundColor: colors.teal,
    paddingHorizontal: 26,
    paddingVertical: 13,
    borderRadius: radii.sm,
    borderWidth: 1.5,
    borderColor: colors.mint,
  },
  primaryBtnText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '600',
  },
  secondaryBtn: {
    backgroundColor: colors.cream,
    paddingHorizontal: 24,
    paddingVertical: 13,
    borderRadius: radii.sm,
  },
  secondaryBtnText: {
    color: colors.navy,
    fontSize: 15,
    fontWeight: '600',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  featureCard: {
    flex: 1,
    minWidth: 210,
    backgroundColor: colors.white,
    borderRadius: radii.md,
    padding: spacing.lg,
    gap: spacing.xs,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderTopWidth: 4,
    borderTopColor: colors.teal,
  },
  featureDot: {
    width: 10,
    height: 10,
    borderRadius: radii.pill,
    backgroundColor: colors.coral,
    marginBottom: 4,
  },
  featureTitle: {
    color: colors.navy,
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22,
  },
  featureDesc: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '400',
    lineHeight: 20,
    flexShrink: 1,
  },
  footer: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '400',
    textAlign: 'center',
    paddingTop: spacing.xs,
  },
});
