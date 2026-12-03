import Ionicons from "@react-native-vector-icons/ionicons";
import { useEffect, useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";

import { formatBase, formatDecimal, parseBase } from "@/src/seximal/base";
import { CATEGORIES, NO_PREFIX, PREFIXES, Prefix, Unit, convertValue, supportsPrefixes, unitLabel, unitSymbol } from "@/src/seximal/units";
import type { TemperatureMode } from "@/src/seximal/hgw/units";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";
import { haptics } from "@/src/utils/haptics";

type Side = "from" | "to";
type InputBase = 6 | 10;
type UnitGroup = "Siximal" | "Metric & SI" | "US & Imperial" | "Other";

const IMPERIAL_IDS = new Set([
  "in", "ft", "yd", "mi", "in2", "ft2", "yd2", "acre", "mi2", "floz", "tsp", "tbsp", "cup", "pt", "qt", "gal",
  "in3", "ft3", "yd3", "mph", "fps", "oz", "lb", "st", "short-ton", "lbf", "ozf", "kip", "psi", "inhg", "f", "r", "hp", "btuh", "ftlbs", "btu", "ftlb", "mikwh",
]);

function groupFor(unit: Unit): UnitGroup {
  if (unit.seximal) return "Siximal";
  if (IMPERIAL_IDS.has(unit.id)) return "US & Imperial";
  if (["day", "week", "yr", "nmi", "kn", "mach", "g", "atm", "torr", "rpm", "bpm"].includes(unit.id)) return "Other";
  return "Metric & SI";
}

const preferredBase = (unit: Unit): InputBase => unit.seximal ? 6 : 10;

export function UnitConverter({ bottomPadding, onEditingChange }: { bottomPadding: number; onEditingChange?: (editing: boolean) => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const [catId, setCatId] = useState("length");
  const category = useMemo(() => CATEGORIES.find((c) => c.id === catId) ?? CATEGORIES[0], [catId]);
  const [fromUnitId, setFromUnitId] = useState("m");
  const [toUnitId, setToUnitId] = useState("ft");
  const [fromPrefix, setFromPrefix] = useState<Prefix>(NO_PREFIX);
  const [toPrefix, setToPrefix] = useState<Prefix>(NO_PREFIX);
  const [inputSide, setInputSide] = useState<Side>("from");
  const [inputBase, setInputBase] = useState<InputBase>(10);
  const [raw, setRaw] = useState("1");
  const [dimensionsOpen, setDimensionsOpen] = useState(false);
  const [unitPicker, setUnitPicker] = useState<Side | null>(null);
  const [prefixPicker, setPrefixPicker] = useState<Side | null>(null);
  const [editing, setEditing] = useState(false);
  const [temperatureMode, setTemperatureMode] = useState<TemperatureMode>("reading");

  const fromUnit = category.units.find((u) => u.id === fromUnitId) ?? category.units[0];
  const toUnit = category.units.find((u) => u.id === toUnitId) ?? category.units[1];
  const entered = parseBase(raw || "0", inputBase) ?? 0;
  let fromValue: number | null = inputSide === "from" ? entered : null;
  let toValue: number | null = inputSide === "to" ? entered : null;
  let error = "";
  try {
    if (inputSide === "from")
      toValue = convertValue(entered, fromUnit, fromPrefix, toUnit, toPrefix, temperatureMode);
    else
      fromValue = convertValue(entered, toUnit, toPrefix, fromUnit, fromPrefix, temperatureMode);
  } catch (cause) {
    error = cause instanceof Error ? cause.message : "This conversion is unavailable.";
  }

  useEffect(() => {
    onEditingChange?.(editing);
    return () => onEditingChange?.(false);
  }, [editing, onEditingChange]);

  const selectCategory = (id: string) => {
    const next = CATEGORIES.find((c) => c.id === id)!;
    setCatId(id);
    setFromUnitId(next.units[0].id);
    setToUnitId(next.units[1].id);
    setFromPrefix(NO_PREFIX);
    setToPrefix(NO_PREFIX);
    setInputSide("from");
    setInputBase(preferredBase(next.units[0]));
    setRaw("1");
    setDimensionsOpen(false);
  };

  const startEditing = (side: Side) => {
    const value = side === "from" ? fromValue : toValue;
    const base = preferredBase(side === "from" ? fromUnit : toUnit);
    setInputSide(side);
    setInputBase(base);
    setRaw(value === null ? "" : formatBase(value, base, 10));
    setEditing(true);
  };

  const toggleBase = () => {
    const next: InputBase = inputBase === 6 ? 10 : 6;
    setRaw(entered === 0 ? "" : formatBase(entered, next, 6));
    setInputBase(next);
    haptics.selection();
  };

  const keyPress = (key: string) => {
    haptics.selection();
    if (key === "clear") return setRaw("");
    if (key === "back") return setRaw((value) => value.slice(0, -1));
    if (key === "done") return setEditing(false);
    setRaw((value) => {
      if (key === "±") return value.startsWith("-") ? value.slice(1) : "-" + value;
      if (key === "." && value.includes(".")) return value;
      if (value.replace("-", "").length >= 14) return value;
      if (key !== "." && value === "0") return key;
      if (key !== "." && value === "-0") return "-" + key;
      return value + key;
    });
  };

  const swap = () => {
    setFromUnitId(toUnit.id);
    setToUnitId(fromUnit.id);
    setFromPrefix(toPrefix);
    setToPrefix(fromPrefix);
    setInputSide(inputSide === "from" ? "to" : "from");
    haptics.light();
  };

  const panel = (side: Side) => {
    const unit = side === "from" ? fromUnit : toUnit;
    const prefix = side === "from" ? fromPrefix : toPrefix;
    const value = side === "from" ? fromValue : toValue;
    const active = side === inputSide;
    const primaryBase = active && editing ? inputBase : preferredBase(unit);
    const displayed = active && editing ? raw || "0" : value === null ? "—" : formatBase(value, primaryBase, 10);
    return (
      <View style={[styles.valuePanel, active && styles.valuePanelActive]} testID={`convert-${side}-block`}>
        <View style={styles.panelTop}>
          <Pressable style={styles.unitButton} onPress={() => setUnitPicker(side)} testID={`convert-${side}-unit-button`}>
            <View style={styles.unitIcon}><Text style={styles.unitIconText}>{unitSymbol(unit, prefix)}</Text></View>
            <View style={styles.unitCopy}>
              <Text style={styles.unitName} testID={`convert-${side}-unit-name`}>{unitLabel(unit, prefix)}</Text>
            </View>
            <Ionicons name="chevron-down" size={19} color={colors.brandSecondary} />
          </Pressable>
          {supportsPrefixes(unit) ? <Pressable style={styles.prefixButton} onPress={() => setPrefixPicker(side)} testID={`convert-${side}-prefix-button`}>
            <Text style={styles.prefixButtonText}>{prefix.name || "base"}</Text>
            <Ionicons name="layers-outline" size={15} color={colors.brandSecondary} />
          </Pressable> : null}
        </View>
        <Pressable style={styles.numberButton} onPress={() => startEditing(side)} testID={`convert-${side}-value`}>
          <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.value, active && styles.valueActive]}>{displayed}</Text>
          <Text style={styles.symbol}>{unit.temperature && temperatureMode === "interval" ? "Δ" : ""}{unitSymbol(unit, prefix)}</Text>
        </Pressable>
        <Text style={styles.altValue} testID={`convert-${side}-alt`}>
          {value === null ? "" : primaryBase === 6 ? `${formatDecimal(value, 8)} decimal` : `${formatBase(value, 6, 10)} siximal`}
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.root}>
      {!editing ? <Pressable style={styles.dimensionHeader} onPress={() => setDimensionsOpen(true)} testID="convert-dimension-button">
        <View style={styles.dimensionIcon}><Ionicons name={category.icon as any} size={24} color={colors.onBrand} /></View>
        <View style={{ flex: 1 }}><Text style={styles.dimensionOverline}>DIMENSION</Text><Text style={styles.dimensionTitle}>{category.name}</Text></View>
        <Text style={styles.changeText}>Change</Text><Ionicons name="chevron-down" size={20} color={colors.brandSecondary} />
      </Pressable> : null}

      <ScrollView scrollEnabled={!editing} style={styles.scroll} contentContainerStyle={[styles.content, editing && styles.editingContent, { paddingBottom: editing ? spacing.sm : bottomPadding + spacing.lg }]}>
        {category.id === "temp" ? <Pressable accessibilityRole="button" onPress={() => setTemperatureMode(temperatureMode === "reading" ? "interval" : "reading")} style={styles.prefixButton}>
          <Text style={styles.prefixButtonText}>{temperatureMode === "reading" ? "Temperature reading" : "Temperature difference"} · Switch</Text>
        </Pressable> : null}
        {panel("from")}
        <View style={styles.swapWrap}>
          <View style={styles.line} />
          <Pressable onPress={swap} style={styles.swap} testID="convert-swap-button"><Ionicons name="swap-vertical" size={22} color={colors.onBrand} /></Pressable>
          <View style={styles.line} />
        </View>
        {panel("to")}
        {error ? <Text accessibilityRole="alert" style={styles.valueActive}>{error}</Text> : null}
      </ScrollView>

      {editing ? <ConversionKeypad base={inputBase} bottomPadding={bottomPadding} onToggleBase={toggleBase} onPress={keyPress} /> : null}
      <DimensionModal visible={dimensionsOpen} selected={catId} onClose={() => setDimensionsOpen(false)} onSelect={selectCategory} />
      <UnitModal side={unitPicker} units={category.units} selected={unitPicker === "from" ? fromUnit.id : toUnit.id} onClose={() => setUnitPicker(null)} onSelect={(unit) => {
        if (unitPicker === "from") {
          setFromUnitId(unit.id);
          if (!supportsPrefixes(unit)) setFromPrefix(NO_PREFIX);
        } else {
          setToUnitId(unit.id);
          if (!supportsPrefixes(unit)) setToPrefix(NO_PREFIX);
        }
        if (unitPicker === inputSide) {
          const base = preferredBase(unit);
          setRaw(formatBase(entered, base, 6));
          setInputBase(base);
        }
        setUnitPicker(null);
      }} />
      <PrefixModal side={prefixPicker} selected={prefixPicker === "from" ? fromPrefix : toPrefix} onClose={() => setPrefixPicker(null)} onSelect={(prefix) => {
        if (prefixPicker === "from") setFromPrefix(prefix); else setToPrefix(prefix);
        setPrefixPicker(null);
      }} />
    </View>
  );
}

