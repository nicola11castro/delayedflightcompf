/**
 * Idempotent schema touch-ups applied at boot, so a deploy never depends on
 * someone remembering to run `drizzle-kit push`. Full schema changes still go
 * through drizzle; this list only carries additive, safe statements.
 */
import { pool } from "./db";

const STATEMENTS = [
  `ALTER TABLE claims ADD COLUMN IF NOT EXISTS assigned_to varchar`,
  `ALTER TABLE claims ADD COLUMN IF NOT EXISTS kit_paid_cents integer`,
  `ALTER TABLE claims ADD COLUMN IF NOT EXISTS airline_reason_text text`,
];

export async function runMigrations(): Promise<void> {
  for (const sql of STATEMENTS) {
    try {
      await pool.query(sql);
    } catch (error) {
      // A missing table means the schema has not been pushed yet; drizzle will create it with the column.
      const code = (error as { code?: string }).code;
      if (code !== "42P01") throw error;
    }
  }
}
