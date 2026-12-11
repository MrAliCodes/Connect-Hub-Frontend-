
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class CommentService {

  private http = inject(HttpClient);

  private apiUrl = 'https://localhost:7261/api/Comments';

  private getHeaders() {
    const token = localStorage.getItem('token');

    return new HttpHeaders({
      Authorization: `Bearer ${token}`
    });
  }

  // Add Comment
  addComment(postId: number, content: string) {
    return this.http.post(
      `${this.apiUrl}/${postId}`,
      { content },
      {
        headers: this.getHeaders(),
        responseType: 'text'
      }
    );
  }

  // Get Comments
  getComments(postId: number): Observable<any[]> {
    return this.http.get<any[]>(
      `${this.apiUrl}/${postId}`,
      { headers: this.getHeaders() }
    );
  }

  // Delete Comment
  deleteComment(id: number) {
    return this.http.delete(
      `${this.apiUrl}/${id}`,
      {
        headers: this.getHeaders(),
        responseType: 'text'
      }
    );
  }
}
