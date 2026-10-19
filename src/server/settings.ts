// Global configuration stored in the `settings` table and editable from the admin.
// Every key has a default here, so the portal works before anything is saved.
import { eq } from "drizzle-orm";
import { getDb, schema } from "./db";
import { PLANS, type Plan } from "@/lib/plans";

export interface Settings {
  "pricing.plans": Plan[];
  "features.signup": boolean;
  "features.reviews": boolean;
  "features.chatSupport": boolean;
  "texts.portalWelcome": string;
  "cookies.policyVersion": string;
  "email.from": string;
}

export const DEFAULT_SETTINGS: Settings = {
  "pricing.plans": PLANS,
  "features.signup": true,
  "features.reviews": true,
  "features.chatSupport": false,
  "texts.portalWelcome": "Velkommen til din kundeportal. Her kan du redigere din hjemmeside og se dit abonnement.",
  "cookies.policyVersion": "2026-10-01",
  "email.from": "NemWeb <hej@nemweb.dk>",
};

export type SettingKey = keyof Settings;
export type SettingValue<K extends SettingKey> = Settings[K];

export async function getSetting<K extends SettingKey>(key: K): Promise<SettingValue<K>> {
  const db = await getDb();
  const [row] = await db.select().from(schema.settings).where(eq(schema.settings.key, key));
  return (row?.value as SettingValue<K> | undefined) ?? DEFAULT_SETTINGS[key];
}

export async function setSetting<K extends SettingKey>(key: K, value: SettingValue<K>, userId?: string) {
  const db = await getDb();
  await db
    .insert(schema.settings)
    .values({ key, value, updatedBy: userId ?? null })
    .onConflictDoUpdate({ target: schema.settings.key, set: { value, updatedBy: userId ?? null, updatedAt: new Date() } });
}
