export class User {
    userId?: number;
    firstName?: string;
    lastName?: string;
    email?: string;
    password?: string;
    phoneNumber?: string;
    city?: string;
    createdAt?: Date;
    role?: string;
  
    constructor(
      userId: number | undefined, 
      firstName: string | undefined, 
      lastName: string | undefined, 
      email: string | undefined,
      password: string | undefined,
      phoneNumber: string | undefined, 
      city: string | undefined,
      createdAt: Date | undefined
    ) {
        this.userId = userId;
        this.firstName = firstName;
        this.lastName = lastName;
        this.email = email;
        this.password = password;
        this.phoneNumber = phoneNumber;
        this.city = city;
        this.createdAt = createdAt;
    }
}

