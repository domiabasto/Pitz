/** Aplica las migraciones SQL de drizzle/migrations (sólo aditivas). Uso: pnpm db:migrate */
import "dotenv/config";
import { drizzle } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import mysql from "mysql2/promise";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("Falta DATABASE_URL");
const conn = await mysql.createConnection({ uri: url, multipleStatements: true });
await migrate(drizzle(conn), { migrationsFolder: "drizzle/migrations" });
console.log("Migraciones aplicadas.");
await conn.end();
