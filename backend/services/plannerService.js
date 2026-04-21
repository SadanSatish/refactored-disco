'use strict';
const providerManager = require('./providerManager');
const logger = require('../utils/logger');

function buildFallbackPlan(goal, subject, totalDays, level) {
  const topics = getFallbackTopics(subject, totalDays, level);
  return { days: topics.map((t, i) => ({
    day_number: i + 1,
    topic: t.topic,
    subtopics: t.subtopics,
    estimated_minutes: t.minutes,
  }))};
}

function getFallbackTopics(subject, totalDays, level) {
  const subjectLower = subject.toLowerCase();
  let curriculum = [];

  if (subjectLower.includes('python')) {
    curriculum = [
      {topic:'Python Basics & Setup',subtopics:['Installation','Variables','Data Types','Print & Input'],minutes:60},
      {topic:'Control Flow',subtopics:['if/else','Comparison operators','Logical operators'],minutes:60},
      {topic:'Loops',subtopics:['for loops','while loops','break/continue','range()'],minutes:60},
      {topic:'Functions',subtopics:['Defining functions','Parameters','Return values','Scope'],minutes:70},
      {topic:'Data Structures',subtopics:['Lists','Tuples','Dictionaries','Sets'],minutes:80},
      {topic:'String Manipulation',subtopics:['String methods','Formatting','Slicing','Regular expressions'],minutes:60},
      {topic:'File Handling',subtopics:['Reading files','Writing files','CSV','JSON'],minutes:60},
      {topic:'Object-Oriented Programming',subtopics:['Classes','Objects','Inheritance','Encapsulation'],minutes:90},
      {topic:'Modules & Packages',subtopics:['import','pip','Standard library','Virtual environments'],minutes:60},
      {topic:'Error Handling',subtopics:['try/except','Custom exceptions','Logging'],minutes:60},
      {topic:'APIs & HTTP',subtopics:['requests library','REST APIs','JSON parsing','Authentication'],minutes:70},
      {topic:'Database Basics',subtopics:['SQLite','CRUD operations','SQLAlchemy intro'],minutes:70},
      {topic:'Testing',subtopics:['unittest','pytest','Test-driven development'],minutes:60},
      {topic:'Capstone Project',subtopics:['Project planning','Implementation','Debugging'],minutes:90},
      {topic:'Review & Advanced Topics',subtopics:['Revision','Decorators','Generators','Best practices'],minutes:60},
    ];
  } else if (subjectLower.includes('javascript') || subjectLower.includes('js')) {
    curriculum = [
      {topic:'JavaScript Fundamentals',subtopics:['Variables','Data types','Operators'],minutes:60},
      {topic:'Control Flow',subtopics:['if/else','switch','Ternary'],minutes:60},
      {topic:'Functions',subtopics:['Declaration','Arrow functions','Callbacks'],minutes:70},
      {topic:'Arrays & Objects',subtopics:['Array methods','Object methods','Destructuring'],minutes:80},
      {topic:'DOM Manipulation',subtopics:['Selectors','Events','innerHTML'],minutes:70},
      {topic:'Async JavaScript',subtopics:['Promises','async/await','fetch API'],minutes:80},
      {topic:'ES6+ Features',subtopics:['Spread','Rest','Template literals','Modules'],minutes:70},
      {topic:'Error Handling',subtopics:['try/catch','Error types','Debugging'],minutes:60},
      {topic:'Local Storage & APIs',subtopics:['localStorage','sessionStorage','REST calls'],minutes:60},
      {topic:'Project: Todo App',subtopics:['Planning','CRUD','UI'],minutes:90},
    ];
  } else if (subjectLower.includes('react')) {
    curriculum = [
      {topic:'React Basics',subtopics:['JSX','Components','Props'],minutes:70},
      {topic:'State & Hooks',subtopics:['useState','useEffect','Custom hooks'],minutes:80},
      {topic:'Component Patterns',subtopics:['Lifting state','Composition','Children'],minutes:70},
      {topic:'React Router',subtopics:['Routes','Navigation','URL params'],minutes:60},
      {topic:'Forms & Validation',subtopics:['Controlled inputs','Validation','Submission'],minutes:70},
      {topic:'Context API',subtopics:['createContext','useContext','Global state'],minutes:70},
      {topic:'API Integration',subtopics:['axios','Loading states','Error handling'],minutes:70},
      {topic:'Performance',subtopics:['useMemo','useCallback','React.memo'],minutes:60},
      {topic:'Testing',subtopics:['React Testing Library','Jest','Mocking'],minutes:60},
      {topic:'Capstone Project',subtopics:['Full React app','Deployment'],minutes:90},
    ];
  } else if (subjectLower.includes('data science') || subjectLower.includes('ml') || subjectLower.includes('machine learning')) {
    curriculum = [
      {topic:'Python for Data Science',subtopics:['NumPy','Pandas basics','Data types'],minutes:70},
      {topic:'Data Exploration',subtopics:['EDA','Statistics','Missing data'],minutes:70},
      {topic:'Data Visualization',subtopics:['Matplotlib','Seaborn','Plotly'],minutes:70},
      {topic:'Feature Engineering',subtopics:['Encoding','Scaling','Selection'],minutes:70},
      {topic:'Linear Regression',subtopics:['Theory','sklearn','Evaluation'],minutes:80},
      {topic:'Classification',subtopics:['Logistic regression','Decision trees','SVM'],minutes:80},
      {topic:'Ensemble Methods',subtopics:['Random Forest','XGBoost','Bagging'],minutes:70},
      {topic:'Neural Networks',subtopics:['Perceptron','Backprop','Keras basics'],minutes:90},
      {topic:'Model Evaluation',subtopics:['Cross-validation','Metrics','Overfitting'],minutes:70},
      {topic:'Capstone Project',subtopics:['End-to-end ML pipeline'],minutes:90},
    ];
  } else {
    // Generic curriculum
    const phases = ['Introduction & Fundamentals', 'Core Concepts', 'Intermediate Topics',
      'Advanced Concepts', 'Practical Applications', 'Problem Solving', 'Best Practices',
      'Real-world Projects', 'Review & Consolidation', 'Final Assessment'];
    curriculum = phases.map(p => ({
      topic: `${subject}: ${p}`,
      subtopics: ['Theory', 'Examples', 'Practice exercises'],
      minutes: 60,
    }));
  }

  // Stretch or compress to match totalDays
  const result = [];
  for (let i = 0; i < totalDays; i++) {
    const idx = Math.floor((i / totalDays) * curriculum.length);
    const base = curriculum[Math.min(idx, curriculum.length - 1)];
    if (totalDays <= curriculum.length || result.findIndex(r => r.topic === base.topic) === -1) {
      result.push({ ...base });
    } else {
      result.push({ topic: `${base.topic} — Practice`, subtopics: ['Exercises', 'Review', 'Q&A'], minutes: 60 });
    }
  }
  return result;
}

