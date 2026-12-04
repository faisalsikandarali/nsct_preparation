import {
  getScenarioReferenceSolution,
  PART_B_CRITERIA_2027,
  PartBScenario,
} from '../models/partB2027';

export interface CriterionFeedback {
  code: 'C1' | 'C2' | 'C3' | 'C4' | 'C5';
  name: string;
  maxMarks: number;
  estimatedMarks: number;
  feedback: string;
}

export interface PartBAIFeedback {
  disclaimer: string;
  provider: string;
  totalEstimatedScore: number;
  criteria: CriterionFeedback[];
  strengths: string[];
  weaknesses: string[];
  missingElements: string[];
  clarityAndStructure: string;
  actionableImprovements: string[];
  sampleImprovedResponse?: string;
}

export type PartBAssessmentOutcome =
  | {
      aiConfigured: true;
      feedback: PartBAIFeedback;
    }
  | {
      aiConfigured: false;
      reason: string;
    };

export function getAiProviderStatus(): {
  configured: boolean;
  provider: 'openai' | 'gemini' | 'smart-rubric';
} {
  if (process.env.OPENAI_API_KEY?.trim()) {
    return { configured: true, provider: 'openai' };
  }
  if (process.env.GEMINI_API_KEY?.trim()) {
    return { configured: true, provider: 'gemini' };
  }
  return { configured: true, provider: 'smart-rubric' };
}

function buildAssessmentPrompt(scenario: PartBScenario, studentResponse: string): string {
  const rubricText = PART_B_CRITERIA_2027.map(
    (c) => `- ${c.code} (${c.name}, max ${c.marks} marks, ${c.ga}): ${c.focus}`
  ).join('\n');

  return `You are an educational writing coach providing a PRACTICE ESTIMATE (not an official HEC grade) for an NSCT 2027 Part B prompt-writing exercise.

Scenario Title: ${scenario.title}
Theme: ${scenario.theme}
Scenario Description: ${scenario.scenarioDescription}
Writing Task: ${scenario.writingTask}
Expected Deliverable: ${scenario.expectedDeliverable}
Constraints: ${scenario.constraints.join(' | ')}

Official C1-C5 Rubric (100 marks total):
${rubricText}

Student Response:
"""
${studentResponse}
"""

Return ONLY valid JSON matching this exact shape:
{
  "criteria": [
    { "code": "C1", "estimatedMarks": number (0-20), "feedback": string },
    { "code": "C2", "estimatedMarks": number (0-25), "feedback": string },
    { "code": "C3", "estimatedMarks": number (0-25), "feedback": string },
    { "code": "C4", "estimatedMarks": number (0-20), "feedback": string },
    { "code": "C5", "estimatedMarks": number (0-10), "feedback": string }
  ],
  "strengths": [string],
  "weaknesses": [string],
  "missingElements": [string],
  "clarityAndStructure": string,
  "actionableImprovements": [string],
  "sampleImprovedResponse": string
}`;
}

function normalizeFeedbackPayload(
  rawJson: Record<string, unknown>,
  providerName: string
): PartBAIFeedback {
  const rawCriteria = Array.isArray(rawJson.criteria) ? rawJson.criteria : [];
  const criteria: CriterionFeedback[] = PART_B_CRITERIA_2027.map((spec) => {
    const found = rawCriteria.find(
      (item) =>
        item &&
        typeof item === 'object' &&
        (item as Record<string, unknown>).code === spec.code
    ) as Record<string, unknown> | undefined;

    const rawMarks = Number(found?.estimatedMarks ?? 0);
    const clamped = Number.isFinite(rawMarks)
      ? Math.max(0, Math.min(spec.marks, Math.round(rawMarks)))
      : 0;
    return {
      code: spec.code,
      name: spec.name,
      maxMarks: spec.marks,
      estimatedMarks: clamped,
      feedback:
        typeof found?.feedback === 'string' && found.feedback.trim()
          ? found.feedback.trim()
          : 'No specific comment returned.',
    };
  });

  const totalEstimatedScore = criteria.reduce((s, c) => s + c.estimatedMarks, 0);
  const toList = (val: unknown): string[] =>
    Array.isArray(val)
      ? val.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).slice(0, 6)
      : [];

  return {
    disclaimer:
      'AI Practice Estimate Only — This feedback is generated for practice and does not represent an official HEC NSCT assessment.',
    provider: providerName,
    totalEstimatedScore,
    criteria,
    strengths: toList(rawJson.strengths),
    weaknesses: toList(rawJson.weaknesses),
    missingElements: toList(rawJson.missingElements),
    clarityAndStructure:
      typeof rawJson.clarityAndStructure === 'string'
        ? rawJson.clarityAndStructure.trim()
        : '',
    actionableImprovements: toList(rawJson.actionableImprovements),
    ...(typeof rawJson.sampleImprovedResponse === 'string' &&
    rawJson.sampleImprovedResponse.trim()
      ? { sampleImprovedResponse: rawJson.sampleImprovedResponse.trim() }
      : {}),
  };
}

