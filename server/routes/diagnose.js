const express  = require('express');
const router   = express.Router();
const multer   = require('multer');
const path     = require('path');
const fs       = require('fs');
const { protect }                              = require('../middleware/auth');
const { imageDiagnose, formDiagnose, symptomCheck } = require('../controllers/diagnoseController');

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

// Multer config
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename:    (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits:     { fileSize: 5 * 1024 * 1024 },   // 5 MB
  fileFilter: (req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png'];
    const ext     = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', 'Only JPEG and PNG images are allowed'));
    }
  },
});

// ── Multer error wrapper ──────────────────────────────────────
// Multer throws BEFORE the route handler — we catch it here
const uploadWithErrorHandling = (field) => (req, res, next) => {
  upload.single(field)(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError) {
      const messages = {
        LIMIT_FILE_SIZE:      'Image must be smaller than 5 MB.',
        LIMIT_UNEXPECTED_FILE:'Only JPEG and PNG images are allowed.',
        LIMIT_FILE_COUNT:     'Only one image can be uploaded at a time.',
      };
      return res.status(400).json({
        success: false,
        message: messages[err.code] || `Upload error: ${err.message}`,
      });
    }
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    next();
  });
};

// ── Image routes ──────────────────────────────────────────────
router.post('/tb',        protect, uploadWithErrorHandling('image'), imageDiagnose('tb'));
router.post('/pneumonia', protect, uploadWithErrorHandling('image'), imageDiagnose('pneumonia'));
router.post('/malaria',   protect, uploadWithErrorHandling('image'), imageDiagnose('malaria'));

// ── Form routes ───────────────────────────────────────────────
router.post('/heart',    protect, formDiagnose('heart'));
router.post('/diabetes', protect, formDiagnose('diabetes'));
router.post('/symptoms', protect, symptomCheck);

module.exports = router;
