/**
 * Admin / Doctor routes
 * GET  /api/admin/stats          — system-wide statistics
 * GET  /api/admin/patients        — all users with role=patient
 * GET  /api/admin/diagnoses       — all diagnoses (doctor can view all)
 * GET  /api/admin/diagnoses/:userId — diagnoses for one patient
 */
const express  = require('express');
const router   = express.Router();
const User      = require('../models/User');
const Diagnosis = require('../models/Diagnosis');
const { protect, restrictTo } = require('../middleware/auth');

// All admin routes require auth + doctor or admin role
const guard = [protect, restrictTo('doctor', 'admin')];

// ── System stats ──────────────────────────────────────────────
router.get('/stats', guard, async (req, res) => {
  try {
    const [
      totalUsers,
      totalPatients,
      totalDoctors,
      totalDiagnoses,
      riskBreakdown,
      typeBreakdown,
      recentDiagnoses,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'patient' }),
      User.countDocuments({ role: 'doctor' }),
      Diagnosis.countDocuments(),
      Diagnosis.aggregate([
        { $group: { _id: '$result.riskLevel', count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      Diagnosis.aggregate([
        { $group: { _id: '$type', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Diagnosis.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('userId', 'name email'),
    ]);

    // Diagnoses in last 7 days
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const recentCount  = await Diagnosis.countDocuments({ createdAt: { $gte: sevenDaysAgo } });

    res.json({
      success: true,
      data: {
        users:   { total: totalUsers, patients: totalPatients, doctors: totalDoctors },
        diagnoses: { total: totalDiagnoses, last7Days: recentCount },
        riskBreakdown:  Object.fromEntries(riskBreakdown.map(r => [r._id || 'Unknown', r.count])),
        typeBreakdown:  Object.fromEntries(typeBreakdown.map(t => [t._id, t.count])),
        recentDiagnoses,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to load stats' });
  }
});

// ── All patients ──────────────────────────────────────────────
router.get('/patients', guard, async (req, res) => {
  try {
    const page  = parseInt(req.query.page)  || 1;
    const limit = parseInt(req.query.limit) || 20;
    const search = req.query.search || '';

    const filter = { role: 'patient' };
    if (search) {
      filter.$or = [
        { name:  { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const [patients, total] = await Promise.all([
      User.find(filter)
        .select('-password')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      User.countDocuments(filter),
    ]);

    // Attach diagnosis count for each patient
    const patientIds = patients.map(p => p._id);
    const diagCounts = await Diagnosis.aggregate([
      { $match: { userId: { $in: patientIds } } },
      { $group: { _id: '$userId', count: { $sum: 1 } } },
    ]);
    const countMap = Object.fromEntries(diagCounts.map(d => [d._id.toString(), d.count]));

    const enriched = patients.map(p => ({
      ...p.toObject(),
      diagnosisCount: countMap[p._id.toString()] || 0,
    }));

    res.json({
      success: true,
      data: enriched,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch patients' });
  }
});

// ── All diagnoses (doctor view) ───────────────────────────────
router.get('/diagnoses', guard, async (req, res) => {
  try {
    const page  = parseInt(req.query.page)  || 1;
    const limit = parseInt(req.query.limit) || 15;
    const type  = req.query.type;
    const risk  = req.query.risk;

    const filter = {};
    if (type && type !== 'all') filter.type = type;
    if (risk && risk !== 'all') filter['result.riskLevel'] = risk;

    const [diagnoses, total] = await Promise.all([
      Diagnosis.find(filter)
        .populate('userId', 'name email profile.age profile.gender')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Diagnosis.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: diagnoses,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch diagnoses' });
  }
});

// ── Diagnoses for a specific patient ─────────────────────────
router.get('/diagnoses/:userId', guard, async (req, res) => {
  try {
    const diagnoses = await Diagnosis.find({ userId: req.params.userId })
      .sort({ createdAt: -1 })
      .limit(50);
    const patient = await User.findById(req.params.userId).select('-password');

    if (!patient) return res.status(404).json({ success: false, message: 'Patient not found' });

    res.json({ success: true, data: { patient, diagnoses } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch patient diagnoses' });
  }
});

module.exports = router;
