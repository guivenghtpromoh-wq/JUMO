import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename=fileURLToPath(import.meta.url);
const __dirname=path.dirname(__filename);
const app=express();
const port=Number(process.env.PORT||3000);
app.disable('x-powered-by');
app.use((_req,res,next)=>{res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');res.setHeader('X-Frame-Options','DENY');next();});
app.get('/api/health',(_req,res)=>res.json({status:'ok',brand:'JUMO',backend:'supabase'}));
app.use(express.static(path.resolve(__dirname,'dist'),{index:false,fallthrough:true,maxAge:'1h'}));
app.get('*',(_req,res)=>res.sendFile(path.resolve(__dirname,'dist','index.html')));
app.listen(port,'0.0.0.0',()=>console.log(`JUMO server listening on ${port}`));
