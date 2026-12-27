// src/app/models/search-params.model.ts

export interface SearchParams {
    query?: string;
    minPrice?: number;
    maxPrice?: number;
    type?: string; // e.g., Mountain, Road
    location?: string;
  }
  