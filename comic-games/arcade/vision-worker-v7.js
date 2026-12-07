/* Classic worker: MediaPipe's WASM loader can use importScripts here. */
let task=null,kind=null,requestId=0,visionPromise=null,loadGeneration=0;
self.onmessage=async({data:d})=>{
  if(d.type==='load'){
    const generation=++loadGeneration;
    try{
      task?.close();task=null;kind=null;requestId=d.requestId;
      visionPromise??=import('./vendor/vision-v7.js');
      const vision=await visionPromise.catch(error=>{visionPromise=null;throw error;});
      const files=await vision.FilesetResolver.forVisionTasks(new URL('./vendor/wasm',self.location.href).href);
      const options={baseOptions:{modelAssetPath:new URL(d.kind==='face'?'./vendor/models/face.task':'./vendor/models/pose.task',self.location.href).href,delegate:'CPU'},runningMode:'VIDEO'};
      const next=d.kind==='face'
        ?await vision.FaceLandmarker.createFromOptions(files,{...options,numFaces:1,outputFaceBlendshapes:true,outputFacialTransformationMatrixes:true,minFaceDetectionConfidence:.5,minFacePresenceConfidence:.5,minTrackingConfidence:.5})
        :await vision.PoseLandmarker.createFromOptions(files,{...options,numPoses:1,minPoseDetectionConfidence:.5,minPosePresenceConfidence:.5,minTrackingConfidence:.5});
      if(generation!==loadGeneration){next.close();return;}
      task=next;kind=d.kind;self.postMessage({type:'ready',kind,requestId});
    }catch(e){if(generation===loadGeneration)self.postMessage({type:'error',requestId:d.requestId,message:e.message||String(e)});}
  }else if(d.type==='frame'){
    const meta={kind:d.kind,requestId:d.requestId,time:d.time};
    try{
      if(!task||kind!==d.kind||requestId!==d.requestId){self.postMessage({type:'result',...meta,empty:true});return;}
      const r=task.detectForVideo(d.image,d.time);
      if(kind==='pose')self.postMessage({type:'result',...meta,points:r.landmarks?.[0]||null});
      else self.postMessage({type:'result',...meta,points:r.faceLandmarks?.[0]||null,shapes:r.faceBlendshapes?.[0]?.categories||[],matrix:r.facialTransformationMatrixes?.[0]?.data||null});
    }catch(e){self.postMessage({type:'error',...meta,message:e.message||String(e)});}finally{d.image?.close();}
  }
};
