import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';

@Injectable({
  providedIn: 'root'
})
export class SeoService {

  constructor(
    private titleService: Title, 
    private metaService: Meta,
    @Inject(DOCUMENT) private doc: Document,
    @Inject(PLATFORM_ID) private platformId: Object
  ) { }

  updateTitle(title: string) {
    this.titleService.setTitle(title);
  }

  updateMetaTags(tags: { name: string, content: string }[]) {
    tags.forEach(tag => {
      this.metaService.updateTag({ name: tag.name, content: tag.content });
    });
  }

  setAdDetailMeta(adTitle: string, description: string, imageUrl?: string, price?: number, currency: string = 'DKK') {
    this.updateTitle(`${adTitle} | Cykelannoncen`);
    
    const metaTags = [
      { name: 'description', content: description },
      { name: 'og:title', content: `${adTitle} | Cykelannoncen` },
      { name: 'og:description', content: description },
      { name: 'twitter:card', content: 'summary_large_image' },
    ];

    if (imageUrl) {
      metaTags.push({ name: 'og:image', content: imageUrl });
      metaTags.push({ name: 'twitter:image', content: imageUrl });
    }

    this.updateMetaTags(metaTags);

    // Add Structured Data (JSON-LD)
    if (price !== undefined) {
      const structuredData = {
        "@context": "https://schema.org/",
        "@type": "Product",
        "name": adTitle,
        "image": imageUrl ? [imageUrl] : [],
        "description": description,
        "offers": {
          "@type": "Offer",
          "url": this.doc.location.href,
          "priceCurrency": currency,
          "price": price,
          "availability": "https://schema.org/InStock",
          "itemCondition": "https://schema.org/UsedCondition"
        }
      };
      this.setStructuredData(structuredData);
    }
    
    this.setCanonicalUrl();
  }

  setPageMeta(title: string, description: string) {
    this.updateTitle(`${title} | Cykelannoncen`);
    this.updateMetaTags([
      { name: 'description', content: description },
      { name: 'og:title', content: `${title} | Cykelannoncen` },
      { name: 'og:description', content: description }
    ]);
    this.setCanonicalUrl();
  }

  setCanonicalUrl(url?: string) {
    if (!isPlatformBrowser(this.platformId)) return;
    
    // Default to current URL if not provided
    const linkUrl = url || this.doc.location.href;
    
    // Check if link already exists
    let link: HTMLLinkElement | null = this.doc.querySelector('link[rel="canonical"]');
    
    if (!link) {
      link = this.doc.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.doc.head.appendChild(link);
    }
    
    link.setAttribute('href', linkUrl);
  }

  private setStructuredData(data: any) {
    if (!isPlatformBrowser(this.platformId)) return;
    
    let script = this.doc.querySelector('script[type="application/ld+json"]');
    if (!script) {
      script = this.doc.createElement('script');
      script.setAttribute('type', 'application/ld+json');
      this.doc.head.appendChild(script);
    }
    script.textContent = JSON.stringify(data);
  }
}
