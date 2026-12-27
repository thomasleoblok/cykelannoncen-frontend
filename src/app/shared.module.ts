import { CommonModule, NgFor, NgIf } from '@angular/common';
import { NgModule } from '@angular/core';
import { MatButton, MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatCard, MatCardModule } from '@angular/material/card';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatError, MatFormFieldModule, MatLabel } from '@angular/material/form-field';
import {MatIconModule} from '@angular/material/icon';
import { ReactiveFormsModule } from '@angular/forms';
import { MatList, MatListItem, MatListModule } from '@angular/material/list';
import { RouterModule, RouterOutlet } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { MatOptionModule } from '@angular/material/core';
import { MatSelectModule } from '@angular/material/select';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, Sort } from '@angular/material/sort';
import { MatPaginator } from '@angular/material/paginator';
import {MatBadgeModule} from '@angular/material/badge';
import {MatGridListModule} from '@angular/material/grid-list';
import {MatExpansionModule} from '@angular/material/expansion';
import {MatTabsModule} from '@angular/material/tabs';
import {MatProgressSpinnerModule} from '@angular/material/progress-spinner';
import {MatSnackBarModule} from '@angular/material/snack-bar';
import { MatRadioModule } from '@angular/material/radio';
import { MatCheckboxModule } from '@angular/material/checkbox';

@NgModule({
 imports:[  CommonModule,
            MatCheckboxModule,
            MatButtonModule,
            MatButton,
            MatInputModule,
            MatCardModule,
            MatToolbarModule,
            MatSidenavModule,
            MatSlideToggleModule,
            MatFormFieldModule,
            MatError,
            MatCard,
            MatLabel,
            MatList,
            MatListModule,
            MatListItem,
            MatCardModule,
            MatIconModule,
            MatOptionModule,
            MatSelectModule,
            MatBadgeModule,
            MatExpansionModule,
            MatTabsModule,
            MatGridListModule,
            MatPaginatorModule,
            MatProgressSpinnerModule,
            MatSnackBarModule,
            MatRadioModule,
            MatSort, MatPaginator, 
            NgIf,
            NgFor,
            ReactiveFormsModule,
            RouterModule,
            RouterOutlet,
        ],
 declarations: [  ],
 exports:   [
                CommonModule,
                MatCheckboxModule,
                MatButtonModule,
                MatButton,
                MatInputModule,
                MatCardModule,
                MatToolbarModule,
                MatSidenavModule,
                MatSlideToggleModule,
                MatFormFieldModule,
                MatError,
                MatCard,
                MatLabel, 
                MatList,
                MatListModule,
                MatListItem,
                MatCardModule,
                MatIconModule,
                MatTabsModule,
                MatExpansionModule,
                MatOptionModule,
                MatGridListModule,
                MatSelectModule,
                MatPaginatorModule,
                MatBadgeModule,
                MatProgressSpinnerModule,
                MatSnackBarModule,
                MatRadioModule,
                MatSort, MatPaginator, 
                NgIf,
                NgFor,
                ReactiveFormsModule,
                RouterModule,
                RouterOutlet,
         ]
})
export class SharedModule { }
