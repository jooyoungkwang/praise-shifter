var ke=Object.defineProperty;var _e=(r,e,t)=>e in r?ke(r,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):r[e]=t;var f=(r,e,t)=>_e(r,typeof e!="symbol"?e+"":e,t);(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const i of document.querySelectorAll('link[rel="modulepreload"]'))n(i);new MutationObserver(i=>{for(const o of i)if(o.type==="childList")for(const a of o.addedNodes)a.tagName==="LINK"&&a.rel==="modulepreload"&&n(a)}).observe(document,{childList:!0,subtree:!0});function t(i){const o={};return i.integrity&&(o.integrity=i.integrity),i.referrerPolicy&&(o.referrerPolicy=i.referrerPolicy),i.crossOrigin==="use-credentials"?o.credentials="include":i.crossOrigin==="anonymous"?o.credentials="omit":o.credentials="same-origin",o}function n(i){if(i.ep)return;i.ep=!0;const o=t(i);fetch(i.href,o)}})();const m={appName:"찬양조정기",tagline:"음원을 올리고 키와 속도를 맞춰 바로 연습하고 저장하세요.",desktopStepsHint:"음원 선택 → 조절하고 미리 듣기 → 변경본 저장",trustBadge:"로그인 없이 · 내 기기에서 처리",privacyFooter:"파일은 서버로 전송되지 않고, 내 기기 안에서만 처리됩니다.",copyrightFooter:"내 파일로 연습하고, 권리가 있는 파일만 공유하세요.",dropTitle:"연습할 음원을 선택하거나 끌어다 놓으세요",dropSubtitle:"MP3 · WAV · M4A 지원 · 서버로 전송되지 않습니다",selectFileButton:"음원 파일 열기",changeFileButton:"바꾸기",previewTitle:"미리 듣기",sourceOriginal:"원본",sourceProcessed:"변경본",abHint:"A와 B를 지정해 필요한 부분만 반복 연습하세요.",abToggleLabel:"A-B 반복",keyLabel:"KEY · 음정",keyUnit:"반음",tempoLabel:"TEMPO · 속도",tempoUnit:"원본 대비",resetButton:"원래대로",exportTitle:"저장 형식",exportCta:"변경본 저장",cancelButton:"취소",inAppWarning:'카카오톡 등 인앱 브라우저에서는 파일 저장이 제한될 수 있습니다. 저장이 안 되면 우측 메뉴에서 "다른 브라우저로 열기(Safari/Chrome)"를 이용해 주세요.'},Q=-6,X=6,Y=70,j=130,V=.2;function q(r){return Number.isFinite(r)?Math.max(Q,Math.min(X,Math.round(r))):0}function z(r){return Number.isFinite(r)?Math.max(Y,Math.min(j,Math.round(r))):100}function xe(r){return Math.pow(2,q(r)/12)}function G(r){return z(r)/100}function N(r){const e=q(r);return e>0?`+${e}`:`${e}`}function x(r){if(!Number.isFinite(r)||r<0)return"0:00";const e=Math.floor(r),t=Math.floor(e/60),n=e%60;return`${t}:${n.toString().padStart(2,"0")}`}function Ce(r,e=""){const t=/\.([a-zA-Z0-9]+)$/.exec(r.trim());return t?t[1].toUpperCase():e.includes("mpeg")||e.includes("mp3")?"MP3":e.includes("wav")?"WAV":e.includes("mp4")||e.includes("m4a")||e.includes("aac")?"M4A":"AUDIO"}function Le(r){const e=r.name.toLowerCase(),t=(r.type||"").toLowerCase();return/\.(mp3|wav|wave|m4a|mp4|aac|ogg|flac)$/i.test(e)?!0:t.startsWith("audio/")||t==="video/mp4"}function be(r,e,t,n){const o=(r.trim().replace(/\.[^/.]+$/,"")||"audio").replace(/[\\/:*?"<>|]/g,"_").trim()||"audio",a=N(e),l=z(t);return`${o}_key${a}_${l}pct.${n}`}function K(r,e){return!r||!e?!1:r.fileId===e.fileId&&r.engine===e.engine&&r.semitones===e.semitones&&r.tempoPct===e.tempoPct}function Oe(r,e){const t=G(e);return Math.max(0,r/t)}function $e(r,e){const t=G(e);return Math.max(0,r*t)}function ue(r,e,t){const n=Math.max(0,t),i=l=>l===null||!Number.isFinite(l)?null:Math.max(0,Math.min(n,l));let o=i(r),a=i(e);if(o!==null&&a!==null){if(o>a){const l=o;o=a,a=l}a-o<V&&(o+V<=n?a=o+V:(o=Math.max(0,n-V),a=n))}return{pointA:o,pointB:a}}function Te(r,e=96){if(r.length===0||r[0].length===0||e<=0)return new Array(Math.max(0,e)).fill(.15);const t=r[0],n=r.length>1?r[1]:t,i=t.length,o=Math.max(1,Math.floor(i/e)),a=new Array(e);let l=0;for(let c=0;c<e;c++){const u=c*o,p=c===e-1?i:Math.min(i,u+o),b=Math.max(1,Math.floor((p-u)/64));let v=0;for(let y=u;y<p;y+=b){const S=(Math.abs(t[y])+Math.abs(n[y]))*.5;S>v&&(v=S)}a[c]=v,v>l&&(l=v)}const d=l>1e-4?l:1;return a.map(c=>Math.max(.08,Math.min(1,c/d)))}function Ie(r){return/KAKAOTALK|NAVER|Line\/|Instagram|FBAN|FBAV/i.test(r)}function Re(r){const e=new URLSearchParams(r);return e.get("embed")==="1"||e.get("embed")==="true"}function Fe(r,e){const t=Math.max(1,r.length),n=r[0]?.length??0,o=t*2,a=e*o,l=n*o,d=new ArrayBuffer(44+l),c=new DataView(d);H(c,0,"RIFF"),c.setUint32(4,36+l,!0),H(c,8,"WAVE"),H(c,12,"fmt "),c.setUint32(16,16,!0),c.setUint16(20,1,!0),c.setUint16(22,t,!0),c.setUint32(24,e,!0),c.setUint32(28,a,!0),c.setUint16(32,o,!0),c.setUint16(34,16,!0),H(c,36,"data"),c.setUint32(40,l,!0);let u=44;for(let p=0;p<n;p++)for(let b=0;b<t;b++){const v=Math.max(-1,Math.min(1,r[b][p]??0));c.setInt16(u,v<0?v*32768:v*32767,!0),u+=2}return d}function H(r,e,t){for(let n=0;n<t.length;n++)r.setUint8(e+n,t.charCodeAt(n))}class W{constructor(){this._vector=new Float32Array,this._position=0,this._frameCount=0}get vector(){return this._vector}get position(){return this._position}get startIndex(){return this._position*2}get frameCount(){return this._frameCount}get endIndex(){return(this._position+this._frameCount)*2}clear(){this._vector.fill(0),this._position=0,this._frameCount=0}put(e){this._frameCount+=e}putSamples(e,t,n=0){t=t||0;const i=t*2;n>=0||(n=(e.length-i)/2);const o=n*2;this.ensureCapacity(n+this._frameCount);const a=this.endIndex;this.vector.set(e.subarray(i,i+o),a),this._frameCount+=n}putBuffer(e,t,n=0){t=t||0,n>=0||(n=e.frameCount-t),this.putSamples(e.vector,e.position+t,n)}receive(e){(!(e>=0)||e>this._frameCount)&&(e=this.frameCount),this._frameCount-=e,this._position+=e}receiveSamples(e,t=0){const n=t*2,i=this.startIndex;e.set(this._vector.subarray(i,i+n)),this.receive(t)}extract(e,t=0,n=0){const i=this.startIndex+t*2,o=n*2;e.set(this._vector.subarray(i,i+o))}ensureCapacity(e=0){const t=parseInt(e*2);if(this._vector.length<t){const n=new Float32Array(t);n.set(this._vector.subarray(this.startIndex,this.endIndex)),this._vector=n,this._position=0}else this.rewind()}ensureAdditionalCapacity(e=0){this.ensureCapacity(this._frameCount+e)}rewind(){this._position>0&&(this._vector.set(this._vector.subarray(this.startIndex,this.endIndex)),this._position=0)}}class ve{constructor(e){e?(this._inputBuffer=new W,this._outputBuffer=new W):this._inputBuffer=this._outputBuffer=null}get inputBuffer(){return this._inputBuffer}set inputBuffer(e){this._inputBuffer=e}get outputBuffer(){return this._outputBuffer}set outputBuffer(e){this._outputBuffer=e}clear(){this._inputBuffer.clear(),this._outputBuffer.clear()}}class ne extends ve{constructor(e){super(e),this.reset(),this._rate=1}set rate(e){this._rate=e}reset(){this.slopeCount=0,this.prevSampleL=0,this.prevSampleR=0}clear(){super.clear(),this.reset()}clone(){const e=new ne;return e.rate=this._rate,e}process(){const e=this._inputBuffer.frameCount;this._outputBuffer.ensureAdditionalCapacity(e/this._rate+1);const t=this.transpose(e);this._inputBuffer.receive(),this._outputBuffer.put(t)}transpose(e=0){if(e===0)return 0;const t=this._inputBuffer.vector,n=this._inputBuffer.startIndex,i=this._outputBuffer.vector,o=this._outputBuffer.endIndex;let a=0,l=0;for(;this.slopeCount<1;)i[o+2*l]=(1-this.slopeCount)*this.prevSampleL+this.slopeCount*t[n],i[o+2*l+1]=(1-this.slopeCount)*this.prevSampleR+this.slopeCount*t[n+1],l=l+1,this.slopeCount+=this._rate;if(this.slopeCount-=1,e!==1)e:for(;;){for(;this.slopeCount>1;)if(this.slopeCount-=1,a=a+1,a>=e-1)break e;const d=n+2*a;i[o+2*l]=(1-this.slopeCount)*t[d]+this.slopeCount*t[d+2],i[o+2*l+1]=(1-this.slopeCount)*t[d+1]+this.slopeCount*t[d+3],l=l+1,this.slopeCount+=this._rate}return this.prevSampleL=t[n+2*e-2],this.prevSampleR=t[n+2*e-1],l}}class Ue{constructor(e){this._pipe=e}get pipe(){return this._pipe}get inputBuffer(){return this._pipe.inputBuffer}get outputBuffer(){return this._pipe.outputBuffer}fillInputBuffer(){throw new Error("fillInputBuffer() not overridden")}fillOutputBuffer(e=0){for(;this.outputBuffer.frameCount<e;){const t=16384-this.inputBuffer.frameCount;if(this.fillInputBuffer(t),this.inputBuffer.frameCount<8192*2)break;this._pipe.process()}}clear(){this._pipe.clear()}}const Ne=function(){};class We extends Ue{constructor(e,t,n=Ne){super(t),this.callback=n,this.sourceSound=e,this.historyBufferSize=22050,this._sourcePosition=0,this.outputBufferPosition=0,this._position=0}get position(){return this._position}set position(e){if(e>this._position)throw new RangeError("New position may not be greater than current position");const t=this.outputBufferPosition-(this._position-e);if(t<0)throw new RangeError("New position falls outside of history buffer");this.outputBufferPosition=t,this._position=e}get sourcePosition(){return this._sourcePosition}set sourcePosition(e){this.clear(),this._sourcePosition=e}onEnd(){this.callback()}fillInputBuffer(e=0){const t=new Float32Array(e*2),n=this.sourceSound.extract(t,e,this._sourcePosition);this._sourcePosition+=n,this.inputBuffer.putSamples(t,0,n)}extract(e,t=0){this.fillOutputBuffer(this.outputBufferPosition+t);const n=Math.min(t,this.outputBuffer.frameCount-this.outputBufferPosition);this.outputBuffer.extract(e,this.outputBufferPosition,n);const i=this.outputBufferPosition+n;return this.outputBufferPosition=Math.min(this.historyBufferSize,i),this.outputBuffer.receive(Math.max(i-this.historyBufferSize,0)),this._position+=n,n}handleSampleData(e){this.extract(e.data,4096)}clear(){super.clear(),this.outputBufferPosition=0}}const De=0,qe=De,ze=0,Ke=ze,Ve=8,de=[[124,186,248,310,372,434,496,558,620,682,744,806,868,930,992,1054,1116,1178,1240,1302,1364,1426,1488,0],[-100,-75,-50,-25,25,50,75,100,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[-20,-15,-10,-5,5,10,15,20,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[-4,-3,-2,-1,1,2,3,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]],J=.25,Be=4,ie=125,ye=50,we=(ye-ie)/(Be-J),He=ie-we*J,re=25,Me=15,Ee=(Me-re)/(Be-J),Qe=re-Ee*J;class oe extends ve{constructor(e){super(e),this._quickSeek=!0,this.midBufferDirty=!1,this.midBuffer=null,this.overlapLength=0,this.autoSeqSetting=!0,this.autoSeekSetting=!0,this._tempo=1,this.setParameters(44100,qe,Ke,Ve)}clear(){super.clear(),this.clearMidBuffer()}clearMidBuffer(){this.midBufferDirty=!1,this.midBuffer=null,this.refMidBuffer&&this.refMidBuffer.fill(0),this.skipFract=0}setParameters(e,t,n,i){e>0&&(this.sampleRate=e),i>0&&(this.overlapMs=i),t>0?(this.sequenceMs=t,this.autoSeqSetting=!1):this.autoSeqSetting=!0,n>0?(this.seekWindowMs=n,this.autoSeekSetting=!1):this.autoSeekSetting=!0,this.calculateSequenceParameters(),this.calculateOverlapLength(this.overlapMs),this.tempo=this._tempo}set tempo(e){let t;this._tempo=e,this.calculateSequenceParameters(),this.nominalSkip=this._tempo*(this.seekWindowLength-this.overlapLength),this.skipFract=0,t=Math.floor(this.nominalSkip+.5),this.sampleReq=Math.max(t+this.overlapLength,this.seekWindowLength)+this.seekLength}get tempo(){return this._tempo}get inputChunkSize(){return this.sampleReq}get outputChunkSize(){return this.overlapLength+Math.max(0,this.seekWindowLength-2*this.overlapLength)}calculateOverlapLength(e=0){let t;t=this.sampleRate*e/1e3,t=t<16?16:t,t-=t%8,this.overlapLength=t,this.refMidBuffer=new Float32Array(this.overlapLength*2),this.midBuffer=new Float32Array(this.overlapLength*2)}checkLimits(e,t,n){return e<t?t:e>n?n:e}calculateSequenceParameters(){let e,t;this.autoSeqSetting&&(e=He+we*this._tempo,e=this.checkLimits(e,ye,ie),this.sequenceMs=Math.floor(e+.5)),this.autoSeekSetting&&(t=Qe+Ee*this._tempo,t=this.checkLimits(t,Me,re),this.seekWindowMs=Math.floor(t+.5)),this.seekWindowLength=Math.floor(this.sampleRate*this.sequenceMs/1e3),this.seekLength=Math.floor(this.sampleRate*this.seekWindowMs/1e3)}set quickSeek(e){this._quickSeek=e}clone(){const e=new oe;return e.tempo=this._tempo,e.setParameters(this.sampleRate,this.sequenceMs,this.seekWindowMs,this.overlapMs),e}seekBestOverlapPosition(){return this._quickSeek?this.seekBestOverlapPositionStereoQuick():this.seekBestOverlapPositionStereo()}seekBestOverlapPositionStereo(){let e,t,n,i=0;for(this.preCalculateCorrelationReferenceStereo(),e=0,t=Number.MIN_VALUE;i<this.seekLength;i=i+1)n=this.calculateCrossCorrelationStereo(2*i,this.refMidBuffer),n>t&&(t=n,e=i);return e}seekBestOverlapPositionStereoQuick(){let e,t,n,i=0,o,a;for(this.preCalculateCorrelationReferenceStereo(),t=Number.MIN_VALUE,e=0,o=0,a=0;i<4;i=i+1){let l=0;for(;de[i][l]&&(a=o+de[i][l],!(a>=this.seekLength));)n=this.calculateCrossCorrelationStereo(2*a,this.refMidBuffer),n>t&&(t=n,e=a),l=l+1;o=e}return e}preCalculateCorrelationReferenceStereo(){let e=0,t,n;for(;e<this.overlapLength;e=e+1)n=e*(this.overlapLength-e),t=e*2,this.refMidBuffer[t]=this.midBuffer[t]*n,this.refMidBuffer[t+1]=this.midBuffer[t+1]*n}calculateCrossCorrelationStereo(e,t){const n=this._inputBuffer.vector;e+=this._inputBuffer.startIndex;let i=0,o=2;const a=2*this.overlapLength;let l;for(;o<a;o=o+2)l=o+e,i+=n[l]*t[o]+n[l+1]*t[o+1];return i}overlap(e){this.overlapStereo(2*e)}overlapStereo(e){const t=this._inputBuffer.vector;e+=this._inputBuffer.startIndex;const n=this._outputBuffer.vector,i=this._outputBuffer.endIndex;let o=0,a,l;const d=1/this.overlapLength;let c,u,p;for(;o<this.overlapLength;o=o+1)l=(this.overlapLength-o)*d,c=o*d,a=2*o,u=a+e,p=a+i,n[p+0]=t[u+0]*c+this.midBuffer[a+0]*l,n[p+1]=t[u+1]*c+this.midBuffer[a+1]*l}process(){let e,t,n;if(this.midBuffer===null){if(this._inputBuffer.frameCount<this.overlapLength)return;this.midBuffer=new Float32Array(this.overlapLength*2),this._inputBuffer.receiveSamples(this.midBuffer,this.overlapLength)}for(;this._inputBuffer.frameCount>=this.sampleReq;){e=this.seekBestOverlapPosition(),this._outputBuffer.ensureAdditionalCapacity(this.overlapLength),this.overlap(Math.floor(e)),this._outputBuffer.put(this.overlapLength),t=this.seekWindowLength-2*this.overlapLength,t>0&&this._outputBuffer.putBuffer(this._inputBuffer,e+this.overlapLength,t);const i=this._inputBuffer.startIndex+2*(e+this.seekWindowLength-this.overlapLength);this.midBuffer.set(this._inputBuffer.vector.subarray(i,i+2*this.overlapLength)),this.skipFract+=this.nominalSkip,n=Math.floor(this.skipFract),this.skipFract-=n,this._inputBuffer.receive(n)}}}const he=function(r,e){return(r>e?r-e:e-r)>1e-10};class ae{constructor(){this.transposer=new ne(!1),this.stretch=new oe(!1),this._inputBuffer=new W,this._intermediateBuffer=new W,this._outputBuffer=new W,this._rate=0,this._tempo=0,this.virtualPitch=1,this.virtualRate=1,this.virtualTempo=1,this.calculateEffectiveRateAndTempo()}clear(){this.transposer.clear(),this.stretch.clear()}clone(){const e=new ae;return e.rate=this.rate,e.tempo=this.tempo,e}get rate(){return this._rate}set rate(e){this.virtualRate=e,this.calculateEffectiveRateAndTempo()}set rateChange(e){this._rate=1+.01*e}get tempo(){return this._tempo}set tempo(e){this.virtualTempo=e,this.calculateEffectiveRateAndTempo()}set tempoChange(e){this.tempo=1+.01*e}set pitch(e){this.virtualPitch=e,this.calculateEffectiveRateAndTempo()}set pitchOctaves(e){this.pitch=Math.exp(.69314718056*e),this.calculateEffectiveRateAndTempo()}set pitchSemitones(e){this.pitchOctaves=e/12}get inputBuffer(){return this._inputBuffer}get outputBuffer(){return this._outputBuffer}calculateEffectiveRateAndTempo(){const e=this._tempo,t=this._rate;this._tempo=this.virtualTempo/this.virtualPitch,this._rate=this.virtualRate*this.virtualPitch,he(this._tempo,e)&&(this.stretch.tempo=this._tempo),he(this._rate,t)&&(this.transposer.rate=this._rate),this._rate>1?this._outputBuffer!=this.transposer.outputBuffer&&(this.stretch.inputBuffer=this._inputBuffer,this.stretch.outputBuffer=this._intermediateBuffer,this.transposer.inputBuffer=this._intermediateBuffer,this.transposer.outputBuffer=this._outputBuffer):this._outputBuffer!=this.stretch.outputBuffer&&(this.transposer.inputBuffer=this._inputBuffer,this.transposer.outputBuffer=this._intermediateBuffer,this.stretch.inputBuffer=this._intermediateBuffer,this.stretch.outputBuffer=this._outputBuffer)}process(){this._rate>1?(this.stretch.process(),this.transposer.process()):(this.transposer.process(),this.stretch.process())}}class Xe{constructor(e,t){f(this,"left");f(this,"right");f(this,"paddedLength");this.left=e[0]??new Float32Array(0),this.right=e.length>1?e[1]:this.left,this.paddedLength=this.left.length+t}extract(e,t,n){const i=Math.max(0,Math.min(t,this.paddedLength-n));for(let o=0;o<i;o++){const a=n+o;a<this.left.length?(e[o*2]=this.left[a],e[o*2+1]=this.right[a]):(e[o*2]=0,e[o*2+1]=0)}return i}}function Ye(r){const{channels:e,semitones:t,tempoPct:n,onProgress:i}=r,o=e.length,a=e[0]?.length??0;if(o===0||a===0)return e.map(w=>new Float32Array(w));const l=G(n),d=Math.max(1,Math.round(a/l)),c=24576,u=new ae;u.pitch=xe(t),u.tempo=l;const p=new Xe(e,c),b=new We(p,u),v=4096,y=new Float32Array(v*2),S=[],L=[];let $=0,T=0;for(i?.({phase:"processing",progress:0,message:"SoundTouch 변환 중..."});$<d;){const w=Math.min(v,d-$),M=b.extract(y,w);if(M===0)break;const E=new Float32Array(M),P=o>1?new Float32Array(M):null;for(let _=0;_<M;_++)E[_]=y[_*2],P&&(P[_]=y[_*2+1]);S.push(E),P&&L.push(P),$+=M;const U=Date.now();if(i&&U-T>=120){T=U;const _=Math.min(.98,$/d);i({phase:"processing",progress:_,message:"SoundTouch 변환 중..."})}}i?.({phase:"processing",progress:1,message:"변환 완료"});const B=w=>{const M=new Float32Array($);let E=0;for(const P of w)M.set(P,E),E+=P.length;return M};return o===1?[B(S)]:[B(S),B(L)]}class k extends Error{constructor(){super("작업이 취소되었습니다."),this.name="CancelledError"}}class je{constructor(){f(this,"cache",new Map);f(this,"maxCacheEntries",3)}makeCacheKey(e){return`${e.fileId}::${e.engine}::${e.semitones}::${e.tempoPct}`}clearCacheForFile(e){if(!e){this.cache.clear();return}for(const t of this.cache.keys())t.startsWith(`${e}::`)&&this.cache.delete(t)}getCached(e){const t=this.makeCacheKey(e),n=this.cache.get(t)??null;return n&&K(n.signature,e)?(this.cache.delete(t),this.cache.set(t,n),n):null}putCache(e){const t=this.makeCacheKey(e.signature);for(this.cache.has(t)&&this.cache.delete(t),this.cache.set(t,e);this.cache.size>this.maxCacheEntries;){const n=this.cache.keys().next().value;if(n!==void 0)this.cache.delete(n);else break}}async renderAudio(e,t,n){if(n?.signal?.aborted)throw new k;if(t.semitones===0&&t.tempoPct===100)return{signature:t,sampleRate:e.sampleRate,numberOfChannels:e.numberOfChannels,duration:e.duration,channels:e.channels,usedEngine:t.engine,elapsedMs:0};const i=this.getCached(t);if(i)return i;let o=t.engine,a,l=0;if(t.engine==="rubberband-r2"||t.engine==="rubberband-r3")try{const p=await this.runRubberBandWorker({channels:e.channels,sampleRate:e.sampleRate,semitones:t.semitones,tempoPct:t.tempoPct,finerEngine:t.engine==="rubberband-r3"},n?.signal,n?.onProgress);a=p.channels,l=p.elapsedMs}catch(p){if(p instanceof k)throw p;o="soundtouch";const b=await this.runSoundTouchWithFallback({channels:e.channels,semitones:t.semitones,tempoPct:t.tempoPct},n?.signal,n?.onProgress);a=b.channels,l=b.elapsedMs}else{const p=await this.runSoundTouchWithFallback({channels:e.channels,semitones:t.semitones,tempoPct:t.tempoPct},n?.signal,n?.onProgress);a=p.channels,l=p.elapsedMs}const d=a[0]?.length??0,c=d>0?d/e.sampleRate:e.duration/G(t.tempoPct),u={signature:t,sampleRate:e.sampleRate,numberOfChannels:a.length,duration:c,channels:a,usedEngine:o,elapsedMs:l};return this.putCache(u),u}async encodeExportBlob(e,t,n,i){if(i?.signal?.aborted)throw new k;if(n==="wav"){i?.onProgress?.({phase:"encoding",progress:.5,message:"WAV 파일 생성 중..."});const a=Fe(e,t);return i?.onProgress?.({phase:"encoding",progress:1,message:"WAV 파일 준비 완료"}),new Blob([a],{type:"audio/wav"})}const o=await this.runMp3Worker({channels:e,sampleRate:t,kbps:192},i?.signal,a=>{i?.onProgress?.({phase:"encoding",progress:a,message:"MP3 인코딩 중..."})});return new Blob([o],{type:"audio/mpeg"})}runRubberBandWorker(e,t,n){return new Promise((i,o)=>{const a=new Worker(new URL(""+new URL("rubberband.worker-BCaY8mXM.js",import.meta.url).href,import.meta.url),{type:"module"}),l=()=>{t?.removeEventListener("abort",d),a.terminate()},d=()=>{l(),o(new k)};if(t?.aborted){d();return}t?.addEventListener("abort",d,{once:!0}),a.onmessage=c=>{const u=c.data;u.type==="progress"?n?.(u.progress):u.type==="done"?(l(),i({channels:u.channels,elapsedMs:u.elapsedMs})):u.type==="error"&&(l(),o(new Error(u.message)))},a.onerror=c=>{l(),o(new Error(c.message||"Rubber Band 워커 실행 오류"))},a.postMessage(e)})}async runSoundTouchWithFallback(e,t,n){try{return await new Promise((i,o)=>{const a=new Worker(new URL(""+new URL("soundtouch.worker-pGzbcurj.js",import.meta.url).href,import.meta.url),{type:"module"}),l=()=>{t?.removeEventListener("abort",d),a.terminate()},d=()=>{l(),o(new k)};if(t?.aborted){d();return}t?.addEventListener("abort",d,{once:!0}),a.onmessage=c=>{const u=c.data;u.type==="progress"?n?.(u.progress):u.type==="done"?(l(),i({channels:u.channels,elapsedMs:u.elapsedMs})):u.type==="error"&&(l(),o(new Error(u.message)))},a.onerror=c=>{l(),o(new Error(c.message||"SoundTouch 워커 실행 오류"))},a.postMessage(e)})}catch(i){if(i instanceof k)throw i;const o=performance.now();return{channels:Ye({...e,onProgress:n}),elapsedMs:performance.now()-o}}}runMp3Worker(e,t,n){return new Promise((i,o)=>{const a=new Worker(new URL(""+new URL("mp3.worker-D5ATSi37.js",import.meta.url).href,import.meta.url),{type:"module"}),l=()=>{t?.removeEventListener("abort",d),a.terminate()},d=()=>{l(),o(new k)};if(t?.aborted){d();return}t?.addEventListener("abort",d,{once:!0}),a.onmessage=c=>{const u=c.data;u.type==="progress"?n?.(u.progress):u.type==="done"?(l(),i(u.mp3Bytes)):u.type==="error"&&(l(),o(new Error(u.message)))},a.onerror=c=>{l(),o(new Error(c.message||"MP3 인코딩 워커 오류"))},a.postMessage(e)})}}class Ze{constructor(e){f(this,"ctx",null);f(this,"sourceNode",null);f(this,"rafId",null);f(this,"originalBuffer",null);f(this,"processedBuffer",null);f(this,"mode","processed");f(this,"tempoPct",100);f(this,"currentOriginalTime",0);f(this,"playing",!1);f(this,"playStartedCtxTime",0);f(this,"playStartOriginalTime",0);f(this,"pointA",null);f(this,"pointB",null);f(this,"abEnabled",!1);f(this,"callbacks");this.callbacks=e}async ensureContextUnlocked(){if(!this.ctx){const e=window.AudioContext||window.webkitAudioContext;this.ctx=new e}this.ctx.state==="suspended"&&await this.ctx.resume();try{const e=this.ctx.createBuffer(1,1,this.ctx.sampleRate),t=this.ctx.createBufferSource();t.buffer=e,t.connect(this.ctx.destination),t.start(0),t.stop(this.ctx.currentTime+.001)}catch{}return this.ctx}getAudioContext(){return this.ensureContextUnlocked()}setOriginalAudio(e){this.stop(),this.originalBuffer=e,this.processedBuffer=e,this.currentOriginalTime=0,this.pointA=null,this.pointB=null,this.abEnabled=!1,this.callbacks.onTimeUpdate(0)}setProcessedAudio(e,t,n){const i=this.playing,o=this.getCurrentOriginalTime();i&&this.mode==="processed"&&this.stopSourceOnly(),this.processedBuffer=e,this.tempoPct=t,this.currentOriginalTime=Math.min(o,this.originalBuffer?.duration??0),i&&this.mode==="processed"&&this.startFrom(this.currentOriginalTime)}setMode(e){if(this.mode===e)return;const t=this.getCurrentOriginalTime(),n=this.playing;n&&this.stopSourceOnly(),this.mode=e,this.currentOriginalTime=t,n&&this.startFrom(t)}setAbLoop(e,t,n){this.pointA=e,this.pointB=t,this.abEnabled=n}getCurrentOriginalTime(){if(!this.playing||!this.ctx)return this.currentOriginalTime;const e=Math.max(0,this.ctx.currentTime-this.playStartedCtxTime),t=this.mode==="original"?1:this.tempoPct/100,n=this.originalBuffer?.duration??0;return Math.min(n,this.playStartOriginalTime+e*t)}isPlaying(){return this.playing}async play(){if(!this.originalBuffer)return;await this.ensureContextUnlocked();const e=this.originalBuffer.duration;let t=this.currentOriginalTime;this.abEnabled&&this.pointA!==null&&this.pointB!==null&&(t<this.pointA||t>=this.pointB)?t=this.pointA:t>=e-.05&&(t=0),this.startFrom(t)}pause(){this.playing&&(this.currentOriginalTime=this.getCurrentOriginalTime(),this.stopSourceOnly(),this.playing=!1,this.stopRaf(),this.callbacks.onTimeUpdate(this.currentOriginalTime),this.callbacks.onPlayStateChange(!1))}stop(){this.stopSourceOnly(),this.playing=!1,this.currentOriginalTime=0,this.stopRaf(),this.callbacks.onTimeUpdate(0),this.callbacks.onPlayStateChange(!1)}seek(e){const t=this.originalBuffer?.duration??0,n=Math.max(0,Math.min(t,e));this.currentOriginalTime=n,this.playing?(this.stopSourceOnly(),this.startFrom(n)):this.callbacks.onTimeUpdate(n)}startFrom(e){if(!this.ctx||!this.originalBuffer)return;const t=this.mode==="original"?this.originalBuffer:this.processedBuffer??this.originalBuffer,n=this.mode==="original"?e:Oe(e,this.tempoPct),i=Math.max(0,Math.min(Math.max(0,t.duration-.01),n)),o=this.mode==="original"?1:this.tempoPct/100,a=this.mode==="original"?i:$e(i,this.tempoPct),l=this.ctx.createBufferSource();l.buffer=t,l.connect(this.ctx.destination),l.onended=()=>{this.sourceNode===l&&(this.sourceNode=null,this.playing=!1,this.stopRaf(),this.currentOriginalTime=0,this.callbacks.onTimeUpdate(0),this.callbacks.onPlayStateChange(!1))},this.sourceNode=l,this.playStartOriginalTime=a,this.playStartedCtxTime=this.ctx.currentTime,this.playing=!0,l.start(0,i),this.callbacks.onPlayStateChange(!0),this.startRaf(o)}startRaf(e){this.stopRaf();const t=()=>{if(!this.playing)return;const n=this.getCurrentOriginalTime();if(this.currentOriginalTime=n,this.abEnabled&&this.pointA!==null&&this.pointB!==null&&n>=this.pointB){this.stopSourceOnly(),this.startFrom(this.pointA);return}this.callbacks.onTimeUpdate(n),this.rafId=requestAnimationFrame(t)};this.rafId=requestAnimationFrame(t)}stopRaf(){this.rafId!==null&&(cancelAnimationFrame(this.rafId),this.rafId=null)}stopSourceOnly(){if(this.sourceNode){const e=this.sourceNode;this.sourceNode=null,e.onended=null;try{e.stop()}catch{}e.disconnect()}}dispose(){this.stop(),this.ctx&&(this.ctx.close(),this.ctx=null)}}class Ge{constructor(e,t){f(this,"canvas");f(this,"onSeek");f(this,"state",{peaks:[],duration:0,currentTime:0,pointA:null,pointB:null,abEnabled:!1});f(this,"isDragging",!1);this.canvas=e,this.onSeek=t,this.bindEvents()}update(e){this.state={...this.state,...e},this.draw()}bindEvents(){const e=n=>{if(this.state.duration<=0)return null;const i=this.canvas.getBoundingClientRect();return i.width<=0?null:Math.max(0,Math.min(1,(n-i.left)/i.width))*this.state.duration};this.canvas.addEventListener("pointerdown",n=>{if(this.state.duration<=0)return;this.isDragging=!0,this.canvas.setPointerCapture(n.pointerId);const i=e(n.clientX);i!==null&&this.onSeek(i)}),this.canvas.addEventListener("pointermove",n=>{if(!this.isDragging)return;const i=e(n.clientX);i!==null&&this.onSeek(i)});const t=n=>{this.isDragging&&(this.isDragging=!1,this.canvas.hasPointerCapture(n.pointerId)&&this.canvas.releasePointerCapture(n.pointerId))};this.canvas.addEventListener("pointerup",t),this.canvas.addEventListener("pointercancel",t)}draw(){const e=Math.min(window.devicePixelRatio||1,2),t=this.canvas.clientWidth||320,n=this.canvas.clientHeight||96;(this.canvas.width!==Math.round(t*e)||this.canvas.height!==Math.round(n*e))&&(this.canvas.width=Math.round(t*e),this.canvas.height=Math.round(n*e));const i=this.canvas.getContext("2d");if(!i)return;i.save(),i.scale(e,e),i.clearRect(0,0,t,n);const o=20,a=n-o-6,l=o+a/2,{peaks:d,duration:c,currentTime:u,pointA:p,pointB:b,abEnabled:v}=this.state;if(c>0&&p!==null&&b!==null){const B=p/c*t,w=b/c*t;i.fillStyle=v?"rgba(3, 90, 172, 0.12)":"rgba(3, 90, 172, 0.06)",i.fillRect(B,o,Math.max(2,w-B),a)}const y=d.length>0?d:new Array(64).fill(.2),S=2,L=Math.max(2,(t-S*(y.length-1))/y.length),T=(c>0?Math.max(0,Math.min(1,u/c)):0)*t;for(let B=0;B<y.length;B++){const w=B*(L+S),M=Math.max(4,y[B]*a*.9),E=l-M/2,P=w+L*.5<=T;i.fillStyle=P?"#035AAC":"#CBD5E1",i.beginPath(),i.roundRect(w,E,L,M,Math.min(2,L/2)),i.fill()}if(c>0){const B=(w,M)=>{if(w===null)return;const E=Math.max(10,Math.min(t-10,w/c*t));i.strokeStyle="#035AAC",i.lineWidth=2,i.beginPath(),i.moveTo(E,o),i.lineTo(E,n-4),i.stroke();const P=18,U=16;i.fillStyle="#035AAC",i.beginPath(),i.roundRect(E-P/2,1,P,U,4),i.fill(),i.fillStyle="#FFFFFF",i.font="700 11px system-ui, -apple-system, sans-serif",i.textAlign="center",i.textBaseline="middle",i.fillText(M,E,1+U/2+.5)};B(p,"A"),B(b,"B")}c>0&&(i.strokeStyle="#0F172A",i.lineWidth=2,i.beginPath(),i.moveTo(T,o-2),i.lineTo(T,n-2),i.stroke()),i.restore()}}const Z=new je;let C=null,I=null,O=null,te=0;const s={decoded:null,engine:"rubberband-r2",semitones:0,tempoPct:100,sourceMode:"processed",exportFormat:"wav",pointA:null,pointB:null,abEnabled:!1,playing:!1,currentTime:0,renderedSignature:null,renderProgress:null,errorMessage:null,statusMessage:null,showInAppBanner:Ie(navigator.userAgent),lastEngineUsed:null,lastElapsedMs:null};let R=null;const g=new Ze({onTimeUpdate:r=>{s.currentTime=r;const e=document.getElementById("timeCurrent");e&&(e.textContent=x(r)),R?.update({currentTime:r})},onPlayStateChange:r=>{s.playing=r,it()}}),Je=document.getElementById("app");function ee(){return s.decoded?{fileId:s.decoded.fileId,engine:s.engine,semitones:s.semitones,tempoPct:s.tempoPct}:null}function le(){return s.semitones!==0||s.tempoPct!==100||s.pointA!==null||s.pointB!==null||s.abEnabled}function et(r){return r==="rubberband-r2"?"Rubber Band R2 (고음질 WASM)":r==="rubberband-r3"?"Rubber Band R3 (정밀 WASM)":"SoundTouchJS (경량 폴백)"}function ce(){O!==null&&(window.clearTimeout(O),O=null),C&&(C.abort(),C=null),I&&(I.abort(),I=null),s.renderProgress=null}async function F(r=!1){const e=s.decoded,t=ee();if(!e||!t)return!1;if(K(s.renderedSignature,t))return!0;C&&C.abort();const n=new AbortController;C=n;const i=++te;s.errorMessage=null,s.renderProgress={phase:"studying",progress:.02,message:"변환 준비 중..."},h();try{const o=await Z.renderAudio(e,t,{signal:n.signal,onProgress:c=>{i===te&&(s.renderProgress=c,Pe())}});if(i!==te)return!1;const a=await g.getAudioContext(),l=o.channels[0]?.length??1,d=a.createBuffer(o.numberOfChannels,l,o.sampleRate);return o.channels.forEach((c,u)=>{d.copyToChannel(c,u)}),s.renderedSignature=o.signature,s.lastEngineUsed=o.usedEngine,s.lastElapsedMs=o.elapsedMs,s.renderProgress=null,g.setProcessedAudio(d,t.tempoPct,o.usedEngine),r&&(s.sourceMode="processed",g.setMode("processed")),h(),!0}catch(o){return o instanceof k?(s.renderProgress=null,h(),!1):(s.renderProgress=null,s.errorMessage=o instanceof Error?`음원 변환 중 문제가 발생했습니다: ${o.message}`:"음원 변환 중 알 수 없는 오류가 발생했습니다.",h(),!1)}finally{C===n&&(C=null)}}function D(){if(!s.decoded)return;O!==null&&window.clearTimeout(O);const r=ee();if(r&&r.semitones===0&&r.tempoPct===100){F();return}(s.playing||s.sourceMode==="processed")&&(O=window.setTimeout(()=>{O=null,F()},220))}async function pe(r){if(!Le(r)){s.errorMessage="지원하지 않는 형식입니다. MP3, WAV 또는 M4A 파일을 선택해 주세요.",h();return}if(!(s.decoded&&le()&&!window.confirm("새 음원으로 바꾸면 현재 조절한 키·속도·반복 구간이 초기화됩니다. 계속할까요?"))){ce(),g.stop(),s.errorMessage=null,s.statusMessage="음원을 불러오는 중...",h();try{const e=await g.ensureContextUnlocked(),t=await r.arrayBuffer(),n=await e.decodeAudioData(t),i=[];for(let l=0;l<n.numberOfChannels;l++)i.push(new Float32Array(n.getChannelData(l)));const o=`${r.name}-${r.size}-${r.lastModified}-${Date.now()}`,a={fileId:o,fileName:r.name,formatLabel:Ce(r.name,r.type),sampleRate:n.sampleRate,numberOfChannels:n.numberOfChannels,duration:n.duration,channels:i,peaks:Te(i,84)};Z.clearCacheForFile(),s.decoded=a,s.semitones=0,s.tempoPct=100,s.pointA=null,s.pointB=null,s.abEnabled=!1,s.currentTime=0,s.sourceMode="processed",s.renderedSignature={fileId:o,engine:s.engine,semitones:0,tempoPct:100},s.lastEngineUsed=null,s.lastElapsedMs=null,s.statusMessage=null,g.setOriginalAudio(n),g.setMode("processed"),h()}catch(e){s.statusMessage=null;const t=e instanceof Error?e.message:"";/memory|allocation/i.test(t)?s.errorMessage="브라우저 메모리가 부족하여 이 음원을 열지 못했습니다. 다른 앱을 닫고 다시 시도해 주세요.":s.errorMessage="지원되지 않거나 손상된 오디오 코덱입니다. MP3, WAV, M4A 파일을 확인해 주세요.",h()}}}async function tt(){if(s.decoded){if(g.isPlaying()){g.pause();return}await g.ensureContextUnlocked(),!(s.sourceMode==="processed"&&!await F(!1))&&await g.play()}}async function st(){const r=s.decoded,e=ee();if(!r||!e||(s.errorMessage=null,s.statusMessage=null,!K(s.renderedSignature,e)&&!await F(!1)))return;const t=e.semitones===0&&e.tempoPct===100?{signature:e,sampleRate:r.sampleRate,numberOfChannels:r.numberOfChannels,duration:r.duration,channels:r.channels,usedEngine:s.engine,elapsedMs:0}:Z.getCached(e);if(!t||!K(t.signature,e)){s.errorMessage="미리듣기 설정과 저장 설정이 일치하지 않아 다시 변환합니다. 한 번 더 눌러 주세요.",h();return}const n=new AbortController;I=n,s.renderProgress={phase:"encoding",progress:.1,message:s.exportFormat==="mp3"?"MP3 인코딩 중...":"WAV 파일 생성 중..."},h();try{const i=await Z.encodeExportBlob(t.channels,t.sampleRate,s.exportFormat,{signal:n.signal,onProgress:a=>{s.renderProgress=a,Pe()}}),o=be(r.fileName,e.semitones,e.tempoPct,s.exportFormat);nt(i,o),s.renderProgress=null,s.statusMessage=`저장 완료: ${o}`,h()}catch(i){s.renderProgress=null,i instanceof k||(s.errorMessage=i instanceof Error?`파일 저장 실패: ${i.message}`:"파일 저장 중 오류가 발생했습니다."),h()}finally{I===n&&(I=null)}}function nt(r,e){const t=URL.createObjectURL(r),n=document.createElement("a");n.href=t,n.download=e,document.body.appendChild(n),n.click(),document.body.removeChild(n),window.setTimeout(()=>URL.revokeObjectURL(t),1e4)}function it(){const r=document.getElementById("playPauseBtn");r&&(r.setAttribute("aria-label",s.playing?"일시정지":"재생"),r.innerHTML=s.playing?Ae:Se)}function Pe(){const r=document.getElementById("progressFill"),e=document.getElementById("progressLabel");if(!s.renderProgress||!r||!e)return;const t=Math.max(2,Math.min(100,Math.round(s.renderProgress.progress*100)));r.style.width=`${t}%`,e.textContent=`${s.renderProgress.message} (${t}%)`}function se(){g.setAbLoop(s.pointA,s.pointB,s.abEnabled),R?.update({pointA:s.pointA,pointB:s.pointB,abEnabled:s.abEnabled})}function fe(r){const e=q(r);e!==s.semitones&&(s.semitones=e,h(),D())}function me(r){const e=z(r);e!==s.tempoPct&&(s.tempoPct=e,h(),D())}function rt(){le()&&window.confirm("키, 속도 및 A-B 반복 구간을 원래대로(키 0, 속도 100%) 되돌릴까요?")&&(ce(),s.semitones=0,s.tempoPct=100,s.pointA=null,s.pointB=null,s.abEnabled=!1,g.setAbLoop(null,null,!1),h(),F())}const ge='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',ot='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><line x1="4" y1="9" x2="4" y2="15"/><line x1="8" y1="5" x2="8" y2="19"/><line x1="12" y1="3" x2="12" y2="21"/><line x1="16" y1="7" x2="16" y2="17"/><line x1="20" y1="10" x2="20" y2="14"/></svg>',Se='<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.14v14l11-7-11-7z"/></svg>',Ae='<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';function h(){const r=Re(window.location.search),e=s.decoded,t=ee(),n=!!(t&&K(s.renderedSignature,t));Je.innerHTML=`
    <main class="studio-shell ${r?"is-embed":""}">
      <input
        id="audioFileInput"
        class="visually-hidden"
        type="file"
        accept=".mp3,.wav,.m4a,audio/mpeg,audio/mp4,audio/x-m4a,audio/wav,audio/*"
      />

      ${r?`
      <div class="embed-bar">
        <span class="file-sub">${m.privacyFooter}</span>
        <a class="embed-open-link" href="${A(window.location.pathname)}" target="_blank" rel="noopener noreferrer">새 창에서 열기 ↗</a>
      </div>`:`
      <header class="studio-header">
        <div class="header-top-row">
          <div class="brand">
            <span class="brand-icon">${ot}</span>
            <div>
              <h1 class="brand-title">${m.appName}</h1>
              <p class="brand-tagline">${m.tagline}</p>
            </div>
          </div>
          <span class="trust-badge">${m.trustBadge}</span>
        </div>
        <p class="desktop-steps">${m.desktopStepsHint}</p>
      </header>
      `}

      ${s.showInAppBanner?`
      <div class="banner banner-info" role="status">
        <span>${m.inAppWarning}</span>
        <button id="dismissInAppBtn" class="banner-close" type="button">닫기</button>
      </div>`:""}

      ${s.errorMessage?`
      <div class="banner banner-error" role="alert">
        <span>${A(s.errorMessage)}</span>
        <button id="dismissErrorBtn" class="banner-close" type="button">닫기</button>
      </div>`:""}

      ${s.statusMessage&&!s.errorMessage?`
      <div class="banner banner-info" role="status">
        <span>${A(s.statusMessage)}</span>
        <button id="dismissStatusBtn" class="banner-close" type="button">확인</button>
      </div>`:""}

      ${e?`
      <section id="fileDropCard" class="card file-card">
        <div class="file-meta">
          <span class="file-thumb">${ge}</span>
          <div class="file-text">
            <div class="file-name" title="${A(e.fileName)}">${A(e.fileName)}</div>
            <div class="file-sub">${A(e.formatLabel)} · ${x(e.duration)} · ${e.sampleRate}Hz</div>
          </div>
        </div>
        <button id="changeFileBtn" class="btn-secondary" type="button">${m.changeFileButton}</button>
      </section>

      <div class="workspace-grid">
        <section class="card preview-card" aria-label="미리 듣기">
          <div class="card-head">
            <h2 class="card-title">${m.previewTitle}</h2>
            <div class="segmented" role="group" aria-label="원본 변경본 전환">
              <button
                id="modeOriginalBtn"
                type="button"
                class="seg-btn ${s.sourceMode==="original"?"is-active":""}"
                aria-pressed="${s.sourceMode==="original"}"
              >${m.sourceOriginal}</button>
              <button
                id="modeProcessedBtn"
                type="button"
                class="seg-btn ${s.sourceMode==="processed"?"is-active":""}"
                aria-pressed="${s.sourceMode==="processed"}"
              >${m.sourceProcessed}</button>
            </div>
          </div>

          <div class="waveform-wrap">
            <canvas id="waveformCanvas" class="waveform-canvas" aria-label="파형 및 재생 위치 탐색"></canvas>
          </div>

          <div class="time-row">
            <span id="timeCurrent">${x(s.currentTime)}</span>
            <span class="time-total">${x(e.duration)}</span>
          </div>

          <div class="transport-row">
            <button
              id="playPauseBtn"
              class="btn-play"
              type="button"
              aria-label="${s.playing?"일시정지":"재생"}"
            >${s.playing?Ae:Se}</button>

            <button
              id="setPointABtn"
              class="btn-secondary btn-ab-point ${s.pointA!==null?"is-active":""}"
              type="button"
              title="현재 위치로 A 지점 설정"
            >${s.pointA!==null?`A ${x(s.pointA)}`:"A"}</button>

            <button
              id="setPointBBtn"
              class="btn-secondary btn-ab-point ${s.pointB!==null?"is-active":""}"
              type="button"
              title="현재 위치로 B 지점 설정"
            >${s.pointB!==null?`B ${x(s.pointB)}`:"B"}</button>

            <button
              id="toggleAbBtn"
              class="btn-secondary btn-ab-loop ${s.abEnabled?"is-active":""}"
              type="button"
              aria-pressed="${s.abEnabled}"
              ${s.pointA===null||s.pointB===null?"disabled":""}
            >${m.abToggleLabel}</button>
          </div>

          <p class="ab-caption">${m.abHint}${s.pointA!==null&&s.pointB!==null?` (${x(s.pointA)} ~ ${x(s.pointB)})`:""}</p>

          ${s.renderProgress?`
          <div class="progress-box" role="status">
            <div class="progress-row">
              <span id="progressLabel">${A(s.renderProgress.message)} (${Math.round(s.renderProgress.progress*100)}%)</span>
              <button id="cancelRenderBtn" class="btn-cancel-sm" type="button">${m.cancelButton}</button>
            </div>
            <div class="progress-track">
              <div id="progressFill" class="progress-fill" style="width: ${Math.max(2,Math.round(s.renderProgress.progress*100))}%"></div>
            </div>
          </div>`:""}
        </section>

        <section class="card key-card" aria-label="KEY 음정 조절">
          <div class="card-head">
            <h2 class="card-title">${m.keyLabel}</h2>
          </div>
          <div class="control-body">
            <button id="keyMinusBtn" class="btn-step" type="button" aria-label="키 1반음 내리기" ${s.semitones<=Q?"disabled":""}>−</button>
            <div class="control-readout">
              <div class="control-value">${N(s.semitones)}</div>
              <div class="control-unit">${m.keyUnit}</div>
            </div>
            <button id="keyPlusBtn" class="btn-step" type="button" aria-label="키 1반음 올리기" ${s.semitones>=X?"disabled":""}>+</button>
          </div>
          <input
            id="keySlider"
            class="range-slider"
            type="range"
            min="${Q}"
            max="${X}"
            step="1"
            value="${s.semitones}"
            aria-label="키 반음 슬라이더"
          />
          <div class="slider-bounds">
            <span>${Q}</span>
            <span>+${X}</span>
          </div>
        </section>

        <section class="card tempo-card" aria-label="TEMPO 속도 조절">
          <div class="card-head">
            <h2 class="card-title">${m.tempoLabel}</h2>
          </div>
          <div class="control-body">
            <button id="tempoMinusBtn" class="btn-step" type="button" aria-label="속도 1% 느리게" ${s.tempoPct<=Y?"disabled":""}>−</button>
            <div class="control-readout">
              <div class="control-value">${s.tempoPct}%</div>
              <div class="control-unit">${m.tempoUnit}</div>
            </div>
            <button id="tempoPlusBtn" class="btn-step" type="button" aria-label="속도 1% 빠르게" ${s.tempoPct>=j?"disabled":""}>+</button>
          </div>
          <input
            id="tempoSlider"
            class="range-slider"
            type="range"
            min="${Y}"
            max="${j}"
            step="1"
            value="${s.tempoPct}"
            aria-label="속도 퍼센트 슬라이더"
          />
          <div class="slider-bounds">
            <span>${Y}%</span>
            <span>${j}%</span>
          </div>
        </section>

        <button
          id="resetBtn"
          type="button"
          class="btn-secondary btn-reset reset-area"
          ${le()?"":"disabled"}
        >${m.resetButton}</button>

        <section class="card export-card" aria-label="저장 형식">
          <div class="card-head">
            <h2 class="card-title">${m.exportTitle}</h2>
            <span class="file-sub">${A(be(e.fileName,s.semitones,s.tempoPct,s.exportFormat))}</span>
          </div>

          <div class="export-row">
            <div class="format-group" role="group" aria-label="파일 형식 선택">
              <button
                id="fmtMp3Btn"
                type="button"
                class="btn-secondary btn-format ${s.exportFormat==="mp3"?"is-active":""}"
                aria-pressed="${s.exportFormat==="mp3"}"
              >MP3</button>
              <button
                id="fmtWavBtn"
                type="button"
                class="btn-secondary btn-format ${s.exportFormat==="wav"?"is-active":""}"
                aria-pressed="${s.exportFormat==="wav"}"
              >WAV</button>
            </div>

            <button
              id="exportBtn"
              type="button"
              class="btn-primary btn-export"
              ${s.renderProgress?"disabled":""}
            >${m.exportCta}</button>
          </div>

          <p class="export-verify-note">
            ${n?`미리듣기와 동일한 설정(키 ${N(s.semitones)}, 속도 ${s.tempoPct}%)으로 저장됩니다.`:`저장 시 현재 설정(키 ${N(s.semitones)}, 속도 ${s.tempoPct}%)으로 변환 후 다운로드합니다.`}
          </p>
        </section>

        <div class="engine-area">
          <div class="engine-bar">
            <label for="engineSelect">오디오 엔진</label>
            <select id="engineSelect" class="engine-select">
              <option value="rubberband-r2" ${s.engine==="rubberband-r2"?"selected":""}>Rubber Band R2 (기본 고음질)</option>
              <option value="rubberband-r3" ${s.engine==="rubberband-r3"?"selected":""}>Rubber Band R3 (최고 정밀)</option>
              <option value="soundtouch" ${s.engine==="soundtouch"?"selected":""}>SoundTouchJS (경량 폴백)</option>
            </select>
          </div>
          ${s.lastEngineUsed?`<div class="file-sub">적용 엔진: ${A(et(s.lastEngineUsed))}${s.lastElapsedMs!==null?` · ${(s.lastElapsedMs/1e3).toFixed(2)}s`:""}</div>`:""}
        </div>
      </div>
      `:`
      <section id="dropZone" class="card dropzone" aria-label="음원 파일 선택">
        <div class="dropzone-icon">${ge}</div>
        <h2>${m.dropTitle}</h2>
        <p>${m.dropSubtitle}</p>
        <button id="openFileBtn" class="btn-primary" type="button">${m.selectFileButton}</button>
      </section>
      `}

      <footer class="studio-footer">
        <span>${m.privacyFooter}</span>
        <span>${m.copyrightFooter}</span>
      </footer>
    </main>
  `,at()}function at(){const r=document.getElementById("audioFileInput");r?.addEventListener("change",()=>{const a=r.files?.[0];r.value="",a&&pe(a)}),document.getElementById("openFileBtn")?.addEventListener("click",()=>r?.click()),document.getElementById("changeFileBtn")?.addEventListener("click",()=>r?.click()),document.getElementById("dismissInAppBtn")?.addEventListener("click",()=>{s.showInAppBanner=!1,h()}),document.getElementById("dismissErrorBtn")?.addEventListener("click",()=>{s.errorMessage=null,h()}),document.getElementById("dismissStatusBtn")?.addEventListener("click",()=>{s.statusMessage=null,h()});const e=document.getElementById("dropZone")??document.getElementById("fileDropCard");e&&(e.addEventListener("dragover",a=>{a.preventDefault(),e.classList.add("is-dragover")}),e.addEventListener("dragleave",()=>{e.classList.remove("is-dragover")}),e.addEventListener("drop",a=>{a.preventDefault(),e.classList.remove("is-dragover");const l=a.dataTransfer?.files?.[0];l&&pe(l)}));const t=document.getElementById("waveformCanvas");t&&s.decoded?(R=new Ge(t,a=>{g.seek(a)}),R.update({peaks:s.decoded.peaks,duration:s.decoded.duration,currentTime:s.currentTime,pointA:s.pointA,pointB:s.pointB,abEnabled:s.abEnabled})):R=null,document.getElementById("modeOriginalBtn")?.addEventListener("click",()=>{s.sourceMode!=="original"&&(s.sourceMode="original",g.setMode("original"),h())}),document.getElementById("modeProcessedBtn")?.addEventListener("click",async()=>{s.sourceMode!=="processed"&&(s.sourceMode="processed",g.setMode("processed"),h(),await F(!0))}),document.getElementById("playPauseBtn")?.addEventListener("click",()=>{tt()}),document.getElementById("setPointABtn")?.addEventListener("click",()=>{if(!s.decoded)return;const a=g.getCurrentOriginalTime(),l=ue(a,s.pointB,s.decoded.duration);s.pointA=l.pointA,s.pointB=l.pointB,s.pointA!==null&&s.pointB!==null&&(s.abEnabled=!0),se(),h()}),document.getElementById("setPointBBtn")?.addEventListener("click",()=>{if(!s.decoded)return;const a=g.getCurrentOriginalTime(),l=s.pointA??0,d=ue(l,a,s.decoded.duration);s.pointA=d.pointA,s.pointB=d.pointB,s.pointA!==null&&s.pointB!==null&&(s.abEnabled=!0),se(),h()}),document.getElementById("toggleAbBtn")?.addEventListener("click",()=>{s.pointA===null||s.pointB===null||(s.abEnabled=!s.abEnabled,se(),h())}),document.getElementById("cancelRenderBtn")?.addEventListener("click",()=>{ce(),h()}),document.getElementById("keyMinusBtn")?.addEventListener("click",()=>fe(s.semitones-1)),document.getElementById("keyPlusBtn")?.addEventListener("click",()=>fe(s.semitones+1));const n=document.getElementById("keySlider");n?.addEventListener("input",()=>{s.semitones=q(Number(n.value));const a=document.querySelector('[aria-label="KEY 음정 조절"] .control-value');a&&(a.textContent=N(s.semitones))}),n?.addEventListener("change",()=>{s.semitones=q(Number(n.value)),h(),D()}),document.getElementById("tempoMinusBtn")?.addEventListener("click",()=>me(s.tempoPct-1)),document.getElementById("tempoPlusBtn")?.addEventListener("click",()=>me(s.tempoPct+1));const i=document.getElementById("tempoSlider");i?.addEventListener("input",()=>{s.tempoPct=z(Number(i.value));const a=document.querySelector('[aria-label="TEMPO 속도 조절"] .control-value');a&&(a.textContent=`${s.tempoPct}%`)}),i?.addEventListener("change",()=>{s.tempoPct=z(Number(i.value)),h(),D()}),document.getElementById("resetBtn")?.addEventListener("click",rt),document.getElementById("fmtMp3Btn")?.addEventListener("click",()=>{s.exportFormat="mp3",h()}),document.getElementById("fmtWavBtn")?.addEventListener("click",()=>{s.exportFormat="wav",h()}),document.getElementById("exportBtn")?.addEventListener("click",()=>{st()});const o=document.getElementById("engineSelect");o?.addEventListener("change",()=>{s.engine=o.value,h(),D()})}function A(r){return r.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}window.addEventListener("resize",()=>{R?.draw()});h();
