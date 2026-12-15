import { database } from "@/shared/api/database";
import { inventory } from "@/shared/api/schema";
import { catalog } from "@/modules/store/constants/catalog";
export async function GET() {
  try {
    const rows = await (await database()).select().from(inventory);
    return Response.json(
      catalog.flatMap((item) => {
        const row = rows.find((r) => r.sku === item.sku);
        return row ? [{ ...item, ...row }] : [];
      }),
    );
  } catch {
    return new Response(null, { status: 503 });
  }
}
