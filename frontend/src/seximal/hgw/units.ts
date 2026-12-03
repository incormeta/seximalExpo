import * as HGW from "./hgw.ts";

export type Unit = {
  id: string;
  name: string;
  symbol: string;
  scale: number;
  offset: number;
  seximal: boolean;
  prefixable: boolean;
  reciprocal?: boolean;
  temperature?: boolean;
  dimension?: string;
  kind?: "coherent" | "alias" | "compound" | "extension";
};
export type Dimension = { id: string; name: string; units: Unit[] };
export const PREFIXES = [
  ["pico", -16],
  ["nano", -12],
  ["micro", -8],
  ["tini", -6],
  ["milli", -4],
  ["nivi", -2],
  ["base unit", 0],
  ["nifa", 2],
  ["kila", 4],
  ["larga", 6],
  ["mega", 8],
  ["giga", 12],
  ["tera", 16],
  ["peta", 20],
  ["exa", 24],
] as const;
const IN = 0.0254;
const FT = 12 * IN;
const LB = 0.45359237;
const LBF = LB * HGW.GRAVITY;
const MI = 5280 * FT;
const GAL_ML = 231 * IN ** 3 * 1e6;
const IMPERIAL_GAL_L = 4.54609;
const KWH_J = 1000 * HGW.HOUR;

// Internal references for volume and mass are mL and g, respectively.
// Flow uses L/s; fuel and electric efficiency use km/L and km/kWh.
type Row = [string, string, string, number, number?, boolean?, boolean?, Unit["kind"]?, boolean?];
const u = (rows: Row[]): Unit[] =>
  rows.map(([id, name, symbol, scale, offset = 0, seximal = false,
    prefixable = false, kind, reciprocal]) =>
    ({ id, name, symbol, scale, offset, seximal, prefixable, kind, reciprocal }));
const sex = (
  id: string, name: string, symbol: string, scale: number,
  kind: NonNullable<Unit["kind"]> = "coherent", offset = 0,
): Row => [id, name, symbol, scale, offset, true,
  kind === "coherent" || kind === "extension", kind];
const inverse = (id: string, name: string, symbol: string, factor: number): Row =>
  [id, name, symbol, factor, 0, false, false, undefined, true];
