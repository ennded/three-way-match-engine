const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { getSummary } = require('../controllers/summaryController');

const router = express.Router();

router.get('/:poNumber', requireAuth, getSummary);

module.exports = router;
