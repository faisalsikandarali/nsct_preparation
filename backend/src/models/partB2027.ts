export interface PartBCriterion2027 {
  code: 'C1' | 'C2' | 'C3' | 'C4' | 'C5';
  name: string;
  ga: string;
  marks: number;
  focus: string;
}

export const PART_B_CRITERIA_2027: PartBCriterion2027[] = [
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

export const PART_B_DURATION_SECONDS = 30 * 60; // 30 minutes
export const PART_B_SUGGESTED_WORDS = '300–600 words (suggested practice guidance)';

export type ScenarioDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export interface PartBScenario {
  id: string;
  title: string;
  theme: string;
  difficulty: ScenarioDifficulty;
  isOfficial: false;
  sourceLabel: string;
  scenarioDescription: string;
  writingTask: string;
  expectedDeliverable: string;
  constraints: string[];
  assessmentCriteria: ('C1' | 'C2' | 'C3' | 'C4' | 'C5')[];
  referenceSolution?: string;
  isAdminCreated?: boolean;
  createdAt?: string;
}

export const PART_B_SCENARIOS: PartBScenario[] = [
  {
    id: 'pb-emergency-flood-comms',
    title: 'District Flash-Flood Alert & Offline Citizen Dispatch',
    theme: 'Emergency response communication',
    difficulty: 'Intermediate',
    isOfficial: false,
    sourceLabel: 'Original NSCTPreparation Practice Material (Not Official HEC)',
    scenarioDescription:
      'A district disaster management cell needs an early-warning messaging pipeline for rural riverine union councils where cellular data frequently drops during monsoon storms, while SMS gateways experience 15-minute congestion spikes.',
    writingTask:
      'Write a structured technical prompt instructing an AI systems architect to design a resilient, multi-channel alert dispatch and verification workflow.',
    expectedDeliverable:
      'A complete, verifiable prompt specifying role, system decomposition (ingestion, priority queue, degraded SMS/USSD/community-siren fallback), stakeholder conflicts, tool limits, and output format.',
    constraints: [
      'Assume intermittent 2G/SMS connectivity and power outages up to 12 hours.',
      'Prevent duplicate or false-alarm broadcasts via role-based sign-off.',
      'Include measurable latency and delivery-rate evaluation metrics.',
    ],
    assessmentCriteria: ['C1', 'C2', 'C3', 'C4', 'C5'],
  },
  {
    id: 'pb-public-service-queue',
    title: 'Municipal Hospital OPD Triage & Token Portal',
    theme: 'Public service technology',
    difficulty: 'Beginner',
    isOfficial: false,
    sourceLabel: 'Original NSCTPreparation Practice Material (Not Official HEC)',
    scenarioDescription:
      'A public district hospital serves 1,400 outpatients daily. Many visitors are elderly or non-smartphone users, causing overcrowded registration counters and missed specialist slots.',
    writingTask:
      'Draft a clear prompt asking an engineering team/AI assistant to propose an inclusive hybrid queue-management and triage system.',
    expectedDeliverable:
      'A structured prompt covering kiosk/SMS/web intake channels, conflict between walk-in urgency and pre-booked slots, privacy constraints, and testable acceptance criteria.',
    constraints: [
      'Must work for feature-phone SMS and assisted counter kiosks.',
      'Budget-conscious architecture using open-source or low-cost cloud components.',
      'Specify explicit assumptions and clarifying questions.',
    ],
    assessmentCriteria: ['C1', 'C2', 'C3', 'C4', 'C5'],
  },
  {
    id: 'pb-edtech-low-bandwidth',
    title: 'Offline-First Lab Submission & Grading Portal for Campuses',
    theme: 'Education technology',
    difficulty: 'Intermediate',
    isOfficial: false,
    sourceLabel: 'Original NSCTPreparation Practice Material (Not Official HEC)',
    scenarioDescription:
      'A multi-campus university wants an automated programming lab submission system for 2,000 first-year students. Campus Wi-Fi often saturates during 90-minute lab exams.',
    writingTask:
      'Compose a prompt directing an AI solution architect to design an offline-capable lab submission, sandboxed test runner, and plagiarism-triage workflow.',
    expectedDeliverable:
      'A prompt defining abstract state transitions (draft → queued → synced → graded), sandbox security boundaries, tool limitations, and structured output tables.',
    constraints: [
      'Handle simultaneous end-of-lab bursts without losing student code.',
      'Isolate untrusted student code execution from host OS.',
      'Do not rely solely on AI-based plagiarism claims without human review.',
    ],
    assessmentCriteria: ['C1', 'C2', 'C3', 'C4', 'C5'],
  },
  {
    id: 'pb-cybersecurity-phishing',
    title: 'University Student Portal Credential-Stuffing & Phishing Defense',
    theme: 'Cybersecurity awareness',
    difficulty: 'Advanced',
    isOfficial: false,
    sourceLabel: 'Original NSCTPreparation Practice Material (Not Official HEC)',
    scenarioDescription:
      'A university IT directorate noticed repeated credential-stuffing attempts and lookalike login pages targeting student fee-challan portals during admission week.',
    writingTask:
      'Write an engineering prompt instructing an AI security advisor to formulate a layered technical and awareness defense plan.',
    expectedDeliverable:
      'A prompt specifying threat-model decomposition, authentication hardening (MFA/rate limiting), incident response runbook, trade-offs between strict lockouts and student access, and verifiable security metrics.',
    constraints: [
      'Avoid locking out legitimate students sharing campus NAT IPs.',
      'Include explicit limitations of automated anomaly detection.',
      'Require a prioritized implementation roadmap.',
    ],
    assessmentCriteria: ['C1', 'C2', 'C3', 'C4', 'C5'],
  },
  {
    id: 'pb-data-driven-water',
    title: 'Urban Water Supply Leakage & Billing Analytics Pipeline',
    theme: 'Data-driven decision making',
    difficulty: 'Advanced',
    isOfficial: false,
    sourceLabel: 'Original NSCTPreparation Practice Material (Not Official HEC)',
    scenarioDescription:
      'A city water utility loses an estimated 38% of treated water to unmonitored leaks and faulty bulk meters, while manual monthly billing leads to frequent citizen disputes.',
    writingTask:
      'Craft a detailed prompt asking an AI data-engineering lead to design a telemetry ingestion, anomaly-detection, and dispute-audit pipeline.',
    expectedDeliverable:
      'A prompt defining data-flow abstractions, sensor-noise root causes, batch vs streaming trade-offs, validation metrics, and explicit AI/forecasting limitations.',
    constraints: [
      'Missing or delayed readings from 20% of older zone meters.',
      'Auditability required for any automated high-bill flag.',
      'Keep cloud storage and compute costs predictable.',
    ],
    assessmentCriteria: ['C1', 'C2', 'C3', 'C4', 'C5'],
  },
  {
    id: 'pb-software-project-plan',
    title: 'Legacy Payroll Migration with Zero-Downtime Cutover',
    theme: 'Software project planning',
    difficulty: 'Intermediate',
    isOfficial: false,
    sourceLabel: 'Original NSCTPreparation Practice Material (Not Official HEC)',
    scenarioDescription:
      'A mid-sized organization is migrating a 12-year-old desktop payroll system to a web-based platform for 3,500 employees while monthly salary runs cannot be delayed.',
    writingTask:
      'Write a structured prompt instructing an AI software project planner to produce a risk-mitigated parallel-run migration and rollback plan.',
    expectedDeliverable:
      'A prompt specifying work-breakdown structure, data reconciliation checks, stakeholder sign-off gates, fallback/rollback triggers, and output format.',
    constraints: [
      'Parallel run must reconcile tax/deductions to the exact rupee.',
      'Clear rollback window within 2 hours if cutover fails.',
      'Identify hidden legacy data quality risks.',
    ],
    assessmentCriteria: ['C1', 'C2', 'C3', 'C4', 'C5'],
  },
];

export function findPartBScenarioById(id: string): PartBScenario | undefined {
  return PART_B_SCENARIOS.find((s) => s.id === id);
}

export function getScenarioReferenceSolution(scenario: PartBScenario): string {
  if (scenario.referenceSolution && scenario.referenceSolution.trim()) {
    return scenario.referenceSolution.trim();
  }
  const constraintsText = scenario.constraints
    .map((c, idx) => `  ${idx + 1}. ${c}`)
    .join('\n');
  return [
    `Role & Context:`,
    `Act as a Principal Systems & Software Architect specializing in ${scenario.theme}. ${scenario.scenarioDescription}`,
    ``,
    `Primary Objective (C2 — Problem Formulation):`,
    `${scenario.writingTask} Clearly identify root-cause bottlenecks, conflicting stakeholder priorities, and failure modes before proposing solutions.`,
    ``,
    `Architecture & System Decomposition (C1 — Abstraction):`,
    `Decompose the solution into modular sub-systems with clear data-flow boundaries, state transitions, and quantitative capacity/latency assumptions.`,
    ``,
    `Constraints, Degraded Modes & Evaluation (C3 — Design):`,
    `Design the full end-to-end workflow satisfying all mandatory constraints:`,
    constraintsText,
    `Include degraded/offline fallback modes, alternative trade-off comparison (cost vs reliability vs latency), and measurable acceptance KPIs.`,
    ``,
    `Tools, Technology & Limitations (C4):`,
    `Justify every chosen tool/technology, state explicit limitations and edge cases, and specify human-in-the-loop verification where automated/AI checks can fail.`,
    ``,
    `Output Format & Verification (C5):`,
    `Present the response in structured Markdown sections with: (1) Architecture & State-Machine Summary Table, (2) Trade-off Matrix, (3) Risk & Mitigation Checklist, and (4) 3 Clarifying Questions/Assumptions before implementation.`,
  ].join('\n');
}
