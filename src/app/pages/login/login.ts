
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {

  private authService = inject(AuthService);
  private router = inject(Router);

  email = '';
  password = '';

  error = '';
  loading = false;

  onLogin(): void {

    this.error = '';

    if (!this.email.trim() || !this.password) {
      this.error = 'Please enter email and password';
      return;
    }

    const data = {
      email: this.email.trim(),
      password: this.password
    };

    this.loading = true;

    this.authService.login(data).subscribe({

      next: (response: any) => {

        console.log('LOGIN SUCCESSFUL:', response);

        this.loading = false;

        this.router.navigate(['/home']);
      },

      error: (err: any) => {

        console.log('LOGIN ERROR:', err);

        console.log('API MESSAGE:', err.error);

        this.loading = false;

        if (typeof err.error === 'string') {
          this.error = err.error;
        }
        else if (err.status === 401) {
          this.error = 'Invalid Email or Password';
        }
        else {
          this.error = 'Login failed. Please try again.';
        }
      }

    });
  }
}
