export type Difficulty = 'Easy' | 'Moderate' | 'Difficult';

export interface SubjectArea {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  weight: number; // percentage out of 100
  topicCount: number; // sums to 149 across 10 areas
  mcqCount: number; // target bank size summing to 1000
  description: string;
  topics: string[];
}

export interface MCQItem {
  id: string;
  areaId: string;
  areaName: string;
  topic: string;
  difficulty: Difficulty;
  question: string;
  options: {
    label: 'A' | 'B' | 'C' | 'D';
    text: string;
  }[];
  correctLabel: 'A' | 'B' | 'C' | 'D';
  explanation: string;
  courseId?: string;
  topicId?: string;
  cognitiveLevel?: 'Understand' | 'Apply' | 'Analyze' | 'Evaluate';
  graduateAttribute?: 'GA2' | 'GA3' | 'GA4' | 'GA5';
}

export const SUBJECT_AREAS: SubjectArea[] = [
  {
    id: 'problem-solving',
    slug: 'problem-solving',
    name: 'Problem Solving & Algorithms',
    shortName: 'Problem Solving',
    weight: 20,
    topicCount: 22,
    mcqCount: 200,
    description: 'Asymptotic analysis, recursion, divide-and-conquer, greedy strategies, dynamic programming, and graph traversal.',
    topics: [
      'Time & Space Complexity (Big-O, Theta, Omega)',
      'Recurrence Relations & Master Theorem',
      'Divide and Conquer Paradigm',
      'Binary Search & Lower/Upper Bounds',
      'Two-Pointer & Sliding Window Techniques',
      'Sorting Algorithms & Stability',
      'Merge Sort & Quick Sort Analysis',
      'Counting, Radix & Bucket Sort',
      'Greedy Choice Property',
      'Activity Selection & Interval Scheduling',
      'Huffman Coding & Optimal Merge',
      'Minimum Spanning Trees (Kruskal & Prim)',
      'Shortest Paths (Dijkstra & Bellman-Ford)',
      'All-Pairs Shortest Paths (Floyd-Warshall)',
      'Dynamic Programming: Memoization vs Tabulation',
      '0/1 Knapsack & Coin Change',
      'Longest Common Subsequence & Edit Distance',
      'Breadth-First & Depth-First Search',
      'Topological Sort & Cycle Detection',
      'Backtracking & Branch-and-Bound',
      'String Matching (KMP & Rabin-Karp)',
      'P, NP, and NP-Completeness Basics',
    ],
  },
  {
    id: 'programming-fundamentals',
    slug: 'programming-fundamentals',
    name: 'Programming Fundamentals',
    shortName: 'Programming',
    weight: 15,
    topicCount: 18,
    mcqCount: 150,
    description: 'Control flow, functions, pointers, memory allocation, recursion tracing, and debugging edge cases.',
    topics: [
      'Variables, Data Types & Type Casting',
      'Operator Precedence & Short-Circuit Evaluation',
      'Bitwise Operators & Masking',
      'Conditional Branching & Switch Fallthrough',
      'Loops, Loop Invariants & Off-by-One Errors',
      'Functions, Scope & Lifetime',
      'Pass-by-Value vs Pass-by-Reference',
      'Call Stack & Stack Frames',
      'Recursion & Tail Recursion',
      '1D & 2D Arrays Memory Layout',
      'Strings & Null-Terminated Buffers',
      'Pointers & Pointer Arithmetic',
      'Dynamic Memory Allocation (Heap vs Stack)',
      'Dangling Pointers & Memory Leaks',
      'Structures, Unions & Enumerations',
      'File I/O & Stream Error Handling',
      'Preprocessor Macros & Header Guards',
      'Exception Handling & Assertions',
    ],
  },
  {
    id: 'data-structures',
    slug: 'data-structures',
    name: 'Data Structures',
    shortName: 'Data Structures',
    weight: 12,
    topicCount: 16,
    mcqCount: 120,
    description: 'Linear and non-linear structures, hashing, trees, heaps, tries, and amortized performance trade-offs.',
    topics: [
      'Static vs Dynamic Arrays',
      'Singly, Doubly & Circular Linked Lists',
      'Stack Applications & Expression Evaluation',
      'Queue, Circular Queue & Deque',
      'Priority Queues & Binary Heaps',
      'Hash Tables & Collision Resolution',
      'Open Addressing vs Separate Chaining',
      'Load Factor & Rehashing',
      'Binary Trees & Tree Traversals',
      'Binary Search Trees (BST)',
      'AVL Trees & Rotations',
      'Red-Black Tree Properties',
      'B-Trees & B+ Trees Indexing',
      'Tries & Prefix Lookup',
      'Disjoint Set Union (Union-Find)',
      'Graph Representations (Adjacency Matrix vs List)',
    ],
  },
  {
    id: 'database-systems',
    slug: 'database-systems',
    name: 'Database Systems',
    shortName: 'Databases',
    weight: 12,
    topicCount: 16,
    mcqCount: 120,
    description: 'Relational algebra, ER modeling, SQL querying, normalization, indexing, and ACID transaction control.',
    topics: [
      'DBMS Architecture & Three-Schema Model',
      'Entity-Relationship (ER) Modeling',
      'Relational Model & Integrity Constraints',
      'Primary, Candidate & Foreign Keys',
      'Relational Algebra Operations',
      'SQL Joins (Inner, Left, Right, Full, Self)',
      'Aggregation, GROUP BY & HAVING',
      'Correlated Subqueries & CTEs',
      'Functional Dependencies & Closure',
      '1NF, 2NF, 3NF & BCNF Normalization',
      'Denormalization & Read Trade-offs',
      'B+ Tree & Hash Indexes',
      'Query Execution Plans & Cost Estimation',
      'ACID Properties & Transaction States',
      'Concurrency Control, Locks & Deadlocks',
      'Isolation Levels & Recovery Logging',
    ],
  },
  {
    id: 'software-engineering',
    slug: 'software-engineering',
    name: 'Software Engineering',
    shortName: 'Software Eng.',
    weight: 10,
    topicCount: 15,
    mcqCount: 100,
    description: 'SDLC models, agile practices, requirements engineering, UML, testing levels, and architecture patterns.',
    topics: [
      'Waterfall, Spiral & Incremental Models',
      'Agile Manifesto, Scrum & Kanban',
      'Functional vs Non-Functional Requirements',
      'Use Case & User Story Specification',
      'Software Architecture Patterns (MVC, Layered, Microservices)',
      'Coupling & Cohesion Principles',
      'UML Class, Sequence & Activity Diagrams',
      'Unit, Integration, System & Acceptance Testing',
      'Black-Box vs White-Box Testing',
      'Equivalence Partitioning & Boundary Value Analysis',
      'Code Coverage Metrics',
      'Refactoring & Technical Debt',
      'Version Control & Branching Workflows',
      'CI/CD Pipelines & Automated Builds',
      'Software Maintenance & Risk Management',
    ],
  },
  {
    id: 'operating-systems',
    slug: 'operating-systems',
    name: 'Operating Systems',
    shortName: 'Operating Systems',
    weight: 8,
    topicCount: 14,
    mcqCount: 80,
    description: 'Processes, threads, CPU scheduling, synchronization, deadlocks, virtual memory, and file systems.',
    topics: [
      'OS Kernel Modes & System Calls',
      'Process Control Block & Context Switching',
      'User vs Kernel Threads',
      'CPU Scheduling (FCFS, SJF, SRTF, Round Robin)',
      'Race Conditions & Critical Section Problem',
      'Mutexes, Semaphores & Condition Variables',
      'Classic Synchronization Problems',
      'Deadlock Conditions (Coffman) & Avoidance',
      'Banker’s Algorithm Basics',
      'Paging, Page Tables & TLB',
      'Page Replacement (FIFO, LRU, Optimal)',
      'Thrashing & Working Set Model',
      'Disk Scheduling Algorithms',
      'File System Allocation & Inodes',
    ],
  },
  {
    id: 'computer-networks',
    slug: 'computer-networks',
    name: 'Computer Networks',
    shortName: 'Networks',
    weight: 8,
    topicCount: 14,
    mcqCount: 80,
    description: 'OSI & TCP/IP layers, IPv4 subnetting, routing, TCP congestion control, DNS, and HTTP protocols.',
    topics: [
      'OSI 7-Layer vs TCP/IP Model',
      'Switching Techniques (Circuit vs Packet)',
      'MAC Addressing & ARP Protocol',
      'Ethernet & CSMA/CD vs CSMA/CA',
      'IPv4 Addressing & CIDR Subnetting',
      'NAT, DHCP & ICMP',
      'Distance-Vector vs Link-State Routing',
      'TCP 3-Way Handshake & Flow Control',
      'TCP Congestion Control (AIMD, Slow Start)',
      'UDP Characteristics & Use Cases',
      'DNS Resolution Hierarchy',
      'HTTP/HTTPS Methods, Status Codes & Headers',
      'TLS/SSL Handshake Basics',
      'Firewalls, Proxies & VPN Fundamentals',
    ],
  },
  {
    id: 'oop',
    slug: 'oop',
    name: 'Object-Oriented Programming',
    shortName: 'OOP',
    weight: 6,
    topicCount: 12,
    mcqCount: 60,
    description: 'Encapsulation, inheritance, polymorphism, SOLID principles, interfaces, and GoF design patterns.',
    topics: [
      'Classes, Objects & Constructors',
      'Encapsulation & Access Modifiers',
      'Composition vs Inheritance',
      'Method Overloading vs Overriding',
      'Runtime Polymorphism & Virtual Dispatch',
      'Abstract Classes vs Interfaces',
      'SOLID Principles Overview',
      'Single Responsibility & Open-Closed Principle',
      'Liskov Substitution & Dependency Inversion',
      'Singleton & Factory Design Patterns',
      'Observer & Strategy Patterns',
      'Generics & Parametric Polymorphism',
    ],
  },
  {
    id: 'security-web',
    slug: 'security-web',
    name: 'Information Security & Web',
    shortName: 'Security & Web',
    weight: 5,
    topicCount: 12,
    mcqCount: 50,
    description: 'Cryptography, authentication, OWASP Top 10 defenses, REST APIs, and browser security controls.',
    topics: [
      'CIA Triad (Confidentiality, Integrity, Availability)',
      'Symmetric vs Asymmetric Encryption',
      'Cryptographic Hash Functions & Salting',
      'Digital Signatures & Certificates',
      'Authentication, Sessions & JWTs',
      'Role-Based Access Control (RBAC)',
      'SQL Injection & Parameterized Queries',
      'Cross-Site Scripting (XSS) & CSP',
      'CSRF Tokens & SameSite Cookies',
      'RESTful API Semantics & Idempotency',
      'CORS Policy & Preflight Requests',
      'Rate Limiting & Input Validation',
    ],
  },
  {
    id: 'discrete-math',
    slug: 'discrete-math',
    name: 'Discrete Mathematics & Logic',
    shortName: 'Discrete Math',
    weight: 4,
    topicCount: 10,
    mcqCount: 40,
    description: 'Propositional logic, set theory, combinatorics, modular arithmetic, relations, and graph theory.',
    topics: [
      'Propositional Logic & Truth Tables',
      'Logical Equivalences & De Morgan’s Laws',
      'Predicate Logic & Quantifiers',
      'Set Operations & Power Sets',
      'Relations: Reflexive, Symmetric, Transitive',
      'Functions: Injective, Surjective, Bijective',
      'Mathematical Induction',
      'Permutations, Combinations & Pigeonhole Principle',
      'Modular Arithmetic & Congruence',
      'Graph Properties & Euler/Hamilton Paths',
    ],
  },
];

