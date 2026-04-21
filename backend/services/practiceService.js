'use strict';
const providerManager = require('./providerManager');
const logger = require('../utils/logger');

const SYSTEM = `You are an expert coding/problem tutor. Create 3 practice problems.
Return ONLY valid JSON:
{
  "questions": [
    {
      "question": "Problem statement",
      "difficulty": "easy|medium|hard",
      "hints": ["hint1", "hint2"],
      "solution": "Complete solution explanation",
      "solution_steps": ["Step 1", "Step 2", "Step 3"],
      "topic_tag": "topic"
    }
  ]
}
Include 1 easy, 1 medium, 1 hard. Be specific and practical.`;

function buildFallback(subject, topic) {
  return [
    {
      question: `Write code to demonstrate a key concept from: ${topic}`,
      difficulty: 'easy',
      hints: ['Start simple', 'Think about inputs and outputs'],
      solution: `Study the ${topic} concept and apply it step by step.`,
      solution_steps: ['Understand the problem', 'Plan your approach', 'Implement the solution', 'Test with examples'],
      topic_tag: topic
    },
    {
      question: `Solve a real-world problem using ${topic}`,
      difficulty: 'medium',
      hints: ['Break it into smaller parts', 'Use what you learned in notes'],
      solution: `Apply ${topic} concepts to solve the problem systematically.`,
      solution_steps: ['Analyze requirements', 'Design solution', 'Code implementation', 'Optimize'],
      topic_tag: topic
    },
    {
      question: `Advanced challenge: Combine ${topic} with previous concepts`,
      difficulty: 'hard',
      hints: ['Think about edge cases', 'Consider performance'],
      solution: `This requires combining multiple concepts from ${subject}.`,
      solution_steps: ['Deep analysis', 'Algorithm design', 'Implementation', 'Testing', 'Refactoring'],
      topic_tag: topic
    },
  ];
}

async function generatePractice({ subject, topic, level = 'Beginner' }) {
  const userPrompt = `3 practice problems: ${subject} — ${topic} (${level})`;

  try {
    const result = await providerManager.callAI({
      systemPrompt: SYSTEM,
      userPrompt,
      json: true,
      maxTokens: 2000
    });
    // result is { text: JSON object, provider, cached }
    const data = result.text;
    if (data?.questions?.length >= 3) {
      logger.info(`[Practice] AI generated ${data.questions.length} problems for ${subject}/${topic}`);
      return data.questions.slice(0, 3);
    }
  } catch (err) {
    logger.warn(`[Practice] AI failed: ${err.message}`);
  }

  logger.info(`[Practice] Using fallback for ${subject}/${topic}`);
  return buildFallback(subject, topic);
}

module.exports = { generatePractice };
