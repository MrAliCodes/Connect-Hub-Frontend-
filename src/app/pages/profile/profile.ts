
import {
  Component,
  OnInit,
  inject,
  ChangeDetectorRef,
  HostListener
} from '@angular/core';

import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { UserService } from '../../services/user';
import { LikeService } from '../../services/like';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, DatePipe],
  templateUrl: './profile.html',
  styleUrl: './profile.css'
})
export class Profile implements OnInit {
private likeService = inject(LikeService);

totalLikes: number = 0;
  private userService = inject(UserService);
  private cdr = inject(ChangeDetectorRef);

  private apiBase = 'https://localhost:7261';

  profile: any = null;
  posts: any[] = [];
storyViewers: any[] = [];
viewersLoading = false;
showStoryViewers = false;
  stories: any[] = [];
  myStories: any[] = [];

  selectedStory: any = null;
  selectedMedia: any = null;

  currentStoryIndex = 0;

  editMode = false;
  loading = false;

  hasActiveStory = false;

  uploadingPicture = false;
  uploadingCover = false;
  storyUploading = false;

  message = '';
  error = '';

  storyReplies: any[] = [];
storyRepliesLoading: boolean = false;
showStoryReplies: boolean = false;

  selectedPicture: File | null = null;
  picturePreview = '';

  storyFile: File | null = null;
  storyPreview: string | null = null;

  form: any = {
    name: '',
    username: '',
    bio: '',
    profilePicture: ''
  };

  ngOnInit(): void {

  this.loadProfile();

  this.loadPosts();

  this.loadTotalLikes();

}

  // --------------------------------
  // MEDIA URL
  // --------------------------------

  getMediaUrl(url: string | null | undefined): string {
    if (!url) return '';

    const cleanUrl = String(url).trim();

    if (!cleanUrl) return '';

    if (
      cleanUrl.startsWith('http://') ||
      cleanUrl.startsWith('https://') ||
      cleanUrl.startsWith('blob:')
    ) {
      return cleanUrl;
    }

    return `${this.apiBase}${cleanUrl.startsWith('/') ? '' : '/'}${cleanUrl}`;
  }

  // --------------------------------
  // PROFILE
  // --------------------------------

  loadProfile(): void {
    this.loading = true;

    this.userService.getMyProfile().subscribe({

      next: (res: any) => {

        this.profile = {
          ...res,

          id: res.id ?? res.Id,
          name: res.name ?? res.Name ?? '',
          username: res.username ?? res.Username ?? '',
          bio: res.bio ?? res.Bio ?? '',
          profilePicture: res.profilePicture ?? res.ProfilePicture ?? '',
          coverPhoto: res.coverPhoto ?? res.CoverPhoto ?? '',
          createdAt: res.createdAt ?? res.CreatedAt,
          postsCount: res.postsCount ?? res.PostsCount ?? 0,
          followersCount: res.followersCount ?? res.FollowersCount ?? 0,
          followingCount: res.followingCount ?? res.FollowingCount ?? 0
        };

        this.form = {
          name: this.profile.name,
          username: this.profile.username,
          bio: this.profile.bio,
          profilePicture: this.profile.profilePicture
        };

        this.loading = false;
        this.error = '';

        this.loadStories();

        this.cdr.detectChanges();
      },

      error: (err: any) => {
        console.error('PROFILE ERROR:', err);

        this.error = 'Unable to load profile';
        this.loading = false;

        this.cdr.detectChanges();
      }
    });
  }

  // --------------------------------
  // LOAD POSTS
  // --------------------------------

  loadPosts(): void {

    this.userService.getMyPosts().subscribe({

      next: (res: any) => {

        this.posts = (Array.isArray(res) ? res : []).map((post: any) => ({
          ...post,

          id: post.id ?? post.Id,
          imageUrl: post.imageUrl ?? post.ImageUrl ?? '',
          content: post.content ?? post.Content ?? '',
          mediaType: post.mediaType ?? post.MediaType ?? '',
          createdAt: post.createdAt ?? post.CreatedAt
        }));

        this.cdr.detectChanges();
      },

      error: (err: any) => {
        console.error('POSTS ERROR:', err);
        this.cdr.detectChanges();
      }
    });
  }

  // --------------------------------
  // LOAD STORIES
  // --------------------------------

