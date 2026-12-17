import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  ArrowRight,
  DownloadSimple,
  Play,
  X,
  CornersOut,
  VirtualReality,
  Code,
  SlidersHorizontal,
} from '@phosphor-icons/react';
import SteeringGuide from './SteeringGuide';
import templates from './templates.json';
import CinematicShowroom, { GameplayShowcase, ProductCampaign, CampaignImage } from './CinematicShowroom';

export type VehicleTemplate = (typeof templates)[number];
export { templates };
export const templatePath = (item: VehicleTemplate) => `/templates/${item.slug}/`;
const media = (name: string) => `/assets/templates/${name}.webp`;
const store = 'https://www.fab.com/sellers/Playframe%20Vault';

function TemplateImage({ item, eager = false }: { item: VehicleTemplate; eager?: boolean }) {
  return (
    <img
      src={media(item.image)}
      srcSet={`${media(`${item.image}-small`)} 720w, ${media(item.image)} 1280w`}
      sizes="(max-width: 760px) 100vw, 65vw"
      alt={item.imageAlt}
      width="1280"
      height="720"
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
    />
  );
}

function Eyebrow({ children }: { children: string }) {
  return (
    <p className="eyebrow">
      <span aria-hidden="true" />
      {children}
    </p>
  );
}

function Mark({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 110" fill="currentColor" aria-hidden="true">
      <path d="M43 5a5 5 0 0 1 6-4l40 14a10 10 0 0 1 7 10v58a6 6 0 0 1-8 6L62 79l18-12V31L43 18V5Z" />
      <path d="M57 105a5 5 0 0 1-6 4L11 95a10 10 0 0 1-7-10V27a6 6 0 0 1 8-6l26 10-18 12v36l37 13v13Z" />
    </svg>
  );
}

function Brand() {
  return (
    <a href="/" className="template-brand" aria-label="Playframe home">
      <Mark />
      <span>
        playframe<span>.</span>
      </span>
    </a>
  );
}

function TemplateHeader({ guide = false }: { guide?: boolean }) {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="template-header section-pad" id="top">
        <Brand />
        <nav aria-label="Main navigation">
          <a href="/#work">Work</a>
          <a href="/#about">Studio</a>
          <a href="/templates/" aria-current={guide ? undefined : 'page'}>
            VR templates
          </a>
        </nav>
        <a className="template-header-fab" href={store} target="_blank" rel="noreferrer">
          Fab store <ArrowUpRight aria-hidden="true" />
        </a>
      </header>
    </>
  );
}
function TemplateFooter() {
  return (
    <footer className="template-footer" id="contact">
      <div className="inquiry section-pad">
        <div>
          <Eyebrow>Custom development</Eyebrow>
          <h2>
            Have a vehicle
            <br />
            <em>in mind?</em>
          </h2>
        </div>
        <div>
          <p>
            Tell us what you’re building and which controls you need. We’ll help you choose a template or scope
            a custom build.
          </p>
          <a className="cinema-button" href="mailto:larion@playframe.studio?subject=Playframe%20VR%20templates">
            Talk to Playframe <ArrowUpRight aria-hidden="true" />
          </a>
        </div>
      </div>
      <div data-consent="" />
      <div className="template-footer-baseline section-pad">
        <Brand />
        <nav aria-label="Footer navigation">
          <a href="/templates/">All templates</a>
          <a href="/privacy/">Privacy</a>
          <span data-privacy="" />
        </nav>
        <a href="#top">Back to top ↑</a>
      </div>
    </footer>
  );
}

function Fleet() {
  const [active, setActive] = useState(0);
  const item = templates[active];
  return (
    <section className="fleet section-pad" id="choose" aria-labelledby="collection-title">
      <div className="template-section-heading">
        <h2 id="collection-title">
          All seven <em>vehicles.</em>
        </h2>
        <span>Unreal Engine 5.8 · OpenXR</span>
      </div>
      <div className="fleet-body">
        <div className="fleet-display">
          <a href={templatePath(item)} aria-label={'Explore ' + item.name} key={item.slug}>
            <CampaignImage item={item} />
          </a>
          <p>{item.summary}</p>
          <span className="vehicle-media-label">Promotional artwork</span>
        </div>
        <nav aria-label="Browse all seven templates">
          {templates.map((vehicle, i) => (
            <a
              href={templatePath(vehicle)}
              key={vehicle.slug}
              data-active={active === i}
              onFocus={() => setActive(i)}
              onMouseEnter={() => setActive(i)}
            >
              <span>0{i + 1}</span>
              <TemplateImage item={vehicle} />
              <h3>{vehicle.name}</h3>
              <ArrowUpRight aria-hidden="true" />
            </a>
          ))}
        </nav>
      </div>
    </section>
  );
}

