'use strict';
const router = require('express').Router();
const c = require('../controllers/authController');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { authLimiter } = require('../middleware/rateLimiter');
const { registerRules, loginRules } = require('../validators/authValidators');

router.post('/register', authLimiter, registerRules, validate, c.register);
router.post('/login',    authLimiter, loginRules,    validate, c.login);
router.get('/me',        auth, c.getMe);
router.patch('/profile', auth, c.updateProfile);

module.exports = router;
