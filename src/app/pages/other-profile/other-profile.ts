
import {
  Component,
  OnInit,
  OnDestroy,
  HostListener,
  inject,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';

import { UserService } from '../../services/user';

@Component({
  selector: 'app-other-profile',
  standalone: true,
  imports: [CommonModule, RouterLink, DatePipe],
  templateUrl: './other-profile.html',
  styleUrl: './other-profile.css'
})
export class OtherProfile implements OnInit, OnDestroy {

  private route = inject(ActivatedRoute);
  private userService = inject(UserService);
  private cdr = inject(ChangeDetectorRef);

  private apiBase = 'https://localhost:7261';
  private destroy$ = new Subject<void>();

  profile: any = null;
  posts: any[] = [];

  loading = true;
  postsLoading = false;
  error = '';
  postsError = '';

  currentUserId = 0;

  selectedMedia = '';
  selectedMediaIsVideo = false;
  mediaViewerOpen = false;

  ngOnInit(): void {

    this.route.paramMap
      .pipe(takeUntil(this.destroy$))
      .subscribe(params => {

        const id = Number(params.get('id'));

        if (!id || id <= 0) {
          this.profile = null;
          this.posts = [];
          this.error = 'Invalid user ID';
          this.loading = false;
          this.cdr.detectChanges();
          return;
        }

        this.currentUserId = id;
        this.refreshProfile();
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    document.body.style.overflow = '';
  }

  refreshProfile(): void {

    if (!this.currentUserId) return;

    const id = this.currentUserId;

    this.profile = null;
    this.posts = [];

    this.loading = true;
    this.postsLoading = true;

    this.error = '';
    this.postsError = '';

    this.closeMedia();

    this.loadProfile(id);
    this.loadPosts(id);
  }

  loadProfile(id: number): void {

    this.userService.getUser(id).subscribe({

      next: (res: any) => {

        if (id !== this.currentUserId) return;

        this.profile = res;
        this.loading = false;
        this.error = '';

        this.cdr.detectChanges();
      },

      error: (err: any) => {

        if (id !== this.currentUserId) return;

        console.error(err);

        this.profile = null;
        this.loading = false;
        this.error = 'Unable to load user profile';

        this.cdr.detectChanges();
      }
    });
  }

  loadPosts(id: number): void {

    this.postsLoading = true;

    this.userService.getUserPosts(id).subscribe({

      next: (res: any[]) => {

        if (id !== this.currentUserId) return;

        this.posts = res || [];
        this.postsLoading = false;
        this.postsError = '';

        this.cdr.detectChanges();
      },

      error: (err: any) => {

        if (id !== this.currentUserId) return;

        console.error(err);

        this.posts = [];
        this.postsLoading = false;
        this.postsError = 'Unable to load posts';

        this.cdr.detectChanges();
      }
    });
  }

  getMediaUrl(url: string): string {

    if (!url) return '';

    if (url.startsWith('http')) return url;

    return this.apiBase + (
      url.startsWith('/') ? url : '/' + url
    );
  }

  isVideo(post: any): boolean {

    const url = post?.imageUrl || '';

    return post?.mediaType?.toLowerCase() === 'video' ||
      /\.(mp4|webm|ogg)(\?.*)?$/i.test(url);
  }

  getVideoMimeType(post: any): string {

    const url = (post?.imageUrl || '').toLowerCase();

    if (url.includes('.webm')) return 'video/webm';

    if (url.includes('.ogg')) return 'video/ogg';

    return 'video/mp4';
  }

  openMedia(post: any): void {

    if (!post?.imageUrl) return;

    this.selectedMedia = this.getMediaUrl(post.imageUrl);
    this.selectedMediaIsVideo = this.isVideo(post);
    this.mediaViewerOpen = true;

    document.body.style.overflow = 'hidden';

    this.cdr.detectChanges();
  }

  closeMedia(): void {

    this.mediaViewerOpen = false;
    this.selectedMedia = '';
    this.selectedMediaIsVideo = false;

    document.body.style.overflow = '';

    this.cdr.detectChanges();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {

    if (this.mediaViewerOpen) {
      this.closeMedia();
    }
  }

  trackByPostId(index: number, post: any): number {
    return post.id;
  }
}
