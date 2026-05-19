from typing import TypedDict, Annotated, List
from pydantic import BaseModel

class IncidentPayload(BaseModel):
    incident_id: str
    service_name: str
    language: str
    error_type: str
    stack_trace: str
    source_code: str
    file_path: str

class SREAgentState(TypedDict):
    """LangGraph State object for the repair loop"""
    # The original incident payload from Java
    payload: dict
    
    # Conversation messages for LLM context
    messages: Annotated[list, "add_messages"]
    
    # State tracking
    diagnosis: str
    decision: str  # "code_fix" or "infra_fix"
    fix_code: str
    validation_errors: List[str]
    iteration_count: int
    pr_status: str
