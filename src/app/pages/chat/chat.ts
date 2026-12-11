
import {
  Component, OnInit, OnDestroy, ChangeDetectorRef,
  ElementRef, ViewChild, inject
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subscription, interval } from 'rxjs';

import { ChatService } from '../../services/chat';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './chat.html',
  styleUrl: './chat.css'
})
export class Chat implements OnInit, OnDestroy {

  private chatService = inject(ChatService);
  private authService = inject(AuthService);
  private cdr = inject(ChangeDetectorRef);

  @ViewChild('cameraVideo') cameraVideo?: ElementRef<HTMLVideoElement>;
  @ViewChild('messagesContainer') messagesContainer?: ElementRef<HTMLDivElement>;
  @ViewChild('mediaInput') mediaInput?: ElementRef<HTMLInputElement>;

  conversations: any[] = [];
  users: any[] = [];
  messages: any[] = [];

  currentUserId = 0;
  selectedUser: any = null;

  newMessage = '';
  mediaCaption = '';
  searchText = '';

  loading = false;
  sending = false;
  sendingImage = false;
  error = '';

  // Camera
  cameraOpen = false;
  cameraLoading = false;
  cameraMode: 'photo' | 'video' = 'photo';
  capturedImage: File | null = null;
  capturedVideo: File | null = null;
  capturedImageUrl = '';
  capturedVideoUrl = '';
  cameraStream: MediaStream | null = null;
  cameraFacing: 'user' | 'environment' = 'user';

  // Camera video recording
  isRecordingVideo = false;
  private cameraRecorder: MediaRecorder | null = null;
  private cameraChunks: Blob[] = [];

  // Voice recording
  isRecordingAudio = false;
  voiceSeconds = 0;
  private voiceRecorder: MediaRecorder | null = null;
  private voiceStream: MediaStream | null = null;
  private voiceChunks: Blob[] = [];
  private voiceTimer: ReturnType<typeof setInterval> | null = null;

  private refreshSubscription?: Subscription;
  private messageRequestId = 0;
  private conversationsLoading = false;
  private usersLoading = false;

  ngOnInit(): void {
    const user = this.authService.getUser();

    if (!user) {
      this.error = 'Please login first';
      return;
    }

    this.currentUserId = Number(
      user.id ?? user.Id ?? user.userId ?? user.UserId
    );

    if (!this.currentUserId || !Number.isFinite(this.currentUserId)) {
      this.error = 'Unable to identify logged-in user';
      return;
    }

    this.loadUsers();
    this.loadConversations();

    this.refreshSubscription = interval(4000).subscribe(() => {
      this.loadConversations();

      if (this.selectedUser && !this.sendingImage && !this.sending) {
        this.loadMessages(false);
      }
    });
  }

  ngOnDestroy(): void {
    this.refreshSubscription?.unsubscribe();
    this.messageRequestId++;
    this.stopCamera();
    this.stopVoiceStream();
    this.clearCapturedPreview();
  }

  private getArray(res: any): any[] {
    if (Array.isArray(res)) return res;
    if (Array.isArray(res?.$values)) return res.$values;
    if (Array.isArray(res?.data)) return res.data;
    if (Array.isArray(res?.data?.$values)) return res.data.$values;
    return [];
  }

  getName(user: any): string {
    return user?.name ?? user?.Name ??
      user?.fullName ?? user?.FullName ?? 'User';
  }

  getUsername(user: any): string {
    return user?.username ?? user?.Username ?? '';
  }

  getOtherUserId(user: any): number {
    return Number(
      user?.otherUserId ?? user?.OtherUserId ??
      user?.receiverId ?? user?.ReceiverId ??
      user?.participantId ?? user?.ParticipantId ??
      user?.userId ?? user?.UserId ??
      user?.id ?? user?.Id ?? 0
    );
  }

  get filteredConversations(): any[] {
    const search = this.searchText.trim().toLowerCase();
    if (!search) return this.conversations;

    return this.conversations.filter(user =>
      this.getName(user).toLowerCase().includes(search) ||
      this.getUsername(user).toLowerCase().includes(search)
    );
  }

  get filteredUsers(): any[] {
    const search = this.searchText.trim().toLowerCase();
    if (!search) return this.users;

    return this.users.filter(user =>
      this.getName(user).toLowerCase().includes(search) ||
      this.getUsername(user).toLowerCase().includes(search)
    );
  }

