import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin, Observable } from 'rxjs';
import { AdService } from '../../services/ad.service';
import { NotificationService } from '../../services/notification.service';
import { Ad } from '../../models/ad.model';
import { BikeCondition, BikeType, BIKE_CONDITION_OPTIONS, BIKE_DESCRIPTION_MAX_LENGTH, BIKE_DESCRIPTION_MIN_LENGTH, BIKE_FRAME_MATERIAL_OPTIONS, BIKE_TYPE_OPTIONS, BIKE_YEAR_MAX, BIKE_YEAR_MIN, BIKE_COLOR_OPTIONS } from '@shared';
import { SharedModule } from '../../shared.module';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ImageUploadService } from '../../services/image-upload.service';

@Component({
  selector: 'app-ad-edit',
  standalone: true,
  imports: [SharedModule, MatProgressSpinnerModule],
  templateUrl: './ad-edit.component.html',
  styleUrls: ['./ad-edit.component.scss']
})
export class AdEditComponent implements OnInit {
  bikeFormGroup!: FormGroup;
  loading = true;
  submitting = false;
  adId: number | null = null;
  ad: Ad | null = null;

  replaceComma(event: Event, group: FormGroup, controlName: string): void {
    const input = event.target as HTMLInputElement;
    let val = input.value;
    if (val.includes(',')) {
      val = val.replace(/,/g, '.');
      group.get(controlName)?.setValue(val, { emitEvent: false });
      input.value = val;
    }
  }

  existingImageUrls: string[] = [];
  previewImages: string[] = [];
  selectedFiles: File[] = [];
  imagesToDelete: string[] = [];

  maxImages = 3;
  
  get availableImageSlots(): number {
    return this.maxImages - this.existingImageUrls.length - this.previewImages.length;
  }

  readonly bikeTypeOptions = BIKE_TYPE_OPTIONS;
  readonly bikeConditionOptions = BIKE_CONDITION_OPTIONS;
  readonly bikeFrameMaterialOptions = BIKE_FRAME_MATERIAL_OPTIONS;    readonly bikeColorOptions = BIKE_COLOR_OPTIONS;  readonly bikeYearMin = BIKE_YEAR_MIN;
  readonly bikeYearMax = BIKE_YEAR_MAX;
  readonly bikeDescriptionMinLength = BIKE_DESCRIPTION_MIN_LENGTH;
  readonly bikeDescriptionMaxLength = BIKE_DESCRIPTION_MAX_LENGTH;

  readonly brandSuggestions = [
    'Trek', 'Specialized', 'Giant', 'Cannondale', 'Scott', 'Bianchi',
    'Cube', 'Cervélo', 'BMC', 'Pinarello', 'Ridley', 'Canyon',
    'Orbea', 'Focus', 'Merida', 'Santa Cruz', 'Felt', 'KTM', 'Look', 'Colnago'
  ];

  readonly brakeSystemOptions = [{ value: 'Fælgebremser', label: 'Fælgebremser (Rim)' }, { value: 'Skivebremser', label: 'Skivebremser (Disc)' }]; readonly brakeSuggestions = ['Shimano', 'SRAM', 'Campagnolo']; readonly gearSuggestions = ['Shimano', 'SRAM', 'Campagnolo'];

  private readonly cityPattern = /^[a-zA-ZæøåÆØÅ0-9\s.,-]+$/;
  private readonly brandPattern = /^[\p{L}\p{N}\s\-'.]+$/u;
  private readonly modelPattern = /^[\p{L}\p{N}\s\-./+()]+$/u;

  constructor(
    private fb: FormBuilder,
    private adService: AdService,
    private imageUploadService: ImageUploadService,
    private notificationService: NotificationService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.initForm();
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.adId = +idParam;
      this.loadAd(this.adId);
    } else {
      this.notificationService.error('Ingen annonce-ID angivet.');
      this.router.navigate(['/']);
    }
  }

