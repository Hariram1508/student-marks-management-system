const express = require('express');
const router = express.Router();
const { getMarks, addMark, updateMark, deleteMark, bulkUpsertMarks } = require('../controllers/markController');

router.get('/', getMarks);
router.post('/bulk', bulkUpsertMarks);
router.post('/', addMark);
router.put('/:id', updateMark);
router.delete('/:id', deleteMark);

module.exports = router;