import { Band, SectionHead } from '../blocks/marketing-kit';
import { OfferCta } from '../composites/OfferCta';
import { PageHeader } from '../composites/PageHeader';
import { PaymentOptions } from '../composites/PaymentOptions';
import { ServiceCatalog } from '../composites/ServiceCatalog';

export function Services() {
  return (
    <>
      <PageHeader
        icon="tooth"
        crumb="Services"
        title="Our services"
        text="Clear prices up front, and a plan you agree to before we start. Most visits are covered by insurance."
      />
      <Band>
        <ServiceCatalog />
      </Band>
      <Band tone="muted" aria-labelledby="paying-title">
        <SectionHead
          id="paying-title"
          icon="wallet"
          eyebrow="Paying for care"
          title="Insurance, membership or a payment plan"
        />
        <PaymentOptions />
      </Band>
      <OfferCta />
    </>
  );
}