function ConversionKeypad({ base, bottomPadding, onToggleBase, onPress }: { base: InputBase; bottomPadding: number; onToggleBase: () => void; onPress: (key: string) => void }) {
  const styles = useStyles();
  const digits = base === 6 ? [["1", "2", "3"], ["4", "5", "."], ["±", "0"]] : [["7", "8", "9"], ["4", "5", "6"], ["1", "2", "3"], ["±", "0", "."]];
  return <View style={[styles.keypad, { paddingBottom: Math.max(spacing.md, bottomPadding) }]} testID="convert-keypad">
    <View style={styles.keypadTop}><Text style={styles.keypadTitle}>ENTER VALUE</Text><Pressable onPress={onToggleBase} style={styles.baseButton} testID="convert-input-base-toggle"><Text style={styles.baseText}>{base === 6 ? "BASE 6 · SIXIMAL" : "BASE 10 · DECIMAL"}</Text><Ionicons name="repeat" size={16} style={styles.baseText} /></Pressable></View>
    <View style={styles.keysBody}><View style={styles.digitGrid}>{digits.map((row, i) => <View style={styles.keyRow} key={i}>{row.map((key) => <Pressable key={key} onPress={() => onPress(key)} style={({ pressed }) => [styles.key, pressed && styles.pressed]} accessibilityLabel={key === "±" ? "Toggle sign" : undefined} testID={`convert-key-${key === "." ? "point" : key === "±" ? "negate" : key}`}><Text style={styles.keyText}>{key}</Text></Pressable>)}</View>)}</View>
      <View style={styles.actionColumn}><Pressable style={styles.actionKey} onPress={() => onPress("back")} testID="convert-key-backspace"><Ionicons name="backspace-outline" size={25} style={styles.actionText} /></Pressable><Pressable style={styles.actionKey} onPress={() => onPress("clear")} testID="convert-key-clear"><Text style={styles.actionText}>C</Text></Pressable><Pressable style={styles.doneKey} onPress={() => onPress("done")} testID="convert-key-done"><Ionicons name="checkmark" size={26} style={styles.doneText} /><Text style={styles.doneText}>OK</Text></Pressable></View>
    </View>
  </View>;
}

