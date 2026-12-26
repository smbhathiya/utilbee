export interface Unit {
  id: string
  label: string
  symbol: string
  /** How many base units one of these is. */
  factor: number
  /** Added after multiplying, for temperatures. */
  offset?: number
}

export interface UnitGroup {
  id: string
  label: string
  from: string
  to: string
  units: Unit[]
}

const u = (
  id: string,
  label: string,
  symbol: string,
  factor: number,
  offset?: number
): Unit => ({ id, label, symbol, factor, offset })

const INCH = 0.0254
const POUND = 0.45359237
const US_GALLON = 3.785411784
const UK_GALLON = 4.54609

export const UNIT_GROUPS: UnitGroup[] = [
  {
    id: "length",
    label: "Length",
    from: "cm",
    to: "in",
    units: [
      u("mm", "Millimeters", "mm", 0.001),
      u("cm", "Centimeters", "cm", 0.01),
      u("m", "Meters", "m", 1),
      u("km", "Kilometers", "km", 1000),
      u("in", "Inches", "in", INCH),
      u("ft", "Feet", "ft", INCH * 12),
      u("yd", "Yards", "yd", INCH * 36),
      u("mi", "Miles", "mi", INCH * 63360),
      u("nmi", "Nautical miles", "nmi", 1852),
    ],
  },
  {
    id: "weight",
    label: "Weight",
    from: "kg",
    to: "lb",
    units: [
      u("mg", "Milligrams", "mg", 0.000001),
      u("g", "Grams", "g", 0.001),
      u("kg", "Kilograms", "kg", 1),
      u("t", "Metric tons", "t", 1000),
      u("oz", "Ounces", "oz", POUND / 16),
      u("lb", "Pounds", "lb", POUND),
      u("st", "Stones", "st", POUND * 14),
      u("ton", "US tons", "ton", POUND * 2000),
    ],
  },
  {
    id: "temperature",
    label: "Temperature",
    from: "c",
    to: "f",
    units: [
      u("c", "Celsius", "°C", 1, 273.15),
      u("f", "Fahrenheit", "°F", 5 / 9, 273.15 - 160 / 9),
      u("k", "Kelvin", "K", 1),
    ],
  },
  {
    id: "volume",
    label: "Volume",
    from: "l",
    to: "gal",
    units: [
      u("ml", "Milliliters", "ml", 0.001),
      u("l", "Liters", "L", 1),
      u("m3", "Cubic meters", "m³", 1000),
      u("tsp", "Teaspoons (US)", "tsp", US_GALLON / 768),
      u("tbsp", "Tablespoons (US)", "tbsp", US_GALLON / 256),
      u("floz", "Fluid ounces (US)", "fl oz", US_GALLON / 128),
      u("cup", "Cups (US)", "cup", US_GALLON / 16),
      u("pt", "Pints (US)", "pt", US_GALLON / 8),
      u("gal", "Gallons (US)", "gal", US_GALLON),
      u("ukpt", "Pints (UK)", "pt", UK_GALLON / 8),
      u("ukgal", "Gallons (UK)", "gal", UK_GALLON),
    ],
  },
  {
    id: "area",
    label: "Area",
    from: "m2",
    to: "ft2",
    units: [
      u("cm2", "Square centimeters", "cm²", 0.0001),
      u("m2", "Square meters", "m²", 1),
      u("ha", "Hectares", "ha", 10000),
      u("km2", "Square kilometers", "km²", 1e6),
      u("in2", "Square inches", "in²", INCH ** 2),
      u("ft2", "Square feet", "ft²", (INCH * 12) ** 2),
      u("yd2", "Square yards", "yd²", (INCH * 36) ** 2),
      u("ac", "Acres", "ac", 4046.8564224),
      u("mi2", "Square miles", "mi²", (INCH * 63360) ** 2),
      u("perch", "Perches", "perch", 25.29285264),
    ],
  },
  {
    id: "speed",
    label: "Speed",
    from: "kmh",
    to: "mph",
    units: [
      u("ms", "Meters per second", "m/s", 1),
      u("kmh", "Kilometers per hour", "km/h", 1 / 3.6),
      u("mph", "Miles per hour", "mph", (INCH * 63360) / 3600),
      u("fts", "Feet per second", "ft/s", INCH * 12),
      u("kn", "Knots", "kn", 1852 / 3600),
    ],
  },
  {
    id: "time",
    label: "Time",
    from: "h",
    to: "min",
    units: [
      u("msec", "Milliseconds", "ms", 0.001),
      u("s", "Seconds", "s", 1),
      u("min", "Minutes", "min", 60),
      u("h", "Hours", "h", 3600),
      u("d", "Days", "d", 86400),
      u("wk", "Weeks", "wk", 604800),
      u("mo", "Months (average)", "mo", 2629746),
      u("y", "Years (average)", "yr", 31556952),
    ],
  },
  {
    id: "data",
    label: "Data",
    from: "gb",
    to: "mb",
    units: [
      u("bit", "Bits", "bit", 0.125),
      u("b", "Bytes", "B", 1),
      u("kb", "Kilobytes", "KB", 1e3),
      u("mb", "Megabytes", "MB", 1e6),
      u("gb", "Gigabytes", "GB", 1e9),
      u("tb", "Terabytes", "TB", 1e12),
      u("kib", "Kibibytes (1024)", "KiB", 1024),
      u("mib", "Mebibytes", "MiB", 1024 ** 2),
      u("gib", "Gibibytes", "GiB", 1024 ** 3),
      u("tib", "Tebibytes", "TiB", 1024 ** 4),
    ],
  },
]

export const convertUnit = (value: number, from: Unit, to: Unit) =>
  from === to
    ? value
    : (value * from.factor + (from.offset ?? 0) - (to.offset ?? 0)) / to.factor

/** Up to `digits` meaningful digits, without rounding noise. */
export function formatNumber(value: number, digits = 8) {
  if (!Number.isFinite(value)) return ""
  // Subtracting offsets can leave dust such as 1e-14.
  const clean = Math.abs(value) < 1e-12 ? 0 : value
  const size = Math.abs(clean)
  if (size && (size >= 1e15 || size < 1e-6)) {
    return clean.toExponential(4).replace(/\.?0+e/, "e")
  }
  return clean.toLocaleString("en-US", { maximumSignificantDigits: digits })
}
