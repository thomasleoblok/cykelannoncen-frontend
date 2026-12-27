import { Component } from '@angular/core';
import { SharedModule } from '../../shared.module';
import { UserCreateComponent } from '../user-create/user-create.component';
import { UserLoginComponent } from '../user-login/user-login.component';

@Component({
  selector: 'app-signup-login',
  standalone: true,
  imports: [SharedModule, UserCreateComponent, UserLoginComponent],
  templateUrl: './signup-login.component.html',
  styleUrl: './signup-login.component.scss'
})
export class SignupLoginComponent {

}
