# Firebase Recruitment Tracking Application

A modern React application with Firebase integration for managing recruitment processes with persistent data storage.

## Features

### 🔥 Firebase Integration
- **Firestore Database**: Real-time cloud database
- **Anonymous Authentication**: Secure user sessions  
- **Offline Persistence**: Data survives browser refreshes
- **Real-time Updates**: Live data synchronization

### 👥 Dual Interface System
- **Recruiter Dashboard**: Add and manage candidates
- **Candidate Portal**: Check application status
- **Status Tracking**: Complete hiring pipeline workflow
- **Search & Filter**: Find candidates quickly

### 💻 Technical Stack
- **React 18**: Modern frontend framework
- **Vite**: Fast build tool and dev server
- **Tailwind CSS**: Utility-first styling
- **Firebase v10**: Backend services
- **ES Modules**: Modern JavaScript

## Setup Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Firebase Configuration
Your Firebase project is configured with:
- **Project ID**: accurate-tracker-345b6
- **Database Path**: `artifacts/{app_id}/public/data/candidates`
- **Authentication**: Anonymous sign-in
- **Real-time**: Live updates enabled

### 3. Enable Firestore
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select project: `accurate-tracker-345b6`
3. Navigate to **Firestore Database**
4. Click **Create database** 
5. Choose **Start in test mode**
6. Select your preferred location

### 4. Enable Firebase Storage (Required for Resume Uploads)
1. Go to [Firebase Console](https://console.firebase.google.com/project/accurate-tracker-345b6)
2. Click on **"Storage"** in the left sidebar
3. Click **"Get Started"**
4. Choose **"Start in test mode"** for security rules
5. Select a storage location (choose one close to your users)
6. Click **"Done"**

**IMPORTANT**: Without enabling Storage, resume uploads will fail with CORS errors.

### 5. Run the Application
```bash
npm run dev
```
Application available at: `https://accurate-tracker-345b6.web.app/`

## Application Overview

### Recruiter Dashboard
**Features:**
- Add new candidates with auto-generated Job IDs
- Real-time candidate list with status updates
- Search by name or Job ID
- Status management dropdown
- Live data synchronization

**Workflow Statuses:**
- Application Received
- Resume Review  
- Interview Scheduled
- Technical Assessment
- Offer Extended
- Hired
- Not Selected

### Candidate Portal
**Features:**
- Job ID lookup system
- Status checking with detailed messages
- Application timeline information
- Next steps guidance
- Last updated timestamps

## Testing Data Persistence

### Test 1: Browser Refresh
1. Add candidates in recruiter view
2. Refresh the page (F5/Ctrl+R)
3. ✅ All candidates should remain visible

### Test 2: Real-time Updates  
1. Open app in two browser tabs
2. Add/update candidate in one tab
3. ✅ Changes appear instantly in other tab

### Test 3: View Switching
1. Add candidate in recruiter view
2. Switch to candidate view
3. Search using the generated Job ID
4. ✅ Status should be displayed correctly

---

## Troubleshooting

### CORS Error on Resume Upload

**Problem**: Getting "cross-origin resource sharing (CORS) request was blocked" error when uploading resumes.

**Solution**: This means Firebase Storage hasn't been enabled yet.

**Fix Steps**:
1. Go to [Firebase Console](https://console.firebase.google.com/project/accurate-tracker-345b6)
2. Click **"Storage"** in the left sidebar
3. Click **"Get Started"** 
4. Accept the default security rules (test mode)
5. Choose a storage location near your users
6. Click **"Done"**

**After enabling Storage**: The resume upload feature will work immediately without needing to redeploy.

---

🚀 **Your recruitment data persists across sessions and updates in real-time!** 🔥
