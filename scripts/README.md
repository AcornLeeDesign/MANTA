# Model optimization

Run `npm run optimize:model` after exporting a new `public/MANTA_CHEESECAKE.glb`.

The script writes `public/MANTA_CHEESECAKE.meshopt.glb` and updates the URL and
decoded byte count in `src/utils/model.js`. The original GLB is kept unchanged.
The byte count lets the loading screen report progress correctly even when the
server serves gzip or Brotli responses.

The optimization removes unused UV coordinates and applies Meshopt compression
with 16-bit positions, normals, and skin weights. It preserves the triangle count,
named hierarchy, and bone bindings. The existing Drei loader includes the decoder.
The script stops if the source gains textures or the structural checks fail.

The current export is 25,758,048 bytes before optimization and 5,017,312 bytes
afterward (10,232,507 versus 3,490,671 bytes with gzip). Serve the optimized GLB
with HTTP compression to get the full transfer-size benefit.

Simplification was evaluated separately but is not applied: it changed metallic
highlights in skeleton view. After a new export, check glass and skeleton views,
wing deformation, and the barrel roll before publishing.