function Catalogue() {
  const [active, setActive] = useState(0);
  return (
    <>
      <TemplateHeader />
      <main id="main" className="template-main">
        <CinematicShowroom selected={active} onSelect={setActive} />
        <GameplayShowcase active={active} setActive={setActive} />
        <Fleet />
        <section className="template-principles section-pad" aria-label="How to get started">
          <div>
            <VirtualReality aria-hidden="true" />
            <h2>Test the demo.</h2>
            <p>
              Find available Windows and Quest demos on each template page. Check the feel on your own hardware.
            </p>
          </div>
          <div>
            <SlidersHorizontal aria-hidden="true" />
            <h2>Check the setup.</h2>
            <p>
              Explore the illustrated guides, editor settings and Blueprint workflows before choosing your
              starting point.
            </p>
          </div>
          <div>
            <Code aria-hidden="true" />
            <h2>Open in Unreal.</h2>
            <p>Get the plugin on Fab, follow its setup guide, and adapt the vehicle to your Unreal project.</p>
          </div>
        </section>
        <section className="guide-teaser section-pad">
          <div>
            <p className="eyebrow">Playframe field notes</p>
            <h2>Build a wheel you can reach for.</h2>
            <p>A practical guide to the seat, steering frame and VR hand grips.</p>
          </div>
          <a className="text-link" href="/guides/vr-steering-wheel-unreal/">
            Read the steering guide <ArrowUpRight aria-hidden="true" />
          </a>
        </section>
        <section className="catalogue-faq section-pad">
          <Eyebrow>Before you get started</Eyebrow>
          <h2>Template questions.</h2>
          <details>
            <summary>Are these games or development templates?</summary>
            <p>
              The packaged demos let you try the vehicles. The plugins include editable systems and content for
              Unreal Engine projects.
            </p>
          </details>
          <details>
            <summary>Which engine version and headsets do they support?</summary>
            <p>
              The current collection targets Unreal Engine 5.8. Each product page links its hardware scope,
              dependencies and setup guide. Try the relevant demo on your target hardware before buying.
            </p>
          </details>
          <details>
            <summary>Where do I buy them?</summary>
            <p>
              Purchases, current pricing and Personal/Professional license choices are handled on{' '}
              <a href={store} target="_blank" rel="noreferrer">
                Playframe Vault on Fab
              </a>
              . Each template is a separate product.
            </p>
          </details>
          <details>
            <summary>Do you make other assets?</summary>
            <p>
              Yes. You can also explore Epic Maze Generator and Epic Static Maze Pack in{' '}
              <a href={store} target="_blank" rel="noreferrer">
                our Fab store
              </a>
              .
            </p>
          </details>
        </section>
      </main>
      <TemplateFooter />
    </>
  );
}

