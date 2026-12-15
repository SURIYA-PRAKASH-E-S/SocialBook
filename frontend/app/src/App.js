import React from 'react'
import {BrowserRouter as Router, Routes, Route, Navigate} from 'react-router-dom'
import MainLayout from './components/Layout/MainLayout'
import Login from './components/Auth/Login'
import Profile from './components/Pages/Profile'
import Register from './components/Auth/Register'
import Home from './components/Pages/Home'
import About from './components/Pages/About'
import Messages from './components/Pages/Messages'
import Explore from './components/Pages/Explore'
import Settings from './components/Pages/Settings'
import Notifications from './components/Pages/Notifications'

function PrivateRoute({ children }) {
  const userInfo = localStorage.getItem("userInfo");
  return userInfo ? children : <Navigate to="/login" replace />;
}

function App() {
  return (
    <Router>
      <MainLayout>
        <Routes>
          <Route path="/" element={<PrivateRoute><Home /></PrivateRoute>} />
          <Route path="/about" element={<About/>} />
          <Route path="/signup" element={<Register/>} />
          <Route path="/login" element={<Login />} />
          <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />
          <Route path="/profile/:id" element={<PrivateRoute><Profile /></PrivateRoute>} />
          <Route path="/explore" element={<PrivateRoute><Explore /></PrivateRoute>} />
          <Route path="/messages" element={<PrivateRoute><Messages /></PrivateRoute>} />
          <Route path="/settings" element={<PrivateRoute><Settings /></PrivateRoute>} />
          <Route path="/notifications" element={<PrivateRoute><Notifications /></PrivateRoute>} />
        </Routes>
      </MainLayout>
    </Router>
  )
}

export default App
