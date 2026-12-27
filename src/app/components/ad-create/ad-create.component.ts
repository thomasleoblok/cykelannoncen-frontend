import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild, inject } from '@angular/core';
import { SharedModule } from '../../shared.module';
import { AdService } from '../../services/ad.service';
import { FeatureToggleService } from '../../services/feature-toggle.service';
import { MatStepperModule } from '@angular/material/stepper';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatTabsModule } from '@angular/material/tabs';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { UserDto } from '../../models/auth.model';
import { Router } from '@angular/router';
import { UserLoginComponent } from '../user-login/user-login.component';
import { UserCreateComponent } from '../user-create/user-create.component';
import { NotificationService } from '../../services/notification.service';
import { SeoService } from '../../services/seo.service';
import { ImageUploadService } from '../../services/image-upload.service';
import { PaymentMethod } from '../../services/ad-management.service';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';
import { 
  BIKE_TYPE_OPTIONS,
  BIKE_CONDITION_OPTIONS,
  BIKE_YEAR_MIN,
  BIKE_YEAR_MAX,
  BIKE_DESCRIPTION_MIN_LENGTH,
  BIKE_DESCRIPTION_MAX_LENGTH,
  BIKE_FRAME_MATERIAL_OPTIONS,
  BIKE_COLOR_OPTIONS,
  BikeType,
  BikeCondition,
  AdStatus,
  AdTypeConfig,
  AdTypeLabels,
  AdType
} from '@shared';

