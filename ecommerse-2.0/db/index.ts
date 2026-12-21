import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";

const rawDbUrl = process.env.DATABASE_URL ?? "./data/world-peace.db";
const dbPath = path.isAbsolute(rawDbUrl)
  ? rawDbUrl
  : path.resolve(/* turbopackIgnore: true */ process.cwd(), rawDbUrl);

type GlobalWithDb = typeof globalThis & {
  __worldPeaceDb?: BetterSQLite3Database<typeof schema>;
  __worldPeaceSqlite?: Database.Database;
};

const globalForDb = globalThis as GlobalWithDb;

function ensureSchema(sqlite: Database.Database) {
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");

  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      phone TEXT,
      role TEXT DEFAULT 'customer' NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique ON users (email);

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY NOT NULL,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS addresses (
      id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      label TEXT DEFAULT 'Home' NOT NULL,
      full_name TEXT NOT NULL,
      street TEXT NOT NULL,
      city TEXT NOT NULL,
      postal_code TEXT NOT NULL,
      country TEXT DEFAULT 'United States' NOT NULL,
      phone TEXT,
      is_default INTEGER DEFAULT false NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      slug TEXT NOT NULL,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      price REAL NOT NULL,
      description TEXT NOT NULL,
      image_url TEXT NOT NULL,
      sizes TEXT DEFAULT 'One Size' NOT NULL,
      stock INTEGER DEFAULT 25 NOT NULL,
      featured INTEGER DEFAULT false NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS products_slug_unique ON products (slug);

    CREATE TABLE IF NOT EXISTS cart_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      size TEXT DEFAULT 'One Size' NOT NULL,
      quantity INTEGER DEFAULT 1 NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS cart_items_user_product_size_idx
      ON cart_items (user_id, product_id, size);

    CREATE TABLE IF NOT EXISTS wishlist_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      created_at INTEGER NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS wishlist_user_product_idx
      ON wishlist_items (user_id, product_id);

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      author_name TEXT NOT NULL,
      rating INTEGER NOT NULL,
      title TEXT NOT NULL,
      comment TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS reviews_user_product_idx
      ON reviews (user_id, product_id);

    CREATE TABLE IF NOT EXISTS coupons (
      id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      code TEXT NOT NULL,
      discount_type TEXT NOT NULL,
      discount_value REAL NOT NULL,
      min_order_amount REAL DEFAULT 0 NOT NULL,
      active INTEGER DEFAULT true NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS coupons_code_unique ON coupons (code);

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status TEXT DEFAULT 'confirmed' NOT NULL,
      subtotal REAL DEFAULT 0 NOT NULL,
      shipping_cost REAL DEFAULT 0 NOT NULL,
      discount_amount REAL DEFAULT 0 NOT NULL,
      coupon_code TEXT,
      total_amount REAL NOT NULL,
      payment_method TEXT DEFAULT 'card' NOT NULL,
      shipping_name TEXT DEFAULT '' NOT NULL,
      shipping_address TEXT DEFAULT '' NOT NULL,
      shipping_city TEXT DEFAULT '' NOT NULL,
      shipping_postal TEXT DEFAULT '' NOT NULL,
      shipping_country TEXT DEFAULT 'United States' NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id),
      title TEXT NOT NULL,
      price REAL NOT NULL,
      size TEXT DEFAULT 'One Size' NOT NULL,
      quantity INTEGER NOT NULL,
      image_url TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      slug TEXT NOT NULL,
      title TEXT NOT NULL,
      excerpt TEXT NOT NULL,
      content TEXT NOT NULL,
      image_url TEXT NOT NULL,
      published_at INTEGER NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS posts_slug_unique ON posts (slug);

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      email TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS newsletter_subscribers_email_unique
      ON newsletter_subscribers (email);
  `);
}

function getDatabase() {
  if (!globalForDb.__worldPeaceSqlite) {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    const sqlite = new Database(dbPath);
    ensureSchema(sqlite);
    globalForDb.__worldPeaceSqlite = sqlite;
    globalForDb.__worldPeaceDb = drizzle(sqlite, { schema });
  }
  return globalForDb.__worldPeaceDb!;
}

export const db = getDatabase();
export type DbInstance = typeof db;
