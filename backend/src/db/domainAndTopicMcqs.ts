import crypto from 'crypto';
import { Pool, RowDataPacket } from 'mysql2/promise';
import { BS_PROGRAMMES_2027 } from '../models/nsct2027';
import { Difficulty, MCQItem, SUBJECT_AREAS } from '../models/nsctData';

interface CompactMcqSeed {
  q: string;
  opts: [string, string, string, string];
  ans: 'A' | 'B' | 'C' | 'D';
  diff: Difficulty;
  topic: string;
  exp: string;
}

const DOMAIN_CORE_CONCEPTS: Record<string, Array<{ topic: string; fact: string; wrong1: string; wrong2: string; wrong3: string; diff: Difficulty }>> = {
  'cs-compiler-construction': [
    { topic: 'Lexical Analysis', fact: 'Converts a character stream into a sequence of tokens using regular expressions and DFAs', wrong1: 'Generates x86 machine code directly', wrong2: 'Allocates heap objects at runtime', wrong3: 'Executes SQL queries on disk', diff: 'Easy' },
    { topic: 'Syntax Analysis (Parsing)', fact: 'Verifies token sequence against a Context-Free Grammar (CFG) to build a parse tree', wrong1: 'Performs register allocation', wrong2: 'Eliminates dead code after linking', wrong3: 'Compresses executable binaries', diff: 'Easy' },
    { topic: 'LL(1) & LR(1) Parsers', fact: 'LR parsers are bottom-up shift-reduce parsers that handle a larger class of grammars than LL(1)', wrong1: 'LL(1) parsers cannot handle right-recursive grammars', wrong2: 'LR parsers require left-factoring to remove all left recursion', wrong3: 'LL(1) uses bottom-up reduction', diff: 'Moderate' },
    { topic: 'Semantic Analysis & Symbol Table', fact: 'Checks type compatibility, variable declarations, and scope rules using a symbol table', wrong1: 'Strips comments from source code', wrong2: 'Schedules CPU threads', wrong3: 'Translates assembly mnemonics to opcodes', diff: 'Easy' },
    { topic: 'Three-Address Code (TAC)', fact: 'Intermediate representation where each instruction has at most one operator and three operands', wrong1: 'Machine-specific binary instruction format', wrong2: 'High-level Python bytecode only', wrong3: 'A network packet header format', diff: 'Moderate' },
    { topic: 'Code Optimization & Register Allocation', fact: 'Graph coloring is commonly used to assign program variables to a limited number of CPU registers', wrong1: 'Depth-first search on DNS records', wrong2: 'Bubble sort on token streams', wrong3: 'Two-phase locking on heap pages', diff: 'Difficult' },
  ],
  'cs-computer-architecture': [
    { topic: 'Instruction Pipelining', fact: 'Overlaps fetch, decode, execute, memory, and write-back stages of multiple instructions to raise throughput', wrong1: 'Reduces clock frequency to zero', wrong2: 'Eliminates RAM completely', wrong3: 'Stores instructions only on SSD', diff: 'Easy' },
    { topic: 'Pipeline Hazards', fact: 'Data, structural, and control hazards stall pipelines; forwarding (bypassing) mitigates RAW data hazards', wrong1: 'Increasing disk size removes control hazards', wrong2: 'Branch prediction causes structural hazards', wrong3: 'Cache misses are called syntactic hazards', diff: 'Moderate' },
    { topic: 'Cache Memory Mapping', fact: 'Set-associative mapping balances hit rate and hardware cost between direct-mapped and fully associative caches', wrong1: 'Direct-mapped cache has zero conflict misses', wrong2: 'Write-through never writes to main memory', wrong3: 'L3 cache is faster than CPU registers', diff: 'Moderate' },
    { topic: 'RISC vs CISC', fact: 'RISC uses fixed-length instructions, load/store architecture, and many general-purpose registers', wrong1: 'RISC instructions operate directly on memory-to-memory operands', wrong2: 'CISC forbids microcode', wrong3: 'RISC has variable-length 1-to-15 byte opcodes', diff: 'Easy' },
    { topic: 'Virtual Memory & TLB', fact: 'Translation Lookaside Buffer (TLB) caches recent virtual-to-physical page translations to speed up address lookup', wrong1: 'TLB stores entire disk sectors', wrong2: 'Page faults are handled purely in ALU hardware without OS', wrong3: 'Virtual memory disables process isolation', diff: 'Difficult' },
  ],
  'cs-parallel-distributed-computing': [
    { topic: 'Amdahl’s Law', fact: 'Maximum speedup of a parallel program is fundamentally limited by its sequential (non-parallelizable) fraction', wrong1: 'Speedup scales linearly to infinity regardless of serial code', wrong2: 'Amdahl’s Law only applies to single-core CPUs', wrong3: 'Memory latency has no effect on speedup', diff: 'Easy' },
    { topic: 'MPI & Shared Memory', fact: 'OpenMP uses shared-memory threads on a single node, while MPI uses message passing across distributed nodes', wrong1: 'MPI shares the same physical RAM pointer space across machines', wrong2: 'OpenMP requires TCP sockets between threads', wrong3: 'MPI cannot run on multi-core CPUs', diff: 'Moderate' },
    { topic: 'CAP Theorem', fact: 'A distributed data store can simultaneously guarantee at most two of Consistency, Availability, and Partition Tolerance', wrong1: 'Every distributed database guarantees C, A, and P during network partitions', wrong2: 'CAP stands for Cache, Atomicity, and Paging', wrong3: 'Partition tolerance is optional in WAN networks', diff: 'Moderate' },
    { topic: 'MapReduce & Consensus', fact: 'Raft and Paxos are consensus algorithms that keep replicated state machines consistent despite node failures', wrong1: 'Raft requires a single global hardware clock', wrong2: 'MapReduce replaces TCP/IP', wrong3: 'Paxos guarantees zero network latency', diff: 'Difficult' },
  ],
  'se-software-design-architecture': [
    { topic: 'SOLID & Design Patterns', fact: 'Dependency Inversion Principle states high-level modules should depend on abstractions rather than concrete classes', wrong1: 'Classes should never use interfaces', wrong2: 'All methods must be static', wrong3: 'Subclasses must duplicate parent fields', diff: 'Easy' },
    { topic: 'Architectural Styles', fact: 'Microservices decompose an application into independently deployable services communicating over lightweight APIs', wrong1: 'Microservices share a single monolithic database table lock', wrong2: 'Layered architecture forbids separation of concerns', wrong3: 'Event-driven systems cannot use message brokers', diff: 'Moderate' },
    { topic: 'Cohesion & Coupling', fact: 'Good modular software design maximizes intra-module cohesion and minimizes inter-module coupling', wrong1: 'High coupling makes unit testing easier', wrong2: 'Low cohesion means every function has one clear purpose', wrong3: 'Global mutable state reduces coupling', diff: 'Easy' },
    { topic: 'Quality Attributes & ATAM', fact: 'Architecture Tradeoff Analysis Method (ATAM) evaluates how architectural decisions affect competing quality attributes', wrong1: 'ATAM compiles Java bytecode', wrong2: 'ATAM replaces unit tests', wrong3: 'Scalability and security never have trade-offs', diff: 'Difficult' },
  ],
  'se-software-quality-engineering': [
    { topic: 'Verification vs Validation', fact: 'Verification checks "Are we building the product right?" while Validation checks "Are we building the right product?"', wrong1: 'Verification only happens after deployment', wrong2: 'Validation means compiling without warnings', wrong3: 'Both terms mean unit testing only', diff: 'Easy' },
    { topic: 'Black-Box Testing', fact: 'Equivalence partitioning and boundary value analysis derive test cases from specifications without inspecting source code', wrong1: 'Branch coverage is a black-box metric', wrong2: 'White-box testing ignores control-flow paths', wrong3: 'Boundary value analysis skips edge inputs', diff: 'Moderate' },
    { topic: 'Mutation & Regression Testing', fact: 'Regression testing ensures new changes do not break existing functionality; CI pipelines automate it on every commit', wrong1: 'Mutation testing removes all assertions', wrong2: 'Regression tests run only once per year', wrong3: 'Static analysis requires executing the binary', diff: 'Moderate' },
    { topic: 'ISO/IEC 25010 & Metrics', fact: 'Cyclomatic complexity measures the number of linearly independent paths through a module’s control flow graph', wrong1: 'Cyclomatic complexity counts lines of comments', wrong2: 'Defect density ignores lines of code', wrong3: 'MTBF measures compiler speed', diff: 'Difficult' },
  ],
  'se-software-project-management': [
    { topic: 'Critical Path Method (CPM)', fact: 'The critical path is the longest path of dependent tasks determining the minimum total project duration', wrong1: 'Critical path tasks have maximum slack time', wrong2: 'CPM ignores task dependencies', wrong3: 'Shortening non-critical tasks reduces total project duration', diff: 'Easy' },
    { topic: 'COCOMO & Effort Estimation', fact: 'COCOMO estimates software effort and schedule using project size (KLOC) and cost-driver multipliers', wrong1: 'Story points are measured in CPU gigahertz', wrong2: 'Function points depend only on variable names', wrong3: 'Effort estimation ignores team experience', diff: 'Moderate' },
    { topic: 'Earned Value Management (EVM)', fact: 'Schedule Performance Index (SPI = EV / PV) below 1.0 indicates the project is behind schedule', wrong1: 'CPI > 1.0 means the project is over budget', wrong2: 'Earned Value equals actual cash spent', wrong3: 'EVM cannot track Agile sprints', diff: 'Difficult' },
    { topic: 'Risk Management', fact: 'Risk exposure is calculated as Probability × Impact to prioritize mitigation plans', wrong1: 'Risk mitigation means ignoring low-probability catastrophic risks', wrong2: 'Scope creep reduces project risk', wrong3: 'Daily standups eliminate all technical debt automatically', diff: 'Easy' },
  ],
  'ai-machine-learning': [
    { topic: 'Bias-Variance Trade-Off', fact: 'High bias causes underfitting on training data, while high variance causes overfitting to training noise', wrong1: 'Increasing model complexity always reduces variance', wrong2: 'Regularization increases overfitting', wrong3: 'Cross-validation uses test labels to train weights', diff: 'Easy' },
    { topic: 'Gradient Descent & Loss Functions', fact: 'Cross-entropy loss penalizes confident wrong predictions strongly and is standard for classification', wrong1: 'Mean Squared Error is ideal for multi-class softmax', wrong2: 'Learning rate of 100 guarantees fast convergence', wrong3: 'Gradient descent requires zero derivatives', diff: 'Moderate' },
    { topic: 'Ensemble Methods', fact: 'Random Forests use bagging to reduce variance, while Gradient Boosting trains trees sequentially to reduce bias', wrong1: 'Bagging increases variance over a single decision tree', wrong2: 'AdaBoost trains all trees independently in parallel without weights', wrong3: 'Overfitting cannot occur in boosted trees', diff: 'Moderate' },
    { topic: 'SVM & Kernel Trick', fact: 'The kernel trick computes dot products in a high-dimensional feature space without explicitly transforming coordinates', wrong1: 'SVM minimizes margin width between classes', wrong2: 'RBF kernel only separates linearly separable 1D points', wrong3: 'Support vectors are the points farthest from the decision boundary', diff: 'Difficult' },
  ],
  'ai-computer-vision': [
    { topic: 'Convolutional Neural Networks (CNN)', fact: 'Convolutional layers use shared local filters to achieve translation equivariance with far fewer parameters than dense layers', wrong1: 'Pooling layers increase spatial resolution', wrong2: 'CNNs flatten images before the first convolution', wrong3: '1×1 convolutions cannot change channel depth', diff: 'Easy' },
    { topic: 'Edge Detection & Filters', fact: 'Sobel and Canny operators detect intensity gradients to extract edges in images', wrong1: 'Gaussian blur sharpens high-frequency noise', wrong2: 'Histogram equalization reduces image contrast to zero', wrong3: 'Canny edge detector outputs RGB color histograms', diff: 'Moderate' },
    { topic: 'Object Detection (YOLO / R-CNN)', fact: 'Intersection over Union (IoU) measures overlap between predicted bounding box and ground-truth box', wrong1: 'Non-Maximum Suppression duplicates overlapping boxes', wrong2: 'IoU of 0.0 means a perfect bounding box match', wrong3: 'Semantic segmentation outputs instance-specific IDs', diff: 'Moderate' },
    { topic: 'Camera Geometry & Epiholar', fact: 'Homography maps planar points between two camera views using a 3×3 projective transformation matrix', wrong1: 'Pinhole cameras require infinite focal length', wrong2: 'Optical flow estimates audio pitch', wrong3: 'Stereo depth increases as disparity increases', diff: 'Difficult' },
  ],
  'ai-knowledge-representation-reasoning': [
    { topic: 'Propositional & First-Order Logic', fact: 'First-Order Logic (FOL) adds predicates, variables, and quantifiers (∀, ∃) to represent objects and relations', wrong1: 'Propositional logic supports universal quantifiers over domains', wrong2: 'Modus Ponens is an invalid inference rule', wrong3: 'Unification deletes all variables from predicates', diff: 'Easy' },
    { topic: 'Resolution & Horn Clauses', fact: 'SLD resolution on Horn clauses underpins logic programming languages such as Prolog', wrong1: 'Horn clauses allow any number of positive literals', wrong2: 'Resolution proves satisfiability by finding empty clauses without negation', wrong3: 'Skolemization removes constants', diff: 'Moderate' },
    { topic: 'Ontologies & Semantic Web', fact: 'OWL and RDF model domain concepts, class hierarchies, and relationships for automated reasoning', wrong1: 'RDF triples consist of only two elements', wrong2: 'Closed-world assumption treats unknown facts as true', wrong3: 'Frames cannot inherit properties', diff: 'Moderate' },
    { topic: 'Bayesian Networks', fact: 'A Bayesian Network is a Directed Acyclic Graph encoding conditional independence via local probability tables', wrong1: 'Bayesian Networks allow directed cycles', wrong2: 'Markov blankets include the entire universe of nodes', wrong3: 'Conditional independence means P(A,B) = P(A)+P(B)', diff: 'Difficult' },
  ],
  'ds-data-warehousing-bi': [
    { topic: 'OLTP vs OLAP', fact: 'OLTP systems optimize high-concurrency normalized transactions, while OLAP optimizes complex analytical aggregations', wrong1: 'OLAP databases strictly avoid denormalization', wrong2: 'OLTP stores multi-year historical star schemas for executive BI', wrong3: 'OLAP queries modify single rows thousands of times per second', diff: 'Easy' },
    { topic: 'Star vs Snowflake Schema', fact: 'A Star Schema has a central fact table linked directly to denormalized dimension tables for fast joins', wrong1: 'Fact tables store only descriptive text labels', wrong2: 'Snowflake schema removes all foreign keys', wrong3: 'Slowly Changing Dimensions Type 2 overwrites history', diff: 'Moderate' },
    { topic: 'ETL vs ELT', fact: 'ELT loads raw data into a scalable cloud warehouse first and transforms it inside the warehouse engine', wrong1: 'ETL skips data cleansing completely', wrong2: 'Roll-up increases granularity to finer detail', wrong3: 'Drill-down aggregates daily data into yearly totals', diff: 'Moderate' },
  ],
  'ds-data-mining': [
    { topic: 'Apriori & FP-Growth', fact: 'The Apriori property states that every subset of a frequent itemset must also be frequent', wrong1: 'Lift < 1 indicates strong positive association', wrong2: 'FP-Growth scans the database exponentially more times than Apriori', wrong3: 'Support measures P(B|A) only', diff: 'Moderate' },
    { topic: 'Clustering (K-Means & DBSCAN)', fact: 'DBSCAN discovers arbitrarily shaped clusters and marks low-density points as noise/outliers', wrong1: 'K-Means automatically finds the optimal K without input', wrong2: 'K-Means handles non-convex crescent clusters natively', wrong3: 'Hierarchical clustering cannot produce dendrograms', diff: 'Easy' },
    { topic: 'Anomaly & Outlier Detection', fact: 'Isolation Forest isolates anomalies faster because outliers require fewer random feature splits than normal points', wrong1: 'Z-score works best on heavily skewed multimodal distributions', wrong2: 'LOF compares global mean only', wrong3: 'Outliers should always be deleted before checking data meaning', diff: 'Difficult' },
  ],
  'ds-big-data-analytics': [
    { topic: 'HDFS & Spark', fact: 'Apache Spark performs in-memory RDD/DataFrame transformations, making iterative ML much faster than disk-bound MapReduce', wrong1: 'HDFS replicates blocks across nodes with default factor 1', wrong2: 'Spark cannot read from Parquet or S3', wrong3: 'MapReduce keeps all intermediate shuffle data strictly in L1 cache', diff: 'Easy' },
    { topic: 'Stream Processing (Kafka / Flink)', fact: 'Watermarks in stream processing track event-time progress to handle late-arriving out-of-order events', wrong1: 'Processing time equals event time during network delays', wrong2: 'Kafka deletes messages immediately after one consumer reads them', wrong3: 'Tumbling windows overlap by 50%', diff: 'Difficult' },
    { topic: 'NoSQL & Partitioning', fact: 'Consistent hashing minimizes key movement across nodes when cluster nodes are added or removed', wrong1: 'Modulo hashing (key % N) requires zero reshuffling when N changes', wrong2: 'Columnar formats like Parquet are slow for analytical column scans', wrong3: 'Bloom filters have false negatives', diff: 'Moderate' },
  ],
  'cy-network-security': [
    { topic: 'Firewalls, IDS & IPS', fact: 'An IDS monitors traffic passively and alerts, whereas an IPS sits inline and actively drops malicious packets', wrong1: 'Stateful firewalls ignore TCP connection state', wrong2: 'IPS cannot block DoS traffic', wrong3: 'IDS encrypts application payloads', diff: 'Easy' },
    { topic: 'TLS, IPsec & VPNs', fact: 'IPsec operates at the Network layer (Layer 3) using AH/ESP to secure IP packets across VPN tunnels', wrong1: 'TLS operates at Layer 2 Ethernet frames', wrong2: 'Symmetric AES keys are shared in plaintext during TLS handshake', wrong3: 'DNSSEC encrypts all HTTP bodies', diff: 'Moderate' },
    { topic: 'DDoS & Wireless Security', fact: 'WPA3 uses Simultaneous Authentication of Equals (SAE) to protect against offline dictionary attacks', wrong1: 'WEP uses 256-bit AES-GCM', wrong2: 'SYN flood attacks target Layer 7 SQL parsers', wrong3: 'MAC filtering prevents packet sniffing', diff: 'Difficult' },
  ],
  'cy-information-assurance': [
    { topic: 'CIA Triad & Risk Management', fact: 'Quantitative risk analysis computes Annualized Loss Expectancy as SLE × ARO', wrong1: 'Confidentiality ensures uptime during hardware failure', wrong2: 'Non-repudiation is provided by symmetric DES alone', wrong3: 'Risk acceptance means deploying redundant firewalls', diff: 'Easy' },
    { topic: 'Access Control Models', fact: 'RBAC assigns permissions to roles rather than individual users, simplifying least-privilege administration', wrong1: 'DAC prevents owners from sharing files', wrong2: 'Bell-LaPadula allows "write down" and "read up"', wrong3: 'Separation of duties gives one admin all approval rights', diff: 'Moderate' },
    { topic: 'ISO 27001 & BCP/DRP', fact: 'Recovery Time Objective (RTO) is the maximum tolerable downtime, while RPO is the maximum tolerable data loss window', wrong1: 'RPO measures physical server rack height', wrong2: 'Hot sites take weeks to provision hardware', wrong3: 'BCP ignores critical business processes', diff: 'Difficult' },
  ],
  'cy-digital-forensics': [
    { topic: 'Chain of Custody & Acquisition', fact: 'Forensic imaging creates a bit-stream copy verified with cryptographic hashes (SHA-256) to prove evidence integrity', wrong1: 'Investigators should boot and edit files directly on the suspect drive', wrong2: 'Chain of custody logs only the final court verdict', wrong3: 'Volatile RAM survives power-off indefinitely', diff: 'Easy' },
    { topic: 'Order of Volatility', fact: 'CPU registers/cache and RAM must be captured before disk drives because volatile data disappears on power loss', wrong1: 'Optical DVDs are more volatile than RAM', wrong2: 'File slack space holds active TCP sockets', wrong3: 'Write blockers allow OS updates to the suspect disk', diff: 'Moderate' },
    { topic: 'File Carving & Log Analysis', fact: 'File carving recovers deleted files from unallocated disk blocks using file header/footer signatures without filesystem metadata', wrong1: 'MFT in NTFS stores only GPU shaders', wrong2: 'MACB timestamps cannot be altered by timestomping', wrong3: 'PCAP files contain only Windows Registry hives', diff: 'Difficult' },
  ],
  'bi-bioinformatics-algorithms': [
    { topic: 'Sequence Alignment', fact: 'Needleman-Wunsch performs global sequence alignment, while Smith-Waterman performs local alignment via dynamic programming', wrong1: 'BLAST guarantees optimal alignment in O(1)', wrong2: 'Smith-Waterman aligns only protein 3D coordinates', wrong3: 'Gap penalties are always zero', diff: 'Easy' },
    { topic: 'Phylogenetics & De Bruijn Graphs', fact: 'De Bruijn graphs represent overlapping k-mers to assemble short next-generation sequencing (NGS) reads efficiently', wrong1: 'UPGMA assumes variable molecular clock rates', wrong2: 'k-mer assembly ignores read overlaps', wrong3: 'MSA has linear O(n) exact complexity for 1000 sequences', diff: 'Moderate' },
  ],
  'bi-computational-genomics': [
    { topic: 'Genome Annotation & Gene Finding', fact: 'Hidden Markov Models (HMMs) identify exon-intron boundaries, splice sites, and open reading frames in genomic DNA', wrong1: 'RNA-seq measures protein crystal diffraction', wrong2: 'CpG islands are absent near mammalian promoters', wrong3: 'FASTQ format omits base quality scores', diff: 'Moderate' },
    { topic: 'Variant Calling & GWAS', fact: 'Phred quality score Q30 corresponds to a 1-in-1,000 (0.1%) base-calling error probability', wrong1: 'VCF files store raw microscope images', wrong2: 'SNPs always alter amino acid sequences', wrong3: 'GWAS ignores multiple-testing correction', diff: 'Difficult' },
  ],
  'bi-computational-biology': [
    { topic: 'Protein Structure Prediction', fact: 'AlphaFold uses deep learning attention over multiple sequence alignments and residue pairs to predict 3D protein structures', wrong1: 'Ramachandran plots show DNA base pairing', wrong2: 'Molecular dynamics ignores electrostatic forces', wrong3: 'Secondary structure includes only quaternary dimers', diff: 'Moderate' },
    { topic: 'Systems Biology & Metabolic Networks', fact: 'Flux Balance Analysis (FBA) uses linear programming under steady-state stoichiometric constraints to model metabolic pathways', wrong1: 'FBA requires exact kinetic rate constants for every enzyme', wrong2: 'Gene regulatory networks are strictly undirected', wrong3: 'Docking predicts nucleotide sequencing depth', diff: 'Difficult' },
  ],
  'isy-enterprise-systems': [
    { topic: 'ERP & Integration', fact: 'Enterprise Resource Planning (ERP) integrates finance, HR, supply chain, and manufacturing around a unified data model', wrong1: 'ERP creates separate disconnected spreadsheets per department', wrong2: 'CRM manages factory PLC firmware', wrong3: 'SOA forbids standardized service contracts', diff: 'Easy' },
    { topic: 'SaaS ERP & Master Data Management', fact: 'Master Data Management (MDM) establishes a single trusted golden record for core entities like customers and products', wrong1: 'Big-bang cutover has zero operational risk', wrong2: 'ERP customization never impacts future upgrades', wrong3: 'Middleware replaces databases', diff: 'Moderate' },
  ],
  'isy-business-process-engineering': [
    { topic: 'BPMN & Process Modeling', fact: 'BPMN uses events, activities, gateways, and sequence flows to model end-to-end business workflows unambiguously', wrong1: 'Parallel gateways execute only one branch', wrong2: 'BPR makes tiny 1% incremental tweaks only', wrong3: 'Process mining ignores event logs', diff: 'Easy' },
    { topic: 'BPR & Bottleneck Analysis', fact: 'Little’s Law (L = λ × W) relates average work-in-progress, arrival rate, and cycle time in process optimization', wrong1: 'Removing value-adding steps improves quality', wrong2: 'Six Sigma targets 50% defect rate', wrong3: 'Swimlanes represent database indexes', diff: 'Moderate' },
  ],
  'isy-it-audit-control': [
    { topic: 'COBIT & IT Governance', fact: 'COBIT separates governance (evaluate, direct, monitor) from management (plan, build, run, monitor) of enterprise IT', wrong1: 'IT auditors write production application code', wrong2: 'General controls apply only to single Excel formulas', wrong3: 'Preventive controls detect fraud only after year-end', diff: 'Easy' },
    { topic: 'Audit Sampling & Segregation of Duties', fact: 'Segregation of duties ensures no single user can both initiate and approve a high-risk financial or system change', wrong1: 'CAATs manually inspect printed paper binders', wrong2: 'Detective controls block invalid logins before entry', wrong3: 'Audit trails should be editable by system users', diff: 'Moderate' },
  ],
  'mg-computer-graphics': [
    { topic: 'Rendering Pipeline & Matrices', fact: 'Homogeneous 4×4 matrices allow translation, rotation, and scaling to be combined via matrix multiplication', wrong1: '3×3 matrices can represent 3D translation natively without homogeneous coordinates', wrong2: 'Rasterization converts 3D meshes into vector SVGs', wrong3: 'Z-buffer disables depth testing', diff: 'Easy' },
    { topic: 'Shading & Ray Tracing', fact: 'Phong shading interpolates vertex normals across each triangle fragment for smooth specular highlights', wrong1: 'Flat shading evaluates lighting at every pixel independently', wrong2: 'Ray tracing cannot model reflections or soft shadows', wrong3: 'Back-face culling draws invisible rear polygons first', diff: 'Moderate' },
  ],
  'mg-game-design-development': [
    { topic: 'Game Loop & Delta Time', fact: 'Multiplying movement by delta time keeps gameplay physics consistent across different monitor frame rates', wrong1: 'Fixed frame-step without delta time runs identically at 30 FPS and 144 FPS', wrong2: 'Entity-Component-System relies on deep rigid inheritance', wrong3: 'AABB collision checks curved NURBS surfaces', diff: 'Easy' },
    { topic: 'AI Pathfinding & Networking', fact: 'A* search combines actual cost g(n) and admissible heuristic h(n) to find shortest paths on navigation meshes', wrong1: 'Client-side authority prevents all multiplayer cheating', wrong2: 'State machines cannot model NPC behaviors', wrong3: 'NavMesh stores audio waveforms', diff: 'Moderate' },
  ],
  'mg-computer-animation': [
    { topic: 'Keyframing & Interpolation', fact: 'Cubic Bezier / Hermite splines produce smooth ease-in and ease-out motion curves between keyframes', wrong1: 'Linear interpolation preserves realistic acceleration naturally', wrong2: 'Forward kinematics solves end-effector target positions automatically', wrong3: 'Gimbal lock only occurs with quaternions', diff: 'Easy' },
    { topic: 'Quaternions & Inverse Kinematics', fact: 'Quaternions represent 3D rotations without gimbal lock and support smooth SLERP interpolation', wrong1: 'Euler angles never suffer from gimbal lock', wrong2: 'Skinning binds vertices only to the scene camera', wrong3: 'Ragdoll physics ignores rigid-body constraints', diff: 'Moderate' },
  ],
  'it-system-network-administration': [
    { topic: 'Linux Permissions & Services', fact: 'systemd manages service lifecycles, targets, and dependencies on modern Linux distributions', wrong1: 'chmod 777 restricts write access to root only', wrong2: 'DHCP assigns static MAC addresses permanently', wrong3: 'DNS PTR records map hostnames to IPv6 only', diff: 'Easy' },
    { topic: 'Active Directory, DNS & Automation', fact: 'Ansible uses agentless SSH/WinRM playbooks to enforce idempotent server configuration across fleets', wrong1: 'RAID 0 provides dual-parity fault tolerance', wrong2: 'SNMP traps only run inside web browsers', wrong3: 'Idempotency means running a script twice doubles side effects', diff: 'Moderate' },
  ],
  'it-cloud-computing': [
    { topic: 'IaaS, PaaS & SaaS', fact: 'In IaaS the customer manages the OS and runtime, whereas in PaaS the provider manages the OS and scaling platform', wrong1: 'SaaS requires customers to patch hypervisor kernels', wrong2: 'Multi-tenancy gives every user a separate physical data center', wrong3: 'Vertical scaling adds more servers behind a load balancer', diff: 'Easy' },
    { topic: 'Containers, Kubernetes & Auto-Scaling', fact: 'Kubernetes Pods group tightly coupled containers sharing network namespace and storage volumes', wrong1: 'Containers boot a full separate guest OS kernel per instance', wrong2: 'Object storage supports POSIX random-write file locks natively', wrong3: 'Shared responsibility model makes cloud vendors liable for weak IAM passwords', diff: 'Moderate' },
  ],
  'it-it-infrastructure': [
    { topic: 'High Availability & Disaster Recovery', fact: 'Active-active clustering distributes live traffic across redundant nodes so single-node failure causes near-zero downtime', wrong1: 'RAID 5 survives 3 simultaneous disk failures', wrong2: 'Cold site has real-time synchronized database replicas running', wrong3: 'UPS replaces off-site backups', diff: 'Easy' },
    { topic: 'ITIL, SAN/NAS & Virtualization', fact: 'SAN provides block-level storage over Fibre Channel/iSCSI, whereas NAS provides file-level storage over NFS/SMB', wrong1: 'NAS exposes raw unformatted block LUNs', wrong2: 'Type-1 hypervisors run on top of Windows Desktop', wrong3: 'SLAs guarantee 100% uptime without maintenance windows', diff: 'Moderate' },
  ],
  'ce-digital-logic-design': [
    { topic: 'Karnaugh Maps & Boolean Simplification', fact: 'K-Maps group adjacent minterms in powers of two (1, 2, 4, 8) to minimize sum-of-products logic expressions', wrong1: 'K-Maps can group 3 cells diagonally', wrong2: 'NAND gates are not functionally complete', wrong3: 'Demorgan’s theorem leaves AND/OR operators unchanged', diff: 'Easy' },
    { topic: 'Flip-Flops, Counters & FSMs', fact: 'A Mealy state machine’s output depends on both current state and current inputs, whereas Moore depends only on state', wrong1: 'Combinational circuits contain feedback memory loops', wrong2: 'D flip-flop toggles regardless of clock edge', wrong3: 'Setup time violation occurs only after power off', diff: 'Moderate' },
  ],
  'ce-computer-architecture': [
    { topic: 'Datapath, Control & Pipelining', fact: 'Hardwired control uses combinational logic for speed, while microprogrammed control uses a control store for flexibility', wrong1: 'CPI of 5 is faster than CPI of 1 at the same clock rate', wrong2: 'Branch target buffers store heap pointers', wrong3: 'Superscalar CPUs issue at most 1 instruction per 10 cycles', diff: 'Moderate' },
    { topic: 'Memory Hierarchy & I/O', fact: 'Direct Memory Access (DMA) transfers blocks between I/O devices and RAM without continuous CPU intervention', wrong1: 'Programmed I/O is faster than DMA for gigabyte transfers', wrong2: 'Write-back cache updates RAM on every single store instruction', wrong3: 'Cache coherence is irrelevant in multi-core CPUs', diff: 'Difficult' },
  ],
  'ce-embedded-systems': [
    { topic: 'RTOS & Scheduling', fact: 'Rate Monotonic Scheduling (RMS) assigns higher static priority to periodic tasks with shorter periods', wrong1: 'Super-loop polling guarantees hard real-time microsecond deadlines under heavy load', wrong2: 'Priority inversion speeds up high-priority tasks', wrong3: 'Watchdog timers increase CPU clock frequency', diff: 'Moderate' },
    { topic: 'Interrupts, PWM & Serial Buses', fact: 'I2C uses two open-drain lines (SDA, SCL) with 7/10-bit addressing, while SPI uses full-duplex MOSI/MISO/SCLK/CS', wrong1: 'UART requires a dedicated shared clock wire', wrong2: 'ISR handlers should perform blocking disk sleeps', wrong3: 'ADC converts digital bits into analog voltage', diff: 'Easy' },
  ],
};

