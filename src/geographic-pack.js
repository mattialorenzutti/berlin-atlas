// Explicit gzip keeps the binary format independent of the static host's
// HTTP compression policy. A cancelled request must never start decoding.
export async function fetchPack(url,signal){
  const response=await fetch(url,{signal});
  if(!response.ok || !response.body)throw Error('Map pack unavailable: '+url);
  signal?.throwIfAborted();
  const bytes=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  signal?.throwIfAborted();
  return bytes;
}
