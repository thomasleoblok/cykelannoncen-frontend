// src/app/components/chat-window/chat-window.component.ts

import { Component, OnInit, OnDestroy, ViewChild, ElementRef, AfterViewChecked, Pipe, PipeTransform } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { SharedModule } from '../../shared.module';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSnackBarModule, MatSnackBar } from '@angular/material/snack-bar';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ChatService } from '../../services/chat.service';
import { AuthService } from '../../services/auth.service';
import { UserService } from '../../services/user.service';
import { ChatMessage } from '../../models/chat.model';

@Pipe({
  name: 'linkify',
  standalone: true
})
export class LinkifyPipe implements PipeTransform {
  constructor(private sanitizer: DomSanitizer) {}

  transform(text: string | undefined): SafeHtml {
    if (!text) return '';
    
    // URL regex matches http, https, ftp, and www.
    const urlRegex = /(https?:\/\/[^\s]+)|(www\.[^\s]+)/gi;
    
    // Replace URLs with target="_blank" tags
    const linkified = text.replace(urlRegex, (url) => {
      let href = url;
      if (!href.match('^https?://')) {
        href = 'http://' + href;
      }
      return `<a href="${href}" target="_blank" rel="noopener noreferrer" class="chat-link">${url}</a>`;
    });
    
    // Because we use innerHTML we need to bypass security locally, 
    // but ONLY because we just regex-replaced safe links. 
    // In a fully secure setup you'd encode HTML entities first, then run linkify.
    const encoded = this.escapeHtml(text).replace(urlRegex, (url) => {
      let href = url;
      if (!href.match('^https?://')) {
        href = 'http://' + href;
      }
      return `<a href="${href}" target="_blank" rel="noopener noreferrer" class="chat-link">${url}</a>`;
    });
    return this.sanitizer.bypassSecurityTrustHtml(encoded);
  }

