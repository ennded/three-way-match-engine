const express = require('express');
const { requireAuth } = require('../middleware/auth');
const skuMasterController = require('../controllers/skuMasterController');

const router = express.Router();

router.use(requireAuth);

router.get('/', skuMasterController.list);
router.post('/', skuMasterController.create);
router.get('/:id', skuMasterController.getById);
router.patch('/:id', skuMasterController.update);
router.delete('/:id', skuMasterController.remove);

module.exports = router;
