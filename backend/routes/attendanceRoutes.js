const express = require('express');
const router = express.Router();
const {
  getAttendance,
  getAttendanceSummary,
  bulkUpsertAttendance,
} = require('../controllers/attendanceController');

router.get('/', getAttendance);
router.get('/summary', getAttendanceSummary);
router.post('/bulk', bulkUpsertAttendance);

module.exports = router;
