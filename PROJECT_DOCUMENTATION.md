# Project Tracking Application - Complete Documentation

A comprehensive web-based project tracking system for monitoring project execution status across multiple projects, regions, substations, and implementation stages.

## 🎯 Features

### Public Dashboard (No Authentication Required)
- **Real-time Monitoring**: View overall project progress, phase-wise progress, region-wise progress, and stage-wise completion
- **Interactive Charts**: Beautiful visualizations using Recharts including bar charts, pie charts, and progress bars
- **Substation Progress Table**: Detailed view of individual substation progress with status indicators
- **Responsive Design**: Works seamlessly on desktop and tablet devices
- **iPEC Branding**: Professional industrial UI with iPEC color palette (#019CDC primary blue, #F59E0B safety orange)

### Project Manager Dashboard (Authentication Required)
- **Phase Management**: Create and manage project phases (Phase-1, Phase-2, Phase-3, etc.)
- **Substation Management**: Add, edit, and organize substations by phase and region
- **Stage & Activity Configuration**: Define stages, activities, and their weightages
- **Data Entry Interface**: Excel-like grid for updating progress with optimistic locking
- **Excel Export**: Download all project data as Excel spreadsheet
- **Progress Calculation**: Automatic calculation based on activity completion and weightages

## 🛠️ Technology Stack

- **Backend**: FastAPI (Python) with Motor (MongoDB async driver)
- **Frontend**: React 19 with React Router for navigation
- **Database**: MongoDB
- **UI Components**: Shadcn/UI with Radix UI primitives
- **Styling**: TailwindCSS with custom iPEC theme
- **Charts**: Recharts for data visualization
- **Authentication**: JWT-based with bcrypt password hashing
- **Excel Processing**: openpyxl (backend) and xlsx (frontend)

## 📁 Project Structure

```
/app
├── backend/
│   ├── server.py              # FastAPI application with all API endpoints
│   ├── requirements.txt       # Python dependencies
│   └── .env                   # Backend environment variables
├── frontend/
│   ├── src/
│   │   ├── pages/             # React page components
│   │   │   ├── PublicDashboard.js
│   │   │   ├── Login.js
│   │   │   ├── AdminDashboard.js
│   │   │   ├── PhaseManagement.js
│   │   │   ├── SubstationManagement.js
│   │   │   ├── StageActivityConfig.js
│   │   │   └── DataEntry.js
│   │   ├── contexts/
│   │   │   └── AuthContext.js  # Authentication context
│   │   ├── lib/
│   │   │   └── api.js          # API client functions
│   │   ├── App.js              # Main app component with routing
│   │   └── index.css           # Global styles with iPEC fonts
│   ├── package.json           # Node.js dependencies
│   └── .env                   # Frontend environment variables
├── scripts/
│   └── seed_data.py           # Database seeding script
└── design_guidelines.json     # UI/UX design specifications
```

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login and get JWT token

### Phases
- `GET /api/phases` - List all phases
- `POST /api/phases` - Create new phase (requires auth)
- `DELETE /api/phases/{id}` - Delete phase (requires auth)

### Substations
- `GET /api/substations` - List substations (with optional filters)
- `POST /api/substations` - Create substation (requires auth)
- `PUT /api/substations/{id}` - Update substation (requires auth)
- `DELETE /api/substations/{id}` - Delete substation (requires auth)

### Stages
- `GET /api/stages` - List all stages
- `POST /api/stages` - Create stage (requires auth)
- `PUT /api/stages/{id}` - Update stage (requires auth)
- `DELETE /api/stages/{id}` - Delete stage (requires auth)

### Activities
- `GET /api/activities` - List activities (with optional stage filter)
- `POST /api/activities` - Create activity (requires auth)
- `PUT /api/activities/{id}` - Update activity (requires auth)
- `DELETE /api/activities/{id}` - Delete activity (requires auth)

### Progress
- `GET /api/progress` - Get progress data (with optional substation filter)
- `PUT /api/progress/{substation_id}/{activity_id}` - Update progress (requires auth)

### Dashboard
- `GET /api/dashboard/analytics` - Get comprehensive dashboard analytics (public)

### Excel
- `GET /api/excel/export` - Export all data as Excel file (public)

### Locking
- `POST /api/lock/{substation_id}` - Lock substation for editing (requires auth)
- `DELETE /api/lock/{substation_id}` - Unlock substation (requires auth)

## 📊 Data Models

### Phase
- `id`: Unique identifier
- `name`: Phase name (e.g., "Phase-1")
- `substation_count`: Fixed number of substations
- `created_at`: Timestamp

### Substation
- `id`: Unique identifier
- `name`: Substation name
- `phase_id`: Reference to phase
- `region`: Region (Central, Eastern, Southern, Western)
- `category`: Optional category
- `created_at`: Timestamp

### Stage
- `id`: Unique identifier
- `name`: Stage name
- `order`: Display order (1-5)
- `weightage`: Percentage weightage
- `created_at`: Timestamp

### Activity
- `id`: Unique identifier
- `name`: Activity name
- `stage_id`: Reference to stage
- `weightage`: Percentage weightage
- `created_at`: Timestamp

### Progress
- `id`: Composite key (substation_id + activity_id)
- `substation_id`: Reference to substation
- `activity_id`: Reference to activity
- `completed`: Boolean flag
- `notes`: Optional notes
- `updated_at`: Timestamp
- `updated_by`: Username

## ⚙️ Default Configuration

### Default Stages (Total: 100% weightage)
1. **Survey Stage** (10% weightage)
2. **Stage 1 & 2 Installation** (30% weightage)
3. **Stage 3 Installation** (25% weightage)
4. **Testing & Commissioning** (25% weightage)
5. **Training** (10% weightage)

### Default Activities (9 activities)
- Site Survey (10%)
- ASM Cabinet Installation (10%)
- Components Assembly (10%)
- Internal Wiring (10%)
- Sensor Installation (12.5%)
- RG58 Cable Installation (12.5%)
- System Configuration (12.5%)
- Functional Check (12.5%)
- On-site Training (10%)

### Default Login Credentials
- **Username**: `admin`
- **Password**: `admin123`

## 🚀 Usage Guide

### For Public Users (No Login Required)

1. Visit the homepage at `/`
2. View real-time project progress with interactive charts
3. Explore phase-wise, region-wise, and stage-wise progress
4. Check individual substation completion status in the table

### For Project Managers

1. **Login**:
   - Click "Project Manager Login" button
   - Use credentials: `admin` / `admin123`

2. **Setup Projects**:
   - Navigate to "Phase Management" to create phases (e.g., Phase-1, Phase-2)
   - Go to "Substation Management" to add substations to phases
   - Visit "Stage & Activity Config" to customize stages and activities

3. **Update Progress**:
   - Open "Data Entry" page
   - Filter by region if needed
   - Check boxes to mark activities as completed for each substation
   - Click "Save All Progress" to update the database

4. **Export Data**:
   - Click "Export Excel" button on admin dashboard
   - Download comprehensive Excel file with all project data

## 📈 Progress Calculation Logic

Progress is calculated automatically based on activity completion and weightages:

```
Substation Progress = Σ(Activity Weightage × Completion Status) / Total Weightage

Stage Progress = Σ(Activity Progress within Stage) / Number of Activities in Stage

Phase Progress = Σ(Substation Progress) / Number of Substations in Phase

Region Progress = Σ(Substation Progress in Region) / Number of Substations in Region

Overall Progress = Σ(All Substation Progress) / Total Number of Substations
```

## 🔒 Security Features

- JWT-based authentication with configurable expiration (24 hours)
- Password hashing using bcrypt (salt rounds: 12)
- Protected routes requiring authentication
- MongoDB injection prevention via Pydantic validation
- CORS configuration for API access control
- Optimistic locking to prevent concurrent edits

## 🎨 Design System

### Colors
- **Primary**: #019CDC (iPEC Cerulean Blue)
- **Secondary**: #F59E0B (Safety Orange)
- **Success**: #10B981 (Emerald)
- **Error**: #EF4444 (Red)
- **Neutral**: Slate color palette

### Typography
- **Headings**: Manrope (600, 700, 800 weights)
- **Body**: Inter (400, 500 weights)

### Components
- **Buttons**: Rounded with hover effects and active states
- **Cards**: White background with border and shadow
- **Tables**: Sticky headers with hover effects
- **Inputs**: Focus ring in primary color

## 🧪 Testing

### Backend API Testing
```bash
# Test login
curl -X POST http://localhost:8001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'

# Test dashboard analytics
curl -X GET http://localhost:8001/api/dashboard/analytics
```

### Frontend Testing
- All pages have `data-testid` attributes for E2E testing
- Key components are testable via Playwright or similar tools

## 📝 Future Enhancements

1. **Excel Import**: Bulk data upload via Excel file
2. **Real-time Updates**: WebSocket integration for live progress updates
3. **Advanced Filtering**: Multi-criteria search and filtering
4. **Historical Tracking**: Progress history and timeline view
5. **User Roles**: Admin, Manager, Viewer with different permissions
6. **Notifications**: Email alerts for milestones and deadlines
7. **Mobile App**: Native mobile application
8. **PDF Reports**: Generate and download PDF reports
9. **Multi-language**: Support for multiple languages
10. **Data Validation**: Import validation rules and constraints

## 🐛 Known Limitations

- Excel import is not yet implemented (export only)
- No real-time WebSocket updates (page refresh required)
- Single user role (all authenticated users are project managers)
- No audit log for tracking changes
- Limited to 1000 records per query (can be increased if needed)

## 📞 Support

For technical support or questions:
- Check the documentation
- Review API endpoints and test with curl
- Examine browser console for frontend errors
- Check backend logs: `tail -f /var/log/supervisor/backend.*.log`

---

**Built with Emergent AI Platform** | iPEC Project Tracking System