function DimensionModal({ visible, selected, onClose, onSelect }: { visible: boolean; selected: string; onClose: () => void; onSelect: (id: string) => void }) {
  const styles = useStyles(); const { colors } = useTheme();
  return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}><View style={styles.modalRoot}><Pressable style={styles.scrim} onPress={onClose} /><View style={styles.sheet}>
    <View style={styles.sheetHead}><View><Text style={styles.sheetEyebrow}>CONVERT</Text><Text style={styles.sheetTitle}>Choose a dimension</Text></View><Pressable style={styles.close} onPress={onClose}><Ionicons name="close" size={23} color={colors.onSurface} /></Pressable></View>
    <ScrollView contentContainerStyle={styles.dimensionGrid}>{CATEGORIES.map((cat) => <Pressable key={cat.id} testID={`convert-category-${cat.id}`} onPress={() => onSelect(cat.id)} style={[styles.dimensionCard, selected === cat.id && styles.dimensionCardActive]}><View style={[styles.categoryIcon, selected === cat.id && styles.categoryIconActive]}><Ionicons name={cat.icon as any} size={25} color={selected === cat.id ? colors.onBrand : colors.brandSecondary} /></View><Text style={[styles.categoryName, selected === cat.id && styles.categoryNameActive]}>{cat.name}</Text>{selected === cat.id ? <Ionicons name="checkmark-circle" size={18} color={colors.brand} /> : null}</Pressable>)}</ScrollView>
  </View></View></Modal>;
}

