const express = require('express');
const router = express.Router();
const PDFDocument = require('pdfkit');
const path = require('path');
const Diagnosis = require('../models/Diagnosis');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

const TYPE_LABELS = {
  tb:        'Tuberculosis Detection',
  pneumonia: 'Pneumonia Detection',
  malaria:   'Malaria Detection',
  heart:     'Heart Disease Prediction',
  diabetes:  'Diabetes Risk Prediction',
  symptom:   'Symptom Analysis',
};

const RISK_COLORS = {
  Low:    [39, 174, 96],
  Medium: [243, 156, 18],
  High:   [231, 76, 60],
};

// @route  GET /api/report/:id
// @access Private
router.get('/:id', async (req, res) => {
  // Support token via query param for browser tab PDF downloads
  try {
    const jwt  = require('jsonwebtoken');
    const token = req.query.token ||
      (req.headers.authorization?.startsWith('Bearer ')
        ? req.headers.authorization.split(' ')[1] : null);

    if (!token) return res.status(401).json({ success: false, message: 'Not authorized, no token' });

    let userId;
    try {
      userId = jwt.verify(token, process.env.JWT_SECRET).id;
    } catch {
      return res.status(401).json({ success: false, message: 'Invalid or expired token' });
    }

    const authUser = await User.findById(userId);
    if (!authUser) return res.status(401).json({ success: false, message: 'User not found' });
    req.user = authUser;
  } catch (authErr) {
    return res.status(401).json({ success: false, message: 'Authentication failed' });
  }
  try {
    const diagnosis = await Diagnosis.findOne({ _id: req.params.id, userId: req.user._id });
    if (!diagnosis) {
      return res.status(404).json({ success: false, message: 'Diagnosis not found' });
    }

    const user = await User.findById(req.user._id);
    const doc = new PDFDocument({ margin: 50, size: 'A4' });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="report-${diagnosis._id}.pdf"`);
    doc.pipe(res);

    const PRIMARY = [27, 58, 107];
    const ACCENT  = [37, 99, 235];

    // ── Header banner ──
    doc.rect(0, 0, doc.page.width, 80).fill(PRIMARY);
    doc.fillColor('white').fontSize(22).font('Helvetica-Bold')
      .text('Arogya Sarthi — Medical Diagnosis Report', 50, 25);
    doc.fontSize(11).font('Helvetica')
      .text(`Generated on ${new Date().toLocaleDateString('en-IN', { dateStyle: 'long' })}`, 50, 55);
    doc.fillColor('black');

    // ── Patient info ──
    doc.moveDown(2);
    doc.fontSize(14).font('Helvetica-Bold').fillColor(PRIMARY).text('Patient Information');
    doc.moveDown(0.3);
    doc.rect(50, doc.y, doc.page.width - 100, 1).fill([220, 220, 220]);
    doc.moveDown(0.5);
    doc.fillColor('black').fontSize(11).font('Helvetica');

    const bmi = user.bmi;
    const info = [
      ['Name',        user.name],
      ['Email',       user.email],
      ['Role',        user.role],
      ['Age',         user.profile?.age    ? `${user.profile.age} years`           : 'N/A'],
      ['Gender',      user.profile?.gender || 'N/A'],
      ['Blood Group', user.profile?.bloodGroup || 'N/A'],
      ['Weight',      user.profile?.weight ? `${user.profile.weight} kg`           : 'N/A'],
      ['Height',      user.profile?.height ? `${user.profile.height} cm`           : 'N/A'],
      ['BMI',         bmi                  ? `${bmi} (${bmiCategory(bmi)})`        : 'N/A'],
    ];

    info.forEach(([label, value]) => {
      doc.font('Helvetica-Bold').text(`${label}:  `, { continued: true }).font('Helvetica').text(value);
    });

    // ── Diagnosis summary ──
    doc.moveDown(1);
    doc.fontSize(14).font('Helvetica-Bold').fillColor(PRIMARY).text('Diagnosis Summary');
    doc.moveDown(0.3);
    doc.rect(50, doc.y, doc.page.width - 100, 1).fill([220, 220, 220]);
    doc.moveDown(0.5);
    doc.fillColor('black').fontSize(11).font('Helvetica');

    const r = diagnosis.result;
    const riskColor = RISK_COLORS[r.riskLevel] || [100, 100, 100];

    doc.font('Helvetica-Bold').text('Disease Module:  ', { continued: true }).font('Helvetica').text(TYPE_LABELS[diagnosis.type] || diagnosis.type);
    doc.font('Helvetica-Bold').text('Prediction:  ',     { continued: true }).font('Helvetica').text(r.prediction || 'N/A');
    doc.font('Helvetica-Bold').text('Confidence:  ',     { continued: true }).font('Helvetica').text(r.confidence ? `${r.confidence}%` : 'N/A');

    // Risk level badge
    doc.font('Helvetica-Bold').text('Risk Level:  ', { continued: true });
    doc.fillColor(riskColor).font('Helvetica-Bold').text(r.riskLevel || 'N/A');
    doc.fillColor('black');

    if (r.urgency) {
      doc.font('Helvetica-Bold').text('Urgency:  ', { continued: true }).font('Helvetica').text(r.urgency);
    }

    doc.font('Helvetica-Bold').text('Date:  ', { continued: true })
      .font('Helvetica').text(new Date(diagnosis.createdAt).toLocaleString('en-IN'));

    // ── Clinical details ──
    if (r.details) {
      doc.moveDown(1);
      doc.fontSize(14).font('Helvetica-Bold').fillColor(PRIMARY).text('Clinical Assessment');
      doc.moveDown(0.3);
      doc.rect(50, doc.y, doc.page.width - 100, 1).fill([220, 220, 220]);
      doc.moveDown(0.5);
      doc.fillColor('black').fontSize(11).font('Helvetica').text(r.details, { align: 'justify' });
    }

    // ── Possible conditions ──
    if (r.conditions?.length) {
      doc.moveDown(1);
      doc.fontSize(14).font('Helvetica-Bold').fillColor(PRIMARY).text('Possible Conditions');
      doc.moveDown(0.3);
      doc.rect(50, doc.y, doc.page.width - 100, 1).fill([220, 220, 220]);
      doc.moveDown(0.5);
      doc.fillColor('black').fontSize(11).font('Helvetica');
      r.conditions.forEach((c, i) => doc.text(`${i + 1}. ${c}`));
    }

    // ── Recommendations ──
    if (r.recommendations?.length) {
      doc.moveDown(1);
      doc.fontSize(14).font('Helvetica-Bold').fillColor(PRIMARY).text('Clinical Recommendations');
      doc.moveDown(0.3);
      doc.rect(50, doc.y, doc.page.width - 100, 1).fill([220, 220, 220]);
      doc.moveDown(0.5);
      doc.fillColor('black').fontSize(11).font('Helvetica');
      r.recommendations.forEach((rec, i) => doc.text(`${i + 1}. ${rec}`));
    }

    // ── Lifestyle advice ──
    if (r.lifestyle?.length) {
      doc.moveDown(1);
      doc.fontSize(14).font('Helvetica-Bold').fillColor(PRIMARY).text('Lifestyle Recommendations');
      doc.moveDown(0.3);
      doc.rect(50, doc.y, doc.page.width - 100, 1).fill([220, 220, 220]);
      doc.moveDown(0.5);
      doc.fillColor('black').fontSize(11).font('Helvetica');
      r.lifestyle.forEach((l, i) => doc.text(`${i + 1}. ${l}`));
    }

    // ── Disclaimer footer ──
    doc.moveDown(2);
    doc.rect(50, doc.y, doc.page.width - 100, 80).fill([255, 243, 205]);
    doc.moveDown(0.3);
    doc.fontSize(10).font('Helvetica-Bold').fillColor([146, 64, 14])
      .text('⚠  Medical Disclaimer', 60, doc.y - 65);
    doc.fontSize(9).font('Helvetica').fillColor([120, 53, 15])
      .text(
        'This report is generated by an AI system and is for informational purposes only. ' +
        'It does NOT constitute a medical diagnosis. Always consult a qualified healthcare professional ' +
        'before making any medical decisions. In an emergency, call your local emergency services immediately.',
        60, doc.y - 50, { width: doc.page.width - 120 }
      );

    doc.end();
  } catch (err) {
    console.error('Report generation error:', err.message);
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: 'Failed to generate report' });
    }
  }
});

function bmiCategory(bmi) {
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25)   return 'Normal';
  if (bmi < 30)   return 'Overweight';
  return 'Obese';
}

module.exports = router;
