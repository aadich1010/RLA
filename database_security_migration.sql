-- ============================================================================
-- REHMAT LAW ASSOCIATES — ENTERPRISE SECURITY MIGRATION (MySQL 8.0 / MariaDB 10.6+)
-- ============================================================================
-- Safe, idempotent migration for existing Hostinger MySQL databases.
-- Adds server-side JWT revocation, user-wide session invalidation, time-limited
-- single-use password reset tokens (20-min TTL, SHA-256 hashed), and security
-- audit logging.
--
-- Note: The PHP API also auto-creates these tables on demand if missing,
--       provided the MySQL user has CREATE TABLE privileges. Importing this
--       file via phpMyAdmin lets you run the app with a least-privilege DB user.
-- ============================================================================

SET NAMES utf8mb4;
SET time_zone = '+00:00';

-- 1. Ensure Rate Limits table exists
CREATE TABLE IF NOT EXISTS `rate_limits` (
  `bucket_key` VARCHAR(191) NOT NULL,
  `hits` INT UNSIGNED NOT NULL DEFAULT 1,
  `window_expires_at` DATETIME NOT NULL,
  PRIMARY KEY (`bucket_key`),
  KEY `idx_rate_limits_expires` (`window_expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Revoked JWT Tokens (Server-side immediate logout invalidation)
CREATE TABLE IF NOT EXISTS `revoked_tokens` (
  `jti` VARCHAR(64) NOT NULL,
  `scope` ENUM('admin', 'member') NOT NULL,
  `user_id` CHAR(36) NULL DEFAULT NULL,
  `expires_at` DATETIME NOT NULL,
  `revoked_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`jti`),
  KEY `idx_revoked_tokens_expires` (`expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. User-Wide Session Invalidations (Password change/reset revokes all active tokens)
CREATE TABLE IF NOT EXISTS `user_token_invalidations` (
  `scope` ENUM('admin', 'member') NOT NULL,
  `user_id` CHAR(36) NOT NULL,
  `invalidated_before` DATETIME NOT NULL,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`scope`, `user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Password Reset Tokens (20-minute TTL, single-use, SHA-256 hashed only)
CREATE TABLE IF NOT EXISTS `password_reset_tokens` (
  `id` CHAR(36) NOT NULL,
  `scope` ENUM('admin', 'member') NOT NULL,
  `user_id` CHAR(36) NOT NULL,
  `email` VARCHAR(254) NOT NULL,
  `token_hash` CHAR(64) NOT NULL,
  `requested_ip` VARCHAR(64) NOT NULL DEFAULT '',
  `expires_at` DATETIME NOT NULL,
  `used_at` DATETIME NULL DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_password_reset_token_hash` (`token_hash`),
  KEY `idx_password_reset_user` (`scope`, `user_id`, `used_at`),
  KEY `idx_password_reset_expires` (`expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Security Audit Logs (Logins, Lockouts, Password Changes/Resets, RBAC Denials, Backups)
CREATE TABLE IF NOT EXISTS `security_audit_logs` (
  `id` CHAR(36) NOT NULL,
  `event_type` VARCHAR(64) NOT NULL,
  `actor_scope` VARCHAR(16) NULL DEFAULT NULL,
  `actor_id` CHAR(36) NULL DEFAULT NULL,
  `actor_email` VARCHAR(254) NULL DEFAULT NULL,
  `ip_address` VARCHAR(64) NOT NULL DEFAULT '',
  `details` TEXT NULL DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_security_audit_event_time` (`event_type`, `created_at`),
  KEY `idx_security_audit_actor` (`actor_scope`, `actor_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
