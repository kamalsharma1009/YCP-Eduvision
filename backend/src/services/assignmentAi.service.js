import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

export async function processAssignmentDocument(files) {
  try {
    const form = new FormData();
    for (const file of files) {
      const blob = new Blob([file.buffer], { type: file.mimetype });
      form.append('files', blob, file.originalname);
    }

    const response = await fetch(`${env.aiServiceUrl}/assignments/process`, {
      method: 'POST',
      headers: { 'X-API-Key': env.aiServiceApiKey },
      body: form,
      signal: AbortSignal.timeout(45000),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`AI service /assignments/process error (${response.status}): ${errText}`);
    }

    return await response.json();
  } catch (err) {
    logger.warn('Assignment OCR/handwriting service failed', { error: err.message, demoMode: env.aiDemoMode });
    if (!env.aiDemoMode) {
      return {
        ocr: {
          provider: 'fastapi-ocr',
          extracted_text: null,
          page_texts: [],
          quality_score: 0.0,
          unreadable_sections: [`OCR provider unavailable: ${err.message}`],
          status: 'FAILED',
          error_message: `OCR provider unavailable: ${err.message}`,
          is_demo_mode: false,
        },
        handwriting: {
          classification: 'UNCERTAIN_NEEDS_TEACHER',
          confidence: 0.0,
          is_empty_page: false,
          is_unreadable: true,
          has_extractable_text: false,
          orientation_corrected: false,
          notes: `Automated verification unavailable (${err.message}). Teacher must inspect original document.`,
        },
      };
    }

    return {
      ocr: {
        provider: 'demo-ocr-fallback',
        extracted_text: `[DEMO MODE - AI Service Offline] Extracted text from ${files.length} page(s).`,
        page_texts: files.map((f, i) => ({ page: i + 1, filename: f.originalname, text: '[DEMO MODE]', quality: 0.85, status: 'COMPLETED' })),
        quality_score: 0.85,
        unreadable_sections: [],
        status: 'COMPLETED',
        error_message: null,
        is_demo_mode: true,
      },
      handwriting: {
        classification: 'UNCERTAIN_NEEDS_TEACHER',
        confidence: 0.5,
        is_empty_page: false,
        is_unreadable: false,
        has_extractable_text: true,
        orientation_corrected: false,
        notes: '[DEMO MODE] Teacher must verify handwritten content on original scan.',
      },
    };
  }
}

export async function analyzeAssignmentContent({
  assignmentTitle,
  instructions,
  maxMarks,
  expectedOutcomes,
  rubricCriteria,
  extractedText,
  ocrQualityScore,
  handwritingClassification,
}) {
  try {
    const response = await fetch(`${env.aiServiceUrl}/assignments/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': env.aiServiceApiKey,
      },
      body: JSON.stringify({
        assignment_title: assignmentTitle,
        instructions,
        max_marks: maxMarks,
        expected_outcomes: expectedOutcomes || [],
        rubric_criteria: (rubricCriteria || []).map((r) => ({
          criterion: r.criterion,
          max_points: r.maxPoints,
          description: r.description || '',
        })),
        extracted_text: extractedText,
        ocr_quality_score: ocrQualityScore,
        handwriting_classification: handwritingClassification,
      }),
      signal: AbortSignal.timeout(45000),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`AI service /assignments/analyze error (${response.status}): ${errText}`);
    }

    return await response.json();
  } catch (err) {
    logger.warn('Assignment LLM analysis failed', { error: err.message, demoMode: env.aiDemoMode });
    if (!env.aiDemoMode) {
      return {
        provider: 'fastapi-llm',
        suggested_marks: null,
        criterion_scores: [],
        strengths: [],
        weaknesses: [],
        missing_concepts: [],
        feedback: null,
        limitations: `AI provider unavailable: ${err.message}`,
        ocr_quality_note: `OCR quality: ${ocrQualityScore}`,
        status: 'FAILED',
        error_message: `AI evaluation provider unavailable: ${err.message}`,
        is_demo_mode: false,
      };
    }

    return {
      provider: 'demo-llm-fallback',
      suggested_marks: Number((maxMarks * 0.75).toFixed(1)),
      criterion_scores: [],
      strengths: ['Addresses core assignment prompt'],
      weaknesses: [],
      missing_concepts: [],
      feedback: '[DEMO MODE] Advisory AI suggestion. Teacher review required.',
      limitations: 'AI service offline; demo fallback used.',
      ocr_quality_note: `OCR quality: ${ocrQualityScore}`,
      status: 'COMPLETED',
      error_message: null,
      is_demo_mode: true,
    };
  }
}
