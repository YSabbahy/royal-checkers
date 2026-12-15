import {think,getLD} from './engine.js'
onmessage=e=>{const q=e.data,m=think(q.b,q.s,q.d,q.t*1000);postMessage({m,d:getLD()})}
