package org.godn.localautosre.executor;

import org.godn.localautosre.model.HealingDecision;
import org.springframework.stereotype.Service;

import java.io.BufferedReader;
import java.io.FileWriter;
import java.io.IOException;
import java.io.InputStreamReader;

/**
 * The Muscle that actually carries out infrastructure or code fixes.
 */
@Service
public class HealingExecutor {

    public void executeHealing(String serviceId, String filePath, String composePath, HealingDecision decision) {
        System.out.println("[EXECUTOR] Initiating healing sequence for: " + serviceId);

        if (decision.decisionType() == org.godn.localautosre.model.DecisionType.CODE_FIX) {
            if (decision.action() != null) {
                applyCodePatch(serviceId, filePath, decision.action().patchedCode());
            }
            restartService(serviceId);
        } else if (decision.decisionType() == org.godn.localautosre.model.DecisionType.RESTART) {
            restartService(serviceId);
        } else if (decision.decisionType() == org.godn.localautosre.model.DecisionType.SCALE) {
            scaleDatabase(serviceId, composePath);
        } else if (decision.decisionType() == org.godn.localautosre.model.DecisionType.ROLLBACK) {
            flushCache(serviceId); // reusing flushCache as a mock for rollback
        } else {
            System.err.println("[EXECUTOR] Unknown healing decision: " + decision.decisionType());
        }
    }

    private void applyCodePatch(String serviceId, String filePath, String patchedCode) {
        System.out.println("[EXECUTOR] Applying code patch to file: " + filePath);
        try (FileWriter writer = new FileWriter(filePath, false)) {
            writer.write(patchedCode);
            System.out.println("[EXECUTOR] Successfully overwrote " + filePath + " with AI patch.");
        } catch (IOException e) {
            System.err.println("[EXECUTOR - ERROR] Failed to write patched code to file: " + e.getMessage());
        }
    }

    private void restartService(String serviceId) {
        System.out.println("[EXECUTOR] Executing Real Docker Restart for service: " + serviceId);
        try {
            ProcessBuilder processBuilder = new ProcessBuilder("docker", "restart", serviceId);
            processBuilder.redirectErrorStream(true);
            Process process = processBuilder.start();

            Thread readerThread = Thread.ofVirtual().start(() -> {
                try (BufferedReader reader = new BufferedReader(new InputStreamReader(process.getInputStream()))) {
                    String line;
                    while ((line = reader.readLine()) != null) {
                        System.out.println("   [DOCKER] " + line);
                    }
                } catch (IOException e) {
                    // Ignore
                }
            });

            boolean finished = process.waitFor(30, java.util.concurrent.TimeUnit.SECONDS);
            if (!finished) {
                System.err.println("[EXECUTOR - ERROR] Docker restart timed out after 30s. Forcibly destroying process.");
                process.destroyForcibly();
                return;
            }

            int exitCode = process.exitValue();
            if (exitCode == 0) {
                System.out.println("[EXECUTOR] Docker restart successful.");
            } else {
                System.err.println("[EXECUTOR - ERROR] Docker restart failed with exit code: " + exitCode);
                logLinuxDockerTip();
            }

        } catch (IOException | InterruptedException e) {
            System.err.println("[EXECUTOR - ERROR] Exception during docker restart: " + e.getMessage());
            logLinuxDockerTip();
            if (e instanceof InterruptedException) {
                Thread.currentThread().interrupt();
            }
        }
    }

    private void scaleDatabase(String serviceId, String composePath) {
        System.out.println("[EXECUTOR] Executing DB Scaling for service: " + serviceId);
        if (composePath == null || composePath.isEmpty()) {
            System.err.println("[EXECUTOR - ERROR] No docker-compose path registered for " + serviceId + " to scale DB.");
            return;
        }
        
        // Try docker compose first, fall back to docker-compose
        boolean success = runScaleCommand("docker", "compose", "-f", composePath, "up", "--scale", "db=3", "-d");
        if (!success) {
            System.out.println("[EXECUTOR] docker compose scaling failed or unavailable. Falling back to docker-compose binary...");
            success = runScaleCommand("docker-compose", "-f", composePath, "up", "--scale", "db=3", "-d");
            if (!success) {
                System.err.println("[EXECUTOR - ERROR] DB scaling failed with both docker compose and docker-compose.");
            }
        }
    }

    private boolean runScaleCommand(String... command) {
        try {
            ProcessBuilder processBuilder = new ProcessBuilder(command);
            processBuilder.redirectErrorStream(true);
            Process process = processBuilder.start();
            
            Thread readerThread = Thread.ofVirtual().start(() -> {
                try {
                    logProcess(process);
                } catch (IOException e) {
                    // Ignore
                }
            });

            boolean finished = process.waitFor(60, java.util.concurrent.TimeUnit.SECONDS);
            if (!finished) {
                System.err.println("[EXECUTOR - ERROR] Scale command timed out after 60s. Forcibly destroying process.");
                process.destroyForcibly();
                return false;
            }

            int exitCode = process.exitValue();
            if (exitCode == 0) {
                System.out.println("[EXECUTOR] DB scaled successfully command: " + String.join(" ", command));
                return true;
            } else {
                System.err.println("[EXECUTOR - ERROR] Scale command failed with exit code: " + exitCode);
                logLinuxDockerTip();
                return false;
            }
        } catch (Exception e) {
            System.err.println("[EXECUTOR - ERROR] Scale command failed to launch: " + e.getMessage());
            logLinuxDockerTip();
            return false;
        }
    }

    private void flushCache(String serviceId) {
        System.out.println("[EXECUTOR] Executing Cache Flush for service: " + serviceId);
        try {
            ProcessBuilder processBuilder = new ProcessBuilder("docker", "exec", "redis", "redis-cli", "FLUSHALL");
            processBuilder.redirectErrorStream(true);
            Process process = processBuilder.start();
            
            Thread readerThread = Thread.ofVirtual().start(() -> {
                try {
                    logProcess(process);
                } catch (IOException e) {
                    // Ignore
                }
            });

            boolean finished = process.waitFor(15, java.util.concurrent.TimeUnit.SECONDS);
            if (!finished) {
                System.err.println("[EXECUTOR - ERROR] Redis cache flush timed out after 15s. Forcibly destroying process.");
                process.destroyForcibly();
                return;
            }

            int exitCode = process.exitValue();
            if (exitCode == 0) {
                System.out.println("[EXECUTOR] Redis Cache Flushed.");
            } else {
                System.err.println("[EXECUTOR - ERROR] Cache flush failed with exit code: " + exitCode);
                logLinuxDockerTip();
            }
        } catch (Exception e) {
            System.err.println("[EXECUTOR - ERROR] Exception during cache flush: " + e.getMessage());
            logLinuxDockerTip();
        }
    }

    private void logProcess(Process process) throws IOException {
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(process.getInputStream()))) {
            String line;
            while ((line = reader.readLine()) != null) {
                System.out.println("   [SHELL] " + line);
            }
        }
    }

    private void logLinuxDockerTip() {
        System.err.println("[EXECUTOR - TIP] If Docker execution failed, ensure the docker daemon is running and active.");
        System.err.println("[EXECUTOR - TIP] On Linux, you might need: sudo chmod 666 /var/run/docker.sock or add your user to the 'docker' group.");
    }
}