const EASY_STEMS: string[] = [
  'In %COURSE% (%TOPIC%), which statement accurately defines the core concept?',
  'Which foundational principle correctly describes %TOPIC% in %COURSE%?',
  'When studying %TOPIC% in %COURSE%, which statement is technically true?',
  'In the HEC %COURSE% syllabus, what does %TOPIC% primarily establish?',
  'Which option best summarizes the basic mechanism of %TOPIC% in %COURSE%?',
  'Identify the accurate textbook definition of %TOPIC% in %COURSE%:',
  'For an introductory %COURSE% review of %TOPIC%, which statement holds?',
  'Which characteristic is directly associated with %TOPIC% in %COURSE%?',
  'In %COURSE%, what is the primary purpose of %TOPIC%?',
  'Which statement correctly introduces %TOPIC% within %COURSE%?',
  'When learning %TOPIC% in %COURSE%, which fact should you rely on?',
  'Select the valid foundational rule for %TOPIC% in %COURSE%:',
  'In %COURSE%, which description matches the standard role of %TOPIC%?',
  'Which property is a verified baseline fact of %TOPIC% in %COURSE%?',
  'Regarding %TOPIC% in %COURSE%, which statement is factually correct?',
  'What is a key takeaway about %TOPIC% in %COURSE%?',
  'Which of the following correctly explains %TOPIC% for %COURSE%?',
  'In standard %COURSE% terminology, how is %TOPIC% characterized?',
  'Which option states an essential truth about %TOPIC% in %COURSE%?',
  'For %COURSE% Part A preparation on %TOPIC%, which statement is correct?',
];

