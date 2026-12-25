import './babylon.css';
import '@babylonjs/core/Engines/Extensions/engine.renderTarget.js';
import {vertexSource,fragmentSource,skyShader} from './babylon-light.js';

import {ThinEngine} from '@babylonjs/core/Engines/thinEngine.js';
import '@babylonjs/core/Engines/Extensions/engine.alpha.js';
import {VertexBuffer,Buffer} from '@babylonjs/core/Buffers/buffer.js';
import {Constants} from '@babylonjs/core/Engines/constants.js';
import {materials} from './babylon-materials.js';
import {Raycaster,Frustum,Matrix4,Vector3,OrthographicCamera} from 'three';

// Keep the atlas scene graph, streaming and controls. Babylon owns the canvas,
// shader programs, GPU buffers and draw calls. Match the Original ink palette.
function setupTrial(){
  document.title='Berlin Atlas — Babylon.js';
  document.body.classList.add('babylon');
  const $=selector=>document.querySelector(selector);
  $('#finishes').textContent='PBR';
  for(const el of document.querySelectorAll('#ao,[data-light=night],#walkLight,[value^=civicNight],[value=civicEvening]')){
    el.style.display='none';
  }
  const link=document.createElement('a');
  link.href='./';
  link.textContent='Babylon.js  /  Back to Three.js ↗';
  link.style.cssText='margin:0;background:var(--ink);color:var(--signal);padding:12px;font-weight:700;font-size:13px;text-transform:uppercase';
  $('.ground').replaceChildren(link);
  $('.ground').setAttribute('aria-label','Rendering engine');
}

