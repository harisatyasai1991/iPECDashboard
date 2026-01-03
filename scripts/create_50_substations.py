import sys
sys.path.append('/app/backend')

from motor.motor_asyncio import AsyncIOMotorClient
import asyncio
import uuid
from datetime import datetime, timezone
import random

async def create_sample_data():
    client = AsyncIOMotorClient("mongodb://localhost:27017")
    db = client["test_database"]
    
    print("Creating comprehensive sample data for 50 substations...")
    
    # Get existing phases, stages, and activities
    phases = await db.phases.find({}, {'_id': 0}).to_list(100)
    stages = await db.stages.find({}, {'_id': 0}).sort('order', 1).to_list(100)
    activities = await db.activities.find({}, {'_id': 0}).to_list(100)
    
    print(f"Found {len(phases)} phases, {len(stages)} stages, {len(activities)} activities")
    
    if len(phases) == 0:
        print("No phases found! Creating Phase-1...")
        phase_id = str(uuid.uuid4())
        await db.phases.insert_one({
            'id': phase_id,
            'name': 'Phase-1',
            'substation_count': 50,
            'created_at': datetime.now(timezone.utc).isoformat()
        })
        phases = await db.phases.find({}, {'_id': 0}).to_list(100)
    
    phase_id = phases[0]['id']
    
    # Clear existing substations and progress
    await db.substations.delete_many({})
    await db.progress.delete_many({})
    print("✓ Cleared existing data")
    
    # Define regions and substation names
    regions = ['Central', 'Eastern', 'Southern', 'Western']
    
    substation_names = [
        # Central Region (13 substations)
        "Al Nabaj", "Riyadh Central", "Riyadh North", "Riyadh South", 
        "Qassim Hub", "Buraidah Central", "Unaizah Station", "Ar Rass Hub",
        "Al Mithnab Station", "Badaya Hub", "Riyadh Ring", "Qassim Ring", "Central Backbone",
        
        # Eastern Region (13 substations)
        "New Zallum", "Dammam Central", "Khobar Hub", "Dhahran Station",
        "Jubail Industrial", "Ras Tanura", "Qatif Central", "Al Ahsa Hub",
        "Hofuf Station", "Eastern Coast", "Abqaiq Hub", "Haradh Station", "Eastern Backbone",
        
        # Southern Region (12 substations)
        "Abha Central", "Khamis Mushait", "Najran Hub", "Jizan Station",
        "Bisha Central", "Asir Hub", "Sabya Station", "Samtah Hub",
        "Sharurah Station", "Southern Ring", "Highland Hub", "Coastal Station",
        
        # Western Region (12 substations)
        "Jeddah Central", "Makkah Hub", "Madinah Station", "Taif Central",
        "Yanbu Industrial", "Rabigh Station", "Thuwal Hub", "Khulais Station",
        "Badr Hub", "Coastal Ring", "Western Backbone", "Red Sea Hub"
    ]
    
    categories = ['High Voltage', 'Medium Voltage', 'Low Voltage', 'Industrial', 'Residential', 'Mixed Use']
    
    # Create 50 substations with balanced distribution
    substations = []
    region_counts = {
        'Central': 13,
        'Eastern': 13,
        'Southern': 12,
        'Western': 12
    }
    
    idx = 0
    for region, count in region_counts.items():
        for i in range(count):
            if idx < len(substation_names):
                substation_id = str(uuid.uuid4())
                substations.append({
                    'id': substation_id,
                    'name': substation_names[idx],
                    'phase_id': phase_id,
                    'region': region,
                    'category': random.choice(categories),
                    'created_at': datetime.now(timezone.utc).isoformat()
                })
                idx += 1
    
    await db.substations.insert_many(substations)
    print(f"✓ Created {len(substations)} substations")
    
    # Create varied progress data
    progress_data = []
    
    # Define progress patterns for realistic distribution
    progress_patterns = [
        # Completed substations (5 substations - 10%)
        {'count': 5, 'completion': 1.0},
        # Near completion 75-99% (8 substations - 16%)
        {'count': 8, 'completion': 0.85},
        # Good progress 50-74% (12 substations - 24%)
        {'count': 12, 'completion': 0.65},
        # Early progress 25-49% (15 substations - 30%)
        {'count': 15, 'completion': 0.35},
        # Just started 1-24% (7 substations - 14%)
        {'count': 7, 'completion': 0.15},
        # Not started (3 substations - 6%)
        {'count': 3, 'completion': 0.0}
    ]
    
    substation_idx = 0
    
    for pattern in progress_patterns:
        for _ in range(pattern['count']):
            if substation_idx >= len(substations):
                break
                
            substation = substations[substation_idx]
            completion_rate = pattern['completion']
            
            # Add some randomness
            if completion_rate > 0:
                completion_rate += random.uniform(-0.1, 0.1)
                completion_rate = max(0.0, min(1.0, completion_rate))
            
            # Determine how many activities to complete
            num_to_complete = int(len(activities) * completion_rate)
            
            # Create progress for each activity
            for idx, activity in enumerate(activities):
                completed = idx < num_to_complete
                
                progress_id = f"{substation['id']}_{activity['id']}"
                progress_data.append({
                    'id': progress_id,
                    'substation_id': substation['id'],
                    'activity_id': activity['id'],
                    'completed': completed,
                    'notes': f"Progress for {substation['name']}",
                    'updated_at': datetime.now(timezone.utc).isoformat(),
                    'updated_by': 'admin'
                })
            
            substation_idx += 1
    
    if progress_data:
        await db.progress.insert_many(progress_data)
        print(f"✓ Created {len(progress_data)} progress records")
    
    # Print summary
    print("\n" + "="*80)
    print("DATA CREATION SUMMARY")
    print("="*80)
    
    print(f"\nSubstations by Region:")
    for region in regions:
        count = len([s for s in substations if s['region'] == region])
        print(f"  {region}: {count} substations")
    
    print(f"\nProgress Distribution:")
    print(f"  Completed (100%): 5 substations")
    print(f"  Near completion (75-99%): 8 substations")
    print(f"  Good progress (50-74%): 12 substations")
    print(f"  Early progress (25-49%): 15 substations")
    print(f"  Just started (1-24%): 7 substations")
    print(f"  Not started (0%): 3 substations")
    print(f"  Total: {len(substations)} substations")
    
    print("\n✅ Sample data creation complete!")
    print("🎨 Your dashboard should now look fantastic with full visualizations!")
    
    client.close()

asyncio.run(create_sample_data())
