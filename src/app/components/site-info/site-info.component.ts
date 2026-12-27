import { Component, OnInit } from '@angular/core';
import { SharedModule } from '../../shared.module';
import { SeoService } from '../../services/seo.service';

@Component({
  selector: 'app-site-info',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './site-info.component.html',
  styleUrl: './site-info.component.scss'
})
export class SiteInfoComponent implements OnInit {

  constructor(private seoService: SeoService) {}

  ngOnInit() {
    this.seoService.setPageMeta('Om Cykelannoncen', 'Læs om Cykelannoncen, vores mission og hvordan vi hjælper dig med at købe eller sælge din cykel sikkert og nemt.');
  }
}
