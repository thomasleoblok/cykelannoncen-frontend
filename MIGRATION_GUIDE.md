# Frontend Migration Guide - Ad Type System

## Oversigt
Backend API er blevet opdateret med et nyt annoncetype-system (Basic, Quick, Premium) med prissætning, billede-begrænsninger og udløbsdatoer.

## Ændringer i Frontend

### 1. Ad Model (`src/app/models/ad.model.ts`)

#### Nye felter:
```typescript
interface Ad {
  // Gamle felter er blevet omdøbt:
  adId: number;        // Tidligere: id
  bikeId: number;
  userId: number;
  price: number;       // Cykelens pris
  city: string;
  imageUrl: string;
  
  // NYE FELTER:
  adType: string;              // 'Basic', 'Quick', eller 'Premium'
  adPrice: number;             // Prisen for selve annoncen (20kr, 49kr, 99kr)
  expiresAt?: Date;            // Hvornår annoncen udløber
  isFeatured: boolean;         // Om annoncen er fremhævet
  hasHighlightedBadge: boolean;// Om annoncen har badge
  maxImages: number;           // Max antal billeder (3, 4, eller 5)
  status: AdStatus;            // Active, Inactive, Sold
  
  // Related data:
  bike: Bike;
  user: User;                  // Ny: bruger-info inkluderet
}
```

#### Nye enums:
```typescript
enum AdType {
  Basic = 0,      // 20kr, 3 billeder, 30 dage
  Quick = 1,      // 49kr, 4 billeder, 45 dage
  Premium = 2     // 99kr, 5 billeder, 60 dage
}

enum AdStatus {
  Active = 0,
  Inactive = 1,
  Sold = 2
}
```

### 2. Ad Service (`src/app/services/ad.service.ts`)

#### API Struktur
Alle endpoints bruger nu `/api/v1` prefix:
- Base URL: `http://localhost:5000/api/v1`

#### Nye/Opdaterede Endpoints:

**Basis CRUD:**
```typescript
// GET alle annoncer med filtering og pagination
getAds(params?: {
  searchTerm?: string;
  city?: string;
  minPrice?: number;
  maxPrice?: number;
  brand?: string;
  model?: string;
  status?: string;
  pageNumber?: number;
  pageSize?: number;
}): Observable<ApiResponse<PagedResponse<Ad>>>

// GET specifik annonce
getAd(id: number): Observable<ApiResponse<Ad>>

// GET egne annoncer (kræver login)
getMyAds(): Observable<ApiResponse<Ad[]>>

// GET brugerens annoncer
getUserAds(userId: number): Observable<ApiResponse<Ad[]>>

// POST ny annonce (kræver login)
createAd(adData: any): Observable<ApiResponse<Ad>>

// PUT opdater annonce (kræver login)
updateAd(id: number, adData: any): Observable<ApiResponse<Ad>>

// DELETE slet annonce (kræver login)
deleteAd(id: number): Observable<ApiResponse<any>>
```

**Status Management:**
```typescript
// POST aktiver annonce (kræver login)
activateAd(id: number): Observable<ApiResponse<Ad>>

// POST deaktiver annonce (kræver login)
deactivateAd(id: number): Observable<ApiResponse<Ad>>
```

**Nye Ad Type Features:**
```typescript
// POST forny annonce - forlænger udløbsdato (kræver betaling og login)
renewAd(id: number): Observable<ApiResponse<Ad>>

// POST opgrader annonce til højere tier (kræver betaling og login)
upgradeAd(id: number, newType: AdType): Observable<ApiResponse<Ad>>

// POST process payment (mock endpoint)
processPayment(adId: number, paymentData: any): Observable<ApiResponse<any>>

// GET alle annoncetype med features og priser
getAdTypes(): Observable<AdTypeInfo[]>

// GET features for specifik annoncetype
getAdTypeFeatures(adType: AdType): Observable<{ type: string; features: AdTypeFeatures }>

// GET fremhævede annoncer (kun Premium og Quick)
getFeaturedAds(): Observable<Ad[]>
```

#### Response Struktur
Alle API responses er wrapped i en standard struktur:

```typescript
interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

interface PagedResponse<T> {
  data: T[];
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  totalCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}
```

### 3. Ad Type Features

Hver annoncetype har forskellige features:

```typescript
interface AdTypeFeatures {
  maxImages: number;           // Antal billeder
  listingDays: number;         // Antal dage annoncen er aktiv
  price: number;               // Pris i DKK
  isFeatured: boolean;         // Fremhævet på forsiden
  highlightedBadge: string;    // Badge tekst
  searchPriority: number;      // Søgeprioritet (0, 10, 20)
  refreshesPerWeek: number;    // Opdateringer per uge
  socialMediaPromotion: boolean; // Social media promotion
}
```

**Basic** (20kr):
- 3 billeder
- 30 dages varighed
- Standard visning

**Quick** (49kr):
- 4 billeder
- 45 dages varighed
- Fremhævet med "Hurtig Handel" badge
- +10 søgeprioritet

**Premium** (99kr):
- 5 billeder
- 60 dages varighed
- Top-fremhævet med "Premium" badge
- +20 søgeprioritet
- Social media promotion

