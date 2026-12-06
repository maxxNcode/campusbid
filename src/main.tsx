import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import 'bootstrap/dist/css/bootstrap.min.css'
import './legacy.css' // Bootstrap-era styles, removed once every page is moved over
import '@fontsource-variable/geist'
import './index.css'
import { Toaster } from './components/ui/sonner'
import AuthProvider from './components/AuthProvider'
import App from './App'
import SetupNotice from './components/SetupNotice'
import DemoBanner from './components/DemoBanner'
import { supabaseConfigured } from './lib/supabase'
import { demoMode } from './lib/demo'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {supabaseConfigured || demoMode ? (
      <BrowserRouter>
        <AuthProvider>
          {demoMode && <DemoBanner />}
          <App />
          <Toaster position="top-center" />
        </AuthProvider>
      </BrowserRouter>
    ) : (
      <SetupNotice />
    )}
  </StrictMode>,
)
