
import { Routes } from '@angular/router';

import { Login } from './pages/login/login';
import { Register } from './pages/register/register';
import { Home } from './pages/home/home';
import { Following } from './pages/following/following';
import { Followers } from './pages/followers/followers';
import { Profile } from './pages/profile/profile';
import { OtherProfile } from './pages/other-profile/other-profile';
import { Chat } from './pages/chat/chat';
import { Notifications } from './pages/notifications/notifications/notifications';

export const routes: Routes = [

  { path: '', redirectTo: 'login', pathMatch: 'full' },

  { path: 'login', component: Login },

  { path: 'register', component: Register },

  { path: 'home', component: Home },

  { path: 'following', component: Following },

  { path: 'followers', component: Followers },

  { path: 'profile/:id', component: OtherProfile },

  { path: 'profile', component: Profile },

  { path: 'chat', component: Chat },

  { path: 'notifications', component: Notifications },

  // YouTube Explore
  {
    path: 'youtube',
    loadComponent: () =>
      import('./pages/youtube/youtube')
        .then(m => m.Youtube)
  },

  // Wildcard must always be last
  { path: '**', redirectTo: 'home' }

];
