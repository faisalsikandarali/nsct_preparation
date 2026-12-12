import mysql, { Pool } from 'mysql2/promise';
import { enrichMcqWithMapping } from '../models/mcqMapping';
import { SAMPLE_MCQS, SUBJECT_AREAS } from '../models/nsctData';
import { buildDefaultPrivacyPage, buildDefaultSeedBlogs } from '../models/userStore';
import { hashPassword } from '../utils/security';
import { applyOneTimeMcqBankUpgrade } from './domainAndTopicMcqs';
import { applyOneTimeTopRankersSeed } from './seedTopRankers';

function getMysqlConfig() {
  return {
    host: process.env.MYSQL_HOST || '127.0.0.1',
    port: Number(process.env.MYSQL_PORT) || 3306,
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD ?? '',
    database: process.env.MYSQL_DATABASE || 'nsctpreparation',
  };
}

let pool: Pool | null = null;
let dbConnected = false;
let lastDbError: string | null = null;

export function getPool(): Pool {
  if (!pool) {
    const cfg = getMysqlConfig();
    pool = mysql.createPool({
      host: cfg.host,
      port: cfg.port,
      user: cfg.user,
      password: cfg.password,
      database: cfg.database,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      timezone: 'Z',
    });
  }
  return pool;
}

export function getDbStatus(): { connected: boolean; error: string | null } {
  return { connected: dbConnected, error: lastDbError };
}

