import { jwtDecode } from 'jwt-decode'
import { Navigate, Outlet } from 'react-router-dom'
import LogoutButton from '../users/LogoutButton'
import HomeButton from '../navigation/HomeButton'

function isTokenValid(token: string | null) {
  if (!token) return false

  try {
    return jwtDecode<{ exp: number }>(token).exp * 1000 > Date.now()
  } catch {
    // unreadable token: treat it as signed out instead of crashing the page
    return false
  }
}

export default function ProtectedRoute( ) {

  const token = localStorage.getItem('token');

  if (!isTokenValid(token)) {
    return <Navigate to="/login" replace />;
  }
  return (
    <>
      <HomeButton />
      <LogoutButton />
      <Outlet />
    </>
  )
}
