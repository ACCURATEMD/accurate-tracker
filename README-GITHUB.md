# 🔥 Firebase Authentication Tracker

A comprehensive recruitment tracking application built with React, Firebase, and Tailwind CSS featuring dual authentication methods and real-time data management.

## 🌐 Live Demo

**🚀 [View Live Application](https://accurate-tracker-345b6.web.app)**

## ✨ Features

### 🔐 **Dual Authentication System**
- **Firebase Authentication**: Email/password login with secure session management
- **Access Code System**: Quick access with legacy code support
- **Real-time Auth State**: Automatic session persistence and logout handling

### 📊 **Comprehensive Tracking**
- **Candidate Management**: Full applicant tracking and status updates
- **Job Pipeline**: Complete recruitment workflow management  
- **Client Portal**: Business relationship and job posting management
- **Document Management**: W4 forms, I-9 processing, and file uploads

### 🎨 **Modern UI/UX**
- **Responsive Design**: Mobile-first approach with Tailwind CSS
- **Dark Mode Support**: Automatic theme switching
- **Toast Notifications**: Real-time user feedback
- **Professional Interface**: Clean, intuitive navigation

## 🛠 Tech Stack

- **Frontend**: React 18 + Vite
- **Styling**: Tailwind CSS
- **Backend**: Firebase Firestore
- **Authentication**: Firebase Auth
- **Hosting**: Firebase Hosting
- **File Storage**: Firebase Storage

## 🚀 Quick Start

### Prerequisites
- Node.js 16+ 
- npm or yarn
- Firebase CLI

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/[your-username]/firebase-auth-tracker.git
   cd firebase-auth-tracker
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure Firebase**
   - Update `firebase-config.js` with your Firebase project credentials
   - Ensure Authentication and Firestore are enabled in Firebase Console

4. **Start development server**
   ```bash
   npm run dev
   ```

5. **Build for production**
   ```bash
   npm run build
   ```

## 🔑 Authentication Setup

### Firebase Auth Users
Create user accounts in [Firebase Console](https://console.firebase.google.com):
- `admin@accuratetracker.com` / `password123`
- `recruiter@accuratetracker.com` / `recruit456`
- `manager@accuratetracker.com` / `manage789`

### Access Code
- **Code**: `accurate2024`
- **Purpose**: Quick access for testing and legacy support

## 📱 Usage

### For Candidates
1. Visit the application
2. Click "🔍 Check Application Status"
3. View application progress and updates

### For Staff
1. Choose authentication method:
   - **🔐 Staff Login**: Use email/password
   - **🔑 Access Code**: Enter access code
2. Access full recruiter dashboard
3. Manage candidates, jobs, and clients

## 🏗 Project Structure

```
├── src/
│   ├── App.jsx              # Main application component
│   ├── ATSForms.jsx         # Form components
│   ├── W4Form.jsx           # W4 tax form component
│   ├── ButtonUtils.jsx      # Reusable button components
│   ├── index.css            # Global styles and utilities
│   └── main.jsx             # Application entry point
├── public/
│   ├── forms/               # PDF form templates
│   └── index.html           # HTML template
├── firebase-config.js       # Firebase configuration
├── package.json             # Dependencies and scripts
└── vite.config.js          # Vite configuration
```

## 🔧 Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `firebase deploy` - Deploy to Firebase Hosting

## 🚀 Deployment

The application is configured for automatic deployment to Firebase Hosting:

1. **Build the application**
   ```bash
   npm run build
   ```

2. **Deploy to Firebase**
   ```bash
   firebase deploy
   ```

3. **Access your live application**
   ```bash
   Your app will be available at: https://[your-project-id].web.app
   ```

## 🔒 Security Features

- **Firebase Rules**: Secure Firestore database access
- **Authentication Required**: Protected admin routes
- **Session Management**: Automatic logout and persistence
- **Input Validation**: Form validation and sanitization

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🐛 Issues & Support

If you encounter any issues or need support:

1. Check the [Issues](https://github.com/[your-username]/firebase-auth-tracker/issues) page
2. Create a new issue with detailed description
3. Include steps to reproduce and expected behavior

## 🙏 Acknowledgments

- Firebase for comprehensive backend services
- React team for the amazing framework
- Tailwind CSS for utility-first styling
- Vite for lightning-fast development experience

---

**⭐ Star this repository if you found it helpful!**