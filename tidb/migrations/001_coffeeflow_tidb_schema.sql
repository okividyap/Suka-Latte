CREATE DATABASE IF NOT EXISTS coffeeflow_pos DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS coffeeflow_pos.pos_realtime_snapshots (
  outlet_slug VARCHAR(100) NOT NULL,
  state_json JSON NOT NULL,
  updated_by VARCHAR(120) DEFAULT 'pos',
  client_id VARCHAR(64) DEFAULT NULL,
  version BIGINT NOT NULL DEFAULT 1,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (outlet_slug),
  INDEX idx_snapshots_updated_at (updated_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS coffeeflow_pos.staff_accounts (
  id VARCHAR(64) NOT NULL,
  outlet_slug VARCHAR(100) NOT NULL DEFAULT 'coffeeflow-dps',
  name VARCHAR(150) NOT NULL,
  email VARCHAR(180) DEFAULT '',
  role ENUM('SUPER_ADMIN', 'ADMIN', 'STAFF', 'BARISTA', 'KITCHEN') NOT NULL,
  label VARCHAR(120) NOT NULL,
  pin_code VARCHAR(16) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_staff_outlet_role (outlet_slug, role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS coffeeflow_pos.staff_attendance (
  id VARCHAR(64) NOT NULL,
  outlet_slug VARCHAR(100) NOT NULL DEFAULT 'coffeeflow-dps',
  staff_id VARCHAR(64) NOT NULL,
  staff_name VARCHAR(150) NOT NULL,
  staff_role VARCHAR(32) NOT NULL,
  clock_in_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  clock_out_at TIMESTAMP NULL DEFAULT NULL,
  duration_minutes INT NULL DEFAULT NULL,
  notes TEXT,
  PRIMARY KEY (id),
  INDEX idx_attendance_staff_in (staff_id, clock_in_at),
  INDEX idx_attendance_outlet (outlet_slug, clock_in_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS coffeeflow_pos.dining_tables (
  id VARCHAR(64) NOT NULL,
  outlet_slug VARCHAR(100) NOT NULL DEFAULT 'coffeeflow-dps',
  table_code VARCHAR(24) NOT NULL,
  display_name VARCHAR(100) NOT NULL,
  section VARCHAR(80) DEFAULT 'Indoor',
  capacity INT NOT NULL DEFAULT 4,
  qr_token_hash VARCHAR(128) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'AVAILABLE',
  PRIMARY KEY (id),
  UNIQUE KEY uq_outlet_table_code (outlet_slug, table_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS coffeeflow_pos.products (
  id VARCHAR(64) NOT NULL,
  outlet_slug VARCHAR(100) NOT NULL DEFAULT 'coffeeflow-dps',
  category_id VARCHAR(64) NOT NULL,
  station_id ENUM('BAR', 'KITCHEN') NOT NULL,
  name VARCHAR(180) NOT NULL,
  price BIGINT NOT NULL DEFAULT 0,
  description TEXT,
  image_path TEXT,
  is_available TINYINT(1) NOT NULL DEFAULT 1,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_products_outlet_station (outlet_slug, station_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS coffeeflow_pos.orders (
  id VARCHAR(64) NOT NULL,
  outlet_slug VARCHAR(100) NOT NULL DEFAULT 'coffeeflow-dps',
  order_number VARCHAR(32) NOT NULL,
  order_type ENUM('DINE_IN', 'TAKEAWAY') NOT NULL DEFAULT 'DINE_IN',
  table_code VARCHAR(24) DEFAULT NULL,
  table_name VARCHAR(120) DEFAULT NULL,
  order_status VARCHAR(40) NOT NULL,
  payment_status VARCHAR(24) NOT NULL DEFAULT 'UNPAID',
  version INT NOT NULL DEFAULT 1,
  subtotal BIGINT NOT NULL DEFAULT 0,
  discount_total BIGINT NOT NULL DEFAULT 0,
  service_charge_total BIGINT NOT NULL DEFAULT 0,
  tax_total BIGINT NOT NULL DEFAULT 0,
  grand_total BIGINT NOT NULL DEFAULT 0,
  is_complimentary TINYINT(1) NOT NULL DEFAULT 0,
  customer_note TEXT,
  void_reason TEXT,
  confirmed_by VARCHAR(120) DEFAULT NULL,
  submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  confirmed_at TIMESTAMP NULL DEFAULT NULL,
  completed_at TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (id),
  INDEX idx_orders_outlet_status (outlet_slug, order_status),
  INDEX idx_orders_submitted_at (submitted_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS coffeeflow_pos.order_items (
  id VARCHAR(64) NOT NULL,
  order_id VARCHAR(64) NOT NULL,
  product_id VARCHAR(64) DEFAULT NULL,
  product_name VARCHAR(180) NOT NULL,
  station_id ENUM('BAR', 'KITCHEN') NOT NULL,
  unit_price BIGINT NOT NULL DEFAULT 0,
  quantity INT NOT NULL DEFAULT 1,
  line_total BIGINT NOT NULL DEFAULT 0,
  item_note TEXT,
  modifiers_json JSON,
  item_status VARCHAR(32) NOT NULL DEFAULT 'QUEUED',
  is_addon TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  INDEX idx_order_items_order (order_id),
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES coffeeflow_pos.orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS coffeeflow_pos.payments (
  id VARCHAR(64) NOT NULL,
  order_id VARCHAR(64) NOT NULL,
  method ENUM('CASH', 'QRIS', 'EDC_BRI', 'COMPLIMENTARY') NOT NULL,
  reference_code VARCHAR(120) DEFAULT NULL,
  card_type VARCHAR(64) DEFAULT NULL,
  amount_due BIGINT NOT NULL DEFAULT 0,
  amount_received BIGINT NOT NULL DEFAULT 0,
  change_amount BIGINT NOT NULL DEFAULT 0,
  received_by VARCHAR(120) DEFAULT NULL,
  paid_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_payments_order (order_id),
  INDEX idx_payments_method_paid (method, paid_at),
  CONSTRAINT fk_payments_order FOREIGN KEY (order_id) REFERENCES coffeeflow_pos.orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS coffeeflow_pos.inventory_items (
  id VARCHAR(64) NOT NULL,
  outlet_slug VARCHAR(100) NOT NULL DEFAULT 'coffeeflow-dps',
  name VARCHAR(160) NOT NULL,
  unit VARCHAR(32) NOT NULL,
  stock_quantity DOUBLE NOT NULL DEFAULT 0,
  minimum_stock DOUBLE NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_inventory_outlet (outlet_slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS coffeeflow_pos.stock_movements (
  id VARCHAR(64) NOT NULL,
  outlet_slug VARCHAR(100) NOT NULL DEFAULT 'coffeeflow-dps',
  inventory_item_id VARCHAR(64) NOT NULL,
  item_name VARCHAR(160) NOT NULL,
  movement_type ENUM('CONSUMPTION', 'PURCHASE', 'ADJUSTMENT', 'RELEASE') NOT NULL,
  quantity_delta DOUBLE NOT NULL,
  unit VARCHAR(32) NOT NULL,
  reason TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_stock_movements_item (inventory_item_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS coffeeflow_pos.daily_cash_entries (
  id VARCHAR(64) NOT NULL,
  outlet_slug VARCHAR(100) NOT NULL DEFAULT 'coffeeflow-dps',
  entry_type ENUM('INCOME', 'EXPENSE') NOT NULL,
  category VARCHAR(80) NOT NULL,
  description TEXT NOT NULL,
  amount BIGINT NOT NULL DEFAULT 0,
  recorded_by VARCHAR(120) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_daily_cash_outlet_date (outlet_slug, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS coffeeflow_pos.cash_shifts (
  id VARCHAR(64) NOT NULL,
  outlet_slug VARCHAR(100) NOT NULL DEFAULT 'coffeeflow-dps',
  shift_name VARCHAR(100) NOT NULL,
  status ENUM('OPEN', 'CLOSED') NOT NULL DEFAULT 'OPEN',
  opened_by VARCHAR(120) DEFAULT NULL,
  closed_by VARCHAR(120) DEFAULT NULL,
  opening_cash BIGINT NOT NULL DEFAULT 0,
  expected_cash BIGINT NOT NULL DEFAULT 0,
  actual_cash BIGINT NULL DEFAULT NULL,
  difference BIGINT NOT NULL DEFAULT 0,
  notes TEXT,
  opened_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  closed_at TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (id),
  INDEX idx_cash_shifts_outlet (outlet_slug, opened_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS coffeeflow_pos.audit_logs (
  id VARCHAR(64) NOT NULL,
  outlet_slug VARCHAR(100) NOT NULL DEFAULT 'coffeeflow-dps',
  actor_name VARCHAR(120) NOT NULL,
  action VARCHAR(80) NOT NULL,
  entity_type VARCHAR(60) NOT NULL,
  entity_id VARCHAR(120) DEFAULT NULL,
  details TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_audit_logs_outlet_time (outlet_slug, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
