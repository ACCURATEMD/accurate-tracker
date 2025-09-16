#!/bin/bash

# Production Build Script for Staffing Agency ATS

echo "🚀 Building Staffing Agency ATS for Production..."

# Clean previous builds
echo "🧹 Cleaning previous builds..."
rm -rf dist/

# Install dependencies
echo "📦 Installing dependencies..."
npm ci

# Run production build
echo "⚡ Building production bundle..."
npm run build

# Check if build was successful
if [ -d "dist" ]; then
    echo "✅ Build successful! Files are ready in the 'dist' folder."
    echo ""
    echo "📁 Build Contents:"
    ls -la dist/
    echo ""
    echo "🌐 Ready for deployment to:"
    echo "  • Netlify: Drag and drop the 'dist' folder"
    echo "  • Vercel: Connect your repository"
    echo "  • Traditional hosting: Upload 'dist' folder"
    echo "  • Firebase: Run 'firebase deploy'"
    echo ""
    echo "🎯 Your Staffing Agency ATS is ready for production!"
else
    echo "❌ Build failed. Please check the errors above."
    exit 1
fi