const dim = (id: string, name: string, rows: Row[]): Dimension => ({
  id,
  name,
  units: u(rows).map((unit) => ({ ...unit, dimension: id, temperature: id === "temp" })),
});
export const DIMENSIONS: Dimension[] = [
  dim("time", "Time", [
    sex("tick", "tick", "tk", HGW.TICK),
    ["s", "conventional second", "s", 1],
    ["ms", "millisecond", "ms", 0.001],
    ["us", "microsecond", "μs", 1e-6],
    ["ns", "nanosecond", "ns", 1e-9],
    ["min", "conventional minute", "min", 60],
    ["h", "conventional hour", "h", HGW.HOUR],
    ["day", "day", "d", 86400],
    ["week", "week", "wk", 604800],
    ["yr", "Julian year", "yr", 31557600],
    sex("hgw-second", "HGW second (nifatick)", "HGW s", HGW.HGW_SECOND, "alias"),
    sex("hgw-minute", "HGW minute (kilatick)", "HGW min", HGW.HGW_MINUTE, "alias"),
    sex("hgw-hour", "HGW hour (largatick)", "h", HGW.HOUR, "alias"),
  ]),
  dim("length", "Length", [
    sex("nail", "nail", "nl", HGW.NAIL),
    ["mm", "millimetre", "mm", 0.001],
    ["um", "micrometre", "μm", 1e-6],
    ["nm", "nanometre", "nm", 1e-9],
    ["cm", "centimetre", "cm", 0.01],
    ["m", "metre", "m", 1],
    ["km", "kilometre", "km", 1000],
    ["in", "inch", "in", IN],
    ["ft", "foot", "ft", FT],
    ["yd", "yard", "yd", 3 * FT],
    ["mi", "mile", "mi", MI],
    ["nmi", "nautical mile", "nmi", 1852],
    sex("reach", "reach", "reach", HGW.REACH, "alias"),
    sex("stretch", "stretch", "stretch", HGW.STRETCH, "alias"),
  ]),
  dim("area", "Area", [
    sex("tile", "tile", "tl", HGW.TILE),
    ["mm2", "square millimetre", "mm²", 1e-6],
    ["cm2", "square centimetre", "cm²", 1e-4],
    ["m2", "square metre", "m²", 1],
    ["ha", "hectare", "ha", 1e4],
    ["km2", "square kilometre", "km²", 1e6],
    ["in2", "square inch", "in²", 0.0254 ** 2],
    ["ft2", "square foot", "ft²", FT ** 2],
    ["yd2", "square yard", "yd²", (3 * FT) ** 2],
    ["acre", "acre", "ac", 43560 * FT ** 2],
    ["mi2", "square mile", "mi²", MI ** 2],
    sex("plot", "plot", "plot", HGW.PLOT, "alias"),
    sex("square-nail", "square nail", "nl²", HGW.NAIL ** 2, "compound"),
    sex("square-nifanail", "square nifanail", "(nifanail)²", HGW.REACH ** 2, "compound"),
    sex("square-kilanail", "square kilanail", "(kilanail)²", (HGW.NAIL * HGW.BASE ** 4) ** 2, "compound"),
  ]),
  dim("volume", "Volume", [
    sex("fill", "fill", "fl", HGW.FILL * 1e6),
    ["ml", "millilitre", "mL", 1],
    ["cm3", "cubic centimetre", "cm³", 1],
    ["l", "litre", "L", 1000],
    ["m3", "cubic metre", "m³", 1e6],
    ["floz", "US fluid ounce", "fl oz", GAL_ML / 128],
    ["tsp", "US teaspoon", "tsp", GAL_ML / 768],
    ["tbsp", "US tablespoon", "tbsp", GAL_ML / 256],
    ["cup", "US cup", "cup", GAL_ML / 16],
    ["pt", "US pint", "pt", GAL_ML / 8],
    ["qt", "US quart", "qt", GAL_ML / 4],
    ["gal", "US gallon", "gal", GAL_ML],
    ["in3", "cubic inch", "in³", IN ** 3 * 1e6],
    ["ft3", "cubic foot", "ft³", FT ** 3 * 1e6],
    ["yd3", "cubic yard", "yd³", (3 * FT) ** 3 * 1e6],
    sex("spoon", "spoon", "spoon", HGW.SPOON * 1e6, "alias"),
    sex("cubic-nail", "cubic nail", "nl³", HGW.NAIL ** 3 * 1e6, "compound"),
    sex("cubic-nifanail", "cubic nifanail", "(nifanail)³", HGW.REACH ** 3 * 1e6, "compound"),
  ]),
  dim("speed", "Speed", [
    sex("pace", "pace", "pc", HGW.PACE),
    ["mps", "metre per second", "m/s", 1],
    ["kmh", "kilometre per hour", "km/h", 1 / 3.6],
    ["mph", "mile per hour", "mph", MI / HGW.HOUR],
    ["fps", "foot per second", "ft/s", 0.3048],
    ["kn", "knot", "kn", 1852 / 3600],
    ["mach", "Mach at 20 °C", "Ma", 343],
    sex("nail-per-tick", "nail per tick", "nl/tk", HGW.NAIL / HGW.TICK, "compound"),
    sex("reach-per-second", "reach per HGW second", "reach/HGW s", HGW.REACH / HGW.HGW_SECOND, "compound"),
    sex("kilanail-per-minute", "kilanail per HGW minute", "kilanail/HGW min", HGW.NAIL * HGW.BASE ** 4 / HGW.HGW_MINUTE, "compound"),
    sex("stretch-per-hour", "stretch per hour", "stretch/h", HGW.STRETCH / HGW.HOUR, "compound"),
  ]),
  dim("accel", "Acceleration", [
    sex("pull", "pull", "pu", HGW.PULL),
    ["mps2", "metre per second squared", "m/s²", 1],
    ["fps2", "foot per second squared", "ft/s²", 0.3048],
    ["galileo", "galileo", "Gal", 0.01],
    ["g", "standard gravity", "g", 9.80665],
  ]),
  dim("mass", "Mass", [
    sex("clump", "clump", "cl", HGW.CLUMP * 1000),
    ["mg", "milligram", "mg", 0.001],
    ["ug", "microgram", "μg", 1e-6],
    ["g", "gram", "g", 1],
    ["kg", "kilogram", "kg", 1000],
    ["t", "tonne", "t", 1e6],
    ["oz", "ounce", "oz", 1000 * LB / 16],
    ["lb", "pound", "lb", 1000 * LB],
    ["st", "stone", "st", 6350.29318],
    ["short-ton", "US short ton", "US ton", 907184.74],
  ]),
  dim("force", "Force", [
    sex("heft", "heft", "hf", HGW.HEFT),
    ["n", "newton", "N", 1],
    ["mn", "millinewton", "mN", 0.001],
    ["kn", "kilonewton", "kN", 1000],
    ["mn-large", "meganewton", "MN", 1e6],
    ["dyn", "dyne", "dyn", 1e-5],
    ["lbf", "pound-force", "lbf", LBF],
    ["ozf", "ounce-force", "ozf", LBF / 16],
    ["kip", "kip-force", "kip", 1000 * LBF],
    ["kgf", "kilogram-force", "kgf", 9.80665],
    sex("clump-times-pull", "clump × pull", "cl·pu", HGW.CLUMP * HGW.PULL, "compound"),
  ]),
  dim("pressure", "Pressure", [
    sex("press", "press", "pr", HGW.PRESS),
    ["pa", "pascal", "Pa", 1],
    ["kpa", "kilopascal", "kPa", 1000],
    ["mpa", "megapascal", "MPa", 1e6],
    ["hpa", "hectopascal", "hPa", 100],
    ["bar", "bar", "bar", 1e5],
    ["psi", "pound per square inch", "psi", LBF / IN ** 2],
    ["atm", "atmosphere", "atm", 101325],
    ["mmhg", "millimetre of mercury", "mmHg", 133.322387415],
    ["inhg", "inch of mercury", "inHg", 3386.389],
    ["torr", "torr", "Torr", 101325 / 760],
    sex("heft-per-tile", "heft per tile", "hf/tl", HGW.HEFT / HGW.TILE, "compound"),
  ]),
  dim("energy", "Energy", [
    sex("spark", "spark", "sk", HGW.SPARK),
    ["j", "joule", "J", 1],
    ["kj", "kilojoule", "kJ", 1000],
    ["mj", "megajoule", "MJ", 1e6],
    ["cal", "calorie", "cal", 4.184],
    ["kcal", "kilocalorie", "kcal", 4184],
    ["wh", "watt-hour", "Wh", 3600],
    ["kwh", "kilowatt-hour", "kWh", KWH_J],
    ["btu", "BTU", "BTU", 1055.05585262],
    ["ftlb", "foot-pound", "ft·lbf", FT * LBF],
    ["erg", "erg", "erg", 1e-7],
    sex("heft-times-nail", "heft × nail (energy)", "hf·nl", HGW.HEFT * HGW.NAIL, "compound"),
  ]),
  dim("temp", "Temperature", [
    sex("water-degree", "water degree", "°W", HGW.WATER_DEGREE),
    ["c", "degree Celsius", "°C", 1, HGW.FREEZING_K],
    sex("siximal-degree", "Siximal degree", "°S", HGW.SIXIMAL_DEGREE, "alias", HGW.FREEZING_K),
    ["f", "degree Fahrenheit", "°F", 5 / 9, HGW.FREEZING_K - 32 * (5 / 9)],
    ["k", "kelvin", "K", 1],
    ["r", "degree Rankine", "°R", 5 / 9],
  ]),
  dim("freq", "Frequency", [
    sex("beat", "beat", "bt", HGW.BEAT),
    ["hz", "hertz", "Hz", 1],
    ["khz", "kilohertz", "kHz", 1e3],
    ["mhz", "megahertz", "MHz", 1e6],
    ["ghz", "gigahertz", "GHz", 1e9],
    ["rpm", "revolution per minute", "rpm", 1 / 60],
    ["bpm", "beat per minute", "BPM", 1 / 60],
    sex("reciprocal-tick", "reciprocal tick", "tk⁻¹", 1 / HGW.TICK, "compound"),
  ]),
  dim("power", "Power", [
    sex("ember", "ember", "em", HGW.EMBER),
    ["w", "watt", "W", 1],
    ["kw", "kilowatt", "kW", 1000],
    ["mw", "megawatt", "MW", 1e6],
    ["gw", "gigawatt", "GW", 1e9],
    ["hp", "mechanical horsepower", "hp", 745.69987158227],
    ["btuh", "BTU per hour", "BTU/h", 1055.05585262 / 3600],
    ["ftlbs", "foot-pound per second", "ft·lbf/s", 1.3558179483314004],
    sex("spark-per-tick", "spark per tick", "sk/tk", HGW.SPARK / HGW.TICK, "compound"),
  ]),
  dim("torque", "Torque", [
    sex("turn", "turnforce", "trf", HGW.HEFT * HGW.NAIL, "extension"),
    ["nm", "newton metre", "N·m", 1],
    ["kgfm", "kilogram-force metre", "kgf·m", 9.80665],
    ["lbfft", "pound-force foot", "lbf·ft", FT * LBF],
    ["lbfin", "pound-force inch", "lbf·in", IN * LBF],
  ]),
  dim("flow", "Flow", [
    sex("stream", "stream", "str", HGW.FILL * 1000 / HGW.TICK, "extension"),
    ["lps", "litre per second", "L/s", 1],
    ["lpm", "litre per minute", "L/min", 1 / 60],
    ["m3h", "cubic metre per hour", "m³/h", 1000 / 3600],
    ["gpm", "US gallon per minute", "gal/min", GAL_ML / 60000],
    ["cfm", "cubic foot per minute", "ft³/min", 28.316846592 / 60],
  ]),
  dim("fuel", "Fuel economy", [
    sex("cruise", "cruise", "crz", (HGW.NAIL / 1000) / (HGW.FILL * 1000), "extension"),
    ["kml", "kilometre per litre", "km/L", 1],
    ["mpgus", "miles per US gallon", "mpg US", MI / GAL_ML],
    ["mpgimp", "miles per imperial gallon", "mpg imp", MI / 1000 / IMPERIAL_GAL_L],
    inverse("l100km", "litres per 100 kilometres", "L/100 km", 100),
  ]),
  dim("electric", "Electric efficiency", [
    sex(
      "electric-cruise",
      "electric cruise",
      "ecrz",
      (HGW.NAIL / 1000) / (HGW.SPARK / KWH_J), "extension",
    ),
    ["kmkwh", "kilometre per kilowatt-hour", "km/kWh", 1],
    ["mikwh", "mile per kilowatt-hour", "mi/kWh", 1.609344],
    ["mpj", "metre per joule", "m/J", KWH_J / 1000],
    inverse("kwh100km", "kilowatt-hours per 100 kilometres", "kWh/100 km", 100),
    inverse("whmi", "watt-hours per mile", "Wh/mi", MI),
  ]),
  dim("density", "Density", [
    sex("clump-per-fill", "clump per fill", "cl/fl", HGW.CLUMP / HGW.FILL),
    ["kgm3", "kilogram per cubic metre", "kg/m³", 1],
    ["gcm3", "gram per cubic centimetre", "g/cm³", 1000],
    ["gml", "gram per millilitre", "g/mL", 1000],
    ["lbft3", "pound per cubic foot", "lb/ft³", LB / FT ** 3],
  ]),
  dim("momentum", "Momentum", [
    sex("drift", "drift", "dr", HGW.DRIFT),
    ["kgms", "kilogram metre per second", "kg·m/s", 1],
    ["ns", "newton second", "N·s", 1],
    ["lbfts", "pound foot per second", "lb·ft/s", LB * FT],
    sex("clump-times-pace", "clump × pace", "cl·pc", HGW.CLUMP * HGW.PACE, "compound"),
  ]),
  dim("amount", "Amount of substance", [
    sex("batch", "batch", "ba", HGW.BATCH),
    ["mol", "mole", "mol", 1], ["mmol", "millimole", "mmol", 1e-3],
    ["kmol", "kilomole", "kmol", 1e3], ["lbmol", "pound-mole", "lb-mol", 1000 * LB],
  ]),
  dim("potential", "Electrical potential", [
    sex("tension", "tension", "tn", HGW.TENSION),
    ["v", "volt", "V", 1], ["mv", "millivolt", "mV", 1e-3],
    ["kv", "kilovolt", "kV", 1e3],
  ]),
  dim("current", "Electric current", [
    sex("flash", "flash", "fa", HGW.FLASH),
    ["a", "ampere", "A", 1], ["ma", "milliampere", "mA", 1e-3],
    ["ua", "microampere", "µA", 1e-6],
  ]),
  dim("charge", "Electric charge", [
    sex("zap", "zap", "zp", HGW.ZAP),
    ["c", "coulomb", "C", 1], ["mc", "millicoulomb", "mC", 1e-3],
    ["ah", "ampere-hour", "Ah", HGW.HOUR], ["mah", "milliampere-hour", "mAh", HGW.HOUR / 1000],
    ["uah", "microampere-hour", "µAh", HGW.HOUR / 1e6],
    sex("flash-times-tick", "flash × tick", "fa·tk", HGW.FLASH * HGW.TICK, "compound"),
  ]),
  dim("resistance", "Electrical resistance", [
    sex("crimp", "crimp", "cr", HGW.CRIMP),
    ["ohm", "ohm", "Ω", 1], ["mohm", "milliohm", "mΩ", 1e-3],
    ["kohm", "kilohm", "kΩ", 1e3], ["megohm", "megohm", "MΩ", 1e6],
  ]),
  dim("capacitance", "Capacitance", [
    sex("pool", "pool", "po", HGW.POOL),
    ["f", "farad", "F", 1], ["mf", "millifarad", "mF", 1e-3],
    ["uf", "microfarad", "µF", 1e-6], ["nf", "nanofarad", "nF", 1e-9],
    ["pf", "picofarad", "pF", 1e-12],
  ]),
  dim("inductance", "Inductance", [
    sex("coil", "coil", "co", HGW.COIL),
    ["h", "henry", "H", 1], ["mh", "millihenry", "mH", 1e-3],
    ["uh", "microhenry", "µH", 1e-6],
  ]),
  dim("flux", "Magnetic flux", [
    sex("sweep", "sweep", "sw", HGW.SWEEP),
    ["wb", "weber", "Wb", 1], ["mwb", "milliweber", "mWb", 1e-3],
    ["mx", "maxwell", "Mx", 1e-8],
  ]),
  dim("flux-density", "Magnetic flux density", [
    sex("surge", "surge", "sg", HGW.SURGE),
    ["t", "tesla", "T", 1], ["mt", "millitesla", "mT", 1e-3],
    ["ut", "microtesla", "µT", 1e-6], ["gauss", "gauss", "G", 1e-4],
  ]),
  dim("data", "Data", [
    sex("hexbyte", "hexbyte (reference byte)", "hB", 1, "extension"),
    ["bit", "bit", "bit", 0.125],
    ["byte", "byte", "B", 1],
    ["kb", "kilobyte", "kB", 1000],
    ["mb", "megabyte", "MB", 1e6],
    ["gb", "gigabyte", "GB", 1e9],
    ["kib", "kibibyte", "KiB", 1024],
    ["mib", "mebibyte", "MiB", 1048576],
  ]),
];
const FAHRENHEIT_ABSOLUTE_ZERO = (32 * 500 - Math.round(HGW.FREEZING_K * 100) * 9) / 500;

