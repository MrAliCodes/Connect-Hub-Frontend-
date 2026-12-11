
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, from } from 'rxjs';
import { concatMap, last, switchMap } from 'rxjs/operators';
import { Post } from '../models/post';

@Injectable({
  providedIn: 'root'
})
export class PostService {

  private http = inject(HttpClient);

  private apiUrl = 'https://localhost:7261/api/Posts';
  private mediaUrl = 'https://localhost:7261/api/Media';

  private chunkSize = 10 * 1024 * 1024;

  private getHeaders() {
    const token = localStorage.getItem('token');

    return new HttpHeaders({
      Authorization: `Bearer ${token}`
    });
  }

  // IMAGE OR VIDEO UPLOAD
  uploadPostMedia(file: File): Observable<any> {

    const extension = file.name.split('.').pop()?.toLowerCase();

    // IMAGE: Normal upload
    if (file.type.startsWith('image/')) {

      const formData = new FormData();

      formData.append('file', file);

      return this.http.post(
        `${this.mediaUrl}/post`,
        formData,
        { headers: this.getHeaders() }
      );
    }

    // VIDEO: Chunk upload
    if (!['mp4', 'webm'].includes(extension ?? '')) {
      throw new Error('Only MP4 and WebM videos are supported.');
    }

    if (file.size > 5 * 1024 * 1024 * 1024) {
      throw new Error('Video cannot exceed 5 GB.');
    }

    const uploadId = crypto.randomUUID();

    const totalChunks = Math.ceil(
      file.size / this.chunkSize
    );

    const chunks = Array.from(
      { length: totalChunks },
      (_, index) => index
    );

    return from(chunks).pipe(

      concatMap(index => {

        const start = index * this.chunkSize;

        const end = Math.min(
          start + this.chunkSize,
          file.size
        );

        const chunk = file.slice(start, end);

        const formData = new FormData();

        formData.append('file', chunk, 'chunk.part');
        formData.append('uploadId', uploadId);
        formData.append('chunkIndex', index.toString());
        formData.append('totalChunks', totalChunks.toString());

        return this.http.post(
          `${this.mediaUrl}/post/chunk`,
          formData,
          { headers: this.getHeaders() }
        );
      }),

      last(),

      switchMap(() => {

        return this.http.post(
          `${this.mediaUrl}/post/complete`,
          {
            uploadId: uploadId,
            fileName: file.name,
            totalChunks: totalChunks,
            totalFileSize: file.size
          },
          { headers: this.getHeaders() }
        );
      })
    );
  }

  // CREATE POST
  createPost(data: FormData): Observable<any> {
    return this.http.post(
      this.apiUrl,
      data,
      { headers: this.getHeaders() }
    );
  }

  // GET ALL POSTS
  getPosts(): Observable<Post[]> {
    return this.http.get<Post[]>(
      this.apiUrl,
      { headers: this.getHeaders() }
    );
  }

  // UPDATE POST
  updatePost(id: number, data: any): Observable<any> {
    return this.http.put(
      `${this.apiUrl}/${id}`,
      data,
      { headers: this.getHeaders() }
    );
  }

  // DELETE POST
  deletePost(id: number): Observable<any> {
    return this.http.delete(
      `${this.apiUrl}/${id}`,
      { headers: this.getHeaders() }
    );
  }
}
