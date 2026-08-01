const express = require('express');

const router = express.Router();

router.use('/auth', require('./authRoutes'));
router.use('/documents', require('./documentRoutes'));
router.use('/match', require('./matchRoutes'));
router.use('/summary', require('./summaryRoutes'));
router.use('/masters/sku', require('./skuMasterRoutes'));

module.exports = router;
