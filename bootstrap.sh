#!/usr/bin/env bash

# Set strict bash error handling
set -eo pipefail

# ANSI color codes for rich styling
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
MAGENTA='\033[0;35m'
NC='\033[0m' # No Color

# Print beautiful ASCII art banner
clear
echo -e "${CYAN}"
echo "  _                 _                  _        ____  ____  _____ "
echo " | |    ___   ___  | |__   __ _       / \  _   |  _ \/ ___|| ____|"
echo " | |   / _ \ / __| | '_ \ / _` |_____/ _ \| |_ | |_) \___ \|  _|  "
echo " | |__| (_) | (__  | | | | (_| |____/ ___ \  _||  _ < ___) | |___ "
echo " |_____\___/ \___| |_| |_|\__,_|   /_/   \_\_| |_| \_\____/|_____|"
echo -e "${NC}"
echo -e "${BLUE}========================================================================${NC}"
echo -e "${GREEN}      Local-AutoSRE Unified Infrastructure Bootstrap Engine v2.0.0      ${NC}"
echo -e "${BLUE}========================================================================${NC}"
echo ""

# Helper for formatted messages
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# ----------------------------------------------------------------------
# 1. Validate Environment & Dependencies
# ----------------------------------------------------------------------
log_info "Verifying system pre-requisites..."

# Check Docker
if ! command -v docker &> /dev/null; then
    log_error "Docker is not installed. Please install Docker before running Local-AutoSRE."
    exit 1
fi

if ! docker info &> /dev/null; then
    log_error "Docker daemon is not running or accessible. Try running: sudo chmod 666 /var/run/docker.sock"
    exit 1
fi
log_success "Docker daemon is active and accessible."

# Check Java
if ! command -v java &> /dev/null; then
    log_error "Java is not installed. JDK 21+ is required."
    exit 1
fi

JAVA_VER=$(java -version 2>&1 | head -n 1 | cut -d'"' -f2 || true)
log_info "Found Java version: $JAVA_VER"
# Basic validation for Java 21+
if [[ "$JAVA_VER" =~ ^1\.[0-8] ]] || [[ "$JAVA_VER" =~ ^[0-9]\. ]] || [[ "$JAVA_VER" =~ ^1[0-9]\. ]]; then
    log_error "Java 21 or higher is required. Please upgrade your JDK."
    exit 1
fi
log_success "Java requirement satisfied."

# Check Node & npm
if ! command -v node &> /dev/null; then
    log_warn "Node.js is not installed. Frontend development features will not run."
fi
if ! command -v npm &> /dev/null; then
    log_warn "npm is not installed. Frontend UI cannot be built."
fi
log_success "Dependency checks completed."

# ----------------------------------------------------------------------
# 2. Port Conflict Probing
# ----------------------------------------------------------------------
log_info "Probing target network ports to prevent start conflicts..."

PORTS=(8080 8000 9090 5173)
PORT_DESC=("Spring Boot Control Plane" "FastAPI Python Intelligent Brain" "Prometheus Observability" "Vite React Frontend")

for i in "${!PORTS[@]}"; do
    PORT=${PORTS[$i]}
    DESC=${PORT_DESC[$i]}
    
    # Elegant, portable bash TCP port scanner without external dependencies
    if (timeout 1 bash -c "cat < /dev/null > /dev/tcp/127.0.0.1/$PORT" &> /dev/null); then
        log_error "Port $PORT ($DESC) is already in use by another process!"
        log_error "Please free up port $PORT or terminate the conflicting container/process."
        exit 1
    else
        log_info "Port $PORT ($DESC) is free."
    fi
done
log_success "All required ports are available."

# ----------------------------------------------------------------------
# 3. Directory Setup
# ----------------------------------------------------------------------
log_info "Preparing application persistence directories..."
mkdir -p Local-AutoSRE/data
mkdir -p Global-AutoSRE/chroma_db
log_success "Directories configured successfully."

# ----------------------------------------------------------------------
# 4. Compile Java Control Plane
# ----------------------------------------------------------------------
log_info "Compiling and packaging Spring Boot Control Plane..."
cd Local-AutoSRE
if [ -f "./mvnw" ]; then
    chmod +x ./mvnw
    ./mvnw clean package -DskipTests
