
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface YouTubeVideo {
  videoId: string;
  title: string;
  description: string;
  thumbnail: string;
  channelTitle: string;
  publishedAt: string;
}

export interface YouTubeResponse {
  videos: YouTubeVideo[];
  nextPageToken: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class YoutubeService {

  private http = inject(HttpClient);

  private apiUrl = 'https://localhost:7261/api/YouTube';

  searchVideos(
    query: string,
    pageToken?: string
  ): Observable<YouTubeResponse> {

    let params = new HttpParams().set('q', query);

    if (pageToken) {
      params = params.set('pageToken', pageToken);
    }

    return this.http.get<YouTubeResponse>(
      `${this.apiUrl}/search`,
      { params }
    );
  }
}
