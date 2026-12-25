import React from 'react';
import { Link } from 'react-router-dom';
import './Landing.css';

const FEATURES = [
  { icon: '🧠', title: 'AI-Powered Analysis',   desc: 'Google Gemini API and custom TensorFlow models provide accurate, evidence-based assessments for 6 disease modules.' },
  { icon: '📤', title: 'Image Detection',        desc: 'Upload chest X-rays or blood smear images. Deep learning models trained on medical datasets analyse them instantly.' },
  { icon: '📋', title: 'Detailed Reports',       desc: 'Every diagnosis generates a downloadable PDF with risk level, clinical recommendations, and lifestyle advice.' },
  { icon: '🔒', title: 'Secure & Private',       desc: 'JWT authentication, bcrypt password hashing, and role-based access control keep your health data safe.' },
  { icon: '📊', title: 'Diagnosis History',      desc: 'All your diagnoses are saved. Filter by type, paginate, and download PDF reports for any past result.' },
  { icon: '🩺', title: 'Doctor Dashboard',       desc: 'Doctors get a dedicated panel to view system stats, all patients, and full diagnosis history across users.' },
];

const MODULES = [
  { emoji: '🫁', name: 'TB Detection',       tech: 'VGG16 CNN + Gemini Vision'   },
  { emoji: '🫀', name: 'Pneumonia Detection', tech: 'ResNet50 CNN + Gemini Vision' },
  { emoji: '🔬', name: 'Malaria Detection',   tech: 'MobileNetV2 + Gemini Vision' },
  { emoji: '❤️',  name: 'Heart Disease',       tech: 'Google Gemini AI'            },
  { emoji: '🩸', name: 'Diabetes Risk',       tech: 'Google Gemini AI'            },
  { emoji: '💬', name: 'Symptom Checker',     tech: 'Gemini NLP (free API)'       },
];

const STEPS = [
  { n: '1', title: 'Create Account',    desc: 'Register as Patient or Doctor — takes 30 seconds' },
  { n: '2', title: 'Choose Module',     desc: 'Select from 6 disease detection modules' },
  { n: '3', title: 'Submit Data',       desc: 'Upload an image or fill a quick clinical form' },
  { n: '4', title: 'Get AI Result',     desc: 'Receive prediction, risk level, and recommendations' },
];

export default function Landing() {
  return (
    <div className="landing">

      {/* ── Hero ────────────────────────────────────────────── */}
      <section className="hero">
        <div className="hero-badge">🏥 Arogya Sarthi</div>
        <h1>Smart Health Screening<br /><span>Powered by AI</span></h1>
        <p>
          Get AI-assisted diagnosis for TB, Pneumonia, Malaria, Heart Disease,
          Diabetes and more — free, fast, and backed by deep learning.
        </p>
        <div className="hero-cta">
          <Link to="/register" className="btn-hero-primary">Get Started Free</Link>
          <Link to="/login"    className="btn-hero-outline">Sign In</Link>
        </div>
      </section>

      {/* ── Trust strip ─────────────────────────────────────── */}
      <div className="trust-strip">
        <div className="trust-item"><span className="ti">✅</span> 100% Free — No credit card</div>
        <div className="trust-item"><span className="ti">🔒</span> JWT + bcrypt security</div>
        <div className="trust-item"><span className="ti">🤖</span> Google Gemini AI</div>
        <div className="trust-item"><span className="ti">📄</span> PDF report download</div>
        <div className="trust-item"><span className="ti">🧬</span> Deep learning models</div>
      </div>

      {/* ── Features ────────────────────────────────────────── */}
      <section className="section">
        <div className="section-label">Why Arogya Sarthi</div>
        <div className="section-title">Everything you need for AI health screening</div>
        <p className="section-sub">
          Built on the MERN stack with a Python Flask ML microservice.
          Designed for students, developers, and healthcare learners.
        </p>
        <div className="features-grid">
          {FEATURES.map((f, i) => (
            <div key={i} className="feature-card">
              <span className="feature-icon">{f.icon}</span>
              <div className="feature-title">{f.title}</div>
              <div className="feature-desc">{f.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Disease Modules ──────────────────────────────────── */}
      <div className="modules-section">
        <div className="modules-inner">
          <div className="section-label">Disease Modules</div>
          <div className="section-title">6 AI-powered diagnosis modules</div>
          <p className="section-sub">
            Image-based modules use deep learning CNNs with automatic Gemini Vision fallback.
            Form-based modules use Google Gemini 1.5 Flash (free API).
          </p>
          <div className="modules-cards">
            {MODULES.map((m, i) => (
              <div key={i} className="module-pill">
                <span className="m-emoji">{m.emoji}</span>
                <div>
                  <div className="m-name">{m.name}</div>
                  <div className="m-tech">{m.tech}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── How it works ─────────────────────────────────────── */}
      <section className="how-section">
        <div className="section-label">How It Works</div>
        <div className="section-title">Diagnosis in 4 simple steps</div>
        <div className="steps-row">
          {STEPS.map(s => (
            <div key={s.n} className="step">
              <div className="step-num">{s.n}</div>
              <div className="step-title">{s.title}</div>
              <div className="step-desc">{s.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Tech Stack ───────────────────────────────────────── */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="section-label">Tech Stack</div>
        <div className="section-title">Built with modern, production-grade tools</div>
        <div className="features-grid" style={{ marginTop: 32 }}>
          {[
            { icon: '⚛️',  title: 'React 18',            desc: 'SPA with React Router v6, Context API, and responsive CSS' },
            { icon: '🟢', title: 'Node.js + Express',    desc: 'REST API with JWT auth, Multer uploads, and PDFKit reports' },
            { icon: '🍃', title: 'MongoDB + Mongoose',   desc: 'NoSQL database with indexed schemas for fast queries' },
            { icon: '🐍', title: 'Python + Flask',       desc: 'ML microservice serving trained TensorFlow .h5 models' },
            { icon: '🧠', title: 'Google Gemini API',    desc: 'Free generative AI for NLP predictions and Vision fallback' },
            { icon: '🔬', title: 'TensorFlow + Keras',   desc: 'VGG16, ResNet50, MobileNetV2 with transfer learning' },
          ].map((f, i) => (
            <div key={i} className="feature-card">
              <span className="feature-icon">{f.icon}</span>
              <div className="feature-title">{f.title}</div>
              <div className="feature-desc">{f.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── CTA ─────────────────────────────────────────────── */}
      <section className="cta-section">
        <h2>Ready to try AI-assisted diagnosis?</h2>
        <p>Create a free account and run your first analysis in under 2 minutes.</p>
        <div className="hero-cta">
          <Link to="/register" className="btn-hero-primary">Create Free Account</Link>
          <Link to="/login"    className="btn-hero-outline">Already have an account</Link>
        </div>
      </section>

      {/* ── Footer ──────────────────────────────────────────── */}
      <footer className="landing-footer">
        <p>
          Arogya Sarthi — AI-Powered Medical Diagnosis System &nbsp;·&nbsp;
          Built with MERN Stack + Python Flask + Google Gemini &nbsp;·&nbsp;
          Academic Project 2024–25
        </p>
        <p style={{ marginTop: 8 }}>
          ⚠️ For educational purposes only. Not a substitute for professional medical advice.
        </p>
      </footer>

    </div>
  );
}
