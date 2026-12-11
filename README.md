# 🌐 ConnectHub – Full Stack Social Media Application

ConnectHub is a full-stack social media application developed using **Angular** and **ASP.NET Core Web API**. It provides users with a platform to connect, communicate, share media, and interact with other users.

Users can create their own accounts, manage profiles, upload photos and videos, share 24-hour stories, follow other users, and communicate through an integrated messaging system.

## 🚀 Features

### 👤 User Authentication & Profiles
- User Registration and Login
- Secure JWT Authentication
- Create and Manage User Profiles
- Upload and Update Profile Pictures
- View Other Users' Profiles
- Search for Users

### 📰 Posts & Social Interaction
- Create and Upload Photo Posts
- Upload and Share Videos
- Like and Comment on Posts
- View Posts from Other Users
- Explore Other Users' Content

### 📸 Stories
- Upload Photo and Video Stories
- 24-Hour Story Visibility
- View Stories from Other Users

### 🤝 Follow System
- Follow Other Users
- Follow Back Functionality
- View Followers and Following Lists
- Connect with Other Users

### 💬 Messaging & Chat System
- Send and Receive Text Messages
- Voice Message Sharing
- Send Photos and Videos
- Share Images from Camera and Gallery
- View Conversations with Other Users

### 🔍 Search & Integration
- Search for Users and Content
- YouTube Integration for Video Content

## 🛠️ Technologies Used

### Frontend
- Angular
- TypeScript
- HTML5
- CSS3
- Bootstrap (if used)

### Backend
- ASP.NET Core Web API
- C#
- Entity Framework Core
- RESTful APIs
- JWT Authentication

### Database
- Microsoft SQL Server

### Development Tools
- Visual Studio
- Visual Studio Code
- Swagger / OpenAPI
- Git & GitHub

## 📂 Project Structure

```text
ConnectHub/
│
├── ConnectHubAPI/
│   ├── Controllers/
│   ├── Models/
│   ├── Data/
│   ├── Services/
│   ├── appsettings.json
│   └── Program.cs
│
├── connecthub-ui/
│   ├── src/
│   │   └── app/
│   ├── angular.json
│   ├── package.json
│   └── tsconfig.json
│
├── Screenshots/
│
└── README.md
```

## ⚙️ Installation & Setup

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR-USERNAME/ConnectHub.git
```

### 2. Backend Setup

Open the backend project and run:

```bash
dotnet restore
```

Configure your SQL Server connection string and JWT settings locally.

Apply database migrations if required:

```bash
dotnet ef database update
```

Run the API:

```bash
dotnet run
```

### 3. Frontend Setup

Navigate to the Angular project:

```bash
cd connecthub-ui
```

Install dependencies:

```bash
npm install
```

Start the Angular application:

```bash
ng serve
```

Open the application:

```text
http://localhost:4200
```

## 🔗 Project Technologies

**Frontend:** Angular

**Backend:** ASP.NET Core Web API

**Database:** Microsoft SQL Server

**Authentication:** JWT

## 🎯 Project Goal

The goal of ConnectHub is to develop a modern social networking platform where users can share their daily moments, connect with people, interact with posts, and communicate through a single application.

## 👨‍💻 Developer

**Ali Shah**

Full Stack Developer | Angular | ASP.NET Core Web API

GitHub: https://github.com/MrAliCodes

---

⭐ If you find this project interesting, feel free to explore the repository!

