import { toast } from '@allxsmith/bestax-bulma';
import { StoreButtons } from '../blocks/app-download';
import { APP, STORES } from '../content';

/**
 * The store buttons. Rainpip isn't a real app, so picking a store says so;
 * once a store in content.tsx has an `href`, its button goes there instead.
 */
export function Stores() {
  return (
    <StoreButtons
      stores={STORES}
      onPick={store => {
        if (store.href) return;
        toast.show({
          message: `${APP.name} is invented, so it has no page in the ${store.name}. Add your app’s address in src/content.tsx.`,
          position: 'bottom-center',
          duration: 6000,
          closable: true,
        });
      }}
    />
  );
}
