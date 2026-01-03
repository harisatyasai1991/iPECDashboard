"""
Script to update progress data with realistic completion dates
This will spread the completions across the project timeline to show
proper progress in the timeline chart
"""
import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from datetime import datetime, timedelta
import os
import random
from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent.parent
load_dotenv(ROOT_DIR / 'backend' / '.env')

async def update_progress_dates():
    mongo_url = os.environ['MONGO_URL']
    client = AsyncIOMotorClient(mongo_url)
    db = client[os.environ['DB_NAME']]
    
    # Get the Test Phase to find its date range
    test_phase = await db.phases.find_one({'name': 'Test Phase'}, {'_id': 0})
    if not test_phase:
        print("Test Phase not found!")
        return
    
    start_date = datetime.fromisoformat(test_phase['start_date'])
    end_date = datetime.fromisoformat(test_phase['target_end_date'])
    current_date = datetime.now()
    
    # Use the earlier of end_date or current_date
    effective_end = min(end_date, current_date)
    
    print(f"Phase: {test_phase['name']}")
    print(f"Start: {start_date.date()}, End: {end_date.date()}")
    print(f"Effective end for dates: {effective_end.date()}")
    
    # Get all progress records that are completed
    progress_records = await db.progress.find({'completed': True}, {'_id': 0}).to_list(10000)
    print(f"Found {len(progress_records)} completed progress records")
    
    if not progress_records:
        print("No progress records to update")
        return
    
    # Calculate the date range for spreading completions
    total_days = (effective_end - start_date).days
    print(f"Total days in range: {total_days}")
    
    # Spread completions across the timeline with some randomness
    # Earlier activities (Survey, Stage 1&2) should have earlier dates
    # Later activities (Testing, Training) should have later dates
    
    # Get stages to understand order
    stages = await db.stages.find({}, {'_id': 0}).sort('order', 1).to_list(100)
    activities = await db.activities.find({}, {'_id': 0}).to_list(100)
    
    # Create activity to stage order mapping
    activity_stage_order = {}
    for activity in activities:
        stage = next((s for s in stages if s['id'] == activity['stage_id']), None)
        if stage:
            activity_stage_order[activity['id']] = stage['order']
    
    # Sort progress records by stage order for more realistic date assignment
    sorted_records = sorted(progress_records, key=lambda p: activity_stage_order.get(p['activity_id'], 0))
    
    # Group by approximate completion order and assign dates
    num_records = len(sorted_records)
    updates_made = 0
    
    for i, record in enumerate(sorted_records):
        # Calculate a date based on position in sorted list
        # Add some randomness but keep general order
        base_progress = i / num_records
        
        # Add stage-based weighting (earlier stages complete earlier)
        stage_order = activity_stage_order.get(record['activity_id'], 3)
        stage_factor = (stage_order - 1) / 4  # Normalize to 0-1 range (5 stages)
        
        # Combine factors with some randomness
        date_factor = (base_progress * 0.5 + stage_factor * 0.3 + random.random() * 0.2)
        date_factor = min(date_factor, 0.95)  # Cap at 95% of timeline
        
        days_offset = int(total_days * date_factor)
        completion_date = start_date + timedelta(days=days_offset)
        
        # Update the record
        await db.progress.update_one(
            {'id': record['id']},
            {'$set': {'completed_at': completion_date.date().isoformat()}}
        )
        updates_made += 1
    
    print(f"Updated {updates_made} progress records with completion dates")
    
    # Show sample of dates
    sample = await db.progress.find({'completed': True}, {'_id': 0}).limit(10).to_list(10)
    print("\nSample of updated records:")
    for r in sample:
        print(f"  {r.get('id', 'N/A')[:30]}... -> {r.get('completed_at', 'N/A')}")
    
    client.close()
    print("\nDone!")

if __name__ == "__main__":
    asyncio.run(update_progress_dates())