  loadStories(): void {

    this.userService.getStories().subscribe({

      next: (res: any) => {

        const allStories = Array.isArray(res) ? res : [];

        const now = Date.now();

        this.stories = allStories.map((story: any) => {

          const mediaUrl =
            story.mediaUrl ??
            story.MediaUrl ??
            story.imageUrl ??
            story.ImageUrl ??
            story.url ??
            story.Url ??
            '';

          const rawType =
            story.mediaType ??
            story.MediaType ??
            '';

          const normalizedType = String(rawType).toLowerCase();

          let mediaType = '';

          if (normalizedType.includes('video')) {
            mediaType = 'video';
          } else if (normalizedType.includes('image')) {
            mediaType = 'image';
          } else if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(mediaUrl)) {
            mediaType = 'video';
          } else if (/\.(jpg|jpeg|png|webp|gif)(\?.*)?$/i.test(mediaUrl)) {
            mediaType = 'image';
          }

          return {
            ...story,

            id: story.id ?? story.Id,
            userId: story.userId ?? story.UserId ?? story.userID ?? story.UserID,

            mediaUrl,
            mediaType,

            name: story.name ?? story.Name ?? '',
            username: story.username ?? story.Username ?? '',
            profilePicture:
              story.profilePicture ??
              story.ProfilePicture ??
              '',

            createdAt: story.createdAt ?? story.CreatedAt,
            expiresAt: story.expiresAt ?? story.ExpiresAt
          };
        });

        const activeStories = this.stories.filter((story: any) => {
          if (!story.expiresAt) return true;

          const expiry = new Date(story.expiresAt).getTime();

          return !Number.isNaN(expiry) && expiry > now;
        });

        this.stories = activeStories;

        const myId = Number(
          this.profile?.id ??
          this.profile?.Id ??
          0
        );

        this.myStories = this.stories
          .filter((story: any) => Number(story.userId) === myId)
          .sort((a: any, b: any) => {
            return new Date(a.createdAt || 0).getTime() -
              new Date(b.createdAt || 0).getTime();
          });

        this.hasActiveStory = this.myStories.length > 0;

        if (!this.hasActiveStory) {
          this.selectedStory = null;
          this.currentStoryIndex = 0;
        }

        this.cdr.detectChanges();

        console.log('PROFILE STORIES:', this.myStories);
      },

      error: (err: any) => {

        console.error('STORY LOAD ERROR:', err);

        this.stories = [];
        this.myStories = [];
        this.hasActiveStory = false;
        this.selectedStory = null;

        this.cdr.detectChanges();
      }
    });
  }

  // --------------------------------
  // STORY URL AND TYPE
  // --------------------------------

  getStoryUrl(story: any): string {

    const url =
      story?.mediaUrl ??
      story?.MediaUrl ??
      story?.imageUrl ??
      story?.ImageUrl ??
      story?.url ??
      story?.Url ??
      '';

    return this.getMediaUrl(url);
  }

  getStoryMediaType(story: any): string {

    const type = String(
      story?.mediaType ??
      story?.MediaType ??
      ''
    ).toLowerCase();

    if (type.includes('video')) return 'video';

    if (type.includes('image')) return 'image';

    const url = this.getStoryUrl(story);

    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(url)) {
      return 'video';
    }

    if (/\.(jpg|jpeg|png|webp|gif)(\?.*)?$/i.test(url)) {
      return 'image';
    }

    return '';
  }

  isStoryVideo(story: any): boolean {
    return this.getStoryMediaType(story) === 'video';
  }

  // --------------------------------
  // OPEN STORY VIEWER
  // --------------------------------

  openMyStory(): void {
    this.openStoryViewer();
  }

  openStoryViewer(): void {

    if (this.myStories.length > 0) {

      this.currentStoryIndex = 0;
      this.selectedStory = this.myStories[0];
      this.loadStoryViewers(this.selectedStory);
      this.loadStoryReplies(this.selectedStory);

      this.cdr.detectChanges();

      return;
    }

    this.loadStories();

    this.userService.getStories().subscribe({

      next: (res: any) => {

        const allStories = Array.isArray(res) ? res : [];

        const myId = Number(
          this.profile?.id ??
          this.profile?.Id ??
          0
        );

        const activeStories = allStories
          .map((story: any) => {

            const mediaUrl =
              story.mediaUrl ??
              story.MediaUrl ??
              story.imageUrl ??
              story.ImageUrl ??
              story.url ??
              story.Url ??
              '';

            const rawType = String(
              story.mediaType ??
              story.MediaType ??
              ''
            ).toLowerCase();

            let mediaType = rawType;

            if (!mediaType) {
              mediaType = /\.(mp4|webm|ogg)(\?.*)?$/i.test(mediaUrl)
                ? 'video'
                : 'image';
            }

            return {
              ...story,
              id: story.id ?? story.Id,
              userId: story.userId ?? story.UserId ?? story.userID ?? story.UserID,
              mediaUrl,
              mediaType,
              name: story.name ?? story.Name ?? '',
              username: story.username ?? story.Username ?? '',
              profilePicture: story.profilePicture ?? story.ProfilePicture ?? '',
              createdAt: story.createdAt ?? story.CreatedAt,
              expiresAt: story.expiresAt ?? story.ExpiresAt
            };
          })
          .filter((story: any) => {

            const ownerId = Number(story.userId);

            const expiry = story.expiresAt
              ? new Date(story.expiresAt).getTime()
              : 0;

            return ownerId === myId && (!expiry || expiry > Date.now());
          })
          .sort((a: any, b: any) => {
            return new Date(a.createdAt || 0).getTime() -
              new Date(b.createdAt || 0).getTime();
          });

        this.myStories = activeStories;
        this.stories = activeStories;
        this.hasActiveStory = activeStories.length > 0;

        if (this.myStories.length > 0) {
          this.currentStoryIndex = 0;
          this.selectedStory = this.myStories[0];
          this.loadStoryViewers(this.selectedStory);
        } else {
          this.selectedStory = null;
          this.error = 'You have no active status.';
        }

        this.cdr.detectChanges();

        console.log('OPENED STORY:', this.selectedStory);
      },

      error: (err: any) => {

        console.error('OPEN STORY ERROR:', err);

        this.error = 'Unable to load your status';

        this.cdr.detectChanges();
      }
    });
  }

  get currentStory(): any {
    return this.myStories[this.currentStoryIndex] || null;
  }

  nextStory(): void {

    if (this.currentStoryIndex < this.myStories.length - 1) {

      this.currentStoryIndex++;

      this.selectedStory = this.currentStory;
      this.loadStoryReplies(this.selectedStory);

    } else {

      this.closeStoryViewer();
    }

    this.cdr.detectChanges();
  }

  previousStory(): void {

    if (this.currentStoryIndex > 0) {

      this.currentStoryIndex--;

      this.selectedStory = this.currentStory;
      this.loadStoryReplies(this.selectedStory);
    }

    this.cdr.detectChanges();
  }

  closeStoryViewer(): void {

    this.selectedStory = null;
    this.currentStoryIndex = 0;

    this.cdr.detectChanges();
  }

  // --------------------------------
  // DELETE STORY
  // --------------------------------

  deleteCurrentStory(): void {

    const story = this.selectedStory || this.currentStory;

    if (!story) return;

    const id = story.id ?? story.Id;

    if (!id) {
      this.error = 'Story ID not found';
      return;
    }

    if (!confirm('Are you sure you want to delete this status?')) {
      return;
    }

    this.userService.deleteStory(id).subscribe({

      next: () => {

        this.message = 'Status deleted successfully!';
        this.error = '';

        this.closeStoryViewer();
        this.loadStories();

        this.cdr.detectChanges();
      },

      error: (err: any) => {

        console.error('DELETE STORY ERROR:', err);

        this.error = 'Unable to delete status';

        this.cdr.detectChanges();
      }
    });
  }

  // --------------------------------
  // POST VIDEO CHECK
  // --------------------------------

  isVideo(post: any): boolean {

    const mediaType = String(
      post?.mediaType ??
      post?.MediaType ??
      ''
    ).toLowerCase();

    const imageUrl =
      post?.imageUrl ??
      post?.ImageUrl ??
      '';

    return mediaType.includes('video') ||
      /\.(mp4|webm|ogg)(\?.*)?$/i.test(imageUrl);
  }

  // --------------------------------
  // COVER PHOTO UPLOAD
  // --------------------------------

  onCoverSelected(event: Event): void {

    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      this.error = 'Please select an image file';
      input.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      this.error = 'Cover photo must be under 5 MB';
      input.value = '';
      return;
    }

    if (this.uploadingCover) return;

    this.uploadingCover = true;
    this.error = '';
    this.message = '';

    this.userService.uploadCoverPhoto(file).subscribe({

      next: (res: any) => {

        if (this.profile) {
          this.profile.coverPhoto =
            res.coverPhoto ??
            res.CoverPhoto ??
            this.profile.coverPhoto;
        }

        this.message = 'Cover photo updated successfully!';

        this.uploadingCover = false;
        input.value = '';

        this.cdr.detectChanges();
      },

      error: (err: any) => {

        console.error('COVER UPLOAD ERROR:', err);

        this.error = 'Cover photo upload failed';

        this.uploadingCover = false;
        input.value = '';

        this.cdr.detectChanges();
      }
    });
  }

  // --------------------------------
  // PROFILE PICTURE
  // --------------------------------

  selectProfilePicture(event: Event): void {

    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp'
    ];

    if (!allowedTypes.includes(file.type)) {
      this.error = 'Only JPG, PNG and WEBP images allowed';
      input.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      this.error = 'Image must be under 5 MB';
      input.value = '';
      return;
    }

    this.clearPicturePreview();

    this.selectedPicture = file;
    this.picturePreview = URL.createObjectURL(file);

    this.error = '';
    this.message = '';

    input.value = '';

    this.cdr.detectChanges();
  }

  clearPicturePreview(): void {

    if (this.picturePreview) {
      URL.revokeObjectURL(this.picturePreview);
    }

    this.picturePreview = '';
    this.selectedPicture = null;

    this.cdr.detectChanges();
  }

  uploadProfilePicture(): void {

    if (!this.selectedPicture || this.uploadingPicture) return;

    this.uploadingPicture = true;
    this.error = '';
    this.message = '';

    this.userService.uploadProfilePicture(this.selectedPicture).subscribe({

      next: () => {

        this.message = 'Profile picture updated successfully!';

        this.uploadingPicture = false;

        this.clearPicturePreview();
        this.loadProfile();

        this.cdr.detectChanges();
      },

      error: (err: any) => {

        console.error('PICTURE UPLOAD ERROR:', err);

        this.error = err.error || 'Unable to upload picture';

        this.uploadingPicture = false;

        this.cdr.detectChanges();
      }
    });
  }

  // --------------------------------
  // EDIT PROFILE
  // --------------------------------

  enableEdit(): void {

    this.editMode = true;
    this.message = '';
    this.error = '';
  }

  cancelEdit(): void {

    this.editMode = false;

    this.form = {
      name: this.profile?.name ?? this.profile?.Name ?? '',
      username: this.profile?.username ?? this.profile?.Username ?? '',
      bio: this.profile?.bio ?? this.profile?.Bio ?? '',
      profilePicture:
        this.profile?.profilePicture ??
        this.profile?.ProfilePicture ??
        ''
    };

    this.clearPicturePreview();
  }

  saveProfile(): void {

    if (!this.form.name.trim() || !this.form.username.trim()) {
      this.error = 'Name and Username are required';
      return;
    }

    this.userService.updateProfile(this.form).subscribe({

      next: () => {

        this.message = 'Profile updated successfully!';

        this.error = '';
        this.editMode = false;

        this.loadProfile();

        this.cdr.detectChanges();
      },

      error: (err: any) => {

        console.error('UPDATE ERROR:', err);

        this.error = err.error || 'Unable to update profile';

        this.cdr.detectChanges();
      }
    });
  }

  // --------------------------------
  // DELETE POST
  // --------------------------------

  deletePost(id: number): void {

    if (!confirm('Are you sure you want to delete this post?')) {
      return;
    }

    this.userService.deleteMyPost(id).subscribe({

      next: () => {

        this.posts = this.posts.filter(
          post => Number(post.id ?? post.Id) !== Number(id)
        );

        this.message = 'Post deleted successfully!';
        this.error = '';

        this.loadProfile();

        this.cdr.detectChanges();
      },

      error: (err: any) => {

        console.error('DELETE POST ERROR:', err);

        this.error = 'Unable to delete post';

        this.cdr.detectChanges();
      }
    });
  }

  // --------------------------------
  // FULL SCREEN POST MEDIA
  // --------------------------------

  openMedia(post: any): void {

    const imageUrl =
      post.imageUrl ??
      post.ImageUrl ??
      '';

    if (!imageUrl) return;

    this.selectedMedia = {
      url: this.getMediaUrl(imageUrl),
      video: this.isVideo(post),
      content: post.content ?? post.Content ?? ''
    };

    this.cdr.detectChanges();
  }

  closeMedia(): void {

    this.selectedMedia = null;

    this.cdr.detectChanges();
  }

  // --------------------------------
  // PROFILE STORY FILE SELECT
  // --------------------------------

  onProfileStorySelected(event: Event): void {

    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');

    if (!isImage && !isVideo) {
      this.error = 'Select an image or video.';
      input.value = '';
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      this.error = 'Maximum status size is 50 MB.';
      input.value = '';
      return;
    }

    const extension = file.name.split('.').pop()?.toLowerCase();

    if (
      isImage &&
      !['jpg', 'jpeg', 'png', 'webp'].includes(extension ?? '')
    ) {
      this.error = 'Unsupported image format.';
      input.value = '';
      return;
    }

    if (
      isVideo &&
      !['mp4', 'webm'].includes(extension ?? '')
    ) {
      this.error = 'Only MP4 and WebM videos are supported.';
      input.value = '';
      return;
    }

    this.clearProfileStory();

    this.storyFile = file;
    this.storyPreview = URL.createObjectURL(file);

    this.error = '';
    this.message = '';

    input.value = '';

    this.cdr.detectChanges();
  }

  // --------------------------------
  // UPLOAD PROFILE STORY
  // --------------------------------

  uploadProfileStory(): void {

    if (!this.storyFile || this.storyUploading) return;

    this.storyUploading = true;
    this.error = '';
    this.message = '';

    this.userService.uploadStory(this.storyFile).subscribe({

      next: () => {

        this.storyUploading = false;

        this.clearProfileStory();

        this.message = 'Your status has been shared!';

        this.loadStories();

        this.cdr.detectChanges();
      },

      error: (err: any) => {

        console.error('STORY UPLOAD ERROR:', err);

        this.storyUploading = false;

        this.error =
          err.error?.message ??
          err.error ??
          'Unable to upload status.';

        this.cdr.detectChanges();
      }
    });
  }

  clearProfileStory(): void {

    if (this.storyPreview) {
      URL.revokeObjectURL(this.storyPreview);
    }

    this.storyFile = null;
    this.storyPreview = null;

    this.cdr.detectChanges();
  }

  // --------------------------------
  // KEYBOARD ESCAPE
  // --------------------------------

  @HostListener('document:keydown.escape')
  onEscape(): void {

    if (this.selectedStory) {
      this.closeStoryViewer();
    }

    if (this.selectedMedia) {
      this.closeMedia();
    }
  }

  loadStoryViewers(story: any): void {
  const storyId = Number(story?.id ?? story?.Id);

  if (!storyId) return;

  this.viewersLoading = true;
  this.showStoryViewers = true;
  this.storyViewers = [];

  this.userService.getStoryViewers(storyId).subscribe({
    next: (res: any[]) => {
      this.storyViewers = res ?? [];
      this.viewersLoading = false;
      this.cdr.detectChanges();
    },
    error: (err: any) => {
      console.error('STORY VIEWERS ERROR:', err);
      this.viewersLoading = false;
      this.cdr.detectChanges();
    }
  });
}
loadTotalLikes(): void {

  this.likeService.getMyTotalLikes().subscribe({

    next: (res: any) => {

      this.totalLikes = Number(res.totalLikes ?? 0);

      this.cdr.detectChanges();

    },

    error: (err: any) => {

      console.error('TOTAL LIKES ERROR:', err);

    }

  });

}
loadStoryReplies(story: any): void {

  const storyId = Number(story?.id ?? story?.Id);

  if (!storyId) return;

  this.storyRepliesLoading = true;
  this.showStoryReplies = true;
  this.storyReplies = [];

  this.userService.getStoryReplies(storyId).subscribe({

    next: (res: any[]) => {
      this.storyReplies = res ?? [];
      this.storyRepliesLoading = false;
      this.cdr.detectChanges();
    },

    error: (err: any) => {
      console.error('STORY REPLIES ERROR:', err);
      this.storyRepliesLoading = false;
      this.cdr.detectChanges();
    }

  });
}
}
