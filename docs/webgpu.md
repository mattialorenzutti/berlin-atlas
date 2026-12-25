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