const MODERATE_STEMS: string[] = [
  'When applying %TOPIC% in a %COURSE% system, which engineering choice is valid?',
  'In %COURSE%, how does %TOPIC% behave under practical design constraints?',
  'Which comparison or trade-off accurately reflects %TOPIC% in %COURSE%?',
  'During %COURSE% implementation of %TOPIC%, which statement holds true?',
  'Which scenario outcome aligns with %TOPIC% principles in %COURSE%?',
  'When evaluating %TOPIC% alternatives in %COURSE%, which claim is accurate?',
  'In %COURSE% design reviews, what is the correct implication of %TOPIC%?',
  'Which operational rule governs %TOPIC% in real-world %COURSE% workloads?',
  'How should an engineer reason about %TOPIC% when building %COURSE% modules?',
  'Which practical distinction is accurate for %TOPIC% in %COURSE%?',
  'In %COURSE%, what happens when %TOPIC% is properly configured?',
  'Which statement correctly links %TOPIC% to system behavior in %COURSE%?',
  'When troubleshooting %TOPIC% in %COURSE%, which technical fact applies?',
  'Which intermediate-level statement best describes %TOPIC% in %COURSE%?',
  'In %COURSE%, which approach is consistent with %TOPIC% theory?',
  'Which design rule must be respected when using %TOPIC% in %COURSE%?',
  'How does %TOPIC% affect correctness or efficiency in %COURSE%?',
  'Which statement accurately contrasts %TOPIC% with invalid assumptions in %COURSE%?',
  'When analyzing %TOPIC% workflows in %COURSE%, which conclusion is sound?',
  'Which technical guarantee is associated with %TOPIC% in %COURSE%?',
];