async function generatePlan({ goal, subject, totalDays, hoursPerDay, level, language }) {
  const minutes = Math.round(hoursPerDay * 60);

  const systemPrompt = `You are an expert curriculum designer. Create structured ${totalDays}-day learning plans.
Return ONLY valid JSON with this structure:
{
  "days": [
    {
      "day_number": 1,
      "topic": "Specific topic",
      "subtopics": ["sub1", "sub2", "sub3"],
      "estimated_minutes": ${minutes}
    }
  ]
}
Rules: Exactly ${totalDays} days, progress basic→advanced, topics specific (not generic), 3-5 subtopics, day ${totalDays} is revision.`;

  // Minimal user prompt with essentials only
  const userPrompt = `${totalDays}-day plan: ${subject}
Goal: ${goal}
Level: ${level}
Daily time: ${minutes}m
Language: ${language}`;

  try {
    const result = await providerManager.callAI({ 
      systemPrompt, 
      userPrompt, 
      json: true,
      maxTokens: 2000 
    });
    // result is { text: JSON object, provider, cached }
    const data = result.text;
    if (data?.days?.length === totalDays) {
      logger.info(`[Planner] AI plan: ${totalDays}d for ${subject}`);
      return data;
    }
    if (data?.days?.length > 0) {
      logger.info(`[Planner] AI returned ${data.days.length}d, using fallback`);
    }
  } catch (err) {
    logger.warn(`[Planner] AI failed: ${err.message}, fallback`);
  }

  return buildFallbackPlan(goal, subject, totalDays, level);
}

module.exports = { generatePlan };
