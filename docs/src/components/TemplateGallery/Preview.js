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
 * pane. The screenshot shows until the frame has loaded.
 */
function LiveFrame({ demo, title, device, screenshot }) {
  const wrap = useRef(null);
  const [scale, setScale] = useState(1);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const element = wrap.current;
    if (!element) return undefined;
    // The observer calls back once as it starts, with the pane's width.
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
      style={{ height: device.height * scale }}
    >
      {!loaded && (
        <img
          src={screenshot}
          alt=""
          className={styles.frameShot}
          decoding="async"
        />
      )}
      <iframe
        src={demo}
        title={`The ${title} template's live demo`}
        className={styles.frame}
        style={{
          width: device.width,
          height: device.height,
          transform: `scale(${scale})`,
        }}
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
        onLoad={() => setLoaded(true)}
      />
    </div>
  );
}

/**
 * A look at the template: its home page's screenshot, in each width and
 * color scheme captured, and, where it has a live demo, the demo itself in a
 * frame at a desktop, tablet or phone width. Without captures it is the one
 * screenshot the docs keep.
 */
export default function Preview({ template }) {
  const { preview, demo, title } = template;
  const shotDevices = DEVICES.filter(device =>
    preview.views.some(view => view.viewport === device.id)
  );
  const schemes = [...new Set(preview.views.map(view => view.scheme))];
  const [live, setLive] = useState(false);
  const [deviceId, setDeviceId] = useState(DEVICES[0].id);
  const [scheme, setScheme] = useState(schemes[0]);
  const devices = live ? DEVICES : shotDevices;
  const device = DEVICES.find(item => item.id === deviceId);
  const view =
    preview.views.find(
      item => item.viewport === deviceId && item.scheme === scheme
    ) ?? preview.views.find(item => item.viewport === deviceId);
  const image = view?.image ?? preview.full;
  const src = useBaseUrl(image.src);
  const alt =
    `The home page of the ${title} template` +
    (view?.viewport === 'phone' ? ', on a phone' : '') +
    (view && schemes.length > 1 ? `, in its ${view.scheme} scheme` : '');
  return (
    <div className={styles.preview}>
      {(demo || devices.length > 1 || schemes.length > 1) && (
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
                  setDeviceId(DEVICES[0].id);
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
          {!live && schemes.length > 1 && (
            <Choice
              label="Color scheme"
              options={schemes.map(id => ({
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
        <LiveFrame demo={demo} title={title} device={device} screenshot={src} />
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
