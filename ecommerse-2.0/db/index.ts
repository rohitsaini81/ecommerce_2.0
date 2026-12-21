import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url || !/^postgres(ql)?:\/\//.test(url)) {
  throw new Error("DATABASE_URL must be a PostgreSQL connection URL");
}
const globals = globalThis as typeof globalThis & { worldPeacePostgres?: ReturnType<typeof postgres> };
export const sqlClient = globals.worldPeacePostgres ?? postgres(url, { prepare: false });
globals.worldPeacePostgres = sqlClient;
export const db = drizzle(sqlClient, { schema });
export type DbInstance = typeof db;
