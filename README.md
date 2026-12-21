# MentorConnect – 1-on-1 Mentor–Student Platform

MentorConnect is a full-stack mentoring platform that connects mentors and students through personalized learning sessions, real-time communication, video calling and collaborative coding.

## Features

### Authentication and Security
- User registration and login
- JWT-based authentication
- BCrypt password hashing
- Role-based access control
- Protected REST APIs
- Authenticated WebSocket communication

### Mentor Module
- Create and manage mentor profiles
- Manage technical skills and availability
- Accept or reject student connection requests
- Approve and manage mentoring sessions
- View dashboard statistics

### Student Module
- Create and manage student profiles
- Discover mentors based on technical skills
- Send connection requests
- Book mentoring sessions
- View upcoming and completed sessions

### Interactive Mentoring Sessions
- Private session rooms
- Real-time video and audio communication
- Camera and microphone controls
- Media device selection
- Real-time text messaging
- Persistent chat history
- Collaborative code editor
- Session countdown timer
- Automatic session lifecycle management

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js, React, TypeScript, Tailwind CSS |
| Backend | Java, Spring Boot |
| Database | PostgreSQL |
| ORM | Spring Data JPA, Hibernate |
| Security | Spring Security, JWT, BCrypt |
| Real-time Communication | WebSocket, STOMP, SockJS |
| Video Calling | WebRTC |
| Code Editor | Monaco Editor |
| Collaboration | Yjs |
| Build Tools | Maven, npm |
| Version Control | Git, GitHub |

## System Architecture

```text
Mentor / Student
       |
       v
Next.js Frontend
       |
       | REST APIs / WebSocket
       v
Spring Boot Backend
       |
       | Spring Data JPA
       v
PostgreSQL Database

Mentor <---- WebRTC ----> Student
```

## Project Structure

```text
MentorStudentPlatform/
├── backend/
│   ├── src/main/java/
│   │   └── com/mentorplatform/backend/
│   │       ├── config/
│   │       ├── controller/
│   │       ├── dto/
│   │       ├── model/
│   │       ├── repository/
│   │       ├── security/
│   │       └── service/
│   ├── src/main/resources/
│   └── pom.xml
├── frontend/
│   ├── app/
│   ├── components/
│   ├── hooks/
│   ├── lib/
│   └── package.json
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Java 26
- Maven
- Node.js
- PostgreSQL
- Git

### Database Setup

Create a PostgreSQL database:

```sql
CREATE DATABASE mentor_platform;
```

### Backend Setup

Navigate to the backend directory:

```powershell
cd backend
```

Configure environment variables:

```powershell
$env:DB_URL="jdbc:postgresql://localhost:5432/mentor_platform"
$env:DB_USERNAME="postgres"
$env:DB_PASSWORD=Read-Host "Enter PostgreSQL password"
```

Generate a JWT secret:

```powershell
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$env:JWT_SECRET = [Convert]::ToBase64String($bytes)
$rng.Dispose()
```

Start the backend:

```powershell
mvn spring-boot:run
```

Backend URL: http://localhost:8080

### Frontend Setup

Open a separate terminal:

```powershell
cd frontend
npm install
```

Create a `.env.local` file:

```env
NEXT_PUBLIC_API_URL=http://localhost:8080
```

Start the frontend:

```powershell
npm run dev
```

Frontend URL: http://localhost:3000

## Environment Variables

| Variable | Description |
|---|---|
| DB_URL | PostgreSQL JDBC connection URL |
| DB_USERNAME | Database username |
| DB_PASSWORD | Database password |
| JWT_SECRET | Base64-encoded JWT signing secret |
| JWT_EXPIRATION | JWT expiration in milliseconds |
| FRONTEND_URL | Allowed frontend origin |
| PORT | Backend server port |
| NEXT_PUBLIC_API_URL | Frontend API base URL |

## Database Entities

- Users
- Mentor Profiles
- Student Profiles
- Connection Requests
- Mentoring Sessions
- Session Messages

## Key Technical Implementations

- RESTful API architecture
- Layered backend architecture
- Dependency injection
- JWT authentication and authorization
- Role-based endpoint protection
- JPA entity relationships
- Transaction management
- Session ownership validation
- WebSocket-based messaging and signaling
- WebRTC peer-to-peer communication
- CRDT-based collaborative editing using Yjs
- Scheduled session lifecycle management
- Environment-based configuration

## Current Status

Core application features are implemented. Production deployment and final cross-device verification are in progress.

## Future Enhancements

- Screen sharing
- Session recording
- Email notifications
- Mentor ratings and reviews
- Online code execution
- Persistent collaborative code documents
- TURN server integration for reliable cross-network video calling

## Developer

**Prathamesh Surve**

B.E. Computer Engineering | Java and Spring Boot Developer

- [GitHub](https://github.com/PrathameshSurve1509)
- [LinkedIn](https://www.linkedin.com/in/prathamesh-surve-725b892a4/)

Developed as a personal full-stack project to demonstrate backend development, secure authentication, real-time communication and collaborative learning technologies.