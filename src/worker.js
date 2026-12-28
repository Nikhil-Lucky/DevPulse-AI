import {parseLogs,analyze} from './ml.js';
self.onmessage=e=>{const {text,name,options,id}=e.data;try{const parsed=parseLogs(text,name);const result=analyze(parsed.rows,options);self.postMessage({id,parsed:{originalCount:parsed.originalCount,format:parsed.format},result})}catch(error){self.postMessage({id,error:error.message||String(error)})}};
