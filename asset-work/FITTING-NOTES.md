# T-shirt fitting

Original assets are preserved in `asset-backups/original-models/` and remain unchanged in public/models.

Blender MCP was used to reshape the existing garment, correct sleeve/torso separation, relax the fitted surface, subdivide geometry while retaining UVs, and transfer normalized weights from the character surface using triangle interpolation. The garment uses the existing character's 102-bone rig. The original character animation was preserved.

Runtime asset: `public/models/tshirt/fitted.glb` (embedded original garment texture).
Editable scene: `asset-work/tshirt-fitted.blend`.

The loader now binds authored garment weights to the live character skeleton by bone name, including GLTFLoader's duplicate root-name suffix. It does not fit or reshape vertices at runtime. Only the garment mesh is attached; the exported reference skeleton is not added to the rendered character.

Validation:
- Inspected front, back, both sides, and three-quarter views in Blender.
- Inspected existing animated arms-down pose and manually raised arms. A-pose was also inspected.
- TypeScript typecheck passed.
- `node --import tsx tests/assets/fitted-shirt.ts` passed: loading, bone mapping, normalized weights, animated finite bounds at five times, visibility and disposal. This test omits image decoding and is not a browser test.
- Application verification was attempted but the homepage returned HTTP 500 because DATABASE_URL is missing or invalid. The UI outfit toggle is therefore not verified.

Limitations: extreme poses are not exhaustively validated. Small garment accessories and underarm folds may require further artistic refinement. Do not interpret the automated checks as a guarantee of zero intersections in every pose.
