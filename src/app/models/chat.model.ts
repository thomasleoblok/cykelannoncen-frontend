// src/app/models/chat.model.ts

export interface ChatMessage {
  messageId?: number;
  senderId: number;
  receiverId: number;
  messageText: string;
  adId?: number;
  sentAt: Date;
  isRead: boolean;
  readAt?: Date;
  sender?: {
    userId: number;
    firstName: string;
    lastName: string;
  };
  receiver?: {
    userId: number;
    firstName: string;
    lastName: string;
  };
}

export interface Conversation {
  userId: number;
  firstName: string;
  lastName: string;
  lastMessage: string;
  lastMessageDate: Date;
  unreadCount: number;
}
