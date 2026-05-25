import json
import logging
import uuid
from google import genai
from google.genai import types
from ml.config import settings

logger = logging.getLogger("ai_core.rca_engine")

class RCAService:
    def __init__(self):
        # Dynamically load the GEMINI API Key from the centralized config
        api_key = settings.GEMINI_API_KEY
        
        self.client = genai.Client(api_key=api_key)
        
        # We now explicitly command the AI to return strict JSON
        self.system_prompt = """
        You are an elite Site Reliability Engineer (SRE) AI. 
        Analyze application error logs and determine the root cause of a failure.
        
        You MUST respond ONLY with a valid JSON object. Do not include markdown formatting, backticks, or conversational text. 
        Use this exact JSON structure:
        {
          "root_cause_summary": "1-2 sentences explaining exactly what failed based on the logs.",
          "suggested_action": "Choose ONE: RESTART_POD, SCALE_REPLICAS, CLEAR_REDIS_CACHE, or ROLLBACK_DEPLOYMENT",
          "confidence": "HIGH, MEDIUM, or LOW"
        }
        """
        logger.info("RCAService initialized in Strict JSON Mode with settings-based config.")

    async def analyze_incident(self, service_id: str, error_msg: str, stack_trace: str, recent_logs: list) -> dict:
        try:
            logs_formatted = "\n".join(recent_logs)
            user_prompt = f"Service: {service_id}\nError: {error_msg}\nStack: {stack_trace}\nLogs: {logs_formatted}"

            # We pass response_mime_type="application/json" to force the model into JSON mode
            config = types.GenerateContentConfig(
                system_instruction=self.system_prompt,
                temperature=0.1,
                response_mime_type="application/json",
            )

            # Use the model name from the centralized config
            response = await self.client.aio.models.generate_content(
                model=settings.MODEL_NAME,
                contents=user_prompt,
                config=config
            )
            
            # The AI output is now guaranteed to be parseable JSON
            ai_data = json.loads(response.text)
            
            return {
                "service_id": service_id,
                "root_cause_summary": ai_data.get("root_cause_summary", "Unknown"),
                "suggested_action": ai_data.get("suggested_action", "MANUAL_INTERVENTION_REQUIRED"),
                "confidence": ai_data.get("confidence", "LOW")
            }

        except Exception as e:
            logger.error(f"Failed to generate RCA: {str(e)}")
            return {
                "service_id": service_id,
                "root_cause_summary": "Failed to analyze logs via AI.",
                "suggested_action": "MANUAL_INTERVENTION_REQUIRED",
                "confidence": "LOW"
            }
