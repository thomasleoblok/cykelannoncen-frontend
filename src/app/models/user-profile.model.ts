// src/app/models/user-profile.model.ts

export interface UserProfile {
    id: number;
    userId: number;  // Reference to the User
    fullName: string;
    bio?: string;
    profilePictureUrl?: string;
  }
  