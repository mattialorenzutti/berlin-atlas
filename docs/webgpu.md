# Berlin Atlas rendering

The standard URL prefers WebGPU and falls back to WebGL. Both engines use the same city,
landmark menu, era, walking controls, district data and stone textures.

## Compare on a device

Serve the build over HTTPS or use loopback on the same computer.
A plain HTTP address on the LAN falls back to WebGL. Check the engine
label at the bottom of the viewport before recording results.

- Open `?engine=webgpu&history=late` for the hall or
  `?engine=webgpu&pool=late` for the 2026 reflection.
- Use the bottom link to reload the same starting URL with WebGL.
- Check `?engine=webgpu&view=sony` and `?engine=webgpu&view=park-plan`
  for streamed district geometry.
- Allow downloads to settle. Walk the same route for at least 10 seconds.
  The label shows an approximate frame rate during motion, measured
  between animation callbacks that submit draws. It retains the last sample
  at rest. Where timestamp queries are available, the GPU value in ms
  samples every twelfth moving frame asynchronously. It excludes CPU time.
  The percentage refers to the capped scene resolution along each axis.
- Record the browser version, device, orientation and results after warm-up
  and again after several minutes. Keep display settings identical.

## Renderer coverage

WebGPU currently covers the shared scene, single-map sun shadows, sky,
granite PBR, travertine and baked portico lighting, weathered stone and copper,
a cached HDR environment per light setting and rippled planar reflections. It loads on demand. Failed initialization
uses WebGL. Device loss or a synchronous draw failure reloads in WebGL.

Both renderers use the live sun for Berlin’s day and late-afternoon
building shells. A height gradient shades the foot of each wall and
fades out on roofs. Night, diagram colours and conflict highlights keep
their own materials. At a fixed shadow width, WebGPU aligns the sun's
projection to whole shadow texels on each refresh. Check a lamp post
against the paving during a slow pan, then check roof edges from above.

On desktop WebGPU, contact shading uses up to 75% of each screen dimension
and about 2.07 million pixels. Light shafts use up to 40% and about
640,000 pixels. At native scene resolution the shaft budget changes from
32 steps at rest to 18 during movement, without resizing either buffer.
These limits leave the main image and shadow map sizes unchanged.

WebGPU adds bloom, depth-based GTAO, shadow-based volumetric light,
an optional warm print for 1942 and local parallax on granite. The height
search fades from 6 to 12 metres. Mobile motion uses a quarter-size
highlight texture, four depth samples for contact shading and bounded
sharpening. Sustained slow frames reduce resolution. The motion effects
fade down under pressure, and the full bloom, GTAO and rays return after
movement stops. Print remains available during motion. The 2026 night pass lights the dome,
portico, selected windows and paving. Other districts and street lights
still differ from the WebGL night shader. The two renderers use different
shadow maps, reflection budgets and post-processing methods.

Use `?engine=webgl` to force the compatibility renderer. The atmosphere,
portico, steps and paving study links still default to WebGL. Explicit
engine choices take priority. Compare the same effects and resolution
on physical devices when assessing performance.

## Post-processing

WebGPU and WebGL apply the same grading controls in linear light before
display conversion. Daylight cools shaded surfaces and warms bright stone.
The saturation boost fades out on vivid colours. Low sun uses a smaller
boost, and night keeps a gentler contrast curve. The historic print keeps
its own tone curve. Flat mode bypasses the composite.

WebGPU contact shading uses a 2.1 m radius and 0.78 m depth tolerance for
walks. As the focus moves farther away, these grow smoothly to 13.5 m
and 6.7 m for the city. The composite protects bright highlights, excludes
the sky and reduces the strength at steep depth changes. Sample counts
stay fixed. On WebGL the depth spiral excludes cutout foliage, scales
its bias with pixel size and uses at most 24 taps during full-resolution
movement and 48 when stationary. The reduced-scale WebGL path skips the
depth pass.

WebGPU runs FXAA on the display image. At full scale it retains some
of the original colour where the filter made a small change. The filter
shares the existing colour target, which needs no depth attachment.
The experimental `?aa=taa` path also varies GTAO samples across frames.
WebGL retains multisampling at rest and filters high-contrast diagonal
edges during reduced-scale motion.

Compare the bases of the posts at `?view=plaza-walk` with AO on and off,
then check roof edges against the sky from the park. Orbit the city and
watch the courtyards and narrow streets as the contact radius grows.
Compare `?pool=late` with `?pool=night` for clipped lamps or lost shadow
detail. Repeat the map drag on a touch device and check the return to
full quality when motion stops.

## Materials at street and map scales

The main avenue uses dry, nonmetallic asphalt. Its colour, normal and
roughness maps share a 16 m repeat. Tiergarten and the modern promenade
share staggered 1 × 0.5 m stone flags. The pool coping turns the same
limestone joint around the top and sides of each strip. These finishes
reuse the original meshes and the existing environment illumination.