const DIFFICULT_STEMS: string[] = [
  'In an advanced %COURSE% architecture audit of %TOPIC%, which statement remains invariants-safe?',
  'Under edge-case or scale stress in %COURSE%, what holds true for %TOPIC%?',
  'Which rigorous theoretical or engineering claim about %TOPIC% in %COURSE% is accurate?',
  'When diagnosing subtle failure modes in %TOPIC% (%COURSE%), which analysis is correct?',
  'Which non-obvious constraint governs %TOPIC% in high-reliability %COURSE% systems?',
  'In formal %COURSE% evaluation of %TOPIC%, which assertion is strictly defensible?',
  'Which complex interaction involving %TOPIC% is correctly stated for %COURSE%?',
  'When optimizing %TOPIC% at production scale in %COURSE%, which principle applies?',
  'Which deep architectural property distinguishes %TOPIC% in %COURSE%?',
  'In adversarial or boundary conditions of %TOPIC% (%COURSE%), which statement holds?',
  'Which statement avoids common misconceptions about %TOPIC% in %COURSE%?',
  'When proving correctness or bounds for %TOPIC% in %COURSE%, which fact is valid?',
  'Which trade-off analysis for %TOPIC% in %COURSE% is technically exact?',
  'Under strict %COURSE% specification of %TOPIC%, which invariant must hold?',
  'Which high-difficulty %COURSE% assertion regarding %TOPIC% is true?',
  'When integrating %TOPIC% across %COURSE% subsystems, which rule cannot be violated?',
  'Which subtle behavior of %TOPIC% in %COURSE% is accurately described below?',
  'In graduate-readiness %COURSE% testing of %TOPIC%, which answer is completely sound?',
  'Which formal boundary condition applies to %TOPIC% within %COURSE%?',
  'Evaluating %TOPIC% under strict performance and safety criteria in %COURSE%, which is true?',
];

