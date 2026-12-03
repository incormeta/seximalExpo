import assert from "node:assert/strict";
import { test } from "node:test";
import * as H from "./hgw/hgw.ts";
import { convert, DIMENSIONS, mixedUnits, PREFIXES } from "./hgw/units.ts";
import { hgwGuide } from "./hgw/hgw-guide.ts";

const dimension = (id: string) => DIMENSIONS.find((d) => d.id === id)!;
const unit = (d: string, id: string) => dimension(d).units.find((u) => u.id === id)!;
function close(actual: number, expected: number, tolerance = 1e-12) {
  assert.ok(Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected)),
    `Expected ${expected} but computed ${actual}`);
}

test("the adopted constants drive all of the published HGW identities", () => {
  assert.deepEqual([H.HOUR, H.GRAVITY, H.WATER_DENSITY, H.WATER_SPECIFIC_HEAT,
    H.WATER_SPLITTING_ENTHALPY, H.FARADAY_CONSTANT, H.MOLAR_GAS_CONSTANT],
    [3600, 9.80665, 999.97495, 4205, 285830, 96485.3321233100184, 8.31446261815324]);
  const identities = [
    [H.TICK * 6 ** 6, H.HOUR], [H.NAIL / H.TICK ** 2, H.GRAVITY],
    [H.TILE, H.NAIL ** 2], [H.FILL, H.NAIL ** 3], [H.CLUMP / H.FILL, H.WATER_DENSITY],
    [H.PACE, H.NAIL / H.TICK], [H.DRIFT, H.CLUMP * H.PACE], [H.HEFT, H.CLUMP * H.PULL],
    [H.SPARK, H.HEFT * H.NAIL], [H.SPARK, H.PRESS * H.FILL], [H.EMBER, H.SPARK / H.TICK],
    [H.BEAT, 1 / H.TICK], [H.WATER_DEGREE, H.SPARK / (H.CLUMP * H.WATER_SPECIFIC_HEAT)],
    [H.SIXIMAL_DEGREE, 6 ** 5 * H.WATER_DEGREE], [H.BATCH, H.SPARK / (H.MOLAR_GAS_CONSTANT * H.WATER_DEGREE)],
    [H.EMBER, H.TENSION * H.FLASH], [H.ZAP, H.FLASH * H.TICK], [H.CRIMP, H.TENSION / H.FLASH],
    [H.POOL, H.ZAP / H.TENSION], [H.COIL, H.CRIMP * H.TICK], [H.SWEEP, H.TENSION * H.TICK],
    [H.SURGE, H.SWEEP / H.TILE],
  ];
  for (const [a, b] of identities) close(a, b);
});

test("converter and guide use the expected coherent magnitudes", () => {
  const examples = [
    ["time", "tick", "s", 0.077160493827], ["length", "nail", "m", 0.058386262098],
    ["area", "tile", "m2", 0.003408955602], ["volume", "fill", "m3", 0.000199036175],
    ["mass", "clump", "kg", 0.199031189390], ["speed", "pace", "mps", 0.75668595679],
    ["accel", "pull", "mps2", 9.80665], ["momentum", "drift", "kgms", 0.150604],
    ["force", "heft", "n", 1.951829213], ["energy", "spark", "j", 0.113960012],
    ["power", "ember", "w", 1.476921756], ["pressure", "press", "pa", 572.559294],
    ["freq", "beat", "hz", 12.96], ["temp", "water-degree", "k", 0.000136164955],
    ["temp", "siximal-degree", "k", 1.058818693], ["amount", "batch", "mol", 100.6591],
    ["potential", "tension", "v", 1.48121], ["current", "flash", "a", 0.997105],
    ["charge", "zap", "c", 0.0769371], ["resistance", "crimp", "ohm", 1.48551],
    ["capacitance", "pool", "f", 0.0519421], ["inductance", "coil", "h", 0.114623],
    ["flux", "sweep", "wb", 0.114291], ["flux-density", "surge", "t", 33.52665],
    ["density", "clump-per-fill", "kgm3", 999.97495],
  ] as const;
  for (const [d, a, b, expected] of examples)
    close(convert(1, unit(d, a), unit(d, b), 0, 0, "interval"), expected, 1e-5);
  assert.deepEqual(hgwGuide.find(({ id }) => id === "temperature")?.table?.rows[4],
    ["40 °S", "25.41", "77.74"]);
  assert.equal(dimension("mass").units.some(({ id }) => id === "heft"), false);
  assert.throws(() => convert(1, unit("mass", "clump"), unit("force", "heft")), /same dimension/);
});

