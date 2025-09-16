@echo off
REM Production Build Script for Staffing Agency ATS (Windows)

echo 🚀 Building Staffing Agency ATS for Production...

REM Clean previous builds
echo 🧹 Cleaning previous builds...
if exist dist rmdir /s /q dist

REM Install dependencies
echo 📦 Installing dependencies...
npm ci

REM Run production build
echo ⚡ Building production bundle...
npm run build

REM Check if build was successful
if exist dist (
    echo ✅ Build successful! Files are ready in the 'dist' folder.
    echo.
    echo 📁 Build Contents:
    dir dist
    echo.
    echo 🌐 Ready for deployment to:
    echo   • Netlify: Drag and drop the 'dist' folder
    echo   • Vercel: Connect your repository
    echo   • Traditional hosting: Upload 'dist' folder
    echo   • Firebase: Run 'firebase deploy'
    echo.
    echo 🎯 Your Staffing Agency ATS is ready for production!
) else (
    echo ❌ Build failed. Please check the errors above.
    exit /b 1
)
