// src/app/models/ad.model.ts

import { Bike } from "./bike.model";
import { User } from "./user.model";

export interface Ad {
    adId: number;
    id?: number; // Alias for adId (for backward compatibility)
    bikeId: number;
    userId: number;
    price: number;
    city: string;
    imageUrl: string;
    imageUrls?: string[];

    slug?: string;
    metaTitle?: string;
    metaDescription?: string;

    // Ad Type and Pricing
    adType: string; // 'Basic', 'Quick', or 'Premium'
    adPrice: number;
    expiresAt?: Date;
    isBoosted?: boolean;
    isFeatured: boolean;
    hasHighlightedBadge: boolean;
    maxImages: number;
    
    // Status
    status: AdStatus;
    createdAt: Date;
    updatedAt: Date;
    
    // Related data
    bike: Bike;
    user: User;
    
    // Computed property
    isActive?: boolean; // Computed from status === AdStatus.Active
}

export class AdClass implements Ad {
    adId: number;
    bikeId: number;
    userId: number;
    price: number;
    city: string;
    imageUrl: string;
    imageUrls?: string[];
    slug?: string;
    metaTitle?: string;
    metaDescription?: string;
    adType: string;
    adPrice: number;
    expiresAt?: Date;
    isFeatured: boolean;
    hasHighlightedBadge: boolean;
    maxImages: number;
    status: AdStatus;
    createdAt: Date;
    updatedAt: Date;
    bike: Bike;
    user: User;

    constructor(data: Partial<Ad>) {
        this.adId = data.adId || 0;
        this.bikeId = data.bikeId || 0;
        this.userId = data.userId || 0;
        this.price = data.price || 0;
        this.city = data.city || '';
        this.imageUrl = data.imageUrl || '';
        this.imageUrls = data.imageUrls || [];
        this.adType = data.adType || 'Basic';
        this.adPrice = data.adPrice || 0;
        this.expiresAt = data.expiresAt;
        this.isFeatured = data.isFeatured || false;
        this.hasHighlightedBadge = data.hasHighlightedBadge || false;
        this.maxImages = data.maxImages || 3;
        this.status = data.status || AdStatus.Active;
        this.createdAt = data.createdAt || new Date();
        this.updatedAt = data.updatedAt || new Date();
        this.bike = data.bike!;
        this.user = data.user!;
    }
}

export enum AdType {
    Basic = 0,
    Quick = 1,
    Premium = 2
}

export enum AdStatus {
    Active = 0,
    Inactive = 1,
    Sold = 2
}
  