@Component({
  selector: 'app-ad-create',
  standalone: true,
  imports: [ SharedModule, MatStepperModule, MatDialogModule, MatTabsModule, MatProgressSpinnerModule, UserLoginComponent, UserCreateComponent ],
  templateUrl: './ad-create.component.html',
  styleUrl: './ad-create.component.scss'
})
export class AdCreateComponent {
  @ViewChild('fileInput') fileInputRef?: ElementRef<HTMLInputElement>;
  loggedInUser: UserDto | undefined;
  private initialUserFormValue: { firstName: string; lastName: string; email: string; phoneNumber: string; city: string } | null = null;
  private readonly cityPattern = /^[a-zA-ZæøåÆØÅ\s]+$/;
  private readonly brandPattern = /^[\p{L}\p{N}\s\-'.]+$/u;
  private readonly modelPattern = /^[\p{L}\p{N}\s\-\./+()]+$/u;

  // Dynamic Ad Configs
  isLoadingConfigs = true;
  standardAdConfig!: AdTypeConfig;
  quickSaleAdConfig!: AdTypeConfig;
  premiumAdConfig!: AdTypeConfig;

  readonly bikeTypeOptions = BIKE_TYPE_OPTIONS;
  readonly bikeConditionOptions = BIKE_CONDITION_OPTIONS;
  readonly bikeColorOptions = BIKE_COLOR_OPTIONS;
  readonly bikeFrameMaterialOptions = BIKE_FRAME_MATERIAL_OPTIONS;
  readonly bikeYearMin = BIKE_YEAR_MIN;
  readonly bikeYearMax = BIKE_YEAR_MAX;
  readonly bikeDescriptionMinLength = BIKE_DESCRIPTION_MIN_LENGTH;
  readonly bikeDescriptionMaxLength = BIKE_DESCRIPTION_MAX_LENGTH;

  readonly brandSuggestions = [
    'Trek', 'Specialized', 'Giant', 'Cannondale', 'Scott', 'Bianchi',
    'Cube', 'Cervélo', 'BMC', 'Pinarello', 'Ridley', 'Canyon',
    'Orbea', 'Focus', 'Merida', 'Santa Cruz', 'Felt', 'KTM', 'Look', 'Colnago'
  ];

  readonly brakeSystemOptions = [
    { value: 'Fælgebremser', label: 'Fælgebremser (Rim)' },
    { value: 'Skivebremser', label: 'Skivebremser (Disc)' }
  ];

   readonly brakeSuggestions = [
    'Shimano', 'SRAM', 'Campagnolo'
  ];

     readonly gearSuggestions = [
    'Shimano', 'SRAM', 'Campagnolo'
  ];

  // Sale toggle state (can be managed from backend/config later)
  quickSaleOnSale = false;
  premiumOnSale = true;
  standardOnSale = false;
  campaignActive = false;
  
  private _formBuilder = inject(FormBuilder);
  stepperIsLinear = true;

  selectedAdType?:  AdTypeConfig;
  adTypeFormGroup = this._formBuilder.group({
    adTypeCtrl: ['', Validators.required],
  });

  userFormGroup = this._formBuilder.group({
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phoneNumber: [''],
    city: ['', Validators.required],
    userId: [{ value: 0, disabled: true }]
  });

  bikeFormGroup!: FormGroup;
  imageFormGroup!: FormGroup;
  paymentFormGroup!: FormGroup;
  previewImages: string[] = [];
  selectedFiles: File[] = []; // Store all selected files

  replaceComma(event: Event, group: FormGroup, controlName: string): void {
    const input = event.target as HTMLInputElement;
    let val = input.value;
    if (val.includes(',')) {
      val = val.replace(/,/g, '.');
      group.get(controlName)?.setValue(val, { emitEvent: false });
      input.value = val;
    }
  }

  isProcessingImages = false;
  isSubmitting = false;
  private readonly fileInputChangeHandler = () => this.onFilesChanged();

  constructor(private fb: FormBuilder, 
    private authService: AuthService,
    private adService: AdService,
    private featureToggleService: FeatureToggleService,
    private imageUploadService: ImageUploadService,
    private notificationService: NotificationService,
    private router: Router,
    private dialog: MatDialog,
    private seoService: SeoService) {}


  ngOnInit() {
    this.seoService.setPageMeta('Opret annonce', 'Sælg din cykel hurtigt og nemt på Cykelannoncen. Opret en annonce og nå ud til tusindvis af cykelinteresserede købere.');
    
    // Fetch Ad configurations from API
    this.isLoadingConfigs = true;
    this.adService.getAdTypes().subscribe({
      next: (adTypes) => {
        // Map backend response to frontend config structure
        adTypes.forEach(typeInfo => {
          let key = '';
          if (typeInfo.value === AdType.Basic) key = 'standard';
          else if (typeInfo.value === AdType.Quick) key = 'quickSale';
          else if (typeInfo.value === AdType.Premium) key = 'premium';

          if (key) {
            const config: AdTypeConfig = {
              type: typeInfo.value,
              key: key,
              label: AdTypeLabels[typeInfo.value as AdType],
              description: typeInfo.description,
              // 'price' in interface is "regular price" in UI, but backend 'price' is the effective price.
              // We map backend 'OriginalPrice' to UI 'price' (high value)
              // and backend 'Price' to UI 'salePrice' (low value)
              price: typeInfo.originalPrice || typeInfo.price, 
              salePrice: typeInfo.price, 
              maxImages: typeInfo.features.maxImages,
              durationDays: typeInfo.features.listingDays,
              isFeatured: typeInfo.features.isFeatured,
              hasHighlight: typeInfo.features.highlightedBadge
            };

            // Assign to specific properties for template usage
            if (key === 'standard') this.standardAdConfig = config;
            else if (key === 'quickSale') this.quickSaleAdConfig = config;
            else if (key === 'premium') this.premiumAdConfig = config;
          }
        });

        // Update Sale Flags based on backend price logic
        this.premiumOnSale = this.premiumAdConfig ? this.premiumAdConfig.salePrice < this.premiumAdConfig.price : false;
        this.quickSaleOnSale = this.quickSaleAdConfig ? this.quickSaleAdConfig.salePrice < this.quickSaleAdConfig.price : false;
        this.standardOnSale = this.standardAdConfig ? this.standardAdConfig.salePrice < this.standardAdConfig.price : false;

        // Detect campaign mode from feature toggle service
        this.campaignActive = this.featureToggleService.isCampaignActive();

        // Set default selection (Premium or first available)
        if (this.premiumAdConfig) {
          this.selectAdType('premium');
        } else if (this.quickSaleAdConfig) {
          this.selectAdType('quickSale');
        } else if (this.standardAdConfig) {
          this.selectAdType('standard');
        }

        this.isLoadingConfigs = false;
      },
      error: (err) => {
        console.error('Failed to load ad types', err);
        this.notificationService.error('Kunne ikke hente annonceptyper. Prøv igen senere.');
        this.isLoadingConfigs = false;
      }
    });

    this.initializeBikeForm();
    this.initializeImageForm();
    this.initializePaymentForm();
    
    // Subscribe to user changes (login/logout)
    // This will automatically update the form when user logs in or out
    this.authService.getLoggedInUser().subscribe(user => {
      
      if (user) {
        // User is logged in, pre-fill form with user data
        this.loggedInUser = user;
        const patchedValue = {
          firstName: user.firstName ?? '',
          lastName: user.lastName ?? '',
          email: user.email ?? '',
          phoneNumber: user.phoneNumber ?? '',
          city: user.city ?? '',
          userId: user.userId ?? 0
        };
        this.userFormGroup.patchValue(patchedValue);
        this.initialUserFormValue = {
          firstName: patchedValue.firstName,
          lastName: patchedValue.lastName,
          email: patchedValue.email,
          phoneNumber: patchedValue.phoneNumber,
          city: patchedValue.city
        };
      } else {
        // User logged out, clear form
        this.loggedInUser = undefined;
        this.userFormGroup.reset({
          firstName: '',
          lastName: '',
          email: '',
          phoneNumber: '',
          city: '',
          userId: 0
        });
        this.initialUserFormValue = null;
      }
    });
  }

  ngAfterViewInit(): void {
    this.fileInputRef?.nativeElement.addEventListener('change', this.fileInputChangeHandler);
  }

  ngOnDestroy(): void {
    this.fileInputRef?.nativeElement.removeEventListener('change', this.fileInputChangeHandler);
  }

    initializeBikeForm() {
      this.bikeFormGroup = this.fb.group({
        brand: ['', [Validators.required, Validators.pattern(this.brandPattern)]],
        model: ['', [Validators.required, Validators.pattern(this.modelPattern)]],
        type: ['', Validators.required],
        year: ['', [Validators.required, Validators.min(BIKE_YEAR_MIN), Validators.max(BIKE_YEAR_MAX)]],
        condition: ['', Validators.required],
        size: ['', Validators.required],
        frameMaterial: ['', Validators.required],
        wheelSize: [''],
        gearCount: [''],
        gearGroup: [''],
        brakeSystem: [''],
        brakeGroup: [''],
        color: [''],
        weight: ['', [Validators.min(0), Validators.max(100)]],
        hasReceipt: [false],
        cassette: [''],
        crankset: [''],
        hasFrameNumber: [false],
        price: ['', [Validators.required, Validators.min(1)]],
        description: ['', [Validators.required, Validators.minLength(BIKE_DESCRIPTION_MIN_LENGTH), Validators.maxLength(BIKE_DESCRIPTION_MAX_LENGTH)]],
        city: ['', [Validators.required, Validators.pattern(this.cityPattern)]]
      });
  
    }
    initializeImageForm() {
    this.imageFormGroup = this._formBuilder.group({
      images: ['']
    });
  }

  initializePaymentForm() {
    this.paymentFormGroup = this._formBuilder.group({
      paymentMethod: ['card', Validators.required]
    });
  }
    // Update existing user info
    updateUser() {
      if (this.userFormGroup.invalid) {
        this.userFormGroup.markAllAsTouched();
        return;
      }

      if (this.userFormGroup.valid && this.loggedInUser) {
        if (!this.hasUserInfoChanges()) {
          return;
        }

        this.clearControlError('email', 'alreadyRegistered');

        const userId = this.loggedInUser.userId;
        const updateRequest = {
          firstName: this.userFormGroup.value.firstName ?? '',
          lastName: this.userFormGroup.value.lastName ?? '',
          email: this.userFormGroup.value.email ?? '',
          phoneNumber: this.userFormGroup.value.phoneNumber ?? '',
          city: this.userFormGroup.value.city ?? ''
        };
        
        // Call a service to update the user info
        this.authService.updateUser(userId, updateRequest).subscribe({
          next: () => {
            this.initialUserFormValue = {
              firstName: updateRequest.firstName,
              lastName: updateRequest.lastName,
              email: updateRequest.email,
              phoneNumber: updateRequest.phoneNumber,
              city: updateRequest.city
            };
            this.notificationService.success('Bruger opdateret');
          },
          error: (error) => {
            console.error('Error updating user:', error);

            const backendMessage = String(error?.error?.message ?? error?.message ?? '').toLowerCase();
            if (backendMessage.includes('email is already registered') || backendMessage.includes('email already')) {
              const emailControl = this.userFormGroup.controls['email'];
              emailControl.setErrors({ ...(emailControl.errors ?? {}), alreadyRegistered: true });
              emailControl.markAsTouched();
              this.notificationService.error('Denne email er allerede i brug. Brug en anden email.');
              return;
            }

            this.notificationService.error('Kunne ikke opdatere bruger: ' + (error.error?.message || error.message));
          }
        });
      }
    }

    private clearControlError(controlName: 'email' | 'firstName' | 'lastName', errorKey: string): void {
      const control = this.userFormGroup.controls[controlName];
      if (!control.errors || !control.errors[errorKey]) {
        return;
      }

      const nextErrors = { ...control.errors };
      delete nextErrors[errorKey];
      control.setErrors(Object.keys(nextErrors).length > 0 ? nextErrors : null);
    }

    private hasUserInfoChanges(): boolean {
      if (!this.initialUserFormValue) {
        return true;
      }

      const current = {
        firstName: (this.userFormGroup.value.firstName ?? '').trim(),
        lastName: (this.userFormGroup.value.lastName ?? '').trim(),
        email: (this.userFormGroup.value.email ?? '').trim(),
        phoneNumber: (this.userFormGroup.value.phoneNumber ?? '').trim(),
        city: (this.userFormGroup.value.city ?? '').trim()
      };

      return (
        current.firstName !== this.initialUserFormValue.firstName ||
        current.lastName !== this.initialUserFormValue.lastName ||
        current.email !== this.initialUserFormValue.email ||
        current.phoneNumber !== this.initialUserFormValue.phoneNumber ||
        current.city !== this.initialUserFormValue.city
      );
    }
  
    userFormDataToUserObject(): UserDto {
      return {
        userId: this.userFormGroup.value.userId ?? 0,
        firstName: this.userFormGroup.value.firstName ?? '',
        lastName: this.userFormGroup.value.lastName ?? '',
        email: this.userFormGroup.value.email ?? '',
        phoneNumber: this.userFormGroup.value.phoneNumber ?? '',
        city: this.userFormGroup.value.city ?? '',
        createdAt: new Date(),
        emailVerified: false
      };
    }



  toggleSale(adType: string) {
    switch (adType) {
      case 'quick-sale':
        this.quickSaleOnSale = !this.quickSaleOnSale;
        break;
      case 'premium':
        this.premiumOnSale = !this.premiumOnSale;
        break;
      case 'standard':
        this.standardOnSale = !this.standardOnSale;
        break;
    }
  }

  selectAdType(adType: string) {
    this.adTypeFormGroup.controls['adTypeCtrl'].setValue(adType);
    
    if (adType === 'standard') this.selectedAdType = this.standardAdConfig;
    else if (adType === 'quickSale') this.selectedAdType = this.quickSaleAdConfig;
    else if (adType === 'premium') this.selectedAdType = this.premiumAdConfig;

    if (this.selectedAdType) {
      this.enforceSelectedAdTypeImageLimit();
      
    }
  }

  private enforceSelectedAdTypeImageLimit(): void {
    const maxImages = this.selectedAdType?.maxImages ?? 0;

    if (this.selectedFiles.length <= maxImages) {
      return;
    }

    const removedCount = this.selectedFiles.length - maxImages;
    this.selectedFiles = this.selectedFiles.slice(0, maxImages);
    this.previewImages = this.previewImages.slice(0, maxImages);

    this.notificationService.info(`Du har valgt ${this.selectedAdType?.label}. Derfor er de sidste ${removedCount} billede(r) fjernet, så du nu har maks ${maxImages}.`);
  }

  onFilesChanged(): void {
    const input = this.fileInputRef?.nativeElement;
    if (!input) {
      return;
    }

    const files = input.files as FileList | null;

    if (!files || files.length === 0) {
      return;
    }

    const maxImages = this.selectedAdType?.maxImages ?? 0;
    const availableSlots = maxImages - this.selectedFiles.length;

    if (availableSlots <= 0) {
      this.notificationService.warning(`Du har allerede nået maksimum på ${maxImages} billeder for ${this.selectedAdType?.label}.`);
      input.value = '';
      return;
    }

    const incomingFiles: File[] = Array.from(files);
    // Ignore non-image types
    const imageFiles = incomingFiles.filter(file => file.type.startsWith('image/'));

    if (imageFiles.length !== incomingFiles.length) {
      this.notificationService.warning('Nogle filer blev ignoreret, fordi de ikke er billeder.');
    }
    
    // Take only what fits
    const filesToProcess = imageFiles.slice(0, availableSlots);

    if (imageFiles.length > availableSlots) {
      this.notificationService.warning(`Du kan kun tilføje ${availableSlots} billede(r) mere for ${this.selectedAdType?.label}.`);
    }

    // Process selected files
    this.processImages(filesToProcess);
    
    // Clear input to allow re-selecting same file
    input.value = '';
  }

  private async processImages(files: File[]) {
    this.isProcessingImages = true;

    for (const file of files) {
      // Basic size validation (removed 10MB limit as we compress it down anyway, but let's keep a sane 20MB limit)
      if (file.size > 20 * 1024 * 1024) {
        this.notificationService.error(`Filen "${file.name}" er for stor (maks. 20MB).`);
        continue;
      }

      try {
        // Validate and compress image
        const compressed = await this.compressAndValidateImage(file);
        
        this.previewImages.push(compressed.dataUrl);
        this.selectedFiles.push(compressed.file);

      } catch (err) {
        console.error('Image validation error:', err);
        this.notificationService.error(`Kunne ikke behandle "${file.name}". Filen er ugyldig eller for lille.`);
      }
    }

    this.isProcessingImages = false;
  }

  private compressAndValidateImage(file: File): Promise<{file: File, dataUrl: string}> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);

      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        // Minimum dimensions check
        if (img.width < 100 || img.height < 100) {
          reject(new Error('Image too small'));
          return;
        }

