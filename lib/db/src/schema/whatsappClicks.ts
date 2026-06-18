import { pgTable, timestamp, uuid } from "drizzle-orm/pg-core";

export const whatsappClicksTable = pgTable("whatsapp_clicks", {
  id: uuid("id").primaryKey().defaultRandom(),
  productId: uuid("product_id").notNull(),
  clickedAt: timestamp("clicked_at", { withTimezone: true }).notNull().defaultNow(),
});

export type WhatsappClick = typeof whatsappClicksTable.$inferSelect;