export function createRenderer(redraw){
  setupTrial();
  const canvas=document.createElement('canvas');
  const engine=new ThinEngine(canvas,true,{powerPreference:'high-performance'});
  const effects=new Map(),cache=new Map();
  const projection=new Matrix4(),transform=new Matrix4(),frustum=new Frustum();
  const matrix=new Float32Array(16);
  let ratio=1,width=1,height=1;
  const size=matchMedia('(pointer: coarse)').matches?1024:2048;
  const finishes=materials(engine),sun=new Vector3();
  // Overlapping, texel-aligned projections keep the foreground detailed
  // while retaining shadows from the skyline when inspecting the pavement.
  function cascade(){
    const texture=engine.createRenderTargetTexture(size,{generateMipMaps:false,samplingMode:Constants.TEXTURE_NEAREST_SAMPLINGMODE});
    const camera=new OrthographicCamera(),matrix=new Matrix4(),bounds=new Frustum();
    const casters=[];
    function fit(target,radius){
      casters.length=0;
      const depth=radius+520;
      camera.position.copy(target).addScaledVector(sun,depth);
      camera.lookAt(target);
      Object.assign(camera,{left:-radius,right:radius,bottom:-radius,top:radius,near:1,far:depth*2});
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      for(const i of [12,13])matrix.elements[i]=Math.round(matrix.elements[i]*size/2)*2/size;
      bounds.setFromProjectionMatrix(matrix);
    }
    return {texture,matrix,bounds,casters,fit};
  }
  const near=cascade(),far=cascade();
  let middle;
  const sky=engine.createEffect(skyShader,['position'],['rays','sun','late'],[], '',undefined,redraw);
  const triangle={position:new VertexBuffer(engine,new Float32Array([-1,-1,3,-1,-1,3]),'position',{size:2})};
  function program({ink,instances,depth,colors,uv,elevation,arcade,foliage,blades,lawn,granite,visitor}){
    const flags={ELEVATION:elevation,ARCADE:arcade,UV:uv,COLORS:colors,DEPTH:depth,
      INK:ink,INSTANCES:instances,FOLIAGE:foliage,BLADES:blades,LAWN:lawn,
      VISITOR:visitor,GRANITE:granite,PARALLAX:granite==='parallax'};
    const defines=Object.keys(flags).filter(key=>flags[key]).map(key=>'#define '+key+'\n').join('');
    if(!effects.has(defines)){
      const attributes=['position'];
      if(ink)attributes.push('ink');
      if(uv)attributes.push('uv');
      if(elevation || (foliage && !depth) || blades || visitor)attributes.push('normal');
      if(blades)attributes.push('bladeRange');
      if(arcade)attributes.push('finishId');
      if(colors)attributes.push('instanceInk');
      if(instances)attributes.push('m0','m1','m2','m3');
      effects.set(defines,engine.createEffect({vertexSource,fragmentSource},
        attributes,['transform','world','tint','fog','sun','late','eye','light','pixel','lit','water',
          'farLight','midLight','useMid','breeze','surface','detail','mapping','cutout','modern','turfEye'],
        ['shadows','farShadows','midShadows','environment','albedo','roughMap','relief','grain','micro'],defines,undefined,redraw));
    }
    return effects.get(defines);
  }
  // The city reuses one box geometry across tiles with different instance data.
  // Evict buffers when a tile leaves the active scene or changes detail level.
  let frame=0;
  function buffers(mesh,ink){
    const g=mesh.geometry,instance=mesh.instanceMatrix;
    let entry=cache.get(mesh);
    // Crowd detail changes only the active triangles. Keep the vertex buffers
    // resident when walking through the square.
    if(mesh.userData.visitors && entry?.g===g && entry.indexVersion!==g.index.version){
      engine.updateDynamicIndexBuffer(entry.index,g.index.array);
      entry.indexVersion=g.index.version;
    }
    if(!entry || entry.g!==g || entry.ink!==ink || entry.version!==instance?.version ||
       entry.colorVersion!==mesh.instanceColor?.version || entry.indexVersion!==g.index?.version || entry.positionVersion!==g.attributes.position.version){
      entry?.dispose();
      const attributes={};
      function attribute(name,a){
        attributes[name]=new VertexBuffer(engine,a.array,name,{
          size:a.itemSize,normalized:a.normalized,instanced:name==='instanceInk' || a.isInstancedBufferAttribute===true
        });
      }
      attribute('position',g.attributes.position);
      if(ink)attribute('ink',ink);
      if(g.attributes.uv)attribute('uv',g.attributes.uv);
      if(g.attributes.bladeRange)attribute('bladeRange',g.attributes.bladeRange);
      if(g.attributes.bladeRange || mesh.material.uniforms?.grain || mesh.material.userData.foliage || mesh.userData.visitors){
        attribute('normal',g.attributes.normal);
        if(g.attributes.finishId)attribute('finishId',g.attributes.finishId);
      }
      if(mesh.instanceColor)attribute('instanceInk',mesh.instanceColor);
      const index=g.index && engine.createIndexBuffer(g.index.array,!!mesh.userData.visitors);
      let matrices;
      if(instance){
        matrices=new Buffer(engine,instance.array,false,16,false,true);
        for(let i=0;i<4;i++)attributes['m'+i]=matrices.createVertexBuffer('m'+i,i*4,4);
      }
      entry={g,ink,attributes,index,colorVersion:mesh.instanceColor?.version,version:instance?.version,indexVersion:g.index?.version,
        positionVersion:g.attributes.position.version,dispose(){
          for(const attribute of Object.values(attributes))attribute.dispose();
          matrices?.dispose();
          if(index)engine._releaseBuffer(index);
        }};
      cache.set(mesh,entry);
    }
    entry.frame=frame;
    return entry;
  }
  function draw(scene,camera,target,setting){
    frame++;
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(projection);
    const visible=[];
    const lit=setting!=='flat',late=setting==='late';
    const distance=camera.position.distanceTo(target);
    const useShadows=lit && distance<9000;
    const useMid=useShadows && distance<330 && camera.position.y<105;
    if(useMid)middle??=cascade();
    const slices=useMid?[far,middle,near]:[far,near];
    sun.set(...(late?[-1,.48,.39]:[.72,1,.38])).normalize();
    if(useShadows){
      const radius=Math.max(22,Math.min(3100,distance*.58));
      // At pedestrian height include the pavement immediately under the eye.
      near.fit(camera.position.clone().lerp(target,camera.position.y<12 ? .36 : .74),radius);
      if(useMid)middle.fit(target,Math.max(88,radius*3.5));
      far.fit(target,Math.max(520,Math.min(11000,radius*4)));
    }
    const environment=finishes.environment(late,sun);
    scene.traverseVisible(mesh=>{
      if(!(mesh.isMesh || mesh.isLine) || mesh.count===0 || !mesh.material.visible)return;
      if(!mesh.frustumCulled || frustum.intersectsObject(mesh))visible.push(mesh);
      if(useShadows && mesh.isMesh && mesh.material.depthWrite && !mesh.material.transparent &&
        !mesh.userData.receiveOnly && !mesh.userData.noSunCast){
        for(const slice of slices)if(slice.bounds.intersectsObject(mesh))slice.casters.push(mesh);
      }
    });
    visible.sort((a,b)=>Number(a.material.transparent)-Number(b.material.transparent)||a.renderOrder-b.renderOrder);
    function sunlight(effect){
      effect.setFloat3('sun',sun.x,sun.y,sun.z);
      effect.setFloat('late',+late);
    }
    function pass(meshes,depth){
      for(const mesh of meshes){
        const g=mesh.geometry,source=mesh.material;
        const m=lit && source.sunlit || source;
        const uv=!!(m.map && g.attributes.uv && (!depth || m.alphaTest));
        const ink=m.vertexColors && g.attributes.color;
        const elevation=!depth && source.uniforms?.grain && source.uniforms.modern;
        const effect=program({ink:!depth && ink,instances:mesh.isInstancedMesh,depth,
          colors:!depth && mesh.instanceColor,uv,elevation,arcade:elevation && source.defines.ARCADE,
          foliage:source.userData.foliage,blades:mesh.userData.turfEye,
          visitor:!depth && mesh.userData.visitors,lawn:!depth && source.userData.lawn,granite:!depth && m.userData.granite});
        if(!effect.isReady()){redraw();continue}
        const {attributes,index}=buffers(mesh,ink);
        engine.enableEffect(effect);
        engine.setState(false,m.polygonOffset?m.polygonOffsetFactor:0,false,false,true,null,m.polygonOffset?m.polygonOffsetUnits:0);
        engine.setAlphaMode(m.transparent?Constants.ALPHA_COMBINE:Constants.ALPHA_DISABLE);
        engine.depthCullingState.depthMask=m.depthWrite;
        engine.depthCullingState.depthTest=m.depthTest;
        engine.bindBuffers(attributes,index,effect);
        transform.multiplyMatrices(depth?depth.matrix:projection,mesh.matrixWorld).toArray(matrix);
        effect.setMatrices('transform',matrix);
        if(mesh.userData.turfEye){
          const eye=mesh.userData.turfEye.value;
          effect.setFloat3('turfEye',eye.x,eye.y,eye.z);
          effect._bindTexture('albedo',finishes.upload(mesh.userData.sod));
        }
        if(source.userData.foliage)effect.setFloat('breeze',source.userData.foliage.value);
        if(!depth || uv)finishes.bind(effect,m,uv,elevation && source.uniforms);
        if(!depth){
          sunlight(effect);
          effect._bindTexture('shadows',near.texture.texture);
          effect._bindTexture('farShadows',far.texture.texture);
          effect.setFloat('useMid',+useMid);
          effect._bindTexture('midShadows',useMid?middle.texture.texture:far.texture.texture);
          if(useMid)effect.setMatrices('midLight',middle.matrix.toArray(matrix));
          effect._bindTexture('environment',environment);
          effect.setMatrices('farLight',far.matrix.toArray(matrix));
          effect.setFloat('pixel',useShadows?1/size:0);
          effect.setFloat('lit',+lit);
          effect.setFloat('water',+(m.color?.getHex()===0x207eaa));
          effect.setFloat3('eye',camera.position.x,camera.position.y,camera.position.z);
          effect.setMatrices('world',mesh.matrixWorld.toArray(matrix));
          effect.setMatrices('light',near.matrix.toArray(matrix));
          effect.setFloat2('fog',scene.fog.near,scene.fog.far);
          const c=m.color;
          effect.setFloat4('tint',c?.r??1,c?.g??1,c?.b??1,m.opacity);
        }
        const {start,count}=g.drawRange;
        const length=Math.min(count,(g.index??g.attributes.position).count-start);
        const mode=mesh.isLineSegments?Constants.MATERIAL_LineListDrawMode:
          mesh.isLine?Constants.MATERIAL_LineStripDrawMode:Constants.MATERIAL_TriangleFillMode;
        if(index)engine.drawElementsType(mode,start,length,mesh.count);
        else engine.drawArraysType(mode,start,length,mesh.count);
        if(mesh.isInstancedMesh)engine.unbindInstanceAttributes();
      }
    }
    engine.depthCullingState.depthMask=true;
    if(useShadows){
      for(const slice of slices){
        engine.bindFramebuffer(slice.texture);
        engine.clear({r:1,g:1,b:1,a:1},true,true);
        pass(slice.casters,slice);
        engine.unBindFramebuffer(slice.texture);
      }
      engine.setViewport({x:0,y:0,width:1,height:1});
    }
    engine.clear({r:.071,g:.071,b:.078,a:1},true,true);
    if(lit && sky.isReady()){
      engine.enableEffect(sky);
      engine.setState(false);
      engine.setAlphaMode(Constants.ALPHA_DISABLE);
      engine.depthCullingState.depthMask=false;
      engine.depthCullingState.depthTest=false;
      engine.bindBuffers(triangle,null,sky);
      sunlight(sky);
      transform.extractRotation(camera.matrixWorld).multiply(camera.projectionMatrixInverse);
      sky.setMatrices('rays',transform.toArray(matrix));
      engine.drawArraysType(Constants.MATERIAL_TriangleFillMode,0,3);
    }
    pass(visible,false);
    for(const [mesh,entry] of cache)if(entry.frame!==frame){
      entry.dispose();
      cache.delete(mesh);
    }
  }
  function setSize(w,h){
    width=w;height=h;
    engine.setSize(Math.round(w*ratio),Math.round(h*ratio));
    engine.setViewport({x:0,y:0,width:1,height:1});
  }
  return {domElement:canvas,draw,setSize,getPixelRatio:()=>ratio,
    setPixelRatio(value){ratio=value;setSize(width,height)},
    setAnimationLoop(callback){engine.runRenderLoop(()=>callback(performance.now()))}
  };
}

// OrbitControls otherwise keeps its pivot on the ground behind tall facades.
export function enableFocus(canvas,scene,camera,controls){
  const ray=new Raycaster();
  canvas.addEventListener('dblclick',event=>{
    if(!controls.enabled)return;
    const rect=canvas.getBoundingClientRect();
    ray.setFromCamera({x:2*(event.clientX-rect.left)/rect.width-1,
      y:1-2*(event.clientY-rect.top)/rect.height},camera);
    ray.far=camera.far;
    const candidates=[];
    scene.traverseVisible(o=>{
      if(o.isMesh && o.material.visible && !o.material.transparent && o.count!==0)candidates.push(o);
    });
    const hit=ray.intersectObjects(candidates,false)[0];
    if(!hit)return;
    const offset=camera.position.clone().sub(hit.point);
    offset.y=Math.max(offset.y,.08);
    offset.setLength(Math.max(.6,Math.min(80,hit.distance*.35)));
    controls.target.copy(hit.point);
    camera.position.copy(hit.point).add(offset);
    controls.update();
  });
  document.querySelector('.help').textContent='Double-click to focus  /  Scroll to zoom  /  Drag to orbit';
}
