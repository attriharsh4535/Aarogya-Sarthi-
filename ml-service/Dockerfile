# ── Python Flask ML Service ───────────────────────────────────
FROM python:3.10-slim

WORKDIR /app

# Install dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy source
COPY . .

# Models directory (mount at runtime or COPY .h5 files here)
RUN mkdir -p models

EXPOSE 5001

CMD ["python", "app.py"]
