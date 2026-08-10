import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';

// Páginas cargadas bajo demanda.
const Home = lazy(() => import('./pages/Home'));
const CourseDetail = lazy(() => import('./pages/CourseDetail'));
const Classroom = lazy(() => import('./pages/Classroom'));
const Login = lazy(() => import('./pages/Login'));
const MyClasses = lazy(() => import('./pages/MyClasses'));
const TeacherDashboard = lazy(() => import('./pages/TeacherDashboard'));
const PanelAdmin = lazy(() => import('./components/PanelAdmin'));

const PageLoader = () => (
  <div className="flex min-h-[60vh] items-center justify-center">
    <div className="text-center">
      <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />
      <p className="font-medium text-gray-600">
        Cargando...
      </p>
    </div>
  </div>
);

function App() {
  return (
    <BrowserRouter>
      <div className="flex min-h-screen flex-col">
        <Navbar />

        <main className="flex-1">
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<Home />} />

              <Route
                path="/login"
                element={<Login />}
              />

              <Route
                path="/curso/:id"
                element={<CourseDetail />}
              />

              <Route
                path="/mis-clases"
                element={
                  <ProtectedRoute>
                    <MyClasses />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/teacher"
                element={
                  <ProtectedRoute roles={['admin', 'maestro']}>
                    <TeacherDashboard />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/clase/:id"
                element={
                  <ProtectedRoute>
                    <Classroom />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/admin"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <PanelAdmin />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </Suspense>
        </main>

        <Footer />
      </div>
    </BrowserRouter>
  );
}

export default App;