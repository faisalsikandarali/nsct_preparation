-- Select your target database before importing (e.g. in phpMyAdmin or `mysql <db> < schema.sql`).
-- Tables use InnoDB with utf8mb4 inherited from the selected database.

CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(254) NOT NULL UNIQUE,
  semester VARCHAR(40) NOT NULL,
  university VARCHAR(120) NOT NULL,
  role ENUM('student', 'admin') NOT NULL DEFAULT 'student',
  password_hash VARCHAR(255) NOT NULL,
  is_verified TINYINT(1) NOT NULL DEFAULT 1,
  payment_status ENUM('approved', 'pending', 'rejected') NOT NULL DEFAULT 'approved',
  failed_login_attempts INT NOT NULL DEFAULT 0,
  locked_until BIGINT NULL,
  created_at DATETIME(3) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS categories (
  id VARCHAR(64) PRIMARY KEY,
  slug VARCHAR(64) NOT NULL UNIQUE,
  name VARCHAR(150) NOT NULL,
  short_name VARCHAR(60) NOT NULL,
  weight INT NOT NULL,
  topic_count INT NOT NULL,
  mcq_count INT NOT NULL,
  description TEXT NOT NULL,
  topics_json JSON NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS mcqs (
  id VARCHAR(64) PRIMARY KEY,
  area_id VARCHAR(64) NOT NULL,
  area_name VARCHAR(150) NOT NULL,
  topic VARCHAR(150) NOT NULL,
  difficulty ENUM('Easy', 'Moderate', 'Difficult') NOT NULL,
  question TEXT NOT NULL,
  option_a TEXT NOT NULL,
  option_b TEXT NOT NULL,
  option_c TEXT NOT NULL,
  option_d TEXT NOT NULL,
  correct_label ENUM('A', 'B', 'C', 'D') NOT NULL,
  explanation TEXT NOT NULL,
  created_at DATETIME(3) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS attempts (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL,
  mode ENUM('practice', 'mock') NOT NULL,
  area_id VARCHAR(64) NOT NULL,
  score INT NOT NULL,
  wrong_count INT NOT NULL,
  total INT NOT NULL,
  accuracy INT NOT NULL,
  duration_seconds INT NOT NULL,
  avg_seconds_per_question DECIMAL(6, 1) NOT NULL,
  competition_score INT NOT NULL,
  created_at DATETIME(3) NOT NULL,
  INDEX idx_attempts_user_created (user_id, created_at DESC),
  CONSTRAINT fk_attempts_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_area_progress (
  user_id VARCHAR(64) NOT NULL,
  area_id VARCHAR(64) NOT NULL,
  answered INT NOT NULL DEFAULT 0,
  correct INT NOT NULL DEFAULT 0,
  topics_mastered INT NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, area_id),
  CONSTRAINT fk_progress_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_seen_mcqs (
  user_id VARCHAR(64) NOT NULL,
  mcq_id VARCHAR(64) NOT NULL,
  seen_at DATETIME(3) NOT NULL,
  PRIMARY KEY (user_id, mcq_id),
  CONSTRAINT fk_seen_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_seen_mcq FOREIGN KEY (mcq_id) REFERENCES mcqs(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS rankings (
  user_id VARCHAR(64) PRIMARY KEY,
  mode ENUM('practice', 'mock') NOT NULL,
  area_id VARCHAR(64) NOT NULL,
  correct_count INT NOT NULL,
  wrong_count INT NOT NULL,
  total_questions INT NOT NULL,
  accuracy INT NOT NULL,
  duration_seconds INT NOT NULL,
  avg_seconds_per_question DECIMAL(6, 1) NOT NULL,
  competition_score INT NOT NULL,
  updated_at DATETIME(3) NOT NULL,
  INDEX idx_rankings_order (
    competition_score DESC,
    correct_count DESC,
    wrong_count ASC,
    avg_seconds_per_question ASC
  ),
  CONSTRAINT fk_rankings_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS ads (
  id VARCHAR(64) PRIMARY KEY,
  title VARCHAR(120) NOT NULL,
  description VARCHAR(300) NOT NULL,
  cta_text VARCHAR(60) NOT NULL,
  target_url VARCHAR(255) NOT NULL,
  badge VARCHAR(40) NOT NULL,
  placement ENUM('top-banner', 'practice-inline', 'footer-spotlight', 'popup-interstitial') NOT NULL,
  theme ENUM('lime', 'dark', 'cream') NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME(3) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS contacts (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(254) NOT NULL,
  subject VARCHAR(150) NOT NULL,
  message TEXT NOT NULL,
  created_at DATETIME(3) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS blogs (
  id VARCHAR(64) PRIMARY KEY,
  slug VARCHAR(160) NOT NULL UNIQUE,
  title VARCHAR(180) NOT NULL,
  excerpt VARCHAR(320) NOT NULL,
  category VARCHAR(80) NOT NULL,
  read_time VARCHAR(32) NOT NULL,
  content TEXT NOT NULL,
  author VARCHAR(100) NOT NULL,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME(3) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS site_pages (
  slug VARCHAR(64) PRIMARY KEY,
  title VARCHAR(160) NOT NULL,
  subtitle VARCHAR(200) NOT NULL,
  sections_json JSON NOT NULL,
  updated_at DATETIME(3) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS payment_requests (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL,
  user_name VARCHAR(100) NOT NULL,
  user_email VARCHAR(254) NOT NULL,
  university VARCHAR(120) NOT NULL,
  semester VARCHAR(40) NOT NULL,
  method ENUM('jazzcash', 'easypaisa', 'bank') NOT NULL,
  amount_pkr INT NOT NULL,
  transaction_id VARCHAR(80) NOT NULL DEFAULT '',
  screenshot_data MEDIUMTEXT NULL,
  screenshot_hash VARCHAR(64) NULL,
  status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  rejection_reason VARCHAR(255) NULL,
  reviewed_by VARCHAR(254) NULL,
  reviewed_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL,
  INDEX idx_payment_status_created (status, created_at DESC),
  INDEX idx_payment_tid (transaction_id),
  INDEX idx_payment_hash (screenshot_hash),
  CONSTRAINT fk_payment_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
