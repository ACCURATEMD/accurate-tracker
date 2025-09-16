import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    open: true
  },
  define: {
    // Define Firebase config variables
    __app_id: JSON.stringify('accurate-tracker-345b6'),
    __firebase_config: JSON.stringify(JSON.stringify({
      apiKey: "AIzaSyDpSsH03AHdWV_iA-dmikRYfuZj9b1Bnkc",
      authDomain: "accurate-tracker-345b6.firebaseapp.com",
      projectId: "accurate-tracker-345b6",
      storageBucket: "accurate-tracker-345b6.firebasestorage.app",
      messagingSenderId: "231082860952",
      appId: "1:231082860952:web:f9dd713ea581a3cbb28bed",
      measurementId: "G-VJ0CCKH7R1"
    })),
    __initial_auth_token: JSON.stringify(null)
  }
})
