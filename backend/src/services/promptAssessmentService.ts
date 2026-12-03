import { PART_B_CRITERIA_2027, PartBScenario } from '../models/partB2027';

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
  provider: 'openai' | 'gemini' | null;
} {
  if (process.env.OPENAI_API_KEY?.trim()) {
    return { configured: true, provider: 'openai' };
  }
  if (process.env.GEMINI_API_KEY?.trim()) {
    return { configured: true, provider: 'gemini' };
  }
  return { configured: false, provider: null };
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

export async function evaluatePartBResponse(
  scenario: PartBScenario,
  studentResponse: string
): Promise<PartBAssessmentOutcome> {
  const status = getAiProviderStatus();
  if (!status.configured || !status.provider) {
    return {
      aiConfigured: false,
      reason:
        'AI feedback is not active because no server-side AI provider key (OPENAI_API_KEY or GEMINI_API_KEY) is configured. Your response has been saved safely.',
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
