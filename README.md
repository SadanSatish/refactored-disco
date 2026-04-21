# SmritiYantra - AI-Powered Guided Learning Platform

Complete production-ready learning management system with admin panel, AI content generation, and progress tracking.

## ✨ Features

### Student Features
- **Smart Planner**: AI-generated personalized learning plans
- **Daily Study Flow**: Video → Notes → Quiz → Practice
- **AI Notes**: Auto-generated comprehensive study notes
- **Adaptive Quizzes**: MCQ with explanations and scoring
- **Practice Problems**: Hints and step-by-step solutions
- **Progress Tracking**: Streaks, completion rates, analytics
- **Reminders**: Schedule study notifications
- **PDF Downloads**: Export notes for offline study

### Admin Panel
- **Dashboard**: Platform statistics and metrics
- **User Management**: View, edit roles, suspend, delete users
- **Plan Management**: Monitor, reset, delete learning plans
- **Notes Library**: View and manage all generated notes
- **Quiz Analytics**: Performance metrics, top performers
- **Reports**: Retention, engagement, completion rates
- **System Logs**: Monitor platform activity and errors
- **Role-Based Access**: Admin and Super Admin roles

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm
- PostgreSQL 14+
- NVIDIA NIM API key
- YouTube Data API key (optional)

### Installation

```bash
# 1. Install dependencies
npm install
cd backend && npm install
cd ../frontend && npm install

# 2. Setup database
createdb smritiyantra

# 3. Configure environment
cp backend/.env.example backend/.env
# Edit backend/.env with your credentials

# 4. Start services
# Terminal 1 - Backend
cd backend && npm start

# Terminal 2 - Frontend
cd frontend && npm run dev
```

### Create Admin User

After registration, update user role:
```sql
UPDATE users SET role = 'superadmin' WHERE email = 'your@email.com';
```

## 📁 Project Structure

```
smritiyantra-final/
├── backend/
│   ├── config/          # Database & env config
│   ├── controllers/     # API logic (adminController)
│   ├── middleware/      # Auth, validation
│   ├── routes/          # API routes
│   ├── services/        # AI, notes, quiz
│   └── server.js
└── frontend/
    └── src/
        ├── api/         # API client
        ├── components/  # UI components
        ├── pages/       # Pages (AdminPage)
        └── styles/      # CSS
```

## 🔐 User Roles

- **student**: Learning features
- **admin**: Manage users, plans, reports
- **superadmin**: Full access + settings

## 🎨 Admin Panel

### Overview Dashboard
- Real-time platform statistics
- Active user metrics
- Quick actions

### User Management
- Search & filter users
- Update roles/status
- View profiles
- Delete users

### Plan Management
- Monitor all plans
- Reset/delete plans
- Track progress

### Notes Library
- Browse generated notes
- Search by topic
- Delete notes

### Quiz Analytics
- Performance metrics
- Top performers
- Score trends

### Reports
- Retention analysis
- Engagement patterns
- Completion rates

### System Logs
- Activity monitoring
- Error tracking
- Admin actions

## 🔧 Environment Variables

```env
# backend/.env
PORT=5000
NODE_ENV=production

# PostgreSQL
DB_HOST=localhost
DB_PORT=5432
DB_NAME=smritiyantra
DB_USER=postgres
DB_PASSWORD=secure_password

# JWT
JWT_SECRET=your_64_char_hex
JWT_EXPIRES_IN=7d

# AI
NVIDIA_API_KEY=nvapi-xxxxx
NVIDIA_MINIMAX_KEY=nvapi-xxxxx

# YouTube
YOUTUBE_API_KEY=AIzaSyxxxxx

# CORS
FRONTEND_URL=http://localhost:5173
```

## 📊 Admin API Endpoints

```
GET    /api/admin/stats                     # Statistics
GET    /api/admin/users                     # List users
GET    /api/admin/users/:id                 # User details
PATCH  /api/admin/users/:id                 # Update user
DELETE /api/admin/users/:id                 # Delete user
GET    /api/admin/plans                     # List plans
GET    /api/admin/plans/:id                 # Plan details
DELETE /api/admin/plans/:id                 # Delete plan
POST   /api/admin/plans/:id/regenerate      # Reset plan
GET    /api/admin/notes                     # List notes
DELETE /api/admin/notes/:id                 # Delete note
GET    /api/admin/quiz-analytics            # Quiz data
GET    /api/admin/reports                   # Reports
GET    /api/admin/logs                      # System logs
DELETE /api/admin/logs                      # Clear logs
```

## 🚨 Security

- Password hashing (bcrypt)
- JWT authentication
- Role-based access control
- Rate limiting
- Input validation
- SQL injection protection
- CORS configuration
- Security headers (Helmet.js)

## 📱 Responsive Design

Fully responsive admin panel:
- Desktop: Full layout
- Tablet: Adaptive
- Mobile: Optimized

## 🛠️ Development

```bash
# Backend dev mode
cd backend && npm run dev

# Frontend dev mode
cd frontend && npm run dev

# Production build
cd frontend && npm run build
```

## 🐛 Troubleshooting

**Admin page not loading?**
- Check user role in database
- Verify backend routes running
- Check browser console

**Database errors?**
- Verify PostgreSQL running
- Check .env credentials
- Ensure database exists

**AI not working?**
- Verify NVIDIA_API_KEY
- Check API quota
- Review backend logs

## 📝 License

MIT License

## 🤝 Contributing

1. Fork repository
2. Create feature branch
3. Commit changes
4. Push to branch
5. Open pull request

---

Built with React, Express, PostgreSQL, and NVIDIA NIM AI
