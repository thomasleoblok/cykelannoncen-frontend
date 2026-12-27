// src/app/models/bike.model.ts

export enum BikeType {
  Race = 0,
  Gravel = 1,
  MTB = 2,
  El = 3,
  Hybrid = 4,
  City = 5,
  Children = 6
}

export interface Bike {
    id: number;
    brand: string;
    model: string;
    type: BikeType | null; // Race, Gravel, MTB, El, Hybrid, City
    year: number
    description: string;
    imageUrl: string;
    ownerId: number; // User ID
    condition: number | null; // 1-5
    size: string;
    frameMaterial?: string;
    wheelSize?: string;
    gearCount?: number;
    gearGroup?: string;
    brakeSystem?: string;
    brakeGroup?: string;
    hasFrameNumber?: boolean;
    hasReceipt?: boolean;
    weight?: number;
    color?: string;
    cassette?: string;
    crankset?: string;
    bikeAdvancedSpecs?: BikeAdvancedSpecs;
  }
  

  export class BikeClass implements Bike {
    id: number;
    brand: string;
    model: string;
    type: BikeType | null;
    year: number;
    description: string;
    imageUrl: string;
    ownerId: number;
    condition: number | null;
    size: string;
    frameMaterial?: string;
    wheelSize?: string;
    gearCount?: number;
    hasFrameNumber?: boolean;
    hasReceipt?: boolean;
    weight?: number;
    color?: string;
    cassette?: string;
    crankset?: string;
    bikeAdvancedSpecs?: BikeAdvancedSpecs;

    constructor(
      id: number, 
      brand: string, 
      model: string, 
      type: BikeType | null, 
      imageUrl: string, 
      ownerId: number, 
      year: number,
      description: string,
      condition: number | null, 
      size: string,
      hasReceipt: boolean = false,
      bikeAdvancedSpecs?: BikeAdvancedSpecs
    ) {
      this.id = id;
      this.brand = brand;
      this.model = model;
      this.type = type;
      this.imageUrl = imageUrl;
      this.ownerId = ownerId;
      this.year = year;
      this.description = description;
      this.condition = condition;
      this.size = size;
      this.hasReceipt = hasReceipt;
      this.bikeAdvancedSpecs = bikeAdvancedSpecs;
    }
  }

  export interface BikeAdvancedSpecs {
    id: number;
    bikeId: number;
    frameSize: string;
    wheelSize: string;
    gears: string;
    gearGroup: string;
    weight: string;
    color: string;
    suspension: string;
    brakeType: string;
    brakeSystem: string;
    frameType: string;
    frameMaterial: string;
    forkMaterial: string;
    wheelset: string;
  }

  export class BikeAdvancedSpecsClass implements BikeAdvancedSpecs {
    id: number;
    bikeId: number;
    frameSize: string;
    wheelSize: string;
    gears: string;
    gearGroup: string;
    weight: string;
    color: string;
    suspension: string;
    brakeType: string;
    brakeSystem: string;
    frameType: string;
    frameMaterial: string;
    forkMaterial: string;
    wheelset: string;
    constructor(id: number, bikeId: number, frameSize: string, wheelSize: string, gears: string, gearGroup: string, weight: string, color: string, suspension: string, brakeType: string, brakeSystem: string, frameType: string, frameMaterial: string, forkMaterial: string, wheelset: string) {
      this.id = id;
      this.bikeId = bikeId;
      this.frameSize = frameSize;
      this.wheelSize = wheelSize;
      this.gears = gears;
      this.gearGroup = gearGroup;
      this.weight = weight;
      this.color = color;
      this.suspension = suspension;
      this.brakeType = brakeType;
      this.brakeSystem = brakeSystem;
      this.frameType = frameType;
      this.frameMaterial = frameMaterial;
      this.forkMaterial = forkMaterial;
      this.wheelset = wheelset;
    }
  }
