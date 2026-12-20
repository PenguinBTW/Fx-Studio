// Four melodies on the same upright as Paper Hinge. Twelve eighths per bar.
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../../../../../..');
const manuscript=path.join(root,'Video Resources/Child Lock Piano/Manuscript');
const piano=path.join(manuscript,'Child Lock');
const {bar}=require(path.join(piano,'parts.cjs'));
const play=require(path.join(piano,'play.cjs'));
const tools=path.join(root,'scratch/child_lock_piano');
const vienna=path.join(tools,'vienna');
const periods={
  // A phrase descends by a step each time the worker loses a choice.
  count:'dm:gate:_3a4g2f3 dc:loop:_3a3g3e3 b:tide:_3f4e2d3 sus/a:slow:e6c#3_3',
  yoke:'dm:slow:_6a3d3 bd:gate:f4e2d6 g:tide:_3d3b3a3 a:echo:g3e3c#3_3',
  seed:'b:fall:d3f2a4g3 gd:up:f3g3b4a2 Ed:slow:g3f3e3d3 sus:two:e6_6',
  free:'dm:loop:_3a3g3f3 dc:tide:e6g3e3 b:still:d3e3f3e3 dm:bare:d6_6',
  // A mobile upper figure with a held note at its apex.
  lens:'d:fall:_3f2a1D3C3 fa:arc:a4g2a3C3 b:up:_3f3b3D3 c:slow:C6g3_3',
  thread:'g:trip:d3g2a1b3a3 fc:flow:_3a3C3a3 Ed:echo:g4f2e3d3 a:slow:c#6e3_3',
  drop:'b:up:_3f2g1a3D3 fc:arc:C3a2g1f6 g:tide:_3g3b2a1g3 sus/a:turn:e3d3c#3a3',
  round:'d:roll:_3f2a1D6 b:flow:_3a3g3f3 sus:reply:e3f2e1d3c#3 d:still:d6_6',
  // Parallel voices separate in the middle, then meet on D.
  atlas:'dm:air:_3f3e3d3 gd:slow:b6a3g3 b:fall:f6d3f3 a:two:e6_6',
  rule:'d:gate:_3a2g1f6 b:home:d3f3g3a3 g:gate:b3a3g3d3 c:veil:e6g3_3',
  street:'f:roll:_3a3C3a3 ce:flow:g6e3g3 b:up:f3g3a3b3 fc:echo:a6f3_3',
  name:'g:turn:d3g3a3b3 dc:slow:a4g2f3e3 sus/a:land:d3f3e3c#3 dm:bare:d6_6',
  // A confident major melody, answered in the relative minor.
  flag:'f:skip:_3a2g1f3C3 ce:nod:g3e3g6 b:flow:f3a3b2a1g3 fc:echo:a6f3_3',
  port:'g:trip:_3d3g2a1b3 fa:up:a3f3a3C3 b:roll:D3C3b3a3 c:skip:g4e2g3_3',
  kit:'f:loop:a3g3f3a3 am:skip:C3a3e3g3 b:nod:f2g1a3b3d3 sus/a:two:e6_6',
  rent:'dm:gate:_3a3g3f3 g:land:d3f3g3b3 sus/a:slow:a3g3e3c#3 dm:still:d6_6'
};
const takes={
  empire:['One in the line','count yoke seed free',-4],
  rupert:['The thread','lens thread drop round',-3],
  borders:['Two names','atlas rule street name',-3],
  island:['An offer','flag port kit rent',-2],
  dystopia:['The missing step','yoke count seed free',-4],
  parasite:['In the mirror','seed atlas yoke free',-4],
  glass:['After the pinch','drop lens thread round',-3],
  lock:['The closed door','rule atlas count name',-3],
  somaliland:['On the register','street rule name',-2],
  lease:['The last tenant','kit port flag rent',-2]
};
const [id,dir,seconds]=process.argv.slice(2);
const [title,form,level]=takes[id];
const duration=Number(seconds);
const run=(cmd,...args)=>execFileSync(cmd,args,{stdio:['ignore','pipe','inherit']});
process.chdir(dir);
const pulse=[1.035,.968,.936,1.061,1.01,.981,.942,1.067,.997,.963,.984,1.056,1.01,.973,.943,1.074];
const music=form.split(' ').flatMap(k=>periods[k].split(' ')).map((s,j)=>
  bar(s,level+[-1,1,0,-3][j%4],[-1,0,1,-2][Math.floor(j/4)]));
const staff=(name,v)=>`${name} = \\fixed c' { \\common ${v?'':'\\tempo "Legato" 4. = '+Math.round(240*music.length/duration)}
${music.map((x,j)=>x.music[v]+' |'+(j%4===3?' \\break':'')).join('\n')}
\\bar "|." }`;
fs.copyFileSync(path.join(piano,'layout.ily'),'layout.ily');
fs.writeFileSync('Score.ly',`\\version "2.24.4"
\\language "english"
\\header { title = "${title}" subtitle = "Viopls / ${id}" tagline = ##f }
common = { \\time 12/8 \\key d \\minor }
${['song','inside','lower'].map(staff).join('\n')}
shading = { ${music.map((m,j)=>'s1.'+(j%4?'':j===8?'\\p':'\\pp')).join(' ')} }
\\include "layout.ily"
`);
run(path.join(vienna,'lilypond-2.24.4/bin/lilypond.exe'),'-s','--pdf','Score.ly');
play({duration,cues:[],phrases:[[duration,pulse.slice(0,music.length)]],
  touches:[0,1,2].map(v=>music.map(m=>m.velocities[v]))},path.join(vienna,'etude.match'));
run(path.join(tools,'sfizz/bin/Release/sfizz_render.exe'),'--sfz',
    path.join(vienna,'UprightPianoKW-SFZ+FLAC-20220221/continuous-Essay.sfz'),
    '--midi',path.resolve('Performance.mid'),'--wav',path.resolve('Upright.wav'),'-s','48000','-b','4096','-q','8');
run(path.join(manuscript,'node_modules/sox-bin/vendor/windows/sox.exe'),'Upright.wav','-e','floating-point','-b','32',
    'Room.wav','highpass','42','equalizer','290','1.2q','-1.6','treble','-5.5','2100','reverb','55','59','74','84','14','0');
run('ffmpeg','-y','-v','error','-i','Room.wav','-af',`apad=whole_dur=${duration},atrim=end=${duration},equalizer=f=2200:t=q:w=1:g=-3.5,highshelf=f=3500:g=-2,afade=t=out:st=${duration-1.9}:d=1.9`,'-c:a','pcm_f32le','Bed.wav');
