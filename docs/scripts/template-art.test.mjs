/**
 * Every image a ported template ships is drawn by code, in
 * `template-art/scenes/<slug>.mjs`, and this holds each file to it: every
 * image git tracks in a ported template is one its scene draws, byte for
 * byte, and its provenance entry names that scene. So an image can only
 * change when the code that draws it does, and `draw.mjs` is how it changes.
 * A PNG exported from an SVG in the template's design/ is the exception: its
 * scene draws the SVG, and scripts/lib/template-images.mjs holds the PNG to
 * it. A template made for the gallery draws from the scene library instead,
 * as does a port whose art has moved there (`portedSlugs` in draw.mjs says
 * why), so neither has a scene here.
 */
import { strict as assert } from 'node:assert';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'vitest';

import { isImagePath, RECORD } from '../../scripts/lib/template-images.mjs';
import {
  fixtureRepo,
  PORT_MANIFEST,
  stage,
  writeManifest,
  writePart,
} from '../../scripts/lib/template-fixture.mjs';
import {
  readTemplates,
  templatePaths,
  trackedTemplates,
} from '../../scripts/lib/templates.mjs';
import {
  REPO,
  drawTemplate,
  method,
  portedSlugs,
  sceneSlugs,
} from './template-art/draw.mjs';
import {
  Scene,
  cos,
  material,
  renderScene,
  sin,
} from './template-art/voxel.mjs';

const { files } = templatePaths(trackedTemplates(REPO));
const slugs = portedSlugs(REPO);
// The ports whose art has moved to the scene library, so they have no module.
const moved = readTemplates(REPO)
  .templates.filter(t => t.origin.type === 'ported' && !slugs.includes(t.slug))
  .map(t => t.slug);

describe('which templates have a scene here', () => {
  it('holds a ported template to one, and an unreadable one, but not a template made for the gallery or a port that draws from the library', () => {
    const root = fixtureRepo();
    try {
      writeManifest(root, 'login');
      writeManifest(root, 'dental-clinic', {
        ...PORT_MANIFEST,
        title: 'Dental Clinic',
        origin: { type: 'original', author: { name: 'Alex Smith' } },
      });
      // A manifest the reader can't read keeps its template on the list.
      writeManifest(root, 'rent', { ...PORT_MANIFEST, kind: 'no-such-kind' });
      // A port whose manifest names a scene from the library draws from it.
      writePart(root, 'scene:lighthouse');
      writeManifest(root, 'hotel', {
        ...PORT_MANIFEST,
        title: 'Hotel',
        scenes: ['lighthouse'],
      });
      // Naming only an internal part, which draws nothing, leaves a port on
      // the list, whatever the part is called; so does a name with no part.
      writePart(root, 'scene:plumbing', { fields: { internal: true } });
      writeManifest(root, 'cv', {
        ...PORT_MANIFEST,
        title: 'CV',
        scenes: ['plumbing'],
      });
      writeManifest(root, 'tropico', {
        ...PORT_MANIFEST,
        title: 'Tropico',
        scenes: ['no-such-scene'],
      });
      stage(root);
      assert.deepEqual(portedSlugs(root), ['cv', 'login', 'rent', 'tropico']);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('template images', () => {
  it('has a scene for every ported template, and none for a template that is gone', () => {
    assert.deepEqual(sceneSlugs(), slugs);
  });

  it('finds no scene once the last module, and the folder with it, is gone', () => {
    assert.deepEqual(sceneSlugs(join(REPO, 'no-such-folder')), []);
  });

  it('leaves no image drawn by a retired module in a port that draws from the library', () => {
    for (const slug of moved) {
      // A port with no image file of its own has no record, and nothing left behind.
      const path = join(REPO, 'templates', slug, RECORD);
      if (!existsSync(path)) continue;
      const record = JSON.parse(readFileSync(path, 'utf8'));
      const left = record.images
        .filter(e => e.method === method(slug))
        .map(e => e.path);
      assert.deepEqual(
        left,
        [],
        `templates/${slug} names scenes from the library but still ships images ` +
          `scenes/${slug}.mjs drew; redraw them from the library, or take the scenes out`
      );
    }
  });

  for (const slug of slugs) {
    describe(slug, async () => {
      const images = await drawTemplate(slug);
      const record = JSON.parse(
        readFileSync(join(REPO, 'templates', slug, RECORD), 'utf8')
      );
      // No scene draws an image the maintainer keeps as someone else's,
      // recorded as such, or a PNG exported from a source in design/, which
      // the image check holds to that source (export.mjs beside draw.mjs).
      const undrawn = new Set(
        record.images
          .filter(e => e.origin === 'third-party' || e.exportOf)
          .map(e => e.path)
      );
      const tracked = files
        .filter(f => f.path.startsWith(`${slug}/`) && isImagePath(f.path))
        .map(f => f.path.slice(slug.length + 1))
        .filter(path => !undrawn.has(path))
        .sort();

      it('draws exactly the images the template ships', () => {
        assert.deepEqual(images.map(i => i.path).sort(), tracked);
      });

      it('ships each image as its scene draws it', () => {
        for (const { path, svg } of images) {
          const file = readFileSync(
            join(REPO, 'templates', slug, path),
            'utf8'
          );
          assert.ok(
            file === svg,
            `templates/${slug}/${path} differs from what scenes/${slug}.mjs draws; ` +
              `run node docs/scripts/template-art/draw.mjs ${slug}`
          );
        }
      });

      it('records each image as drawn by its scene', () => {
        for (const { path, depicts } of images) {
          const entry = record.images.find(e => e.path === path);
          assert.ok(entry, `${RECORD} has no entry for ${path}`);
          assert.equal(entry.method, method(slug));
          assert.equal(entry.depicts, depicts);
        }
      });
    });
  }
});

describe('the renderer', () => {
  // Once every port draws from the library, no module is left to draw.
  it.skipIf(sceneSlugs().length === 0)(
    'draws the same bytes twice',
    async () => {
      const [slug] = sceneSlugs();
      const [first] = await drawTemplate(slug);
      const [again] = await drawTemplate(slug);
      assert.equal(first.svg, again.svg);
    }
  );

  it('keeps sin and cos within a hair of the engine', () => {
    for (let x = -20; x <= 20; x += 0.37) {
      assert.ok(Math.abs(sin(x) - Math.sin(x)) < 1e-8, `sin(${x})`);
      assert.ok(Math.abs(cos(x) - Math.cos(x)) < 1e-8, `cos(${x})`);
    }
  });

  it('draws only the faces the viewer can see', () => {
    const red = material({ color: '#ff0000' });
    const one = new Scene().set(0, 0, 0, red);
    const two = new Scene().set(0, 0, 0, red).set(1, 0, 0, red);
    const count = s =>
      (renderScene(s, { light: false }).body.match(/M/g) ?? []).length;
    // A lone block shows three faces, merged into one path of three parallelograms.
    assert.equal(count(one), 3);
    // Two side by side merge their tops and their left faces, and the right
    // face of the first is hidden by the second.
    assert.equal(count(two), 3);
  });

  it('leaves a buried block out of the drawing', () => {
    const grey = material({ color: '#808080' });
    const solid = new Scene().box(0, 0, 0, 3, 3, 3, grey);
    const hollow = new Scene().box(0, 0, 0, 3, 3, 3, grey).set(1, 1, 1, null);
    assert.equal(renderScene(solid).body, renderScene(hollow).body);
  });
});
