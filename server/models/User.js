const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters'],
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false,
  },
  role: {
    type: String,
    enum: ['patient', 'doctor'],
    default: 'patient',
  },
  profile: {
    age:         { type: Number, min: 1, max: 120 },
    gender:      { type: String, enum: ['Male', 'Female', 'Other'] },
    bloodGroup:  { type: String, enum: ['A+','A-','B+','B-','O+','O-','AB+','AB-'] },
    weight:      { type: Number, min: 1 },   // kg
    height:      { type: Number, min: 1 },   // cm
    phone:       { type: String, trim: true },
    address:     { type: String, trim: true },
  },
}, { timestamps: true });

// Hash password before save
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Compare entered password with hashed
userSchema.methods.comparePassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

// Virtual: BMI
userSchema.virtual('bmi').get(function () {
  if (!this.profile?.weight || !this.profile?.height) return null;
  const heightM = this.profile.height / 100;
  return parseFloat((this.profile.weight / (heightM * heightM)).toFixed(1));
});

module.exports = mongoose.model('User', userSchema);
