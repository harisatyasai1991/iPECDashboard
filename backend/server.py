from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import shutil
import re
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
from openpyxl import Workbook, load_workbook
import openpyxl.styles
from io import BytesIO
from fastapi.responses import StreamingResponse, FileResponse
import zipfile

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Create uploads directory
UPLOADS_DIR = ROOT_DIR / 'uploads'
UPLOADS_DIR.mkdir(exist_ok=True)

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.getenv('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION_HOURS = 24

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

security = HTTPBearer()

# Pydantic Models
class UserCreate(BaseModel):
    username: str
    password: str
    full_name: Optional[str] = None
    role: Optional[str] = "project_manager"  # master_admin or project_manager
    assigned_phases: Optional[List[str]] = []  # Phase IDs this user can access
    timezone: Optional[str] = None  # User's preferred timezone (e.g., "Asia/Riyadh", "Asia/Kolkata")

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    role: Optional[str] = None
    assigned_phases: Optional[List[str]] = None
    is_active: Optional[bool] = None
    timezone: Optional[str] = None

class UserLogin(BaseModel):
    username: str
    password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    username: str
    full_name: Optional[str] = None
    role: Optional[str] = "project_manager"
    assigned_phases: Optional[List[str]] = []
    is_active: Optional[bool] = True
    timezone: Optional[str] = None  # User's preferred timezone
    created_at: str

class TokenResponse(BaseModel):
    token: str
    user: User

# Audit Log Models
class AuditLog(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    timestamp: str
    user_id: str
    username: str
    action: str  # create, update, delete
    entity_type: str  # progress, substation, phase, user, activity, stage
    entity_id: str
    entity_name: str
    changes: Optional[Dict[str, Any]] = None  # {field: {old: x, new: y}}
    details: Optional[str] = None

# Default stage duration percentages (total should be 100%)
DEFAULT_STAGE_DURATIONS = {
    "Survey Stage": 8,
    "Stage 1 & 2 Installation": 25,
    "Stage 3 Installation": 25,
    "Testing & Commissioning": 25,
    "Training": 17
}

class StageDuration(BaseModel):
    stage_name: str
    duration_percentage: float  # Percentage of total phase duration

class Phase(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    substation_count: int
    start_date: Optional[str] = None
    target_end_date: Optional[str] = None
    stage_durations: Optional[List[StageDuration]] = None  # Configurable stage durations
    created_at: str

class PhaseCreate(BaseModel):
    name: str
    substation_count: int
    start_date: Optional[str] = None
    target_end_date: Optional[str] = None
    stage_durations: Optional[List[StageDuration]] = None

class Substation(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    phase_id: str
    region: str
    category: Optional[str] = None
    planned_start_date: Optional[str] = None  # When work begins on this substation
    code: Optional[str] = None  # Short code for file naming (e.g., ALNB for Al Nabaj)
    created_at: str

class SubstationCreate(BaseModel):
    name: str
    phase_id: str
    region: str
    category: Optional[str] = None
    planned_start_date: Optional[str] = None
    code: Optional[str] = None

class Stage(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    order: int
    weightage: float
    created_at: str

class StageCreate(BaseModel):
    name: str
    order: int
    weightage: float

class Activity(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    stage_id: str
    weightage: float
    order: Optional[int] = 0
    is_last_step: Optional[bool] = False
    created_at: str

class ActivityCreate(BaseModel):
    name: str
    stage_id: str
    weightage: float
    order: Optional[int] = 0
    is_last_step: Optional[bool] = False

class FileAttachment(BaseModel):
    id: str
    original_name: str
    stored_name: str  # Auto-generated name
    file_path: str
    file_size: int
    mime_type: str
    uploaded_at: str
    uploaded_by: str

class Progress(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    substation_id: str
    activity_id: str
    completed: bool
    completed_at: Optional[str] = None  # Date when activity was completed
    planned_date: Optional[str] = None  # Auto-calculated planned completion date
    notes: Optional[str] = None
    attachments: Optional[List[FileAttachment]] = None
    updated_at: str
    updated_by: str

class ProgressUpdate(BaseModel):
    completed: Optional[bool] = None
    completed_at: Optional[str] = None  # ISO date string (YYYY-MM-DD)
    planned_date: Optional[str] = None
    planning_notes: Optional[str] = None
    notes: Optional[str] = None

class SubstationLock(BaseModel):
    model_config = ConfigDict(extra="ignore")
    substation_id: str
    user_id: str
    username: str
    locked_at: str
    version: int

# Helper functions
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_jwt_token(user_id: str, username: str) -> str:
    expiration = datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    payload = {
        'user_id': user_id,
        'username': username,
        'exp': expiration
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def decode_jwt_token(token: str) -> Dict:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> Dict:
    token = credentials.credentials
    payload = decode_jwt_token(token)
    user = await db.users.find_one({'id': payload['user_id']}, {'_id': 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    if not user.get('is_active', True):
        raise HTTPException(status_code=401, detail="User account is deactivated")
    return user

# Role checking helpers
def require_master_admin(user: Dict):
    if user.get('role') != 'master_admin':
        raise HTTPException(status_code=403, detail="Master Admin access required")

def check_phase_access(user: Dict, phase_id: str):
    """Check if user has access to the given phase"""
    if user.get('role') == 'master_admin':
        return True
    assigned_phases = user.get('assigned_phases', [])
    if phase_id not in assigned_phases:
        raise HTTPException(status_code=403, detail="You don't have access to this project")
    return True

# Audit logging function
async def log_audit(
    user: Dict,
    action: str,
    entity_type: str,
    entity_id: str,
    entity_name: str,
    changes: Optional[Dict] = None,
    details: Optional[str] = None
):
    """Log an audit entry for tracking changes"""
    audit_entry = {
        'id': str(uuid.uuid4()),
        'timestamp': datetime.now(timezone.utc).isoformat(),
        'user_id': user.get('id', 'system'),
        'username': user.get('username', 'system'),
        'action': action,
        'entity_type': entity_type,
        'entity_id': entity_id,
        'entity_name': entity_name,
        'changes': changes,
        'details': details
    }
    await db.audit_logs.insert_one(audit_entry)

# Health Check Endpoint
@api_router.get("/health")
async def health_check():
    """Health check endpoint for Docker/Kubernetes"""
    try:
        # Verify MongoDB connection
        await db.command('ping')
        return {
            "status": "healthy",
            "service": "project-tracker-backend",
            "database": "connected",
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
    except Exception as e:
        return {
            "status": "unhealthy",
            "service": "project-tracker-backend",
            "database": "disconnected",
            "error": str(e),
            "timestamp": datetime.now(timezone.utc).isoformat()
        }

# Auth Routes
@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    # Check if username exists
    existing_user = await db.users.find_one({'username': user_data.username})
    if existing_user:
        raise HTTPException(status_code=400, detail="Username already exists")
    
    user_id = str(uuid.uuid4())
    user_doc = {
        'id': user_id,
        'username': user_data.username,
        'password': hash_password(user_data.password),
        'full_name': user_data.full_name,
        'role': user_data.role or 'project_manager',
        'assigned_phases': user_data.assigned_phases or [],
        'is_active': True,
        'created_at': datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user_doc)
    
    token = create_jwt_token(user_id, user_data.username)
    user = User(
        id=user_id,
        username=user_data.username,
        full_name=user_data.full_name,
        role=user_doc['role'],
        assigned_phases=user_doc['assigned_phases'],
        is_active=True,
        created_at=user_doc['created_at']
    )
    
    return TokenResponse(token=token, user=user)

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(login_data: UserLogin):
    user = await db.users.find_one({'username': login_data.username})
    if not user or not verify_password(login_data.password, user['password']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not user.get('is_active', True):
        raise HTTPException(status_code=401, detail="Account is deactivated")
    
    token = create_jwt_token(user['id'], user['username'])
    user_obj = User(
        id=user['id'],
        username=user['username'],
        full_name=user.get('full_name'),
        role=user.get('role', 'project_manager'),
        assigned_phases=user.get('assigned_phases', []),
        is_active=user.get('is_active', True),
        created_at=user['created_at']
    )
    
    return TokenResponse(token=token, user=user_obj)

# User Management Routes (Master Admin only)
@api_router.get("/users", response_model=List[User])
async def get_users(current_user: Dict = Depends(get_current_user)):
    require_master_admin(current_user)
    users = await db.users.find({}, {'_id': 0, 'password': 0}).to_list(1000)
    return [User(**u) for u in users]

@api_router.post("/users", response_model=User)
async def create_user(user_data: UserCreate, current_user: Dict = Depends(get_current_user)):
    require_master_admin(current_user)
    
    existing_user = await db.users.find_one({'username': user_data.username})
    if existing_user:
        raise HTTPException(status_code=400, detail="Username already exists")
    
    user_id = str(uuid.uuid4())
    user_doc = {
        'id': user_id,
        'username': user_data.username,
        'password': hash_password(user_data.password),
        'full_name': user_data.full_name,
        'role': user_data.role or 'project_manager',
        'assigned_phases': user_data.assigned_phases or [],
        'is_active': True,
        'created_at': datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user_doc)
    
    # Log audit
    await log_audit(
        current_user, 'create', 'user', user_id, user_data.username,
        details=f"Created user with role: {user_doc['role']}"
    )
    
    return User(**{k: v for k, v in user_doc.items() if k != 'password'})

@api_router.put("/users/{user_id}", response_model=User)
async def update_user(user_id: str, user_data: UserUpdate, current_user: Dict = Depends(get_current_user)):
    require_master_admin(current_user)
    
    existing_user = await db.users.find_one({'id': user_id}, {'_id': 0})
    if not existing_user:
        raise HTTPException(status_code=404, detail="User not found")
    
    update_fields = {}
    changes = {}
    
    if user_data.full_name is not None:
        changes['full_name'] = {'old': existing_user.get('full_name'), 'new': user_data.full_name}
        update_fields['full_name'] = user_data.full_name
    if user_data.role is not None:
        changes['role'] = {'old': existing_user.get('role'), 'new': user_data.role}
        update_fields['role'] = user_data.role
    if user_data.assigned_phases is not None:
        changes['assigned_phases'] = {'old': existing_user.get('assigned_phases', []), 'new': user_data.assigned_phases}
        update_fields['assigned_phases'] = user_data.assigned_phases
    if user_data.is_active is not None:
        changes['is_active'] = {'old': existing_user.get('is_active', True), 'new': user_data.is_active}
        update_fields['is_active'] = user_data.is_active
    if user_data.timezone is not None:
        changes['timezone'] = {'old': existing_user.get('timezone'), 'new': user_data.timezone}
        update_fields['timezone'] = user_data.timezone
    
    if update_fields:
        await db.users.update_one({'id': user_id}, {'$set': update_fields})
        
        # Log audit
        await log_audit(
            current_user, 'update', 'user', user_id, existing_user['username'],
            changes=changes
        )
    
    updated_user = await db.users.find_one({'id': user_id}, {'_id': 0, 'password': 0})
    return User(**updated_user)

# Endpoint for users to update their own timezone preference
class TimezoneUpdate(BaseModel):
    timezone: str

@api_router.put("/users/me/timezone")
async def update_my_timezone(tz_data: TimezoneUpdate, current_user: Dict = Depends(get_current_user)):
    """Allow users to update their own timezone preference"""
    await db.users.update_one(
        {'id': current_user['id']}, 
        {'$set': {'timezone': tz_data.timezone}}
    )
    return {"message": "Timezone updated", "timezone": tz_data.timezone}

@api_router.get("/users/me")
async def get_current_user_profile(current_user: Dict = Depends(get_current_user)):
    """Get current user's profile"""
    user = await db.users.find_one({'id': current_user['id']}, {'_id': 0, 'password': 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return User(**user)

@api_router.put("/users/{user_id}/password")
async def reset_user_password(user_id: str, password_data: dict, current_user: Dict = Depends(get_current_user)):
    require_master_admin(current_user)
    
    existing_user = await db.users.find_one({'id': user_id})
    if not existing_user:
        raise HTTPException(status_code=404, detail="User not found")
    
    new_password = password_data.get('password')
    if not new_password or len(new_password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
    
    await db.users.update_one({'id': user_id}, {'$set': {'password': hash_password(new_password)}})
    
    # Log audit
    await log_audit(
        current_user, 'update', 'user', user_id, existing_user['username'],
        details="Password reset by admin"
    )
    
    return {"message": "Password updated successfully"}

# Audit Trail Routes (Master Admin only)
@api_router.get("/audit-logs")
async def get_audit_logs(
    current_user: Dict = Depends(get_current_user),
    entity_type: Optional[str] = None,
    action: Optional[str] = None,
    user_id: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    limit: int = 100,
    skip: int = 0
):
    require_master_admin(current_user)
    
    query = {}
    if entity_type:
        query['entity_type'] = entity_type
    if action:
        query['action'] = action
    if user_id:
        query['user_id'] = user_id
    if start_date:
        query['timestamp'] = {'$gte': start_date}
    if end_date:
        if 'timestamp' in query:
            query['timestamp']['$lte'] = end_date + 'T23:59:59'
        else:
            query['timestamp'] = {'$lte': end_date + 'T23:59:59'}
    
    total = await db.audit_logs.count_documents(query)
    logs = await db.audit_logs.find(query, {'_id': 0}).sort('timestamp', -1).skip(skip).limit(limit).to_list(limit)
    
    return {
        'total': total,
        'logs': logs,
        'limit': limit,
        'skip': skip
    }

@api_router.get("/audit-logs/stats")
async def get_audit_stats(current_user: Dict = Depends(get_current_user)):
    require_master_admin(current_user)
    
    # Get counts by entity type and action
    pipeline = [
        {'$group': {
            '_id': {'entity_type': '$entity_type', 'action': '$action'},
            'count': {'$sum': 1}
        }}
    ]
    stats = await db.audit_logs.aggregate(pipeline).to_list(100)
    
    # Get recent activity count (last 24 hours)
    yesterday = (datetime.now(timezone.utc) - timedelta(hours=24)).isoformat()
    recent_count = await db.audit_logs.count_documents({'timestamp': {'$gte': yesterday}})
    
    return {
        'breakdown': stats,
        'recent_24h': recent_count
    }

# Phase Routes
@api_router.post("/phases", response_model=Phase)
async def create_phase(phase_data: PhaseCreate, current_user: Dict = Depends(get_current_user)):
    phase_id = str(uuid.uuid4())
    
    # Set default start_date to today if not provided
    start_date = phase_data.start_date if phase_data.start_date else datetime.now(timezone.utc).date().isoformat()
    
    # Set default target_end_date to 6 months from start_date if not provided
    if phase_data.target_end_date:
        target_end_date = phase_data.target_end_date
    else:
        start_dt = datetime.fromisoformat(start_date)
        # Add 6 months (approximately 180 days)
        target_end_date = (start_dt + timedelta(days=180)).date().isoformat()
    
    # Set default stage durations if not provided
    if phase_data.stage_durations:
        stage_durations = [sd.model_dump() for sd in phase_data.stage_durations]
    else:
        # Use default stage durations
        stage_durations = [
            {"stage_name": name, "duration_percentage": pct}
            for name, pct in DEFAULT_STAGE_DURATIONS.items()
        ]
    
    phase_doc = {
        'id': phase_id,
        'name': phase_data.name,
        'substation_count': phase_data.substation_count,
        'start_date': start_date,
        'target_end_date': target_end_date,
        'stage_durations': stage_durations,
        'created_at': datetime.now(timezone.utc).isoformat()
    }
    await db.phases.insert_one(phase_doc)
    return Phase(**phase_doc)

@api_router.get("/phases", response_model=List[Phase])
async def get_phases():
    phases = await db.phases.find({}, {'_id': 0}).to_list(1000)
    return [Phase(**phase) for phase in phases]

@api_router.put("/phases/{phase_id}", response_model=Phase)
async def update_phase(phase_id: str, phase_data: PhaseCreate, current_user: Dict = Depends(get_current_user)):
    existing = await db.phases.find_one({'id': phase_id}, {'_id': 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Phase not found")
    
    # Process stage durations
    if phase_data.stage_durations:
        stage_durations = [sd.model_dump() for sd in phase_data.stage_durations]
    else:
        stage_durations = existing.get('stage_durations')
    
    update_doc = {
        'name': phase_data.name,
        'substation_count': phase_data.substation_count,
        'start_date': phase_data.start_date or existing.get('start_date'),
        'target_end_date': phase_data.target_end_date or existing.get('target_end_date'),
        'stage_durations': stage_durations
    }
    
    await db.phases.update_one({'id': phase_id}, {'$set': update_doc})
    updated = await db.phases.find_one({'id': phase_id}, {'_id': 0})
    return Phase(**updated)

@api_router.delete("/phases/{phase_id}")
async def delete_phase(phase_id: str, current_user: Dict = Depends(get_current_user)):
    result = await db.phases.delete_one({'id': phase_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Phase not found")
    await db.substations.delete_many({'phase_id': phase_id})
    return {"message": "Phase deleted successfully"}

# Helper function to generate substation code
def generate_substation_code(name: str) -> str:
    """Generate a short code from substation name (e.g., 'Al Nabaj' -> 'ALNB')"""
    words = re.sub(r'[^a-zA-Z\s]', '', name).split()
    if len(words) >= 2:
        return (words[0][:2] + words[1][:2]).upper()
    elif words:
        return words[0][:4].upper()
    return "SUB"

# Substation Routes
@api_router.post("/substations", response_model=Substation)
async def create_substation(substation_data: SubstationCreate, current_user: Dict = Depends(get_current_user)):
    substation_id = str(uuid.uuid4())
    
    # Generate code if not provided
    code = substation_data.code or generate_substation_code(substation_data.name)
    
    substation_doc = {
        'id': substation_id,
        'name': substation_data.name,
        'phase_id': substation_data.phase_id,
        'region': substation_data.region,
        'category': substation_data.category,
        'planned_start_date': substation_data.planned_start_date,
        'code': code,
        'created_at': datetime.now(timezone.utc).isoformat()
    }
    await db.substations.insert_one(substation_doc)
    return Substation(**substation_doc)

@api_router.get("/substations", response_model=List[Substation])
async def get_substations(phase_id: Optional[str] = None, region: Optional[str] = None):
    query = {}
    if phase_id:
        query['phase_id'] = phase_id
    if region:
        query['region'] = region
    substations = await db.substations.find(query, {'_id': 0}).to_list(1000)
    return [Substation(**s) for s in substations]

@api_router.put("/substations/{substation_id}", response_model=Substation)
async def update_substation(substation_id: str, substation_data: SubstationCreate, current_user: Dict = Depends(get_current_user)):
    existing = await db.substations.find_one({'id': substation_id}, {'_id': 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Substation not found")
    
    # Generate code if not provided
    code = substation_data.code or existing.get('code') or generate_substation_code(substation_data.name)
    
    await db.substations.update_one(
        {'id': substation_id},
        {'$set': {
            'name': substation_data.name,
            'region': substation_data.region,
            'category': substation_data.category,
            'planned_start_date': substation_data.planned_start_date,
            'code': code
        }}
    )
    updated = await db.substations.find_one({'id': substation_id}, {'_id': 0})
    return Substation(**updated)

@api_router.delete("/substations/{substation_id}")
async def delete_substation(substation_id: str, current_user: Dict = Depends(get_current_user)):
    result = await db.substations.delete_one({'id': substation_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Substation not found")
    await db.progress.delete_many({'substation_id': substation_id})
    return {"message": "Substation deleted successfully"}

# Stage Routes
@api_router.post("/stages", response_model=Stage)
async def create_stage(stage_data: StageCreate, current_user: Dict = Depends(get_current_user)):
    stage_id = str(uuid.uuid4())
    stage_doc = {
        'id': stage_id,
        'name': stage_data.name,
        'order': stage_data.order,
        'weightage': stage_data.weightage,
        'created_at': datetime.now(timezone.utc).isoformat()
    }
    await db.stages.insert_one(stage_doc)
    return Stage(**stage_doc)

@api_router.get("/stages", response_model=List[Stage])
async def get_stages():
    stages = await db.stages.find({}, {'_id': 0}).sort('order', 1).to_list(1000)
    return [Stage(**stage) for stage in stages]

@api_router.put("/stages/{stage_id}", response_model=Stage)
async def update_stage(stage_id: str, stage_data: StageCreate, current_user: Dict = Depends(get_current_user)):
    result = await db.stages.update_one(
        {'id': stage_id},
        {'$set': {
            'name': stage_data.name,
            'order': stage_data.order,
            'weightage': stage_data.weightage
        }}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Stage not found")
    updated = await db.stages.find_one({'id': stage_id}, {'_id': 0})
    return Stage(**updated)

@api_router.delete("/stages/{stage_id}")
async def delete_stage(stage_id: str, current_user: Dict = Depends(get_current_user)):
    result = await db.stages.delete_one({'id': stage_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Stage not found")
    await db.activities.delete_many({'stage_id': stage_id})
    return {"message": "Stage deleted successfully"}

# Activity Routes
@api_router.post("/activities", response_model=Activity)
async def create_activity(activity_data: ActivityCreate, current_user: Dict = Depends(get_current_user)):
    activity_id = str(uuid.uuid4())
    activity_doc = {
        'id': activity_id,
        'name': activity_data.name,
        'stage_id': activity_data.stage_id,
        'weightage': activity_data.weightage,
        'order': activity_data.order or 0,
        'is_last_step': activity_data.is_last_step or False,
        'created_at': datetime.now(timezone.utc).isoformat()
    }
    
    # If this is marked as last step, ensure no other activity has is_last_step=True
    if activity_data.is_last_step:
        await db.activities.update_many({}, {'$set': {'is_last_step': False}})
    
    await db.activities.insert_one(activity_doc)
    return Activity(**activity_doc)

@api_router.get("/activities", response_model=List[Activity])
async def get_activities(stage_id: Optional[str] = None):
    query = {'stage_id': stage_id} if stage_id else {}
    activities = await db.activities.find(query, {'_id': 0}).to_list(1000)
    # Sort by order field
    activities.sort(key=lambda x: (x.get('order', 0), x.get('created_at', '')))
    return [Activity(**activity) for activity in activities]

@api_router.put("/activities/{activity_id}", response_model=Activity)
async def update_activity(activity_id: str, activity_data: ActivityCreate, current_user: Dict = Depends(get_current_user)):
    # If this is marked as last step, ensure no other activity has is_last_step=True
    if activity_data.is_last_step:
        await db.activities.update_many(
            {'id': {'$ne': activity_id}}, 
            {'$set': {'is_last_step': False}}
        )
    
    result = await db.activities.update_one(
        {'id': activity_id},
        {'$set': {
            'name': activity_data.name,
            'weightage': activity_data.weightage,
            'order': activity_data.order or 0,
            'is_last_step': activity_data.is_last_step or False
        }}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Activity not found")
    updated = await db.activities.find_one({'id': activity_id}, {'_id': 0})
    return Activity(**updated)

@api_router.delete("/activities/{activity_id}")
async def delete_activity(activity_id: str, current_user: Dict = Depends(get_current_user)):
    result = await db.activities.delete_one({'id': activity_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Activity not found")
    await db.progress.delete_many({'activity_id': activity_id})
    return {"message": "Activity deleted successfully"}

# Progress Routes
@api_router.get("/progress")
async def get_progress(substation_id: Optional[str] = None):
    query = {'substation_id': substation_id} if substation_id else {}
    progress_list = await db.progress.find(query, {'_id': 0}).to_list(10000)
    return progress_list

@api_router.put("/progress/{substation_id}/{activity_id}")
async def update_progress(
    substation_id: str,
    activity_id: str,
    progress_data: ProgressUpdate,
    current_user: Dict = Depends(get_current_user)
):
    progress_id = f"{substation_id}_{activity_id}"
    
    # Get existing progress record if any
    existing = await db.progress.find_one({'id': progress_id}, {'_id': 0})
    
    # Get substation and activity names for audit log
    substation = await db.substations.find_one({'id': substation_id}, {'_id': 0})
    activity = await db.activities.find_one({'id': activity_id}, {'_id': 0})
    
    # Build update document - only update fields that are provided
    update_doc = {
        'id': progress_id,
        'substation_id': substation_id,
        'activity_id': activity_id,
        'updated_at': datetime.now(timezone.utc).isoformat(),
        'updated_by': current_user['username']
    }
    
    # Track changes for audit
    changes = {}
    
    # Handle completion status
    if progress_data.completed is not None:
        old_completed = existing.get('completed', False) if existing else False
        if old_completed != progress_data.completed:
            changes['completed'] = {'old': old_completed, 'new': progress_data.completed}
        
        update_doc['completed'] = progress_data.completed
        if progress_data.completed:
            # If completed_at is provided, use it; otherwise use today's date
            if progress_data.completed_at:
                update_doc['completed_at'] = progress_data.completed_at
            elif existing and existing.get('completed_at'):
                # Keep existing date if already completed
                update_doc['completed_at'] = existing['completed_at']
            else:
                # Default to today
                update_doc['completed_at'] = datetime.now(timezone.utc).date().isoformat()
            
            old_date = existing.get('completed_at') if existing else None
            if old_date != update_doc['completed_at']:
                changes['completed_at'] = {'old': old_date, 'new': update_doc['completed_at']}
        else:
            # If unchecked, clear the completion date
            update_doc['completed_at'] = None
            if existing and existing.get('completed_at'):
                changes['completed_at'] = {'old': existing['completed_at'], 'new': None}
    
    # Handle planned_date (for planning tab)
    if progress_data.planned_date is not None:
        old_planned = existing.get('planned_date') if existing else None
        if old_planned != progress_data.planned_date:
            changes['planned_date'] = {'old': old_planned, 'new': progress_data.planned_date}
        update_doc['planned_date'] = progress_data.planned_date
    
    # Handle planning_notes (for planning tab)
    if progress_data.planning_notes is not None:
        update_doc['planning_notes'] = progress_data.planning_notes
    
    # Handle notes
    if progress_data.notes is not None:
        update_doc['notes'] = progress_data.notes
    
    await db.progress.update_one(
        {'id': progress_id},
        {'$set': update_doc},
        upsert=True
    )
    
    # Log audit if there were meaningful changes
    if changes:
        entity_name = f"{substation['name'] if substation else substation_id} - {activity['name'] if activity else activity_id}"
        await log_audit(
            current_user, 
            'update' if existing else 'create', 
            'progress', 
            progress_id, 
            entity_name,
            changes=changes
        )
    
    # Fetch the updated document to return
    updated_progress = await db.progress.find_one({'id': progress_id}, {'_id': 0})
    return Progress(**updated_progress)

# File Upload Routes
ALLOWED_EXTENSIONS = {'.pdf', '.docx', '.xlsx', '.doc', '.xls', '.pptx', '.ppt', '.png', '.jpg', '.jpeg', '.gif', '.zip', '.txt', '.csv'}

def get_safe_filename(filename: str) -> str:
    """Sanitize filename to be safe for storage"""
    # Remove any path components
    filename = os.path.basename(filename)
    # Replace spaces and special chars with underscores
    safe_name = re.sub(r'[^\w\-_\.]', '_', filename)
    return safe_name

def generate_stored_filename(
    substation_code: str,
    phase_name: str,
    stage_name: str,
    activity_name: str,
    original_ext: str
) -> str:
    """Generate auto-named file: {SubCode}_{Phase}_{Stage}_{Activity}_{Date}_{UUID}.{ext}"""
    # Clean names for filename
    phase_code = re.sub(r'[^\w]', '', phase_name)[:10]
    stage_code = re.sub(r'[^\w]', '', stage_name)[:10]
    activity_code = re.sub(r'[^\w]', '', activity_name)[:10]
    date_str = datetime.now().strftime('%Y%m%d')
    unique_id = str(uuid.uuid4())[:8]
    
    return f"{substation_code}_{phase_code}_{stage_code}_{activity_code}_{date_str}_{unique_id}{original_ext}"

@api_router.post("/progress/{substation_id}/{activity_id}/upload")
async def upload_progress_file(
    substation_id: str,
    activity_id: str,
    file: UploadFile = File(...),
    current_user: Dict = Depends(get_current_user)
):
    # Validate file extension
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"File type {ext} not allowed")
    
    # Get substation, phase, stage, and activity info for naming
    substation = await db.substations.find_one({'id': substation_id}, {'_id': 0})
    if not substation:
        raise HTTPException(status_code=404, detail="Substation not found")
    
    phase = await db.phases.find_one({'id': substation['phase_id']}, {'_id': 0})
    activity = await db.activities.find_one({'id': activity_id}, {'_id': 0})
    if not activity:
        raise HTTPException(status_code=404, detail="Activity not found")
    
    stage = await db.stages.find_one({'id': activity['stage_id']}, {'_id': 0})
    
    # Generate stored filename
    substation_code = substation.get('code', generate_substation_code(substation['name']))
    phase_name = phase['name'] if phase else 'Unknown'
    stage_name = stage['name'] if stage else 'Unknown'
    activity_name = activity['name']
    
    stored_name = generate_stored_filename(
        substation_code, phase_name, stage_name, activity_name, ext
    )
    
    # Create substation directory
    substation_dir = UPLOADS_DIR / substation_id
    substation_dir.mkdir(exist_ok=True)
    
    # Save file
    file_path = substation_dir / stored_name
    with open(file_path, 'wb') as f:
        shutil.copyfileobj(file.file, f)
    
    # Get file size
    file_size = os.path.getsize(file_path)
    
    # Create attachment record
    attachment = {
        'id': str(uuid.uuid4()),
        'original_name': file.filename,
        'stored_name': stored_name,
        'file_path': str(file_path.relative_to(ROOT_DIR)),
        'file_size': file_size,
        'mime_type': file.content_type or 'application/octet-stream',
        'uploaded_at': datetime.now(timezone.utc).isoformat(),
        'uploaded_by': current_user['username']
    }
    
    # Update progress record with attachment
    progress_id = f"{substation_id}_{activity_id}"
    await db.progress.update_one(
        {'id': progress_id},
        {'$push': {'attachments': attachment}},
        upsert=False
    )
    
    # If progress record doesn't exist, create it
    existing = await db.progress.find_one({'id': progress_id}, {'_id': 0})
    if not existing:
        progress_doc = {
            'id': progress_id,
            'substation_id': substation_id,
            'activity_id': activity_id,
            'completed': False,
            'completed_at': None,
            'notes': None,
            'attachments': [attachment],
            'updated_at': datetime.now(timezone.utc).isoformat(),
            'updated_by': current_user['username']
        }
        await db.progress.insert_one(progress_doc)
    
    return attachment

@api_router.get("/files/{substation_id}/{filename}")
async def download_file(substation_id: str, filename: str):
    file_path = UPLOADS_DIR / substation_id / filename
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(file_path, filename=filename)

@api_router.delete("/progress/{substation_id}/{activity_id}/files/{file_id}")
async def delete_progress_file(
    substation_id: str,
    activity_id: str,
    file_id: str,
    current_user: Dict = Depends(get_current_user)
):
    progress_id = f"{substation_id}_{activity_id}"
    progress = await db.progress.find_one({'id': progress_id}, {'_id': 0})
    
    if not progress:
        raise HTTPException(status_code=404, detail="Progress record not found")
    
    attachments = progress.get('attachments', [])
    file_to_delete = next((a for a in attachments if a['id'] == file_id), None)
    
    if not file_to_delete:
        raise HTTPException(status_code=404, detail="File not found")
    
    # Delete file from disk
    file_path = ROOT_DIR / file_to_delete['file_path']
    if file_path.exists():
        os.remove(file_path)
    
    # Remove from database
    await db.progress.update_one(
        {'id': progress_id},
        {'$pull': {'attachments': {'id': file_id}}}
    )
    
    return {"message": "File deleted successfully"}

@api_router.get("/substations/{substation_id}/download-all")
async def download_all_substation_files(substation_id: str):
    """Download all files for a substation as a ZIP"""
    substation = await db.substations.find_one({'id': substation_id}, {'_id': 0})
    if not substation:
        raise HTTPException(status_code=404, detail="Substation not found")
    
    substation_dir = UPLOADS_DIR / substation_id
    if not substation_dir.exists():
        raise HTTPException(status_code=404, detail="No files found for this substation")
    
    # Create ZIP in memory
    zip_buffer = BytesIO()
    with zipfile.ZipFile(zip_buffer, 'w', zipfile.ZIP_DEFLATED) as zip_file:
        for file_path in substation_dir.iterdir():
            if file_path.is_file():
                zip_file.write(file_path, file_path.name)
    
    zip_buffer.seek(0)
    
    substation_code = substation.get('code', 'SUB')
    zip_filename = f"{substation_code}_all_files.zip"
    
    return StreamingResponse(
        zip_buffer,
        media_type='application/zip',
        headers={'Content-Disposition': f'attachment; filename="{zip_filename}"'}
    )

# Substation Detail Endpoint (for modal)
@api_router.get("/substations/{substation_id}/detail")
async def get_substation_detail(substation_id: str):
    """Get detailed substation info with planned dates and progress for modal view"""
    substation = await db.substations.find_one({'id': substation_id}, {'_id': 0})
    if not substation:
        raise HTTPException(status_code=404, detail="Substation not found")
    
    phase = await db.phases.find_one({'id': substation['phase_id']}, {'_id': 0})
    stages = await db.stages.find({}, {'_id': 0}).sort('order', 1).to_list(100)
    activities = await db.activities.find({}, {'_id': 0}).to_list(1000)
    progress_list = await db.progress.find({'substation_id': substation_id}, {'_id': 0}).to_list(1000)
    
    # Create progress lookup
    progress_map = {p['id']: p for p in progress_list}
    
    # Calculate planned dates for each stage based on substation start date
    planned_start = substation.get('planned_start_date')
    if not planned_start and phase:
        planned_start = phase.get('start_date')
    
    stage_durations = phase.get('stage_durations', []) if phase else []
    duration_map = {sd['stage_name']: sd['duration_percentage'] for sd in stage_durations}
    
    # Calculate total phase duration in days
    total_days = 120  # Default 4 months
    if phase and phase.get('start_date') and phase.get('target_end_date'):
        start_dt = datetime.fromisoformat(phase['start_date'])
        end_dt = datetime.fromisoformat(phase['target_end_date'])
        total_days = (end_dt - start_dt).days or 120
    
    # Build stage details with planned dates
    stage_details = []
    cumulative_days = 0
    
    for stage in stages:
        stage_activities = [a for a in activities if a['stage_id'] == stage['id']]
        duration_pct = duration_map.get(stage['name'], 20)  # Default 20%
        stage_days = int(total_days * duration_pct / 100)
        
        # Calculate planned start and end for this stage
        if planned_start:
            start_dt = datetime.fromisoformat(planned_start)
            stage_start = (start_dt + timedelta(days=cumulative_days)).date().isoformat()
            stage_end = (start_dt + timedelta(days=cumulative_days + stage_days - 1)).date().isoformat()
        else:
            stage_start = None
            stage_end = None
        
        cumulative_days += stage_days
        
        # Build activity details
        activity_details = []
        for activity in stage_activities:
            progress_id = f"{substation_id}_{activity['id']}"
            prog = progress_map.get(progress_id, {})
            
            activity_details.append({
                'id': activity['id'],
                'name': activity['name'],
                'weightage': activity['weightage'],
                'completed': prog.get('completed', False),
                'completed_at': prog.get('completed_at'),
                'planned_date': stage_end,  # Activity planned date is stage end date
                'notes': prog.get('notes'),
                'attachments': prog.get('attachments', [])
            })
        
        # Calculate stage completion
        completed_activities = sum(1 for a in activity_details if a['completed'])
        total_activities = len(activity_details)
        stage_progress = (completed_activities / total_activities * 100) if total_activities else 0
        
        stage_details.append({
            'id': stage['id'],
            'name': stage['name'],
            'order': stage['order'],
            'weightage': stage['weightage'],
            'duration_percentage': duration_pct,
            'planned_start': stage_start,
            'planned_end': stage_end,
            'progress': round(stage_progress, 1),
            'completed_count': completed_activities,
            'total_count': total_activities,
            'activities': activity_details
        })
    
    return {
        'substation': substation,
        'phase': phase,
        'stages': stage_details,
        'total_days': total_days
    }

# Dashboard Analytics
@api_router.get("/dashboard/analytics")
async def get_dashboard_analytics(phase_id: Optional[str] = None):
    # Get all data
    all_phases = await db.phases.find({}, {'_id': 0}).to_list(1000)
    all_substations = await db.substations.find({}, {'_id': 0}).to_list(1000)
    stages = await db.stages.find({}, {'_id': 0}).sort('order', 1).to_list(1000)
    activities = await db.activities.find({}, {'_id': 0}).to_list(1000)
    all_progress_list = await db.progress.find({}, {'_id': 0}).to_list(10000)
    
    # Get selected phase info
    selected_phase = None
    if phase_id:
        selected_phase = next((p for p in all_phases if p['id'] == phase_id), None)
    
    # Filter substations by phase if phase_id is provided
    if phase_id:
        substations = [s for s in all_substations if s['phase_id'] == phase_id]
    else:
        substations = all_substations
    
    # Get substation IDs for filtering progress
    substation_ids = set(s['id'] for s in substations)
    progress_list = [p for p in all_progress_list if p['substation_id'] in substation_ids]
    
    # Create lookup dictionaries
    progress_by_substation = {}
    for p in progress_list:
        if p['substation_id'] not in progress_by_substation:
            progress_by_substation[p['substation_id']] = []
        progress_by_substation[p['substation_id']].append(p)
    
    # Calculate overall progress (for filtered substations)
    total_activities = len(activities)
    completed_count = sum(1 for p in progress_list if p.get('completed'))
    overall_progress = (completed_count / (len(substations) * total_activities) * 100) if substations and total_activities else 0
    
    # Phase-wise progress (show all phases for comparison, but highlight selected)
    phase_progress = []
    for phase in all_phases:
        phase_substations = [s for s in all_substations if s['phase_id'] == phase['id']]
        if phase_substations:
            phase_completed = 0
            phase_total = len(phase_substations) * total_activities
            for substation in phase_substations:
                # Get progress for this substation from all_progress_list
                substation_progress_items = [p for p in all_progress_list if p['substation_id'] == substation['id']]
                phase_completed += sum(1 for p in substation_progress_items if p.get('completed'))
            phase_pct = (phase_completed / phase_total * 100) if phase_total else 0
            phase_progress.append({
                'phase_id': phase['id'],
                'phase_name': phase['name'],
                'progress': round(phase_pct, 2),
                'substation_count': len(phase_substations),
                'is_selected': phase['id'] == phase_id if phase_id else False
            })
    
    # Region-wise progress (filtered by phase)
    regions = list(set(s['region'] for s in substations)) if substations else []
    region_progress = []
    for region in regions:
        region_substations = [s for s in substations if s['region'] == region]
        region_completed = 0
        region_total = len(region_substations) * total_activities
        for substation in region_substations:
            substation_progress = progress_by_substation.get(substation['id'], [])
            region_completed += sum(1 for p in substation_progress if p.get('completed'))
        region_pct = (region_completed / region_total * 100) if region_total else 0
        region_progress.append({
            'region': region,
            'progress': round(region_pct, 2),
            'substation_count': len(region_substations)
        })
    
    # Stage-wise progress (filtered by phase)
    stage_progress = []
    for stage in stages:
        stage_activities = [a for a in activities if a['stage_id'] == stage['id']]
        if stage_activities:
            stage_completed = 0
            stage_total = len(substations) * len(stage_activities)
            for activity in stage_activities:
                activity_progress = [p for p in progress_list if p['activity_id'] == activity['id'] and p.get('completed')]
                stage_completed += len(activity_progress)
            stage_pct = (stage_completed / stage_total * 100) if stage_total else 0
            stage_progress.append({
                'stage_name': stage['name'],
                'progress': round(stage_pct, 2),
                'weightage': stage['weightage'],
                'order': stage['order']
            })
    
    # Substation-wise progress (filtered by phase)
    substation_progress = []
    for substation in substations:
        substation_prog = progress_by_substation.get(substation['id'], [])
        completed = sum(1 for p in substation_prog if p.get('completed'))
        pct = (completed / total_activities * 100) if total_activities else 0
        substation_progress.append({
            'substation_id': substation['id'],
            'substation_name': substation['name'],
            'region': substation['region'],
            'phase_id': substation['phase_id'],
            'progress': round(pct, 2)
        })
    
    # Calculate daily progress timeline data with per-region breakdown
    timeline_data = []
    region_order = ['Central', 'Southern', 'Western', 'Eastern']  # Fixed order matching other widgets
    
    if selected_phase and selected_phase.get('start_date') and selected_phase.get('target_end_date'):
        start_date = datetime.fromisoformat(selected_phase['start_date']).date()
        end_date = datetime.fromisoformat(selected_phase['target_end_date']).date()
        current_date = datetime.now(timezone.utc).date()
        
        # Calculate total possible completions for this phase
        total_possible = len(substations) * total_activities if substations and total_activities else 1
        
        # Get unique regions from substations
        regions = list(set(s['region'] for s in substations)) if substations else []
        
        # Create substation lookup by region
        substations_by_region = {}
        for s in substations:
            region = s['region']
            if region not in substations_by_region:
                substations_by_region[region] = []
            substations_by_region[region].append(s['id'])
        
        # Group progress by completion date - overall and per region
        progress_by_date = {}
        progress_by_date_region = {region: {} for region in regions}
        
        for p in progress_list:
            if p.get('completed'):
                try:
                    date_str = p.get('completed_at') or p.get('updated_at')
                    if date_str:
                        if 'T' in str(date_str):
                            completion_date = datetime.fromisoformat(date_str.replace('Z', '+00:00')).date()
                        else:
                            completion_date = datetime.fromisoformat(date_str).date()
                        
                        # Overall progress
                        if completion_date not in progress_by_date:
                            progress_by_date[completion_date] = 0
                        progress_by_date[completion_date] += 1
                        
                        # Per-region progress
                        substation_id = p.get('substation_id')
                        for region, sub_ids in substations_by_region.items():
                            if substation_id in sub_ids:
                                if completion_date not in progress_by_date_region[region]:
                                    progress_by_date_region[region][completion_date] = 0
                                progress_by_date_region[region][completion_date] += 1
                                break
                except (ValueError, TypeError, AttributeError):
                    pass
        
        # Calculate total possible per region
        total_possible_by_region = {
            region: len(sub_ids) * total_activities 
            for region, sub_ids in substations_by_region.items()
        }
        
        # Generate daily data points
        # Extend to show at least 2 weeks into the future from today
        future_buffer = timedelta(days=14)
        chart_end_date = max(end_date, current_date + future_buffer)
        total_days = (end_date - start_date).days or 1
        
        cumulative_actual = 0
        cumulative_by_region = {region: 0 for region in regions}
        iter_date = start_date
        
        while iter_date <= chart_end_date:
            # Add any progress made on this date (only for past/current dates)
            if iter_date <= current_date:
                cumulative_actual += progress_by_date.get(iter_date, 0)
            
            # Calculate planned progress (linear interpolation up to end_date)
            days_elapsed = (iter_date - start_date).days
            if iter_date <= end_date:
                planned_progress = (days_elapsed / total_days) * 100
            else:
                planned_progress = 100  # Beyond end date, plan should be 100%
            
            # Calculate actual progress percentage (overall)
            actual_progress = (cumulative_actual / total_possible) * 100 if total_possible > 0 else 0
            
            # Build data point with per-region progress
            data_point = {
                'date': iter_date.isoformat(),
                'planned': round(min(planned_progress, 100), 2),
                'actual': round(min(actual_progress, 100), 2) if iter_date <= current_date else None
            }
            
            # Add per-region cumulative progress
            for region in regions:
                if iter_date <= current_date:
                    cumulative_by_region[region] += progress_by_date_region[region].get(iter_date, 0)
                    region_total = total_possible_by_region.get(region, 1)
                    region_pct = (cumulative_by_region[region] / region_total) * 100 if region_total > 0 else 0
                    data_point[region] = round(min(region_pct, 100), 2)
                else:
                    data_point[region] = None  # No actual data for future dates
            
            timeline_data.append(data_point)
            iter_date += timedelta(days=1)
    
    # Calculate fully completed substations (100% progress) with completion dates
    completed_substations = []
    for substation in substations:
        substation_prog = progress_by_substation.get(substation['id'], [])
        completed_activities = [p for p in substation_prog if p.get('completed')]
        
        # Check if all activities are completed
        if len(completed_activities) >= total_activities and total_activities > 0:
            # Get the latest completion date (when the substation was fully completed)
            completion_dates = [
                p.get('completed_at') for p in completed_activities 
                if p.get('completed_at')
            ]
            completion_date = max(completion_dates) if completion_dates else None
            
            completed_substations.append({
                'substation_id': substation['id'],
                'substation_name': substation['name'],
                'region': substation['region'],
                'completion_date': completion_date[:10] if completion_date else None  # Just the date part
            })
    
    # Calculate substation status counts
    substation_status_counts = {
        'completed': len(completed_substations),
        'in_progress': sum(1 for s in substation_progress if 0 < s['progress'] < 100),
        'not_started': sum(1 for s in substation_progress if s['progress'] == 0)
    }
    
    return {
        'overall_progress': round(overall_progress, 2),
        'total_substations': len(substations),
        'total_phases': len(all_phases),
        'total_activities': total_activities,
        'phase_progress': phase_progress,
        'region_progress': region_progress,
        'stage_progress': stage_progress,
        'substation_progress': substation_progress,
        'substation_status_counts': substation_status_counts,
        'selected_phase': selected_phase,
        'all_phases': [{'id': p['id'], 'name': p['name']} for p in all_phases],
        'timeline_data': timeline_data,
        'completed_substations': completed_substations
    }

# This Week's Activity endpoint
@api_router.get("/dashboard/weekly-activity")
async def get_weekly_activity(phase_id: Optional[str] = None):
    """Get sites with activity in the rolling window: 3 days past + 7 days ahead"""
    from datetime import timedelta
    
    today = datetime.now(timezone.utc).date()
    past_days = 3
    future_days = 7
    
    window_start = today - timedelta(days=past_days)
    window_end = today + timedelta(days=future_days)
    
    # Get all data
    all_substations = await db.substations.find({}, {'_id': 0}).to_list(1000)
    activities = await db.activities.find({}, {'_id': 0}).to_list(1000)
    all_progress = await db.progress.find({}, {'_id': 0}).to_list(10000)
    stages = await db.stages.find({}, {'_id': 0}).sort('order', 1).to_list(1000)
    
    # Filter by phase if provided
    if phase_id:
        substations = [s for s in all_substations if s.get('phase_id') == phase_id]
        substation_ids = set(s['id'] for s in substations)
        progress_list = [p for p in all_progress if p['substation_id'] in substation_ids]
    else:
        substations = all_substations
        progress_list = all_progress
    
    # Create lookups
    substation_map = {s['id']: s for s in substations}
    activity_map = {a['id']: a for a in activities}
    stage_map = {s['id']: s for s in stages}
    
    # Categorize activities
    recently_completed = []  # Completed in last 3 days
    in_progress = []  # Sites with some work done but not all
    coming_up = []  # Planned in next 7 days
    
    # Track substations for each category
    completed_substations = set()
    in_progress_substations = {}
    coming_up_substations = {}
    
    # Process completed activities (last 3 days)
    for p in progress_list:
        if p.get('completed') and p.get('completed_at'):
            try:
                completed_date = datetime.fromisoformat(p['completed_at']).date()
                if window_start <= completed_date <= today:
                    substation = substation_map.get(p['substation_id'])
                    activity = activity_map.get(p['activity_id'])
                    if substation and activity:
                        stage = stage_map.get(activity.get('stage_id'))
                        stage_name = stage['name'] if stage else 'Unknown'
                        recently_completed.append({
                            'substation_id': substation['id'],
                            'substation_name': substation['name'],
                            'region': substation['region'],
                            'activity_name': activity['name'],
                            'stage_name': stage_name,
                            'completed_at': p['completed_at']
                        })
                        completed_substations.add(substation['id'])
            except (ValueError, TypeError):
                pass
    
    # Process planned activities (next 7 days)
    for p in progress_list:
        planned_date_str = p.get('planned_date')
        if planned_date_str and not p.get('completed'):
            try:
                planned_date = datetime.fromisoformat(planned_date_str).date()
                if today <= planned_date <= window_end:
                    substation = substation_map.get(p['substation_id'])
                    activity = activity_map.get(p['activity_id'])
                    if substation and activity:
                        stage = stage_map.get(activity.get('stage_id'))
                        stage_name = stage['name'] if stage else 'Unknown'
                        
                        sub_id = substation['id']
                        if sub_id not in coming_up_substations:
                            coming_up_substations[sub_id] = {
                                'substation_id': sub_id,
                                'substation_name': substation['name'],
                                'region': substation['region'],
                                'activities': [],
                                'earliest_date': planned_date_str
                            }
                        coming_up_substations[sub_id]['activities'].append({
                            'activity_name': activity['name'],
                            'stage_name': stage_name,
                            'planned_date': planned_date_str
                        })
                        # Track earliest date
                        if planned_date_str < coming_up_substations[sub_id]['earliest_date']:
                            coming_up_substations[sub_id]['earliest_date'] = planned_date_str
            except (ValueError, TypeError):
                pass
    
    # Calculate in-progress substations (have some completed but not all)
    total_activities = len(activities)
    for substation in substations:
        sub_progress = [p for p in progress_list if p['substation_id'] == substation['id']]
        completed_count = sum(1 for p in sub_progress if p.get('completed'))
        
        if 0 < completed_count < total_activities:
            # Find the current/latest activity
            latest_completed = None
            for p in sub_progress:
                if p.get('completed') and p.get('completed_at'):
                    if not latest_completed or p['completed_at'] > latest_completed['completed_at']:
                        latest_completed = p
            
            current_activity = None
            if latest_completed:
                activity = activity_map.get(latest_completed['activity_id'])
                if activity:
                    stage = stage_map.get(activity.get('stage_id'))
                    current_activity = {
                        'activity_name': activity['name'],
                        'stage_name': stage['name'] if stage else 'Unknown'
                    }
            
            in_progress_substations[substation['id']] = {
                'substation_id': substation['id'],
                'substation_name': substation['name'],
                'region': substation['region'],
                'progress_percent': round((completed_count / total_activities) * 100, 1),
                'current_activity': current_activity
            }
    
    # Sort and limit results
    recently_completed.sort(key=lambda x: x['completed_at'], reverse=True)
    coming_up_list = sorted(coming_up_substations.values(), key=lambda x: x['earliest_date'])
    in_progress_list = sorted(in_progress_substations.values(), key=lambda x: -x['progress_percent'])
    
    return {
        'recently_completed': recently_completed[:10],  # Last 10 completions
        'recently_completed_count': len(set(r['substation_id'] for r in recently_completed)),
        'in_progress': in_progress_list[:10],
        'in_progress_count': len(in_progress_substations),
        'coming_up': coming_up_list[:10],
        'coming_up_count': len(coming_up_substations),
        'window': {
            'start': window_start.isoformat(),
            'end': window_end.isoformat(),
            'today': today.isoformat()
        }
    }

# Excel Import/Export
from fastapi import UploadFile, File

@api_router.get("/excel/template/substations")
async def download_substation_template():
    """Generate and download Excel template for bulk substation upload"""
    wb = Workbook()
    ws = wb.active
    ws.title = "Substations Template"
    
    # Header row with instructions
    ws['A1'] = 'SUBSTATION BULK UPLOAD TEMPLATE'
    ws['A1'].font = openpyxl.styles.Font(bold=True, size=14)
    
    ws['A2'] = 'Instructions: Fill in the details below. Phase Name must match existing phase. Region must be one of: Central, Eastern, Southern, Western'
    ws['A2'].font = openpyxl.styles.Font(italic=True, size=10)
    
    # Column headers (row 4)
    headers = ['Substation Name', 'Phase Name', 'Region', 'Category (Optional)']
    for col, header in enumerate(headers, start=1):
        cell = ws.cell(row=4, column=col)
        cell.value = header
        cell.font = openpyxl.styles.Font(bold=True)
        cell.fill = openpyxl.styles.PatternFill(start_color='019CDC', end_color='019CDC', fill_type='solid')
        cell.font = openpyxl.styles.Font(bold=True, color='FFFFFF')
    
    # Example data (row 5-7)
    examples = [
        ['Al Nabaj', 'Phase-1', 'Central', 'High Voltage'],
        ['New Zallum', 'Phase-1', 'Eastern', 'Medium Voltage'],
        ['N.Sakaka Industrial', 'Phase-2', 'Western', '']
    ]
    
    for row_idx, example in enumerate(examples, start=5):
        for col_idx, value in enumerate(example, start=1):
            ws.cell(row=row_idx, column=col_idx, value=value)
    
    # Set column widths
    ws.column_dimensions['A'].width = 30
    ws.column_dimensions['B'].width = 20
    ws.column_dimensions['C'].width = 15
    ws.column_dimensions['D'].width = 25
    
    # Save to BytesIO
    output = BytesIO()
    wb.save(output)
    output.seek(0)
    
    headers = {
        'Content-Disposition': 'attachment; filename="substations_template.xlsx"'
    }
    
    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers=headers
    )

@api_router.post("/excel/import/substations")
async def import_substations_excel(
    file: UploadFile = File(...),
    current_user: Dict = Depends(get_current_user)
):
    """Import substations from uploaded Excel file"""
    try:
        # Read the uploaded file
        contents = await file.read()
        wb = load_workbook(BytesIO(contents))
        ws = wb.active
        
        # Get all phases for validation
        phases = await db.phases.find({}, {'_id': 0}).to_list(1000)
        phase_map = {p['name']: p['id'] for p in phases}
        
        valid_regions = ['Central', 'Eastern', 'Southern', 'Western']
        
        # Parse data starting from row 5 (after headers and examples)
        substations_to_insert = []
        errors = []
        success_count = 0
        
        for row_idx, row in enumerate(ws.iter_rows(min_row=5, values_only=True), start=5):
            # Skip empty rows
            if not any(row):
                continue
            
            name, phase_name, region, category = row[0:4]
            
            # Validation
            if not name or not phase_name or not region:
                errors.append(f"Row {row_idx}: Missing required fields (Name, Phase, or Region)")
                continue
            
            if phase_name not in phase_map:
                errors.append(f"Row {row_idx}: Phase '{phase_name}' not found. Please create it first.")
                continue
            
            if region not in valid_regions:
                errors.append(f"Row {row_idx}: Invalid region '{region}'. Must be one of: {', '.join(valid_regions)}")
                continue
            
            # Check for duplicate names
            existing = await db.substations.find_one({'name': name})
            if existing:
                errors.append(f"Row {row_idx}: Substation '{name}' already exists")
                continue
            
            # Create substation document
            substation_id = str(uuid.uuid4())
            substation_doc = {
                'id': substation_id,
                'name': str(name).strip(),
                'phase_id': phase_map[phase_name],
                'region': str(region).strip(),
                'category': str(category).strip() if category else None,
                'created_at': datetime.now(timezone.utc).isoformat()
            }
            
            substations_to_insert.append(substation_doc)
            success_count += 1
        
        # Bulk insert valid substations
        if substations_to_insert:
            await db.substations.insert_many(substations_to_insert)
        
        return {
            'success': True,
            'message': f'Successfully imported {success_count} substations',
            'imported_count': success_count,
            'error_count': len(errors),
            'errors': errors[:10]  # Return first 10 errors
        }
        
    except Exception as e:
        logger.error(f"Excel import error: {str(e)}")
        raise HTTPException(status_code=400, detail=f"Failed to process Excel file: {str(e)}")

@api_router.get("/excel/export")
async def export_excel():
    # Fetch all data
    phases = await db.phases.find({}, {'_id': 0}).to_list(1000)
    substations = await db.substations.find({}, {'_id': 0}).to_list(1000)
    stages = await db.stages.find({}, {'_id': 0}).sort('order', 1).to_list(1000)
    activities = await db.activities.find({}, {'_id': 0}).to_list(1000)
    progress_list = await db.progress.find({}, {'_id': 0}).to_list(10000)
    
    # Create workbook
    wb = Workbook()
    
    # Phases sheet
    ws_phases = wb.active
    ws_phases.title = "Phases"
    ws_phases.append(["ID", "Name", "Substation Count", "Created At"])
    for phase in phases:
        ws_phases.append([phase['id'], phase['name'], phase['substation_count'], phase['created_at']])
    
    # Substations sheet
    ws_substations = wb.create_sheet("Substations")
    ws_substations.append(["ID", "Name", "Phase ID", "Region", "Category", "Created At"])
    for substation in substations:
        ws_substations.append([
            substation['id'],
            substation['name'],
            substation['phase_id'],
            substation['region'],
            substation.get('category', ''),
            substation['created_at']
        ])
    
    # Stages sheet
    ws_stages = wb.create_sheet("Stages")
    ws_stages.append(["ID", "Name", "Order", "Weightage", "Created At"])
    for stage in stages:
        ws_stages.append([stage['id'], stage['name'], stage['order'], stage['weightage'], stage['created_at']])
    
    # Activities sheet
    ws_activities = wb.create_sheet("Activities")
    ws_activities.append(["ID", "Name", "Stage ID", "Weightage", "Created At"])
    for activity in activities:
        ws_activities.append([
            activity['id'],
            activity['name'],
            activity['stage_id'],
            activity['weightage'],
            activity['created_at']
        ])
    
    # Progress sheet
    ws_progress = wb.create_sheet("Progress")
    ws_progress.append(["ID", "Substation ID", "Activity ID", "Completed", "Notes", "Updated At", "Updated By"])
    for progress in progress_list:
        ws_progress.append([
            progress['id'],
            progress['substation_id'],
            progress['activity_id'],
            progress.get('completed', False),
            progress.get('notes', ''),
            progress['updated_at'],
            progress['updated_by']
        ])
    
    # Save to BytesIO
    output = BytesIO()
    wb.save(output)
    output.seek(0)
    
    headers = {
        'Content-Disposition': 'attachment; filename="project_tracking_data.xlsx"'
    }
    
    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers=headers
    )

# Locking mechanism
@api_router.post("/lock/{substation_id}")
async def lock_substation(substation_id: str, current_user: Dict = Depends(get_current_user)):
    existing_lock = await db.locks.find_one({'substation_id': substation_id})
    if existing_lock and existing_lock['user_id'] != current_user['id']:
        return {
            'locked': False,
            'message': f"Substation is currently being edited by {existing_lock['username']}"
        }
    
    lock_doc = {
        'substation_id': substation_id,
        'user_id': current_user['id'],
        'username': current_user['username'],
        'locked_at': datetime.now(timezone.utc).isoformat(),
        'version': existing_lock.get('version', 0) + 1 if existing_lock else 1
    }
    
    await db.locks.update_one(
        {'substation_id': substation_id},
        {'$set': lock_doc},
        upsert=True
    )
    
    return {'locked': True, 'version': lock_doc['version']}

@api_router.delete("/lock/{substation_id}")
async def unlock_substation(substation_id: str, current_user: Dict = Depends(get_current_user)):
    await db.locks.delete_one({'substation_id': substation_id, 'user_id': current_user['id']})
    return {'message': 'Lock released'}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
