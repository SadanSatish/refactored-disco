'use strict';
const router = require('express').Router();
const auth = require('../middleware/auth');
const { aiLimiter } = require('../middleware/rateLimiter');
const nc = require('../controllers/notesController');
const qc = require('../controllers/quizController');

router.use(auth);

router.get('/notes',                   nc.getAll);
router.get('/notes/session/:sessionId', nc.getBySession);
router.post('/notes/generate/:sessionId', aiLimiter, nc.generate);

router.post('/quiz/generate/:sessionId', aiLimiter, qc.generate);
router.post('/quiz/submit/:sessionId',   qc.submit);
router.get('/quiz/result/:sessionId',    qc.getResult);

module.exports = router;
