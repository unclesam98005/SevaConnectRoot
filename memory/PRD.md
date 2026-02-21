# SevaConnect CRM - Product Requirements Document

## Original Problem Statement
Create a web app based on Indian Outreach CRM Excel file with multiple tabs (Dashboard, Contacts, Visits, Volunteer Guide). The app should allow multiple online users to search and input records. Each tab should be a separate navigation menu item with user access management (Admin/Standard roles).

## User Choices
- **Database**: MongoDB (changed from OneDrive Excel)
- **Authentication**: JWT with phone/password
- **Roles**: Admin + Standard User
- **Theme**: Light theme with Orange (#FF9933), Blue (#0066CC), White

## Architecture

### Backend (FastAPI)
- **Framework**: FastAPI with Motor (async MongoDB driver)
- **Auth**: JWT-based authentication (PyJWT + bcrypt)
- **Database**: MongoDB with collections:
  - `users` - User accounts with roles
  - `contacts` - Household contact records
  - `visits` - Visit tracking records
  - `volunteer_guide` - Dropdown options/lookup values

### Frontend (React)
- **Framework**: React 19 with React Router
- **UI Library**: Shadcn/UI components
- **Styling**: Tailwind CSS with custom theme
- **State**: Context API for auth
- **HTTP Client**: Axios

## User Personas

### Admin User
- Full CRUD access to all data
- User management (create, delete, modify roles)
- Manage volunteer guide options

### Standard User
- View, create, edit, delete contacts and visits
- View volunteer guide options
- Cannot manage users or modify guide options

## Core Requirements (Static)

### Authentication
- [x] Phone/password login
- [x] User registration
- [x] JWT token management
- [x] Role-based access control

### Dashboard
- [x] Total Contacts metric
- [x] Total Visits metric
- [x] Follow-ups Pending metric
- [x] DNC Households metric
- [x] Consent Given metric
- [x] With Kids metric
- [x] Recent visits list
- [x] Quick action cards

### Contacts Management
- [x] Contact listing with table view
- [x] Search by name, phone, email, ID
- [x] Filter by city, cultural background, consent
- [x] Create new contact form (all Excel fields)
- [x] Edit existing contact
- [x] Delete contact

### Visits Tracking
- [x] Visit listing with table view
- [x] Search by visit ID, contact, notes
- [x] Filter by type, outcome, city
- [x] Create visit linked to contact
- [x] Edit/delete visits
- [x] Auto-update contact visit count

### Volunteer Guide
- [x] Category-based option display
- [x] Admin can add/delete options
- [x] Categories: Cultural Background, Language, City, Phone Type, Contact Channel, Visit Type, Outcome Status

### User Management (Admin)
- [x] View all users
- [x] Create new user
- [x] Change user role
- [x] Delete user

## What's Been Implemented
**Date: Feb 21, 2026**

### Backend
- Complete REST API with 24+ endpoints
- JWT authentication with phone/password
- MongoDB integration with proper async operations
- Role-based authorization middleware
- Auto-seeding of demo data

### Frontend
- Responsive dashboard layout with sidebar
- Mobile-friendly navigation with drawer
- All CRUD forms with validation
- Search and filter functionality
- Orange/Blue/White theme implementation
- Shadcn UI components integration

## Prioritized Backlog

### P0 (Completed)
- [x] Core CRUD operations
- [x] Authentication system
- [x] Dashboard metrics
- [x] Search and filtering

### P1 (Future Enhancements)
- [ ] Excel import/export functionality
- [ ] Bulk contact operations
- [ ] Visit calendar view
- [ ] Email/SMS notifications
- [ ] Data backup/restore

### P2 (Nice to Have)
- [ ] Advanced analytics/charts
- [ ] Multi-language support
- [ ] Dark mode toggle
- [ ] Audit logging
- [ ] Custom report generation

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register new user |
| POST | /api/auth/login | User login |
| GET | /api/auth/me | Get current user |
| GET | /api/users | List all users (Admin) |
| DELETE | /api/users/{id} | Delete user (Admin) |
| PUT | /api/users/{id}/role | Update role (Admin) |
| GET/POST | /api/contacts | List/Create contacts |
| GET/PUT/DELETE | /api/contacts/{id} | Contact operations |
| GET/POST | /api/visits | List/Create visits |
| GET/PUT/DELETE | /api/visits/{id} | Visit operations |
| GET/POST | /api/volunteer-guide | Guide options |
| GET | /api/dashboard/metrics | Dashboard stats |
| GET | /api/dashboard/recent-visits | Recent visits |
| POST | /api/seed | Seed demo data |

## Demo Credentials
- **Phone**: 1234567890
- **Password**: admin123
- **Role**: Admin