  loadUsers(): void {
    if (this.usersLoading) return;
    this.usersLoading = true;

    this.chatService.getUsers().subscribe({
      next: (res: any) => {
        this.users = this.getArray(res).filter((u: any) => {
          const id = this.getOtherUserId(u);
          return id > 0 && id !== this.currentUserId;
        });
        this.usersLoading = false;
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        console.error('USERS ERROR:', err);
        this.usersLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  loadConversations(): void {
    if (this.conversationsLoading) return;
    this.conversationsLoading = true;

    this.chatService.getConversations().subscribe({
      next: (res: any) => {
        this.conversations = this.getArray(res);
        this.conversationsLoading = false;
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        console.error('CONVERSATIONS ERROR:', err);
        this.conversationsLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  openChat(user: any): void {
    const userId = this.getOtherUserId(user);

    if (!userId || userId === this.currentUserId) {
      this.error = 'Unable to identify this user';
      return;
    }

    this.messageRequestId++;

    this.selectedUser = {
      ...user,
      userId,
      name: this.getName(user),
      username: this.getUsername(user)
    };

    this.messages = [];
    this.error = '';
    this.newMessage = '';
    this.mediaCaption = '';
    this.loading = true;

    this.loadMessages(true);
    this.cdr.detectChanges();
  }

  startChat(user: any): void {
    this.openChat(user);
  }

  loadMessages(showLoading = false): void {
    if (!this.selectedUser) return;

    const userId = Number(this.selectedUser.userId);
    if (!userId) return;

    const requestId = ++this.messageRequestId;
    if (showLoading) this.loading = true;

    this.chatService.getMessages(userId).subscribe({
      next: (res: any) => {
        if (
          requestId !== this.messageRequestId ||
          Number(this.selectedUser?.userId) !== userId
        ) return;

        this.messages = this.getArray(res);
        this.loading = false;
        this.error = '';
        this.cdr.detectChanges();
        this.scrollToBottom();
      },
      error: (err: any) => {
        if (requestId !== this.messageRequestId) return;

        console.error('MESSAGES ERROR:', err);
        this.loading = false;
        this.error = 'Unable to load messages. Please try again.';
        this.cdr.detectChanges();
      }
    });
  }

  getContent(msg: any): string {
    return msg?.content ?? msg?.Content ?? '';
  }

  getSentAt(msg: any): any {
    return msg?.sentAt ?? msg?.SentAt ?? null;
  }

  isMyMessage(msg: any): boolean {
  const senderId = Number(
    msg?.senderId ?? msg?.SenderId ?? 0
  );

  if (senderId > 0) {
    return senderId === this.currentUserId;
  }

  return (msg?.isMine ?? msg?.IsMine) === true;
}

  getMediaUrl(msg: any): string {
    const url =
      msg?.mediaUrl ?? msg?.MediaUrl ??
      msg?.imageUrl ?? msg?.ImageUrl ?? '';

    if (!url) return '';

    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }

    return `https://localhost:7261${url.startsWith('/') ? '' : '/'}${url}`;
  }

  // Old template compatibility
  getImageUrl(msg: any): string {
    return this.getMediaUrl(msg);
  }

  getMessageType(msg: any): string {
    return String(msg?.messageType ?? msg?.MessageType ?? 'text').toLowerCase();
  }

  isImageMessage(msg: any): boolean {
    return this.getMessageType(msg) === 'image';
  }

  isVideoMessage(msg: any): boolean {
    return this.getMessageType(msg) === 'video';
  }

  isAudioMessage(msg: any): boolean {
    return this.getMessageType(msg) === 'audio';
  }

  // TEXT MESSAGE
  sendMessage(): void {
    const content = this.newMessage.trim();

    if (!content || !this.selectedUser || this.sending) return;

    const receiverId = Number(this.selectedUser.userId);

    if (!receiverId || receiverId === this.currentUserId) {
      this.error = 'Invalid receiver';
      return;
    }

    this.sending = true;
    this.error = '';

    this.chatService.sendMessage(receiverId, content).subscribe({
      next: () => {
        this.newMessage = '';
        this.sending = false;
        this.loadMessages(false);
        this.loadConversations();
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        console.error('SEND MESSAGE ERROR:', err);
        this.error =
          err?.error?.message ??
          err?.error?.title ??
          'Unable to send message';
        this.sending = false;
        this.cdr.detectChanges();
      }
    });
  }

  // GALLERY: IMAGE, VIDEO, AUDIO
  selectMedia(): void {
    this.mediaInput?.nativeElement.click();
  }

  onMediaSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    const type = file.type.toLowerCase();
    const isImage = type.startsWith('image/');
    const isVideo = type.startsWith('video/');
    const isAudio = type.startsWith('audio/');

    if (!isImage && !isVideo && !isAudio) {
      this.error = 'Please select a supported image, video or audio file.';
      input.value = '';
      return;
    }

    const maxSize = isVideo
      ? 100 * 1024 * 1024
      : isImage
        ? 15 * 1024 * 1024
        : 25 * 1024 * 1024;

    if (file.size > maxSize) {
      this.error = isVideo
        ? 'Video must be 100 MB or smaller.'
        : isImage
          ? 'Image must be 15 MB or smaller.'
          : 'Audio must be 25 MB or smaller.';
      input.value = '';
      return;
    }

    this.sendMediaFile(file, this.mediaCaption.trim());
    input.value = '';
  }

  private sendMediaFile(file: File, caption = ''): void {
    if (!this.selectedUser || this.sendingImage) return;

    const receiverId = Number(this.selectedUser.userId);

    if (!receiverId || receiverId === this.currentUserId) {
      this.error = 'Invalid receiver';
      return;
    }

    this.sendingImage = true;
    this.error = '';

    this.chatService.sendMedia(receiverId, file, caption).subscribe({
      next: () => {
        this.sendingImage = false;
        this.mediaCaption = '';
        this.loadMessages(false);
        this.loadConversations();
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        console.error('SEND MEDIA ERROR:', err);
        this.error =
          err?.error?.message ??
          err?.error?.title ??
          'Unable to send media. Please try again.';
        this.sendingImage = false;
        this.cdr.detectChanges();
      }
    });
  }

  // CAMERA
  async openCamera(): Promise<void> {
    if (!navigator.mediaDevices?.getUserMedia) {
      this.error = 'Camera is not supported by this browser.';
      return;
    }

    this.error = '';
    this.cameraOpen = true;
    this.cameraLoading = true;
    this.cameraMode = 'photo';
    this.capturedImage = null;
    this.capturedVideo = null;
    this.clearCapturedPreview();

    try {
      await this.startCameraStream();
    } catch (err) {
      console.error('CAMERA ERROR:', err);
      this.error = 'Camera permission denied or camera unavailable.';
      this.cameraOpen = false;
    } finally {
      this.cameraLoading = false;
      this.cdr.detectChanges();
    }
  }

  private async startCameraStream(): Promise<void> {
    this.stopCamera();

    // Try camera + microphone for video recording.
    // If microphone permission is unavailable, continue with camera only.
    try {
      this.cameraStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: this.cameraFacing },
        audio: true
      });
    } catch {
      this.cameraStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: this.cameraFacing },
        audio: false
      });
    }

    this.cdr.detectChanges();

    setTimeout(() => {
      const video = this.cameraVideo?.nativeElement;

      if (video && this.cameraStream) {
        video.srcObject = this.cameraStream;
        video.play().catch(err => console.error('VIDEO PLAY ERROR:', err));
      }
    }, 100);
  }