function UnitModal({ side, units, selected, onClose, onSelect }: { side: Side | null; units: Unit[]; selected: string; onClose: () => void; onSelect: (unit: Unit) => void }) {
  const styles = useStyles(); const { colors } = useTheme();
  const groups: UnitGroup[] = ["Siximal", "Metric & SI", "US & Imperial", "Other"];
  return <Modal visible={side !== null} transparent animationType="slide" onRequestClose={onClose}><View style={styles.modalRoot}><Pressable style={styles.scrim} onPress={onClose} /><View style={styles.sheet}>
    <View style={styles.sheetHead}><View><Text style={styles.sheetEyebrow}>UNIT</Text><Text style={styles.sheetTitle}>Choose a unit</Text></View><Pressable style={styles.close} onPress={onClose}><Ionicons name="close" size={23} color={colors.onSurface} /></Pressable></View>
    <ScrollView contentContainerStyle={styles.unitList}>{groups.map((group) => { const choices = units.filter((unit) => groupFor(unit) === group); if (!choices.length) return null; return <View key={group} style={styles.group}><View style={styles.groupHead}><Ionicons name={group === "Siximal" ? "sparkles" : group === "Metric & SI" ? "globe-outline" : group === "US & Imperial" ? "flag-outline" : "apps-outline"} size={17} color={colors.brandSecondary} /><Text style={styles.groupTitle}>{group}</Text></View><View style={styles.unitChips}>{choices.map((unit) => <Pressable key={unit.id} testID={`convert-${side}-unit-option-${unit.id}`} onPress={() => onSelect(unit)} style={[styles.unitChip, selected === unit.id && styles.unitChipActive]}><Text style={[styles.unitChipName, selected === unit.id && styles.unitChipNameActive]}>{unit.name}{unit.kind === "extension" ? " (app extension)" : ""}</Text><Text style={styles.unitChipSymbol}>{unit.symbol}</Text></Pressable>)}</View></View>; })}</ScrollView>
  </View></View></Modal>;
}

