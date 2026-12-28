import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowUpRight, Play, ArrowRight } from '@phosphor-icons/react';
import templates from './templates.json';

type Vehicle = (typeof templates)[number];
const asset = (name: string) => `/assets/templates/${name}.webp`;
const path = (item: Vehicle) => `/templates/${item.slug}/`;
export const campaign = (item: Vehicle) => `${item.slug.replace('vr-', '').replace('-template', '')}-campaign`;

export function CampaignImage({ item, eager = false }: { item: Vehicle; eager?: boolean }) {
  return (
    <img
      className="campaign-image"
      src={asset(campaign(item))}
      srcSet={`${asset(campaign(item) + '-small')} 960w, ${asset(campaign(item))} 1920w`}
      sizes="100vw"
      width="1920"
      height="1080"
      alt={`Cinematic promotional artwork for ${item.name}`}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : 'auto'}
    />
  );
}

// Both tablists share one selection. Move only the horizontal strip, even
// when a change originated in the other section further down the page.
function useSelectedTab(active: number) {
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = strip.current;
    const selected = row?.querySelector<HTMLElement>('[aria-selected=true]');
    if (!row || !selected || row.scrollWidth <= row.clientWidth) return;
    const left = selected.getBoundingClientRect().left - row.getBoundingClientRect().left;
    if (left < 0 || left + selected.offsetWidth > row.clientWidth) {
      row.scrollBy({ left: left - (row.clientWidth - selected.offsetWidth) / 2, behavior: 'instant' });
    }
  }, [active]);
  return strip;
}

function VehicleTabs({
  active,
  setActive,
  prefix,
}: {
  active: number;
  setActive: (value: number) => void;
  prefix: string;
}) {
  const strip = useSelectedTab(active);
  const navigate = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const key = event.key;
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(key)) return;
    event.preventDefault();
    const next =
      key === 'Home'
        ? 0
        : key === 'End'
          ? templates.length - 1
          : (index + (key === 'ArrowRight' ? 1 : templates.length - 1)) % templates.length;
    setActive(next);
    document.getElementById(`${prefix}-${next}`)?.focus();
  };
  return (
    <div ref={strip} className="cinema-tabs" role="tablist" aria-label="Choose a template">
      {templates.map((item, index) => (
        <button
          id={`${prefix}-${index}`}
          key={item.slug}
          type="button"
          role="tab"
          aria-selected={active === index}
          aria-controls={`${prefix}-panel`}
          tabIndex={active === index ? 0 : -1}
          onClick={() => setActive(index)}
          onKeyDown={(e) => navigate(e, index)}
        >
          <img src={asset(campaign(item) + '-small')} width="320" height="180" alt="" loading="lazy" />
          <span>
            <small>0{index + 1}</small>
            {item.shortName}
          </span>
        </button>
      ))}
    </div>
  );
}