const STOP_WORDS = new Set([
  'about', 'after', 'again', 'against', 'between', 'could', 'during', 'every',
  'first', 'found', 'their', 'there', 'these', 'thing', 'think', 'those',
  'through', 'under', 'using', 'where', 'which', 'while', 'would', 'write',
  'prompt', 'system', 'design', 'should', 'must', 'with', 'from', 'that',
  'this', 'into', 'your', 'will', 'have', 'been', 'being', 'such', 'only',
]);

function extractDomainKeywords(text: string): string[] {
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 5 && !STOP_WORDS.has(w));
  return Array.from(new Set(tokens)).slice(0, 18);
}

function countPatternMatches(text: string, patterns: RegExp[]): number {
  let count = 0;
  for (const rx of patterns) {
    if (rx.test(text)) count += 1;
  }
  return count;
}

function detectInvalidSubmission(
  scenario: PartBScenario,
  text: string
): { invalid: true; reason: string } | { invalid: false } {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const studentNorm = norm(text);
  const scenarioNorm = norm(
    `${scenario.title} ${scenario.scenarioDescription} ${scenario.writingTask} ${scenario.expectedDeliverable} ${scenario.constraints.join(' ')}`
  );

  // 1. Repeated character spam or gibberish (e.g. "aaaaaa", "asdfghjkl", "123456")
  if (/(.)\1{5,}/.test(text)) {
    return {
      invalid: true,
      reason:
        'Random / Repeated Characters Detected: Your submission contains repeated character spam instead of a valid prompt. Score set to 0.',
    };
  }

  const alphaWords = text
    .split(/\s+/)
    .map((w) => w.replace(/[^a-zA-Z]/g, ''))
    .filter((w) => w.length >= 2);
  const uniqueAlpha = new Set(alphaWords.map((w) => w.toLowerCase()));

  if (alphaWords.length < 10 || uniqueAlpha.size < 7) {
    return {
      invalid: true,
      reason:
        'Random or Too-Short Submission: Please write a real engineering prompt (at least 10+ meaningful words). Score set to 0.',
    };
  }

  const noVowelWords = alphaWords.filter((w) => w.length >= 4 && !/[aeiouy]/i.test(w));
  if (noVowelWords.length / alphaWords.length > 0.35) {
    return {
      invalid: true,
      reason:
        'Random / Gibberish Text Detected: Many words appear to be random keystrokes rather than valid English prompt instructions. Score set to 0.',
    };
  }

  // 2. Question copy-paste detection
  if (studentNorm.length >= 40 && scenarioNorm.includes(studentNorm)) {
    return {
      invalid: true,
      reason:
        'Question Copy-Paste Detected: You pasted the scenario question itself instead of writing an original AI prompt. Score set to 0.',
    };
  }

  const studentTokens = studentNorm.split(' ').filter(Boolean);
  if (studentTokens.length >= 12) {
    let matchedShingles = 0;
    const totalShingles = Math.max(1, studentTokens.length - 3);
    for (let i = 0; i <= studentTokens.length - 4; i++) {
      const shingle = studentTokens.slice(i, i + 4).join(' ');
      if (scenarioNorm.includes(shingle)) matchedShingles += 1;
    }
    if (matchedShingles / totalShingles >= 0.65) {
      return {
        invalid: true,
        reason:
          'Question Copy-Paste Detected: Most of your response is copied directly from the scenario brief without original prompt instructions. Score set to 0.',
      };
    }
  }

  return { invalid: false };
}

