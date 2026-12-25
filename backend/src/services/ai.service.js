import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

export async function runOCR({ fileBuffer, mimeType, fileName }) {
  try {
    const form = new FormData();
    const blob = new Blob([fileBuffer], { type: mimeType });
    form.append('file', blob, fileName);

    const response = await fetch(`${env.aiServiceUrl}/ocr/extract`, {
      method: 'POST',
      headers: {
        'X-API-Key': env.aiServiceApiKey,
      },
      body: form,
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`AI service OCR error (${response.status}): ${text}`);
    }

    const data = await response.json();
    return {
      provider: data.provider || 'fastapi-ocr',
      extractedText: data.extracted_text || '',
      confidence: typeof data.confidence === 'number' ? data.confidence : null,
      status: data.status || 'COMPLETED',
      errorMessage: data.error_message || null,
      isDemoMode: Boolean(data.is_demo_mode),
    };
  } catch (err) {
    logger.warn('OCR service unreachable or failed', { error: err.message, demoMode: env.aiDemoMode });
    if (!env.aiDemoMode) {
      return {
        provider: 'fastapi-ocr',
        extractedText: null,
        confidence: null,
        status: 'FAILED',
        errorMessage: `OCR provider unavailable: ${err.message}`,
        isDemoMode: false,
      };
    }

    return {
      provider: 'demo-ocr-fallback',
      extractedText:
        '[DEMO MODE - AI Service Offline] Handwritten answer detected: Binary search divides a sorted array in half at each step, achieving O(log n) time complexity by comparing the target with the middle element.',
      confidence: 0.89,
      status: 'COMPLETED',
      errorMessage: null,
      isDemoMode: true,
    };
  }
}

export async function runAIEvaluation({
  questionPrompt,
  maxMarks,
  referenceAnswer,
  importantConcepts,
  rubrics,
  extractedText,
}) {
  try {
    const response = await fetch(`${env.aiServiceUrl}/evaluate/answer`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': env.aiServiceApiKey,
      },
      body: JSON.stringify({
        question_prompt: questionPrompt,
        max_marks: maxMarks,
        reference_answer: referenceAnswer,
        important_concepts: importantConcepts,
        rubrics: rubrics.map((r) => ({
          criterion: r.criterion,
          max_points: r.maxPoints,
          description: r.description || '',
        })),
        student_answer: extractedText,
      }),
      signal: AbortSignal.timeout(45000),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`AI service evaluation error (${response.status}): ${text}`);
    }

    const data = await response.json();
    return {
      provider: data.provider || 'fastapi-llm',
      suggestedMarks: data.suggested_marks,
      maxMarks,
      conceptCoverage: data.concept_coverage,
      coveredConcepts: data.covered_concepts || [],
      missingConcepts: data.missing_concepts || [],
      factualMistakes: data.factual_mistakes || [],
      relevanceScore: data.relevance_score,
      strengths: data.strengths || [],
      feedback: data.feedback || '',
      status: data.status || 'COMPLETED',
      errorMessage: data.error_message || null,
      isDemoMode: Boolean(data.is_demo_mode),
    };
  } catch (err) {
    logger.warn('AI evaluation service unreachable or failed', { error: err.message, demoMode: env.aiDemoMode });
    if (!env.aiDemoMode) {
      return {
        provider: 'fastapi-llm',
        suggestedMarks: null,
        maxMarks,
        conceptCoverage: null,
        coveredConcepts: [],
        missingConcepts: [],
        factualMistakes: [],
        relevanceScore: null,
        strengths: [],
        feedback: null,
        status: 'FAILED',
        errorMessage: `AI evaluation provider unavailable: ${err.message}`,
        isDemoMode: false,
      };
    }

    const lower = (extractedText || '').toLowerCase();
    const concepts = importantConcepts || [];
    const covered = concepts.filter((c) => lower.includes(c.toLowerCase().split(' ')[0]));
    const missing = concepts.filter((c) => !covered.includes(c));
    const ratio = concepts.length > 0 ? Math.max(0.45, covered.length / concepts.length) : 0.75;
    const suggested = Number((maxMarks * ratio).toFixed(1));

    return {
      provider: 'demo-llm-fallback',
      suggestedMarks: suggested,
      maxMarks,
      conceptCoverage: Math.round(ratio * 100),
      coveredConcepts: covered,
      missingConcepts: missing,
      factualMistakes: [],
      relevanceScore: Math.round(ratio * 100),
      strengths: ['Clear core explanation', 'Structured reasoning'],
      feedback:
        '[DEMO MODE] Suggested evaluation generated because the external AI service is offline. Teacher review and approval is required before publishing.',
      status: 'COMPLETED',
      errorMessage: null,
      isDemoMode: true,
    };
  }
}
