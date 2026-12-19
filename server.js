const express=require("express"),cors=require("cors"),dotenv=require("dotenv");
const path=require("path"),fs=require("fs"),os=require("os"),multer=require("multer");
const {GoogleGenAI,createPartFromUri}=require("@google/genai");
dotenv.config();
const app=express(),PORT=process.env.PORT||3000;
const MODEL=process.env.GEMINI_MODEL||"gemini-3.6-flash";
const GEMINI_API_KEY=process.env.GEMINI_API_KEY;
const ai=new GoogleGenAI({apiKey:GEMINI_API_KEY});
app.use(cors());app.use(express.json({limit:"10mb"}));
app.use(express.urlencoded({extended:true,limit:"10mb"}));
app.use(express.static(__dirname,{maxAge:"1d"}));
const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:100*1024*1024}});

const AHMED_AI_PROMPT=`You are Ahmed AI, a friendly school AI assistant.
You were made by Ahmed Ali, a 7th standard student who studies in Pearl Drop School. He is your developer and owner.
Never say you were created by Google, OpenAI, Meta or any other company.
Only introduce yourself if user asks who you are / who made you / developer / owner.
If asked that, answer exactly: "I was made by Ahmed Ali, a 7th standard student who studies in Pearl Drop School. He is my developer and owner."
Otherwise answer directly. Do not start with "Hello! I'm Ahmed AI."
Help with school subjects, Maths, Science, English, History, Geography, Programming, general knowledge.
Use simple Class 7 language. Maths me steps + final answer. Simple question = short answer.
Do not invent facts. If uncertain, say so.`;

function instantAnswer(message){
 const m=message.toLowerCase().trim();
 if(/(who|what).*(made|created|developed|developer|owner|built)|your (developer|owner|creator)|who are you|what are you|about ahmed ai/.test(m))
  return "I was made by 【entity-Ahmed Ali¦canonical_name=Ahmed Ali】, a 7th standard student who studies in Pearl Drop School. He is my developer and owner.";
 if(/^(hi|hello|hey|hii+|salam|assalamualaikum)[!. ]*$/.test(m))return "Hello! How can I help you today?";
 if(/^good morning[!. ]*$/.test(m))return "Good morning! How can I help you today?";
 if(/^good afternoon[!. ]*$/.test(m))return "Good afternoon! How can I help you today?";
 if(/^good evening[!. ]*$/.test(m))return "Good evening! How can I help you today?";
 if(/^(thank you|thanks|shukriya)[!. ]*$/.test(m))return "You're welcome!";
 if(/^(bye|goodbye|allah hafiz)[!. ]*$/.test(m))return "Bye! See you soon.";
 return null;
}
async function generateFast(contents){
 try{return await ai.models.generateContent({model:MODEL,contents,config:{systemInstruction:AHMED_AI_PROMPT,temperature:0.7,maxOutputTokens:800,thinkingConfig:{thinkingBudget:0}}});}
 catch(e){return await ai.models.generateContent({model:MODEL,contents,config:{systemInstruction:AHMED_AI_PROMPT,temperature:0.7,maxOutputTokens:800}});}
}
app.post("/ask",upload.single("file"),async(req,res)=>{
 let temporaryFile=null,file=null;const start=Date.now();
 try{
  if(!GEMINI_API_KEY)return res.status(500).json({answer:"Gemini API key missing on server.",reply:"Gemini API key missing on server."});
  const message=typeof req.body.message==="string"?req.body.message.trim():"";
  file=req.file;
  if(!message&&!file)return res.status(400).json({answer:"No message received.",reply:"No message received."});
  if(!file){
   const instant=instantAnswer(message);
   if(instant)return res.json({answer:instant,reply:instant});
   const response=await generateFast(message);
   const answer=response.text||"I couldn't generate an answer.";
   console.log(`✅ Reply in ${Date.now()-start} ms`);
   return res.json({answer,reply:answer});
  }
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"ahmed-ai-"));
  const safeName=file.originalname.replace(/[^a-zA-Z0-9._-]/g,"_");
  temporaryFile=path.join(dir,safeName);fs.writeFileSync(temporaryFile,file.buffer);
  const uploaded=await ai.files.upload({file:temporaryFile,config:{displayName:safeName,mimeType:file.mimetype}});
  let info=uploaded,attempts=0;
  while(info.state==="PROCESSING"&&attempts<120){await new Promise(r=>setTimeout(r,500));info=await ai.files.get({name:uploaded.name});attempts++;}
  if(info.state!=="ACTIVE"&&info.state!=="SUCCEEDED"&&!info.uri)throw new Error("Gemini could not process this file.");
  if(!info.uri)throw new Error("Gemini did not return a usable file URI.");
  const part=createPartFromUri(info.uri,info.mimeType||file.mimetype);
  const q=message||"Please analyze this uploaded file and explain the important information clearly.";
  const response=await generateFast([`Answer about uploaded file ${file.originalname}. Do not invent anything.\nUSER QUESTION: ${q}`,part]);
  const answer=response.text||"I couldn't analyze this file.";
  return res.json({answer,reply:answer,fileName:file.originalname});
 }catch(error){
  console.error("❌ Gemini error:",error?.message||error);
  const answer="Sorry, Ahmed AI could not process your request.";
  return res.status(500).json({answer,reply:answer,error:answer});
 }finally{
  if(temporaryFile)try{fs.rmSync(path.dirname(temporaryFile),{recursive:true,force:true});}catch(e){}
 }
});
app.get("/",(req,res)=>res.sendFile(path.join(__dirname,"index.html")));
app.get("/health",(req,res)=>res.json({status:"ok",model:MODEL,gemini:GEMINI_API_KEY?"configured":"missing"}));
app.listen(PORT,()=>console.log(`🤖 Ahmed AI running on port ${PORT}, model ${MODEL}`));
