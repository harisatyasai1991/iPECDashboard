// MongoDB Initialization Script
// Creates the application database and user

print('Starting MongoDB initialization...');

// Switch to the application database
db = db.getSiblingDB('project_tracker');

// Create collections with schema validation
db.createCollection('users', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['id', 'username', 'password'],
      properties: {
        id: { bsonType: 'string' },
        username: { bsonType: 'string' },
        password: { bsonType: 'string' },
        full_name: { bsonType: 'string' },
        role: { enum: ['master_admin', 'project_manager'] },
        timezone: { bsonType: 'string' },
        is_active: { bsonType: 'bool' }
      }
    }
  }
});

db.createCollection('phases');
db.createCollection('substations');
db.createCollection('stages');
db.createCollection('activities');
db.createCollection('progress');
db.createCollection('audit_logs');

// Create indexes for better performance
db.users.createIndex({ 'username': 1 }, { unique: true });
db.users.createIndex({ 'id': 1 }, { unique: true });
db.substations.createIndex({ 'phase_id': 1 });
db.substations.createIndex({ 'region': 1 });
db.progress.createIndex({ 'substation_id': 1, 'activity_id': 1 });
db.audit_logs.createIndex({ 'timestamp': -1 });
db.audit_logs.createIndex({ 'user_id': 1 });

print('MongoDB initialization completed successfully!');
