import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'

import HomePage from './pages/HomePage.tsx'
import LoginPage from './pages/LoginPage.tsx'
import ProjectsPage from './pages/ProjectsPage.tsx'
import ItemTypesPage from './pages/ItemTypesPage.tsx'
import UsersPage from './pages/UsersPage.tsx'
import ItemsPage from './pages/ItemsPage.tsx'
import ItemListPage from './pages/ItemListPage.tsx'
import ItemDetailPage from './pages/ItemDetailPage.tsx'
import PermissionDeniedPage from './pages/PermissionDeniedPage.tsx'
import StatusesPage from './pages/StatusesPage.tsx'
import ItemEditPage from './pages/ItemEditPage.tsx'
import ProjectMembersPage from './pages/ProjectMembersPage.tsx'
import NotFoundPage from './pages/NotFoundPage.tsx'

import './index.css'
import './features/items/items.css'
import ProtectedRoute from './features/protectedRoutes/ProtectedRoute.tsx'
import RequireRole from './features/protectedRoutes/RequireRole.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<HomePage />} />

          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/items" element={<ItemListPage />} />
          <Route path="/items/new" element={<ItemsPage />} />
		  <Route path="/items/:id/edit" element={<ItemEditPage />} />
          <Route path="/items/:id" element={<ItemDetailPage />} />

          <Route path="/admin" element={<RequireRole roles={['Admin']} />}>
            <Route path="item-types" element={<ItemTypesPage />} />
            <Route path="statuses" element={<StatusesPage />} />
            <Route path="users" element={<UsersPage />} />
            <Route path="projects/:projectId/members" element={<ProjectMembersPage />} />
          </Route>
          <Route path="/forbidden" element={<PermissionDeniedPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>
)