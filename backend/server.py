from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ['JWT_SECRET']
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

# Create the main app
app = FastAPI(title="SevaConnect CRM API")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

security = HTTPBearer()

# ==================== MODELS ====================

class UserCreate(BaseModel):
    phone: str
    password: str
    name: str
    role: str = "standard"  # admin or standard

class UserLogin(BaseModel):
    phone: str
    password: str

class UserResponse(BaseModel):
    id: str
    phone: str
    name: str
    role: str
    created_at: str

class ContactCreate(BaseModel):
    household_name: str
    first_name: Optional[str] = ""
    last_name: Optional[str] = ""
    cultural_background: Optional[str] = ""
    primary_language: Optional[str] = ""
    address_line_1: Optional[str] = ""
    address_line_2: Optional[str] = ""
    city: Optional[str] = ""
    zip_code: Optional[str] = ""
    phone_1: Optional[str] = ""
    phone_1_type: Optional[str] = ""
    email: Optional[str] = ""
    preferred_contact_channel: Optional[str] = ""
    kids_in_household: Optional[str] = "No"
    seniors_in_household: Optional[str] = "No"
    interests_topics: Optional[str] = ""
    consent_to_contact: Optional[str] = "No"
    do_not_contact: Optional[str] = "No"
    notes: Optional[str] = ""

class ContactResponse(BaseModel):
    id: str
    contact_id: str
    household_name: str
    first_name: str
    last_name: str
    cultural_background: str
    primary_language: str
    address_line_1: str
    address_line_2: str
    city: str
    zip_code: str
    phone_1: str
    phone_1_type: str
    email: str
    preferred_contact_channel: str
    kids_in_household: str
    seniors_in_household: str
    interests_topics: str
    consent_to_contact: str
    do_not_contact: str
    first_contact_date: str
    last_visit_date: Optional[str]
    visit_count: int
    notes: str
    created_at: str
    updated_at: str

class VisitCreate(BaseModel):
    contact_id: str
    visit_date: str
    visit_type: str
    city: Optional[str] = ""
    team_members: Optional[str] = ""
    purpose: Optional[str] = ""
    summary_notes: Optional[str] = ""
    follow_up_action: Optional[str] = ""
    follow_up_due_date: Optional[str] = ""
    follow_up_owner: Optional[str] = ""
    outcome_status: Optional[str] = ""
    next_planned_visit: Optional[str] = ""

class VisitResponse(BaseModel):
    id: str
    visit_id: str
    contact_id: str
    visit_date: str
    visit_type: str
    city: str
    team_members: str
    purpose: str
    summary_notes: str
    follow_up_action: str
    follow_up_due_date: str
    follow_up_owner: str
    outcome_status: str
    next_planned_visit: str
    timestamp: str
    created_at: str
    updated_at: str

class VolunteerGuideItem(BaseModel):
    category: str  # cultural_background, primary_language, city, phone_type, contact_channel, yes_no, visit_type, outcome_status
    value: str

class VolunteerGuideResponse(BaseModel):
    id: str
    category: str
    value: str
    created_at: str

class DashboardMetrics(BaseModel):
    total_contacts: int
    total_visits: int
    follow_ups_pending: int
    dnc_households: int
    consent_given_households: int
    with_kids: int

# ==================== AUTH HELPERS ====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())

def create_token(user_id: str, role: str) -> str:
    payload = {
        "user_id": user_id,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"id": payload["user_id"]}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def require_admin(current_user: dict = Depends(get_current_user)):
    if current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

# ==================== ID GENERATORS ====================

async def generate_contact_id():
    count = await db.contacts.count_documents({})
    return f"C{str(count + 1).zfill(4)}"

async def generate_visit_id():
    count = await db.visits.count_documents({})
    return f"V{str(count + 1).zfill(4)}"

# ==================== AUTH ROUTES ====================

@api_router.post("/auth/register", response_model=dict)
async def register(user: UserCreate):
    existing = await db.users.find_one({"phone": user.phone})
    if existing:
        raise HTTPException(status_code=400, detail="Phone number already registered")
    
    user_doc = {
        "id": str(uuid.uuid4()),
        "phone": user.phone,
        "password": hash_password(user.password),
        "name": user.name,
        "role": user.role,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user_doc)
    
    token = create_token(user_doc["id"], user_doc["role"])
    return {
        "token": token,
        "user": {
            "id": user_doc["id"],
            "phone": user_doc["phone"],
            "name": user_doc["name"],
            "role": user_doc["role"]
        }
    }