const DDL_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(254) NOT NULL UNIQUE,
    semester VARCHAR(40) NOT NULL,
    university VARCHAR(120) NOT NULL,
    role ENUM('student', 'admin') NOT NULL DEFAULT 'student',
    password_hash VARCHAR(255) NOT NULL,
    is_verified TINYINT(1) NOT NULL DEFAULT 1,
    payment_status ENUM('approved', 'pending', 'rejected') NOT NULL DEFAULT 'approved',
    otp_code VARCHAR(16) NULL,
    otp_expires_at BIGINT NULL,
    otp_send_count INT NOT NULL DEFAULT 0,
    failed_login_attempts INT NOT NULL DEFAULT 0,
    locked_until BIGINT NULL,
    created_at DATETIME(3) NOT NULL
  ) ENGINE=InnoDB`,
  `CREATE TABLE IF NOT EXISTS categories (
    id VARCHAR(64) PRIMARY KEY,
    slug VARCHAR(64) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    short_name VARCHAR(60) NOT NULL,
    weight INT NOT NULL,
    topic_count INT NOT NULL,
    mcq_count INT NOT NULL,
    description TEXT NOT NULL,
    topics_json JSON NOT NULL
  ) ENGINE=InnoDB`,
  `CREATE TABLE IF NOT EXISTS mcqs (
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
    course_id VARCHAR(80) NULL,
    topic_id VARCHAR(120) NULL,
    cognitive_level VARCHAR(24) NULL,
    graduate_attribute VARCHAR(16) NULL,
    created_at DATETIME(3) NOT NULL,
    INDEX idx_mcqs_course_topic (course_id, topic_id)
  ) ENGINE=InnoDB`,
  `CREATE TABLE IF NOT EXISTS attempts (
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
  ) ENGINE=InnoDB`,
  `CREATE TABLE IF NOT EXISTS user_area_progress (
    user_id VARCHAR(64) NOT NULL,
    area_id VARCHAR(64) NOT NULL,
    answered INT NOT NULL DEFAULT 0,
    correct INT NOT NULL DEFAULT 0,
    topics_mastered INT NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, area_id),
    CONSTRAINT fk_progress_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  ) ENGINE=InnoDB`,
  `CREATE TABLE IF NOT EXISTS user_seen_mcqs (
    user_id VARCHAR(64) NOT NULL,
    mcq_id VARCHAR(64) NOT NULL,
    seen_at DATETIME(3) NOT NULL,
    PRIMARY KEY (user_id, mcq_id),
    CONSTRAINT fk_seen_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_seen_mcq FOREIGN KEY (mcq_id) REFERENCES mcqs(id) ON DELETE CASCADE
  ) ENGINE=InnoDB`,
  `CREATE TABLE IF NOT EXISTS rankings (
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
  ) ENGINE=InnoDB`,
  `CREATE TABLE IF NOT EXISTS ads (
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
  ) ENGINE=InnoDB`,
  `CREATE TABLE IF NOT EXISTS contacts (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(254) NOT NULL,
    subject VARCHAR(150) NOT NULL,
    message TEXT NOT NULL,
    created_at DATETIME(3) NOT NULL
  ) ENGINE=InnoDB`,
  `CREATE TABLE IF NOT EXISTS blogs (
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
  ) ENGINE=InnoDB`,
  `CREATE TABLE IF NOT EXISTS site_pages (
    slug VARCHAR(64) PRIMARY KEY,
    title VARCHAR(160) NOT NULL,
    subtitle VARCHAR(200) NOT NULL,
    sections_json JSON NOT NULL,
    updated_at DATETIME(3) NOT NULL
  ) ENGINE=InnoDB`,
  `CREATE TABLE IF NOT EXISTS user_learning_progress (
    user_id VARCHAR(64) PRIMARY KEY,
    completed_lessons_json JSON NOT NULL,
    in_progress_lessons_json JSON NOT NULL,
    bookmarked_lessons_json JSON NOT NULL,
    last_visited_json JSON NULL,
    updated_at DATETIME(3) NOT NULL,
    CONSTRAINT fk_learn_progress_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  ) ENGINE=InnoDB`,
  `CREATE TABLE IF NOT EXISTS mock_attempts (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL,
    programme_code VARCHAR(16) NOT NULL,
    programme_name VARCHAR(120) NOT NULL,
    config_label VARCHAR(120) NOT NULL,
    target_questions INT NOT NULL,
    duration_seconds INT NOT NULL,
    started_at DATETIME(3) NOT NULL,
    expires_at DATETIME(3) NOT NULL,
    submitted_at DATETIME(3) NULL,
    status ENUM('in_progress', 'submitted', 'expired') NOT NULL DEFAULT 'in_progress',
    snapshot_json JSON NOT NULL,
    answers_json JSON NOT NULL,
    marked_review_json JSON NOT NULL,
    score INT NULL,
    total_questions INT NOT NULL,
    percentage INT NULL,
    analysis_json JSON NULL,
    INDEX idx_mock_attempts_user_started (user_id, started_at DESC),
    CONSTRAINT fk_mock_attempts_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  ) ENGINE=InnoDB`,
  `CREATE TABLE IF NOT EXISTS part_b_attempts (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL,
    scenario_id VARCHAR(80) NOT NULL,
    scenario_title VARCHAR(180) NOT NULL,
    theme VARCHAR(100) NOT NULL,
    response_text MEDIUMTEXT NOT NULL,
    word_count INT NOT NULL DEFAULT 0,
    started_at DATETIME(3) NOT NULL,
    expires_at DATETIME(3) NOT NULL,
    submitted_at DATETIME(3) NULL,
    time_taken_seconds INT NOT NULL DEFAULT 0,
    status ENUM('draft', 'submitted') NOT NULL DEFAULT 'draft',
    ai_status ENUM('evaluated', 'ai_unavailable', 'not_requested') NOT NULL DEFAULT 'not_requested',
    ai_message VARCHAR(400) NULL,
    estimated_score INT NULL,
    feedback_json JSON NULL,
    INDEX idx_part_b_user_started (user_id, started_at DESC),
    CONSTRAINT fk_part_b_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  ) ENGINE=InnoDB`,
  `CREATE TABLE IF NOT EXISTS user_study_planner (
    user_id VARCHAR(64) PRIMARY KEY,
    daily_goal_minutes INT NOT NULL DEFAULT 60,
    weekly_lesson_target INT NOT NULL DEFAULT 5,
    weekly_mock_target INT NOT NULL DEFAULT 2,
    tasks_json JSON NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    CONSTRAINT fk_planner_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  ) ENGINE=InnoDB`,
  `CREATE TABLE IF NOT EXISTS user_achievements (
    user_id VARCHAR(64) NOT NULL,
    badge_id VARCHAR(64) NOT NULL,
    unlocked_at DATETIME(3) NOT NULL,
    PRIMARY KEY (user_id, badge_id),
    CONSTRAINT fk_ach_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  ) ENGINE=InnoDB`,
  `CREATE TABLE IF NOT EXISTS payment_requests (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL,
    user_name VARCHAR(100) NOT NULL,
    user_email VARCHAR(254) NOT NULL,
    university VARCHAR(120) NOT NULL,
    semester VARCHAR(40) NOT NULL,
    method ENUM('jazzcash', 'easypaisa', 'bank') NOT NULL,
    amount_pkr INT NOT NULL,
    coupon_code VARCHAR(40) NULL,
    discount_pkr INT NOT NULL DEFAULT 0,
    detected_amount_pkr INT NULL,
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
  ) ENGINE=InnoDB`,
];

async function seedIfEmpty(activePool: Pool): Promise<void> {
  const [[catCount]] = await activePool.query<mysql.RowDataPacket[]>(
    'SELECT COUNT(*) AS cnt FROM categories'
  );
  if (Number(catCount.cnt) === 0) {
    for (const area of SUBJECT_AREAS) {
      await activePool.execute(
        `INSERT INTO categories (id, slug, name, short_name, weight, topic_count, mcq_count, description, topics_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          area.id,
          area.slug,
          area.name,
          area.shortName,
          area.weight,
          area.topicCount,
          area.mcqCount,
          area.description,
          JSON.stringify(area.topics),
        ]
      );
    }
  }

  const [[mcqCount]] = await activePool.query<mysql.RowDataPacket[]>(
    'SELECT COUNT(*) AS cnt FROM mcqs'
  );
  if (Number(mcqCount.cnt) === 0) {
    const now = new Date();
    for (const rawQ of SAMPLE_MCQS) {
      const q = enrichMcqWithMapping(rawQ);
      await activePool.execute(
        `INSERT INTO mcqs (id, area_id, area_name, topic, difficulty, question, option_a, option_b, option_c, option_d, correct_label, explanation, course_id, topic_id, cognitive_level, graduate_attribute, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          q.id,
          q.areaId,
          q.areaName,
          q.topic,
          q.difficulty,
          q.question,
          q.options[0].text,
          q.options[1].text,
          q.options[2].text,
          q.options[3].text,
          q.correctLabel,
          q.explanation,
          q.courseId ?? null,
          q.topicId ?? null,
          q.cognitiveLevel ?? null,
          q.graduateAttribute ?? null,
          now,
        ]
      );
    }
  }

  const [[userCount]] = await activePool.query<mysql.RowDataPacket[]>(
    'SELECT COUNT(*) AS cnt FROM users'
  );
  if (Number(userCount.cnt) === 0) {
    const demoAdminId = 'usr-admin-demo';
    const adminCreated = new Date(Date.now() - 86400000 * 14);

    await activePool.execute(
      `INSERT INTO users (id, name, email, semester, university, role, password_hash, failed_login_attempts, locked_until, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, NULL, ?)`,
      [
        demoAdminId,
        'NSCT Admin',
        'muhammadfaisal013612@gmail.com',
        'Graduate / Alumni',
        'FAST-NUCES',
        'admin',
        hashPassword('Muhammad786@@'),
        adminCreated,
      ]
    );
  } else {
    await activePool.execute(
      `UPDATE users SET email = ?, password_hash = ? WHERE id = 'usr-admin-demo' AND role = 'admin'`,
      ['muhammadfaisal013612@gmail.com', hashPassword('Muhammad786@@')]
    );
    await activePool.execute(`DELETE FROM users WHERE id = 'usr-student-demo'`);
  }

  const [[adCount]] = await activePool.query<mysql.RowDataPacket[]>(
    'SELECT COUNT(*) AS cnt FROM ads'
  );
  if (Number(adCount.cnt) === 0) {
    await activePool.execute(
      `INSERT INTO ads (id, title, description, cta_text, target_url, badge, placement, theme, is_active, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'ad-seed-1',
        'HEC NSCT Fall Mock Batch Open',
        'Attempt the full 100-question weighted mock test and compare your readiness across all 10 areas.',
        'Start Mock Test',
        '/practice',
        'Featured',
        'top-banner',
        'lime',
        false,
        new Date(),
      ]
    );
  }

  const [[blogCount]] = await activePool.query<mysql.RowDataPacket[]>(
    'SELECT COUNT(*) AS cnt FROM blogs'
  );
  if (Number(blogCount.cnt) === 0) {
    for (const b of buildDefaultSeedBlogs()) {
      await activePool.execute(
        `INSERT INTO blogs (id, slug, title, excerpt, category, read_time, content, author, is_published, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          b.id,
          b.slug,
          b.title,
          b.excerpt,
          b.category,
          b.readTime,
          b.content,
          b.author,
          b.isPublished,
          new Date(b.createdAt),
        ]
      );
    }
  }

  const [[pageCount]] = await activePool.query<mysql.RowDataPacket[]>(
    "SELECT COUNT(*) AS cnt FROM site_pages WHERE slug = 'privacy'"
  );
  if (Number(pageCount.cnt) === 0) {
    const privacy = buildDefaultPrivacyPage();
    await activePool.execute(
      `INSERT INTO site_pages (slug, title, subtitle, sections_json, updated_at)
       VALUES (?, ?, ?, ?, ?)`,
      [
        privacy.slug,
        privacy.title,
        privacy.subtitle,
        JSON.stringify(privacy.sections),
        new Date(privacy.updatedAt),
      ]
    );
  }
}

async function ensureMcqPhase2Columns(activePool: Pool, databaseName: string): Promise<void> {
  const columnsToAdd: Array<{ name: string; definition: string }> = [
    { name: 'course_id', definition: 'VARCHAR(80) NULL' },
    { name: 'topic_id', definition: 'VARCHAR(120) NULL' },
    { name: 'cognitive_level', definition: 'VARCHAR(24) NULL' },
    { name: 'graduate_attribute', definition: 'VARCHAR(16) NULL' },
  ];

  for (const col of columnsToAdd) {
    const [existing] = await activePool.query<mysql.RowDataPacket[]>(
      `SELECT COUNT(*) AS cnt
       FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'mcqs' AND COLUMN_NAME = ?`,
      [databaseName, col.name]
    );
    if (Number(existing[0]?.cnt || 0) === 0) {
      await activePool.query(`ALTER TABLE mcqs ADD COLUMN ${col.name} ${col.definition}`);
    }
  }
}

async function ensureUserOtpColumns(
  activePool: mysql.Pool,
  databaseName: string
): Promise<void> {
  const columnsToAdd = [
    { name: 'is_verified', definition: 'TINYINT(1) NOT NULL DEFAULT 1' },
    { name: 'otp_code', definition: 'VARCHAR(16) NULL' },
    { name: 'otp_expires_at', definition: 'BIGINT NULL' },
    { name: 'otp_send_count', definition: 'INT NOT NULL DEFAULT 0' },
  ];

  for (const col of columnsToAdd) {
    const [existing] = await activePool.query<mysql.RowDataPacket[]>(
      `SELECT COUNT(*) AS cnt
       FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users' AND COLUMN_NAME = ?`,
      [databaseName, col.name]
    );
    if (Number(existing[0]?.cnt || 0) === 0) {
      await activePool.query(`ALTER TABLE users ADD COLUMN ${col.name} ${col.definition}`);
    }
  }
}

async function ensureUserPaymentColumn(
  activePool: mysql.Pool,
  databaseName: string
): Promise<void> {
  const [existing] = await activePool.query<mysql.RowDataPacket[]>(
    `SELECT COUNT(*) AS cnt
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users' AND COLUMN_NAME = 'payment_status'`,
    [databaseName]
  );
  if (Number(existing[0]?.cnt || 0) === 0) {
    await activePool.query(
      `ALTER TABLE users ADD COLUMN payment_status ENUM('approved', 'pending', 'rejected') NOT NULL DEFAULT 'approved'`
    );
  }
  try {
    const [colRows] = await activePool.query<mysql.RowDataPacket[]>(
      `SELECT COLUMN_TYPE FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'payment_requests' AND COLUMN_NAME = 'method'`,
      [databaseName]
    );
    const colType = String(colRows[0]?.COLUMN_TYPE || '');
    if (colType && !colType.includes('bank')) {
      await activePool.query(
        `ALTER TABLE payment_requests MODIFY COLUMN method ENUM('jazzcash', 'easypaisa', 'bank') NOT NULL`
      );
    }
    const extraCols = [
      { name: 'coupon_code', def: 'VARCHAR(40) NULL' },
      { name: 'discount_pkr', def: 'INT NOT NULL DEFAULT 0' },
      { name: 'detected_amount_pkr', def: 'INT NULL' },
    ];
    for (const col of extraCols) {
      const [cRows] = await activePool.query<mysql.RowDataPacket[]>(
        `SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'payment_requests' AND COLUMN_NAME = ?`,
        [databaseName, col.name]
      );
      if (Number(cRows[0]?.cnt || 0) === 0) {
        await activePool.query(`ALTER TABLE payment_requests ADD COLUMN ${col.name} ${col.def}`);
      }
    }
  } catch {
    // ignore if table not yet created
  }
}

async function ensureMcqsDropCategoryFk(
  activePool: mysql.Pool,
  databaseName: string
): Promise<void> {
  try {
    const [rows] = await activePool.query<mysql.RowDataPacket[]>(
      `SELECT CONSTRAINT_NAME
       FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'mcqs' AND CONSTRAINT_TYPE = 'FOREIGN KEY' AND CONSTRAINT_NAME = 'fk_mcqs_category'`,
      [databaseName]
    );
    if (rows.length > 0) {
      await activePool.query('ALTER TABLE mcqs DROP FOREIGN KEY fk_mcqs_category');
      console.log('[MySQL] Dropped fk_mcqs_category so Domain Core course MCQs can be stored.');
    }
  } catch (err) {
    console.warn('[MySQL] Could not drop fk_mcqs_category:', err instanceof Error ? err.message : err);
  }
}

export async function initDatabase(): Promise<void> {
  const cfg = getMysqlConfig();
  try {
    // Ensure database exists when credentials allow it; managed/shared hosting
    // users often only have access to a pre-created database.
    try {
      const bootstrap = await mysql.createConnection({
        host: cfg.host,
        port: cfg.port,
        user: cfg.user,
        password: cfg.password,
      });
      try {
        await bootstrap.query(
          `CREATE DATABASE IF NOT EXISTS \`${cfg.database.replace(/`/g, '')}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
        );
      } finally {
        await bootstrap.end().catch(() => { });
      }
    } catch {
      // Proceed and connect directly to MYSQL_DATABASE below.
    }

    const activePool = getPool();
    for (const ddl of DDL_STATEMENTS) {
      await activePool.query(ddl);
    }
    await ensureMcqPhase2Columns(activePool, cfg.database);
    await ensureUserOtpColumns(activePool, cfg.database);
    await ensureUserPaymentColumn(activePool, cfg.database);
    await ensureMcqsDropCategoryFk(activePool, cfg.database);
    await seedIfEmpty(activePool);

    dbConnected = true;
    lastDbError = null;
    console.log(`[MySQL] Connected to ${cfg.host}:${cfg.port}/${cfg.database}`);

    try {
      await applyOneTimeMcqBankUpgrade(activePool);
    } catch (upgradeErr) {
      console.error(
        '[MySQL] MCQ Bank upgrade failed:',
        upgradeErr instanceof Error ? upgradeErr.message : upgradeErr
      );
    }

    try {
      await applyOneTimeTopRankersSeed(activePool);
    } catch (rankSeedErr) {
      console.error(
        '[MySQL] Top 10 rankers seed failed:',
        rankSeedErr instanceof Error ? rankSeedErr.message : rankSeedErr
      );
    }
  } catch (err) {
    dbConnected = false;
    lastDbError = err instanceof Error ? err.message : 'Unable to connect to MySQL';
    console.error(`[MySQL] Connection failed: ${lastDbError}`);
  }
}