        // Calculate new dimensions (max 1920x1080 bounds)
        const MAX_WIDTH = 1920;
        const MAX_HEIGHT = 1080;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height = Math.round(height * (MAX_WIDTH / width));
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width = Math.round(width * (MAX_HEIGHT / height));
            height = MAX_HEIGHT;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas ctx null'));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);

        // Compress to 80% JPEG
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);

        canvas.toBlob((blob) => {
          if (!blob) {
            reject(new Error('Canvas to Blob failed'));
            return;
          }
          const fileName = file.name.replace(/\.[^/.]+$/, "") + ".jpg";
          const compressedFile = new File([blob], fileName, {
            type: 'image/jpeg',
            lastModified: Date.now(),
          });
          resolve({ file: compressedFile, dataUrl });
        }, 'image/jpeg', 0.8);
      };

      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Invalid image content'));
      };

      img.src = objectUrl;
    });
  }

  async takePicture() {
    if (!Capacitor.isNativePlatform()) {
      // Fallback to web input
      this.fileInputRef?.nativeElement.click();
      return;
    }

    const maxImages = this.selectedAdType?.maxImages ?? 0;
    const availableSlots = maxImages - this.selectedFiles.length;

    if (availableSlots <= 0) {
      this.notificationService.warning(`Du har allerede nået maksimum på ${maxImages} billeder for ${this.selectedAdType?.label}.`);
      return;
    }

    try {
      const image = await Camera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.Uri,
        source: CameraSource.Prompt // Let user choose camera or gallery
      });

      if (image.webPath) {
        // Convert URI to File object
        const response = await fetch(image.webPath);
        const blob = await response.blob();
        const file = new File([blob], `photo_${new Date().getTime()}.${image.format}`, { type: `image/${image.format}` });
        
        this.selectedFiles.push(file);
        this.previewImages.push(image.webPath);
      }
    } catch (error) {
      console.error('Error taking picture', error);
      // User might have cancelled
    }
  }
  
  getMaxImagesForSelectedAdType(): number {
    return this.selectedAdType?.maxImages ?? 0;
  }

  removeImage(index: number): void {
    this.selectedFiles.splice(index, 1);
    this.previewImages.splice(index, 1);
  }

  getAdTypeEnum(): number {
    return this.selectedAdType?.type ?? 0;
  }

  getAdStatusEnum(): number {
    return AdStatus.Active;
  }

  getSelectedPaymentMethod(): PaymentMethod {
    return (this.paymentFormGroup.value.paymentMethod ?? 'card') as PaymentMethod;
  }

  getSelectedAdTypePrice(): number {
    if (!this.selectedAdType) return 0;
    
    if (this.selectedAdType?.key === 'quickSale') {
      return this.quickSaleOnSale ? this.quickSaleAdConfig?.salePrice : this.quickSaleAdConfig?.price;
    }

    if (this.selectedAdType?.key === 'premium') {
      return this.premiumOnSale ? this.premiumAdConfig?.salePrice : this.premiumAdConfig?.price;
    }

    return this.standardOnSale ? this.standardAdConfig?.salePrice : this.standardAdConfig?.price;
  }

  /** Returns 'GRATIS' during a campaign, otherwise the formatted 'DKK X' price. */
  displayAdTypePrice(price: number): string {
    return price === 0 ? 'GRATIS' : `DKK ${Math.round(price)}`;
  }

  submitAd(): void {
    // Validate all forms
    if (!this.adTypeFormGroup.valid) {
      this.notificationService.warning('Vælg venligst en annoncetype');
      return;
    }

    if (!this.bikeFormGroup.valid) {
      this.notificationService.warning('Udfyld venligst alle påkrævede cykeloplysninger');
      return;
    }

    if (this.selectedFiles.length === 0) {
      this.notificationService.warning('Upload venligst mindst ét billede');
      return;
    }

    if (!this.paymentFormGroup.valid) {
      this.notificationService.warning('Vælg venligst betalingsmetode');
      return;
    }

    // Check if user is logged in
    if (!this.loggedInUser) {
      this.notificationService.warning('Du skal være logget ind for at oprette en annonce');
      return;
    }

    // Prepare bike data (only fields that exist in backend model)
    const bikeData = {
      brand: (this.bikeFormGroup.value.brand ?? '').trim(),
      model: (this.bikeFormGroup.value.model ?? '').trim(),
      type: this.bikeFormGroup.value.type,
      size: (this.bikeFormGroup.value.size ?? '').trim(),
      frameMaterial: this.selectedAdType?.key === 'premium' ? (this.bikeFormGroup.value.frameMaterial ?? '').trim() : undefined,
      wheelSize: this.selectedAdType?.key === 'premium' ? (this.bikeFormGroup.value.wheelSize ?? '').trim() : undefined,
      gearCount: this.selectedAdType?.key === 'premium' && this.bikeFormGroup.value.gearCount ? parseInt(this.bikeFormGroup.value.gearCount) : undefined,
      gearGroup: this.selectedAdType?.key === 'premium' ? (this.bikeFormGroup.value.gearGroup ?? '').trim() || undefined : undefined,
      brakeSystem: this.selectedAdType?.key === 'premium' ? (this.bikeFormGroup.value.brakeSystem ?? '').trim() || undefined : undefined,
      brakeGroup: this.selectedAdType?.key === 'premium' ? (this.bikeFormGroup.value.brakeGroup ?? '').trim() || undefined : undefined,
      color: (this.bikeFormGroup.value.color ?? '').trim() || undefined,
        weight: this.selectedAdType?.key === 'premium' ? (this.bikeFormGroup.value.weight ? parseFloat(this.bikeFormGroup.value.weight.toString().replace(',', '.')) : undefined) : undefined,
      hasReceipt: this.bikeFormGroup.value.hasReceipt === true,
      hasFrameNumber: this.bikeFormGroup.value.hasFrameNumber === true,
      cassette: this.selectedAdType?.key === 'premium' ? (this.bikeFormGroup.value.cassette ?? '').trim() || undefined : undefined,
      crankset: this.selectedAdType?.key === 'premium' ? (this.bikeFormGroup.value.crankset ?? '').trim() || undefined : undefined,
      year: parseInt(this.bikeFormGroup.value.year),
      condition: parseInt(this.bikeFormGroup.value.condition),
      description: (this.bikeFormGroup.value.description ?? '').trim()
    };

    // Prepare ad data with correct enum values
    const adData = {
      price: parseFloat(this.bikeFormGroup.value.price),
      city: (this.bikeFormGroup.value.city ?? '').trim(),
      adType: this.getAdTypeEnum(),        // Send as enum number (0, 1, 2)
      status: this.getAdStatusEnum(),      // Send as enum number (0=Active)
      imageUrl: '', // Placeholder - actual image is uploaded separately
      bike: bikeData
    };

    
    

    this.isSubmitting = true;

    // Submit to backend
    this.adService.createAd(adData).subscribe({
      next: (response) => {
        
        if (response.success) {
          const createdAdId = response.data.adId;
          const selectedPaymentMethod = this.getSelectedPaymentMethod();
          const selectedAmount = Number(response.data.adPrice ?? this.getSelectedAdTypePrice());

          this.adService.processPayment(createdAdId, {
            paymentMethod: selectedPaymentMethod,
            purpose: 'create',
            amount: selectedAmount
          }).subscribe({
            next: (paymentResponse) => {
              const payment = paymentResponse.data;

              if (payment.requiresUserAction && payment.checkoutUrl) {
                window.open(payment.checkoutUrl, '_blank', 'noopener');
                this.notificationService.info('Annonce oprettet. Fuldfør betalingen i det åbne checkout-vindue.');
                this.uploadImagesAndNavigate(createdAdId, response.data?.slug);
                return;
              }

              if ((payment.status ?? '').toLowerCase() !== 'completed') {
                this.notificationService.warning('Annonce oprettet. Betaling afventer bekræftelse.');
                this.uploadImagesAndNavigate(createdAdId, response.data?.slug);
                return;
              }

              this.uploadImagesAndNavigate(createdAdId, response.data?.slug);
            },
            error: (paymentError) => {
              console.error('Error processing create payment:', paymentError);
              if (paymentError?.status === 501) {
                this.notificationService.warning('Annonce oprettet. Betalingsintegration er ikke aktiv endnu i dette miljø.');
              } else {
                this.notificationService.warning('Annonce oprettet, men betalingen blev ikke registreret. Du kan betale senere fra "Mine annoncer".');
              }
              this.uploadImagesAndNavigate(createdAdId, response.data?.slug);
            }
          });
        } else {
          this.isSubmitting = false;
          this.notificationService.error('Fejl ved oprettelse af annonce: ' + (response.message || 'Ukendt fejl'));
        }
      },
      error: (error) => {
        this.isSubmitting = false;
        console.error('Error creating ad:', error);
        console.error('Error status:', error.status);
        console.error('Error body:', error.error);

        if (error.status === 401) {
          this.notificationService.error('Din session er udløbet eller token er ugyldig. Log venligst ind igen og prøv igen.');
          return;
        }
        
        // Extract detailed error messages
        let errorMessage = 'Der opstod en fejl ved oprettelse af annoncen';
        
        if (error.error?.message) {
          errorMessage = error.error.message;
        } else if (error.error?.errors && Array.isArray(error.error.errors)) {
          errorMessage = error.error.errors.join('\n');
        } else if (error.error?.errors && typeof error.error.errors === 'object') {
          // Handle ModelState validation errors
          const errorMessages = Object.entries(error.error.errors)
            .map(([field, messages]: [string, any]) => `${field}: ${Array.isArray(messages) ? messages.join(', ') : messages}`)
            .join('\n');
          errorMessage = errorMessages || errorMessage;
        }
        
        this.notificationService.error(errorMessage);
      }
    });
  }

  private uploadImagesAndNavigate(createdAdId: number, slug?: string): void {
    if (!this.selectedFiles || this.selectedFiles.length === 0) {
      this.notificationService.success('Annonce oprettet! 🎉');
      this.isSubmitting = false;
      setTimeout(() => this.router.navigate(['/payment/success'], { queryParams: { adId: createdAdId } }), 1500);
      return;
    }

    this.imageUploadService.uploadMultipleImages(createdAdId, this.selectedFiles).subscribe({
      next: (uploadResponse) => {
        if (uploadResponse.failedCount > 0) {
          this.notificationService.warning(`Annonce oprettet. ${uploadResponse.successCount} billede(r) uploadet, ${uploadResponse.failedCount} fejlede.`);
        } else {
          this.notificationService.success('Annonce, betaling og billeder gennemført! 🎉');
        }
        this.isSubmitting = false;
        setTimeout(() => this.router.navigate(['/payment/success'], { queryParams: { adId: createdAdId } }), 1500);
      },
      error: (uploadError) => {
        console.error('Error uploading images:', uploadError);
        this.notificationService.error('Annonce oprettet, men billeder kunne ikke uploades. Du kan prøve igen fra redigering senere.');
        this.isSubmitting = false;
        setTimeout(() => this.router.navigate(['/payment/success'], { queryParams: { adId: createdAdId } }), 1500);
      }
    });
  }

  getBikeTypeLabel(type: number | null | undefined): string {
    return this.bikeTypeOptions.find(option => option.value === type)?.label ?? 'Ukendt';
  }

  getBikeConditionLabel(condition: number | null | undefined): string {
    return this.bikeConditionOptions.find(option => option.value === condition)?.label ?? 'Ukendt';
  }

  getColorLabel(color: string | null | undefined): string {
    if (!color) return 'Ikke angivet';
    return this.bikeColorOptions.find(option => option.value === color)?.label ?? color;
  }

}

const AdTypeKeyValue: { [key: string]: { key: string; value: string } } = {
  quickSale: { key: 'quickSale', value: 'Hurtigt salg' },
  premium: { key: 'premium', value: 'Premium' },
  standard: { key: 'standard', value: 'Standard' }
};