export function GameplayShowcase({
  active,
  setActive,
}: {
  active: number;
  setActive: (value: number) => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const strip = useSelectedTab(active);
  const item = templates[active];
  useEffect(() => {
    const node = video.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) node.pause();
      },
      { threshold: 0.1 },
    );
    observer.observe(node);
    const hide = () => {
      if (document.hidden) node.pause();
    };
    document.addEventListener('visibilitychange', hide);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', hide);
    };
  }, [active]);
  return (
    <section className="cinema-gameplay section-pad" id="gameplay" aria-labelledby="gameplay-title">
      <div className="cinema-editorial-heading">
        <h2 id="gameplay-title">
          In the <em>headset.</em>
        </h2>
        <div>
          <p>Choose a template to see how its controls work in Unreal Engine.</p>
          <span>Actual Unreal Engine capture</span>
        </div>
      </div>
      <div className="cinema-film" id="gameplay-panel" role="tabpanel" aria-labelledby={`gameplay-${active}`}>
        {item.video ? (
          <video
            key={item.slug}
            ref={video}
            controls
            playsInline
            preload="none"
            poster={asset(item.gallery[0].image)}
            aria-label={`${item.name} gameplay`}
          >
            <source src={item.video} type="video/webm" />
          </video>
        ) : (
          <a href={item.videoLink} target="_blank" rel="noreferrer">
            <img
              src={asset(item.gallery[0].image)}
              alt={item.gallery[0].alt}
              width="1280"
              height="720"
              loading="lazy"
            />
            <span className="cinema-film-toggle">
              <Play weight="fill" />
              Watch on {item.shortName === 'Motorcycle' ? 'YouTube' : 'Fab'}
              <ArrowUpRight />
            </span>
          </a>
        )}
      </div>
      <div className="cinema-film-foot">
        <p>{item.mediaNote}</p>
        <a href={path(item)}>
          Explore {item.shortName.toLowerCase()} <ArrowUpRight aria-hidden="true" />
        </a>
      </div>
      <div ref={strip} className="cinema-text-tabs" role="tablist" aria-label="Choose gameplay">
        {templates.map((vehicle, index) => (
          <button
            id={`gameplay-${index}`}
            type="button"
            role="tab"
            aria-selected={active === index}
            aria-controls="gameplay-panel"
            key={vehicle.slug}
            tabIndex={active === index ? 0 : -1}
            onKeyDown={(event) => {
              if (['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) {
                event.preventDefault();
                const next =
                  event.key === 'Home'
                    ? 0
                    : event.key === 'End'
                      ? templates.length - 1
                      : (index + (event.key === 'ArrowRight' ? 1 : templates.length - 1)) % templates.length;
                video.current?.pause();
                setActive(next);
                document.getElementById(`gameplay-${next}`)?.focus();
              }
            }}
            onClick={() => {
              video.current?.pause();
              setActive(index);
            }}
          >
            <small>0{index + 1}</small>
            {vehicle.shortName}
          </button>
        ))}
      </div>
      {item.musicCredit && (
        <p className="cinema-credit">
          Music ·{' '}
          <a href="https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1300046">
            Dream Culture — Kevin MacLeod
          </a>
          , <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Edited with fades and level
          changes.
        </p>
      )}
    </section>
  );
}

const prompts: Record<string, [string, string]> = {
  Car: ['Take the', 'wheel'],
  Helicopter: ['Lift', 'off'],
  Boat: ['Make a', 'wake'],
  'Jet ski': ['Skim the', 'waves'],
  Motorcycle: ['Lean into', 'the turn'],
  Spaceship: ['Leave', 'orbit'],
  Forklift: ['Lift a', 'pallet'],
  Mech: ['Take a', 'step'],
  Sports: ['Play a', 'round'],
};

// Swipes change scenes only when a gesture is unambiguously horizontal.
function useSceneControls(index: number, count: number, choose: (n: number) => void) {
  const origin = useRef({ x: 0, y: 0 });
  function move(n: number) {
    const next = (n + count) % count;
    choose(next);
  }
  return {
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      if (e.pointerType !== 'mouse') return;
      const rect = e.currentTarget.getBoundingClientRect();
      e.currentTarget.style.setProperty(
        '--pointer-x',
        ((e.clientX - rect.left) / rect.width - 0.5) * 1.6 + '%',
      );
      e.currentTarget.style.setProperty(
        '--pointer-y',
        ((e.clientY - rect.top) / rect.height - 0.5) * 1.6 + '%',
      );
    },
    onTouchStart: (e: React.TouchEvent<HTMLElement>) => {
      if (e.touches.length !== 1 || (e.target as Element).closest('a, button, [role=tablist]')) {
        origin.current.x = -1;
        return;
      }
      const p = e.touches[0];
      origin.current = { x: p.clientX, y: p.clientY };
    },
    onTouchEnd: (e: React.TouchEvent<HTMLElement>) => {
      if (origin.current.x < 0 || e.changedTouches.length !== 1) return;
      const p = e.changedTouches[0],
        dx = p.clientX - origin.current.x,
        dy = p.clientY - origin.current.y;
      if (Math.abs(dx) > 48 && Math.abs(dx) > 1.8 * Math.abs(dy)) move(index + (dx > 0 ? -1 : 1));
    },
  };
}

