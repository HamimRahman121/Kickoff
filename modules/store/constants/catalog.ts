export const products = [
  ["Striker Home", "Jerseys", 1490, "#f64b22"],
  ["Velocity TF", "Turf boots", 3490, "#c4ed34"],
  ["Orbit Pro", "Match footballs", 2390, "#fafafa"],
  ["Reflex Grip", "Goalkeeper gloves", 1890, "#4993fb"],
  ["Carbon Lite", "Shin guards", 850, "#34353a"],
  ["Tempo Cones", "Training gear", 650, "#ff6825"],
  ["Striker Away", "Jerseys", 1490, "#5086ef"],
  ["Velocity Black", "Turf boots", 3690, "#32343b"],
] as const;
export const catalog = products.flatMap(([name, category, price, color], i) => {
  const sizes = [
    ["S", "M", "L", "XL"],
    ["39", "40", "41", "42", "43"],
    ["5"],
    ["7", "8", "9", "10"],
    ["S", "M", "L"],
    ["Set of 6"],
  ][i % 6];
  return sizes.map((size) => ({
    sku: i + "-" + size,
    design: i,
    name,
    category,
    price,
    color,
    size,
    stock: 12,
  }));
});
export type Item = (typeof catalog)[number];
