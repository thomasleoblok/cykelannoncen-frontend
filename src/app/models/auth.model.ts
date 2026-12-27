// src/app/models/auth.model.ts

/**
 * User DTO matching backend UserDto
 */
export interface UserDto {
  userId: number;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  city: string;
  createdAt: Date;
  emailVerified: boolean;
  lastLoginAt?: Date;
  role?: string;
}

/**
 * Login request matching backend LoginRequest
 */
export interface LoginRequest {
  email: string;
  password: string;
}

/**
 * Login response matching backend LoginResponseDto
 */
export interface LoginResponse {
  token: string;
  user: UserDto;
}

/**
 * User creation request matching backend UserCreateRequestDto
 */
export interface UserCreateRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phoneNumber?: string;
  city: string;
}

/**
 * User update request matching backend UserUpdateRequestDto
 */
export interface UserUpdateRequest {
  firstName?: string;
  lastName?: string;
  email?: string;
  phoneNumber?: string;
  city?: string;
}
