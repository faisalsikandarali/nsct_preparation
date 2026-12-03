export interface CoreCourse2027 {
  number: number;
  id: string;
  name: string;
  creditHours: string;
  prerequisites: string;
  sectionWeightPct: number;
  partAWeightPct: number;
  outline: string;
  practiceAreaId?: string;
  practiceAreaLabel?: string;
}

export interface DomainCourse2027 {
  name: string;
  creditHours: string;
  prerequisites: string;
  partAWeightPct: string;
  outline: string;
}

export interface BsProgramme2027 {
  code: 'CS' | 'SE' | 'AI' | 'DS' | 'CY' | 'BI' | 'ISY' | 'MG' | 'IT' | 'CE';
  name: string;
  appendix: string;
  courses: [DomainCourse2027, DomainCourse2027, DomainCourse2027];
}

export const OFFICIAL_HEC_2027_PDF_URL =
  'https://www.hec.gov.pk/english/HECAnnouncements/Documents/NSCT/NSCT%202027%20-%20%20Framework%2C%20Design%20and%20Specification.pdf';

export const COMPUTING_CORE_2027: CoreCourse2027[] = [
  {
    number: 1,
    id: 'programming-fundamentals',
    name: 'Programming Fundamentals',
    creditHours: '4 (3-3)',
    prerequisites: 'None',
    sectionWeightPct: 10,
    partAWeightPct: 7.5,
    outline:
      'Problem solving, Von-Neumann architecture, compiler and linker, algorithms, data types, I/O constructs, operators, conditionals, loops, 1D/multi-dimensional lists, modular programming, functions, stack rolling/unrolling, strings, pointers/references, static/dynamic memory allocation, File I/O.',
    practiceAreaId: 'programming-fundamentals',
    practiceAreaLabel: 'Programming Fundamentals MCQs',
  },
  {
    number: 2,
    id: 'object-oriented-programming',
    name: 'Object Oriented Programming',
    creditHours: '4 (3-3)',
    prerequisites: 'Programming Fundamentals',
    sectionWeightPct: 10,
    partAWeightPct: 7.5,
    outline:
      'Object oriented design, classes, objects, encapsulation, constructors/destructors, access modifiers, const vs non-const functions, static members, function & operator overloading, composition, aggregation, inheritance, multiple inheritance, polymorphism, abstract classes & interfaces, templates/generics, STL, streams, serialization, exception handling.',
    practiceAreaId: 'oop',
    practiceAreaLabel: 'OOP MCQs',
  },
  {
    number: 3,
    id: 'database-systems',
    name: 'Database Systems',
    creditHours: '4 (3-3)',
    prerequisites: 'None',
    sectionWeightPct: 10,
    partAWeightPct: 7.5,
    outline:
      'Database vs file-based systems, three-level schema architecture, data independence, relational model, keys, integrity constraints, relational algebra, joins, normalization & functional dependencies, ER diagrams, SQL (DDL/DML, joins, sub-queries, grouping & aggregation), concurrency control, backup & recovery, indexes, NoSQL systems.',
    practiceAreaId: 'database-systems',
    practiceAreaLabel: 'Database Systems MCQs',
  },
  {
    number: 4,
    id: 'data-structures',
    name: 'Data Structures',
    creditHours: '4 (3-3)',
    prerequisites: 'Programming Fundamentals',
    sectionWeightPct: 10,
    partAWeightPct: 7.5,
    outline:
      'Abstract data types, complexity & Big-Oh notation, stacks, recursion, divide & conquer, sorting algorithms (selection, insertion, merge, quick, bubble, heap, shell, radix, bucket), queues, priority queues, linked lists, binary search, hashing & open addressing/chaining, trees & traversals, BSTs, heaps, balanced/M-way trees, graphs, BFS/DFS, topological sort, shortest path, memory management & GC.',
    practiceAreaId: 'data-structures',
    practiceAreaLabel: 'Data Structures MCQs',
  },
  {
    number: 5,
    id: 'information-security',
    name: 'Information Security',
    creditHours: '3 (2-3)',
    prerequisites: 'None',
    sectionWeightPct: 10,
    partAWeightPct: 7.5,
    outline:
      'Information security foundations, security design principles, symmetric & asymmetric cryptography, encryption, hash functions, digital signatures, key management, authentication & access control, software & database security, vulnerabilities & malware, network security, firewalls, IDS, security policies, risk assessment, cybercrime, privacy & ethics.',
    practiceAreaId: 'security-web',
    practiceAreaLabel: 'Security & Web MCQs',
  },
  {
    number: 6,
    id: 'artificial-intelligence',
    name: 'Artificial Intelligence',
    creditHours: '3 (2-3)',
    prerequisites: 'Object Oriented Programming',
    sectionWeightPct: 10,
    partAWeightPct: 7.5,
    outline:
      'AI & Knowledge-Based Systems, reasoning & knowledge representation, problem solving by searching (uninformed, informed, heuristics, local search, Min-max, Alpha-Beta pruning, game-playing), learning from examples, ANN & Natural Language Processing, Python-based AI algorithms.',
    practiceAreaId: 'problem-solving',
    practiceAreaLabel: 'Algorithms & Search MCQs',
  },
  {
    number: 7,
    id: 'computer-networks',
    name: 'Computer Networks',
    creditHours: '3 (2-3)',
    prerequisites: 'None',
    sectionWeightPct: 10,
    partAWeightPct: 7.5,
    outline:
      'Protocol architecture, network topologies, layered stack, physical & data link layers, multiple access, circuit vs packet switching, LANs, wireless networks, MAC addressing, networking devices, IPv4/IPv6, subnetting, CIDR, routing protocols, transport layer (TCP/UDP, ports, sockets, flow & congestion control), application layer protocols.',
    practiceAreaId: 'computer-networks',
    practiceAreaLabel: 'Computer Networks MCQs',
  },
  {
    number: 8,
    id: 'software-engineering',
    name: 'Software Engineering',
    creditHours: '3 (3-0)',
    prerequisites: 'None',
    sectionWeightPct: 10,
    partAWeightPct: 7.5,
    outline:
      'Software process structure & models, Agile software development, requirements engineering (functional & non-functional), context/interaction/structural/behavioral models, architectural design, UML diagrams, design patterns, software testing & QA, software evolution, project management, configuration management, process improvement.',
    practiceAreaId: 'software-engineering',
    practiceAreaLabel: 'Software Engineering MCQs',
  },
  {
    number: 9,
    id: 'operating-systems',
    name: 'Operating Systems',
    creditHours: '3 (2-3)',
    prerequisites: 'Data Structures',
    sectionWeightPct: 10,
    partAWeightPct: 7.5,
    outline:
      'OS basics, system calls, process concept & scheduling, IPC, multithreading models, CPU & multi-processor scheduling algorithms, synchronization, critical section, deadlocks (detection & recovery), memory management, swapping, segmentation & paging, virtual memory, demand paging, thrashing, file systems, disk scheduling, OS security.',
    practiceAreaId: 'operating-systems',
    practiceAreaLabel: 'Operating Systems MCQs',
  },
  {
    number: 10,
    id: 'analysis-of-algorithms',
    name: 'Analysis of Algorithms',
    creditHours: '3 (3-0)',
    prerequisites: 'Data Structures',
    sectionWeightPct: 10,
    partAWeightPct: 7.5,
    outline:
      'Best/expected/worst-case analysis, asymptotic notations (Big-O, Omega, Theta, little-o, little-omega), loop invariants, recurrence relations, brute-force, divide-and-conquer, greedy, dynamic programming, search trees, heaps, hashing, graph algorithms (shortest paths, MST), string matching, complexity classes.',
    practiceAreaId: 'problem-solving',
    practiceAreaLabel: 'Problem Solving & Algorithms MCQs',
  },
];

