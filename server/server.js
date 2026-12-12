const express=require("express");
const {MsEdgeTTS}=require("msedge-tts");
const app=express();
const tts=new MsEdgeTTS();
tts.setMetadata("en-US","AriaNeural");

app.use((req,res,next)=>{res.set("Access-Control-Allow-Origin","*");next();});

app.get("/tts",async(req,res)=>{
  try{
    const text=req.query.text||"hello";
    const voice=req.query.voice||"en-US-AriaNeural";
    tts.setMetadata("en-US",voice.replace("en-US-","").replace("Neural","Neural"));
    const {audioStream}=await tts.toStream(text);
    res.setHeader("Content-Type","audio/mpeg");
    audioStream.pipe(res);
  }catch(e){res.status(500).send(String(e));}
});

app.listen(8080,()=>console.log("TTS сервер: http://localhost:8080/tts?text=Hello"));