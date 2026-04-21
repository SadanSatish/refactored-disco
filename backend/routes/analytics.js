'use strict';
const router = require('express').Router();
const auth = require('../middleware/auth');
const c = require('../controllers/analyticsController');
router.use(auth);
router.get('/', c.getAnalytics);
module.exports = router;
