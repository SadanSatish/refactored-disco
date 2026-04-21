'use strict';
const providerManager = require('./providerManager');
const logger = require('../utils/logger');

const SYSTEM = `You are an expert quiz designer. Create 5 challenging MCQ questions.
Return ONLY valid JSON:
{
  "questions": [
    {
      "question": "Specific question testing deep understanding?",
      "options": ["Correct", "Wrong1", "Wrong2", "Wrong3"],
      "correct_index": 0,
      "explanation": "Why correct and why others wrong"
    }
  ]
}
Requirements: 5 questions, test DIFFERENT concepts, mix question types, all options plausible.`;

function buildFallback(subject, topic, count = 5) {
  return [
    {
      question: `Which statement best describes the primary purpose of ${topic} in ${subject}?`,
      options: [
        `To provide a structured approach to understanding and applying ${topic} concepts`,
        `To memorize definitions and terminology from ${subject}`,
        `To avoid practical implementation in real projects`,
        `To replace foundational knowledge with shortcuts`,
      ],
      correct_index: 0,
      explanation: `The primary purpose is a structured approach to understanding and applying concepts, which enables effective problem-solving and knowledge transfer.`,
    },
    {
      question: `When studying ${topic}, which learning strategy produces the best long-term retention?`,
      options: [
        `Reading the material once thoroughly before an exam`,
        `Combining active recall, spaced repetition, and practical application`,
        `Memorizing examples without understanding the underlying principles`,
        `Focusing exclusively on advanced topics while skipping fundamentals`,
      ],
      correct_index: 1,
      explanation: `Research consistently shows that combining active recall, spaced repetition, and hands-on practice produces significantly better long-term retention than passive reading.`,
    },
    {
      question: `In ${subject}, how does mastering ${topic} fundamentals affect your ability to learn advanced concepts?`,
      options: [
        `It has no significant effect — advanced topics are independent`,
        `It slows down learning by adding unnecessary prerequisites`,
        `It creates a mental model that makes advanced concepts easier to understand and retain`,
        `It only matters for academic settings, not practical applications`,
      ],
      correct_index: 2,
      explanation: `Strong fundamentals build a mental model — a cognitive framework — that allows new, advanced information to connect meaningfully, dramatically speeding up learning of complex concepts.`,
    },
    {
      question: `What distinguishes genuine mastery of ${topic} from surface-level familiarity?`,
      options: [
        `Being able to recall specific facts and definitions quickly`,
        `Having completed the most lessons and exercises in the curriculum`,
        `The ability to apply concepts to novel problems and explain the reasoning clearly`,
        `Memorizing the most common examples provided in textbooks`,
      ],
      correct_index: 2,
      explanation: `Genuine mastery is demonstrated by transfer — applying knowledge to new, unfamiliar situations and being able to explain the reasoning behind your approach. This requires deep understanding, not just memorization.`,
    },
    {
      question: `When you encounter a difficult concept in ${topic}, what is the most effective approach?`,
      options: [
        `Skip it and hope it does not appear in assessments`,
        `Memorize the steps without trying to understand the underlying logic`,
        `Decompose it into smaller components, relate it to what you know, and practice with examples`,
        `Move immediately to the next topic and return only if necessary`,
      ],
      correct_index: 2,
      explanation: `Decomposing complexity, connecting to prior knowledge, and deliberate practice are proven strategies for understanding difficult material. Avoidance or memorization without understanding leads to brittle knowledge.`,
    },
  ].slice(0, count);
}

async function generateQuiz({ subject, topic, notesContent, count = 5 }) {
  const conceptSummary = Array.isArray(notesContent) && notesContent.length
    ? notesContent.slice(0, 3).map((c, i) => `${i + 1}. ${c.name}: ${String(c.explanation || '').slice(0, 200)}`).join('\n')
    : `${subject}: ${topic}`;

  const userPrompt = `${count} MCQs: ${subject} — ${topic}
Notes summary:
${conceptSummary}`;

  try {
    const result = await providerManager.callAI({ 
      systemPrompt: SYSTEM, 
      userPrompt, 
      json: true,
      maxTokens: 1500
    });
    // result is { text: JSON object, provider, cached }
    const data = result.text;
    if (data?.questions?.length >= 3) {
      logger.info(`[Quiz] AI generated ${data.questions.length} questions for ${subject}/${topic}`);
      return data.questions.slice(0, count);
    }
  } catch (err) {
    logger.warn(`[Quiz] AI failed: ${err.message}`);
  }

  logger.info(`[Quiz] Using fallback for ${subject}/${topic}`);
  return buildFallback(subject, topic, count);
}

function evaluateAnswers(questions, submittedAnswers) {
  let correct = 0;
  const evaluated = questions.map((q, idx) => {
    const chosen     = parseInt(submittedAnswers[idx] ?? -1, 10);
    const correctIdx = parseInt(q.correct_index, 10);
    const isCorrect  = chosen === correctIdx;
    if (isCorrect) correct++;

    let options = q.options;
    if (typeof options === 'string') {
      try { options = JSON.parse(options); } catch { options = []; }
    }

    return {
      question:      q.question,
      options,
      chosen_index:  chosen,
      correct_index: correctIdx,
      is_correct:    isCorrect,
      explanation:   q.explanation || '',
    };
  });

  const score = questions.length > 0 ? Math.round((correct / questions.length) * 100) : 0;
  return { evaluated, score, correct, total: questions.length };
}

module.exports = { generateQuiz, evaluateAnswers };
