from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
from jose import JWTError, jwt
from google.oauth2 import id_token
from google.auth.transport import requests
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill
from io import BytesIO
from fastapi.responses import StreamingResponse

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
SECRET_KEY = os.environ.get("JWT_SECRET_KEY", "your-secret-key-change-in-production")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 1440

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Models
class UserBase(BaseModel):
    email: EmailStr
    full_name: str
    role: str = "admin"

class UserCreate(UserBase):
    password: str

class User(UserBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: User

class GoogleAuthRequest(BaseModel):
    token: str

class ClientBase(BaseModel):
    name: str
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    company: Optional[str] = None
    address: Optional[str] = None
    notes: Optional[str] = None

class ClientCreate(ClientBase):
    pass

class Client(ClientBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ContactBase(BaseModel):
    client_id: str
    name: str
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    position: Optional[str] = None
    is_primary: bool = False

class ContactCreate(ContactBase):
    pass

class Contact(ContactBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class LeadBase(BaseModel):
    client_id: str
    title: str
    value: Optional[float] = 0
    stage: str = "Prospect"  # Prospect, Negotiation, Closed
    source: Optional[str] = None
    owner: Optional[str] = None
    next_action: Optional[str] = None
    next_action_date: Optional[datetime] = None
    status: str = "Open"  # Open, Won, Lost
    probability: Optional[int] = 0

class LeadCreate(LeadBase):
    pass

class LeadUpdate(BaseModel):
    title: Optional[str] = None
    value: Optional[float] = None
    stage: Optional[str] = None
    source: Optional[str] = None
    owner: Optional[str] = None
    next_action: Optional[str] = None
    next_action_date: Optional[datetime] = None
    status: Optional[str] = None
    probability: Optional[int] = None

class Lead(LeadBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class NoteBase(BaseModel):
    lead_id: str
    content: str
    created_by: str

class NoteCreate(NoteBase):
    pass

class Note(NoteBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AuditLogBase(BaseModel):
    user_id: str
    action: str
    entity_type: str
    entity_id: str
    details: Optional[str] = None

class AuditLog(AuditLogBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class BulkOperation(BaseModel):
    ids: List[str]
    action: str  # delete, assign
    data: Optional[dict] = None

class AnalyticsData(BaseModel):
    monthly_leads: List[dict]
    conversion_funnel: dict
    top_sources: List[dict]
    lead_velocity: List[dict]
    total_leads: int
    total_value: float

# Helper functions
def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(token: str = Depends(oauth2_scheme)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    
    user = await db.users.find_one({"email": email}, {"_id": 0})
    if user is None:
        raise credentials_exception
    
    if isinstance(user.get('created_at'), str):
        user['created_at'] = datetime.fromisoformat(user['created_at'])
    
    return User(**user)

async def create_audit_log(user_id: str, action: str, entity_type: str, entity_id: str, details: Optional[str] = None):
    audit = AuditLog(
        user_id=user_id,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        details=details
    )
    doc = audit.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.audit_logs.insert_one(doc)

# Auth Routes
@api_router.post("/auth/register", response_model=User)
async def register(user: UserCreate):
    existing = await db.users.find_one({"email": user.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_obj = User(
        email=user.email,
        full_name=user.full_name,
        role=user.role
    )
    
    doc = user_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['password'] = get_password_hash(user.password)
    
    await db.users.insert_one(doc)
    return user_obj

@api_router.post("/auth/login", response_model=Token)
async def login(form_data: OAuth2PasswordRequestForm = Depends()):
    user = await db.users.find_one({"email": form_data.username}, {"_id": 0})
    if not user or not verify_password(form_data.password, user['password']):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    if isinstance(user.get('created_at'), str):
        user['created_at'] = datetime.fromisoformat(user['created_at'])
    
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user['email']}, expires_delta=access_token_expires
    )
    
    user_obj = User(**{k: v for k, v in user.items() if k != 'password'})
    return Token(access_token=access_token, token_type="bearer", user=user_obj)

@api_router.post("/auth/google", response_model=Token)
async def google_auth(auth_req: GoogleAuthRequest):
    try:
        # Verify Google token
        idinfo = id_token.verify_oauth2_token(
            auth_req.token,
            requests.Request(),
            os.environ.get('GOOGLE_CLIENT_ID')
        )
        
        email = idinfo['email']
        name = idinfo.get('name', email)
        
        # Check if user exists
        user = await db.users.find_one({"email": email}, {"_id": 0})
        
        if not user:
            # Create new user
            user_obj = User(
                email=email,
                full_name=name,
                role="admin"
            )
            doc = user_obj.model_dump()
            doc['created_at'] = doc['created_at'].isoformat()
            doc['password'] = get_password_hash(str(uuid.uuid4()))  # Random password
            await db.users.insert_one(doc)
            user = doc
        
        if isinstance(user.get('created_at'), str):
            user['created_at'] = datetime.fromisoformat(user['created_at'])
        
        access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
        access_token = create_access_token(
            data={"sub": user['email']}, expires_delta=access_token_expires
        )
        
        user_obj = User(**{k: v for k, v in user.items() if k != 'password'})
        return Token(access_token=access_token, token_type="bearer", user=user_obj)
        
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid Google token: {str(e)}")

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

# Client Routes
@api_router.post("/clients", response_model=Client)
async def create_client(client: ClientCreate, current_user: User = Depends(get_current_user)):
    client_obj = Client(**client.model_dump())
    doc = client_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    await db.clients.insert_one(doc)
    await create_audit_log(current_user.id, "CREATE", "client", client_obj.id)
    return client_obj

@api_router.get("/clients", response_model=List[Client])
async def get_clients(current_user: User = Depends(get_current_user)):
    clients = await db.clients.find({}, {"_id": 0}).to_list(1000)
    for client in clients:
        if isinstance(client.get('created_at'), str):
            client['created_at'] = datetime.fromisoformat(client['created_at'])
        if isinstance(client.get('updated_at'), str):
            client['updated_at'] = datetime.fromisoformat(client['updated_at'])
    return clients

@api_router.get("/clients/{client_id}", response_model=Client)
async def get_client(client_id: str, current_user: User = Depends(get_current_user)):
    client = await db.clients.find_one({"id": client_id}, {"_id": 0})
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    if isinstance(client.get('created_at'), str):
        client['created_at'] = datetime.fromisoformat(client['created_at'])
    if isinstance(client.get('updated_at'), str):
        client['updated_at'] = datetime.fromisoformat(client['updated_at'])
    return Client(**client)

@api_router.put("/clients/{client_id}", response_model=Client)
async def update_client(client_id: str, client: ClientCreate, current_user: User = Depends(get_current_user)):
    existing = await db.clients.find_one({"id": client_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Client not found")
    
    update_data = client.model_dump()
    update_data['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    await db.clients.update_one({"id": client_id}, {"$set": update_data})
    await create_audit_log(current_user.id, "UPDATE", "client", client_id)
    
    updated = await db.clients.find_one({"id": client_id}, {"_id": 0})
    if isinstance(updated.get('created_at'), str):
        updated['created_at'] = datetime.fromisoformat(updated['created_at'])
    if isinstance(updated.get('updated_at'), str):
        updated['updated_at'] = datetime.fromisoformat(updated['updated_at'])
    return Client(**updated)

@api_router.delete("/clients/{client_id}")
async def delete_client(client_id: str, current_user: User = Depends(get_current_user)):
    result = await db.clients.delete_one({"id": client_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Client not found")
    await create_audit_log(current_user.id, "DELETE", "client", client_id)
    return {"message": "Client deleted"}

# Contact Routes
@api_router.post("/contacts", response_model=Contact)
async def create_contact(contact: ContactCreate, current_user: User = Depends(get_current_user)):
    contact_obj = Contact(**contact.model_dump())
    doc = contact_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.contacts.insert_one(doc)
    await create_audit_log(current_user.id, "CREATE", "contact", contact_obj.id)
    return contact_obj

@api_router.get("/contacts", response_model=List[Contact])
async def get_contacts(client_id: Optional[str] = None, current_user: User = Depends(get_current_user)):
    query = {"client_id": client_id} if client_id else {}
    contacts = await db.contacts.find(query, {"_id": 0}).to_list(1000)
    for contact in contacts:
        if isinstance(contact.get('created_at'), str):
            contact['created_at'] = datetime.fromisoformat(contact['created_at'])
    return contacts

@api_router.get("/contacts/{contact_id}", response_model=Contact)
async def get_contact(contact_id: str, current_user: User = Depends(get_current_user)):
    contact = await db.contacts.find_one({"id": contact_id}, {"_id": 0})
    if not contact:
        raise HTTPException(status_code=404, detail="Contact not found")
    if isinstance(contact.get('created_at'), str):
        contact['created_at'] = datetime.fromisoformat(contact['created_at'])
    return Contact(**contact)

@api_router.put("/contacts/{contact_id}", response_model=Contact)
async def update_contact(contact_id: str, contact: ContactCreate, current_user: User = Depends(get_current_user)):
    existing = await db.contacts.find_one({"id": contact_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Contact not found")
    
    update_data = contact.model_dump()
    await db.contacts.update_one({"id": contact_id}, {"$set": update_data})
    await create_audit_log(current_user.id, "UPDATE", "contact", contact_id)
    
    updated = await db.contacts.find_one({"id": contact_id}, {"_id": 0})
    if isinstance(updated.get('created_at'), str):
        updated['created_at'] = datetime.fromisoformat(updated['created_at'])
    return Contact(**updated)

@api_router.delete("/contacts/{contact_id}")
async def delete_contact(contact_id: str, current_user: User = Depends(get_current_user)):
    result = await db.contacts.delete_one({"id": contact_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Contact not found")
    await create_audit_log(current_user.id, "DELETE", "contact", contact_id)
    return {"message": "Contact deleted"}

# Lead Routes
@api_router.post("/leads", response_model=Lead)
async def create_lead(lead: LeadCreate, current_user: User = Depends(get_current_user)):
    lead_obj = Lead(**lead.model_dump())
    doc = lead_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    if doc.get('next_action_date'):
        doc['next_action_date'] = doc['next_action_date'].isoformat()
    await db.leads.insert_one(doc)
    await create_audit_log(current_user.id, "CREATE", "lead", lead_obj.id)
    return lead_obj

@api_router.get("/leads", response_model=List[Lead])
async def get_leads(
    stage: Optional[str] = None,
    source: Optional[str] = None,
    owner: Optional[str] = None,
    status: Optional[str] = None,
    current_user: User = Depends(get_current_user)
):
    query = {}
    if stage:
        query['stage'] = stage
    if source:
        query['source'] = source
    if owner:
        query['owner'] = owner
    if status:
        query['status'] = status
    
    leads = await db.leads.find(query, {"_id": 0}).to_list(1000)
    for lead in leads:
        if isinstance(lead.get('created_at'), str):
            lead['created_at'] = datetime.fromisoformat(lead['created_at'])
        if isinstance(lead.get('updated_at'), str):
            lead['updated_at'] = datetime.fromisoformat(lead['updated_at'])
        if lead.get('next_action_date') and isinstance(lead['next_action_date'], str):
            lead['next_action_date'] = datetime.fromisoformat(lead['next_action_date'])
    return leads

@api_router.get("/leads/{lead_id}", response_model=Lead)
async def get_lead(lead_id: str, current_user: User = Depends(get_current_user)):
    lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    if isinstance(lead.get('created_at'), str):
        lead['created_at'] = datetime.fromisoformat(lead['created_at'])
    if isinstance(lead.get('updated_at'), str):
        lead['updated_at'] = datetime.fromisoformat(lead['updated_at'])
    if lead.get('next_action_date') and isinstance(lead['next_action_date'], str):
        lead['next_action_date'] = datetime.fromisoformat(lead['next_action_date'])
    return Lead(**lead)

@api_router.put("/leads/{lead_id}", response_model=Lead)
async def update_lead(lead_id: str, lead: LeadUpdate, current_user: User = Depends(get_current_user)):
    existing = await db.leads.find_one({"id": lead_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Lead not found")
    
    update_data = {k: v for k, v in lead.model_dump().items() if v is not None}
    update_data['updated_at'] = datetime.now(timezone.utc).isoformat()
    if update_data.get('next_action_date'):
        update_data['next_action_date'] = update_data['next_action_date'].isoformat()
    
    await db.leads.update_one({"id": lead_id}, {"$set": update_data})
    await create_audit_log(current_user.id, "UPDATE", "lead", lead_id, f"Stage: {lead.stage}" if lead.stage else None)
    
    updated = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    if isinstance(updated.get('created_at'), str):
        updated['created_at'] = datetime.fromisoformat(updated['created_at'])
    if isinstance(updated.get('updated_at'), str):
        updated['updated_at'] = datetime.fromisoformat(updated['updated_at'])
    if updated.get('next_action_date') and isinstance(updated['next_action_date'], str):
        updated['next_action_date'] = datetime.fromisoformat(updated['next_action_date'])
    return Lead(**updated)

@api_router.delete("/leads/{lead_id}")
async def delete_lead(lead_id: str, current_user: User = Depends(get_current_user)):
    result = await db.leads.delete_one({"id": lead_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Lead not found")
    await create_audit_log(current_user.id, "DELETE", "lead", lead_id)
    return {"message": "Lead deleted"}

# Note Routes
@api_router.post("/notes", response_model=Note)
async def create_note(note: NoteCreate, current_user: User = Depends(get_current_user)):
    note_obj = Note(**note.model_dump())
    doc = note_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.notes.insert_one(doc)
    await create_audit_log(current_user.id, "CREATE", "note", note_obj.id)
    return note_obj

@api_router.get("/notes", response_model=List[Note])
async def get_notes(lead_id: Optional[str] = None, current_user: User = Depends(get_current_user)):
    query = {"lead_id": lead_id} if lead_id else {}
    notes = await db.notes.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)
    for note in notes:
        if isinstance(note.get('created_at'), str):
            note['created_at'] = datetime.fromisoformat(note['created_at'])
    return notes

@api_router.delete("/notes/{note_id}")
async def delete_note(note_id: str, current_user: User = Depends(get_current_user)):
    result = await db.notes.delete_one({"id": note_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Note not found")
    await create_audit_log(current_user.id, "DELETE", "note", note_id)
    return {"message": "Note deleted"}

# Analytics Routes
@api_router.get("/analytics", response_model=AnalyticsData)
async def get_analytics(current_user: User = Depends(get_current_user)):
    all_leads = await db.leads.find({}, {"_id": 0}).to_list(10000)
    
    # Parse dates
    for lead in all_leads:
        if isinstance(lead.get('created_at'), str):
            lead['created_at'] = datetime.fromisoformat(lead['created_at'])
    
    # Monthly leads (last 6 months)
    monthly_data = {}
    for lead in all_leads:
        month_key = lead['created_at'].strftime('%Y-%m')
        if month_key not in monthly_data:
            monthly_data[month_key] = 0
        monthly_data[month_key] += 1
    
    monthly_leads = [{'month': k, 'count': v} for k, v in sorted(monthly_data.items())[-6:]]
    
    # Conversion funnel
    stages = {'Prospect': 0, 'Negotiation': 0, 'Closed': 0}
    for lead in all_leads:
        stage = lead.get('stage', 'Prospect')
        if stage in stages:
            stages[stage] += 1
    
    conversion_funnel = stages
    
    # Top sources
    sources = {}
    for lead in all_leads:
        source = lead.get('source', 'Unknown')
        if source:
            sources[source] = sources.get(source, 0) + 1
    
    top_sources = [{'source': k, 'count': v} for k, v in sorted(sources.items(), key=lambda x: x[1], reverse=True)[:5]]
    
    # Lead velocity (last 7 days)
    from datetime import timedelta
    today = datetime.now(timezone.utc)
    velocity_data = []
    for i in range(7):
        day = today - timedelta(days=6-i)
        day_str = day.strftime('%Y-%m-%d')
        count = sum(1 for lead in all_leads if lead['created_at'].strftime('%Y-%m-%d') == day_str)
        velocity_data.append({'date': day_str, 'count': count})
    
    total_value = sum(lead.get('value', 0) for lead in all_leads)
    
    return AnalyticsData(
        monthly_leads=monthly_leads,
        conversion_funnel=conversion_funnel,
        top_sources=top_sources,
        lead_velocity=velocity_data,
        total_leads=len(all_leads),
        total_value=total_value
    )

# Bulk Operations
@api_router.post("/bulk-operations")
async def bulk_operations(operation: BulkOperation, current_user: User = Depends(get_current_user)):
    if operation.action == "delete":
        result = await db.leads.delete_many({"id": {"$in": operation.ids}})
        for lead_id in operation.ids:
            await create_audit_log(current_user.id, "DELETE", "lead", lead_id)
        return {"message": f"{result.deleted_count} leads deleted"}
    
    elif operation.action == "assign":
        if not operation.data or 'owner' not in operation.data:
            raise HTTPException(status_code=400, detail="Owner is required for assign action")
        
        result = await db.leads.update_many(
            {"id": {"$in": operation.ids}},
            {"$set": {"owner": operation.data['owner'], "updated_at": datetime.now(timezone.utc).isoformat()}}
        )
        for lead_id in operation.ids:
            await create_audit_log(current_user.id, "UPDATE", "lead", lead_id, f"Assigned to {operation.data['owner']}")
        return {"message": f"{result.modified_count} leads assigned"}
    
    else:
        raise HTTPException(status_code=400, detail="Invalid action")

# Export to Excel
@api_router.get("/export")
async def export_to_excel(
    entity: str = "leads",
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    current_user: User = Depends(get_current_user)
):
    if entity not in ["leads", "clients", "contacts"]:
        raise HTTPException(status_code=400, detail="Invalid entity type")
    
    query = {}
    if date_from or date_to:
        query['created_at'] = {}
        if date_from:
            query['created_at']['$gte'] = date_from
        if date_to:
            query['created_at']['$lte'] = date_to
    
    collection = db[entity]
    data = await collection.find(query, {"_id": 0}).to_list(10000)
    
    # Create Excel file
    wb = Workbook()
    ws = wb.active
    ws.title = entity.capitalize()
    
    if data:
        # Headers
        headers = list(data[0].keys())
        ws.append(headers)
        
        # Style headers
        header_fill = PatternFill(start_color="4472C4", end_color="4472C4", fill_type="solid")
        header_font = Font(bold=True, color="FFFFFF")
        for cell in ws[1]:
            cell.fill = header_fill
            cell.font = header_font
        
        # Data rows
        for item in data:
            row = [str(item.get(h, '')) for h in headers]
            ws.append(row)
    
    # Save to BytesIO
    excel_file = BytesIO()
    wb.save(excel_file)
    excel_file.seek(0)
    
    await create_audit_log(current_user.id, "EXPORT", entity, "bulk")
    
    return StreamingResponse(
        excel_file,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename={entity}_export.xlsx"}
    )

# Audit Logs
@api_router.get("/audit-logs", response_model=List[AuditLog])
async def get_audit_logs(current_user: User = Depends(get_current_user)):
    logs = await db.audit_logs.find({}, {"_id": 0}).sort("created_at", -1).limit(100).to_list(100)
    for log in logs:
        if isinstance(log.get('created_at'), str):
            log['created_at'] = datetime.fromisoformat(log['created_at'])
    return logs

# Health check
@api_router.get("/")
async def root():
    return {"message": "CRM API is running"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