test("aliases and compound expressions are exactly their registry relationships", () => {
  const aliases = [
    ["time", "hgw-second", "tick", 2], ["time", "hgw-minute", "tick", 4], ["time", "hgw-hour", "tick", 6],
    ["length", "reach", "nail", 2], ["length", "stretch", "nail", 6],
    ["volume", "spoon", "fill", -2], ["area", "plot", "tile", 8],
    ["area", "square-nail", "tile", 0], ["volume", "cubic-nail", "fill", 0],
    ["area", "square-nifanail", "tile", 4], ["volume", "cubic-nifanail", "fill", 6],
    ["area", "square-kilanail", "tile", 8], ["speed", "nail-per-tick", "pace", 0],
    ["speed", "reach-per-second", "pace", 0], ["speed", "kilanail-per-minute", "pace", 0],
    ["speed", "stretch-per-hour", "pace", 0], ["force", "clump-times-pull", "heft", 0],
    ["energy", "heft-times-nail", "spark", 0], ["power", "spark-per-tick", "ember", 0],
    ["pressure", "heft-per-tile", "press", 0], ["momentum", "clump-times-pace", "drift", 0],
    ["freq", "reciprocal-tick", "beat", 0], ["charge", "flash-times-tick", "zap", 0],
  ] as const;
  for (const [d, alias, original, power] of aliases) {
    assert.equal(unit(d, alias).prefixable, false);
    close(convert(1, unit(d, alias), unit(d, original), 24, power), 1);
  }
  assert.equal(PREFIXES.length, 15);
  for (const [, power] of PREFIXES) {
    const nail = unit("length", "nail");
    close(convert(1, nail, nail, power, 0) / 6 ** power, 1);
    close(convert(1, nail, nail, power, -2) / 6 ** (power + 2), 1);
  }
});

test("absolute zero, the freezing landmark, and temperature intervals have distinct behavior", () => {
  const c = unit("temp", "c"), f = unit("temp", "f"), k = unit("temp", "k");
  const r = unit("temp", "r"), w = unit("temp", "water-degree"), s = unit("temp", "siximal-degree");
  for (const [value, scale] of [[0, k], [0, w], [0, r], [-273.15, c], [-459.67, f]] as const) {
    assert.equal(convert(value, scale, k), 0);
    assert.throws(() => convert(value - 0.001, scale, k), /absolute zero/);
  }
  assert.equal(convert(0, k, f), -459.67);
  close(convert(32, f, w) * H.WATER_DEGREE, 273.15);
  close(convert(273.15, k, s), 0);
  close(convert(-40, c, f), -40);
  close(convert(32, f, k, 0, 0, "interval"), 32 * 5 / 9);
  close(convert(-1, s, w, 0, 0, "interval"), -(6 ** 5));
  close(convert(1, w, k, 2, 0, "interval"), H.WATER_DEGREE * 36);
});

test("all conventional and coherent units round-trip and extensions preserve their dimensional factors", () => {
  for (const { units } of DIMENSIONS)
    for (const from of units)
      for (const to of units)
        close(convert(convert(3.25, from, to), to, from), 3.25, 1e-8);
  close(convert(1, unit("fuel", "cruise"), unit("fuel", "kml")), 0.000293344976238);
  close(convert(1, unit("electric", "electric-cruise"), unit("electric", "kmkwh")), 1844.423669465);
  close(convert(1, unit("flow", "stream"), unit("flow", "lps")), 2.579508831, 1e-8);
  close(convert(1, unit("torque", "turn"), unit("torque", "nm")), H.SPARK);
  close(convert(1, unit("power", "hp"), unit("power", "w")), 745.69987158227);
  close(convert(1, unit("volume", "gal"), unit("volume", "floz")), 128);
  close(convert(1, unit("fuel", "mpgimp"), unit("fuel", "kml")), 1.609344 / 4.54609);
  close(convert(25, unit("fuel", "kml"), unit("fuel", "l100km")), 4);
  close(convert(4, unit("electric", "kmkwh"), unit("electric", "whmi")), 402.336);
  close(convert(25, unit("electric", "kwh100km"), unit("electric", "whmi")), 402.336);
  assert.throws(() => convert(0, unit("electric", "kmkwh"), unit("electric", "whmi")), /undefined at zero/);
});

test("mixed decomposition sorts by scale, carries rounded values and preserves sign", () => {
  const part = (unit: string, power = 0) => ({ unit, power });
  const length = dimension("length");
  const result = (value: number) => mixedUnits(length, [{ ...part("in"), value }], [part("in"), part("ft")], 2);
  assert.deepEqual(result(23.999), { sign: 1, parts: [{ ...part("ft"), value: 2 }, { ...part("in"), value: 0 }] });
  assert.deepEqual(result(-14.25), { sign: -1, parts: [{ ...part("ft"), value: 1 }, { ...part("in"), value: 2.25 }] });
  assert.deepEqual(result(0).parts.map(({ value }) => value), [0, 0]);
  close(mixedUnits(length, [{ ...part("in"), value: 1 }, { ...part("ft"), value: 2 }],
    [part("in")]).parts[0].value, 25);
  close(mixedUnits(length, [{ ...part("nail", -16), value: 1 }], [part("nail", -16)]).parts[0].value, 1);
  assert.throws(() => mixedUnits(length, [{ ...part("kg"), value: 2 }], [part("in")]), /same dimension/);
  assert.throws(() => mixedUnits(length, [{ ...part("reach"), value: 1 }], [part("reach"), part("nail", 2)]), /different sizes/);
});
