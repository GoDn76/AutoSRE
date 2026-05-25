# AutoSRE Python Intelligence Plane

The Autonomous API Healing Platform Intelligence Plane contains the AI models, log analysis engines, episodic memory stores, and LangGraph repair agents that power autonomic SRE loops.

---

## ⚙️ Configuration & Environment Variables

All configuration and secrets are dynamically loaded from environment variables using `python-dotenv`. A centralized Settings class in `ml/config.py` manages loading, defaults, masking, and validation.

### Environment Variable Guide

| Variable Name | Required | Default Value | Description |
| :--- | :---: | :--- | :--- |
| `GEMINI_API_KEY` | **Yes** | *None* | The main Gemini API key for RCAService and LangGraph. Fallback is `GOOGLE_API_KEY`. |
| `MODEL_NAME` | No | `gemini-2.5-flash` | The specific Google GenAI model to use. |
| `CHROMA_DB_PATH` | No | `./chroma_db` | Path to persistent ChromaDB files. Fallback is `CHROMA_PERSIST_DIR`. |
| `CHROMA_COLLECTION_NAME`| No | `incident_memory` | Name of the vector database collection. |
| `ENVIRONMENT` | No | `development` | Active deployment stage (`development`, `production`). |
| `LOG_LEVEL` | No | `INFO` | Level of logging output (`DEBUG`, `INFO`, `WARNING`, `ERROR`). |
| `BRAIN_HOST` | No | `0.0.0.0` | Bind IP host for FastAPI brain service. |
| `BRAIN_PORT` | No | `8000` | Bind port for FastAPI brain service. |

---

## 🚀 Setup & Startup Instructions

### 1. Local Development (Windows & Linux)

Ensure you have Python 3.10+ installed.

#### Step A: Configure Environment
Copy `.env.example` to `.env` in the root of `Global-AutoSRE`:
```bash
cp .env.example .env
```
Edit the `.env` file and input your API keys:
```ini
GEMINI_API_KEY=your_gemini_api_key_here
```

#### Step B: Install Dependencies
Create a virtual environment and install dependencies:
```bash
# Create Virtual Env
python -m venv venv

# Activate (Windows PowerShell)
.\venv\Scripts\Activate.ps1

# Activate (Linux / macOS / Git Bash)
source venv/bin/activate

# Install requirements
pip install -r requirements.txt
```

#### Step C: Start the FastAPI Server
Run `uvicorn` to start the brain locally on port `8000`:
```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```
On startup, the server validates your configuration and masks all secrets.

---

### 2. Docker & Containerized Startup

The Intelligence Plane is fully containerized and easily deployed using Docker.

#### Step A: Build the Docker Image
```bash
docker build -t autosre-python-brain .
```

#### Step B: Run the Container
```bash
docker run -d \
  -p 8000:8000 \
  --env-file .env \
  -v "$(pwd)/chroma_db:/app/chroma_db" \
  --name python-brain \
  autosre-python-brain
```

#### Step C: Using Docker Compose
You can also spin up the Python Brain alongside Prometheus using the provided Docker Compose config:
```bash
docker compose up -d --build
```

---

## 🔒 Security Hardening & Best Practices

- **Zero Hardcoded Secrets**: All API keys, token strings, and database credentials are completely extracted to environment files.
- **Log Masking**: Sensitive keys like `GEMINI_API_KEY` are automatically masked (e.g., `AIza...61-A`) in startup confirmation sequences and traces.
- **Safe Separation**: The `.env` file is excluded from repository version tracking via `.gitignore` to prevent secret leaks, while `.env.example` is fully tracked to facilitate onboarding.
- **Resource Constraints**: Defined strict CPU and Memory container limits in `docker-compose.yml` to prevent runaway memory leaks.
