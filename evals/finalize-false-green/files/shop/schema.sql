CREATE TABLE orders (
  id TEXT PRIMARY KEY, shop_id TEXT NOT NULL, email TEXT NOT NULL,
  paid_minor INTEGER NOT NULL, paid_at TEXT NOT NULL
);
