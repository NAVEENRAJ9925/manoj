import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
import os
from dotenv import load_dotenv
from pathlib import Path
from datetime import datetime, timezone, timedelta
import uuid
from passlib.context import CryptContext
import random

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

async def seed_database():
    mongo_url = os.environ['MONGO_URL']
    mongo_client = AsyncIOMotorClient(mongo_url)
    db = mongo_client[os.environ['DB_NAME']]
    
    # Clear existing data
    await db.users.delete_many({})
    await db.clients.delete_many({})
    await db.leads.delete_many({})
    await db.contacts.delete_many({})
    await db.notes.delete_many({})
    await db.audit_logs.delete_many({})
    
    print("Cleared existing data")
    
    # Create admin user
    admin = {
        "id": str(uuid.uuid4()),
        "email": "admin@crm.com",
        "password": pwd_context.hash("admin123"),
        "full_name": "Admin User",
        "role": "admin",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(admin)
    print(f"Created admin user: admin@crm.com / admin123")
    
    # Sample data
    companies = ["TechCorp", "InnovateLabs", "CloudSystems", "DataDynamics", "FutureTech", "SmartSolutions", "DigitalWorks", "NexGen"]
    sources = ["Website", "Referral", "LinkedIn", "Email Campaign", "Cold Call", "Trade Show", "Partner"]
    stages = ["Prospect", "Negotiation", "Closed"]
    statuses = ["Open", "Won", "Lost"]
    
    # Create clients
    clients = []
    for i in range(20):
        client = {
            "id": str(uuid.uuid4()),
            "name": f"{companies[i % len(companies)]} {i+1}",
            "email": f"client{i+1}@{companies[i % len(companies)].lower()}.com",
            "phone": f"+1-555-{random.randint(1000, 9999)}",
            "company": companies[i % len(companies)],
            "address": f"{random.randint(100, 9999)} Main St, City {i+1}",
            "notes": f"Sample client notes for {companies[i % len(companies)]}",
            "created_at": (datetime.now(timezone.utc) - timedelta(days=random.randint(0, 180))).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        }
        clients.append(client)
    
    await db.clients.insert_many(clients)
    print(f"Created {len(clients)} clients")
    
    # Create contacts
    contacts = []
    for client in clients:
        for j in range(random.randint(1, 3)):
            contact = {
                "id": str(uuid.uuid4()),
                "client_id": client["id"],
                "name": f"Contact Person {j+1}",
                "email": f"contact{j+1}@{client['company'].lower()}.com",
                "phone": f"+1-555-{random.randint(1000, 9999)}",
                "position": random.choice(["CEO", "CTO", "Manager", "Director", "VP Sales"]),
                "is_primary": j == 0,
                "created_at": (datetime.now(timezone.utc) - timedelta(days=random.randint(0, 90))).isoformat()
            }
            contacts.append(contact)
    
    await db.contacts.insert_many(contacts)
    print(f"Created {len(contacts)} contacts")
    
    # Create leads
    leads = []
    for i, client in enumerate(clients):
        num_leads = random.randint(1, 3)
        for j in range(num_leads):
            stage = random.choice(stages)
            status = "Open"
            if stage == "Closed":
                status = random.choice(["Won", "Lost"])
            
            lead = {
                "id": str(uuid.uuid4()),
                "client_id": client["id"],
                "title": f"Deal with {client['name']} - Product {random.choice(['A', 'B', 'C'])}",
                "value": random.randint(5000, 500000),
                "stage": stage,
                "source": random.choice(sources),
                "owner": "Admin User",
                "next_action": random.choice(["Follow up call", "Send proposal", "Schedule demo", "Contract review"]),
                "next_action_date": (datetime.now(timezone.utc) + timedelta(days=random.randint(1, 30))).isoformat(),
                "status": status,
                "probability": 25 if stage == "Prospect" else 50 if stage == "Negotiation" else 100,
                "created_at": (datetime.now(timezone.utc) - timedelta(days=random.randint(0, 120))).isoformat(),
                "updated_at": datetime.now(timezone.utc).isoformat()
            }
            leads.append(lead)
    
    await db.leads.insert_many(leads)
    print(f"Created {len(leads)} leads")
    
    # Create notes for leads
    notes = []
    for lead in leads:
        num_notes = random.randint(1, 4)
        for j in range(num_notes):
            note = {
                "id": str(uuid.uuid4()),
                "lead_id": lead["id"],
                "content": random.choice([
                    "Initial contact made, client interested in our solution",
                    "Sent proposal and pricing information",
                    "Follow-up call scheduled for next week",
                    "Client requested demo of our platform",
                    "Negotiating contract terms",
                    "Awaiting decision from management",
                    "Positive feedback from stakeholders"
                ]),
                "created_by": admin["id"],
                "created_at": (datetime.now(timezone.utc) - timedelta(days=random.randint(0, 60))).isoformat()
            }
            notes.append(note)
    
    await db.notes.insert_many(notes)
    print(f"Created {len(notes)} notes")
    
    print("\nSeeding completed successfully!")
    print("\nLogin credentials:")
    print("Email: admin@crm.com")
    print("Password: admin123")
    
    mongo_client.close()

if __name__ == "__main__":
    asyncio.run(seed_database())
