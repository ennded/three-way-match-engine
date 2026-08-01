const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const documentController = require('../controllers/documentController');

const router = express.Router();

router.use(requireAuth);

router.post('/upload', upload.single('file'), documentController.upload);
router.get('/:id/file', documentController.getFile);
router.get('/:id', documentController.getById);
router.get('/', documentController.list);

module.exports = router;
