import { useState } from 'react';
import {
  Button,
  Column,
  Columns,
  Icon,
  Modal,
  SegmentedControl,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  CAMERAS,
  CameraView,
  KINDS,
  quietLine,
  seenBy,
} from '../composites/CameraView';
import { Page, Sheet } from '../composites/Page';
import { closeGarage, since } from '../data/alerts';
import { useSettings } from '../data/settings';
import {
  byCasey,
  clock,
  deviceOf,
  hourOf,
  isOpen,
  monthDay,
  useHome,
  weekday,
} from '../home';
import type { Happening, Home } from '../hub';
import type { HomeCamera } from '../scenes/home-cameras';

interface Clip {
  id: string;
  kind: HomeCamera;
  title: string;
  /** What the camera saw then. */
  home: Home;
}

/** The names a clip goes by, where the history's words are about the door. */
const TITLES: Record<string, string> = {
  'Garage door opened': 'Casey drove in',
};

const clipsOf = (
  today: readonly Happening[],
  houseAt: (hour: number) => Home
): Clip[] =>
  KINDS.flatMap(kind =>
    seenBy(today, kind)
      .filter(one => one.hasClip)
      .map(one => ({
        id: `${kind}-${one.id}`,
        kind,
        title: TITLES[one.title ?? ''] ?? one.title ?? '',
        home: houseAt(hourOf(one.at)),
      }))
  ).sort((a, b) => b.home.at.getTime() - a.home.at.getTime());

function ClipButton({ clip, onPlay }: { clip: Clip; onPlay: () => void }) {
  return (
    <li>
      <button type="button" className="clip" onClick={onPlay}>
        <span className="clip-picture">
          <CameraView home={clip.home} kind={clip.kind} label="" />
          <Icon name="play" className="clip-play" />
        </span>
        <strong>{clip.title}</strong>
        <span className="quiet">
          {clock(clip.home.at)}
          <span className="is-sr-only">
            , {CAMERAS[clip.kind]} camera. Play
          </span>
        </span>
      </button>
    </li>
  );
}

const WORTH = ['A parcel on the step', 'Otto came home', 'Casey drove in'];

export function Cameras() {
  const { home, today, houseAt, run } = useHome();
  const { settings } = useSettings();
  const [view, setView] = useState('all');
  const [playing, setPlaying] = useState<Clip | null>(null);
  const clips = clipsOf(today, houseAt);
  const picked = clips.filter(clip => WORTH.includes(clip.title));
  const worth = (picked.length ? picked : clips.slice(0, 3)).reverse();
  const indoor = deviceOf(home, 'living-camera');
  const isCovered = indoor?.type !== 'camera' || indoor.covered;
  const isGarageOpen = isOpen(home, 'garage');
  const opened = since(today, 'garage-door', set => set.open === true);
  const play = (clip: Clip) => () => setPlaying(clip);

  const figure = (kind: HomeCamera) => (
    <figure key={kind} className={`camera is-${kind}`}>
      <CameraView home={home} kind={kind} label={`${CAMERAS[kind]}, live`} />
      <figcaption>
        <strong>{CAMERAS[kind]}</strong>
        <span>
          {kind === 'drive' && isGarageOpen
            ? `Garage open since ${clock(opened ?? home.at)}`
            : quietLine(today, kind)}
        </span>
        {kind === 'drive' && isGarageOpen && (
          <Button
            className="lamp-button"
            onClick={() => void run(closeGarage.changes, closeGarage.reason)}
          >
            Close it
          </Button>
        )}
      </figcaption>
    </figure>
  );

  return (
    <Page
      title="Cameras"
      lead="Three look outside. The one indoors keeps its lens covered while anyone’s home."
      action={
        <SegmentedControl
          aria-label="Show"
          value={view}
          onChange={setView}
          mb="0"
        >
          <SegmentedControl.Segment value="all">All</SegmentedControl.Segment>
          <SegmentedControl.Segment value="day">
            Day by day
          </SegmentedControl.Segment>
        </SegmentedControl>
      }
    >
      {view === 'all' ? (
        <>
          <div className="cameras">
            {(['drive', 'porch', 'garden'] as const).map(figure)}
          </div>
          <Columns isDesktop className="sheets">
            <Column sizeDesktop="4">
              <Sheet className="is-lens">
                <div className="lens">
                  <Icon
                    name={isCovered ? 'eye-slash' : 'eye'}
                    variant="regular"
                    size="large"
                  />
                </div>
                <Title as="h2" size="5" mb="1">
                  {isCovered
                    ? 'Living room is covered'
                    : 'Living room is watching'}
                </Title>
                <p className="quiet">
                  {settings.isIndoorCovered
                    ? `It opens only after Going out, and everyone with a key sees when it did. Last open ${isCovered ? 'Saturday, 2:10 to 5:40' : 'now'}.`
                    : 'It can watch while you’re home. Change that in Settings.'}
                </p>
                {!isCovered && (
                  <Button
                    mt="4"
                    onClick={() =>
                      void run(
                        [{ deviceId: 'living-camera', set: { covered: true } }],
                        byCasey('camera', 'Living room camera shut')
                      )
                    }
                  >
                    Cover it
                  </Button>
                )}
              </Sheet>
            </Column>
            <Column>
              <Sheet title="Worth a look today">
                {worth.length ? (
                  <ul className="clips" role="list">
                    {worth.map(clip => (
                      <ClipButton
                        key={clip.id}
                        clip={clip}
                        onPlay={play(clip)}
                      />
                    ))}
                  </ul>
                ) : (
                  <p className="quiet">Nothing has come by yet today.</p>
                )}
                <p className="quiet sheet-foot">
                  Clips stay {settings.clipDays} days, then they’re gone. Change
                  that in Settings.
                </p>
              </Sheet>
            </Column>
          </Columns>
        </>
      ) : (
        <Sheet title={`Today, ${weekday(home.at)}, ${monthDay(home.at)}`}>
          <ul className="clips is-many" role="list">
            {clips.map(clip => (
              <ClipButton key={clip.id} clip={clip} onPlay={play(clip)} />
            ))}
          </ul>
          <p className="quiet sheet-foot">
            This demo holds today’s clips only. A hub keeps the days before.
          </p>
        </Sheet>
      )}
      {playing && (
        <Modal
          active
          portal
          className="clip-modal"
          aria-label={playing.title}
          onClose={() => setPlaying(null)}
        >
          <figure className="camera">
            <CameraView
              home={playing.home}
              kind={playing.kind}
              label={`${CAMERAS[playing.kind]} at ${clock(playing.home.at)}: ${playing.title}`}
            />
            <figcaption>
              <strong>{playing.title}</strong>
              <span>
                {CAMERAS[playing.kind]}, {clock(playing.home.at)}
              </span>
            </figcaption>
          </figure>
        </Modal>
      )}
    </Page>
  );
}