  private initForm(): void {
    this.bikeFormGroup = this.fb.group({
      brand: ['', [Validators.required, Validators.maxLength(100), Validators.pattern(this.brandPattern)]],
      model: ['', [Validators.required, Validators.maxLength(100), Validators.pattern(this.modelPattern)]],
      year: ['', [Validators.required, Validators.min(this.bikeYearMin), Validators.max(this.bikeYearMax)]],
      type: ['', [Validators.required]],
      size: ['', [Validators.required, Validators.maxLength(50)]],
      frameMaterial: ['', [Validators.maxLength(50)]],
      wheelSize: ['', [Validators.maxLength(50)]],
      gearCount: ['', [Validators.min(1), Validators.max(100)]],
      gearGroup: ['', [Validators.maxLength(100)]],
      brakeSystem: ['', [Validators.maxLength(50)]],
      brakeGroup: ['', [Validators.maxLength(100)]],
      color: ['', [Validators.maxLength(50)]],
      weight: ['', [Validators.min(0), Validators.max(100)]],
      hasReceipt: [false],
      cassette: ['', [Validators.maxLength(100)]],
      crankset: ['', [Validators.maxLength(100)]],
      hasFrameNumber: [false],
      condition: ['', [Validators.required]],
      city: ['', [Validators.required, Validators.maxLength(100), Validators.pattern(this.cityPattern)]],
      price: ['', [Validators.required, Validators.min(1), Validators.max(1000000)]],
      description: ['', [Validators.required, Validators.minLength(this.bikeDescriptionMinLength), Validators.maxLength(this.bikeDescriptionMaxLength)]]
    });
  }

  private loadAd(id: number): void {
    this.loading = true;
    this.adService.getAd(id).subscribe({
      next: (response) => {
        // Bruger DEEP COPY () for at sikre, at vi ikke muterer et eventuelt globalt cachet objekt.
        const ad = response.data ? JSON.parse(JSON.stringify(response.data)) : null;
        this.ad = ad;
        if (ad) {
          this.maxImages = ad.maxImages || 3;
          // Laver en dyb kopi af arrays for en sikkerheds skyld
          this.existingImageUrls = ad.imageUrls && ad.imageUrls.length > 0 ? [...ad.imageUrls] : (ad.imageUrl ? [ad.imageUrl] : []);

          this.bikeFormGroup.patchValue({
            brand: ad.bike?.brand ?? '',
            model: ad.bike?.model ?? '',
            year: ad.bike?.year ?? '',
            type: ad.bike?.type ?? '',
            size: ad.bike?.size ?? '',
            frameMaterial: ad.bike?.frameMaterial ?? '',
              wheelSize: ad.bike?.wheelSize ?? '',
              gearCount: ad.bike?.gearCount ?? '',
              gearGroup: ad.bike?.gearGroup ?? '',
              brakeSystem: ad.bike?.brakeSystem ?? '',
              brakeGroup: ad.bike?.brakeGroup ?? '',
              color: ad.bike?.color ?? '',
              weight: ad.bike?.weight ?? '',
              hasReceipt: ad.bike?.hasReceipt ?? false,
              cassette: ad.bike?.cassette ?? '',
              crankset: ad.bike?.crankset ?? '',
              hasFrameNumber: ad.bike?.hasFrameNumber ?? false,
            condition: ad.bike?.condition ?? '',
            city: ad.city ?? '',
            price: ad.price ?? '',
            description: ad.bike?.description ?? ''
          });
        }
        this.loading = false;
      },
      error: (err: any) => {
        console.error('Failed to load ad', err);
        this.notificationService.error('Kunne ikke hente annonce-oplysninger');
        this.loading = false;
        this.router.navigate(['/']);
      }
    });
  }

  takePicture(): void {
    document.getElementById('fileInput')?.click();
  }

  onFilesChanged(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const newFiles = Array.from(input.files);
    
    if (newFiles.length > this.availableImageSlots) {
      this.notificationService.warning(`Du kan maksimalt tilføje ${this.availableImageSlots} flere billeder.`);
      return;
    }

    for (const file of newFiles) {
      this.selectedFiles.push(file);
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.previewImages.push(e.target.result);
      };
      reader.readAsDataURL(file);
    }
    
