export const roles = ["customer", "admin"] as const;
export type RoleName = (typeof roles)[number];
export const permissions = {
  customer: ["orders:own"],
  admin: ["orders:own", "orders:all", "inventory:update"],
} as const;
export type Permission = (typeof permissions)[RoleName][number];
