import * as hgw from "./hgw.ts";
import { convert, DIMENSIONS, PREFIXES, type TemperatureMode } from "./units.ts";

export type GuideSection = {
  id: string;
  title: string;
  paragraphs: string[];
  table?: { title: string; columns: string[]; rows: string[][] };
};

const lookup = (category: string, from: string, to: string, value = 1, power = 0, mode: TemperatureMode = "reading") => {
  const { units } = DIMENSIONS.find(({ id }) => id === category)!;
  return convert(value, units.find(({ id }) => id === from)!,
    units.find(({ id }) => id === to)!, power, 0, mode);
};
const decimal = (value: number) => value.toLocaleString("en-US", { maximumSignificantDigits: 9 });
const fixed = (value: number, places: number) => value.toFixed(places);
const equivalent = (
  category: string, from: string, to: string, symbol: string,
  value = 1, places = 2, power = 0,
) => fixed(lookup(category, from, to, value, power), places) + " " + symbol;

const relationships: Record<string, string> = {
  tick: "hour ÷ 6⁶", pull: "standard gravity", nail: "pull × tick²", tile: "nail²",
  fill: "nail³", clump: "reference density × fill", pace: "nail/tick", drift: "clump × pace",
  heft: "clump × pull", spark: "heft × nail", ember: "spark/tick", press: "heft/tile",
  beat: "1/tick", "clump-per-fill": "clump/fill", "water-degree": "spark ÷ (clump × reference specific heat)",
  batch: "spark ÷ (gas constant × water degree)", tension: "splitting enthalpy ÷ (2 × Faraday constant)",
  flash: "ember/tension", zap: "flash × tick", crimp: "tension/flash", pool: "zap/tension",
  coil: "crimp × tick", sweep: "tension × tick", surge: "sweep/tile",
};
const coherent = DIMENSIONS.flatMap(({ name, units }) => {
  const unit = units[0];
  if (unit.kind !== "coherent") return [];
  const target = units.find(({ id }) => id === ({
    fill: "m3", clump: "kg", "water-degree": "k",
  } as Record<string, string>)[unit.id]) ?? units[1];
  return [[name, `${unit.name} (${unit.symbol})`, relationships[unit.id],
    "≈ " + decimal(convert(1, unit, target, 0, 0, "interval")) + " " + target.symbol]];
});
const examples = [
  ["One nail", equivalent("length", "nail", "in", "in", 1, 2)],
  ["One reach", equivalent("length", "reach", "ft", "ft", 1, 2)],
  ["One stretch", equivalent("length", "stretch", "mi", "mi", 1, 2)],
  ["One fill", equivalent("volume", "fill", "ml", "mL", 1, 0)],
  ["One clump", equivalent("mass", "clump", "g", "g", 1, 0)],
  ["Five fills", equivalent("volume", "fill", "l", "L", 5, 3)],
  ["Five clumps", equivalent("mass", "clump", "kg", "kg", 5, 3)],
  ["31₆ fills", equivalent("volume", "fill", "gal", "US gal", 19, 3)],
  ["One spoon", equivalent("volume", "spoon", "ml", "mL", 1, 2)],
  ["One pace", equivalent("speed", "pace", "mph", "mph", 1, 2)],
  ["100₆ pace", equivalent("speed", "pace", "mph", "mph", 36, 2)],
  ["One tension", equivalent("potential", "tension", "v", "V (near a nominal 1.5 V AA cell)", 1, 3)],
  ["One flash", equivalent("current", "flash", "a", "A", 1, 3)],
  ["One largazap", equivalent("charge", "zap", "ah", "Ah", 1, 3, 6)],
  ["Room · 31₆ °S", equivalent("temp", "siximal-degree", "f", "°F", 19, 2)],
  ["Body · 55₆ °S", equivalent("temp", "siximal-degree", "f", "°F", 35, 2)],
  ["Oven · 500₆ °S", equivalent("temp", "siximal-degree", "f", "°F", 180, 2)],
];

