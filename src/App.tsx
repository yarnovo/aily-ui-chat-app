/**
 * App · react-router 真路由 + AuthGate 真守.
 *
 * GH Pages basename = /aily-ui-chat-app · vite base 一致 · BrowserRouter basename 必须设.
 */
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { LoginPage } from './pages/login/LoginPage'
import { HomePage } from './pages/home/HomePage'
import { ChatPage } from './pages/chat/ChatPage'
import { AuthGate } from './auth/AuthGate'
import { AuthProvider } from './auth/AuthContext'

// vite 真注入 BASE_URL · build 时是 /aily-ui-chat-app/ · dev 时是 /
const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

export function App() {
  return (
    <BrowserRouter basename={basename}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/home"
            element={
              <AuthGate>
                <HomePage />
              </AuthGate>
            }
          />
          <Route
            path="/chat/:slug"
            element={
              <AuthGate>
                <ChatPage />
              </AuthGate>
            }
          />
          <Route path="*" element={<Navigate to="/home" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
