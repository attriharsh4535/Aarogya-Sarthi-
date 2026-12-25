const mongoose = require('mongoose');

const diagnosisSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  type: {
    type: String,
    enum: ['tb', 'pneumonia', 'malaria', 'heart', 'diabetes', 'symptom'],
    required: true,
  },
  inputData: {
    type: mongoose.Schema.Types.Mixed,  // form values for heart/diabetes/symptom
    default: null,
  },
  imagePath: {
    type: String,
    default: null,
  },
  result: {
    prediction:      { type: String, required: true },
    confidence:      { type: Number, min: 0, max: 100 },
    riskLevel:       { type: String, enum: ['Low', 'Medium', 'High'] },
    conditions:      [{ type: String }],
    recommendations: [{ type: String }],
    lifestyle:       [{ type: String }],
    details:         { type: String },
    urgency:         { type: String, enum: ['Self-care', 'See a Doctor', 'Emergency', null] },
  },
}, { timestamps: true });

// Index for fast user-based history queries
diagnosisSchema.index({ userId: 1, createdAt: -1 });
diagnosisSchema.index({ userId: 1, type: 1 });

module.exports = mongoose.model('Diagnosis', diagnosisSchema);
