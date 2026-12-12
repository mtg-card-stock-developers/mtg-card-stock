#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# mtg-card-stock Production Docker Build & E2E gRPC Smoke Test
# Builds Distroless production images for `utility-service` and `backend-api`,
# boots them on an isolated Docker network, and verifies:
#   1. grpc.health.v1.Health/Check on utility-service (:50052)
#   2. grpc.health.v1.Health/Check on backend-api (:50051)
#   3. End-to-End BFF proxy RPC: backend-api -> utility-service `Waiwai`
# ==============================================================================

NET_NAME="mtg-card-stock-smoke-net-$$"
UTILITY_CONTAINER="smoke-utility-$$"
BFF_CONTAINER="smoke-bff-$$"
PROTO_TMP_DIR="$(mktemp -d)"

cleanup() {
  echo "[smoke-test] Cleaning up containers and network..."
  docker rm -f "${BFF_CONTAINER}" "${UTILITY_CONTAINER}" >/dev/null 2>&1 || true
  docker network rm "${NET_NAME}" >/dev/null 2>&1 || true
  rm -rf "${PROTO_TMP_DIR}" >/dev/null 2>&1 || true
}
trap cleanup EXIT

# Standard grpc.health.v1.Health proto (BaseGrpcServer does not enable gRPC server reflection)
cat > "${PROTO_TMP_DIR}/health.proto" <<'PROTO'
syntax = "proto3";
package grpc.health.v1;

message HealthCheckRequest {
  string service = 1;
}

message HealthCheckResponse {
  enum ServingStatus {
    UNKNOWN = 0;
    SERVING = 1;
    NOT_SERVING = 2;
    SERVICE_UNKNOWN = 3;
  }
  ServingStatus status = 1;
}

service Health {
  rpc Check(HealthCheckRequest) returns (HealthCheckResponse);
}
PROTO

# Install grpcurl if not pre-installed on runner
if ! command -v grpcurl >/dev/null 2>&1; then
  echo "[smoke-test] Installing grpcurl..."
  GRPCURL_VER="1.9.1"
  curl -sSL "https://github.com/fullstorydev/grpcurl/releases/download/v${GRPCURL_VER}/grpcurl_${GRPCURL_VER}_linux_x86_64.tar.gz" \
    | sudo tar -xz -C /usr/local/bin grpcurl
fi

echo "[smoke-test] Building production Distroless image: utility-service..."
docker build \
  -f apps/services/utility-service/environment/production/Dockerfile \
  -t mtg-card-stock-utility-service:smoke .

echo "[smoke-test] Building production Distroless image: backend-api..."
docker build \
  -f apps/gateways/backend-api/environment/production/Dockerfile \
  -t mtg-card-stock-backend-api:smoke .

docker network create "${NET_NAME}"

echo "[smoke-test] Starting utility-service & backend-api containers..."
docker run -d \
  --name "${UTILITY_CONTAINER}" \
  --network "${NET_NAME}" \
  --network-alias utility-service \
  -p 50052:50052 \
  -e NODE_ENV=production \
  mtg-card-stock-utility-service:smoke

docker run -d \
  --name "${BFF_CONTAINER}" \
  --network "${NET_NAME}" \
  -p 50051:50051 \
  -e NODE_ENV=production \
  -e ADMIN_API_KEY="smoke-test-admin-key" \
  -e UTILITY_SERVICE_URL="utility-service:50052" \
  -e IDENTITY_SERVICE_URL="127.0.0.1:50053" \
  -e AUTH_SERVICE_URL="127.0.0.1:50054" \
  -e FEATURE_SERVICE_URL="127.0.0.1:50055" \
  mtg-card-stock-backend-api:smoke

echo "[smoke-test] Waiting for gRPC Health (SERVING)..."
for i in {1..20}; do
  if grpcurl -plaintext -import-path "${PROTO_TMP_DIR}" -proto health.proto 127.0.0.1:50052 grpc.health.v1.Health/Check 2>/dev/null | grep -q '"SERVING"' \
    && grpcurl -plaintext -import-path "${PROTO_TMP_DIR}" -proto health.proto 127.0.0.1:50051 grpc.health.v1.Health/Check 2>/dev/null | grep -q '"SERVING"'; then
    echo "[smoke-test] Both utility-service and backend-api reported SERVING!"
    break
  fi
  if [ "$i" -eq 20 ]; then
    echo "[smoke-test] ERROR: Services failed to become healthy within timeout."
    grpcurl -plaintext -import-path "${PROTO_TMP_DIR}" -proto health.proto 127.0.0.1:50052 grpc.health.v1.Health/Check || true
    grpcurl -plaintext -import-path "${PROTO_TMP_DIR}" -proto health.proto 127.0.0.1:50051 grpc.health.v1.Health/Check || true
    docker logs "${UTILITY_CONTAINER}" || true
    docker logs "${BFF_CONTAINER}" || true
    exit 1
  fi
  sleep 1
done

echo "[smoke-test] Verifying E2E RPC: backend-api (:50051) -> utility-service (:50052) Waiwai..."
WAIWAI_RES=$(grpcurl -plaintext \
  -import-path packages/contracts/proto \
  -proto utility.proto \
  -d '{"data":"{}"}' \
  127.0.0.1:50051 \
  mtg_card_stock.utility.UtilityService/Waiwai)

echo "[smoke-test] Waiwai response: ${WAIWAI_RES}"
if ! echo "${WAIWAI_RES}" | grep -q '"ok": true'; then
  echo "[smoke-test] ERROR: Expected ok=true from Waiwai RPC!"
  exit 1
fi

echo "[smoke-test] SUCCESS: Production container build & E2E gRPC verification passed!"
