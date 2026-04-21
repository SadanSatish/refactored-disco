'use strict';
const { query } = require('../config/database');
const providerManager = require('./providerManager');
const logger = require('../utils/logger');

const SYSTEM = `You are an expert educator. Create comprehensive study notes with 5-7 concepts.
Return ONLY valid JSON:
{
  "title": "...",
  "subject": "...",
  "topic": "...",
  "summary": "Overview (3-4 sentences)",
  "concepts": [
    {
      "name": "Specific concept",
      "explanation": "5+ sentences with theory, application, connections",
      "example": "Concrete, specific example",
      "keyTakeaway": "One sentence key insight"
    }
  ]
}
Cover: theory, application, mistakes, best practices, revision. Be specific, not generic.`;

function fallback(subject, topic) {
  return {
    title: `${subject}: ${topic}`,
    subject, topic,
    summary: `These notes cover ${topic} in ${subject}, including key concepts, practical applications, and important principles.`,
    concepts: [
      { name: 'Foundations', explanation: `${topic} is built on foundational principles within ${subject}. Deep understanding of these basics is essential before advancing. Without strong foundations, advanced concepts become difficult to retain and apply effectively. Spend time building solid understanding before moving forward.`, example: `When learning ${topic}, start with simple examples and gradually increase complexity.`, keyTakeaway: `Strong fundamentals enable rapid advancement through advanced topics.` },
      { name: 'Practical Application', explanation: `The value of ${topic} emerges in practical application. Theoretical knowledge alone is insufficient — practice applying concepts to real scenarios builds intuition and fluency. Each application in a new context deepens understanding and reveals nuances not obvious from theory. Hands-on practice is essential for mastery.`, example: `Apply ${topic} by solving practice problems of increasing difficulty.`, keyTakeaway: `Deliberate practice in varied contexts is the path to mastery.` },
      { name: 'Common Mistakes', explanation: `Learners frequently make predictable mistakes with ${topic}. These stem from misunderstanding foundations or applying patterns incorrectly. Awareness of common pitfalls accelerates learning by helping you recognize errors quickly. Learning from mistakes reveals gaps in your mental model.`, example: `A typical mistake is over-generalizing concepts beyond appropriate contexts.`, keyTakeaway: `Each error is a diagnostic signal of a knowledge gap to fix.` },
      { name: 'Best Practices', explanation: `Best practices in ${topic} have emerged from collective experience. Following them makes work more reliable and efficient. They encode hard-won lessons about what works well. Understanding why they exist, not just what they are, enables better judgments in novel situations.`, example: `Always document your reasoning and approach, not just solutions.`, keyTakeaway: `Learn why best practices exist until you can break them wisely.` },
      { name: 'Review & Consolidation', explanation: `Consolidate learning of ${topic} through spaced repetition — reviewing at increasing intervals significantly improves retention. Active recall (testing yourself) is more effective than passive re-reading. Connecting concepts to prior knowledge creates richer memory networks. Regular review prevents knowledge decay.`, example: `Create flashcards for key terms. Review daily, then every 3 days, then weekly.`, keyTakeaway: `Active recall and spaced repetition are most effective for long-term retention.` },
    ],
  };
}

async function generateNotes({ subject, topic, planDayId, videoTitle = '', language = 'English' }) {
  // Minimal user prompt
  const userPrompt = `${subject} — ${topic}${videoTitle ? ` (watched: ${videoTitle})` : ''}${language !== 'English' ? ` [${language}]` : ''}`;

  try {
    const result = await providerManager.callAI({ 
      systemPrompt: SYSTEM, 
      userPrompt, 
      json: true,
      maxTokens: 2500
    });
    // result is { text: JSON object, provider, cached }
    const data = result.text;
    if (data?.concepts?.length >= 3) {
      logger.info(`[Notes] AI generated for ${subject}/${topic}`);
      
      // SAVE TO CACHE
      if (planDayId) {
        try {
          await query(
            `INSERT INTO notes (plan_day_id, user_id, title, subject, topic, summary, content, is_cached)
             VALUES ($1, 0, $2, $3, $4, $5, $6, true)
             ON CONFLICT (plan_day_id) DO UPDATE SET content=$6, is_cached=true`,
            [planDayId, data.title, subject, topic, data.summary, JSON.stringify(data.concepts)]
          );
        } catch (err) {
          logger.warn(`[Notes] Cache save failed: ${err.message}`);
        }
      }
      return data;
    }
  } catch (err) {
    logger.warn(`[Notes] AI failed: ${err.message}`);
  }

  logger.info(`[Notes] Using fallback for ${subject}/${topic}`);
  return fallback(subject, topic);
}

module.exports = { generateNotes };
