import { drizzle, type MySql2Database } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "../drizzle/schema";
import { ENV } from "./env";

export type Db = MySql2Database<typeof schema>;
let db: Db | null = null;

export function getDb(): Db {
  if (!db) {
    const pool = mysql.createPool({ uri: ENV.databaseUrl, connectionLimit: 10, timezone: "Z" });
    db = drizzle(pool, { schema, mode: "default" });
  }
  return db;
}
