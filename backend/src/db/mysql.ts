import mysql, { Pool } from 'mysql2/promise';
import { SAMPLE_MCQS, SUBJECT_AREAS } from '../models/nsctData';
import { buildDefaultPrivacyPage, buildDefaultSeedBlogs } from '../models/userStore';
import { hashPassword } from '../utils/security';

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
    created_at DATETIME(3) NOT NULL,
    CONSTRAINT fk_mcqs_category FOREIGN KEY (area_id) REFERENCES categories(id) ON DELETE CASCADE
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
    for (const q of SAMPLE_MCQS) {
      await activePool.execute(
        `INSERT INTO mcqs (id, area_id, area_name, topic, difficulty, question, option_a, option_b, option_c, option_d, correct_label, explanation, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
          now,
        ]
      );
    }
  }

  const [[userCount]] = await activePool.query<mysql.RowDataPacket[]>(
    'SELECT COUNT(*) AS cnt FROM users'
  );
  if (Number(userCount.cnt) === 0) {
    const demoStudentId = 'usr-student-demo';
    const demoAdminId = 'usr-admin-demo';
    const studentCreated = new Date(Date.now() - 86400000 * 7);
    const adminCreated = new Date(Date.now() - 86400000 * 14);

    await activePool.execute(
      `INSERT INTO users (id, name, email, semester, university, role, password_hash, failed_login_attempts, locked_until, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, NULL, ?)`,
      [
        demoStudentId,
        'NSCT Student',
        'student@nsctpreparation.com',
        '7th Semester',
        'NUST Islamabad',
        'student',
        hashPassword('Student@123'),
        studentCreated,
      ]
    );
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

    const attemptDate = new Date(Date.now() - 86400000 * 2);
    await activePool.execute(
      `INSERT INTO attempts (id, user_id, mode, area_id, score, wrong_count, total, accuracy, duration_seconds, avg_seconds_per_question, competition_score, created_at)
       VALUES (?, ?, 'mock', 'all', 18, 6, 24, 75, 360, 15.0, 2202, ?)`,
      ['att-seed-1', demoStudentId, attemptDate]
    );

    await activePool.execute(
      `INSERT INTO rankings (user_id, mode, area_id, correct_count, wrong_count, total_questions, accuracy, duration_seconds, avg_seconds_per_question, competition_score, updated_at)
       VALUES (?, 'mock', 'all', 18, 6, 24, 75, 360, 15.0, 2202, ?)`,
      [demoStudentId, attemptDate]
    );

    const initialProgress: Record<string, [number, number, number]> = {
      'problem-solving': [84, 67, 14],
      'programming-fundamentals': [62, 54, 12],
      'data-structures': [58, 49, 11],
      'database-systems': [45, 36, 9],
      'software-engineering': [32, 26, 7],
      'operating-systems': [28, 20, 6],
      'computer-networks': [25, 19, 5],
      oop: [22, 18, 6],
      'security-web': [18, 15, 4],
      'discrete-math': [16, 12, 4],
    };
    for (const [areaId, [answered, correct, topicsMastered]] of Object.entries(initialProgress)) {
      await activePool.execute(
        `INSERT INTO user_area_progress (user_id, area_id, answered, correct, topics_mastered)
         VALUES (?, ?, ?, ?, ?)`,
        [demoStudentId, areaId, answered, correct, topicsMastered]
      );
    }
  } else {
    await activePool.execute(
      `UPDATE users SET email = ?, password_hash = ? WHERE id = 'usr-admin-demo' AND email = 'admin@nsctpreparation.com'`,
      ['muhammadfaisal013612@gmail.com', hashPassword('Muhammad786@@')]
    );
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
        await bootstrap.end().catch(() => {});
      }
    } catch {
      // Proceed and connect directly to MYSQL_DATABASE below.
    }

    const activePool = getPool();
    for (const ddl of DDL_STATEMENTS) {
      await activePool.query(ddl);
    }
    await seedIfEmpty(activePool);

    dbConnected = true;
    lastDbError = null;
    console.log(`[MySQL] Connected to ${cfg.host}:${cfg.port}/${cfg.database}`);
  } catch (err) {
    dbConnected = false;
    lastDbError = err instanceof Error ? err.message : 'Unable to connect to MySQL';
    console.error(`[MySQL] Connection failed: ${lastDbError}`);
  }
}