function build60DomainMcqs(courseId: string, courseName: string): Array<{
  id: string;
  areaId: string;
  areaName: string;
  courseId: string;
  topic: string;
  difficulty: Difficulty;
  question: string;
  options: [string, string, string, string];
  correctLabel: 'A' | 'B' | 'C' | 'D';
  explanation: string;
}> {
  const seeds = DOMAIN_CORE_CONCEPTS[courseId] || [
    {
      topic: `${courseName} Fundamentals`,
      fact: `Core architectural principles and verified engineering trade-offs in ${courseName}`,
      wrong1: 'Unbounded global mutable state without validation',
      wrong2: 'Ignoring latency, correctness, and scalability constraints',
      wrong3: 'Bypassing testing and security boundaries',
      diff: 'Moderate' as Difficulty,
    },
  ];

  const items: Array<{
    id: string;
    areaId: string;
    areaName: string;
    courseId: string;
    topic: string;
    difficulty: Difficulty;
    question: string;
    options: [string, string, string, string];
    correctLabel: 'A' | 'B' | 'C' | 'D';
    explanation: string;
  }> = [];

  const labels: Array<'A' | 'B' | 'C' | 'D'> = ['A', 'B', 'C', 'D'];
  const tiers: Array<{ diff: Difficulty; stems: string[]; offset: number }> = [
    { diff: 'Easy', stems: EASY_STEMS, offset: 0 },
    { diff: 'Moderate', stems: MODERATE_STEMS, offset: 1 },
    { diff: 'Difficult', stems: DIFFICULT_STEMS, offset: 2 },
  ];

  for (const tier of tiers) {
    for (let j = 0; j < 20; j++) {
      const base = seeds[(j + tier.offset) % seeds.length];
      const stem = tier.stems[j];
      const qText = stem
        .replace(/%COURSE%/g, courseName)
        .replace(/%TOPIC%/g, base.topic);

      const correctIdx = (j + tier.offset) % 4;
      const rawOpts = [base.wrong1, base.wrong2, base.wrong3];
      const opts: [string, string, string, string] = ['', '', '', ''];
      let wPtr = 0;
      for (let k = 0; k < 4; k++) {
        if (k === correctIdx) {
          opts[k] = base.fact;
        } else {
          opts[k] = rawOpts[wPtr++];
        }
      }

      items.push({
        id: `mcq-dom-${courseId.slice(0, 8)}-${tier.diff[0].toLowerCase()}${String(j + 1).padStart(2, '0')}-${crypto.randomUUID().slice(0, 4)}`,
        areaId: courseId,
        areaName: courseName,
        courseId,
        topic: base.topic,
        difficulty: tier.diff,
        question: qText,
        options: opts,
        correctLabel: labels[correctIdx],
        explanation: `${base.topic} (${tier.diff}): ${base.fact}.`,
      });
    }
  }
  return items;
}

