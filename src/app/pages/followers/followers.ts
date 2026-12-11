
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
  selector: 'app-followers',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './followers.html',
  styleUrl: './followers.css'
})
export class Followers implements OnInit {

  private followService = inject(FollowService);
  private authService = inject(AuthService);
  private cdr = inject(ChangeDetectorRef);

  users: any[] = [];

  currentUserId = 0;

  error = '';
  message = '';

  ngOnInit(): void {

    const user = this.authService.getUser();

    if (user) {

      this.currentUserId = Number(user.id ?? user.Id);

      this.loadFollowers();

    } else {

      this.error = 'Please login first';
      this.cdr.detectChanges();
    }
  }

  // LOAD FOLLOWERS
  loadFollowers(): void {

    this.followService
      .getFollowers(this.currentUserId)
      .subscribe({

        next: (res: any) => {

          console.log('FOLLOWERS DATA:', res);

          this.users = (res.followers ?? res.Followers ?? [])
            .map((user: any) => {

              const isFollowing =
                user.isFollowing ?? user.IsFollowing ?? false;

              return {
                ...user,
                isFollowing,
                isFriend: user.isFriend ?? user.IsFriend ?? isFollowing
              };
            });

          this.error = '';

          this.cdr.detectChanges();
        },

        error: (err) => {

          console.log('FOLLOWERS ERROR:', err);

          this.error = 'Unable to load followers';

          this.cdr.detectChanges();
        }
      });
  }

  // FOLLOW BACK
  followBack(user: any): void {

    const id = Number(user.id ?? user.Id);

    if (!id || id === this.currentUserId) {

      this.error = 'Invalid user or cannot follow yourself';
      return;
    }

    this.message = '';
    this.error = '';

    this.followService.followUser(id).subscribe({

      next: (res: any) => {

        user.isFollowing = true;

        user.isFriend =
          res.isFriend ?? res.IsFriend ?? true;

        this.message = 'Followed back successfully!';

        this.error = '';

        this.cdr.detectChanges();
      },

      error: (err) => {

        console.log('FOLLOW BACK ERROR:', err);

        this.error =
          typeof err.error === 'string'
            ? err.error
            : 'Unable to follow user. Please check API response.';

        this.cdr.detectChanges();
      }
    });
  }
}
