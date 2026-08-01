const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { getMatch } = require('../controllers/matchController');

const router = express.Router();

router.get('/:poNumber', requireAuth, getMatch);

module.exports = router;