export const BS_PROGRAMMES_2027: BsProgramme2027[] = [
  {
    code: 'CS',
    name: 'Computer Science',
    appendix: 'Appendix E',
    courses: [
      {
        name: 'Theory of Automata & Formal Languages',
        creditHours: '3 (3-0)',
        prerequisites: 'None',
        partAWeightPct: '8.33%',
        outline:
          'Finite automata (DFAs, NFAs), regular expressions, Kleene’s theorem, Pumping lemma, CFGs, derivation trees, ambiguity, simplifying CFLs, normal forms, PDAs, Turing machines, decidability, Chomsky hierarchy.',
      },
      {
        name: 'Computer Architecture',
        creditHours: '3 (2-3)',
        prerequisites: 'Not specified in HEC 2023 curriculum',
        partAWeightPct: '8.33%',
        outline:
          'Performance metrics, Amdahl’s law, ISA (RISC-V/MIPS), RISC vs CISC, IEEE 754 arithmetic, single/multi-cycle datapath, pipelining & hazards, cache organization & virtual memory (TLBs), ILP, SIMD/GPU, multicore & cache coherence.',
      },
      {
        name: 'Parallel & Distributed Computing',
        creditHours: '3 (2-3)',
        prerequisites: 'Object Oriented Programming, Operating Systems',
        partAWeightPct: '8.33%',
        outline:
          'Asynchronous/synchronous computing, concurrency control, fault tolerance, GPU programming, load balancing, memory consistency, MPI, MIMD/SIMD, OpenMP, parallel algorithms, scalability, distributed storage & scheduling.',
      },
    ],
  },
  {
    code: 'SE',
    name: 'Software Engineering',
    appendix: 'Appendix F',
    courses: [
      {
        name: 'Software Construction & Development',
        creditHours: '3 (2-3)',
        prerequisites: 'Not specified in curriculum',
        partAWeightPct: '8.33%',
        outline:
          'Coding standards, defensive programming, code review, version control & branching, build automation & CI, debugging, unit testing & TDD, refactoring, APIs & frameworks, configuration management, deployment basics.',
      },
      {
        name: 'Software Quality Engineering',
        creditHours: '3 (2-3)',
        prerequisites: 'Not specified in curriculum',
        partAWeightPct: '8.33%',
        outline:
          'Cost of quality, ISO 9001, ISO/IEC 25010, CMMI, SQA planning, reviews & inspections, verification & validation, black-box/white-box testing, test automation, defect management, software metrics, process improvement.',
      },
      {
        name: 'Software Requirement Engineering',
        creditHours: '3 (2-3)',
        prerequisites: 'Not specified in curriculum',
        partAWeightPct: '8.33%',
        outline:
          'Requirements engineering process, elicitation techniques, functional & non-functional requirements, negotiation, use cases, user stories & UML, writing SRS, validation & verification, traceability, change management in Agile.',
      },
    ],
  },
  {
    code: 'AI',
    name: 'Artificial Intelligence',
    appendix: 'Appendix B',
    courses: [
      {
        name: 'Machine Learning',
        creditHours: '3 (2-3)',
        prerequisites: 'Artificial Intelligence',
        partAWeightPct: '8.33%',
        outline:
          'Concept learning, supervised learning (decision trees, Naive Bayes, ANNs, SVMs, linear/logistic regression), overfitting & pruning, classifier accuracy, unsupervised learning (hierarchical, k-means, SOM, k-NN), EM, reinforcement learning (HMMs, MDPs), bagging & boosting.',
      },
      {
        name: 'Artificial Neural Networks & Deep Learning',
        creditHours: '3 (2-3)',
        prerequisites: 'Programming for Artificial Intelligence',
        partAWeightPct: '8.33%',
        outline:
          'Perceptron, shallow vs deep learning, gradient descent, backpropagation, MLPs, CNNs, autoencoders, RNNs (BPTT, LSTM), GANs, data augmentation, dropout, batch normalization, ResNet/GoogLeNet.',
      },
      {
        name: 'Natural Language Processing',
        creditHours: '3 (2-3)',
        prerequisites: 'Artificial Neural Networks & Deep Learning',
        partAWeightPct: '8.33%',
        outline:
          'Text processing, minimum edit distance, language modeling, text classification, CFGs & stochastic grammars, semantics & vector space models, sentiment analysis, N-grams, HMMs, POS tagging, IR, relation extraction, QA, summarization.',
      },
    ],
  },
  {
    code: 'DS',
    name: 'Data Science',
    appendix: 'Appendix C',
    courses: [
      {
        name: 'Data Mining',
        creditHours: '3 (2-3)',
        prerequisites: 'Advance Statistics, Introduction to Data Science',
        partAWeightPct: '8.33%',
        outline:
          'Data preprocessing & summary statistics, association rule mining (Apriori, FP-Growth), supervised classification (Decision Trees, Naive Bayes, k-NN, SVM), clustering (K-Means, K-Median, hierarchical), outlier/anomaly detection, web/social network mining.',
      },
      {
        name: 'Data Visualization',
        creditHours: '3 (2-3)',
        prerequisites: 'Data Warehousing & Business Intelligence',
        partAWeightPct: '8.33%',
        outline:
          'Exploratory Data Analysis, five-number summary, box plots, histograms, PMFs & CDFs, distributions (normal, exponential, lognormal, pareto), KDE, scatter plots, correlation/covariance, hypothesis testing, clustering, time-series visualization.',
      },
      {
        name: 'Big Data Analytics',
        creditHours: '3 (2-3)',
        prerequisites: 'Introduction to Data Science',
        partAWeightPct: '8.33%',
        outline:
          'Big Data platforms, Hadoop, HDFS, MapReduce, YARN, Scala basics, Apache Spark, RDDs, Spark SQL, Spark Streaming, machine learning on Hadoop/Spark.',
      },
    ],
  },
  {
    code: 'CY',
    name: 'Cyber Security',
    appendix: 'Appendix D',
    courses: [
      {
        name: 'Network Security',
        creditHours: '3 (2-3)',
        prerequisites: 'Introduction to Cyber Security',
        partAWeightPct: '8.33%',
        outline:
          'Network threats & vulnerabilities, access control, DoS/DDoS defense, firewalls, IDS/IPS, DNSSEC, IPsec, SSL/TLS, VPNs, packet sniffing & spoofing, honeypots, wireless LAN security (802.11i), Tor, network forensics.',
      },
      {
        name: 'Secure Software Design and Development',
        creditHours: '3 (2-3)',
        prerequisites: 'Introduction to Cyber Security',
        partAWeightPct: '8.33%',
        outline:
          'Security in SDLC, NIST/OWASP standards, STRIDE & DREAD, BLP & Clark-Wilson models, secure requirements & design, buffer overflow, format string, SQL injection, XSS, CSRF, session management, security testing.',
      },
      {
        name: 'Digital Forensics',
        creditHours: '3 (2-3)',
        prerequisites: 'Introduction to Cyber Security',
        partAWeightPct: '8.33%',
        outline:
          'Forensic laws & ethics, digital evidence management, anti-forensics, network, mobile, cloud & social media forensics, disk/storage & media discovery, forensic reporting & visualization.',
      },
    ],
  },
  {
    code: 'BI',
    name: 'Bioinformatics',
    appendix: 'Appendix G',
    courses: [
      {
        name: 'Evolutionary Biology',
        creditHours: '3 (2-3)',
        prerequisites: 'Not specified in curriculum',
        partAWeightPct: '8.33%',
        outline:
          'Mechanisms of evolution, natural selection, genetic drift, gene flow, mutation, Hardy-Weinberg equilibrium, speciation, molecular clocks, phylogenetics & tree construction, comparative genomics.',
      },
      {
        name: 'Intro to Bioinformatics & Computational Biology',
        creditHours: '3 (2-3)',
        prerequisites: 'Not specified in curriculum',
        partAWeightPct: '8.33%',
        outline:
          'Biological databases (GenBank, UniProt, PDB), sequence formats, pairwise & multiple sequence alignment (DP), BLAST, phylogenetic analysis, gene/motif finding, protein structure prediction, Python/BioPython scripting.',
      },
      {
        name: 'Fundamentals of Genetics',
        creditHours: '3 (2-3)',
        prerequisites: 'Not specified in curriculum',
        partAWeightPct: '8.33%',
        outline:
          'Mendelian & non-Mendelian inheritance, chromosomes & linkage, pedigree analysis, DNA structure & replication, gene expression & regulation, mutation & DNA repair, population genetics, PCR/cloning/sequencing.',
      },
    ],
  },
  {
    code: 'ISY',
    name: 'Information Systems',
    appendix: 'Appendix H',
    courses: [
      {
        name: 'System Analysis',
        creditHours: '3 (3-0)',
        prerequisites: 'Not specified in curriculum',
        partAWeightPct: '8.33%',
        outline:
          'Information systems & SDLC, project initiation & feasibility analysis, requirements elicitation, process modeling (DFDs), data modeling (ERDs), object-oriented analysis with UML, system proposal & documentation.',
      },
      {
        name: 'Enterprise Resource Planning Systems',
        creditHours: '3 (2-3)',
        prerequisites: 'Not specified in curriculum',
        partAWeightPct: '8.33%',
        outline:
          'ERP evolution & architecture, modules (finance, HR, supply chain, sales, manufacturing), business process reengineering, ERP lifecycle, customization & integration, change management, hands-on ERP (SAP/Odoo).',
      },
      {
        name: 'Management of Information Systems',
        creditHours: '3 (2-3)',
        prerequisites: 'Not specified in curriculum',
        partAWeightPct: '8.33%',
        outline:
          'IS in organizations, IS strategy & business alignment, IT governance, DSS & MIS, data/knowledge management, IT investment & risk, outsourcing, IS security, ethical & legal issues.',
      },
    ],
  },
  {
    code: 'MG',
    name: 'Multimedia & Gaming',
    appendix: 'Appendix I',
    courses: [
      {
        name: 'Mobile Multimedia',
        creditHours: '3 (2-3)',
        prerequisites: 'Not specified in curriculum',
        partAWeightPct: '8.33%',
        outline:
          'Multimedia data types & formats, compression standards (JPEG, MP3, MPEG/H.264), mobile multimedia streaming, mobile device constraints, multimedia APIs, authoring tools, QoS.',
      },
      {
        name: 'Game Design and Development',
        creditHours: '3 (2-3)',
        prerequisites: 'Not specified in curriculum',
        partAWeightPct: '8.33%',
        outline:
          'Game genres, mechanics/dynamics/aesthetics, game design document, level design, game lifecycle, game engines (e.g., Unity), game loop, asset pipeline, prototyping, playtesting, monetization & publishing.',
      },
      {
        name: 'Video Production Techniques',
        creditHours: '3 (2-3)',
        prerequisites: 'Not specified in curriculum',
        partAWeightPct: '8.33%',
        outline:
          'Pre-production, production & post-production workflow, scripting & storyboarding, camera & composition, lighting & sound recording, video editing, color correction, audio mixing, export & compression.',
      },
    ],
  },
  {
    code: 'IT',
    name: 'Information Technology',
    appendix: 'Appendix J',
    courses: [
      {
        name: 'Web Technologies',
        creditHours: '3 (2-3)',
        prerequisites: 'Not specified in curriculum',
        partAWeightPct: '8.33%',
        outline:
          'Internet & web architecture, HTTP, HTML5 & CSS3, responsive design, JavaScript & DOM, client-side frameworks, server-side programming (Node.js/PHP), RESTful APIs, database connectivity, sessions & authentication, web security & deployment.',
      },
      {
        name: 'DB Administration & Management',
        creditHours: '3 (2-3)',
        prerequisites: 'Not specified in curriculum',
        partAWeightPct: '8.33%',
        outline:
          'DBA roles, DBMS architecture & installation, storage structures, user & privilege management, database security & auditing, backup/recovery, performance tuning, indexing, high availability & replication, Oracle/SQL Server/PostgreSQL.',
      },
      {
        name: 'System & Network Administration',
        creditHours: '3 (2-3)',
        prerequisites: 'Not specified in curriculum',
        partAWeightPct: '8.33%',
        outline:
          'Linux & Windows server administration, user/group management, file systems & storage, process/service management, automation scripting, network services (DNS, DHCP, web, mail), directory services, monitoring, backup & system hardening.',
      },
    ],
  },
  {
    code: 'CE',
    name: 'Computer Engineering',
    appendix: 'Appendix K',
    courses: [
      {
        name: 'Digital Logic Design',
        creditHours: '3 (2-3)',
        prerequisites: 'Not specified in curriculum',
        partAWeightPct: '8.33%',
        outline:
          'Number systems, logic gates, Boolean algebra, combinational & sequential circuits, K-Map & Quine-McCluskey, flip-flops, counters, shift registers, Mealy/Moore state machines, binary arithmetic, PLDs (CPLD, FPGA), Verilog/VHDL.',
      },
      {
        name: 'Computer Architecture',
        creditHours: '3 (2-3)',
        prerequisites: 'Not specified in HEC 2023 curriculum',
        partAWeightPct: '8.33%',
        outline:
          'Performance metrics, Amdahl’s law, ISA (RISC-V/MIPS), RISC vs CISC, IEEE 754 arithmetic, single/multi-cycle datapath, pipelining & hazards, cache organization & virtual memory (TLBs), ILP, SIMD/GPU, multicore & cache coherence.',
      },
      {
        name: 'Signals & Systems',
        creditHours: '3 (2-3)',
        prerequisites: 'Not specified in curriculum',
        partAWeightPct: '8.33%',
        outline:
          'Continuous & discrete-time signals and systems, linearity/time-invariance/causality/stability, LTI systems & convolution, Fourier series & transform, Laplace transform, sampling theorem, Z-transform, frequency response.',
      },
    ],
  },
];

