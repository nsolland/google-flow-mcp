/**
 * Linux X11 adapter for an already logged-in, user-owned Chromium window.
 * Never copies cookies, touches passwords, or launches a fresh browser profile.
 * Requires an existing Google Flow project editor and fixed 1280x516 UI.
 * Avoid pretending that GUI preparation proves video completion.
 */
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';

const env = {...process.env,
  DISPLAY:process.env.DISPLAY||':0',
  XAUTHORITY:process.env.XAUTHORITY||path.join(os.homedir(),'.Xauthority')};
const click=(x,y)=>execFileSync('xdotool',['mousemove',String(x),String(y),'click','1'],{env,timeout:8000});
const pause=ms=>new Promise(r=>setTimeout(r,ms));

function currentEditor(){
  if(process.env.FLOW_GUI_DISABLED==='1')throw Error('GUI_DISABLED_FOR_TESTS');
  if(process.platform!=='linux')throw Error('EXISTING_GUI_REQUIRES_LINUX_X11');
  const text=execFileSync('wmctrl',['-lG'],{env,timeout:8000,encoding:'utf8'});
  const lines=text.split('\n').filter(x=>x.includes('Google Flow')&&x.includes('Chromium'));
  const match=lines.find(x=>/Google Flow [–-] (?:nov|[A-Za-z]+ [0-9]{1,2})/.test(x))||lines.find(x=>x.includes('Flow-prosjekt'))||lines.find(x=>x.includes('Flow project'));
  if(!match)throw Error('NO_AUTHENTICATED_FLOW_PROJECT_WINDOW');
  const columns=match.trim().split(/\s+/,7);
  const id=columns[0], width=Number(columns[4]), height=Number(columns[5]);
  const geometry=execFileSync('xwininfo',['-id',id],{env,timeout:8000,encoding:'utf8'});
  const x=Number(geometry.match(/Absolute upper-left X:\s*(-?\d+)/)?.[1]);
  const y=Number(geometry.match(/Absolute upper-left Y:\s*(-?\d+)/)?.[1]);
  if(!/^0x[0-9a-f]+$/i.test(id)||width!==1280||height!==516)
    throw Error('UNSUPPORTED_FLOW_WINDOW_GEOMETRY');
  // wmctrl geometry is the window frame offset; Chromium content top is 40px lower.
  return {id,x,y,width,height};
}
function focus(win){
  execFileSync('xdotool',['windowactivate','--sync',win.id],{env,timeout:8000});
}
function point(win,x,y){click(win.x+x,win.y+y)}
function snapshot(name){
  const out=path.join(os.homedir(),'.local','share','hermes-integrations','google-flow-mcp','screenshots',name);
  fs.mkdirSync(path.dirname(out),{recursive:true});
  const code='from PIL import ImageGrab\nimport sys\nImageGrab.grab(bbox=(int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]))).save(sys.argv[5])';
  const win=currentEditor();
  execFileSync('python3',['-c',code,String(win.x),String(win.y),String(win.x+1280),String(win.y+516),out],{env,timeout:10000});
  return out;
}
export function existingGuiStatus(){
  try{
    const win=currentEditor();
    return {status:'existing_editor_visible',windowId:win.id,
      account:'existing browser session; account email not independently verified',
      capabilities:['prepare_video','submit_video','capture_screenshot'],
      creditsSpent:0};
  }catch(e){return {status:'not_ready',reason:e.message,creditsSpent:0}}
}
export async function existingGuiVideo({prompt,auto_confirm=false,max_credits=8}={}){
  if(typeof prompt!=='string'||prompt.trim().length<15||prompt.length>900)
    throw Error('INVALID_VIDEO_PROMPT');
  if(/[^\x20-\x7e]/.test(prompt))throw Error('GUI_PROMPT_MUST_BE_ASCII');
  if(typeof auto_confirm!=='boolean')throw Error('INVALID_AUTO_CONFIRM');
  if(auto_confirm&&(!Number.isInteger(max_credits)||max_credits<8||max_credits>8))
    throw Error('CREDIT_BUDGET_MUST_EQUAL_8');
  const win=currentEditor();focus(win);
  // Coordinates validated against authenticated Norwegian-language Flow editor
  // on Acer 2026-11-17. Fail closed when geometry changes.
  execFileSync('xdotool',['key','Escape'],{env,timeout:4000});
  point(win,780,458);await pause(250); // bottom model selector
  point(win,807,158);await pause(200); // Video tab in selector
  point(win,662,277);await pause(200); // 360p
  point(win,626,370);await pause(200); // x1
  point(win,455,415);await pause(170); // prompt body
  execFileSync('xdotool',['key','ctrl+a'],{env,timeout:4000});
  execFileSync('xdotool',['type','--clearmodifiers','--delay','1',prompt],{env,timeout:20000});
  await pause(2200);
  const preparedScreenshot=snapshot('existing-gui-video-prepared.png');
  if(!auto_confirm)return {status:'ready_for_confirmation',
    model:'Omni 1.2 Flash',resolution:'360p',duration:'8s',count:1,
    estimatedCredits:8,screenshot:preparedScreenshot,creditsSpent:0,
    caution:'Credit price visually observed on Acer; GUI changes require revalidation.'};
  point(win,899,458); // submit one job via Flow agent UI
  await pause(1100);
  return {status:'submitted_unverified',model:'Omni 1.2 Flash',
    estimatedCredits:8,requestedCount:1,
    screenshot:snapshot('existing-gui-video-submitted.png'),
    caution:'Submitted via existing Flow project; generation/download not yet verified'};
}
