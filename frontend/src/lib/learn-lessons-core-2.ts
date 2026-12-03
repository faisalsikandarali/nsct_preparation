import { LearningCourseMeta } from './learn-types';

export const CORE_LESSONS_PART_2: Record<string, LearningCourseMeta> = {
  'artificial-intelligence': {
    courseId: 'artificial-intelligence',
    overview:
      'Explore intelligent agents, uninformed and informed search (BFS, DFS, A*), adversarial game search (Minimax & Alpha-Beta), knowledge representation, and ML/ANN fundamentals.',
    plannedTopics: [
      'Knowledge Representation & Propositional Logic',
      'Local Search (Hill Climbing, Simulated Annealing)',
      'Artificial Neural Networks & NLP Overview',
    ],
    lessons: [
      {
        slug: 'uninformed-vs-informed-search',
        title: 'Uninformed vs Informed Search (BFS, DFS, A*)',
        summary: 'Compare BFS, DFS, Greedy Best-First, and A* search with admissible heuristics.',
        estimatedMinutes: 10,
        learningObjectives: [
          'Distinguish uninformed search (BFS, DFS, UCS) from heuristic-guided search (A*, Greedy).',
          'Explain why A* (f(n) = g(n) + h(n)) is optimal when h(n) is admissible.',
        ],
        definitions: [
          { term: 'Admissible Heuristic', meaning: 'A heuristic h(n) that never overestimates the true cost to reach the goal (h(n) <= h*(n)).' },
          { term: 'A* Search', meaning: 'Evaluates f(n) = g(n) + h(n), combining path cost so far g(n) and estimated remaining cost h(n).' },
          { term: 'Completeness', meaning: 'An algorithm is complete if it is guaranteed to find a solution when one exists.' },
        ],
        explanation: [
          'Uninformed search has no domain clue beyond the goal test: BFS is complete and optimal for uniform step costs (space O(b^d)), while DFS uses O(bm) space but can get stuck in infinite paths.',
          'A* balances actual cost g(n) and heuristic estimate h(n). If h(n) never overestimates the real distance (admissible), A* is guaranteed to find the lowest-cost path.',
        ],
        realLifeExample:
          'When navigating from Lahore to Islamabad, g(n) is the kilometers you have already driven, and h(n) is the straight-line air distance remaining—straight-line distance never overestimates road distance, so it is admissible!',
        importantPoints: [
          'f(n) = g(n) + h(n) in A* search.',
          'Admissible heuristic: h(n) <= actual shortest remaining cost.',
          'BFS is optimal for unweighted graphs; Uniform Cost Search (UCS) handles varying positive weights.',
        ],
        relatedTopics: [
          { label: 'Minimax & Alpha-Beta Pruning', courseId: 'artificial-intelligence', slug: 'minimax-and-alpha-beta' },
          { label: 'Greedy, DP & Shortest Paths', courseId: 'analysis-of-algorithms', slug: 'greedy-and-dp' },
        ],
      },
      {
        slug: 'minimax-and-alpha-beta',
        title: 'Game Playing: Minimax & Alpha-Beta Pruning',
        summary: 'Understand adversarial search trees for two-player zero-sum games and pruning branches safely.',
        estimatedMinutes: 9,
        learningObjectives: [
          'Evaluate MAX and MIN nodes bottom-up in a game tree.',
          'Explain how Alpha-Beta pruning speeds up Minimax without changing the final decision.',
        ],
        definitions: [
          { term: 'Minimax', meaning: 'Adversarial algorithm where MAX maximizes utility and MIN minimizes it assuming optimal play.' },
          { term: 'Alpha (α)', meaning: 'Best (highest) value MAX can guarantee so far along the path.' },
          { term: 'Beta (β)', meaning: 'Best (lowest) value MIN can guarantee so far along the path.' },
        ],
        explanation: [
          'In two-player zero-sum games (like Chess or Tic-Tac-Toe), MAX wants the highest score and MIN tries to force the lowest score.',
          'Alpha-Beta pruning cuts off branches where β <= α because a rational opponent would never let play reach that branch. Crucially, Alpha-Beta pruning always returns the exact same optimal move as plain Minimax.',
        ],
        realLifeExample:
          'If you already know Move A guarantees at least +5 points, and while checking Move B you discover your opponent can force -2, you stop analyzing Move B immediately.',
        importantPoints: [
          'Pruning occurs whenever α >= β.',
          'Alpha-Beta pruning improves speed (best-case depth doubles) without changing the Minimax result.',
        ],
        relatedTopics: [
          { label: 'Uninformed vs Informed Search', courseId: 'artificial-intelligence', slug: 'uninformed-vs-informed-search' },
          { label: 'Machine Learning Basics', courseId: 'artificial-intelligence', slug: 'machine-learning-fundamentals' },
        ],
      },
      {
        slug: 'machine-learning-fundamentals',
        title: 'Supervised vs Unsupervised Learning & Overfitting',
        summary: 'Understand classification, regression, clustering, train/test splits, and bias-variance trade-off.',
        estimatedMinutes: 8,
        learningObjectives: [
          'Identify supervised (labeled) vs unsupervised (unlabeled) vs reinforcement learning tasks.',
          'Diagnose overfitting (high train accuracy, low test accuracy) and apply fixes.',
        ],
        definitions: [
          { term: 'Supervised Learning', meaning: 'Learning from labeled input-output pairs (e.g., spam detection, price prediction).' },
          { term: 'Unsupervised Learning', meaning: 'Finding hidden structure or clusters in unlabeled data (e.g., K-Means).' },
          { term: 'Overfitting', meaning: 'Model memorizes training noise, achieving high training accuracy but poor test generalization.' },
        ],
        explanation: [
          'Classification predicts discrete labels (Spam / Not Spam), while Regression predicts continuous values (House Price). Clustering (K-Means) groups unlabeled points by similarity.',
          'To fight overfitting, use more training data, cross-validation, regularization (L1/L2), simpler models, or dropout in neural networks.',
        ],
        realLifeExample:
          'A student who memorizes exact past-paper numbers fails when the exam changes the numbers—that is overfitting. Understanding the concept generalizes to unseen questions.',
        importantPoints: [
          'Always evaluate models on unseen test/validation data, not training data.',
          'Precision = TP / (TP + FP); Recall = TP / (TP + FN).',
        ],
        relatedTopics: [
          { label: 'Uninformed vs Informed Search', courseId: 'artificial-intelligence', slug: 'uninformed-vs-informed-search' },
          { label: 'Asymptotic Notations', courseId: 'analysis-of-algorithms', slug: 'asymptotic-notations' },
        ],
      },
    ],
  },

  'computer-networks': {
    courseId: 'computer-networks',
    overview:
      'Master the OSI & TCP/IP protocol stacks, IPv4 subnetting & CIDR, routing, TCP vs UDP, congestion control, DNS/HTTP, and transmission calculations.',
    plannedTopics: [
      'Physical & Data Link Layer (MAC, CSMA/CD, Switches)',
      'Routing Algorithms (Distance Vector vs Link State)',
      'Application Layer Protocols (DNS, HTTP, SMTP, DHCP)',
    ],
    lessons: [
      {
        slug: 'osi-and-tcp-ip-layers',
        title: 'OSI 7-Layer vs TCP/IP Model & Encapsulation',
        summary: 'Map protocols (HTTP, TCP, IP, Ethernet) and devices (Hub, Switch, Router) to their exact layers.',
        estimatedMinutes: 9,
        learningObjectives: [
          'Recall all 7 OSI layers and their PDUs (Bits, Frames, Packets, Segments, Data).',
          'Match Switch (Layer 2, MAC) vs Router (Layer 3, IP) vs TCP/UDP (Layer 4, Ports).',
        ],
        definitions: [
          { term: 'Switch (Layer 2)', meaning: 'Forwards Ethernet frames within a LAN using MAC addresses.' },
          { term: 'Router (Layer 3)', meaning: 'Forwards IP packets between different networks using IP routing tables.' },
          { term: 'Encapsulation', meaning: 'Wrapping upper-layer data with headers as it moves down the sender protocol stack.' },
        ],
        explanation: [
          'Remember the OSI layers from bottom to top: Physical (1 - Bits) -> Data Link (2 - Frames, MAC) -> Network (3 - Packets, IP) -> Transport (4 - Segments, TCP/UDP) -> Session (5) -> Presentation (6) -> Application (7 - HTTP/DNS).',
          'In NSCT network speed calculations, remember 1 MB = 10^6 bytes = 8 × 10^6 bits, and 1 Mbps = 10^6 bits/sec. So a 100 MB file over a 20 Mbps link takes 800 Mb / 20 Mbps = 40 seconds!',
        ],
        realLifeExample:
          'Sending a parcel: Application writes the letter, Transport adds tracking/port numbers, Network writes the city/IP address, Data Link puts it in a local delivery van (MAC), and Physical is the road itself.',
        importantPoints: [
          'Transmission Time = File Size (bits) / Bandwidth (bps).',
          'Layer 2 = MAC address (Switch); Layer 3 = IP address (Router); Layer 4 = Port number (TCP/UDP).',
        ],
        relatedTopics: [
          { label: 'IPv4 Addressing & Subnetting', courseId: 'computer-networks', slug: 'ipv4-subnetting-cidr' },
          { label: 'TCP vs UDP & Congestion Control', courseId: 'computer-networks', slug: 'tcp-vs-udp' },
        ],
      },
      {
        slug: 'ipv4-subnetting-cidr',
        title: 'IPv4 Addressing, Subnet Masks & CIDR',
        summary: 'Calculate network address, broadcast address, and usable host counts by hand in under 60 seconds.',
        estimatedMinutes: 11,
        learningObjectives: [
          'Compute usable hosts from a CIDR prefix (/n) using 2^(32 - n) - 2.',
          'Find the network ID and broadcast address for any IPv4/prefix.',
        ],
        definitions: [
          { term: 'CIDR (/n)', meaning: 'Classless Inter-Domain Routing where n bits represent the network prefix and (32 - n) bits are host bits.' },
          { term: 'Usable Hosts', meaning: '2^(32 - n) - 2 (subtracting 1 for network address and 1 for broadcast address).' },
        ],
        explanation: [
          'An IPv4 address has 32 bits (4 octets of 8 bits each). In /26, 26 bits are network bits, leaving 32 - 26 = 6 host bits.',
          'With 6 host bits, total addresses = 2^6 = 64, and usable host addresses = 64 - 2 = 62. The subnet mask for /26 is 255.255.255.192.',
        ],
        realLifeExample:
          'A university IT admin splitting a /24 block (254 hosts) into 4 labs uses /26 subnets (62 usable hosts per lab) so traffic stays isolated.',
        visualConcept: {
          title: 'Common CIDR Quick Reference',
          diagram: '/24 -> Mask .0   -> 256 total -> 254 usable\n/25 -> Mask .128 -> 128 total -> 126 usable\n/26 -> Mask .192 ->  64 total ->  62 usable\n/27 -> Mask .224 ->  32 total ->  30 usable\n/28 -> Mask .240 ->  16 total ->  14 usable',
          caption: 'Memorize /24 through /28 for instant NSCT subnetting calculations.',
        },
        importantPoints: [
          'Usable hosts = 2^(host bits) - 2.',
          'First address in a subnet is Network ID; last address is Broadcast.',
        ],
        relatedTopics: [
          { label: 'OSI & TCP/IP Model', courseId: 'computer-networks', slug: 'osi-and-tcp-ip-layers' },
          { label: 'TCP vs UDP & Congestion Control', courseId: 'computer-networks', slug: 'tcp-vs-udp' },
        ],
      },
      {
        slug: 'tcp-vs-udp',
        title: 'TCP vs UDP, 3-Way Handshake & Flow Control',
        summary: 'Compare reliable connection-oriented TCP against low-latency UDP and understand throughput limits.',
        estimatedMinutes: 9,
        learningObjectives: [
          'Explain TCP 3-way handshake (SYN, SYN-ACK, ACK) and why UDP skips it.',
          'Analyze how window size and Round-Trip Time (RTT) limit TCP throughput.',
        ],
        definitions: [
          { term: 'TCP', meaning: 'Connection-oriented, reliable transport protocol with ordering, ACKs, flow control, and congestion control.' },
          { term: 'UDP', meaning: 'Connectionless, lightweight transport with no handshake or retransmission; ideal for DNS, VoIP, and gaming.' },
          { term: 'Flow Control', meaning: 'Receiver advertises a window size so sender does not overflow receiver buffers.' },
        ],
        explanation: [
          'TCP opens connections via a 3-way handshake: SYN -> SYN-ACK -> ACK. It guarantees ordered delivery using sequence numbers and acknowledgments.',
          'Maximum TCP throughput without packet loss is bounded by Window Size / RTT. If RTT is 100 ms (0.1 s) and window size is 64 KB, throughput is capped at 64 KB / 0.1 s ≈ 5.12 Mbps regardless of link speed!',
        ],
        realLifeExample:
          'Downloading a PDF uses TCP (every byte must arrive intact). A live Zoom call uses UDP (a dropped 20ms audio frame is skipped rather than pausing the call).',
        importantPoints: [
          'TCP = reliable (HTTP/HTTPS, SSH, SMTP); UDP = fast/unreliable (DNS queries, VoIP, streaming).',
          'Max TCP throughput ≈ Window Size / RTT.',
        ],
        relatedTopics: [
          { label: 'OSI & TCP/IP Model', courseId: 'computer-networks', slug: 'osi-and-tcp-ip-layers' },
          { label: 'IPv4 Addressing & Subnetting', courseId: 'computer-networks', slug: 'ipv4-subnetting-cidr' },
        ],
      },
    ],
  },

  'software-engineering': {
    courseId: 'software-engineering',
    overview:
      'Learn SDLC process models (Waterfall, Agile, Scrum), requirements engineering, UML modeling, architectural & design patterns, and software testing/QA.',
    plannedTopics: [
      'UML Diagrams (Use Case, Class, Sequence, State)',
      'Architectural & Design Patterns (Singleton, Observer, Factory)',
      'Project Management, Estimation & Configuration Management',
    ],
    lessons: [
      {
        slug: 'sdlc-and-agile',
        title: 'SDLC Models: Waterfall vs Iterative & Agile/Scrum',
        summary: 'Choose the right process model based on requirement stability, risk, and delivery cadence.',
        estimatedMinutes: 8,
        learningObjectives: [
          'Compare Waterfall, Spiral (risk-driven), and Agile/Scrum models.',
          'Identify Scrum roles (Product Owner, Scrum Master, Dev Team) and ceremonies.',
        ],
        definitions: [
          { term: 'Waterfall Model', meaning: 'Linear sequential phases (Requirements -> Design -> Implementation -> Testing); works best when requirements are fixed.' },
          { term: 'Agile / Scrum', meaning: 'Iterative short sprints (1–4 weeks) delivering working increments with continuous stakeholder feedback.' },
          { term: 'Spiral Model', meaning: 'Risk-driven iterative model combining prototyping with systematic risk analysis in every loop.' },
        ],
        explanation: [
          'Waterfall fails when requirements evolve mid-project because changes are expensive to backtrack. Agile embraces changing requirements through short sprints and working software.',
          'In Scrum: the Product Owner prioritizes the Product Backlog, the Scrum Master removes blockers, and the Team delivers the Sprint Increment.',
        ],
        realLifeExample:
          'Building a startup mobile wallet whose features evolve based on user feedback fits Agile/Scrum; certifying fixed avionics firmware fits Waterfall/V-Model.',
        importantPoints: [
          'Spiral Model emphasizes Risk Analysis in every iteration.',
          'Agile prioritizes working software and customer collaboration over rigid documentation.',
        ],
        relatedTopics: [
          { label: 'Requirements Engineering', courseId: 'software-engineering', slug: 'requirements-engineering' },
          { label: 'Software Testing & QA', courseId: 'software-engineering', slug: 'software-testing-qa' },
        ],
      },
      {
        slug: 'requirements-engineering',
        title: 'Functional vs Non-Functional Requirements & SRS',
        summary: 'Classify system requirements accurately and check completeness, consistency, and testability.',
        estimatedMinutes: 8,
        learningObjectives: [
          'Distinguish Functional Requirements (what the system does) from Non-Functional Requirements (how well it performs).',
          'Write measurable, testable requirements for an SRS.',
        ],
        definitions: [
          { term: 'Functional Requirement', meaning: 'Specific behavior, service, or feature the system must provide (e.g., "User can reset password via OTP").' },
          { term: 'Non-Functional Requirement', meaning: 'Quality constraint such as performance, availability, security, or usability (e.g., "99.9% uptime, < 200ms API latency").' },
        ],
        explanation: [
          'A frequent exam trap is mixing vague adjectives ("the system should be fast") with real non-functional requirements. Good non-functional requirements are quantitative and verifiable.',
          'Verification asks "Are we building the product right?" (matches spec). Validation asks "Are we building the right product?" (meets user needs).',
        ],
        realLifeExample:
          'In an e-commerce app: "Users can filter products by price" is Functional; "Search results load under 300ms for 10,000 concurrent users" is Non-Functional.',
        importantPoints: [
          'Verification = matches specification; Validation = satisfies real user needs.',
          'Non-functional requirements cover performance, security, scalability, reliability, and usability.',
        ],
        relatedTopics: [
          { label: 'SDLC & Agile', courseId: 'software-engineering', slug: 'sdlc-and-agile' },
          { label: 'Software Testing & QA', courseId: 'software-engineering', slug: 'software-testing-qa' },
        ],
      },
      {
        slug: 'software-testing-qa',
        title: 'Software Testing Levels & Black-Box vs White-Box',
        summary: 'Understand Unit, Integration, System, Acceptance testing and Black-Box vs White-Box techniques.',
        estimatedMinutes: 9,
        learningObjectives: [
          'Order testing levels: Unit -> Integration -> System -> Acceptance.',
          'Select Black-Box (Equivalence Partitioning, Boundary Value Analysis) vs White-Box (Path/Branch coverage).',
        ],
        definitions: [
          { term: 'Black-Box Testing', meaning: 'Tests functionality against inputs/outputs without inspecting internal source code.' },
          { term: 'White-Box Testing', meaning: 'Tests internal logic, branches, and code paths with full visibility of source code.' },
          { term: 'Regression Testing', meaning: 'Re-running tests after code changes to confirm existing features still work.' },
        ],
        explanation: [
          'Unit testing verifies individual functions/classes (usually by developers). Integration testing checks interfaces between modules. System testing validates the complete integrated app, and Acceptance testing confirms customer readiness.',
          'Boundary Value Analysis tests edges (e.g., for valid range 1–100, test 0, 1, 100, 101) because off-by-one bugs cluster at boundaries.',
        ],
        realLifeExample:
          'Testing a login API by checking valid/invalid passwords without reading its code is Black-Box testing; checking that every if/else branch in authenticate() executes is White-Box testing.',
        importantPoints: [
          'Testing order: Unit -> Integration -> System -> Acceptance.',
          'Alpha testing happens at developer site; Beta testing happens at customer/real-user environment.',
        ],
        relatedTopics: [
          { label: 'Requirements Engineering', courseId: 'software-engineering', slug: 'requirements-engineering' },
          { label: 'SDLC & Agile', courseId: 'software-engineering', slug: 'sdlc-and-agile' },
        ],
      },
    ],
  },

  'operating-systems': {
    courseId: 'operating-systems',
    overview:
      'Master processes vs threads, CPU scheduling algorithms, synchronization & semaphores, deadlocks, virtual memory, paging, and disk/file systems.',
    plannedTopics: [
      'Synchronization, Semaphores & Critical Section',
      'File Systems & Disk Scheduling (SCAN, SSTF)',
      'System Calls & OS Protection',
    ],
    lessons: [
      {
        slug: 'processes-threads-and-scheduling',
        title: 'Processes vs Threads & CPU Scheduling',
        summary: 'Compare process vs thread memory sharing and compute waiting/turnaround times for FCFS, SJF, and Round Robin.',
        estimatedMinutes: 10,
        learningObjectives: [
          'Identify what threads share (code, heap, open files) vs keep private (registers, stack, PC).',
          'Calculate Turnaround Time and Waiting Time for FCFS, SJF, and Round Robin.',
        ],
        definitions: [
          { term: 'Process', meaning: 'An independent program in execution with its own isolated address space.' },
          { term: 'Thread', meaning: 'Lightweight execution unit inside a process sharing code/heap/files but keeping its own stack & registers.' },
          { term: 'Turnaround Time', meaning: 'Completion Time - Arrival Time; Waiting Time = Turnaround Time - Burst Time.' },
        ],
        explanation: [
          'Context switching between threads of the same process is much faster than switching processes because memory mappings (page tables/TLB) do not need to be flushed.',
          'SJF (Shortest Job First) achieves minimum average waiting time among non-preemptive schedulers, though long jobs may starve. Round Robin gives fair time-sharing via a fixed time quantum.',
        ],
        realLifeExample:
          'A web browser is a process; its tabs or UI/network workers inside it are threads sharing memory while executing independently.',
        importantPoints: [
          'Threads share heap, code, and global data; each thread has its own Stack and Program Counter.',
          'Turnaround Time = Completion - Arrival; Waiting Time = Turnaround - Burst.',
        ],
        relatedTopics: [
          { label: 'Deadlocks & Banker’s Algorithm', courseId: 'operating-systems', slug: 'deadlocks-and-conditions' },
          { label: 'Virtual Memory & Paging', courseId: 'operating-systems', slug: 'virtual-memory-and-paging' },
        ],
      },
      {
        slug: 'deadlocks-and-conditions',
        title: 'Deadlocks: 4 Coffman Conditions & Prevention',
        summary: 'Understand the 4 necessary conditions for deadlock and strategies for prevention, avoidance, and recovery.',
        estimatedMinutes: 9,
        learningObjectives: [
          'Name all 4 necessary conditions for deadlock.',
          'Explain how breaking Circular Wait (resource ordering) prevents deadlock.',
        ],
        definitions: [
          { term: 'Deadlock', meaning: 'A state where a set of processes are permanently blocked, each waiting for a resource held by another in the set.' },
          { term: 'Banker’s Algorithm', meaning: 'Deadlock avoidance algorithm that grants resources only if the resulting state remains safe.' },
        ],
        explanation: [
          'Deadlock can occur ONLY if all four Coffman conditions hold simultaneously: (1) Mutual Exclusion, (2) Hold and Wait, (3) No Preemption, and (4) Circular Wait.',
          'Breaking ANY ONE of the four conditions prevents deadlock. The most practical prevention in software is breaking Circular Wait by imposing a strict global ordering on lock acquisition (always acquire Lock A before Lock B).',
        ],
        realLifeExample:
          'Two cars facing each other on a one-lane bridge (each holds one end and waits for the other to back up) is a deadlock.',
        importantPoints: [
          'All 4 conditions must hold together for deadlock: Mutual Exclusion, Hold & Wait, No Preemption, Circular Wait.',
          'Imposing a strict lock-acquisition order breaks Circular Wait.',
        ],
        relatedTopics: [
          { label: 'Processes & CPU Scheduling', courseId: 'operating-systems', slug: 'processes-threads-and-scheduling' },
          { label: 'Virtual Memory & Paging', courseId: 'operating-systems', slug: 'virtual-memory-and-paging' },
        ],
      },
      {
        slug: 'virtual-memory-and-paging',
        title: 'Virtual Memory, Paging, Page Faults & Thrashing',
        summary: 'Understand logical-to-physical address translation, TLB, page replacement (FIFO, LRU), and thrashing.',
        estimatedMinutes: 10,
        learningObjectives: [
          'Split a logical address into Page Number + Offset given page size.',
          'Explain page faults, Belady’s anomaly (FIFO), and thrashing.',
        ],
        definitions: [
          { term: 'Page Fault', meaning: 'Trap triggered when a process accesses a valid virtual page not currently loaded in RAM.' },
          { term: 'TLB', meaning: 'Translation Lookaside Buffer—fast hardware cache for recent page-table translations.' },
          { term: 'Thrashing', meaning: 'System spends more time swapping pages between disk and RAM than executing instructions.' },
        ],
        explanation: [
          'If page size is 4 KB (2^12 bytes), the lower 12 bits of a logical address are the page offset, and the remaining upper bits are the virtual page number.',
          'Belady’s Anomaly occurs in FIFO page replacement, where giving a process MORE physical frames can paradoxically cause MORE page faults. LRU and Optimal do not suffer from Belady’s Anomaly.',
        ],
        realLifeExample:
          'Virtual memory lets you open 30 browser tabs on an 8 GB RAM laptop by keeping active pages in RAM and inactive pages in SSD swap space.',
        importantPoints: [
          'Paging eliminates external fragmentation; internal fragmentation may occur in the last page.',
          'FIFO can suffer from Belady’s Anomaly; LRU does not.',
        ],
        relatedTopics: [
          { label: 'Processes & CPU Scheduling', courseId: 'operating-systems', slug: 'processes-threads-and-scheduling' },
          { label: 'Deadlocks & Conditions', courseId: 'operating-systems', slug: 'deadlocks-and-conditions' },
        ],
      },
    ],
  },

  'analysis-of-algorithms': {
    courseId: 'analysis-of-algorithms',
    overview:
      'Analyze best/average/worst cases, asymptotic notations (O, Ω, Θ), recurrences (Master Theorem), divide-and-conquer, greedy, dynamic programming, and graph algorithms.',
    plannedTopics: [
      'Master Theorem & Recurrence Relations',
      'Minimum Spanning Trees (Kruskal & Prim)',
      'String Matching & NP-Completeness Basics',
    ],
    lessons: [
      {
        slug: 'asymptotic-notations',
        title: 'Asymptotic Notations: Big-O, Omega (Ω) & Theta (Θ)',
        summary: 'Formally distinguish upper bounds (O), lower bounds (Ω), and tight bounds (Θ) for algorithm complexity.',
        estimatedMinutes: 9,
        learningObjectives: [
          'Distinguish Big-O (upper bound), Big-Omega (lower bound), and Big-Theta (tight bound).',
          'Contrast best-case, average-case, and worst-case behavior of Merge Sort vs Quick Sort.',
        ],
        definitions: [
          { term: 'Big-O (O)', meaning: 'Asymptotic upper bound: f(n) grows no faster than c * g(n) for large n.' },
          { term: 'Big-Omega (Ω)', meaning: 'Asymptotic lower bound: f(n) grows at least as fast as c * g(n).' },
          { term: 'Big-Theta (Θ)', meaning: 'Tight bound: f(n) is bounded both above and below by g(n).' },
        ],
        explanation: [
          'Do not confuse worst-case with Big-O! You can express best-case, average-case, OR worst-case using Big-O, Omega, or Theta.',
          'Merge Sort always runs in Θ(n log n) across best, average, and worst cases (requiring O(n) extra space). Quick Sort averages Θ(n log n) in-place, but degrades to Θ(n^2) on already-sorted input with a naive pivot.',
        ],
        realLifeExample:
          'Saying a trip takes "at most 45 minutes" is Big-O; "at least 20 minutes" is Big-Omega; "right around 30 minutes" is Big-Theta.',
        importantPoints: [
          'Merge Sort: Θ(n log n) always, stable, O(n) auxiliary space.',
          'Quick Sort: Θ(n log n) average, Θ(n^2) worst-case, in-place.',
        ],
        relatedTopics: [
          { label: 'Divide & Conquer vs Greedy vs DP', courseId: 'analysis-of-algorithms', slug: 'greedy-and-dp' },
          { label: 'Shortest Paths & Graph Algorithms', courseId: 'analysis-of-algorithms', slug: 'shortest-paths-graphs' },
        ],
      },
      {
        slug: 'greedy-and-dp',
        title: 'Divide & Conquer, Greedy vs Dynamic Programming',
        summary: 'Know when Greedy works (Fractional Knapsack, Activity Selection) vs when DP is required (0/1 Knapsack).',
        estimatedMinutes: 10,
        learningObjectives: [
          'Identify the two properties of Dynamic Programming: Optimal Substructure and Overlapping Subproblems.',
          'Contrast Fractional Knapsack (Greedy) vs 0/1 Knapsack (Dynamic Programming).',
        ],
        definitions: [
          { term: 'Greedy Algorithm', meaning: 'Makes the locally optimal choice at each step without reconsidering past choices.' },
          { term: 'Dynamic Programming (DP)', meaning: 'Solves overlapping subproblems once and stores results (memoization or tabulation).' },
        ],
        explanation: [
          'Divide & Conquer (like Merge Sort) splits into independent subproblems. Dynamic Programming applies when subproblems OVERLAP (like Fibonacci or 0/1 Knapsack).',
          'Greedy works for Fractional Knapsack (sorting by value/weight ratio), Activity Selection, Huffman Coding, Kruskal’s MST, and Dijkstra’s algorithm (non-negative weights). Greedy FAILS for 0/1 Knapsack—which requires DP in O(nW) pseudo-polynomial time.',
        ],
        realLifeExample:
          'Packing gold dust (you can take fractions -> Greedy by value/kg works) vs packing whole laptops (0/1 choice -> Greedy can waste space, so DP is needed).',
        importantPoints: [
          'DP requires Optimal Substructure + Overlapping Subproblems.',
          '0/1 Knapsack -> Dynamic Programming; Fractional Knapsack -> Greedy.',
        ],
        relatedTopics: [
          { label: 'Asymptotic Notations', courseId: 'analysis-of-algorithms', slug: 'asymptotic-notations' },
          { label: 'Shortest Paths & Graph Algorithms', courseId: 'analysis-of-algorithms', slug: 'shortest-paths-graphs' },
        ],
      },
      {
        slug: 'shortest-paths-graphs',
        title: 'Shortest Paths: Dijkstra vs Bellman-Ford & MST',
        summary: 'Choose the right shortest-path or minimum spanning tree algorithm for positive vs negative edge weights.',
        estimatedMinutes: 9,
        learningObjectives: [
          'Know when Dijkstra fails (negative edge weights) and when Bellman-Ford works.',
          'Compare Kruskal’s (Union-Find, edge-sorted) and Prim’s (Priority Queue) MST algorithms.',
        ],
        definitions: [
          { term: 'Dijkstra’s Algorithm', meaning: 'Single-source shortest path for graphs with non-negative weights; O((V + E) log V) with a min-heap.' },
          { term: 'Bellman-Ford', meaning: 'Single-source shortest path supporting negative weights and detecting negative cycles in O(VE).' },
          { term: 'Minimum Spanning Tree (MST)', meaning: 'Subset of V - 1 edges connecting all V vertices with minimum total weight.' },
        ],
        explanation: [
          'Dijkstra’s greedy assumption fails if a graph has negative edge weights, because a longer path discovered later might reduce total cost. Use Bellman-Ford (O(VE)) when negative weights exist.',
          'Any spanning tree of a connected graph with V vertices has exactly V - 1 edges and zero cycles.',
        ],
        realLifeExample:
          'Laying fiber-optic cable to connect 10 university buildings with the lowest total cable length is a Minimum Spanning Tree problem.',
        importantPoints: [
          'Dijkstra requires non-negative edge weights; Bellman-Ford handles negative weights.',
          'Any tree on V vertices has exactly V - 1 edges.',
        ],
        relatedTopics: [
          { label: 'Trees, BST & Graph Traversals', courseId: 'data-structures', slug: 'trees-bst-and-graphs' },
          { label: 'Greedy vs Dynamic Programming', courseId: 'analysis-of-algorithms', slug: 'greedy-and-dp' },
        ],
      },
    ],
  },
};
