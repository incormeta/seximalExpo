import {
  convert, DIMENSIONS, PREFIXES as STANDARD_PREFIXES,
  type TemperatureMode, type Unit as SharedUnit,
} from "./hgw/units";
import { BASE } from "./hgw/hgw";

export type Unit = SharedUnit;
export type Prefix = { name: string; power: number; label: string };
const superscript = (power: number) =>
  String(power).replace(/[-0-9]/g, (digit) => "⁰¹²³⁴⁵⁶⁷⁸⁹⁻"[digit === "-" ? 10 : Number(digit)]);

export const PREFIXES: Prefix[] = STANDARD_PREFIXES.map(([name, power]) => ({
  name: power ? name : "", power, label: "6" + superscript(power),
}));
export const NO_PREFIX = PREFIXES.find(({ power }) => power === 0)!;
export const prefixMultiplier = (prefix: Prefix) => BASE ** prefix.power;

const icons: Record<string, string> = {
  time: "time-outline", length: "resize-outline", area: "square-outline",
  volume: "cube-outline", speed: "speedometer-outline", accel: "trending-up-outline",
  mass: "scale-outline", force: "arrow-forward-outline", pressure: "speedometer-outline",
  energy: "flash-outline", temp: "thermometer-outline", freq: "pulse-outline",
  power: "bulb-outline", torque: "sync-outline", flow: "water-outline",
  fuel: "water-outline", electric: "car-outline", data: "hardware-chip-outline",
};
export const CATEGORIES = DIMENSIONS.map((category) => ({
  ...category, icon: icons[category.id] ?? "flask-outline",
}));
export const supportsPrefixes = (unit: Unit) => unit.seximal && unit.prefixable;
export function convertValue(value: number, from: Unit, fromPrefix: Prefix, to: Unit, toPrefix: Prefix, mode: TemperatureMode = "reading") {
  return convert(value, from, to, fromPrefix.power, toPrefix.power, mode);
}
export function unitLabel(unit: Unit, prefix: Prefix) {
  return (supportsPrefixes(unit) ? prefix.name : "") + unit.name;
}
export function unitSymbol(unit: Unit, prefix: Prefix) {
  return (supportsPrefixes(unit) && prefix.power ? prefix.name + "·" : "") + unit.symbol;
}