export const PART_B_CRITERIA_2027 = [
  {
    code: 'C1',
    name: 'Knowledge Application & Abstraction',
    ga: 'GA1',
    marks: 20,
    focus: 'Sub-system decomposition, abstract models (DFD, state machine, risk model), and quantitative basis.',
  },
  {
    code: 'C2',
    name: 'Problem Identification & Formulation',
    ga: 'GA2',
    marks: 25,
    focus: 'End-to-end framing, root-cause hypotheses, requirement conflicts, stakeholders, and evidence-backed priorities.',
  },
  {
    code: 'C3',
    name: 'Design & Evaluation',
    ga: 'GA3',
    marks: 25,
    focus: 'Full-chain design with degraded/offline modes, alternative comparison, metrics, safety, society, environment & budget.',
  },
  {
    code: 'C4',
    name: 'Tools, Techniques & Limitations',
    ga: 'GA4',
    marks: 20,
    focus: 'Justified technology choices, explicit limitations, adaptation of off-the-shelf tools, validation, and AI limits.',
  },
  {
    code: 'C5',
    name: 'Prompt Craft & Verifiability',
    ga: 'GA5 (Cross-cutting)',
    marks: 10,
    focus: 'Clear role/context/goal, structured asks, output format, assumptions/clarifying questions, no scenario padding.',
  },
];

export const PART_B_BANDS_2027 = [
  { band: 'Distinguished', range: '80–100', tone: 'bg-[#CCFBF1] text-[#115E59] border-teal-300' },
  { band: 'Proficient', range: '65–79', tone: 'bg-[#FFEDD5] text-[#9A3412] border-orange-300' },
  { band: 'Competent', range: '50–64', tone: 'bg-[#FAF6F0] text-[#1C1917] border-[#D6CFC4]' },
  { band: 'Not Yet Competent', range: '0–49', tone: 'bg-red-50 text-[#DC2626] border-red-200' },
];
