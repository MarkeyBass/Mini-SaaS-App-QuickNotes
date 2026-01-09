#!/bin/bash

echo "=== Testing Redis Cache ==="
echo ""

# Start monitoring Redis in background
docker exec quicknotes-redis redis-cli MONITOR > /tmp/redis-monitor.log 2>&1 &
MONITOR_PID=$!
sleep 1

# Get token
echo "1. Getting auth token..."
TOKEN=$(curl -s -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"testuser@example.com","password":"Test123!"}' | jq -r '.accessToken')
echo "Token obtained: ${TOKEN:0:20}..."
echo ""

# Do a search
echo "2. Searching notes (should trigger cache SET)..."
curl -s "http://localhost:3000/notes/search?tags=test" \
  -H "Authorization: Bearer $TOKEN" | jq '.'
echo ""

sleep 2

# Kill monitor
kill $MONITOR_PID 2>/dev/null

# Show Redis activity
echo "3. Redis activity log:"
cat /tmp/redis-monitor.log | grep -i "set\|get"
echo ""

# Check keys
echo "4. Keys in Redis:"
docker exec quicknotes-redis redis-cli KEYS "*"
echo ""

# Clean up
rm /tmp/redis-monitor.log