The plaza keeps its scanned granite. Both engines sample the same 256 m
variation texture in local metres. Red and green vary individual flags,
blue carries the broader stone batches, and alpha controls wear. Filter
the variation from the original UV derivatives so parallax and slab
boundaries do not choose the mip level. The scan flips V, so WebGPU
also flips the second normal component in its geometry-based tangent frame.

In the wider map, a small aggregate texture separates paved ground from
the simpler road layer. Roof colours vary by vertex height to suggest
slate and clay. This palette is illustrative and carries no survey data.

## Water and reflections

The Spree, the northern basin and the four plaza pools share a wind
pattern in world coordinates. Two scales of the existing sky texture
break up the blue-green water in daylight, pick up warmer highlights in
late light and leave a cooler sheen at night. The scene clock moves these
patches only when a frame is already being drawn. Close to the water,
short, filtered ripples distort the reflected buildings and lights.
The angle and distance of each sightline control the transition to
broader patterns as the camera rises.

The basin uses its modelled edge distances and the pools use their
individual rectangular margins. For river meshes, `water-banks.js`
builds a single-channel mask from the existing triangles and caches
it per geometry. Filtering the mask over roughly 10 m darkens and calms the
water near the bank. Neighbouring terrain tiles share coverage where
they overlap. Disposing of the geometry frees its mask. The city-wide
overview limits the mask to the central 8.2 km square and fades the
bank effect at its boundary. The base level costs at most 4 MiB on
desktop and 1 MiB on compact screens. Regional tiles use local masks.

The four water gardens share one mirror. It fades to a sky approximation
over 100–180 m per surface point. No basin in view within 180 m means
no mirror capture.

The river and the large northern basin use a separate city reflection.
At street level the renderer scales its range with camera height above
the water and the vertical field of view. A distant strip of water near
the horizon fades to sky before it can trigger a second city render.
The range extends again as you zoom in or rise above the shore. It tops
out at 360 m for rivers and 720 m for the basin on desktop, or 200 m
and 440 m on compact screens. For each new reflection, the renderer
allows an extra 360 m beyond the active range for buildings and other
scenery, or 30 m for pedestrians. It measures from the camera to the
nearest point on each batch's bounding sphere. The main camera keeps
its usual visibility rules.

For a visual check, follow the Spree from the initial view under all
three lighting presets. Zoom through `?view=spree-water&sun=day` to
check for seams along the river. Open `?view=basin-axis&sun=day` to inspect the
transition from reflected clouds to the far end of the basin. At the
waterline, check `?pool=late` and `?pool=night` for stable reflections
at the coping and broken highlights farther out. With reduced motion
enabled the surface should stay still as the camera rests.

## Street and plaza checks

For visual checks, open `?view=tiergarten-walk&sun=day` and
`?view=avenue-stop&sun=late`. Inspect the lane paint at low angles,
the paving under tree shadows and the transition to the distant road.
Compare `?pool=late` and `?view=plaza-2026&sun=day`. Pan across two pools
and rise above the square. Watch for jumping reflections and shimmer
along joints as the individual flags fade from view.

## Trees and ground cover

Lime, plane, oak and maple provide four illustrative tree shapes.
Their distribution is a visual interpretation. The planted rows and
municipal records retain their locations, and walking barriers are
unchanged. A tree's location determines its crown and colour so returning
to a site or changing the loading order keeps the planting consistent.

Planted groves share geometry and mipmapped textures. Within 80 metres
each tree uses 7,228 triangles, including tapered branches and leaf sprays.
Beyond that, the 572-triangle model gives way to 164 triangles at 300 metres.
WebGL and WebGPU add a little warm light through backlit leaves. Shading
at the roots and inside the crown comes from vertex colours.

Municipal tiles use 8 or 30 triangles per tree, rotated and scaled to
the record. The closest trees within 80 metres can use the full model.
The normal limit is 16 on desktop and 6 in touch mode. The renderer
restores the original tile instances when the camera leaves. Check for
duplicate trees when switching years, hiding the layer and zooming out.

Shrubs reuse the leaf textures. Ferns simplify with distance. Sunlit
parks share a 128-metre grass colour pattern, with a separate 8-metre
normal texture on the southern approach. Vegetation adds no render pass.

For visual checks, look along the rows at `?view=park-walk&sun=day`
and up through the branches at `?view=tiergarten-walk&sun=day`. Compare
the woodland edge at `?view=tiergarten&sun=late` with the city overview.
Pan slowly to check distant leaves for flicker, then repeat with WebGL.

## Clouds and atmospheric depth

Daylight, late afternoon and night use volumetric clouds by default on
WebGPU. Add `&clouds=layered` to a WebGPU link to compare the previous
sky and night lighting. WebGL keeps the layered sky. Both models use the same
512 × 512 weather tile and require no downloads.