export type TemperatureMode = "reading" | "interval";

export function unitScale(unit: Unit, power = 0): number {
  return unit.scale * (unit.seximal && unit.prefixable ? HGW.BASE ** power : 1);
}

function reciprocal(factor: number, value: number) {
  if (value === 0) throw Error("A reciprocal conversion is undefined at zero.");
  if (value < 0) throw Error("Consumption and efficiency must be positive for reciprocal conversion.");
  return factor / value;
}

function finite(value: number) {
  if (!Number.isFinite(value)) throw Error("The converted value exceeds the supported range.");
  return Object.is(value, -0) ? 0 : value;
}

export function convert(
  value: number,
  from: Unit,
  to: Unit,
  fromPower = 0,
  toPower = 0,
  mode: TemperatureMode = "reading",
): number {
  if (from.dimension !== to.dimension) throw Error("Choose units in the same dimension.");
  finite(value);
  const scale = unitScale(from, fromPower);
  const target = unitScale(to, toPower);
  const offset = mode === "reading" ? from.offset : 0;
  const toOffset = mode === "reading" ? to.offset : 0;
  if (mode === "reading" && from.temperature) {
    const minimum = from.id === "f" ? FAHRENHEIT_ABSOLUTE_ZERO : -offset / scale;
    // Compare the input before evaluating the affine expression to handle exact endpoints.
    if (value < minimum) throw Error("A temperature reading cannot be below absolute zero.");
    if (value === minimum) return finite(to.id === "f" ? FAHRENHEIT_ABSOLUTE_ZERO : -toOffset / target);
  }
  if (from.reciprocal && to.reciprocal) {
    if (value < 0) throw Error("Consumption cannot be negative.");
    return finite(value * target / scale);
  }
  if (!from.reciprocal && !to.reciprocal && offset === toOffset)
    return finite(value * (scale / target));
  const canonical = from.reciprocal ? reciprocal(scale, value) : value * scale + offset;
  return finite(to.reciprocal ? reciprocal(target, canonical) : (canonical - toOffset) / target);
}

