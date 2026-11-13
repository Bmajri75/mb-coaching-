import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { LangProvider }    from './context/LangContext'
import { AuthProvider }    from './context/AuthContext'
import ProtectedRoute      from './components/ProtectedRoute'
import Navbar              from './components/Navbar'
import Footer              from './components/Footer'

// Pages publiques
import Home                from './pages/Home'
import Programmes          from './pages/Programmes'
import ProgrammeDetail     from './pages/ProgrammeDetail'
import Blog                from './pages/Blog'
import BlogPost            from './pages/BlogPost'
import Succes              from './pages/Succes'
import SuccesProgramme     from './pages/SuccesProgramme'
import DemandeCoaching     from './pages/DemandeCoaching'

// Auth
import Login               from './pages/Login'
import ResetPassword       from './pages/ResetPassword'

// Admin
import AdminBlog           from './pages/admin/Blog'
import AdminBlogEditor     from './pages/admin/BlogEditor'

const ROUTES_PRIVEES = ['/login', '/reset-password', '/admin']

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return null
}

function Layout({ children }) {
  const { pathname } = useLocation()
  const estPrive = ROUTES_PRIVEES.some(r => pathname.startsWith(r))
  return (
    <>
      {!estPrive && <Navbar />}
      {children}
      {!estPrive && <Footer />}
    </>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <LangProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Layout>
            <Routes>
              {/* Public */}
              <Route path="/"                   element={<Home />} />
              <Route path="/programmes"         element={<Programmes />} />
              <Route path="/programmes/:id"     element={<ProgrammeDetail />} />
              <Route path="/blog"               element={<Blog />} />
              <Route path="/blog/:slug"         element={<BlogPost />} />
              <Route path="/succes"             element={<Succes />} />
              <Route path="/succes-programme"   element={<SuccesProgramme />} />
              <Route path="/demande-coaching"   element={<DemandeCoaching />} />

              {/* Auth */}
              <Route path="/login"              element={<Login />} />
              <Route path="/reset-password"     element={<ResetPassword />} />

              {/* Admin */}
              <Route path="/admin"              element={<Navigate to="/admin/blog" replace />} />
              <Route path="/admin/blog"         element={<ProtectedRoute requiredRole="admin"><AdminBlog /></ProtectedRoute>} />
              <Route path="/admin/blog/nouveau" element={<ProtectedRoute requiredRole="admin"><AdminBlogEditor /></ProtectedRoute>} />
              <Route path="/admin/blog/:id"     element={<ProtectedRoute requiredRole="admin"><AdminBlogEditor /></ProtectedRoute>} />
              <Route path="/admin/*"            element={<Navigate to="/admin/blog" replace />} />
            </Routes>
          </Layout>
        </BrowserRouter>
      </LangProvider>
    </AuthProvider>
  )
}
