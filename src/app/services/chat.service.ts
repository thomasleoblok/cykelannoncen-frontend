// src/app/services/chat.service.ts

import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, BehaviorSubject, Subject } from 'rxjs';
import * as signalR from '@microsoft/signalr';
import { AuthService } from './auth.service';
import { ChatMessage, Conversation } from '../models/chat.model';
import { ApiResponse } from './ad.service';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ChatService {
  private readonly baseUrl = environment.apiBaseUrl.replace(/\/$/, '');
  private apiUrl = `${this.baseUrl}/api/v1/chat`;
  private hubUrl = `${this.baseUrl}/hubs/chat`;
  private hubConnection?: signalR.HubConnection;
  
  // Observables for real-time updates
  private messageReceivedSubject = new Subject<ChatMessage>();
  private messageSentSubject = new Subject<ChatMessage>();
  private messageReadSubject = new Subject<number>();
  private userOnlineSubject = new Subject<number>();
  private userOfflineSubject = new Subject<number>();
  private userTypingSubject = new Subject<{userId: number, isTyping: boolean}>();
  private reconnectedSubject = new Subject<void>();
  private unreadCountSubject = new BehaviorSubject<number>(0);

  public messageReceived$ = this.messageReceivedSubject.asObservable();
  public messageSent$ = this.messageSentSubject.asObservable();
  public messageRead$ = this.messageReadSubject.asObservable();
  public userOnline$ = this.userOnlineSubject.asObservable();
  public userOffline$ = this.userOfflineSubject.asObservable();
  public userTyping$ = this.userTypingSubject.asObservable();
  public reconnected$ = this.reconnectedSubject.asObservable();
  public unreadCount$ = this.unreadCountSubject.asObservable();

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  // Check if connected
  public isConnected(): boolean {
    return this.hubConnection?.state === signalR.HubConnectionState.Connected;
  }

  // Ensure connection is ready
  public ensureConnection(): Promise<void> {
    if (this.isConnected()) {
      return Promise.resolve();
    }

    if (!this.authService.isAuthenticated()) {
      return Promise.reject('No authentication session found');
    }

    // Since token is stored in HttpOnly cookie, we just pass an empty string
    // or you could extract it if needed for cross-domain. The backend reads the cookie.
    return this.startConnection('');
  }

  // Get headers
  private getAuthHeaders(): { headers: HttpHeaders } {
    return {
      headers: new HttpHeaders({
        'Content-Type': 'application/json'
      })
    };
  }

  // SignalR Connection with timeout
  public startConnection(token: string): Promise<void> {
    // Check if already connected or connecting
    if (this.hubConnection?.state === signalR.HubConnectionState.Connected) {
      return Promise.resolve();
    }
    
    if (this.hubConnection?.state === signalR.HubConnectionState.Connecting || 
        this.hubConnection?.state === signalR.HubConnectionState.Reconnecting) {
      // Already trying to connect, wait for current attempt
      return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          this.hubConnection?.off('Connected');
          reject(new Error('Connection timeout'));
        }, 15000);

        const checkState = () => {
          if (this.hubConnection?.state === signalR.HubConnectionState.Connected) {
            clearTimeout(timeout);
            resolve();
          }
        };
        
        // This relies on events rather than polling
        this.hubConnection?.onreconnected(checkState);
      });
    }

    // Stop existing connection before creating new one
    if (this.hubConnection) {
      this.hubConnection.stop();
    }

    this.hubConnection = new signalR.HubConnectionBuilder()
      .withUrl(this.hubUrl, {
        accessTokenFactory: () => token,
        transport: signalR.HttpTransportType.WebSockets | signalR.HttpTransportType.ServerSentEvents,
        withCredentials: true
      })
      .withAutomaticReconnect([0, 2000, 5000, 10000]) // Retry intervals in ms
      .configureLogging(signalR.LogLevel.Warning) // Only show warnings and errors in production
      .build();

    this.registerSignalREvents();

    // Add connection timeout
    const connectionTimeout = new Promise<void>((_, reject) => {
      setTimeout(() => reject(new Error('Connection timeout')), 15000);
    });

    return Promise.race([
      this.hubConnection.start().then(() => {
        
        this.loadUnreadCount();
      }),
      connectionTimeout
    ]).catch(err => {
      console.error('Fejl ved forbindelse til chat:', err);
      throw new Error('Kunne ikke oprette forbindelse til chat');
    });
  }

  public stopConnection(): Promise<void> {
    if (this.hubConnection) {
      return this.hubConnection.stop();
    }
    return Promise.resolve();
  }

  private registerSignalREvents(): void {
    if (!this.hubConnection) return;

    // Fjern alle eksisterende event handlers for at undgå duplicates
    this.hubConnection.off('ReceiveMessage');
    this.hubConnection.off('MessageSent');
    this.hubConnection.off('MessageRead');
    this.hubConnection.off('UserOnline');
    this.hubConnection.off('UserOffline');
    this.hubConnection.off('UserTyping');

    // Handle reconnection events
    this.hubConnection.onreconnecting((error) => {
      console.warn('Chat forbinder igen...', error?.message);
    });

    this.hubConnection.onreconnected((connectionId) => {
      
      this.reconnectedSubject.next();
      this.loadUnreadCount();
    });

    this.hubConnection.onclose = async (error) => {
      if (error) {
        console.error('Chat forbindelse lukket:', error);
      }
      // Try to reconnect after 5 seconds if user is logged in
      if (this.authService.isAuthenticated()) {
        setTimeout(() => {
          this.startConnection('').catch(err => 
            console.error('Kunne ikke genoprette forbindelse:', err)
          );
        }, 5000);
      }
    };

    this.hubConnection.on('ReceiveMessage', (message: ChatMessage) => {
      
      this.messageReceivedSubject.next(message);
      this.loadUnreadCount(); // Update unread count
    });

    this.hubConnection.on('MessageSent', (message: ChatMessage) => {
      this.messageSentSubject.next(message);
    });

    this.hubConnection.on('MessageRead', (messageId: number) => {
      this.messageReadSubject.next(messageId);
    });

    this.hubConnection.on('UserOnline', (userId: number) => {
      this.userOnlineSubject.next(userId);
    });

    this.hubConnection.on('UserOffline', (userId: number) => {
      this.userOfflineSubject.next(userId);
    });

    this.hubConnection.on('UserTyping', (userId: number, isTyping: boolean) => {
      this.userTypingSubject.next({userId, isTyping});
    });
  }

  // Send typing indicator via SignalR
  public async sendTypingIndicator(receiverId: number, isTyping: boolean): Promise<void> {
    if (this.isConnected() && this.hubConnection) {
      try {
        await this.hubConnection.invoke('TypingIndicator', receiverId, isTyping);
      } catch (error) {
        console.error('Error sending typing indicator:', error);
      }
    }
  }

  // Send message via SignalR
  public async sendMessage(receiverId: number, messageText: string, adId?: number): Promise<void> {
    // Ensure connection is established
    await this.ensureConnection();

    if (!this.hubConnection || this.hubConnection.state !== signalR.HubConnectionState.Connected) {
      throw new Error('Failed to establish connection to chat hub');
    }

    return this.hubConnection.invoke('SendMessage', receiverId, messageText, adId);
  }

  // Mark message as read via SignalR
  public async markAsRead(messageId: number): Promise<void> {
    // Ensure connection is established
    await this.ensureConnection();

    if (!this.hubConnection || this.hubConnection.state !== signalR.HubConnectionState.Connected) {
      throw new Error('Failed to establish connection to chat hub');
    }

    await this.hubConnection.invoke('MarkAsRead', messageId);
    
    // Vent lidt for at undgå race condition med loadUnreadCount() fra ReceiveMessage
    setTimeout(() => {
      this.loadUnreadCount();
    }, 100);
  }

  // Check if a user is online
  public async isUserOnline(userId: number): Promise<boolean> {
    await this.ensureConnection();

    if (!this.hubConnection || this.hubConnection.state !== signalR.HubConnectionState.Connected) {
      return false;
    }

    try {
      return await this.hubConnection.invoke<boolean>('IsUserOnline', userId);
    } catch (error) {
      console.error('Error checking user online status:', error);
      return false;
    }
  }

  // REST API Methods
  public getConversations(): Observable<ApiResponse<Conversation[]>> {
    return this.http.get<ApiResponse<Conversation[]>>(`${this.apiUrl}/conversations`, this.getAuthHeaders());
  }

  public getMessages(otherUserId: number, adId?: number, skip: number = 0, take: number = 50): Observable<ApiResponse<ChatMessage[]>> {
    const adIdParam = adId ? `&adId=${adId}` : '';
    return this.http.get<ApiResponse<ChatMessage[]>>(`${this.apiUrl}/messages/${otherUserId}?skip=${skip}&take=${take}${adIdParam}`, this.getAuthHeaders());
  }

  public getUnreadCount(): Observable<ApiResponse<number>> {
    return this.http.get<ApiResponse<number>>(`${this.apiUrl}/unread-count`, this.getAuthHeaders());
  }

  public markConversationAsRead(otherUserId: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/mark-conversation-read/${otherUserId}`, {}, this.getAuthHeaders());
  }

  // Public metode til at genindlæse unread count (fx efter markering som læst)
  public refreshUnreadCount(): void {
    this.loadUnreadCount();
  }

  private loadUnreadCount(): void {
    this.getUnreadCount().subscribe({
      next: (response) => {
        if (response.success) {
          
          this.unreadCountSubject.next(response.data);
        }
      },
      error: (error) => console.error('Error loading unread count:', error)
    });
  }
}
