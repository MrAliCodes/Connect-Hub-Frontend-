
import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

import {
  NotificationService,
  NotificationData
} from '../../../services/notification';

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './notifications.html',
  styleUrl: './notifications.css'
})
export class Notifications implements OnInit {

  private notificationService = inject(NotificationService);
  private cdr = inject(ChangeDetectorRef);

  notifications: NotificationData[] = [];
  unreadCount = 0;
  loading = true;
  errorMessage = '';

  ngOnInit(): void {
    this.loadNotifications();
  }

  loadNotifications(): void {

    this.loading = true;
    this.errorMessage = '';

    this.notificationService.getNotifications().subscribe({

      next: (data: NotificationData[]) => {

        this.notifications = Array.isArray(data) ? data : [];

        this.updateUnreadCount();

        this.loading = false;

        // Angular ko screen update karne ke liye notify karo
        this.cdr.markForCheck();

        console.log('Notifications Loaded:', this.notifications);

      },

      error: (error: unknown) => {

        console.error('Notification Loading Error:', error);

        this.errorMessage =
          'Unable to load notifications. Please try again.';

        this.loading = false;

        this.cdr.markForCheck();

      }

    });

  }

  updateUnreadCount(): void {

    this.unreadCount = this.notifications.filter(
      notification => !notification.isRead
    ).length;

  }

  getIcon(type: string): string {

    switch (type?.toLowerCase()) {

      case 'like':
        return '❤️';

      case 'comment':
        return '💬';

      case 'follow':
        return '👤';

      case 'message':
        return '✉️';

      default:
        return '🔔';

    }

  }

  markAsRead(notification: NotificationData): void {

    if (notification.isRead) {
      return;
    }

    this.notificationService.markAsRead(notification.id).subscribe({

      next: () => {

        notification.isRead = true;

        this.updateUnreadCount();

        this.cdr.markForCheck();

      },

      error: (error: unknown) => {

        console.error('Mark Read Error:', error);

      }

    });

  }

  markAllAsRead(): void {

    if (this.unreadCount === 0) {
      return;
    }

    this.notificationService.markAllAsRead().subscribe({

      next: () => {

        this.notifications.forEach(notification => {
          notification.isRead = true;
        });

        this.updateUnreadCount();

        this.cdr.markForCheck();

      },

      error: (error: unknown) => {

        console.error('Mark All Read Error:', error);

      }

    });

  }

  trackById(
    index: number,
    notification: NotificationData
  ): number {

    return notification.id;

  }

}