## Migrationsguide for Komponenter

### Eksempel: Opdatering af Ad List Component

**Før:**
```typescript
this.adService.getAds().subscribe(ads => {
  this.ads = ads;
});
```

**Efter:**
```typescript
this.adService.getAds({
  pageNumber: 1,
  pageSize: 20,
  status: 'Active'
}).subscribe(response => {
  if (response.success) {
    this.ads = response.data.data;
    this.totalPages = response.data.totalPages;
    this.totalCount = response.data.totalCount;
  }
});
```

### Eksempel: Visning af Ad Type Badge

```typescript
<div class="ad-card" *ngFor="let ad of ads">
  <span class="badge" *ngIf="ad.hasHighlightedBadge" 
        [class.premium]="ad.adType === 'Premium'"
        [class.quick]="ad.adType === 'Quick'">
    {{ ad.adType }}
  </span>
  
  <p>Pris: {{ ad.price }} kr</p>
  <p>Annoncetype: {{ ad.adType }} ({{ ad.adPrice }} kr)</p>
  <p *ngIf="ad.expiresAt">Udløber: {{ ad.expiresAt | date:'short' }}</p>
  <p>Billeder: {{ ad.imageUrl ? 1 : 0 }} / {{ ad.maxImages }}</p>
</div>
```

### Eksempel: Opret ny annonce med ad type

```typescript
createAd() {
  const adData = {
    bikeId: this.bikeId,
    price: this.price,
    city: this.city,
    imageUrl: this.imageUrl,
    adType: 'Basic' // eller 'Quick', 'Premium'
  };
  
  this.adService.createAd(adData).subscribe(response => {
    if (response.success) {
      console.log('Annonce oprettet:', response.data);
      console.log(`Pris: ${response.data.adPrice}kr`);
      console.log(`Udløber: ${response.data.expiresAt}`);
    }
  });
}
```

### Eksempel: Forny annonce

```typescript
renewAd(adId: number) {
  this.adService.renewAd(adId).subscribe(response => {
    if (response.success) {
      alert(`Annonce fornyet! Ny udløbsdato: ${response.data.expiresAt}`);
    }
  });
}
```

### Eksempel: Opgrader annonce

```typescript
upgradeAd(adId: number) {
  this.adService.upgradeAd(adId, AdType.Premium).subscribe(response => {
    if (response.success) {
      alert(`Annonce opgraderet til ${response.data.adType}!`);
    }
  }, error => {
    if (error.status === 400) {
      alert('Kan kun opgradere til højere tier');
    }
  });
}
```

### Eksempel: Vis featured ads på forsiden

```typescript
ngOnInit() {
  this.adService.getFeaturedAds().subscribe(ads => {
    this.featuredAds = ads;
  });
}
```

## Ting der skal opdateres i eksisterende komponenter:

1. **Ad List/Grid komponenter:**
   - Opdater til at bruge `response.data.data` structure
   - Implementer pagination med `totalPages`, `hasNextPage`, etc.
   - Vis ad type badges
   - Vis udløbsdato

2. **Ad Detail komponenter:**
   - Vis ad type information
   - Vis antal billeder vs. max billeder
   - Vis udløbsdato
   - Tilføj "Forny" knap hvis annonce snart udløber
   - Tilføj "Opgrader" knap

3. **Create/Edit Ad komponenter:**
   - Tilføj ad type selector
   - Vis pris for hver type
   - Implementer billedebegrænsninger baseret på valgt type
   - Vis beregnet udløbsdato

4. **My Ads komponenter:**
   - Vis status (Active/Inactive/Sold)
   - Tilføj "Aktiver"/"Deaktiver" knapper
   - Tilføj "Forny" knap for udløbne/næsten udløbne annoncer
   - Tilføj "Opgrader" knap

## Breaking Changes

⚠️ **VIGTIGT: Disse ændringer vil bryde eksisterende kode:**

1. `id` → `adId` (property renamed)
2. `type` fjernet (brugte QUICK_SALE/PREMIUM enum)
3. `adType` tilføjet (string: 'Basic', 'Quick', 'Premium')
4. Alle API responses er nu wrapped i `ApiResponse<T>` struktur
5. API base URL ændret fra `/api` til `/api/v1`
6. `searchActiveAds()` metode er fjernet - brug `getAds()` med params i stedet

## Test Checklist

- [ ] Test getAds med forskellige filter parametre
- [ ] Test pagination (pageNumber, pageSize)
- [ ] Test create ad med forskellige ad types
- [ ] Test upload af billeder med billedebegrænsninger
- [ ] Test renew ad funktionalitet
- [ ] Test upgrade ad funktionalitet
- [ ] Test featured ads visning
- [ ] Test ad expiration visning
- [ ] Test status changes (activate/deactivate)
- [ ] Test at gamle endpoints ikke virker længere

## Næste Skridt

1. Opdater alle komponenter der bruger AdService
2. Opdater HTML templates til at vise nye felter
3. Implementer UI for ad type selection
4. Implementer payment flow (når Stripe/MobilePay er klar)
5. Test alle flows grundigt

## Kontakt Backend

Backend kører på: `http://localhost:5000`
Swagger dokumentation: `http://localhost:5000/swagger`