export type UnitPart = { unit: string; power: number };
type QuantityPart = UnitPart & { value: number };

export function mixedUnits(
  dimension: Dimension,
  inputs: QuantityPart[],
  outputs: UnitPart[],
  precision = 10,
  outputBase: 6 | 10 = 10,
) {
  if (!inputs.length || !outputs.length) throw Error("Choose input and output units.");
  const scale = ({ unit, power }: UnitPart) => {
    const found = dimension.units.find((item) => item.id === unit);
    if (!found || found.reciprocal)
      throw Error("Choose linear units in the same dimension.");
    if (!PREFIXES.some(([, exponent]) => exponent === power) ||
        (power !== 0 && !found.prefixable))
      throw Error("Choose a valid prefix for this unit.");
    return unitScale(found, power);
  };
  // Temperature mixtures are intervals; offsets describe readings and cannot be added.
  const total = finite(inputs.reduce((sum, part) => sum + part.value * scale(part), 0));
  const sorted = outputs.map((part) => ({ ...part, scale: scale(part) }))
    .sort((a, b) => b.scale - a.scale);
  if (sorted.some((part, index) => index > 0 &&
    Math.abs(part.scale / sorted[index - 1].scale - 1) < 1e-12))
    throw Error("Choose output units of different sizes.");
  const sign = total < 0 ? -1 : 1;
  const magnitude = Math.abs(total);
  let remaining = magnitude;
  const last = sorted.length - 1;
  const steps = outputBase ** precision;
  const values = sorted.map((part, index) => {
    const ratio = remaining / part.scale;
    const nearest = Math.round(ratio);
    const closeToInteger = Math.abs(ratio - nearest) <= 4 * Number.EPSILON * Math.abs(ratio);
    const value = index === last ? Math.round(ratio * steps) / steps :
      closeToInteger ? nearest : Math.floor(ratio);
    remaining = Math.max(0, remaining - value * part.scale);
    return value;
  });
  // Rounding the last piece can cross a larger boundary. Re-decompose using
  // the rounded total, including for steps with non-integer conversion ratios.
  const roundedTotal = sorted.reduce((sum, part, index) => sum + values[index] * part.scale, 0);
  const crosses = last > 0 && sorted.slice(0, last).some((part, index) => {
    const prior = sorted.slice(0, index).reduce((sum, unit, i) => sum + values[i] * unit.scale, 0);
    return (roundedTotal - prior) / part.scale >= values[index] + 1 - 4 * Number.EPSILON;
  });
  if (crosses) {
    remaining = roundedTotal;
    for (let index = 0; index <= last; index++) {
      const ratio = remaining / sorted[index].scale;
      const epsilon = 4 * Number.EPSILON * Math.abs(ratio);
      values[index] = index === last ? Math.round(ratio * steps) / steps : Math.floor(ratio + epsilon);
      remaining = Math.max(0, remaining - values[index] * sorted[index].scale);
    }
  }
  return { sign, parts: sorted.map(({ unit, power }, index) => ({ unit, power, value: values[index] })) };
}
