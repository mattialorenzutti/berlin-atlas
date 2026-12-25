# Berlin Atlas rendering trials

The standard URL loads the WebGL renderer. Both engines use the same city,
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
  at rest. It does not measure GPU execution time.
- Record the browser version, device, orientation and results after warm-up
  and again after several minutes. Keep display settings identical.

## Preview scope

WebGPU currently covers the shared scene, single-map sun shadows, sky,
granite PBR, travertine and baked portico lighting, simplified facade
finishes and a planar reflection. It loads on demand. Failed initialization
uses WebGL. Device loss or a synchronous draw failure reloads in WebGL.

The preview adds bloom, depth-based GTAO, shadow-based volumetric light,
an optional warm print for 1942 and local parallax on granite. The height
search fades from 6 to 12 metres. Mobile motion skips bloom, GTAO and rays
while retaining Print if selected. The 2026 night pass lights the dome,
portico, selected windows and paving. Other districts and street lights
still differ from the WebGL night shader. The two renderers use different
shadow maps, reflection budgets and post-processing methods.

Keep WebGL as default. Compare the same effects and resolution before
drawing conclusions about GPU performance. Verify on physical Safari and
Chrome devices before changing the default.
