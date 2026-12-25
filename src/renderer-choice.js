// Preserve links to comparison tools that only exist in the WebGL pipeline.
export function preferredEngine(query){
  const engine=query.get('engine');
  if(['babylon','webgl','webgpu'].includes(engine))return engine;
  return ['atmosphere','portico','steps','paving'].some(key=>query.has(key))?'webgl':'webgpu';
}
