
import { Component, inject, OnDestroy, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import {
  DomSanitizer,
  SafeResourceUrl
} from '@angular/platform-browser';

import {
  Subject,
  Subscription,
  of
} from 'rxjs';

import {
  debounceTime,
  distinctUntilChanged,
  switchMap,
  catchError,
  finalize
} from 'rxjs/operators';

import {
  YoutubeService,
  YouTubeVideo,
  YouTubeResponse
} from '../../services/youtube';

@Component({
  selector: 'app-youtube',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './youtube.html',
  styleUrl: './youtube.css'
})
export class Youtube implements OnDestroy {

  private youtubeService = inject(YoutubeService);
  private sanitizer = inject(DomSanitizer);

  private searchSubject = new Subject<string>();
  private searchSubscription: Subscription;

  searchText = '';

  videos: YouTubeVideo[] = [];
  selectedVideo: YouTubeVideo | null = null;
  nextPageToken: string | null = null;

  loading = false;
  errorMessage = '';

  categories = [
    'All', 'Music', 'Gaming', 'News',
    'Movies', 'Education', 'Technology', 'Sports'
  ];

  constructor() {

    this.searchSubscription = this.searchSubject.pipe(

      debounceTime(400),
      distinctUntilChanged(),

      switchMap((query: string) => {

        this.errorMessage = '';
        this.selectedVideo = null;
        this.nextPageToken = null;

        if (!query) {
          this.videos = [];
          this.loading = false;
          return of(null);
        }

        this.loading = true;
        this.videos = [];

        return this.youtubeService.searchVideos(query).pipe(

          catchError((error: unknown) => {

            console.error('ConnectHub Search Error:', error);

            this.errorMessage =
              'Unable to load videos. Please try again.';

            return of(null);

          }),

          finalize(() => {
            this.loading = false;
          })

        );

      })

    ).subscribe((response: YouTubeResponse | null) => {

      if (response) {
        this.videos = response.videos;
        this.nextPageToken = response.nextPageToken;
      }

    });

  }

  onSearchChange(value: string): void {

    this.searchText = value;
    this.searchSubject.next(value.trim());

  }

  searchVideos(): void {

    this.searchSubject.next(this.searchText.trim());

  }

  searchCategory(category: string): void {

    if (category === 'All') {

      this.searchText = '';
      this.searchSubject.next('');

      return;
    }

    this.searchText = category;
    this.searchVideos();

  }

  playVideo(video: YouTubeVideo): void {

    this.selectedVideo = video;

  }

  getEmbedUrl(videoId: string): SafeResourceUrl {

    if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      throw new Error('Invalid Video ID');
    }

    return this.sanitizer.bypassSecurityTrustResourceUrl(
      `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`
    );

  }

  loadMore(): void {

    if (!this.nextPageToken || this.loading) return;

    this.loading = true;
    this.errorMessage = '';

    this.youtubeService.searchVideos(
      this.searchText.trim(),
      this.nextPageToken
    ).pipe(

      catchError((error: unknown) => {

        console.error('Load More Error:', error);

        this.errorMessage = 'Unable to load more videos.';

        return of(null);

      }),

      finalize(() => {
        this.loading = false;
      })

    ).subscribe((response) => {

      if (response) {

        this.videos = [
          ...this.videos,
          ...response.videos
        ];

        this.nextPageToken = response.nextPageToken;

      }

    });

  }

  closePlayer(): void {

    this.selectedVideo = null;

  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {

    this.closePlayer();

  }

  ngOnDestroy(): void {

    this.searchSubscription.unsubscribe();
    this.searchSubject.complete();

  }

}
