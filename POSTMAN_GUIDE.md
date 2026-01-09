# Postman Testing Guide for QuickNotes API

## Setup

Base URL: `http://localhost:3000`

## Test Flow

### 1. Health Check (No Auth Required)

**GET** `http://localhost:3000/health`

Expected response:
```json
{
  "status": "ok",
  "info": {
    "database": { "status": "up" },
    "redis": { "status": "up" }
  },
  "error": {},
  "details": {
    "database": { "status": "up" },
    "redis": { "status": "up" }
  }
}
```

### 2. Register a New User

**POST** `http://localhost:3000/auth/register`

Headers:
```
Content-Type: application/json
```

Body (raw JSON):
```json
{
  "email": "test@example.com",
  "password": "password123",
  "name": "Test User"
}
```

Expected response:
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "email": "test@example.com",
    "name": "Test User"
  }
}
```

**Save the `accessToken` - you'll need it for authenticated requests!**

### 3. Login

**POST** `http://localhost:3000/auth/login`

Headers:
```
Content-Type: application/json
```

Body (raw JSON):
```json
{
  "email": "test@example.com",
  "password": "password123"
}
```

Expected response:
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### 4. Create a Note (Requires Auth)

**POST** `http://localhost:3000/notes`

Headers:
```
Content-Type: application/json
Authorization: Bearer YOUR_ACCESS_TOKEN_HERE
```

Body (raw JSON):
```json
{
  "title": "My First Note",
  "content": "This is the content of my note",
  "tags": ["work", "important"]
}
```

Expected response:
```json
{
  "id": 1,
  "userId": 1,
  "title": "My First Note",
  "content": "This is the content of my note",
  "tags": ["work", "important"],
  "createdAt": "2026-01-09T08:00:00.000Z",
  "updatedAt": "2026-01-09T08:00:00.000Z"
}
```

### 5. Get All Notes (Requires Auth)

**GET** `http://localhost:3000/notes`

Headers:
```
Authorization: Bearer YOUR_ACCESS_TOKEN_HERE
```

Expected response:
```json
[
  {
    "id": 1,
    "userId": 1,
    "title": "My First Note",
    "content": "This is the content of my note",
    "tags": ["work", "important"],
    "createdAt": "2026-01-09T08:00:00.000Z",
    "updatedAt": "2026-01-09T08:00:00.000Z"
  }
]
```

### 6. Get One Note (Requires Auth)

**GET** `http://localhost:3000/notes/1`

Headers:
```
Authorization: Bearer YOUR_ACCESS_TOKEN_HERE
```

Expected response: (same as single note above)

### 7. Search Notes by Tags (Requires Auth)

**GET** `http://localhost:3000/notes/search?tags=work,important`

Headers:
```
Authorization: Bearer YOUR_ACCESS_TOKEN_HERE
```

Expected response: Array of notes matching the tags (cached in Redis for 30 seconds)

### 8. Update a Note (Requires Auth)

**PUT** `http://localhost:3000/notes/1`

Headers:
```
Content-Type: application/json
Authorization: Bearer YOUR_ACCESS_TOKEN_HERE
```

Body (raw JSON):
```json
{
  "title": "Updated Title",
  "content": "Updated content",
  "tags": ["work", "important", "updated"]
}
```

Expected response: Updated note object

### 9. Delete a Note (Requires Auth)

**DELETE** `http://localhost:3000/notes/1`

Headers:
```
Authorization: Bearer YOUR_ACCESS_TOKEN_HERE
```

Expected response:
```json
{
  "deleted": true
}
```

### 10. Metrics (No Auth Required)

**GET** `http://localhost:3000/metrics`

Expected response: Prometheus-compatible metrics in plain text format

## Setting Up Authorization in Postman

### Option 1: Manual Header
Add a header to each authenticated request:
- Key: `Authorization`
- Value: `Bearer YOUR_ACCESS_TOKEN_HERE`

### Option 2: Collection-Level Auth (Recommended)
1. Create a new Collection in Postman
2. Go to Collection → Authorization
3. Select Type: "Bearer Token"
4. Paste your token in the "Token" field
5. All requests in the collection will inherit this auth

### Option 3: Environment Variable (Best Practice)
1. Create a new Environment
2. Add variable: `token`
3. After login/register, manually copy the token and set it in the environment
4. In Authorization headers, use: `Bearer {{token}}`

## Common Issues

### 401 Unauthorized
- Your token expired (tokens last 1 hour by default)
- You forgot to include the `Authorization` header
- Token is malformed (make sure it starts with `Bearer `)

### 404 Not Found
- Check the endpoint URL
- For note operations, ensure the note ID exists and belongs to your user

### 400 Bad Request
- Missing required fields in the body
- Invalid email format
- Password too short

## Testing the Load Balancer

The docker-compose setup runs 2 API instances behind NGINX. To verify load balancing:

1. Make multiple requests to any endpoint
2. Check logs: `docker logs quicknotes-api-1` and `docker logs quicknotes-api-2`
3. You should see requests distributed between both instances

## Redis Caching Test

1. Search notes by tags: `GET /notes/search?tags=work`
2. Check response time (should be slower first time)
3. Repeat the same search within 30 seconds
4. Response should be faster (served from cache)
5. Wait 30+ seconds and search again (cache expired, slower again)