On WebGPU, a 48³ repeating noise texture shapes billows within an 820 m
deep layer. A shader marches up to 28 samples per direction on desktop
and 16 on compact displays. Two samples towards the sun estimate how
much direct light each part of a cloud receives. The renderer caches
the result in a 1792 × 1792 hemisphere texture on desktop or 896 × 896
on compact displays. Cirrus, the sun and haze stay at scene resolution.

Turning, wind and reflected views reuse this cache. Camera translation
and wind move the lookup at an estimated mean cloud height, so parallax
is approximate. After 400 m of relative movement the next stationary
frame refreshes the cache. The two projections blend over 0.65 seconds
when animation is enabled. A new light setting or a jump beyond 3 km
can rebuild the sky immediately. First use includes shader compilation.

The city gets a separate filtered map of sunlight or moonlight passing
through the volume. A 16-step integration runs once per change of light direction
and modulates direct lighting alongside the existing geometric shadows.
High overhead views skip the sky march. The light map stays active even
above the clouds so the moving shade remains visible over streets and
roofs. Neither cache requires a second render of the city.

The lower layer is projected at 2,300 metres. It fades out as the
camera approaches that height. Fine edges blend into the broad cloud
shapes towards the horizon, where the sky meets the fog colour.
The sky, mirrors and projected shade share the same wind offset.
Cached reflections retain their existing update schedule. The wind
advances only on frames the app already draws and stops for reduced motion.

In lit Germania views, the fog range depends on the light preset, the
camera's distance to its focus and its height. Low oblique views have
more haze, especially in late afternoon. Steep maps keep the original
clear range. The mobile street clip and avenue sightline still set the
outer limit. Flat views retain the diagram background and fog settings.

Compare `?view=tiergarten-walk&sun=day` looking up and along the lamps.
Check the towers and distant roofs at `?view=basin-axis&sun=late`,
then tilt towards a plan view. At `?pool=late` check the cloud pattern
above and below the colonnade. Switch to night and flat, then return to
daylight. Repeat with WebGL and zoom out above the clouds to check that
the sky stays visible and the horizon has no hard line.

For performance comparisons, use the same route, light and engine with
and without `&clouds=layered`. Check the initial switch into a walk and
the first frame after a long pan separately from steady movement.
Record the display cadence and power
source alongside the render scale. A 30 Hz browser cadence can make the
adaptive renderer lower its scale even when GPU time stays under 16 ms.

## Moonlight and stars

Try `?engine=webgpu&view=tiergarten-walk&sun=night` for the avenue and
`?engine=webgpu&pool=night` for the water. From the city overview select
Night and tilt towards the horizon. Switch through Day, Night and Flat
to check that the cloud direction, shadow and reflection caches refresh.

The northwestern moon uses the same directional light, shadow map and
reflection probe as the other presets. Its position and gibbous phase
are fixed. The disc is enlarged for the wide field of view. Stars are
procedural and stay fixed on the celestial hemisphere as the viewer
turns. An 88 × 88 lookup stores their locations, colour and brightness.
Clouds obscure both the stars and the moon. The sky brightens near the
city and the stars fade close to the horizon.

For aerial views a filtered tile suggests occupied windows on the
surrounding building shells. Roads receive a warm glow. These patterns
are illustrative for both eras and add no individual lights or geometry.
The landmarks retain their dedicated lighting. Check the Compare
highlight separately, since it replaces the surveyed building colours.

## Mobile and landmark regression checks

- Check `?engine=webgpu&view=reichstag-1942` and
  `?engine=webgpu&view=reichstag` for masonry courses, dark glazing,
  metalwork and the two roof geometries. The merged surface attribute
  contains a material ID in its fourth component.
- FXAA runs after output conversion in both lit pipelines. Mobile motion
  reduces the scene resolution, reuses the local sun map for short moves
  and keeps the reflected foreground on layer 29. Verify that the colonnade
  remains reflected when walking along the pool.
- Touch devices use a shorter street-level fog and clip distance. Check
  the return to the city overview, including outer roads and parks.


## WebGPU field checks

- Open `?view=plaza-walk` and stand still for at least 30 seconds. The
  2026 crowd should keep moving. Watch for pairs waiting for each other,
  visitors stopping at the water or stalls, and detours around the camera.
  Repeat at night. Moving visitors are excluded from baked lamp shadows.
- Compare `?pool=late`, `?pool=night` and `?history=late`. Check the
  roof patina, masonry joints, grass, lamp halos and reflection. Reduced
  motion freezes ambient animation. After 15 seconds the idle render rate
  depends on visible water and the distance to walkers in view.
- Try `?view=reichstag&aa=taa` for experimental temporal reprojection.
  Compare edges and trails on poles, walkers and the dome against the
  default FXAA. The extra velocity and history buffers cost memory.
- Repeat on physical phones after sustained use. A stable desktop
  simulation cannot establish mobile thermal or battery performance.
