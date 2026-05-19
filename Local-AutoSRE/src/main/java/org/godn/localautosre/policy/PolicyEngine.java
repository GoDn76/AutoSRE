package org.godn.localautosre.policy;

import org.godn.localautosre.model.HealingDecision;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * CRITICAL SAFETY LAYER: Validates AI decisions before execution.
 */
@Service
public class PolicyEngine {

    public enum HealingMode {
        AUTO,
        MANUAL,
        OBSERVABILITY_ONLY
    }

    private HealingMode currentMode = HealingMode.AUTO;

    // Tracks restarts per service
    private final Map<String, AtomicInteger> restartCounts = new ConcurrentHashMap<>();
    
    private static final int MAX_RESTARTS_PER_WINDOW = 3;

    public void setMode(HealingMode mode) {
        this.currentMode = mode;
        System.out.println("[POLICY ENGINE] Global Healing Mode changed to: " + mode);
    }

    public HealingMode getMode() {
        return currentMode;
    }

    public boolean validateDecision(String serviceId, HealingDecision decision) {
        System.out.println("[POLICY ENGINE] Validating decision: " + decision.decisionType() + " for " + serviceId);

        if (decision.decisionType() == null) {
            System.err.println("[POLICY ENGINE - DENIED] Decision action is null.");
            return false;
        }

        if (decision.decisionType() == org.godn.localautosre.model.DecisionType.RESTART) {
            AtomicInteger count = restartCounts.computeIfAbsent(serviceId, k -> new AtomicInteger(0));
            if (count.incrementAndGet() > MAX_RESTARTS_PER_WINDOW) {
                System.err.println("[POLICY ENGINE - DENIED] Exceeded Max Restarts (3) for service: " + serviceId);
                return false;
            }
        } else if (decision.decisionType() == org.godn.localautosre.model.DecisionType.CODE_FIX) {
            if (decision.action() == null || decision.action().patchedCode() == null || decision.action().patchedCode().isEmpty()) {
                System.err.println("[POLICY ENGINE - DENIED] Code fix requested but no patched code provided.");
                return false;
            }
        } else if (decision.decisionType() == org.godn.localautosre.model.DecisionType.SCALE) {
            System.out.println("[POLICY ENGINE] Scaling approved.");
        } else if (decision.decisionType() == org.godn.localautosre.model.DecisionType.ROLLBACK) {
            System.out.println("[POLICY ENGINE] Rollback / Cache Flush approved.");
        } else if (decision.decisionType() == org.godn.localautosre.model.DecisionType.RATE_LIMIT) {
            System.out.println("[POLICY ENGINE] Rate limit approved.");
        } else if (decision.decisionType() == org.godn.localautosre.model.DecisionType.NO_ACTION) {
            System.out.println("[POLICY ENGINE] No action required.");
        } else {
            System.err.println("[POLICY ENGINE - DENIED] Unknown action: " + decision.decisionType());
            return false;
        }

        System.out.println("[POLICY ENGINE - APPROVED] Decision passed all safety checks.");
        return true;
    }
    
    // In a real system, we'd reset counts every 10 minutes via @Scheduled.
}