  private escapeHtml(unsafe: string): string {
    return unsafe
         .replace(/&/g, "&amp;")
         .replace(/</g, "&lt;")
         .replace(/>/g, "&gt;")
         .replace(/"/g, "&quot;")
         .replace(/'/g, "&#039;")
         .replace(/\n/g, "<br>");
  }
}

@Component({
  selector: 'app-chat-window',
  standalone: true,
  imports: [SharedModule, MatProgressSpinnerModule, MatTooltipModule, FormsModule, MatSnackBarModule, LinkifyPipe],
  templateUrl: './chat-window.component.html',
  styleUrl: './chat-window.component.scss'
})
export class ChatWindowComponent implements OnInit, OnDestroy, AfterViewChecked {
  @ViewChild('messagesContainer') private messagesContainer?: ElementRef;

  otherUserId: number = 0;
  otherFirstName: string = '';
  otherLastName: string = '';
  adId?: number;
  adTitle: string = '';
  currentUserId: number = 0;
  messages: ChatMessage[] = [];
  newMessage: string = '';
  loadingMessages: boolean = true;
  sending: boolean = false;
  isUserOnline: boolean = false;
  connectionError: string = '';
  showContactInfo: boolean = false;
  contactInfo: { email: string; phone?: string } | null = null;
  
  isOtherUserTyping: boolean = false;
  private typingTimeout: any;
  private lastTypingSentTime: number = 0;
  
  private lastSendTime: number = 0;
  private readonly SEND_COOLDOWN_MS = 500; // Prevent spam
  private shouldScrollToBottom: boolean = false;
  private destroy$ = new Subject<void>();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private chatService: ChatService,
    private authService: AuthService,
    private userService: UserService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    // Check if user is logged in
    if (!this.authService.isAuthenticated()) {
      // User is not logged in, redirect to login
      this.connectionError = 'Du skal være logget ind for at bruge chat funktionen';
      this.loadingMessages = false;
      setTimeout(() => {
        this.router.navigate(['/login']);
      }, 2000);
      return;
    }

    // Get other user ID and adId from route
    this.otherUserId = +(this.route.snapshot.paramMap.get('userId') ?? 0);
    const adIdParam = this.route.snapshot.paramMap.get('adId');
    this.adId = adIdParam ? +adIdParam : undefined;
    
    // Get name and ad info from navigation state or use fallback
    const navigation = this.router.getCurrentNavigation();
    this.otherFirstName = navigation?.extras?.state?.['firstName'] || '';
    this.otherLastName = navigation?.extras?.state?.['lastName'] || '';
    this.adTitle = navigation?.extras?.state?.['adTitle'] || '';

    // If name was not passed via navigation state, fetch it from the API
    if (!this.otherFirstName && this.otherUserId > 0) {
      this.userService.getUser(this.otherUserId).subscribe({
        next: (response) => {
          if (response?.data) {
            this.otherFirstName = response.data.firstName ?? '';
            this.otherLastName = response.data.lastName ?? '';
          }
        },
        error: () => { /* silently ignore — header will stay empty */ }
      });
    }
    
    // If adId is in state but not in route, use it
    if (!this.adId && navigation?.extras?.state?.['adId']) {
      this.adId = navigation.extras.state['adId'];
    }

    // Get current user ID
    this.currentUserId = this.authService.getLoggedInUserId() || 0;

    if (this.otherUserId > 0) {
      this.subscribeToMessages();
      this.ensureChatConnection().then(() => {
        this.loadMessages();
        this.checkInitialOnlineStatus();
        this.markConversationAsRead();
      });
    } else {
      this.router.navigate(['/messages']);
    }
  }

  ensureChatConnection(): Promise<void> {
    return this.chatService.ensureConnection()
      .then(() => {
        
        this.connectionError = ''; // Clear any previous errors
      })
      .catch((error) => {
        console.error('Chat forbindelse fejlede:', error);
        this.connectionError = 'Kunne ikke oprette forbindelse til chat. Prøv at genindlæse siden.';
        throw error; // Re-throw so caller knows it failed
      });
  }

  checkInitialOnlineStatus(): void {
    if (this.otherUserId > 0) {
      this.chatService.isUserOnline(this.otherUserId)
        .then((isOnline) => {
          this.isUserOnline = isOnline;
        })
        .catch((error) => {
          console.error('Fejl ved tjek af online status:', error);
          this.isUserOnline = false; // Default to offline on error
        });
    }
  }

  ngAfterViewChecked(): void {
    if (this.shouldScrollToBottom) {
      this.scrollToBottom();
      this.shouldScrollToBottom = false;
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadMessages(): void {
    this.chatService.getMessages(this.otherUserId, this.adId).subscribe({
      next: (response) => {
        if (response.success) {
          this.messages = response.data;
          this.shouldScrollToBottom = true;
        }
        this.loadingMessages = false;
      },
      error: (error) => {
        console.error('Error loading messages:', error);
        this.loadingMessages = false;
      }
    });
  }

  subscribeToMessages(): void {
    // Listen for incoming messages
    this.chatService.messageReceived$
      .pipe(takeUntil(this.destroy$))
      .subscribe((message) => {
        const isForThisAd = !this.adId || message.adId === this.adId;
        if (message.senderId === this.otherUserId && isForThisAd) {
          this.messages.push(message);
          this.shouldScrollToBottom = true;
          
          // Mark as read
          // OBS: Kalder IKKE refreshUnreadCount her fordi ReceiveMessage event
          // allerede har kaldt loadUnreadCount(), og vi vil undgå race conditions
          if (message.messageId) {
            this.chatService.markAsRead(message.messageId)
              .catch(err => console.error('Kunne ikke markere som læst:', err));
          }
        }
      });

    // Listen for sent message confirmations
    this.chatService.messageSent$
      .pipe(takeUntil(this.destroy$))
      .subscribe((message) => {
        const isForThisAd = !this.adId || message.adId === this.adId;
        if (message.receiverId === this.otherUserId && isForThisAd) {
          this.messages.push(message);
          this.shouldScrollToBottom = true;
        }
      });

    // Listen for message read confirmations
    this.chatService.messageRead$
      .pipe(takeUntil(this.destroy$))
      .subscribe((messageId) => {
        const message = this.messages.find(m => m.messageId === messageId);
        if (message) {
          message.isRead = true;
          message.readAt = new Date();
        }
      });

    // Listen for user online/offline status
    this.chatService.userOnline$
      .pipe(takeUntil(this.destroy$))
      .subscribe((userId) => {
        if (userId === this.otherUserId) {
          this.isUserOnline = true;
        }
      });

    this.chatService.userOffline$
      .pipe(takeUntil(this.destroy$))
      .subscribe((userId) => {
        if (userId === this.otherUserId) {
          this.isUserOnline = false;
        }
      });

    // Listen for typing indicator
    this.chatService.userTyping$
      .pipe(takeUntil(this.destroy$))
      .subscribe(({userId, isTyping}) => {
        if (userId === this.otherUserId) {
          this.isOtherUserTyping = isTyping;
          if (isTyping) {
            this.shouldScrollToBottom = true;
            // Clear any existing timeout
            if (this.typingTimeout) {
              clearTimeout(this.typingTimeout);
            }
            // Auto hide after 3 seconds
            this.typingTimeout = setTimeout(() => {
              this.isOtherUserTyping = false;
            }, 3000);
          }
        }
      });

    // Listen for reconnection and recheck online status
    this.chatService.reconnected$
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.checkInitialOnlineStatus();
        this.loadMessages(); // Reload messages after reconnection
      });
  }

  sendMessage(): void {
    if (!this.newMessage.trim() || this.sending) {
      return;
    }

    // Prevent message spam
    const now = Date.now();
    if (now - this.lastSendTime < this.SEND_COOLDOWN_MS) {
      this.connectionError = 'Vent venligst et øjeblik før du sender igen';
      setTimeout(() => this.connectionError = '', 2000);
      return;
    }
    this.lastSendTime = now;

    // Validate message length
    if (this.newMessage.length > 1000) {
      this.connectionError = 'Beskeden er for lang (max 1000 tegn)';
      return;
    }

    this.sending = true;
    const messageText = this.newMessage.trim();
    
    // Clear input immediately for better UX
    this.newMessage = '';

    this.chatService.sendMessage(this.otherUserId, messageText, this.adId)
      .then(() => {
        this.sending = false;
        this.connectionError = '';
      })
      .catch((error) => {
        console.error('Fejl ved afsendelse af besked:', error);
        const errorMsg = error?.message || error?.toString() || '';
        if (errorMsg.includes('for lang')) {
          this.connectionError = 'Beskeden er for lang';
        } else if (errorMsg.includes('timeout')) {
          this.connectionError = 'Forbindelses timeout - prøv igen';
        } else {
          this.connectionError = 'Kunne ikke sende besked. Tjekker forbindelse...';
        }
        this.sending = false;
        this.newMessage = messageText; // Restore message
        
        // Try to reconnect
        this.ensureChatConnection().catch(() => {
          this.connectionError = 'Ingen forbindelse. Genindlæs siden.';
        });
      });
  }

  markConversationAsRead(): void {
    this.chatService.markConversationAsRead(this.otherUserId).subscribe({
      next: () => {
        // Opdater unread count i navbar efter beskeder er markeret som læst
        this.chatService.refreshUnreadCount();
      },
      error: (error) => console.error('Error marking conversation as read:', error)
    });
  }

  goBack(): void {
    this.router.navigate(['/messages']);
  }

  retryConnection(): void {
    this.connectionError = 'Opretter forbindelse...';
    this.ensureChatConnection()
      .then(() => {
        this.connectionError = '';
        this.checkInitialOnlineStatus();
        this.loadMessages();
      })
      .catch(() => {
        this.connectionError = 'Kunne ikke oprette forbindelse. Prøv at genindlæse siden.';
      });
  }

  private scrollToBottom(): void {
    if (this.messagesContainer) {
      try {
        this.messagesContainer.nativeElement.scrollTop = 
          this.messagesContainer.nativeElement.scrollHeight;
      } catch (err) {
        console.error('Scroll to bottom failed:', err);
      }
    }
  }

  toggleContactInfo(): void {
    if (!this.showContactInfo) {
      // Load contact info when showing
      this.loadContactInfo();
    } else {
      // Hide contact info
      this.contactInfo = null;
    }
    this.showContactInfo = !this.showContactInfo;
  }

  private loadContactInfo(): void {
    if (this.otherUserId > 0) {
      this.userService.getUserContactInfo(this.otherUserId).subscribe({
        next: (response) => {
          if (response?.success && response.data) {
            this.contactInfo = {
              email: response.data.email,
              phone: response.data.phoneNumber
            };
          }
        },
        error: (error) => {
          console.error('Error loading contact info:', error);
          this.contactInfo = null;
        }
      });
    }
  }

  copyToClipboard(text: string): void {
    navigator.clipboard.writeText(text).then(() => {
      this.snackBar.open('Kopieret til udklipsholder', 'Luk', {
        duration: 3000,
        horizontalPosition: 'center',
        verticalPosition: 'bottom',
        panelClass: ['success-snackbar']
      });
      console.log('Copied to clipboard:', text);
    }).catch(err => {
      this.snackBar.open('Kunne ikke kopiere teksten', 'Luk', { duration: 3000 });
      console.error('Failed to copy:', err);
    });
  }

  onTyping(): void {
    const now = Date.now();
    // Only send typing indicator every 2 seconds at most
    if (now - this.lastTypingSentTime > 2000) {
      this.lastTypingSentTime = now;
      this.chatService.sendTypingIndicator(this.otherUserId, true);
    }
  }

  isNewDay(index: number): boolean {
    if (index === 0) return true;
    
    const currentDate = new Date(this.messages[index].sentAt);
    const prevDate = new Date(this.messages[index - 1].sentAt);
    
    return currentDate.getFullYear() !== prevDate.getFullYear() ||
           currentDate.getMonth() !== prevDate.getMonth() ||
           currentDate.getDate() !== prevDate.getDate();
  }
}
