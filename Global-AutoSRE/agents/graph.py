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

def route_decision(state: SREAgentState):
    """Routes based on the decision in the state."""
    return state.get("decision", "INFRA_RESTART")

def build_graph():
    builder = StateGraph(SREAgentState)
    
    # Add Nodes
    builder.add_node("doctor_node", doctor_node)
    builder.add_node("router_node", router_node)
    builder.add_node("surgeon_node", surgeon_node)
    builder.add_node("validator_node", validator_node)
    builder.add_node("pr_creator_node", pr_creator_node)
    
    # Add Edges
    builder.set_entry_point("doctor_node")
    builder.add_edge("doctor_node", "router_node")
    
    # Doctor -> Conditional Router (Infra vs Code)
    builder.add_conditional_edges(
        "router_node",
        route_decision,
        {
            "CODE_FIX": "surgeon_node",
            "INFRA_RESTART": END,
            "INFRA_SCALE_DB": END,
            "INFRA_FLUSH_CACHE": END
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