  async switchCamera(): Promise<void> {
    if (this.isRecordingVideo) return;

    this.cameraFacing =
      this.cameraFacing === 'user' ? 'environment' : 'user';

    this.cameraLoading = true;

    try {
      await this.startCameraStream();
    } catch (err) {
      console.error('SWITCH CAMERA ERROR:', err);
      this.error = 'Unable to switch camera.';
    } finally {
      this.cameraLoading = false;
      this.cdr.detectChanges();
    }
  }

  setCameraMode(mode: 'photo' | 'video'): void {
    if (this.isRecordingVideo) return;
    this.cameraMode = mode;
  }

  captureImage(): void {
    const video = this.cameraVideo?.nativeElement;

    if (!video || !video.videoWidth || !video.videoHeight) {
      this.error = 'Camera is not ready yet.';
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const context = canvas.getContext('2d');

    if (!context) {
      this.error = 'Unable to capture image.';
      return;
    }

    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(blob => {
      if (!blob) {
        this.error = 'Unable to create image.';
        return;
      }

      this.capturedImage = new File(
        [blob],
        `connecthub-${Date.now()}.jpg`,
        { type: 'image/jpeg' }
      );

      this.clearCapturedPreview();
      this.capturedImageUrl = URL.createObjectURL(this.capturedImage);
      this.stopCamera();
      this.cdr.detectChanges();
    }, 'image/jpeg', 0.88);
  }

  startVideoRecording(): void {
    if (!this.cameraStream || this.isRecordingVideo) return;

    if (typeof MediaRecorder === 'undefined') {
      this.error = 'Video recording is not supported by this browser.';
      return;
    }

    const mimeType = this.getSupportedMimeType([
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
      'video/mp4'
    ]);

    try {
      this.cameraChunks = [];

      this.cameraRecorder = mimeType
        ? new MediaRecorder(this.cameraStream, { mimeType })
        : new MediaRecorder(this.cameraStream);

      this.cameraRecorder.ondataavailable = event => {
        if (event.data.size > 0) this.cameraChunks.push(event.data);
      };

      this.cameraRecorder.onstop = () => {
        const blob = new Blob(this.cameraChunks, {
          type: this.cameraRecorder?.mimeType || 'video/webm'
        });

        if (blob.size > 100 * 1024 * 1024) {
          this.error = 'Recorded video is too large. Please record a shorter video.';
          this.stopCamera();
          this.cdr.detectChanges();
          return;
        }

        const extension = blob.type.includes('mp4') ? 'mp4' : 'webm';

        this.capturedVideo = new File(
          [blob],
          `connecthub-video-${Date.now()}.${extension}`,
          { type: blob.type || 'video/webm' }
        );

        this.clearCapturedPreview();
        this.capturedVideoUrl = URL.createObjectURL(this.capturedVideo);
        this.stopCamera();
        this.isRecordingVideo = false;
        this.cdr.detectChanges();
      };

      this.cameraRecorder.start(500);
      this.isRecordingVideo = true;
    } catch (err) {
      console.error('VIDEO RECORD ERROR:', err);
      this.error = 'Unable to start video recording.';
    }
  }

  stopVideoRecording(): void {
    if (
      this.cameraRecorder &&
      this.cameraRecorder.state !== 'inactive'
    ) {
      this.cameraRecorder.stop();
    }
  }

  sendCapturedImage(): void {
    if (!this.capturedImage) return;
    this.sendMediaFile(this.capturedImage, this.mediaCaption.trim());
    this.closeCamera();
  }

  sendCapturedVideo(): void {
    if (!this.capturedVideo) return;
    this.sendMediaFile(this.capturedVideo, this.mediaCaption.trim());
    this.closeCamera();
  }

  retakeImage(): void {
    this.capturedImage = null;
    this.capturedVideo = null;
    this.clearCapturedPreview();
    this.openCamera();
  }

  private clearCapturedPreview(): void {
    if (this.capturedImageUrl) {
      URL.revokeObjectURL(this.capturedImageUrl);
      this.capturedImageUrl = '';
    }

    if (this.capturedVideoUrl) {
      URL.revokeObjectURL(this.capturedVideoUrl);
      this.capturedVideoUrl = '';
    }
  }

  closeCamera(): void {
    if (this.isRecordingVideo) {
      this.stopVideoRecording();
    }

    this.stopCamera();
    this.cameraOpen = false;
    this.isRecordingVideo = false;
    this.capturedImage = null;
    this.capturedVideo = null;
    this.clearCapturedPreview();
    this.cdr.detectChanges();
  }

  private stopCamera(): void {
    if (this.cameraStream) {
      this.cameraStream.getTracks().forEach(track => track.stop());
      this.cameraStream = null;
    }
  }

  // VOICE RECORDING
  async startVoiceRecording(): Promise<void> {
    if (this.isRecordingAudio || this.sendingImage) return;

    if (!navigator.mediaDevices?.getUserMedia ||
        typeof MediaRecorder === 'undefined') {
      this.error = 'Voice recording is not supported by this browser.';
      return;
    }

    try {
      this.error = '';
      this.voiceStream = await navigator.mediaDevices.getUserMedia({
        audio: true
      });

      const mimeType = this.getSupportedMimeType([
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg'
      ]);

      this.voiceChunks = [];

      this.voiceRecorder = mimeType
        ? new MediaRecorder(this.voiceStream, { mimeType })
        : new MediaRecorder(this.voiceStream);

      this.voiceRecorder.ondataavailable = event => {
        if (event.data.size > 0) this.voiceChunks.push(event.data);
      };

      this.voiceRecorder.onstop = () => {
        const blob = new Blob(this.voiceChunks, {
          type: this.voiceRecorder?.mimeType || 'audio/webm'
        });

        const extension = blob.type.includes('mp4')
          ? 'mp4'
          : blob.type.includes('ogg')
            ? 'ogg'
            : 'webm';

        const file = new File(
          [blob],
          `connecthub-voice-${Date.now()}.${extension}`,
          { type: blob.type || 'audio/webm' }
        );

        this.stopVoiceStream();
        this.isRecordingAudio = false;
        this.voiceSeconds = 0;

        if (file.size > 25 * 1024 * 1024) {
          this.error = 'Voice recording is too large.';
        } else if (file.size > 0) {
          this.sendMediaFile(file, this.mediaCaption.trim());
        }

        this.cdr.detectChanges();
      };

      this.voiceRecorder.start(300);
      this.isRecordingAudio = true;
      this.voiceSeconds = 0;

      this.voiceTimer = setInterval(() => {
        this.voiceSeconds++;
        this.cdr.detectChanges();

        if (this.voiceSeconds >= 120) {
          this.stopVoiceRecording();
        }
      }, 1000);

    } catch (err) {
      console.error('VOICE RECORD ERROR:', err);
      this.error = 'Microphone permission denied or unavailable.';
      this.stopVoiceStream();
    }
  }

  stopVoiceRecording(): void {
    if (this.voiceTimer) {
      clearInterval(this.voiceTimer);
      this.voiceTimer = null;
    }

    if (
      this.voiceRecorder &&
      this.voiceRecorder.state !== 'inactive'
    ) {
      this.voiceRecorder.stop();
    }
  }

  cancelVoiceRecording(): void {
    if (this.voiceTimer) {
      clearInterval(this.voiceTimer);
      this.voiceTimer = null;
    }

    if (this.voiceRecorder) {
      this.voiceRecorder.onstop = null;

      if (this.voiceRecorder.state !== 'inactive') {
        this.voiceRecorder.stop();
      }
    }

    this.stopVoiceStream();
    this.voiceChunks = [];
    this.isRecordingAudio = false;
    this.voiceSeconds = 0;
  }

  private stopVoiceStream(): void {
    if (this.voiceTimer) {
      clearInterval(this.voiceTimer);
      this.voiceTimer = null;
    }

    if (this.voiceStream) {
      this.voiceStream.getTracks().forEach(track => track.stop());
      this.voiceStream = null;
    }

    this.voiceRecorder = null;
  }

  private getSupportedMimeType(types: string[]): string {
    if (typeof MediaRecorder === 'undefined') return '';

    return types.find(type => MediaRecorder.isTypeSupported(type)) || '';
  }

  get voiceTimeLabel(): string {
    const minutes = Math.floor(this.voiceSeconds / 60);
    const seconds = this.voiceSeconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  // DELETE OWN MESSAGE
  deleteMessage(msg: any): void {
    if (!this.isMyMessage(msg)) return;

    const id = Number(msg?.id ?? msg?.Id ?? 0);
    if (!id) {
      this.error = 'Unable to identify this message.';
      return;
    }

    if (!confirm('Delete this message?')) return;

    this.chatService.deleteMessage(id).subscribe({
      next: () => {
        this.messages = this.messages.filter(
          item => Number(item?.id ?? item?.Id) !== id
        );
        this.loadConversations();
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        console.error('DELETE MESSAGE ERROR:', err);
        this.error =
          err?.error?.message ??
          err?.error?.title ??
          'Unable to delete message.';
        this.cdr.detectChanges();
      }
    });
  }

  refreshChat(): void {
    this.loadUsers();
    this.loadConversations();

    if (this.selectedUser) {
      this.loadMessages(true);
    }
  }

  private scrollToBottom(): void {
    setTimeout(() => {
      const container = this.messagesContainer?.nativeElement;

      if (container) {
        container.scrollTop = container.scrollHeight;
      }
    }, 100);
  }
}
