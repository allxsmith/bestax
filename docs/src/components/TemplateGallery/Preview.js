import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import useBaseUrl from '@docusaurus/useBaseUrl';
import styles from './styles.module.css';

/**
 * The widths a template is shown at, in CSS pixels, with a window height
 * for the live demo. The screenshots come in the first and the last.
 */
const DEVICES = [
  { id: 'desktop', label: 'Desktop', width: 1440, height: 900 },
  { id: 'tablet', label: 'Tablet', width: 768, height: 1024 },
  { id: 'phone', label: 'Phone', width: 390, height: 844 },
];

const SCHEME_LABELS = { light: 'Light', dark: 'Dark' };

/** A set of buttons that pick one option, in Infima's button group. */
function Choice({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="button-group">
      {options.map(option => (
        <button
          type="button"
          key={option.id}
          className={clsx(
            'button button--sm button--secondary',
            option.id === value && 'button--active'
          )}
          aria-pressed={option.id === value}
          onClick={() => onChange(option.id)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/**
 * The live demo in a frame, at a device's width, scaled down to fit the
 * pane. The screenshot shows over the frame until the frame has loaded, and
 * the frame stays hidden until the pane is measured, so it never flashes at
 * its full size.
 */
function LiveFrame({ demo, title, device, screenshot }) {
  const wrap = useRef(null);
  const [scale, setScale] = useState(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const element = wrap.current;
    if (!element) return undefined;
    // The observer calls back as it starts, before the next paint, with the
    // pane's width, and again each time the pane changes size.
    const observer = new ResizeObserver(() =>
      setScale(Math.min(1, element.clientWidth / device.width))
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [device.width]);
  return (
    <div
      ref={wrap}
      className={styles.frameWrap}
      style={{ height: device.height * (scale ?? 0) }}
    >
      <iframe
        src={demo}
        title={`The ${title} template's live demo`}
        className={styles.frame}
        style={{
          width: device.width,
          height: device.height,
          transform: `scale(${scale ?? 0})`,
          visibility: scale === null ? 'hidden' : 'visible',
        }}
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
        onLoad={() => setLoaded(true)}
      />
      {!loaded && (
        <img
          src={screenshot}
          alt=""
          className={styles.frameShot}
          decoding="async"
        />
      )}
    </div>
  );
}

/**
 * A look at the template: the screenshot of the page its card shows (its
 * home page unless its manifest names another), in each width and color
 * scheme captured, and, where it has a live demo, the demo itself, opened at
 * that page, in a frame at a desktop, tablet or phone width. Without
 * captures it is the one screenshot the docs keep.
 */
export default function Preview({ template }) {
  const { preview, demo, title } = template;
  const shotDevices = DEVICES.filter(device =>
    preview.views.some(view => view.viewport === device.id)
  );
  const schemes = [...new Set(preview.views.map(view => view.scheme))];
  const [live, setLive] = useState(false);
  const firstDevice = (shotDevices[0] ?? DEVICES[0]).id;
  const [deviceId, setDeviceId] = useState(firstDevice);
  const [chosenScheme, setScheme] = useState(schemes[0]);
  const devices = live ? DEVICES : shotDevices;
  const device = DEVICES.find(item => item.id === deviceId);
  // The schemes captured in this width; a scheme picked in another width
  // that this one lacks gives way to the first it has, so the pressed button
  // is always the picture shown.
  const shownSchemes = schemes.filter(id =>
    preview.views.some(item => item.viewport === deviceId && item.scheme === id)
  );
  const scheme = shownSchemes.includes(chosenScheme)
    ? chosenScheme
    : shownSchemes[0];
  const view = preview.views.find(
    item => item.viewport === deviceId && item.scheme === scheme
  );
  const image = view?.image ?? preview.full;
  const src = useBaseUrl(image.src);
  const alt =
    (preview.page.path === '/'
      ? 'The home page'
      : `The ${preview.page.title} page`) +
    ` of the ${title} template` +
    (view?.viewport === 'phone' ? ', on a phone' : '') +
    (view && shownSchemes.length > 1 ? `, in its ${view.scheme} scheme` : '');
  return (
    <div className={styles.preview}>
      {(demo || devices.length > 1 || shownSchemes.length > 1) && (
        <div className={styles.previewBar}>
          {demo && (
            <Choice
              label="Show"
              options={[
                { id: 'shot', label: 'Screenshot' },
                { id: 'live', label: 'Live demo' },
              ]}
              value={live ? 'live' : 'shot'}
              onChange={id => {
                setLive(id === 'live');
                // The tablet width is the live demo's alone.
                if (id === 'shot' && !shotDevices.includes(device)) {
                  setDeviceId(firstDevice);
                }
              }}
            />
          )}
          {devices.length > 1 && (
            <Choice
              label="Width"
              options={devices}
              value={deviceId}
              onChange={setDeviceId}
            />
          )}
          {!live && shownSchemes.length > 1 && (
            <Choice
              label="Color scheme"
              options={shownSchemes.map(id => ({
                id,
                label: SCHEME_LABELS[id] ?? id,
              }))}
              value={scheme}
              onChange={setScheme}
            />
          )}
        </div>
      )}
      {live ? (
        <LiveFrame
          demo={
            template.pages.find(item => item.path === preview.page.path)?.url ??
            demo
          }
          title={title}
          device={device}
          screenshot={src}
        />
      ) : (
        <img
          src={src}
          alt={alt}
          width={image.width}
          height={image.height}
          className={clsx(
            styles.previewShot,
            view?.viewport === 'phone' && styles.previewPhone
          )}
          decoding="async"
        />
      )}
    </div>
  );
}
