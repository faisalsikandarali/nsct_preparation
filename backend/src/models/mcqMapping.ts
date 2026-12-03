import { MCQItem } from './nsctData';

const AREA_TO_COURSE_ID: Record<string, string> = {
  'programming-fundamentals': 'programming-fundamentals',
  oop: 'object-oriented-programming',
  'database-systems': 'database-systems',
  'data-structures': 'data-structures',
  'security-web': 'information-security',
  'computer-networks': 'computer-networks',
  'software-engineering': 'software-engineering',
  'operating-systems': 'operating-systems',
  'problem-solving': 'analysis-of-algorithms',
};

/**
 * Verified mapping from (areaId + "::" + topic) to the exact Phase 2 lesson slug.
 * Only direct, verified matches are included; unmapped topics remain undefined.
 */
const TOPIC_TO_LESSON_SLUG: Record<string, string> = {
  // Programming Fundamentals
  'programming-fundamentals::Variables, Data Types & Type Casting': 'variables-and-data-types',
  'programming-fundamentals::Operator Precedence & Short-Circuit Evaluation': 'variables-and-data-types',
  'programming-fundamentals::Bitwise Operators & Masking': 'variables-and-data-types',
  'programming-fundamentals::Conditional Branching & Switch Fallthrough': 'control-structures',
  'programming-fundamentals::Loops, Loop Invariants & Off-by-One Errors': 'control-structures',
  'programming-fundamentals::Functions, Scope & Lifetime': 'functions-and-stack',
  'programming-fundamentals::Pass-by-Value vs Pass-by-Reference': 'functions-and-stack',
  'programming-fundamentals::Call Stack & Stack Frames': 'functions-and-stack',
  'programming-fundamentals::Recursion & Tail Recursion': 'functions-and-stack',
  'programming-fundamentals::Dynamic Memory Allocation (Heap vs Stack)': 'functions-and-stack',

  // Object Oriented Programming
  'oop::Liskov Substitution & Dependency Inversion': 'abstract-classes-and-interfaces',

  // Database Systems
  'database-systems::1NF, 2NF, 3NF & BCNF Normalization': 'normalization-1nf-to-bcnf',
  'database-systems::Aggregation, GROUP BY & HAVING': 'sql-joins-and-aggregation',

  // Data Structures
  'data-structures::Binary Search Trees (BST)': 'trees-bst-and-graphs',
  'data-structures::Priority Queues & Binary Heaps': 'trees-bst-and-graphs',

  // Information Security
  'security-web::SQL Injection & Parameterized Queries': 'web-vulnerabilities-owasp',
  'security-web::Cryptographic Hash Functions & Salting': 'cryptography-and-signatures',

  // Computer Networks
  'computer-networks::IPv4 Addressing & CIDR Subnetting': 'ipv4-subnetting-cidr',
  'computer-networks::TCP 3-Way Handshake & Flow Control': 'tcp-vs-udp',

  // Software Engineering
  'software-engineering::Equivalence Partitioning & Boundary Value Analysis': 'software-testing-qa',

  // Operating Systems
  'operating-systems::Deadlock Conditions (Coffman) & Avoidance': 'deadlocks-and-conditions',
  'operating-systems::Page Replacement (FIFO, LRU, Optimal)': 'virtual-memory-and-paging',

  // Analysis of Algorithms
  'problem-solving::Time & Space Complexity (Big-O, Theta, Omega)': 'asymptotic-notations',
  'problem-solving::Recurrence Relations & Master Theorem': 'asymptotic-notations',
  'problem-solving::Dynamic Programming: Memoization vs Tabulation': 'greedy-and-dp',
  'problem-solving::Shortest Paths (Dijkstra & Bellman-Ford)': 'shortest-paths-graphs',
};

export function enrichMcqWithMapping(mcq: MCQItem): MCQItem {
  const courseId = mcq.courseId || AREA_TO_COURSE_ID[mcq.areaId];
  const topicKey = `${mcq.areaId}::${mcq.topic}`;
  const topicId = mcq.topicId || TOPIC_TO_LESSON_SLUG[topicKey];

  return {
    ...mcq,
    ...(courseId ? { courseId } : {}),
    ...(topicId ? { topicId } : {}),
  };
}