function PrefixModal({ side, selected, onClose, onSelect }: { side: Side | null; selected: Prefix; onClose: () => void; onSelect: (prefix: Prefix) => void }) {
  const styles = useStyles(); const { colors } = useTheme();
  return <Modal visible={side !== null} transparent animationType="slide" onRequestClose={onClose}><View style={styles.modalRoot}><Pressable style={styles.scrim} onPress={onClose} /><View style={styles.sheet}>
    <View style={styles.sheetHead}><View><Text style={styles.sheetEyebrow}>SIXIMAL MAGNITUDE</Text><Text style={styles.sheetTitle}>Choose an order</Text></View><Pressable style={styles.close} onPress={onClose}><Ionicons name="close" size={23} color={colors.onSurface} /></Pressable></View>
    <ScrollView contentContainerStyle={styles.prefixList}>{PREFIXES.map((prefix) => <Pressable key={prefix.power} testID={`convert-${side}-prefix-option-${prefix.power}`} onPress={() => onSelect(prefix)} style={[styles.prefixChip, selected.power === prefix.power && styles.unitChipActive]}>
      <Text style={[styles.unitChipName, selected.power === prefix.power && styles.unitChipNameActive]}>{prefix.name || "base unit"}</Text><Text style={styles.unitChipSymbol}>{prefix.label}</Text>
    </Pressable>)}</ScrollView>
  </View></View></Modal>;
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1 }, scroll: { flex: 1 }, content: { padding: spacing.lg }, editingContent: { paddingTop: spacing.sm, paddingHorizontal: spacing.md, justifyContent: "center", flexGrow: 1 },
  dimensionHeader: { marginHorizontal: spacing.lg, marginBottom: spacing.sm, minHeight: 70, padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.borderStrong, flexDirection: "row", alignItems: "center", gap: spacing.md },
  dimensionIcon: { width: 44, height: 44, borderRadius: radius.md, backgroundColor: colors.brand, alignItems: "center", justifyContent: "center" }, dimensionOverline: { color: colors.muted, fontFamily: fonts.textSemiBold, fontSize: 10, letterSpacing: 1.5 }, dimensionTitle: { color: colors.onSurface, fontFamily: fonts.display, fontSize: 27 }, changeText: { color: colors.brandSecondary, fontFamily: fonts.textSemiBold, fontSize: 12 },
  valuePanel: { borderRadius: radius.lg, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, padding: spacing.md }, valuePanelActive: { borderColor: colors.brandPrimary }, panelTop: { flexDirection: "row", alignItems: "center", gap: spacing.sm }, unitButton: { flex: 1, flexDirection: "row", alignItems: "center", gap: spacing.sm }, unitIcon: { minWidth: 42, height: 34, paddingHorizontal: 7, borderRadius: radius.sm, backgroundColor: colors.surfaceTertiary, justifyContent: "center", alignItems: "center" }, unitIconText: { color: colors.brandSecondary, fontFamily: fonts.display, fontSize: 18 }, unitCopy: { flex: 1 }, unitName: { color: colors.onSurfaceSecondary, fontFamily: fonts.textSemiBold, fontSize: 16, textTransform: "capitalize" }, prefixButton: { height: 34, paddingHorizontal: spacing.sm, borderRadius: radius.pill, backgroundColor: colors.brandTertiary, flexDirection: "row", alignItems: "center", gap: 4 }, prefixButtonText: { color: colors.onBrandTertiary, fontFamily: fonts.textSemiBold, fontSize: 12, textTransform: "capitalize" }, numberButton: { minHeight: 62, flexDirection: "row", justifyContent: "flex-end", alignItems: "baseline", gap: spacing.sm }, value: { color: colors.onSurface, fontFamily: fonts.displayRegular, fontSize: 48, maxWidth: "82%" }, valueActive: { color: colors.brandSecondary }, symbol: { color: colors.muted, fontFamily: fonts.displayRegular, fontSize: 25 }, altValue: { textAlign: "right", color: colors.muted, fontFamily: fonts.text, fontSize: 13 }, swapWrap: { height: 48, flexDirection: "row", alignItems: "center", gap: spacing.md }, line: { height: 1, backgroundColor: colors.divider, flex: 1 }, swap: { width: 40, height: 40, borderRadius: radius.pill, backgroundColor: colors.brand, alignItems: "center", justifyContent: "center" },
  keypad: { backgroundColor: colors.surfaceSecondary, borderTopWidth: 1, borderTopColor: colors.borderStrong, padding: spacing.sm, paddingBottom: spacing.md, gap: spacing.sm }, keypadTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: spacing.xs }, keypadTitle: { color: colors.muted, fontFamily: fonts.textSemiBold, fontSize: 10, letterSpacing: 1.3 }, baseButton: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: colors.brandTertiary, borderRadius: radius.pill, paddingHorizontal: spacing.md, height: 28 }, baseText: { color: colors.onBrandTertiary, fontFamily: fonts.textSemiBold, fontSize: 11 }, keysBody: { flexDirection: "row", gap: spacing.sm }, digitGrid: { flex: 3, gap: spacing.sm }, keyRow: { flexDirection: "row", gap: spacing.sm, height: 54 }, key: { flex: 1, borderRadius: radius.sm, backgroundColor: colors.keyDigit, alignItems: "center", justifyContent: "center" }, keyText: { color: colors.onSurface, fontFamily: fonts.displayMedium, fontSize: 25 }, pressed: { opacity: .55 }, actionColumn: { width: 82, gap: spacing.sm }, actionKey: { minHeight: 54, flex: 1, backgroundColor: colors.surfaceTertiary, borderRadius: radius.sm, alignItems: "center", justifyContent: "center" }, actionText: { color: colors.brandSecondary, fontFamily: fonts.displayMedium, fontSize: 23 }, doneKey: { flex: 2, minHeight: 54, borderRadius: radius.sm, backgroundColor: colors.brand, alignItems: "center", justifyContent: "center" }, doneText: { color: colors.onBrand, fontFamily: fonts.textSemiBold, fontSize: 13 },
  modalRoot: { flex: 1, justifyContent: "flex-end" }, scrim: { ...({ position: "absolute", inset: 0 } as any), backgroundColor: colors.scrim }, sheet: { maxHeight: "88%", backgroundColor: colors.surfaceSecondary, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 1, borderColor: colors.borderStrong, paddingTop: spacing.lg }, sheetHead: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }, sheetEyebrow: { color: colors.brandSecondary, fontFamily: fonts.textSemiBold, letterSpacing: 1.5, fontSize: 11 }, sheetTitle: { color: colors.onSurface, fontFamily: fonts.display, fontSize: 30 }, close: { width: 40, height: 40, borderRadius: radius.pill, backgroundColor: colors.surfaceTertiary, alignItems: "center", justifyContent: "center" },
  dimensionGrid: { padding: spacing.lg, paddingTop: spacing.xs, flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, paddingBottom: spacing["3xl"] }, dimensionCard: { width: "48%", minHeight: 76, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surfaceTertiary, borderWidth: 1, borderColor: colors.border, flexDirection: "row", alignItems: "center", gap: spacing.sm }, dimensionCardActive: { borderColor: colors.brand, backgroundColor: colors.brandTertiary }, categoryIcon: { width: 36, height: 36, borderRadius: radius.sm, backgroundColor: colors.surfaceSecondary, alignItems: "center", justifyContent: "center" }, categoryIconActive: { backgroundColor: colors.brand }, categoryName: { flex: 1, color: colors.onSurfaceTertiary, fontFamily: fonts.textSemiBold, fontSize: 15 }, categoryNameActive: { color: colors.onBrandTertiary },
  unitList: { padding: spacing.lg, paddingTop: 0, paddingBottom: spacing["3xl"], gap: spacing.lg }, group: { gap: spacing.sm }, groupHead: { flexDirection: "row", alignItems: "center", gap: spacing.sm }, groupTitle: { color: colors.onSurface, fontFamily: fonts.display, fontSize: 21 }, unitChips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }, unitChip: { minWidth: "47%", flexGrow: 1, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surfaceTertiary, borderWidth: 1, borderColor: colors.border }, unitChipActive: { backgroundColor: colors.brandTertiary, borderColor: colors.brand }, unitChipName: { color: colors.onSurfaceTertiary, fontFamily: fonts.textSemiBold, fontSize: 14, textTransform: "capitalize" }, unitChipNameActive: { color: colors.onBrandTertiary }, unitChipSymbol: { color: colors.muted, fontFamily: fonts.text, fontSize: 12, marginTop: 2 }, prefixList: { padding: spacing.lg, paddingTop: 0, paddingBottom: spacing["3xl"], flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }, prefixChip: { width: "30%", flexGrow: 1, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surfaceTertiary, borderWidth: 1, borderColor: colors.border },
}));