export default function CinematicShowroom({
  selected,
  onSelect,
}: {
  selected: number;
  onSelect: (i: number) => void;
}) {
  const item = templates[selected];
  const [start, end] = prompts[item.shortName];
  const interaction = useSceneControls(selected, templates.length, onSelect);
  return (
    <section className="showroom" aria-label="VR templates" data-vehicle={item.slug} {...interaction}>
      <div className="showroom-art" key={item.slug}>
        <CampaignImage item={item} eager />
      </div>
      <div
        className="showroom-copy section-pad"
        role="tabpanel"
        id="collection-vehicle-panel"
        aria-labelledby={'collection-vehicle-' + selected}
      >
        <p className="cinema-eyebrow">
          VR templates <span>/</span> Unreal Engine
        </p>
        <h1 key={item.name} aria-live="polite">
          {start} <br />
          <em>
            {end}
            <span>.</span>
          </em>
        </h1>
        <p className="summary">{item.summary}</p>
        <div className="cinema-actions">
          <a className="cinema-button" href={path(item)}>
            Explore {item.shortName.toLowerCase()} <ArrowUpRight aria-hidden="true" />
          </a>
          <a className="cinema-play" href="#gameplay">
            <Play weight="fill" aria-hidden="true" />
            Watch gameplay
          </a>
        </div>
      </div>
      <div className="showroom-foot section-pad">
        <div className="lineup">
          <a href="#choose">All {templates.length} templates ↓</a>
          <span>Promotional artwork</span>
        </div>
        <VehicleTabs active={selected} setActive={onSelect} prefix="collection-vehicle" />
      </div>
    </section>
  );
}

export function ProductCampaign({ item }: { item: Vehicle }) {
  const [view, setView] = useState(0);
  const frames = [
    { name: 'Key art', image: campaign(item), alt: item.name + ' promotional art' },
    { name: 'In engine', image: item.image, alt: item.imageAlt },
    ...item.gallery.map((x, i) => ({
      name: 'tabLabel' in x ? x.tabLabel : i === 0 ? 'Controls' : item.shortName === 'Spaceship' ? 'Docking' : 'Airfield',
      image: x.image,
      alt: x.alt,
    })),
  ];
  const [vehicleTitle, version] = item.name.split(' Template');
  const current = frames[view];
  const interaction = useSceneControls(view, frames.length, setView);
  return (
    <section className="showroom product" aria-label={item.name} data-vehicle={item.slug} {...interaction}>
      <div
        id="campaign-view"
        role="tabpanel"
        aria-label={current.name}
        className={'showroom-art' + (view ? ' actual' : '')}
        key={current.image}
      >
        {view ? (
          <img
            className="campaign-image"
            src={asset(current.image)}
            alt={current.alt}
            width="1280"
            height="720"
          />
        ) : (
          <CampaignImage item={item} eager />
        )}
      </div>
      <div className="showroom-copy section-pad">
        <p className="cinema-eyebrow">
          {item.category} <span>/</span> {item.engineVersions ?? 'Unreal Engine 5.8'}
        </p>
        <h1>
          {vehicleTitle}
          <br />{' '}
          <em>
            Template{version}
            <span>.</span>
          </em>
        </h1>
        <p className="summary">{item.summary}</p>
        <div className="cinema-actions">
          <a className="cinema-button" href={item.fab} target="_blank" rel="noreferrer">
            View on Fab <ArrowUpRight aria-hidden="true" />
          </a>
          <a className="cinema-play" href="#downloads">
            Try a demo <span>↓</span>
          </a>
        </div>
      </div>
      <div className="showroom-foot section-pad">
        <a className="cinema-play" href="#film">
          <Play weight="fill" aria-hidden="true" />
          Gameplay
        </a>
        <div className="views" role="tablist" aria-label="Change the product view">
          {frames.map((f, i) => (
            <button
              key={f.image}
              role="tab"
              aria-selected={view === i}
              aria-controls="campaign-view"
              tabIndex={view === i ? 0 : -1}
              onClick={() => setView(i)}
              onKeyDown={(e) => {
                const n = frames.length,
                  index = (
                    {
                      ArrowLeft: (view + n - 1) % n,
                      ArrowRight: (view + 1) % n,
                      Home: 0,
                      End: n - 1,
                    } as Record<string, number>
                  )[e.key];
                if (index === undefined) return;
                e.preventDefault();
                setView(index);
                e.currentTarget.parentElement?.querySelectorAll('button')[index]?.focus();
              }}
            >
              <img src={asset(f.image + (i < 2 ? '-small' : ''))} alt="" />
              {f.name}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
