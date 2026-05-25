import ast
import os
from langchain_core.messages import AIMessage, SystemMessage, HumanMessage
from langchain_google_genai import ChatGoogleGenerativeAI
from agents.state import SREAgentState
from ml.rag_memory import RAGMemory
from ml.config import settings

rag_db = RAGMemory()

def get_llm():
    # Make sure Langchain finds the key in environment if needed
    if settings.GEMINI_API_KEY:
        os.environ["GOOGLE_API_KEY"] = settings.GEMINI_API_KEY
    return ChatGoogleGenerativeAI(
        model=settings.MODEL_NAME, 
        google_api_key=settings.GEMINI_API_KEY or None,
        temperature=0, 
        convert_system_message_to_human=True
    )

def doctor_node(state: SREAgentState) -> dict:
    """Analyzes the stack trace and returns a diagnosis."""
    print("\n[DOCTOR] Diagnosing crash...")
    payload = state.get("payload", {})
    llm = get_llm()
    
    error_type = payload.get('errorType', payload.get('error_type', ''))
    stack_trace = payload.get('stackTrace', payload.get('stack_trace', ''))
    source_code = payload.get('sourceCode', payload.get('source_code', ''))
    
    past_knowledge = ""
    similar = rag_db.query_similar_incident(error_type, stack_trace)
    if similar:
        past_knowledge = f"\n\nPAST INCIDENT MEMORY:\nA similar crash was solved before.\nPast Fix Context:\n{similar['past_fix']}\nUse this as strong context if applicable."
    
    prompt = f"""You are an SRE Doctor. Analyze this crash payload:
    Error Type: {error_type}
    Stack Trace: {stack_trace}
    Source Code:
    {source_code}
    {past_knowledge}
    
    Identify the root cause. 
    Crucially, determine if this is:
    1. A Code Bug (e.g. KeyError, SyntaxError)
    2. A Database Load Issue (e.g. Connection Pool Timeout, HikariPool, Max Connections)
    3. A Cache Corruption Issue (e.g. Redis Deserialization, Bad Cache)
    4. A Generic Crash
    
    Explain briefly."""
    
    response = llm.invoke([SystemMessage(content="You are a brilliant root cause analyzer."), HumanMessage(content=prompt)])
    print(f"   Diagnosis: {response.content[:100]}...")
    
    return {
        "diagnosis": response.content,
        "messages": state.get("messages", []) + [response]
    }

def router_node(state: SREAgentState) -> dict:
    """Decides if the diagnosis requires Code Fix or specific Infra Fix."""
    diagnosis = state.get("diagnosis", "").lower()
    payload = state.get("payload", {})
    source_code = payload.get("sourceCode", payload.get("source_code"))
    
    if "database" in diagnosis or "pool" in diagnosis or "connection" in diagnosis:
        decision = "INFRA_SCALE_DB"
    elif "cache" in diagnosis or "redis" in diagnosis:
        decision = "INFRA_FLUSH_CACHE"
    elif source_code:
        decision = "CODE_FIX"
    else:
        decision = "INFRA_RESTART"
        
    print(f"   [ROUTER] Decided: {decision}")
    return {"decision": decision}

def surgeon_node(state: SREAgentState) -> dict:
    """Rewrites the faulty code."""
    print("\n[SURGEON] Generating code patch...")
    payload = state.get("payload", {})
    diagnosis = state.get("diagnosis", "")
    validation_errors = state.get("validation_errors", [])
    source_code = payload.get("sourceCode", payload.get("source_code", ""))
    
    llm = get_llm()
    prompt = f"""You are a code Surgeon. Fix the Python code based on the diagnosis.
    Diagnosis: {diagnosis}
    
    Original Code:
    ```python
    {source_code}
    ```
    
    Respond ONLY with the complete fixed python code. Do not use markdown blocks."""
    
    if validation_errors:
        prompt += f"\nWARNING: Previous fix failed validation: {validation_errors}. Fix it."
        
    response = llm.invoke([SystemMessage(content="You fix python bugs."), HumanMessage(content=prompt)])
    fix_code = response.content.strip()
    
    # Clean markdown if present
    if "```python" in fix_code:
        fix_code = fix_code.split("```python")[1].split("```")[0].strip()
    elif "```" in fix_code:
        fix_code = fix_code.split("```")[1].split("```")[0].strip()
        
    return {
        "fix_code": fix_code,
        "iteration_count": state.get("iteration_count", 0) + 1,
        "messages": state.get("messages", []) + [response]
    }

def validator_node(state: SREAgentState) -> dict:
    """Validates the generated code via AST."""
    print("\n[VALIDATOR] Testing code syntax via AST...")
    fix_code = state.get("fix_code", "")
    
    try:
        ast.parse(fix_code)
        print("   [SUCCESS] AST validation passed.")
        return {"validation_errors": []}
    except SyntaxError as e:
        error_msg = f"SyntaxError at line {e.lineno}: {e.msg}\n{e.text}"
        print(f"   [FAILED] {error_msg}")
        return {"validation_errors": [error_msg]}

def pr_creator_node(state: SREAgentState) -> dict:
    """Simulates creating a PR by generating a realistic markdown Pull Request and storing in memory."""
    print("\n[PR CREATOR] Generating Markdown Pull Request...")
    payload = state.get("payload", {})
    fix_code = state.get("fix_code", "")
    diagnosis = state.get("diagnosis", "")
    
    incident_id = payload.get('incidentId', payload.get('incident_id', 'unknown_id'))
    service_name = payload.get('serviceName', payload.get('service_name', 'unknown_service'))
    file_path = payload.get('filePath', payload.get('file_path', 'unknown_path'))
    source_code = payload.get('sourceCode', payload.get('source_code', ''))
    
    # Save the actual code to a host-accessible directory
    os.makedirs("chroma_db/prs", exist_ok=True)
    with open(f"chroma_db/prs/patched_code_{incident_id}.py", "w") as f:
        f.write(fix_code)
        
    # Generate the Markdown PR Artifact
    pr_content = f"""# Autonomous Fix: {incident_id}
## Service: `{service_name}`
## Root Cause Analysis
{diagnosis}
 
## Diff / Proposed Change
**File:** `{file_path}`
 
```python
# Before
{source_code}
 
# After
{fix_code}
```
 
## Status
Imminent release: Autonomous AST Validation Passed
Deployed by AutoSRE Engine
"""
    
    with open(f"chroma_db/prs/PR_{incident_id}.md", "w") as f:
        f.write(pr_content)
        
    print(f"   Generated chroma_db/prs/PR_{incident_id}.md")
    
    # Store in Vector DB for future use
    try:
        rag_db.store_incident(
            incident_id=incident_id,
            error_type=payload.get("errorType", payload.get("error_type", "UnknownError")),
            stack_trace=payload.get("stackTrace", payload.get("stack_trace", "")),
            root_cause=diagnosis,
            fixed_code=fix_code
        )
    except Exception as e:
        print(f"   [WARN] Could not save to ChromaDB: {e}")
    
    return {"pr_status": "saved"}
