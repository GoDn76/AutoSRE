import logging
import chromadb
from chromadb.utils import embedding_functions

logger = logging.getLogger("rag_memory")

class RAGMemory:
    def __init__(self, persist_directory="./chroma_db"):
        try:
            from ml.config import ChromaDBConfig
            self.client = ChromaDBConfig.get_client()
            logger.info("RAGMemory successfully resolved central ChromaDBConfig singleton client.")
        except Exception as e:
            logger.warning(f"RAGMemory fell back to direct PersistentClient instantiation: {str(e)}")
            self.client = chromadb.PersistentClient(path=persist_directory)

        self.ef = embedding_functions.DefaultEmbeddingFunction()
        
        # Get or create a collection for incidents
        self.collection = self.client.get_or_create_collection(
            name="incident_memory",
            embedding_function=self.ef
        )
        
    def store_incident(self, incident_id: str, error_type: str, stack_trace: str, root_cause: str, fixed_code: str):
        """Stores a successfully resolved incident in the Vector DB."""
        document = f"Error Type: {error_type}\nStack Trace: {stack_trace}\nRoot Cause: {root_cause}"
        metadata = {
            "incident_id": incident_id,
            "error_type": error_type,
            "fixed_code": fixed_code
        }
        
        self.collection.add(
            documents=[document],
            metadatas=[metadata],
            ids=[incident_id]
        )
        print(f"[RAG] Stored incident {incident_id} in memory.")
        
    def query_similar_incident(self, error_type: str, stack_trace: str, n_results: int = 1):
        """Queries the Vector DB for similar past incidents to aid the Doctor."""
        query_text = f"Error Type: {error_type}\nStack Trace: {stack_trace}"
        
        results = self.collection.query(
            query_texts=[query_text],
            n_results=n_results
        )
        
        if results['documents'] and len(results['documents'][0]) > 0:
            print(f"[RAG] Found a similar past incident.")
            return {
                "past_incident": results['documents'][0][0],
                "past_fix": results['metadatas'][0][0].get('fixed_code', '')
            }
        
        print("[RAG] No similar past incidents found.")
        return None
