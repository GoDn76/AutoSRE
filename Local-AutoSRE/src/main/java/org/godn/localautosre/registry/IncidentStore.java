package org.godn.localautosre.registry;

import org.godn.localautosre.model.*;
import org.springframework.stereotype.Service;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
import java.io.File;
import java.io.IOException;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * In-memory store for all incidents detected and healed by the platform.
 * Populated by CrashWatcher (auto) and ControlPlaneController (manual heal).
 * Serves GET /incidents and GET /ai/decisions endpoints.
 * Persisted to data/incidents.json to survive service restarts.
 */
@Service
public class IncidentStore {

    public record StoredIncident(
        String incidentId,
        String serviceName,
        String errorType,
        String stackTrace,
        String logs,
        double cpuUsage,
        double memoryUsage,
        double requestRate,
        DecisionType decisionType,
        double confidence,
        String reasoning,
        String status,      // HEALED | FAILED | IN_PROGRESS
        String timestamp
    ) {}

    // CopyOnWriteArrayList is safe for concurrent reads + occasional writes
    private final List<StoredIncident> incidents = new CopyOnWriteArrayList<>();
    private final File dbFile = new File("data/incidents.json");
    private final ObjectMapper mapper = new ObjectMapper();

    @PostConstruct
    public void loadDatabase() {
        if (dbFile.exists()) {
            try {
                StoredIncident[] loaded = mapper.readValue(dbFile, StoredIncident[].class);
                for (StoredIncident i : loaded) {
                    incidents.add(i);
                }
                System.out.println("[DATABASE] Successfully restored " + incidents.size() + " incidents from data/incidents.json");
            } catch (IOException e) {
                System.err.println("[DATABASE - ERROR] Failed to load incident registry: " + e.getMessage());
            }
        }
    }

    private synchronized void saveDatabase() {
        try {
            File parentDir = dbFile.getParentFile();
            if (parentDir != null && !parentDir.exists()) {
                parentDir.mkdirs();
            }
            mapper.writerWithDefaultPrettyPrinter().writeValue(dbFile, incidents);
        } catch (IOException e) {
            System.err.println("[DATABASE - ERROR] Failed to save incidents: " + e.getMessage());
        }
    }

    public void add(StoredIncident incident) {
        // Insert newest first
        incidents.add(0, incident);
        // Cap at 200 to avoid unbounded growth
        if (incidents.size() > 200) {
            incidents.remove(incidents.size() - 1);
        }
        saveDatabase();
        System.out.println("[INCIDENT STORE] Saved incident " + incident.incidentId()
                + " for " + incident.serviceName() + " — " + incident.status());
    }

    public List<StoredIncident> getAll() {
        return new ArrayList<>(incidents);
    }

    public StoredIncident getById(String incidentId) {
        return incidents.stream()
                .filter(i -> i.incidentId().equals(incidentId))
                .findFirst()
                .orElse(null);
    }

    public long countHealed() {
        return incidents.stream().filter(i -> "HEALED".equals(i.status())).count();
    }

    public long countActive() {
        return incidents.stream().filter(i -> "IN_PROGRESS".equals(i.status())).count();
    }
}
