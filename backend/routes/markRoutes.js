const express = require('express');
const router = express.Router();
const { getMarks, addMark, updateMark, deleteMark } = require('../controllers/markController');

router.get('/', getMarks);
router.post('/', addMark);
router.put('/:id', updateMark);
router.delete('/:id', deleteMark);

module.exports = router;