
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';

@Injectable({
  providedIn: 'root'
})
export class LikeService {

  private http = inject(HttpClient);

  private apiUrl = 'https://localhost:7261/api/Likes';

  private getHeaders() {
    const token = localStorage.getItem('token');

    return new HttpHeaders({
      Authorization: `Bearer ${token}`
    });
  }

  // Like Post
  likePost(postId: number) {
    return this.http.post(
      `${this.apiUrl}/${postId}`,
      {},
      {
        headers: this.getHeaders(),
        responseType: 'text'
      }
    );
  }

  // Unlike Post
  unlikePost(postId: number) {
    return this.http.delete(
      `${this.apiUrl}/${postId}`,
      {
        headers: this.getHeaders(),
        responseType: 'text'
      }
    );
  }

  // Get Likes
  getLikes(postId: number) {
    return this.http.get<any>(
      `${this.apiUrl}/${postId}`,
      { headers: this.getHeaders() }
    );
  }
  getMyTotalLikes() {
  const token = localStorage.getItem('token');

  const headers = new HttpHeaders({
    Authorization: `Bearer ${token}`
  });

  return this.http.get<{ totalLikes: number }>(
    `${this.apiUrl}/my-total`,
    { headers }
  );
}
}
