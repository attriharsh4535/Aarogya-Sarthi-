/**
 * diagnoseController.js
 * Handles all six diagnosis modules:
 *   Image-based: tb, pneumonia, malaria  (Flask ML → Gemini Vision fallback)
 *   Form-based:  heart, diabetes         (Gemini text)
 *   NLP:         symptom                 (Gemini text)
 */

const fs       = require('fs');
const path     = require('path');
const FormData = require('form-data');
const axios    = require('axios');
const Diagnosis = require('../models/Diagnosis');

const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`;
const ML_SERVICE = process.env.ML_SERVICE_URL || 'http://localhost:5001';

// ── Helpers ───────────────────────────────────────────────────

/** Silently delete a file if it exists (cleanup on error). */
function cleanupFile(filePath) {
  try { if (filePath && fs.existsSync(filePath)) fs.unlinkSync(filePath); } catch {}
}

/** Call Gemini text API with one automatic retry on 429 (rate limit). */
async function callGemini(prompt, retries = 3) {
  try {
    const res = await axios.post(GEMINI_URL, {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.3, maxOutputTokens: 2048 },
    });
    return res.data.candidates[0].content.parts[0].text;
  } catch (err) {
    if (err.response?.status === 429 && retries > 0) {
      const waitMs = (4 - retries) * 5000; // 5s, 10s, 15s
      console.log(`Gemini rate limit — waiting ${waitMs/1000}s then retrying...`);
      await new Promise(r => setTimeout(r, waitMs));
      return callGemini(prompt, retries - 1);
    }
    throw err;
  }
}

/** Call Gemini Vision API with base64-encoded image. */
async function callGeminiVision(imagePath, prompt) {
  const imageData = fs.readFileSync(imagePath);
  const base64    = imageData.toString('base64');
  const mimeType  = imagePath.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';

  const res = await axios.post(GEMINI_URL, {
    contents: [{
      parts: [
        { inline_data: { mime_type: mimeType, data: base64 } },
        { text: prompt },
      ],
    }],
    generationConfig: { temperature: 0.2, maxOutputTokens: 2048 },
  });
  return res.data.candidates[0].content.parts[0].text;
}

/** Forward image to Flask ML microservice. */
async function callMLService(endpoint, imagePath) {
  const form = new FormData();
  form.append('image', fs.createReadStream(imagePath));
  const res = await axios.post(`${ML_SERVICE}/predict/${endpoint}`, form, {
    headers: form.getHeaders(),
    timeout: 60000,
  });
  return res.data;
}

/** Parse Gemini JSON response — strip code fences, fall back gracefully. */
function parseGeminiJSON(text) {
  try {
    // Remove markdown code fences
    let cleaned = text
      .replace(/```json\n?/gi, '')
      .replace(/```\n?/g, '')
      .trim();

    // Extract JSON object if surrounded by other text
    const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
    if (jsonMatch) cleaned = jsonMatch[0];

    const parsed = JSON.parse(cleaned);

    // Ensure all required fields exist with fallbacks
    return {
      prediction:      parsed.prediction      || 'Analysis complete',
      confidence:      parsed.confidence      || 70,
      riskLevel:       parsed.riskLevel        || 'Medium',
      conditions:      Array.isArray(parsed.conditions)      ? parsed.conditions      : [parsed.conditions      || 'Consult a doctor'],
      recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [parsed.recommendations || 'Visit a medical professional'],
      lifestyle:       Array.isArray(parsed.lifestyle)       ? parsed.lifestyle       : [parsed.lifestyle       || 'Maintain a healthy lifestyle'],
      details:         parsed.details          || '',
      urgency:         parsed.urgency          || null,
    };
  } catch {
    // Last resort — try to extract fields manually
    const extract = (key) => {
      const match = text.match(new RegExp(`"${key}"\\s*:\\s*"([^"]+)"`));
      return match ? match[1] : null;
    };
    const extractArr = (key) => {
      const match = text.match(new RegExp(`"${key}"\\s*:\\s*\\[([^\\]]+)\\]`));
      if (!match) return null;
      return match[1].match(/"([^"]+)"/g)?.map(s => s.replace(/"/g, '')) || null;
    };
    return {
      prediction:      extract('prediction')      || 'Analysis complete',
      confidence:      parseFloat(text.match(/"confidence"\s*:\s*(\d+)/)?.[1]) || 70,
      riskLevel:       extract('riskLevel')        || 'Medium',
      conditions:      extractArr('conditions')    || ['Please consult a doctor for accurate diagnosis'],
      recommendations: extractArr('recommendations')|| ['Visit a qualified medical professional'],
      lifestyle:       extractArr('lifestyle')     || ['Maintain a healthy lifestyle'],
      details:         extract('details')          || text.substring(0, 300),
      urgency:         extract('urgency')          || null,
    };
  }
}

// ── Image-based diagnosis (TB / Pneumonia / Malaria) ─────────

