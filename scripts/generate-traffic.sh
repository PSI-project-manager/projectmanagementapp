#!/usr/bin/env bash
# Generates API traffic against the local backend so metrics show up in Grafana.
# Mixes successful requests with deliberate 400/401/403/404 responses.
# The traffic itself is read-only; if the db has no projects, a small demo project
# with 5 items is created first so item requests have something to return.
#
# Usage: scripts/generate-traffic.sh [duration_seconds=600] [workers=2]
#   BASE_URL=http://localhost:8080 scripts/generate-traffic.sh 1800 4
#
# Needs: bash, curl. Uses the seeded dev accounts from the README.

set -euo pipefail

DURATION="${1:-600}"
WORKERS="${2:-2}"
BASE_URL="${BASE_URL:-http://localhost:8080}"

ADMIN_EMAIL="admin@test.local"
ADMIN_PASSWORD="TestAdmin123!"
CONTRIBUTOR_EMAIL="contributor@test.local"
CONTRIBUTOR_PASSWORD="Test1234!"

json_field() { grep -o "\"$1\":[0-9]*" | head -n1 | cut -d: -f2 || true; }

# sets TOKEN and USER_ID for the given credentials
login() {
    local body
    body=$(curl -s -X POST "$BASE_URL/api/auth/login" \
        -H "Content-Type: application/json" \
        -d "{\"email\":\"$1\",\"password\":\"$2\"}")
    TOKEN=$(sed -n 's/.*"token":"\([^"]*\)".*/\1/p' <<<"$body")
    USER_ID=$(json_field userId <<<"$body")
}

# admin-authenticated JSON call, prints the response body
api() {
    curl -s -X "$1" "$BASE_URL$2" -H "Authorization: Bearer $ADMIN_TOKEN" \
        -H "Content-Type: application/json" ${3:+-d "$3"}
}

if ! curl -s -f -o /dev/null "$BASE_URL/api/health"; then
    echo "Backend is not reachable at $BASE_URL (is docker compose up?)" >&2
    exit 1
fi

login "$ADMIN_EMAIL" "$ADMIN_PASSWORD"
ADMIN_TOKEN=$TOKEN ADMIN_ID=$USER_ID
login "$CONTRIBUTOR_EMAIL" "$CONTRIBUTOR_PASSWORD"
CONTRIBUTOR_TOKEN=$TOKEN CONTRIBUTOR_ID=$USER_ID
if [[ -z "$ADMIN_TOKEN" || -z "$CONTRIBUTOR_TOKEN" ]]; then
    echo "Login failed: are the seeded dev accounts present?" >&2
    exit 1
fi

# an empty dev db would make every item request a 404, so seed one demo project once
if [[ -z "$(api GET /api/projects | json_field id)" ]]; then
    echo "No projects found, creating a demo project with a few items..."
    STATUS_ID=$(api GET /api/statuses | json_field id)
    [[ -z "$STATUS_ID" ]] && STATUS_ID=$(api POST /api/statuses '{"name":"To Do"}' | json_field id)
    TYPE_ID=$(api GET /api/item-types | json_field id)
    [[ -z "$TYPE_ID" ]] && TYPE_ID=$(api POST /api/item-types '{"name":"Task"}' | json_field id)
    PROJECT_ID=$(api POST /api/projects \
        "{\"name\":\"Traffic demo\",\"description\":\"Created by scripts/generate-traffic.sh\",\"createdByUserId\":$ADMIN_ID}" |
        json_field id)
    api POST "/api/projects/$PROJECT_ID/users" "{\"userId\":$CONTRIBUTOR_ID}" >/dev/null
    for i in 1 2 3 4 5; do
        api POST /api/items \
            "{\"title\":\"Demo item $i\",\"description\":\"Traffic test\",\"projectId\":$PROJECT_ID,\"itemTypeId\":$TYPE_ID,\"statusId\":$STATUS_ID}" \
            >/dev/null
    done
fi

# collect real ids so item requests hit existing rows
mapfile -t PROJECT_IDS < <(api GET /api/projects | grep -o '"id":[0-9]*' | cut -d: -f2)
if [[ ${#PROJECT_IDS[@]} -eq 0 ]]; then
    echo "Could not find or create a project" >&2
    exit 1
fi
mapfile -t ITEM_IDS < <(
    for p in "${PROJECT_IDS[@]}"; do
        curl -s "$BASE_URL/api/items?projectId=$p" -H "Authorization: Bearer $ADMIN_TOKEN" |
            grep -o '"id":[0-9]*' | cut -d: -f2
    done
)
if [[ ${#ITEM_IDS[@]} -eq 0 ]]; then
    ITEM_IDS=(1)
fi

pick() {
    local arr=("$@")
    echo "${arr[RANDOM % ${#arr[@]}]}"
}

# one request; prints "<status> <method> <path>"
request() {
    local token="$1" method="$2" path="$3" data="${4:-}"
    local args=(-s -o /dev/null -w "%{http_code}" -X "$method")
    [[ -n "$token" ]] && args+=(-H "Authorization: Bearer $token")
    [[ -n "$data" ]] && args+=(-H "Content-Type: application/json" -d "$data")
    echo "$(curl "${args[@]}" "$BASE_URL$path") $method $path"
}

worker() {
    local end=$((SECONDS + DURATION))
    while ((SECONDS < end)); do
        local token project item
        token=$(pick "$ADMIN_TOKEN" "$CONTRIBUTOR_TOKEN")
        project=$(pick "${PROJECT_IDS[@]}")
        item=$(pick "${ITEM_IDS[@]}")

        # weighted: mostly successful reads, some errors
        case $((RANDOM % 20)) in
            0 | 1 | 2) request "$token" GET "/api/projects" ;;
            3 | 4) request "$token" GET "/api/projects/paged?pageNumber=1&pageSize=10" ;;
            5 | 6 | 7) request "$token" GET "/api/items?projectId=$project" ;;
            8 | 9) request "$token" GET "/api/items/paged?projectId=$project&pageNumber=1&pageSize=20" ;;
            10 | 11) request "$token" GET "/api/items/$item" ;;
            12) request "$token" GET "/api/statuses" ;;
            13) request "$token" GET "/api/item-types" ;;
            14) request "$ADMIN_TOKEN" GET "/api/users" ;;
            15) request "" GET "/api/health" ;;
            16) request "$token" GET "/api/items/999999" ;;              # 404
            17) request "" GET "/api/projects" ;;                        # 401
            18) request "$CONTRIBUTOR_TOKEN" GET "/api/users" ;;         # 403
            19) request "" POST "/api/auth/login" '{"email":"","password":""}' ;; # 400
        esac

        # 0.5-2s between requests, about 1-2 req/s overall with the default 2 workers
        local ms=$((500 + RANDOM % 1501))
        sleep "$((ms / 1000)).$(printf '%03d' $((ms % 1000)))"
    done
}

LOG=$(mktemp)
trap 'rm -f "$LOG"' EXIT

echo "Sending traffic to $BASE_URL for ${DURATION}s with $WORKERS workers..."
for _ in $(seq "$WORKERS"); do
    worker >>"$LOG" &
done
wait

echo
echo "Requests by status code:"
cut -d' ' -f1 "$LOG" | sort | uniq -c | sort -rn
echo "Total: $(wc -l <"$LOG")"
