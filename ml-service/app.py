"""
MediAI — Flask ML Microservice
Serves trained TensorFlow models for image-based disease detection.
Runs on port 5001. Called by Node.js backend.
Falls back gracefully when models are not yet trained.
"""

import os
os.environ["TF_USE_LEGACY_KERAS"] = "1"
os.environ["TF_ENABLE_ONEDNN_OPTS"] = "0"
from flask import Flask, request, jsonify
from flask_cors import CORS
import numpy as np
from PIL import Image
import io
import logging
import time

# ── App setup ──────────────────────────────────────────────────
app = Flask(__name__)
CORS(app, origins=["http://localhost:5000"])

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
log = logging.getLogger(__name__)

# ── Model registry ─────────────────────────────────────────────
models   = {}          # loaded keras models
tf_ready = False       # whether tensorflow imported successfully

MODEL_CONFIG = {
    "tb": {
        "filename":   "tb_model.h5",
        "input_size": (224, 224),
        "labels":     {0: "Normal", 1: "TB Positive"},
        "threshold":  0.5,
    },
    "pneumonia": {
        "filename":   "pneumonia_model.h5",
        "input_size": (224, 224),
        "labels":     {0: "Normal", 1: "Pneumonia"},
        "threshold":  0.5,
    },
    "malaria": {
        "filename":   "malaria_model.h5",
        "input_size": (128, 128),
        "labels":     {0: "Uninfected", 1: "Parasitized"},
        "threshold":  0.5,
    },
}

# ── Model loading ──────────────────────────────────────────────
def load_models():
    global tf_ready
    try:
        import tensorflow as tf
        tf.get_logger().setLevel("ERROR")
        tf_ready = True
        log.info(f"TensorFlow {tf.__version__} loaded")
    except ImportError:
        log.warning("TensorFlow not installed — ML inference unavailable")
        return

    model_dir = os.path.join(os.path.dirname(__file__), "models")
    os.makedirs(model_dir, exist_ok=True)

    for disease, cfg in MODEL_CONFIG.items():
        model_path = os.path.join(model_dir, cfg["filename"])
        if os.path.exists(model_path):
            try:
                import tf_keras
                models[disease] = tf_keras.models.load_model(
                    model_path,
                    compile=False
                )
                log.info(f"✅ {disease.upper()} model loaded from {cfg['filename']}")
            except Exception as e:
                log.error(f"❌ Failed to load {disease} model: {e}")
        else:
            log.warning(f"⚠️  {disease.upper()} model not found at {model_path}")

# ── Image preprocessing ────────────────────────────────────────
def preprocess_image(file_storage, target_size):
    """
    Load image from Flask file storage, resize, normalise to [0,1].
    Returns numpy array of shape (1, H, W, 3).
    """
    raw = file_storage.read()
    img = Image.open(io.BytesIO(raw)).convert("RGB")
    img = img.resize(target_size, Image.LANCZOS)
    arr = np.array(img, dtype=np.float32) / 255.0
    return np.expand_dims(arr, axis=0)

# ── Prediction helper ──────────────────────────────────────────
def run_prediction(disease):
    """
    Common prediction logic for all disease endpoints.
    Returns Flask JSON response.
    """
    if disease not in models:
        return jsonify({
            "error": f"{disease.upper()} model not loaded. "
                     f"Run the training notebook and place "
                     f"{MODEL_CONFIG[disease]['filename']} in ml-service/models/"
        }), 503

    if "image" not in request.files:
        return jsonify({"error": "No image file in request (field name must be 'image')"}), 400

    cfg = MODEL_CONFIG[disease]

    try:
        t0 = time.time()
        img = preprocess_image(request.files["image"], cfg["input_size"])

        preds = models[disease].predict(img, verbose=0)  # shape: (1, num_classes)
        elapsed = round((time.time() - t0) * 1000)

        # Handle both binary (1 output) and categorical (2 outputs) models
        if preds.shape[-1] == 1:
            prob_positive = float(preds[0][0])
            class_idx = 1 if prob_positive >= cfg["threshold"] else 0
            confidence = prob_positive if class_idx == 1 else (1 - prob_positive)
        else:
            class_idx   = int(np.argmax(preds[0]))
            confidence  = float(preds[0][class_idx])

        label      = cfg["labels"][class_idx]
        confidence_pct = round(confidence * 100, 2)

        log.info(f"{disease.upper()} prediction: {label} ({confidence_pct}%) in {elapsed}ms")

        return jsonify({
            "result":     label,
            "confidence": confidence_pct,
            "class_idx":  class_idx,
            "all_probs":  [round(float(p), 4) for p in preds[0]],
            "latency_ms": elapsed,
        })

    except Exception as e:
        log.error(f"{disease} prediction error: {e}")
        return jsonify({"error": f"Prediction failed: {str(e)}"}), 500

# ── Routes ─────────────────────────────────────────────────────

@app.route("/health", methods=["GET"])
def health():
    """Health check — used by Node.js to verify service is alive."""
    return jsonify({
        "status":        "running",
        "tf_available":  tf_ready,
        "models_loaded": list(models.keys()),
        "models_missing": [
            d for d in MODEL_CONFIG
            if d not in models
        ],
    })

@app.route("/predict/tb", methods=["POST"])
def predict_tb():
    """
    TB Detection — expects chest X-ray (JPEG/PNG).
    Returns: Normal | TB Positive
    """
    return run_prediction("tb")

@app.route("/predict/pneumonia", methods=["POST"])
def predict_pneumonia():
    """
    Pneumonia Detection — expects chest X-ray (JPEG/PNG).
    Returns: Normal | Pneumonia
    """
    return run_prediction("pneumonia")

@app.route("/predict/malaria", methods=["POST"])
def predict_malaria():
    """
    Malaria Detection — expects blood smear cell image (JPEG/PNG).
    Returns: Uninfected | Parasitized
    """
    return run_prediction("malaria")

@app.route("/models", methods=["GET"])
def list_models():
    """List all models and their configuration."""
    result = {}
    for disease, cfg in MODEL_CONFIG.items():
        result[disease] = {
            "loaded":     disease in models,
            "filename":   cfg["filename"],
            "input_size": list(cfg["input_size"]),
            "labels":     cfg["labels"],
        }
    return jsonify(result)

# ── Startup ────────────────────────────────────────────────────
if __name__ == "__main__":
    log.info("Starting MediAI Flask ML Service...")
    load_models()
    loaded = list(models.keys())
    log.info(f"Models loaded: {loaded if loaded else 'none (will use Gemini Vision fallback)'}")
    log.info("Flask ML service running on http://localhost:5001")
    app.run(host="0.0.0.0", port=5001, debug=False)