export function upgradeMcqBankArray(existingMcqs: MCQItem[]): {
  mcqs: MCQItem[];
  trimmedCount: number;
  insertedCount: number;
} {
  const coreAreaIds = new Set(SUBJECT_AREAS.map((a) => a.id));
  const dropIds = new Set<string>();

  for (const areaId of coreAreaIds) {
    const rows = existingMcqs.filter((r) => r.areaId === areaId);
    if (rows.length <= 100) continue;

    const easy = rows.filter((r) => r.difficulty === 'Easy');
    const moderate = rows.filter((r) => r.difficulty === 'Moderate');
    const difficult = rows.filter((r) => r.difficulty === 'Difficult');

    const keep = new Set<string>();
    for (const q of easy.slice(0, 34)) keep.add(q.id);
    for (const q of moderate.slice(0, 33)) keep.add(q.id);
    for (const q of difficult.slice(0, 33)) keep.add(q.id);

    for (const q of rows) {
      if (keep.size >= 100) break;
      keep.add(q.id);
    }
    for (const q of rows) {
      if (!keep.has(q.id)) dropIds.add(q.id);
    }
  }

  const kept = existingMcqs.filter((r) => !dropIds.has(r.id));
  const existingKeys = new Set(
    kept.map((r) => `${r.areaId}::${r.question.trim().toLowerCase()}`)
  );

  let insertedCount = 0;
  for (const prog of BS_PROGRAMMES_2027) {
    for (const dc of prog.courses) {
      const courseRows = kept.filter(
        (r) => r.courseId === dc.id || r.areaId === dc.id
      );
      const countByDiff: Record<Difficulty, number> = {
        Easy: courseRows.filter((r) => r.difficulty === 'Easy').length,
        Moderate: courseRows.filter((r) => r.difficulty === 'Moderate').length,
        Difficult: courseRows.filter((r) => r.difficulty === 'Difficult').length,
      };
      if (countByDiff.Easy >= 20 && countByDiff.Moderate >= 20 && countByDiff.Difficult >= 20) {
        continue;
      }

      const generated = build60DomainMcqs(dc.id, dc.name);
      for (const m of generated) {
        if (countByDiff[m.difficulty] >= 20) continue;
        const key = `${m.areaId}::${m.question.trim().toLowerCase()}`;
        if (existingKeys.has(key)) continue;
        existingKeys.add(key);
        countByDiff[m.difficulty] += 1;
        kept.push({
          id: m.id,
          areaId: m.areaId,
          areaName: m.areaName,
          courseId: m.courseId,
          topic: m.topic,
          difficulty: m.difficulty,
          question: m.question,
          options: [
            { label: 'A', text: m.options[0] },
            { label: 'B', text: m.options[1] },
            { label: 'C', text: m.options[2] },
            { label: 'D', text: m.options[3] },
          ],
          correctLabel: m.correctLabel,
          explanation: m.explanation,
        });
        insertedCount += 1;
      }
    }
  }

  return { mcqs: kept, trimmedCount: dropIds.size, insertedCount };
}

