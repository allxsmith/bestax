import { Link } from 'react-router';
import { Icon } from '@allxsmith/bestax-bulma';
import { choice, defineWidget } from '../blocks/widget-board';
import {
  CAMERA_OPTIONS,
  CAMERAS,
  CameraView,
  KINDS,
  quietLine,
} from '../composites/CameraView';
import { useHome } from '../home';

export const camera = defineWidget({
  id: 'camera',
  name: 'Camera',
  about: 'What one of them sees.',
  icon: 'video',
  sizes: ['large', 'wide'],
  isFull: true,
  settings: { camera: choice('Camera', CAMERA_OPTIONS, 'porch') },
  title: (_, labels) => labels.camera ?? 'Camera',
  component: function Camera({ settings }) {
    const { home, today } = useHome();
    const kind = KINDS.find(one => one === settings.camera) ?? 'porch';
    return (
      <div className="camera-tile">
        <CameraView home={home} kind={kind} />
        <Link to="/cameras" className="camera-name">
          <Icon name="video" />
          <strong>{CAMERAS[kind]}</strong>
          <span>{quietLine(today, kind)}</span>
        </Link>
      </div>
    );
  },
});
