import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import CourseDetail from './pages/CourseDetail';
import Classroom from './pages/Classroom'; 
import Login from './pages/Login';
import ProtectedRoute from './components/ProtectedRoute'; 
import MyClasses from './pages/MyClasses'; 
import TeacherDashboard from './pages/TeacherDashboard';
import PanelAdmin from './components/PanelAdmin'; 

function App() {
  return (
    <BrowserRouter>
      <div className="flex flex-col min-h-screen bg-gray-50 font-sans"> 
        <Navbar />
        <main className="flex-grow">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/curso/:id" element={<CourseDetail />} /> 
            
            <Route path="/mis-clases" element={<ProtectedRoute><MyClasses /></ProtectedRoute>} />
            
            {/* 👇 La ruta oficial para los instructores 👇 */}
            <Route path="/teacher" element={<ProtectedRoute roles={['admin', 'maestro']}><TeacherDashboard /></ProtectedRoute>} />
            
            <Route path="/clase/:id" element={<ProtectedRoute><Classroom /></ProtectedRoute>} />
            <Route path="/admin" element={<ProtectedRoute roles={['admin']}><PanelAdmin /></ProtectedRoute>} />
          </Routes>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  );
}

export default App;