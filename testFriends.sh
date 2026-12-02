#!/bin/bash

# ============================================================
# testFriends.sh — Live curl tests for PUT /api/friends/:friendId
# ============================================================

BASE_URL="http://localhost:8080/api"

# ------------------------------------------------------------
# 0. Setup: ensure two distinct users exist & get their IDs
# ------------------------------------------------------------
echo "=== 0. Setup: register & log in two test users ==="
curl -sS -o /dev/null -X POST "$BASE_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"username":"friend_target","email":"friend_target@example.com","password":"StrongPassword123"}'

TARGET_ID=$(curl -sS -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"friend_target@example.com","password":"StrongPassword123"}' \
  | sed -n 's/.*"id"[[:space:]]*:[[:space:]]*\([0-9][0-9]*\).*/\1/p')

curl -sS -o /dev/null -X POST "$BASE_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"username":"friend_caller","email":"friend_caller@example.com","password":"StrongPassword123"}'

# Log in freshly as friend_caller and save cookie to /tmp/cookies.txt
CALLER_ID=$(curl -sS -c /tmp/cookies.txt -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"friend_caller@example.com","password":"StrongPassword123"}' \
  | sed -n 's/.*"id"[[:space:]]*:[[:space:]]*\([0-9][0-9]*\).*/\1/p')

if [ -z "$CALLER_ID" ] || [ -z "$TARGET_ID" ]; then
  echo "Error: failed to get caller/target IDs (make sure http://localhost:8080 is running)"
  rm -f /tmp/cookies.txt
  exit 1
fi

echo "Logged in as caller ID=$CALLER_ID; target ID=$TARGET_ID"
echo ""

# ------------------------------------------------------------
# 1. First add -> expect HTTP 204; bytes 0
# ------------------------------------------------------------
echo "=== 1. First add (expect HTTP 204; bytes 0) ==="
curl -sS -X PUT \
  -b /tmp/cookies.txt \
  "$BASE_URL/friends/$TARGET_ID" \
  -o /dev/null \
  -w 'HTTP %{http_code}; bytes %{size_download}\n'
echo ""

# ------------------------------------------------------------
# 2. Repeat the same add -> expect HTTP 204; bytes 0
# ------------------------------------------------------------
echo "=== 2. Repeat the same add (expect HTTP 204; bytes 0) ==="
curl -sS -X PUT \
  -b /tmp/cookies.txt \
  "$BASE_URL/friends/$TARGET_ID" \
  -o /dev/null \
  -w 'HTTP %{http_code}; bytes %{size_download}\n'
echo ""

# ------------------------------------------------------------
# 3. Without a cookie -> expect HTTP 401
# ------------------------------------------------------------
echo "=== 3. Without a cookie (expect HTTP 401) ==="
curl -sS -X PUT \
  "$BASE_URL/friends/$TARGET_ID" \
  -o /dev/null \
  -w 'HTTP %{http_code}; bytes %{size_download}\n'
echo ""

# ------------------------------------------------------------
# 4. Invalid ID, zero, or your own ID -> expect HTTP 400
# ------------------------------------------------------------
echo "=== 4a. Invalid ID 'abc' (expect HTTP 400) ==="
curl -sS -X PUT \
  -b /tmp/cookies.txt \
  "$BASE_URL/friends/abc" \
  -o /dev/null \
  -w 'HTTP %{http_code}; bytes %{size_download}\n'
echo ""

echo "=== 4b. Zero ID '0' (expect HTTP 400) ==="
curl -sS -X PUT \
  -b /tmp/cookies.txt \
  "$BASE_URL/friends/0" \
  -o /dev/null \
  -w 'HTTP %{http_code}; bytes %{size_download}\n'
echo ""

echo "=== 4c. Your own ID '$CALLER_ID' (expect HTTP 400) ==="
curl -sS -X PUT \
  -b /tmp/cookies.txt \
  "$BASE_URL/friends/$CALLER_ID" \
  -o /dev/null \
  -w 'HTTP %{http_code}; bytes %{size_download}\n'
echo ""

# ------------------------------------------------------------
# 5. Valid ID of a missing user -> expect HTTP 404
# ------------------------------------------------------------
echo "=== 5. Valid ID of a missing user '999999' (expect HTTP 404) ==="
curl -sS -X PUT \
  -b /tmp/cookies.txt \
  "$BASE_URL/friends/999999" \
  -o /dev/null \
  -w 'HTTP %{http_code}; bytes %{size_download}\n'
echo ""

# Clean up temporary cookie file
rm -f /tmp/cookies.txt
