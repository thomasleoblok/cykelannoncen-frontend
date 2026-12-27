# Shared Library Documentation

## 📁 Struktur

```
src/app/shared/
├── enums/
│   ├── bike-type.enum.ts       # Cykeltyper (Race, Gravel, MTB, etc.)
│   ├── ad-type.enum.ts         # Annoncetyper (Basic, Quick, Premium)
│   ├── ad-status.enum.ts       # Annoncestatus (Active, Inactive, Sold)
│   └── condition.enum.ts       # Cykelstand (1-5)
├── constants/
│   ├── bike.constants.ts       # Dropdown options og validering for cykler
│   └── ad.constants.ts         # Annonce konfiguration med priser og features
└── index.ts                    # Barrel export - importér herfra
```

## 🚀 Hvordan bruges det?

### Import i TypeScript

```typescript
// Import alt på én gang via barrel export
import { 
  BikeType, 
  BikeTypeLabels,
  BIKE_TYPE_OPTIONS,
  BIKE_CONDITION_OPTIONS,
  AD_TYPE_CONFIGS,
  STANDARD_AD_CONFIG,
  QUICK_SALE_AD_CONFIG,
  PREMIUM_AD_CONFIG,
  getAdTypeForBackend
} from '@shared';
```

**Bemærk:** `@shared` er et path alias defineret i `tsconfig.json`. Alternativt kan du bruge relative paths.

### Brug i Component

#### Eksempel 1: Dropdown med cykeltyper

```typescript
// Component TypeScript
export class MyComponent {
  readonly bikeTypeOptions = BIKE_TYPE_OPTIONS;
  readonly bikeConditionOptions = BIKE_CONDITION_OPTIONS;
}
```

```html
<!-- Component HTML -->
<mat-select formControlName="type">
  <mat-option *ngFor="let option of bikeTypeOptions" [value]="option.value">
    {{ option.label }}
  </mat-option>
</mat-select>

<mat-select formControlName="condition">
  <mat-option *ngFor="let option of bikeConditionOptions" [value]="option.value">
    {{ option.label }}
  </mat-option>
</mat-select>
```

#### Eksempel 2: Brug annonce konfiguration

```typescript
export class AdCreateComponent {
  readonly quickSaleConfig = QUICK_SALE_AD_CONFIG;
  readonly premiumConfig = PREMIUM_AD_CONFIG;
}
```

```html
<div class="price">{{ quickSaleConfig.price }} kr</div>
<div class="sale-price">{{ quickSaleConfig.salePrice }} kr</div>
<div>Maks {{ quickSaleConfig.maxImages }} billeder</div>
<div>Synlig i {{ quickSaleConfig.durationDays }} dage</div>
```

#### Eksempel 3: Konverter enum til backend format

```typescript
// Frontend key -> Backend enum
const backendAdType = getAdTypeForBackend('quickSale'); // Returns: 'Quick'
const backendAdType2 = getAdTypeForBackend('premium');  // Returns: 'Premium'
```

## 📋 Tilgængelige Enums

### BikeType
```typescript
enum BikeType {
  Race = 0,
  Gravel = 1,
  MTB = 2,
  El = 3,
  Hybrid = 4,
  City = 5
}
```

### AdType
```typescript
enum AdType {
  Basic = 0,    // Standard annonce
  Quick = 1,    // Hurtigt salg
  Premium = 2   // Premium
}
```

### AdStatus
```typescript
enum AdStatus {
  Active = 0,
  Inactive = 1,
  Sold = 2
}
```

### BikeCondition
```typescript
enum BikeCondition {
  VeryWorn = 1,      // Meget slidt
  WellUsed = 2,      // Velbrugt
  GoodCondition = 3, // God stand
  AlmostNew = 4,     // Næsten ubrugt
  BrandNew = 5       // Fabriksny
}
```

## 🔧 Konstanter

### Annonce Konfiguration (AD_TYPE_CONFIGS)

**VIGTIGT:** Dette er **SINGLE SOURCE OF TRUTH** for alle annonce priser og features.

```typescript
interface AdTypeConfig {
  type: AdType;           // Enum værdi
  key: string;            // Frontend nøgle ('standard', 'quickSale', 'premium')
  label: string;          // Dansk navn
  description: string;    // Beskrivelse til UI
  price: number;          // Normal pris (DKK)
  salePrice: number;      // Tilbudspris (DKK)
  maxImages: number;      // Max. antal billeder
  durationDays: number;   // Hvor længe annoncen er synlig
  isFeatured: boolean;    // Vises på forsiden
  hasHighlight: boolean;  // Har farvet badge
}
```

**Eksempel:**
```typescript
const config = QUICK_SALE_AD_CONFIG;
// {
//   type: AdType.Quick,
//   key: 'quickSale',
//   label: 'Hurtigt salg',
//   description: 'Hurtigere salg med ekstra synlighed',
//   price: 35,
//   salePrice: 20,
//   maxImages: 4,
//   durationDays: 30,
//   isFeatured: true,
//   hasHighlight: false
// }
```

