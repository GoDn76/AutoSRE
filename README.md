# 🚑 AutoSRE - Autonomous API Healing Platform

AutoSRE is an advanced **Autonomous Site Reliability Engineering (SRE)** platform designed to detect, diagnose, and automatically remediate failures in microservice-based systems.

By combining **deterministic observability**, **generative AI**, and **machine learning**, AutoSRE acts as an automated **Level 1 / Level 2 SRE responder**, enabling self-healing infrastructure with minimal human intervention.

---

# 🌟 Features

## Zero-Touch Auto-Remediation

AutoSRE automatically:

- Patch source code bugs
- Restart unhealthy containers
- Scale databases and services
- Flush caches
- Recover from configuration drift

All actions are driven by real-time logs, stack traces, and metrics.

---

## Dual-Plane Architecture

### ⚙️ Control Plane (Java / Spring Boot)

Responsible for:

- Service orchestration
- Docker container management
- Safety policy enforcement
- Synthetic traffic verification
- Applying code patches

Runs on:

```
Port 8080
```

---

### 🧠 Intelligence Plane (Python / FastAPI)

Contains the AI brain:

- LangGraph repair loops
- Gemini-based Root Cause Analysis (RCA)
- ML anomaly detection
- Retrieval-Augmented Memory (RAG)
- Confidence scoring

Runs on:

```
Port 8000
```

---

## Predictive Anomaly Detection

Uses Scikit-Learn models:

- Isolation Forest
- Linear Regression

to proactively detect:

- Memory leaks
- CPU spikes
- Slow-burn degradation
- Future failures before outages occur

---

## Episodic Memory (RAG)

Powered by **ChromaDB**.

Stores:

- Historical incidents
- Previous fixes
- Success rates
- Decision confidence

This enables AutoSRE to continuously learn from past outages.

---

## AST-Validated Code Surgeon

LLM-generated patches are validated using Python's Abstract Syntax Tree (AST) parser before deployment, ensuring syntactic correctness and reducing bad repairs.

---

## Built-In Chaos Engineering

AutoSRE ships with intentionally vulnerable microservices for testing and demonstrations.

---

# 🏗 Architecture

```
                +---------------------------+
                |       Prometheus          |
                +------------+--------------+
                             |
                             v
+------------------------------------------------------+
|                Control Plane (Java)                  |
|------------------------------------------------------|
| CrashWatcher                                          |
| Policy Engine                                         |
| Healing Executor                                      |
| Ghost Traffic Verifier                                |
+----------------------+-------------------------------+
                       |
                       | Analyze Failure
                       v
+------------------------------------------------------+
|             Intelligence Plane (Python)              |
|------------------------------------------------------|
| RAG Memory (ChromaDB)                                |
| RCA Engine (Gemini)                                  |
| LangGraph Doctor → Router → Surgeon → Validator      |
| ML Anomaly Detection                                 |
+----------------------+-------------------------------+
                       |
                       | Repair Decision
                       v
+------------------------------------------------------+
|                 Victim Microservices                 |
+------------------------------------------------------+
```

---

# 📁 Project Structure

```text
godn76-autosre/
│
├── bootstrap.sh
│
├── Global-AutoSRE/
│   ├── agents/
│   ├── ml/
│   └── main.py
│
├── Local-AutoSRE/
│   ├── src/main/java/
│   │   ├── watcher/
│   │   ├── executor/
│   │   ├── policy/
│   │   └── verifier/
│   └── pom.xml
│
└── VICTIMS/
    ├── victim-python/
    ├── victim-node/
    ├── victim-memory-leak/
    ├── victim-config-drift/
    └── victim-unfixable/
```

---

# 🔄 Auto-Healing Workflow

## 1. Detect

`CrashWatcher` continuously monitors Docker logs for:

- Exception
- Error
- Traceback

---

## 2. Analyze

AutoSRE bundles:

- Stack traces
- Recent logs
- Prometheus metrics

and sends them to the Intelligence Plane.

---

## 3. Diagnose & Decide

The AI brain:

1. Queries historical incidents from ChromaDB.
2. Performs root cause analysis.
3. Determines the appropriate action.

Possible actions:

