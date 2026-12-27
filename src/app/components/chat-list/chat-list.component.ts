// src/app/components/chat-list/chat-list.component.ts

import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { SharedModule } from '../../shared.module';
import { ChatService } from '../../services/chat.service';
import { AuthService } from '../../services/auth.service';
import { Conversation } from '../../models/chat.model';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

@Component({
  selector: 'app-chat-list',
  standalone: true,
  imports: [SharedModule, MatProgressSpinnerModule],
  templateUrl: './chat-list.component.html',
  styleUrl: './chat-list.component.scss'
})
export class ChatListComponent implements OnInit, OnDestroy {
  conversations: Conversation[] = [];
  loading: boolean = true;
  errorMessage: string = '';
  private destroy$ = new Subject<void>();

  constructor(
    private chatService: ChatService,
    private router: Router,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    // Check if user is logged in
    
    if (!this.authService.isAuthenticated()) {
      // User is not logged in, redirect to login
      this.errorMessage = 'Du skal være logget ind for at se dine beskeder';
      this.loading = false;
      setTimeout(() => {
        this.router.navigate(['/login']);
      }, 2000);
      return;
    }

    this.loadConversations();
    
    // Listen for new messages to update conversation list
    this.chatService.messageReceived$
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.loadConversations();
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadConversations(): void {
    this.chatService.getConversations().subscribe({
      next: (response) => {
        if (response.success) {
          this.conversations = response.data;
          this.errorMessage = '';
        }
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading conversations:', error);
        if (error.status === 401) {
          this.errorMessage = 'Din session er udløbet. Log venligst ind igen.';
          setTimeout(() => {
            this.router.navigate(['/login']);
          }, 2000);
        } else {
          this.errorMessage = 'Kunne ikke indlæse beskeder. Prøv igen senere.';
        }
        this.loading = false;
      }
    });
  }

  openChat(userId: number, firstName: string, lastName: string): void {
    this.router.navigate(['/chat', userId], { 
      state: { firstName, lastName } 
    });
  }
}
