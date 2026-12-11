
import {
  Component,
  OnInit,
  inject,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FollowService } from '../../services/follow';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-following',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './following.html',
  styleUrl: './following.css'
})
export class Following implements OnInit {

  private followService = inject(FollowService);
  private authService = inject(AuthService);
  private cdr = inject(ChangeDetectorRef);

  users: any[] = [];
  currentUserId = 0;
  error = '';

  ngOnInit() {

    const user = this.authService.getUser();

    if (user) {
      this.currentUserId = Number(user.id ?? user.Id);
      this.loadFollowing();
    } else {
      this.error = 'Please login first';
      this.cdr.detectChanges();
    }
  }

  // LOAD FOLLOWING USERS
  loadFollowing() {

    this.followService.getFollowing(this.currentUserId).subscribe({

      next: (res: any) => {

        console.log('FOLLOWING DATA:', res);

        this.users = res.following ?? res.Following ?? [];

        console.log('FOLLOWING USERS:', this.users);

        this.cdr.detectChanges();
      },

      error: (err) => {

        console.log('FOLLOWING ERROR:', err);

        this.error = 'Unable to load following users';

        this.cdr.detectChanges();
      }
    });
  }

  // UNFOLLOW USER
  unfollowUser(id: number) {

    this.followService.unfollowUser(id).subscribe({

      next: () => {

        this.users = this.users.filter(
          user => user.id !== id
        );

        this.loadFollowing();
        this.cdr.detectChanges();
      },

      error: (err) => {

        console.log('UNFOLLOW ERROR:', err);

        this.error = 'Unable to unfollow user';

        this.cdr.detectChanges();
      }
    });
  }
}
