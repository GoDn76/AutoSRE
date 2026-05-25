package org.godn.localautosre.registry;

import org.godn.localautosre.model.ServiceRegistrationRequest;
import org.springframework.stereotype.Service;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
import java.io.File;
import java.io.IOException;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class ServiceRegistry {

    public static class PersistedService {
        private String serviceName;
        private String baseUrl;
        private String healthUrl;
        private String metricsUrl;
        private String logFilePath;
        private String dockerComposePath;
        private String status = "RUNNING";
        private String registeredAt = java.time.Instant.now().toString();

        public PersistedService() {}

        public PersistedService(ServiceRegistrationRequest req) {
            this.serviceName = req.serviceName();
            this.baseUrl = req.baseUrl();
            this.healthUrl = req.healthUrl();
            this.metricsUrl = req.metricsUrl();
            this.logFilePath = getSafePath(req.logFilePath());
            this.dockerComposePath = getSafePath(req.dockerComposePath());
        }

        // Getters and Setters
        public String getServiceName() { return serviceName; }
        public void setServiceName(String serviceName) { this.serviceName = serviceName; }

        public String getBaseUrl() { return baseUrl; }
        public void setBaseUrl(String baseUrl) { this.baseUrl = baseUrl; }

        public String getHealthUrl() { return healthUrl; }
        public void setHealthUrl(String healthUrl) { this.healthUrl = healthUrl; }

        public String getMetricsUrl() { return metricsUrl; }
        public void setMetricsUrl(String metricsUrl) { this.metricsUrl = metricsUrl; }

        public String getLogFilePath() { return logFilePath; }
        public void setLogFilePath(String logFilePath) { this.logFilePath = getSafePath(logFilePath); }

        public String getDockerComposePath() { return dockerComposePath; }
        public void setDockerComposePath(String dockerComposePath) { this.dockerComposePath = getSafePath(dockerComposePath); }

        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }

        public String getRegisteredAt() { return registeredAt; }
        public void setRegisteredAt(String registeredAt) { this.registeredAt = registeredAt; }
    }

    public static String getSafePath(String rawPath) {
        if (rawPath == null || rawPath.isBlank()) {
            return rawPath;
        }
        // Normalize separators
        String normalized = rawPath.replace("\\", "/");
        
        // Probe direct existence
        File directFile = new File(normalized);
        if (directFile.exists()) {
            return directFile.getAbsolutePath();
        }

        // Probe relative sibling/parent contexts (e.g. if running in Local-AutoSRE, we look for siblings)
        File currentDir = new File(".").getAbsoluteFile();
        File parentDir = currentDir.getParentFile();
        if (parentDir != null) {
            File probedFile = new File(parentDir, normalized);
            if (probedFile.exists()) {
                return probedFile.getAbsolutePath();
            }
        }
        
        return normalized;
    }

    private final Map<String, PersistedService> registeredServices = new ConcurrentHashMap<>();
    private final File dbFile = new File("data/services.json");
    private final ObjectMapper mapper = new ObjectMapper();

    @PostConstruct
    public void loadDatabase() {
        if (dbFile.exists()) {
            try {
                PersistedService[] services = mapper.readValue(dbFile, PersistedService[].class);
                for (PersistedService s : services) {
                    s.setLogFilePath(getSafePath(s.getLogFilePath()));
                    s.setDockerComposePath(getSafePath(s.getDockerComposePath()));
                    registeredServices.put(s.getServiceName(), s);
                }
                System.out.println("[DATABASE] Successfully restored " + registeredServices.size() + " services from data/services.json");
            } catch (IOException e) {
                System.err.println("[DATABASE - ERROR] Failed to load registry: " + e.getMessage());
            }
        }
    }
    
    private void saveDatabase() {
        try {
            File parentDir = dbFile.getParentFile();
            if (parentDir != null && !parentDir.exists()) {
                parentDir.mkdirs();
            }
            mapper.writerWithDefaultPrettyPrinter().writeValue(dbFile, registeredServices.values());
        } catch (IOException e) {
            System.err.println("[DATABASE - ERROR] Failed to save registry: " + e.getMessage());
        }
    }

    public void registerService(ServiceRegistrationRequest req) {
        PersistedService persisted = new PersistedService(req);
        registeredServices.put(req.serviceName(), persisted);
        saveDatabase();
        System.out.println("Registered service from DTO: " + req.serviceName());
    }

    public void deregisterService(String serviceId) {
        registeredServices.remove(serviceId);
        saveDatabase();
        System.out.println("Deregistered service: " + serviceId);
    }

    public Map<String, PersistedService> getAllServices() {
        return registeredServices;
    }
    
    public String getComposePath(String serviceId) {
        PersistedService s = registeredServices.get(serviceId);
        return s != null ? s.getDockerComposePath() : null;
    }
}
