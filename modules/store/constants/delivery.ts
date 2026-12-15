export const zoneIds = ["dhaka", "outside"] as const;
export type Zone = (typeof zoneIds)[number];
export const delivery = {
  dhaka: { label: "Dhaka city", fee: 60 },
  outside: { label: "Outside Dhaka city", fee: 120 },
} satisfies Record<Zone, { label: string; fee: number }>;
export const money = (amount: number) => "৳" + amount.toLocaleString("en-BD");