@api_router.post("/auth/login", response_model=dict)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"phone": credentials.phone}, {"_id": 0})
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid phone or password")
    
    token = create_token(user["id"], user["role"])
    return {
        "token": token,
        "user": {
            "id": user["id"],
            "phone": user["phone"],
            "name": user["name"],
            "role": user["role"]
        }
    }

@api_router.get("/auth/me", response_model=dict)
async def get_me(current_user: dict = Depends(get_current_user)):
    return {
        "id": current_user["id"],
        "phone": current_user["phone"],
        "name": current_user["name"],
        "role": current_user["role"]
    }

# ==================== USER MANAGEMENT (Admin Only) ====================

@api_router.get("/users", response_model=List[UserResponse])
async def get_users(current_user: dict = Depends(require_admin)):
    users = await db.users.find({}, {"_id": 0, "password": 0}).to_list(1000)
    return users

@api_router.delete("/users/{user_id}")
async def delete_user(user_id: str, current_user: dict = Depends(require_admin)):
    if user_id == current_user["id"]:
        raise HTTPException(status_code=400, detail="Cannot delete yourself")
    result = await db.users.delete_one({"id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "User deleted"}

@api_router.put("/users/{user_id}/role")
async def update_user_role(user_id: str, role: str, current_user: dict = Depends(require_admin)):
    if role not in ["admin", "standard"]:
        raise HTTPException(status_code=400, detail="Invalid role")
    result = await db.users.update_one({"id": user_id}, {"$set": {"role": role}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "Role updated"}

# ==================== CONTACTS ROUTES ====================

@api_router.post("/contacts", response_model=ContactResponse)
async def create_contact(contact: ContactCreate, current_user: dict = Depends(get_current_user)):
    contact_id = await generate_contact_id()
    now = datetime.now(timezone.utc).isoformat()
    
    contact_doc = {
        "id": str(uuid.uuid4()),
        "contact_id": contact_id,
        **contact.model_dump(),
        "first_contact_date": now.split("T")[0],
        "last_visit_date": None,
        "visit_count": 0,
        "created_at": now,
        "updated_at": now
    }
    await db.contacts.insert_one(contact_doc)
    
    # Return without _id
    contact_doc.pop("_id", None)
    return contact_doc

@api_router.get("/contacts", response_model=List[ContactResponse])
async def get_contacts(
    search: Optional[str] = None,
    city: Optional[str] = None,
    cultural_background: Optional[str] = None,
    consent: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    
    if search:
        query["$or"] = [
            {"household_name": {"$regex": search, "$options": "i"}},
            {"first_name": {"$regex": search, "$options": "i"}},
            {"last_name": {"$regex": search, "$options": "i"}},
            {"phone_1": {"$regex": search, "$options": "i"}},
            {"email": {"$regex": search, "$options": "i"}},
            {"contact_id": {"$regex": search, "$options": "i"}}
        ]
    
    if city:
        query["city"] = city
    if cultural_background:
        query["cultural_background"] = cultural_background
    if consent:
        query["consent_to_contact"] = consent
    
    contacts = await db.contacts.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return contacts

@api_router.get("/contacts/{contact_id}", response_model=ContactResponse)
async def get_contact(contact_id: str, current_user: dict = Depends(get_current_user)):
    contact = await db.contacts.find_one(
        {"$or": [{"id": contact_id}, {"contact_id": contact_id}]}, 
        {"_id": 0}
    )
    if not contact:
        raise HTTPException(status_code=404, detail="Contact not found")
    return contact

@api_router.put("/contacts/{contact_id}", response_model=ContactResponse)
async def update_contact(contact_id: str, contact: ContactCreate, current_user: dict = Depends(get_current_user)):
    update_data = contact.model_dump()
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    result = await db.contacts.update_one(
        {"$or": [{"id": contact_id}, {"contact_id": contact_id}]},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Contact not found")
    
    updated = await db.contacts.find_one(
        {"$or": [{"id": contact_id}, {"contact_id": contact_id}]},
        {"_id": 0}
    )
    return updated

@api_router.delete("/contacts/{contact_id}")
async def delete_contact(contact_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.contacts.delete_one({"$or": [{"id": contact_id}, {"contact_id": contact_id}]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Contact not found")
    return {"message": "Contact deleted"}

# ==================== VISITS ROUTES ====================

@api_router.post("/visits", response_model=VisitResponse)
async def create_visit(visit: VisitCreate, current_user: dict = Depends(get_current_user)):
    # Verify contact exists
    contact = await db.contacts.find_one(
        {"$or": [{"id": visit.contact_id}, {"contact_id": visit.contact_id}]},
        {"_id": 0}
    )
    if not contact:
        raise HTTPException(status_code=404, detail="Contact not found")
    
    visit_id = await generate_visit_id()
    now = datetime.now(timezone.utc).isoformat()
    
    visit_doc = {
        "id": str(uuid.uuid4()),
        "visit_id": visit_id,
        **visit.model_dump(),
        "timestamp": now,
        "created_at": now,
        "updated_at": now
    }
    await db.visits.insert_one(visit_doc)
    
    # Update contact's visit count and last visit date
    await db.contacts.update_one(
        {"$or": [{"id": visit.contact_id}, {"contact_id": visit.contact_id}]},
        {
            "$inc": {"visit_count": 1},
            "$set": {"last_visit_date": visit.visit_date}
        }
    )
    
    visit_doc.pop("_id", None)
    return visit_doc

@api_router.get("/visits", response_model=List[VisitResponse])
async def get_visits(
    search: Optional[str] = None,
    contact_id: Optional[str] = None,
    visit_type: Optional[str] = None,
    outcome_status: Optional[str] = None,
    city: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    
    if search:
        query["$or"] = [
            {"visit_id": {"$regex": search, "$options": "i"}},
            {"contact_id": {"$regex": search, "$options": "i"}},
            {"team_members": {"$regex": search, "$options": "i"}},
            {"summary_notes": {"$regex": search, "$options": "i"}}
        ]
    
    if contact_id:
        query["contact_id"] = contact_id
    if visit_type:
        query["visit_type"] = visit_type
    if outcome_status:
        query["outcome_status"] = outcome_status
    if city:
        query["city"] = city
    
    visits = await db.visits.find(query, {"_id": 0}).sort("timestamp", -1).to_list(1000)
    return visits

@api_router.get("/visits/{visit_id}", response_model=VisitResponse)
async def get_visit(visit_id: str, current_user: dict = Depends(get_current_user)):
    visit = await db.visits.find_one(
        {"$or": [{"id": visit_id}, {"visit_id": visit_id}]},
        {"_id": 0}
    )
    if not visit:
        raise HTTPException(status_code=404, detail="Visit not found")
    return visit

@api_router.put("/visits/{visit_id}", response_model=VisitResponse)
async def update_visit(visit_id: str, visit: VisitCreate, current_user: dict = Depends(get_current_user)):
    update_data = visit.model_dump()
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    result = await db.visits.update_one(
        {"$or": [{"id": visit_id}, {"visit_id": visit_id}]},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Visit not found")
    
    updated = await db.visits.find_one(
        {"$or": [{"id": visit_id}, {"visit_id": visit_id}]},
        {"_id": 0}
    )
    return updated

@api_router.delete("/visits/{visit_id}")
async def delete_visit(visit_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.visits.delete_one({"$or": [{"id": visit_id}, {"visit_id": visit_id}]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Visit not found")
    return {"message": "Visit deleted"}

# ==================== VOLUNTEER GUIDE ROUTES ====================

@api_router.post("/volunteer-guide", response_model=VolunteerGuideResponse)
async def create_guide_item(item: VolunteerGuideItem, current_user: dict = Depends(get_current_user)):
    # Check for duplicate
    existing = await db.volunteer_guide.find_one({
        "category": item.category,
        "value": item.value
    })
    if existing:
        raise HTTPException(status_code=400, detail="Item already exists")
    
    doc = {
        "id": str(uuid.uuid4()),
        "category": item.category,
        "value": item.value,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.volunteer_guide.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.get("/volunteer-guide", response_model=List[VolunteerGuideResponse])
async def get_guide_items(
    category: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    if category:
        query["category"] = category
    items = await db.volunteer_guide.find(query, {"_id": 0}).sort("value", 1).to_list(1000)
    return items

@api_router.delete("/volunteer-guide/{item_id}")
async def delete_guide_item(item_id: str, current_user: dict = Depends(require_admin)):
    result = await db.volunteer_guide.delete_one({"id": item_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Item not found")
    return {"message": "Item deleted"}

# ==================== DASHBOARD ROUTES ====================

@api_router.get("/dashboard/metrics", response_model=DashboardMetrics)
async def get_dashboard_metrics(current_user: dict = Depends(get_current_user)):
    total_contacts = await db.contacts.count_documents({})
    total_visits = await db.visits.count_documents({})
    
    # Count follow-ups pending (visits with follow_up_due_date set and not completed)
    follow_ups_pending = await db.visits.count_documents({
        "follow_up_due_date": {"$ne": ""},
        "outcome_status": {"$ne": "Completed"}
    })
    
    dnc_households = await db.contacts.count_documents({"do_not_contact": "Yes"})
    consent_given = await db.contacts.count_documents({"consent_to_contact": "Yes"})
    with_kids = await db.contacts.count_documents({"kids_in_household": "Yes"})
    
    return DashboardMetrics(
        total_contacts=total_contacts,
        total_visits=total_visits,
        follow_ups_pending=follow_ups_pending,
        dnc_households=dnc_households,
        consent_given_households=consent_given,
        with_kids=with_kids
    )

@api_router.get("/dashboard/recent-visits", response_model=List[VisitResponse])
async def get_recent_visits(limit: int = 10, current_user: dict = Depends(get_current_user)):
    visits = await db.visits.find({}, {"_id": 0}).sort("timestamp", -1).to_list(limit)
    return visits

# ==================== SEED DATA ====================

@api_router.post("/seed")
async def seed_data():
    """Seed initial volunteer guide data"""
    categories = {
        "cultural_background": ["Gujarati", "Telugu", "Tamil", "Hindi-speaking", "Marathi", "Bengali", "Punjabi", "Kannada"],
        "primary_language": ["English", "Hindi", "Gujarati", "Telugu", "Tamil", "Marathi", "Bengali", "Punjabi", "Kannada"],
        "city": ["Bellevue", "Redmond", "Sammamish", "Bothell", "Kirkland", "Seattle", "Issaquah", "Woodinville"],
        "phone_type": ["Mobile", "Home", "Work", "Other"],
        "contact_channel": ["Phone", "WhatsApp", "Email", "In-Person"],
        "yes_no": ["Yes", "No"],
        "visit_type": ["Door-to-door", "Phone", "In-person Event", "Virtual", "Other"],
        "outcome_status": ["Completed", "Pending", "Visit Again", "Not interested", "DNC requested"]
    }
    
    # Fetch all existing guide items in one query (optimized)
    existing_items = await db.volunteer_guide.find({}, {"_id": 0, "category": 1, "value": 1}).to_list(1000)
    existing_set = {(item["category"], item["value"]) for item in existing_items}
    
    # Prepare batch insert
    items_to_insert = []
    for category, values in categories.items():
        for value in values:
            if (category, value) not in existing_set:
                items_to_insert.append({
                    "id": str(uuid.uuid4()),
                    "category": category,
                    "value": value,
                    "created_at": datetime.now(timezone.utc).isoformat()
                })
    
    # Batch insert if there are items
    if items_to_insert:
        await db.volunteer_guide.insert_many(items_to_insert)
    
    count = len(items_to_insert)
    
    # Create default admin user if not exists
    admin = await db.users.find_one({"phone": "1234567890"})
    if not admin:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "phone": "1234567890",
            "password": hash_password("admin123"),
            "name": "Admin User",
            "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat()
        })
    
    return {"message": f"Seeded {count} volunteer guide items and default admin"}

# Root endpoint
@api_router.get("/")
async def root():
    return {"message": "SevaConnect CRM API", "version": "1.0.0"}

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
