
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private http = inject(HttpClient);

  private apiUrl = 'https://localhost:7261/api/Auth';

  // REGISTER
  register(data: any): Observable<any> {

    return this.http.post<any>(
      `${this.apiUrl}/register`,
      data
    );
  }

  // LOGIN
  login(data: any): Observable<any> {

    return this.http.post<any>(
      `${this.apiUrl}/login`,
      data
    ).pipe(

      tap(response => {

        localStorage.setItem('token', response.token);

        localStorage.setItem(
          'user',
          JSON.stringify(response.user)
        );

      })
    );
  }

  // GET TOKEN
  getToken(): string | null {

    return localStorage.getItem('token');
  }

  // GET USER
  getUser(): any {

    const user = localStorage.getItem('user');

    return user ? JSON.parse(user) : null;
  }

  // CHECK LOGIN
  isLoggedIn(): boolean {

    return !!this.getToken();
  }

  // LOGOUT
  logout(): void {

    localStorage.removeItem('token');

    localStorage.removeItem('user');
  }
}
