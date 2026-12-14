import type { Route, Routes } from '@angular/router';
import { authGuard, guestOnlyGuard, rolesGuard } from './core/guards/auth.guard';

/** Lazy-loaded standalone routes. The shell wraps the authenticated area. */
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard/home' },

  { path: 'login', canActivate: [guestOnlyGuard], loadComponent: () => import('./features/auth/login.component').then((m) => m.LoginComponent) },
  { path: 'register', canActivate: [guestOnlyGuard], loadComponent: () => import('./features/auth/register.component').then((m) => m.RegisterComponent) },
  { path: 'maintenance', loadComponent: () => import('./features/system/maintenance.component').then((m) => m.MaintenanceComponent) },
  { path: 'contact', loadComponent: () => import('./features/contacts/contact-public.component').then((m) => m.ContactPublicComponent) },

  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/layout.component').then((m) => m.LayoutComponent),
    children: [
      { path: 'logout', loadComponent: () => import('./features/auth/logout.component').then((m) => m.LogoutComponent) },
      { path: 'about', loadComponent: () => import('./features/pages/about.component').then((m) => m.AboutComponent) },

      { path: 'dashboard/home', loadComponent: () => import('./features/dashboard/home.component').then((m) => m.HomeComponent) },
      { path: 'dashboard/me', loadComponent: () => import('./features/dashboard/profile.component').then((m) => m.ProfileComponent) },

      { path: 'evaluations/new', loadComponent: () => import('./features/evaluations/evaluation-form.component').then((m) => m.EvaluationFormComponent) },
      {
        path: 'evaluations/:id/edit',
        canActivate: [rolesGuard(['admin', 'user'])],
        loadComponent: () => import('./features/evaluations/evaluation-form.component').then((m) => m.EvaluationFormComponent),
      },
      {
        path: 'evaluations',
        canActivate: [rolesGuard(['admin', 'user'])],
        loadComponent: () => import('./features/evaluations/evaluation-list.component').then((m) => m.EvaluationListComponent),
      },

      ...crudRoutes('professors', () => import('./features/professors/professor-list.component').then((m) => m.ProfessorListComponent), () =>
        import('./features/professors/professor-form.component').then((m) => m.ProfessorFormComponent),
      ),
      ...crudRoutes('courses', () => import('./features/courses/course-list.component').then((m) => m.CourseListComponent), () =>
        import('./features/courses/course-form.component').then((m) => m.CourseFormComponent),
      ),
      ...crudRoutes('locations', () => import('./features/locations/location-list.component').then((m) => m.LocationListComponent), () =>
        import('./features/locations/location-form.component').then((m) => m.LocationFormComponent),
      ),
      ...crudRoutes('participants', () => import('./features/participants/participant-list.component').then((m) => m.ParticipantListComponent), () =>
        import('./features/participants/participant-form.component').then((m) => m.ParticipantFormComponent),
      ),
      ...crudRoutes(
        'training-sessions',
        () => import('./features/training/training-session-list.component').then((m) => m.TrainingSessionListComponent),
        () => import('./features/training/training-session-form.component').then((m) => m.TrainingSessionFormComponent),
      ),
      ...crudRoutes(
        'training-participants',
        () => import('./features/training/training-participant-list.component').then((m) => m.TrainingParticipantListComponent),
        () => import('./features/training/training-participant-form.component').then((m) => m.TrainingParticipantFormComponent),
      ),

      {
        path: 'contacts',
        canActivate: [rolesGuard(['admin', 'user'])],
        loadComponent: () => import('./features/contacts/contact-list.component').then((m) => m.ContactListComponent),
      },
      {
        path: 'contacts/:id/edit',
        canActivate: [rolesGuard(['admin', 'user'])],
        loadComponent: () => import('./features/contacts/contact-form.component').then((m) => m.ContactFormComponent),
      },

      {
        path: 'users',
        canActivate: [rolesGuard(['admin'])],
        loadComponent: () => import('./features/users/user-list.component').then((m) => m.UserListComponent),
      },
      {
        path: 'users/new',
        canActivate: [rolesGuard(['admin'])],
        loadComponent: () => import('./features/users/user-form.component').then((m) => m.UserFormComponent),
      },
      {
        path: 'users/:id/edit',
        canActivate: [rolesGuard(['admin'])],
        loadComponent: () => import('./features/users/user-form.component').then((m) => m.UserFormComponent),
      },

      {
        path: 'system-settings',
        canActivate: [rolesGuard(['admin'])],
        loadComponent: () => import('./features/system/system-settings.component').then((m) => m.SystemSettingsComponent),
      },
      {
        path: 'backup',
        canActivate: [rolesGuard(['admin'])],
        loadComponent: () => import('./features/backup/backup.component').then((m) => m.BackupComponent),
      },
    ],
  },

  { path: '**', redirectTo: 'dashboard/home' },
];

type LoadComponent = NonNullable<Route['loadComponent']>;

/** list + new + edit routes for a staff-managed resource (create/edit staff-only, delete admin-only in the UI). */
function crudRoutes(path: string, list: LoadComponent, form: LoadComponent): Routes {
  const staff = rolesGuard(['admin', 'user']);
  return [
    { path, canActivate: [staff], loadComponent: list },
    { path: `${path}/new`, canActivate: [staff], loadComponent: form },
    { path: `${path}/:id/edit`, canActivate: [staff], loadComponent: form },
  ];
}
