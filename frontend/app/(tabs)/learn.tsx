import { LinearGradient } from "expo-linear-gradient";
import { ReactNode } from "react";
import { Platform, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { usesNativeTabs } from "@/src/navigation";
import { hgwGuide } from "@/src/seximal/hgw/hgw-guide";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

function Card({ title, children, testID }: { title: string; children: ReactNode; testID?: string }) {
  const styles = useStyles();
  return (
    <View style={styles.card} testID={testID}>
      <Text style={styles.cardTitle}>{title}</Text>
      {children}
    </View>
  );
}

function Row({ a, b, c, head }: { a: string; b: string; c?: string; head?: boolean }) {
  const styles = useStyles();
  return (
    <View style={[styles.row, head && styles.rowHead]}>
      <Text style={[styles.cellA, head && styles.cellHead]}>{a}</Text>
      <Text style={[styles.cellB, head && styles.cellHead]}>{b}</Text>
      {c !== undefined ? <Text style={[styles.cellC, head && styles.cellHead]}>{c}</Text> : null}
    </View>
  );
}

export default function LearnScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomChrome = usesNativeTabs ? insets.bottom : 0;

  return (
    <View style={styles.screen} testID="learn-screen">
      <ScrollView contentContainerStyle={{ paddingBottom: bottomChrome + spacing.lg }}>
        <View style={styles.hero}>
          <LinearGradient colors={[colors.brandTertiary, colors.surfaceSecondary]} style={styles.heroImage} />
          <LinearGradient colors={["transparent", colors.scrim, colors.surface]} style={styles.heroScrim} />
          <View style={[styles.heroText, { paddingTop: insets.top + spacing.lg }]}>
            <Text style={styles.heroKicker}>LEARN</Text>
            <Text style={styles.heroTitle} testID="learn-header-title">
              Siximal HGW
            </Text>
            <Text style={styles.heroSub}>Counting, measuring and telling time in base six.</Text>
          </View>
        </View>

        <View style={styles.body}>
          {Platform.OS === "web" ? (
            <Card title="Use Siximal offline" testID="learn-card-install">
              <Text style={styles.p}>
                On iPhone, open this site in Safari, tap Share, then Add to Home Screen.
                Enable Open as Web App if offered, then tap Add.
              </Text>
              <Text style={styles.p}>
                Once the app has loaded online, you can reopen it without a connection.
                On other devices, use your browser’s Install app option.
              </Text>
            </Card>
          ) : null}
          {hgwGuide.map((section) => (
            <Card key={section.id} title={section.title} testID={`learn-card-${section.id}`}>
              {section.paragraphs.map((paragraph) => <Text key={paragraph} style={styles.p}>{paragraph}</Text>)}
              {section.table ? (
                <ScrollView horizontal>
                  <View accessibilityLabel={section.table.title}>
                    {[section.table.columns, ...section.table.rows].map((row, index) => (
                      <View key={index} style={[styles.row, index === 0 && styles.rowHead]}>
                        {row.map((cell, column) => (
                          <Text key={column} style={[styles.tableCell, index === 0 && styles.cellHead]}>{cell}</Text>
                        ))}
                      </View>
                    ))}
                  </View>
                </ScrollView>
              ) : null}
            </Card>
          ))}

          <Card title="Number base cheatsheet" testID="learn-card-bases">
            <Row a="Base" b="Digits" c="Example (dec 100)" head />
            <Row a="Siximal (6)" b="0–5" c="244" />
            <Row a="Decimal (10)" b="0–9" c="100" />
            <Row a="Dozenal (12)" b="0–9 X E" c="84" />
            <Row a="Binary (2)" b="0–1" c="1100100" />
            <Row a="Hexadecimal (16)" b="0–9 A–F" c="64" />
          </Card>
        </View>
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  tableCell: { width: 140, paddingRight: spacing.sm, color: colors.onSurface, fontFamily: fonts.text },
  screen: { flex: 1, backgroundColor: colors.surface },
  hero: { height: 280, justifyContent: "flex-end" },
  heroImage: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  heroScrim: { position: "absolute", left: 0, right: 0, bottom: 0, height: 200 },
  heroText: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md, gap: spacing.xs },
  heroKicker: { fontFamily: fonts.textSemiBold, fontSize: 12, color: colors.brand, letterSpacing: 2 },
  heroTitle: { fontFamily: fonts.display, fontSize: 56, lineHeight: 60, color: colors.onSurface },
  heroSub: { fontFamily: fonts.text, fontSize: 15, color: colors.muted },
  body: { paddingHorizontal: spacing.lg, gap: spacing.md, paddingTop: spacing.sm },
  card: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm },
  cardTitle: { fontFamily: fonts.display, fontSize: 24, color: colors.brandSecondary, marginBottom: spacing.xs },
  p: { fontFamily: fonts.text, fontSize: 15, lineHeight: 22, color: colors.onSurfaceSecondary },
  row: { flexDirection: "row", alignItems: "center", minHeight: 36, borderBottomWidth: 1, borderBottomColor: colors.divider, gap: spacing.sm },
  rowHead: { borderBottomColor: colors.borderStrong },
  cellA: { flex: 1.2, fontFamily: fonts.textMedium, fontSize: 14, color: colors.onSurfaceSecondary },
  cellB: { flex: 1, fontFamily: fonts.displayMedium, fontSize: 18, color: colors.brandSecondary },
  cellC: { flex: 1.1, fontFamily: fonts.text, fontSize: 14, color: colors.muted, textAlign: "right" },
  unitQuantity: { flex: 1, fontFamily: fonts.textMedium, fontSize: 12, color: colors.onSurfaceSecondary },
  unitName: { flex: 1, fontFamily: fonts.displayMedium, fontSize: 14, color: colors.brandSecondary },
  unitConversion: { flex: 1.15, fontFamily: fonts.text, fontSize: 12, color: colors.muted, textAlign: "right" },
  cellHead: { fontFamily: fonts.textSemiBold, fontSize: 11, color: colors.muted, letterSpacing: 1 },
}));
