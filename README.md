# CRM Web Application

A full-featured Customer Relationship Management (CRM) system built with React, FastAPI, and MongoDB. Features a vibrant, modern UI with glassmorphism effects and comprehensive lead management capabilities.

## Features

### Core Functionality
- **Authentication**: Email/password login with JWT + Google OAuth integration
- **Lead Management**: Complete CRUD operations for leads with drag-and-drop Kanban board
- **Client Management**: Manage client information and relationships
- **Contact Management**: Track multiple contacts per client
- **Notes & Activity**: Timeline-based notes and activity tracking
- **Analytics Dashboard**: Visual insights with Recharts (monthly leads, conversion funnel, top sources, lead velocity)
- **Excel Export**: Export leads, clients, and contacts to .xlsx format
- **Bulk Operations**: Bulk assign, delete, and export
- **Audit Logs**: Complete activity tracking for compliance
- **Search & Filters**: Advanced filtering by stage, source, owner, status, and date range

### Lead Pipeline
- **Stages**: Prospect → Negotiation → Closed
- **Drag-and-Drop**: Visual Kanban board with react-beautiful-dnd
- **Status Tracking**: Open, Won, Lost
- **Probability Scoring**: Track deal likelihood

### UI/UX Design
- **Exotic Colorful Theme**: Deep teal-to-magenta gradients with neon accents
- **Glassmorphism**: Backdrop blur effects on cards and panels
- **Responsive Design**: Works on desktop, tablet, and mobile
- **Accessibility**: WCAG AA compliant with proper ARIA labels and keyboard navigation
- **Micro-interactions**: Smooth animations and transitions
- **Modern Typography**: Space Grotesk for headings, Inter for body text

## Tech Stack

### Backend
- **FastAPI** (Python) - High-performance async API framework
- **MongoDB** with Motor - Async database driver
- **JWT** - Authentication tokens
- **Passlib + BCrypt** - Password hashing
- **Google OAuth 2.0** - Social authentication
- **OpenPyXL** - Excel file generation
- **Pydantic** - Data validation

### Frontend
- **React 19** - UI library
- **React Router** - Client-side routing
- **Axios** - HTTP client
- **Recharts** - Analytics charts
- **react-beautiful-dnd** - Drag-and-drop functionality
- **Shadcn UI** - Component library
- **Tailwind CSS** - Utility-first styling
- **Sonner** - Toast notifications

### Database
- **MongoDB** - NoSQL document database

## Getting Started

### Prerequisites
- Python 3.11+
- Node.js 18+
- MongoDB (local or Atlas)
- Yarn package manager

### Installation

1. **Clone the repository**
```bash
git clone <your-repo-url>
cd <project-directory>
```

2. **Backend Setup**
```bash
cd backend
pip install -r requirements.txt

# Update .env file with your configurations
cp .env.example .env
nano .env
```

3. **Frontend Setup**
```bash
cd frontend
yarn install

# Update .env file with backend URL
cp .env.example .env
nano .env
```

4. **Seed Database** (Optional - adds sample data)
```bash
cd backend
python seed.py
```

This will create:
- Admin user: `admin@crm.com` / `admin123`
- 20 sample clients
- 40+ sample leads across all stages
- 60+ contacts
- 100+ notes

### Running Locally

1. **Start MongoDB**
```bash
mongod --dbpath /path/to/data
```

2. **Start Backend**
```bash
cd backend
uvicorn server:app --reload --host 0.0.0.0 --port 8001
```

API will be available at `http://localhost:8001`
API docs at `http://localhost:8001/docs`

3. **Start Frontend**
```bash
cd frontend
yarn start
```

App will open at `http://localhost:3000`

## Environment Variables

### Backend (.env)
```env
MONGO_URL=mongodb://localhost:27017
DB_NAME=crm_database
CORS_ORIGINS=*
JWT_SECRET_KEY=your-secret-key-here
GOOGLE_CLIENT_ID=your-google-client-id-here
```

### Frontend (.env)
```env
REACT_APP_BACKEND_URL=http://localhost:8001
```

## Deployment

### Deploy Frontend to Vercel

1. Install Vercel CLI
```bash
npm install -g vercel
```

2. Deploy
```bash
cd frontend
vercel
```

3. Set environment variables in Vercel dashboard:
- `REACT_APP_BACKEND_URL` - Your backend URL (e.g., from Render)

### Deploy Backend to Render

1. Push your code to GitHub