- `CODE_FIX`
- `RESTART`
- `SCALE`
- `CACHE_FLUSH`
- `NO_ACTION`

---

## 4. Repair

If the failure is code-related:

```
Doctor Node
      ↓
Router Node
      ↓
Surgeon Node
      ↓
Validator Node
```

The Validator checks the generated patch using AST before approval.

---

## 5. Execute

The Control Plane:

- Applies the patch
- Updates host files
- Restarts containers

using Docker commands.

---

## 6. Verify & Learn

`GhostTrafficVerifier` sends synthetic requests to verify service health.

Results are fed back into ChromaDB to improve future decision-making.

---

# 🧪 Chaos Testing Environment

The platform includes several deliberately broken services.

## victim-python

Produces:

```python
KeyError
```

---

## victim-node

Produces:

```javascript
TypeError
```

---

## victim-memory-leak

Simulates:

- Memory exhaustion
- Gradual degradation

---

## victim-config-drift

Simulates:

- Invalid configurations
- Misaligned environments

---

## victim-unfixable

Represents severe failures such as:

- Database integrity violations
- Corrupted state

These require human intervention.

---

# 🚀 Getting Started

## Prerequisites

### Docker & Docker Compose

Required for:

- Victim services
- Prometheus
- Intelligence Plane

---

### Java 21+

Required for:

- Spring Boot Control Plane

---

### Python 3.10+

Required for:

- FastAPI
- LangGraph
- ML models

---

### Node.js (Optional)

Useful if a frontend UI is added later.

---

# ⚙ Configuration

Navigate to:

```bash
Global-AutoSRE/
```

Copy the environment file:

```bash
cp .env.example .env
```

Add your Gemini API key:

```env
GEMINI_API_KEY=your_gemini_api_key_here
```

---

# ▶ Startup

Make the bootstrap script executable:

```bash
chmod +x bootstrap.sh
```

Run:

```bash
./bootstrap.sh
```

The script automatically:

- Verifies dependencies
- Checks port availability
- Builds Spring Boot
- Starts Docker containers
- Launches background services

---

# 🔌 Port Mapping

| Port | Service | Description |
|--------|---------|-------------|
| 8080 | Spring Boot Control Plane | Main orchestrator API |
| 8000 | Python Intelligence Plane | AI APIs and ML models |
| 9090 | Prometheus | Metrics and observability |
| 8001-8005 | Chaos Victims | Vulnerable microservices |

---

# 🛑 Stopping AutoSRE

Find the Spring Boot process:

```bash
ps aux | grep Local-AutoSRE
```

Terminate it:

```bash
kill <PID>
```

Stop Docker services:

```bash
docker compose -f VICTIMS/docker-compose.yml down
```

```bash
docker compose -f Global-AutoSRE/docker-compose.yml down
```

---

# 🛡 Safety & Policy Engine

AutoSRE contains built-in guardrails to avoid unstable behavior.

## Rate Limiting

Repeated crashes are throttled to prevent repair loops.

---

## Maximum Restart Count

Services may be restarted at most:

```text
3 times per policy window
```

---

## Execution Modes

### AUTO

Fully autonomous healing.

```text
Detect → Diagnose → Repair → Verify
```

---

### MANUAL

Human approval is required before execution.

---

### OBSERVABILITY_ONLY

AutoSRE acts solely as an advisor.

No actions are performed automatically.

---

# 🧠 Technology Stack

## Control Plane

- Java 21
- Spring Boot
- Maven
- Docker

---

## Intelligence Plane

- Python 3.10+
- FastAPI
- LangGraph
- Google Gemini
- ChromaDB
- Scikit-Learn

---

## Observability

- Prometheus

---

## Containerization

- Docker
- Docker Compose

---

## Machine Learning

- Isolation Forest
- Linear Regression

---

# 🎯 Vision

AutoSRE aims to transform traditional monitoring systems into autonomous reliability platforms that can:

- Detect failures
- Understand root causes
- Repair systems
- Verify recovery
- Learn from every incident

ultimately enabling **self-healing microservice infrastructures**.

---

## License

MIT License

---

**AutoSRE — Your Autonomous SRE Engineer.**
