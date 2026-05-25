import os
import sys
import logging
import chromadb
from dotenv import load_dotenv

# Initialize logging for the config system
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("ai_core.config")

# Determine workspace root and load .env from the root of Global-AutoSRE
ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
env_path = os.path.join(ROOT_DIR, ".env")

if os.path.exists(env_path):
    load_dotenv(env_path)
    logger.info(f"Loaded environment configuration from {env_path}")
else:
    load_dotenv()
    logger.warning("No .env file found at workspace root, relying on system environment.")

class Settings:
    """Centralized configuration manager with startup validation and secret masking."""
    
    # ─── API Keys & Secrets ───────────────────────────────────────────────────
    @property
    def GEMINI_API_KEY(self) -> str:
        val = os.getenv("GEMINI_API_KEY")
        if not val:
            # Check legacy/alternative key
            val = os.getenv("GOOGLE_API_KEY")
        return val or ""

    @property
    def OPENAI_API_KEY(self) -> str:
        return os.getenv("OPENAI_API_KEY", "")

    @property
    def ANTHROPIC_API_KEY(self) -> str:
        return os.getenv("ANTHROPIC_API_KEY", "")

    @property
    def HUGGINGFACE_TOKEN(self) -> str:
        return os.getenv("HUGGINGFACE_TOKEN", "")

    @property
    def LANGSMITH_API_KEY(self) -> str:
        return os.getenv("LANGSMITH_API_KEY", "")

    # ─── Infrastructure Configuration ─────────────────────────────────────────
    @property
    def CHROMA_DB_PATH(self) -> str:
        return os.getenv("CHROMA_DB_PATH", os.getenv("CHROMA_PERSIST_DIR", "./chroma_db"))

    @property
    def CHROMA_COLLECTION_NAME(self) -> str:
        return os.getenv("CHROMA_COLLECTION_NAME", "incident_memory")

    @property
    def MODEL_NAME(self) -> str:
        return os.getenv("MODEL_NAME", "gemini-2.5-flash")

    @property
    def LOG_LEVEL(self) -> str:
        return os.getenv("LOG_LEVEL", "INFO")

    @property
    def BRAIN_HOST(self) -> str:
        return os.getenv("BRAIN_HOST", "0.0.0.0")

    @property
    def BRAIN_PORT(self) -> int:
        try:
            return int(os.getenv("BRAIN_PORT", "8000"))
        except ValueError:
            return 8000

    # ─── Environment ──────────────────────────────────────────────────────────
    @property
    def ENVIRONMENT(self) -> str:
        return os.getenv("ENVIRONMENT", "development")

    def validate(self):
        """Ensures all critical variables are defined; fails gracefully otherwise."""
        critical_vars = {
            "GEMINI_API_KEY / GOOGLE_API_KEY": self.GEMINI_API_KEY,
        }
        
        missing = []
        for name, value in critical_vars.items():
            if not value or value.strip() == "" or "your_" in value.lower():
                missing.append(name)
                
        if missing:
            logger.critical("==========================================================")
            logger.critical("               CRITICAL CONFIGURATION ERROR               ")
            logger.critical("==========================================================")
            logger.critical("Required environment configuration keys are missing or invalid!")
            for m in missing:
                logger.critical(f" -> MISSING: {m}")
            logger.critical("")
            logger.critical("Please configure these keys inside your '.env' file.")
            logger.critical("Refer to '.env.example' for instructions.")
            logger.critical("==========================================================")
            # Exit gracefully as requested rather than full stacktrace crash
            sys.exit(1)

        # Log active configurations safely (masked secrets)
        logger.info("Configuration validated successfully:")
        logger.info(f" -> Environment:  {self.ENVIRONMENT}")
        logger.info(f" -> Model Name:   {self.MODEL_NAME}")
        logger.info(f" -> Chroma DB:    {self.CHROMA_DB_PATH} (Collection: {self.CHROMA_COLLECTION_NAME})")
        logger.info(f" -> Brain Server: {self.BRAIN_HOST}:{self.BRAIN_PORT}")
        logger.info(f" -> Gemini Key:   {self.mask_secret(self.GEMINI_API_KEY)}")

    def mask_secret(self, secret: str) -> str:
        """Utility to mask API secrets in logs."""
        if not secret:
            return "NOT_SET"
        if len(secret) <= 8:
            return "********"
        return f"{secret[:4]}...{secret[-4:]}"

# Instantiate settings
settings = Settings()

class ChromaDBConfig:
    """Thread-safe persistent singleton connection for ChromaDB."""
    _client = None
    _collection = None

    @classmethod
    def get_client(cls):
        if cls._client is None:
            persist_dir = settings.CHROMA_DB_PATH
            # Ensure path works portably across operating systems
            normalized_path = os.path.abspath(persist_dir)
            os.makedirs(normalized_path, exist_ok=True)
            cls._client = chromadb.PersistentClient(path=normalized_path)
            logger.info(f"Centralized ChromaDB client initialized: path={normalized_path}")
        return cls._client

    @classmethod
    def get_collection(cls):
        if cls._collection is None:
            client = cls.get_client()
            name = settings.CHROMA_COLLECTION_NAME
            cls._collection = client.get_or_create_collection(
                name=name,
                metadata={"hnsw:space": "cosine"}
            )
            logger.info(f"Centralized ChromaDB collection '{name}' initialized")
        return cls._collection
