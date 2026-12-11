
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from './auth';

@Injectable({
  providedIn: 'root'
})
export class UserService {

// GET OTHER USER POSTS
getUserPosts(id: number) {
  return this.http.get<any[]>(
    `${this.apiUrl}/${id}/posts`,
    { headers: this.getHeaders() }
  );
}


  private http = inject(HttpClient);
  private authService = inject(AuthService);

  private apiUrl = 'https://localhost:7261/api/Users';

  private mediaUrl = 'https://localhost:7261/api/Media';

  private getHeaders() {

    return new HttpHeaders({
      Authorization: `Bearer ${this.authService.getToken()}`
    });
  }

  // Get Users
  getUsers() {
    return this.http.get<any[]>(
      this.apiUrl,
      { headers: this.getHeaders() }
    );
  }

  // Get Single User
  getUser(id: number) {
    return this.http.get<any>(
      `${this.apiUrl}/${id}`,
      { headers: this.getHeaders() }
    );
  }

  // Get My Profile
  getMyProfile() {
    return this.http.get<any>(
      `${this.apiUrl}/profile`,
      { headers: this.getHeaders() }
    );
  }

  // Update Profile
  updateProfile(data: any) {
    return this.http.put(
      `${this.apiUrl}/profile`,
      data,
      { headers: this.getHeaders() }
    );
  }

  // Upload Profile Picture
  uploadProfilePicture(file: File) {

    const formData = new FormData();

    formData.append('file', file);

    return this.http.post<any>(
      `${this.mediaUrl}/profile`,
      formData,
      { headers: this.getHeaders() }
    );
  }

  // Get My Posts
  getMyPosts() {
    return this.http.get<any[]>(
      `${this.apiUrl}/profile/posts`,
      { headers: this.getHeaders() }
    );
  }

  // Delete My Post
  deleteMyPost(id: number) {
    return this.http.delete(
      `${this.apiUrl}/profile/posts/${id}`,
      { headers: this.getHeaders() }
    );
  }



uploadCoverPhoto(file: File) {
  const formData = new FormData();

  formData.append('file', file);

  return this.http.post<any>(
    `${this.mediaUrl}/cover`,
    formData,
    {
      headers: this.getHeaders()
    }
  );
}

  // GET ALL ACTIVE STORIES
  getStories() {
    return this.http.get<any[]>(
      'https://localhost:7261/api/Story',
      { headers: this.getHeaders() }
    );
  }

  // UPLOAD STORY
  uploadStory(file: File) {
    const formData = new FormData();

    formData.append('file', file);

    return this.http.post<any>(
      'https://localhost:7261/api/Story/upload',
      formData,
      { headers: this.getHeaders() }
    );
  }

  // DELETE STORY
  deleteStory(id: number) {
    return this.http.delete(
      `https://localhost:7261/api/Story/${id}`,
      { headers: this.getHeaders() }
    );
  }
viewStory(storyId: number) {
  const headers = {
    Authorization: `Bearer ${this.authService.getToken()}`
  };

  return this.http.post(
    `https://localhost:7261/api/Story/${storyId}/view`,
    {},
    { headers }
  );
}

getStoryViewers(storyId: number) {
  const headers = {
    Authorization: `Bearer ${this.authService.getToken()}`
  };

  return this.http.get<any[]>(
    `https://localhost:7261/api/Story/${storyId}/viewers`,
    { headers }
  );
}

sendStoryReply(
  storyId: number,
  data: { message?: string; emoji?: string }
) {
  const headers = new HttpHeaders({
    Authorization: `Bearer ${this.authService.getToken()}`
  });

  return this.http.post(
    `https://localhost:7261/api/Story/${storyId}/reply`,
    data,
    { headers }
  );
}

getStoryReplies(storyId: number) {
  const headers = new HttpHeaders({
    Authorization: `Bearer ${this.authService.getToken()}`
  });

  return this.http.get<any[]>(
    `https://localhost:7261/api/Story/${storyId}/replies`,
    { headers }
  );
}
}
