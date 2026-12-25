const express   = require('express');
const router    = express.Router();
const Diagnosis = require('../models/Diagnosis');
const { protect } = require('../middleware/auth');

const TYPE_LABELS = {
  tb: 'TB Detection', pneumonia: 'Pneumonia Detection', malaria: 'Malaria Detection',
  heart: 'Heart Disease', diabetes: 'Diabetes Risk', symptom: 'Symptom Analysis',
};

// ── GET paginated history ─────────────────────────────────────
router.get('/', protect, async (req, res) => {
  try {
    const page  = parseInt(req.query.page)  || 1;
    const limit = parseInt(req.query.limit) || 10;
    const type  = req.query.type;
    const skip  = (page - 1) * limit;

    const filter = { userId: req.user._id };
    if (type && type !== 'all') filter.type = type;

    const [diagnoses, total] = await Promise.all([
      Diagnosis.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Diagnosis.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: diagnoses,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch history' });
  }
});

// ── GET single record ─────────────────────────────────────────
router.get('/:id', protect, async (req, res) => {
  try {
    const diagnosis = await Diagnosis.findOne({ _id: req.params.id, userId: req.user._id });
    if (!diagnosis) return res.status(404).json({ success: false, message: 'Diagnosis not found' });
    res.json({ success: true, data: diagnosis });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch diagnosis' });
  }
});

// ── DELETE record ─────────────────────────────────────────────
router.delete('/:id', protect, async (req, res) => {
  try {
    const diagnosis = await Diagnosis.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!diagnosis) return res.status(404).json({ success: false, message: 'Diagnosis not found' });
    res.json({ success: true, message: 'Diagnosis deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to delete diagnosis' });
  }
});

// ── GET export as CSV ─────────────────────────────────────────
router.get('/export/csv', protect, async (req, res) => {
  try {
    const type = req.query.type;
    const filter = { userId: req.user._id };
    if (type && type !== 'all') filter.type = type;

    const diagnoses = await Diagnosis.find(filter).sort({ createdAt: -1 }).limit(1000);

    const escape = (val) => {
      const str = val === null || val === undefined ? '' : String(val);
      return str.includes(',') || str.includes('"') || str.includes('\n')
        ? `"${str.replace(/"/g, '""')}"` : str;
    };

    const header = ['Date', 'Module', 'Prediction', 'Risk Level', 'Confidence (%)', 'Urgency', 'Details'].join(',');
    const rows = diagnoses.map(d => [
      escape(new Date(d.createdAt).toLocaleDateString('en-IN')),
      escape(TYPE_LABELS[d.type] || d.type),
      escape(d.result?.prediction),
      escape(d.result?.riskLevel),
      escape(d.result?.confidence),
      escape(d.result?.urgency || ''),
      escape((d.result?.details || '').substring(0, 200)),
    ].join(','));

    const csv = [header, ...rows].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="mediai-history-${Date.now()}.csv"`);
    res.send(csv);
  } catch (err) {
    res.status(500).json({ success: false, message: 'CSV export failed' });
  }
});

module.exports = router;
