
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from './auth';
import { Observable } from 'rxjs';

export interface NotificationData {
  id: number;
  senderId: number;
  receiverId: number;
  message: string;
  type: string;
  postId?: number;
  isRead: boolean;
  createdAt: string;
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService {

  private http = inject(HttpClient);
  private authService = inject(AuthService);

  private apiUrl = 'https://localhost:7261/api/Notification';

  private getHeaders(): HttpHeaders {

    const token = this.authService.getToken();

    return new HttpHeaders({
      Authorization: `Bearer ${token}`,
      'Cache-Control': 'no-cache',
      Pragma: 'no-cache'
    });

  }

  // GET ALL NOTIFICATIONS
  getNotifications(): Observable<NotificationData[]> {

    return this.http.get<NotificationData[]>(
      `${this.apiUrl}?_=${Date.now()}`,
      {
        headers: this.getHeaders()
      }
    );

  }

  // GET UNREAD COUNT
  getUnreadCount(): Observable<{ count: number }> {

    return this.http.get<{ count: number }>(
      `${this.apiUrl}/unread-count`,
      {
        headers: this.getHeaders()
      }
    );

  }

  // MARK SINGLE NOTIFICATION AS READ
  markAsRead(id: number): Observable<any> {

    return this.http.put<any>(
      `${this.apiUrl}/read/${id}`,
      {},
      {
        headers: this.getHeaders()
      }
    );

  }

  // MARK ALL NOTIFICATIONS AS READ
  markAllAsRead(): Observable<any> {

    return this.http.put<any>(
      `${this.apiUrl}/read-all`,
      {},
      {
        headers: this.getHeaders()
      }
    );

  }

}
