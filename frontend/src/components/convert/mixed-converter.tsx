import { useState } from "react";
import { Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";

import { formatBase, parseBase } from "@/src/seximal/base";
import { DIMENSIONS, mixedUnits, PREFIXES, type UnitPart } from "@/src/seximal/hgw/units";
import { makeStyles, spacing } from "@/src/theme";

type Reading = UnitPart & { raw: string; base: 6 | 10 };
type Option = { label: string; select: () => void };
const empty = (unit: string, base: 6 | 10): Reading => ({ unit, power: 0, base, raw: "" });

export function MixedConverter({ bottomPadding }: { bottomPadding: number }) {
  const styles = useStyles();
  const [dimensionId, setDimension] = useState("length");
  const [inputs, setInputs] = useState<Reading[]>([empty("reach", 6), empty("nail", 6)]);
  const [outputs, setOutputs] = useState<UnitPart[]>([{ unit: "ft", power: 0 }, { unit: "in", power: 0 }]);
  const [base, setBase] = useState<6 | 10>(10);
  const [options, setOptions] = useState<Option[] | null>(null);
  const dimension = DIMENSIONS.find(({ id }) => id === dimensionId)!;
  const units = dimension.units.filter(({ reciprocal }) => !reciprocal);
  const unitFor = (id: string) => units.find((unit) => unit.id === id)!;
  const control = (label: string, action: () => void) =>
    <Pressable accessibilityRole="button" style={styles.button} onPress={action}><Text style={styles.label}>{label}</Text></Pressable>;

  let result = "Enter one or more values.";
  try {
    const readings = inputs.filter(({ raw }) => raw.trim()).map((input) => {
      const value = parseBase(input.raw, input.base);
      if (value === null || !Number.isFinite(value)) throw Error("Use valid digits for each input base.");
      return { ...input, value };
    });
    if (readings.length) {
      const { sign, parts } = mixedUnits(dimension, readings, outputs, 10, base);
      const text = parts.map(({ unit, power, value }) => {
        const prefix = power ? PREFIXES.find(([, exponent]) => power === exponent)![0] + "·" : "";
        return `${formatBase(value, base, 10)} ${prefix}${unitFor(unit).symbol}`;
      }).join(" + ");
      result = sign < 0 ? "−(" + text + ")" : text;
    }
  } catch (cause) {
    result = cause instanceof Error ? cause.message : "This conversion is unavailable.";
  }

  function rows(parts: UnitPart[], input: boolean) {
    return parts.map((part, index) => {
      const unit = unitFor(part.unit);
      const draft = input ? inputs[index] : undefined;
      const update = (patch: Partial<Reading>) => {
        if (input) setInputs((rows) => rows.map((row, i) => i === index ? { ...row, ...patch } : row));
        else setOutputs((rows) => rows.map((row, i) => i === index ? { ...row, ...patch } : row));
      };
      return <View key={index} style={styles.row}>
        {control(`${unit.name} (${unit.symbol})`, () => setOptions(units.map((u) => ({
          label: `${u.name} (${u.symbol})`,
          select: () => update({ unit: u.id, power: u.prefixable ? part.power : 0, base: u.seximal ? 6 : 10 }),
        }))))}
        {unit.prefixable ? control("Prefix: " + PREFIXES.find(([, power]) => power === part.power)![0],
          () => setOptions(PREFIXES.map(([label, power]) => ({ label, select: () => update({ power }) })))) : null}
        {draft ? <>
          <TextInput accessibilityLabel={`Value for input ${index + 1}`} keyboardType="numbers-and-punctuation"
            style={styles.input} placeholder="0" value={draft.raw} onChangeText={(raw) => update({ raw })} />
          {control(draft.base === 6 ? "Siximal input" : "Decimal input", () => update({ base: draft.base === 6 ? 10 : 6 }))}
        </> : null}
        {parts.length > 1 ? control("Remove component", () => {
          if (input) setInputs((rows) => rows.filter((_, i) => i !== index));
          else setOutputs((rows) => rows.filter((_, i) => i !== index));
        }) : null}
      </View>;
    });
  }

  return <ScrollView contentContainerStyle={[styles.body, { paddingBottom: bottomPadding + spacing.lg }]}>
    {control(dimension.name, () => setOptions(DIMENSIONS.map((item) => ({ label: item.name, select: () => {
      setDimension(item.id);
      setInputs([empty(item.units[0].id, 6)]);
      setOutputs([{ unit: item.units[1].id, power: 0 }]);
      setBase(10);
    } }))))}
    {dimension.id === "temp" ? <Text style={styles.label}>Mixed components represent temperature differences.</Text> : null}
    <Text style={styles.heading}>Input components</Text>
    {rows(inputs, true)}
    {inputs.length < 8 ? control("Add input", () => setInputs([...inputs, empty(units[0].id, 6)])) : null}
    <Text style={styles.heading}>Result</Text>
    {control(base === 6 ? "Siximal result" : "Decimal result", () => setBase(base === 6 ? 10 : 6))}
    <Text accessibilityLiveRegion="polite" style={styles.label}>{result}</Text>
    {rows(outputs, false)}
    {outputs.length < 8 ? control("Add output", () => {
      const next = units.find(({ id }) => !outputs.some(({ unit }) => unit === id)) ?? units[0];
      setOutputs([...outputs, { unit: next.id, power: 0 }]);
    }) : null}
    <Modal animationType="slide" transparent visible={options !== null} onRequestClose={() => setOptions(null)}>
      <View style={styles.modal}>
        <View style={styles.sheet}>
          {control("Close", () => setOptions(null))}
          <ScrollView>{options?.map(({ label, select }) => (
            <View key={label}>{control(label, () => { select(); setOptions(null); })}</View>
          ))}</ScrollView>
        </View>
      </View>
    </Modal>
  </ScrollView>;
}

const useStyles = makeStyles((colors) => ({
  body: { padding: spacing.lg, gap: spacing.sm },
  row: { padding: spacing.sm, backgroundColor: colors.surfaceSecondary, gap: spacing.sm, borderRadius: 10 },
  label: { color: colors.onSurface, fontSize: 16 },
  heading: { color: colors.onSurface, fontSize: 21, fontWeight: "600" },
  input: { padding: spacing.sm, minHeight: 44, color: colors.onSurface, backgroundColor: colors.surface, fontSize: 16 },
  button: { backgroundColor: colors.surfaceSecondary, borderRadius: 10, minHeight: 44, justifyContent: "center", paddingHorizontal: spacing.sm },
  modal: { flex: 1, justifyContent: "flex-end", backgroundColor: colors.scrim },
  sheet: { maxHeight: "80%", padding: spacing.lg, gap: spacing.sm, backgroundColor: colors.surface },
}));
