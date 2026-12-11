
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from './auth';

@Injectable({
  providedIn: 'root'
})
export class FollowService {

  private http = inject(HttpClient);
  private authService = inject(AuthService);

  private apiUrl = 'https://localhost:7261/api/Follows';

  private getHeaders() {
    return new HttpHeaders({
      Authorization: `Bearer ${this.authService.getToken()}`
    });
  }

  // FOLLOW USER
  followUser(id: number) {
    return this.http.post<any>(
      `${this.apiUrl}/${id}`,
      {},
      { headers: this.getHeaders() }
    );
  }

  // UNFOLLOW USER
  unfollowUser(id: number) {
    return this.http.delete<any>(
      `${this.apiUrl}/${id}`,
      { headers: this.getHeaders() }
    );
  }

  // GET FRIEND / FOLLOW STATUS
  getFollowStatus(id: number) {
    return this.http.get<any>(
      `${this.apiUrl}/status/${id}`,
      { headers: this.getHeaders() }
    );
  }

  // GET FOLLOWERS
  getFollowers(id: number) {
    return this.http.get<any>(
      `${this.apiUrl}/${id}/followers`,
      { headers: this.getHeaders() }
    );
  }

  // GET FOLLOWING
  getFollowing(id: number) {
    return this.http.get<any>(
      `${this.apiUrl}/${id}/following`,
      { headers: this.getHeaders() }
    );
  }
}