else
    log_warn "Maven wrapper not found. Attempting to use global maven command..."
    mvn clean package -DskipTests
fi
cd ..
log_success "Spring Boot Control Plane packaged successfully."

# ----------------------------------------------------------------------
# 5. Build Frontend Dependencies
# ----------------------------------------------------------------------
if [ -d "AutoSRE-Frontend" ]; then
    log_info "Installing React Frontend dependencies (npm)..."
    cd AutoSRE-Frontend
    npm install
    cd ..
    log_success "Frontend packages successfully resolved."
fi

# ----------------------------------------------------------------------
# 6. SRE Docker Containers (Victims & AI Core)
# ----------------------------------------------------------------------
log_info "Determining Docker Compose command prefix..."
DOCKER_COMPOSE="docker compose"
if ! docker compose version &>/dev/null; then
    log_warn "Modern 'docker compose' command not found. Falling back to legacy 'docker-compose'..."
    DOCKER_COMPOSE="docker-compose"
fi

log_info "Launching Chaos Victims (Victim services)..."
$DOCKER_COMPOSE -f VICTIMS/docker-compose.yml up -d --build

log_info "Launching Core AI Engine & Prometheus..."
$DOCKER_COMPOSE -f Global-AutoSRE/docker-compose.yml up -d --build
log_success "Docker Services initiated."

# ----------------------------------------------------------------------
# 7. Start Control Plane Background Process
# ----------------------------------------------------------------------
log_info "Starting Spring Boot Control Plane in background..."
JAR_PATH=$(find Local-AutoSRE/target -name "Local-AutoSRE-*.jar" | head -n 1)

if [ -z "$JAR_PATH" ]; then
    log_error "Compiled Spring Boot jar file not found! Compilation might have failed."
    exit 1
fi

log_info "Executing: java -jar $JAR_PATH"
nohup java -jar "$JAR_PATH" > Local-AutoSRE/control-plane.log 2>&1 &
SPRING_PID=$!
log_success "Spring Boot Control Plane started in background (PID: $SPRING_PID). Logs: Local-AutoSRE/control-plane.log"

# ----------------------------------------------------------------------
# 8. Start Frontend Developer Server
# ----------------------------------------------------------------------
if [ -d "AutoSRE-Frontend" ]; then
    log_info "Starting Frontend Dev Server in background..."
    cd AutoSRE-Frontend
    nohup npm run dev > frontend.log 2>&1 &
    FE_PID=$!
    cd ..
    log_success "Frontend server started in background (PID: $FE_PID). Logs: AutoSRE-Frontend/frontend.log"
fi

# ----------------------------------------------------------------------
# 9. Completion Summary
# ----------------------------------------------------------------------
echo ""
echo -e "${GREEN}========================================================================${NC}"
echo -e "${GREEN}             LOCAL-AUTOSRE PLATFORM IS NOW FULLY INITIALIZED!           ${NC}"
echo -e "${GREEN}========================================================================${NC}"
echo -e "Dashboard UI:        ${CYAN}http://localhost:5173${NC}"
echo -e "Spring Control Plane: ${CYAN}http://localhost:8080${NC}"
echo -e "Python Brain APIs:    ${CYAN}http://localhost:8000${NC}"
echo -e "Prometheus Console:  ${CYAN}http://localhost:9090${NC}"
echo -e "Victim Services:     Python (8001), Node (8002), Leak (8003), Drift (8004)"
echo -e "${BLUE}========================================================================${NC}"
echo "To monitor logs:"
echo " - Control Plane:  tail -f Local-AutoSRE/control-plane.log"
echo " - React UI:       tail -f AutoSRE-Frontend/frontend.log"
echo " - Docker Services: docker ps"
echo ""
echo "To shut down background engines:"
echo " - kill $SPRING_PID"
if [ ! -z "${FE_PID+x}" ]; then
  echo " - kill $FE_PID"
fi
echo " - $DOCKER_COMPOSE -f VICTIMS/docker-compose.yml down"
echo " - $DOCKER_COMPOSE -f Global-AutoSRE/docker-compose.yml down"
echo ""
