import sys
import os
sys.path.append('/app/backend')

from motor.motor_asyncio import AsyncIOMotorClient
import asyncio
import uuid
from datetime import datetime, timezone
import bcrypt

async def seed_data():
    # Connect to MongoDB
    mongo_url = "mongodb://localhost:27017"
    client = AsyncIOMotorClient(mongo_url)
    db = client["test_database"]
    
    print("Seeding database...")
    
    # Create default user
    user_id = str(uuid.uuid4())
    hashed_password = bcrypt.hashpw("admin123".encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    
    await db.users.delete_many({'username': 'admin'})
    await db.users.insert_one({
        'id': user_id,
        'username': 'admin',
        'password': hashed_password,
        'full_name': 'Admin User',
        'created_at': datetime.now(timezone.utc).isoformat()
    })
    print("✓ Created user: admin / admin123")
    
    # Create default stages
    await db.stages.delete_many({})
    stages = [
        {'name': 'Survey Stage', 'order': 1, 'weightage': 10},
        {'name': 'Stage 1 & 2 Installation', 'order': 2, 'weightage': 30},
        {'name': 'Stage 3 Installation', 'order': 3, 'weightage': 25},
        {'name': 'Testing & Commissioning', 'order': 4, 'weightage': 25},
        {'name': 'Training', 'order': 5, 'weightage': 10}
    ]
    
    stage_ids = {}
    for stage_data in stages:
        stage_id = str(uuid.uuid4())
        await db.stages.insert_one({
            'id': stage_id,
            'name': stage_data['name'],
            'order': stage_data['order'],
            'weightage': stage_data['weightage'],
            'created_at': datetime.now(timezone.utc).isoformat()
        })
        stage_ids[stage_data['name']] = stage_id
        print(f"✓ Created stage: {stage_data['name']}")
    
    # Create sample activities
    await db.activities.delete_many({})
    activities = [
        {'name': 'Site Survey', 'stage': 'Survey Stage', 'weightage': 10},
        {'name': 'ASM Cabinet Installation', 'stage': 'Stage 1 & 2 Installation', 'weightage': 10},
        {'name': 'Components Assembly', 'stage': 'Stage 1 & 2 Installation', 'weightage': 10},
        {'name': 'Internal Wiring', 'stage': 'Stage 1 & 2 Installation', 'weightage': 10},
        {'name': 'Sensor Installation', 'stage': 'Stage 3 Installation', 'weightage': 12.5},
        {'name': 'RG58 Cable Installation', 'stage': 'Stage 3 Installation', 'weightage': 12.5},
        {'name': 'System Configuration', 'stage': 'Testing & Commissioning', 'weightage': 12.5},
        {'name': 'Functional Check', 'stage': 'Testing & Commissioning', 'weightage': 12.5},
        {'name': 'On-site Training', 'stage': 'Training', 'weightage': 10}
    ]
    
    for activity_data in activities:
        activity_id = str(uuid.uuid4())
        await db.activities.insert_one({
            'id': activity_id,
            'name': activity_data['name'],
            'stage_id': stage_ids[activity_data['stage']],
            'weightage': activity_data['weightage'],
            'created_at': datetime.now(timezone.utc).isoformat()
        })
        print(f"✓ Created activity: {activity_data['name']}")
    
    print("\n✅ Database seeded successfully!")
    print("\nLogin credentials:")
    print("  Username: admin")
    print("  Password: admin123")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(seed_data())
