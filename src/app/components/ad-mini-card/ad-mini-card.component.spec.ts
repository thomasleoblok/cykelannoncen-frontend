import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AdMiniCardComponent } from './ad-mini-card.component';

describe('AdMiniCardComponent', () => {
  let component: AdMiniCardComponent;
  let fixture: ComponentFixture<AdMiniCardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdMiniCardComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AdMiniCardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
