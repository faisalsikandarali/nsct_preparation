import { LearningCourseMeta } from './learn-types';

export const CORE_LESSONS_PART_1: Record<string, LearningCourseMeta> = {
  'programming-fundamentals': {
    courseId: 'programming-fundamentals',
    overview:
      'Build a rock-solid foundation in problem solving, memory, variables, control flow, modular functions, pointers, and file I/O using C/C++ and Python.',
    plannedTopics: [
      'Von-Neumann Architecture, Compiler & Linker',
      'Arrays & Multi-Dimensional Lists',
      'Pointers, References & Dynamic Memory',
      'File I/O Operations',
    ],
    lessons: [
      {
        slug: 'variables-and-data-types',
        title: 'Variables, Data Types & Memory Basics',
        summary: 'Understand how programs store numbers, characters, and booleans in RAM on a 64-bit system.',
        estimatedMinutes: 8,
        learningObjectives: [
          'Distinguish between primitive data types (int, double, char, bool) and their 64-bit sizes.',
          'Avoid integer-division and overflow bugs in C/C++, Java, and Python.',
          'Trace variable values step by step in memory.',
        ],
        definitions: [
          { term: 'Variable', meaning: 'A named location in RAM that holds a value which can change during execution.' },
          { term: 'Data Type', meaning: 'Defines how many bytes a variable uses and which operations are valid on it.' },
          { term: 'Type Casting', meaning: 'Converting a value from one data type to another (e.g., int to double).' },
        ],
        explanation: [
          'In NSCT 2027 papers, a standard 64-bit system is assumed: int = 4 bytes, double = 8 bytes, and pointer = 8 bytes. Knowing these sizes helps you estimate memory usage quickly.',
          'A classic exam trap is integer division: in C/C++ and Java, dividing 5 / 2 produces 2 (not 2.5) because both operands are integers. Casting at least one operand to double (e.g., 5.0 / 2) gives 2.5.',
          'Always initialize variables before reading them. An uninitialized local variable in C/C++ holds garbage memory, leading to unpredictable output.',
        ],
        realLifeExample:
          'Think of RAM like numbered lockers at a university library. The data type decides locker size (4 bytes for an integer roll number, 8 bytes for a CGPA double), and the variable name is the label on the locker.',
        visualConcept: {
          title: '64-Bit Standard Memory Sizes (HEC NSCT Assumption)',
          diagram: '+----------------+---------+-------------------------+\n| Type           | Size    | Example Value           |\n+----------------+---------+-------------------------+\n| char / bool    | 1 byte  | \'A\', true               |\n| int            | 4 bytes | 42, -100                |\n| double         | 8 bytes | 3.14159                 |\n| pointer (*)    | 8 bytes | 0x7ffee4b2a100          |\n+----------------+---------+-------------------------+',
          caption: 'Standard 64-bit sizes printed on NSCT 2027 question papers.',
        },
        codeExample: {
          language: 'cpp',
          title: 'Fixing an Integer-Division Bug in C++',
          code: '#include <iostream>\nusing namespace std;\n\nint main() {\n    int totalMarks = 175;\n    int subjects = 2;\n    double wrongAvg = totalMarks / subjects;          // 87 (integer division!)\n    double rightAvg = (double)totalMarks / subjects;  // 87.5\n    cout << wrongAvg << " vs " << rightAvg << endl;\n    return 0;\n}',
          outputNote: 'Output: 87 vs 87.5 — casting one operand to double forces floating-point division.',
        },
        importantPoints: [
          'int = 4 bytes, double = 8 bytes, pointer = 8 bytes on standard 64-bit NSCT systems.',
          'Integer / Integer always truncates the decimal part in C/C++ and Java (use 5.0 or (double)x).',
          '1 MB = 10^6 bytes and 1 Mbps = 10^6 bits per second in NSCT questions.',
        ],
        relatedTopics: [
          { label: 'Control Structures & Loops', courseId: 'programming-fundamentals', slug: 'control-structures' },
          { label: 'Functions & Stack Frames', courseId: 'programming-fundamentals', slug: 'functions-and-stack' },
        ],
      },
      {
        slug: 'control-structures',
        title: 'Control Structures: Conditionals & Loops',
        summary: 'Master if-else branching, switch statements, and for/while/do-while loop tracing.',
        estimatedMinutes: 9,
        learningObjectives: [
          'Trace nested if-else and switch-case statements with break fall-through.',
          'Count exact loop iterations for for, while, and do-while loops.',
          'Spot off-by-one errors and infinite loops in short code snippets.',
        ],
        definitions: [
          { term: 'Entry-Controlled Loop', meaning: 'Condition is checked before the loop body runs (for, while).' },
          { term: 'Exit-Controlled Loop', meaning: 'Body executes at least once before condition check (do-while).' },
          { term: 'Short-Circuit Evaluation', meaning: 'In A && B, if A is false, B is not evaluated; in A || B, if A is true, B is skipped.' },
        ],
        explanation: [
          'Conditionals steer execution based on boolean expressions. In switch statements, forgetting break causes "fall-through" into the next case—a frequent NSCT output-tracing question.',
          'Loops repeat a block while a condition holds. A do-while loop always executes at least once even if the condition is initially false.',
          'When tracing loops by hand, build a quick trace table for loop counter i and accumulator sum across each iteration.',
        ],
        realLifeExample:
          'An ATM checking your PIN uses a loop limited to 3 attempts: if the PIN matches, break early; if all 3 fail, lock the card.',
        codeExample: {
          language: 'cpp',
          title: 'Tracing a Loop with continue and break',
          code: '#include <iostream>\nusing namespace std;\n\nint main() {\n    int sum = 0;\n    for (int i = 1; i <= 5; i++) {\n        if (i == 3) continue; // skip 3\n        if (i == 5) break;    // stop at 5\n        sum += i;\n    }\n    cout << sum; // 1 + 2 + 4 = 7\n    return 0;\n}',
          outputNote: 'Output: 7 — iteration i=3 is skipped and loop exits when i=5.',
        },
        importantPoints: [
          'do-while runs at least 1 time; while and for may run 0 times.',
          'continue skips the rest of the current iteration; break exits the loop immediately.',
          'Watch out for = (assignment) vs == (equality) inside if conditions.',
        ],
        relatedTopics: [
          { label: 'Variables & Data Types', courseId: 'programming-fundamentals', slug: 'variables-and-data-types' },
          { label: 'Functions & Stack Frames', courseId: 'programming-fundamentals', slug: 'functions-and-stack' },
        ],
      },
      {
        slug: 'functions-and-stack',
        title: 'Modular Functions, Parameters & Call Stack',
        summary: 'Learn pass-by-value vs pass-by-reference, call stack frames, and recursion basics.',
        estimatedMinutes: 10,
        learningObjectives: [
          'Predict output when arguments are passed by value vs by reference/pointer.',
          'Trace stack rolling and unrolling during nested or recursive function calls.',
          'Understand variable scope and lifetime (local vs static vs global).',
        ],
        definitions: [
          { term: 'Pass by Value', meaning: 'Function receives a copy of the argument; changes inside do not affect the caller.' },
          { term: 'Pass by Reference', meaning: 'Function receives an alias/address of the original variable; changes persist in the caller.' },
          { term: 'Call Stack', meaning: 'LIFO memory region storing active function frames, local variables, and return addresses.' },
        ],
        explanation: [
          'Every function call pushes a new stack frame onto the call stack (stack rolling). When the function returns, its frame is popped (stack unrolling).',
          'If a function modifies a parameter passed by value, the caller variable stays unchanged. With pass-by-reference (int &x in C++), the original variable is updated directly.',
          'Recursive functions must have a base case that terminates recursion; otherwise, repeated stack frames cause a Stack Overflow.',
        ],
        realLifeExample:
          'Pass-by-value is like photocopying a form and editing the copy—the original stays clean. Pass-by-reference is like sharing a Google Doc link where any edit updates the original document.',
        codeExample: {
          language: 'cpp',
          title: 'Pass by Value vs Pass by Reference',
          code: '#include <iostream>\nusing namespace std;\n\nvoid update(int a, int &b) {\n    a = a + 10;\n    b = b + 10;\n}\n\nint main() {\n    int x = 5, y = 5;\n    update(x, y);\n    cout << x << " " << y; // 5 15\n    return 0;\n}',
          outputNote: 'Output: 5 15 — x was copied (unchanged), while y was passed by reference.',
        },
        importantPoints: [
          'Call stack operates in Last-In, First-Out (LIFO) order.',
          'Static local variables retain their value across multiple function calls.',
          'Missing base case in recursion causes Stack Overflow.',
        ],
        relatedTopics: [
          { label: 'Recursion & Complexity', courseId: 'data-structures', slug: 'recursion-and-bigo' },
          { label: 'Control Structures', courseId: 'programming-fundamentals', slug: 'control-structures' },
        ],
      },
    ],
  },

  'object-oriented-programming': {
    courseId: 'object-oriented-programming',
    overview:
      'Master classes, encapsulation, constructors/destructors, inheritance, polymorphism, abstract interfaces, templates, and exception handling.',
    plannedTopics: [
      'Operator Overloading & Friend Functions',
      'Composition vs Aggregation',
      'Templates & Standard Template Library (STL)',
      'Object Streams & Exception Handling',
    ],
    lessons: [
      {
        slug: 'classes-and-encapsulation',
        title: 'Classes, Objects & Encapsulation',
        summary: 'Model real-world entities with private data members, public methods, constructors, and destructors.',
        estimatedMinutes: 8,
        learningObjectives: [
          'Differentiate between a class blueprint and an object instance.',
          'Apply private, protected, and public access modifiers properly.',
          'Trace constructor and destructor execution order.',
        ],
        definitions: [
          { term: 'Encapsulation', meaning: 'Bundling data and the methods that operate on it, restricting direct access via private members.' },
          { term: 'Constructor', meaning: 'Special member function called automatically when an object is created.' },
          { term: 'Destructor', meaning: 'Special cleanup method (~ClassName) invoked when an object goes out of scope.' },
        ],
        explanation: [
          'Encapsulation protects object invariants. For example, a BankAccount class keeps balance private so external code cannot set balance = -5000 directly; it must go through withdraw().',
          'Constructors initialize objects and can be overloaded. Destructors run in reverse order of construction when local objects leave scope.',
        ],
        realLifeExample:
          'A car dashboard exposes start(), brake(), and accelerate() (public interface) while hiding fuel injection and spark timing (private internals).',
        codeExample: {
          language: 'cpp',
          title: 'Encapsulated BankAccount Class',
          code: 'class BankAccount {\nprivate:\n    double balance;\npublic:\n    BankAccount(double initial) : balance(initial >= 0 ? initial : 0) {}\n    bool withdraw(double amount) {\n        if (amount <= 0 || amount > balance) return false;\n        balance -= amount;\n        return true;\n    }\n    double getBalance() const { return balance; }\n};',
          outputNote: 'Using const on getBalance() guarantees the method does not modify object state.',
        },
        importantPoints: [
          'Default access modifier in a C++ class is private; in a struct it is public.',
          'const member functions cannot modify non-mutable data members.',
          'Destructors are called automatically when stack objects go out of scope.',
        ],
        relatedTopics: [
          { label: 'Inheritance & Polymorphism', courseId: 'object-oriented-programming', slug: 'inheritance-and-polymorphism' },
          { label: 'Abstract Classes & Interfaces', courseId: 'object-oriented-programming', slug: 'abstract-classes-and-interfaces' },
        ],
      },
      {
        slug: 'inheritance-and-polymorphism',
        title: 'Inheritance & Runtime Polymorphism',
        summary: 'Understand IS-A relationships, method overriding, virtual functions, and dynamic dispatch.',
        estimatedMinutes: 10,
        learningObjectives: [
          'Distinguish compile-time (overloading) vs runtime (overriding + virtual) polymorphism.',
          'Trace base-pointer calls to derived classes with and without virtual.',
          'Avoid memory leaks using virtual destructors in base classes.',
        ],
        definitions: [
          { term: 'Inheritance', meaning: 'Mechanism allowing a derived class to reuse and extend a base class (IS-A relationship).' },
          { term: 'Virtual Function', meaning: 'Base class method marked virtual so the derived override runs via a base pointer/reference.' },
          { term: 'Method Overriding', meaning: 'Redefining a base class method in a derived class with the exact same signature.' },
        ],
        explanation: [
          'Compile-time polymorphism includes function overloading and operator overloading. Runtime polymorphism requires inheritance, overriding, and a virtual function called through a base pointer or reference.',
          'Without the virtual keyword in C++, calling bPtr->speak() invokes the Base class version (static binding), even if bPtr points to a Derived object!',
        ],
        realLifeExample:
          'A PaymentProcessor interface calls pay(amount) on different objects (JazzCash, SadaPay, Card). The caller uses one method name, and each object executes its own payment logic at runtime.',
        codeExample: {
          language: 'cpp',
          title: 'Virtual vs Non-Virtual Dispatch in C++',
          code: 'class Shape {\npublic:\n    virtual void draw() { cout << "Shape"; }\n    virtual ~Shape() = default;\n};\nclass Circle : public Shape {\npublic:\n    void draw() override { cout << "Circle"; }\n};\n// Shape* s = new Circle(); s->draw(); -> prints "Circle"',
          outputNote: 'With virtual, s->draw() dispatches dynamically to Circle::draw().',
        },
        importantPoints: [
          'Always declare a virtual destructor in a polymorphic base class.',
          'Overloading = same name, different parameters; Overriding = same signature in child class.',
          'Base constructor runs before Derived constructor; Derived destructor runs before Base destructor.',
        ],
        relatedTopics: [
          { label: 'Abstract Classes & Interfaces', courseId: 'object-oriented-programming', slug: 'abstract-classes-and-interfaces' },
          { label: 'Classes & Encapsulation', courseId: 'object-oriented-programming', slug: 'classes-and-encapsulation' },
        ],
      },
      {
        slug: 'abstract-classes-and-interfaces',
        title: 'Abstract Classes, Interfaces & Composition',
        summary: 'Choose between abstract classes, pure interfaces, and composition (HAS-A) in clean OOP design.',
        estimatedMinutes: 8,
        learningObjectives: [
          'Identify pure virtual functions (= 0) and why abstract classes cannot be instantiated.',
          'Prefer composition (HAS-A) over deep inheritance when sharing behavior.',
        ],
        definitions: [
          { term: 'Abstract Class', meaning: 'A class with at least one pure virtual function (= 0); cannot be instantiated directly.' },
          { term: 'Interface', meaning: 'A contract containing only pure virtual/abstract methods with no state.' },
          { term: 'Composition', meaning: 'Building complex objects by combining other objects (HAS-A relationship).' },
        ],
        explanation: [
          'In C++, adding = 0 to a virtual method makes it pure virtual, turning the class into an abstract class. Any concrete subclass must implement all pure virtual methods.',
          'Favor composition over inheritance when a class simply uses another service (e.g., Car HAS-A Engine rather than Car IS-A Engine).',
        ],
        realLifeExample:
          'A USB-C port specification is an interface: laptops, phones, and chargers all implement the same contract without inheriting from one parent gadget.',
        importantPoints: [
          'Abstract classes cannot be instantiated directly, but pointers/references to them are valid.',
          'Composition (HAS-A) provides looser coupling than inheritance (IS-A).',
        ],
        relatedTopics: [
          { label: 'Inheritance & Polymorphism', courseId: 'object-oriented-programming', slug: 'inheritance-and-polymorphism' },
          { label: 'Design Patterns & UML', courseId: 'software-engineering', slug: 'sdlc-and-agile' },
        ],
      },
    ],
  },

  'database-systems': {
    courseId: 'database-systems',
    overview:
      'Learn relational modeling, ER diagrams, functional dependencies, normalization (1NF–BCNF), SQL queries/joins/aggregation, transactions (ACID), and indexing.',
    plannedTopics: [
      'Relational Algebra (Selection, Projection, Joins)',
      'Entity-Relationship (ER) Modeling',
      'Concurrency Control, Backup & Recovery',
      'Indexing (B+ Trees) & NoSQL Systems',
    ],
    lessons: [
      {
        slug: 'keys-and-er-model',
        title: 'Relational Model, Keys & Integrity Constraints',
        summary: 'Understand Super Keys, Candidate Keys, Primary Keys, Foreign Keys, and referential integrity.',
        estimatedMinutes: 8,
        learningObjectives: [
          'Identify Super Key, Candidate Key, Primary Key, and Foreign Key in any relation.',
          'Explain Entity Integrity and Referential Integrity constraints.',
        ],
        definitions: [
          { term: 'Candidate Key', meaning: 'A minimal Super Key with no redundant attributes that uniquely identifies every tuple.' },
          { term: 'Primary Key', meaning: 'The chosen Candidate Key for a table; cannot contain NULL values.' },
          { term: 'Foreign Key', meaning: 'An attribute referencing a Primary/Unique Key in another table to enforce referential integrity.' },
        ],
        explanation: [
          'Every Candidate Key is a Super Key, but not every Super Key is a Candidate Key (because a Super Key can include extra non-essential columns).',
          'Entity Integrity guarantees no Primary Key attribute is NULL. Referential Integrity guarantees every non-null Foreign Key value matches an existing row in the referenced table.',
        ],
        realLifeExample:
          'In a university database, CNIC and RollNo are both Candidate Keys for Student. RollNo is picked as Primary Key, and Enrollments.student_roll references it as a Foreign Key.',
        importantPoints: [
          'Primary Key must be unique and NOT NULL.',
          'Foreign Keys can be NULL (unless constrained) and can repeat across child rows.',
        ],
        relatedTopics: [
          { label: 'Normalization (1NF to BCNF)', courseId: 'database-systems', slug: 'normalization-1nf-to-bcnf' },
          { label: 'SQL Joins & Aggregation', courseId: 'database-systems', slug: 'sql-joins-and-aggregation' },
        ],
      },
      {
        slug: 'normalization-1nf-to-bcnf',
        title: 'Functional Dependencies & Normalization (1NF–BCNF)',
        summary: 'Eliminate insertion, update, and deletion anomalies step by step from 1NF through BCNF.',
        estimatedMinutes: 11,
        learningObjectives: [
          'Detect partial dependencies (violates 2NF) and transitive dependencies (violates 3NF).',
          'Check whether a relation satisfies BCNF using determinant superkeys.',
        ],
        definitions: [
          { term: '1NF', meaning: 'All attribute values are atomic (no repeating groups or multi-valued cells).' },
          { term: '2NF', meaning: 'In 1NF and no partial dependency of a non-prime attribute on part of a composite key.' },
          { term: '3NF', meaning: 'In 2NF and no transitive dependency (non-prime attribute determining another non-prime attribute).' },
          { term: 'BCNF', meaning: 'For every non-trivial dependency X -> Y, X must be a Super Key.' },
        ],
        explanation: [
          'Normalization removes data redundancy that causes update, insertion, and deletion anomalies.',
          'Quick exam checklist: 1NF = atomic values; 2NF = no partial dependency; 3NF = no transitive dependency; BCNF = every determinant on the left side of X -> Y is a Super Key.',
        ],
        realLifeExample:
          'If an Orders table stores CustomerAddress in every order row, updating a customer’s address requires editing 50 rows (update anomaly). Splitting Customers into its own table fixes it.',
        visualConcept: {
          title: 'Normalization Progression',
          diagram: 'Unnormalized -> [Atomic values] -> 1NF -> [No Partial FD] -> 2NF -> [No Transitive FD] -> 3NF -> [Every Determinant is SuperKey] -> BCNF',
          caption: 'Each normal form tightens dependency rules to prevent anomalies.',
        },
        importantPoints: [
          'If a table has a single-attribute Primary Key and is in 1NF, it is automatically in 2NF.',
          'Every BCNF relation is guaranteed to be in 3NF, 2NF, and 1NF.',
        ],
        relatedTopics: [
          { label: 'Relational Model & Keys', courseId: 'database-systems', slug: 'keys-and-er-model' },
          { label: 'SQL Joins & Aggregation', courseId: 'database-systems', slug: 'sql-joins-and-aggregation' },
        ],
      },
      {
        slug: 'sql-joins-and-aggregation',
        title: 'SQL Queries, Joins, GROUP BY & HAVING',
        summary: 'Write accurate SELECT queries with INNER/LEFT JOIN, GROUP BY, HAVING, and subqueries.',
        estimatedMinutes: 10,
        learningObjectives: [
          'Differentiate WHERE (filters rows before grouping) vs HAVING (filters groups after GROUP BY).',
          'Predict row counts for INNER JOIN, LEFT JOIN, and CROSS JOIN.',
        ],
        definitions: [
          { term: 'INNER JOIN', meaning: 'Returns only rows with matching keys in both tables.' },
          { term: 'LEFT JOIN', meaning: 'Returns all rows from the left table and matched rows from the right (NULL if unmatched).' },
          { term: 'HAVING', meaning: 'Filters grouped aggregates (e.g., HAVING COUNT(*) > 5), unlike WHERE which filters raw rows.' },
        ],
        explanation: [
          'SQL logical execution order matters in NSCT questions: FROM / JOIN -> WHERE -> GROUP BY -> HAVING -> SELECT -> ORDER BY.',
          'Because SELECT runs after GROUP BY, you cannot use a column alias created in SELECT inside WHERE, and you cannot put aggregate functions like COUNT(*) inside WHERE.',
        ],
        realLifeExample:
          'To list departments that have more than 50 students with GPA >= 3.0, WHERE filters GPA >= 3.0 first, GROUP BY dept_id groups them, and HAVING COUNT(*) > 50 filters the groups.',
        codeExample: {
          language: 'sql',
          title: 'WHERE vs HAVING with GROUP BY',
          code: 'SELECT dept_id, COUNT(*) AS high_achievers\nFROM students\nWHERE cgpa >= 3.0\nGROUP BY dept_id\nHAVING COUNT(*) > 10\nORDER BY high_achievers DESC;',
          outputNote: 'Filters individual students first (WHERE), then keeps departments with > 10 such students (HAVING).',
        },
        importantPoints: [
          'WHERE filters rows before grouping; HAVING filters groups after aggregation.',
          'COUNT(*) counts all rows including NULLs; COUNT(col) ignores NULLs in col.',
        ],
        relatedTopics: [
          { label: 'Normalization (1NF to BCNF)', courseId: 'database-systems', slug: 'normalization-1nf-to-bcnf' },
          { label: 'Relational Model & Keys', courseId: 'database-systems', slug: 'keys-and-er-model' },
        ],
      },
    ],
  },

  'data-structures': {
    courseId: 'data-structures',
    overview:
      'Master stacks, queues, linked lists, recursion, sorting, binary search trees, heaps, hashing, and graph traversals (BFS/DFS).',
    plannedTopics: [
      'Sorting Algorithms (Merge, Quick, Heap, Radix)',
      'Hashing, Open Addressing & Chaining',
      'Heaps & Priority Queues',
      'Memory Management & Garbage Collection',
    ],
    lessons: [
      {
        slug: 'stacks-queues-linked-lists',
        title: 'Arrays, Linked Lists, Stacks & Queues',
        summary: 'Compare contiguous arrays vs pointer-based linked lists, LIFO stacks, and FIFO queues.',
        estimatedMinutes: 9,
        learningObjectives: [
          'Compare O(1) vs O(n) operations on arrays and singly/doubly linked lists.',
          'Apply stacks for expression evaluation/balanced parentheses and queues for scheduling/BFS.',
        ],
        definitions: [
          { term: 'Stack (LIFO)', meaning: 'Last-In, First-Out structure with O(1) push and pop at the top.' },
          { term: 'Queue (FIFO)', meaning: 'First-In, First-Out structure with O(1) enqueue at rear and dequeue at front.' },
          { term: 'Linked List', meaning: 'Linear nodes connected via pointers; O(1) insert/delete at known pointer, O(n) random access.' },
        ],
        explanation: [
          'Arrays give O(1) random access via index arithmetic, but inserting in the middle takes O(n) shifting. Linked lists allow O(1) insertion at the head or a known node, at the cost of extra pointer memory (8 bytes per pointer on 64-bit) and O(n) traversal.',
          'Stacks power function call frames, undo/redo, and infix-to-postfix conversion. Queues power printer spooling, CPU ready queues, and BFS.',
        ],
        realLifeExample:
          'A stack is a pile of cafeteria trays (take from top). A queue is a ticket counter line (first person in line gets served first).',
        importantPoints: [
          'Array index access = O(1); Linked list index access = O(n).',
          'Circular array queue avoids wasting space when elements are dequeued.',
        ],
        relatedTopics: [
          { label: 'Recursion & Complexity', courseId: 'data-structures', slug: 'recursion-and-bigo' },
          { label: 'Trees, BST & Graph Traversals', courseId: 'data-structures', slug: 'trees-bst-and-graphs' },
        ],
      },
      {
        slug: 'recursion-and-bigo',
        title: 'Recursion & Big-O Complexity Essentials',
        summary: 'Analyze recursive algorithms, divide-and-conquer, and time/space Big-O bounds.',
        estimatedMinutes: 9,
        learningObjectives: [
          'Identify base cases and recursive steps in divide-and-conquer functions.',
          'Determine time and stack-space complexity of common loops and recursive calls.',
        ],
        definitions: [
          { term: 'Big-O (O)', meaning: 'Asymptotic upper bound on growth rate as input size n grows large.' },
          { term: 'Binary Search', meaning: 'Halving a sorted array each step, achieving O(log n) worst-case time.' },
        ],
        explanation: [
          'Single loop from 1 to n runs in O(n). Nested independent loops of size n run in O(n^2). A loop that halves n each step (i = i / 2) runs in O(log n).',
          'Naive recursive Fibonacci has O(2^n) time because subproblems repeat, whereas Binary Search has O(log n) time and O(log n) recursion stack space (or O(1) iteratively).',
        ],
        realLifeExample:
          'Finding a name in a sorted 1,000-page phone book by opening to the middle and discarding half each time takes at most ~10 checks (log2 1000 ≈ 10).',
        importantPoints: [
          'Binary Search requires a sorted array/list with random access.',
          'Common growth order: O(1) < O(log n) < O(n) < O(n log n) < O(n^2) < O(2^n).',
        ],
        relatedTopics: [
          { label: 'Asymptotic Notations & Recurrences', courseId: 'analysis-of-algorithms', slug: 'asymptotic-notations' },
          { label: 'Trees, BST & Graph Traversals', courseId: 'data-structures', slug: 'trees-bst-and-graphs' },
        ],
      },
      {
        slug: 'trees-bst-and-graphs',
        title: 'Binary Search Trees & Graph Traversals (BFS / DFS)',
        summary: 'Trace Preorder, Inorder, Postorder tree traversals and BFS vs DFS on graphs.',
        estimatedMinutes: 10,
        learningObjectives: [
          'Remember that Inorder traversal of a valid BST yields sorted ascending keys.',
          'Choose BFS (uses Queue, shortest unweighted path) vs DFS (uses Stack/Recursion, cycle/topological sort).',
        ],
        definitions: [
          { term: 'Inorder (L-Root-R)', meaning: 'Visits left subtree, root, then right subtree; produces sorted output on a BST.' },
          { term: 'BFS', meaning: 'Level-by-level graph traversal using a Queue; finds shortest path in unweighted graphs.' },
          { term: 'DFS', meaning: 'Depth-first graph traversal using a Stack/recursion; used for topological sort & cycle detection.' },
        ],
        explanation: [
          'In a Binary Search Tree (BST), all keys in the left subtree are smaller than the node, and all keys in the right subtree are larger. Balanced BSTs (like AVL) guarantee O(log n) search, whereas a skewed BST degrades to O(n).',
          'Both BFS and DFS run in O(V + E) time using an adjacency list, or O(V^2) using an adjacency matrix.',
        ],
        realLifeExample:
          'Google Maps finding the fewest road hops uses BFS; exploring every corridor of a maze to the dead end before backtracking uses DFS.',
        importantPoints: [
          'BST Inorder traversal = sorted ascending order.',
          'BFS uses a Queue; DFS uses a Stack (or call stack recursion).',
          'Graph traversal time with adjacency list = O(V + E).',
        ],
        relatedTopics: [
          { label: 'Greedy, DP & Shortest Paths', courseId: 'analysis-of-algorithms', slug: 'greedy-and-dp' },
          { label: 'Stacks, Queues & Linked Lists', courseId: 'data-structures', slug: 'stacks-queues-linked-lists' },
        ],
      },
    ],
  },

  'information-security': {
    courseId: 'information-security',
    overview:
      'Learn the CIA triad, symmetric/asymmetric cryptography, hashing, digital signatures, authentication, OWASP web vulnerabilities, and network defenses.',
    plannedTopics: [
      'Key Management & PKI Certificates',
      'Firewalls & Intrusion Detection Systems (IDS)',
      'Risk Assessment, Security Policies & Cyber Law',
    ],
    lessons: [
      {
        slug: 'cia-triad-and-access-control',
        title: 'CIA Triad, Authentication & Access Control',
        summary: 'Understand Confidentiality, Integrity, Availability, MFA, and least privilege.',
        estimatedMinutes: 8,
        learningObjectives: [
          'Classify security controls under Confidentiality, Integrity, or Availability.',
          'Apply the Principle of Least Privilege and Multi-Factor Authentication (MFA).',
        ],
        definitions: [
          { term: 'Confidentiality', meaning: 'Ensuring data is accessible only to authorized users (e.g., encryption, access control).' },
          { term: 'Integrity', meaning: 'Ensuring data has not been altered in transit or at rest (e.g., hashes, HMAC, signatures).' },
          { term: 'Availability', meaning: 'Ensuring systems remain reachable to authorized users when needed (e.g., redundancy, DDoS mitigation).' },
        ],
        explanation: [
          'Authentication verifies WHO you are (password, OTP, biometrics). Authorization verifies WHAT you are allowed to do (RBAC, permissions).',
          'The Principle of Least Privilege states that every user and service should have only the minimum permissions needed to perform its job.',
        ],
        realLifeExample:
          'Your banking app uses TLS encryption (Confidentiality), transaction checksums (Integrity), redundant servers (Availability), and password + OTP (MFA).',
        importantPoints: [
          'Encryption protects Confidentiality; Hashing/Signatures verify Integrity.',
          'DDoS attacks primarily target Availability.',
        ],
        relatedTopics: [
          { label: 'Cryptography & Digital Signatures', courseId: 'information-security', slug: 'cryptography-and-signatures' },
          { label: 'Web & Software Vulnerabilities', courseId: 'information-security', slug: 'web-vulnerabilities-owasp' },
        ],
      },
      {
        slug: 'cryptography-and-signatures',
        title: 'Symmetric vs Asymmetric Cryptography & Hashing',
        summary: 'Compare AES vs RSA, cryptographic hash functions, and how digital signatures prove authenticity.',
        estimatedMinutes: 10,
        learningObjectives: [
          'Explain why symmetric encryption (AES) is fast for bulk data while asymmetric (RSA) solves key exchange.',
          'Explain how a sender’s private key creates a digital signature verified by the public key.',
        ],
        definitions: [
          { term: 'Symmetric Encryption', meaning: 'Same shared secret key encrypts and decrypts (e.g., AES); very fast.' },
          { term: 'Asymmetric Encryption', meaning: 'Public/Private key pair (e.g., RSA); encrypt with public key, decrypt with private key.' },
          { term: 'Hash Function', meaning: 'One-way fixed-length digest (e.g., SHA-256); deterministic and collision-resistant.' },
        ],
        explanation: [
          'Hashing is ONE-WAY—you cannot decrypt a SHA-256 or bcrypt hash back into a password. Passwords should always be stored as salted hashes, never plaintext or reversible encryption.',
          'To create a Digital Signature, the sender hashes the message and encrypts the hash with their PRIVATE key. Anyone can verify it using the sender’s PUBLIC key—providing integrity and non-repudiation.',
        ],
        realLifeExample:
          'HTTPS uses asymmetric crypto (TLS handshake) to safely agree on a shared session key, then switches to fast symmetric AES encryption for all page data.',
        importantPoints: [
          'Encryption (confidentiality): encrypt with receiver PUBLIC key, decrypt with receiver PRIVATE key.',
          'Digital Signature (authenticity): sign with sender PRIVATE key, verify with sender PUBLIC key.',
        ],
        relatedTopics: [
          { label: 'CIA Triad & Access Control', courseId: 'information-security', slug: 'cia-triad-and-access-control' },
          { label: 'Web & Software Vulnerabilities', courseId: 'information-security', slug: 'web-vulnerabilities-owasp' },
        ],
      },
      {
        slug: 'web-vulnerabilities-owasp',
        title: 'SQL Injection, XSS & Secure Engineering',
        summary: 'Prevent common OWASP vulnerabilities including SQL Injection, Cross-Site Scripting (XSS), and CSRF.',
        estimatedMinutes: 9,
        learningObjectives: [
          'Fix SQL Injection vulnerabilities using parameterized queries / prepared statements.',
          'Differentiate XSS (malicious script execution in browser) from CSRF (forged authenticated request).',
        ],
        definitions: [
          { term: 'SQL Injection (SQLi)', meaning: 'Untrusted input alters SQL query structure; prevented with parameterized queries.' },
          { term: 'XSS', meaning: 'Injecting malicious JavaScript into a web page viewed by other users; prevented by output encoding and CSP.' },
          { term: 'CSRF', meaning: 'Tricking a logged-in user’s browser into sending an unwanted state-changing request; prevented with CSRF tokens & SameSite cookies.' },
        ],
        explanation: [
          'Never concatenate user input directly into SQL strings. Parameterized queries (prepared statements) separate SQL code from data so input like \' OR 1=1 -- is treated purely as a literal string.',
          'Always validate input on the server side—client-side validation alone can be bypassed easily.',
        ],
        realLifeExample:
          'An attacker typing \' OR \'1\'=\'1 into an unparameterized login form can bypass authentication unless prepared statements are used.',
        codeExample: {
          language: 'sql',
          title: 'Unsafe String Concatenation vs Parameterized Query',
          code: '-- UNSAFE: "SELECT * FROM users WHERE email = \'" + input + "\'"\n-- SAFE (Parameterized):\nSELECT id, role FROM users WHERE email = ?;',
          outputNote: 'The ? placeholder ensures the database never parses user input as SQL syntax.',
        },
        importantPoints: [
          'Parameterized queries (prepared statements) are the primary defense against SQL Injection.',
          'Output escaping + Content-Security-Policy (CSP) defend against XSS.',
        ],
        relatedTopics: [
          { label: 'SQL Queries & Joins', courseId: 'database-systems', slug: 'sql-joins-and-aggregation' },
          { label: 'CIA Triad & Access Control', courseId: 'information-security', slug: 'cia-triad-and-access-control' },
        ],
      },
    ],
  },
};
