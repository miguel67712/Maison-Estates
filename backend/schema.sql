-- =================================================================
-- Maison Estates – Full MySQL Schema
-- Covers: users, refresh_tokens, properties, property_images,
--         favorites, inquiries, booking_requests, transactions, audit_log
-- Run once:  mysql -u root -p < schema.sql
-- =================================================================

CREATE DATABASE IF NOT EXISTS maison_estates
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE maison_estates;

-- ── Users (FR-1..5) ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id            CHAR(36)     PRIMARY KEY,
  full_name     VARCHAR(255) NOT NULL,
  email         VARCHAR(320) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  phone         VARCHAR(30),
  avatar_url    TEXT,
  bio           TEXT,
  role          ENUM('customer','agent','owner','admin') NOT NULL DEFAULT 'customer',
  is_active     TINYINT(1)   NOT NULL DEFAULT 1,
  reset_token   VARCHAR(255),
  reset_expires DATETIME,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email),
  INDEX idx_role  (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Refresh Tokens (JWT rotation security) ────────────────────
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id         CHAR(36)     PRIMARY KEY,
  user_id    CHAR(36)     NOT NULL,
  token      VARCHAR(512) NOT NULL UNIQUE,
  expires_at DATETIME     NOT NULL,
  revoked    TINYINT(1)   NOT NULL DEFAULT 0,
  ip_address VARCHAR(45),
  user_agent TEXT,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_rt_user    (user_id),
  INDEX idx_rt_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Properties (FR-6..15) ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS properties (
  id            CHAR(36)      PRIMARY KEY,
  owner_id      CHAR(36)      NOT NULL,
  title         VARCHAR(255)  NOT NULL,
  description   TEXT          NOT NULL,
  price         DECIMAL(15,2) NOT NULL CHECK (price >= 0),
  listing_kind  ENUM('rent','sale') NOT NULL,
  property_type ENUM('house','apartment','condo','villa','studio','commercial','land') NOT NULL,
  status        ENUM('pending','approved','rejected','sold','rented') NOT NULL DEFAULT 'pending',
  bedrooms      INT           NOT NULL DEFAULT 0,
  bathrooms     INT           NOT NULL DEFAULT 0,
  area_sqft     DECIMAL(10,2),
  city          VARCHAR(255)  NOT NULL,
  address       TEXT          NOT NULL,
  latitude      DECIMAL(10,7),
  longitude     DECIMAL(10,7),
  contact_name  VARCHAR(255),
  contact_email VARCHAR(320),
  contact_phone VARCHAR(30),
  views         INT           NOT NULL DEFAULT 0,
  featured      TINYINT(1)    NOT NULL DEFAULT 0,
  created_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_status (status),
  INDEX idx_kind   (listing_kind),
  INDEX idx_city   (city),
  INDEX idx_owner  (owner_id),
  INDEX idx_price  (price),
  FULLTEXT INDEX ft_search (title, description, city, address)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Property Images (FR-7, FR-17) ─────────────────────────────
CREATE TABLE IF NOT EXISTS property_images (
  id            CHAR(36) PRIMARY KEY,
  property_id   CHAR(36) NOT NULL,
  image_url     TEXT     NOT NULL,
  display_order INT      NOT NULL DEFAULT 0,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
  INDEX idx_pimg (property_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Favorites (FR-21..23) ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS favorites (
  user_id     CHAR(36) NOT NULL,
  property_id CHAR(36) NOT NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, property_id),
  FOREIGN KEY (user_id)     REFERENCES users(id)      ON DELETE CASCADE,
  FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Inquiries / Messages (FR-20, FR-24..26) ───────────────────
CREATE TABLE IF NOT EXISTS inquiries (
  id           CHAR(36)  PRIMARY KEY,
  property_id  CHAR(36)  NOT NULL,
  sender_id    CHAR(36),
  recipient_id CHAR(36)  NOT NULL,
  sender_name  VARCHAR(255) NOT NULL,
  sender_email VARCHAR(320) NOT NULL,
  sender_phone VARCHAR(30),
  message      TEXT      NOT NULL,
  inquiry_type ENUM('general','viewing','rental','purchase') NOT NULL DEFAULT 'general',
  status       ENUM('new','in_progress','approved','rejected','closed') NOT NULL DEFAULT 'new',
  created_at   DATETIME  NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (property_id)  REFERENCES properties(id) ON DELETE CASCADE,
  FOREIGN KEY (sender_id)    REFERENCES users(id)      ON DELETE SET NULL,
  FOREIGN KEY (recipient_id) REFERENCES users(id)      ON DELETE CASCADE,
  INDEX idx_inq_prop (property_id),
  INDEX idx_inq_recv (recipient_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Booking / Viewing Requests (FR-27..30) ────────────────────
CREATE TABLE IF NOT EXISTS booking_requests (
  id             CHAR(36)  PRIMARY KEY,
  property_id    CHAR(36)  NOT NULL,
  requester_id   CHAR(36)  NOT NULL,
  request_type   ENUM('viewing','rental','purchase') NOT NULL DEFAULT 'viewing',
  status         ENUM('pending','approved','rejected','cancelled') NOT NULL DEFAULT 'pending',
  preferred_date DATE,
  message        TEXT,
  agent_notes    TEXT,
  created_at     DATETIME  NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME  NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (property_id)  REFERENCES properties(id) ON DELETE CASCADE,
  FOREIGN KEY (requester_id) REFERENCES users(id)      ON DELETE CASCADE,
  INDEX idx_br_prop (property_id),
  INDEX idx_br_user (requester_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Transactions (FR-31..34) ──────────────────────────────────
CREATE TABLE IF NOT EXISTS transactions (
  id             CHAR(36)      PRIMARY KEY,
  user_id        CHAR(36)      NOT NULL,
  property_id    CHAR(36)      NOT NULL,
  amount         DECIMAL(15,2) NOT NULL,
  currency       VARCHAR(10)   NOT NULL DEFAULT 'USD',
  payment_status ENUM('pending','completed','failed','refunded') NOT NULL DEFAULT 'pending',
  payment_method VARCHAR(50),
  reference      VARCHAR(255),
  notes          TEXT,
  created_at     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id)     REFERENCES users(id)      ON DELETE CASCADE,
  FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
  INDEX idx_txn_user   (user_id),
  INDEX idx_txn_prop   (property_id),
  INDEX idx_txn_status (payment_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Audit Log (FR-39, security) ───────────────────────────────
CREATE TABLE IF NOT EXISTS audit_log (
  id         BIGINT       PRIMARY KEY AUTO_INCREMENT,
  user_id    CHAR(36),
  action     VARCHAR(100) NOT NULL,
  entity     VARCHAR(100),
  entity_id  CHAR(36),
  ip_address VARCHAR(45),
  detail     TEXT,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_audit_user (user_id),
  INDEX idx_audit_time (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
