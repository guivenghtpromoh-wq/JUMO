import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename=fileURLToPath(import.meta.url);
const __dirname=path.dirname(__filename);
const app=express();
const port=Number(process.env.PORT||3000);
const isProduction=process.env.NODE_ENV==='production';

app.disable('x-powered-by');
app.use((_req,res,next)=>{
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options','DENY');
  next();
});
app.get('/api/health',(_req,res)=>res.json({status:'ok',brand:'JUMO',backend:'supabase'}));

async function startServer(){
  if(isProduction){
    const dist=path.resolve(__dirname,'dist');
    app.use(express.static(dist,{index:false,fallthrough:true,maxAge:'1h'}));
    app.get('*',(_req,res)=>res.sendFile(path.resolve(dist,'index.html')));
  }else{
    const {createServer:createViteServer}=await import('vite');
    const vite=await createViteServer({server:{middlewareMode:true},appType:'spa'});
    app.use(vite.middlewares);
  }
  app.listen(port,'0.0.0.0',()=>console.log(`JUMO server listening on ${port}`));
}
startServer().catch((error)=>{console.error('JUMO server failed to start:',error);process.exit(1);});
