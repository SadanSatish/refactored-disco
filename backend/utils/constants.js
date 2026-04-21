'use strict';

// Unified timeout strategy across the application
const TIMEOUTS = {
  QUICK: 5000,        // Quick operations: auth, simple fetches
  NORMAL: 10000,      // Regular operations: dashboard, lists, queries
  AI: 30000,          // AI generation: planner, notes, quiz
  LONG: 35000,        // Rare long operations: large bulk operations
};

// AI operation timeout constants
const AI_TIMEOUTS = {
  PLANNER: 30000,     // Plan generation
  NOTES: 30000,       // Notes generation
  QUIZ: 30000,        // Quiz generation
  PRACTICE: 30000,    // Practice problem generation
  PROVIDER: 5000,     // Individual provider attempt
};

module.exports = {
  TIMEOUTS,
  AI_TIMEOUTS,
};
