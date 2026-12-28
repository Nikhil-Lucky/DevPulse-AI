import {parseLogs,analyze} from './ml.js';
self.onmessage=e=>{
 const {text,name,options,id}=e.data;
 try{
  self.postMessage({id,stage:0});
  const parsed=parseLogs(text,name);
  const result=analyze(parsed.rows,options,stage=>self.postMessage({id,stage}));
  self.postMessage({id,parsed:{originalCount:parsed.originalCount,format:parsed.format},result});
 }catch(error){self.postMessage({id,error:error.message||String(error)})}
};