function ProductPage({ item }: { item: VehicleTemplate }) {
  const [enlarged, setEnlarged] = useState<{ image: string; alt: string } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (enlarged && !dialog.current?.open) dialog.current?.showModal();
  }, [enlarged]);
  const gallery = [
    { image: item.image, alt: item.imageAlt, caption: 'A view from the included demo.' },
    ...item.gallery,
  ];
  return (
    <>
      <TemplateHeader />
      <main id="main" className="template-main">
        <ProductCampaign item={item} />
        <section className="template-overview section-pad">
          <div>
            <Eyebrow>What’s included</Eyebrow>
            <h2>{item.tagline}</h2>
          </div>
          <div>
            <p>{item.description}</p>
            <div className="template-tags">
              {item.highlights.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>
          </div>
        </section>
        <section className="template-feature-grid section-pad" aria-label="Included features">
          {item.features.map((feature, index) => (
            <article key={feature.title}>
              <span>0{index + 1}</span>
              <h3>{feature.title}</h3>
              <p>{feature.body}</p>
            </article>
          ))}
        </section>
        <section className="template-gallery section-pad" aria-labelledby="gallery-title">
          <div className="template-section-heading">
            <h2 id="gallery-title">A closer look.</h2>
            <span>From the product</span>
          </div>
          <div className="template-gallery-grid">
            {gallery.map((frame) => (
              <figure key={frame.image}>
                <a
                  href={media(frame.image)}
                  onClick={(event) => {
                    event.preventDefault();
                    setEnlarged(frame);
                  }}
                  aria-label={`Enlarge: ${frame.alt}`}
                >
                  <img
                    src={media(frame.image)}
                    alt={frame.alt}
                    loading="lazy"
                    decoding="async"
                    width="1280"
                    height="720"
                  />
                  <span>
                    <CornersOut aria-hidden="true" />
                  </span>
                </a>
                <figcaption>{frame.caption}</figcaption>
              </figure>
            ))}
          </div>
          <p className="template-media-note">{item.mediaNote}</p>
        </section>
        <section id="film" className="template-film section-pad" aria-labelledby="film-title">
          <div className="template-section-heading">
            <h2 id="film-title">See it in motion.</h2>
            {!item.video && (
              <a className="text-link" href={item.videoLink} target="_blank" rel="noreferrer">
                <Play aria-hidden="true" />
                {item.videoLabel}
                <ArrowUpRight aria-hidden="true" />
              </a>
            )}
          </div>
          {item.video ? (
            <>
              <video
                controls
                playsInline
                preload="none"
                poster={media(item.image)}
                aria-label={`${item.name} trailer`}
              >
                <source src={item.video} type="video/webm" />
                <a href={item.video}>Open the trailer</a>
              </video>
              <div className="template-film-caption">
                <span>{item.videoLabel}</span>
                {item.videoLink && (
                  <a href={item.videoLink} target="_blank" rel="noreferrer">
                    Watch on YouTube <ArrowUpRight aria-hidden="true" />
                  </a>
                )}
                <a href={item.video} target="_blank" rel="noreferrer">
                  Open video file <ArrowUpRight aria-hidden="true" />
                </a>
              </div>
              {item.musicCredit && (
                <p className="template-media-note">
                  Trailer music ·{' '}
                  <a
                    href="https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1300046"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Dream Culture by Kevin MacLeod
                  </a>
                  ,{' '}
                  <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
                    CC BY 4.0
                  </a>
                  . Edited excerpt with fades and adjusted level. The track appears only in the trailer.
                </p>
              )}
            </>
          ) : (
            <p className="template-media-note">
              Watch the published footage and walkthrough using the link above.
            </p>
          )}
        </section>
        <section className="template-downloads section-pad" id="downloads" aria-labelledby="downloads-title">
          <div>
            <Eyebrow>Explore before you buy</Eyebrow>
            <h2 id="downloads-title">
              Demos <em>&amp; guides.</em>
            </h2>
            <p>
              Public demos and documentation, straight from the product listing. Files open on Google Drive.
            </p>
            <p className="template-download-note">
              Packaged demos let you try the vehicle. Some editable examples require the purchased plugin. Check
              the included guide for details.
            </p>
          </div>
          <div>
            <div className="template-resource-list">
              {item.downloads.map((resource) => (
                <a key={resource.url} href={resource.url} target="_blank" rel="noreferrer">
                  <DownloadSimple aria-hidden="true" />
                  <span>
                    <strong>{resource.label}</strong>
                    <span>{resource.detail}</span>
                  </span>
                  <ArrowUpRight aria-hidden="true" />
                </a>
              ))}
            </div>
            <a className="cinema-button" href={item.fab} target="_blank" rel="noreferrer">
              View on Fab <ArrowUpRight aria-hidden="true" />
            </a>
          </div>
        </section>
        {item.shortName === 'Car' && (
          <section className="guide-teaser section-pad">
            <div>
              <p className="eyebrow">Practical walkthrough</p>
              <h2>Set up physical VR steering.</h2>
              <p>Align your seat, steering frame and hand grips step by step.</p>
            </div>
            <a className="text-link" href="/guides/vr-steering-wheel-unreal/">
              Read the guide <ArrowUpRight aria-hidden="true" />
            </a>
          </section>
        )}
        <section className="template-requirements section-pad">
          <h2>Before you build.</h2>
          <div>
            {item.requirements.map((requirement) => (
              <p key={requirement}>{requirement}</p>
            ))}
            <a className="text-link" href={item.fab} target="_blank" rel="noreferrer">
              Full technical details on Fab <ArrowUpRight aria-hidden="true" />
            </a>
          </div>
        </section>
        <section className="template-related section-pad" aria-labelledby="related-title">
          <div className="template-section-heading">
            <h2 id="related-title">Where next?</h2>
            <a className="text-link" href="/templates/">
              All templates <ArrowRight aria-hidden="true" />
            </a>
          </div>
          <div>
            {templates
              .filter((other) => other.slug !== item.slug)
              .map((other) => (
                <a key={other.slug} href={templatePath(other)}>
                  <TemplateImage item={other} />
                  <span>
                    {other.shortName}
                    <ArrowUpRight aria-hidden="true" />
                  </span>
                </a>
              ))}
          </div>
        </section>
      </main>
      <TemplateFooter />
      <dialog
        className="template-lightbox"
        ref={dialog}
        onClose={() => setEnlarged(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
        aria-label="Product image"
      >
        {enlarged && (
          <div>
            <button autoFocus type="button" aria-label="Close image" onClick={() => dialog.current?.close()}>
              <X />
            </button>
            <img src={media(enlarged.image)} alt={enlarged.alt} />
            <p>{enlarged.alt}</p>
          </div>
        )}
      </dialog>
    </>
  );
}

export default function Templates({ slug = '' }: { slug?: string }) {
  if (slug === 'vr-steering-wheel-unreal')
    return (
      <>
        <TemplateHeader guide />
        <SteeringGuide />
        <TemplateFooter />
      </>
    );
  const item = templates.find((template) => template.slug === slug);
  return item ? <ProductPage item={item} /> : <Catalogue />;
}