export function evaluatePromptDeterministic(
  scenario: PartBScenario,
  studentResponse: string
): PartBAIFeedback {
  const text = studentResponse.trim();
  const invalidCheck = detectInvalidSubmission(scenario, text);
  if (invalidCheck.invalid) {
    return {
      disclaimer:
        'Instant Smart Rubric Evaluation (Zero-API Engine) — Anti-cheat & quality check triggered.',
      provider: 'NSCT Smart Rubric Engine',
      totalEstimatedScore: 0,
      criteria: PART_B_CRITERIA_2027.map((spec) => ({
        code: spec.code,
        name: spec.name,
        maxMarks: spec.marks,
        estimatedMarks: 0,
        feedback: invalidCheck.reason,
      })),
      strengths: [],
      weaknesses: [invalidCheck.reason],
      missingElements: [
        'Write an original prompt with Role, System Decomposition, Constraints, Tools/Limits, and Output Format.',
      ],
      clarityAndStructure: invalidCheck.reason,
      actionableImprovements: [
        'Do not copy-paste the question or type random text. Study the 100% Ideal Reference Solution below and write your own structured prompt.',
      ],
      sampleImprovedResponse: getScenarioReferenceSolution(scenario),
    };
  }

  const lower = text.toLowerCase();
  const words = text ? text.split(/\s+/).length : 0;
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const bulletOrNumberLines = lines.filter((l) => /^([-*•]|\d+[.)])\s+/.test(l)).length;
  const hasHeadings = lines.some((l) => /^(#{1,3}\s+|[A-Z][A-Za-z\s&/]{2,35}:)/.test(l));

  const strengths: string[] = [];
  const weaknesses: string[] = [];
  const missingElements: string[] = [];
  const actionableImprovements: string[] = [];

  // Basic grammar & readability suggestion
  const sentencePunctuationCount = (text.match(/[.!?]/g) || []).length;
  if (words >= 40 && sentencePunctuationCount < 2) {
    actionableImprovements.push(
      'Grammar & Readability: Use proper sentences, periods (.), and clear punctuation so the AI can parse your instructions accurately.'
    );
  }

  // Scenario keyword alignment
  const scenarioKeywords = extractDomainKeywords(
    `${scenario.title} ${scenario.scenarioDescription} ${scenario.constraints.join(' ')}`
  );
  const matchedKeywords = scenarioKeywords.filter((kw) => lower.includes(kw));
  const keywordCoverage =
    scenarioKeywords.length > 0 ? matchedKeywords.length / scenarioKeywords.length : 0.5;

  // C1: Knowledge Application & Abstraction (0 - 20)
  const c1Hits = countPatternMatches(lower, [
    /\b(decompose|decomposition|sub-?system|component|module|layer|architecture)\b/i,
    /\b(state\s*machine|workflow|pipeline|data\s*flow|dfd|diagram|schema|abstract)\b/i,
    /\b(latency|throughput|capacity|bandwidth|concurrent|burst|qps|rps|metric|estimate)\b/i,
    /\b(risk\s*model|queue|buffer|retry|cache|sync|async)\b/i,
  ]);
  let c1Marks = Math.round(
    Math.min(20, c1Hits * 3.5 + keywordCoverage * 7 + (words >= 120 ? 2 : 0))
  );
  if (words < 30) c1Marks = Math.min(c1Marks, 4);
  const c1Feedback =
    c1Marks >= 15
      ? 'Strong technical abstraction with clear sub-system decomposition and quantitative framing.'
      : c1Marks >= 10
      ? 'Covers basic system ideas, but add explicit sub-system decomposition, state transitions, and capacity/latency targets.'
      : 'Mistake: Missing system decomposition and quantitative abstraction (e.g., data-flow stages, state machine, or load/latency numbers).';
  if (c1Hits >= 2) {
    strengths.push('Uses concrete architectural decomposition and technical abstractions (C1).');
  } else {
    weaknesses.push('Weak system abstraction — break the problem into clear sub-systems, data flows, or state transitions.');
    actionableImprovements.push('Add a "System Decomposition" ask specifying components, data flow, and quantitative targets (latency/load).');
  }

  // C2: Problem Identification & Formulation (0 - 25)
  const c2Hits = countPatternMatches(lower, [
    /\b(root\s*cause|bottleneck|failure\s*mode|pain\s*point|challenge|gap)\b/i,
    /\b(conflict|trade-?off|competing|balance|priority|prioritiz)\b/i,
    /\b(stakeholder|citizen|student|patient|admin|operator|user|elderly|rural)\b/i,
    /\b(analyze|formulate|identify|diagnose|evaluate|compare)\b/i,
  ]);
  let c2Marks = Math.round(
    Math.min(25, c2Hits * 4 + keywordCoverage * 10 + (words >= 100 ? 2 : 0))
  );
  if (words < 30) c2Marks = Math.min(c2Marks, 5);
  const c2Feedback =
    c2Marks >= 18
      ? 'Clearly formulates the core problem, stakeholder needs, and conflicting priorities.'
      : c2Marks >= 11
      ? 'Captures the main scenario goal, but explicitly ask for root-cause hypotheses and stakeholder trade-offs.'
      : 'Mistake: Problem framing is too vague — missing root-cause analysis, stakeholder conflicts, and scenario-specific context.';
  if (keywordCoverage >= 0.4 && c2Hits >= 2) {
    strengths.push('Strong problem formulation aligned with scenario stakeholders and domain context (C2).');
  } else {
    weaknesses.push('Incomplete problem framing — clarify root causes, stakeholder conflicts, and priority trade-offs.');
    if (keywordCoverage < 0.3) {
      const missedSample = scenarioKeywords.filter((k) => !lower.includes(k)).slice(0, 4);
      if (missedSample.length > 0) {
        missingElements.push(`Missed key scenario domain terms: ${missedSample.join(', ')}.`);
      }
    }
  }

  // C3: Design & Evaluation (0 - 25)
  const c3Hits = countPatternMatches(lower, [
    /\b(fallback|degraded|offline|outage|backup|resilien|failover|rollback)\b/i,
    /\b(alternative|option|compare|matrix|vs\.?|pros\s*and\s*cons)\b/i,
    /\b(security|privacy|audit|safety|encrypt|auth|rate\s*limit|access\s*control)\b/i,
    /\b(budget|cost|low-?cost|open-?source|kpi|sla|acceptance\s*criteria|measure)\b/i,
    /\b(constraint|must|avoid|do\s*not|never|limit|within)\b/i,
  ]);
  let c3Marks = Math.round(
    Math.min(25, c3Hits * 3.8 + keywordCoverage * 7 + (words >= 150 ? 2 : 0))
  );
  if (words < 30) c3Marks = Math.min(c3Marks, 5);
  const c3Feedback =
    c3Marks >= 18
      ? 'Well-rounded design prompt covering constraints, fallback/degraded modes, alternatives, and evaluation metrics.'
      : c3Marks >= 11
      ? 'Includes partial design guidance; strengthen with explicit degraded/offline fallback modes, security/cost limits, and measurable KPIs.'
      : 'Mistake: Missing design constraints, fallback/offline modes, alternative comparisons, and measurable evaluation metrics.';
  if (c3Hits >= 3) {
    strengths.push('Addresses constraints, edge-case fallbacks, and evaluation criteria well (C3).');
  } else {
    missingElements.push('Missing explicit fallback/degraded-mode handling, cost/safety boundaries, or measurable KPIs.');
    actionableImprovements.push('Include a "Constraints & Fallback Modes" section covering edge cases, budget/security, and acceptance metrics.');
  }

  // C4: Tools, Techniques & Limitations (0 - 20)
  const c4Hits = countPatternMatches(lower, [
    /\b(api|database|sql|nosql|redis|queue|kafka|sms|ussd|webhook|cloud|docker|sandbox)\b/i,
    /\b(open-?source|framework|library|tool|technolog|mfa|oauth|tls|monitoring|logging)\b/i,
    /\b(limitation|limit|false\s*positive|bias|hallucinat|unreliable|cannot|inaccurate)\b/i,
    /\b(human\s*review|manual\s*review|verify|validation|test|audit|sign-?off)\b/i,
  ]);
  let c4Marks = Math.round(Math.min(20, c4Hits * 4 + (words >= 120 ? 3 : 0)));
  if (words < 30) c4Marks = Math.min(c4Marks, 3);
  const c4Feedback =
    c4Marks >= 14
      ? 'Specifies concrete tools/techniques along with realistic limitations and human verification safeguards.'
      : c4Marks >= 8
      ? 'Mentions some technical tools, but explicitly ask for tool limitations, failure edge cases, and human validation.'
      : 'Mistake: Did not specify concrete tools/technologies or explicit limitations (where automation/AI can fail).';
  if (c4Hits >= 2) {
    strengths.push('Requests concrete tooling choices alongside limitations/validation (C4).');
  } else {
    missingElements.push('No explicit instruction on technology trade-offs, tool limitations, or human-in-the-loop verification.');
    actionableImprovements.push('Ask the AI to justify its tool choices and list 3–5 concrete technical or AI limitations.');
  }

  // C5: Prompt Craft & Verifiability (0 - 10)
  const hasRole = /\b(act\s+as|you\s+are|as\s+a\s+(senior|principal|lead|expert)|role\s*:)\b/i.test(lower);
  const hasOutputFormat = /\b(format|json|table|markdown|bullet|numbered|section|step-by-step|rubric|checklist|diagram)\b/i.test(lower);
  const hasClarifying = /\b(assumption|clarify|clarifying\s+question|if\s+anything\s+is\s+unclear|before\s+answering)\b/i.test(lower);
  const lengthScore = words >= 180 && words <= 750 ? 3 : words >= 90 ? 2 : words >= 40 ? 1 : 0;
  const structureScore = (bulletOrNumberLines >= 3 ? 1 : 0) + (hasHeadings ? 1 : 0);

  let c5Marks =
    (hasRole ? 2 : 0) +
    (hasOutputFormat ? 2 : 0) +
    (hasClarifying ? 1 : 0) +
    lengthScore +
    structureScore;
  c5Marks = Math.min(10, Math.max(0, c5Marks));

  if (!hasRole) {
    weaknesses.push('Mistake (C5): Missing an explicit AI Role/Persona (e.g., "Act as a Principal Systems Architect...").');
    actionableImprovements.push('Start your prompt with a clear Role & Domain Persona.');
  } else {
    strengths.push('Clearly defines an expert Role/Persona for the AI (C5).');
  }
  if (!hasOutputFormat) {
    missingElements.push('Mistake (C5): No explicit Output Format requested (e.g., Markdown sections, comparison table, JSON, checklist).');
    actionableImprovements.push('Specify exact output formatting (tables, numbered sections, checklists) so the response is verifiable.');
  }
  if (!hasClarifying) {
    actionableImprovements.push('Ask the AI to list key assumptions and clarifying questions before finalizing its design.');
  }
  if (words < 80) {
    weaknesses.push(`Too brief (${words} words): NSCT Part B prompts usually need 200–500+ words to cover C1–C5 thoroughly.`);
  }

  const c5Feedback =
    c5Marks >= 8
      ? 'Excellent prompt craft: clear role, structured sections, explicit output format, and verification asks.'
      : c5Marks >= 5
      ? 'Readable prompt, but improve by adding an explicit Role, structured headings/bullets, and a strict Output Format.'
      : 'Mistake: Unstructured prompt — missing explicit Role, Output Format, and clarifying assumptions.';

  const criteria: CriterionFeedback[] = [
    {
      code: 'C1',
      name: 'Knowledge Application & Abstraction',
      maxMarks: 20,
      estimatedMarks: c1Marks,
      feedback: c1Feedback,
    },
    {
      code: 'C2',
      name: 'Problem Identification & Formulation',
      maxMarks: 25,
      estimatedMarks: c2Marks,
      feedback: c2Feedback,
    },
    {
      code: 'C3',
      name: 'Design & Evaluation',
      maxMarks: 25,
      estimatedMarks: c3Marks,
      feedback: c3Feedback,
    },
    {
      code: 'C4',
      name: 'Tools, Techniques & Limitations',
      maxMarks: 20,
      estimatedMarks: c4Marks,
      feedback: c4Feedback,
    },
    {
      code: 'C5',
      name: 'Prompt Craft & Verifiability',
      maxMarks: 10,
      estimatedMarks: c5Marks,
      feedback: c5Feedback,
    },
  ];

  const totalEstimatedScore = criteria.reduce((sum, c) => sum + c.estimatedMarks, 0);

  if (strengths.length === 0) {
    strengths.push('Submitted a prompt attempt within the studio workflow.');
  }
  if (weaknesses.length === 0 && totalEstimatedScore < 90) {
    weaknesses.push('Compare your draft with the 100% Reference Solution below to sharpen edge cases and verification.');
  }
  if (actionableImprovements.length === 0) {
    actionableImprovements.push('Compare your prompt structure against the 100% Reference Solution to verify every constraint.');
  }

  const clarityAndStructure =
    bulletOrNumberLines >= 3 || hasHeadings
      ? `Good formatting (${words} words, ${lines.length} lines with structured sections/bullets). Ensure every C1–C5 requirement maps to an explicit section.`
      : `Your prompt is written as plain paragraph text (${words} words). Break it into labeled sections (Role, Context, Constraints, Deliverables, Output Format) for higher clarity.`;

  return {
    disclaimer:
      'Instant Smart Rubric Evaluation (Zero-API Engine) — Scored against the official C1–C5 NSCT Part B framework with your 100% Reference Solution below.',
    provider: 'NSCT Smart Rubric Engine',
    totalEstimatedScore,
    criteria,
    strengths,
    weaknesses,
    missingElements,
    clarityAndStructure,
    actionableImprovements,
    sampleImprovedResponse: getScenarioReferenceSolution(scenario),
  };
}

export async function evaluatePartBResponse(
  scenario: PartBScenario,
  studentResponse: string
): Promise<PartBAssessmentOutcome> {
  const status = getAiProviderStatus();
  if (status.provider === 'smart-rubric') {
    return {
      aiConfigured: true,
      feedback: evaluatePromptDeterministic(scenario, studentResponse),
    };
  }

  const prompt = buildAssessmentPrompt(scenario, studentResponse);

  if (status.provider === 'openai') {
    const apiKey = process.env.OPENAI_API_KEY!.trim();
    const model = process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini';
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    if (!res.ok) {
      throw new Error(`AI provider returned HTTP ${res.status}`);
    }
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content;
    if (!text) throw new Error('Empty AI response.');
    const parsed = JSON.parse(text) as Record<string, unknown>;
    return {
      aiConfigured: true,
      feedback: normalizeFeedbackPayload(parsed, `OpenAI (${model})`),
    };
  }

  // Gemini API
  const geminiKey = process.env.GEMINI_API_KEY!.trim();
  const geminiModel = process.env.GEMINI_MODEL?.trim() || 'gemini-2.0-flash';
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModel)}:generateContent?key=${encodeURIComponent(geminiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
        },
      }),
    }
  );
  if (!res.ok) {
    throw new Error(`AI provider returned HTTP ${res.status}`);
  }
  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Empty AI response.');
  const parsed = JSON.parse(text) as Record<string, unknown>;
  return {
    aiConfigured: true,
    feedback: normalizeFeedbackPayload(parsed, `Gemini (${geminiModel})`),
  };
}