2. Create a new Web Service on [Render](https://render.com)
   - Connect your GitHub repository
   - Select `backend` directory as root
   - Use `render.yaml` configuration (included)

3. Set environment variables in Render dashboard:
   - `MONGO_URL` - Your MongoDB connection string
   - `DB_NAME` - Database name (e.g., `crm_database`)
   - `JWT_SECRET_KEY` - Generate with `openssl rand -hex 32`
   - `GOOGLE_CLIENT_ID` - From Google Cloud Console
   - `CORS_ORIGINS` - Your frontend URL

4. Deploy and note your API URL

### MongoDB Atlas Setup (Recommended for Production)

1. Create account at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a cluster
3. Create database user
4. Whitelist IP addresses (or use 0.0.0.0/0 for all)
5. Get connection string and update `MONGO_URL`

## Testing

### Backend Tests
```bash
cd backend
pytest tests/
```

### Frontend Tests
```bash
cd frontend
yarn test
```

### Manual Testing Checklist

#### Authentication
- [ ] Login with email/password
- [ ] Google OAuth login (requires GOOGLE_CLIENT_ID)
- [ ] Token persistence across page refreshes
- [ ] Logout functionality

#### Leads
- [ ] Create new lead
- [ ] View leads in Kanban board
- [ ] Drag lead between stages (Prospect → Negotiation → Closed)
- [ ] View lead details
- [ ] Add notes to lead
- [ ] Delete notes
- [ ] Export leads to Excel

#### Clients
- [ ] Create client
- [ ] Edit client
- [ ] Delete client
- [ ] View client list

#### Contacts
- [ ] Create contact
- [ ] Edit contact  
- [ ] Delete contact
- [ ] Mark as primary contact

#### Dashboard
- [ ] View analytics charts
- [ ] Monthly leads chart displays correctly
- [ ] Conversion funnel shows data
- [ ] Top sources chart populated
- [ ] Lead velocity displays 7-day trend

#### Bulk Operations
- [ ] Bulk delete leads
- [ ] Bulk assign owner

#### Audit Logs
- [ ] View audit log entries
- [ ] Logs show correct timestamps
- [ ] All CRUD operations logged

## API Documentation

Once the backend is running, visit:
- Swagger UI: `http://localhost:8001/docs`
- ReDoc: `http://localhost:8001/redoc`

### Key Endpoints

#### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login with email/password
- `POST /api/auth/google` - Google OAuth login
- `GET /api/auth/me` - Get current user

#### Leads
- `GET /api/leads` - List all leads (with filters)
- `POST /api/leads` - Create lead
- `GET /api/leads/{id}` - Get lead details
- `PUT /api/leads/{id}` - Update lead
- `DELETE /api/leads/{id}` - Delete lead

#### Clients
- `GET /api/clients` - List all clients
- `POST /api/clients` - Create client
- `GET /api/clients/{id}` - Get client
- `PUT /api/clients/{id}` - Update client
- `DELETE /api/clients/{id}` - Delete client

#### Contacts
- `GET /api/contacts` - List contacts
- `POST /api/contacts` - Create contact
- `PUT /api/contacts/{id}` - Update contact
- `DELETE /api/contacts/{id}` - Delete contact

#### Notes
- `GET /api/notes?lead_id={id}` - Get notes for lead
- `POST /api/notes` - Create note
- `DELETE /api/notes/{id}` - Delete note

#### Analytics
- `GET /api/analytics` - Get dashboard analytics

#### Other
- `POST /api/bulk-operations` - Bulk actions (delete, assign)
- `GET /api/export` - Export to Excel
- `GET /api/audit-logs` - Get audit logs

## Project Structure

```
.
├── backend/
│   ├── server.py          # FastAPI application
│   ├── seed.py            # Database seeding script
│   ├── requirements.txt   # Python dependencies
│   ├── .env              # Environment variables
│   └── render.yaml       # Render deployment config
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Layout.js       # Main layout with sidebar
│   │   │   └── ui/             # Shadcn UI components
│   │   ├── pages/
│   │   │   ├── Login.js        # Login page
│   │   │   ├── Dashboard.js    # Analytics dashboard
│   │   │   ├── Leads.js        # Kanban board
│   │   │   ├── LeadDetail.js   # Lead details & notes
│   │   │   ├── Clients.js      # Client management
│   │   │   ├── Contacts.js     # Contact management
│   │   │   └── AuditLogs.js    # Audit logs
│   │   ├── App.js        # Main app component
│   │   ├── App.css       # Custom styles
│   │   └── index.css     # Global styles
│   ├── package.json      # Node dependencies
│   ├── vercel.json       # Vercel deployment config
│   └── .env              # Environment variables
└── README.md
```

## Demo Credentials

After running the seed script:
- **Email**: admin@crm.com
- **Password**: admin123

## Google OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project
3. Enable Google+ API
4. Create OAuth 2.0 credentials
5. Add authorized redirect URIs:
   - `http://localhost:3000` (development)
   - Your production frontend URL
6. Copy Client ID to `GOOGLE_CLIENT_ID` in backend .env
7. Update frontend to use the Client ID for Google button

## Excel Export Configuration

The export feature supports:
- **Entities**: leads, clients, contacts
- **Date Range Filtering**: Optional start/end dates
- **Column Selection**: All fields included by default
- **Styling**: Headers with blue background, auto-width columns

## Performance Considerations

- Backend uses async/await for non-blocking I/O
- MongoDB indexes recommended for `created_at`, `stage`, `status` fields
- Frontend uses React.memo and useMemo for expensive computations
- Images lazy-loaded where applicable
- API responses paginated (current limit: 1000 items)

## Security

- JWT tokens with configurable expiration
- Password hashing with bcrypt
- CORS configuration
- Environment variables for sensitive data
- Input validation with Pydantic
- SQL injection protection (MongoDB parameterized queries)

## Browser Support

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## License

MIT License - feel free to use this project for personal or commercial purposes.

## Support

For issues or questions:
- Open an issue on GitHub
- Email: support@yourcrm.com

## Roadmap

- [ ] Email integration
- [ ] Calendar sync
- [ ] Mobile app (React Native)
- [ ] Advanced reporting
- [ ] Pipeline automation
- [ ] Integration with third-party tools (Slack, Zapier)
- [ ] Multi-language support
- [ ] Dark/light theme toggle
- [ ] Role-based access control (RBAC)

## Acknowledgments

- [FastAPI](https://fastapi.tiangolo.com/)
- [React](https://react.dev/)
- [Shadcn UI](https://ui.shadcn.com/)
- [Recharts](https://recharts.org/)
- [react-beautiful-dnd](https://github.com/atlassian/react-beautiful-dnd)

---

Built with ❤️ using FastAPI, React, and MongoDB
