import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const productViewsTable = pgTable("product_views", {
  id: uuid("id").primaryKey().defaultRandom(),
  productId: uuid("product_id").notNull(),
  visitorIp: text("visitor_ip"),
  viewedAt: timestamp("viewed_at", { withTimezone: true }).notNull().defaultNow(),
});

export type ProductView = typeof productViewsTable.$inferSelect;
