#!/bin/bash

# QuickNotes API Test Script
# Usage: ./test-api.sh

BASE_URL="http://localhost:3000"

echo "=== QuickNotes API Test ==="
echo ""

# 1. Health Check
echo "1. Testing /health endpoint..."
curl -s "$BASE_URL/health" | jq '.'
echo ""
echo ""

# 2. Register
echo "2. Registering new user..."
REGISTER_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "name": "Test User"
  }')

echo "$REGISTER_RESPONSE" | jq '.'
TOKEN=$(echo "$REGISTER_RESPONSE" | jq -r '.accessToken')
echo ""
echo "Token: $TOKEN"
echo ""
echo ""

# 3. Create Note
echo "3. Creating a note..."
curl -s -X POST "$BASE_URL/notes" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "title": "My First Note",
    "content": "This is a test note",
    "tags": ["test", "demo"]
  }' | jq '.'
echo ""
echo ""

# 4. Get All Notes
echo "4. Getting all notes..."
curl -s "$BASE_URL/notes" \
  -H "Authorization: Bearer $TOKEN" | jq '.'
echo ""
echo ""

# 5. Search by tags
echo "5. Searching notes by tags..."
curl -s "$BASE_URL/notes/search?tags=test,demo" \
  -H "Authorization: Bearer $TOKEN" | jq '.'
echo ""
echo ""

# 6. Metrics
echo "6. Getting Prometheus metrics..."
curl -s "$BASE_URL/metrics" | head -20
echo ""
echo "... (truncated)"
echo ""

echo "=== Test Complete ==="
echo ""
echo "To use the token in Postman, use:"
echo "Authorization: Bearer $TOKEN"