const imageDiagnose = (diseaseType) => async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'Please upload an image' });
  }

  const imagePath = req.file.path;

  try {
    let mlResult = null;

    // 1. Try Flask ML service first
    try {
      mlResult = await callMLService(diseaseType, imagePath);
    } catch {
      console.log(`Flask ML unavailable for ${diseaseType} — falling back to Gemini Vision`);
    }

    let result;

    if (mlResult?.result) {
      // ML succeeded — build result directly, no Gemini call needed
      const isNormal = mlResult.result.toLowerCase().includes('normal') ||
                       mlResult.result.toLowerCase().includes('uninfected');
      const diseaseNames = { tb: 'Tuberculosis', pneumonia: 'Pneumonia', malaria: 'Malaria' };
      result = {
        prediction:      mlResult.result,
        confidence:      parseFloat(mlResult.confidence) || 85,
        riskLevel:       isNormal ? 'Low' : 'High',
        conditions:      isNormal
          ? ['No significant abnormality detected']
          : [`${diseaseNames[diseaseType]} detected — immediate medical attention advised`],
        recommendations: isNormal
          ? ['Continue regular health checkups', 'Maintain a healthy lifestyle', 'Repeat screening annually']
          : ['Consult a specialist immediately', 'Do not delay treatment', 'Get a full clinical evaluation', 'Inform close contacts if infectious disease suspected'],
        lifestyle:       isNormal
          ? ['Eat a balanced diet', 'Exercise regularly', 'Avoid smoking and alcohol', 'Get adequate sleep']
          : ['Rest and avoid strenuous activity', 'Eat nutritious food to support recovery', 'Stay hydrated', 'Follow doctor prescribed medication strictly'],
        details: isNormal
          ? `AI model analysis shows no signs of ${diseaseNames[diseaseType]}. Confidence: ${mlResult.confidence}%. Regular monitoring is still recommended.`
          : `AI model detected signs of ${diseaseNames[diseaseType]} with ${mlResult.confidence}% confidence. Please seek immediate medical consultation for confirmed diagnosis and treatment.`,
      };
    } else {
      // Fallback: Gemini Vision
      const names = { tb: 'Tuberculosis', pneumonia: 'Pneumonia', malaria: 'Malaria' };
      const prompt = `You are an expert radiologist AI. Analyse this medical image for ${names[diseaseType]}.

Return ONLY valid JSON (no preamble, no markdown):
{
  "prediction": "Detected condition or Normal",
  "confidence": 80,
  "riskLevel": "Low|Medium|High",
  "conditions": ["possible conditions"],
  "recommendations": ["clinical steps"],
  "lifestyle": ["lifestyle tips"],
  "details": "clinical interpretation"
}`;
      const text = await callGeminiVision(imagePath, prompt);
      result = parseGeminiJSON(text);
    }

    const diagnosis = await Diagnosis.create({
      userId:    req.user._id,
      type:      diseaseType,
      imagePath: `/uploads/${path.basename(imagePath)}`,
      result,
    });

    res.json({ success: true, data: diagnosis });

  } catch (err) {
    cleanupFile(imagePath); // remove temp file on failure
    console.error(`${diseaseType} diagnosis error:`, err.message);
    res.status(500).json({ success: false, message: 'Diagnosis failed. Please try again.' });
  }
};

// ── Form-based diagnosis (Heart / Diabetes) ──────────────────

const formDiagnose = (diseaseType) => async (req, res) => {
  const inputData = req.body;
  if (!inputData || Object.keys(inputData).length === 0) {
    return res.status(400).json({ success: false, message: 'Please provide patient data' });
  }

  const prompts = {
    heart: `You are a cardiologist AI. Analyse these cardiac risk parameters:
${JSON.stringify(inputData, null, 2)}

Respond with ONLY a JSON object, no markdown, no backticks. Keep each array to max 3 items. Keep details under 100 words:
{"prediction":"Heart Disease Risk: High/Moderate/Low","confidence":80,"riskLevel":"High","conditions":["condition1","condition2"],"recommendations":["action1","action2","action3"],"lifestyle":["tip1","tip2","tip3"],"details":"brief explanation"}`,
    diabetes: `You are a diabetes specialist AI. Analyse these parameters:
${JSON.stringify(inputData, null, 2)}

Respond with ONLY a JSON object, no markdown, no backticks. Keep each array to max 3 items. Keep details under 100 words:
{"prediction":"Diabetes Risk: High/Moderate/Low","confidence":78,"riskLevel":"High","conditions":["condition1","condition2"],"recommendations":["action1","action2","action3"],"lifestyle":["tip1","tip2","tip3"],"details":"brief explanation"}`,
  };

  try {
    const text   = await callGemini(prompts[diseaseType]);
    const result = parseGeminiJSON(text);

    const diagnosis = await Diagnosis.create({
      userId: req.user._id,
      type:   diseaseType,
      inputData,
      result,
    });

    res.json({ success: true, data: diagnosis });
  } catch (err) {
    console.error(`${diseaseType} error:`, err.message);
    res.status(500).json({ success: false, message: 'Diagnosis failed. Please try again.' });
  }
};

// ── Symptom checker ───────────────────────────────────────────

const symptomCheck = async (req, res) => {
  const { symptoms, age, gender, medicalHistory } = req.body;
  if (!symptoms || symptoms.trim().length === 0) {
    return res.status(400).json({ success: false, message: 'Please describe your symptoms' });
  }

  const prompt = `You are a clinical AI. Analyse these symptoms:
Patient: Age ${age || 'N/A'}, Gender ${gender || 'N/A'}
History: ${medicalHistory || 'None'}
Symptoms: ${symptoms}

Respond with ONLY a JSON object, no markdown, no backticks. Keep each array to max 3 items. Keep details under 100 words:
{"prediction":"Most likely diagnosis","confidence":75,"riskLevel":"Medium","conditions":["condition1","condition2"],"recommendations":["action1","action2","action3"],"lifestyle":["tip1","tip2","tip3"],"details":"brief reasoning","urgency":"Self-care|See a Doctor|Emergency"}`;

  try {
    const text   = await callGemini(prompt);
    const result = parseGeminiJSON(text);

    const diagnosis = await Diagnosis.create({
      userId:    req.user._id,
      type:      'symptom',
      inputData: { symptoms, age, gender, medicalHistory },
      result,
    });

    res.json({ success: true, data: diagnosis });
  } catch (err) {
    console.error('Symptom check error:', err.message);
    res.status(500).json({ success: false, message: 'Analysis failed. Please try again.' });
  }
};

module.exports = { imageDiagnose, formDiagnose, symptomCheck };
