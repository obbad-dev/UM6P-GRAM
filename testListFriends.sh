#!/bin/bash

# ============================================================
# testListFriends.sh — Live curl tests for GET /api/friends
# ============================================================

BASE_URL="http://localhost:8080/api"

# ------------------------------------------------------------
# 0. Setup: ensure two users exist, log in, & add a friend
# ------------------------------------------------------------
echo "=== 0. Setup: register, log in, and ensure at least 1 friend ==="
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

# Add target friend so GET /api/friends has at least one item to show
curl -sS -o /dev/null -X PUT -b /tmp/cookies.txt "$BASE_URL/friends/$TARGET_ID"

echo "Logged in as caller ID=$CALLER_ID; target ID=$TARGET_ID"
echo ""

# ------------------------------------------------------------
# 1. Signed in: /api/friends -> expect 200, { items, nextCursor }
# ------------------------------------------------------------
echo "=== 1. Signed in: GET /api/friends (expect 200, { items, nextCursor }) ==="
curl -sS -i -b /tmp/cookies.txt "$BASE_URL/friends"
echo ""
echo ""

# ------------------------------------------------------------
# 2. Signed in: ?afterId=2147483647 -> expect 200, empty items, nextCursor: null
# ------------------------------------------------------------
echo "=== 2. Signed in: GET /api/friends?afterId=2147483647 (expect 200, empty items & nextCursor: null) ==="
curl -sS -i -b /tmp/cookies.txt "$BASE_URL/friends?afterId=2147483647"
echo ""
echo ""

# ------------------------------------------------------------
# 3. Signed in: ?afterId=abc or ?afterId=0 -> expect 400
# ------------------------------------------------------------
echo "=== 3a. Signed in: GET /api/friends?afterId=abc (expect 400) ==="
curl -sS -i -b /tmp/cookies.txt "$BASE_URL/friends?afterId=abc"
echo ""
echo ""

echo "=== 3b. Signed in: GET /api/friends?afterId=0 (expect 400) ==="
curl -sS -i -b /tmp/cookies.txt "$BASE_URL/friends?afterId=0"
echo ""
echo ""

# ------------------------------------------------------------
# 4. Signed in: ?callerId=14 -> expect 400
# ------------------------------------------------------------
echo "=== 4. Signed in: GET /api/friends?callerId=14 (expect 400 - forbidden query param) ==="
curl -sS -i -b /tmp/cookies.txt "$BASE_URL/friends?callerId=14"
echo ""
echo ""

# ------------------------------------------------------------
# 5. Without a session cookie -> expect 401
# ------------------------------------------------------------
echo "=== 5. Without a session cookie: GET /api/friends (expect 401) ==="
curl -sS -i "$BASE_URL/friends"
echo ""

# Clean up temporary cookie file
rm -f /tmp/cookies.txt
