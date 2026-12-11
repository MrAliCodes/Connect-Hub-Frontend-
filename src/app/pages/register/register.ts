
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { AuthService } from '../../services/auth';
@Component({
  selector: 'app-register',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: './register.css'
})
export class Register {

  private authService = inject(AuthService);
  private router = inject(Router);

  name = '';
  username = '';
  email = '';
  password = '';

  message = '';
  error = '';

  onRegister() {

    const data = {
      name: this.name,
      username: this.username,
      email: this.email,
      password: this.password
    };

    this.authService.register(data).subscribe({

      next: (response) => {
        this.message = 'Registration successful!';
        this.error = '';

        this.router.navigate(['/login']);
      },

      error: (err) => {
        this.error = err.error || 'Registration failed!';
        this.message = '';
      }

    });

  }
}
