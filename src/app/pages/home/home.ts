
import {
  Component,
  OnInit,
  OnDestroy,
  ChangeDetectorRef,
  ElementRef,
  ViewChild,
  inject
} from '@angular/core';

import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { NotificationService } from '../../services/notification';
import { PostService } from '../../services/post';
import { LikeService } from '../../services/like';
import { CommentService } from '../../services/comment';
import { FollowService } from '../../services/follow';
import { UserService } from '../../services/user';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, DatePipe],
  templateUrl: './home.html',
  styleUrl: './home.css'
})
export class Home implements OnInit, OnDestroy {

  private notificationService = inject(NotificationService);
  private postService = inject(PostService);
  private likeService = inject(LikeService);
  private commentService = inject(CommentService);
  private followService = inject(FollowService);
  private userService = inject(UserService);
  private authService = inject(AuthService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  // CAMERA
  @ViewChild('cameraVideo')
  cameraVideo?: ElementRef<HTMLVideoElement>;

  cameraStream: MediaStream | null = null;
  mediaRecorder: MediaRecorder | null = null;
  recordedChunks: Blob[] = [];

  showCamera = false;
  cameraReady = false;
  isRecording = false;

  cameraFacingMode: 'user' | 'environment' = 'environment';

  // BASIC DATA
  content = '';

  posts: any[] = [];
  users: any[] = [];
  stories: any[] = [];

  message = '';
  error = '';

  currentUserId = 0;

  unreadCount = 0;
  followersCount = 0;
  followingCount = 0;

  commentInputs: { [key: number]: string } = {};
  showComments: { [key: number]: boolean } = {};

  selectedFile: File | null = null;
  mediaPreview: string | null = null;
  mediaType = '';

  uploading = false;
  loadingPosts = false;

  // STORIES
  selectedStory: any = null;
  storyUploading = false;
  selectedStoryFile: File | null = null;
  storyPreview: string | null = null;

  replyMessage = '';
  storyReplySending = false;

  // CHECK CURRENT USER
  isCurrentUser(userId: any): boolean {
    return Number(userId) === this.currentUserId;
  }

  // INIT
  ngOnInit(): void {

    const user = this.authService.getUser();

    if (!this.authService.isLoggedIn() || !user) {
      this.router.navigate(['/login']);
      return;
    }

    this.currentUserId = Number(user.id ?? user.Id ?? 0);

    if (!this.currentUserId) {
      console.error('User ID not found:', user);
    }

    this.loadUnreadCount();
    this.loadPosts();
    this.loadUsers();
    this.loadFollowCounts();
    this.loadStories();
  }

  // CLEANUP
  ngOnDestroy(): void {
    this.stopCamera();

    if (this.mediaPreview) {
      URL.revokeObjectURL(this.mediaPreview);
    }

    if (this.storyPreview) {
      URL.revokeObjectURL(this.storyPreview);
    }
  }

  // NOTIFICATIONS
  loadUnreadCount(): void {

    this.notificationService.getUnreadCount().subscribe({

      next: (response: any) => {
        this.unreadCount = response.count ?? 0;
      },

      error: err => {
        console.error('Notification count error:', err);
      }

    });
  }

  // LOAD POSTS
  loadPosts(): void {

    this.loadingPosts = true;
    this.error = '';

    this.postService.getPosts().subscribe({

      next: (response: any[]) => {

        this.posts = (response ?? []).map(post => ({
          ...post,
          likeCount: 0,
          isLiked: false,
          comments: [],
          likeLoading: false
        }));

        this.showComments = {};
        this.loadingPosts = false;

        this.cdr.detectChanges();

        this.posts.forEach(post => {
          this.loadLikes(post);
          this.loadComments(post);
        });
      },

      error: err => {

        console.error('Posts Error:', err);

        this.loadingPosts = false;
        this.error = 'Unable to load posts. Please try again.';

        this.cdr.detectChanges();
      }

    });
  }

  // CREATE POST
  createPost(): void {

    if (this.uploading) return;

    if (!this.content.trim() && !this.selectedFile) {
      this.error = 'Please write something or select media.';
      return;
    }

    this.uploading = true;
    this.error = '';
    this.message = '';

    if (this.selectedFile) {

      this.postService.uploadPostMedia(this.selectedFile).subscribe({

        next: (mediaResponse: any) => {

          const uploadedUrl =
            mediaResponse.mediaUrl ??
            mediaResponse.imageUrl ??
            mediaResponse.url ??
            '';

          if (!uploadedUrl) {

            this.uploading = false;
            this.error = 'Media uploaded but URL was not returned.';

            this.cdr.detectChanges();
            return;
          }

          const formData = new FormData();

          formData.append('content', this.content);
          formData.append('imageUrl', uploadedUrl);

          formData.append(
            'mediaType',
            mediaResponse.mediaType ?? this.mediaType
          );

          this.savePost(formData);
        },

        error: err => {

          console.error('Media Upload Error:', err);

          this.uploading = false;

          this.error = err.error?.message ??
            err.error ??
            'Media upload failed.';

          this.cdr.detectChanges();
        }

      });

    } else {

      const formData = new FormData();

      formData.append('content', this.content);

      this.savePost(formData);
    }
  }

  // SAVE POST
  private savePost(formData: FormData): void {

    this.postService.createPost(formData).subscribe({

      next: () => {

        this.content = '';

        this.clearMedia();

        this.uploading = false;

        this.message = 'Post published successfully!';

        this.loadPosts();

        this.cdr.detectChanges();
      },

      error: err => {

        console.error('Create Post Error:', err);

        this.uploading = false;

        this.error = err.error?.message ??
          err.error ??
          'Unable to publish post.';

        this.cdr.detectChanges();
      }

    });
  }

  // SELECT POST MEDIA
  onFileSelected(event: Event): void {

    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');

    if (!isImage && !isVideo) {

      this.error = 'Please select an image or video.';
      input.value = '';
      return;
    }

    if (isImage && file.size > 5 * 1024 * 1024) {

      this.error = 'Image size must be less than 5 MB.';
      input.value = '';
      return;
    }

    if (isVideo && file.size > 5 * 1024 * 1024 * 1024) {

      this.error = 'Video size cannot exceed 5 GB.';
      input.value = '';
      return;
    }

    if (isVideo) {

      const extension = file.name
        .split('.')
        .pop()
        ?.toLowerCase();

      if (!['mp4', 'webm'].includes(extension ?? '')) {

        this.error = 'Only MP4 and WebM videos are supported.';
        input.value = '';
        return;
      }
    }

    this.selectedFile = file;
    this.mediaType = isImage ? 'image' : 'video';

    if (this.mediaPreview) {
      URL.revokeObjectURL(this.mediaPreview);
    }

    this.mediaPreview = URL.createObjectURL(file);

    this.error = '';
    this.message = '';

    this.cdr.detectChanges();
  }

  // CLEAR POST MEDIA
  clearMedia(): void {

    if (this.mediaPreview) {
      URL.revokeObjectURL(this.mediaPreview);
    }

    this.selectedFile = null;
    this.mediaPreview = null;
    this.mediaType = '';
  }

  // MEDIA URL
  getMediaUrl(url: string | null): string {

    if (!url) return '';

    if (
      url.startsWith('http://') ||
      url.startsWith('https://')
    ) {
      return url;
    }

    return `https://localhost:7261${url.startsWith('/') ? '' : '/'}${url}`;
  }

  // PROFILE PICTURE
  getProfilePicture(url: string | null): string {

    if (!url) {
      return 'https://ui-avatars.com/api/?name=User&background=1e3a4c&color=fff';
    }

    return this.getMediaUrl(url);
  }

  // DELETE POST
  deletePost(postId: number): void {

    if (!confirm('Are you sure you want to delete this post?')) {
      return;
    }

    this.postService.deletePost(postId).subscribe({

      next: () => {

        this.posts = this.posts.filter(
          post => post.id !== postId
        );

        this.message = 'Post deleted successfully.';

        this.cdr.detectChanges();
      },

      error: err => {

        console.error('Delete Post Error:', err);

        this.error = 'Unable to delete post.';

        this.cdr.detectChanges();
      }

    });
  }

  // LOAD LIKES
  loadLikes(post: any): void {

    this.likeService.getLikes(post.id).subscribe({

      next: (response: any) => {

        post.likeCount =
          response.likeCount ??
          response.LikeCount ??
          0;

        post.isLiked =
          response.isLiked ??
          response.IsLiked ??
          false;

        this.cdr.detectChanges();
      },

      error: err => {
        console.error('Load Likes Error:', err);
      }

    });
  }

  // LIKE / UNLIKE
  toggleLike(post: any): void {

    if (post.likeLoading) return;

    post.likeLoading = true;

    const wasLiked = post.isLiked;
    const oldCount = post.likeCount;

    post.isLiked = !wasLiked;

    post.likeCount = Math.max(
      0,
      oldCount + (wasLiked ? -1 : 1)
    );

    this.cdr.detectChanges();

    const request = wasLiked
      ? this.likeService.unlikePost(post.id)
      : this.likeService.likePost(post.id);

    request.subscribe({

      next: () => {

        post.likeLoading = false;

        this.cdr.detectChanges();

        this.loadLikes(post);
      },

      error: err => {

        console.error('Like Error:', err);

        post.isLiked = wasLiked;
        post.likeCount = oldCount;
        post.likeLoading = false;

        this.cdr.detectChanges();
      }

    });
  }

  // LOAD COMMENTS
  loadComments(post: any): void {

    this.commentService.getComments(post.id).subscribe({

      next: (response: any[]) => {

        post.comments = [...(response ?? [])];

        this.cdr.detectChanges();
      },

      error: err => {
        console.error('Load Comments Error:', err);
      }

    });
  }

  // SHOW / HIDE COMMENTS
  toggleComments(post: any): void {

    const postId = post.id;

    this.showComments[postId] = !this.showComments[postId];

    if (this.showComments[postId]) {
      this.loadComments(post);
    }

    this.cdr.detectChanges();
  }

  // ADD COMMENT
  addComment(post: any): void {

    const text = (this.commentInputs[post.id] ?? '').trim();

    if (!text) return;

    this.commentService.addComment(post.id, text).subscribe({

      next: () => {

        this.commentInputs[post.id] = '';

        this.showComments[post.id] = false;

        this.loadComments(post);

        this.cdr.detectChanges();
      },

      error: err => {

        console.error('Comment Error:', err);

        this.error = 'Unable to add comment.';

        this.cdr.detectChanges();
      }

    });
  }

  // DELETE COMMENT
  deleteComment(post: any, commentId: number): void {

    if (!confirm('Delete this comment?')) return;

    this.commentService.deleteComment(commentId).subscribe({

      next: () => {

        post.comments = post.comments.filter(
          (comment: any) => comment.id !== commentId
        );

        this.cdr.detectChanges();
      },

      error: err => {

        console.error('Delete Comment Error:', err);

        this.error = 'Unable to delete comment.';

        this.cdr.detectChanges();
      }

    });
  }

  // LOAD USERS
  loadUsers(): void {

    this.userService.getUsers().subscribe({

      next: (response: any) => {

        const allUsers = Array.isArray(response)
          ? response
          : response.users ?? response.Users ?? [];

        this.users = allUsers

          .filter((user: any) =>
            Number(user.id ?? user.Id) !== this.currentUserId
          )

          .map((user: any) => ({
            ...user,
            isFollowing: false,
            isFollowedBy: false,
            isFriend: false,
            followLoading: false
          }));

        this.users.forEach(user => {
          this.loadUserFollowStatus(user);
        });

        this.cdr.detectChanges();
      },

      error: err => {
        console.error('Users Error:', err);
      }

    });
  }

  // LOAD FOLLOW STATUS
  loadUserFollowStatus(user: any): void {

    const id = Number(user.id ?? user.Id);

    if (!id) return;

    this.followService.getFollowStatus(id).subscribe({

      next: (response: any) => {

        user.isFollowing =
          response.isFollowing ??
          response.IsFollowing ??
          false;

        user.isFollowedBy =
          response.isFollowedBy ??
          response.IsFollowedBy ??
          false;

        user.isFriend =
          response.isFriend ??
          response.IsFriend ??
          (user.isFollowing && user.isFollowedBy);

        this.cdr.detectChanges();
      },

      error: err => {
        console.error('Follow Status Error:', err);
      }

    });
  }

  // FOLLOW COUNTS
  loadFollowCounts(): void {

    if (!this.currentUserId) return;

    this.followService.getFollowers(this.currentUserId).subscribe({

      next: (response: any) => {

        const followers =
          response.followers ??
          response.Followers ??
          response.users ??
          response.Users ??
          response;

        this.followersCount =
          response.count ??
          response.Count ??
          (Array.isArray(followers) ? followers.length : 0);

        this.cdr.detectChanges();
      },

      error: err => {
        console.error('Followers Count Error:', err);
      }

    });

    this.followService.getFollowing(this.currentUserId).subscribe({

      next: (response: any) => {

        const following =
          response.following ??
          response.Following ??
          response.users ??
          response.Users ??
          response;

        this.followingCount =
          response.count ??
          response.Count ??
          (Array.isArray(following) ? following.length : 0);

        this.cdr.detectChanges();
      },

      error: err => {
        console.error('Following Count Error:', err);
      }

    });
  }

  // FOLLOW USER
  followUser(user: any): void {

    const id = Number(user.id ?? user.Id);

    if (!id || user.followLoading) return;

    user.followLoading = true;

    this.followService.followUser(id).subscribe({

      next: (response: any) => {

        user.isFollowing =
          response.isFollowing ??
          response.IsFollowing ??
          true;

        user.isFollowedBy =
          response.isFollowedBy ??
          response.IsFollowedBy ??
          user.isFollowedBy;

        user.isFriend =
          response.isFriend ??
          response.IsFriend ??
          (user.isFollowing && user.isFollowedBy);

        user.followLoading = false;

        this.message = user.isFriend
          ? 'You are now friends!'
          : 'You are now following this user.';

        this.loadFollowCounts();

        this.cdr.detectChanges();
      },

      error: err => {

        console.error('Follow Error:', err);

        user.followLoading = false;

        this.error = 'Unable to follow user.';

        this.cdr.detectChanges();
      }

    });
  }

  // UNFOLLOW USER
  unfollowUser(user: any): void {

    const id = Number(user.id ?? user.Id);

    if (!id || user.followLoading) return;

    user.followLoading = true;

    this.followService.unfollowUser(id).subscribe({

      next: (response: any) => {

        user.isFollowing = false;

        user.isFollowedBy =
          response.isFollowedBy ??
          response.IsFollowedBy ??
          user.isFollowedBy;

        user.isFriend = false;
        user.followLoading = false;

        this.message = 'You unfollowed this user.';

        this.loadFollowCounts();

        this.cdr.detectChanges();
      },

      error: err => {

        console.error('Unfollow Error:', err);

        user.followLoading = false;

        this.error = 'Unable to unfollow user.';

        this.cdr.detectChanges();
      }

    });
  }

  // LOGOUT
  logout(): void {

    this.authService.logout();

    this.router.navigate(['/login']);
  }

  // ==============================
  // STORIES
  // ==============================

  // LOAD STORIES
  loadStories(): void {

    this.userService.getStories().subscribe({

      next: (response: any[]) => {

        this.stories = response ?? [];

        this.cdr.detectChanges();
      },

      error: err => {
        console.error('Stories Error:', err);
      }

    });
  }

  // CHECK STORY
  hasStory(userId: number): boolean {

    return this.stories.some(
      s => Number(s.userId ?? s.UserId) === Number(userId)
    );
  }

  // GET USER STORY
  getUserStory(userId: number): any {

    return this.stories.find(
      s => Number(s.userId ?? s.UserId) === Number(userId)
    );
  }

  // SELECT STORY FILE FROM GALLERY
  onStorySelected(event: Event): void {

    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    this.setStoryPreview(file);

    input.value = '';
  }

  // SET STORY PREVIEW
  private setStoryPreview(file: File): void {

    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');

    if (!isImage && !isVideo) {

      this.error = 'Select an image or video.';
      return;
    }

    if (file.size > 50 * 1024 * 1024) {

      this.error = 'Maximum story size is 50 MB.';
      return;
    }

    const extension = file.name
      .split('.')
      .pop()
      ?.toLowerCase();

    if (
      isImage &&
      !['jpg', 'jpeg', 'png', 'webp'].includes(extension ?? '')
    ) {

      this.error = 'Unsupported image format.';
      return;
    }

    if (
      isVideo &&
      !['mp4', 'webm'].includes(extension ?? '')
    ) {

      this.error = 'Only MP4 and WebM videos are supported.';
      return;
    }

    this.clearStoryPreview();

    this.selectedStoryFile = file;
    this.storyPreview = URL.createObjectURL(file);

    this.error = '';
    this.message = '';

    this.cdr.detectChanges();
  }

  // UPLOAD STORY
  uploadStory(): void {

    if (!this.selectedStoryFile || this.storyUploading) {
      return;
    }

    this.storyUploading = true;
    this.error = '';

    this.userService.uploadStory(
      this.selectedStoryFile
    ).subscribe({

      next: () => {

        this.storyUploading = false;

        this.clearStoryPreview();

        this.loadStories();

        this.message = 'Your status was uploaded successfully.';

        this.cdr.detectChanges();
      },

      error: err => {

        console.error('Story Upload Error:', err);

        this.storyUploading = false;

        this.error = err.error?.message ??
          err.error ??
          'Unable to upload story.';

        this.cdr.detectChanges();
      }

    });
  }

  // CLEAR STORY PREVIEW
  clearStoryPreview(): void {

    if (this.storyPreview) {
      URL.revokeObjectURL(this.storyPreview);
    }

    this.storyPreview = null;
    this.selectedStoryFile = null;
  }

  // OPEN STORY
  openStory(story: any): void {

    this.selectedStory = story;

    const storyId = Number(story?.id ?? story?.Id);

    if (!storyId) {
      console.error('Story ID not found');
      return;
    }

    this.userService.viewStory(storyId).subscribe({

      next: (res: any) => {
        console.log('Story view recorded:', res);
      },

      error: err => {
        console.error('Story view error:', err);
      }

    });
  }

  // CLOSE STORY
  closeStory(): void {
    this.selectedStory = null;
  }

  // DELETE MY STORY
  deleteMyStory(story: any): void {

    const ownerId = Number(story.userId ?? story.UserId);
    const storyId = Number(story.id ?? story.Id);

    if (ownerId !== this.currentUserId) {
      return;
    }

    if (!confirm('Are you sure you want to delete this status?')) {
      return;
    }

    this.userService.deleteStory(storyId).subscribe({

      next: () => {

        this.selectedStory = null;

        this.loadStories();

        this.message = 'Status deleted successfully.';

        this.cdr.detectChanges();
      },

      error: err => {

        console.error('Delete Story Error:', err);

        this.error = 'Unable to delete status.';

        this.cdr.detectChanges();
      }

    });
  }

  // STORY TEXT REPLY
  sendStoryTextReply(): void {

    const storyId = Number(
      this.selectedStory?.id ?? this.selectedStory?.Id
    );

    const message = this.replyMessage.trim();

    if (!storyId || !message || this.storyReplySending) {
      return;
    }

    this.storyReplySending = true;

    this.userService.sendStoryReply(storyId, {
      message: message
    }).subscribe({

      next: () => {

        this.replyMessage = '';
        this.storyReplySending = false;

        this.cdr.detectChanges();
      },

      error: err => {

        this.storyReplySending = false;

        console.error('STORY REPLY ERROR:', err);

        this.cdr.detectChanges();
      }

    });
  }

  // STORY EMOJI REPLY
  sendStoryEmoji(emoji: string): void {

    const storyId = Number(
      this.selectedStory?.id ?? this.selectedStory?.Id
    );

    if (!storyId || this.storyReplySending) {
      return;
    }

    this.storyReplySending = true;

    this.userService.sendStoryReply(storyId, {
      emoji: emoji
    }).subscribe({

      next: () => {

        this.storyReplySending = false;

        this.cdr.detectChanges();
      },

      error: err => {

        this.storyReplySending = false;

        console.error('STORY EMOJI ERROR:', err);

        this.cdr.detectChanges();
      }

    });
  }

  // ==============================
  // HOME PAGE CAMERA
  // ==============================

  // OPEN CAMERA
  async openCamera(): Promise<void> {

    this.error = '';
    this.showCamera = true;
    this.cameraReady = false;

    this.cdr.detectChanges();

    await this.startCamera();
  }

  // START CAMERA
  async startCamera(): Promise<void> {

    try {

      this.stopCamera();

      this.cameraReady = false;

      const stream = await navigator.mediaDevices.getUserMedia({

        video: {
          facingMode: this.cameraFacingMode
        },

        audio: true

      });

      this.cameraStream = stream;

      this.cdr.detectChanges();

      const video = this.cameraVideo?.nativeElement;

      if (!video) {

        this.error = 'Camera preview is not ready. Please try again.';

        this.stopCamera();

        return;
      }

      video.srcObject = stream;

      await video.play();

      this.cameraReady = true;

      this.cdr.detectChanges();

    } catch (err) {

      console.error('Camera Error:', err);

      this.cameraReady = false;

      this.error =
        'Unable to access camera or microphone. Please allow browser permissions.';

      this.stopCamera();

      this.cdr.detectChanges();
    }
  }

  // SWITCH FRONT / BACK CAMERA
  async switchCamera(): Promise<void> {

    if (this.isRecording) return;

    this.cameraFacingMode =
      this.cameraFacingMode === 'user'
        ? 'environment'
        : 'user';

    await this.startCamera();
  }

  // CAPTURE PHOTO
  capturePhoto(): void {

    const video = this.cameraVideo?.nativeElement;

    if (!video || !this.cameraReady) {
      this.error = 'Camera is not ready.';
      return;
    }

    if (!video.videoWidth || !video.videoHeight) {
      this.error = 'Please wait for the camera preview.';
      return;
    }

    const canvas = document.createElement('canvas');

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const context = canvas.getContext('2d');

    if (!context) {
      this.error = 'Unable to capture photo.';
      return;
    }

    context.drawImage(
      video,
      0,
      0,
      canvas.width,
      canvas.height
    );

    canvas.toBlob(blob => {

      if (!blob) {

        this.error = 'Unable to create photo.';
        this.cdr.detectChanges();

        return;
      }

      const file = new File(
        [blob],
        `story-photo-${Date.now()}.jpg`,
        {
          type: 'image/jpeg'
        }
      );

      this.closeCamera();

      this.setStoryPreview(file);

    }, 'image/jpeg', 0.92);
  }

  // START VIDEO RECORDING
  startVideoRecording(): void {

    if (!this.cameraStream || this.isRecording) {
      return;
    }

    if (typeof MediaRecorder === 'undefined') {

      this.error = 'Video recording is not supported in this browser.';
      return;
    }

    try {

      let mimeType = '';

      if (MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')) {
        mimeType = 'video/webm;codecs=vp8,opus';
      } else if (MediaRecorder.isTypeSupported('video/webm')) {
        mimeType = 'video/webm';
      } else {
        this.error = 'WebM recording is not supported in this browser.';
        return;
      }

      this.recordedChunks = [];

      this.mediaRecorder = new MediaRecorder(
        this.cameraStream,
        {
          mimeType: mimeType
        }
      );

      this.mediaRecorder.ondataavailable = (event: BlobEvent) => {

        if (event.data && event.data.size > 0) {
          this.recordedChunks.push(event.data);
        }

      };

      this.mediaRecorder.onerror = (event: Event) => {

        console.error('Recording Error:', event);

        this.error = 'Video recording failed.';

        this.isRecording = false;

        this.cdr.detectChanges();
      };

      this.mediaRecorder.onstop = () => {

        const videoBlob = new Blob(
          this.recordedChunks,
          {
            type: this.mediaRecorder?.mimeType || 'video/webm'
          }
        );

        const videoFile = new File(
          [videoBlob],
          `story-video-${Date.now()}.webm`,
          {
            type: 'video/webm'
          }
        );

        this.recordedChunks = [];

        this.mediaRecorder = null;
        this.isRecording = false;

        this.closeCamera();

        this.setStoryPreview(videoFile);

        this.cdr.detectChanges();
      };

      this.mediaRecorder.start(1000);

      this.isRecording = true;

      this.cdr.detectChanges();

    } catch (err) {

      console.error('Start Recording Error:', err);

      this.error = 'Unable to start video recording.';

      this.isRecording = false;

      this.cdr.detectChanges();
    }
  }

  // STOP VIDEO RECORDING
  stopVideoRecording(): void {

    if (
      this.mediaRecorder &&
      this.mediaRecorder.state !== 'inactive'
    ) {

      this.mediaRecorder.stop();
    }
  }

  // STOP CAMERA STREAM
  stopCamera(): void {

    if (this.cameraStream) {

      this.cameraStream.getTracks().forEach(track => {
        track.stop();
      });

      this.cameraStream = null;
    }

    const video = this.cameraVideo?.nativeElement;

    if (video) {
      video.pause();
      video.srcObject = null;
    }

    this.cameraReady = false;
  }

  // CLOSE CAMERA
  closeCamera(): void {

    if (this.isRecording) {
      this.stopVideoRecording();
    }

    this.stopCamera();

    this.showCamera = false;

    this.cdr.detectChanges();
  }

}
