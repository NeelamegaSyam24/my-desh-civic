import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import BottomNav from './components/BottomNav';
import Login from './pages/Login';
import NearbyFeed from './pages/NearbyFeed';
import ReportIssue from './pages/ReportIssue';
import MyReports from './pages/MyReports';
import ComplaintDetail from './pages/ComplaintDetail';

function Layout({ children }) {
  const location = useLocation();
  const hideNav = location.pathname === '/login';

  return (
    <>
      <div style={{ paddingBottom: hideNav ? 0 : 64 }}>{children}</div>
      {!hideNav && <BottomNav />}
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={<ProtectedRoute><NearbyFeed /></ProtectedRoute>} />
            <Route path="/report" element={<ProtectedRoute><ReportIssue /></ProtectedRoute>} />
            <Route path="/my-reports" element={<ProtectedRoute><MyReports /></ProtectedRoute>} />
            <Route path="/reports/:id" element={<ProtectedRoute><ComplaintDetail /></ProtectedRoute>} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
