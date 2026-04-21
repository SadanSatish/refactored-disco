'use strict';
const router = require('express').Router();
const auth   = require('../middleware/auth');
const c = require('../controllers/downloadController');
router.use(auth);
router.get('/day/:dayId',   c.downloadDayNotes);
router.get('/plan/:planId', c.downloadPlanNotes);
module.exports = router;
