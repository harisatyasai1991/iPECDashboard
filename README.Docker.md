# Docker Setup for Project Tracking Application

This guide explains how to run the Project Tracking Application using Docker.

## Prerequisites

- Docker Engine 20.10+
- Docker Compose 2.0+

## Quick Start

### Development Mode (with hot-reload)

```bash
# Start all services in development mode
docker-compose -f docker-compose.dev.yml up --build

# Or run in detached mode
docker-compose -f docker-compose.dev.yml up -d --build
```

**Access the application:**
- Frontend: http://localhost:3000
- Backend API: http://localhost:8001/api
- MongoDB: localhost:27017

### Production Mode

```bash
# 1. Copy and configure environment variables
cp .env.example .env
# Edit .env with your production values

# 2. Build and start all services
docker-compose up --build -d

# Or use explicit file
docker-compose -f docker-compose.yml up --build -d
```

**Access the application:**
- Application: http://localhost (port 80)
- API is proxied through Nginx at /api

## Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `MONGO_ROOT_USERNAME` | MongoDB root username | admin |
| `MONGO_ROOT_PASSWORD` | MongoDB root password | password123 |
| `MONGO_DB_NAME` | Database name | project_tracker |
| `JWT_SECRET` | JWT signing secret | (change in production!) |
| `REACT_APP_BACKEND_URL` | Backend URL for frontend | (empty for relative) |

### Important: Security

For production deployment, **always change**:
1. `MONGO_ROOT_PASSWORD` - Use a strong password
2. `JWT_SECRET` - Use a random 32+ character string

Generate a secure JWT secret:
```bash
openssl rand -base64 32
```

## Common Commands

```bash
# View logs
docker-compose logs -f
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f mongodb

# Stop all services
docker-compose down

# Stop and remove volumes (WARNING: deletes data!)
docker-compose down -v

# Rebuild a specific service
docker-compose build backend
docker-compose up -d backend

# Execute commands in containers
docker-compose exec backend bash
docker-compose exec mongodb mongosh

# View running containers
docker-compose ps
```

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                     Docker Network                       │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐ │
│  │   Frontend  │    │   Backend   │    │   MongoDB   │ │
│  │   (Nginx)   │───▶│  (FastAPI)  │───▶│   (Mongo)   │ │
│  │   Port 80   │    │  Port 8001  │    │  Port 27017 │ │
│  └─────────────┘    └─────────────┘    └─────────────┘ │
│         │                                      │        │
│         │              Volume Mount            │        │
│         ▼                                      ▼        │
│  ┌─────────────┐                      ┌─────────────┐  │
│  │ Static Files│                      │ mongodb_data│  │
│  └─────────────┘                      └─────────────┘  │
└─────────────────────────────────────────────────────────┘
```

## Troubleshooting

### Backend won't start
```bash
# Check logs
docker-compose logs backend

# Verify MongoDB is healthy
docker-compose ps mongodb
```

### Frontend shows blank page
```bash
# Check if build completed
docker-compose logs frontend

# Verify nginx config
docker-compose exec frontend cat /etc/nginx/nginx.conf
```

### MongoDB connection issues
```bash
# Test MongoDB connection
docker-compose exec mongodb mongosh -u admin -p password123 --authenticationDatabase admin

# Check MongoDB logs
docker-compose logs mongodb
```

### Hot-reload not working (Development)
```bash
# Ensure volumes are mounted correctly
docker-compose -f docker-compose.dev.yml down
docker-compose -f docker-compose.dev.yml up --build
```

## Data Persistence

MongoDB data is persisted in a Docker volume:
- Production: `mongodb_data`
- Development: `mongodb_data_dev`

To backup data:
```bash
docker-compose exec mongodb mongodump --out /data/backup
docker cp project-tracker-mongodb:/data/backup ./backup
```

To restore data:
```bash
docker cp ./backup project-tracker-mongodb:/data/backup
docker-compose exec mongodb mongorestore /data/backup
```

## SSL/HTTPS Setup

For production with HTTPS, consider:
1. Using a reverse proxy (Traefik, nginx-proxy)
2. Let's Encrypt with certbot
3. Cloud load balancer (AWS ALB, GCP Load Balancer)

Example with Traefik labels in docker-compose:
```yaml
frontend:
  labels:
    - "traefik.enable=true"
    - "traefik.http.routers.frontend.rule=Host(`yourdomain.com`)"
    - "traefik.http.routers.frontend.tls.certresolver=letsencrypt"
```
