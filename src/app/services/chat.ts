
import { Injectable, inject } from '@angular/core';

import {
  HttpClient,
  HttpHeaders
} from '@angular/common/http';

import { AuthService } from './auth';

@Injectable({
  providedIn: 'root'
})
export class ChatService {

  private http = inject(HttpClient);
  private authService = inject(AuthService);

  private apiUrl = 'https://localhost:7261/api/ChatMessages';
  private userUrl = 'https://localhost:7261/api/Users';

  private getHeaders(): HttpHeaders {
    const token = this.authService.getToken();

    return new HttpHeaders({
      Authorization: `Bearer ${token}`
    });
  }

  // GET USERS
  getUsers() {
    return this.http.get<any>(
      this.userUrl,
      {
        headers: this.getHeaders()
      }
    );
  }

  // GET CONVERSATIONS - UnreadCount bhi return hoga
  getConversations() {
    return this.http.get<any>(
      `${this.apiUrl}/conversations`,
      {
        headers: this.getHeaders()
      }
    );
  }

  // GET CHAT MESSAGES
  // Chat open hone par backend unread messages read mark karega.
  getMessages(userId: number) {
    return this.http.get<any>(
      `${this.apiUrl}/${userId}`,
      {
        headers: this.getHeaders()
      }
    );
  }

  // SEND TEXT MESSAGE
  sendMessage(receiverId: number, content: string) {
    return this.http.post<any>(
      `${this.apiUrl}/send`,
      {
        ReceiverId: receiverId,
        Content: content
      },
      {
        headers: this.getHeaders()
      }
    );
  }

  // SEND PHOTO / VIDEO / AUDIO WITH OPTIONAL CAPTION
  sendMedia(
    receiverId: number,
    file: File,
    caption: string = ''
  ) {
    const formData = new FormData();

    formData.append('ReceiverId', receiverId.toString());
    formData.append('File', file, file.name);
    formData.append('Content', caption);

    return this.http.post<any>(
      `${this.apiUrl}/send-media`,
      formData,
      {
        headers: this.getHeaders()
      }
    );
  }

  // OLD IMAGE METHOD
  sendImage(receiverId: number, image: File) {
    return this.sendMedia(receiverId, image);
  }

  // SEND VIDEO
  sendVideo(
    receiverId: number,
    video: File,
    caption: string = ''
  ) {
    return this.sendMedia(receiverId, video, caption);
  }

  // SEND AUDIO
  sendAudio(
    receiverId: number,
    audio: File,
    caption: string = ''
  ) {
    return this.sendMedia(receiverId, audio, caption);
  }

  // DELETE OWN MESSAGE
  deleteMessage(messageId: number) {
    return this.http.delete<any>(
      `${this.apiUrl}/${messageId}`,
      {
        headers: this.getHeaders()
      }
    );
  }
}