### Validerings Konstanter

```typescript
BIKE_YEAR_MIN = 1900
BIKE_YEAR_MAX = 2030
BIKE_DESCRIPTION_MIN_LENGTH = 20
BIKE_DESCRIPTION_MAX_LENGTH = 500
```

**Brug i FormBuilder:**
```typescript
this.form = this.fb.group({
  year: ['', [
    Validators.required, 
    Validators.min(BIKE_YEAR_MIN), 
    Validators.max(BIKE_YEAR_MAX)
  ]],
  description: ['', [
    Validators.required,
    Validators.minLength(BIKE_DESCRIPTION_MIN_LENGTH),
    Validators.maxLength(BIKE_DESCRIPTION_MAX_LENGTH)
  ]]
});
```

## ✅ Fordele ved Shared Library

### ✨ Single Source of Truth
- **Før:** Priser hardcodet 10+ steder (components, HTML, services)
- **Nu:** Opdater én fil (`ad.constants.ts`) og alle steder opdateres automatisk

### 🔒 Type Safety
- **Før:** `value="Race"` som string (fejl ved stavefejl)
- **Nu:** `[value]="BikeType.Race"` med TypeScript enum (compile-time validering)

### 🎯 Backend Sync
- Enums matcher **eksakt** backend C# enums
- Kommentarer i koden viser backend stier
- Warnings hvis værdier ikke matcher

### 📝 Lettere Vedligeholdelse
- **Ændre pris:** Redigér `AD_TYPE_CONFIGS` → færdig
- **Tilføj cykeltype:** Tilføj i `bike-type.enum.ts` + `BIKE_TYPE_OPTIONS` → alle dropdowns opdateres
- **Ændre validering:** Ændr konstanter i `bike.constants.ts` → alle forms bruger nye regler

## 🔄 Opdatering Guide

### Ændre Priser
1. Åbn `src/app/shared/constants/ad.constants.ts`
2. Redigér `AD_TYPE_CONFIGS`
3. Gem - alle komponenter bruger automatisk nye priser

### Tilføje Ny Cykeltype
1. Tilføj i backend `BikeType.cs` enum
2. Tilføj i `src/app/shared/enums/bike-type.enum.ts`
3. Tilføj label i `BikeTypeLabels`
4. Tilføj option i `BIKE_TYPE_OPTIONS` i `bike.constants.ts`
5. Alle dropdowns viser automatisk den nye type

### Ændre Backend Enum Navne
1. Opdater mapping i `getAdTypeForBackend()` i `ad.constants.ts`
2. Eller opdater `parseAdType()` / `parseBikeType()` i enum filer

## ⚠️ VIGTIGT

### Backend Synkronisering
Enums SKAL matche backend nøjagtigt:

```typescript
// Frontend: src/app/shared/enums/bike-type.enum.ts
export enum BikeType {
  Race = 0,
  Gravel = 1,
  MTB = 2  // SKAL være samme værdi som backend
}

// Backend: Models/BikeType.cs
public enum BikeType {
  Race = 0,
  Gravel = 1,
  MTB = 2  // Samme værdi!
}
```

Hvis backend ændrer enum værdi, skal frontend opdateres!

## 📚 Eksempler fra Projektet

### ad-create.component.ts
```typescript
import { 
  AD_TYPE_CONFIGS, 
  BIKE_TYPE_OPTIONS,
  BIKE_CONDITION_OPTIONS,
  getAdTypeForBackend 
} from '@shared';

export class AdCreateComponent {
  readonly quickSaleAdConfig = QUICK_SALE_AD_CONFIG;
  readonly bikeTypeOptions = BIKE_TYPE_OPTIONS;
  readonly bikeConditionOptions = BIKE_CONDITION_OPTIONS;

  getAdTypeEnum(): string {
    return getAdTypeForBackend(this.selectedAdType?.key || 'standard');
  }
}
```

### search.component.ts
```typescript
import { BIKE_TYPE_OPTIONS } from '@shared';

export class SearchComponent {
  readonly bikeTypeOptions = BIKE_TYPE_OPTIONS;
  
  // Bruges i HTML:
  // <mat-option *ngFor="let option of bikeTypeOptions" [value]="option.value">
}
```

## 🛠️ Fejlfinding

### Import fejler
- Sørg for at `@shared` alias er defineret i `tsconfig.json`
- Alternativt brug relative path: `import { ... } from '../../shared';`

### Type errors
- Tjek at enum værdier matcher mellem frontend og backend
- Sørg for at importere fra `@shared` ikke direkte fra enum filer

### Priser vises ikke
- Tjek at komponenten importerer og bruger `AD_TYPE_CONFIGS`
- Verificer at template bruger korrekte property names (fx `quickSaleAdConfig.price`)

---

**Sidst opdateret:** 2026-02-16  
**Kontakt:** Se projekt maintainer for spørgsmål