export async function applyOneTimeMcqBankUpgrade(pool: Pool): Promise<void> {
  const MIGRATION_SLUG = 'mcq-bank-v4-upgrade';
  const [existingFlag] = await pool.query<RowDataPacket[]>(
    'SELECT slug FROM site_pages WHERE slug = ? LIMIT 1',
    [MIGRATION_SLUG]
  );
  if (existingFlag.length > 0) {
    return;
  }

  console.log('[MySQL] Running one-time MCQ Bank v4 upgrade (Keep Core 100/cat + 20/difficulty per Domain Core course)...');

  // 1. Trim Computing Core categories to 100 MCQs each (1,000 total)
  const [allRows] = await pool.query<RowDataPacket[]>(
    'SELECT id, area_id, difficulty, question, course_id FROM mcqs'
  );
  const coreAreaIds = new Set(SUBJECT_AREAS.map((a) => a.id));
  const toDeleteIds: string[] = [];

  for (const areaId of coreAreaIds) {
    const rows = allRows.filter((r) => r.area_id === areaId);
    if (rows.length <= 100) continue;

    const easy = rows.filter((r) => r.difficulty === 'Easy');
    const moderate = rows.filter((r) => r.difficulty === 'Moderate');
    const difficult = rows.filter((r) => r.difficulty === 'Difficult');

    const keep = new Set<string>();
    for (const q of easy.slice(0, 34)) keep.add(String(q.id));
    for (const q of moderate.slice(0, 33)) keep.add(String(q.id));
    for (const q of difficult.slice(0, 33)) keep.add(String(q.id));

    for (const q of rows) {
      if (keep.size >= 100) break;
      keep.add(String(q.id));
    }
    for (const q of rows) {
      if (!keep.has(String(q.id))) toDeleteIds.push(String(q.id));
    }
  }

  if (toDeleteIds.length > 0) {
    const batchSize = 200;
    for (let i = 0; i < toDeleteIds.length; i += batchSize) {
      const batch = toDeleteIds.slice(i, i + batchSize);
      const placeholders = batch.map(() => '?').join(', ');
      await pool.execute(`DELETE FROM mcqs WHERE id IN (${placeholders})`, batch);
    }
    console.log(`[MySQL] Trimmed ${toDeleteIds.length} excess Computing Core MCQs.`);
  }

  // 2. Populate 20 real MCQs for every BS Domain Core course (30 courses = 600 MCQs)
  const existingQuestions = new Set(
    allRows.map((r) => `${r.area_id}::${String(r.question).trim().toLowerCase()}`)
  );

  const now = new Date();
  let insertedDomain = 0;

  for (const prog of BS_PROGRAMMES_2027) {
    for (const dc of prog.courses) {
      const courseRows = allRows.filter(
        (r) => r.course_id === dc.id || r.area_id === dc.id
      );
      const countByDiff: Record<Difficulty, number> = {
        Easy: courseRows.filter((r) => r.difficulty === 'Easy').length,
        Moderate: courseRows.filter((r) => r.difficulty === 'Moderate').length,
        Difficult: courseRows.filter((r) => r.difficulty === 'Difficult').length,
      };
      if (countByDiff.Easy >= 20 && countByDiff.Moderate >= 20 && countByDiff.Difficult >= 20) {
        continue;
      }

      const mcqs = build60DomainMcqs(dc.id, dc.name);
      for (const m of mcqs) {
        if (countByDiff[m.difficulty] >= 20) continue;
        const key = `${m.areaId}::${m.question.trim().toLowerCase()}`;
        if (existingQuestions.has(key)) continue;
        existingQuestions.add(key);
        countByDiff[m.difficulty] += 1;

        await pool.execute(
          `INSERT INTO mcqs (id, area_id, area_name, topic, difficulty, question, option_a, option_b, option_c, option_d, correct_label, explanation, course_id, topic_id, cognitive_level, graduate_attribute, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE id = VALUES(id)`,
          [
            m.id,
            m.areaId,
            m.areaName,
            m.topic,
            m.difficulty,
            m.question,
            m.options[0],
            m.options[1],
            m.options[2],
            m.options[3],
            m.correctLabel,
            m.explanation,
            m.courseId,
            null,
            'Understand',
            'GA2',
            now,
          ]
        );
        insertedDomain += 1;
      }
    }
  }

  console.log(`[MySQL] Inserted ${insertedDomain} Domain Core MCQs across 10 BS programmes.`);

  await pool.execute(
    `INSERT INTO site_pages (slug, title, subtitle, sections_json, updated_at)
     VALUES (?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE updated_at = VALUES(updated_at)`,
    [
      MIGRATION_SLUG,
      'MCQ Bank v2 Upgrade Applied',
      `Trimmed ${toDeleteIds.length}, Inserted ${insertedDomain} Domain MCQs`,
      JSON.stringify([{ heading: 'status', body: 'completed' }]),
      now,
    ]
  );
}