    input.value = ''; // Reset input
  }

  removeExistingImage(imageUrl: string, index: number): void {
    // Add to deletion queue
    this.imagesToDelete.push(imageUrl);
    // Remove from UI
    this.existingImageUrls.splice(index, 1);
  }

  removeImage(index: number): void {
    this.selectedFiles.splice(index, 1);
    this.previewImages.splice(index, 1);
  }

  cancel(): void {
    if (this.adId) {
      this.router.navigate(['/ad', this.adId]);
    } else {
      this.router.navigate(['/user/dashboard']);
    }
  }

  submitUpdate(): void {
    if (this.bikeFormGroup.invalid) {
      const errorFields: string[] = [];
      Object.keys(this.bikeFormGroup.controls).forEach(key => {
        const controlErrors = this.bikeFormGroup.get(key)?.errors;
        if (controlErrors) {
          console.error('Key ' + key + ' errors:', controlErrors);
          errorFields.push(key);
        }
      });
      this.bikeFormGroup.markAllAsTouched();
      this.notificationService.warning('Udfyld venligst validering for: ' + errorFields.join(', '));
      return;
    }

    if (!this.adId || !this.ad) {
      return;
    }

    this.submitting = true;
    const formVals = this.bikeFormGroup.value;

    const payload = {
      adId: this.adId,
      id: this.adId,
      userId: this.ad.userId,
      price: formVals.price,
      city: formVals.city,
      imageUrl: this.existingImageUrls.length > 0 ? this.existingImageUrls[0] : '',
        adType: (typeof this.ad.adType === 'number' ? this.ad.adType : (this.ad.adType === 'Premium' ? 2 : (this.ad.adType === 'Quick' ? 1 : 0))),
        adPrice: this.ad.adPrice,
        status: this.ad.status,
      bike: {
        bikeId: this.ad?.bikeId || 0,
        brand: formVals.brand,
        model: formVals.model,
        year: formVals.year,
        type: formVals.type as BikeType,
        size: formVals.size,
        frameMaterial: formVals.frameMaterial,
          wheelSize: formVals.wheelSize,
          gearCount: (formVals.gearCount !== null && formVals.gearCount !== '') ? Number(formVals.gearCount) : null,
          gearGroup: formVals.gearGroup,
          brakeSystem: formVals.brakeSystem,
          brakeGroup: formVals.brakeGroup,            color: formVals.color,
            weight: (this.ad.adType?.toString() === '2' || this.ad.adType === 'Premium') ? (formVals.weight ? parseFloat(formVals.weight.toString().replace(',', '.')) : null) : null,
            hasReceipt: formVals.hasReceipt === true,
              cassette: (this.ad.adType?.toString() === '2' || this.ad.adType === 'Premium') ? formVals.cassette : null,
              crankset: (this.ad.adType?.toString() === '2' || this.ad.adType === 'Premium') ? formVals.crankset : null,
          hasFrameNumber: formVals.hasFrameNumber,        condition: formVals.condition as BikeCondition,
        description: formVals.description,
        isNew: formVals.condition === BikeCondition.BrandNew
      }
    };

    this.adService.updateAd(this.adId, payload).subscribe({
      next: (response) => {
        console.log('UpdateAd Response:', response);
        // Now handle images
        
        const deleteTasks: Observable<any>[] = [];
        for (const imgUrl of this.imagesToDelete) {
           deleteTasks.push(this.imageUploadService.deleteImage(this.adId!, imgUrl));
        }

        const runUploads = () => {
          if (this.selectedFiles.length > 0) {
            this.imageUploadService.uploadMultipleImages(this.adId!, this.selectedFiles).subscribe({
              next: () => {
                this.notificationService.success('Annonce og billeder opdateret');
                this.router.navigate(['/ad', this.adId]);
              },
              error: (err) => {
                console.error('Fejl ved billede operationer:', err);
                this.notificationService.warning('Annonce opdateret, men der skete en fejl ved tilføjelse/sletning af billeder');
                this.router.navigate(['/ad', this.adId]);
              }
            });
          } else {
            this.notificationService.success('Annonce opdateret');
            this.router.navigate(['/ad', this.adId]);
          }
        };

        if (deleteTasks.length > 0) {
          forkJoin(deleteTasks).subscribe({
            next: () => {
              setTimeout(() => runUploads(), 1500);
            },
            error: (err) => {
              console.error('Fejl ved sletning af billede:', err);
              setTimeout(() => runUploads(), 1500);
            }
          });
        } else {
          runUploads();
        }
      },
      error: (err) => {
        console.error('Fejl ved opdatering af annonce', err);
        this.notificationService.error('Fejl ved opdatering af annonce. Prøv igen.');
        this.submitting = false;
      }
    });
  }
}


























