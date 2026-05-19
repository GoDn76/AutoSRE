from langgraph.graph import StateGraph, END
from agents.state import SREAgentState
from agents.nodes import doctor_node, router_node, surgeon_node, validator_node, pr_creator_node

def validation_router(state: SREAgentState):
    """Routes based on whether validation passed."""
    errors = state.get("validation_errors", [])
    if len(errors) > 0:
        print("   [ROUTER] Validation failed. Looping back to Surgeon.")
        return "surgeon_node"
    return "pr_creator_node"

def build_graph():
    builder = StateGraph(SREAgentState)
    
    # Add Nodes
    builder.add_node("doctor_node", doctor_node)
    builder.add_node("surgeon_node", surgeon_node)
    builder.add_node("validator_node", validator_node)
    builder.add_node("pr_creator_node", pr_creator_node)
    
    # Add Edges
    builder.set_entry_point("doctor_node")
    
    # Doctor -> Conditional Router (Infra vs Code)
    builder.add_conditional_edges(
        "doctor_node",
        router_node,
        {
            "code_fix": "surgeon_node",
            "infra_restart": END,
            "infra_scale_db": END,
            "infra_flush_cache": END
        }
    )
    
    # Surgeon -> Validator
    builder.add_edge("surgeon_node", "validator_node")
    
    # Validator -> Conditional (Loop back or finish)
    builder.add_conditional_edges(
        "validator_node",
        validation_router,
        {
            "surgeon_node": "surgeon_node",
            "pr_creator_node": "pr_creator_node"
        }
    )
    
    # PR Creator -> End
    builder.add_edge("pr_creator_node", END)
    
    return builder.compile()

# Initialize the global graph
repair_graph = build_graph()