export const SAMPLE_MCQS: MCQItem[] = [
  {
    id: 'mcq-ds-001',
    areaId: 'data-structures',
    areaName: 'Data Structures',
    topic: 'Hash Tables & Collision Resolution',
    difficulty: 'Easy',
    question: 'Which data structure checks membership in O(1) average time?',
    options: [
      { label: 'A', text: 'Sorted array' },
      { label: 'B', text: 'Linked list' },
      { label: 'C', text: 'Hash set' },
      { label: 'D', text: 'Stack' },
    ],
    correctLabel: 'C',
    explanation:
      'A hash set checks membership in O(1) average time. A sorted array needs O(log n) with binary search; a linked list or stack requires O(n) linear scan.',
  },
  {
    id: 'mcq-ps-001',
    areaId: 'problem-solving',
    areaName: 'Problem Solving & Algorithms',
    topic: 'Recurrence Relations & Master Theorem',
    difficulty: 'Moderate',
    question: 'What is the time complexity of the recurrence T(n) = 2T(n/2) + n?',
    options: [
      { label: 'A', text: 'O(n)' },
      { label: 'B', text: 'O(n log n)' },
      { label: 'C', text: 'O(n²)' },
      { label: 'D', text: 'O(log n)' },
    ],
    correctLabel: 'B',
    explanation:
      'By Case 2 of the Master Theorem, a = 2, b = 2, so n^(log_b a) = n^1 = n, which matches f(n) = n. Therefore T(n) = Θ(n log n), the classic Merge Sort recurrence.',
  },
  {
    id: 'mcq-ps-002',
    areaId: 'problem-solving',
    areaName: 'Problem Solving & Algorithms',
    topic: 'Shortest Paths (Dijkstra & Bellman-Ford)',
    difficulty: 'Moderate',
    question: 'Why does Dijkstra’s algorithm fail when a graph contains negative edge weights?',
    options: [
      { label: 'A', text: 'It cannot detect disconnected vertices' },
      { label: 'B', text: 'A settled vertex’s shortest path could later be improved by a negative edge' },
      { label: 'C', text: 'Priority queues cannot store negative integers' },
      { label: 'D', text: 'It only works on directed acyclic graphs' },
    ],
    correctLabel: 'B',
    explanation:
      'Dijkstra greedily finalizes the closest unsettled vertex assuming path lengths only increase as edges are added. A negative edge downstream can invalidate that greedy choice.',
  },
  {
    id: 'mcq-ps-003',
    areaId: 'problem-solving',
    areaName: 'Problem Solving & Algorithms',
    topic: 'Dynamic Programming: Memoization vs Tabulation',
    difficulty: 'Difficult',
    question: 'Which property distinguishes Dynamic Programming from plain Divide and Conquer?',
    options: [
      { label: 'A', text: 'Use of recursion trees' },
      { label: 'B', text: 'Overlapping subproblems and optimal substructure' },
      { label: 'C', text: 'Guaranteed O(n) worst-case runtime' },
      { label: 'D', text: 'Strict top-down execution order' },
    ],
    correctLabel: 'B',
    explanation:
      'Divide and conquer splits into disjoint subproblems (like Merge Sort), whereas Dynamic Programming caches results when subproblems overlap and optimal solutions compose.',
  },
  {
    id: 'mcq-ps-004',
    areaId: 'problem-solving',
    areaName: 'Problem Solving & Algorithms',
    topic: 'Sorting Algorithms & Stability',
    difficulty: 'Easy',
    question: 'Which sorting algorithm is NOT stable in its standard in-place implementation?',
    options: [
      { label: 'A', text: 'Merge Sort' },
      { label: 'B', text: 'Insertion Sort' },
      { label: 'C', text: 'Quick Sort' },
      { label: 'D', text: 'Bubble Sort' },
    ],
    correctLabel: 'C',
    explanation:
      'Standard Quick Sort swaps elements across long distances during partitioning, which can reorder equal keys. Merge, Insertion, and Bubble Sort preserve relative order of equal keys.',
  },
  {
    id: 'mcq-pf-001',
    areaId: 'programming-fundamentals',
    areaName: 'Programming Fundamentals',
    topic: 'Operator Precedence & Short-Circuit Evaluation',
    difficulty: 'Easy',
    question: 'In C/Java/JS, given `int x = 0; if (x != 0 && 10 / x > 1)`, what happens at runtime?',
    options: [
      { label: 'A', text: 'Division by zero error occurs' },
      { label: 'B', text: 'The condition evaluates to false safely via short-circuiting' },
      { label: 'C', text: 'It causes a compile-time syntax error' },
      { label: 'D', text: 'The condition evaluates to true' },
    ],
    correctLabel: 'B',
    explanation:
      'Logical AND (&&) evaluates left-to-right and short-circuits immediately when the left operand (x != 0) is false, so 10 / x is never executed.',
  },
  {
    id: 'mcq-pf-002',
    areaId: 'programming-fundamentals',
    areaName: 'Programming Fundamentals',
    topic: 'Dynamic Memory Allocation (Heap vs Stack)',
    difficulty: 'Moderate',
    question: 'Which statement accurately contrasts stack and heap memory?',
    options: [
      { label: 'A', text: 'Heap allocation is automatically freed when a function returns' },
      { label: 'B', text: 'Stack memory is slower than heap because of fragmentation' },
      { label: 'C', text: 'Stack frames follow LIFO order while heap persists until explicitly freed or GC’d' },
      { label: 'D', text: 'Global variables are stored on the call stack' },
    ],
    correctLabel: 'C',
    explanation:
      'Call stack frames are pushed and popped strictly in LIFO order on function entry/exit, whereas heap allocations have dynamic lifetimes managed manually or by a garbage collector.',
  },
  {
    id: 'mcq-pf-003',
    areaId: 'programming-fundamentals',
    areaName: 'Programming Fundamentals',
    topic: 'Bitwise Operators & Masking',
    difficulty: 'Moderate',
    question: 'For a positive integer n, what does the expression `(n & (n - 1)) == 0` test?',
    options: [
      { label: 'A', text: 'Whether n is odd' },
      { label: 'B', text: 'Whether n is a power of two' },
      { label: 'C', text: 'Whether n is prime' },
      { label: 'D', text: 'Whether n has all bits set to 1' },
    ],
    correctLabel: 'B',
    explanation:
      'Subtracting 1 flips the lowest set bit to 0 and all trailing zeros to 1. ANDing with n clears the lowest set bit; if the result is 0 (for n > 0), n had exactly one 1-bit—a power of two.',
  },
  {
    id: 'mcq-ds-002',
    areaId: 'data-structures',
    areaName: 'Data Structures',
    topic: 'Binary Search Trees (BST)',
    difficulty: 'Easy',
    question: 'Which traversal of a Binary Search Tree yields keys in ascending sorted order?',
    options: [
      { label: 'A', text: 'Preorder' },
      { label: 'B', text: 'Inorder' },
      { label: 'C', text: 'Postorder' },
      { label: 'D', text: 'Level-order' },
    ],
    correctLabel: 'B',
    explanation:
      'Inorder traversal visits Left subtree, then Node, then Right subtree. Because BSTs keep smaller keys left and larger keys right, inorder produces ascending sorted output.',
  },
  {
    id: 'mcq-ds-003',
    areaId: 'data-structures',
    areaName: 'Data Structures',
    topic: 'Priority Queues & Binary Heaps',
    difficulty: 'Moderate',
    question: 'What is the time complexity of building a binary heap from an unsorted array of n elements using Floyd’s bottom-up heapify?',
    options: [
      { label: 'A', text: 'O(n)' },
      { label: 'B', text: 'O(n log n)' },
      { label: 'C', text: 'O(log n)' },
      { label: 'D', text: 'O(n²)' },
    ],
    correctLabel: 'A',
    explanation:
      'Most nodes sit near the bottom of the heap and sift down only a few levels. Summing h * (n / 2^(h+1)) converges to O(n), faster than n repeated insertions in O(n log n).',
  },
  {
    id: 'mcq-db-001',
    areaId: 'database-systems',
    areaName: 'Database Systems',
    topic: '1NF, 2NF, 3NF & BCNF Normalization',
    difficulty: 'Moderate',
    question: 'A relation in 2NF fails to be in 3NF if it contains which anomaly source?',
    options: [
      { label: 'A', text: 'Multi-valued attributes' },
      { label: 'B', text: 'Partial dependency on a composite primary key' },
      { label: 'C', text: 'Transitive dependency of a non-prime attribute on a candidate key' },
      { label: 'D', text: 'Duplicate rows without a primary key' },
    ],
    correctLabel: 'C',
    explanation:
      '1NF removes repeating/multi-valued attributes, 2NF removes partial dependencies on composite keys, and 3NF removes transitive dependencies where non-key A -> B -> C.',
  },
  {
    id: 'mcq-db-002',
    areaId: 'database-systems',
    areaName: 'Database Systems',
    topic: 'Aggregation, GROUP BY & HAVING',
    difficulty: 'Easy',
    question: 'In SQL, what is the key difference between the WHERE clause and the HAVING clause?',
    options: [
      { label: 'A', text: 'WHERE filters grouped aggregates, HAVING filters individual rows' },
      { label: 'B', text: 'WHERE filters rows before grouping; HAVING filters groups after GROUP BY' },
      { label: 'C', text: 'HAVING can only be used with INNER JOIN' },
      { label: 'D', text: 'WHERE cannot compare string columns' },
    ],
    correctLabel: 'B',
    explanation:
      'SQL evaluates FROM -> WHERE -> GROUP BY -> HAVING -> SELECT -> ORDER BY. Therefore WHERE filters raw rows before aggregation, while HAVING filters aggregated groups.',
  },
  {
    id: 'mcq-db-003',
    areaId: 'database-systems',
    areaName: 'Database Systems',
    topic: 'ACID Properties & Transaction States',
    difficulty: 'Difficult',
    question: 'Which anomaly occurs when Transaction T1 reads a row modified by uncommitted Transaction T2, and T2 later rolls back?',
    options: [
      { label: 'A', text: 'Phantom read' },
      { label: 'B', text: 'Dirty read' },
      { label: 'C', text: 'Non-repeatable read' },
      { label: 'D', text: 'Lost update' },
    ],
    correctLabel: 'B',
    explanation:
      'Reading uncommitted changes from another concurrent transaction is a Dirty Read. It is prevented at Read Committed isolation level and higher.',
  },
  {
    id: 'mcq-se-001',
    areaId: 'software-engineering',
    areaName: 'Software Engineering',
    topic: 'Coupling & Cohesion Principles',
    difficulty: 'Easy',
    question: 'Good modular software design aims for which combination of cohesion and coupling?',
    options: [
      { label: 'A', text: 'Low cohesion, high coupling' },
      { label: 'B', text: 'High cohesion, low coupling' },
      { label: 'C', text: 'High cohesion, high coupling' },
      { label: 'D', text: 'Low cohesion, low coupling' },
    ],
    correctLabel: 'B',
    explanation:
      'High cohesion means elements inside a module belong closely together, while low coupling minimizes inter-module dependencies so changes stay localized.',
  },
  {
    id: 'mcq-se-002',
    areaId: 'software-engineering',
    areaName: 'Software Engineering',
    topic: 'Equivalence Partitioning & Boundary Value Analysis',
    difficulty: 'Moderate',
    question: 'An input field accepts integers from 1 to 100 inclusive. Which boundary values best test the edges?',
    options: [
      { label: 'A', text: '0, 1, 100, 101' },
      { label: 'B', text: '1, 50, 100' },
      { label: 'C', text: '-10, 25, 75, 150' },
      { label: 'D', text: '2, 99' },
    ],
    correctLabel: 'A',
    explanation:
      'Boundary Value Analysis targets just-outside and exact-edge values (0, 1 and 100, 101) where off-by-one comparison defects (< vs <=) typically appear.',
  },
  {
    id: 'mcq-os-001',
    areaId: 'operating-systems',
    areaName: 'Operating Systems',
    topic: 'Deadlock Conditions (Coffman) & Avoidance',
    difficulty: 'Moderate',
    question: 'Which is NOT one of the four Coffman conditions required for a deadlock to occur?',
    options: [
      { label: 'A', text: 'Mutual exclusion' },
      { label: 'B', text: 'Hold and wait' },
      { label: 'C', text: 'Preemptive scheduling' },
      { label: 'D', text: 'Circular wait' },
    ],
    correctLabel: 'C',
    explanation:
      'The four necessary conditions for deadlock are Mutual Exclusion, Hold and Wait, No Preemption (not preemptive scheduling), and Circular Wait.',
  },
  {
    id: 'mcq-os-002',
    areaId: 'operating-systems',
    areaName: 'Operating Systems',
    topic: 'Page Replacement (FIFO, LRU, Optimal)',
    difficulty: 'Difficult',
    question: 'Belady’s anomaly—where allocating more page frames increases page faults—can occur in which page replacement algorithm?',
    options: [
      { label: 'A', text: 'LRU (Least Recently Used)' },
      { label: 'B', text: 'Optimal (MIN)' },
      { label: 'C', text: 'FIFO (First-In, First-Out)' },
      { label: 'D', text: 'Clock / Second-Chance when strictly stack-based' },
    ],
    correctLabel: 'C',
    explanation:
      'FIFO is not a stack algorithm, so increasing physical frames can paradoxically cause more page faults on certain reference strings. LRU and Optimal satisfy the stack inclusion property.',
  },
  {
    id: 'mcq-cn-001',
    areaId: 'computer-networks',
    areaName: 'Computer Networks',
    topic: 'IPv4 Addressing & CIDR Subnetting',
    difficulty: 'Moderate',
    question: 'How many usable host IPv4 addresses are available in a `/26` subnet?',
    options: [
      { label: 'A', text: '64' },
      { label: 'B', text: '62' },
      { label: 'C', text: '30' },
      { label: 'D', text: '126' },
    ],
    correctLabel: 'B',
    explanation:
      'A /26 mask leaves 32 - 26 = 6 host bits, giving 2^6 = 64 total addresses. Subtracting the network address and broadcast address leaves 62 usable host addresses.',
  },
  {
    id: 'mcq-cn-002',
    areaId: 'computer-networks',
    areaName: 'Computer Networks',
    topic: 'TCP 3-Way Handshake & Flow Control',
    difficulty: 'Easy',
    question: 'What is the exact packet flag sequence of a standard TCP 3-way connection handshake?',
    options: [
      { label: 'A', text: 'SYN -> ACK -> SYN-ACK' },
      { label: 'B', text: 'SYN -> SYN-ACK -> ACK' },
      { label: 'C', text: 'ACK -> SYN -> FIN' },
      { label: 'D', text: 'SYN -> RST -> ACK' },
    ],
    correctLabel: 'B',
    explanation:
      'Client sends SYN, server replies with SYN-ACK acknowledging the client’s ISN and sending its own, and client completes the handshake with ACK.',
  },
  {
    id: 'mcq-oop-001',
    areaId: 'oop',
    areaName: 'Object-Oriented Programming',
    topic: 'Liskov Substitution & Dependency Inversion',
    difficulty: 'Moderate',
    question: 'What does the Dependency Inversion Principle (the "D" in SOLID) state?',
    options: [
      { label: 'A', text: 'Low-level database drivers should inherit from UI classes' },
      { label: 'B', text: 'High-level modules should depend on abstractions rather than concrete low-level details' },
      { label: 'C', text: 'Every class should have only one static dependency' },
      { label: 'D', text: 'Subclasses must override all parent constructors' },
    ],
    correctLabel: 'B',
    explanation:
      'Dependency Inversion decouples policy from implementation: both high-level business logic and low-level adapters depend on shared interfaces/abstractions.',
  },
  {
    id: 'mcq-sec-001',
    areaId: 'security-web',
    areaName: 'Information Security & Web',
    topic: 'SQL Injection & Parameterized Queries',
    difficulty: 'Easy',
    question: 'What is the primary defense against SQL Injection vulnerabilities?',
    options: [
      { label: 'A', text: 'Base64-encoding SQL strings on the client' },
      { label: 'B', text: 'Parameterized queries / prepared statements' },
      { label: 'C', text: 'Hiding database table names in comments' },
      { label: 'D', text: 'Using HTTP POST instead of GET' },
    ],
    correctLabel: 'B',
    explanation:
      'Parameterized queries bind user input strictly as data values separate from the SQL command structure, preventing injected syntax from altering the query plan.',
  },
  {
    id: 'mcq-sec-002',
    areaId: 'security-web',
    areaName: 'Information Security & Web',
    topic: 'Cryptographic Hash Functions & Salting',
    difficulty: 'Moderate',
    question: 'Why are per-user random salts added before hashing passwords?',
    options: [
      { label: 'A', text: 'To allow the server to decrypt the password back to plaintext' },
      { label: 'B', text: 'To defeat precomputed rainbow tables and ensure identical passwords hash differently' },
      { label: 'C', text: 'To compress the password to 32 bits' },
      { label: 'D', text: 'To bypass HTTPS certificate verification' },
    ],
    correctLabel: 'B',
    explanation:
      'A unique random salt per password ensures two users with the same password produce completely different digests, neutralizing precomputed rainbow tables and bulk cracking.',
  },
  {
    id: 'mcq-dm-001',
    areaId: 'discrete-math',
    areaName: 'Discrete Mathematics & Logic',
    topic: 'Logical Equivalences & De Morgan’s Laws',
    difficulty: 'Easy',
    question: 'According to De Morgan’s Law, what is the negation of (P ∧ Q)?',
    options: [
      { label: 'A', text: '¬P ∧ ¬Q' },
      { label: 'B', text: '¬P ∨ ¬Q' },
      { label: 'C', text: 'P → ¬Q' },
      { label: 'D', text: '¬P ↔ ¬Q' },
    ],
    correctLabel: 'B',
    explanation:
      'De Morgan’s Law states ¬(P ∧ Q) ≡ ¬P ∨ ¬Q and ¬(P ∨ Q) ≡ ¬P ∧ ¬Q: negating an AND flips it to OR with both operands negated.',
  },
  {
    id: 'mcq-dm-002',
    areaId: 'discrete-math',
    areaName: 'Discrete Mathematics & Logic',
    topic: 'Permutations, Combinations & Pigeonhole Principle',
    difficulty: 'Difficult',
    question: 'At least how many students must be in a room to guarantee that 3 of them share the same birth month?',
    options: [
      { label: 'A', text: '24' },
      { label: 'B', text: '25' },
      { label: 'C', text: '36' },
      { label: 'D', text: '13' },
    ],
    correctLabel: 'B',
    explanation:
      'By the generalized Pigeonhole Principle, in the worst case 2 students are born in each of the 12 months (2 × 12 = 24). The 25th student guarantees at least one month has 3 students.',
  },
];

export type AdPlacement =
  | 'top-banner'
  | 'practice-inline'
  | 'footer-spotlight'
  | 'popup-interstitial';
export type AdTheme = 'lime' | 'dark' | 'cream';

export interface AdItem {
  id: string;
  title: string;
  description: string;
  ctaText: string;
  targetUrl: string;
  badge: string;
  placement: AdPlacement;
  theme: AdTheme;
  isActive: boolean;
  createdAt: string;
}

export const subjectAreasStore: SubjectArea[] = [...SUBJECT_AREAS];
export const mcqsStore: MCQItem[] = [...SAMPLE_MCQS];
export const adsStore: AdItem[] = [
  {
    id: 'ad-seed-1',
    title: 'HEC NSCT Fall Mock Batch Open',
    description: 'Attempt the full 100-question weighted mock test and compare your readiness across all 10 areas.',
    ctaText: 'Start Mock Test',
    targetUrl: '/practice',
    badge: 'Featured',
    placement: 'top-banner',
    theme: 'lime',
    isActive: false,
    createdAt: new Date().toISOString(),
  },
];