export const hgwGuide: GuideSection[] = [
  { id: "intro", title: "Counting in Siximal", paragraphs: [
    "Siximal is base six. It uses digits 0 through 5, and each place has six times the value of the place to its right. After 5 comes 10₆. The numeral 123₆ means one thirty-six, two sixes, and three ones, or 51 in decimal.",
  ] },
  { id: "counting", title: "Fractions in base six", paragraphs: [
    "Six is divisible by both two and three. Fractions whose reduced denominators have only those prime factors terminate in base six.",
  ], table: { title: "Common fractions", columns: ["Fraction (decimal)", "Siximal"], rows: [
    ["1/2", "0.3"], ["1/3", "0.2"], ["1/4", "0.13"], ["1/6", "0.1"], ["1/9", "0.04"], ["1/5", "0.111…"],
  ] } },
  { id: "time", title: "Siximal time", paragraphs: [
    "There are 100₆ ticks per HGW second, 100₆ seconds per HGW minute, and 100₆ minutes per hour. The hour is the same 3,600 conventional seconds, and a conventional day has 40₆ hours.",
    "The clock shows hours, HGW minutes and HGW seconds, with ticks after the point.",
  ], table: { title: "From the tick to the hour", columns: ["Unit", "Ticks (base six)", "Conventional seconds"], rows: [
    ["tick", "1", decimal(hgw.TICK)], ["HGW second", "100", decimal(hgw.HGW_SECOND)],
    ["HGW minute", "10000", decimal(hgw.HGW_MINUTE)], ["hour", "1000000", decimal(hgw.HOUR)],
  ] } },
  { id: "foundations", title: "Hour, gravity and water", paragraphs: [
    "The conventional hour sets the tick. Standard gravity sets the pull. Together they establish the nail, the distance scale in acceleration × time². Squaring the nail gives the tile, and cubing it gives the fill. A fill of reference water gives the clump.",
    "Standard gravity is exactly one pull, and the reference water density is one clump per fill by definition. Reference specific heat is one spark per clump per water degree because the water degree is defined by that energy per mass.",
    "The hour and standard gravity are exact conventions. The Faraday and molar gas constants are exact SI products represented to available precision. Water density and specific heat are reference properties, and splitting enthalpy is a thermochemical reference value.",
  ], table: { title: "Adopted constants (decimal SI)", columns: ["Reference", "Value"], rows: [
    ["Hour", hgw.HOUR + " s"], ["Standard gravity", hgw.GRAVITY + " m/s²"],
    ["Air-free SMOW water at its density maximum and standard atmospheric pressure", hgw.WATER_DENSITY + " kg/m³"],
    ["Representative water specific heat near the density reference", hgw.WATER_SPECIFIC_HEAT + " J/(kg·K)"],
    ["Liquid water splitting at 298.15 K and 1 bar", hgw.WATER_SPLITTING_ENTHALPY + " J/mol"],
    ["Faraday constant", hgw.FARADAY_CONSTANT + " C/mol"], ["Molar gas constant", hgw.MOLAR_GAS_CONSTANT + " J/(mol·K)"],
  ] } },
  { id: "units", title: "Coherent units", paragraphs: [
    "The derived units follow their defining equations without a conversion factor in HGW. For example, one pace is one nail per tick, one reach per HGW second, one kilanail per HGW minute, or one stretch per hour.",
    "At standard gravity, one clump weighs one heft. Under the constant-reference-density approximation, a water column one nail deep increases pressure by one press. The SI values below are rounded for display.",
  ], table: { title: "Mechanical, thermal, chemical and electrical units", columns: ["Quantity", "HGW unit", "Definition", "Decimal equivalent"], rows: coherent } },
  { id: "prefixes", title: "Prefixes and everyday aliases", paragraphs: [
    "A prefix multiplies a unit by a power of six. The central sequence, from micro through mega, steps by two powers; the outer prefixes step by four. Prefixes shared with SI have different multipliers.",
    "A nifatile is 36 tiles, while a square nifanail is 1,296 tiles. A nifafill is 36 fills, while a cubic nifanail is 46,656 fills. Squaring or cubing a prefixed length also squares or cubes the prefix multiplier.",
    "The named aliases are fixed scales: second is nifatick, minute is kilatick, hour is largatick, reach is nifanail, stretch is larganail, spoon is nivifill, and plot is megatile or one square kilanail.",
  ], table: { title: "Prefix ladder (exponents in decimal)", columns: ["Prefix", "Power", "Decimal multiplier"], rows:
    PREFIXES.map(([name, exponent]) => [name, "6^" + exponent, exponent < 0 ? (hgw.BASE ** exponent).toExponential(6) : decimal(hgw.BASE ** exponent)]) } },
  { id: "temperature", title: "Temperature readings and differences", paragraphs: [
    "Water degrees (°W) start at absolute zero and accept HGW prefixes. Siximal degrees (°S) start at Celsius freezing and have a fixed interval of 6⁵ water degrees.",
    "Choose Temperature reading to convert actual positions on a scale. Choose Temperature difference to convert a change without a zero-point adjustment. Negative readings on an offset scale are valid down to absolute zero.",
  ], table: { title: "Everyday temperature landmarks", columns: ["Siximal reading", "°C (decimal)", "°F (decimal)"], rows:
    ["0", "10", "20", "31", "40", "55", "100", "234", "500"].map((value) => [
      value + " °S", fixed(lookup("temp", "siximal-degree", "c", parseInt(value, hgw.BASE)), 2),
      fixed(lookup("temp", "siximal-degree", "f", parseInt(value, hgw.BASE)), 2),
    ]) } },
  { id: "science", title: "Electricity, magnetism and amount of substance", paragraphs: [
    "The thermoneutral voltage of water splitting sets the tension. The ember then sets the flash through power = voltage × current. Charge, resistance, capacitance and inductance follow from the same units. A sweep measures magnetic flux and a surge measures flux per tile.",
    "A batch makes the molar gas constant one spark per batch per water degree in HGW.",
  ] },
  { id: "everyday", title: "Everyday comparisons", paragraphs: [
    "These comparisons are approximate. A speed of 100₆ pace, for instance, is close to 61 decimal mph. The raw numeral and the physical quantity both depend on the selected scale.",
  ], table: { title: "Familiar equivalents", columns: ["HGW quantity", "Approximate decimal equivalent"], rows: examples } },
  { id: "extensions", title: "App extensions", paragraphs: [
    "Turnforce measures torque in heft × nail. Stream measures volume flow in fill per tick. Cruise measures liquid-fuel economy in nail per fill, and electric cruise measures distance per energy in nail per spark. Torque and energy remain separate converter categories.",
    "Hexbyte is the app’s reference byte for digital information. Data storage is separate from the physical HGW standard.",
  ] },
];
